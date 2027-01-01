/* Revisa las cuentas con los ejemplos de la sección 5 del documento. Deben dar exactamente lo mismo. */
const assert = require('assert');
const U = require('../js/util.js');
const { crearCalc } = require('../js/calc.js');
let n = 0;
const cerca = (a, b, m) => { assert.ok(a !== null && a !== undefined && Math.abs(a - b) < 1e-6, m + ' → dio ' + a + ', debía dar ' + b); n++; };
const es = (a, b, m) => { assert.deepStrictEqual(a, b, m + ' → dio ' + JSON.stringify(a)); n++; };
const L = (id, lista, nombre) => ({ id, lista, nombre, activo: true });
const animales = (pre, cuantos, corral, fecha, entrada, extra) => Array.from({ length: cuantos }, (_, i) => Object.assign({ id: pre + (i + 1), numero: String(i + 1), fechaEntrada: fecha, corral, entrada: entrada || '' }, extra || {}));

/* ---- 5.1 Precio de entrada ---- */
{ const C = crearCalc({ animales: [...animales('a', 20, 'L1', '2026-01-01', 'e1'), ...animales('b', 20, 'L1', '2026-01-01', 'e2'), ...animales('c', 10, 'L1', '2026-01-01', 'e3'), { id: 'z1', numero: '99', fechaEntrada: '2026-01-01', corral: 'L1' }],
    entradasPrecio: [{ id: 'e1', forma: 'lote', monto: 13000 }, { id: 'e2', forma: 'cabeza', monto: 650 }, { id: 'e3', forma: 'animal', gastos: 120 }],
    preciosAnimal: [{ id: 'c1', precio: 650 }, { id: 'z1', precio: 650 }] });
  cerca(C.precioEntrada('a7'), 650, '5.1 total del lote: 13,000 ÷ 20');
  cerca(C.precioEntrada('b3'), 650, '5.1 por cabeza');
  cerca(C.precioEntrada('c1'), 662, '5.1 por animal + gastos de compra 120 ÷ 10');
  cerca(C.precioEntrada('z1'), 650, '5.1 por animal suelto');
  es(C.precioEntrada('c2'), null, '5.1 sin precio todavía'); }

/* ---- Base para comida: dieta del ejemplo 5.3 ---- */
const ING = [{ id: 'maiz', nombre: 'Maíz', activo: true }, { id: 'soya', nombre: 'Soya', activo: true }, { id: 'melaza', nombre: 'Melaza', activo: true }, { id: 'paca', nombre: 'Paca', activo: true }];
const DIETA = { id: 'R3', nombre: 'R3', versiones: [{ desde: '2026-01-01', lbAnimal: 27.5, ings: [{ ing: 'maiz', pct: 60 }, { ing: 'soya', pct: 10 }, { ing: 'melaza', pct: 10 }, { ing: 'paca', pct: 20 }] }] };
const PRECIOS = [
  { id: 'f1', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'maiz', cantidad: 10, unidad: 'qq', precio: 14, monto: 140 },
  { id: 'f2', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'soya', cantidad: 10, unidad: 'qq', precio: 30, monto: 300 },
  { id: 'f3', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'melaza', cantidad: 10, unidad: 'qq', precio: 8, monto: 80 },
  { id: 'f4', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'paca', cantidad: 10, unidad: 'qq', precio: 5, monto: 50 }];
const CORR = [L('L1', 'corrales', 'Lote 1'), L('L2', 'corrales', 'Lote 2')];

/* ---- 5.2 y 5.3 ---- */
{ const C = crearCalc({ ingredientes: ING, dietas: [DIETA], facturas: [...PRECIOS, { id: 'f5', fecha: '2026-03-11', clase: 'ingrediente', ingrediente: 'maiz', cantidad: 5, unidad: 'qq', precio: 15.5 }] });
  cerca(C.precioIng('maiz', '2026-03-10'), 0.14, '5.2 hasta el 10 de marzo vale 14.00');
  cerca(C.precioIng('maiz', '2026-03-11'), 0.155, '5.2 del 11 en adelante vale 15.50');
  cerca(C.precioIng('maiz', '2026-05-01'), 0.155, '5.2 sigue 15.50');
  cerca(C.costoLbDieta('R3', '2026-02-01').costo, 0.132, '5.3 costo por libra de la dieta');
  es(C.avisoFactura({ id: 'n', fecha: '2026-03-12', clase: 'ingrediente', ingrediente: 'maiz', unidad: 'qq', precio: 20, monto: 20 }).length, 1, '6 precio raro (más de 20%)');
  es(C.avisoFactura({ id: 'n', fecha: '2026-03-12', clase: 'ingrediente', ingrediente: 'maiz', unidad: 'qq', precio: 16, monto: 16 }).length, 0, '6 precio normal'); }

