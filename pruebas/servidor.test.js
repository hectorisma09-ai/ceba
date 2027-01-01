/* Pruebas de la parte de la hoja: claves, perfiles, historial, devolver y copias. */
const assert = require('assert');
const { crearGas } = require('./gas-falso');
const g = crearGas(); g.ctx.instalar();
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const L = c => g.llamar(c);

// sin clave nadie entra, y el error no dice qué perfiles existen
let r = L({ a: 'entrar', clave: '' }); ok(!r.ok && r.error === 'Clave incorrecta.', 'clave vacía no entra');
r = L({ a: 'entrar', clave: 'cualquiera' }); ok(!r.ok && !/due|boss|encarg|colab/i.test(r.error), 'no revela perfiles');
r = L({ a: 'sync', token: 'x'.repeat(40) }); ok(!r.ok && r.cod === 'sesion', 'sin sesión no hay datos');

// el dueño escribe su clave a mano en la hoja
g.escribirAMano('personas', 'perDueno', 'clave', 'toro2026');
r = L({ a: 'entrar', clave: 'toro2026' }); ok(r.ok && r.yo.perfil === 'd' && r.token.length > 40, 'dueño entra');
const D = r.token;
ok(r.datos.personas && r.datos.listas.filas.length === 20, 'listas de arranque: ' + r.datos.listas.filas.length);
ok(JSON.stringify(r.datos.personas).indexOf('toro2026') < 0, 'la clave nunca viaja a la página');
ok(r.datos.dietas.filas.length === 1 && r.datos.ingredientes.filas.length === 11, 'dieta R3 sembrada');

// crea las otras personas
r = L({ a: 'guardar', token: D, ops: [
  { t: 'personas', o: { id: 'perBoss', nombre: 'Papá', perfil: 'b', clave: 'boss11', activo: true } },
  { t: 'personas', o: { id: 'perEnc', nombre: 'Luis', perfil: 'e', clave: 'enc111', activo: true } },
  { t: 'personas', o: { id: 'perCol', nombre: 'Juan', perfil: 'c', clave: 'col111', activo: true } }] });
ok(r.ok, 'crear personas: ' + r.error);
r = L({ a: 'guardar', token: D, ops: [{ t: 'personas', o: { id: 'perX', nombre: 'Otro', perfil: 'c', clave: 'col111' } }] }); ok(!r.ok && /ya la usa/.test(r.error), 'clave repetida no');
r = L({ a: 'guardar', token: D, ops: [{ t: 'personas', o: { id: 'perX', nombre: 'Otro', perfil: 'c', clave: 'ab' } }] }); ok(!r.ok, 'clave corta no');
r = L({ a: 'guardar', token: D, ops: [{ t: 'personas', o: { id: 'perDueno', activo: false } }] }); ok(!r.ok && /al menos un due/.test(r.error), 'no se queda sin dueño');
const B = L({ a: 'entrar', clave: 'boss11' }).token, E = L({ a: 'entrar', clave: 'enc111' }).token, C = L({ a: 'entrar', clave: 'col111' }).token;
ok(B && E && C, 'entran los tres');

// datos con precios y venta
r = L({ a: 'guardar', token: D, ops: [
  { t: 'animales', o: { id: 'a1', numero: '101', fechaEntrada: '2026-01-05', corral: 'l01', pesoEntrada: 500, gastadoInicial: 40 } },
  { t: 'entradasPrecio', o: { id: 'e1', forma: 'lote', monto: 13000, gastos: 120 } },
  { t: 'preciosAnimal', o: { id: 'a1', precio: 650 } },
  { t: 'compradores', o: { id: 'c1', nombre: 'Matadero Uno', precioLb: 2.6, activo: true } },
  { t: 'ventas', o: { id: 's1', comprador: 'c1', lbCanal: 4730, precioLb: 2.6 } }] });
ok(r.ok, 'dueño guarda precios: ' + r.error);

