/*
 * LAS CUENTAS DEL PROGRAMA (sección 5 del documento).
 * Aquí no hay pantallas: solo cuentas. Se revisan con pruebas/cuentas.test.js.
 * Idea que manda: cada balboa se cuenta una sola vez.
 */
(function (raiz) {
  'use strict';
  var U = (typeof module !== 'undefined' && module.exports) ? require('./util.js') : raiz.U;

  var AJUSTES = { nombrePrograma: 'Control de Ceba', limPesoDia: 6, limRacionPct: 20, limRacionDia: 120, limPrecioPct: 20,
    diasInventario: 7, pctAtrasado: 70, escDesde: 25, escHasta: 65, escPaso: 5 };

  function crearCalc(DB) {
    var C = {}, memo = {};
    var T = function (n) { return DB[n] || []; };
    function una(k, f) { if (!(k in memo)) memo[k] = f(); return memo[k]; }
    function mapa(tabla) { return una('m_' + tabla, function () { var m = new Map(); T(tabla).forEach(function (o) { m.set(o.id, o); }); return m; }); }
    C.reg = function (tabla, id) { return mapa(tabla).get(id) || null; };
    C.aj = function (k) { var r = C.reg('ajustes', k); return r && r.valor !== null && r.valor !== undefined && r.valor !== '' ? r.valor : AJUSTES[k]; };
    C.AJUSTES = AJUSTES;

    /* ---------- nombres y listas ---------- */
    var CON_NOMBRE = ['listas', 'ingredientes', 'productos', 'dietas', 'paquetes', 'compradores'];
    C.nombre = function (id) {
      if (!id) return '';
      for (var i = 0; i < CON_NOMBRE.length; i++) { var r = C.reg(CON_NOMBRE[i], id); if (r) return r.nombre; }
      return '(quitado)';
    };
    /* Opciones para escoger: las activas, más la que ya tenía el registro aunque se haya quitado. */
    /* Las opciones para escoger salen en orden alfabético. */
    C.lista = function (nombre, conId) { return U.porNombre(T('listas').filter(function (x) { return x.lista === nombre && (x.activo !== false || x.id === conId); })); };
    C.activos = function (tabla, conId) { return U.porNombre(T(tabla).filter(function (x) { return x.activo !== false || x.id === conId; })); };
    C.corrales = function (conId) { return C.lista('corrales', conId); };
    C.buscaLista = function (lista, texto) { var n = U.norm(texto); return T('listas').filter(function (x) { return x.lista === lista && U.norm(x.nombre) === n; })[0] || null; };

    /* ---------- 5.8 Dónde está cada animal cada día ---------- */
    function lineas() {
      return una('lineas', function () {
        var m = new Map(), porCorral = {};
        T('animales').forEach(function (a) { m.set(a.id, { a: a, entrada: a.fechaEntrada || '', tramos: [{ desde: a.fechaEntrada || '', corral: a.corral || '' }], fin: null }); });
        T('cambios').slice().sort(function (x, y) { return x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0; }).forEach(function (c) {
          (c.animales || []).forEach(function (id) { var l = m.get(id); if (l && c.fecha >= l.entrada) l.tramos.push({ desde: c.fecha, corral: c.a, ref: c.id }); });
        });
        T('muertes').forEach(function (x) { var l = m.get(x.animal); if (l && (!l.fin || x.fecha < l.fin.fecha)) l.fin = { fecha: x.fecha, tipo: 'muerto', ref: x.id }; });
        T('salidas').forEach(function (s) { (s.animales || []).forEach(function (x) { var l = m.get(x.a); if (l && (!l.fin || s.fecha < l.fin.fecha)) l.fin = { fecha: s.fecha, tipo: s.tipo === 'cria' ? 'cria' : 'vendido', ref: s.id }; }); });
        m.forEach(function (l, id) {
          for (var i = 0; i < l.tramos.length; i++) {
            var d = l.tramos[i].desde, h = i + 1 < l.tramos.length ? l.tramos[i + 1].desde : null;
            if (l.fin && (h === null || h > l.fin.fecha)) h = l.fin.fecha;
            if (l.fin && d >= l.fin.fecha) continue;
            if (h !== null && h <= d) continue;
            (porCorral[l.tramos[i].corral] = porCorral[l.tramos[i].corral] || []).push({ a: id, d: d, h: h });
          }
        });
        return { m: m, porCorral: porCorral };
      });
    }
    C.linea = function (id) { return lineas().m.get(id) || null; };
    /* Regla de los días: el día que entra ya cuenta; el día que muere o sale ya no cuenta. */
    C.corralDe = function (id, f) {
      var l = C.linea(id); if (!l || !l.entrada || f < l.entrada || (l.fin && f >= l.fin.fecha)) return null;
      var c = null; for (var i = 0; i < l.tramos.length; i++) { if (l.tramos[i].desde <= f) c = l.tramos[i].corral; }
      return c;
    };
    C.ultimoCorral = function (id) { var l = C.linea(id); return l ? l.tramos[l.tramos.length - 1].corral : ''; };
    C.estado = function (id, f) { var l = C.linea(id); if (!l) return ''; f = f || U.hoy(); return (l.fin && f >= l.fin.fecha) ? l.fin.tipo : 'ceba'; };
    C.ESTADOS = { ceba: 'En ceba', vendido: 'Vendido', muerto: 'Muerto', cria: 'Salió a cría' };
    var cacheCorral = new Map();
    C.enCorral = function (c, f) {
      var k = c + '|' + f; if (cacheCorral.has(k)) return cacheCorral.get(k);
      var r = (lineas().porCorral[c] || []).filter(function (x) { return x.d <= f && (x.h === null || f < x.h); }).map(function (x) { return x.a; });
      cacheCorral.set(k, r); return r;
    };
    C.enCeba = function (f) {
      return una('ceba_' + f, function () { var r = []; lineas().m.forEach(function (l, id) { if (l.entrada && l.entrada <= f && !(l.fin && f >= l.fin.fecha)) r.push(id); }); return r; });
    };
    /* Días que un animal estuvo en la ceba entre dos fechas (las dos cuentan). */
    C.diasEnCeba = function (id, d1, d2) {
      var l = C.linea(id); if (!l || !l.entrada) return 0;
      var desde = l.entrada > d1 ? l.entrada : d1, hasta = d2;
      if (l.fin) { var ult = U.sumaDias(l.fin.fecha, -1); if (ult < hasta) hasta = ult; }
      return hasta < desde ? 0 : U.dias(desde, hasta) + 1;
    };
    C.rotulo = function (id) {
      var a = C.reg('animales', id); if (!a) return '(animal quitado)';
      return '#' + (a.numero || 's/n') + [a.color, a.raza, a.ferrete].map(function (x) { return x ? ' · ' + C.nombre(x) : ''; }).join('');
    };

    /* ---------- 5.2 Precio de un ingrediente según el día ---------- */
    function preciosIng() {
      return una('pIng', function () {
        var m = {};
        T('inventario').forEach(function (x) { if (x.tipo === 'inicial' && x.precio !== null && x.precio !== undefined) (m[x.ingrediente] = m[x.ingrediente] || []).push({ f: x.fecha, lb: x.precio / 100 }); });
        T('facturas').forEach(function (x) {
          if (x.clase !== 'ingrediente' || !x.ingrediente) return;
          var p = x.precio; if ((p === null || p === undefined) && x.monto && x.cantidad) p = x.monto / x.cantidad;
          if (p === null || p === undefined) return;
          (m[x.ingrediente] = m[x.ingrediente] || []).push({ f: x.fecha, lb: p / lbUnidad(x.unidad), ref: x.id });
        });
        Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; }); });
        return m;
      });
    }
    /* Precio por libra. Vale la última factura con fecha igual o anterior. */
    C.precioIng = function (ing, f, sinRef) {
      var l = preciosIng()[ing] || [], p = null;
      for (var i = 0; i < l.length; i++) { if (l[i].f <= f && (!sinRef || l[i].ref !== sinRef)) p = l[i].lb; }
      if (p === null) { var r = C.reg('ingredientes', ing); if (r && r.precioInicial !== null && r.precioInicial !== undefined) p = r.precioInicial / 100; }
      return p;
    };

    /* ---------- 5.3 Dietas ---------- */
    C.receta = function (dieta, f) {
      var d = C.reg('dietas', dieta); if (!d || !d.versiones || !d.versiones.length) return null;
      var vs = d.versiones.slice().sort(function (a, b) { return a.desde < b.desde ? -1 : a.desde > b.desde ? 1 : 0; });
      var v = vs[0]; for (var i = 0; i < vs.length; i++) { if (vs[i].desde <= f) v = vs[i]; }
      return v;
    };
    C.sumaPct = function (ings) { return U.suma(ings || [], function (x) { return U.n0(x.pct); }); };
    C.costoLbReceta = function (rec, f) {
      var costo = 0, faltan = [];
      ((rec && rec.ings) || []).forEach(function (x) { var p = C.precioIng(x.ing, f); if (p === null) faltan.push(x.ing); else costo += (x.pct / 100) * p; });
      return { costo: costo, faltan: faltan };
    };
    C.costoLbDieta = function (dieta, f) { return C.costoLbReceta(C.receta(dieta, f), f); };

    /* ---------- 5.4 a 5.7 Ración ---------- */
    C.racion = function (r) {
      var rec = C.receta(r.dieta, r.fecha), lbAnimal = rec ? U.n0(rec.lbAnimal) : 0;
      var corr = (r.corrales || []).map(function (x) { return { c: x.c, n: U.n0(x.n), manual: !!x.m, reg: C.enCorral(x.c, r.fecha).length }; });
      var animales = U.suma(corr, function (x) { return x.n; }), registrados = U.suma(corr, function (x) { return x.reg; });
      var completa = animales * lbAnimal, lb, pct;
      if (r.forma === 'lb') { lb = U.n0(r.valor); pct = completa ? lb / completa * 100 : null; }
      else { pct = U.n0(r.valor); lb = completa * pct / 100; }
      var cl = C.costoLbReceta(rec, r.fecha), costo = lb * cl.costo;
      corr.forEach(function (x) {
        x.lb = animales ? lb * x.n / animales : 0;
        x.costo = registrados ? costo * x.reg / registrados : (animales ? costo * x.n / animales : 0);
      });
      var ings = ((rec && rec.ings) || []).map(function (x) { var p = C.precioIng(x.ing, r.fecha); return { ing: x.ing, pct: x.pct, lb: lb * x.pct / 100, precio: p, costo: p === null ? null : lb * x.pct / 100 * p }; });
      return { rec: rec, lbAnimal: lbAnimal, animales: animales, registrados: registrados, completa: completa, lb: lb, pct: pct,
        lbPorAnimal: animales ? lb / animales : 0, costoLb: cl.costo, sinPrecio: cl.faltan, costo: costo, costoAnimal: animales ? costo / animales : 0,
        corrales: corr, ings: ings, revisar: corr.some(function (x) { return x.n !== x.reg; }) };
    };
    function racionesCalc() { return una('rac', function () { return T('raciones').map(function (r) { return { r: r, x: C.racion(r) }; }); }); }
    C.racionesCalc = racionesCalc;
    C.TURNOS = { m: 'Mañana', t: 'Tarde' };
    C.COMEDERO = { limpio: 'Limpio', poco: 'Sobró poco', mucho: 'Sobró mucho' };

    /* ---------- 5.9 Paquetes sanitarios ---------- */
    function preciosProd() {
      return una('pProd', function () {
        var m = {};
        T('facturas').forEach(function (x) {
          if (x.clase !== 'producto' || !x.producto) return;
          var p = x.precio; if ((p === null || p === undefined) && x.monto && x.cantidad) p = x.monto / x.cantidad;
          if (p === null || p === undefined) return;
          (m[x.producto] = m[x.producto] || []).push({ f: x.fecha, p: p, ref: x.id });
        });
        Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; }); });
        return m;
      });
    }
    C.precioFrasco = function (prod, f, sinRef) {
      var l = preciosProd()[prod] || [], p = null;
      for (var i = 0; i < l.length; i++) { if (l[i].f <= f && (!sinRef || l[i].ref !== sinRef)) p = l[i].p; }
      if (p === null) { var r = C.reg('productos', prod); if (r && r.precioInicial !== null && r.precioInicial !== undefined) p = r.precioInicial; }
      return p;
    };
    C.precioDosis = function (prod, f) { var r = C.reg('productos', prod), p = C.precioFrasco(prod, f); return (p === null || !r || !r.dosis) ? null : p / r.dosis; };
    C.costoPaquete = function (detalle, f) {
      var costo = 0, faltan = [];
      (detalle || []).forEach(function (x) {
        var r = C.reg('productos', x.p); if (r && r.cobro === 'factura') return;      /* ese se cobra por la factura, no dos veces */
        var p = C.precioDosis(x.p, f); if (p === null) faltan.push(x.p); else costo += p * (x.dosis === null || x.dosis === undefined ? 1 : U.n0(x.dosis)); });
      return { costo: costo, faltan: faltan };
    };
    C.aplicacion = function (ap) {
      var cp = C.costoPaquete(ap.detalle, ap.fecha), manual = ap.costoManual !== null && ap.costoManual !== undefined;
      var porAnimal = manual ? ap.costoManual : cp.costo, n = (ap.animales || []).length;
      return { costoAnimal: porAnimal, calculado: cp.costo, manual: manual, n: n, total: porAnimal * n, faltan: manual ? [] : cp.faltan };
    };

    /* ---------- 5.1 Precio de entrada ---------- */
    function gruposEntrada() { return una('gEnt', function () { var m = {}; T('animales').forEach(function (a) { if (a.entrada) m[a.entrada] = (m[a.entrada] || 0) + 1; }); return m; }); }
    C.animalesDeEntrada = function (id) { return T('animales').filter(function (a) { return a.entrada === id; }); };
    C.precioEntrada = function (id) {
      var a = C.reg('animales', id); if (!a) return null;
      var propio = C.reg('preciosAnimal', id), ep = a.entrada ? C.reg('entradasPrecio', a.entrada) : null;
      if (!ep) return propio && propio.precio !== null ? propio.precio : null;
      var n = gruposEntrada()[a.entrada] || 1, base;
      if (ep.forma === 'lote') base = ep.monto === null ? null : ep.monto / n;
      else if (ep.forma === 'cabeza') base = ep.monto;
      else base = propio ? propio.precio : null;
      if (base === null || base === undefined) return null;
      return base + U.n0(ep.gastos) / n;
    };
    /* Lo que le falta ponerle precio al Dueño. */
    C.sinPrecio = function () {
      var entradas = [], sueltos = [];
      T('entradas').forEach(function (e) {
        var as = C.animalesDeEntrada(e.id); if (!as.length) return;
        if (as.some(function (a) { return C.precioEntrada(a.id) === null; })) entradas.push(e);
      });
      T('animales').forEach(function (a) { if (!a.entrada && C.precioEntrada(a.id) === null) sueltos.push(a); });
      return { entradas: entradas, sueltos: sueltos };
    };

    /* ---------- 5.6, 5.9 a 5.13 Lo que se le carga a cada animal ---------- */
    C.cargos = function () {
      return una('cargos', function () {
        var m = new Map(), sin = [];
        function de(id) { var x = m.get(id); if (!x) { x = { comida: 0, paquete: 0, trat: 0, general: 0, muerte: 0, inicial: 0, lista: [], pasado: 0, mod: '' }; m.set(id, x); } return x; }
        function carga(id, t, f, monto, ref, mod) { var x = de(id); x[t] += monto; x.lista.push({ t: t, f: f, m: monto, ref: ref }); if (mod && mod > x.mod) x.mod = mod; }
        T('animales').forEach(function (a) { de(a.id); if (a.gastadoInicial) carga(a.id, 'inicial', a.fechaEntrada || '', a.gastadoInicial, a.id, a.mod); });
        /* comida: cuenta por la ración */
        racionesCalc().forEach(function (o) {
          if (!o.x.costo) return;
          var ids = []; o.x.corrales.forEach(function (c) { ids = ids.concat(C.enCorral(c.c, o.r.fecha)); });
          if (!ids.length) { sin.push({ t: 'comida', f: o.r.fecha, m: o.x.costo, ref: o.r.id, motivo: 'El programa no tiene animales anotados en esos corrales ese día.' }); return; }
          var parte = o.x.costo / ids.length; ids.forEach(function (id) { carga(id, 'comida', o.r.fecha, parte, o.r.id, o.r.mod); });
        });
        /* paquetes sanitarios: cuentan por la aplicación */
        T('aplicaciones').forEach(function (ap) {
          var x = C.aplicacion(ap); if (!x.costoAnimal) return;
          (ap.animales || []).forEach(function (id) { if (C.reg('animales', id)) carga(id, 'paquete', ap.fecha, x.costoAnimal, ap.id, ap.mod); });
        });
        T('facturas').forEach(function (f) {
          if (!f.monto) return;
          if (f.clase === 'tratamiento') {               /* 5.10 partes iguales entre los que había ese día */
            var ids = (!f.alcance || f.alcance === 'ceba') ? C.enCeba(f.fecha) : C.enCorral(f.alcance, f.fecha);
            if (!ids.length) { sin.push({ t: 'trat', f: f.fecha, m: f.monto, ref: f.id, motivo: 'No había animales anotados ese día.' }); return; }
            ids.forEach(function (id) { carga(id, 'trat', f.fecha, f.monto / ids.length, f.id, f.mod); });
          } else if (f.clase === 'general') {            /* 5.11 según los días que estuvo cada uno */
            var per = C.periodo(f), dias = [], total = 0;
            lineas().m.forEach(function (l, id) { var n = C.diasEnCeba(id, per[0], per[1]); if (n > 0) { dias.push([id, n]); total += n; } });
            if (!total) { sin.push({ t: 'general', f: f.fecha, m: f.monto, ref: f.id, motivo: 'No había animales en la ceba en ese período.' }); return; }
            dias.forEach(function (x) { carga(x[0], 'general', per[1], f.monto * x[1] / total, f.id, f.mod); });
          }
        });
        /* 5.12 muertes, de la más vieja a la más nueva */
        var muertes = T('muertes').filter(function (x) { var l = C.linea(x.animal); return l && l.fin && l.fin.ref === x.id; })
          .sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
        muertes.forEach(function (mu) {
          var x = de(mu.animal), llevaba = x.comida + x.paquete + x.trat + x.general + x.muerte + x.inicial;
          x.pasado = llevaba; if (!llevaba) return;
          var quedan = C.enCorral(C.ultimoCorral(mu.animal), mu.fecha);
          if (!quedan.length) quedan = C.enCeba(mu.fecha);
          if (!quedan.length) { sin.push({ t: 'muerte', f: mu.fecha, m: llevaba, ref: mu.id, motivo: 'No quedaban animales en la ceba ese día.' }); return; }
          quedan.forEach(function (id) { carga(id, 'muerte', mu.fecha, llevaba / quedan.length, mu.id, mu.mod); });
        });
        return { m: m, sin: sin };
      });
    };
    C.periodo = function (f) { var mes = U.mesDe(f.fecha || U.hoy()); return [f.desde || mes[0], f.hasta || mes[1]]; };
    /* Lo que lleva gastado, sin el precio de entrada. */
    C.gastado = function (id) {
      var x = C.cargos().m.get(id) || { comida: 0, paquete: 0, trat: 0, general: 0, muerte: 0, inicial: 0, lista: [], pasado: 0, mod: '' };
      var bruto = x.comida + x.paquete + x.trat + x.general + x.muerte + x.inicial;
      return { comida: x.comida, paquete: x.paquete, trat: x.trat, general: x.general, muerte: x.muerte, inicial: x.inicial, bruto: bruto, pasado: x.pasado, total: bruto - x.pasado, lista: x.lista, mod: x.mod };
    };
    C.gastadoHasta = function (id, f) { var x = C.cargos().m.get(id); return x ? U.suma(x.lista, function (c) { return c.f <= f ? c.m : 0; }) : 0; };
    /* 5.13 Total: entrada + todo lo gastado. Sin precio de entrada, da null. */
    C.totalAnimal = function (id) { var e = C.precioEntrada(id); return e === null ? null : e + C.gastado(id).total; };

    /* ---------- 5.14 y 5.15 Pesos ---------- */
    C.TIPOS_PESAJE = { entrada: 'Entrada', intermedio: 'Intermedio', salida: 'Salida' };
    function pesosTodos() {
      return una('pesos', function () {
        var m = new Map();
        function pon(id, o) { var l = m.get(id); if (!l) { l = []; m.set(id, l); } l.push(o); }
        T('animales').forEach(function (a) { if (a.pesoEntrada && a.fechaEntrada) pon(a.id, { f: a.fechaEntrada, peso: a.pesoEntrada, tipo: 'entrada', virtual: true }); });
        T('pesajes').forEach(function (p) { if (p.animal && !p.promedio && p.peso) pon(p.animal, { f: p.fecha, peso: p.peso, tipo: p.tipo || 'intermedio', ref: p.id, corral: p.corral }); });
        T('salidas').forEach(function (s) { (s.animales || []).forEach(function (x) { if (x.peso) pon(x.a, { f: s.fecha, peso: x.peso, tipo: 'salida', virtual: true, ref: s.id }); }); });
        m.forEach(function (l, id) {
          l.sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; });
          var limpio = [];                               /* si hay dos pesos el mismo día, vale el anotado en Pesajes */
          l.forEach(function (x) { var u = limpio[limpio.length - 1]; if (u && u.f === x.f) { if (u.virtual || !x.virtual) limpio[limpio.length - 1] = x; } else limpio.push(x); });
          m.set(id, limpio);
        });
        return m;
      });
    }
    C.pesos = function (id) { return pesosTodos().get(id) || []; };
    C.gdp = function (id) {
      var l = C.pesos(id); if (l.length < 2) return null;
      var a = l[0], z = l[l.length - 1], y = l[l.length - 2], dias = U.dias(a.f, z.f), du = U.dias(y.f, z.f);
      return { ini: a, fin: z, dias: dias, gan: z.peso - a.peso, gdp: dias ? (z.peso - a.peso) / dias : null,
        ult: { ant: y, dias: du, gan: z.peso - y.peso, gdp: du ? (z.peso - y.peso) / du : null } };
    };
    C.ultimoPeso = function (id) { var l = C.pesos(id); return l.length ? l[l.length - 1] : null; };
    /* Los pesajes de un corral, por fecha. */
    C.pesajesCorral = function (c) {
      return una('pc_' + c, function () {
        var m = {};
        T('pesajes').forEach(function (p) {
          if (p.corral !== c || !p.peso) return;
          var d = m[p.fecha] || (m[p.fecha] = { f: p.fecha, tipo: p.tipo, pesos: [], prom: null, ids: {} });
          if (p.promedio) d.prom = { peso: p.peso, n: p.cantidad };
          else if (p.animal) { d.pesos.push(p.peso); d.ids[p.animal] = p.peso; }
        });
        return Object.keys(m).sort().map(function (f) { var d = m[f]; d.promedio = d.pesos.length ? U.prom(d.pesos) : (d.prom ? d.prom.peso : null); d.n = d.pesos.length || (d.prom ? d.prom.n : 0); d.porPromedio = !d.pesos.length; return d; })
          .filter(function (d) { return d.promedio !== null; });
      });
    };
    /* Libras ganadas por día desde el último pesaje, promedio del corral. */
    C.gdpCorral = function (c, f) {
      f = f || U.hoy();
      var vals = []; C.enCorral(c, f).forEach(function (id) { var g = C.gdp(id); if (g && g.ult.gdp !== null) vals.push(g.ult.gdp); });
      if (vals.length) return { gdp: U.prom(vals), n: vals.length, porPromedio: false };
      var s = C.pesajesCorral(c); if (s.length >= 2) { var a = s[s.length - 2], z = s[s.length - 1], d = U.dias(a.f, z.f); if (d > 0) return { gdp: (z.promedio - a.promedio) / d, n: z.n, porPromedio: true }; }
      return null;
    };
    C.gdpProm = function (ids) { var v = []; ids.forEach(function (id) { var g = C.gdp(id); if (g && g.gdp !== null) v.push(g.gdp); }); return v.length ? U.prom(v) : null; };
    /* 5.15 Costo por libra ganada: lo gastado (sin la entrada) entre las libras ganadas. */
    C.costoLbGanada = function (ids) {
      var gasto = 0, lbs = 0, n = 0;
      ids.forEach(function (id) { var g = C.gdp(id); if (!g || g.gan <= 0) return; gasto += C.gastadoHasta(id, g.fin.f); lbs += g.gan; n++; });
      return lbs > 0 ? { costo: gasto / lbs, gasto: gasto, lb: lbs, n: n } : null;
    };
    /* 5.22 Animales atrasados */
    C.atrasados = function (corral, f) {
      f = f || U.hoy();
      var ids = corral ? C.enCorral(corral, f) : C.enCeba(f), porCorral = {}, filas = [];
      ids.forEach(function (id) { var g = C.gdp(id); if (!g || g.gdp === null) return; var c = C.corralDe(id, f); (porCorral[c] = porCorral[c] || []).push(g.gdp); filas.push({ id: id, corral: c, g: g }); });
      var lim = C.aj('pctAtrasado') / 100;
      filas.forEach(function (x) { x.promCorral = U.prom(porCorral[x.corral]); x.pct = x.promCorral > 0 ? x.g.gdp / x.promCorral * 100 : null; x.atrasado = x.promCorral > 0 && x.g.gdp < x.promCorral * lim; });
      filas.sort(function (a, b) { return a.g.gdp - b.g.gdp; });
      return filas;
    };

    /* ---------- 5.16 y 5.17 Embarques ---------- */
    C.embarque = function (s) {
      var v = C.reg('ventas', s.id), lista = (s.animales || []).map(function (x) {
        var e = C.precioEntrada(x.a), g = C.gastado(x.a);
        return { a: x.a, peso: x.peso, entrada: e, gastado: g.total, total: e === null ? null : e + g.total, mod: g.mod };
      });
      var r = { s: s, v: v, tipo: s.tipo === 'cria' ? 'cria' : 'venta', n: lista.length, animales: lista, pesoFinca: U.suma(lista, function (x) { return U.n0(x.peso); }),
        sinEntrada: lista.filter(function (x) { return x.entrada === null; }).length,
        gastado: U.suma(lista, function (x) { return U.n0(x.entrada) + x.gastado; }), completa: false, ganancia: null, porAnimal: null };
      var mod = s.mod || ''; lista.forEach(function (x) { if (x.mod > mod) mod = x.mod; }); if (v && v.mod > mod) mod = v.mod; r.actualizado = mod;
      if (!v) return r;
      if (r.tipo === 'venta') {
        r.pesoMatadero = v.pesoMatadero;
        r.canal = (v.canales && v.canales.length) ? U.suma(v.canales, U.n0) : v.lbCanal;
        r.merma = (r.pesoFinca && v.pesoMatadero) ? (r.pesoFinca - v.pesoMatadero) / r.pesoFinca * 100 : null;
        r.rendimiento = (r.pesoFinca && r.canal) ? r.canal / r.pesoFinca * 100 : null;
        r.rendMatadero = (v.pesoMatadero && r.canal) ? r.canal / v.pesoMatadero * 100 : null;
        r.promCanal = (r.canal && r.n) ? r.canal / r.n : null;
        r.venta = (r.canal && v.precioLb !== null && v.precioLb !== undefined) ? r.canal * v.precioLb : null;
        r.guiasTransporte = U.n0(v.guias) + U.n0(v.transporte) - U.n0(v.devuelto);
        r.completa = r.venta !== null;
        if (r.completa) { r.ganancia = r.venta - r.guiasTransporte - r.gastado; r.porAnimal = r.n ? r.ganancia / r.n : null; }
      } else {
        var pc = v.precioCria || {}, gan = 0, con = 0;
        lista.forEach(function (x) { var p = pc[x.a]; if (p !== null && p !== undefined && p !== '') { x.precioCria = U.n0(p); x.ganancia = x.precioCria - (U.n0(x.entrada) + x.gastado); gan += x.ganancia; con++; } });
        r.conPrecio = con; r.venta = U.suma(lista, function (x) { return x.precioCria || 0; });
        if (con) { r.completa = true; r.ganancia = gan; r.porAnimal = gan / con; }
      }
      return r;
    };
    C.embarques = function () { return una('emb', function () { return T('salidas').map(C.embarque); }); };
    /* 5.18 Resultado general del período */
    C.resultado = function (d1, d2) {
      var dentro = function (f) { return (!d1 || f >= d1) && (!d2 || f <= d2); };
      var r = { embarques: 0, nEmb: 0, cria: 0, nCria: 0, muertes: 0, nMuertes: 0, sinEntrada: 0, listaMuertes: [] };
      C.embarques().forEach(function (e) { if (!dentro(e.s.fecha) || !e.completa) return; if (e.tipo === 'venta') { r.embarques += e.ganancia; r.nEmb++; } else { r.cria += e.ganancia; r.nCria++; } });
      T('muertes').forEach(function (m) { if (!dentro(m.fecha)) return; var p = C.precioEntrada(m.animal); r.nMuertes++; if (p === null) r.sinEntrada++; else r.muertes += p; r.listaMuertes.push({ m: m, perdida: p }); });
      r.total = r.embarques + r.cria - r.muertes;
      return r;
    };
    /* 5.23 Comparar compradores */
    C.compradores = function (d1, d2) {
      var m = {};
      C.embarques().forEach(function (e) {
        if (e.tipo !== 'venta' || !e.v || !e.completa || (d1 && e.s.fecha < d1) || (d2 && e.s.fecha > d2)) return;
        var x = m[e.v.comprador] || (m[e.v.comprador] = { comprador: e.v.comprador, embarques: 0, animales: 0, finca: 0, fincaConMat: 0, mat: 0, canal: 0, venta: 0, gyt: 0, ganancia: 0 });
        x.embarques++; x.animales += e.n; x.finca += e.pesoFinca; x.canal += e.canal; x.venta += e.venta; x.gyt += e.guiasTransporte; x.ganancia += e.ganancia;
        if (e.pesoMatadero) { x.fincaConMat += e.pesoFinca; x.mat += e.pesoMatadero; }
      });
      return Object.keys(m).map(function (k) { var x = m[k];
        x.rendimiento = x.finca ? x.canal / x.finca * 100 : null; x.merma = x.fincaConMat ? (x.fincaConMat - x.mat) / x.fincaConMat * 100 : null;
        x.precio = x.canal ? x.venta / x.canal : null; x.porAnimal = x.animales ? x.ganancia / x.animales : null; return x; });
    };

    /* ---------- 5.19 Inventario ---------- */
    /* Unidades de compra. Además de libra (lb), quintal (qq, 100 lb) y kilo (kg) hay tres que llevan su tamaño escrito:
       "saco:25kg" = saco o paquete de 25 kilos · "gal:11.7lb" = galón que pesa 11.7 libras · "lt:3.1lb" = litro que pesa 3.1 libras. */
    C.LB_KILO = 2.20462;
    var RE_UNIDAD = /^(saco|gal|lt):([0-9.]+)(lb|kg)$/;
    C.partesUnidad = function (unidad) { var s = RE_UNIDAD.exec(String(unidad || '')); return s && Number(s[2]) > 0 ? { tipo: s[1], de: Number(s[2]), en: s[3] } : null; };
    /* Libras que trae una unidad de compra. */
    function lbUnidad(unidad) {
      var u = String(unidad || ''); if (u === 'lb') return 1; if (u === 'kg') return C.LB_KILO;
      var s = C.partesUnidad(u); if (s) return s.de * (s.en === 'kg' ? C.LB_KILO : 1);
      return 100;
    }
    C.lbUnidad = lbUnidad;
    /* Cómo se dice la unidad: "qq", "lb", "kg", "sacos de 25 kg", "gal", "litros". */
    C.unidadTxt = function (unidad, cuantos) {
      var u = String(unidad || ''), s = C.partesUnidad(u);
      if (s && s.tipo === 'saco') return (cuantos === 1 ? 'saco' : 'sacos') + ' de ' + U.corto(s.de, 2) + ' ' + s.en;
      if (s && s.tipo === 'gal') return 'gal';
      if (s && s.tipo === 'lt') return cuantos === 1 ? 'litro' : 'litros';
      return u === 'lb' ? 'lb' : (u === 'kg' ? 'kg' : 'qq');
    };
    C.aLibras = function (cantidad, unidad) { return U.n0(cantidad) * lbUnidad(unidad); };
    function usoPorDia() {
      return una('uso', function () {
        var m = {}, fechas = {};
        racionesCalc().forEach(function (o) { fechas[o.r.fecha] = 1; o.x.ings.forEach(function (i) { var d = m[i.ing] || (m[i.ing] = {}); d[o.r.fecha] = (d[o.r.fecha] || 0) + i.lb; }); });
        return { m: m, fechas: Object.keys(fechas).sort() };
      });
    }
    C.movimientosIng = function (ing, hasta) {
      hasta = hasta || U.hoy();
      var ev = [], uso = usoPorDia().m[ing] || {};
      T('inventario').forEach(function (x) { if (x.ingrediente === ing && x.fecha <= hasta) ev.push({ f: x.fecha, o: x.tipo === 'inicial' ? 0 : 3, t: x.tipo, lb: U.n0(x.libras), ref: x.id }); });
      T('facturas').forEach(function (x) { if (x.clase === 'ingrediente' && x.ingrediente === ing && x.fecha <= hasta) ev.push({ f: x.fecha, o: 1, t: 'compra', lb: C.aLibras(x.cantidad, x.unidad), ref: x.id }); });
      Object.keys(uso).forEach(function (f) { if (f <= hasta) ev.push({ f: f, o: 2, t: 'uso', lb: uso[f] }); });
      ev.sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : a.o - b.o; });
      var hay = 0;
      ev.forEach(function (e) {
        if (e.t === 'inicial') { hay = e.lb; }
        else if (e.t === 'compra') hay += e.lb;
        else if (e.t === 'uso') hay -= e.lb;
        else if (e.t === 'conteo') { e.calculado = hay; e.diferencia = e.lb - hay; hay = e.lb; }
        e.queda = hay;
      });
      return { ev: ev, existencia: hay };
    };
    C.inventario = function (hasta) {
      hasta = hasta || U.hoy();
      var u = usoPorDia(), dias = u.fechas.filter(function (f) { return f <= hasta; }).slice(-7);
      return T('ingredientes').map(function (ing) {
        var mv = C.movimientosIng(ing.id, hasta), usoIng = u.m[ing.id] || {};
        var usoDia = dias.length ? U.suma(dias, function (f) { return usoIng[f] || 0; }) / dias.length : 0;
        var alcanza = usoDia > 0 ? Math.max(mv.existencia, 0) / usoDia : null;
        var limite = (ing.diasAviso !== null && ing.diasAviso !== undefined) ? ing.diasAviso : C.aj('diasInventario');
        return { ing: ing, existencia: mv.existencia, usoDia: usoDia, dias: alcanza, limite: limite, aviso: alcanza !== null && alcanza <= limite, ev: mv.ev,
          comprado: U.suma(mv.ev, function (e) { return e.t === 'compra' ? e.lb : 0; }), usado: U.suma(mv.ev, function (e) { return e.t === 'uso' ? e.lb : 0; }) };
      }).filter(function (x) { return x.ing.activo !== false || x.ev.length; });
    };

    /* ---------- 5.20 Conteo de corral ---------- */
    C.conteo = function (c) { var anotados = C.enCorral(c.corral, c.fecha).length, dif = U.n0(c.contados) - anotados; return { anotados: anotados, diferencia: dif, texto: dif === 0 ? 'Cuadra' : (dif < 0 ? 'Falta' + (dif < -1 ? 'n ' : ' ') + (-dif) : 'Sobra' + (dif > 1 ? 'n ' : ' ') + dif) }; };

    /* ---------- 5.21 Comparar dietas ---------- */
    C.compararDietas = function (d1, d2, corralSolo) {
      var filas = [];
      C.corrales().concat(T('listas').filter(function (x) { return x.lista === 'corrales' && x.activo === false; })).forEach(function (cor) {
        if (corralSolo && cor.id !== corralSolo) return;
        var s = C.pesajesCorral(cor.id);
        for (var i = 1; i < s.length; i++) {
          var a = s[i - 1], z = s[i], dias = U.dias(a.f, z.f);
          if (dias <= 0 || (d1 && z.f < d1) || (d2 && a.f > d2)) continue;
          var dietas = {}, costo = 0, animalDias = 0;
          racionesCalc().forEach(function (o) {
            if (o.r.fecha < a.f || o.r.fecha >= z.f) return;
            o.x.corrales.forEach(function (c) { if (c.c === cor.id) { dietas[o.r.dieta] = 1; costo += c.costo; } });
          });
          for (var k = 0; k < dias; k++) animalDias += C.enCorral(cor.id, U.sumaDias(a.f, k)).length;
          var ids = Object.keys(z.ids).filter(function (id) { return a.ids[id] !== undefined; }), gdp;
          if (ids.length) gdp = U.prom(ids, function (id) { return (z.ids[id] - a.ids[id]) / dias; }); else gdp = (z.promedio - a.promedio) / dias;
          var nd = Object.keys(dietas), costoDia = animalDias ? costo / animalDias : null;
          filas.push({ corral: cor.id, desde: a.f, hasta: z.f, dias: dias, n: ids.length || z.n, dietas: nd, dieta: nd.length === 1 ? nd[0] : null,
            estado: nd.length === 1 ? 'una' : (nd.length ? 'mezclado' : 'sin'), gdp: gdp, costoDia: costoDia, costoLb: (nd.length === 1 && gdp > 0 && costoDia !== null) ? costoDia / gdp : null });
        }
      });
      var res = {}; filas.forEach(function (f) { if (f.estado !== 'una' || f.costoLb === null) return; var r = res[f.dieta] || (res[f.dieta] = { dieta: f.dieta, dias: 0, gdp: 0, costoDia: 0, n: 0 }); r.dias += f.dias; r.gdp += f.gdp * f.dias; r.costoDia += f.costoDia * f.dias; r.n++; });
      var resumen = Object.keys(res).map(function (k) { var r = res[k]; r.gdp /= r.dias; r.costoDia /= r.dias; r.costoLb = r.gdp > 0 ? r.costoDia / r.gdp : null; return r; });
      return { filas: filas, resumen: resumen };
    };

    /* ---------- Inicio ---------- */
    C.racionDeHoy = function (f) {
      f = f || U.hoy();
      var m = {}; C.corrales().forEach(function (c) { m[c.id] = { corral: c.id, n: C.enCorral(c.id, f).length, m: false, t: false, costo: 0, lb: 0, pct: 0 }; });
      racionesCalc().forEach(function (o) { if (o.r.fecha !== f) return; o.x.corrales.forEach(function (c) { var x = m[c.c] || (m[c.c] = { corral: c.c, n: C.enCorral(c.c, f).length, m: false, t: false, costo: 0, lb: 0, pct: 0 }); x[o.r.turno === 't' ? 't' : 'm'] = true; x.costo += c.costo; x.lb += c.lb; x.pct += U.n0(o.x.pct); }); });
      return Object.keys(m).map(function (k) { var x = m[k]; x.costoAnimal = x.n ? x.costo / x.n : null; return x; });
    };
    C.pendientes = function (perfil) {
      var p = [], hoy = U.hoy();
      T('pesajes').forEach(function (x) { if (x.revisar) p.push({ clase: 'revisar', ir: 'pesajes', texto: 'Pesaje por revisar: número ' + (x.numero || '?') + ', ' + U.lb(x.peso) + ' lb, del ' + U.fFecha(x.fecha) }); });
      racionesCalc().forEach(function (o) { if (o.x.revisar) p.push({ clase: 'revisar', ir: 'racion', texto: 'Ración por revisar del ' + U.fFecha(o.r.fecha) + ' (' + C.TURNOS[o.r.turno] + '): se anotaron ' + o.x.animales + ' animales y el programa tiene ' + o.x.registrados }); });
      T('conteos').forEach(function (c) { var x = C.conteo(c); if (x.diferencia !== 0 && !c.revisado) p.push({ clase: 'revisar', ir: 'movimientos', texto: 'Conteo que no cuadra en ' + C.nombre(c.corral) + ' del ' + U.fFecha(c.fecha) + ': ' + x.texto.toLowerCase() }); });
      C.inventario(hoy).forEach(function (x) { if (x.aviso && x.ing.activo !== false) p.push({ clase: 'inventario', ir: 'inventario', texto: x.ing.nombre + ' para ' + U.corto(Math.floor(x.dias), 0) + (Math.floor(x.dias) === 1 ? ' día' : ' días') }); });
      C.cargos().sin.forEach(function (x) { p.push({ clase: 'revisar', ir: x.t === 'comida' ? 'racion' : 'facturas', texto: U.B(x.m) + ' del ' + U.fFecha(x.f) + ' sin repartir. ' + x.motivo }); });
      var sinP = {}; racionesCalc().forEach(function (o) { o.x.sinPrecio.forEach(function (i) { sinP[i] = 1; }); });
      Object.keys(sinP).forEach(function (i) { p.push({ clase: 'precio', ir: 'facturas', texto: 'Falta el precio de ' + C.nombre(i) + ': las raciones que lo llevan salen sin ese costo' }); });
      if (perfil === 'd') {
        var sp = C.sinPrecio();
        sp.entradas.forEach(function (e) { p.push({ clase: 'precio', ir: 'entradas', texto: 'Entrada sin precio: ' + C.animalesDeEntrada(e.id).length + ' animales del ' + U.fFecha(e.fecha) }); });
        if (sp.sueltos.length) p.push({ clase: 'precio', ir: 'animales', texto: 'Entrada sin precio: ' + sp.sueltos.length + ' animal' + (sp.sueltos.length > 1 ? 'es sueltos' : ' suelto') + ' (' + sp.sueltos.slice(0, 6).map(function (a) { return '#' + a.numero; }).join(', ') + ')' });
      }
      return p;
    };

    /* ---------- Sección 6: avisos antes de guardar algo raro ---------- */
    C.avisoPeso = function (animal, fecha, peso, sinId) {
      var av = [], ant = null;
      C.pesos(animal).forEach(function (p) { if (p.f < fecha && p.ref !== sinId) ant = p; });
      if (!ant || !peso) return av;
      var dias = U.dias(ant.f, fecha), lim = C.aj('limPesoDia');
      if (peso < ant.peso) av.push('Peso raro: ' + C.rotulo(animal) + ' pesa ' + U.lb(peso) + ' lb, menos que en el pesaje anterior (' + U.lb(ant.peso) + ' lb el ' + U.fFecha(ant.f) + ').');
      else if (dias > 0 && (peso - ant.peso) / dias > lim) av.push('Peso raro: ' + C.rotulo(animal) + ' ganó ' + U.corto((peso - ant.peso) / dias, 1) + ' lb por día desde el ' + U.fFecha(ant.f) + ' (más de ' + lim + ').');
      return av;
    };
    C.avisoRacion = function (r) {
      var av = [], x = C.racion(r), ayer = U.sumaDias(r.fecha, -1), limP = C.aj('limRacionPct'), limD = C.aj('limRacionDia');
      (r.corrales || []).forEach(function (c) {
        var nom = C.nombre(c.c), pctDia = U.n0(x.pct), repetida = false, antes = null;
        racionesCalc().forEach(function (o) {
          if (o.r.id === r.id || !o.x.corrales.some(function (k) { return k.c === c.c; })) return;
          if (o.r.fecha === r.fecha) { pctDia += U.n0(o.x.pct); if (o.r.turno === r.turno) repetida = true; }
          if (o.r.fecha === ayer && o.r.turno === r.turno) antes = o.x.lbPorAnimal;
        });
        if (repetida) av.push('Ración repetida: ya hay una ración de ' + nom + ' para ese día en la ' + C.TURNOS[r.turno].toLowerCase() + '.');
        if (antes && x.lbPorAnimal && Math.abs(x.lbPorAnimal - antes) / antes * 100 > limP) av.push('Ración rara: en ' + nom + ' son ' + U.lb(x.lbPorAnimal) + ' lb por animal; ayer en el mismo turno fueron ' + U.lb(antes) + ' (cambia más de ' + limP + '%).');
        if (pctDia > limD) av.push('Ración rara: con esta, ' + nom + ' llega a ' + U.corto(pctDia, 1) + '% en el día (más de ' + limD + '%).');
      });
      x.corrales.forEach(function (c) { if (c.n !== c.reg) av.push('Animales distintos: en ' + C.nombre(c.c) + ' puso ' + c.n + ' y el programa tiene anotados ' + c.reg + '. La ración queda “por revisar”.'); });
      return av;
    };
    C.avisoFactura = function (f) {
      var av = [], lim = C.aj('limPrecioPct');
      T('facturas').forEach(function (o) { if (o.id !== f.id && f.proveedor && o.proveedor === f.proveedor && o.fecha === f.fecha && Math.abs(U.n0(o.monto) - U.n0(f.monto)) < 0.005) av.push('Factura repetida: ya hay otra de ' + C.nombre(f.proveedor) + ' del ' + U.fFecha(f.fecha) + ' por ' + U.B(f.monto) + '.'); });
      if (f.clase === 'ingrediente' && f.precio) {
        var nuevo = f.precio / lbUnidad(f.unidad), ant = C.precioIng(f.ingrediente, f.fecha, f.id);
        if (ant && Math.abs(nuevo - ant) / ant * 100 > lim) av.push('Precio raro: ' + C.nombre(f.ingrediente) + ' estaba a ' + U.B(ant * 100) + ' el quintal y ahora va a ' + U.B(nuevo * 100) + ' (cambia más de ' + lim + '%).');
      }
      if (f.clase === 'producto' && f.precio) {
        var antP = C.precioFrasco(f.producto, f.fecha, f.id);
        if (antP && Math.abs(f.precio - antP) / antP * 100 > lim) av.push('Precio raro: ' + C.nombre(f.producto) + ' estaba a ' + U.B(antP) + ' y ahora va a ' + U.B(f.precio) + ' (cambia más de ' + lim + '%).');
      }
      if (f.clase === 'general' && f.tipoGasto && f.monto) {
        var ult = T('facturas').filter(function (o) { return o.id !== f.id && o.clase === 'general' && o.tipoGasto === f.tipoGasto && o.monto; }).slice(-3);
        if (ult.length) { var pr = U.prom(ult, function (o) { return o.monto; }); if (f.monto > pr * 2 || f.monto < pr / 2) av.push('Monto raro: los últimos gastos de ' + C.nombre(f.tipoGasto) + ' promedian ' + U.B(pr) + ' y este es de ' + U.B(f.monto) + '.'); }
      }
      return av;
    };
    C.avisoAnimal = function (a, otros) {
      var av = [], hoy = U.hoy(), igual = function (o) { return o.id !== a.id && U.norm(o.numero) === U.norm(a.numero) && (o.ferrete || '') === (a.ferrete || '') && (o.color || '') === (a.color || ''); };
      if (!String(a.numero || '').trim()) return av;
      var hay = T('animales').some(function (o) { return igual(o) && C.estado(o.id, hoy) === 'ceba'; }) || (otros || []).some(igual);
      if (hay) av.push('Animal repetido: ya hay en la ceba otro animal número ' + a.numero + ' con el mismo ferrete y color.');
      return av;
    };
    C.avisoSacar = function (corral, fecha, ids) {
      var hay = C.enCorral(corral, fecha), fuera = ids.filter(function (id) { return hay.indexOf(id) < 0; });
      return fuera.length ? ['No cuadra: ' + C.nombre(corral) + ' tiene ' + hay.length + ' animales ese día y ' + (fuera.length === 1 ? 'uno de los escogidos no está' : fuera.length + ' de los escogidos no están') + ' anotados ahí (' + fuera.slice(0, 5).map(function (id) { var a = C.reg('animales', id); return '#' + (a ? a.numero : '?'); }).join(', ') + ').'] : [];
    };
    C.avisoDieta = function (ings) { var s = C.sumaPct(ings); return Math.abs(s - 100) > 0.005 ? ['Dieta incompleta: los porcentajes suman ' + U.corto(s, 2) + '%, no 100%.'] : []; };

    /* ---------- Ración escalera (4.7) ---------- */
    C.niveles = function (desde, hasta, paso) {
      desde = U.n0(desde); hasta = U.n0(hasta); paso = U.n0(paso); if (paso <= 0) paso = 5;
      if (hasta < desde) { var t = desde; desde = hasta; hasta = t; }
      var l = []; for (var p = desde; p <= hasta + 0.0001 && l.length < 60; p += paso) l.push(Math.round(p * 100) / 100);
      return l;
    };
    C.escalera = function (rec, animales, niveles) {
      var base = U.n0(rec.lbAnimal) * U.n0(animales);
      return { base: base, lbAnimal: U.n0(rec.lbAnimal), niveles: niveles.map(function (pc) {
        var tot = base * pc / 100, ac = 0;
        return { pct: pc, total: tot, lbAnimal: rec.lbAnimal * pc / 100, ings: (rec.ings || []).map(function (x) { var lb = tot * x.pct / 100; ac += lb; return { ing: x.ing, pct: x.pct, lb: lb, acum: ac }; }) };
      }) };
    };
    return C;
  }

  var api = { crearCalc: crearCalc, AJUSTES: AJUSTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CebaCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
