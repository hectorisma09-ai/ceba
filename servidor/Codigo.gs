/**
 * CONTROL DE CEBA — parte que vive en la hoja de Google.
 *
 * Este código se pega en la hoja (Extensiones > Apps Script).
 * Guarda los datos en las pestañas de la hoja, revisa las claves,
 * anota el historial y hace la copia de seguridad de cada día.
 *
 * Las claves NO están aquí. Se escriben en la pestaña "personas".
 */

var ZONA = 'America/Panama';
var VERSION_SERVIDOR = 2;
var COPIAS_A_GUARDAR = 30;
var DIAS_SESION = 60;

/* Perfiles: d = Dueño, b = Boss, e = Encargado, c = Colaborador */
var PERFILES = { d: 'Dueño', b: 'Boss', e: 'Encargado', c: 'Colaborador' };

/*
 * Pestañas de la hoja.
 *  cols     : columnas. ":n" número, ":b" sí/no, ":j" lista o grupo de datos.
 *  leer     : perfiles a los que se les manda esta pestaña.
 *  escribir : perfiles que pueden anotar o corregir.
 *  soloDueno: columnas que solo el Dueño puede cambiar.
 * Borrar siempre es solo del Dueño.
 */
var T = {
  personas:       { cols: 'id nombre perfil clave activo:b', leer: 'd', escribir: 'd' },
  ajustes:        { cols: 'id valor:j', leer: 'dbec', escribir: 'd' },
  listas:         { cols: 'id lista nombre activo:b', leer: 'dbec', escribir: 'de' },
  ingredientes:   { cols: 'id nombre precioInicial:n diasAviso:n activo:b', leer: 'dbec', escribir: 'de' },
  productos:      { cols: 'id nombre presentacion dosis:n diasRetiro:n cobro precioInicial:n activo:b', leer: 'dbec', escribir: 'de' },
  dietas:         { cols: 'id nombre versiones:j activo:b', leer: 'dbec', escribir: 'd' },
  paquetes:       { cols: 'id nombre productos:j activo:b', leer: 'dbec', escribir: 'd' },
  compradores:    { cols: 'id nombre precioLb:n activo:b', leer: 'db', escribir: 'd' },
  animales:       { cols: 'id numero color raza ferrete sexo origen fechaEntrada corral pesoEntrada:n entrada notas gastadoInicial:n', leer: 'dbec', escribir: 'dec', soloDueno: ['gastadoInicial'] },
  entradas:       { cols: 'id fecha origen corral nota', leer: 'dbec', escribir: 'dec' },
  entradasPrecio: { cols: 'id forma monto:n gastos:n', leer: 'db', escribir: 'd' },
  preciosAnimal:  { cols: 'id precio:n', leer: 'db', escribir: 'd' },
  cambios:        { cols: 'id fecha animales:j de a nota', leer: 'dbec', escribir: 'dec' },
  muertes:        { cols: 'id fecha animal causa nota', leer: 'dbec', escribir: 'dec' },
  conteos:        { cols: 'id fecha corral contados:n anotados:n nota revisado:b', leer: 'dbec', escribir: 'dec' },
  raciones:       { cols: 'id fecha turno dieta corrales:j forma valor:n comedero:j nota', leer: 'dbec', escribir: 'dec' },
  pesajes:        { cols: 'id fecha corral tipo animal numero peso:n promedio:b cantidad:n revisar:b nota', leer: 'dbec', escribir: 'dec' },
  aplicaciones:   { cols: 'id fecha paquete detalle:j corral animales:j costoManual:n nota', leer: 'dbec', escribir: 'dec', soloDueno: ['costoManual'] },
  tratamientos:   { cols: 'id fecha animal producto motivo nota', leer: 'dbec', escribir: 'dec' },
  facturas:       { cols: 'id fecha proveedor numero clase monto:n ingrediente producto cantidad:n unidad precio:n alcance tipoGasto desde hasta nota', leer: 'dbec', escribir: 'dec' },
  inventario:     { cols: 'id fecha tipo ingrediente libras:n precio:n nota', leer: 'dbec', escribir: 'dec' },
  salidas:        { cols: 'id fecha tipo animales:j nota', leer: 'dbec', escribir: 'dec' },
  ventas:         { cols: 'id comprador pesoMatadero:n lbCanal:n canales:j precioLb:n guias:n transporte:n devuelto:n factura precioCria:j nota', leer: 'db', escribir: 'd' }
};
var COMUNES = ['borrado', 'mod', 'por'];
var COLS_HISTORIAL = ['id', 'fecha', 'persona', 'perfil', 'tabla', 'reg', 'accion', 'antes', 'despues', 'nota', 'grupo', 'devuelto'];
var COLS_SESIONES = ['huella', 'persona', 'creada'];

/* ===================== ENTRADAS DE LA PÁGINA ===================== */

function doGet() {
  return ContentService.createTextOutput('Control de Ceba: la hoja está lista y respondiendo.');
}