/* ---- Compras en kilos, sacos, galones y litros: todo pasa a libras ---- */
{ const C = crearCalc({ ingredientes: ING, facturas: [
    { id: 'k1', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'maiz', cantidad: 100, unidad: 'kg', precio: 0.3, monto: 30 },
    { id: 'k2', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'soya', cantidad: 40, unidad: 'saco:25kg', precio: 16, monto: 640 },
    { id: 'k3', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'paca', cantidad: 10, unidad: 'saco:50lb', precio: 7, monto: 70 },
    { id: 'k4', fecha: '2026-01-01', clase: 'ingrediente', ingrediente: 'melaza', cantidad: 55, unidad: 'gal:11.7lb', precio: 2.34, monto: 128.7 }] });
  cerca(C.lbUnidad('qq'), 100, 'unidades: un quintal son 100 lb'); cerca(C.lbUnidad('lb'), 1, 'unidades: libra'); cerca(C.lbUnidad(''), 100, 'unidades: sin unidad vale quintal, como antes');
  cerca(C.lbUnidad('kg'), 2.20462, 'unidades: un kilo son 2.20462 lb'); cerca(C.lbUnidad('saco:25kg'), 55.1155, 'unidades: saco de 25 kg'); cerca(C.lbUnidad('saco:50lb'), 50, 'unidades: saco de 50 lb');
  cerca(C.lbUnidad('gal:11.7lb'), 11.7, 'unidades: galón de 11.7 lb'); cerca(C.lbUnidad('lt:3.1lb'), 3.1, 'unidades: litro de 3.1 lb');
  cerca(C.precioIng('maiz', '2026-01-02'), 0.3 / 2.20462, 'kilos: precio por libra'); cerca(C.precioIng('soya', '2026-01-02'), 16 / 55.1155, 'saco de 25 kg: precio por libra');
  cerca(C.precioIng('paca', '2026-01-02'), 0.14, 'saco de 50 lb a 7.00: 0.14 la libra'); cerca(C.precioIng('melaza', '2026-01-02'), 0.2, 'galón de 11.7 lb a 2.34: 0.20 la libra');
  cerca(C.aLibras(100, 'kg'), 220.462, 'kilos: libras que entran al inventario'); cerca(C.aLibras(40, 'saco:25kg'), 2204.62, '40 sacos de 25 kg: libras'); cerca(C.aLibras(55, 'gal:11.7lb'), 643.5, '55 galones: libras');
  const ev = C.movimientosIng('soya', '2026-01-05').ev; cerca(ev[ev.length - 1].queda, 2204.62, 'sacos: el inventario queda en libras');
  es([C.unidadTxt('qq', 2), C.unidadTxt('kg', 2), C.unidadTxt('saco:25kg', 40), C.unidadTxt('saco:50lb', 1), C.unidadTxt('gal:11.7lb', 55), C.unidadTxt('lt:3.1lb', 2)], ['qq', 'kg', 'sacos de 25 kg', 'saco de 50 lb', 'gal', 'litros'], 'unidades: cómo se escriben');
  es(C.avisoFactura({ id: 'n', fecha: '2026-01-03', clase: 'ingrediente', ingrediente: 'paca', unidad: 'saco:50lb', precio: 7.2, monto: 72 }).length, 0, 'saco: precio normal no avisa');
  es(C.avisoFactura({ id: 'n', fecha: '2026-01-03', clase: 'ingrediente', ingrediente: 'paca', unidad: 'saco:50lb', precio: 14, monto: 140 }).length, 1, 'saco: precio raro sí avisa'); }

/* ---- 5.4, 5.5, 5.6 ---- */
{ const DB = { listas: CORR, ingredientes: ING, dietas: [DIETA], facturas: PRECIOS, animales: animales('a', 50, 'L1', '2026-01-01'),
    raciones: [{ id: 'r1', fecha: '2026-02-01', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 40 },
               { id: 'r2', fecha: '2026-02-01', turno: 't', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 60 }] };
  const C = crearCalc(DB), m = C.racion(DB.raciones[0]), t = C.racion(DB.raciones[1]);
  cerca(m.lb, 550, '5.4 mañana al 40%'); cerca(t.lb, 825, '5.4 tarde al 60%'); cerca(m.lb + t.lb, 1375, '5.4 día completo');
  es(m.ings.map(i => U.r2(i.lb)), [330, 55, 55, 110], '5.4 libras de cada ingrediente');
  const p = C.racion({ fecha: '2026-02-02', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'lb', valor: 600 });
  cerca(p.completa, 1375, '5.5 ración completa'); es(U.corto(p.pct, 1), '43.6', '5.5 anotada por libras: 600 ÷ 1,375 = 43.6%');
  cerca(m.costo, 72.60, '5.6 mañana'); cerca(t.costo, 108.90, '5.6 tarde'); cerca(m.costo + t.costo, 181.50, '5.6 día');
  cerca(C.gastado('a1').comida, 3.63, '5.6 B/. 3.63 por animal ese día');
  cerca(C.racionDeHoy('2026-02-01').find(x => x.corral === 'L1').costoAnimal, 3.63, 'Inicio: costo por animal de hoy');
  // número corregido a mano: libras con ese número, costo entre los anotados, queda por revisar
  const DB2 = Object.assign({}, DB, { raciones: [{ id: 'r9', fecha: '2026-02-01', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 48, m: 1 }], forma: 'pct', valor: 40 }] });
  const C2 = crearCalc(DB2), x = C2.racion(DB2.raciones[0]);
  cerca(x.lb, 48 * 27.5 * 0.4, '5.6 libras con el número puesto a mano'); es(x.revisar, true, '5.6 queda por revisar');
  cerca(C2.gastado('a1').comida, x.costo / 50, '5.6 el costo se reparte entre los 50 anotados');
  cerca(U.suma(DB2.animales, a => C2.gastado(a.id).comida), x.costo, 'regla 1: cada balboa una sola vez');
  es(C2.avisoRacion(DB2.raciones[0]).some(s => /Animales distintos/.test(s)), true, '6 animales distintos');
  es(C.avisoRacion({ id: 'n', fecha: '2026-02-01', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 40 }).some(s => /repetida/.test(s)), true, '6 ración repetida');
  es(C.avisoRacion({ id: 'n', fecha: '2026-02-02', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 50 }).some(s => /cambia más de 20%/.test(s)), true, '6 ración rara: +25% contra ayer');
  es(C.avisoRacion({ id: 'n', fecha: '2026-02-02', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 45 }).length, 0, '6 ración normal no avisa');
  es(C.avisoRacion({ id: 'n', fecha: '2026-02-01', turno: 'x', dieta: 'R3', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 25 }).some(s => /125% en el día/.test(s)), true, '6 el día pasa de 120%'); }