// regla 6: al Encargado y al Colaborador NO se les manda nada de precios de ganado ni ventas
for (const [quien, tk] of [['encargado', E], ['colaborador', C]]) {
  r = L({ a: 'sync', token: tk, v: {} });
  const txt = JSON.stringify(r);
  ok(r.ok && !r.datos.ventas && !r.datos.entradasPrecio && !r.datos.preciosAnimal && !r.datos.compradores && !r.datos.personas, quien + ': pestañas con precios no viajan');
  ok(txt.indexOf('13000') < 0 && txt.indexOf('4730') < 0 && txt.indexOf('Matadero') < 0 && txt.indexOf('toro2026') < 0, quien + ': ni un dato de venta o compra');
  ok(r.datos.animales.cols.indexOf('por') < 0, quien + ': no ve quién hizo cada cambio');
  r = L({ a: 'guardar', token: tk, ops: [{ t: 'ventas', o: { id: 's9', lbCanal: 1 } }] }); ok(!r.ok, quien + ': no puede escribir ventas');
  r = L({ a: 'guardar', token: tk, ops: [{ t: 'preciosAnimal', o: { id: 'a1', precio: 1 } }] }); ok(!r.ok, quien + ': no puede poner precio');
  r = L({ a: 'guardar', token: tk, ops: [{ t: 'animales', id: 'a1', borrar: true }] }); ok(!r.ok && /Solo el due/.test(r.error), quien + ': no borra');
  r = L({ a: 'guardar', token: tk, ops: [{ t: 'dietas', o: { id: 'dieR3', nombre: 'X' } }] }); ok(!r.ok, quien + ': no cambia dietas');
  r = L({ a: 'historial', token: tk }); ok(!r.ok, quien + ': no ve historial');
  r = L({ a: 'copias', token: tk }); ok(!r.ok, quien + ': no ve copias');
  r = L({ a: 'guardar', token: tk, ops: [{ t: 'animales', o: { id: 'a1', notas: 'ok', gastadoInicial: 999 } }] });
  ok(r.ok, quien + ': sí corrige un animal');
}
r = L({ a: 'sync', token: D, v: {} });
const an = r.datos.animales, fila = an.filas.find(f => f[0] === 'a1');
ok(fila[an.cols.indexOf('gastadoInicial')] === 40 && fila[an.cols.indexOf('notas')] === 'ok', 'el "gastado hasta hoy" solo lo cambia el dueño');
// Boss: ve todo menos historial y claves; no anota
r = L({ a: 'sync', token: B, v: {} }); ok(r.datos.ventas && r.datos.entradasPrecio && !r.datos.personas, 'boss ve ventas y precios, no claves');
ok(!L({ a: 'guardar', token: B, ops: [{ t: 'raciones', o: { id: 'r1', fecha: '2026-01-06' } }] }).ok, 'boss no anota');
ok(!L({ a: 'historial', token: B }).ok, 'boss no ve historial');
// listas: encargado agrega y renombra, no quita; colaborador no
ok(L({ a: 'guardar', token: E, ops: [{ t: 'listas', o: { id: 'lx1', lista: 'razas', nombre: 'Angus', activo: true } }] }).ok, 'encargado agrega a listas');
ok(!L({ a: 'guardar', token: E, ops: [{ t: 'listas', o: { id: 'lx1', activo: false } }] }).ok, 'encargado no quita de listas');
ok(!L({ a: 'guardar', token: C, ops: [{ t: 'listas', o: { id: 'lx2', lista: 'razas', nombre: 'Z' } }] }).ok, 'colaborador no toca listas');
ok(!L({ a: 'guardar', token: C, origen: 'excel', ops: [{ t: 'animales', o: { id: 'a7', numero: '7' } }] }).ok, 'colaborador no sube Excel');
ok(!L({ a: 'guardar', token: E, ops: [{ t: 'inventario', o: { id: 'i1', tipo: 'inicial', ingrediente: 'ing01', libras: 100 } }] }).ok, 'inventario inicial solo dueño');
ok(L({ a: 'guardar', token: C, ops: [{ t: 'inventario', o: { id: 'i2', tipo: 'conteo', ingrediente: 'ing01', libras: 100, fecha: '2026-01-07' } }] }).ok, 'colaborador anota conteo');