function doPost(e) {
  var res;
  try {
    var p = JSON.parse(e.postData.contents);
    res = atender_(p);
    res.ok = true;
  } catch (err) {
    res = { ok: false, error: err && err.aviso ? err.aviso : 'Algo falló en la hoja de Google: ' + (err && err.message ? err.message : err), cod: err && err.cod ? err.cod : '' };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function fallo_(aviso, cod) { var e = new Error(aviso); e.aviso = aviso; e.cod = cod || ''; return e; }

function atender_(p) {
  if (p.a === 'entrar') return aEntrar_(p);
  var yo = sesion_(p.token);
  switch (p.a) {
    case 'sync': return aSync_(p, yo);
    case 'guardar': return aGuardar_(p, yo);
    case 'salir': return aSalir_(p, yo);
    case 'historial': return aHistorial_(p, yo);
    case 'devolver': return aDevolver_(p, yo);
    case 'copias': return aCopias_(p, yo);
    case 'copiaAhora': return aCopiaAhora_(p, yo);
  }
  throw fallo_('La página pidió algo que la hoja no conoce. Actualice el código de la hoja.');
}

/* ===================== AYUDAS ===================== */

var SS_ = null;
function ss_() { if (!SS_) SS_ = SpreadsheetApp.getActiveSpreadsheet(); return SS_; }
function props_() { return PropertiesService.getScriptProperties(); }
function ahora_() { return Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd'T'HH:mm:ss"); }
function sinTildes_(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
function perfilDe_(texto) {
  var t = sinTildes_(texto);
  if (t === 'dueno' || t === 'd') return 'd';
  if (t === 'boss' || t === 'b') return 'b';
  if (t === 'encargado' || t === 'e') return 'e';
  if (t === 'colaborador' || t === 'c') return 'c';
  return '';
}
function huella_(texto) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(texto), Utilities.Charset.UTF_8);
  var s = '';
  for (var i = 0; i < b.length; i++) { var v = (b[i] + 256) % 256; s += (v < 16 ? '0' : '') + v.toString(16); }
  return s;
}

function columnas_(t) {
  var lista;
  if (t === 'historial') lista = COLS_HISTORIAL.map(function (n) { return n === 'antes' || n === 'despues' ? n + ':j' : (n === 'devuelto' ? n + ':b' : n); });
  else if (t === 'sesiones') lista = COLS_SESIONES.slice();
  else lista = T[t].cols.split(' ').concat(COMUNES);
  return lista.map(function (c) { var x = c.split(':'); return { n: x[0], tipo: x[1] || 's' }; });
}

var HOJAS_ = {};
/* Trae la pestaña; si no existe, la crea con sus títulos. */
function hoja_(t) {
  if (HOJAS_[t]) return HOJAS_[t];
  var ss = ss_(), sh = ss.getSheetByName(t);
  if (!sh) {
    var cols = columnas_(t).map(function (c) { return c.n; });
    sh = ss.insertSheet(t);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    sh.setFrozenRows(1);
  }
  HOJAS_[t] = sh;
  return sh;
}
/* Si a la pestaña le falta una columna, se la agrega. Se revisa con los títulos que ya se leyeron, sin leer de más.
   Devuelve true si agregó algo (entonces hay que volver a leer). */
function completar_(t, sh, enc) {
  var cols = columnas_(t).map(function (c) { return c.n; });
  var faltan = cols.filter(function (c) { return enc.indexOf(c) < 0; });
  if (!faltan.length) return false;
  var desde = (enc.length === 1 && enc[0] === '') ? 1 : enc.length + 1;
  if (desde + faltan.length - 1 > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), desde + faltan.length - 1 - sh.getMaxColumns());
  sh.getRange(1, desde, sh.getMaxRows(), faltan.length).setNumberFormat('@');
  sh.getRange(1, desde, 1, faltan.length).setValues([faltan]);
  return true;
}

/* Solo los títulos de una pestaña, sin leer sus filas. Sirve para agregar renglones al final. */
function cabeza_(t) {
  var sh = hoja_(t), cols = columnas_(t);
  var titulos = function () { return sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String); };
  var enc = titulos();
  if (completar_(t, sh, enc)) enc = titulos();
  var pos = {};
  cols.forEach(function (c) { pos[c.n] = enc.indexOf(c.n); });
  return { t: t, sh: sh, cols: cols, enc: enc, pos: pos };
}

function deCelda_(v, tipo) {
  if (v instanceof Date) v = Utilities.formatDate(v, ZONA, 'yyyy-MM-dd');
  if (tipo === 'n') {
    if (v === '' || v === null) return null;
    var n = Number(String(v).replace(',', '.'));
    return isNaN(n) ? null : n;
  }
  if (tipo === 'b') {
    if (v === '' || v === null) return null;
    if (v === true) return true;
    if (v === false) return false;
    var t = sinTildes_(v);
    return !(t === 'no' || t === '0' || t === 'false' || t === 'n');
  }
  if (tipo === 'j') {
    if (v === '' || v === null) return null;
    try { return JSON.parse(String(v)); } catch (e) { return null; }
  }
  return String(v == null ? '' : v);
}
function aCelda_(v, tipo) {
  if (v === null || v === undefined) return '';
  if (tipo === 'n') { return (v === '' || isNaN(Number(v))) ? '' : String(Number(v)); }
  if (tipo === 'b') { return v === '' ? '' : (v === true || v === 'sí' || v === 1 || v === '1' ? 'sí' : (v === false || v === 'no' ? 'no' : (v ? 'sí' : 'no'))); }
  if (tipo === 'j') { return JSON.stringify(v); }
  var s = String(v);
  if (/^[=+]/.test(s)) s = "'" + s;
  return s;
}

