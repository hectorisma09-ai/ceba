/* Imitación sencilla de Google Apps Script para probar Codigo.gs sin internet. */
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');

function crearGas(opts = {}) {
  const hojas = [];                       // {nombre, celdas:[[...]], maxF, maxC}
  const cuenta = { lecturas: 0, celdasLeidas: 0, escrituras: 0, otras: 0 };   // cuántas veces se toca la hoja: cada una le cuesta tiempo a Google
  class Rango {
    constructor(h, f, c, nf, nc) { this.h = h; this.f = f; this.c = c; this.nf = nf; this.nc = nc; }
    getValues() { cuenta.lecturas++; cuenta.celdasLeidas += this.nf * this.nc; const o = []; for (let i = 0; i < this.nf; i++) { const fila = []; for (let j = 0; j < this.nc; j++) { const r = this.h.celdas[this.f - 1 + i]; fila.push(r && r[this.c - 1 + j] !== undefined ? r[this.c - 1 + j] : ''); } o.push(fila); } return o; }
    setValues(v) {
      cuenta.escrituras++;
      if (v.length !== this.nf || v.some(x => x.length !== this.nc)) throw new Error('setValues: tamaño distinto al rango');
      if (this.f + this.nf - 1 > this.h.maxF || this.c + this.nc - 1 > this.h.maxC) throw new Error('fuera de los límites de la hoja');
      for (let i = 0; i < this.nf; i++) { const fi = this.f - 1 + i; while (this.h.celdas.length <= fi) this.h.celdas.push([]); for (let j = 0; j < this.nc; j++) { let x = v[i][j]; if (typeof x !== 'string') throw new Error('se esperaba texto en la celda, llegó ' + typeof x); if (x.startsWith("'")) x = x.slice(1); this.h.celdas[fi][this.c - 1 + j] = x; } }
      return this;
    }
    setNumberFormat() { return this; }
    clearContent() { for (let i = 0; i < this.nf; i++) { const r = this.h.celdas[this.f - 1 + i]; if (r) for (let j = 0; j < this.nc; j++) r[this.c - 1 + j] = ''; } return this; }
    getSheet() { return this.h.api; }
  }
  function crearHoja(nombre) {
    const h = { nombre, celdas: [], maxF: 1000, maxC: 26 };
    const ultF = () => { for (let i = h.celdas.length - 1; i >= 0; i--) if (h.celdas[i] && h.celdas[i].some(x => x !== '' && x !== undefined)) return i + 1; return 0; };
    const ultC = () => { let m = 0; h.celdas.forEach(r => { if (r) for (let j = r.length - 1; j >= 0; j--) if (r[j] !== '' && r[j] !== undefined) { if (j + 1 > m) m = j + 1; break; } }); return m; };
    h.api = { getName: () => nombre, getMaxRows: () => h.maxF, getMaxColumns: () => h.maxC, getLastRow: ultF, getLastColumn: ultC,
      getDataRange: () => new Rango(h, 1, 1, Math.max(ultF(), 1), Math.max(ultC(), 1)),
      getRange: (f, c, nf = 1, nc = 1) => new Rango(h, f, c, nf, nc),
      insertRowsAfter: (d, n) => { h.maxF += n; }, insertColumnsAfter: (d, n) => { h.maxC += n; }, setFrozenRows() {}, _h: h };
    hojas.push(h); return h.api;
  }
  const ss = { getSheetByName: n => { const h = hojas.find(x => x.nombre === n); return h ? h.api : null; }, insertSheet: n => crearHoja(n), getName: () => 'Control de Ceba', getId: () => 'ss1',
    deleteSheet() {}, setActiveSheet() {}, toast() {} };
  const props = {}, cache = {}, disparadores = [], copias = [];
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, getUi: () => { throw new Error('sin ui'); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => { cuenta.otras++; return k in props ? props[k] : null; }, setProperty: (k, v) => { cuenta.otras++; props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => { cuenta.otras++; return cache[k] && cache[k].hasta > Date.now() ? cache[k].v : null; }, put: (k, v, s) => { cuenta.otras++; cache[k] = { v, hasta: Date.now() + (s || 600) * 1000 }; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: {
      formatDate: (d, z, f) => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(d).reduce((a, x) => (a[x.type] = x.value, a), {}); if (p.hour === '24') p.hour = '00';
        return f.replace("'T'", 'T').replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second); },
      computeDigest: (a, t) => Array.from(crypto.createHash('sha256').update(String(t), 'utf8').digest()).map(x => x > 127 ? x - 256 : x),
      DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(), sleep() {} },
    ContentService: { createTextOutput: t => ({ texto: t, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    ScriptApp: { getProjectTriggers: () => disparadores.map(f => ({ getHandlerFunction: () => f })), deleteTrigger() {}, newTrigger: f => { const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, inTimezone: () => b, create: () => { disparadores.push(f); } }; return b; } },
    DriveApp: { getFolderById: () => carpeta, createFolder: n => { carpeta.nombre = n; return carpeta; }, getFileById: () => ({ makeCopy: (n) => { copias.push({ n, t: Date.now() + copias.length }); } }) },
    Logger: { log() {} }, console, JSON, Date, Math, Object, Array, String, Number, Error, isNaN, parseFloat, Infinity
  };
  const carpeta = { nombre: 'Copias', getId: () => 'c1', isTrashed: () => false, getName: () => carpeta.nombre,
    getFiles: () => { let i = 0; const l = copias.filter(x => !x.basura); return { hasNext: () => i < l.length, next: () => { const x = l[i++]; return { getDateCreated: () => new Date(x.t), getName: () => x.n, setTrashed: () => { x.basura = true; } }; } }; } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(opts.codigo || path.join(__dirname, '..', 'servidor', 'Codigo.gs'), 'utf8'), ctx);
  const llamar = cuerpo => { deCero(); return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(cuerpo) } }).texto); };
  /* En Google cada llamada empieza de cero: aquí se borra lo que el código recordaba de la llamada anterior. */
  const deCero = () => { try { vm.runInContext('HOJAS_ = {}; SS_ = null; if (typeof RECORDAR_ !== "undefined") { RECORDAR_ = false; LEIDAS_ = {}; }', ctx); } catch (e) {} };
  return { ctx, ss, hojas, props, cache, copias, llamar, cuenta, deCero,
    celdas: n => hojas.find(x => x.nombre === n).celdas,
    /* escribir a mano en una celda, como lo haría el dueño en la hoja */
    escribirAMano(hoja, idCol0, columna, valor) { const h = hojas.find(x => x.nombre === hoja); const c = h.celdas[0].indexOf(columna); const f = h.celdas.find((r, i) => i > 0 && r[0] === idCol0); f[c] = valor; ctx.onEdit({ range: { getSheet: () => h.api } }); } };
}
module.exports = { crearGas };