/* ---- 5.7 Una ración para varios corrales ---- */
{ const DB = { listas: CORR, ingredientes: ING, dietas: [DIETA], facturas: PRECIOS, animales: [...animales('a', 30, 'L1', '2026-01-01'), ...animales('b', 50, 'L2', '2026-01-01')],
    raciones: [{ id: 'r1', fecha: '2026-02-01', turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 30 }, { c: 'L2', n: 50 }], forma: 'lb', valor: 1100 }] };
  const C = crearCalc(DB), x = C.racion(DB.raciones[0]);
  cerca(x.lbPorAnimal, 13.75, '5.7 13.75 lb cada uno'); cerca(x.corrales[0].lb, 412.5, '5.7 Lote 1'); cerca(x.corrales[1].lb, 687.5, '5.7 Lote 2');
  cerca(x.costo, 145.20, '5.7 la mezcla cuesta'); cerca(x.corrales[0].costo, 54.45, '5.7 costo Lote 1'); cerca(x.corrales[1].costo, 90.75, '5.7 costo Lote 2'); }

/* ---- 5.8 Animales en un corral cada día ---- */
{ const DB = { listas: CORR, animales: [...animales('a', 30, 'L1', '2026-03-01'), ...animales('b', 10, 'L1', '2026-03-06')],
    muertes: [{ id: 'm1', fecha: '2026-03-09', animal: 'a1' }], salidas: [{ id: 's1', fecha: '2026-03-12', tipo: 'venta', animales: [{ a: 'a2', peso: 900 }, { a: 'a3', peso: 900 }, { a: 'a4', peso: 900 }] }],
    cambios: [{ id: 'c1', fecha: '2026-03-20', animales: ['a5', 'a6'], de: 'L1', a: 'L2' }], conteos: [{ id: 'k', fecha: '2026-03-13', corral: 'L1', contados: 35 }] };
  const C = crearCalc(DB), en = f => C.enCorral('L1', f).length;
  es([en('2026-03-05'), en('2026-03-06'), en('2026-03-08'), en('2026-03-09'), en('2026-03-11'), en('2026-03-12')], [30, 40, 40, 39, 39, 36], '5.8 arranca 30, día 6 = 40, día 9 = 39, día 12 = 36');
  es([en('2026-03-20'), C.enCorral('L2', '2026-03-20').length, C.corralDe('a5', '2026-03-19'), C.corralDe('a5', '2026-03-20')], [34, 2, 'L1', 'L2'], 'cambio de corral');
  es([C.estado('a1', '2026-03-09'), C.estado('a2', '2026-03-12'), C.estado('a2', '2026-03-11'), C.estado('a9', '2026-04-01')], ['muerto', 'vendido', 'ceba', 'ceba'], 'estado de cada animal');
  es(C.conteo(DB.conteos[0]).texto, 'Falta 1', '5.20 conteo: tiene 36, se cuentan 35 → falta 1');
  es(C.avisoSacar('L2', '2026-03-10', ['a5']).length, 1, '6 no cuadra: sacar de un corral un animal que no está ahí');
  es(C.avisoSacar('L1', '2026-03-10', ['a5']).length, 0, '6 sí cuadra'); }
{ const C = crearCalc({ listas: CORR, animales: animales('a', 50, 'L2', '2026-01-01'), conteos: [] });
  es(C.conteo({ fecha: '2026-02-01', corral: 'L2', contados: 49 }), { anotados: 50, diferencia: -1, texto: 'Falta 1' }, '5.20 ejemplo del documento'); }

