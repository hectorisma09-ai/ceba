/* Ayudas para probar las pantallas con un navegador de verdad, en tamaño de celular. */
const { chromium } = require('playwright');
const { iniciar } = require('./servidor-local');
async function montar(puerto, claves) {
  const s = await iniciar(puerto, claves || { perDueno: 'toro2026' });
  const nav = await chromium.launch();
  const errores = [];
  async function abrir(clave, tam) {
    const ctx = await nav.newContext({ viewport: tam || { width: 390, height: 800 }, acceptDownloads: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errores.push('ERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errores.push('CONSOLA ' + m.text()); });
    await p.goto(s.url); await p.waitForSelector('#entrada input');
    if (clave) { await p.fill('#entrada input', clave); await p.click('#entrada button'); await p.waitForSelector('#menu button'); }
    const modal = () => p.locator('.modal').last();
    const campo = t => modal().locator('.campo').filter({ has: p.locator('label, .rot', { hasText: t }) }).first();
    const A = { p, ctx, modal,
      ir: async id => { await p.click(`#menu button[data-s="${id}"]`); await p.waitForTimeout(80); },
      boton: async t => { await p.locator('#vista button', { hasText: t }).first().click(); await p.waitForTimeout(60); },
      pon: async (t, v) => { const c = campo(t); if (await c.locator('select').count()) await c.locator('select').selectOption({ label: v }); else await c.locator('input, textarea').first().fill(String(v)); },
      chip: async (t, v) => { await campo(t).locator('.chip-op', { hasText: v }).first().click(); },
      pie: async t => { await modal().locator('.modal-pie').getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(60); },
      tab: async t => { await p.locator('.subtabs').getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(80); },
      enModal: async t => { await modal().locator('button', { hasText: t }).first().click(); },
      guardado: async () => { await p.waitForSelector('.toast.ok', { timeout: 8000 }); await p.waitForFunction(() => !document.querySelector('.velo')); await p.waitForTimeout(450); await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); },
      texto: async () => (await p.locator('body').innerText()),
      desborde: async () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      db: async t => p.evaluate(t => (window.Api.DB[t] || []), t),
      foto: async n => p.screenshot({ path: n, fullPage: true }) };
    return A;
  }
  return { s, nav, errores, abrir, cerrar: async () => { await nav.close(); s.srv.close(); } };
}
module.exports = { montar };