/* Lee una pestaña completa. */
/* Mientras se guarda (con el candado puesto), cada pestaña se lee una sola vez y se aprovecha para responder. */
var RECORDAR_ = false, LEIDAS_ = {};
function leer_(t) {
  if (RECORDAR_ && LEIDAS_[t]) return LEIDAS_[t];
  var d = leerHoja_(t);
  if (RECORDAR_) LEIDAS_[t] = d;
  return d;
}
function leerHoja_(t) {
  var sh = hoja_(t), cols = columnas_(t);
  var valores = sh.getDataRange().getValues();
  var enc = valores.length ? valores[0].map(String) : [];
  if (completar_(t, sh, enc)) { valores = sh.getDataRange().getValues(); enc = valores[0].map(String); }
  var pos = {};
  cols.forEach(function (c) { pos[c.n] = enc.indexOf(c.n); });
  var filas = [], porId = {};
  for (var i = 1; i < valores.length; i++) {
    var crudo = valores[i], o = {}, vacia = true;
    for (var k = 0; k < cols.length; k++) {
      var c = cols[k], v = pos[c.n] >= 0 ? crudo[pos[c.n]] : '';
      if (v !== '' && v !== null) vacia = false;
      o[c.n] = deCelda_(v, c.tipo);
    }
    if (vacia) continue;
    o.__fila = i + 1;
    o.__crudo = crudo;
    filas.push(o);
    var llave = o[cols[0].n];
    if (llave !== '' && !porId[llave]) porId[llave] = o;
  }
  return { t: t, sh: sh, cols: cols, enc: enc, pos: pos, filas: filas, porId: porId, ultima: valores.length };
}

function filaDe_(d, o) {
  var arr = o.__crudo ? o.__crudo.slice() : [];
  while (arr.length < d.enc.length) arr.push('');
  for (var i = 0; i < arr.length; i++) { if (arr[i] instanceof Date) arr[i] = Utilities.formatDate(arr[i], ZONA, 'yyyy-MM-dd'); else if (typeof arr[i] !== 'string') arr[i] = String(arr[i]); }
  d.cols.forEach(function (c) { if (d.pos[c.n] >= 0) arr[d.pos[c.n]] = aCelda_(o[c.n], c.tipo); });
  return arr;
}

/* Escribe en la pestaña las filas cambiadas y las nuevas, de una sola vez. */
function escribir_(d, cambiadas, nuevas) {
  var sh = d.sh, ancho = d.enc.length;
  if (cambiadas.length > 25) {
    var min = Infinity, max = 0, porFila = {};
    cambiadas.forEach(function (o) { porFila[o.__fila] = o; if (o.__fila < min) min = o.__fila; if (o.__fila > max) max = o.__fila; });
    var bloque = sh.getRange(min, 1, max - min + 1, ancho).getValues();
    for (var r = 0; r < bloque.length; r++) {
      if (porFila[min + r]) bloque[r] = filaDe_(d, porFila[min + r]);
      else for (var q = 0; q < ancho; q++) { if (bloque[r][q] instanceof Date) bloque[r][q] = Utilities.formatDate(bloque[r][q], ZONA, 'yyyy-MM-dd'); }
    }
    sh.getRange(min, 1, bloque.length, ancho).setNumberFormat('@').setValues(bloque);
  } else {
    cambiadas.forEach(function (o) { sh.getRange(o.__fila, 1, 1, ancho).setNumberFormat('@').setValues([filaDe_(d, o)]); });
  }
  if (nuevas.length) {
    var inicio = Math.max(sh.getLastRow(), 1) + 1;
    var falta = inicio + nuevas.length - 1 - sh.getMaxRows();
    if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta);
    var datos = nuevas.map(function (o) { return filaDe_(d, o); });
    sh.getRange(inicio, 1, datos.length, ancho).setNumberFormat('@').setValues(datos);
    nuevas.forEach(function (o, i) { o.__fila = inicio + i; });
  }
}

/* Número de versión de cada pestaña: así la página sabe qué cambió sin leer todo. */
function versiones_() {
  var txt = props_().getProperty('vers');
  try { return txt ? JSON.parse(txt) : {}; } catch (e) { return {}; }
}
function subirVersion_(tablas) {
  var v = versiones_();
  tablas.forEach(function (t) { v[t] = (v[t] || 0) + 1; });
  props_().setProperty('vers', JSON.stringify(v));
  return v;
}

/* ===================== CLAVES Y SESIONES ===================== */