/* ---- 5.9 Paquete sanitario ---- */
{ const DB = { listas: CORR, animales: animales('a', 40, 'L1', '2026-01-01'),
    productos: [{ id: 'vac', nombre: 'Vacuna', dosis: 50 }, { id: 'des', nombre: 'Desparasitante', dosis: 30 }, { id: 'vit', nombre: 'Vitamina', dosis: 40, precioInicial: 80 }],
    facturas: [{ id: 'f1', fecha: '2026-01-01', clase: 'producto', producto: 'vac', cantidad: 1, precio: 60, monto: 60 }, { id: 'f2', fecha: '2026-01-01', clase: 'producto', producto: 'des', cantidad: 2, precio: 45, monto: 90 }],
    aplicaciones: [{ id: 'ap', fecha: '2026-01-05', paquete: 'p', detalle: [{ p: 'vac', dosis: 1 }, { p: 'des', dosis: 1 }, { p: 'vit', dosis: 1 }], animales: animales('a', 40).map(a => a.id) }] };
  const C = crearCalc(DB), x = C.aplicacion(DB.aplicaciones[0]);
  es([C.precioDosis('vac', '2026-01-05'), C.precioDosis('des', '2026-01-05'), C.precioDosis('vit', '2026-01-05')].map(U.r2), [1.2, 1.5, 2], '5.9 precio por dosis');
  cerca(x.costoAnimal, 4.70, '5.9 paquete por animal'); cerca(x.total, 188, '5.9 aplicado a 40');
  cerca(C.gastado('a1').paquete, 4.70, '5.9 cargado al animal');
  cerca(U.suma(DB.animales, a => C.gastado(a.id).total), 188, 'regla 1: las facturas de esos productos no suman otra vez'); }

/* ---- 5.10 Tratamiento suelto ---- */
{ const DB = { listas: CORR, animales: [...animales('a', 50, 'L2', '2026-01-01'), ...animales('b', 10, 'L1', '2026-01-01')], facturas: [{ id: 'f', fecha: '2026-02-01', clase: 'tratamiento', alcance: 'L2', monto: 25 }] };
  const C = crearCalc(DB); cerca(C.gastado('a1').trat, 0.50, '5.10 B/. 25 entre 50 = 0.50'); cerca(C.gastado('b1').trat, 0, '5.10 el otro corral no carga'); }

/* ---- 5.11 Gastos generales ---- */
{ const DB = { listas: CORR, animales: [...animales('a', 200, 'L1', '2026-01-01')], facturas: [{ id: 'f', fecha: '2026-03-31', clase: 'general', tipoGasto: 'luz', desde: '2026-03-01', hasta: '2026-03-31', monto: 310 }] };
  cerca(crearCalc(DB).gastado('a1').general, 1.55, '5.11 31 días a 0.05 = 1.55');
  const DB2 = { listas: CORR, animales: [...animales('a', 199, 'L1', '2026-01-01'), ...animales('n', 1, 'L1', '2026-03-21')], facturas: [{ id: 'f', fecha: '2026-03-31', clase: 'general', desde: '2026-03-01', hasta: '2026-03-31', monto: 310 }] };
  const C2 = crearCalc(DB2);
  es(C2.diasEnCeba('n1', '2026-03-01', '2026-03-31'), 11, '5.11 entró el 21: estuvo 11 días');
  cerca(C2.gastado('n1').general / 11, C2.gastado('a1').general / 31, '5.11 mismo costo por día para todos');
  cerca(U.suma(DB2.animales, a => C2.gastado(a.id).general), 310, '5.11 se reparte completo');
  // animal que ya salió: igual se le carga por los días que estuvo
  const DB3 = Object.assign({}, DB, { salidas: [{ id: 's', fecha: '2026-03-16', tipo: 'venta', animales: [{ a: 'a1', peso: 900 }] }] });
  const C3 = crearCalc(DB3); es(C3.diasEnCeba('a1', '2026-03-01', '2026-03-31'), 15, '5.11 salió el 16: 15 días'); cerca(C3.gastado('a1').general, 310 * 15 / (199 * 31 + 15), '5.11 gasto anotado después de salir');
  es(crearCalc({ listas: CORR, animales: DB.animales, facturas: [{ id: 'f', fecha: '2026-03-15', clase: 'general', monto: 31 }] }).periodo({ fecha: '2026-03-15' }), ['2026-03-01', '2026-03-31'], '5.11 por defecto cubre el mes'); }

/* ---- 5.12 Muerte ---- */
{ const DB = { listas: CORR, animales: [...animales('a', 47, 'L1', '2026-01-01'), ...animales('b', 5, 'L2', '2026-01-01')], preciosAnimal: [{ id: 'a1', precio: 662 }],
    muertes: [{ id: 'm', fecha: '2026-05-01', animal: 'a1' }] };
  DB.animales[0].gastadoInicial = 138;
  const C = crearCalc(DB);
  cerca(C.gastado('a2').muerte, 3.00, '5.12 138 ÷ 46 = 3.00 a cada uno'); cerca(C.gastado('b1').muerte, 0, '5.12 solo su corral');
  cerca(C.gastado('a1').total, 0, '5.12 lo que comió no se cuenta otra vez'); cerca(C.resultado('2026-05-01', '2026-05-31').muertes, 662, '5.12 la pérdida es la entrada');
  const C2 = crearCalc({ listas: CORR, animales: [Object.assign(animales('a', 1, 'L1', '2026-01-01')[0], { gastadoInicial: 138 }), ...animales('b', 5, 'L2', '2026-01-01')], muertes: [{ id: 'm', fecha: '2026-05-01', animal: 'a1' }] });
  cerca(C2.gastado('b1').muerte, 138 / 5, '5.12 era el último de su corral: se reparte en toda la ceba'); }

