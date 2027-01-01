/* Reportes (sección 7). Cada uno se arma una vez y sale igual en pantalla, PDF y Excel.
   Los de plata del ganado solo existen para el Dueño y el Boss: a los demás ni les llegan esos datos. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; }, N = function (n, t) { return App.Salida.N(n, t); };
  var B = function (n) { return N(n === null || n === undefined ? null : U.r2(n), U.B(n)); }, Lb = function (n, d) { return N(n, n === null || n === undefined ? '—' : U.corto(n, d === undefined ? 1 : d)); }, P = function (n) { return N(n, U.pct(n)); }, F = function (f) { return U.fFecha(f); };
  var dentro = function (f, p) { return (!p.desde || f >= p.desde) && (!p.hasta || f <= p.hasta); };
  function fechas(p) { return p.desde && p.hasta ? 'Del ' + F(p.desde) + ' al ' + F(p.hasta) : (p.desde ? 'Desde el ' + F(p.desde) : (p.hasta ? 'Todo lo anotado hasta el ' + F(p.hasta) : 'Todo lo anotado')); }
  function graf(p, id, titulo, clase, etiquetas, series, unidad) { return (p.graficos || {})[id] === false ? null : { tipo: 'grafico', id: id, titulo: titulo, clase: clase, etiquetas: etiquetas, series: series, unidad: unidad }; }
  function porMes(lista, fecha, valor) { var m = {}; lista.forEach(function (x) { var k = fecha(x).slice(0, 7); m[k] = (m[k] || 0) + valor(x); }); var ks = Object.keys(m).sort(); return { etiquetas: ks.map(function (k) { return U.fMes(k + '-01'); }), datos: ks.map(function (k) { return U.r2(m[k]); }) }; }

  var R = {};
  /* ---- Embarque ---- */
  R.embarque = { t: 'Embarque', dinero: true, sinFechas: true, pide: ['salida'], graficos: [['plata', 'En qué se fue la plata'], ['pesos', 'Peso en finca de cada animal']], armar: function (p) {
    var c = C(), s = c.reg('salidas', p.salida); if (!s) return { titulo: 'Embarque', sub: '', bloques: [{ tipo: 'nota', texto: 'Escoja un embarque.' }] };
    var e = c.embarque(s), cria = e.tipo === 'cria', k = [{ t: 'Animales', v: N(e.n, String(e.n)) }, { t: 'Peso en finca', v: Lb(e.pesoFinca), extra: 'lb' }], bl = [];
    if (!e.v) bl.push({ tipo: 'nota', texto: 'Faltan los datos de la venta.' });
    if (e.sinEntrada) bl.push({ tipo: 'nota', clase: 'rojo', texto: e.sinEntrada + ' animal(es) sin precio de entrada: la ganancia sale más alta de lo que es.' });
    if (!cria && e.v) k.push({ t: 'Peso en matadero', v: Lb(e.pesoMatadero), extra: 'Merma ' + U.pct(e.merma) }, { t: 'Libras en canal', v: Lb(e.canal), extra: 'Promedio ' + U.lb(e.promCanal) + ' lb' }, { t: 'Rendimiento', v: P(e.rendimiento) }, { t: 'Precio por lb en canal', v: B(e.v.precioLb) }, { t: 'Venta', v: B(e.venta) }, { t: 'Guías y transporte', v: B(e.guiasTransporte) });
    if (cria && e.v) k.push({ t: 'Valor con que salen', v: B(e.venta) });
    k.push({ t: 'Gastado en estos animales', v: B(e.gastado), extra: 'Entrada más todo lo gastado' });
    if (e.completa) k.push({ t: 'Ganancia', v: B(e.ganancia), clase: e.ganancia < 0 ? 'rojo' : 'oro' }, { t: 'Ganancia por animal', v: B(e.porAnimal), clase: e.porAnimal < 0 ? 'rojo' : '' });
    bl.push({ tipo: 'kpis', items: k });
    var tot = { ent: 0, com: 0, san: 0, gen: 0 };
    var filas = e.animales.map(function (x) { var a = c.reg('animales', x.a) || {}, g = c.gastado(x.a), gd = c.gdp(x.a), l = c.linea(x.a), dias = l && l.entrada ? U.dias(l.entrada, s.fecha) : null, otros = g.general + g.muerte + g.inicial;
      tot.ent += U.n0(x.entrada); tot.com += g.comida; tot.san += g.paquete + g.trat; tot.gen += otros;
      return ['#' + (a.numero || ''), c.nombre(a.color), N(dias, dias === null ? '—' : String(dias)), Lb(a.pesoEntrada), Lb(x.peso), Lb(gd ? gd.gan : null), N(gd ? gd.gdp : null, gd && gd.gdp !== null ? U.fijo(gd.gdp, 2) : '—'), B(x.entrada), B(g.comida), B(g.paquete + g.trat), B(otros), B(x.total)].concat(cria ? [B(x.precioCria === undefined ? null : x.precioCria), B(x.ganancia === undefined ? null : x.ganancia)] : []); });
    bl.push({ tipo: 'tabla', titulo: 'Animal por animal', cols: [{ t: 'Número' }, { t: 'Color' }, { t: 'Días', n: 1 }, { t: 'Peso entrada', n: 1 }, { t: 'Peso finca', n: 1 }, { t: 'Lb ganadas', n: 1 }, { t: 'Lb por día', n: 1 }, { t: 'Entrada', n: 1 }, { t: 'Comida', n: 1 }, { t: 'Sanidad', n: 1 }, { t: 'Generales y otros', n: 1 }, { t: 'Total', n: 1 }].concat(cria ? [{ t: 'Sale en', n: 1 }, { t: 'Ganancia', n: 1 }] : []), filas: filas,
      pie: ['Total', '', '', '', Lb(e.pesoFinca), '', '', B(tot.ent), B(tot.com), B(tot.san), B(tot.gen), B(e.gastado)].concat(cria ? ['', ''] : []) });
    bl.push(graf(p, 'plata', 'En qué se fue la plata (B/.)', 'barra', ['Entrada', 'Comida', 'Sanidad', 'Generales y otros'].concat(cria ? [] : ['Guías y transporte']), [{ nombre: 'B/.', datos: [tot.ent, tot.com, tot.san, tot.gen].concat(cria ? [] : [e.guiasTransporte || 0]).map(U.r2) }]));
    bl.push(graf(p, 'pesos', 'Peso en finca de cada animal (lb)', 'barra', e.animales.map(function (x) { var a = c.reg('animales', x.a); return '#' + (a ? a.numero : ''); }), [{ nombre: 'Libras', datos: e.animales.map(function (x) { return x.peso; }) }]));
    return { titulo: (cria ? 'Salida a cría' : 'Embarque') + ' del ' + F(s.fecha), sub: (e.v && !cria ? 'Comprador: ' + (c.nombre(e.v.comprador) || 'sin anotar') + ' · ' : '') + 'Fecha del embarque: ' + F(s.fecha), archivo: 'embarque-' + s.fecha, horizontal: true, bloques: bl };
  } };
  /* ---- Compradores ---- */
  R.compradores = { t: 'Compradores', dinero: true, graficos: [['ganancia', 'Ganancia por animal'], ['rend', 'Rendimiento']], armar: function (p) {
    var c = C(), l = c.compradores(p.desde, p.hasta);
    return { titulo: 'Comparar compradores', sub: fechas(p), archivo: 'compradores', horizontal: true, bloques: [
      { tipo: 'tabla', titulo: 'Por comprador', vacio: 'No hay embarques con datos de venta en estas fechas.', cols: [{ t: 'Comprador' }, { t: 'Embarques', n: 1 }, { t: 'Animales', n: 1 }, { t: 'Rendimiento', n: 1 }, { t: 'Merma', n: 1 }, { t: 'Precio por lb canal', n: 1 }, { t: 'Venta', n: 1 }, { t: 'Guías y transporte', n: 1 }, { t: 'Ganancia', n: 1 }, { t: 'Ganancia por animal', n: 1 }],
        filas: l.map(function (x) { return [c.nombre(x.comprador) || 'Sin anotar', N(x.embarques, String(x.embarques)), N(x.animales, String(x.animales)), P(x.rendimiento), P(x.merma), B(x.precio), B(x.venta), B(x.gyt), B(x.ganancia), B(x.porAnimal)]; }) },
      graf(p, 'ganancia', 'Ganancia por animal (B/.)', 'barra', l.map(function (x) { return c.nombre(x.comprador); }), [{ nombre: 'B/. por animal', datos: l.map(function (x) { return U.r2(x.porAnimal); }) }]),
      graf(p, 'rend', 'Rendimiento en canal (%)', 'barra', l.map(function (x) { return c.nombre(x.comprador); }), [{ nombre: 'Rendimiento %', datos: l.map(function (x) { return x.rendimiento === null ? null : U.r2(x.rendimiento); }) }])] };
  } };
  /* ---- Resultado general ---- */
  R.resultado = { t: 'Resultado general', dinero: true, graficos: [['emb', 'Ganancia de cada embarque']], armar: function (p) {
    var c = C(), r = c.resultado(p.desde, p.hasta), emb = c.embarques().filter(function (e) { return dentro(e.s.fecha, p); });
    return { titulo: 'Resultado general', sub: fechas(p), archivo: 'resultado-general', bloques: [
      { tipo: 'kpis', items: [{ t: 'Ganancia de los embarques', v: B(r.embarques), extra: r.nEmb + ' embarques' }, { t: 'Ganancia de salidas a cría', v: B(r.cria), extra: r.nCria + ' salidas' }, { t: 'Pérdida por muertes', v: B(r.muertes), extra: r.nMuertes + ' muertes', clase: r.muertes ? 'rojo' : '' }, { t: 'Resultado', v: B(r.total), clase: r.total < 0 ? 'rojo' : 'oro' }] },
      r.sinEntrada ? { tipo: 'nota', clase: 'rojo', texto: r.sinEntrada + ' muerte(s) sin precio de entrada: no están contadas en la pérdida.' } : null,
      emb.some(function (e) { return !e.completa; }) ? { tipo: 'nota', texto: 'Hay salidas sin datos de venta en estas fechas: no entran en la cuenta hasta que el dueño los ponga.' } : null,
      { tipo: 'tabla', titulo: 'Embarques y salidas a cría', cols: [{ t: 'Fecha' }, { t: 'Tipo' }, { t: 'Comprador' }, { t: 'Animales', n: 1 }, { t: 'Venta', n: 1 }, { t: 'Gastado', n: 1 }, { t: 'Ganancia', n: 1 }, { t: 'Por animal', n: 1 }],
        filas: emb.map(function (e) { return [F(e.s.fecha), e.tipo === 'cria' ? 'Salida a cría' : 'Venta', e.v ? c.nombre(e.v.comprador) : '', N(e.n, String(e.n)), e.completa ? B(e.venta) : 'Faltan datos', B(e.gastado), B(e.ganancia), B(e.porAnimal)]; }), pie: ['Total', '', '', '', '', '', B(r.embarques + r.cria), ''] },
      { tipo: 'tabla', titulo: 'Muertes', vacio: 'No hubo muertes en estas fechas.', cols: [{ t: 'Fecha' }, { t: 'Animal' }, { t: 'Causa' }, { t: 'Pérdida', n: 1 }], filas: r.listaMuertes.map(function (x) { return [F(x.m.fecha), c.rotulo(x.m.animal), c.nombre(x.m.causa) || 'Sin anotar', x.perdida === null ? 'Sin precio' : B(x.perdida)]; }), pie: ['Total', '', '', B(r.muertes)] },
      graf(p, 'emb', 'Ganancia de cada embarque (B/.)', 'barra', emb.filter(function (e) { return e.completa; }).map(function (e) { return F(e.s.fecha); }), [{ nombre: 'Ganancia', datos: emb.filter(function (e) { return e.completa; }).map(function (e) { return U.r2(e.ganancia); }) }])] };
  } };
  /* ---- Pesajes por corral ---- */
  R.pesajes = { t: 'Pesajes por corral', pide: ['corral'], graficos: [['prom', 'Peso promedio de cada corral'], ['gdp', 'Libras por día de cada animal']], armar: function (p) {
    var c = C(), hasta = p.hasta || U.hoy(), corrales = c.corrales(p.corral).filter(function (k) { return !p.corral || k.id === p.corral; }), bl = [], series = [], fset = {};
    var ses = []; corrales.forEach(function (k) { var s = c.pesajesCorral(k.id); s.forEach(function (d, i) { if (!dentro(d.f, p)) return; var dias = i ? U.dias(s[i - 1].f, d.f) : 0; fset[d.f] = 1; ses.push([F(d.f), k.nombre, c.TIPOS_PESAJE[d.tipo] || 'Intermedio', N(d.n, d.n + (d.porPromedio ? ' (promedio)' : '')), Lb(d.promedio), N(dias ? (d.promedio - s[i - 1].promedio) / dias : null, dias ? U.fijo((d.promedio - s[i - 1].promedio) / dias, 2) : '—')]); }); });
    var fs = Object.keys(fset).sort(); corrales.forEach(function (k) { var s = c.pesajesCorral(k.id).filter(function (d) { return dentro(d.f, p); }); if (s.length) series.push({ nombre: k.nombre, datos: fs.map(function (f) { var d = s.filter(function (q) { return q.f === f; })[0]; return d ? U.r2(d.promedio) : null; }) }); });
    bl.push({ tipo: 'kpis', items: corrales.map(function (k) { var g = c.gdpCorral(k.id, hasta); return { t: k.nombre, v: N(g ? g.gdp : null, g ? U.fijo(g.gdp, 2) : '—'), extra: 'lb por día desde el último pesaje · ' + c.enCorral(k.id, hasta).length + ' animales' }; }) });
    bl.push({ tipo: 'tabla', titulo: 'Pesajes', cols: [{ t: 'Fecha' }, { t: 'Corral' }, { t: 'Pesaje' }, { t: 'Animales', n: 1 }, { t: 'Peso promedio', n: 1 }, { t: 'Lb por día', n: 1 }], filas: ses, vacio: 'No hay pesajes en estas fechas.' });
    var at = []; corrales.forEach(function (k) { at = at.concat(c.atrasados(k.id, hasta)); });
    bl.push({ tipo: 'tabla', titulo: 'Animal por animal (desde que entró)', vacio: 'Se necesitan dos pesos por animal.', cols: [{ t: 'Animal' }, { t: 'Corral' }, { t: 'Primer peso', n: 1 }, { t: 'Último peso', n: 1 }, { t: 'Días', n: 1 }, { t: 'Lb ganadas', n: 1 }, { t: 'Lb por día', n: 1 }, { t: 'Contra su corral', n: 1 }, { t: '' }],
      filas: at.map(function (x) { return [c.rotulo(x.id), c.nombre(x.corral), Lb(x.g.ini.peso), Lb(x.g.fin.peso), N(x.g.dias, String(x.g.dias)), Lb(x.g.gan), N(x.g.gdp, U.fijo(x.g.gdp, 2)), P(x.pct), x.atrasado ? 'ATRASADO' : '']; }) });
    var nAt = at.filter(function (x) { return x.atrasado; }).length; if (at.length) bl.push({ tipo: 'nota', texto: nAt ? nAt + ' animal(es) atrasado(s): ganan menos del ' + c.aj('pctAtrasado') + '% del promedio de su corral.' : 'Ningún animal atrasado (menos del ' + c.aj('pctAtrasado') + '% del promedio de su corral).' });
    bl.push(graf(p, 'prom', 'Peso promedio de cada corral (lb)', 'linea', fs.map(F), series, 'libras'));
    bl.push(graf(p, 'gdp', 'Libras por día de cada animal', 'barra', at.slice(0, 80).map(function (x) { var a = c.reg('animales', x.id); return '#' + (a ? a.numero : ''); }), [{ nombre: 'Lb por día', datos: at.slice(0, 80).map(function (x) { return U.r2(x.g.gdp); }) }]));
    return { titulo: 'Pesajes por corral', sub: fechas(p) + (p.corral ? ' · ' + c.nombre(p.corral) : ''), archivo: 'pesajes', bloques: bl };
  } };
  /* ---- Comida ---- */
  R.comida = { t: 'Comida', pide: ['corral'], graficos: [['dia', 'Libras de comida por día'], ['corral', 'Costo de comida por corral']], armar: function (p) {
    var c = C(), rc = c.racionesCalc().filter(function (o) { return dentro(o.r.fecha, p) && (!p.corral || o.x.corrales.some(function (k) { return k.c === p.corral; })); });
    var porCorral = {}, porDieta = {}, porIng = {}, porDia = {}, lb = 0, costo = 0;
    rc.forEach(function (o) {
      o.x.corrales.forEach(function (k) { if (p.corral && k.c !== p.corral) return; var x = porCorral[k.c] || (porCorral[k.c] = { lb: 0, costo: 0, ad: 0, d: {} }); x.lb += k.lb; x.costo += k.costo; if (!x.d[o.r.fecha] || k.n > x.d[o.r.fecha]) { x.ad += k.n - (x.d[o.r.fecha] || 0); x.d[o.r.fecha] = k.n; } lb += k.lb; costo += k.costo; porDia[o.r.fecha] = (porDia[o.r.fecha] || 0) + k.lb;
        var d = porDieta[o.r.dieta] || (porDieta[o.r.dieta] = { lb: 0, costo: 0 }); d.lb += k.lb; d.costo += k.costo;
        var parte = o.x.lb ? k.lb / o.x.lb : 0; o.x.ings.forEach(function (i) { var g = porIng[i.ing] || (porIng[i.ing] = { lb: 0, costo: 0 }); g.lb += i.lb * parte; g.costo += U.n0(i.costo) * parte; }); });
    });
    var dias = Object.keys(porDia).sort(), cmp = c.compararDietas(p.desde, p.hasta, p.corral);
    var det = rc.map(function (o) { return [F(o.r.fecha), c.TURNOS[o.r.turno] || '', c.nombre(o.r.dieta), o.x.corrales.map(function (k) { return c.nombre(k.c) + ' (' + k.n + ')'; }).join(', '), P(o.x.pct), Lb(o.x.lb, 2), Lb(o.x.lbPorAnimal, 2), B(o.x.costo), B(o.x.costoAnimal), Object.keys(o.r.comedero || {}).map(function (k) { return c.COMEDERO[o.r.comedero[k]] || ''; }).filter(Boolean).join(', '), o.x.revisar ? 'Por revisar' : '']; });
    return { titulo: 'Comida', sub: fechas(p) + (p.corral ? ' · ' + c.nombre(p.corral) : ''), archivo: 'comida', horizontal: true, bloques: [
      { tipo: 'kpis', items: [{ t: 'Comida dada', v: Lb(lb), extra: U.fijo(lb / 100, 1) + ' quintales' }, { t: 'Costo de la comida', v: B(costo) }, { t: 'Costo por libra', v: N(lb ? costo / lb : null, lb ? U.B3(costo / lb) : '—') }, { t: 'Días con ración', v: N(dias.length, String(dias.length)) }] },
      { tipo: 'tabla', titulo: 'Por corral', cols: [{ t: 'Corral' }, { t: 'Libras', n: 1 }, { t: 'Costo', n: 1 }, { t: 'Costo por animal al día', n: 1 }], filas: Object.keys(porCorral).map(function (k) { var x = porCorral[k]; return [c.nombre(k), Lb(x.lb), B(x.costo), B(x.ad ? x.costo / x.ad : null)]; }), pie: ['Total', Lb(lb), B(costo), ''] },
      { tipo: 'tabla', titulo: 'Por dieta', cols: [{ t: 'Dieta' }, { t: 'Libras', n: 1 }, { t: 'Costo', n: 1 }, { t: 'Costo por libra', n: 1 }], filas: Object.keys(porDieta).map(function (k) { var x = porDieta[k]; return [c.nombre(k), Lb(x.lb), B(x.costo), N(x.lb ? x.costo / x.lb : null, x.lb ? U.B3(x.costo / x.lb) : '—')]; }) },
      { tipo: 'tabla', titulo: 'Por ingrediente', cols: [{ t: 'Ingrediente' }, { t: 'Libras', n: 1 }, { t: 'Quintales', n: 1 }, { t: 'Costo', n: 1 }], filas: Object.keys(porIng).map(function (k) { var x = porIng[k]; return [c.nombre(k), Lb(x.lb), Lb(x.lb / 100, 2), B(x.costo)]; }) },
      { tipo: 'tabla', titulo: 'Comparar dietas (entre dos pesajes del mismo corral)', vacio: 'Se necesitan dos pesajes del corral con raciones en medio.', cols: [{ t: 'Corral' }, { t: 'Desde' }, { t: 'Hasta' }, { t: 'Dieta' }, { t: 'Lb por día', n: 1 }, { t: 'Comida por animal al día', n: 1 }, { t: 'Costo por lb ganada', n: 1 }],
        filas: cmp.filas.map(function (f) { return [c.nombre(f.corral), F(f.desde), F(f.hasta), f.estado === 'una' ? c.nombre(f.dieta) : (f.estado === 'mezclado' ? 'Mezclado: ' + f.dietas.map(function (d) { return c.nombre(d); }).join(' y ') : 'Sin raciones'), N(f.gdp, U.fijo(f.gdp, 2)), B(f.costoDia), f.estado === 'mezclado' ? 'No se compara' : B(f.costoLb)]; }) },
      cmp.resumen.length ? { tipo: 'tabla', titulo: 'Resumen por dieta', cols: [{ t: 'Dieta' }, { t: 'Días medidos', n: 1 }, { t: 'Lb por día', n: 1 }, { t: 'Comida por animal al día', n: 1 }, { t: 'Costo por lb ganada', n: 1 }], filas: cmp.resumen.map(function (r) { return [c.nombre(r.dieta), N(r.dias, String(r.dias)), N(r.gdp, U.fijo(r.gdp, 2)), B(r.costoDia), B(r.costoLb)]; }) } : null,
      { tipo: 'tabla', titulo: 'Raciones una por una', cols: [{ t: 'Fecha' }, { t: 'Turno' }, { t: 'Dieta' }, { t: 'Corrales' }, { t: '%', n: 1 }, { t: 'Libras', n: 1 }, { t: 'Lb por animal', n: 1 }, { t: 'Costo', n: 1 }, { t: 'Por animal', n: 1 }, { t: 'Comedero' }, { t: '' }], filas: det },
      graf(p, 'dia', 'Libras de comida por día', 'linea', dias.map(F), [{ nombre: 'Libras', datos: dias.map(function (d) { return U.r2(porDia[d]); }) }], 'libras'),
      graf(p, 'corral', 'Costo de comida por corral (B/.)', 'barra', Object.keys(porCorral).map(function (k) { return c.nombre(k); }), [{ nombre: 'B/.', datos: Object.keys(porCorral).map(function (k) { return U.r2(porCorral[k].costo); }) }])] };
  } };
  /* ---- Gastos ---- */
  R.gastos = { t: 'Gastos', graficos: [['tipo', 'Gastos por tipo'], ['mes', 'Gastos por mes']], armar: function (p) {
    var c = C(), fs = U.porFecha(DB('facturas').filter(function (f) { return dentro(f.fecha, p); })), g = {}, orden = [];
    fs.forEach(function (f) { var k = f.clase === 'general' ? 'Gasto general: ' + (c.nombre(f.tipoGasto) || 'sin tipo') : (f.clase === 'ingrediente' ? 'Ingredientes' : (f.clase === 'producto' ? 'Productos de paquete' : 'Medicina de tratamientos sueltos')); if (!g[k]) { g[k] = { n: 0, m: 0 }; orden.push(k); } g[k].n++; g[k].m += U.n0(f.monto); });
    var tot = U.suma(fs, function (f) { return f.monto; }), mes = porMes(fs, function (f) { return f.fecha; }, function (f) { return U.n0(f.monto); });
    return { titulo: 'Gastos', sub: fechas(p), archivo: 'gastos', bloques: [
      { tipo: 'kpis', items: [{ t: 'Total pagado', v: B(tot), clase: 'oro' }, { t: 'Facturas y gastos', v: N(fs.length, String(fs.length)) }] },
      { tipo: 'tabla', titulo: 'Por tipo', cols: [{ t: 'Tipo' }, { t: 'Cuántos', n: 1 }, { t: 'Monto', n: 1 }], filas: orden.map(function (k) { return [k, N(g[k].n, String(g[k].n)), B(g[k].m)]; }), pie: ['Total', N(fs.length, String(fs.length)), B(tot)] },
      { tipo: 'tabla', titulo: 'Uno por uno', cols: [{ t: 'Fecha' }, { t: 'Proveedor' }, { t: 'Factura' }, { t: 'Qué es' }, { t: 'Monto', n: 1 }], filas: fs.map(function (f) { return [F(f.fecha), c.nombre(f.proveedor), f.numero || '', App.queFactura(f), B(f.monto)]; }), pie: ['Total', '', '', '', B(tot)] },
      graf(p, 'tipo', 'Gastos por tipo (B/.)', 'barra', orden, [{ nombre: 'B/.', datos: orden.map(function (k) { return U.r2(g[k].m); }) }]), graf(p, 'mes', 'Gastos por mes (B/.)', 'barra', mes.etiquetas, [{ nombre: 'B/.', datos: mes.datos }])] };
  } };
  /* ---- Inventario ---- */
  R.inventario = { t: 'Inventario', graficos: [['dias', 'Días que alcanza cada ingrediente']], armar: function (p) {
    var c = C(), hasta = p.hasta || U.hoy(), inv = c.inventario(hasta), mov = [], NOM = { inicial: 'Inventario inicial', compra: 'Compra', uso: 'Raciones del día', conteo: 'Conteo real' };
    inv.forEach(function (x) { x.ev.forEach(function (e) { if (dentro(e.f, p)) mov.push([F(e.f), x.ing.nombre, NOM[e.t], Lb(e.t === 'uso' ? -e.lb : e.lb), Lb(e.queda), e.t === 'conteo' && Math.abs(e.diferencia) > 0.05 ? (e.diferencia > 0 ? 'Sobraban ' : 'Faltaban ') + U.fijo(Math.abs(e.diferencia), 1) + ' lb' : '']); }); });
    var con = inv.filter(function (x) { return x.dias !== null; });
    return { titulo: 'Inventario', sub: 'Al ' + F(hasta) + (p.desde ? ' · movimientos desde el ' + F(p.desde) : ''), archivo: 'inventario', bloques: [
      { tipo: 'tabla', titulo: 'Lo que hay', cols: [{ t: 'Ingrediente' }, { t: 'Hay (lb)', n: 1 }, { t: 'Quintales', n: 1 }, { t: 'Se gasta al día (lb)', n: 1 }, { t: 'Alcanza para (días)', n: 1 }, { t: '' }], filas: inv.map(function (x) { return [x.ing.nombre, Lb(x.existencia), Lb(x.existencia / 100, 2), Lb(x.usoDia || null), N(x.dias === null ? null : Math.floor(x.dias), x.dias === null ? '—' : String(Math.floor(x.dias))), x.aviso ? 'SE ACABA' : '']; }) },
      { tipo: 'tabla', titulo: 'Movimientos', cols: [{ t: 'Fecha' }, { t: 'Ingrediente' }, { t: 'Movimiento' }, { t: 'Libras', n: 1 }, { t: 'Queda', n: 1 }, { t: 'Nota' }], filas: mov },
      graf(p, 'dias', 'Días que alcanza cada ingrediente', 'barra', con.map(function (x) { return x.ing.nombre; }), [{ nombre: 'Días', datos: con.map(function (x) { return Math.floor(x.dias); }) }])] };
  } };
  /* ---- Sanitario ---- */
  R.sanitario = { t: 'Sanitario', graficos: [['paq', 'Costo por paquete']], armar: function (p) {
    var c = C(), ap = U.porFecha(DB('aplicaciones').filter(function (a) { return dentro(a.fecha, p); })), tr = U.porFecha(DB('tratamientos').filter(function (t) { return dentro(t.fecha, p); })), porPaq = {}, tot = 0;
    ap.forEach(function (a) { var x = c.aplicacion(a); porPaq[a.paquete] = (porPaq[a.paquete] || 0) + x.total; tot += x.total; });
    var med = U.suma(DB('facturas').filter(function (f) { return f.clase === 'tratamiento' && dentro(f.fecha, p); }), function (f) { return f.monto; });
    return { titulo: 'Sanitario', sub: fechas(p), archivo: 'sanitario', bloques: [
      { tipo: 'kpis', items: [{ t: 'Paquetes aplicados', v: N(ap.length, String(ap.length)), extra: U.suma(ap, function (a) { return (a.animales || []).length; }) + ' animales' }, { t: 'Costo de los paquetes', v: B(tot) }, { t: 'Tratamientos sueltos', v: N(tr.length, String(tr.length)) }, { t: 'Medicina de tratamientos', v: B(med), extra: 'Por facturas' }] },
      { tipo: 'tabla', titulo: 'Paquetes aplicados', cols: [{ t: 'Fecha' }, { t: 'Paquete' }, { t: 'Productos' }, { t: 'Corral' }, { t: 'Animales', n: 1 }, { t: 'Por animal', n: 1 }, { t: 'Total', n: 1 }], filas: ap.map(function (a) { var x = c.aplicacion(a); return [F(a.fecha), c.nombre(a.paquete), (a.detalle || []).map(function (d) { return c.nombre(d.p); }).join(', '), c.nombre(a.corral) || 'Varios', N(x.n, String(x.n)), B(x.costoAnimal), B(x.total)]; }), pie: ['Total', '', '', '', '', '', B(tot)] },
      { tipo: 'tabla', titulo: 'Tratamientos sueltos', cols: [{ t: 'Fecha' }, { t: 'Animal' }, { t: 'Producto' }, { t: 'Motivo' }, { t: 'Días de retiro', n: 1 }, { t: 'Retiro hasta' }], filas: tr.map(function (t) { var pr = c.reg('productos', t.producto); return [F(t.fecha), c.rotulo(t.animal), c.nombre(t.producto), t.motivo || '', N(pr ? pr.diasRetiro : null, pr && pr.diasRetiro ? String(pr.diasRetiro) : '—'), pr && pr.diasRetiro ? F(U.sumaDias(t.fecha, pr.diasRetiro)) : '']; }) },
      graf(p, 'paq', 'Costo por paquete (B/.)', 'barra', Object.keys(porPaq).map(function (k) { return c.nombre(k); }), [{ nombre: 'B/.', datos: Object.keys(porPaq).map(function (k) { return U.r2(porPaq[k]); }) }])] };
  } };
  /* ---- Muertes ---- */
  R.muertes = { t: 'Muertes', graficos: [['causa', 'Muertes por causa'], ['mes', 'Muertes por mes']], armar: function (p) {
    var c = C(), dinero = App.yo.dinero, ms = U.porFecha(DB('muertes').filter(function (m) { return dentro(m.fecha, p); })), causa = {}, perdida = 0, sin = 0;
    var filas = ms.map(function (m) { var a = c.reg('animales', m.animal) || {}, k = c.nombre(m.causa) || 'Sin anotar'; causa[k] = (causa[k] || 0) + 1; var f = [F(m.fecha), c.rotulo(m.animal), c.nombre(c.ultimoCorral(m.animal)), k, N(a.fechaEntrada ? U.dias(a.fechaEntrada, m.fecha) : null, a.fechaEntrada ? String(U.dias(a.fechaEntrada, m.fecha)) : '—'), m.nota || ''];
      if (dinero) { var pe = c.precioEntrada(m.animal); if (pe === null) sin++; else perdida += pe; f.push(pe === null ? 'Sin precio' : B(pe)); } return f; });
    var mes = porMes(ms, function (m) { return m.fecha; }, function () { return 1; });
    return { titulo: 'Muertes', sub: fechas(p), archivo: 'muertes', bloques: [
      { tipo: 'kpis', items: [{ t: 'Muertes', v: N(ms.length, String(ms.length)), clase: ms.length ? 'rojo' : '' }].concat(dinero ? [{ t: 'Pérdida en plata', v: B(perdida), extra: 'El precio de entrada de los que murieron', clase: perdida ? 'rojo' : '' }] : []) },
      dinero && sin ? { tipo: 'nota', clase: 'rojo', texto: sin + ' muerte(s) sin precio de entrada: no están en la pérdida.' } : null,
      dinero ? { tipo: 'nota', texto: 'Lo que cada animal llevaba gastado en comida y demás no se pierde de la cuenta: se repartió entre los animales que quedaban en su corral.' } : null,
      { tipo: 'tabla', titulo: 'Una por una', vacio: 'No hubo muertes en estas fechas.', cols: [{ t: 'Fecha' }, { t: 'Animal' }, { t: 'Corral' }, { t: 'Causa' }, { t: 'Días en ceba', n: 1 }, { t: 'Nota' }].concat(dinero ? [{ t: 'Pérdida', n: 1 }] : []), filas: filas, pie: dinero ? ['Total', '', '', '', '', '', B(perdida)] : null },
      graf(p, 'causa', 'Muertes por causa', 'barra', Object.keys(causa), [{ nombre: 'Muertes', datos: Object.keys(causa).map(function (k) { return causa[k]; }) }]), graf(p, 'mes', 'Muertes por mes', 'barra', mes.etiquetas, [{ nombre: 'Muertes', datos: mes.datos }])] };
  } };
  App.REPORTES = R;

  var RANGOS = [['todo', 'Todo'], ['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['ano', 'Este año']];
  function rango(k) { var hoy = U.hoy(); if (k === 'mes') return [U.mesDe(hoy)[0], hoy]; if (k === 'pasado') { var u = U.sumaDias(U.mesDe(hoy)[0], -1); return U.mesDe(u); } if (k === 'ano') return [hoy.slice(0, 4) + '-01-01', hoy]; return ['', hoy]; }

  App.registrar('reportes', { t: 'Reportes', orden: 12, pintar: function (el, est) {
    var c = C(), yo = App.yo, disp = Object.keys(R).filter(function (k) { return !R[k].dinero || yo.dinero; });
    if (!est.cual || disp.indexOf(est.cual) < 0) est.cual = yo.dinero ? 'resultado' : 'pesajes';
    if (est.desde === undefined) { est.rango = 'todo'; est.desde = ''; est.hasta = U.hoy(); }
    est.graficos = est.graficos || {};
    var def = R[est.cual], zona = h('div'), pide = def.pide || [];
    App.titulo(el, 'Reportes', 'Se pueden ver aquí, sacar en PDF o en Excel.');
    var emb = U.porFecha(c.embarques(), function (e) { return e.s.fecha; });
    if (est.cual === 'embarque' && (!est.salida || !c.reg('salidas', est.salida))) est.salida = emb.length ? emb[emb.length - 1].s.id : '';
    var f = UI.form([{ id: 'cual', t: 'Reporte', tipo: 'lista', sinVacio: true, ancho: true, valor: est.cual, opciones: disp.map(function (k) { return { id: k, nombre: R[k].t }; }), alCambiar: function (v) { est.cual = v; App.pintar(); } },
      pide.indexOf('salida') >= 0 ? { id: 'salida', t: 'Embarque', tipo: 'lista', sinVacio: true, ancho: true, valor: est.salida, opciones: emb.map(function (e) { return { id: e.s.id, nombre: U.fFecha(e.s.fecha) + ' · ' + (e.tipo === 'cria' ? 'Salida a cría' : (e.v ? c.nombre(e.v.comprador) : 'Venta')) + ' · ' + e.n + ' animales' }; }), alCambiar: function (v) { est.salida = v; ver(); } } : null,
      def.sinFechas ? null : { id: 'rango', t: 'Fechas', tipo: 'chips', ancho: true, valor: est.rango, opcional: true, opciones: RANGOS.map(function (r) { return { id: r[0], nombre: r[1] }; }), alCambiar: function (v) { if (!v) return; est.rango = v; var r = rango(v); est.desde = r[0]; est.hasta = r[1]; f.c.desde.set(r[0]); f.c.hasta.set(r[1]); ver(); } },
      def.sinFechas ? null : { id: 'desde', t: 'Desde', tipo: 'fecha', valor: est.desde, alCambiar: function (v) { est.desde = U.fechaOk(v) ? v : ''; est.rango = ''; f.c.rango.set(''); ver(); } }, def.sinFechas ? null : { id: 'hasta', t: 'Hasta', tipo: 'fecha', valor: est.hasta, alCambiar: function (v) { est.hasta = U.fechaOk(v) ? v : ''; est.rango = ''; f.c.rango.set(''); ver(); } },
      pide.indexOf('corral') >= 0 ? { id: 'corral', t: 'Corral', tipo: 'lista', vacio: 'Todos los corrales', valor: est.corral || '', opciones: c.corrales(est.corral), alCambiar: function (v) { est.corral = v; ver(); } } : null]);
    var gr = est.graficos[est.cual] || (est.graficos[est.cual] = {});
    var checks = (def.graficos || []).length ? h('div.campo.full', h('span.rot', 'Gráficos que quiere en el reporte'), h('div.chips', def.graficos.map(function (g) { var b = h('button.chip-op' + (gr[g[0]] === false ? '' : '.on'), { type: 'button', onclick: function () { gr[g[0]] = gr[g[0]] === false; b.classList.toggle('on', gr[g[0]] !== false); ver(); } }, g[1]); return b; }))) : null;
    el.appendChild(h('div.caja.plana', f.el, checks, UI.acciones(UI.boton('Sacar en PDF', function () { App.Salida.pdf(armar()); }), UI.boton('Sacar en Excel', function () { App.Salida.excel(armar()); }, 'sec'))));
    el.appendChild(zona);
    function armar() { return R[est.cual].armar({ desde: est.desde, hasta: est.hasta, corral: est.corral || '', salida: est.salida, graficos: gr }); }
    function ver() { zona.innerHTML = ''; try { zona.appendChild(App.Salida.html(armar())); } catch (e) { console.error(e); zona.appendChild(h('div.aviso.rojo', 'No se pudo armar el reporte: ' + e.message)); } }
    ver();
  } });
})();