function aEntrar_(p) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('fallos') || 0);
  if (fallos >= 12) throw fallo_('Demasiados intentos con clave equivocada. Espere unos minutos y vuelva a intentar.');
  var clave = String(p.clave == null ? '' : p.clave).trim();
  var d = leer_('personas'), quien = null, repetida = false;
  if (clave.length >= 1) {
    d.filas.forEach(function (o) {
      if (o.borrado || o.activo === false) return;
      if (String(o.clave).trim() !== '' && String(o.clave).trim() === clave && perfilDe_(o.perfil)) { if (quien) repetida = true; else quien = o; }
    });
  }
  if (!quien) {
    cache.put('fallos', String(fallos + 1), 600);
    Utilities.sleep(700);
    throw fallo_('Clave incorrecta.');
  }
  if (repetida) throw fallo_('Esa clave la tienen dos personas en la hoja. El dueño debe cambiar una de las dos.');
  if (!quien.id) { quien.id = 'per' + Date.now().toString(36); escribir_(d, [quien], []); }   /* persona escrita a mano en la hoja */
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var s = leer_('sesiones');
    var limite = Utilities.formatDate(new Date(Date.now() - DIAS_SESION * 86400000), ZONA, "yyyy-MM-dd'T'HH:mm:ss");
    var viejas = s.filas.filter(function (o) { return o.creada < limite; });
    if (viejas.length > 20) {
      var quedan = s.filas.filter(function (o) { return o.creada >= limite; }).map(function (o) { return filaDe_(s, o); });
      s.sh.getRange(2, 1, Math.max(s.sh.getLastRow() - 1, 1), s.enc.length).clearContent();
      if (quedan.length) s.sh.getRange(2, 1, quedan.length, s.enc.length).setValues(quedan);
      s = leer_('sesiones');
    }
    escribir_(s, [], [{ huella: huella_(token), persona: quien.id, creada: ahora_() }]);
  } finally { lock.releaseLock(); }
  var yo = { id: quien.id, nombre: quien.nombre, perfil: perfilDe_(quien.perfil) };
  var r = aSync_({ v: {} }, yo);
  r.token = token;
  return r;
}

function sesion_(token) {
  token = String(token || '');
  if (token.length < 20) throw fallo_('Hay que entrar con la clave.', 'sesion');
  var cache = CacheService.getScriptCache();
  var llave = 's' + (props_().getProperty('sesVer') || '0') + '_' + huella_(token).slice(0, 40);
  var enCache = cache.get(llave);
  if (enCache) return JSON.parse(enCache);
  var h = huella_(token), s = leer_('sesiones'), fila = null;
  s.filas.forEach(function (o) { if (o.huella === h) fila = o; });
  if (!fila) throw fallo_('Hay que entrar con la clave.', 'sesion');
  var limite = Utilities.formatDate(new Date(Date.now() - DIAS_SESION * 86400000), ZONA, "yyyy-MM-dd'T'HH:mm:ss");
  if (fila.creada < limite) throw fallo_('Hay que entrar otra vez con la clave.', 'sesion');
  var per = leer_('personas').porId[fila.persona];
  if (!per || per.borrado || per.activo === false || !perfilDe_(per.perfil) || String(per.clave).trim() === '') throw fallo_('Hay que entrar con la clave.', 'sesion');
  var yo = { id: per.id, nombre: per.nombre, perfil: perfilDe_(per.perfil) };
  cache.put(llave, JSON.stringify(yo), 3600);
  return yo;
}

function cerrarSesionesDe_(personaId) {
  var s = leer_('sesiones');
  var quedan = s.filas.filter(function (o) { return o.persona !== personaId; }).map(function (o) { return filaDe_(s, o); });
  if (quedan.length !== s.filas.length) {
    s.sh.getRange(2, 1, Math.max(s.sh.getLastRow() - 1, 1), s.enc.length).clearContent();
    if (quedan.length) s.sh.getRange(2, 1, quedan.length, s.enc.length).setValues(quedan);
  }
}
function olvidarSesiones_() { props_().setProperty('sesVer', String(Date.now())); }

function aSalir_(p, yo) {
  var h = huella_(p.token), s = leer_('sesiones');
  var quedan = s.filas.filter(function (o) { return o.huella !== h; }).map(function (o) { return filaDe_(s, o); });
  s.sh.getRange(2, 1, Math.max(s.sh.getLastRow() - 1, 1), s.enc.length).clearContent();
  if (quedan.length) s.sh.getRange(2, 1, quedan.length, s.enc.length).setValues(quedan);
  CacheService.getScriptCache().remove('s' + (props_().getProperty('sesVer') || '0') + '_' + h.slice(0, 40));
  return {};
}

/* ===================== MANDAR LOS DATOS ===================== */

function aSync_(p, yo, versYa) {
  var mias = p.v || {}, vers = versYa || versiones_(), datos = {}, vOut = {};
  Object.keys(T).forEach(function (t) {
    if (T[t].leer.indexOf(yo.perfil) < 0) return;     /* lo que no puede ver, no se le manda */
    var v = vers[t] || 0;
    vOut[t] = v;
    if (mias[t] === v) return;
    var d = leer_(t);
    var cols = d.cols.map(function (c) { return c.n; }).filter(function (n) { return n !== 'borrado' && (n !== 'por' || yo.perfil === 'd'); });
    var filas = [];
    d.filas.forEach(function (o) {
      if (o.borrado) return;
      filas.push(cols.map(function (n) {
        if (t === 'personas' && n === 'clave') return String(o.clave).trim() === '' ? '' : '••••';
        if (t === 'personas' && n === 'perfil') return perfilDe_(o.perfil);
        return o[n];
      }));
    });
    datos[t] = { cols: cols, filas: filas };
  });
  return { yo: { nombre: yo.nombre, perfil: yo.perfil }, v: vOut, datos: datos, hora: ahora_(), servidor: VERSION_SERVIDOR };
}