/* ---- 5.13 a 5.16: un animal completo, 120 días ---- */
{ const dias = 120, ini = '2026-01-01', fin = U.sumaDias(ini, dias);           // sale el día 121: come 120 días
  const DB = { listas: CORR, ingredientes: ING, dietas: [DIETA], productos: [{ id: 'vac', dosis: 50, precioInicial: 235 }],
    animales: [...animales('a', 10, 'L1', ini, 'e1', { pesoEntrada: 500 }), ...animales('b', 37, 'L2', ini, '', { pesoEntrada: 500 })],
    entradasPrecio: [{ id: 'e1', forma: 'cabeza', monto: 650, gastos: 120 }],
    facturas: [...PRECIOS, { id: 'g1', fecha: U.sumaDias(ini, 5), clase: 'tratamiento', alcance: 'L1', monto: 5 },
      { id: 'g2', fecha: ini, clase: 'general', desde: ini, hasta: U.sumaDias(fin, -1), monto: 0.05 * 47 * dias }],
    aplicaciones: [{ id: 'ap', fecha: ini, detalle: [{ p: 'vac', dosis: 1 }], animales: animales('a', 10).map(a => a.id) }],
    raciones: [], salidas: [{ id: 's1', fecha: fin, tipo: 'venta', animales: animales('a', 10).map(a => ({ a: a.id, peso: 860 })) }],
    ventas: [{ id: 's1', comprador: 'c1', pesoMatadero: 8342, lbCanal: 4730, precioLb: 2.6, guias: 100, transporte: 80, devuelto: 100 }],
    compradores: [{ id: 'c1', nombre: 'Matadero' }],
    muertes: [] };
  for (let d = 0; d < dias; d++) { const f = U.sumaDias(ini, d);
    DB.raciones.push({ id: 'm' + d, fecha: f, turno: 'm', dieta: 'R3', corrales: [{ c: 'L1', n: 10 }], forma: 'pct', valor: 40 }, { id: 't' + d, fecha: f, turno: 't', dieta: 'R3', corrales: [{ c: 'L1', n: 10 }], forma: 'pct', valor: 60 }); }
  // una muerte en OTRO corral cuyo gasto llega aquí no; para el reparto de B/. 3.00 se usa una muerte en L1
  DB.animales.push({ id: 'x1', numero: 'x', fechaEntrada: ini, corral: 'L1', gastadoInicial: 30 - 4.70 }); DB.muertes.push({ id: 'mu', fecha: ini, animal: 'x1' });
  DB.aplicaciones[0].animales.push('x1');   // llevaba 4.70 de vacuna + el resto: en total B/. 30 → 30 ÷ 10 = 3.00
  DB.facturas[5].monto = 0.05 * 47 * dias;  // x1 muere el primer día: no suma días
  const C = crearCalc(DB), g = C.gastado('a1');
  cerca(C.precioEntrada('a1'), 662, '5.13 entrada con gastos de compra');
  cerca(g.comida, 435.60, '5.13 comida: 120 días a 3.63'); cerca(g.paquete, 4.70, '5.13 vacunación de entrada');
  cerca(g.trat, 0.50, '5.13 tratamientos sueltos'); cerca(g.general, 6.00, '5.13 gastos generales: 120 días a 0.05');
  cerca(g.muerte, 3.00, '5.13 reparto por una muerte en su corral'); cerca(C.totalAnimal('a1'), 1111.80, '5.13 TOTAL B/. 1,111.80');
  const p = C.gdp('a1'); es([p.dias, p.gan], [120, 360], '5.14 ganó 360 lb en 120 días'); cerca(p.gdp, 3.00, '5.14 3.00 libras por día');
  cerca(C.costoLbGanada(['a1']).costo, 449.80 / 360, '5.15 costo por libra ganada'); es(U.fijo(C.costoLbGanada(['a1']).costo, 2), '1.25', '5.15 B/. 1.25 por libra ganada');
  const e = C.embarque(DB.salidas[0]);
  cerca(e.pesoFinca, 8600, '5.16 peso en finca'); es(U.corto(e.merma, 1), '3', '5.16 merma 3.0%'); cerca(e.rendimiento, 55, '5.16 rendimiento en canal 55.0%');
  cerca(e.promCanal, 473, '5.16 promedio en canal'); cerca(e.venta, 12298, '5.16 venta'); cerca(e.guiasTransporte, 80, '5.16 guías y transporte: pagó 180, devolvieron 100');
  cerca(e.gastado, 11118, '5.16 lo gastado en los 10'); cerca(e.ganancia, 1100, '5.16 GANANCIA DEL EMBARQUE'); cerca(e.porAnimal, 110, '5.16 ganancia por animal');
  es(U.corto(e.rendMatadero, 1), '56.7', '5.16 rendimiento contra peso en matadero 56.7%');
  const cp = C.compradores()[0]; es([cp.embarques, cp.animales], [1, 10], '5.23 comprador: embarques y animales'); cerca(cp.porAnimal, 110, '5.23 ganancia por animal'); cerca(cp.precio, 2.6, '5.23 precio promedio'); cerca(cp.gyt, 80, '5.23 guías no devueltas');
  // canales una por una: el programa las suma
  const C2 = crearCalc(Object.assign({}, DB, { ventas: [Object.assign({}, DB.ventas[0], { lbCanal: null, canales: [473, 473, 473, 473, 473, 473, 473, 473, 473, 473] })] }));
  cerca(C2.embarque(DB.salidas[0]).canal, 4730, '4.12 lista de canales sumada');
  // 5.18 resultado general
  es(U.r2(C.resultado(ini, fin).total), 1100, '5.18 resultado del período (la muerte de prueba no tenía precio de entrada)'); }

