/* Pantallas: Sanitario, Facturas y gastos, Inventario, Salidas y embarques. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; };
  var rot = function (campo, texto) { campo.rotulo(texto); };

  /* ================= SANITARIO (4.9) ================= */
  var COBROS = [{ id: 'paquete', nombre: 'Por paquete (cada dosis al animal)' }, { id: 'factura', nombre: 'Por factura (se reparte)' }];
  App.registrar('sanitario', { t: 'Sanitario', orden: 8, pintar: function (el, est) {
    var c = C(), yo = App.yo; est.tab = est.tab || 'aplic';
    App.titulo(el, 'Sanitario', 'Vacunaciones por paquete y tratamientos sueltos.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('Aplicar un paquete', function () { App.editarAplicacion(null); }), UI.boton('Tratamiento suelto', function () { App.editarTratamiento(null); }, 'sec')));
    el.appendChild(UI.pestanas([{ id: 'aplic', t: 'Paquetes aplicados' }, { id: 'trat', t: 'Tratamientos' }, { id: 'paq', t: 'Paquetes' }, { id: 'prod', t: 'Productos' }], est.tab, function (t) { est.tab = t; App.pintar(); }));
    if ((est.tab === 'aplic' && DB('aplicaciones').length > 1) || (est.tab === 'trat' && DB('tratamientos').length > 1)) el.appendChild(App.botonOrden());
    if (est.tab === 'aplic') el.appendChild(UI.tabla([{ t: 'Fecha', v: function (a) { return U.fFecha(a.fecha); } }, { t: 'Paquete', v: function (a) { return c.nombre(a.paquete); } }, { t: 'Corral', v: function (a) { return c.nombre(a.corral) || 'Varios'; } }, { t: 'Animales', n: 1, v: function (a) { return (a.animales || []).length; } },
      { t: 'Por animal', n: 1, v: function (a) { var x = c.aplicacion(a); return [U.B(x.costoAnimal), x.faltan.length ? [h('br'), UI.pill('Falta precio', 'oro')] : null]; } }, { t: 'Total', n: 1, v: function (a) { return U.B(c.aplicacion(a).total); } }],
      App.porFecha(DB('aplicaciones')), { vacio: 'Todavía no se ha aplicado ningún paquete.', alTocar: yo.anota ? function (a) { App.editarAplicacion(a.id); } : null }));
    if (est.tab === 'trat') el.appendChild(UI.tabla([{ t: 'Fecha', v: function (t) { return U.fFecha(t.fecha); } }, { t: 'Animal', v: function (t) { return c.rotulo(t.animal); } }, { t: 'Producto', v: function (t) { return c.nombre(t.producto); } }, { t: 'Motivo', v: function (t) { return t.motivo; } },
      { t: 'Retiro hasta', v: function (t) { var p = c.reg('productos', t.producto); return p && p.diasRetiro ? U.fFecha(U.sumaDias(t.fecha, p.diasRetiro)) : '—'; } }], App.porFecha(DB('tratamientos')), { vacio: 'No hay tratamientos sueltos anotados.', alTocar: yo.anota ? function (t) { App.editarTratamiento(t.id); } : null }));
    if (est.tab === 'paq') {
      if (yo.d) el.appendChild(UI.acciones(UI.boton('+ Nuevo paquete', function () { App.editarPaquete(null); }, 'sec')));
      el.appendChild(h('div.tarjetas', { style: { gap: '18px' } }, C().activos('paquetes').map(function (p) {
        var cp = c.costoPaquete(p.productos, U.hoy());
        return h('div.dieta', h('div.dieta-top', h('h3', p.nombre), h('div.dieta-precio', U.B(cp.costo) + ' por animal')),
          h('ul', (p.productos || []).map(function (x) { var pr = c.reg('productos', x.p), pd = c.precioDosis(x.p, U.hoy()); return h('li', h('span', c.nombre(x.p) + (U.n0(x.dosis) !== 1 ? ' × ' + U.corto(x.dosis, 2) : '')), h('span', pr && pr.cobro === 'factura' ? 'por factura' : (pd === null ? 'sin precio' : U.B(pd * (x.dosis === null || x.dosis === undefined ? 1 : x.dosis))))); }), !(p.productos || []).length ? h('li', h('i.gris', 'Todavía no tiene productos.')) : null),
          cp.faltan.length ? h('div.dieta-alerta', 'Sin precio: ' + cp.faltan.map(function (i) { return c.nombre(i); }).join(', ') + '.') : null,
          yo.d ? h('div.dieta-pie', UI.boton('Cambiar', function () { App.editarPaquete(p.id); }, 'chico sec')) : null);
      })));
      el.appendChild(UI.nota('Si cambia un paquete, lo que ya se aplicó se queda como estaba.', 'chico'));
    }
    if (est.tab === 'prod') {
      if (yo.listas) el.appendChild(UI.acciones(UI.boton('+ Nuevo producto', function () { App.editarProducto(null); }, 'sec')));
      el.appendChild(UI.tabla([{ t: 'Producto', v: function (p) { return h('b', p.nombre); } }, { t: 'Presentación', v: function (p) { return p.presentacion; } }, { t: 'Dosis que trae', n: 1, v: function (p) { return U.corto(p.dosis, 2); } }, { t: 'Días de retiro', n: 1, v: function (p) { return U.corto(p.diasRetiro, 0); } },
        { t: 'Se cobra', v: function (p) { return p.cobro === 'factura' ? 'Por factura' : 'Por paquete'; } }, { t: 'Precio', n: 1, v: function (p) { return U.B(c.precioFrasco(p.id, U.hoy())); } }, { t: 'Por dosis', n: 1, v: function (p) { return U.B(c.precioDosis(p.id, U.hoy())); } }],
        DB('productos').filter(function (p) { return p.activo !== false; }), { vacio: 'Todavía no hay productos.', alTocar: yo.listas ? function (p) { App.editarProducto(p.id); } : null }));
    }
  } });

  App.editarProducto = function (id) {
    return new Promise(function (ok) {
      var c = C(), p = id ? c.reg('productos', id) : { id: U.id('pr'), cobro: 'paquete', activo: true }, hecho = false;
      var f = UI.form([{ id: 'nombre', t: 'Nombre', req: true, valor: p.nombre, ancho: true }, { id: 'presentacion', t: 'Presentación', valor: p.presentacion, ej: 'Frasco de 500 ml' }, { id: 'dosis', t: 'Dosis que trae', tipo: 'num', valor: p.dosis, ayuda: 'Para cuántos animales alcanza un frasco.' },
        { id: 'diasRetiro', t: 'Días de retiro', tipo: 'entero', valor: p.diasRetiro }, { id: 'cobro', t: 'Cómo se cobra', tipo: 'chips', opciones: COBROS, valor: p.cobro || 'paquete', ancho: true, ayuda: 'Por paquete: cada dosis se le carga al animal que la recibe. Por factura: la factura se reparte entre los animales.' },
        { id: 'precioInicial', t: 'Precio del frasco para empezar (B/.)', tipo: 'dinero', valor: p.precioInicial, ayuda: 'Solo si todavía no hay factura de este producto.' }]);
      UI.modal({ titulo: id ? 'Corregir producto' : 'Nuevo producto', cuerpo: f.el, alCerrar: function () { if (!hecho) ok(null); }, botones: [
        (id && App.yo.d) ? { texto: 'Quitar', clase: 'rojo sec', accion: function (m) { UI.confirmar('¿Quitar ' + p.nombre + ' de la lista? Lo ya anotado se queda igual.', { si: 'Quitar' }).then(function (si) { if (si) App.guardar([{ t: 'productos', o: { id: p.id, activo: false } }]).then(function (g) { if (g) m.cerrar(); }); }); } } : null,
        { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
          var v = f.leer(); if (!v) return;
          App.guardar([{ t: 'productos', o: Object.assign({ id: p.id, activo: true }, v) }]).then(function (si) { if (si) { hecho = true; m.cerrar(); ok(p.id); } });
        } }] });
    });
  };
  App.editarPaquete = function (id) {
    var c = C(), p = id ? c.reg('paquetes', id) : { id: U.id('pq'), nombre: '', productos: [], activo: true }, filas = (p.productos || []).map(function (x) { return { p: x.p, dosis: x.dosis === undefined ? 1 : x.dosis }; });
    var zona = h('div'), res = h('div.calc'), f = UI.form([{ id: 'nombre', t: 'Nombre del paquete', req: true, valor: p.nombre, ancho: true }]);
    function costo() { var cp = C().costoPaquete(filas.filter(function (x) { return x.p; }), U.hoy()); res.innerHTML = ''; res.appendChild(h('span', 'Costo por animal hoy ', h('b', U.B(cp.costo)))); if (cp.faltan.length) res.appendChild(h('span.alerta', 'Falta precio de ' + cp.faltan.map(function (i) { return C().nombre(i); }).join(', '))); }
    function ver() {
      zona.innerHTML = ''; zona.appendChild(h('h3', 'Productos y dosis por animal'));
      filas.forEach(function (x, n) {
        var sel = UI.campo({ id: 'p', tipo: 'lista', valor: x.p, opciones: function () { return C().activos('productos', x.p); }, agregar: function () { return App.editarProducto(null); }, alCambiar: function (v) { x.p = v; costo(); } });
        var d = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Dosis', value: x.dosis === null ? '' : x.dosis, 'aria-label': 'Dosis por animal', oninput: function () { x.dosis = U.num(d.value); costo(); } });
        zona.appendChild(h('div.fila-ed.prod', sel.inp, d, h('button.quitar', { type: 'button', 'aria-label': 'Quitar', onclick: function () { filas.splice(n, 1); ver(); } }, icono('x'))));
      });
      zona.appendChild(UI.boton('+ Agregar producto', function () { filas.push({ p: '', dosis: 1 }); ver(); }, 'sec ancho')); costo();
    }
    ver();
    UI.modal({ titulo: id ? 'Cambiar paquete' : 'Nuevo paquete', cuerpo: [f.el, zona, res], botones: [
      id ? { texto: 'Quitar', clase: 'rojo sec', accion: function (m) { UI.confirmar('¿Quitar el paquete ' + p.nombre + '? Lo ya aplicado se queda igual.', { si: 'Quitar' }).then(function (si) { if (si) App.guardar([{ t: 'paquetes', o: { id: p.id, activo: false } }]).then(function (g) { if (g) m.cerrar(); }); }); } } : null,
      { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
        var v = f.leer(); if (!v) return;
        App.guardar([{ t: 'paquetes', o: { id: p.id, nombre: v.nombre, activo: true, productos: filas.filter(function (x) { return x.p; }).map(function (x) { return { p: x.p, dosis: x.dosis === null ? 1 : x.dosis }; }) } }]).then(function (si) { if (si) m.cerrar(); });
      } }] });
  };
  App.editarAplicacion = function (id) {
    var c = C(), yo = App.yo, a = id ? c.reg('aplicaciones', id) : { id: U.id('ap'), fecha: U.hoy(), paquete: '', corral: '', animales: [], detalle: null }, res = h('div.calc');
    var pick = App.eligeAnimales({ corral: a.corral, fecha: a.fecha, valor: a.animales, alCambiar: calc, t: 'Animales a los que se les aplicó' });
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: a.fecha, alCambiar: pon }, { id: 'paquete', t: 'Paquete', tipo: 'lista', req: true, valor: a.paquete, opciones: c.activos('paquetes', a.paquete), alCambiar: calc },
      { id: 'corral', t: 'Corral', tipo: 'lista', vacio: 'Toda la ceba', valor: a.corral, opciones: c.corrales(a.corral), alCambiar: function () { pon(true); } }, pick.el,
      yo.d ? { id: 'costoManual', t: 'Costo por animal puesto a mano (B/.)', tipo: 'dinero', valor: a.costoManual, ayuda: 'Déjelo vacío para que el programa lo saque de las facturas.', alCambiar: calc } : null, { id: 'nota', t: 'Nota', valor: a.nota, ancho: true }]);
    function pon(todos) { var fe = f.c.fecha.get(); if (!U.fechaOk(fe)) return; pick.pon(f.c.corral.get(), fe); if (todos === true && f.c.corral.get()) pick.todos(); calc(); }
    function detalle() { var cc = C(), pq = cc.reg('paquetes', f.c.paquete.get()); if (a.detalle && a.paquete === f.c.paquete.get()) return a.detalle; return pq ? (pq.productos || []).map(function (x) { return { p: x.p, dosis: x.dosis }; }) : []; }
    function calc() {
      if (!f) return; var cc = C(), n = pick.get().length, manual = yo.d ? f.c.costoManual.get() : (a.costoManual === undefined ? null : a.costoManual), cp = cc.costoPaquete(detalle(), f.c.fecha.get());
      var porAnimal = manual !== null && manual !== undefined ? manual : cp.costo; res.innerHTML = '';
      if (!f.c.paquete.get()) { res.textContent = 'Escoja el paquete.'; return; }
      res.appendChild(h('span', 'Por animal ', h('b', U.B(porAnimal)))); res.appendChild(h('span', '× ' + n + ' animales = ', h('b', U.B(porAnimal * n))));
      if ((manual === null || manual === undefined) && cp.faltan.length) res.appendChild(h('span.alerta', 'Falta precio de ' + cp.faltan.map(function (i) { return cc.nombre(i); }).join(', ') + '. Se cobra cuando anote la factura.'));
      if (!detalle().length) res.appendChild(h('span.alerta', 'Ese paquete todavía no tiene productos.'));
    }
    calc();
    UI.modal({ titulo: id ? 'Corregir paquete aplicado' : 'Aplicar un paquete', ancha: true, cuerpo: [f.el, res], botones: App.botonesReg('aplicaciones', id ? a : null, function (m) {
      var v = f.leer(); if (!v) return; var ids = pick.get();
      if (!ids.length) { UI.toast('Escoja al menos un animal.', 'mal'); return; }
      var o = { id: a.id, fecha: v.fecha, paquete: v.paquete, detalle: detalle(), corral: v.corral, animales: ids, nota: v.nota }; if (yo.d) o.costoManual = v.costoManual;
      var ya = DB('aplicaciones').some(function (q) { return q.id !== a.id && q.fecha === v.fecha && q.paquete === v.paquete && (q.animales || []).some(function (x) { return ids.indexOf(x) >= 0; }); });
      App.guardarConAvisos(ya ? ['Paquete repetido: ya hay ese mismo paquete aplicado ese día a alguno de estos animales.'] : [], [{ t: 'aplicaciones', o: o }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };
  App.editarTratamiento = function (id) {
    var c = C(), t = id ? c.reg('tratamientos', id) : { id: U.id('tr'), fecha: U.hoy(), animal: '', producto: '' }, corralIni = id ? (c.corralDe(t.animal, t.fecha) || '') : '';
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: t.fecha, alCambiar: pon }, { id: 'corral', t: 'Corral', tipo: 'lista', vacio: 'Toda la ceba', opciones: c.corrales(corralIni), valor: corralIni, alCambiar: pon },
      { id: 'animal', t: 'Animal', tipo: 'lista', req: true, ancho: true, opciones: [], valor: t.animal }, { id: 'producto', t: 'Producto', tipo: 'lista', req: true, valor: t.producto, opciones: function () { return C().activos('productos', t.producto); }, agregar: App.yo.listas ? function () { return App.editarProducto(null); } : null },
      { id: 'motivo', t: 'Motivo', valor: t.motivo, ej: 'Cojera, neumonía…' }, { id: 'nota', t: 'Nota', tipo: 'nota', valor: t.nota, ancho: true }]);
    function pon() { var fe = f.c.fecha.get(); if (!U.fechaOk(fe)) return; var act = f.c.animal.get() || t.animal; f.c.animal.opciones(App.opcionesAnimal(f.c.corral.get(), fe, act), act); }
    pon();
    UI.modal({ titulo: id ? 'Corregir tratamiento' : 'Tratamiento suelto', cuerpo: [f.el, UI.nota('El costo de estas medicinas entra por la factura (Facturas → Medicina de tratamientos sueltos).', 'chico')], botones: App.botonesReg('tratamientos', id ? t : null, function (m) {
      var v = f.leer(); if (!v) return;
      App.guardar([{ t: 'tratamientos', o: { id: t.id, fecha: v.fecha, animal: v.animal, producto: v.producto, motivo: v.motivo, nota: v.nota } }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };

  /* ================= FACTURAS Y GASTOS (4.10) ================= */
  var CLASES = [{ id: 'ingrediente', nombre: 'Ingrediente' }, { id: 'producto', nombre: 'Producto de paquete' }, { id: 'tratamiento', nombre: 'Medicina de tratamientos sueltos' }, { id: 'general', nombre: 'Gasto general' }];
  App.CLASES = CLASES;
  App.queFactura = function (f) {
    var c = C();
    if (f.clase === 'ingrediente') return c.nombre(f.ingrediente) + (f.cantidad ? ' · ' + U.corto(f.cantidad, 2) + ' ' + c.unidadTxt(f.unidad, f.cantidad) + ' a ' + U.B(f.precio) : '');
    if (f.clase === 'producto') return c.nombre(f.producto) + (f.cantidad ? ' · ' + U.corto(f.cantidad, 2) + ' a ' + U.B(f.precio) : '');
    if (f.clase === 'tratamiento') return 'Medicina de tratamientos' + (f.producto ? ' · ' + c.nombre(f.producto) : '') + ' · ' + ((!f.alcance || f.alcance === 'ceba') ? 'toda la ceba' : c.nombre(f.alcance));
    var per = c.periodo(f); return (c.nombre(f.tipoGasto) || 'Gasto general') + ' · del ' + U.fFecha(per[0]) + ' al ' + U.fFecha(per[1]);
  };
  App.registrar('facturas', { t: 'Facturas', orden: 9, pintar: function (el, est) {
    var c = C(), yo = App.yo; est.clase = est.clase || '';
    App.titulo(el, 'Facturas y gastos', 'Todo lo que se compra y se paga para la ceba.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('+ Anotar factura o gasto', function () { App.editarFactura(null, est.clase ? { clase: est.clase } : null); }), yo.listas ? UI.boton('Subir desde Excel', function () { App.ir('excel', { cual: 'facturas' }); }, 'sec') : null));
    el.appendChild(UI.pestanas([{ id: '', t: 'Todas' }, { id: 'ingrediente', t: 'Ingredientes' }, { id: 'producto', t: 'Productos' }, { id: 'tratamiento', t: 'Tratamientos' }, { id: 'general', t: 'Generales' }], est.clase, function (t) { est.clase = t; App.pintar(); }));
    var lista = App.porFecha(DB('facturas').filter(function (f) { return !est.clase || f.clase === est.clase; }));
    el.appendChild(h('div.calc', h('span', lista.length + ' anotadas'), h('span', 'Suman ', h('b', U.B(U.suma(lista, function (f) { return f.monto; }))))));
    if (lista.length > 1) el.appendChild(App.botonOrden());
    el.appendChild(UI.porPartes(lista, function (parte) {
      return UI.tabla([{ t: 'Fecha', v: function (f) { return U.fFecha(f.fecha); } }, { t: 'Proveedor', v: function (f) { return [c.nombre(f.proveedor), f.numero ? h('small.ayuda', 'Nº ' + f.numero) : null]; } }, { t: 'Qué es', v: function (f) { return App.queFactura(f); } }, { t: 'Monto', n: 1, v: function (f) { return h('b', U.B(f.monto)); } }],
        parte, { vacio: 'Todavía no hay facturas ni gastos anotados.', alTocar: yo.anota ? function (f) { App.editarFactura(f.id); } : null });
    }, 50, App.antiguoPrimero()));
  } });

  App.editarFactura = function (id, base) {
    var c = C(), x = id ? c.reg('facturas', id) : Object.assign({ id: U.id('f'), fecha: U.hoy(), clase: 'ingrediente', unidad: 'qq' }, base || {}), res = h('div.calc'), ultimo = 'precio';
    var u0 = c.partesUnidad(x.unidad);   /* una unidad con tamaño ya guardada: "saco:25kg", "gal:11.7lb", "lt:3.1lb" */
    var f = UI.form([{ id: 'clase', t: 'Qué es', tipo: 'chips', opciones: CLASES, valor: x.clase, ancho: true, alCambiar: ver },
      { id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: calc }, App.campoLista('proveedor', 'Proveedor', 'proveedores', x.proveedor), { id: 'numero', t: 'Número de factura', valor: x.numero },
      { id: 'ingrediente', t: 'Ingrediente', tipo: 'lista', req: true, valor: x.ingrediente, opciones: function () { return C().activos('ingredientes', x.ingrediente); }, agregar: App.yo.listas ? function () { return App.editarIngrediente(null); } : null, alCambiar: function () { recordar(); calc(); } },
      { id: 'producto', t: 'Producto', tipo: 'lista', valor: x.producto, opciones: function () { return C().activos('productos', x.producto); }, agregar: App.yo.listas ? function () { return App.editarProducto(null); } : null, alCambiar: calc },
      { id: 'unidad', t: 'Se compró por', tipo: 'chips', ancho: true, opciones: [{ id: 'qq', nombre: 'Quintales' }, { id: 'lb', nombre: 'Libras' }, { id: 'kg', nombre: 'Kilos' }, { id: 'saco', nombre: 'Sacos o paquetes' }, { id: 'gal', nombre: 'Galones' }, { id: 'lt', nombre: 'Litros' }], valor: u0 ? u0.tipo : (x.unidad || 'qq'), alCambiar: function () { recordar(); ver(); } },
      { id: 'sacoDe', t: 'Cada saco trae', tipo: 'num', valor: u0 ? u0.de : null, alCambiar: function () { calc(); } },
      { id: 'sacoUn', t: 'Eso es en', tipo: 'chips', opciones: [{ id: 'kg', nombre: 'Kilos' }, { id: 'lb', nombre: 'Libras' }], valor: u0 && u0.tipo === 'saco' ? u0.en : 'kg', alCambiar: function () { calc(); } },
      { id: 'cantidad', t: 'Cantidad', tipo: 'num', valor: x.cantidad, alCambiar: function () { cuenta('cantidad'); } }, { id: 'precio', t: 'Precio', tipo: 'dinero', valor: x.precio, alCambiar: function () { cuenta('precio'); } },
      App.campoLista('tipoGasto', 'Tipo de gasto', 'tiposGasto', x.tipoGasto, { req: true }),
      { id: 'alcance', t: 'Para quién fue', tipo: 'lista', sinVacio: true, valor: (!x.alcance || x.alcance === 'ceba') ? 'ceba' : x.alcance, opciones: [{ id: 'ceba', nombre: 'Toda la ceba' }].concat(c.corrales(x.alcance)), alCambiar: calc },
      { id: 'desde', t: 'Período: desde', tipo: 'fecha', valor: x.desde, alCambiar: calc }, { id: 'hasta', t: 'Período: hasta', tipo: 'fecha', valor: x.hasta, alCambiar: calc },
      { id: 'monto', t: 'Monto total (B/.)', tipo: 'dinero', req: true, valor: x.monto, grande: true, alCambiar: function () { cuenta('monto'); } }, { id: 'nota', t: 'Nota', valor: x.nota, ancho: true }]);
    /* Sacos, galones y litros piden su tamaño: cuánto trae el saco, o cuántas libras pesa el galón o el litro. */
    var TAM = { saco: 'Cada saco trae', gal: 'Cada galón pesa (libras)', lt: 'Cada litro pesa (libras)' };
    /* Pone el tamaño de la última compra de ese ingrediente en esa misma unidad, para no escribirlo cada vez. */
    function recordar() {
      var un = f.c.unidad.get(), ing = f.c.ingrediente.get(), ult = null; if (!TAM[un]) return;
      if (ing) DB('facturas').forEach(function (o) { var pu = o.id !== x.id && o.clase === 'ingrediente' && o.ingrediente === ing ? C().partesUnidad(o.unidad) : null; if (pu && pu.tipo === un && (!ult || o.fecha >= ult.f)) ult = { f: o.fecha, de: pu.de, en: pu.en }; });
      if (u0 && u0.tipo === un && ing === x.ingrediente) ult = { de: u0.de, en: u0.en };
      f.c.sacoDe.set(ult ? ult.de : null); if (un === 'saco' && ult) f.c.sacoUn.set(ult.en);
    }
    function cuenta(cual) {
      var cl = f.c.clase.get(); if (cl === 'ingrediente' || cl === 'producto') {
        var q = f.c.cantidad.get(), p = f.c.precio.get(), mo = f.c.monto.get(); if (cual !== 'cantidad') ultimo = cual;
        if (ultimo === 'precio' && q !== null && p !== null) f.c.monto.set(U.r2(q * p));
        else if (ultimo === 'monto' && q && mo !== null) f.c.precio.set(Math.round(mo / q * 10000) / 10000);
      }
      calc();
    }
    function ver() {
      var cl = f.c.clase.get(), un = f.c.unidad.get(), conTam = cl === 'ingrediente' && !!TAM[un];
      var CANT = { qq: 'Cantidad (quintales)', lb: 'Cantidad (libras)', kg: 'Cantidad (kilos)', saco: 'Cantidad (sacos)', gal: 'Cantidad (galones)', lt: 'Cantidad (litros)' }, PREC = { qq: 'Precio por quintal (B/.)', lb: 'Precio por libra (B/.)', kg: 'Precio por kilo (B/.)', saco: 'Precio de cada saco (B/.)', gal: 'Precio por galón (B/.)', lt: 'Precio por litro (B/.)' };
      f.c.ingrediente.ver(cl === 'ingrediente'); f.c.unidad.ver(cl === 'ingrediente'); f.c.sacoDe.ver(conTam); f.c.sacoUn.ver(conTam && un === 'saco'); f.c.sacoDe.spec.req = conTam; if (conTam) rot(f.c.sacoDe, TAM[un]); f.c.producto.ver(cl === 'producto' || cl === 'tratamiento'); f.c.cantidad.ver(cl === 'ingrediente' || cl === 'producto'); f.c.precio.ver(cl === 'ingrediente' || cl === 'producto');
      f.c.tipoGasto.ver(cl === 'general'); f.c.desde.ver(cl === 'general'); f.c.hasta.ver(cl === 'general'); f.c.alcance.ver(cl === 'tratamiento');
      rot(f.c.cantidad, cl === 'producto' ? 'Cantidad (frascos o unidades)' : (CANT[un] || CANT.qq)); rot(f.c.precio, cl === 'producto' ? 'Precio de cada uno (B/.)' : (PREC[un] || PREC.qq));
      rot(f.c.producto, cl === 'tratamiento' ? 'Producto (si quiere anotarlo)' : 'Producto'); f.c.producto.spec.req = cl === 'producto';
      calc();
    }
    function armar() {
      var v = {}; Object.keys(f.c).forEach(function (k) { v[k] = f.c[k].oculto ? null : f.c[k].get(); });
      return { id: x.id, fecha: v.fecha, proveedor: v.proveedor || '', numero: v.numero || '', clase: v.clase, monto: v.monto, ingrediente: v.ingrediente || '', producto: v.producto || '', cantidad: v.cantidad, unidad: v.clase !== 'ingrediente' ? '' : (TAM[v.unidad] ? (v.sacoDe > 0 ? v.unidad + ':' + v.sacoDe + (v.unidad === 'saco' ? v.sacoUn : 'lb') : v.unidad) : v.unidad), precio: v.precio,
        alcance: v.clase === 'tratamiento' ? v.alcance : '', tipoGasto: v.tipoGasto || '', desde: v.desde || '', hasta: v.hasta || '', nota: v.nota || '' };
    }
    function calc() {
      if (!f) return; var o = armar(), cc = C(); res.innerHTML = ''; if (!U.fechaOk(o.fecha)) return;
      if (o.clase === 'ingrediente') {
        if (TAM[o.unidad]) { res.appendChild(h('span', o.unidad === 'saco' ? 'Escriba cuánto trae cada saco para sacar la cuenta.' : 'El programa lleva la comida en libras. Escriba cuántas libras pesa cada ' + (o.unidad === 'gal' ? 'galón' : 'litro') + ' de este ingrediente. La melaza pesa unas ' + (o.unidad === 'gal' ? '11.7 libras por galón.' : '3.1 libras por litro.'))); return; }
        var porUn = cc.lbUnidad(o.unidad), pl = o.precio === null ? null : o.precio / porUn, otra = o.unidad !== 'qq' && o.unidad !== 'lb', pu = cc.partesUnidad(o.unidad);
        if (otra) res.appendChild(h('span', !pu ? 'Cada kilo son ' : (pu.tipo === 'saco' ? 'Cada saco son ' : (pu.tipo === 'gal' ? 'Cada galón son ' : 'Cada litro son ')), h('b', U.lb(porUn) + ' lb')));
        res.appendChild(h('span', pl === null ? 'Con la cantidad y el precio, el programa saca el monto.' : ['Precio por libra ', h('b', U.B3(pl)), otra ? [' · por quintal ', h('b', U.B(pl * 100))] : null, ' · desde el ' + U.fFecha(o.fecha) + ' las raciones usan este precio.']));
        if (o.cantidad) res.appendChild(h('span', 'Entran al inventario ', h('b', U.lb(cc.aLibras(o.cantidad, o.unidad)) + ' lb'), otra ? ' (' + U.corto(cc.aLibras(o.cantidad, o.unidad) / 100, 2) + ' qq)' : null));
      }
      else if (o.clase === 'producto') { var pr = cc.reg('productos', o.producto); res.appendChild(h('span', (pr && pr.dosis && o.precio !== null) ? ['Cada dosis sale a ', h('b', U.B(o.precio / pr.dosis)), '. Se le carga al animal cuando se le aplica el paquete.'] : 'Esta factura pone el precio del producto. Al animal se le carga cuando se le aplica el paquete.')); }
      else if (o.clase === 'tratamiento') { var ids = o.alcance === 'ceba' ? cc.enCeba(o.fecha) : cc.enCorral(o.alcance, o.fecha); res.appendChild(h('span' + (ids.length ? '' : '.alerta'), ids.length ? ['Se reparte en partes iguales entre los ', h('b', ids.length), ' animales que había ese día', o.monto ? [': ', h('b', U.B(o.monto / ids.length)), ' a cada uno.'] : '.'] : 'Ese día no había animales anotados ahí. Quedará en los avisos.')); }
      else { var per = cc.periodo(o); res.appendChild(h('span', 'Se reparte entre los animales según los días que estuvo cada uno, del ', h('b', U.fFecha(per[0])), ' al ', h('b', U.fFecha(per[1])), (!o.desde && !o.hasta) ? ' (el mes de la fecha).' : '.')); }
    }
    ver();
    function guardar(m, otro) {
      if (!f.leer()) return; var o = armar();
      if (TAM[o.unidad]) { f.c.sacoDe.marca(); UI.toast('Falta llenar: ' + TAM[o.unidad].toLowerCase(), 'mal'); return; }
      if (o.clase === 'general' && o.desde && o.hasta && o.hasta < o.desde) { UI.toast('El período termina antes de empezar.', 'mal'); return; }
      App.guardarConAvisos(C().avisoFactura(o), [{ t: 'facturas', o: o }]).then(function (si) { if (!si) return; m.cerrar(); if (otro) App.editarFactura(null, { fecha: o.fecha, proveedor: o.proveedor, numero: o.numero, clase: o.clase, unidad: (C().partesUnidad(o.unidad) || {}).tipo || o.unidad || 'qq' }); });
    }
    var bot = App.botonesReg('facturas', id ? x : null, function (m) { guardar(m, false); });
    if (!id) bot.splice(2, 0, { texto: 'Guardar y anotar otro renglón', clase: 'maiz', accion: function (m) { guardar(m, true); } });
    UI.modal({ titulo: id ? 'Corregir factura o gasto' : 'Anotar factura o gasto', ancha: true, cuerpo: [f.el, res, UI.nota('Si una factura trae varias cosas, anote un renglón por cada una.', 'chico')], botones: bot });
  };

  /* ================= INVENTARIO (4.11) ================= */
  App.registrar('inventario', { t: 'Inventario', orden: 10, pintar: function (el) {
    var c = C(), yo = App.yo, inv = U.porNombre(c.inventario(U.hoy()), function (x) { return x.ing.nombre; });
    App.titulo(el, 'Inventario de ingredientes', 'Lo que entró por facturas, menos lo que salió en las raciones.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('Anotar conteo real', function () { App.editarInventario(null, { tipo: 'conteo' }); }), yo.d ? UI.boton('Inventario inicial', function () { App.editarInventario(null, { tipo: 'inicial' }); }, 'sec') : null));
    inv.filter(function (x) { return x.aviso && x.ing.activo !== false; }).forEach(function (x) { el.appendChild(h('div.aviso.rojo', h('b', x.ing.nombre + ' para ' + U.corto(Math.floor(x.dias), 0) + (Math.floor(x.dias) === 1 ? ' día' : ' días')), '. Quedan ' + U.lb(x.existencia) + ' lb.')); });
    el.appendChild(UI.tabla([{ t: 'Ingrediente', v: function (x) { return h('b', x.ing.nombre); } }, { t: 'Hay (lb)', n: 1, v: function (x) { return h('b' + (x.existencia < 0 ? '.alerta' : ''), { style: x.existencia < 0 ? { color: 'var(--rojo)' } : null }, U.fijo(x.existencia, 1)); } }, { t: 'Quintales', n: 1, v: function (x) { return U.fijo(x.existencia / 100, 2); } },
      { t: 'Se gasta al día', n: 1, v: function (x) { return x.usoDia ? U.fijo(x.usoDia, 1) + ' lb' : '—'; } }, { t: 'Alcanza para', n: 1, v: function (x) { return x.dias === null ? '—' : [U.corto(Math.floor(x.dias), 0) + (Math.floor(x.dias) === 1 ? ' día ' : ' días '), x.aviso ? UI.pill('Se acaba', 'rojo') : null]; } }],
      inv, { vacio: 'Todavía no hay ingredientes.', alTocar: function (x) { verIngrediente(x.ing.id); } }));
    el.appendChild(UI.nota('El gasto al día es el promedio de los últimos 7 días con ración. Toque un ingrediente para ver sus movimientos.', 'chico'));
  } });
  function verIngrediente(ing) {
    var c = C(), yo = App.yo, x = c.inventario(U.hoy()).filter(function (q) { return q.ing.id === ing; })[0]; if (!x) return;
    var NOM = { inicial: 'Inventario inicial', compra: 'Compra', uso: 'Raciones del día', conteo: 'Conteo real' };
    var m = UI.modal({ titulo: x.ing.nombre, ancha: true, cuerpo: [h('div.kpis', UI.kpi('Hay', U.fijo(x.existencia, 1) + ' lb', U.fijo(x.existencia / 100, 2) + ' quintales', 'oro'), UI.kpi('Comprado', U.fijo(x.comprado, 0) + ' lb'), UI.kpi('Usado en raciones', U.fijo(x.usado, 0) + ' lb'), UI.kpi('Aviso cuando queden', U.corto(x.limite, 0) + ' días')),
      UI.tabla([{ t: 'Fecha', v: function (e) { return U.fFecha(e.f); } }, { t: 'Movimiento', v: function (e) { return [NOM[e.t], e.t === 'conteo' && Math.abs(e.diferencia) > 0.05 ? h('small.ayuda', 'El programa calculaba ' + U.fijo(e.calculado, 1) + ' lb (' + (e.diferencia > 0 ? 'sobran ' : 'faltan ') + U.fijo(Math.abs(e.diferencia), 1) + ')') : null]; } },
        { t: 'Libras', n: 1, v: function (e) { return (e.t === 'uso' ? '− ' : (e.t === 'compra' ? '+ ' : '')) + U.fijo(e.lb, 1); } }, { t: 'Queda', n: 1, v: function (e) { return h('b', U.fijo(e.queda, 1)); } },
        yo.anota ? { t: '', v: function (e) { return (e.t === 'conteo' || (e.t === 'inicial' && yo.d)) ? h('button.lnk', { type: 'button', onclick: function () { m.cerrar(); App.editarInventario(e.ref); } }, 'Corregir') : ''; } } : null], (App.antiguoPrimero() ? x.ev : x.ev.slice().reverse()), { vacio: 'Sin movimientos todavía.', clase: 'chica' })],
      botones: [yo.anota ? { texto: 'Anotar conteo real', accion: function (mm) { mm.cerrar(); App.editarInventario(null, { tipo: 'conteo', ingrediente: ing }); } } : null, { texto: 'Cerrar', clase: 'sec', accion: function (mm) { mm.cerrar(); } }] });
  }
  App.editarInventario = function (id, base) {
    var c = C(), x = id ? c.reg('inventario', id) : Object.assign({ id: U.id('i'), fecha: U.hoy(), tipo: 'conteo', ingrediente: '' }, base || {}), ini = x.tipo === 'inicial', res = h('div.calc');
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: calc }, { id: 'ingrediente', t: 'Ingrediente', tipo: 'lista', req: true, valor: x.ingrediente, opciones: c.activos('ingredientes', x.ingrediente), alCambiar: calc },
      { id: 'unidad', t: 'Lo va a escribir en', tipo: 'chips', opciones: [{ id: 'lb', nombre: 'Libras' }, { id: 'qq', nombre: 'Quintales' }, { id: 'kg', nombre: 'Kilos' }], valor: 'lb', ancho: true, alCambiar: function (v) { rot(f.c.cant, v === 'qq' ? 'Quintales que hay' : (v === 'kg' ? 'Kilos que hay' : 'Libras que hay')); calc(); } },
      { id: 'cant', t: 'Libras que hay', tipo: 'num', req: true, valor: x.libras, grande: true, alCambiar: calc }, ini ? { id: 'precio', t: 'Precio por quintal (B/.)', tipo: 'dinero', valor: x.precio, ayuda: 'El precio con que arranca este ingrediente.' } : null, { id: 'nota', t: 'Nota', valor: x.nota, ancho: true }]);
    function libras() { var v = f.c.cant.get(); return v === null ? null : v * C().lbUnidad(f.c.unidad.get()); }
    function calc() {
      if (!f) return; res.innerHTML = ''; var ing = f.c.ingrediente.get(), fe = f.c.fecha.get(), lb = libras(); if (!ing || !U.fechaOk(fe)) { res.textContent = ini ? 'Lo que había el día que empezó a usar el programa.' : 'Escoja el ingrediente y escriba lo que contó.'; return; }
      if (ini) { res.textContent = 'Desde ese día el inventario arranca en esta cantidad.'; return; }
      var ev = C().movimientosIng(ing, fe).ev.filter(function (e) { return e.ref !== x.id; }), hay = ev.length ? ev[ev.length - 1].queda : 0;
      res.appendChild(h('span', 'El programa calcula ', h('b', U.fijo(hay, 1) + ' lb')));
      if (lb !== null) res.appendChild(h('span' + (Math.abs(lb - hay) > 0.05 ? '.alerta' : ''), Math.abs(lb - hay) <= 0.05 ? 'Cuadra.' : (lb > hay ? 'Sobran ' : 'Faltan ') + U.fijo(Math.abs(lb - hay), 1) + ' lb. El inventario queda en lo contado.'));
    }
    calc();
    UI.modal({ titulo: (id ? 'Corregir ' : '') + (ini ? 'Inventario inicial' : 'Conteo real'), cuerpo: [f.el, res], botones: App.botonesReg('inventario', id ? x : null, function (m) {
      var v = f.leer(); if (!v) return;
      var o = { id: x.id, fecha: v.fecha, tipo: ini ? 'inicial' : 'conteo', ingrediente: v.ingrediente, libras: libras(), nota: v.nota }; if (ini) o.precio = v.precio;
      App.guardar([{ t: 'inventario', o: o }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };

  /* ================= SALIDAS Y EMBARQUES (4.12) ================= */
  var TIPOS_SAL = [{ id: 'venta', nombre: 'Venta' }, { id: 'cria', nombre: 'Salida a cría' }];
  App.registrar('salidas', { t: 'Salidas', orden: 11, pintar: function (el) {
    var c = C(), yo = App.yo;
    App.titulo(el, 'Salidas y embarques', yo.dinero ? 'Los animales que salen y el resultado de cada embarque.' : 'Los animales que salen de la ceba y su peso en finca.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('+ Anotar salida', function () { App.editarSalida(null); })));
    var lista = App.porFecha(c.embarques(), function (e) { return e.s.fecha; });
    if (lista.length > 1) el.appendChild(App.botonOrden());
    el.appendChild(UI.tabla([{ t: 'Fecha', v: function (e) { return U.fFecha(e.s.fecha); } }, { t: 'Tipo', v: function (e) { return e.tipo === 'cria' ? 'Salida a cría' : 'Venta'; } }, { t: 'Animales', n: 1, v: function (e) { return e.n; } }, { t: 'Peso en finca', n: 1, v: function (e) { return U.lb(e.pesoFinca) + ' lb'; } },
      yo.dinero ? { t: 'Comprador', v: function (e) { return e.v ? c.nombre(e.v.comprador) : ''; } } : null, yo.dinero ? { t: 'Venta', n: 1, v: function (e) { return e.completa ? U.B(e.venta) : UI.pill(yo.d ? 'Faltan datos' : 'Sin datos', 'oro'); } } : null,
      yo.dinero ? { t: 'Ganancia', n: 1, v: function (e) { return e.completa ? h('b', { style: e.ganancia < 0 ? { color: 'var(--rojo)' } : null }, U.B(e.ganancia)) : '—'; } } : null],
      lista, { vacio: 'Todavía no hay salidas anotadas.', alTocar: function (e) { if (yo.dinero) App.verEmbarque(e.s.id); else if (yo.anota) App.editarSalida(e.s.id); } }));
  } });

  /* Parte 1: la anota cualquiera que anote. Animales y peso en finca. */
  App.editarSalida = function (id) {
    var c = C(), s = id ? c.reg('salidas', id) : { id: U.id('s'), fecha: U.hoy(), tipo: 'venta', animales: [] };
    var pesos = {}; (s.animales || []).forEach(function (x) { pesos[x.a] = x.peso; });
    var antes = function (fe) { return id ? U.sumaDias(fe, -1) : fe; };
    var zona = h('div'), tot = h('div.calc');
    var pick = App.eligeAnimales({ corral: '', fecha: antes(s.fecha), valor: (s.animales || []).map(function (x) { return x.a; }), alCambiar: verPesos, t: 'Animales que salen' });
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: s.fecha, alCambiar: pon }, { id: 'tipo', t: 'Tipo de salida', tipo: 'chips', opciones: TIPOS_SAL, valor: s.tipo === 'cria' ? 'cria' : 'venta' },
      { id: 'corral', t: 'Ver animales de', tipo: 'lista', vacio: 'Toda la ceba', opciones: c.corrales(), valor: '', alCambiar: pon, ancho: true }, pick.el]);
    var fn = UI.form([{ id: 'nota', t: 'Nota', valor: s.nota, ancho: true }]);
    function pon() { var fe = f.c.fecha.get(); if (U.fechaOk(fe)) pick.pon(f.c.corral.get(), antes(fe)); }
    function total() { var ids = pick.get(), con = ids.filter(function (a) { return pesos[a]; }); tot.innerHTML = ''; tot.appendChild(h('span', 'Salen ', h('b', ids.length), ' animales')); tot.appendChild(h('span', 'Peso en finca ', h('b', U.lb(U.suma(ids, function (a) { return U.n0(pesos[a]); })) + ' lb'))); if (con.length < ids.length) tot.appendChild(h('span.alerta', 'Faltan ' + (ids.length - con.length) + ' pesos')); }
    function verPesos() {
      var cc = C(), ids = pick ? pick.get() : []; zona.innerHTML = ''; if (ids.length) zona.appendChild(h('h3', 'Peso en finca de cada uno (lb)'));
      ids.map(function (a) { return cc.reg('animales', a); }).filter(Boolean).sort(function (a, b) { return U.ordenNum(a.numero, b.numero); }).forEach(function (a) {
        var u = cc.ultimoPeso(a.id), inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Peso lb', value: pesos[a.id] === null || pesos[a.id] === undefined ? '' : pesos[a.id], 'aria-label': 'Peso de ' + a.numero, oninput: function () { pesos[a.id] = U.num(inp.value); total(); } });
        zona.appendChild(h('div.fila-ed.peso', { style: { gridTemplateColumns: '1.6fr 1fr' } }, h('div', h('b', '#' + a.numero), h('small.ayuda', [cc.nombre(a.color), u ? 'último ' + U.lb(u.peso) + ' lb' : ''].filter(Boolean).join(' · '))), inp));
      });
      total();
    }
    verPesos();
    UI.modal({ titulo: id ? 'Corregir salida' : 'Anotar salida', ancha: true, cuerpo: [f.el, zona, tot, fn.el, App.yo.d ? UI.nota('Después de guardar, abra la salida para poner los datos de la venta.', 'chico') : UI.nota('Los datos de la venta los pone después el dueño.', 'chico')],
      botones: [(id && App.yo.d) ? { texto: 'Borrar', clase: 'rojo sec', accion: function (m) { App.borrar('salidas', s.id, '¿Borrar esta salida? Los animales vuelven a la ceba. Queda en el historial y se puede devolver.', C().reg('ventas', s.id) ? [{ t: 'ventas', id: s.id, borrar: true }] : []).then(function (si) { if (si) m.cerrar(); }); } } : null,
        { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
          var v = f.leer(); if (!v) return; var ids = pick.get(), cc = C();
          if (!ids.length) { UI.toast('Escoja al menos un animal.', 'mal'); return; }
          var avisos = [], sinPeso = ids.filter(function (a) { return !pesos[a]; }).length, fuera = ids.filter(function (a) { var l = cc.linea(a); return l && l.fin && l.fin.ref !== s.id; });
          if (fuera.length) { UI.toast('Hay animales que ya salieron o murieron: ' + fuera.slice(0, 4).map(function (a) { return '#' + cc.reg('animales', a).numero; }).join(', '), 'mal'); return; }
          if (sinPeso) avisos.push('No cuadra: ' + sinPeso + ' animal' + (sinPeso > 1 ? 'es no tienen' : ' no tiene') + ' peso en finca.');
          ids.forEach(function (a) { if (pesos[a]) avisos = avisos.concat(cc.avisoPeso(a, v.fecha, pesos[a], s.id)); });
          App.guardarConAvisos(avisos, [{ t: 'salidas', o: { id: s.id, fecha: v.fecha, tipo: v.tipo, animales: ids.map(function (a) { return { a: a, peso: pesos[a] === undefined ? null : pesos[a] }; }), nota: fn.c.nota.get() } }]).then(function (si) { if (si) { m.cerrar(); if (App.yo.d && !id) App.editarVenta(s.id); } });
        } }] });
  };

  /* Lo que ven el Dueño y el Boss de un embarque. */
  App.verEmbarque = function (id) {
    var c = C(), yo = App.yo, s = c.reg('salidas', id); if (!s) return; var e = c.embarque(s), cria = e.tipo === 'cria', cuerpo = [];
    if (!e.v) cuerpo.push(h('div.aviso', yo.d ? 'Faltan los datos de la venta. Toque “Datos de la venta”.' : 'El dueño todavía no ha puesto los datos de la venta.'));
    if (e.sinEntrada) cuerpo.push(h('div.aviso.rojo', e.sinEntrada + ' animal' + (e.sinEntrada > 1 ? 'es no tienen' : ' no tiene') + ' precio de entrada. La ganancia sale más alta de lo que es hasta que se ponga.'));
    var k = [UI.kpi('Animales', e.n), UI.kpi('Peso en finca', U.lb(e.pesoFinca) + ' lb', e.n ? 'Promedio ' + U.lb(e.pesoFinca / e.n) + ' lb' : '')];
    if (!cria && e.v) k.push(UI.kpi('Peso en matadero', e.pesoMatadero ? U.lb(e.pesoMatadero) + ' lb' : '—', e.merma !== null ? 'Merma ' + U.pct(e.merma) : ''), UI.kpi('Libras en canal', e.canal ? U.lb(e.canal) + ' lb' : '—', e.promCanal ? 'Promedio ' + U.lb(e.promCanal) + ' lb' : ''), UI.kpi('Rendimiento', U.pct(e.rendimiento), e.rendMatadero ? 'Sobre matadero ' + U.pct(e.rendMatadero) : ''),
      UI.kpi('Venta', U.B(e.venta), e.v.precioLb !== null ? U.B(e.v.precioLb) + ' la libra en canal' : ''), UI.kpi('Guías y transporte', U.B(e.guiasTransporte), U.n0(e.v.devuelto) ? 'Ya con ' + U.B(e.v.devuelto) + ' devueltos' : ''));
    if (cria && e.v) k.push(UI.kpi('Valor con que salen', U.B(e.venta), e.conPrecio + ' de ' + e.n + ' con valor'));
    k.push(UI.kpi('Gastado en estos animales', U.B(e.gastado), 'Entrada más todo lo gastado'));
    if (e.completa) k.push(UI.kpi('Ganancia', U.B(e.ganancia), null, e.ganancia < 0 ? 'rojo' : 'oro'), UI.kpi('Ganancia por animal', U.B(e.porAnimal), null, e.porAnimal < 0 ? 'rojo' : ''));
    cuerpo.push(h('div.kpis', k));
    if (e.v && !cria) cuerpo.push(h('p.sub', 'Comprador: ' + (c.nombre(e.v.comprador) || 'sin anotar') + (e.v.factura ? ' · Factura ' + e.v.factura : '') + (e.v.nota ? ' · ' + e.v.nota : '')));
    cuerpo.push(UI.tabla([{ t: 'Animal', v: function (x) { return c.rotulo(x.a); } }, { t: 'Peso finca', n: 1, v: function (x) { return U.lb(x.peso); } }, { t: 'Entrada', n: 1, v: function (x) { return x.entrada === null ? UI.pill('Sin precio', 'oro') : U.B(x.entrada); } }, { t: 'Gastado', n: 1, v: function (x) { return U.B(x.gastado); } }, { t: 'Total', n: 1, v: function (x) { return h('b', U.B(x.total)); } },
      cria ? { t: 'Sale en', n: 1, v: function (x) { return x.precioCria === undefined ? '—' : U.B(x.precioCria); } } : null, cria ? { t: 'Ganancia', n: 1, v: function (x) { return x.ganancia === undefined ? '—' : U.B(x.ganancia); } } : null], e.animales, { clase: 'chica' }));
    UI.modal({ titulo: (cria ? 'Salida a cría' : 'Embarque') + ' del ' + U.fFecha(s.fecha), ancha: true, cuerpo: cuerpo, botones: [yo.d ? { texto: 'Corregir animales y pesos', clase: 'sec', accion: function (m) { m.cerrar(); App.editarSalida(id); } } : null,
      yo.d ? { texto: 'Datos de la venta', accion: function (m) { m.cerrar(); App.editarVenta(id); } } : null, { texto: 'Reporte', clase: 'sec', accion: function (m) { m.cerrar(); App.ir('reportes', { cual: 'embarque', salida: id }); } }, { texto: 'Cerrar', clase: 'sec', accion: function (m) { m.cerrar(); } }] });
  };

  /* Parte 2: solo el Dueño. */
  App.editarVenta = function (id) {
    var c = C(), s = c.reg('salidas', id); if (!s || !App.yo.d) return; var e = c.embarque(s), v = c.reg('ventas', id) || { id: id }, cria = e.tipo === 'cria', res = h('div.calc'), f, pc = Object.assign({}, v.precioCria || {}), zona = h('div');
    if (cria) {
      f = UI.form([{ id: 'nota', t: 'Nota', valor: v.nota, ancho: true }]);
      e.animales.forEach(function (x) { var inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Valor B/.', value: pc[x.a] === undefined || pc[x.a] === null ? '' : pc[x.a], 'aria-label': 'Valor', oninput: function () { var n = U.num(inp.value); if (n === null) delete pc[x.a]; else pc[x.a] = n; calc(); } });
        zona.appendChild(h('div.fila-ed.peso', { style: { gridTemplateColumns: '1.6fr 1fr' } }, h('div', h('b', c.rotulo(x.a)), h('small.ayuda', 'Lleva gastado ' + (x.total === null ? 'sin precio de entrada' : U.B(x.total)))), inp)); });
    } else {
      f = UI.form([{ id: 'comprador', t: 'Comprador', tipo: 'lista', req: true, valor: v.comprador, opciones: function () { return C().activos('compradores', v.comprador); }, agregar: function () { return App.editarComprador(null); }, alCambiar: function (k) { var cp = C().reg('compradores', k); if (cp && cp.precioLb && f.c.precioLb.get() === null) f.c.precioLb.set(cp.precioLb); calc(); } },
        { id: 'pesoMatadero', t: 'Peso en matadero (lb)', tipo: 'num', valor: v.pesoMatadero, alCambiar: calc },
        { id: 'forma', t: 'Libras en canal', tipo: 'chips', ancho: true, opciones: [{ id: 'total', nombre: 'El total' }, { id: 'lista', nombre: 'Una por una' }], valor: (v.canales && v.canales.length) ? 'lista' : 'total', alCambiar: function (k) { f.c.lbCanal.ver(k === 'total'); f.c.canales.ver(k === 'lista'); calc(); } },
        { id: 'lbCanal', t: 'Total de libras en canal', tipo: 'num', valor: v.lbCanal, alCambiar: calc }, { id: 'canales', t: 'Libras de cada canal (una en cada renglón)', tipo: 'nota', filas: 6, ancho: true, valor: (v.canales || []).join('\n'), alCambiar: calc },
        { id: 'precioLb', t: 'Precio por libra en canal (B/.)', tipo: 'dinero', valor: v.precioLb, alCambiar: calc }, { id: 'guias', t: 'Guías (B/.)', tipo: 'dinero', valor: v.guias, alCambiar: calc }, { id: 'transporte', t: 'Transporte (B/.)', tipo: 'dinero', valor: v.transporte, alCambiar: calc },
        { id: 'devuelto', t: 'Le devolvieron (B/.)', ayuda: 'De guías o transporte.', tipo: 'dinero', valor: v.devuelto, alCambiar: calc }, { id: 'factura', t: 'Número de factura', valor: v.factura }, { id: 'nota', t: 'Nota', valor: v.nota, ancho: true }]);
      f.c.lbCanal.ver(f.c.forma.get() === 'total'); f.c.canales.ver(f.c.forma.get() === 'lista');
    }
    function canales() { return String(f.c.canales.inp.value || '').split(/[\n;]+/).map(function (t) { return U.num(t); }).filter(function (n) { return n !== null; }); }
    function armar() {
      if (cria) return { id: id, precioCria: pc, nota: f.c.nota.get() };
      var lista = f.c.forma.get() === 'lista';
      return { id: id, comprador: f.c.comprador.get(), pesoMatadero: f.c.pesoMatadero.get(), lbCanal: lista ? null : f.c.lbCanal.get(), canales: lista ? canales() : [], precioLb: f.c.precioLb.get(), guias: f.c.guias.get(), transporte: f.c.transporte.get(), devuelto: f.c.devuelto.get(), factura: f.c.factura.get(), nota: f.c.nota.get() };
    }
    function calc() {
      if (!f) return; res.innerHTML = ''; var o = armar();
      if (cria) { var con = e.animales.filter(function (x) { return pc[x.a] !== undefined; }), gan = U.suma(con, function (x) { return pc[x.a] - (U.n0(x.entrada) + x.gastado); }); res.appendChild(h('span', con.length + ' de ' + e.n + ' con valor')); if (con.length) res.appendChild(h('span', 'Ganancia ', h('b', U.B(gan)))); return; }
      var canal = o.canales.length ? U.suma(o.canales) : o.lbCanal, venta = (canal && o.precioLb !== null) ? canal * o.precioLb : null, gyt = U.n0(o.guias) + U.n0(o.transporte) - U.n0(o.devuelto);
      if (o.canales.length) res.appendChild(h('span', o.canales.length + ' canales, ', h('b', U.lb(canal) + ' lb')));
      if (o.pesoMatadero && e.pesoFinca) res.appendChild(h('span', 'Merma ', h('b', U.pct((e.pesoFinca - o.pesoMatadero) / e.pesoFinca * 100))));
      if (canal && e.pesoFinca) res.appendChild(h('span', 'Rendimiento ', h('b', U.pct(canal / e.pesoFinca * 100))));
      if (venta !== null) { res.appendChild(h('span', 'Venta ', h('b', U.B(venta)))); res.appendChild(h('span', 'Guías y transporte ', h('b', U.B(gyt)))); res.appendChild(h('span', 'Gastado ', h('b', U.B(e.gastado)))); res.appendChild(h('span', 'Ganancia ', h('b', U.B(venta - gyt - e.gastado)), ' · por animal ', h('b', U.B((venta - gyt - e.gastado) / (e.n || 1))))); }
      else res.appendChild(h('span', 'Con las libras en canal y el precio sale la ganancia.'));
    }
    calc();
    UI.modal({ titulo: cria ? 'Valor de la salida a cría' : 'Datos de la venta', ancha: true, cuerpo: [h('p.sub', U.fFecha(s.fecha) + ' · ' + e.n + ' animales · ' + U.lb(e.pesoFinca) + ' lb en finca'), cria ? [UI.nota('Ponga el valor con que cada animal pasa a la cría. La ganancia es ese valor menos lo que lleva gastado.', 'chico'), zona] : null, f.el, res],
      botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
        if (!f.leer()) return; var o = armar(), cc = C(), avisos = [];
        if (!cria) {
          var canal = o.canales.length ? U.suma(o.canales) : o.lbCanal;
          if (o.canales.length && o.canales.length !== e.n) avisos.push('No cuadra: anotó ' + o.canales.length + ' canales y salieron ' + e.n + ' animales.');
          if (o.pesoMatadero && e.pesoFinca && o.pesoMatadero > e.pesoFinca) avisos.push('Peso raro: el peso en matadero es mayor que el peso en finca.');
          if (canal && e.pesoFinca && canal > e.pesoFinca) avisos.push('Peso raro: las libras en canal son más que el peso en finca.');
          var ant = null; cc.embarques().forEach(function (q) { if (q.s.id !== id && q.tipo === 'venta' && q.v && q.v.precioLb && q.s.fecha <= s.fecha) ant = q; });
          if (ant && o.precioLb && Math.abs(o.precioLb - ant.v.precioLb) / ant.v.precioLb * 100 > cc.aj('limPrecioPct')) avisos.push('Precio raro: la venta anterior fue a ' + U.B(ant.v.precioLb) + ' la libra y esta va a ' + U.B(o.precioLb) + '.');
        }
        App.guardarConAvisos(avisos, [{ t: 'ventas', o: o }]).then(function (si) { if (si) { m.cerrar(); App.verEmbarque(id); } });
      } }] });
  };
  App.editarComprador = function (id) {
    return new Promise(function (ok) {
      var p = id ? C().reg('compradores', id) : { id: U.id('co'), activo: true }, hecho = false;
      var f = UI.form([{ id: 'nombre', t: 'Nombre del comprador', req: true, valor: p.nombre, ancho: true }, { id: 'precioLb', t: 'Precio normal por libra en canal (B/.)', tipo: 'dinero', valor: p.precioLb, ayuda: 'Sale ya puesto al anotar una venta. Se puede cambiar en cada venta.' }]);
      UI.modal({ titulo: id ? 'Corregir comprador' : 'Nuevo comprador', chica: true, cuerpo: f.el, alCerrar: function () { if (!hecho) ok(null); }, botones: [
        id ? { texto: 'Quitar', clase: 'rojo sec', accion: function (m) { App.guardar([{ t: 'compradores', o: { id: p.id, activo: false } }]).then(function (g) { if (g) m.cerrar(); }); } } : null,
        { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) { var v = f.leer(); if (!v) return; App.guardar([{ t: 'compradores', o: { id: p.id, nombre: v.nombre, precioLb: v.precioLb, activo: true } }]).then(function (si) { if (si) { hecho = true; m.cerrar(); ok(p.id); } }); } }] });
    });
  };
})();