/* ===================== GUARDAR ===================== */

function igual_(a, b) { return JSON.stringify(a == null ? '' : a) === JSON.stringify(b == null ? '' : b); }
function copia_(d, o, sinClave) {
  var x = {};
  d.cols.forEach(function (c) { if (c.n !== 'mod' && c.n !== 'por') x[c.n] = o[c.n]; });
  if (sinClave && x.clave !== undefined) x.clave = String(x.clave).trim() === '' ? '' : '••••';
  return x;
}

function aGuardar_(p, yo) {
  var ops = p.ops || [];
  if (!ops.length) return aSync_(p, yo);
  if (ops.length > 3000) throw fallo_('Son demasiadas filas de una sola vez. Suba el archivo en partes más pequeñas.');
  if (yo.perfil === 'b') throw fallo_('Este perfil solo puede mirar. No puede anotar ni cambiar.');
  if (p.origen === 'excel' && 'de'.indexOf(yo.perfil) < 0) throw fallo_('Su perfil no puede subir datos desde Excel.');

  var lock = LockService.getScriptLock();
  try { lock.waitLock(28000); } catch (e) { throw fallo_('La hoja está ocupada guardando otra cosa. Vuelva a intentar en un momento.'); }
  var res;
  try {
    RECORDAR_ = true; LEIDAS_ = {};
    var ahora = ahora_(), orden = [], grupos = {}, historial = [], tocaPersonas = false;
    ops.forEach(function (op) {
      if (!T[op.t]) throw fallo_('La página quiso guardar en un lugar que la hoja no conoce (' + op.t + ').');
      if (!grupos[op.t]) { grupos[op.t] = []; orden.push(op.t); }
      grupos[op.t].push(op);
    });
    /* Primero se revisa TODO; solo si todo está bien se escribe. */
    var listos = orden.map(function (t) {
      var def = T[t];
      if (def.escribir.indexOf(yo.perfil) < 0) throw fallo_('Su perfil no puede anotar ni cambiar esto.');
      var d = leer_(t), cambiadas = [], nuevas = [], llave = d.cols[0].n;
      var propias = def.cols.split(' ').map(function (c) { return c.split(':')[0]; });
      grupos[t].forEach(function (op) {
        var id = String(op.borrar ? op.id : (op.o && op.o.id) || '');
        if (!/^[A-Za-z0-9_\-]{2,60}$/.test(id)) throw fallo_('Un registro llegó sin identificación. Vuelva a intentar.');
        var ex = d.porId[id];
        if (op.borrar) {
          if (yo.perfil !== 'd') throw fallo_('Solo el dueño puede borrar.');
          if (!ex || ex.borrado) return;
          var antesB = copia_(d, ex, t === 'personas');
          ex.borrado = '1'; ex.mod = ahora; ex.por = yo.nombre;
          if (cambiadas.indexOf(ex) < 0 && nuevas.indexOf(ex) < 0) cambiadas.push(ex);
          historial.push({ tabla: t, reg: id, accion: 'borrar', antes: antesB, despues: null });
          if (t === 'personas') tocaPersonas = true;
          return;
        }
        var o = {};
        propias.forEach(function (n) { if (op.o[n] !== undefined && n !== llave) o[n] = op.o[n]; });
        if (yo.perfil !== 'd' && def.soloDueno) def.soloDueno.forEach(function (n) { delete o[n]; });
        reglas_(t, o, ex, yo, d, id);
        if (ex) {
          var antes = copia_(d, ex, t === 'personas'), cambio = !!ex.borrado;
          Object.keys(o).forEach(function (n) { if (!igual_(ex[n], o[n])) { ex[n] = o[n]; cambio = true; } });
          if (!cambio) return;                         /* un reintento no ensucia el historial */
          ex.borrado = ''; ex.mod = ahora; ex.por = yo.nombre;
          if (cambiadas.indexOf(ex) < 0 && nuevas.indexOf(ex) < 0) cambiadas.push(ex);
          historial.push({ tabla: t, reg: id, accion: 'cambiar', antes: antes, despues: copia_(d, ex, t === 'personas') });
        } else {
          var n = {};
          d.cols.forEach(function (c) { n[c.n] = c.tipo === 's' ? '' : null; });
          Object.keys(o).forEach(function (k) { n[k] = o[k]; });
          n[llave] = id; n.borrado = ''; n.mod = ahora; n.por = yo.nombre;
          d.porId[id] = n; d.filas.push(n); nuevas.push(n);
          historial.push({ tabla: t, reg: id, accion: 'crear', antes: null, despues: copia_(d, n, t === 'personas') });
        }
        if (t === 'personas') tocaPersonas = true;
      });
      if (t === 'personas') revisarDuenos_(d);
      return { d: d, cambiadas: cambiadas, nuevas: nuevas };
    });
    var tocadas = [];
    listos.forEach(function (x) { if (x.cambiadas.length || x.nuevas.length) { escribir_(x.d, x.cambiadas, x.nuevas); tocadas.push(x.d.t); } });
    anotarHistorial_(historial, yo, ahora, p.nota, p.grupo);
    var vers = tocadas.length ? subirVersion_(tocadas) : null;
    if (tocaPersonas) olvidarSesiones_();
    /* La respuesta se arma aquí mismo, con el candado puesto y con lo que ya se leyó: así no se vuelve a leer la hoja. */
    res = aSync_(p, yo, vers);
  } finally { RECORDAR_ = false; LEIDAS_ = {}; lock.releaseLock(); }
  return res;
}

