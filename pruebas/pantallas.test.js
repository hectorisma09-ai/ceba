/* Prueba de punta a punta, en tamaño de celular: se usa el programa como lo usaría cada perfil.
   Correr:  node pruebas/pantallas.test.js   (las hojas y reportes que salen quedan en pruebas/salidas/) */
const assert = require('assert'), fs = require('fs'), path = require('path');
const U = require('../js/util.js');
const XLSX = require('../vendor/xlsx.full.min.js');
const { montar } = require('./ayuda-pantalla');
const SAL = path.join(__dirname, 'salidas'); fs.mkdirSync(SAL, { recursive: true });
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const hoy = U.hoy(), D0 = U.sumaDias(hoy, -30);
const SECRETAS = ['ventas', 'entradasPrecio', 'preciosAnimal', 'compradores', 'personas'];

let M, PAG;
(async () => {
  M = await montar(8393);
  /* ---------- la entrada no dice qué perfiles hay ---------- */
  const E0 = await M.abrir('');
  let t = await E0.texto(); ok(!/due[ñn]o|boss|encargado|colaborador/i.test(t), 'la entrada no muestra perfiles');
  ok(await E0.p.locator('#entrada img.logo').count() === 2, 'los dos logos en la entrada');
  const img = await E0.p.$$eval('#entrada img.logo', l => l.map(i => ({ src: i.getAttribute('src'), w: i.clientWidth, h: i.clientHeight, nw: i.naturalWidth, nh: i.naturalHeight, x: i.getBoundingClientRect().x, fondo: getComputedStyle(document.getElementById('entrada')).backgroundColor })));
  ok(img[0].src === 'iconos/hierro-claro.png' && img[1].src === 'IMG_3465.png' && img[0].x < img[1].x, 'hierro a la izquierda y toro a la derecha');
  ok(img.every(i => i.nw > 0 && Math.abs(i.w / i.h - i.nw / i.nh) < 0.01), 'logos sin estirar');
  ok(/gradient/.test(await E0.p.evaluate(() => getComputedStyle(document.querySelector('#entrada .marca')).backgroundImage)), 'la entrada lleva el encabezado verde con los logos');
  ok(await E0.p.locator('#entrada button.tema').count() === 1, 'la entrada tiene el botón de sol/luna');
  await E0.p.fill('#entrada input', 'no-es'); await E0.p.click('#entrada .btn'); await E0.p.waitForFunction(() => document.querySelector('#entrada .error').textContent.length > 0);
  t = await E0.texto(); ok(/Clave incorrecta/.test(t) && !/due[ñn]o|boss|encargado|colaborador/i.test(t), 'clave mala: no revela nada');
  await E0.ctx.close();

  /* ---------- DUEÑO ---------- */
  const A = await M.abrir('toro2026'), p = A.p; PAG = p;
  ok((await p.locator('#cabecera img.logo').count()) === 2 && /CONTROL DE CEBA/i.test(await p.locator('#cabecera h1').innerText()), 'encabezado con los dos logos y el nombre');
  ok(/gradient/.test(await p.evaluate(() => getComputedStyle(document.querySelector('#cabecera')).backgroundImage)), 'encabezado verde con degradado');

  /* ---------- diseño: dos temas, letras, barra de abajo ---------- */
  const tema = () => p.evaluate(() => document.documentElement.getAttribute('data-tema')), fondo = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(await tema() === 'claro' && await fondo() === 'rgb(244, 245, 243)', 'sin escoger, sigue al aparato: modo claro con fondo #F4F5F3');
  await p.click('#cabecera button.tema');
  ok(await tema() === 'oscuro' && await fondo() === 'rgb(14, 21, 18)', 'el botón de sol/luna pasa a modo oscuro, fondo #0E1512');
  ok(await p.evaluate(() => localStorage.getItem('ceba_tema')) === 'oscuro', 'la preferencia de tema queda guardada');
  ok(/gradient/.test(await p.evaluate(() => getComputedStyle(document.querySelector('#cabecera')).backgroundImage)), 'encabezado verde también en modo oscuro');
  await p.reload(); await p.waitForSelector('body.dentro #vista h2'); ok(await tema() === 'oscuro', 'al volver a abrir sigue en el tema escogido');
  await p.click('#cabecera button.tema'); ok(await tema() === 'claro', 'y se puede volver a modo claro');
  await p.evaluate(() => document.fonts.ready);
  ok(await p.evaluate(() => document.fonts.check('700 28px Fraunces') && document.fonts.check('400 16px Inter')), 'letras Fraunces e Inter cargadas');
  ok(/Fraunces/.test(await p.evaluate(() => getComputedStyle(document.querySelector('#vista h2')).fontFamily)) && /Inter/.test(await p.evaluate(() => getComputedStyle(document.body).fontFamily)), 'títulos en Fraunces y texto en Inter');
  ok(await p.locator('#barra').isVisible() && !(await p.locator('#menu').isVisible()) && await p.locator('#barra button').count() === 5, 'celular: barra de abajo con 4 partes y Más');
  ok(await p.locator('#vista .kpi.hero').count() === 2, 'inicio: los dos indicadores grandes arriba');
  ok(await p.locator('#vista svg.ico').count() > 0 && !/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(await A.texto()), 'iconos de línea, sin emojis');
  {
    const cO = await M.nav.newContext({ viewport: { width: 390, height: 800 }, colorScheme: 'dark' }), pO = await cO.newPage();
    await pO.goto(M.s.url); await pO.waitForSelector('#entrada input');
    ok(await pO.evaluate(() => document.documentElement.getAttribute('data-tema')) === 'oscuro', 'aparato en modo oscuro: el programa abre oscuro solo');
    await cO.close();
    const cA = await M.nav.newContext({ viewport: { width: 1100, height: 800 } }), pA = await cA.newPage();
    await pA.goto(M.s.url); await pA.fill('#entrada input', 'toro2026'); await pA.click('#entrada .btn'); await pA.waitForSelector('body.dentro #vista h2');
    ok(await pA.locator('#menu').isVisible() && !(await pA.locator('#barra').isVisible()), 'pantalla ancha: menú arriba, sin barra de abajo');
    await cA.close();
  }

  // claves de los demás
  await A.ir('mas'); await A.tab('Claves');
  for (const [nom, perfil, clave] of [['Papá', 'Boss', 'boss2026'], ['Encargado Uno', 'Encargado', 'enc2026'], ['Peón Uno', 'Colaborador', 'col2026']]) {
    await A.boton('+ Agregar persona'); await A.pon('Nombre', nom); await A.chip('Perfil', perfil); await A.pon('Clave', clave); await A.pie('Guardar'); await A.guardado();
  }
  ok((await A.db('personas')).length === 4 && (await A.db('personas')).every(x => x.clave === '' || x.clave === '••••'), 'las claves no llegan a la página');

  // productos, paquete y dieta
  await A.ir('sanitario'); await A.tab('Productos'); await A.boton('+ Nuevo producto');
  await A.pon('Nombre', 'Vacuna X'); await A.pon('Dosis que trae', '50'); await A.pon('Precio del frasco', '100'); await A.pie('Guardar'); await A.guardado();
  await A.tab('Paquetes'); await p.locator('.dieta', { hasText: 'Vacunación de entrada' }).locator('button', { hasText: 'Cambiar' }).click();
  await A.enModal('+ Agregar producto'); await A.modal().locator('.fila-ed select').selectOption({ label: 'Vacuna X' }); await A.pie('Guardar'); await A.guardado();
  ok(/B\/\. 2\.00 por animal/.test(await p.locator('.dieta', { hasText: 'Vacunación de entrada' }).innerText()), 'paquete: B/. 2.00 por animal');

  await A.ir('dietas'); ok(/R3/.test(await A.texto()), 'la dieta R3 viene cargada'); await A.boton('+ Nueva dieta');
  await A.pon('Nombre de la dieta', 'D1'); await A.pon('Libras por animal', '27.5');
  await A.modal().locator('.fila-ed select').nth(0).selectOption({ label: 'Maíz Molido' }); await A.modal().locator('.fila-ed input').nth(0).fill('60');
  await A.enModal('+ Agregar ingrediente'); await A.modal().locator('.fila-ed select').nth(1).selectOption({ label: 'Melaza' }); await A.modal().locator('.fila-ed input').nth(1).fill('30');
  ok(/suman 90%/.test(await A.modal().innerText()), 'dieta: avisa cuánto suma'); await A.pie('Guardar');
  ok(/Dieta incompleta/.test(await A.modal().innerText()), 'aviso de dieta incompleta'); await A.pie('Corregir');
  await A.modal().locator('.fila-ed input').nth(1).fill('40'); await A.pie('Guardar'); await A.guardado();

  // facturas de ingredientes
  await A.ir('facturas');
  for (const [ing, cant, precio] of [['Maíz Molido', '100', '14'], ['Melaza', '50', '10']]) {
    await A.boton('+ Anotar factura o gasto'); await A.pon('Fecha', D0); await A.pon('Ingrediente', ing); await A.pon('Cantidad', cant); await A.pon('Precio', precio);
    ok((await A.modal().locator('.campo', { hasText: 'Monto total' }).locator('input').inputValue()) === String(+cant * +precio), 'factura: saca el monto'); await A.pie('Guardar'); await A.guardado();
  }
  await A.ir('dietas'); ok(/B\/\. 0\.124 la libra/.test(await p.locator('.dieta', { hasText: 'D1' }).innerText()), 'dieta D1 a B/. 0.124 la libra');

  // entrada de dos animales con precio por lote
  await A.ir('entradas'); await A.boton('+ Anotar una entrada'); await A.pon('Fecha', D0); await A.pon('Origen', 'Subasta'); await A.pon('Corral al que entran', 'Lote 1');
  await A.enModal('+ Agregar animal'); await A.pon('Número', '101'); await A.pon('Color', 'Blanco'); await A.pon('Raza', 'Brahman'); await A.pon('Ferrete', 'DID'); await A.chip('Sexo', 'Macho'); await A.pon('Peso de entrada', '650'); await A.pie('Agregar y seguir');
  await A.pon('Número', '102'); await A.pon('Color', 'Rojo'); await A.pon('Peso de entrada', '600'); await A.pie('Agregar');
  await A.chip('Forma de poner el precio', 'Total del lote'); await A.pon('Monto de todo el lote', '1300'); await A.pon('Gastos de la compra', '24');
  ok(/B\/\. 662\.00/.test(await A.modal().innerText()), 'entrada: a cada animal le tocan B/. 662.00'); await A.pie('Guardar'); await A.guardado();
  ok((await A.db('animales')).length === 2 && await p.evaluate(() => App.C.precioEntrada(Api.DB.animales[0].id)) === 662, 'dos animales a 662');
  // repetido
  await A.boton('+ Anotar una entrada'); await A.pon('Corral al que entran', 'Lote 1'); await A.enModal('+ Agregar animal'); await A.pon('Número', '101'); await A.pon('Color', 'Blanco'); await A.pon('Ferrete', 'DID'); await A.pie('Agregar'); await A.pie('Guardar');
  ok(/Animal repetido/.test(await A.modal().innerText()), 'aviso de animal repetido'); await A.pie('Corregir'); await A.pie('Cancelar');

  // ración
  await A.ir('racion'); await A.boton('+ Anotar ración'); await A.pon('Fecha', D0); await A.chip('Turno', 'Mañana'); await A.pon('Dieta', 'D1'); await A.chip('Corrales', 'Lote 1'); await A.pon('Porcentaje de la ración completa', '50');
  t = await A.modal().innerText(); ok(/Ración completa\s*55 lb/.test(t) && /Se dan\s*27\.5 lb/.test(t) && /Costo\s*B\/\. 3\.41/.test(t), 'ración: 55 lb completa, 27.5 lb, B/. 3.41');
  await A.pie('Guardar'); await A.guardado();
  await A.boton('+ Anotar ración'); await A.pon('Fecha', D0); await A.chip('Turno', 'Mañana'); await A.pon('Dieta', 'D1'); await A.chip('Corrales', 'Lote 1'); await A.chip('Cómo la quiere anotar', 'Por libras'); await A.pon('Libras de mezcla', '13.75'); await A.pie('Guardar');
  ok(/Ración repetida/.test(await A.modal().innerText()), 'aviso de ración repetida'); await A.pie('Guardar así'); await A.guardado();
  ok((await A.db('raciones')).length === 2 && (await A.db('raciones'))[1].valor === 13.75, 'la ración guarda libras con decimales');

  // pesaje en la manga
  await A.ir('pesajes'); await A.boton('Pesar en la manga'); await A.pon('Corral que se está pesando', 'Lote 1');
  const num = A.modal().locator('input[placeholder="Número"]'), peso = A.modal().locator('input[placeholder="Peso lb"]');
  await num.fill('101'); ok(/#101/.test(await A.modal().locator('.manga-animal').innerText()), 'manga: reconoce el animal'); await peso.fill('740'); await A.enModal('Guardar peso');
  await p.waitForSelector('.manga-lista .est.ok');
  await num.fill('102'); await peso.fill('900'); await A.enModal('Guardar peso'); ok(/Peso raro/.test(await A.modal().innerText()), 'aviso de peso raro'); await A.pie('Guardar así');
  await num.fill('999'); await peso.fill('500'); await A.enModal('Guardar peso'); ok(/no está en el programa/.test(await A.modal().innerText()), 'manga: número que no está, pregunta'); await A.enModal('por revisar');
  await p.waitForFunction(() => document.querySelectorAll('.manga-lista .est.ok').length === 3); await A.pie('Terminar');
  ok((await A.db('pesajes')).length === 3 && (await A.db('pesajes'))[2].revisar === true && (await A.db('pesajes'))[2].animal === '', 'tres pesos: uno por revisar, sin mezclar animales');
  await A.ir('inicio'); t = await A.texto(); ok(/Pesaje por revisar: número 999/.test(t), 'inicio avisa el pesaje por revisar'); ok(/6\.50/.test(t), 'inicio: libras por día del corral');

  // movimientos
  await A.ir('movimientos'); await A.boton('Cambio de corral'); await A.pon('Corral de donde salen', 'Lote 1'); await A.pon('Corral a donde van', 'Lote 2'); await A.modal().locator('.marca-an', { hasText: '#102' }).click(); await A.pie('Guardar'); await A.guardado();
  await A.boton('Conteo de corral'); await A.pon('Corral', 'Lote 1'); await A.pon('Animales contados', '2'); ok(/Sobra 1/.test(await A.modal().innerText()), 'conteo: sobra 1'); await A.pie('Guardar'); await A.guardado();
  await A.ir('sanitario'); await A.boton('Aplicar un paquete'); await A.pon('Paquete', 'Vacunación de entrada'); await A.pon('Corral', 'Lote 1');
  ok(/× 1 animales = \s*B\/\. 2\.00/.test(await A.modal().innerText()), 'paquete aplicado: 1 animal, B/. 2.00'); await A.pie('Guardar'); await A.guardado();
  await A.boton('Tratamiento suelto'); await A.pon('Animal', '#101 · Blanco · Brahman · DID'); await A.pon('Producto', 'Vacuna X'); await A.pon('Motivo', 'Cojera'); await A.pie('Guardar'); await A.guardado();
  await A.ir('facturas'); await A.boton('+ Anotar factura o gasto'); await A.chip('Qué es', 'Gasto general'); await A.pon('Tipo de gasto', 'Diésel'); await A.pon('Monto total', '62'); await A.pie('Guardar'); await A.guardado();
  await A.ir('movimientos'); await A.boton('Muerte'); await A.pon('Animal', '#102 · Rojo · Brahman · DID'); await A.pie('Guardar'); await A.guardado();
  await A.tab('Muertes'); ok(/B\/\. 662\.00/.test(await A.texto()), 'muerte: pérdida de B/. 662.00 para el dueño');
  await A.ir('inventario'); await A.boton('Anotar conteo real'); await A.pon('Ingrediente', 'Melaza'); await A.pon('Libras que hay', '4900'); ok(/Faltan/.test(await A.modal().innerText()), 'conteo real: dice lo que falta'); await A.pie('Guardar'); await A.guardado();

  // salida y venta
  await A.ir('salidas'); await A.boton('+ Anotar salida'); await A.modal().locator('.marca-an', { hasText: '#101' }).click(); await A.modal().locator('input[placeholder="Peso lb"]').fill('740'); await A.pie('Guardar'); await A.guardado();
  await p.waitForSelector('.modal h2:has-text("Datos de la venta")');
  await A.modal().locator('.campo', { hasText: 'Comprador' }).locator('select').selectOption('__nuevo__'); await A.pon('Nombre del comprador', 'Matadero A'); await A.pon('Precio normal', '2.6'); await A.pie('Guardar'); await A.guardado();
  await A.pon('Peso en matadero', '720'); await A.pon('Total de libras en canal', '400'); await A.pon('Precio por libra en canal', '2.6'); await A.pon('Guías', '5'); await A.pon('Transporte', '20');
  t = await A.modal().innerText(); ok(/Venta\s*B\/\. 1,040\.00/.test(t) && /Rendimiento\s*54\.1%/.test(t), 'venta: B/. 1,040.00 y rendimiento 54.1%'); await A.pie('Guardar'); await A.guardado();
  const emb = await p.evaluate(() => { const e = App.C.embarques()[0]; return { g: e.ganancia, gastado: e.gastado, c: e.completa }; });
  ok(emb.c && Math.abs(emb.g - (1040 - 25 - emb.gastado)) < 1e-9, 'ganancia = venta − guías y transporte − lo gastado');
  // cada balboa una sola vez: lo gastado en el vendido + nada perdido = todo lo cargado
  const cuadra = await p.evaluate(() => { const c = App.C, ids = Api.DB.animales.map(a => a.id); const total = ids.reduce((s, id) => s + c.gastado(id).total, 0) + c.cargos().sin.reduce((s, x) => s + x.m, 0); const fact = Api.DB.facturas.filter(f => f.clase === 'general' || f.clase === 'tratamiento').reduce((s, f) => s + f.monto, 0); const com = c.racionesCalc().reduce((s, o) => s + o.x.costo, 0); const paq = Api.DB.aplicaciones.reduce((s, a) => s + c.aplicacion(a).total, 0); return [total, fact + com + paq]; });
  ok(Math.abs(cuadra[0] - cuadra[1]) < 1e-9, 'cada balboa se cuenta una sola vez, y lo que no se pudo repartir queda en los avisos (' + cuadra.join(' = ') + ')');
  await A.pie('Cerrar'); await A.ir('inicio'); ok(/Último embarque/i.test(await A.texto()) && /Ganancia total/i.test(await A.texto()), 'inicio del dueño: último embarque');

  // reportes: todos se arman, y salen en PDF y Excel
  await A.ir('reportes'); const reps = await p.$$eval('.campo select', s => Array.from(s[0].options).map(o => o.value)); ok(reps.length === 9, 'el dueño tiene los 9 reportes');
  async function baja(accion, nombre) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), accion()]); const f = path.join(SAL, nombre || d.suggestedFilename()); await d.saveAs(f); return f; }
  for (const r of reps) { await p.locator('.campo select').first().selectOption(r); await p.waitForTimeout(250); ok(!/No se pudo armar/.test(await A.texto()), 'reporte ' + r + ' se arma'); ok(await A.desborde() <= 0, 'reporte ' + r + ' no se sale de la pantalla');
    const f = await baja(() => A.boton('Sacar en PDF'), 'reporte-' + r + '.pdf'); ok(fs.statSync(f).size > 20000 && fs.readFileSync(f).slice(0, 5).toString() === '%PDF-', 'PDF de ' + r);
    const x = await baja(() => A.boton('Sacar en Excel'), 'reporte-' + r + '.xlsx'); ok(XLSX.read(fs.readFileSync(x)).SheetNames.length >= 1, 'Excel de ' + r); }
  // hojas para imprimir
  await A.ir('dietas'); await p.locator('.dieta', { hasText: 'R3' }).locator('button', { hasText: 'Ración escalera' }).click(); await A.pon('Animales', '40').catch(async () => { await p.locator('.campo', { hasText: 'Animales' }).locator('input').fill('40'); });
  await p.waitForSelector('.mz'); ok(await p.locator('.mz').count() === 9, 'escalera de 25 a 65 de 5 en 5: nueve mezclas'); ok(/1,100 lb/.test(await p.locator('.hoja-cab').innerText()), 'escalera: 40 animales × 27.5 = 1,100 lb');
  ok(/231\.0/.test(await p.locator('.mz').nth(5).innerText()), 'escalera 50%: 231.0 lb de maíz'); ok(await A.desborde() <= 0, 'la escalera no se sale de la pantalla');
  await baja(() => A.boton('Imprimir escalera'), 'hoja-escalera.pdf');
  await A.boton('Hoja de mezcla'); ok(/Báscula acumulada/i.test(await A.modal().innerText()), 'hoja de mezcla con báscula acumulada'); await baja(() => A.pie('Imprimir (PDF)'), 'hoja-mezcla.pdf'); await A.pie('Cerrar');
  await A.ir('pesajes'); await A.boton('Hoja en blanco'); await A.pon('Corral', 'Lote 1'); await baja(() => A.pie('Imprimir (PDF)'), 'hoja-pesaje.pdf');
  await A.ir('racion'); await baja(() => A.boton('Hoja en blanco para anotar'), 'hoja-raciones.pdf');

  // subir desde Excel
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fecha', 'Número', 'Peso', 'Tipo', 'Corral'], [U.fFecha(U.sumaDias(hoy, -10)), '101', 700, 'intermedio', ''], [U.fFecha(U.sumaDias(hoy, -10)), '555', 610, '', ''], ['fecha mala', '101', 700, '', '']]), 'Datos');
  const xl = path.join(SAL, 'subir-pesajes.xlsx'); fs.writeFileSync(xl, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  await A.ir('excel'); await A.tab('Pesajes'); await p.setInputFiles('input[type=file]', xl); await p.waitForSelector('#vista table');
  t = await A.texto(); ok(/No cuadra/i.test(t) && /por revisar/i.test(t) && /La fecha no se entiende/.test(t), 'Excel: marca lo que no cuadra antes de subir');
  const antes = (await A.db('pesajes')).length; await A.boton('Subir los 2 renglones'); await A.pie('Subir'); await A.guardado(); await A.pie('Entendido');
  const ps = await A.db('pesajes'); ok(ps.length === antes + 2 && ps[antes].numero === '101' && ps[antes + 1].numero === '555', 'Excel: sube lo bueno y respeta el orden');

  // historial y devolver
  await A.ir('mas'); await A.tab('Historial'); await p.waitForSelector('#vista .caja.plana');
  t = await A.texto(); ok(/Subida de Excel/i.test(t) && /Guardado con aviso/.test(t) && /Héctor \(Dueño\)/.test(t), 'historial: quién, qué, avisos y subidas');
  await A.boton('Devolver toda la subida'); await A.pie('Devolver'); await p.waitForFunction(n => (window.Api.DB.pesajes || []).length === n, antes, { timeout: 10000 });
  ok((await A.db('pesajes')).length === antes, 'devolver la subida completa');
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove()));
  // ajustes: nombre del programa
  await A.tab('Ajustes'); await p.locator('.campo', { hasText: 'Nombre del programa' }).locator('input').fill('Ceba I9'); await Promise.all([p.waitForNavigation(), A.boton('Guardar ajustes')]);
  await p.waitForSelector('#cabecera h1'); ok(/CEBA I9/i.test(await p.locator('#cabecera h1').innerText()), 'el dueño cambia el nombre del programa');
  await A.ir('mas'); await A.tab('Copias'); await p.waitForSelector('#vista .aviso'); await A.boton('Hacer una copia ahora'); await p.waitForSelector('#vista table'); ok(/está activa/.test(await A.texto()), 'copias: diaria activa y copia a mano');
  // facturas en sacos, galones y kilos: el programa lo pasa todo a libras
  await A.ir('facturas'); await A.boton('+ Anotar factura o gasto'); await A.pon('Ingrediente', 'Soya'); await A.chip('Se compró por', 'Sacos o paquetes');
  ok(await A.modal().locator('.campo', { hasText: 'Cada saco trae' }).isVisible() && await A.modal().locator('.campo', { hasText: 'Eso es en' }).isVisible(), 'factura por sacos: pregunta cuánto trae cada saco');
  await A.pon('Cantidad', '40'); await A.pon('Precio', '16'); await A.pie('Guardar'); ok(/Falta llenar/.test(await p.locator('.toast').last().innerText()), 'factura por sacos: no deja guardar sin el tamaño del saco');
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove()));
  await A.pon('Cada saco trae', '25'); t = await A.modal().innerText();
  ok(/Cada saco son\s*55\.12 lb/.test(t) && /Entran al inventario\s*2,?204\.62 lb/.test(t) && /por quintal\s*B\/\. 29\.03/.test(t), 'factura por sacos: saca las libras y el precio por quintal');
  ok((await A.modal().locator('.campo', { hasText: 'Monto total' }).locator('input').inputValue()) === '640', 'factura por sacos: saca el monto'); await A.pie('Guardar'); await A.guardado();
  const facs = await A.db('facturas'); ok(facs[facs.length - 1].unidad === 'saco:25kg' && facs[facs.length - 1].cantidad === 40, 'factura por sacos: queda guardada con su tamaño'); ok(/Soya · 40 sacos de 25 kg a B\/\. 16\.00/.test(await A.texto()), 'factura por sacos: se lee en la lista');
  ok(Math.abs(await p.evaluate(() => { const i = Api.DB.ingredientes.find(x => x.nombre === 'Soya').id; return App.C.precioIng(i, U.hoy()); }) - 16 / 55.1155) < 1e-6, 'factura por sacos: el precio por libra sale bien');
  await A.boton('+ Anotar factura o gasto'); await A.pon('Ingrediente', 'Soya'); await A.chip('Se compró por', 'Sacos o paquetes');
  ok((await A.modal().locator('.campo', { hasText: 'Cada saco trae' }).locator('input').inputValue()) === '25', 'factura por sacos: recuerda el tamaño de la última compra');
  await A.chip('Se compró por', 'Galones'); ok(await A.modal().locator('.campo', { hasText: 'Cada galón pesa' }).isVisible() && !(await A.modal().locator('.campo', { hasText: 'Eso es en' }).isVisible()), 'factura por galones: pregunta cuánto pesa el galón');
  ok((await A.modal().locator('.campo', { hasText: 'Cada galón pesa' }).locator('input').inputValue()) === '', 'factura por galones: no arrastra el tamaño del saco');
  await A.pon('Cada galón pesa', '11.7'); await A.pon('Cantidad', '55'); await A.pon('Precio', '2.34'); t = await A.modal().innerText(); ok(/Cada galón son\s*11\.7 lb/.test(t) && /Precio por libra\s*B\/\. 0\.200/.test(t) && /Entran al inventario\s*643\.5 lb/.test(t), 'factura por galones: saca las libras y el precio');
  await A.chip('Se compró por', 'Kilos'); ok(!(await A.modal().locator('.campo', { hasText: 'Cada galón pesa' }).isVisible()) && /Cada kilo son\s*2\.2 lb/.test(await A.modal().innerText()), 'factura por kilos: no pide tamaño y pasa a libras');
  await A.pie('Cancelar');
  // orden: lo anotado va por fecha, de lo más antiguo a lo más reciente, y se puede voltear
  await A.ir('facturas'); const fechasFac = () => p.$$eval('#vista table tbody tr td:first-child', c => c.map(x => x.textContent.trim().split('/').reverse().join('-')));
  let ff = await fechasFac(); ok(ff.length > 2 && ff.every((x, i) => !i || ff[i - 1] <= x), 'facturas: de la más antigua a la más reciente'); ok(/Orden: más antiguo primero/.test(await A.texto()), 'facturas: dice en qué orden están');
  await p.locator('#vista .orden button').click(); await p.waitForTimeout(150); ff = await fechasFac(); ok(ff.every((x, i) => !i || ff[i - 1] >= x) && /Orden: más reciente primero/.test(await A.texto()), 'facturas: el botón de orden las voltea');
  await A.ir('racion'); await p.waitForTimeout(100); ok(/Orden: más reciente primero/.test(await A.texto()), 'el orden escogido vale para las demás listas');
  await p.locator('#vista .orden button').click(); await p.waitForTimeout(150); ok(/Orden: más antiguo primero/.test(await A.texto()), 'el orden se puede devolver');
  await A.ir('listas'); const nomIng = await p.$$eval('#vista .caja', cs => { const c = cs.find(x => /Ingredientes/.test(x.querySelector('h3').textContent)); return [...c.querySelectorAll('tbody tr td:first-child')].map(x => x.textContent.trim()); });
  ok(nomIng.length > 3 && nomIng.every((x, i) => !i || nomIng[i - 1].localeCompare(x, 'es', { sensitivity: 'base', numeric: true }) <= 0), 'listas: los ingredientes van por abecedario');
  // abre de una vez con la copia del aparato y trae lo nuevo por detrás
  M.s.estado.lento = 3000; const t0 = Date.now(); await p.reload(); await p.waitForSelector('body.dentro #vista h2'); const abrio = Date.now() - t0;
  ok(abrio < 2500 && /Actualizando/.test(await p.locator('#senal').innerText()) && (await A.db('animales')).length > 0, 'abre de una vez con la copia del aparato (' + abrio + ' ms) y arriba dice "Actualizando…"');
  await p.waitForFunction(() => /Al día/.test(document.querySelector('#senal').textContent), null, { timeout: 10000 }); M.s.estado.lento = 0;
  // dos cambios seguidos: se ven de una vez y llegan a la hoja en el mismo orden
  M.s.estado.lento = 400; const lst0 = M.s.gas.celdas('listas').length;
  await p.evaluate(() => { App.guardar([{ t: 'listas', o: { id: 'ordA', lista: 'razas', nombre: 'Orden A', activo: true } }]); App.guardar([{ t: 'listas', o: { id: 'ordA', lista: 'razas', nombre: 'Orden B', activo: true } }]); });
  ok((await A.db('listas')).find(x => x.id === 'ordA').nombre === 'Orden B' && await p.evaluate(() => Api.pendientes()) === 2, 'dos cambios seguidos se ven de una vez');
  await p.waitForFunction(() => Api.pendientes() === 0 && /Al día/.test(document.querySelector('#senal').textContent), null, { timeout: 10000 }); M.s.estado.lento = 0;
  ok(M.s.gas.celdas('listas').length === lst0 + 1 && M.s.gas.celdas('listas')[lst0].indexOf('Orden B') >= 0 && (await A.db('listas')).find(x => x.id === 'ordA').nombre === 'Orden B', 'llegan a la hoja en orden y queda el último');
  await p.evaluate(() => App.guardar([{ t: 'listas', borrar: true, id: 'ordA' }])); await p.waitForFunction(() => Api.pendientes() === 0); await p.waitForTimeout(300); await p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove()));
  // nada se sale de la pantalla (celular chico)
  await p.setViewportSize({ width: 320, height: 640 });
  for (const id of await p.$$eval('#menu button', b => b.map(x => x.getAttribute('data-s')))) { await A.ir(id); await p.waitForTimeout(120); ok(await A.desborde() <= 0, 'dueño, 320 px: ' + id + ' no se sale'); }
  await p.setViewportSize({ width: 390, height: 800 });

  /* ---------- ENCARGADO y COLABORADOR: nada de plata del ganado en su aparato ---------- */
  for (const [clave, nombre, menuNo] of [['enc2026', 'Encargado', ['mas']], ['col2026', 'Colaborador', ['mas', 'listas', 'excel']]]) {
    const cuerpos = []; const B = await M.abrir(''); B.p.on('response', async r => { if (r.url().includes('/api')) cuerpos.push(await r.text().catch(() => '')); });
    await B.p.fill('#entrada input', clave); await B.p.click('#entrada .btn'); await B.p.waitForSelector('body.dentro #vista h2');
    const db = await B.p.evaluate(() => Object.keys(window.Api.DB)); ok(SECRETAS.every(s => db.indexOf(s) < 0), nombre + ': no recibe ventas, precios ni compradores');
    const crudo = cuerpos.join(''); ok(SECRETAS.every(s => crudo.indexOf('"' + s + '"') < 0) && !/Matadero A|1300|gastadoInicial":[1-9]/.test(crudo), nombre + ': por la red tampoco le llega');
    const menu = await B.p.$$eval('#menu button', b => b.map(x => x.getAttribute('data-s'))); ok(menuNo.every(m => menu.indexOf(m) < 0), nombre + ': su menú no tiene ' + menuNo.join(', '));
    for (const id of menu) { await B.ir(id); await B.p.waitForTimeout(120); const tx = await B.texto(); ok(!/ganancia|precio de entrada|sin precio de entrada|comprador|662\.00|1,040/i.test(tx), nombre + ': en ' + id + ' no hay plata del ganado'); ok(await B.desborde() <= 0, nombre + ': ' + id + ' no se sale'); }
    await B.ir('reportes'); const rr = await B.p.$$eval('.campo select', s => Array.from(s[0].options).map(o => o.value)); ok(rr.length === 6 && rr.indexOf('embarque') < 0 && rr.indexOf('resultado') < 0 && rr.indexOf('compradores') < 0, nombre + ': solo los 6 reportes sin plata del ganado');
    await B.p.locator('.campo select').first().selectOption('muertes'); await B.p.waitForTimeout(150); ok(!/Pérdida/i.test(await B.texto()), nombre + ': el reporte de muertes no trae la pérdida');
    await B.ir('animales'); await B.p.locator('.campo select').last().selectOption(''); await B.p.locator('.tarjeta').first().click(); ok(/Total gastado/.test(await B.modal().innerText()) && !/Precio de entrada/.test(await B.modal().innerText()), nombre + ': la ficha no muestra el precio de entrada'); await B.pie('Cerrar');
    ok(await B.p.locator('.modal-pie button', { hasText: 'Borrar' }).count() === 0, nombre + ': no ve botón de borrar');
    if (nombre === 'Colaborador') {
      // si falla el guardado: lo dice, lo anotado queda apuntado en el aparato (aunque se cierre el programa) y se guarda una sola vez
      const antesR = M.s.gas.celdas('raciones').length, senal = () => B.p.locator('#senal').innerText();
      await B.ir('racion'); await B.boton('+ Anotar ración'); await B.pon('Dieta', 'D1'); await B.chip('Corrales', 'Lote 1'); await B.pon('Porcentaje de la ración completa', '45'); await B.modal().locator('.campo:has(label:text-is("Nota")) input').fill('prueba sin señal');
      M.s.estado.caido = true; await B.pie('Guardar'); await B.p.waitForSelector('.falla');
      t = await B.texto(); ok(/NO SE GUARDÓ/.test(t) && !/Guardado ✓/.test(t), 'si falla, lo dice claro y no dice "guardado"');
      ok(/quedó apuntado en este aparato/.test(t) && /1 cambio sin guardar/.test(await senal()), 'si falla, avisa que quedó apuntado y arriba dice que falta guardar');
      await B.p.locator('.falla button', { hasText: 'Entendido' }).click();
      ok((await B.db('raciones')).some(r => r.nota === 'prueba sin señal') && M.s.gas.celdas('raciones').length === antesR, 'lo anotado sigue a la vista aunque la hoja no lo tenga');
      // se cierra y se vuelve a abrir el programa sin señal: abre con la copia del aparato y lo pendiente sigue ahí
      B.p.once('dialog', d => d.accept()); await B.p.reload(); await B.p.waitForSelector('body.dentro #vista h2');
      await B.p.waitForFunction(() => /sin guardar/.test(document.querySelector('#senal').textContent), null, { timeout: 10000 });
      ok((await B.db('raciones')).some(r => r.nota === 'prueba sin señal') && (await B.db('animales')).length > 0, 'sin señal abre con la copia del aparato y no pierde lo pendiente');
      await B.p.evaluate(() => document.querySelectorAll('.falla-fondo').forEach(x => x.remove()));
      M.s.estado.caido = false; await B.p.locator('#senal').click(); await B.p.locator('.falla button', { hasText: 'Volver a intentar' }).click(); await B.guardado();
      ok(M.s.gas.celdas('raciones').length === antesR + 1, 'al reintentar se guarda una sola vez'); await B.p.waitForFunction(() => /Al día/.test(document.querySelector('#senal').textContent));
      ok(await B.p.evaluate(() => !localStorage.getItem('ceba_cola')), 'ya confirmado, no queda nada pendiente en el aparato');
      // con señal: lo anotado se ve de una vez y la hoja lo confirma después
      const antesF = M.s.gas.celdas('facturas').length; await B.ir('facturas'); M.s.estado.lento = 900; await B.boton('+ Anotar factura o gasto'); await B.chip('Qué es', 'Gasto general'); await B.pon('Tipo de gasto', 'Diésel'); await B.pon('Monto total', '60'); await B.modal().locator('.campo:has(label:text-is("Nota")) input').fill('prueba rápida'); await B.pie('Guardar');
      await B.p.waitForFunction(() => !document.querySelector('.modal') && /Guardando/.test(document.querySelector('#senal').textContent), null, { timeout: 700 });
      ok((await B.db('facturas')).some(r => r.nota === 'prueba rápida') && M.s.gas.celdas('facturas').length === antesF && !/Guardado ✓/.test(await B.texto()), 'lo anotado se ve de una vez, dice "Guardando…" y todavía no dice "guardado"');
      await B.guardado(); M.s.estado.lento = 0; ok(M.s.gas.celdas('facturas').length === antesF + 1 && /Al día/.test(await senal()), 'cuando la hoja confirma, dice "guardado"');
      // si la hoja no acepta el cambio: lo dice y deja quitarlo; la pantalla vuelve a como estaba
      const razas = (await B.db('listas')).length; await B.p.evaluate(() => { App.guardar([{ t: 'listas', o: { id: 'noDebe1', lista: 'razas', nombre: 'No debe entrar', activo: true } }]); }); await B.p.waitForSelector('.falla');
      t = await B.p.locator('.falla').innerText(); ok(/NO SE GUARDÓ/.test(t) && /no puede anotar/.test(t) && (await B.db('listas')).length === razas + 1, 'si la hoja no lo acepta, lo dice');
      await B.p.locator('.falla button', { hasText: 'Quitar lo anotado' }).click(); await B.p.waitForFunction(() => /Al día/.test(document.querySelector('#senal').textContent));
      ok((await B.db('listas')).length === razas && !(await B.db('listas')).some(x => x.id === 'noDebe1') && await B.p.evaluate(() => !localStorage.getItem('ceba_cola')), 'al quitarlo, la pantalla vuelve a como estaba');
      await B.p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove()));
      // la pantalla del dueño se actualiza sola
      await A.ir('racion'); const ini = Date.now(); await p.waitForFunction(() => /prueba sin señal|45%/.test(document.querySelector('#vista').innerText), null, { timeout: 32000 });
      ok(Date.now() - ini < 31000, 'la pantalla del dueño se actualiza sola (' + Math.round((Date.now() - ini) / 1000) + ' s)');
    }
    if (nombre === 'Colaborador') {
      // la copia del aparato: nada de plata del ganado
      const llaves = () => B.p.evaluate(() => new Promise(ok => { const r = indexedDB.open('ceba', 1); r.onsuccess = () => { const q = r.result.transaction('copia').objectStore('copia').getAllKeys(); q.onsuccess = () => ok(q.result); }; }));
      let ks = await llaves(); ok(ks.indexOf('meta') >= 0 && ks.indexOf('t:animales') >= 0 && SECRETAS.every(s => ks.indexOf('t:' + s) < 0), 'la copia del aparato no tiene ventas, precios ni compradores');
      // se vence la sesión con algo sin guardar: queda apuntado y se guarda cuando esa persona vuelve a entrar
      const antesF2 = M.s.gas.celdas('facturas').length; M.s.estado.caido = true;
      await B.ir('facturas'); await B.boton('+ Anotar factura o gasto'); await B.chip('Qué es', 'Gasto general'); await B.pon('Tipo de gasto', 'Diésel'); await B.pon('Monto total', '61'); await B.pie('Guardar'); await B.p.waitForSelector('.falla'); await B.p.locator('.falla button', { hasText: 'Entendido' }).click();
      M.s.estado.caido = false; M.s.gas.celdas('sesiones').splice(1); M.s.gas.ctx.olvidarSesiones_(); await B.p.locator('#senal').click(); await B.p.locator('.falla button', { hasText: 'Volver a intentar' }).click(); await B.p.waitForSelector('#entrada input');
      t = await B.p.locator('#entrada').innerText(); ok(/quedó 1 cambio sin guardar de Peón Uno/.test(t) && !/Colaborador|Dueño|Encargado|Boss/.test(t), 'si se vence la sesión, la entrada avisa que quedó algo sin guardar (sin mostrar perfiles)');
      ks = await llaves(); ok(ks.length === 0 && M.s.gas.celdas('facturas').length === antesF2, 'al vencerse la sesión se borra la copia del aparato');
      await B.p.fill('#entrada input', 'col2026'); await B.p.click('#entrada .btn'); await B.p.waitForSelector('body.dentro #vista h2'); await B.guardado();
      ok(M.s.gas.celdas('facturas').length === antesF2 + 1 && await B.p.evaluate(() => !localStorage.getItem('ceba_cola')), 'al volver a entrar, lo pendiente se guarda solo y una sola vez');
      // aparato compartido: lo que dejó otra persona sin guardar no se toca ni se manda con otra clave
      const ajena = JSON.stringify({ de: 'Otra Persona', items: [{ id: 'z1', ops: [{ t: 'facturas', o: { id: 'fAjena1', fecha: '2026-01-05', clase: 'general', monto: 5, tipoGasto: '', nota: 'ajena' } }], antes: [] }] });
      await B.p.evaluate(x => localStorage.setItem('ceba_cola', x), ajena); const antesF3 = M.s.gas.celdas('facturas').length;
      await B.ir('facturas'); await B.boton('+ Anotar factura o gasto'); await B.chip('Qué es', 'Gasto general'); await B.pon('Tipo de gasto', 'Diésel'); await B.pon('Monto total', '63'); await B.pie('Guardar'); await B.guardado();
      ok(M.s.gas.celdas('facturas').length === antesF3 + 1 && !M.s.gas.celdas('facturas').some(f => f.indexOf('fAjena1') >= 0) && await B.p.evaluate(x => localStorage.getItem('ceba_cola') === x, ajena), 'lo pendiente de otra persona no se manda ni se borra');
      await B.p.locator('#cabecera .estado .lnk', { hasText: 'Salir' }).click(); await B.pie('Salir'); await B.p.waitForSelector('#entrada input');
      ok(/quedó 1 cambio sin guardar de Otra Persona/.test(await B.p.locator('#entrada').innerText()) && await B.p.evaluate(x => localStorage.getItem('ceba_cola') === x, ajena), 'al salir, lo pendiente de la otra persona sigue apuntado');
      await B.p.evaluate(() => localStorage.removeItem('ceba_cola')); await B.p.fill('#entrada input', 'col2026'); await B.p.click('#entrada .btn'); await B.p.waitForSelector('body.dentro #vista h2');
      // al salir se borra del aparato la copia y la sesión
      await B.p.locator('#cabecera .estado .lnk', { hasText: 'Salir' }).click(); await B.pie('Salir'); await B.p.waitForSelector('#entrada input'); await B.p.waitForTimeout(200);
      ks = await llaves(); ok(ks.length === 0 && await B.p.evaluate(() => !localStorage.getItem('ceba_token') && !localStorage.getItem('ceba_cola')), 'al salir no queda nada guardado en el aparato');
      ok(!/sin guardar/.test(await B.p.locator('#entrada').innerText()), 'al salir sin pendientes, la entrada no avisa nada');
    }
    await B.ctx.close();
  }

  /* ---------- BOSS: ve todo, menos historial y claves, y no escribe ---------- */
  const Bo = await M.abrir('boss2026'); const mb = await Bo.p.$$eval('#menu button', b => b.map(x => x.getAttribute('data-s')));
  ok(mb.indexOf('mas') < 0 && mb.indexOf('excel') < 0, 'boss: sin historial, claves ni subir Excel'); ok((await Bo.db('personas')).length === 0, 'boss: no recibe las claves');
  await Bo.ir('salidas'); ok(/Matadero A/.test(await Bo.texto()) && /B\/\. 1,040\.00/.test(await Bo.texto()), 'boss: ve ventas y ganancia');
  for (const id of mb) { await Bo.ir(id); await Bo.p.waitForTimeout(100); ok(await Bo.p.locator('#vista button', { hasText: /^\+|Anotar|Pesar en la manga|Aplicar|Cambio de corral|Muerte$/ }).count() === 0, 'boss: en ' + id + ' no hay botones para anotar'); }
  const rb = await Bo.p.evaluate(() => Api.guardar([{ t: 'listas', o: { id: 'x1', lista: 'razas', nombre: 'Trampa', activo: true } }]).then(() => 'guardó', e => e.aviso)); ok(/solo puede mirar/.test(rb), 'boss: la hoja no le deja escribir');
  await Bo.ctx.close();

  ok(M.errores.length === 0, 'sin errores en el navegador:\n' + M.errores.join('\n'));
  await M.cerrar();
  console.log('Pantallas: ' + n + ' revisiones pasaron.');
})().catch(async e => { if (PAG) console.error('EN PANTALLA: ' + (await PAG.locator('body').innerText().catch(() => '')).slice(0, 1500)); if (M && M.errores.length) console.error(M.errores.join('\n')); console.error('FALLÓ: ' + (e && e.message ? e.message.split('\n').slice(0, 12).join('\n') : e)); process.exit(1); });