/* ---- 5.17 y 5.18 ---- */
{ const DB = { listas: CORR, animales: [Object.assign(animales('a', 1, 'L1', '2026-01-01')[0], { gastadoInicial: 250 }), Object.assign(animales('b', 1, 'L1', '2026-01-01')[0], { gastadoInicial: 250 }), ...animales('c', 3, 'L2', '2026-01-01')],
    preciosAnimal: [{ id: 'a1', precio: 650 }, { id: 'b1', precio: 650 }, { id: 'c1', precio: 662 }],
    salidas: [{ id: 's1', fecha: '2026-03-10', tipo: 'cria', animales: [{ a: 'a1', peso: 700 }] }, { id: 's2', fecha: '2026-03-11', tipo: 'cria', animales: [{ a: 'b1', peso: 700 }] }],
    ventas: [{ id: 's1', precioCria: { a1: 1000 } }], muertes: [{ id: 'm', fecha: '2026-03-15', animal: 'c1' }] };
  const C = crearCalc(DB);
  cerca(C.embarque(DB.salidas[0]).ganancia, 100, '5.17 con precio: 1,000 − 900 = 100');
  es(C.embarque(DB.salidas[1]).ganancia, null, '5.17 sin precio: ni ganancia ni pérdida'); cerca(C.embarque(DB.salidas[1]).gastado, 900, '5.17 sale con lo gastado');
  const r = C.resultado('2026-03-01', '2026-03-31'); cerca(r.total, 100 - 662, '5.18 ganancia de cría − pérdida por muerte');
  // ejemplo del documento: 1,100 + 640 − 662 = 1,078
  const mk = (id, gan) => ({ s: { id, fecha: '2026-03-0' + id, tipo: 'venta', animales: [{ a: 'v' + id, peso: 1000 }] }, v: { id, lbCanal: 500, precioLb: (1000 + gan) / 500 } });
  const e1 = mk('1', 1100), e2 = mk('2', 640);
  const C3 = crearCalc({ listas: CORR, animales: [{ id: 'v1', fechaEntrada: '2026-01-01', corral: 'L1' }, { id: 'v2', fechaEntrada: '2026-01-01', corral: 'L1' }, { id: 'd1', fechaEntrada: '2026-01-01', corral: 'L1' }],
    preciosAnimal: [{ id: 'v1', precio: 1000 }, { id: 'v2', precio: 1000 }, { id: 'd1', precio: 662 }], salidas: [e1.s, e2.s], ventas: [e1.v, e2.v], muertes: [{ id: 'm', fecha: '2026-03-20', animal: 'd1' }] });
  cerca(C3.resultado('2026-03-01', '2026-03-31').total, 1078, '5.18 1,100 + 640 − 662 = 1,078'); }

/* ---- 5.19 Inventario ---- */
{ const DB = { listas: CORR, ingredientes: [ING[0]], dietas: [{ id: 'M', versiones: [{ desde: '2026-01-01', lbAnimal: 24, ings: [{ ing: 'maiz', pct: 100 }] }] }], animales: animales('a', 50, 'L1', '2026-01-01'),
    inventario: [{ id: 'i', fecha: '2026-06-01', tipo: 'inicial', ingrediente: 'maiz', libras: 20000, precio: 14 }], raciones: [] };
  const dia = (d, id) => ({ id, fecha: U.sumaDias('2026-06-01', d), turno: 'm', dieta: 'M', corrales: [{ c: 'L1', n: 50 }], forma: 'pct', valor: 100 });   // 50 × 24 = 1,200 lb por día
  DB.raciones.push(dia(0, 'r0'));
  let C = crearCalc(DB); cerca(C.inventario('2026-06-01')[0].existencia, 18800, '5.19 hay 20,000, se usan 1,200, quedan 18,800');
  cerca(C.precioIng('maiz', '2026-06-02'), 0.14, '5.19 el inventario inicial también pone el precio');
  for (let d = 1; d <= 10; d++) DB.raciones.push(dia(d, 'r' + d));
  DB.facturas = [{ id: 'f', fecha: '2026-06-05', clase: 'ingrediente', ingrediente: 'maiz', cantidad: 12, unidad: 'qq', precio: 14, monto: 168 }];
  C = crearCalc(DB); let x = C.inventario('2026-06-11')[0];
  cerca(x.existencia, 20000 + 1200 - 11 * 1200, '5.19 inicial + compras − usado'); cerca(x.usoDia, 1200, '5.19 uso promedio de los últimos 7 días');
  DB.inventario.push({ id: 'k', fecha: '2026-06-11', tipo: 'conteo', ingrediente: 'maiz', libras: 6000 });
  C = crearCalc(DB); x = C.inventario('2026-06-11')[0];
  cerca(x.existencia, 6000, '5.19 conteo real'); cerca(x.ev.find(e => e.t === 'conteo').diferencia, 6000 - 8000, '5.19 guarda la diferencia del conteo');
  cerca(x.dias, 5, '5.19 6,000 ÷ 1,200 = 5 días'); es(x.aviso, true, '5.19 avisa (límite 7 días)');
  es(C.pendientes('c').some(p => p.texto === 'Maíz para 5 días'), true, '5.19 aviso “maíz para 5 días”'); }