/* Reglas propias de algunas pestañas. */
function reglas_(t, o, ex, yo, d, id) {
  if (t === 'personas') {
    if (o.perfil !== undefined) { if (!perfilDe_(o.perfil)) throw fallo_('Escoja un perfil para la persona.'); o.perfil = PERFILES[perfilDe_(o.perfil)]; }
    if (o.nombre !== undefined && String(o.nombre).trim() === '') throw fallo_('Falta el nombre de la persona.');
    if (o.clave !== undefined) {
      var c = String(o.clave).trim();
      if (c === '' || c === '••••') { delete o.clave; if (!ex) throw fallo_('Falta la clave de la persona.'); }
      else {
        if (c.length < 4) throw fallo_('La clave debe tener al menos 4 letras o números.');
        d.filas.forEach(function (x) { if (x.id !== id && !x.borrado && String(x.clave).trim() === c) throw fallo_('Esa clave ya la usa otra persona. Escoja otra.'); });
        o.clave = c;
      }
    } else if (!ex) throw fallo_('Falta la clave de la persona.');
    if (!ex && !o.perfil) throw fallo_('Escoja un perfil para la persona.');
  }
  if ((t === 'listas' || t === 'ingredientes' || t === 'productos') && yo.perfil !== 'd') {
    if (o.activo === false && (!ex || ex.activo !== false)) throw fallo_('Solo el dueño puede quitar algo de las listas.');
  }
  if (t === 'inventario' && yo.perfil !== 'd') {
    if (o.tipo === 'inicial' || (ex && ex.tipo === 'inicial')) throw fallo_('El inventario inicial solo lo pone el dueño.');
  }
  if (o.nombre !== undefined && t !== 'personas' && String(o.nombre).trim() === '') throw fallo_('Falta el nombre.');
}
function revisarDuenos_(d) {
  var hay = d.filas.some(function (o) { return !o.borrado && o.activo !== false && perfilDe_(o.perfil) === 'd' && String(o.clave).trim() !== ''; });
  if (!hay) throw fallo_('Tiene que quedar al menos un dueño con clave. No se hizo el cambio.');
}

function anotarHistorial_(lista, yo, ahora, nota, grupo) {
  if (!lista.length) return;
  /* El número de cada cambio lleva la hora y además un trozo al azar: así nunca se repite, aunque dos cambios se guarden en el mismo instante. */
  /* El historial se agrega al final sin leerlo completo: así guardar no se vuelve lento con el tiempo. */
  var h = cabeza_('historial'), base = Date.now().toString(36) + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  var nuevas = lista.map(function (x, i) {
    return { id: 'h' + base + '_' + i, fecha: ahora, persona: yo.nombre, perfil: PERFILES[yo.perfil], tabla: x.tabla, reg: x.reg, accion: x.accion,
      antes: x.antes, despues: x.despues, nota: String(x.nota || nota || '').slice(0, 500), grupo: String(grupo || ''), devuelto: null };
  });
  escribir_(h, [], nuevas);
}

/* ===================== HISTORIAL Y DEVOLVER (solo el Dueño) ===================== */

function aHistorial_(p, yo) {
  if (yo.perfil !== 'd') throw fallo_('Solo el dueño ve el historial.');
  var sh = hoja_('historial'), cols = columnas_('historial');
  var ultima = sh.getLastRow(), total = Math.max(ultima - 1, 0);
  var salto = Math.max(Number(p.desde) || 0, 0), cuantos = Math.min(Math.max(Number(p.cuantos) || 100, 1), 500);
  var hasta = ultima - salto, desde = Math.max(hasta - cuantos + 1, 2), filas = [];
  if (hasta >= 2) {
    var enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var vals = sh.getRange(desde, 1, hasta - desde + 1, enc.length).getValues();
    for (var i = vals.length - 1; i >= 0; i--) {
      var o = {};
      cols.forEach(function (c) { var k = enc.indexOf(c.n); o[c.n] = deCelda_(k >= 0 ? vals[i][k] : '', c.tipo); });
      filas.push(o);
    }
  }
  return { filas: filas, total: total };
}

