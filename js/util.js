/* Ayudas generales: fechas, números y textos. */
(function (raiz) {
  'use strict';
  var U = {};
  var dos = function (n) { return (n < 10 ? '0' : '') + n; };

  U.iso = function (d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); };
  U.hoy = function () { return U.iso(new Date()); };
  U.fecha = function (iso) { return new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), 12); };
  U.sumaDias = function (iso, n) { var d = U.fecha(iso); d.setDate(d.getDate() + n); return U.iso(d); };
  U.dias = function (a, b) { return Math.round((U.fecha(b) - U.fecha(a)) / 86400000); };          /* de a hasta b */
  U.fFecha = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso); };
  U.fHora = function (iso) { if (!iso) return ''; return U.fFecha(iso) + ' ' + String(iso).slice(11, 16); };
  U.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  U.fMes = function (ym) { return U.MESES[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); };
  U.mesDe = function (iso) { var a = +iso.slice(0, 4), m = +iso.slice(5, 7); var fin = new Date(a, m, 0).getDate(); return [iso.slice(0, 8) + '01', iso.slice(0, 8) + dos(fin)]; };
  U.fechaOk = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(U.fecha(s)); };

  /* Convierte lo escrito a número. Acepta coma o punto. Vacío da null. */
  U.num = function (x) {
    if (x === null || x === undefined) return null;
    if (typeof x === 'number') return isNaN(x) ? null : x;
    var s = String(x).trim().replace(/B\/\.?/i, '').replace(/\s/g, '');
    if (s === '') return null;
    if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) s = s.replace(/,/g, '');      /* 1,234.50 */
    else s = s.replace(',', '.');
    var n = Number(s);
    return isNaN(n) ? null : n;
  };
  U.n0 = function (x) { var n = U.num(x); return n === null ? 0 : n; };

  function miles(txt) { var p = txt.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); }
  /* Número con decimales fijos: 1,234.50 */
  U.fijo = function (n, d) { if (n === null || n === undefined || isNaN(n)) return '—'; var r = Number(n).toFixed(d === undefined ? 2 : d); if (/^-0(\.0+)?$/.test(r)) r = r.slice(1); return miles(r); };
  /* Número con hasta d decimales, sin ceros de sobra: 550 · 412.5 · 43.64 */
  U.corto = function (n, d) { if (n === null || n === undefined || isNaN(n)) return '—'; var r = Number(n).toFixed(d === undefined ? 2 : d); if (r.indexOf('.') >= 0) r = r.replace(/0+$/, '').replace(/\.$/, ''); if (r === '-0') r = '0'; return miles(r); };
  U.B = function (n) { if (n === null || n === undefined || isNaN(n)) return '—'; return (n < -0.004 ? '− ' : '') + 'B/. ' + U.fijo(Math.abs(n), 2); };
  U.B3 = function (n) { if (n === null || n === undefined || isNaN(n)) return '—'; return 'B/. ' + U.fijo(n, 3); };
  U.lb = function (n) { return U.corto(n, 2); };
  U.pct = function (n, d) { return (n === null || n === undefined || isNaN(n)) ? '—' : U.corto(n, d === undefined ? 1 : d) + '%'; };
  U.r2 = function (n) { return Math.round((n + Number.EPSILON) * 100) / 100; };

  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.norm = function (s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  U.id = function (pre) { var s = ''; var abc = 'abcdefghijkmnpqrstuvwxyz23456789'; for (var i = 0; i < 12; i++) s += abc[Math.floor(Math.random() * abc.length)]; return (pre || 'x') + s; };
  U.suma = function (arr, f) { var t = 0; for (var i = 0; i < arr.length; i++) t += f ? (f(arr[i]) || 0) : (arr[i] || 0); return t; };
  U.prom = function (arr, f) { return arr.length ? U.suma(arr, f) / arr.length : null; };
  U.ordenNum = function (a, b) { return String(a).localeCompare(String(b), 'es', { numeric: true }); };
  /* Orden alfabético de nombres: sin fijarse en tildes ni mayúsculas, y con los números en su orden ("Lote 2" va antes que "Lote 10"). */
  var COMPARA = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('es', { numeric: true, sensitivity: 'base' }) : null;
  U.ordenNombre = function (a, b) { a = String(a == null ? '' : a).trim(); b = String(b == null ? '' : b).trim(); return COMPARA ? COMPARA.compare(a, b) : (U.norm(a) < U.norm(b) ? -1 : (U.norm(a) > U.norm(b) ? 1 : 0)); };
  U.porNombre = function (lista, nombre) { nombre = nombre || function (x) { return x.nombre; }; return lista.slice().sort(function (a, b) { return U.ordenNombre(nombre(a), nombre(b)); }); };
  /* Orden por fecha, de la más antigua a la más reciente. Lo del mismo día queda en el orden en que se anotó. */
  U.porFecha = function (lista, fecha) {
    fecha = fecha || function (x) { return x.fecha; };
    return lista.map(function (x, i) { return { x: x, f: String(fecha(x) || ''), i: i }; }).sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : a.i - b.i); }).map(function (o) { return o.x; });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = U; else raiz.U = U;
})(typeof window !== 'undefined' ? window : globalThis);