// todo o nada: si una parte falla, no se guarda ninguna
r = L({ a: 'guardar', token: C, ops: [{ t: 'raciones', o: { id: 'r5', fecha: '2026-01-06' } }, { t: 'ventas', o: { id: 's5' } }] });
ok(!r.ok && !g.celdas('raciones').some(f => f[0] === 'r5'), 'guardado a medias no existe');

// sincronización barata: si nada cambió no se manda nada
r = L({ a: 'sync', token: E, v: {} }); const v = r.v;
r = L({ a: 'sync', token: E, v }); ok(Object.keys(r.datos).length === 0, 'sin cambios no manda datos');
L({ a: 'guardar', token: C, ops: [{ t: 'pesajes', o: { id: 'p1', fecha: '2026-02-01', animal: 'a1', peso: 612.5 } }] });
r = L({ a: 'sync', token: E, v }); ok(Object.keys(r.datos).join() === 'pesajes' && r.datos.pesajes.filas[0][r.datos.pesajes.cols.indexOf('peso')] === 612.5, 'solo llega lo que cambió, con decimales');

// historial: quién, antes y después; devolver
L({ a: 'guardar', token: C, ops: [{ t: 'pesajes', o: { id: 'p1', peso: 700 } }], nota: 'Guardado con aviso: peso raro' });
r = L({ a: 'historial', token: D, cuantos: 5 });
let h = r.filas[0];
ok(h.persona === 'Juan' && h.accion === 'cambiar' && h.antes.peso === 612.5 && h.despues.peso === 700 && /peso raro/.test(h.nota), 'historial con antes y después');
ok(JSON.stringify(L({ a: 'historial', token: D, cuantos: 500 })).indexOf('col111') < 0, 'las claves no quedan en el historial');
r = L({ a: 'devolver', token: D, id: h.id }); ok(r.ok, 'devolver: ' + r.error);
ok(r.datos.pesajes.filas[0][r.datos.pesajes.cols.indexOf('peso')] === 612.5, 'devolver un cambio');
ok(!L({ a: 'devolver', token: D, id: h.id }).ok, 'no se devuelve dos veces');
// borrar no desaparece y se puede devolver
r = L({ a: 'guardar', token: D, ops: [{ t: 'pesajes', id: 'p1', borrar: true }] }); ok(r.ok && r.datos.pesajes.filas.length === 0, 'borrado no se manda');
ok(g.celdas('pesajes').some(f => f[0] === 'p1'), 'lo borrado sigue en la hoja');
h = L({ a: 'historial', token: D, cuantos: 1 }).filas[0];
r = L({ a: 'devolver', token: D, id: h.id }); ok(r.datos.pesajes.filas.length === 1, 'devolver un borrado');
// reintento del mismo guardado no duplica
const antesN = g.celdas('pesajes').length;
L({ a: 'guardar', token: C, ops: [{ t: 'pesajes', o: { id: 'p2', fecha: '2026-02-01', peso: 1 } }] }); L({ a: 'guardar', token: C, ops: [{ t: 'pesajes', o: { id: 'p2', fecha: '2026-02-01', peso: 1 } }] });
ok(g.celdas('pesajes').length === antesN + 1, 'reintentar no duplica');
// orden: lo subido queda en el orden en que llegó
L({ a: 'guardar', token: E, origen: 'excel', grupo: 'g1', ops: ['z9', 'b2', 'm5'].map(x => ({ t: 'animales', o: { id: 'x' + x, numero: x } })) });
r = L({ a: 'sync', token: E, v: {} }); ok(r.datos.animales.filas.map(f => f[1]).slice(-3).join() === 'z9,b2,m5', 'respeta el orden');
r = L({ a: 'devolver', token: D, grupo: 'g1' }); ok(r.ok && r.datos.animales.filas.length === 1, 'devolver toda una subida');
// cambiar la clave saca a la persona
L({ a: 'guardar', token: D, ops: [{ t: 'personas', o: { id: 'perCol', activo: false } }] });
ok(L({ a: 'sync', token: C, v: {} }).cod === 'sesion' && !L({ a: 'entrar', clave: 'col111' }).ok, 'persona desactivada ya no entra');
// texto raro no se vuelve fórmula
L({ a: 'guardar', token: E, ops: [{ t: 'animales', o: { id: 'a1', notas: '=IMPORTXML("x")' } }] });
r = L({ a: 'sync', token: E, v: {} }); ok(r.datos.animales.filas[0][r.datos.animales.cols.indexOf('notas')] === '=IMPORTXML("x")', 'texto con = se guarda como texto');
// copias
r = L({ a: 'copiaAhora', token: D }); ok(r.ok && r.copias.length === 1 && r.automatica, 'copia a mano y copia diaria activa');
for (let i = 0; i < 35; i++) g.ctx.copiaDiaria();
ok(L({ a: 'copias', token: D }).copias.length === 30 && g.copias.filter(x => !x.basura).length === 30, 'se guardan las últimas 30');
// rapidez: guardar no vuelve a leer lo que ya leyó, ni lee el historial completo
{ const filasH = () => g.celdas('historial').filter(x => x && x[0]).length;
  let s0 = L({ a: 'sync', token: D, v: {} }); const hAntes = filasH(), cero = () => Object.keys(g.cuenta).forEach(k => g.cuenta[k] = 0);
  cero(); r = L({ a: 'guardar', token: D, v: s0.v, ops: [{ t: 'listas', o: { id: 'rapA', lista: 'razas', nombre: 'Rápida A', activo: true } }] });
  ok(r.ok && g.cuenta.lecturas <= 2 && g.cuenta.escrituras === 2, 'guardar toca la hoja lo mínimo: ' + g.cuenta.lecturas + ' lecturas y ' + g.cuenta.escrituras + ' escrituras');
  ok(Object.keys(r.datos).join() === 'listas' && r.datos.listas.filas.some(f => f.indexOf('Rápida A') >= 0) && r.v.listas === s0.v.listas + 1, 'la respuesta de guardar trae lo recién guardado');
  ok(filasH() === hAntes + 1 && g.celdas('historial')[filasH() - 1].join('|').indexOf('rapA') > 0, 'el historial se agrega al final, sin huecos');
  const leidasH = g.cuenta.celdasLeidas; cero(); r = L({ a: 'guardar', token: D, v: r.v, ops: [{ t: 'listas', o: { id: 'rapB', lista: 'razas', nombre: 'Rápida B', activo: true } }] });
  ok(r.ok && filasH() === hAntes + 2, 'el segundo cambio también queda en el historial');
  cero(); const s1 = L({ a: 'sync', token: D, v: r.v }); ok(s1.ok && !Object.keys(s1.datos).length && g.cuenta.lecturas === 0, 'si nada cambió, no se lee ninguna pestaña');
  cero(); const s2 = L({ a: 'sync', token: D, v: {} }); ok(s2.ok && g.cuenta.lecturas <= Object.keys(s2.datos).length, 'abrir de cero lee cada pestaña una sola vez (' + g.cuenta.lecturas + ' lecturas)');
  ok(JSON.stringify(s2.datos.listas) === JSON.stringify(r.datos.listas), 'lo que respondió al guardar es igual a lo que hay en la hoja');
  // si alguien borra un título a mano, al rato el código lo vuelve a poner
  const hl = g.hojas.find(x => x.nombre === 'listas'), col = hl.celdas[0].indexOf('activo'); hl.celdas[0][col] = '';
  ok(L({ a: 'sync', token: D, v: {} }).ok && hl.celdas[0].indexOf('activo') >= 0, 'un título borrado a mano se repone en la siguiente llamada');
  L({ a: 'guardar', token: D, ops: [{ t: 'listas', borrar: true, id: 'rapA' }, { t: 'listas', borrar: true, id: 'rapB' }] }); }

// muchos intentos fallidos se frenan
for (let i = 0; i < 14; i++) L({ a: 'entrar', clave: 'mala' + i });
ok(/Demasiados/.test(L({ a: 'entrar', clave: 'toro2026' }).error), 'freno a los intentos');
console.log('Servidor: ' + n + ' revisiones pasaron.');