function aDevolver_(p, yo) {
  if (yo.perfil !== 'd') throw fallo_('Solo el dueño puede devolver un cambio.');
  var lock = LockService.getScriptLock();
  try { lock.waitLock(28000); } catch (e) { throw fallo_('La hoja está ocupada. Vuelva a intentar en un momento.'); }
  try {
    var h = leer_('historial'), ahora = ahora_(), aDevolver = [];
    if (p.grupo) aDevolver = h.filas.filter(function (x) { return x.grupo === p.grupo && !x.devuelto && x.accion !== 'devolver'; }).reverse();
    else { var uno = h.porId[p.id]; if (uno) aDevolver = [uno]; }
    if (!aDevolver.length) throw fallo_('No encontré ese cambio en el historial.');
    var datos = {}, tocadas = {}, nuevasH = [], personas = false;
    aDevolver.forEach(function (reg) {
      if (reg.devuelto) throw fallo_('Ese cambio ya se había devuelto.');
      var t = reg.tabla;
      if (!T[t]) throw fallo_('Ese cambio es de una parte que ya no existe.');
      var d = datos[t] || (datos[t] = { d: leer_(t), cambiadas: [], nuevas: [] });
      var ex = d.d.porId[reg.reg], antes = ex ? copia_(d.d, ex, t === 'personas') : null;
      if (reg.accion === 'crear') {
        if (ex && !ex.borrado) { ex.borrado = '1'; ex.mod = ahora; ex.por = yo.nombre; if (d.cambiadas.indexOf(ex) < 0) d.cambiadas.push(ex); }
      } else {
        var viejo = reg.antes || {};
        if (!ex) {
          ex = {}; d.d.cols.forEach(function (c) { ex[c.n] = c.tipo === 's' ? '' : null; });
          ex[d.d.cols[0].n] = reg.reg; d.d.porId[reg.reg] = ex; d.nuevas.push(ex);
        } else if (d.cambiadas.indexOf(ex) < 0 && d.nuevas.indexOf(ex) < 0) d.cambiadas.push(ex);
        d.d.cols.forEach(function (c) {
          if (c.n === 'mod' || c.n === 'por' || c.n === d.d.cols[0].n) return;
          if (t === 'personas' && c.n === 'clave') return;           /* la clave nunca pasa por el historial */
          if (viejo[c.n] !== undefined) ex[c.n] = viejo[c.n];
        });
        ex.borrado = viejo.borrado ? '1' : ''; ex.mod = ahora; ex.por = yo.nombre;
      }
      if (t === 'personas') personas = true;
      tocadas[t] = true;
      reg.devuelto = true;
      nuevasH.push({ tabla: t, reg: reg.reg, accion: 'devolver', antes: antes, despues: copia_(d.d, d.d.porId[reg.reg] || {}, t === 'personas'), nota: 'Se devolvió un cambio de ' + reg.persona + ' del ' + reg.fecha });
    });
    if (datos.personas) revisarDuenos_(datos.personas.d);
    Object.keys(datos).forEach(function (t) { escribir_(datos[t].d, datos[t].cambiadas, datos[t].nuevas); });
    escribir_(h, aDevolver, []);
    anotarHistorial_(nuevasH, yo, ahora, '', '');
    subirVersion_(Object.keys(tocadas));
    if (personas) olvidarSesiones_();
  } finally { lock.releaseLock(); }
  return aSync_(p, yo);
}

/* ===================== COPIAS DE SEGURIDAD ===================== */

function carpetaCopias_() {
  var id = props_().getProperty('carpetaCopias'), carpeta = null;
  if (id) { try { carpeta = DriveApp.getFolderById(id); if (carpeta.isTrashed()) carpeta = null; } catch (e) { carpeta = null; } }
  if (!carpeta) {
    carpeta = DriveApp.createFolder('Copias de seguridad — ' + ss_().getName());
    props_().setProperty('carpetaCopias', carpeta.getId());
  }
  return carpeta;
}
function listaCopias_() {
  var it = carpetaCopias_().getFiles(), lista = [];
  while (it.hasNext()) { var f = it.next(); lista.push({ f: f, fecha: f.getDateCreated().getTime(), nombre: f.getName() }); }
  lista.sort(function (a, b) { return b.fecha - a.fecha; });
  return lista;
}
function hacerCopia_(clase) {
  var ss = ss_(), carpeta = carpetaCopias_();
  var nombre = 'Copia ' + Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH.mm') + ' (' + clase + ') — ' + ss.getName();
  DriveApp.getFileById(ss.getId()).makeCopy(nombre, carpeta);
  var lista = listaCopias_();
  for (var i = COPIAS_A_GUARDAR; i < lista.length; i++) lista[i].f.setTrashed(true);
  props_().setProperty('ultimaCopia', ahora_());
  return nombre;
}
/* Esta función la llama Google sola, todos los días. */
function copiaDiaria() { hacerCopia_('automática'); }
function copiaAhoraDesdeMenu() { var n = hacerCopia_('a mano'); ss_().toast('Lista: ' + n, 'Copia de seguridad', 8); }