/* ---- 5.14 corral, 5.21, 5.22 ---- */
{ const DB = { listas: CORR, ingredientes: ING, facturas: PRECIOS, animales: [...animales('a', 4, 'L1', '2026-01-01', '', { pesoEntrada: 500 }), ...animales('b', 4, 'L2', '2026-01-01', '', { pesoEntrada: 500 })],
    dietas: [{ id: 'R2', nombre: 'R2', versiones: [{ desde: '2026-01-01', lbAnimal: 20, ings: [{ ing: 'maiz', pct: 100 }] }] }, DIETA], pesajes: [], raciones: [] };
  // L1 come R2 a 3.20 por día (se ajusta el % para que dé ese costo) y gana 2.6; L2 come R3 a 3.63 y gana 3.0
  const pctR2 = 3.20 / (20 * 0.14) * 100;
  for (let d = 0; d < 30; d++) { const f = U.sumaDias('2026-01-01', d);
    DB.raciones.push({ id: 'x' + d, fecha: f, turno: 'm', dieta: 'R2', corrales: [{ c: 'L1', n: 4 }], forma: 'pct', valor: pctR2 }, { id: 'y' + d, fecha: f, turno: 'm', dieta: 'R3', corrales: [{ c: 'L2', n: 4 }], forma: 'pct', valor: 100 }); }
  ['a', 'b'].forEach((p, k) => [1, 2, 3, 4].forEach(i => { DB.pesajes.push({ id: p + 'i' + i, fecha: '2026-01-01', corral: 'L' + (k + 1), tipo: 'entrada', animal: p + i, peso: 500 });
    const gdp = k === 0 ? 2.6 : (i === 4 ? 1.8 : 3.4);            // L2 promedia (3.4×3+1.8)/4 = 3.0
    DB.pesajes.push({ id: p + 'f' + i, fecha: '2026-01-31', corral: 'L' + (k + 1), tipo: 'intermedio', animal: p + i, peso: 500 + gdp * 30 }); }));
  const C = crearCalc(DB), cd = C.compararDietas(), r2 = cd.resumen.find(x => x.dieta === 'R2'), r3 = cd.resumen.find(x => x.dieta === 'R3');
  cerca(C.gdpCorral('L2', '2026-02-01').gdp, 3.0, '5.14 promedio del corral desde el último pesaje');
  cerca(r2.gdp, 2.6, '5.21 R2 gana 2.6'); cerca(r2.costoDia, 3.20, '5.21 R2 B/. 3.20 por día'); es(U.fijo(r2.costoLb, 2), '1.23', '5.21 R2: 3.20 ÷ 2.6 = B/. 1.23');
  cerca(r3.gdp, 3.0, '5.21 R3 gana 3.0'); cerca(r3.costoDia, 3.63, '5.21 R3 B/. 3.63 por día'); es(U.fijo(r3.costoLb, 2), '1.21', '5.21 R3: 3.63 ÷ 3.0 = B/. 1.21 (sale mejor)');
  const at = C.atrasados('L2', '2026-02-01'); es(at[0].id, 'b4', '5.22 de menos a más'); cerca(at[0].pct, 60, '5.22 gana 1.8 de 3.0 = 60%'); es([at[0].atrasado, at[1].atrasado], [true, false], '5.22 sale marcado solo el atrasado');
  DB.raciones.push({ id: 'mix', fecha: '2026-01-10', turno: 't', dieta: 'R3', corrales: [{ c: 'L1', n: 4 }], forma: 'pct', valor: 10 });
  es(crearCalc(DB).compararDietas().filas.find(f => f.corral === 'L1').estado, 'mezclado', '5.21 dos dietas en el período: “mezclado”');
  es(C.avisoPeso('a1', '2026-02-10', 560).some(s => /menos que/.test(s)), true, '6 peso raro: pesa menos'); es(C.avisoPeso('a1', '2026-02-10', 578 + 70).some(s => /por día/.test(s)), true, '6 peso raro: más de 6 lb por día'); es(C.avisoPeso('a1', '2026-02-10', 600).length, 0, '6 peso normal');
  // pesaje por promedio cuenta como un pesaje más
  const C2 = crearCalc({ listas: CORR, animales: animales('a', 5, 'L1', '2026-01-01'), pesajes: [{ id: 'p1', fecha: '2026-01-01', corral: 'L1', promedio: true, cantidad: 5, peso: 600 }, { id: 'p2', fecha: '2026-01-21', corral: 'L1', promedio: true, cantidad: 5, peso: 660 }] });
  cerca(C2.gdpCorral('L1', '2026-02-01').gdp, 3, '4.8 pesaje por promedio'); }

