/* Habla con la hoja de Google: entrar, traer lo nuevo y guardar.
   Para que el programa abra de una vez, guarda en el aparato una copia de lo último que mandó la hoja.
   Para que anotar sea rápido, lo anotado se ve de inmediato y se confirma con la hoja por detrás;
   mientras la hoja no lo confirme queda apuntado en el aparato como "sin guardar" y nunca se da por guardado. */
(function () {
  'use strict';
  var LL_TOKEN = 'ceba_token';
  var token = '';
  try { token = localStorage.getItem(LL_TOKEN) || ''; } catch (e) {}
  var LL_COLA = 'ceba_cola';
  var vers = {}, enCurso = 0;
  var cola = [], enviando = false, parada = null;     /* cambios que faltan por confirmar con la hoja, en orden */
  var Api = { DB: {}, yo: null, ultima: null, sinSenal: false, actualizando: false, alCambiar: function () {}, alEstado: function () {}, alSalir: function () {}, alGuardado: function () {}, alFallo: function () {} };

  /* ---------- Copia en el aparato (lo último que mandó la hoja) ---------- */
  var BD = null, sinBD = false;
  function bd() {
    return new Promise(function (ok) {
      if (BD || sinBD) return ok(BD);
      try {
        var r = indexedDB.open('ceba', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('copia'); };
        r.onsuccess = function () { BD = r.result; ok(BD); };
        r.onerror = r.onblocked = function () { sinBD = true; ok(null); };
      } catch (e) { sinBD = true; ok(null); }
    });
  }
  function bdHacer(modo, f) {
    return bd().then(function (db) {
      if (!db) return null;
      return new Promise(function (ok) {
        try { var tx = db.transaction('copia', modo), res = f(tx.objectStore('copia')); tx.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; tx.onerror = tx.onabort = function () { ok(null); }; }
        catch (e) { ok(null); }
      });
    });
  }
  function bdPon(pares) { return bdHacer('readwrite', function (st) { pares.forEach(function (x) { st.put(x[1], x[0]); }); }); }
  function bdBorra() { return bdHacer('readwrite', function (st) { st.clear(); }); }
  function bdTodo() { var llaves, valores; return bdHacer('readonly', function (st) { llaves = st.getAllKeys(); valores = st.getAll(); }).then(function () { var o = {}; if (!llaves || !llaves.result) return o; llaves.result.forEach(function (k, i) { o[k] = valores.result[i]; }); return o; }); }
  function marca() { return token.slice(0, 24); }     /* la copia solo vale para la sesión que la guardó */

  function url() { return window.CEBA_URL || ''; }
  function fallo(aviso, red, cod) { var e = new Error(aviso); e.aviso = aviso; e.red = !!red; e.cod = cod || ''; return e; }

  function llamar(cuerpo, ms) {
    if (!url()) return Promise.reject(fallo('Falta conectar la página con la hoja de Google (archivo config.js).', false));
    var ctrl = new AbortController(), reloj = setTimeout(function () { ctrl.abort(); }, ms || 45000);
    enCurso++;
    return fetch(url(), { method: 'POST', body: JSON.stringify(cuerpo), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ctrl.signal, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw fallo('La hoja de Google no respondió (error ' + r.status + ').', true); return r.text(); },
        function () { throw fallo('No hay señal o la hoja de Google no respondió.', true); })
      .then(function (txt) {
        var res; try { res = JSON.parse(txt); } catch (e) { throw fallo('La hoja de Google respondió algo que no se entiende. Revise que el enlace esté activo.', true); }
        if (!res.ok) throw fallo(res.error || 'La hoja de Google no aceptó el cambio.', false, res.cod);
        return res;
      })
      .finally(function () { clearTimeout(reloj); enCurso--; });
  }

  function estado(sinSenal) { if (Api.sinSenal !== sinSenal || !sinSenal) { Api.sinSenal = sinSenal; Api.alEstado(); } }

  function aFilas(d) { var cols = d.cols; return d.filas.map(function (f) { var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i]] = f[i]; return o; }); }
  /* Mete en la memoria de la página lo que mandó la hoja, y lo deja copiado en el aparato. Devuelve true si algo cambió. */
  var srv = null;       /* versión del código de la hoja: si cambia, se trae todo de nuevo */
  function aplicar(res) {
    var cambio = false, copia = [];
    if (res.servidor !== undefined) { if (srv !== null && srv !== res.servidor) { Object.keys(vers).forEach(function (t) { vers[t] = -1; }); setTimeout(function () { Api.sync().catch(function () {}); }, 0); } srv = res.servidor; }
    if (res.yo) { if (!Api.yo || Api.yo.perfil !== res.yo.perfil || Api.yo.nombre !== res.yo.nombre) cambio = true; Api.yo = res.yo; }
    Object.keys(res.datos || {}).forEach(function (t) {
      var v = res.v[t] || 0;
      if (vers[t] !== undefined && v < vers[t]) return;            /* una respuesta vieja no pisa una nueva */
      var d = res.datos[t];
      Api.DB[t] = aFilas(d);
      vers[t] = v; cambio = true;
      copia.push(['t:' + t, { v: v, cols: d.cols, filas: d.filas }]);
    });
    Api.ultima = new Date();
    if (token && Api.yo) { copia.push(['meta', { marca: marca(), yo: Api.yo, ultima: Api.ultima.getTime(), srv: srv }]); bdPon(copia); }
    if (cambio && cola.length) reponer();                          /* lo que falta por confirmar sigue a la vista */
    adoptarCola();
    return cambio;
  }
  /* Al abrir: pone en pantalla la copia del aparato. Devuelve true si había copia de esta misma sesión. */
  Api.abrirCopia = function () {
    if (!token) return Promise.resolve(false);
    return bdTodo().then(function (todo) {
      var meta = todo && todo.meta;
      if (!meta || meta.marca !== marca() || !meta.yo) { if (meta) bdBorra(); return false; }
      Object.keys(todo).forEach(function (k) { if (k.indexOf('t:') !== 0) return; var t = k.slice(2), d = todo[k]; Api.DB[t] = aFilas(d); vers[t] = d.v; });
      Api.yo = meta.yo; Api.ultima = new Date(meta.ultima); srv = meta.srv === undefined ? null : meta.srv;
      adoptarCola();
      return true;
    }, function () { return false; });
  };

  /* ---------- Lo anotado que falta por confirmar ---------- */
  function leerCola() { try { var x = JSON.parse(localStorage.getItem(LL_COLA) || 'null'); return x && Array.isArray(x.items) && x.items.length ? x : null; } catch (e) { return null; } }
  function guardarCola() {
    try { if (cola.length) localStorage.setItem(LL_COLA, JSON.stringify({ de: Api.yo ? Api.yo.nombre : '', items: cola })); else localStorage.removeItem(LL_COLA); return true; }
    catch (e) { return false; }
  }
  /* En un aparato compartido puede haber cambios sin guardar de otra persona: esos no se tocan. */
  function colaAjena() { var x = leerCola(); return !!(x && Api.yo && x.de !== Api.yo.nombre); }
  /* Si en el aparato quedaron cambios sin guardar de esta misma persona, se retoman. */
  function adoptarCola() {
    if (cola.length || !Api.yo || !token) return;
    var x = leerCola(); if (!x || x.de !== Api.yo.nombre) return;
    cola = x.items; reponer(); setTimeout(despachar, 0);
  }
  function fila(t, id) { var l = Api.DB[t] || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }
  /* Pone un cambio en la memoria de la página, como quedará cuando la hoja lo guarde. */
  function poner(ops) {
    ops.forEach(function (op) {
      var l = Api.DB[op.t] ? Api.DB[op.t].slice() : [], id = op.borrar ? op.id : (op.o && op.o.id), i = -1;
      for (var k = 0; k < l.length; k++) if (l[k].id === id) { i = k; break; }
      if (op.borrar) { if (i >= 0) l.splice(i, 1); }
      else if (i >= 0) l[i] = Object.assign({}, l[i], op.o);
      else l.push(Object.assign({}, op.o));
      Api.DB[op.t] = l;
    });
  }
  function reponer() { cola.forEach(function (x) { poner(x.ops); }); }
  function despachar() {
    if (enviando || parada || !cola.length || !token) return;
    var x = cola[0], p = conSesion({ a: 'guardar', ops: x.ops });
    if (x.nota) p.nota = x.nota; if (x.grupo) p.grupo = x.grupo; if (x.origen) p.origen = x.origen;
    enviando = true; Api.alEstado();
    llamar(p, 90000).then(function (res) {
      enviando = false; cola.shift(); guardarCola();
      aplicar(res); estado(false); Api.alCambiar(); Api.alGuardado(x);
      if (cola.length) despachar(); else soltar();
    }, function (e) {
      enviando = false;
      if (e.cod === 'sesion') { Api.olvidar(true); Api.alSalir(e.aviso); return; }   /* lo pendiente se queda apuntado para cuando vuelva a entrar */
      parada = { x: x, e: e }; if (e.red) Api.sinSenal = true; Api.alEstado();
      Api.alFallo(x, e); soltar(e);
    });
  }
  /* Los que esperan a que no quede nada pendiente (por ejemplo, un guardado grande que debe ir después). */
  var esperan = [];
  function soltar(e) { var l = esperan; esperan = []; l.forEach(function (f) { f(e); }); }
  function colaVacia() { return new Promise(function (ok, mal) { if (!cola.length) return ok(); if (parada) return mal(parada.e); esperan.push(function (e) { if (e) mal(e); else ok(); }); despachar(); }); }

  /* Anota un cambio: se ve de una vez y se manda a la hoja por detrás. Devuelve false si el aparato no lo pudo apuntar. */
  Api.encolar = function (ops, extra) {
    if (!token || !Api.yo || (!cola.length && colaAjena())) return false;
    extra = extra || {};
    var x = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ops: ops, nota: extra.nota || '', grupo: extra.grupo || '', origen: extra.origen || '', exito: extra.exito || '', que: extra.que || '',
      antes: ops.map(function (op) { var id = op.borrar ? op.id : (op.o && op.o.id), i = fila(op.t, id); return { t: op.t, id: id, f: i >= 0 ? Api.DB[op.t][i] : null }; }) };
    cola.push(x);
    if (!guardarCola()) { cola.pop(); guardarCola(); return false; }
    poner(ops); Api.alCambiar(); Api.alEstado(); despachar();
    return true;
  };
  Api.pendientes = function () { return cola.length; };
  Api.guardando = function () { return enviando; };
  Api.parada = function () { return parada; };
  /* Cambios sin guardar que dejó otra persona en este aparato (se muestran en la entrada). */
  Api.huerfanos = function () { if (cola.length) return null; var x = leerCola(); return x ? { de: x.de, n: x.items.length } : null; };
  Api.reintentar = function () { if (!cola.length) { parada = null; return; } parada = null; Api.alEstado(); despachar(); };
  /* Quita el primer cambio pendiente (el que la hoja no aceptó) y deja la pantalla como estaba antes de anotarlo. */
  Api.descartar = function () {
    var x = cola.shift(); parada = null; if (!x) return;
    guardarCola();
    x.antes.slice().reverse().forEach(function (a) { var l = (Api.DB[a.t] || []).slice(), i = -1; for (var k = 0; k < l.length; k++) if (l[k].id === a.id) { i = k; break; } if (a.f) { if (i >= 0) l[i] = a.f; else l.push(a.f); } else if (i >= 0) l.splice(i, 1); Api.DB[a.t] = l; vers[a.t] = -1; });
    reponer(); Api.alCambiar(); Api.alEstado();
    if (cola.length) despachar();
    Api.sync().catch(function () {});
  };
  function conSesion(p) { p.token = token; p.v = vers; return p; }
  function atrapar(e) { return atraparSesion(e); }

  Api.hayToken = function () { return !!token; };
  /* Borra del aparato la sesión y la copia. Con "dejarCola", lo que faltaba por guardar se queda apuntado para cuando esa persona vuelva a entrar. */
  Api.olvidar = function (dejarCola) {
    var ajena = colaAjena();
    token = ''; vers = {}; srv = null; Api.DB = {}; Api.yo = null; cola = []; enviando = false; parada = null; Api.actualizando = false; soltar(new Error('salió'));
    try { localStorage.removeItem(LL_TOKEN); if (!dejarCola && !ajena) localStorage.removeItem(LL_COLA); } catch (e) {}
    bdBorra();
  };

  Api.entrar = function (clave) {
    return llamar({ a: 'entrar', clave: clave }).then(function (res) {
      token = res.token; try { localStorage.setItem(LL_TOKEN, token); } catch (e) {}
      vers = {}; Api.DB = {}; cola = []; parada = null; aplicar(res); estado(false); Api.alCambiar(); return res;
    });
  };
  Api.salir = function () { var t = token; Api.olvidar(); return t ? llamar({ a: 'salir', token: t }, 8000).catch(function () {}) : Promise.resolve(); };
  function atraparSesion(e) { if (e.cod === 'sesion') { Api.olvidar(cola.length > 0); Api.alSalir(e.aviso); } throw e; }

  /* Trae lo que anotaron los demás. Si nada cambió, la hoja responde casi vacío. */
  Api.sync = function () {
    if (!token) return Promise.resolve(false);
    return llamar(conSesion({ a: 'sync' }), 30000).then(function (res) { var c = aplicar(res); estado(false); if (c) Api.alCambiar(); if (parada && parada.e.red) Api.reintentar(); return c; },
      function (e) { if (e.red) estado(true); return atrapar(e); });
  };
  /* Guarda esperando a la hoja. La promesa solo se cumple si la hoja confirmó que guardó. Si hay cambios pendientes, primero van esos. */
  Api.guardar = function (ops, extra) {
    return colaVacia().then(function () {
      var p = conSesion({ a: 'guardar', ops: ops });
      if (extra) { if (extra.nota) p.nota = extra.nota; if (extra.grupo) p.grupo = extra.grupo; if (extra.origen) p.origen = extra.origen; }
      return llamar(p, 90000).then(function (res) { aplicar(res); estado(false); Api.alCambiar(); return res; }, function (e) { if (e.red) estado(true); return atrapar(e); });
    }, function () { throw fallo('Hay cambios anteriores que todavía no se han guardado. Primero hay que guardar esos.', false); });
  };
  Api.pedir = function (accion, datos) {
    var p = conSesion(Object.assign({ a: accion }, datos || {}));
    return llamar(p, 90000).then(function (res) { if (res.datos && aplicar(res)) Api.alCambiar(); estado(false); return res; }, function (e) { if (e.red) estado(true); return atrapar(e); });
  };

  /* La pantalla se actualiza sola cada 20 segundos mientras esté a la vista. */
  var reloj = null;
  Api.vigilar = function () {
    if (reloj) return;
    reloj = setInterval(function () { if (token && !document.hidden && !enCurso) Api.sync().catch(function () {}); }, 20000);
    window.addEventListener('beforeunload', function (e) { if (cola.length) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && token && !enCurso) Api.sync().catch(function () {}); });
    window.addEventListener('online', function () { if (token) Api.sync().catch(function () {}); });
  };
  window.Api = Api;
})();