function aCopias_(p, yo) {
  if (yo.perfil !== 'd') throw fallo_('Solo el dueño ve las copias.');
  var lista = listaCopias_().slice(0, COPIAS_A_GUARDAR).map(function (x) { return { nombre: x.nombre, fecha: Utilities.formatDate(new Date(x.fecha), ZONA, "yyyy-MM-dd'T'HH:mm:ss") }; });
  var activa = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'copiaDiaria'; });
  return { copias: lista, automatica: activa, carpeta: carpetaCopias_().getName() };
}
function aCopiaAhora_(p, yo) {
  if (yo.perfil !== 'd') throw fallo_('Solo el dueño puede hacer copias.');
  hacerCopia_('a mano');
  return aCopias_(p, yo);
}

/* ===================== INSTALAR ===================== */

function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('Ceba')
      .addItem('Instalar o actualizar', 'instalar')
      .addItem('Hacer una copia de seguridad ahora', 'copiaAhoraDesdeMenu')
      .addToUi();
  } catch (e) {}
}

/* Si alguien escribe a mano en la hoja, se avisa a la página para que lo muestre. */
function onEdit(e) {
  try {
    var t = e.range.getSheet().getName();
    if (T[t]) { subirVersion_([t]); if (t === 'personas') olvidarSesiones_(); }
  } catch (err) {}
}

/*
 * Se corre UNA vez al principio, y otra vez cada vez que se pegue código nuevo.
 * Crea las pestañas que falten y deja lista la copia de cada día. No borra nada.
 */
function instalar() {
  Object.keys(T).concat(['historial', 'sesiones']).forEach(function (t) { cabeza_(t); });   /* crea las pestañas que falten y completa sus títulos */
  var ahora = ahora_();
  function sembrar(t, filas) {
    var d = leer_(t), nuevas = [];
    filas.forEach(function (f) {
      if (d.porId[f.id]) return;
      var n = {}; d.cols.forEach(function (c) { n[c.n] = c.tipo === 's' ? '' : null; });
      Object.keys(f).forEach(function (k) { n[k] = f[k]; });
      n.mod = ahora; n.por = 'Instalación';
      nuevas.push(n);
    });
    if (nuevas.length) escribir_(d, [], nuevas);
  }
  if (props_().getProperty('sembrado') !== 'si') {
    var listas = [], n = 0;
    function L(lista, nombres) { nombres.forEach(function (x) { n++; listas.push({ id: 'l' + (n < 10 ? '0' : '') + n, lista: lista, nombre: x, activo: true }); }); }
    L('corrales', ['Lote 1', 'Lote 2', 'Lote 3', 'Lote 4']);
    L('razas', ['Brahman', 'Cruzado']);
    L('colores', ['Blanco', 'Rojo', 'Negro', 'Amarillo', 'Azulejo', 'Chocolate', 'Pintado']);
    L('ferretes', ['DID']);
    L('tiposGasto', ['Diésel', 'Luz', 'Trabajadores', 'Medicamentos']);
    L('origenes', ['Cría propia', 'Subasta']);
    sembrar('listas', listas);
    /* La dieta R3 que ya estaba guardada en el programa "Ración Escalera". */
    var r3 = [['Maíz Molido', 42], ['Pulidura de Arroz', 15.5], ['Coquito', 7.7], ['Gallinaza', 5.5], ['Soya', 4.5], ['Núcleo Engorda N Plus', 2.65],
      ['Bicarbonato', 0.8], ['Sal', 0.8], ['Secuestrante', 0.25], ['Melaza', 7], ['Paca', 13.3]];
    sembrar('ingredientes', r3.map(function (x, i) { return { id: 'ing' + (i < 9 ? '0' : '') + (i + 1), nombre: x[0], activo: true }; }));
    sembrar('dietas', [{ id: 'dieR3', nombre: 'R3', activo: true, versiones: [{ desde: '2000-01-01', lbAnimal: 27.5,
      ings: r3.map(function (x, i) { return { ing: 'ing' + (i < 9 ? '0' : '') + (i + 1), pct: x[1] }; }) }] }]);
    sembrar('paquetes', [{ id: 'paqEntrada', nombre: 'Vacunación de entrada', productos: [], activo: true }, { id: 'paqReaplica', nombre: 'Reaplicación', productos: [], activo: true }]);
    sembrar('personas', [{ id: 'perDueno', nombre: 'Héctor', perfil: 'Dueño', clave: '', activo: true }]);
    props_().setProperty('sembrado', 'si');
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'copiaDiaria') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('copiaDiaria').timeBased().everyDays(1).atHour(2).inTimezone(ZONA).create();
  carpetaCopias_();
  subirVersion_(Object.keys(T));
  olvidarSesiones_();
  var hojaVacia = ss_().getSheetByName('Hoja 1') || ss_().getSheetByName('Sheet1');
  try { if (hojaVacia && hojaVacia.getLastRow() === 0) ss_().deleteSheet(hojaVacia); } catch (e) {}
  try { ss_().setActiveSheet(hoja_('personas')); } catch (e) {}
  try { ss_().toast('Listo. Ahora escriba su clave en la pestaña "personas".', 'Control de Ceba', 15); } catch (e) {}
  Logger.log('Instalación lista. Escriba su clave en la pestaña "personas", columna "clave".');
}
