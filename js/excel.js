/* Subir desde Excel (4.15): plantilla, vista previa, marcar lo que no cuadra y confirmar.
   Respeta el orden de los renglones del archivo. Toda subida se puede devolver completa desde el historial. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; };
  var n = function (t) { return U.norm(t).replace(/[^a-z0-9]/g, ''); };

  function aFecha(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return U.iso(new Date(v.getTime() + 12 * 3600 * 1000 - (v.getHours() >= 12 ? 12 * 3600 * 1000 : 0)));
    if (typeof v === 'number' && v > 20000 && v < 80000) { var d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
    var s = String(v).trim(), m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (m) { var a = m[3].length === 2 ? '20' + m[3] : m[3]; s = a + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
    else { m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) s = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2); }
    return U.fechaOk(s) ? s : null;
  }
  var texto = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
  function deLista(lista, v) { var t = texto(v); if (!t) return { id: '' }; var x = C().buscaLista(lista, t); return x ? { id: x.id } : { id: null, texto: t }; }
  function deTabla(tabla, v) { var t = texto(v); if (!t) return { id: '' }; var x = DB(tabla).filter(function (q) { return U.norm(q.nombre) === U.norm(t); })[0]; return x ? { id: x.id } : { id: null, texto: t }; }

  /* Cada plantilla: columnas y cómo se revisa cada renglón. revisar() devuelve {ops, mal:[], ojo:[]}. */
  var P = {};
  P.animales = { t: 'Animales', archivo: 'plantilla-animales', cols: function () { return ['Número', 'Color', 'Raza', 'Ferrete', 'Sexo', 'Origen', 'Fecha de entrada', 'Corral', 'Peso de entrada', 'Notas'].concat(App.yo.d ? ['Precio de entrada'] : []); },
    ejemplo: function () { return ['101', 'Blanco', 'Brahman', 'DID', 'M', 'Subasta', '05/01/2026', 'Lote 1', 650, ''].concat(App.yo.d ? [650] : []); }, ayuda: 'Sexo: M o H. Cada animal en un renglón.',
    preparar: function () { return { nuevasListas: {}, entradas: {}, vistos: [] }; },
    revisar: function (r, ctx) {
      var c = C(), mal = [], ojo = [], ops = [], fe = aFecha(r['fechadeentrada']), cor = deLista('corrales', r['corral']), num = texto(r['numero']);
      if (!num) mal.push('Falta el número'); if (!fe) mal.push(fe === null ? 'La fecha no se entiende' : 'Falta la fecha de entrada');
      if (cor.id === '') mal.push('Falta el corral'); else if (cor.id === null) mal.push('El corral “' + cor.texto + '” no está en la lista');
      var o = { id: U.id('a'), numero: num, fechaEntrada: fe || '', corral: cor.id || '', pesoEntrada: U.num(r['pesodeentrada']), notas: texto(r['notas']) };
      var sx = n(r['sexo']); o.sexo = sx.charAt(0) === 'm' ? 'M' : (sx.charAt(0) === 'h' ? 'H' : ''); if (sx && !o.sexo) ojo.push('Sexo “' + texto(r['sexo']) + '” no se entiende: queda vacío');
      [['color', 'colores'], ['raza', 'razas'], ['ferrete', 'ferretes'], ['origen', 'origenes']].forEach(function (k) {
        var x = deLista(k[1], r[k[0]]); if (x.id === null) { var llave = k[1] + '|' + U.norm(x.texto), nu = ctx.nuevasListas[llave]; if (!nu) { nu = ctx.nuevasListas[llave] = { id: U.id('l'), lista: k[1], nombre: x.texto, activo: true }; ops.push({ t: 'listas', o: nu }); } ojo.push('“' + x.texto + '” no está en la lista de ' + k[1] + ': se agrega'); o[k[0]] = nu.id; } else o[k[0]] = x.id; });
      if (!mal.length) {
        var ke = fe + '|' + o.origen + '|' + o.corral, en = ctx.entradas[ke]; if (!en) { en = ctx.entradas[ke] = { id: U.id('e'), fecha: fe, origen: o.origen, corral: o.corral, nota: 'Subida desde Excel' }; ops.push({ t: 'entradas', o: en }); }
        o.entrada = en.id; c.avisoAnimal(o, ctx.vistos).forEach(function (a) { ojo.push(a); }); ctx.vistos.push(o); ops.push({ t: 'animales', o: o });
        if (App.yo.d) { var pr = U.num(r['preciodeentrada']); if (pr !== null) { if (!en.conPrecio) { en.conPrecio = true; ops.push({ t: 'entradasPrecio', o: { id: en.id, forma: 'animal', monto: null, gastos: null } }); } ops.push({ t: 'preciosAnimal', o: { id: o.id, precio: pr } }); } }
      }
      return { ops: ops, mal: mal, ojo: ojo };
    } };
  P.pesajes = { t: 'Pesajes', archivo: 'plantilla-pesajes', cols: function () { return ['Fecha', 'Número', 'Peso', 'Tipo', 'Corral']; }, ejemplo: function () { return ['05/02/2026', '101', 740, 'intermedio', 'Lote 1']; }, ayuda: 'Tipo: entrada, intermedio o salida. El corral solo hace falta si hay números repetidos.',
    preparar: function () { return {}; },
    revisar: function (r) {
      var c = C(), mal = [], ojo = [], fe = aFecha(r['fecha']), num = texto(r['numero']), peso = U.num(r['peso']), cor = deLista('corrales', r['corral']), tp = n(r['tipo']);
      if (!fe) mal.push(fe === null ? 'La fecha no se entiende' : 'Falta la fecha'); if (!num) mal.push('Falta el número'); if (!peso || peso <= 0) mal.push('Falta el peso'); if (cor.id === null) mal.push('El corral “' + cor.texto + '” no está en la lista');
      if (mal.length) return { ops: [], mal: mal, ojo: ojo };
      var tipo = tp.indexOf('ent') === 0 ? 'entrada' : (tp.indexOf('sal') === 0 ? 'salida' : 'intermedio');
      var todos = c.enCeba(fe).map(function (id) { return c.reg('animales', id); }).filter(function (a) { return a && U.norm(a.numero) === U.norm(num); }), delCorral = cor.id ? todos.filter(function (a) { return c.corralDe(a.id, fe) === cor.id; }) : todos, l = delCorral.length === 1 ? delCorral : todos;
      var o = { id: U.id('p'), fecha: fe, tipo: tipo, numero: num, peso: peso, promedio: false, animal: '', revisar: false, corral: cor.id || '' };
      if (l.length === 1) { o.animal = l[0].id; o.corral = c.corralDe(l[0].id, fe) || o.corral; c.avisoPeso(o.animal, fe, peso).forEach(function (a) { ojo.push(a); }); if (DB('pesajes').some(function (q) { return q.animal === o.animal && q.fecha === fe && !q.promedio; })) ojo.push('Ese animal ya tiene un peso anotado ese día'); }
      else { o.revisar = true; ojo.push(l.length ? 'Hay ' + l.length + ' animales con el número ' + num + ': se guarda “por revisar”' : 'El número ' + num + ' no está en el programa: se guarda “por revisar”'); }
      return { ops: [{ t: 'pesajes', o: o }], mal: mal, ojo: ojo };
    } };
  P.raciones = { t: 'Raciones', archivo: 'plantilla-raciones', cols: function () { return ['Fecha', 'Turno', 'Dieta', 'Corral', 'Animales', 'Porcentaje', 'Libras', 'Comedero', 'Nota']; }, ejemplo: function () { return ['05/02/2026', 'mañana', 'R3', 'Lote 1', '', 50, '', 'limpio', '']; }, ayuda: 'Turno: mañana o tarde. Llene Porcentaje o Libras, uno de los dos. Animales vacío: los que tiene el programa. Comedero: limpio, poco o mucho.',
    preparar: function () { return {}; },
    revisar: function (r) {
      var c = C(), mal = [], fe = aFecha(r['fecha']), tu = n(r['turno']), di = deTabla('dietas', r['dieta']), cor = deLista('corrales', r['corral']), pc = U.num(r['porcentaje']), lb = U.num(r['libras']), an = U.num(r['animales']), co = n(r['comedero']);
      if (!fe) mal.push(fe === null ? 'La fecha no se entiende' : 'Falta la fecha'); var turno = tu.charAt(0) === 'm' ? 'm' : (tu.charAt(0) === 't' ? 't' : ''); if (!turno) mal.push('El turno debe ser mañana o tarde');
      if (!di.id) mal.push(di.id === null ? 'La dieta “' + di.texto + '” no existe' : 'Falta la dieta'); if (!cor.id) mal.push(cor.id === null ? 'El corral “' + cor.texto + '” no está en la lista' : 'Falta el corral');
      if (pc === null && lb === null) mal.push('Falta el porcentaje o las libras'); if (mal.length) return { ops: [], mal: mal, ojo: [] };
      var reg = c.enCorral(cor.id, fe).length, k = { c: cor.id, n: an === null ? reg : an }; if (an !== null && an !== reg) k.m = 1;
      var com = co.indexOf('lim') === 0 ? 'limpio' : (co.indexOf('much') >= 0 ? 'mucho' : (co.indexOf('poc') >= 0 ? 'poco' : '')), cm = {}; if (com) cm[cor.id] = com;
      var o = { id: U.id('r'), fecha: fe, turno: turno, dieta: di.id, corrales: [k], forma: lb !== null && pc === null ? 'lb' : 'pct', valor: lb !== null && pc === null ? lb : pc, comedero: cm, nota: texto(r['nota']) };
      return { ops: [{ t: 'raciones', o: o }], mal: mal, ojo: c.avisoRacion(o) };
    } };
  /* Unidad de una compra escrita en Excel: qq, lb, kg, "saco de 25 kg", "paquete 50 lb", "galón de 11.7 lb", "litro de 3.1 lb". */
  function aUnidad(celda) {
    var t = U.norm(celda), s = /(\d+(?:[.,]\d+)?)\s*(kg|kilo|k\b|lb|libra)/.exec(t), tam = s ? Number(s[1].replace(',', '.')) + (s[2].charAt(0) === 'k' ? 'kg' : 'lb') : '';
    if (/sac|bult|paq|bols/.test(t)) return tam ? 'saco:' + tam : 'saco';
    if (/^gal/.test(t)) return tam ? 'gal:' + tam : 'gal';
    if (/^(lt|lit|l\b)/.test(t)) return tam ? 'lt:' + tam : 'lt';
    if (t.charAt(0) === 'k') return 'kg'; if (t.charAt(0) === 'l') return 'lb'; return 'qq';
  }
  P.facturas = { t: 'Facturas y gastos', archivo: 'plantilla-facturas', cols: function () { return ['Fecha', 'Clase', 'Proveedor', 'Número de factura', 'Ingrediente o producto', 'Cantidad', 'Unidad', 'Precio', 'Tipo de gasto', 'Corral', 'Desde', 'Hasta', 'Monto', 'Nota']; },
    ejemplo: function () { return ['05/02/2026', 'ingrediente', '', 'F-1001', 'Maíz Molido', 100, 'qq', 15.5, '', '', '', '', 1550, '']; }, ayuda: 'Clase: ingrediente, producto, tratamiento o general. Unidad: qq, lb, kg, o el saco con su tamaño (“saco de 25 kg”, “saco de 50 lb”), o galón o litro con lo que pesa (“galón de 11.7 lb”, “litro de 3.1 lb”). En “general” llene Tipo de gasto y, si quiere, Desde y Hasta.',
    preparar: function () { return { nuevasListas: {} }; },
    revisar: function (r, ctx) {
      var c = C(), mal = [], ojo = [], ops = [], fe = aFecha(r['fecha']), cl = n(r['clase']), monto = U.num(r['monto']), cant = U.num(r['cantidad']), precio = U.num(r['precio']);
      var clase = cl.indexOf('ing') === 0 ? 'ingrediente' : (cl.indexOf('prod') === 0 ? 'producto' : (cl.indexOf('trat') === 0 || cl.indexOf('med') === 0 ? 'tratamiento' : (cl.indexOf('gen') === 0 || cl.indexOf('gast') === 0 ? 'general' : '')));
      if (!fe) mal.push(fe === null ? 'La fecha no se entiende' : 'Falta la fecha'); if (!clase) mal.push('La clase debe ser ingrediente, producto, tratamiento o general');
      if (monto === null && cant !== null && precio !== null) monto = U.r2(cant * precio); if (monto === null) mal.push('Falta el monto'); if (precio === null && cant && monto !== null) precio = monto / cant;
      var o = { id: U.id('f'), fecha: fe || '', clase: clase, numero: texto(r['numerodefactura']), monto: monto, cantidad: null, unidad: '', precio: null, ingrediente: '', producto: '', alcance: '', tipoGasto: '', desde: '', hasta: '', nota: texto(r['nota']) };
      function lista(campo, nombre, valorCelda) { var x = deLista(nombre, valorCelda); if (x.id === null) { var llave = nombre + '|' + U.norm(x.texto), nu = ctx.nuevasListas[llave]; if (!nu) { nu = ctx.nuevasListas[llave] = { id: U.id('l'), lista: nombre, nombre: x.texto, activo: true }; ops.push({ t: 'listas', o: nu }); } ojo.push('“' + x.texto + '” no está en la lista: se agrega'); o[campo] = nu.id; } else o[campo] = x.id; }
      lista('proveedor', 'proveedores', r['proveedor']);
      if (clase === 'ingrediente') { var ig = deTabla('ingredientes', r['ingredienteoproducto']); if (!ig.id) mal.push(ig.id === null ? 'El ingrediente “' + ig.texto + '” no existe' : 'Falta el ingrediente'); o.ingrediente = ig.id || ''; o.cantidad = cant; o.precio = precio; o.unidad = aUnidad(r['unidad']); if (o.unidad === 'saco') mal.push('Falta de cuánto es el saco (por ejemplo “saco de 25 kg”)'); if (o.unidad === 'gal' || o.unidad === 'lt') mal.push('Falta cuántas libras pesa cada ' + (o.unidad === 'gal' ? 'galón (por ejemplo “galón de 11.7 lb”)' : 'litro (por ejemplo “litro de 3.1 lb”)')); if (cant === null) ojo.push('Sin cantidad: no entra al inventario'); }
      if (clase === 'producto') { var pr = deTabla('productos', r['ingredienteoproducto']); if (!pr.id) mal.push(pr.id === null ? 'El producto “' + pr.texto + '” no existe' : 'Falta el producto'); o.producto = pr.id || ''; o.cantidad = cant; o.precio = precio; }
      if (clase === 'tratamiento') { var co = deLista('corrales', r['corral']); if (co.id === null) mal.push('El corral “' + co.texto + '” no está en la lista'); o.alcance = co.id || 'ceba'; }
      if (clase === 'general') { if (!texto(r['tipodegasto'])) mal.push('Falta el tipo de gasto'); else lista('tipoGasto', 'tiposGasto', r['tipodegasto']); var d = aFecha(r['desde']), hh = aFecha(r['hasta']); if (d === null || hh === null) mal.push('El período no se entiende'); o.desde = d || ''; o.hasta = hh || ''; }
      if (!mal.length) { c.avisoFactura(o).forEach(function (a) { ojo.push(a); }); ops.push({ t: 'facturas', o: o }); } else ops = [];
      return { ops: ops, mal: mal, ojo: ojo };
    } };
  App.PLANTILLAS = P;

  function bajarPlantilla(k) {
    var X = window.XLSX, p = P[k], wb = X.utils.book_new(), cols = p.cols(), ws = X.utils.aoa_to_sheet([cols, p.ejemplo()]);
    ws['!cols'] = cols.map(function (c) { return { wch: Math.max(12, c.length + 4) }; });
    X.utils.book_append_sheet(wb, ws, 'Datos');
    var ay = X.utils.aoa_to_sheet([['Cómo llenar esta plantilla'], [''], ['1. Escriba en la pestaña “Datos”, un renglón por cada cosa.'], ['2. No cambie los títulos de la primera fila.'], ['3. Borre el renglón de ejemplo antes de subirla.'], ['4. Las fechas van día/mes/año, por ejemplo 05/02/2026.'], ['5. ' + p.ayuda], ['6. El programa guarda los renglones en el mismo orden en que están aquí.']]); ay['!cols'] = [{ wch: 90 }];
    X.utils.book_append_sheet(wb, ay, 'Cómo llenarla'); X.writeFile(wb, p.archivo + '.xlsx');
  }
  function leerArchivo(file) {
    return new Promise(function (ok, mal) { var fr = new FileReader(); fr.onerror = function () { mal(new Error('No se pudo leer el archivo.')); };
      fr.onload = function () { try { var wb = window.XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames.indexOf('Datos') >= 0 ? 'Datos' : wb.SheetNames[0]]; ok(window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true, blankrows: false })); } catch (e) { mal(new Error('Ese archivo no se pudo abrir como Excel.')); } };
      fr.readAsArrayBuffer(file); });
  }
  function revisar(k, filas) {
    var p = P[k], enc = (filas[0] || []).map(n), esperadas = p.cols().map(n), faltan = p.cols().filter(function (c, i) { return enc.indexOf(esperadas[i]) < 0; }), ctx = p.preparar(), res = [];
    if (faltan.length === esperadas.length) throw new Error('Ese archivo no parece la plantilla de ' + p.t.toLowerCase() + '. Baje la plantilla y llénela.');
    filas.slice(1).forEach(function (f, i) { if (!f.some(function (c) { return texto(c) !== ''; })) return; var r = {}; enc.forEach(function (e, j) { if (e) r[e] = f[j]; }); var x = p.revisar(r, ctx); x.fila = i + 2; x.celdas = p.cols().map(function (c, j) { var v = r[esperadas[j]]; return v instanceof Date ? U.fFecha(aFecha(v)) : texto(v); }); res.push(x); });
    return { filas: res, faltan: faltan };
  }
  App.revisarExcel = revisar;

  App.registrar('excel', { t: 'Subir Excel', orden: 14, ver: function (yo) { return yo.listas; }, pintar: function (el, est) {
    est.cual = P[est.cual] ? est.cual : 'animales'; var p = P[est.cual], zona = h('div');
    App.titulo(el, 'Subir desde Excel', 'Para pasar muchos datos de una vez. Primero se ve cómo quedaría y usted confirma.');
    el.appendChild(UI.pestanas(Object.keys(P).map(function (k) { return { id: k, t: P[k].t }; }), est.cual, function (t) { est.cual = t; est.rev = null; App.pintar(); }));
    var arch = h('input', { type: 'file', accept: '.xlsx,.xls,.csv', 'aria-label': 'Archivo de Excel', onchange: function () { var file = arch.files[0]; if (!file) return; leerArchivo(file).then(function (filas) { est.rev = revisar(est.cual, filas); est.archivo = file.name; ver(); }).catch(function (e) { est.rev = null; ver(); UI.alerta(e.message, 'No se pudo leer'); }); } });
    el.appendChild(UI.caja('1. Baje la plantilla y llénela', UI.nota(p.ayuda), UI.boton('Bajar plantilla de ' + p.t.toLowerCase(), function () { bajarPlantilla(est.cual); }, 'sec')));
    el.appendChild(UI.caja('2. Escoja el archivo lleno', arch)); el.appendChild(zona);
    function ver() {
      zona.innerHTML = ''; var R = est.rev; if (!R) return;
      var mal = R.filas.filter(function (x) { return x.mal.length; }), ojo = R.filas.filter(function (x) { return !x.mal.length && x.ojo.length; }), bien = R.filas.filter(function (x) { return !x.mal.length; });
      var caja = UI.caja('3. Revise y confirme', h('div.kpis', UI.kpi('Renglones leídos', R.filas.length), UI.kpi('Listos para subir', bien.length, null, 'oro'), UI.kpi('Con algo raro', ojo.length, 'Se suben, pero revise'), UI.kpi('No cuadran', mal.length, 'No se suben', mal.length ? 'rojo' : '')),
        R.faltan.length ? h('div.aviso', 'A la plantilla le faltan estas columnas: ' + R.faltan.join(', ') + '.') : null,
        mal.length ? h('div.aviso.rojo', 'Los renglones en rojo no se suben. Corríjalos en el Excel y súbalos después, o vuelva a subir el archivo completo ya corregido (sin confirmar este).') : null,
        UI.tabla([{ t: 'Fila', n: 1, v: function (x) { return x.fila; } }, { t: 'Cómo está', v: function (x) { return x.mal.length ? [UI.pill('No cuadra', 'rojo'), h('ul.cambio', x.mal.map(function (m) { return h('li', m); }))] : (x.ojo.length ? [UI.pill('Revise', 'oro'), h('ul.cambio', x.ojo.map(function (m) { return h('li', m); }))] : UI.pill('Bien', 'verde')); } }].concat(p.cols().map(function (c, j) { return { t: c, v: function (x) { return x.celdas[j]; } }; })),
          R.filas, { clase: 'chica', claseFila: function (x) { return x.mal.length ? 'marcado' : ''; }, vacio: 'El archivo no trae renglones.' }),
        bien.length ? UI.acciones(UI.boton('Subir los ' + bien.length + ' renglones que están bien', function () {
          var ops = []; bien.forEach(function (x) { ops = ops.concat(x.ops); });
          var avisos = []; ojo.forEach(function (x) { x.ojo.forEach(function (o) { avisos.push('Fila ' + x.fila + ': ' + o); }); });
          UI.confirmar('Se van a subir ' + bien.length + ' renglones de ' + p.t.toLowerCase() + (ojo.length ? ' (' + ojo.length + ' con algo raro)' : '') + (mal.length ? '. ' + mal.length + ' no se suben porque no cuadran' : '') + '. ¿Seguimos?', { si: 'Subir', titulo: 'Confirmar la subida' }).then(function (si) { if (!si) return;
            App.guardar(ops, { origen: 'excel', grupo: U.id('g'), nota: 'Subida desde Excel: ' + (est.archivo || '') + (avisos.length ? ' · Con avisos: ' + avisos.slice(0, 20).join(' | ') : ''), exito: 'Subidos ' + bien.length + ' renglones ✓' }).then(function (ok) { if (ok) { est.rev = null; arch.value = ''; App.pintar(); UI.alerta('Se subieron ' + bien.length + ' renglones. Si algo salió mal, el dueño puede devolver toda la subida desde el historial.', 'Subida lista'); } }); });
        })) : null);
      zona.appendChild(caja);
    }
    ver();
  } });
})();