/* ---- Regla 2: el pasado no cambia solo (dieta con versiones) ---- */
{ const d = { id: 'D', versiones: [{ desde: '2026-01-01', lbAnimal: 20, ings: [{ ing: 'maiz', pct: 100 }] }, { desde: '2026-02-01', lbAnimal: 30, ings: [{ ing: 'maiz', pct: 50 }, { ing: 'paca', pct: 50 }] }] };
  const C = crearCalc({ listas: CORR, ingredientes: ING, facturas: PRECIOS, dietas: [d], animales: animales('a', 10, 'L1', '2026-01-01') });
  cerca(C.racion({ fecha: '2026-01-31', dieta: 'D', corrales: [{ c: 'L1', n: 10 }], forma: 'pct', valor: 100 }).lb, 200, 'regla 2: ración vieja con la receta vieja');
  cerca(C.racion({ fecha: '2026-02-01', dieta: 'D', corrales: [{ c: 'L1', n: 10 }], forma: 'pct', valor: 100 }).lb, 300, 'regla 2: desde su fecha vale la nueva');
  es(C.avisoDieta([{ pct: 60 }, { pct: 30 }]).length, 1, '6 dieta incompleta'); es(C.avisoDieta(DIETA.versiones[0].ings).length, 0, '6 dieta completa'); }

/* ---- Regla 10 y avisos de animales y facturas ---- */
{ const C = crearCalc({ listas: CORR, animales: [{ id: 'a1', numero: '101', ferrete: 'F', color: 'R', fechaEntrada: '2026-01-01', corral: 'L1' }],
    facturas: [{ id: 'g1', fecha: '2026-01-31', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 300 }, { id: 'g2', fecha: '2026-02-28', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 320 }] });
  es(C.avisoAnimal({ id: 'n', numero: '101', ferrete: 'F', color: 'R' }).length, 1, '6 animal repetido: mismo número, ferrete y color');
  es(C.avisoAnimal({ id: 'n', numero: '101', ferrete: 'F', color: 'N' }).length, 0, 'regla 10: mismo número con otro color es otro animal');
  es(C.avisoFactura({ id: 'n', fecha: '2026-03-31', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 700 }).some(s => /Monto raro/.test(s)), true, '6 monto raro: más del doble');
  es(C.avisoFactura({ id: 'n', fecha: '2026-03-31', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 100 }).some(s => /Monto raro/.test(s)), true, '6 monto raro: menos de la mitad');
  es(C.avisoFactura({ id: 'n', fecha: '2026-02-28', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 320 }).some(s => /repetida/.test(s)), true, '6 factura repetida');
  es(C.avisoFactura({ id: 'n', fecha: '2026-03-31', clase: 'general', tipoGasto: 'luz', proveedor: 'P', monto: 330 }).length, 0, '6 gasto normal'); }

/* ---- Ración escalera ---- */
{ const C = crearCalc({}); es(C.niveles(25, 65, 5), [25, 30, 35, 40, 45, 50, 55, 60, 65], '4.7 escalera del 25% al 65% de 5 en 5');
  const e = C.escalera(DIETA.versiones[0], 50, [40]); cerca(e.niveles[0].total, 550, '4.7 nivel 40% para 50 animales'); es(e.niveles[0].ings.map(i => i.acum), [330, 385, 440, 550], '4.7 báscula acumulada'); }

/* ---- Orden: nombres por abecedario y lo anotado por fecha ---- */
es(U.porNombre([{ nombre: 'Soya' }, { nombre: 'maíz' }, { nombre: 'Lote 10' }, { nombre: 'Lote 2' }, { nombre: 'Ácido' }, { nombre: 'Melaza' }]).map(x => x.nombre), ['Ácido', 'Lote 2', 'Lote 10', 'maíz', 'Melaza', 'Soya'], 'orden alfabético: sin tildes ni mayúsculas, y los números en su orden');
es(U.porFecha([{ id: 1, fecha: '2026-03-05' }, { id: 2, fecha: '2026-01-02' }, { id: 3, fecha: '2026-03-05' }, { id: 4, fecha: '2026-02-01' }]).map(x => x.id), [2, 4, 1, 3], 'orden por fecha: del más antiguo al más reciente, y lo del mismo día como se anotó');
{ const C = crearCalc({ listas: [L('b', 'corrales', 'Lote 2'), L('c', 'corrales', 'Lote 10'), L('a', 'corrales', 'Lote 1')], ingredientes: [{ id: 'x', nombre: 'Soya', activo: true }, { id: 'y', nombre: 'Maíz', activo: true }, { id: 'z', nombre: 'Afrecho', activo: false }] });
  es(C.corrales().map(x => x.nombre), ['Lote 1', 'Lote 2', 'Lote 10'], 'los corrales salen en orden'); es(C.activos('ingredientes').map(x => x.nombre), ['Maíz', 'Soya'], 'los ingredientes para escoger salen por abecedario'); }

/* ---- formato ---- */
es([U.B(1111.8), U.B(13000), U.lb(412.5), U.lb(550), U.fFecha('2026-03-11'), U.num('1,234.50'), U.num('14,5'), U.num('')], ['B/. 1,111.80', 'B/. 13,000.00', '412.5', '550', '11/03/2026', 1234.5, 14.5, null], 'formato de dinero, libras y fechas');
console.log('Cuentas: ' + n + ' revisiones pasaron. Los ejemplos de la sección 5 dan exactamente lo mismo.');
