/* Pantallas: Ración del día, Dietas con ración escalera y hoja de mezcla, y Pesajes. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; };
  var TURNOS = [{ id: 'm', nombre: 'Mañana' }, { id: 't', nombre: 'Tarde' }];
  var TIPOS = [{ id: 'entrada', nombre: 'Entrada' }, { id: 'intermedio', nombre: 'Intermedio' }, { id: 'salida', nombre: 'Salida' }];
  /* Color de cada porcentaje de la escalera: de verde (poco) a dorado (mucho). */
  App.colorPct = function (pc, min, max) { var t = max > min ? (pc - min) / (max - min) : 0; return 'hsl(' + Math.round(152 - t * 114) + ',' + Math.round(62 + t * 20) + '%,' + Math.round(22 + t * 14) + '%)'; };
  var qq = function (lb) { return U.corto(lb / 100, 2); };

  /* ================= RACIÓN DEL DÍA (4.6) ================= */
  App.registrar('racion', { t: 'Ración', orden: 2, pintar: function (el, est) {
    var c = C(), yo = App.yo;
    App.titulo(el, 'Ración del día', 'Lo que se le dio a cada corral, en la mañana y en la tarde.');
    el.appendChild(UI.acciones(yo.anota ? UI.boton('+ Anotar ración', function () { App.editarRacion(null); }) : null, UI.boton('Hoja en blanco para anotar', function () { App.Salida.hojaRaciones(); }, 'sec'),
      yo.listas ? UI.boton('Subir desde Excel', function () { App.ir('excel', { cual: 'raciones' }); }, 'sec') : null));
    var lista = App.recientes(c.racionesCalc()).sort(function (a, b) { return a.r.fecha < b.r.fecha ? 1 : a.r.fecha > b.r.fecha ? -1 : 0; });
    el.appendChild(UI.porPartes(lista, function (parte) {
      return UI.tabla([{ t: 'Fecha', v: function (o) { return [U.fFecha(o.r.fecha), o.x.revisar ? [h('br'), UI.pill('Por revisar', 'oro')] : null]; } }, { t: 'Turno', v: function (o) { return c.TURNOS[o.r.turno] || ''; } }, { t: 'Dieta', v: function (o) { return c.nombre(o.r.dieta); } },
        { t: 'Corrales', v: function (o) { return o.x.corrales.map(function (k) { return c.nombre(k.c) + ' (' + k.n + ')'; }).join(', '); } }, { t: '%', n: 1, v: function (o) { return U.pct(o.x.pct); } }, { t: 'Libras', n: 1, v: function (o) { return h('b', U.lb(o.x.lb)); } },
        { t: 'Lb por animal', n: 1, v: function (o) { return U.lb(o.x.lbPorAnimal); } }, { t: 'Costo', n: 1, v: function (o) { return U.B(o.x.costo); } }, { t: 'Por animal', n: 1, v: function (o) { return U.B(o.x.costoAnimal); } }],
        parte, { vacio: 'Todavía no hay raciones anotadas.', alTocar: yo.anota ? function (o) { App.editarRacion(o.r.id); } : null });
    }, 40));
    if (est.abrir) { est.abrir = false; if (yo.anota) App.editarRacion(null); }
  } });

  App.editarRacion = function (id) {
    var x;
    if (id) x = C().reg('raciones', id);
    else { var ult = DB('raciones')[DB('raciones').length - 1]; x = { id: U.id('r'), fecha: U.hoy(), turno: new Date().getHours() < 12 ? 'm' : 't', dieta: ult ? ult.dieta : '', corrales: [], forma: 'pct', valor: null, comedero: {} }; }
    var filas = {}; (x.corrales || []).forEach(function (k) { filas[k.c] = { n: k.n, m: !!k.m, com: (x.comedero || {})[k.c] || '' }; });
    var zonaCorr = h('div.campo.full'), res = h('div');
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: function () { f.c.corrales.opciones(opCorrales()); verCorrales(); } },
      { id: 'turno', t: 'Turno', tipo: 'chips', opciones: TURNOS, valor: x.turno, req: true, alCambiar: calc },
      { id: 'dieta', t: 'Dieta', tipo: 'lista', req: true, ancho: true, valor: x.dieta, opciones: C().activos('dietas', x.dieta), alCambiar: calc },
      { id: 'corrales', t: 'Corrales (puede escoger varios si es la misma mezcla)', tipo: 'multi', req: true, ancho: true, valor: Object.keys(filas), opciones: opCorrales(), alCambiar: verCorrales },
      zonaCorr,
      { id: 'forma', t: 'Cómo la quiere anotar', tipo: 'chips', ancho: true, valor: x.forma === 'lb' ? 'lb' : 'pct', opciones: [{ id: 'pct', nombre: 'Por porcentaje' }, { id: 'lb', nombre: 'Por libras' }], alCambiar: function (v) { rotValor(); calc(); } },
      { id: 'valor', t: 'Porcentaje de la ración completa', tipo: 'num', req: true, valor: x.valor, grande: true, alCambiar: calc },
      { id: 'nota', t: 'Nota', valor: x.nota, ancho: true }]);
    function fechaF() { var v = f ? f.c.fecha.get() : x.fecha; return U.fechaOk(v) ? v : U.hoy(); }
    function opCorrales() { var fe = fechaF(); return C().corrales().concat(DB('listas').filter(function (l) { return l.lista === 'corrales' && l.activo === false && filas[l.id]; })).map(function (k) { return { id: k.id, nombre: k.nombre, extra: '(' + C().enCorral(k.id, fe).length + ')' }; }); }
    function rotValor() { var lb = f.c.forma.get() === 'lb'; f.c.valor.el.querySelector('label').firstChild.nodeValue = lb ? 'Libras de mezcla que se dieron' : 'Porcentaje de la ración completa'; f.c.valor.inp.placeholder = lb ? 'Ej. 412.5' : 'Ej. 50'; }
    function verCorrales() {
      var ids = f.c.corrales.get(), fe = fechaF(); zonaCorr.innerHTML = '';
      Object.keys(filas).forEach(function (k) { if (ids.indexOf(k) < 0) delete filas[k]; });
      if (ids.length) zonaCorr.appendChild(h('span.rot', 'Animales y comedero de cada corral'));
      ids.forEach(function (k) {
        var reg = C().enCorral(k, fe).length, fila = filas[k] || (filas[k] = { n: reg, m: false, com: '' });
        if (!fila.m) fila.n = reg;
        var n = h('input', { type: 'text', inputmode: 'numeric', value: fila.n, 'aria-label': 'Animales en ' + C().nombre(k), oninput: function () { var v = U.num(n.value); fila.n = v === null ? 0 : v; fila.m = fila.n !== reg; calc(); } });
        var com = h('select', { 'aria-label': 'Comedero de ' + C().nombre(k), onchange: function () { fila.com = com.value; } }, h('option', { value: '' }, 'Comedero: sin anotar'), Object.keys(C().COMEDERO).map(function (q) { return h('option', { value: q }, 'Comedero: ' + C().COMEDERO[q].toLowerCase()); }));
        com.value = fila.com || '';
        zonaCorr.appendChild(h('div.fila-ed', { style: { gridTemplateColumns: '1fr 86px 1.4fr' } }, h('div', h('b', C().nombre(k)), h('small.ayuda', 'El programa tiene ' + reg)), n, com));
      });
      calc();
    }
    function armar() {
      var ids = f.c.corrales.get();
      return { id: x.id, fecha: fechaF(), turno: f.c.turno.get(), dieta: f.c.dieta.get(), forma: f.c.forma.get(), valor: f.c.valor.get(),
        corrales: ids.map(function (k) { var o = { c: k, n: U.n0(filas[k].n) }; if (filas[k].m) o.m = 1; return o; }),
        comedero: ids.reduce(function (m, k) { if (filas[k].com) m[k] = filas[k].com; return m; }, {}), nota: f.c.nota.get() };
    }
    function calc() {
      res.innerHTML = ''; var r = armar(), c = C();
      if (!r.dieta || !r.corrales.length) { res.appendChild(h('div.calc', 'Escoja la dieta y los corrales para ver la cuenta.')); return; }
      var k = c.racion(r);
      res.appendChild(h('div.calc', h('span', 'Animales ', h('b', U.corto(k.animales, 0))), h('span', 'Ración completa ', h('b', U.lb(k.completa) + ' lb')),
        r.valor === null ? h('span', 'Escriba ' + (r.forma === 'lb' ? 'las libras' : 'el porcentaje') + '.') : [h('span', 'Se dan ', h('b', U.lb(k.lb) + ' lb')), h('span', 'Es el ', h('b', U.pct(k.pct))), h('span', 'Por animal ', h('b', U.lb(k.lbPorAnimal) + ' lb')),
          h('span', 'Costo ', h('b', U.B(k.costo))), h('span', 'Por animal ', h('b', U.B(k.costoAnimal)))],
        k.sinPrecio.length ? h('span.alerta', 'Falta el precio de: ' + k.sinPrecio.map(function (i) { return c.nombre(i); }).join(', ') + '.') : null));
      if (r.valor !== null && k.corrales.length > 1) res.appendChild(UI.tabla([{ t: 'Corral', v: function (q) { return c.nombre(q.c); } }, { t: 'Animales', n: 1, v: function (q) { return q.n; } }, { t: 'Libras', n: 1, v: function (q) { return U.lb(q.lb); } }, { t: 'Costo', n: 1, v: function (q) { return U.B(q.costo); } }], k.corrales, { clase: 'chica' }));
      if (r.valor !== null && k.ings.length) res.appendChild(UI.tabla([{ t: 'Ingrediente', v: function (q) { return c.nombre(q.ing); } }, { t: 'Libras', n: 1, v: function (q) { return h('b', U.lb(q.lb)); } }, { t: 'Quintales', n: 1, v: function (q) { return qq(q.lb); } }], k.ings, { clase: 'chica', pie: ['Total', U.lb(k.lb), qq(k.lb)] }));
    }
    rotValor(); verCorrales();
    UI.modal({ titulo: id ? 'Corregir ración' : 'Anotar ración', ancha: true, cuerpo: [f.el, res], botones: App.botonesReg('raciones', id ? x : null, function (m) {
      if (!f.leer()) return; var r = armar(), c = C(), rec = c.receta(r.dieta, r.fecha);
      var avisos = c.avisoRacion(r).concat(rec ? c.avisoDieta(rec.ings) : []);
      App.guardarConAvisos(avisos, [{ t: 'raciones', o: r }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };

  /* ================= DIETAS, ESCALERA Y HOJA DE MEZCLA (4.7) ================= */
  App.registrar('dietas', { t: 'Dietas', orden: 7, pintar: function (el, est) {
    var c = C(), yo = App.yo, hoy = U.hoy();
    if (est.vista === 'escalera') { pintarEscalera(el, est); return; }
    App.titulo(el, 'Dietas', 'La receta de cada mezcla y lo que cuesta hoy.');
    if (yo.d) el.appendChild(UI.acciones(UI.boton('+ Nueva dieta', function () { App.editarDieta(null); })));
    var lista = DB('dietas').filter(function (d) { return d.activo !== false || est.verQuitadas; });
    if (!lista.length) el.appendChild(UI.vacio('Todavía no hay dietas.'));
    el.appendChild(h('div.tarjetas', { style: { gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: '18px' } }, lista.map(function (d) {
      var rec = c.receta(d.id, hoy) || { ings: [], lbAnimal: 0 }, cl = c.costoLbReceta(rec, hoy), suma = c.sumaPct(rec.ings);
      return h('div.dieta', h('div.dieta-top', h('h3', d.nombre + (d.activo === false ? ' (quitada)' : '')), h('div.dieta-precio', cl.faltan.length ? 'Faltan precios' : U.B3(cl.costo) + ' la libra', h('br'), cl.faltan.length ? '' : U.B(cl.costo * 100) + ' el quintal')),
        h('ul', h('li', h('b', 'Ración completa'), h('b', U.lb(rec.lbAnimal) + ' lb por animal')), rec.ings.map(function (i) { var p = c.precioIng(i.ing, hoy); return h('li', h('span', c.nombre(i.ing)), h('span', U.corto(i.pct, 2) + '%' + (p === null ? ' · sin precio' : ' · ' + U.B(p * 100) + ' qq'))); })),
        Math.abs(suma - 100) > 0.005 ? h('div.dieta-alerta', 'Dieta incompleta: suma ' + U.corto(suma, 2) + '%, no 100%.') : null,
        cl.faltan.length ? h('div.dieta-alerta', 'Sin precio: ' + cl.faltan.map(function (i) { return c.nombre(i); }).join(', ') + '.') : null,
        h('div.dieta-pie', UI.boton('Ración escalera', function () { est.vista = 'escalera'; est.dieta = d.id; App.pintar(); window.scrollTo(0, 0); }, 'chico'), UI.boton('Hoja de mezcla', function () { App.hojaMezcla(d.id); }, 'chico sec'),
          yo.d ? UI.boton('Cambiar', function () { App.editarDieta(d.id); }, 'chico sec') : null));
    })));
    if (DB('dietas').some(function (d) { return d.activo === false; })) el.appendChild(h('button.lnk', { type: 'button', onclick: function () { est.verQuitadas = !est.verQuitadas; App.pintar(); } }, est.verQuitadas ? 'Esconder las dietas quitadas' : 'Ver también las dietas quitadas'));
    el.appendChild(UI.nota('Los precios salen de las facturas de ingredientes. Si cambia una dieta, las raciones de antes no cambian.', 'chico'));
  } });

  App.editarDieta = function (id) {
    var c = C(), hoy = U.hoy(), d = id ? c.reg('dietas', id) : { id: U.id('d'), nombre: '', versiones: [], activo: true };
    var vs = (d.versiones || []).slice().sort(function (a, b) { return a.desde < b.desde ? -1 : 1; }), actual = id ? c.receta(id, hoy) : null;
    var ings = actual ? actual.ings.map(function (i) { return { ing: i.ing, pct: i.pct }; }) : [{ ing: '', pct: null }];
    var zona = h('div'), chip = h('div.calc');
    var f = UI.form([{ id: 'nombre', t: 'Nombre de la dieta', req: true, valor: d.nombre }, { id: 'lbAnimal', t: 'Libras por animal al día (ración completa)', tipo: 'num', req: true, valor: actual ? actual.lbAnimal : null },
      { id: 'desde', t: 'Este cambio vale desde', tipo: 'fecha', req: true, valor: vs.length ? hoy : '2000-01-01', ayuda: vs.length ? 'Las raciones anteriores a esa fecha se quedan con la receta de antes.' : 'Déjela así para que valga siempre.', ancho: true }]);
    function suma() { var s = c.sumaPct(ings), ok = Math.abs(s - 100) <= 0.005; chip.innerHTML = ''; chip.appendChild(h('span' + (ok ? '' : '.alerta'), 'Los porcentajes suman ', h('b', U.corto(s, 2) + '%'), ok ? ' ✓' : (s < 100 ? ' · faltan ' + U.corto(100 - s, 2) : ' · sobran ' + U.corto(s - 100, 2)))); }
    function ver() {
      zona.innerHTML = ''; zona.appendChild(h('h3', 'Ingredientes'));
      ings.forEach(function (i, n) {
        var sel = UI.campo({ id: 'i', tipo: 'lista', valor: i.ing, opciones: function () { return C().activos('ingredientes', i.ing); }, agregar: function () { return App.editarIngrediente(null); }, alCambiar: function (v) { i.ing = v; } });
        var pc = h('input', { type: 'text', inputmode: 'decimal', placeholder: '%', value: i.pct === null ? '' : i.pct, 'aria-label': 'Porcentaje', oninput: function () { i.pct = U.num(pc.value); suma(); } });
        zona.appendChild(h('div.fila-ed.ing', sel.inp, pc, h('button.quitar', { type: 'button', 'aria-label': 'Quitar', onclick: function () { ings.splice(n, 1); ver(); } }, '×')));
      });
      zona.appendChild(UI.boton('+ Agregar ingrediente', function () { ings.push({ ing: '', pct: null }); ver(); }, 'sec ancho')); suma();
    }
    ver();
    var hist = vs.length > 1 ? [h('h3', 'Recetas anteriores'), h('ul.cambio', vs.map(function (v) { return h('li', 'Desde ' + (v.desde <= '2000-01-01' ? 'el principio' : U.fFecha(v.desde)) + ': ' + U.lb(v.lbAnimal) + ' lb por animal, ' + v.ings.length + ' ingredientes ',
      h('button.lnk', { type: 'button', onclick: function () { ings = v.ings.map(function (i) { return { ing: i.ing, pct: i.pct }; }); f.c.lbAnimal.set(v.lbAnimal); f.c.desde.set(v.desde); ver(); UI.toast('Cargada la receta de esa fecha para corregirla.', 'info'); } }, 'Corregir esta')); }))] : null;
    UI.modal({ titulo: id ? 'Cambiar dieta ' + d.nombre : 'Nueva dieta', ancha: true, cuerpo: [f.el, zona, chip, hist], botones: [
      id ? { texto: d.activo === false ? 'Volver a usar' : 'Quitar', clase: 'rojo sec', accion: function (m) {
        UI.confirmar(d.activo === false ? '¿Volver a usar la dieta ' + d.nombre + '?' : '¿Quitar la dieta ' + d.nombre + '? Ya no sale para escoger, pero lo anotado con ella se queda igual.', { si: d.activo === false ? 'Volver a usar' : 'Quitar' }).then(function (si) { if (si) App.guardar([{ t: 'dietas', o: { id: d.id, activo: d.activo === false } }]).then(function (ok) { if (ok) m.cerrar(); }); });
      } } : null,
      { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
        var v = f.leer(); if (!v) return;
        var limpio = ings.filter(function (i) { return i.ing && i.pct !== null; });
        if (!limpio.length) { UI.toast('Agregue al menos un ingrediente con su porcentaje.', 'mal'); return; }
        if (limpio.some(function (i, n) { return limpio.findIndex(function (j) { return j.ing === i.ing; }) !== n; })) { UI.toast('Hay un ingrediente dos veces.', 'mal'); return; }
        var nuevas = vs.filter(function (q) { return q.desde !== v.desde; }).concat([{ desde: v.desde, lbAnimal: v.lbAnimal, ings: limpio }]).sort(function (a, b) { return a.desde < b.desde ? -1 : 1; });
        App.guardarConAvisos(C().avisoDieta(limpio), [{ t: 'dietas', o: { id: d.id, nombre: v.nombre, versiones: nuevas, activo: d.activo !== false } }]).then(function (si) { if (si) m.cerrar(); });
      } }] });
  };

  /* Para escoger cuántos animales: por corrales o a mano. */
  function eligeCantidad(est, alCambiar) {
    var c = C(), hoy = U.hoy();
    est.corrales = (est.corrales || []).filter(function (k) { return c.reg('listas', k); });
    var multi = UI.campo({ id: 'co', t: 'Corrales', tipo: 'multi', ancho: true, valor: est.corrales, opciones: c.corrales().map(function (k) { return { id: k.id, nombre: k.nombre, extra: '(' + c.enCorral(k.id, hoy).length + ')' }; }),
      alCambiar: function (v) { est.corrales = v; est.animales = U.suma(v, function (k) { return C().enCorral(k, U.hoy()).length; }); num.set(est.animales); alCambiar(); } });
    var num = UI.campo({ id: 'n', t: 'Animales', tipo: 'entero', valor: est.animales, alCambiar: function (v) { est.animales = v; alCambiar(); } });
    return [multi.el, num.el];
  }
  function pintarEscalera(el, est) {
    var c = C(), yo = App.yo, d = c.reg('dietas', est.dieta) || DB('dietas')[0];
    el.appendChild(h('button.lnk', { type: 'button', onclick: function () { est.vista = ''; App.pintar(); } }, '‹ Volver a las dietas'));
    App.titulo(el, 'Ración escalera', 'Cuántas libras de cada ingrediente lleva la mezcla en cada porcentaje.');
    if (!d) { el.appendChild(UI.vacio('No hay dietas.')); return; }
    if (est.animales === undefined) { est.corrales = []; est.animales = null; }
    ['escDesde', 'escHasta', 'escPaso'].forEach(function (k) { if (est[k] === undefined) est[k] = c.aj(k); });
    var zona = h('div');
    var selDieta = UI.campo({ id: 'd', t: 'Dieta', tipo: 'lista', sinVacio: true, valor: d.id, opciones: c.activos('dietas', d.id), alCambiar: function (v) { est.dieta = v; ver(); } });
    var rango = ['escDesde', 'escHasta', 'escPaso'].map(function (k, i) { return UI.campo({ id: k, t: ['Desde %', 'Hasta %', 'De cuánto en cuánto'][i], tipo: 'num', valor: est[k], soloLeer: !yo.d, alCambiar: function (v) { est[k] = v === null ? c.aj(k) : v; ver(); } }).el; });
    el.appendChild(h('div.caja.plana', h('div.form', selDieta.el, eligeCantidad(est, ver), rango),
      yo.d ? h('button.lnk', { type: 'button', onclick: function () { App.guardar(['escDesde', 'escHasta', 'escPaso'].map(function (k) { return { t: 'ajustes', o: { id: k, valor: est[k] } }; }), { exito: 'Así queda la escalera de ahora en adelante ✓' }); } }, 'Dejar estos porcentajes como los normales') : UI.nota('Los porcentajes de la escalera los cambia el dueño.', 'chico')));
    el.appendChild(zona);
    function datos() { var cc = C(), rec = cc.receta(est.dieta, U.hoy()); if (!rec) return null; var niv = cc.niveles(est.escDesde, est.escHasta, est.escPaso); return { dieta: cc.nombre(est.dieta), rec: rec, animales: U.n0(est.animales), corrales: (est.corrales || []).map(function (k) { return cc.nombre(k); }), esc: cc.escalera(rec, U.n0(est.animales), niv), niv: niv }; }
    function ver() {
      zona.innerHTML = ''; var x = datos(), cc = C();
      if (!x) { zona.appendChild(UI.vacio('Esa dieta no tiene receta.')); return; }
      if (!x.animales) { zona.appendChild(h('div.aviso', 'Escoja los corrales o escriba cuántos animales son.')); return; }
      zona.appendChild(UI.acciones(UI.boton('Imprimir escalera (PDF)', function () { App.Salida.hojaEscalera(datos()); }), UI.boton('Hoja de mezcla', function () { App.hojaMezcla(est.dieta, { animales: est.animales, corrales: est.corrales }); }, 'sec')));
      var min = x.niv[0], max = x.niv[x.niv.length - 1];
      zona.appendChild(h('div.hoja', h('div.hoja-cab', h('img', { src: App.LOGO_HIERRO, alt: '' }), h('div.tit', h('div.t2', 'Ración escalera'), h('div.t1', 'Dieta ' + x.dieta), h('div.t3', U.corto(x.animales, 0) + ' animales' + (x.corrales.length ? ' · ' + x.corrales.join(', ') : '') + ' · ración completa ' + U.lb(x.esc.base) + ' lb (' + U.lb(x.rec.lbAnimal) + ' lb por animal)')), h('img', { src: App.LOGO_TORO, alt: '' })),
        h('div.mezclas', x.esc.niveles.map(function (n) {
          return h('div.mz', h('div.mz-cab', { style: { background: App.colorPct(n.pct, min, max) } }, h('span.p', U.corto(n.pct, 1), h('sup', '%')), h('span.t', U.lb(n.total) + ' lb')),
            h('table', h('tbody', n.ings.map(function (i) { return h('tr', h('td', cc.nombre(i.ing)), h('td.q', U.fijo(i.lb, 1))); })), h('tfoot', h('tr', h('td', 'Por animal'), h('td.q', U.fijo(n.lbAnimal, 2) + ' lb')))));
        }))));
    }
    ver();
  }

  /* Hoja de mezcla: libras, quintales y báscula acumulada. */
  App.hojaMezcla = function (dieta, base) {
    var est = Object.assign({ animales: null, corrales: [], forma: 'pct', valor: 100 }, base || {}), zona = h('div');
    var f = UI.form([{ id: 'dieta', t: 'Dieta', tipo: 'lista', sinVacio: true, ancho: true, valor: dieta, opciones: C().activos('dietas', dieta), alCambiar: ver }].concat(eligeCantidad(est, ver)).concat([
      { id: 'forma', t: 'La mezcla es', tipo: 'chips', ancho: true, valor: 'pct', opciones: [{ id: 'pct', nombre: 'Un porcentaje' }, { id: 'lb', nombre: 'Tantas libras' }], alCambiar: function (v) { f.c.valor.el.querySelector('label').firstChild.nodeValue = v === 'lb' ? 'Libras de mezcla' : 'Porcentaje'; ver(); } },
      { id: 'valor', t: 'Porcentaje', tipo: 'num', valor: 100, grande: true, alCambiar: ver }]));
    function datos() {
      var c = C(), v = { dieta: f.c.dieta.get(), forma: f.c.forma.get(), valor: f.c.valor.get() }, rec = c.receta(v.dieta, U.hoy()); if (!rec || v.valor === null) return null;
      var completa = U.n0(rec.lbAnimal) * U.n0(est.animales), total = v.forma === 'lb' ? v.valor : completa * v.valor / 100; if (v.forma === 'pct' && !est.animales) return null;
      var ac = 0;
      return { dieta: c.nombre(v.dieta), animales: U.n0(est.animales), corrales: (est.corrales || []).map(function (k) { return c.nombre(k); }), total: total, pct: completa ? total / completa * 100 : null, lbAnimal: est.animales ? total / est.animales : null,
        ings: rec.ings.map(function (i) { var lb = total * i.pct / 100; ac += lb; return { nombre: c.nombre(i.ing), pct: i.pct, lb: lb, acum: ac }; }) };
    }
    function ver() {
      zona.innerHTML = ''; var x = datos();
      if (!x) { zona.appendChild(h('div.aviso', 'Escoja los corrales o los animales, y el porcentaje o las libras.')); return; }
      zona.appendChild(h('div.calc', h('span', 'Mezcla de ', h('b', U.lb(x.total) + ' lb')), h('span', h('b', qq(x.total)), ' quintales'), x.pct !== null ? h('span', 'Es el ', h('b', U.pct(x.pct))) : null, x.lbAnimal !== null ? h('span', h('b', U.lb(x.lbAnimal)), ' lb por animal') : null));
      zona.appendChild(UI.tabla([{ t: 'Ingrediente', v: function (i) { return i.nombre; } }, { t: '%', n: 1, v: function (i) { return U.corto(i.pct, 2); } }, { t: 'Libras', n: 1, cls: 'lb', v: function (i) { return U.fijo(i.lb, 1); } }, { t: 'Quintales', n: 1, v: function (i) { return U.fijo(i.lb / 100, 2); } }, { t: 'Báscula acumulada', n: 1, cls: 'acum', v: function (i) { return U.fijo(i.acum, 1); } }],
        x.ings, { clase: 'mix', pie: ['Total', '', U.fijo(x.total, 1), U.fijo(x.total / 100, 2), ''] }));
    }
    ver();
    UI.modal({ titulo: 'Hoja de mezcla', ancha: true, sinFoco: true, cuerpo: [f.el, zona, UI.nota('La báscula acumulada es lo que debe marcar la báscula después de echar cada ingrediente, sin vaciarla.', 'chico')],
      botones: [{ texto: 'Cerrar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Imprimir (PDF)', accion: function () { var x = datos(); if (!x) { UI.toast('Faltan datos para la hoja.', 'mal'); return; } App.Salida.hojaMezcla(x); } }] });
  };

  /* ================= PESAJES (4.8) ================= */
  App.registrar('pesajes', { t: 'Pesajes', orden: 3, pintar: function (el, est) {
    var c = C(), yo = App.yo;
    App.titulo(el, 'Pesajes', 'Peso de los animales: en la manga, desde Excel o por promedio.');
    el.appendChild(UI.acciones(yo.anota ? UI.boton('Pesar en la manga', function () { App.manga(); }) : null, yo.anota ? UI.boton('Por promedio', function () { App.editarPromedio(null); }, 'sec') : null,
      yo.listas ? UI.boton('Subir desde Excel', function () { App.ir('excel', { cual: 'pesajes' }); }, 'sec') : null, UI.boton('Hoja en blanco', function () { App.hojaPesajeBlanco(); }, 'sec')));
    var rev = DB('pesajes').filter(function (p) { return p.revisar; });
    if (rev.length) el.appendChild(UI.caja('Por revisar (' + rev.length + ')', UI.nota('Pesos que se guardaron sin saber de qué animal son.', 'chico'), h('ul.lista-avisos', rev.map(function (p) {
      return h('li', h('span', { style: { flex: '1' } }, h('b', 'Número ' + (p.numero || '?')), ' · ' + U.lb(p.peso) + ' lb · ' + U.fFecha(p.fecha) + ' · ' + c.nombre(p.corral)), yo.anota ? UI.boton('Resolver', function () { App.editarPesaje(p.id); }, 'chico') : null); }))));
    /* un renglón por cada día y corral */
    var ses = {}, orden = [];
    DB('pesajes').forEach(function (p) { if (!p.peso) return; var k = p.fecha + '|' + p.corral, s = ses[k]; if (!s) { s = ses[k] = { k: k, fecha: p.fecha, corral: p.corral, tipo: p.tipo, regs: [] }; orden.push(s); } s.regs.push(p); });
    orden.sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
    orden.forEach(function (s) { var serie = c.pesajesCorral(s.corral), i = serie.findIndex(function (d) { return d.f === s.fecha; }), d = serie[i]; s.d = d; s.gdp = (d && i > 0 && U.dias(serie[i - 1].f, d.f) > 0) ? (d.promedio - serie[i - 1].promedio) / U.dias(serie[i - 1].f, d.f) : null; });
    el.appendChild(UI.porPartes(orden, function (parte) {
      return UI.tabla([{ t: 'Fecha', v: function (s) { return U.fFecha(s.fecha); } }, { t: 'Corral', v: function (s) { return c.nombre(s.corral) || 'Sin corral'; } }, { t: 'Pesaje', v: function (s) { return c.TIPOS_PESAJE[s.tipo] || 'Intermedio'; } },
        { t: 'Animales', n: 1, v: function (s) { return s.d ? s.d.n + (s.d.porPromedio ? ' (promedio)' : '') : s.regs.length; } }, { t: 'Peso promedio', n: 1, v: function (s) { return s.d ? h('b', U.lb(s.d.promedio) + ' lb') : '—'; } }, { t: 'Lb por día', n: 1, v: function (s) { return s.gdp === null ? '—' : U.fijo(s.gdp, 2); } }],
        parte, { vacio: 'Todavía no hay pesajes.', alTocar: function (s) { verSesion(s); } });
    }, 40));
    el.appendChild(UI.nota('Las libras por día de esta lista comparan el promedio del corral con el pesaje anterior de ese corral.', 'chico'));
  } });

  function verSesion(s) {
    var c = C(), yo = App.yo, regs = DB('pesajes').filter(function (p) { return p.fecha === s.fecha && p.corral === s.corral && p.peso; });
    var filas = regs.map(function (p) {
      var ant = null; if (p.animal) c.pesos(p.animal).forEach(function (q) { if (q.f < p.fecha) ant = q; });
      var dias = ant ? U.dias(ant.f, p.fecha) : 0;
      return { p: p, ant: ant, gan: ant ? p.peso - ant.peso : null, gdp: ant && dias ? (p.peso - ant.peso) / dias : null };
    });
    var modal = UI.modal({ titulo: U.fFecha(s.fecha) + ' · ' + (c.nombre(s.corral) || 'Sin corral'), ancha: true, cuerpo: UI.tabla([{ t: 'Animal', v: function (x) { return x.p.promedio ? 'Promedio de ' + (x.p.cantidad || '?') + ' animales' : (x.p.animal ? c.rotulo(x.p.animal) : ['Número ' + (x.p.numero || '?') + ' ', UI.pill('Por revisar', 'oro')]); } },
      { t: 'Peso', n: 1, v: function (x) { return h('b', U.lb(x.p.peso)); } }, { t: 'Anterior', n: 1, v: function (x) { return x.ant ? U.lb(x.ant.peso) : '—'; } }, { t: 'Ganó', n: 1, v: function (x) { return x.gan === null ? '—' : U.lb(x.gan); } }, { t: 'Lb por día', n: 1, v: function (x) { return x.gdp === null ? '—' : U.fijo(x.gdp, 2); } },
      yo.anota ? { t: '', v: function (x) { return h('button.lnk', { type: 'button', onclick: function () { modal.cerrar(); if (x.p.promedio) App.editarPromedio(x.p.id); else App.editarPesaje(x.p.id); } }, 'Corregir'); } } : null], filas),
      botones: [{ texto: 'Cerrar', clase: 'sec', accion: function (m) { m.cerrar(); } }] });
  }

  App.hojaPesajeBlanco = function () {
    var c = C(), f = UI.form([{ id: 'corral', t: 'Corral', tipo: 'lista', vacio: 'Hoja sin números', opciones: c.corrales(), ancho: true }]);
    UI.modal({ titulo: 'Hoja de pesaje en blanco', chica: true, cuerpo: [f.el, UI.nota('Si escoge un corral, la hoja sale con los números de sus animales para solo escribir el peso.', 'chico')], botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Imprimir (PDF)', accion: function (m) {
      var k = f.c.corral.get(), cc = C(), filas = k ? cc.enCorral(k, U.hoy()).map(function (id) { return cc.reg('animales', id); }).sort(function (a, b) { return U.ordenNum(a.numero, b.numero); }).map(function (a) { var p = cc.ultimoPeso(a.id); return { numero: a.numero, color: cc.nombre(a.color), ferrete: cc.nombre(a.ferrete), anterior: p ? U.lb(p.peso) : '' }; }) : [];
      App.Salida.hojaPesaje({ corral: k ? cc.nombre(k) : '', filas: filas }); m.cerrar();
    } }] });
  };

  /* Crea un animal que apareció en la manga y no estaba en el programa. Devuelve {id, op} o null. */
  App.animalNuevoRapido = function (numero, fecha, corral) {
    return new Promise(function (ok) {
      var f = UI.form(App.camposAnimal({ numero: numero }, true)), hecho = false;
      UI.modal({ titulo: 'Crear animal nuevo', cuerpo: [f.el, UI.nota('Entra a ' + (C().nombre(corral) || 'la ceba') + ' con fecha ' + U.fFecha(fecha) + '. El precio de entrada lo pone después el dueño.', 'chico')], alCerrar: function () { if (!hecho) ok(null); },
        botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Crear', accion: function (m) {
          var v = f.leer(); if (!v) return;
          var o = { id: U.id('a'), numero: v.numero, color: v.color, raza: v.raza, ferrete: v.ferrete, sexo: v.sexo, fechaEntrada: fecha, corral: corral };
          UI.avisos(C().avisoAnimal(o)).then(function (si) { if (!si) return; hecho = true; m.cerrar(); ok({ id: o.id, op: { t: 'animales', o: o }, rotulo: '#' + o.numero }); });
        } }] });
    });
  };
  /* Cuando el número no está o está repetido: escoger animal, crear uno nuevo o guardar "por revisar". */
  function preguntarAnimal(numero, fecha, corral, candidatos) {
    return new Promise(function (ok) {
      var c = C(), hecho = false, fin = function (m, v) { hecho = true; m.cerrar(); ok(v); };
      var sel = UI.campo({ id: 'a', tipo: 'lista', vacio: '— Escoger de la lista —', opciones: App.opcionesAnimal('', fecha) });
      var cuerpo = h('div.elige', h('p.msg', candidatos.length ? 'Hay ' + candidatos.length + ' animales con el número ' + numero + '. ¿Cuál es?' : 'El número ' + numero + ' no está en el programa. ¿Qué hacemos?'));
      var m = UI.modal({ titulo: candidatos.length ? 'Número repetido' : 'Número que no está', chica: true, sinX: true, cuerpo: cuerpo, alCerrar: function () { if (!hecho) ok(null); }, botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (mm) { mm.cerrar(); } }] });
      candidatos.forEach(function (a) { cuerpo.appendChild(UI.boton(c.rotulo(a.id) + ' · ' + (c.nombre(c.corralDe(a.id, fecha)) || 'sin corral'), function () { fin(m, { animal: a.id }); }, 'sec')); });
      if (!candidatos.length) { cuerpo.appendChild(h('div', sel.el, UI.boton('Es el animal escogido', function () { if (!sel.get()) { UI.toast('Escoja el animal de la lista.', 'mal'); return; } fin(m, { animal: sel.get() }); }, 'sec ancho'))); }
      cuerpo.appendChild(UI.boton('Crear un animal nuevo', function () { App.animalNuevoRapido(numero, fecha, corral).then(function (n) { if (n) fin(m, { animal: n.id, op: n.op }); }); }, 'sec'));
      cuerpo.appendChild(UI.boton('Guardar “por revisar”', function () { fin(m, { animal: '', revisar: true }); }, 'maiz'));
    });
  }

  /* Pesaje en la manga: uno por uno. Cada peso se guarda solo y muestra si quedó guardado. */
  App.manga = function () {
    var cola = [], lista = h('ul.manga-lista'), info = h('div.manga-animal', 'Escriba el número del animal.'), cuenta = h('h3', 'Pesados en esta tanda: 0');
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: U.hoy(), alCambiar: buscar }, App.campoLista('corral', 'Corral que se está pesando', 'corrales', '', { req: true, agregar: null, alCambiar: buscar }),
      { id: 'tipo', t: 'Tipo de pesaje', tipo: 'chips', opciones: TIPOS, valor: 'intermedio', ancho: true }]);
    var num = h('input.grande', { type: 'text', inputmode: 'numeric', placeholder: 'Número', 'aria-label': 'Número del animal', enterkeyhint: 'next', oninput: buscar });
    var peso = h('input.grande', { type: 'text', inputmode: 'decimal', placeholder: 'Peso lb', 'aria-label': 'Peso en libras', enterkeyhint: 'done' });
    num.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); peso.focus(); } });
    peso.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); guardar(); } });
    function candidatos() {
      var c = C(), n = U.norm(num.value), fe = f.c.fecha.get(), cor = f.c.corral.get(); if (!n || !U.fechaOk(fe)) return [];
      var todos = c.enCeba(fe).map(function (id) { return c.reg('animales', id); }).filter(function (a) { return a && U.norm(a.numero) === n; });
      var delCorral = todos.filter(function (a) { return c.corralDe(a.id, fe) === cor; });
      return delCorral.length === 1 ? delCorral : todos;
    }
    function buscar() {
      var c = C(), l = candidatos(), fe = f.c.fecha.get(); info.className = 'manga-animal';
      if (!num.value.trim()) { info.textContent = 'Escriba el número del animal.'; return; }
      if (l.length === 1) { var u = c.ultimoPeso(l[0].id); info.textContent = c.rotulo(l[0].id) + ' · ' + (c.nombre(c.corralDe(l[0].id, fe)) || '') + (u ? ' · último peso ' + U.lb(u.peso) + ' lb el ' + U.fFecha(u.f) : ' · sin pesos'); }
      else { info.classList.add('duda'); info.textContent = l.length ? 'Hay ' + l.length + ' animales con ese número. Al guardar le pregunto cuál es.' : 'Ese número no está en el programa. Al guardar le pregunto qué hacer.'; }
    }
    function pintarCola() {
      lista.innerHTML = '';
      cola.slice().reverse().forEach(function (r) {
        lista.appendChild(h('li', h('span', h('b', r.texto), ' · ' + U.lb(r.peso) + ' lb'), r.est === 'ok' ? h('span.est.ok', 'Guardado ✓') : (r.est === 'va' ? h('span.est.va', 'Guardando…') : h('span', h('span.est.mal', 'NO se guardó '), UI.boton('Reintentar', function () { enviar(r); }, 'chico maiz')))));
      });
      cuenta.textContent = 'Pesados en esta tanda: ' + cola.length;
    }
    function enviar(r) {
      r.est = 'va'; pintarCola();
      Api.guardar(r.ops, { nota: r.nota }).then(function () { r.est = 'ok'; pintarCola(); }, function (e) { r.est = 'mal'; pintarCola(); UI.toast('No se guardó el peso de ' + r.texto + ': ' + e.aviso, 'mal'); });
    }
    function guardar() {
      var v = f.leer(); if (!v) return;
      var numero = num.value.trim(), p = U.num(peso.value);
      if (!numero) { UI.toast('Falta el número del animal.', 'mal'); num.focus(); return; }
      if (p === null || p <= 0) { UI.toast('Falta el peso.', 'mal'); peso.focus(); return; }
      var l = candidatos();
      (l.length === 1 ? Promise.resolve({ animal: l[0].id }) : preguntarAnimal(numero, v.fecha, v.corral, l)).then(function (sel) {
        if (!sel) return;
        var c = C(), ya = sel.animal ? DB('pesajes').filter(function (q) { return q.animal === sel.animal && q.fecha === v.fecha && !q.promedio; })[0] : null;
        var avisos = sel.animal && !sel.op ? c.avisoPeso(sel.animal, v.fecha, p, ya ? ya.id : null) : [];
        if (ya) avisos.unshift('Ese animal ya tiene ' + U.lb(ya.peso) + ' lb anotadas ese día. Si guarda, se cambia por ' + U.lb(p) + ' lb.');
        return UI.avisos(avisos).then(function (si) {
          if (!si) { peso.focus(); return; }
          var corral = (sel.animal && !sel.op && c.corralDe(sel.animal, v.fecha)) || v.corral;
          var o = { id: ya ? ya.id : U.id('p'), fecha: v.fecha, corral: corral, tipo: v.tipo, animal: sel.animal || '', numero: numero, peso: p, promedio: false, revisar: !!sel.revisar };
          var r = { texto: sel.revisar ? 'Número ' + numero + ' (por revisar)' : (sel.op ? '#' + sel.op.o.numero + ' (nuevo)' : c.rotulo(sel.animal)), peso: p, ops: (sel.op ? [sel.op] : []).concat([{ t: 'pesajes', o: o }]), nota: avisos.length ? 'Guardado con aviso: ' + avisos.join(' | ') : '' };
          cola.push(r); enviar(r);
          num.value = ''; peso.value = ''; buscar(); num.focus();
        });
      });
    }
    UI.modal({ titulo: 'Pesar en la manga', ancha: true, sinFoco: true, cuerpo: [f.el, h('div.manga', { style: { marginTop: '12px' } }, h('div.dos', num, peso), info, UI.boton('Guardar peso', guardar, 'gigante ancho')), cuenta, lista],
      puedeCerrar: function () { var mal = cola.filter(function (r) { return r.est !== 'ok'; }).length; return !mal || window.confirm('Hay ' + mal + ' peso(s) que NO se han guardado. ¿Cerrar de todos modos?'); },
      botones: [{ texto: 'Terminar', clase: 'sec', accion: function (m) { m.cerrar(); } }] });
  };

  App.editarPesaje = function (id) {
    var c = C(), p = c.reg('pesajes', id); if (!p) return;
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: p.fecha }, { id: 'tipo', t: 'Tipo de pesaje', tipo: 'chips', opciones: TIPOS, valor: p.tipo || 'intermedio', ancho: true },
      { id: 'animal', t: 'Animal', tipo: 'lista', ancho: true, vacio: p.revisar ? '— Todavía no se sabe —' : '— Escoja —', valor: p.animal, opciones: App.opcionesAnimal('', p.fecha, p.animal), ayuda: p.revisar ? 'Se anotó con el número ' + (p.numero || '?') + '.' : '' },
      { id: 'peso', t: 'Peso (lb)', tipo: 'num', req: true, valor: p.peso, grande: true }, { id: 'nota', t: 'Nota', valor: p.nota, ancho: true }]);
    var nuevo = null;
    UI.modal({ titulo: p.revisar ? 'Resolver pesaje por revisar' : 'Corregir pesaje', cuerpo: [f.el, p.revisar ? UI.boton('Crear un animal nuevo con el número ' + (p.numero || ''), function () { App.animalNuevoRapido(p.numero, p.fecha, p.corral).then(function (n) { if (n) { nuevo = n; f.c.animal.opciones([{ id: n.id, nombre: n.rotulo + ' (nuevo)' }], n.id); UI.toast('Listo. Ahora toque Guardar.', 'info'); } }); }, 'sec ancho') : null],
      botones: App.botonesReg('pesajes', p, function (m) {
        var v = f.leer(); if (!v) return; var cc = C();
        if (!v.animal && !p.revisar) { f.c.animal.marca(); UI.toast('Escoja el animal.', 'mal'); return; }
        var esNuevo = nuevo && v.animal === nuevo.id;
        var o = { id: p.id, fecha: v.fecha, tipo: v.tipo, animal: v.animal, peso: v.peso, nota: v.nota, revisar: !v.animal, corral: (v.animal && !esNuevo && cc.corralDe(v.animal, v.fecha)) || p.corral };
        App.guardarConAvisos(v.animal && !esNuevo ? cc.avisoPeso(v.animal, v.fecha, v.peso, p.id) : [], (esNuevo ? [nuevo.op] : []).concat([{ t: 'pesajes', o: o }])).then(function (si) { if (si) m.cerrar(); });
      }, '¿Borrar este peso? Queda en el historial y se puede devolver.') });
  };

  App.editarPromedio = function (id) {
    var c = C(), p = id ? c.reg('pesajes', id) : { id: U.id('p'), fecha: U.hoy(), corral: '', tipo: 'intermedio', peso: null, cantidad: null };
    var tocado = !!id;
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: p.fecha, alCambiar: cuantos }, App.campoLista('corral', 'Corral', 'corrales', p.corral, { req: true, agregar: null, alCambiar: cuantos }),
      { id: 'tipo', t: 'Tipo de pesaje', tipo: 'chips', opciones: TIPOS, valor: p.tipo || 'intermedio', ancho: true }, { id: 'peso', t: 'Peso promedio (lb)', tipo: 'num', req: true, valor: p.peso, grande: true },
      { id: 'cantidad', t: 'Animales pesados', tipo: 'entero', req: true, valor: p.cantidad, alCambiar: function () { tocado = true; } }, { id: 'nota', t: 'Nota', valor: p.nota, ancho: true }]);
    function cuantos() { var k = f.c.corral.get(), fe = f.c.fecha.get(); if (!tocado && k && U.fechaOk(fe)) f.c.cantidad.set(C().enCorral(k, fe).length); }
    UI.modal({ titulo: id ? 'Corregir pesaje por promedio' : 'Pesaje por promedio', cuerpo: [f.el, UI.nota('Sirve cuando se pesa el grupo completo y no animal por animal. Con este pesaje sale el promedio del corral, no el de cada animal.', 'chico')], botones: App.botonesReg('pesajes', id ? p : null, function (m) {
      var v = f.leer(); if (!v) return; var cc = C(), avisos = [], serie = cc.pesajesCorral(v.corral), ant = null;
      serie.forEach(function (d) { if (d.f < v.fecha) ant = d; });
      if (ant) { var dias = U.dias(ant.f, v.fecha), lim = cc.aj('limPesoDia'); if (v.peso < ant.promedio) avisos.push('Peso raro: el promedio (' + U.lb(v.peso) + ' lb) es menor que el del pesaje anterior (' + U.lb(ant.promedio) + ' lb el ' + U.fFecha(ant.f) + ').'); else if (dias > 0 && (v.peso - ant.promedio) / dias > lim) avisos.push('Peso raro: el corral ganaría ' + U.corto((v.peso - ant.promedio) / dias, 1) + ' lb por día (más de ' + lim + ').'); }
      App.guardarConAvisos(avisos, [{ t: 'pesajes', o: { id: p.id, fecha: v.fecha, corral: v.corral, tipo: v.tipo, animal: '', numero: '', peso: v.peso, promedio: true, cantidad: v.cantidad, revisar: false, nota: v.nota } }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };
})();
