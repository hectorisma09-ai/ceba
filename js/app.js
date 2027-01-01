/* Armazón del programa: entrada con clave, encabezado con los logos, menú y guardado. */
(function () {
  'use strict';
  /* El hierro original es verde oscuro: va en el papel (PDF y hojas). Sobre el encabezado verde va su versión clara. */
  var LOGO_HIERRO = 'IMG_3440.png', LOGO_TORO = 'IMG_3465.png', LOGO_HIERRO_CLARO = 'iconos/hierro-claro.png';
  var App = { secciones: [], est: {}, seccion: 'inicio', C: null, DB: {}, yo: null, pendiente: false, LOGO_HIERRO: LOGO_HIERRO, LOGO_TORO: LOGO_TORO, LOGO_HIERRO_CLARO: LOGO_HIERRO_CLARO };
  var ICONOS = { inicio: 'casa', racion: 'racion', pesajes: 'pesajes', animales: 'animales', entradas: 'entradas', movimientos: 'movimientos', dietas: 'dietas', sanitario: 'sanitario', facturas: 'facturas', inventario: 'inventario', salidas: 'salidas', reportes: 'reportes', listas: 'listas', excel: 'excel', mas: 'ajustes' };
  var $ = function (id) { return document.getElementById(id); };

  App.registrar = function (id, def) { def.id = id; App.secciones.push(def); App.est[id] = App.est[id] || {}; };
  App.nombre = function () { var n = App.C ? App.C.aj('nombrePrograma') : null; if (!n) { try { n = localStorage.getItem('ceba_nombre'); } catch (e) {} } return n || 'Control de Ceba'; };

  /* Los dos logos juntos, el hierro a la izquierda y el toro a la derecha, con el nombre en el centro. */
  App.marca = function (clase, abajo) {
    return h('div.marca.' + clase,
      h('img.logo', { src: LOGO_HIERRO_CLARO, alt: 'Hierro de la finca' }),
      h('div.marca-txt', h('div.eyebrow', 'Ceba estabulada'), h('h1', App.nombre()), abajo || null),
      h('img.logo', { src: LOGO_TORO, alt: 'Toro de la ceba' }), UI.botonTema());
  };

  /* ---------- Entrada: solo pide la clave ---------- */
  function pintarEntrada(mensaje) {
    UI.cerrarTodo(); document.querySelectorAll('.falla-fondo,.velo,.toast').forEach(function (x) { x.remove(); });
    document.body.classList.remove('dentro');
    var error = h('p.error', mensaje || ''), clave = h('input.grande', { type: 'password', placeholder: 'Clave', autocomplete: 'current-password', 'aria-label': 'Clave' });
    var btn = UI.boton('Entrar', entrar, 'ancho');
    function entrar() {
      var v = clave.value.trim(); if (!v) { error.textContent = 'Escriba su clave.'; clave.focus(); return; }
      error.textContent = '';
      UI.espera(btn, Api.entrar(v)).then(function () { pintarTodo(); }, function (e) { error.textContent = e.aviso || 'No se pudo entrar.'; clave.value = ''; clave.focus(); });
    }
    clave.addEventListener('keydown', function (e) { if (e.key === 'Enter') entrar(); });
    var caja = $('entrada'); caja.innerHTML = '';
    var hu = Api.huerfanos();
    caja.appendChild(h('div.entrada-caja', App.marca('grande'), h('div.entrada-form', clave, btn, error,
      hu ? h('p.entrada-aviso', icono('info'), 'En este aparato ' + (hu.n === 1 ? 'quedó 1 cambio' : 'quedaron ' + hu.n + ' cambios') + ' sin guardar' + (hu.de ? ' de ' + hu.de : '') + '. Se ' + (hu.n === 1 ? 'guarda' : 'guardan') + ' cuando ' + (hu.de || 'esa persona') + ' entre con su clave.') : null)));
    $('app').style.display = 'none'; caja.style.display = '';
  }

  /* ---------- Dentro ---------- */
  function armar() {
    App.DB = Api.DB;
    App.C = CebaCalc.crearCalc(Api.DB);
    var p = Api.yo ? Api.yo.perfil : '';
    App.yo = { nombre: Api.yo ? Api.yo.nombre : '', perfil: p, d: p === 'd', b: p === 'b', e: p === 'e', c: p === 'c', anota: p === 'd' || p === 'e' || p === 'c', dinero: p === 'd' || p === 'b', listas: p === 'd' || p === 'e' };
    try { localStorage.setItem('ceba_nombre', App.C.aj('nombrePrograma')); } catch (e) {}
    document.title = App.nombre();
  }
  function visibles() { return App.secciones.filter(function (s) { return !s.ver || s.ver(App.yo); }).sort(function (a, b) { return (a.orden || 99) - (b.orden || 99); }); }
  function pintarTodo() {
    armar();
    document.body.classList.add('dentro');
    $('entrada').style.display = 'none'; $('entrada').innerHTML = ''; $('app').style.display = '';
    var cab = $('cabecera'); cab.innerHTML = '';
    cab.appendChild(App.marca('cab'));
    cab.appendChild(h('div.estado', h('span.senal', { id: 'senal' }), h('span', App.yo.nombre, ' · ', h('button.lnk', { type: 'button', onclick: salir }, 'Salir'))));
    var vis = visibles(); if (!vis.some(function (s) { return s.id === App.seccion; })) App.seccion = 'inicio';
    /* Pantallas anchas: todas las partes arriba. */
    var nav = $('menu'); nav.innerHTML = '';
    vis.forEach(function (s) { nav.appendChild(h('button', { type: 'button', role: 'tab', 'data-s': s.id, 'aria-selected': 'false', onclick: function () { App.ir(s.id); } }, s.t)); });
    /* Celular: barra de abajo con las partes principales y "Más" para el resto. */
    var barra = $('barra'); barra.innerHTML = '';
    var cabenTodas = vis.length <= 5, principales = cabenTodas ? vis : vis.slice(0, 4);
    resto = cabenTodas ? [] : vis.slice(4);
    principales.forEach(function (s) { barra.appendChild(h('button', { type: 'button', 'data-s': s.id, onclick: function () { App.ir(s.id); } }, icono(ICONOS[s.id] || 'listas'), h('span', s.t))); });
    if (resto.length) barra.appendChild(h('button', { type: 'button', 'data-s': '__mas', 'aria-label': 'Más partes del programa', onclick: abrirMas }, icono('mas'), h('span', 'Más')));
    marcarMenu(); senal(); App.pintar();
  }
  var resto = [];
  function marcarMenu() {
    var id = App.seccion, enResto = resto.some(function (s) { return s.id === id; });
    Array.prototype.forEach.call($('menu').children, function (b) { b.setAttribute('aria-selected', b.getAttribute('data-s') === id ? 'true' : 'false'); });
    Array.prototype.forEach.call($('barra').children, function (b) { var s = b.getAttribute('data-s'); b.classList.toggle('on', s === id || (s === '__mas' && enResto)); });
  }
  function abrirMas() {
    var m = UI.modal({ titulo: 'Más', chica: true, clase: 'abajo', sinFoco: true, cuerpo: h('div.mas-lista',
      resto.map(function (s) { return h('button' + (s.id === App.seccion ? '.on' : ''), { type: 'button', 'data-s': s.id, onclick: function () { m.cerrar(); App.ir(s.id); } }, icono(ICONOS[s.id] || 'listas'), h('span', s.t)); }),
      h('button.rojo', { type: 'button', onclick: function () { m.cerrar(); salir(); } }, icono('salir'), h('span', 'Salir'))) });
  }
  App.ir = function (id, datos) {
    App.seccion = id; App.est[id].fresco = true; if (datos) Object.assign(App.est[id], datos);
    marcarMenu();
    App.pintar(); window.scrollTo(0, 0);
  };
  App.pintar = function () {
    App.pendiente = false;
    var s = App.secciones.filter(function (x) { return x.id === App.seccion; })[0], v = $('vista');
    if (!s) return;
    var alto = window.scrollY;
    v.innerHTML = '';
    try { s.pintar(v, App.est[s.id]); } catch (e) { console.error(e); v.appendChild(h('div.aviso.rojo', 'Esta pantalla tuvo un problema al mostrarse: ' + e.message)); }
    window.scrollTo(0, alto);
  };
  /* Cuando llega algo nuevo de la hoja: se muestra, pero sin borrar lo que alguien está escribiendo. */
  function refrescar() {
    armar();
    if (!document.body.classList.contains('dentro')) return;
    var a = document.activeElement, escribiendo = a && $('vista').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if (UI.ocupado() || escribiendo || App.ocupada) { App.pendiente = true; return; }
    App.pintar();
  }
  UI.alLiberar = function () { if (App.pendiente) setTimeout(function () { if (!UI.ocupado() && App.pendiente) App.pintar(); }, 50); };
  document.addEventListener('focusout', function () { setTimeout(function () { if (App.pendiente && !UI.ocupado() && !App.ocupada) { var a = document.activeElement; if (!(a && $('vista').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) App.pintar(); } }, 300); });

  function senal() {
    var el = $('senal'); if (!el) return;
    var hora = Api.ultima ? (Api.ultima.getHours() < 10 ? '0' : '') + Api.ultima.getHours() + ':' + (Api.ultima.getMinutes() < 10 ? '0' : '') + Api.ultima.getMinutes() : '';
    var n = Api.pendientes(), par = Api.parada();
    el.className = 'senal' + (Api.sinSenal || par ? ' mal' : (n || Api.actualizando ? ' obra' : '')) + (par ? ' toca' : '');
    el.textContent = par ? (n === 1 ? '1 cambio sin guardar' : n + ' cambios sin guardar') + ' · toque aquí'
      : (Api.sinSenal ? 'Sin señal: no se está actualizando' : (n ? 'Guardando…' : (Api.actualizando ? 'Actualizando…' : 'Al día ' + hora)));
    el.onclick = par ? function () { avisarFallo(par.x, par.e); } : null;
  }
  function salir() {
    var n = Api.pendientes();
    UI.confirmar(n ? 'Hay ' + (n === 1 ? '1 cambio que todavía no se ha guardado' : n + ' cambios que todavía no se han guardado') + ' en la hoja. Si sale ahora, se ' + (n === 1 ? 'pierde' : 'pierden') + '.' : '¿Salir del programa en este aparato?', { si: n ? 'Salir y perderlos' : 'Salir' })
      .then(function (si) { if (si) { Api.salir(); pintarEntrada(''); } });
  }

  /* ---------- Guardar: nunca dice "guardado" si la hoja no lo confirmó ---------- */
  /* Lo de todos los días se ve de una vez y se confirma con la hoja por detrás (arriba dice "Guardando…" y después "Guardado").
     Lo delicado o lo grande (claves, ajustes, subidas de Excel) espera a la hoja con la pantalla detenida, como siempre. */
  var ESPERAN = { personas: 1, ajustes: 1 };
  var QUE = { raciones: 'una ración', pesajes: 'un pesaje', facturas: 'una factura o gasto', animales: 'un animal', entradas: 'una entrada', entradasPrecio: 'el precio de una entrada', preciosAnimal: 'el precio de un animal', cambios: 'un cambio de corral',
    muertes: 'una muerte', conteos: 'un conteo', aplicaciones: 'un paquete aplicado', tratamientos: 'un tratamiento', inventario: 'un conteo de inventario', salidas: 'una salida', ventas: 'una venta', dietas: 'una dieta', listas: 'una lista',
    ingredientes: 'un ingrediente', productos: 'un producto', paquetes: 'un paquete', compradores: 'un comprador' };
  function avisarFallo(x, e) {
    if (document.querySelector('.falla-fondo')) return;
    var red = !!e.red, que = x.que || QUE[x.ops[0].t] || 'un cambio';
    var caja = h('div.falla', h('b', icono('mal'), 'NO SE GUARDÓ'), h('p', e.aviso),
      h('p.chico', red ? 'Lo que anotó (' + que + ') quedó apuntado en este aparato. Se vuelve a intentar solo cuando haya señal. No salga del programa hasta que arriba diga “Al día”.'
        : 'La hoja no aceptó lo que anotó (' + que + '). Puede volver a intentar, o quitarlo y anotarlo otra vez.'),
      h('div.acciones', red ? UI.boton('Entendido', function () { fondo.remove(); }, 'sec') : UI.boton('Quitar lo anotado', function () { fondo.remove(); Api.descartar(); UI.toast('Se quitó lo que no se pudo guardar.', 'mal'); }, 'sec rojo'),
        UI.boton('Volver a intentar', function () { fondo.remove(); Api.reintentar(); }, 'maiz')));
    var fondo = h('div.falla-fondo', caja); document.body.appendChild(fondo);
  }
  Api.alGuardado = function (x) { UI.toast(x.exito || 'Guardado ✓', 'ok'); };
  Api.alFallo = function (x, e) { if (x.avisado && e.red) return; x.avisado = true; avisarFallo(x, e); };
  App.guardar = function (ops, o) {
    o = o || {};
    var espera = o.espera || o.origen === 'excel' || ops.length > 60 || ops.some(function (op) { return ESPERAN[op.t]; });
    if (!espera && Api.encolar(ops, { nota: o.nota, grupo: o.grupo, origen: o.origen, exito: o.exito, que: o.que })) return Promise.resolve(true);
    return new Promise(function (listo) {
      function intento() {
        var velo = h('div.velo', h('div.velo-caja', 'Guardando…')); document.body.appendChild(velo);
        Api.guardar(ops, { nota: o.nota, grupo: o.grupo, origen: o.origen }).then(function () {
          velo.remove(); UI.toast(o.exito || 'Guardado ✓', 'ok'); listo(true);
        }, function (e) {
          velo.remove();
          if (e.cod === 'sesion') { listo(false); return; }
          var caja = h('div.falla', h('b', icono('mal'), 'NO SE GUARDÓ'), h('p', e.aviso), h('p.chico', e.red ? 'Lo que escribió sigue en la pantalla. Revise la señal y vuelva a intentar.' : 'Lo que escribió sigue en la pantalla.'),
            h('div.acciones', UI.boton('Cerrar', function () { fondo.remove(); listo(false); }, 'sec'), UI.boton('Volver a intentar', function () { fondo.remove(); intento(); }, 'maiz')));
          var fondo = h('div.falla-fondo', caja); document.body.appendChild(fondo);
        });
      }
      intento();
    });
  };
  /* Avisos de la sección 6 y después guardar. Devuelve true solo si quedó guardado. */
  App.guardarConAvisos = function (avisos, ops, o) {
    o = o || {};
    return UI.avisos(avisos).then(function (si) {
      if (!si) return false;
      if (avisos && avisos.length) o.nota = 'Guardado con aviso: ' + avisos.join(' | ');
      return App.guardar(ops, o);
    });
  };
  App.borrar = function (tabla, id, texto, extra) {
    return UI.confirmar(texto || '¿Borrar este registro? Queda en el historial y se puede devolver.', { si: 'Borrar', peligro: true, titulo: 'Borrar' }).then(function (si) {
      if (!si) return false;
      return App.guardar([{ t: tabla, id: id, borrar: true }].concat(extra || []), { exito: 'Borrado. Se puede devolver desde el historial.' });
    });
  };
  /* Agregar una opción a una lista sin salir de donde uno está (Dueño y Encargado). */
  App.agregarALista = function (lista, titulo) {
    return new Promise(function (ok) {
      var f = UI.form([{ id: 'nombre', t: 'Nombre', req: true, ancho: true }]), hecho = false;
      UI.modal({ titulo: titulo || 'Agregar a la lista', chica: true, cuerpo: f.el, alCerrar: function () { if (!hecho) ok(null); },
        botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Agregar', accion: function (m) {
          var v = f.leer(); if (!v) return;
          var ya = App.C.buscaLista(lista, v.nombre);
          if (ya && ya.activo !== false) { hecho = true; m.cerrar(); ok(ya.id); return; }
          var id = ya ? ya.id : U.id('l');
          App.guardar([{ t: 'listas', o: { id: id, lista: lista, nombre: v.nombre, activo: true } }], { exito: 'Agregado a la lista ✓' }).then(function (si) { if (si) { hecho = true; m.cerrar(); ok(id); } });
        } }] });
    });
  };
  /* Campo para escoger de una lista del programa. */
  App.campoLista = function (id, titulo, lista, valor, extra) {
    return Object.assign({ id: id, t: titulo, tipo: 'lista', valor: valor || '', opciones: function () { return App.C.lista(lista, valor); },
      agregar: App.yo.listas ? function () { return App.agregarALista(lista, 'Agregar: ' + titulo.toLowerCase()); } : null }, extra || {});
  };
  App.fechaCorta = function (iso) { return U.fFecha(iso); };

  /* ---------- Arranque ---------- */
  UI.alTema = function () { if (document.body.classList.contains('dentro') && !UI.ocupado()) App.pintar(); };   /* los gráficos toman los colores del tema */
  Api.alCambiar = refrescar;
  Api.alEstado = senal;
  Api.alSalir = function (aviso) { pintarEntrada(aviso === 'Hay que entrar con la clave.' ? '' : aviso); };
  App.iniciar = function () {
    Api.vigilar();
    if (!Api.hayToken()) { pintarEntrada(''); return; }
    $('entrada').innerHTML = ''; $('entrada').appendChild(h('div.entrada-caja', App.marca('grande'), h('p.cargando', 'Abriendo…')));
    /* Si el aparato tiene una copia, abre con ella de una vez y trae lo nuevo por detrás. */
    Api.abrirCopia().then(function (hay) {
      if (hay && Api.yo) {
        Api.actualizando = true; pintarTodo();
        var fin = function () { Api.actualizando = false; senal(); };
        Api.sync().then(fin, fin);
        return;
      }
      Api.sync().then(function () { if (Api.yo) pintarTodo(); else pintarEntrada(''); }, function (e) {
        if (e.cod === 'sesion') return;
        $('entrada').innerHTML = ''; $('entrada').appendChild(h('div.entrada-caja', App.marca('grande'), h('p.error', e.aviso), UI.boton('Volver a intentar', App.iniciar, 'ancho')));
      });
    });
  };
  window.App = App;
  document.addEventListener('DOMContentLoaded', function () { App.iniciar(); });
})();
