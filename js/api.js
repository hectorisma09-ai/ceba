/* Habla con la hoja de Google: entrar, traer lo nuevo y guardar. */
(function () {
  'use strict';
  var LL_TOKEN = 'ceba_token';
  var token = '';
  try { token = localStorage.getItem(LL_TOKEN) || ''; } catch (e) {}
  var vers = {}, enCurso = 0;
  var Api = { DB: {}, yo: null, ultima: null, sinSenal: false, alCambiar: function () {}, alEstado: function () {}, alSalir: function () {} };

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

  /* Mete en la memoria de la página lo que mandó la hoja. Devuelve true si algo cambió. */
  function aplicar(res) {
    var cambio = false;
    if (res.yo) { if (!Api.yo || Api.yo.perfil !== res.yo.perfil || Api.yo.nombre !== res.yo.nombre) cambio = true; Api.yo = res.yo; }
    Object.keys(res.datos || {}).forEach(function (t) {
      var v = res.v[t] || 0;
      if (vers[t] !== undefined && v < vers[t]) return;            /* una respuesta vieja no pisa una nueva */
      var d = res.datos[t], cols = d.cols;
      Api.DB[t] = d.filas.map(function (f) { var o = {}; for (var i = 0; i < cols.length; i++) o[cols[i]] = f[i]; return o; });
      vers[t] = v; cambio = true;
    });
    Api.ultima = new Date();
    return cambio;
  }
  function conSesion(p) { p.token = token; p.v = vers; return p; }
  function atrapar(e) {
    if (e.cod === 'sesion') { Api.olvidar(); Api.alSalir(e.aviso); }
    throw e;
  }

  Api.hayToken = function () { return !!token; };
  Api.olvidar = function () { token = ''; vers = {}; Api.DB = {}; Api.yo = null; try { localStorage.removeItem(LL_TOKEN); } catch (e) {} };

  Api.entrar = function (clave) {
    return llamar({ a: 'entrar', clave: clave }).then(function (res) {
      token = res.token; try { localStorage.setItem(LL_TOKEN, token); } catch (e) {}
      vers = {}; Api.DB = {}; aplicar(res); estado(false); Api.alCambiar(); return res;
    });
  };
  Api.salir = function () { var t = token; Api.olvidar(); return t ? llamar({ a: 'salir', token: t }, 8000).catch(function () {}) : Promise.resolve(); };

  /* Trae lo que anotaron los demás. Si nada cambió, la hoja responde casi vacío. */
  Api.sync = function () {
    if (!token) return Promise.resolve(false);
    return llamar(conSesion({ a: 'sync' }), 30000).then(function (res) { var c = aplicar(res); estado(false); if (c) Api.alCambiar(); return c; },
      function (e) { if (e.red) estado(true); return atrapar(e); });
  };
  /* Guarda. La promesa solo se cumple si la hoja confirmó que guardó. */
  Api.guardar = function (ops, extra) {
    var p = conSesion({ a: 'guardar', ops: ops });
    if (extra) { if (extra.nota) p.nota = extra.nota; if (extra.grupo) p.grupo = extra.grupo; if (extra.origen) p.origen = extra.origen; }
    return llamar(p, 90000).then(function (res) { aplicar(res); estado(false); Api.alCambiar(); return res; }, function (e) { if (e.red) estado(true); return atrapar(e); });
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
    document.addEventListener('visibilitychange', function () { if (!document.hidden && token && !enCurso) Api.sync().catch(function () {}); });
    window.addEventListener('online', function () { if (token) Api.sync().catch(function () {}); });
  };
  window.Api = Api;
})();
