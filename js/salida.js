/* Lo que sale del programa: reportes en pantalla, PDF y Excel, y las hojas para imprimir.
   Los logos se ponen con sus archivos originales, sin tocarlos. */
(function () {
  'use strict';
  var S = {}, MONTE = [14, 59, 46], MAIZ = [229, 161, 27], GRIS = [111, 106, 94], LINEA = [217, 211, 194], CLARO = [247, 244, 236];
  var logos = null, graficos = [];

  /* Celda con número: en Excel va el número, en pantalla y PDF va el texto. */
  S.N = function (n, txt) { return { n: n, txt: txt === undefined ? U.corto(n, 2) : txt }; };
  var txt = function (c) { return c === null || c === undefined ? '' : (typeof c === 'object' ? c.txt : String(c)); };
  var val = function (c) { return c === null || c === undefined ? '' : (typeof c === 'object' ? (c.n === null || c.n === undefined || isNaN(c.n) ? '' : c.n) : c); };
  /* El PDF usa letras sencillas: se cambian los signos que no tiene. */
  function L(t) { return String(t === null || t === undefined ? '' : t).replace(/\u2212/g, '-').replace(/[\u2014\u2013]/g, '-').replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u2713/g, 'OK').replace(/\u2026/g, '...').replace(/[\u2039\u203A]/g, '').replace(/[^\x00-\xFF]/g, ''); }

  function cargarLogos() {
    if (!logos) logos = Promise.all([App.LOGO_HIERRO, App.LOGO_TORO].map(function (src) {
      return fetch(src).then(function (r) { if (!r.ok) throw new Error('logo'); return r.blob(); }).then(function (b) { return new Promise(function (ok, mal) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = mal; fr.readAsDataURL(b); }); });
    })).catch(function (e) { logos = null; throw e; });
    return logos;
  }
  S.cargarLogos = cargarLogos;
  function nuevoPdf(horizontal) { return new window.jspdf.jsPDF({ orientation: horizontal ? 'landscape' : 'portrait', unit: 'mm', format: 'letter', compress: true }); }
  /* Encabezado de toda hoja: hierro a la izquierda, toro a la derecha, nombre en el centro. Fondo blanco. */
  function encabezado(doc, lg, titulo, lineas, tam) {
    var W = doc.internal.pageSize.getWidth(), m = 12, t = tam || 26;
    doc.addImage(lg[0], 'PNG', m, 8, t, t, 'hierro', 'FAST'); doc.addImage(lg[1], 'PNG', W - m - t, 8, t, t, 'toro', 'FAST');
    doc.setTextColor(154, 106, 5); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text(L(App.nombre()).toUpperCase(), W / 2, 13, { align: 'center', charSpace: 0.6 });
    doc.setTextColor(MONTE[0], MONTE[1], MONTE[2]); doc.setFontSize(t >= 26 ? 17 : 15); doc.text(L(titulo).toUpperCase(), W / 2, 20.5, { align: 'center', maxWidth: W - 2 * m - 2 * t - 8 });
    doc.setFont('helvetica', 'normal'); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.setFontSize(9.5);
    var y = 26; (lineas || []).forEach(function (l) { if (l) { doc.text(L(l), W / 2, y, { align: 'center', maxWidth: W - 2 * m - 2 * t - 8 }); y += 4.4; } });
    var fin = Math.max(8 + t + 2.5, y);
    doc.setDrawColor(MAIZ[0], MAIZ[1], MAIZ[2]); doc.setLineWidth(1); doc.line(m, fin, W - m, fin);
    doc.setTextColor(27, 24, 21);
    return fin + 5;
  }
  function pies(doc) {
    var n = doc.internal.getNumberOfPages(), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.text(L(App.nombre()) + ' - hecho el ' + U.fFecha(U.hoy()), 12, H - 7); doc.text('Hoja ' + i + ' de ' + n, W - 12, H - 7, { align: 'right' }); }
  }
  function bajar(doc, nombre) { pies(doc); doc.save(nombre + '.pdf'); UI.toast('PDF listo ✓', 'ok'); }
  function conLogos(f) { return cargarLogos().then(f).catch(function (e) { console.error(e); UI.alerta('No se pudo hacer el PDF: ' + (e && e.message ? e.message : e), 'Problema con el PDF'); }); }
  var ESTILO = { font: 'helvetica', fontSize: 9.5, cellPadding: 1.8, lineColor: LINEA, lineWidth: 0.2, textColor: [27, 24, 21], overflow: 'linebreak' };
  var CAB = { fillColor: MONTE, textColor: 255, fontStyle: 'bold', fontSize: 8.5 };

  /* ---------- Reportes ---------- */
  var PALETA_PDF = ['#0e3b2e', '#e5a11b', '#c4321f', '#2f7d5b', '#8a6d1f', '#5b7c99', '#7a4e8a', '#6f6a5e'];
  var PALETA_OSCURA = ['#d8b65c', '#5fc79d', '#f08471', '#7fb3e6', '#c9a0dc', '#e6a15c', '#9fd0c0', '#b8c2bb'], PALETA_CLARA = ['#15694a', '#e5a11b', '#c4321f', '#3f7fb5', '#7a4e8a', '#8a6d1f', '#2f9e8f', '#6b716c'];
  function confGrafico(b, paraPdf) {
    /* En pantalla los colores siguen al tema; en el PDF siempre van sobre blanco. */
    var css = paraPdf ? null : getComputedStyle(document.documentElement), osc = !paraPdf && UI.tema() === 'oscuro';
    var PALETA = paraPdf ? PALETA_PDF : (osc ? PALETA_OSCURA : PALETA_CLARA), TINTA = paraPdf ? '#1b1815' : css.getPropertyValue('--tinta').trim(), GRIS = paraPdf ? '#6f6a5e' : css.getPropertyValue('--tinta2').trim(), LIN = paraPdf ? '#e3dfd2' : css.getPropertyValue('--linea').trim();
    return { type: b.clase === 'linea' ? 'line' : 'bar', data: { labels: b.etiquetas, datasets: b.series.map(function (s, i) { var col = PALETA[i % PALETA.length]; return { label: s.nombre, data: s.datos, backgroundColor: col, borderColor: col, borderWidth: b.clase === 'linea' ? 2.5 : 0, pointRadius: 3, tension: 0.15, spanGaps: true }; }) },
      options: { responsive: !paraPdf, maintainAspectRatio: false, animation: false, devicePixelRatio: paraPdf ? 2 : undefined, plugins: { legend: { display: b.series.length > 1, labels: { color: TINTA, font: { size: paraPdf ? 20 : 13 } } }, tooltip: { enabled: !paraPdf } },
        scales: { x: { ticks: { color: TINTA, font: { size: paraPdf ? 18 : 12 }, maxRotation: 60, autoSkip: true }, grid: { display: false } }, y: { beginAtZero: b.clase !== 'linea', ticks: { color: TINTA, font: { size: paraPdf ? 18 : 12 } }, grid: { color: LIN }, title: { display: !!b.unidad, text: b.unidad || '', color: GRIS, font: { size: paraPdf ? 18 : 12 } } } } } };
  }
  function fechasRep(rep) { return [rep.sub || '', 'Hecho el ' + U.fFecha(U.hoy())]; }
  /* En pantalla */
  S.html = function (rep) {
    graficos.forEach(function (g) { try { g.destroy(); } catch (e) {} }); graficos = [];
    var el = h('div.hoja', h('div.hoja-cab', h('img', { src: App.LOGO_HIERRO_CLARO, alt: '' }), h('div.tit', h('div.t2', App.nombre()), h('div.t1', rep.titulo), h('div.t3', fechasRep(rep).filter(Boolean).join(' · '))), h('img', { src: App.LOGO_TORO, alt: '' })));
    rep.bloques.forEach(function (b) {
      if (!b) return;
      if (b.tipo === 'kpis') el.appendChild(h('div.kpis', b.items.map(function (k) { return UI.kpi(k.t, txt(k.v), k.extra, k.clase); })));
      else if (b.tipo === 'nota') el.appendChild(h('div.aviso' + (b.clase ? '.' + b.clase : ''), b.texto));
      else if (b.tipo === 'tabla') { if (b.titulo) el.appendChild(h('h3', b.titulo)); el.appendChild(UI.tabla(b.cols.map(function (c, i) { return { t: c.t, n: c.n, v: function (f) { return txt(f[i]); } }; }), b.filas, { vacio: b.vacio || 'No hay nada en estas fechas.', pie: b.pie ? b.pie.map(txt) : null, clase: 'chica' })); }
      else if (b.tipo === 'grafico') { var cv = h('canvas'); el.appendChild(h('div.graf', h('h3', b.titulo), h('div', { style: { position: 'relative', height: '280px' } }, cv))); if (b.etiquetas.length) setTimeout(function () { if (cv.isConnected) graficos.push(new window.Chart(cv, confGrafico(b, false))); }, 0); }
    });
    return el;
  };
  function imagenGrafico(b) {
    var cv = document.createElement('canvas'); cv.width = 1400; cv.height = 620; cv.style.cssText = 'position:fixed;left:-9999px;top:0;width:1400px;height:620px'; document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), g = new window.Chart(cv, Object.assign(confGrafico(b, true), { plugins: [{ id: 'fondo', beforeDraw: function (ch) { var x = ch.canvas.getContext('2d'); x.save(); x.fillStyle = '#fff'; x.fillRect(0, 0, ch.canvas.width, ch.canvas.height); x.restore(); } }] }));
    var url = cv.toDataURL('image/png'); g.destroy(); cv.remove(); void ctx; return url;
  }
  S.pdf = function (rep) {
    return conLogos(function (lg) {
      var doc = nuevoPdf(rep.horizontal), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), y = encabezado(doc, lg, rep.titulo, fechasRep(rep)), m = 12;
      function cabe(alto) { if (y + alto > H - 14) { doc.addPage(); y = 14; } }
      function tituloBloque(t) { if (!t) return; cabe(16); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(MONTE[0], MONTE[1], MONTE[2]); doc.text(L(t).toUpperCase(), m, y + 3.5); y += 6; doc.setTextColor(27, 24, 21); }
      rep.bloques.forEach(function (b) {
        if (!b) return;
        if (b.tipo === 'kpis') {
          var porFila = rep.horizontal ? 5 : 4, ancho = (W - 2 * m) / porFila, filas = [];
          for (var i = 0; i < b.items.length; i += porFila) filas.push(b.items.slice(i, i + porFila));
          filas.forEach(function (fila) { cabe(19); fila.forEach(function (k, j) { var x = m + j * ancho; doc.setDrawColor(27, 24, 21); doc.setLineWidth(0.3); doc.setFillColor(k.clase === 'oro' ? 253 : 255, k.clase === 'oro' ? 246 : 255, k.clase === 'oro' ? 227 : 255); doc.rect(x + 0.8, y, ancho - 1.6, 16.5, 'FD');
            doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.text(L(k.t).toUpperCase(), x + 2.6, y + 4, { maxWidth: ancho - 5 });
            doc.setFontSize(12.5); var rojo = k.clase === 'rojo'; doc.setTextColor(rojo ? 196 : MONTE[0], rojo ? 50 : MONTE[1], rojo ? 31 : MONTE[2]); doc.text(L(txt(k.v)), x + 2.6, y + 10.3, { maxWidth: ancho - 5 });
            if (k.extra) { doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.text(L(k.extra), x + 2.6, y + 14.3, { maxWidth: ancho - 5 }); } }); y += 18.5; });
          y += 2; doc.setTextColor(27, 24, 21);
        } else if (b.tipo === 'nota') { doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); var ls = doc.splitTextToSize(L(b.texto), W - 2 * m - 6); cabe(ls.length * 4.4 + 6); doc.setDrawColor(MAIZ[0], MAIZ[1], MAIZ[2]); doc.setLineWidth(1.2); doc.line(m + 0.6, y, m + 0.6, y + ls.length * 4.4 + 2); doc.text(ls, m + 4, y + 4); y += ls.length * 4.4 + 6; }
        else if (b.tipo === 'tabla') {
          tituloBloque(b.titulo);
          if (!b.filas.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9.5); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); cabe(8); doc.text(L(b.vacio || 'No hay nada en estas fechas.'), m, y + 3.5); y += 9; doc.setTextColor(27, 24, 21); return; }
          var estilos = {}; b.cols.forEach(function (c, i) { if (c.n) estilos[i] = { halign: 'right' }; });
          doc.autoTable({ startY: y, margin: { left: m, right: m, top: 14, bottom: 14 }, head: [b.cols.map(function (c) { return L(c.t); })], body: b.filas.map(function (f) { return f.map(function (c) { return L(txt(c)); }); }), foot: b.pie ? [b.pie.map(function (c) { return L(txt(c)); })] : undefined, showFoot: 'lastPage',
            styles: Object.assign({}, ESTILO, b.cols.length > 8 ? { fontSize: 8, cellPadding: 1.3 } : {}), headStyles: Object.assign({}, CAB, b.cols.length > 8 ? { fontSize: 7.2 } : {}), footStyles: { fillColor: [242, 239, 230], textColor: [27, 24, 21], fontStyle: 'bold' }, alternateRowStyles: { fillColor: [250, 249, 245] }, columnStyles: estilos,
            didParseCell: function (d) { if (d.section !== 'body' && b.cols[d.column.index] && b.cols[d.column.index].n) d.cell.styles.halign = 'right'; } });
          y = doc.lastAutoTable.finalY + 6;
        } else if (b.tipo === 'grafico' && b.etiquetas.length) { var alto = (W - 2 * m) * 620 / 1400; cabe(alto + 12); tituloBloque(b.titulo); doc.addImage(imagenGrafico(b), 'PNG', m, y, W - 2 * m, alto, undefined, 'FAST'); y += alto + 6; }
      });
      bajar(doc, rep.archivo || 'reporte');
    });
  };
  /* Excel: una pestaña por cada tabla, con el orden en que se anotó. */
  S.excel = function (rep) {
    try {
      var X = window.XLSX, wb = X.utils.book_new(), usados = {}, n = 0;
      function hoja(nombre, filas, anchos) { var ws = X.utils.aoa_to_sheet(filas); if (anchos) ws['!cols'] = anchos.map(function (w) { return { wch: w }; }); var nm = String(nombre || 'Hoja').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 28) || 'Hoja'; if (usados[nm]) nm = nm.slice(0, 25) + ' ' + (++usados[nm]); else usados[nm] = 1; X.utils.book_append_sheet(wb, ws, nm); n++; }
      var cab = [[App.nombre()], [rep.titulo], [rep.sub || ''], ['Hecho el ' + U.fFecha(U.hoy())], []];
      var res = cab.slice(); rep.bloques.forEach(function (b) { if (b && b.tipo === 'kpis') b.items.forEach(function (k) { res.push([k.t, val(k.v), k.extra || '']); }); if (b && b.tipo === 'nota') res.push([b.texto]); });
      if (res.length > cab.length) hoja('Resumen', res, [38, 20, 44]);
      rep.bloques.forEach(function (b) {
        if (!b) return;
        if (b.tipo === 'tabla') { var f = cab.concat([b.cols.map(function (c) { return c.t; })]).concat(b.filas.map(function (r) { return r.map(val); })); if (b.pie) f.push(b.pie.map(val)); hoja(b.titulo || rep.titulo, f, b.cols.map(function (c) { return Math.max(11, Math.min(34, String(c.t).length + 4)); })); }
        if (b.tipo === 'grafico' && b.etiquetas.length) hoja('Gráfico ' + b.titulo, cab.concat([[''].concat(b.series.map(function (s) { return s.nombre; }))]).concat(b.etiquetas.map(function (e, i) { return [e].concat(b.series.map(function (s) { return s.datos[i] === null || s.datos[i] === undefined ? '' : s.datos[i]; })); })), [22, 16, 16, 16]);
      });
      if (!n) hoja('Reporte', cab);
      X.writeFile(wb, (rep.archivo || 'reporte') + '.xlsx'); UI.toast('Excel listo ✓', 'ok');
    } catch (e) { console.error(e); UI.alerta('No se pudo hacer el Excel: ' + e.message, 'Problema con el Excel'); }
  };

  /* ---------- Hojas para imprimir (tamaño carta) ---------- */
  function rgbPct(pc, min, max) {
    var t = max > min ? (pc - min) / (max - min) : 0, hh = (152 - t * 114) / 360, s = (62 + t * 20) / 100, l = (22 + t * 14) / 100;
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = function (x) { if (x < 0) x += 1; if (x > 1) x -= 1; return x < 1 / 6 ? p + (q - p) * 6 * x : (x < 1 / 2 ? q : (x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p)); };
    return [Math.round(f(hh + 1 / 3) * 255), Math.round(f(hh) * 255), Math.round(f(hh - 1 / 3) * 255)];
  }
  /* Ración escalera: una tarjeta por cada porcentaje. Hoja acostada. */
  S.hojaEscalera = function (x) {
    return conLogos(function (lg) {
      var c = App.C, doc = nuevoPdf(true), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), m = 10, niv = x.esc.niveles, min = x.niv[0], max = x.niv[x.niv.length - 1];
      var lineas = [U.corto(x.animales, 0) + ' animales' + (x.corrales.length ? ' - ' + x.corrales.join(', ') : ''), 'Ración completa: ' + U.lb(x.esc.base) + ' lb (' + U.lb(x.rec.lbAnimal) + ' lb por animal) - ' + U.fFecha(U.hoy())];
      var nIng = x.rec.ings.length, porFila = niv.length <= 4 ? niv.length : (niv.length <= 10 ? Math.ceil(niv.length / 2) : 5), filasPag = 2, sep = 4, ancho = (W - 2 * m - sep * (porFila - 1)) / porFila;
      var y0 = encabezado(doc, lg, 'Ración escalera - dieta ' + x.dieta, lineas, 24), altoDisp = (H - y0 - 17 - sep) / filasPag, altoFila = Math.min(7, (altoDisp - 11 - 6.5) / Math.max(nIng, 1)), fs = Math.max(7, Math.min(11.5, altoFila * 2.1));
      niv.forEach(function (n, i) {
        var enPag = i % (porFila * filasPag); if (i && !enPag) { doc.addPage(); y0 = encabezado(doc, lg, 'Ración escalera - dieta ' + x.dieta, lineas, 24); }
        var col = enPag % porFila, fil = Math.floor(enPag / porFila), xx = m + col * (ancho + sep), yy = y0 + fil * (altoDisp + sep), rgb = rgbPct(n.pct, min, max);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]); doc.rect(xx, yy, ancho, 11, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.text(U.corto(n.pct, 1) + '%', xx + 2.2, yy + 8.2); doc.setFontSize(11); doc.text(U.lb(n.total) + ' lb', xx + ancho - 2.2, yy + 7.6, { align: 'right' });
        doc.autoTable({ startY: yy + 11, margin: { left: xx, top: 14, bottom: 8 }, tableWidth: ancho, pageBreak: 'avoid', body: n.ings.map(function (g) { return [L(c.nombre(g.ing)), U.fijo(g.lb, 1)]; }), foot: [['Por animal', U.fijo(n.lbAnimal, 2) + ' lb']],
          styles: { font: 'helvetica', fontSize: fs, cellPadding: { top: Math.max(0.4, (altoFila - fs * 0.3528 * 1.15) / 2), bottom: Math.max(0.4, (altoFila - fs * 0.3528 * 1.15) / 2), left: 1.6, right: 1.6 }, lineColor: LINEA, lineWidth: 0.15, textColor: [27, 24, 21], overflow: 'ellipsize' },
          columnStyles: { 0: { cellWidth: ancho * 0.62 }, 1: { halign: 'right', fontStyle: 'bold', fontSize: fs + 1 } }, alternateRowStyles: { fillColor: [250, 249, 245] }, footStyles: { fillColor: [253, 246, 227], textColor: [27, 24, 21], fontStyle: 'bold', fontSize: Math.max(6.5, fs - 1.5) },
          didParseCell: function (d) { if (d.section === 'foot' && d.column.index === 1) d.cell.styles.halign = 'right';
            if (d.section === 'body' && d.column.index === 0) { var tam = fs, cabe = ancho * 0.62 - 3.4; doc.setFont('helvetica', 'normal'); doc.setFontSize(tam); while (tam > 5.5 && doc.getTextWidth(String(d.cell.raw)) > cabe) { tam -= 0.25; doc.setFontSize(tam); } d.cell.styles.fontSize = tam; } }, tableLineColor: LINEA, tableLineWidth: 0.3 });
      });
      bajar(doc, 'escalera-' + U.norm(x.dieta).replace(/\s+/g, '-'));
    });
  };
  /* Hoja de mezcla: libras, quintales y báscula acumulada. */
  S.hojaMezcla = function (x) {
    return conLogos(function (lg) {
      var doc = nuevoPdf(false), y = encabezado(doc, lg, 'Hoja de mezcla - dieta ' + x.dieta, [(x.animales ? U.corto(x.animales, 0) + ' animales' : '') + (x.corrales.length ? ' - ' + x.corrales.join(', ') : ''), 'Fecha: ' + U.fFecha(U.hoy())]);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(MONTE[0], MONTE[1], MONTE[2]);
      doc.text(L('Mezcla de ' + U.lb(x.total) + ' lb (' + U.fijo(x.total / 100, 2) + ' quintales)' + (x.pct !== null ? ' - ' + U.pct(x.pct) : '')), 12, y + 4); y += 7;
      if (x.lbAnimal !== null) { doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.text(L(U.lb(x.lbAnimal) + ' lb por animal'), 12, y + 3.5); y += 6; }
      doc.autoTable({ startY: y + 2, margin: { left: 12, right: 12, bottom: 14 }, head: [['Ingrediente', '%', 'Libras', 'Quintales', 'Báscula acumulada', 'Listo']], body: x.ings.map(function (i) { return [L(i.nombre), U.corto(i.pct, 2), U.fijo(i.lb, 1), U.fijo(i.lb / 100, 2), U.fijo(i.acum, 1), '']; }), foot: [['Total', '', U.fijo(x.total, 1), U.fijo(x.total / 100, 2), '', '']],
        styles: Object.assign({}, ESTILO, { fontSize: 13, cellPadding: 3 }), headStyles: Object.assign({}, CAB, { fontSize: 10 }), footStyles: { fillColor: [253, 246, 227], textColor: [27, 24, 21], fontStyle: 'bold', fontSize: 13 }, alternateRowStyles: { fillColor: [250, 249, 245] },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right', fontStyle: 'bold', fontSize: 15, textColor: MONTE }, 3: { halign: 'right' }, 4: { halign: 'right', textColor: GRIS }, 5: { cellWidth: 16 } }, didParseCell: function (d) { if (d.section !== 'body' && d.column.index > 0 && d.column.index < 5) d.cell.styles.halign = 'right'; } });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]); doc.text('La báscula acumulada es lo que debe marcar la báscula después de echar cada ingrediente, sin vaciarla.', 12, doc.lastAutoTable.finalY + 6);
      bajar(doc, 'mezcla-' + U.norm(x.dieta).replace(/\s+/g, '-'));
    });
  };
  function renglon(doc, y, campos) { var W = doc.internal.pageSize.getWidth(), ancho = (W - 24) / campos.length; doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(27, 24, 21); doc.setDrawColor(27, 24, 21); doc.setLineWidth(0.3); campos.forEach(function (c, i) { var x = 12 + i * ancho, w = doc.getTextWidth(c + ' '); doc.text(L(c), x, y + 5); doc.line(x + w + 1, y + 5.6, x + ancho - 5, y + 5.6); }); return y + 11; }
  /* Hoja de pesaje en blanco */
  S.hojaPesaje = function (x) {
    return conLogos(function (lg) {
      var doc = nuevoPdf(false), y = encabezado(doc, lg, 'Hoja de pesaje', [x.corral ? 'Corral: ' + x.corral + ' - ' + x.filas.length + ' animales' : '']);
      y = renglon(doc, y, x.corral ? ['Fecha:', 'Tipo de pesaje:'] : ['Fecha:', 'Corral:', 'Tipo:']);
      var filas = x.filas.length ? x.filas.map(function (f, i) { return [i + 1, L(f.numero), L(f.color), L(f.ferrete), f.anterior, '', '']; }) : Array.from({ length: 22 }, function (_, i) { return [i + 1, '', '', '', '', '', '']; });
      doc.autoTable({ startY: y, margin: { left: 12, right: 12, top: 14, bottom: 14 }, head: [['', 'Número', 'Color', 'Ferrete', 'Peso anterior', 'Peso (lb)', 'Nota']], body: filas, styles: Object.assign({}, ESTILO, { fontSize: 11, cellPadding: 2.4, lineColor: [120, 116, 105], lineWidth: 0.25 }), headStyles: CAB,
        columnStyles: { 0: { cellWidth: 10, halign: 'right', textColor: GRIS }, 1: { cellWidth: 26, fontStyle: 'bold' }, 2: { cellWidth: 28 }, 3: { cellWidth: 24 }, 4: { cellWidth: 28, halign: 'right', textColor: GRIS }, 5: { cellWidth: 32 } } });
      bajar(doc, 'hoja-pesaje' + (x.corral ? '-' + U.norm(x.corral).replace(/\s+/g, '-') : ''));
    });
  };
  /* Hoja de raciones del día en blanco */
  S.hojaRaciones = function () {
    return conLogos(function (lg) {
      var c = App.C, doc = nuevoPdf(true), y = encabezado(doc, lg, 'Raciones del día', ['Para anotar en el corral y después pasar al programa'], 24), corrales = c.corrales(), filas = [];
      y = renglon(doc, y, ['Fecha:', 'Dieta:', 'Anotado por:']);
      corrales.forEach(function (k) { filas.push([L(k.nombre), String(c.enCorral(k.id, U.hoy()).length), '', '', '', '', '', '', '']); });
      for (var meta = Math.max(8, filas.length + 2); filas.length < meta;) filas.push(['', '', '', '', '', '', '', '', '']);
      doc.autoTable({ startY: y, margin: { left: 12, right: 12, bottom: 14 }, head: [[{ content: '', colSpan: 3 }, { content: 'MAÑANA', colSpan: 3, styles: { halign: 'center' } }, { content: 'TARDE', colSpan: 3, styles: { halign: 'center', fillColor: [138, 96, 10] } }], ['Corral', 'Animales según el programa', 'Animales contados', '% o libras', 'Comedero (limpio / poco / mucho)', 'Nota', '% o libras', 'Comedero (limpio / poco / mucho)', 'Nota']],
        body: filas, styles: Object.assign({}, ESTILO, { fontSize: 12, cellPadding: 4.2, lineColor: [120, 116, 105], lineWidth: 0.25, minCellHeight: 13 }), headStyles: Object.assign({}, CAB, { fontSize: 8.5 }), columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' }, 1: { cellWidth: 24, halign: 'right', textColor: GRIS }, 2: { cellWidth: 22 } } });
      bajar(doc, 'hoja-raciones');
    });
  };
  App.Salida = S;
})();
