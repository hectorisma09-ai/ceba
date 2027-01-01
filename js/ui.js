/* Piezas de pantalla: botones, formularios, tablas, ventanas y avisos. */
(function () {
  'use strict';

  /* h('div.caja', {onclick: f}, 'texto', otroElemento) */
  function h(tag, attrs) {
    var p = tag.split('.'), el = document.createElement(p[0] || 'div');
    if (p.length > 1) el.className = p.slice(1).join(' ');
    var i = 1;
    if (attrs && typeof attrs === 'object' && !(attrs instanceof Node) && !Array.isArray(attrs)) {
      i = 2;
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k]; if (v === null || v === undefined || v === false) return;
        if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k in el && k !== 'list' && k !== 'type') { try { el[k] = v; } catch (e) { el.setAttribute(k, v); } }
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (; i < arguments.length; i++) mete(el, arguments[i]);
    return el;
  }
  function mete(el, k) {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) { k.forEach(function (x) { mete(el, x); }); return; }
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  window.h = h;

  var UI = {}, abiertas = 0, cierres = [];
  UI.cerrarTodo = function () { cierres.slice().forEach(function (c) { c(undefined, true); }); };
  UI.ocupado = function () { return abiertas > 0; };
  UI.alLiberar = function () {};

  /* Icono que le toca a un botón según lo que dice. */
  var ICONO_BOTON = [[/^Imprimir|^Hoja |\(PDF\)$/, 'imprimir'], [/PDF/, 'hoja'], [/Excel|plantilla/i, 'excel'], [/^Borrar/, 'basura'], [/^Corregir|^Cambiar/, 'lapiz'], [/^Devolver/, 'devolver'], [/^Actualizar|^Volver a intentar/, 'refrescar'], [/^Salir/, 'salir']];
  UI.boton = function (texto, accion, clase, ico) {
    var mas = typeof texto === 'string' && texto.slice(0, 2) === '+ ';
    if (mas) { texto = texto.slice(2); ico = 'suma'; }
    if (!ico && typeof texto === 'string') ICONO_BOTON.some(function (x) { if (x[0].test(texto)) { ico = x[1]; return true; } return false; });
    return h('button.btn' + (clase ? '.' + clase.split(' ').join('.') : '') + (mas ? '.con-mas' : ''), { type: 'button', onclick: accion }, ico ? icono(ico) : null, h('span', texto));
  };
  UI.pill = function (texto, color) { return h('span.pill.' + (color || 'gris'), texto); };
  /* Indicador. El número no se parte entre "B/." y la cifra. */
  UI.kpi = function (rotulo, valor, extra, clase) { return h('div.kpi' + (clase ? '.' + clase.split(' ').join('.') : ''), h('small', rotulo), h('span.num', typeof valor === 'string' ? valor.replace(/ /g, '\u00a0') : valor), extra ? h('em', extra) : null); };
  UI.vacio = function (texto) { return h('div.vacio', texto); };
  UI.nota = function (texto, clase) { return h('p.sub' + (clase ? '.' + clase : ''), texto); };
  UI.caja = function (titulo) { var el = h('div.caja', titulo ? h('h3', titulo) : null); for (var i = 1; i < arguments.length; i++) mete(el, arguments[i]); return el; };
  UI.acciones = function () { var el = h('div.acciones'); for (var i = 0; i < arguments.length; i++) mete(el, arguments[i]); return el; };

  /* Aviso corto abajo. */
  UI.toast = function (texto, tipo) {
    tipo = tipo || 'ok';
    var zona = document.getElementById('toasts'), t = h('div.toast.' + tipo, icono(tipo === 'ok' ? 'ok' : (tipo === 'mal' ? 'mal' : 'info')), h('span', String(texto).replace(/\s*✓$/, '')));
    zona.appendChild(t);
    setTimeout(function () { t.classList.add('fuera'); setTimeout(function () { t.remove(); }, 400); }, tipo === 'mal' ? 6000 : 2600);
  };

  /* Ventana. En el celular ocupa toda la pantalla. */
  UI.modal = function (o) {
    var caja = h('div.modal' + (o.ancha ? '.ancha' : '') + (o.chica ? '.chica' : '') + (o.clase ? '.' + o.clase : ''));
    var fondo = h('div.modal-fondo', caja), cerrada = false;
    function cerrar(v, forzar) {
      if (cerrada) return;
      if (!forzar && o.puedeCerrar && o.puedeCerrar(m) === false) return;
      cerrada = true; fondo.remove(); abiertas--; cierres.splice(cierres.indexOf(cerrar), 1);
      if (!document.querySelector('.modal-fondo')) document.body.classList.remove('con-modal');
      if (o.alCerrar) o.alCerrar(v);
      if (abiertas === 0) UI.alLiberar();
    }
    var cuerpo = h('div.modal-cuerpo'), pie = h('div.modal-pie');
    caja.appendChild(h('div.modal-cab', h('h2', o.titulo || ''), o.sinX ? null : h('button.cerrar', { type: 'button', 'aria-label': 'Cerrar', onclick: function () { cerrar(); } }, icono('x'))));
    caja.appendChild(cuerpo); caja.appendChild(pie);
    var m = { el: caja, cuerpo: cuerpo, pie: pie, cerrar: cerrar,
      botones: function (lista) { pie.innerHTML = ''; (lista || []).forEach(function (b) { if (b) pie.appendChild(b instanceof Node ? b : UI.boton(b.texto, function (ev) { b.accion(m, ev.currentTarget); }, b.clase)); }); pie.style.display = lista && lista.length ? '' : 'none'; } };
    mete(cuerpo, typeof o.cuerpo === 'function' ? o.cuerpo(m) : o.cuerpo);
    m.botones(o.botones);
    abiertas++; cierres.push(cerrar); document.body.classList.add('con-modal'); document.body.appendChild(fondo);
    var primero = !o.sinFoco && cuerpo.querySelector('input:not([type=date]):not([type=checkbox]),textarea');
    if (primero && window.innerWidth > 700) primero.focus();
    return m;
  };
  UI.confirmar = function (texto, o) {
    o = o || {};
    return new Promise(function (ok) {
      var listo = false;
      UI.modal({ titulo: o.titulo || 'Confirmar', chica: true, sinX: true, cuerpo: h('p.msg', texto), alCerrar: function () { if (!listo) ok(false); },
        botones: [{ texto: o.no || 'Cancelar', clase: 'sec', accion: function (m) { listo = true; m.cerrar(); ok(false); } }, { texto: o.si || 'Aceptar', clase: o.peligro ? 'rojo' : '', accion: function (m) { listo = true; m.cerrar(); ok(true); } }] });
    });
  };
  UI.alerta = function (texto, titulo) { return new Promise(function (ok) { UI.modal({ titulo: titulo || 'Aviso', chica: true, sinX: true, cuerpo: h('p.msg', texto), alCerrar: ok, botones: [{ texto: 'Entendido', accion: function (m) { m.cerrar(); } }] }); }); };
  /* Sección 6: avisa, no bloquea. Devuelve true si la persona decide guardar así. */
  UI.avisos = function (lista) {
    if (!lista || !lista.length) return Promise.resolve(true);
    return new Promise(function (ok) {
      var listo = false;
      UI.modal({ titulo: 'Revise antes de guardar', chica: true, sinX: true, alCerrar: function () { if (!listo) ok(false); },
        cuerpo: [h('p.msg', 'Al programa le parece raro esto:'), h('ul.avisos', lista.map(function (a) { return h('li', a); })), h('p.sub', 'Puede corregirlo o guardarlo así. Si lo guarda así, queda anotado en el historial.')],
        botones: [{ texto: 'Corregir', clase: 'sec', accion: function (m) { listo = true; m.cerrar(); ok(false); } }, { texto: 'Guardar así', clase: 'maiz', accion: function (m) { listo = true; m.cerrar(); ok(true); } }] });
    });
  };

  /* ---------- Campos ---------- */
  function opcion(o) { return typeof o === 'object' ? o : { id: o, nombre: o }; }
  UI.campo = function (s) {
    var inp, el, c = { spec: s }, valorChips = s.valor;
    var rot = s.t ? h('label', { title: s.t }, s.t, s.req ? h('b.req', ' *') : null) : null;
    function cambio() { if (el) el.classList.remove('falta'); if (s.alCambiar) s.alCambiar(c.get(), c); }
    if (s.tipo === 'lista') {
      inp = h('select', { onchange: function () {
        if (inp.value === '__nuevo__') {
          inp.value = c.ultimo || '';
          Promise.resolve(s.agregar()).then(function (nuevo) { if (nuevo) { c.opciones(typeof s.opciones === 'function' ? s.opciones() : s.opciones, nuevo); cambio(); } });
          return;
        }
        c.ultimo = inp.value; cambio();
      } });
      c.opciones = function (lista, valor) {
        inp.innerHTML = '';
        if (!s.sinVacio) inp.appendChild(h('option', { value: '' }, s.vacio || '— Escoja —'));
        (lista || []).forEach(function (o) { o = opcion(o); inp.appendChild(h('option', { value: o.id }, o.nombre)); });
        if (s.agregar) inp.appendChild(h('option', { value: '__nuevo__' }, '+ Agregar a la lista…'));
        if (valor !== undefined && valor !== null) inp.value = valor;
        if (inp.selectedIndex < 0) inp.selectedIndex = 0;
        c.ultimo = inp.value;
      };
      c.opciones(typeof s.opciones === 'function' ? s.opciones() : s.opciones, s.valor);
      c.get = function () { return inp.value === '__nuevo__' ? '' : inp.value; };
      c.set = function (v) { inp.value = v === null || v === undefined ? '' : v; c.ultimo = inp.value; };
    } else if (s.tipo === 'chips' || s.tipo === 'multi') {
      var multi = s.tipo === 'multi';
      valorChips = multi ? (s.valor || []).slice() : (s.valor === undefined ? '' : s.valor);
      inp = h('div.chips');
      c.opciones = function (lista) {
        inp.innerHTML = '';
        (lista || []).forEach(function (o) {
          o = opcion(o);
          var on = multi ? valorChips.indexOf(o.id) >= 0 : valorChips === o.id;
          inp.appendChild(h('button.chip-op' + (on ? '.on' : ''), { type: 'button', onclick: function () {
            if (multi) { var i = valorChips.indexOf(o.id); if (i >= 0) valorChips.splice(i, 1); else valorChips.push(o.id); }
            else valorChips = (valorChips === o.id && s.opcional) ? '' : o.id;
            c.opciones(lista); cambio();
          } }, o.nombre, o.extra ? h('small', ' ' + o.extra) : null));
        });
        if (!(lista || []).length) inp.appendChild(h('i.gris', s.sinOpciones || 'No hay opciones en la lista.'));
      };
      c.opciones(typeof s.opciones === 'function' ? s.opciones() : s.opciones);
      c.get = function () { return multi ? valorChips.slice() : valorChips; };
      c.set = function (v) { valorChips = multi ? (v || []).slice() : v; c.opciones(typeof s.opciones === 'function' ? s.opciones() : s.opciones); };
    } else if (s.tipo === 'nota') {
      inp = h('textarea', { rows: s.filas || 2, placeholder: s.ej || '', oninput: cambio }); inp.value = s.valor || '';
      c.get = function () { return inp.value.trim(); }; c.set = function (v) { inp.value = v || ''; };
    } else {
      var num = s.tipo === 'num' || s.tipo === 'entero' || s.tipo === 'dinero';
      var visto = null, siCambio = function () { if (inp.value === visto) return; visto = inp.value; cambio(); };   /* una sola vez por cada cambio */
      inp = h('input', { type: s.tipo === 'fecha' ? 'date' : (s.tipo === 'clave' ? 'password' : 'text'), placeholder: s.ej || '', oninput: siCambio, onchange: siCambio,
        inputmode: s.tipo === 'entero' ? 'numeric' : (num ? 'decimal' : null), autocomplete: s.tipo === 'clave' ? 'new-password' : 'off', autocapitalize: s.mayus ? 'characters' : null, enterkeyhint: s.enter ? 'done' : null });
      if (s.grande) inp.classList.add('grande');
      inp.value = (s.valor === null || s.valor === undefined) ? '' : s.valor; visto = inp.value;
      c.get = function () { if (num) return U.num(inp.value); return inp.value.trim(); };
      c.set = function (v) { inp.value = (v === null || v === undefined) ? '' : v; visto = inp.value; };
      if (s.alEnter) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); s.alEnter(c); } });
    }
    if (s.soloLeer) inp.disabled = true;
    /* Un rótulo largo ocupa todo el ancho para que no se parta en dos renglones. */
    el = h('div.campo' + (s.ancho ? '.full' : '') + (s.corto ? '.corto' : '') + (s.t && s.t.length > 22 ? '.larga' : ''), rot, inp, s.ayuda ? h('small.ayuda', s.ayuda) : null);
    c.el = el; c.inp = inp;
    c.vacio = function () { var v = c.get(); return v === null || v === '' || (Array.isArray(v) && !v.length); };
    c.marca = function () { el.classList.add('falta'); };
    c.ver = function (si) { el.style.display = si ? '' : 'none'; c.oculto = !si; };
    c.rotulo = function (t) { if (!rot) return; rot.firstChild.nodeValue = t; rot.title = t; el.classList.toggle('larga', t.length > 22); };
    c.foco = function () { if (inp.focus) { inp.focus(); if (inp.select) inp.select(); } };
    return c;
  };
  /* Formulario: UI.form([{id:'fecha', t:'Fecha', tipo:'fecha', req:true}, ...]) */
  UI.form = function (campos) {
    var f = { c: {}, el: h('div.form') };
    campos.forEach(function (s) { if (!s) return; if (s instanceof Node) { f.el.appendChild(s); return; } var c = UI.campo(s); f.c[s.id] = c; f.el.appendChild(c.el); });
    /* Devuelve lo escrito, o null si falta algo obligatorio (y lo marca en rojo). */
    f.leer = function () {
      var o = {}, falta = null;
      Object.keys(f.c).forEach(function (k) { var c = f.c[k]; if (c.oculto) return; o[k] = c.get(); if (c.spec.req && c.vacio()) { c.marca(); if (!falta) falta = c; } });
      if (falta) { UI.toast('Falta llenar: ' + (falta.spec.t || 'un dato'), 'mal'); if (falta.el.scrollIntoView) falta.el.scrollIntoView({ block: 'center' }); return null; }
      return o;
    };
    return f;
  };

  /* Tabla. cols: [{t:'Fecha', v: fila => texto o elemento, n: true si es número}] */
  UI.tabla = function (cols, filas, o) {
    o = o || {};
    if (!filas.length) return UI.vacio(o.vacio || 'Todavía no hay nada anotado.');
    cols = cols.filter(Boolean);
    var tb = h('tbody');
    filas.forEach(function (f, i) {
      var tr = h('tr' + (o.alTocar ? '.toca' : '') + (o.claseFila && o.claseFila(f) ? '.' + o.claseFila(f) : ''), cols.map(function (c) { var td = h('td' + (c.n ? '.n' : '') + (c.cls ? '.' + c.cls : ''), { 'data-t': c.t || null }, c.v(f, i)); if (!td.textContent.trim() && !td.querySelector('button,input,select,svg,img')) td.classList.add('nada'); return td; }));
      if (o.alTocar) tr.addEventListener('click', function () { o.alTocar(f); });
      tb.appendChild(tr);
    });
    if (o.pie) tb.appendChild(h('tr.total', o.pie.map(function (x, i) { var nada = x === null || x === undefined || x === ''; return h('td' + (cols[i] && cols[i].n ? '.n' : '') + (nada ? '.nada' : ''), { 'data-t': cols[i] && cols[i].t || null }, nada ? '' : x); })));
    /* Las tablas anchas (4 columnas o más) se ven como tarjetas en el celular. */
    var fichas = o.fichas === undefined ? cols.length >= 4 : o.fichas;
    return h('div.tw' + (fichas ? '.fichas' : ''), h('table' + (o.clase ? '.' + o.clase : ''), h('thead', h('tr', cols.map(function (c) { return h('th' + (c.n ? '.n' : ''), c.t); }))), tb));
  };
  /* Lista larga por partes, con botón "Ver más". */
  /* Con "alFinal" se muestra el final de la lista (lo más reciente cuando va de antiguo a reciente) y el botón de arriba trae lo anterior. */
  UI.porPartes = function (filas, pintar, paso, alFinal) {
    paso = paso || 60; var n = paso, zona = h('div');
    function ver() {
      zona.innerHTML = ''; var falta = filas.length - n, mas = function () { n += paso * 2; ver(); };
      if (alFinal && falta > 0) zona.appendChild(UI.boton('Ver anteriores (' + falta + ' más)', mas, 'sec ancho'));
      zona.appendChild(pintar(alFinal ? filas.slice(Math.max(0, falta)) : filas.slice(0, n)));
      if (!alFinal && falta > 0) zona.appendChild(UI.boton('Ver más (' + falta + ' más)', mas, 'sec ancho'));
    }
    ver(); return zona;
  };
  /* Pestañas dentro de una pantalla. */
  UI.pestanas = function (lista, activa, alCambiar) {
    return h('div.subtabs', lista.map(function (p) { return h('button' + (p.id === activa ? '.on' : ''), { type: 'button', onclick: function () { alCambiar(p.id); } }, p.t); }));
  };
  /* Si lo que se quiere abrir tarda, muestra "un momento". */
  UI.espera = function (boton, promesa) {
    var antes = boton ? Array.prototype.slice.call(boton.childNodes) : []; if (boton) { boton.disabled = true; boton.textContent = 'Un momento…'; }
    var fin = function () { if (boton) { boton.disabled = false; boton.textContent = ''; antes.forEach(function (n) { boton.appendChild(n); }); } };
    return promesa.then(function (x) { fin(); return x; }, function (e) { fin(); throw e; });
  };

  /* ---------- Tema claro u oscuro ---------- */
  UI.tema = function () { return document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'oscuro' : 'claro'; };
  UI.alTema = function () {};
  function ponerTema(t) {
    document.documentElement.setAttribute('data-tema', t);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', t === 'oscuro' ? '#143d2f' : '#15694a');
    Array.prototype.forEach.call(document.querySelectorAll('button.tema'), pintaBotonTema);
    UI.alTema(t);
  }
  function pintaBotonTema(b) { var osc = UI.tema() === 'oscuro'; b.innerHTML = ''; b.appendChild(icono(osc ? 'sol' : 'luna')); b.setAttribute('aria-label', osc ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); b.title = osc ? 'Modo claro' : 'Modo oscuro'; }
  /* Botón de sol o luna: lo fuerza a mano y lo deja guardado en este aparato. */
  UI.botonTema = function () {
    var b = h('button.tema', { type: 'button', onclick: function () { var t = UI.tema() === 'oscuro' ? 'claro' : 'oscuro'; try { localStorage.setItem('ceba_tema', t); } catch (e) {} ponerTema(t); } });
    pintaBotonTema(b); return b;
  };
  /* Si la persona no ha escogido, sigue al aparato cuando este cambia. */
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)'), sigue = function (e) { var g = null; try { g = localStorage.getItem('ceba_tema'); } catch (x) {} if (g !== 'claro' && g !== 'oscuro') ponerTema(e.matches ? 'oscuro' : 'claro'); };
    if (mq.addEventListener) mq.addEventListener('change', sigue); else if (mq.addListener) mq.addListener(sigue);
  }
  window.UI = UI;
})();
