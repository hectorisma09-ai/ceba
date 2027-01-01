/* Pantallas: Inicio, Animales, Entradas y Movimientos. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; };
  var SEXOS = [{ id: 'M', nombre: 'Macho' }, { id: 'H', nombre: 'Hembra' }];
  App.SEXOS = SEXOS;

  /* Lo anotado se ve por fecha, de lo más antiguo a lo más reciente. Con el botón de orden cada aparato lo puede voltear. */
  var LL_ORDEN = 'ceba_orden';
  App.antiguoPrimero = function () { try { return localStorage.getItem(LL_ORDEN) !== 'desc'; } catch (e) { return true; } };
  App.porFecha = function (lista, fecha) { var l = U.porFecha(lista, fecha); return App.antiguoPrimero() ? l : l.reverse(); };
  App.botonOrden = function () {
    var asc = App.antiguoPrimero();
    return h('div.orden', h('button.lnk', { type: 'button', title: 'Cambiar el orden', onclick: function () { try { localStorage.setItem(LL_ORDEN, asc ? 'desc' : 'asc'); } catch (e) {} App.pintar(); } }, icono('orden'), asc ? 'Orden: más antiguo primero' : 'Orden: más reciente primero'));
  };
  App.titulo = function (el, titulo, sub) { el.appendChild(h('h2', titulo)); if (sub) el.appendChild(h('p.sub', sub)); };
  App.editarBtn = function (accion) { return h('button.lnk', { type: 'button', onclick: function (e) { e.stopPropagation(); accion(); } }, 'Corregir'); };

  /* Para escoger varios animales de un corral. */
  App.eligeAnimales = function (o) {
    var marcados = (o.valor || []).slice(), zona = h('div.marcas'), cuenta = h('b'), q = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Buscar por número' });
    var el = h('div.campo.full', h('span.rot', o.t || 'Animales'), h('div.acciones.izq', UI.boton('Todos', function () { marcados = lista().map(function (a) { return a.id; }); ver(); cambio(); }, 'sec chico'), UI.boton('Ninguno', function () { marcados = []; ver(); cambio(); }, 'sec chico'), h('span', { style: { alignSelf: 'center' } }, cuenta)), q, zona);
    var corral = o.corral, fecha = o.fecha;
    function lista() {
      var ids = corral ? C().enCorral(corral, fecha) : C().enCeba(fecha);
      marcados.forEach(function (id) { if (ids.indexOf(id) < 0 && C().reg('animales', id)) ids = ids.concat([id]); });
      return ids.map(function (id) { return C().reg('animales', id); }).filter(Boolean).sort(function (a, b) { return U.ordenNum(a.numero, b.numero); });
    }
    function cambio() { if (o.alCambiar) o.alCambiar(marcados.slice()); }
    function ver() {
      var l = lista(), busca = U.norm(q.value); zona.innerHTML = '';
      l.filter(function (a) { return !busca || U.norm(a.numero).indexOf(busca) >= 0; }).forEach(function (a) {
        var on = marcados.indexOf(a.id) >= 0;
        zona.appendChild(h('button.marca-an' + (on ? '.on' : ''), { type: 'button', onclick: function () { var i = marcados.indexOf(a.id); if (i >= 0) marcados.splice(i, 1); else marcados.push(a.id); ver(); cambio(); } },
          h('span', '#' + (a.numero || 's/n'), h('small', [a.color, a.raza].map(function (x) { return C().nombre(x); }).filter(Boolean).join(' · ')))));
      });
      if (!l.length) zona.appendChild(h('i.gris', 'El programa no tiene animales anotados ahí ese día.'));
      cuenta.textContent = marcados.length + ' escogido' + (marcados.length === 1 ? '' : 's') + ' de ' + l.length;
    }
    q.addEventListener('input', ver); ver();
    return { el: el, get: function () { return marcados.slice(); }, todos: function () { marcados = lista().map(function (a) { return a.id; }); ver(); cambio(); }, pon: function (c, f) { corral = c; fecha = f; marcados = marcados.filter(function (id) { return lista().some(function (a) { return a.id === id; }); }); ver(); cambio(); } };
  };
  /* Opciones para escoger UN animal. */
  App.opcionesAnimal = function (corral, fecha, conId) {
    var ids = corral ? C().enCorral(corral, fecha) : C().enCeba(fecha);
    if (conId && ids.indexOf(conId) < 0) ids = ids.concat([conId]);
    return ids.map(function (id) { return C().reg('animales', id); }).filter(Boolean).sort(function (a, b) { return U.ordenNum(a.numero, b.numero); }).map(function (a) { return { id: a.id, nombre: C().rotulo(a.id) }; });
  };

  /* ================= INICIO (4.2) ================= */
  App.registrar('inicio', { t: 'Inicio', orden: 1, pintar: function (el) {
    var c = C(), hoy = U.hoy(), yo = App.yo, ceba = c.enCeba(hoy), corrales = c.corrales();
    App.titulo(el, 'Inicio', 'Hoy es ' + U.fFecha(hoy) + '.');
    /* Arriba, en grande: el resultado del último embarque (solo Dueño y Boss) y lo que cuesta cada animal por día. */
    var rac = c.racionDeHoy(hoy).filter(function (x) { return x.n > 0 || x.m || x.t; });
    var conCosto = rac.filter(function (x) { return x.costo && x.n; }), animalesHoy = U.suma(conCosto, function (x) { return x.n; });
    var costoDia = animalesHoy ? U.suma(conCosto, function (x) { return x.costo; }) / animalesHoy : null, ult = null, heroes = [];
    if (yo.dinero) {
      var emb = c.embarques().filter(function (e) { return e.tipo === 'venta' && e.completa; }); ult = emb[emb.length - 1];
      for (var i = 0; i < emb.length; i++) if (emb[i].s.fecha >= ult.s.fecha) ult = emb[i];
      heroes.push(UI.kpi('Resultado del último embarque', ult ? U.B(ult.ganancia) : '—', ult ? 'Ganancia total · ' + U.fFecha(ult.s.fecha) + ' · ' + ult.n + ' animales · ' + c.nombre(ult.v.comprador) : 'Todavía no hay embarques con los datos de la venta.', 'hero' + (ult && ult.ganancia < 0 ? ' rojo' : '')));
    }
    heroes.push(UI.kpi('Costo por animal por día', costoDia === null ? '—' : U.B(costoDia), costoDia === null ? 'Sale al anotar la ración de hoy.' : 'Comida de hoy · ' + U.corto(animalesHoy, 0) + ' animales', 'hero'));
    el.appendChild(h('div.kpis.heroes', heroes));
    /* El resto, en tarjetas más pequeñas. */
    var cl = c.costoLbGanada(ceba), chicas = [UI.kpi('Animales en la ceba', U.corto(ceba.length, 0))];
    corrales.forEach(function (k) { var n = c.enCorral(k.id, hoy).length; if (n) chicas.push(UI.kpi(k.nombre, U.corto(n, 0), 'animales')); });
    chicas.push(UI.kpi('Costo por libra ganada', cl ? U.B(cl.costo) : '—', cl ? cl.n + ' animales con dos pesos' : 'Faltan dos pesos y gastos'));
    if (ult) chicas.push(UI.kpi('Ganancia por animal', U.B(ult.porAnimal), 'Último embarque', ult.porAnimal < 0 ? 'rojo' : ''));
    el.appendChild(h('div.kpis', chicas));
    if (cl) el.appendChild(UI.nota('El costo por libra ganada es lo gastado sin contar la entrada, entre las libras ganadas.', 'chico'));
    if (yo.dinero) el.appendChild(UI.acciones(UI.boton('Ver embarques', function () { App.ir('salidas'); }, 'sec', 'salidas')));
    /* Ración de hoy */
    var si = function (v) { return v ? UI.pill('Anotada', 'verde') : UI.pill('Falta', 'rojo'); };
    el.appendChild(UI.caja('Ración de hoy', UI.tabla([{ t: 'Corral', v: function (x) { return c.nombre(x.corral); } }, { t: 'Mañana', v: function (x) { return si(x.m); } }, { t: 'Tarde', v: function (x) { return si(x.t); } },
      { t: 'Por animal', n: 1, v: function (x) { return x.costo ? U.B(x.costoAnimal) : '—'; } }], rac, { vacio: 'No hay animales anotados en los corrales.' }),
      UI.nota('“Por animal” es lo que cuesta la comida de hoy para cada animal.', 'chico'), yo.anota ? UI.boton('Anotar ración', function () { App.ir('racion', { abrir: true }); }, 'ancho', 'racion') : null));
    /* Libras ganadas por día */
    var gan = corrales.map(function (k) { return { k: k, g: c.gdpCorral(k.id, hoy) }; }).filter(function (x) { return x.g; });
    el.appendChild(UI.caja('Libras ganadas por día', UI.tabla([{ t: 'Corral', v: function (x) { return x.k.nombre; } }, { t: 'Lb por día', n: 1, v: function (x) { return h('b', U.fijo(x.g.gdp, 2)); } },
      { t: 'Pesados', n: 1, v: function (x) { return x.g.n + (x.g.porPromedio ? ' (promedio)' : ''); } }], gan, { vacio: 'Se necesitan dos pesajes para sacar las libras ganadas por día.' }),
      UI.nota('Promedio desde el último pesaje.', 'chico')));
    /* 6. Avisos */
    var av = c.pendientes(yo.perfil);
    var peso = { inventario: 0, precio: 1, revisar: 2 }, est = App.est.inicio; av.sort(function (a, b) { return peso[a.clase] - peso[b.clase]; });
    var cuantos = est.todos ? av.length : 8;
    el.appendChild(UI.caja('Avisos' + (av.length ? ' (' + av.length + ')' : ''), av.length ? h('ul.lista-avisos', av.slice(0, cuantos).map(function (a) {
      return h('li', UI.pill(a.clase === 'inventario' ? 'Se acaba' : (a.clase === 'precio' ? 'Precio' : 'Por revisar'), a.clase === 'inventario' ? 'rojo' : 'oro'), h('span', { style: { flex: '1' } }, a.texto), h('button.lnk', { type: 'button', onclick: function () { App.ir(a.ir); } }, 'Ver'));
    })) : h('div.aviso.verde', 'Todo en orden. No hay nada por revisar.'),
      av.length > 8 ? UI.boton(est.todos ? 'Ver menos' : 'Ver los ' + av.length + ' avisos', function () { est.todos = !est.todos; App.pintar(); }, 'sec ancho') : null));
  } });

  /* ================= ANIMALES (4.3) ================= */
  App.registrar('animales', { t: 'Animales', orden: 4, pintar: function (el, est) {
    var c = C(), hoy = U.hoy();
    if (est.estado === undefined) est.estado = 'ceba';
    App.titulo(el, 'Animales', 'Toque un animal para ver su ficha.');
    var q = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Buscar por número', value: est.q || '' }), zona = h('div');
    function sel(k, titulo, lista) {
      var s = h('select', { onchange: function () { est[k] = s.value; ver(); } }, h('option', { value: '' }, titulo), lista.map(function (o) { return h('option', { value: o.id }, o.nombre); }));
      s.value = est[k] || ''; return s;
    }
    el.appendChild(h('div.caja.plana', h('div.form', h('div.campo.full', q), h('div.campo', sel('corral', 'Todos los corrales', c.corrales())), h('div.campo', sel('raza', 'Todas las razas', c.lista('razas'))),
      h('div.campo', sel('color', 'Todos los colores', c.lista('colores'))), h('div.campo', sel('estado', 'Todos los estados', Object.keys(c.ESTADOS).map(function (k) { return { id: k, nombre: c.ESTADOS[k] }; }))))));
    el.appendChild(zona);
    q.addEventListener('input', function () { est.q = q.value; ver(); });
    function ver() {
      var busca = U.norm(est.q);
      var lista = DB('animales').filter(function (a) {
        if (busca && U.norm(a.numero).indexOf(busca) < 0) return false;
        var e = c.estado(a.id, hoy);
        if (est.estado && e !== est.estado) return false;
        if (est.raza && a.raza !== est.raza) return false;
        if (est.color && a.color !== est.color) return false;
        if (est.corral && (e === 'ceba' ? c.corralDe(a.id, hoy) : c.ultimoCorral(a.id)) !== est.corral) return false;
        return true;
      });
      zona.innerHTML = '';
      zona.appendChild(h('p.sub', lista.length + ' animal' + (lista.length === 1 ? '' : 'es')));
      if (!lista.length) { zona.appendChild(UI.vacio('No hay animales con esos filtros.')); return; }
      zona.appendChild(UI.porPartes(lista, function (parte) {
        return h('div.tarjetas', parte.map(function (a) {
          var e = c.estado(a.id, hoy), p = c.ultimoPeso(a.id), corral = e === 'ceba' ? c.corralDe(a.id, hoy) : c.ultimoCorral(a.id);
          return h('button.tarjeta', { type: 'button', onclick: function () { App.fichaAnimal(a.id); } },
            h('div.arriba', h('span.numero', '#' + (a.numero || 's/n')), UI.pill(c.ESTADOS[e], e === 'ceba' ? 'verde' : (e === 'muerto' ? 'rojo' : 'gris'))),
            h('div.linea2', [a.color, a.raza, a.ferrete].map(function (x) { return c.nombre(x); }).filter(Boolean).join(' · ') || 'Sin datos'),
            h('div.linea2', (c.nombre(corral) || 'Sin corral') + (p ? ' · ' + U.lb(p.peso) + ' lb' : '')));
        }));
      }, 60));
    }
    ver();
  } });

  App.fichaAnimal = function (id) {
    var c = C(), a = c.reg('animales', id), yo = App.yo, hoy = U.hoy(); if (!a) return;
    var e = c.estado(id, hoy), l = c.linea(id), g = c.gastado(id), pesos = c.pesos(id), gd = c.gdp(id);
    var dato = function (k, v) { return v ? h('tr', h('td.gris', k), h('td', h('b', v))) : null; };
    var cuerpo = [h('div.tw', h('table', h('tbody',
      dato('Número', a.numero), dato('Color', c.nombre(a.color)), dato('Raza', c.nombre(a.raza)), dato('Ferrete', c.nombre(a.ferrete)), dato('Sexo', a.sexo === 'M' ? 'Macho' : (a.sexo === 'H' ? 'Hembra' : '')),
      dato('Origen', c.nombre(a.origen)), dato('Fecha de entrada', U.fFecha(a.fechaEntrada)), dato('Peso de entrada', a.pesoEntrada ? U.lb(a.pesoEntrada) + ' lb' : ''),
      dato('Corral', c.nombre(e === 'ceba' ? c.corralDe(id, hoy) : c.ultimoCorral(id))), dato('Estado', c.ESTADOS[e] + (l.fin ? ' el ' + U.fFecha(l.fin.fecha) : '')), dato('Notas', a.notas))))];
    /* pesos */
    cuerpo.push(h('h3', 'Pesos'));
    cuerpo.push(UI.tabla([{ t: 'Fecha', v: function (p) { return U.fFecha(p.f); } }, { t: 'Pesaje', v: function (p) { return c.TIPOS_PESAJE[p.tipo] || 'Intermedio'; } }, { t: 'Peso', n: 1, v: function (p) { return U.lb(p.peso) + ' lb'; } },
      { t: 'Ganó', n: 1, v: function (p, i) { return i ? U.lb(p.peso - pesos[i - 1].peso) : '—'; } }, { t: 'Lb por día', n: 1, v: function (p, i) { var d = i ? U.dias(pesos[i - 1].f, p.f) : 0; return d ? h('b', U.fijo((p.peso - pesos[i - 1].peso) / d, 2)) : '—'; } }],
      pesos, { vacio: 'Todavía no tiene pesos.', clase: 'chica' }));
    if (gd && gd.gdp !== null) cuerpo.push(h('div.calc', h('span', 'Desde que entró ganó ', h('b', U.lb(gd.gan) + ' lb'), ' en ' + gd.dias + ' días'), h('span', h('b', U.fijo(gd.gdp, 2)), ' lb por día')));
    /* corrales */
    cuerpo.push(h('h3', 'Corrales donde ha estado'));
    cuerpo.push(UI.tabla([{ t: 'Desde', v: function (t) { return U.fFecha(t.desde); } }, { t: 'Corral', v: function (t) { return c.nombre(t.corral) || 'Sin corral'; } }], l.tramos, { clase: 'chica' }));
    /* medicinas */
    var med = [];
    DB('aplicaciones').forEach(function (ap) { if ((ap.animales || []).indexOf(id) >= 0) med.push({ f: ap.fecha, que: c.nombre(ap.paquete), det: (ap.detalle || []).map(function (x) { return c.nombre(x.p); }).join(', '), costo: c.aplicacion(ap).costoAnimal }); });
    DB('tratamientos').forEach(function (t) { if (t.animal === id) med.push({ f: t.fecha, que: c.nombre(t.producto), det: t.motivo, costo: null }); });
    med.sort(function (x, y) { return x.f < y.f ? -1 : x.f > y.f ? 1 : 0; });
    cuerpo.push(h('h3', 'Medicinas aplicadas'));
    cuerpo.push(UI.tabla([{ t: 'Fecha', v: function (m) { return U.fFecha(m.f); } }, { t: 'Qué', v: function (m) { return m.que; } }, { t: 'Detalle', v: function (m) { return m.det || ''; } }, { t: 'Costo', n: 1, v: function (m) { return m.costo === null ? '—' : U.B(m.costo); } }], med, { vacio: 'No tiene medicinas anotadas.', clase: 'chica' }));
    /* lo gastado */
    var ent = yo.dinero ? c.precioEntrada(id) : null;
    var linea = function (k, v, fuerte) { return h('tr' + (fuerte ? '.total' : ''), h('td', k), h('td.n', U.B(v))); };
    cuerpo.push(h('h3', 'Lo que lleva gastado'));
    cuerpo.push(h('div.tw', h('table.chica', h('tbody',
      yo.dinero ? h('tr', h('td', 'Precio de entrada, con gastos de compra'), h('td.n', ent === null ? UI.pill('Sin precio', 'oro') : U.B(ent))) : null,
      linea('Comida', g.comida), linea('Vacunación y paquetes', g.paquete), linea('Tratamientos sueltos', g.trat), linea('Gastos generales', g.general),
      g.muerte ? linea('Reparto por muertes en su corral', g.muerte) : null, g.inicial ? linea('Gastado antes de empezar el programa', g.inicial) : null,
      g.pasado ? h('tr', h('td', 'Pasado a los animales de su corral al morir'), h('td.n', '− ' + U.B(g.pasado).replace('− ', ''))) : null,
      yo.dinero ? linea('Total', (ent || 0) + g.total, true) : linea('Total gastado', g.total, true)))));
    if (yo.dinero && e === 'muerto') cuerpo.push(h('div.aviso.rojo', 'Pérdida por la muerte: ' + (ent === null ? 'falta el precio de entrada' : U.B(ent)) + '. Lo que llevaba gastado se repartió entre los animales que quedaban.'));
    UI.modal({ titulo: 'Animal #' + (a.numero || 's/n'), cuerpo: cuerpo, botones: [
      yo.d ? { texto: 'Borrar', clase: 'rojo sec', accion: function (m) { App.borrar('animales', id, '¿Borrar el animal #' + a.numero + '? Queda en el historial y se puede devolver.').then(function (si) { if (si) m.cerrar(); }); } } : null,
      yo.anota ? { texto: 'Corregir datos', accion: function (m) { m.cerrar(); App.editarAnimal(id); } } : null,
      { texto: 'Cerrar', clase: 'sec', accion: function (m) { m.cerrar(); } }] });
  };

  /* Campos de un animal (se usan en la ficha, en la entrada y en la manga). */
  App.camposAnimal = function (a, corto) {
    a = a || {};
    return [{ id: 'numero', t: 'Número', req: true, valor: a.numero, tipo: 'texto', ej: '101' }, App.campoLista('color', 'Color', 'colores', a.color), App.campoLista('raza', 'Raza', 'razas', a.raza), App.campoLista('ferrete', 'Ferrete', 'ferretes', a.ferrete),
      { id: 'sexo', t: 'Sexo', tipo: 'chips', opciones: SEXOS, valor: a.sexo || '', opcional: true, ancho: true }, corto ? null : { id: 'pesoEntrada', t: 'Peso de entrada (lb)', tipo: 'num', valor: a.pesoEntrada }];
  };
  App.editarAnimal = function (id) {
    var c = C(), a = c.reg('animales', id), yo = App.yo, propio = c.reg('preciosAnimal', id), ep = a.entrada ? c.reg('entradasPrecio', a.entrada) : null;
    var conPrecio = yo.d && (!ep || ep.forma === 'animal');
    var f = UI.form(App.camposAnimal(a).concat([App.campoLista('origen', 'Origen', 'origenes', a.origen), { id: 'fechaEntrada', t: 'Fecha de entrada', tipo: 'fecha', req: true, valor: a.fechaEntrada },
      App.campoLista('corral', 'Corral al que entró', 'corrales', a.corral, { req: true }), { id: 'notas', t: 'Notas', tipo: 'nota', valor: a.notas, ancho: true },
      conPrecio ? { id: 'precio', t: 'Precio de entrada (B/.)', tipo: 'dinero', valor: propio ? propio.precio : null, ayuda: 'Solo lo ven el Dueño y el Boss.' } : null,
      yo.d ? { id: 'gastadoInicial', t: 'Gastado antes de empezar el programa (B/.)', tipo: 'dinero', valor: a.gastadoInicial, ayuda: 'Para animales que ya estaban en la ceba el día del arranque. Puede quedar vacío.' } : null]));
    UI.modal({ titulo: 'Corregir animal #' + a.numero, cuerpo: [f.el, UI.nota('Para pasarlo de corral use Movimientos. Así queda la fecha del cambio.', 'chico')], botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
      var v = f.leer(); if (!v) return;
      var o = { id: id, numero: v.numero, color: v.color, raza: v.raza, ferrete: v.ferrete, sexo: v.sexo, origen: v.origen, fechaEntrada: v.fechaEntrada, corral: v.corral, pesoEntrada: v.pesoEntrada, notas: v.notas };
      if (yo.d) o.gastadoInicial = v.gastadoInicial;
      var ops = [{ t: 'animales', o: o }];
      if (conPrecio && (v.precio !== null || propio)) ops.push({ t: 'preciosAnimal', o: { id: id, precio: v.precio } });
      App.guardarConAvisos(c.avisoAnimal(o), ops).then(function (si) { if (si) { m.cerrar(); App.fichaAnimal(id); } });
    } }] });
  };

  /* ================= ENTRADA DE ANIMALES (4.4) ================= */
  var FORMAS = [{ id: 'animal', nombre: 'Por animal' }, { id: 'lote', nombre: 'Total del lote' }, { id: 'cabeza', nombre: 'Por cabeza' }];
  App.registrar('entradas', { t: 'Entradas', orden: 5, pintar: function (el, est) {
    var c = C(), yo = App.yo;
    App.titulo(el, 'Entrada de animales', 'Cada grupo que entra a la ceba se anota aquí.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('+ Anotar una entrada', function () { App.editarEntrada(null); }), yo.listas ? UI.boton('Subir desde Excel', function () { App.ir('excel', { cual: 'animales' }); }, 'sec') : null));
    if (DB('entradas').length > 1) el.appendChild(App.botonOrden());
    el.appendChild(UI.tabla([{ t: 'Fecha', v: function (e) { return U.fFecha(e.fecha); } }, { t: 'Origen', v: function (e) { return c.nombre(e.origen); } }, { t: 'Corral', v: function (e) { return c.nombre(e.corral); } },
      { t: 'Animales', n: 1, v: function (e) { return c.animalesDeEntrada(e.id).length; } },
      yo.dinero ? { t: 'Precio', n: 1, v: function (e) { var as = c.animalesDeEntrada(e.id), falta = as.some(function (a) { return c.precioEntrada(a.id) === null; }); return falta || !as.length ? UI.pill('Sin precio', 'oro') : U.B(U.suma(as, function (a) { return c.precioEntrada(a.id); })); } } : null],
      App.porFecha(DB('entradas')), { vacio: 'Todavía no hay entradas anotadas.', alTocar: function (e) { App.editarEntrada(e.id); } }));
    if (est.abrir) { est.abrir = false; App.editarEntrada(null); }
  } });

  App.editarEntrada = function (id) {
    var c = C(), yo = App.yo, nueva = !id, e = id ? c.reg('entradas', id) : { id: U.id('e'), fecha: U.hoy(), origen: '', corral: '' };
    var puede = yo.anota, ep = c.reg('entradasPrecio', e.id) || {};
    var filas = (id ? c.animalesDeEntrada(id) : []).map(function (a) { var p = c.reg('preciosAnimal', a.id); return { a: Object.assign({}, a), viejo: true, precio: p ? p.precio : null }; });
    var quitados = [];
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: e.fecha }, App.campoLista('origen', 'Origen', 'origenes', e.origen), App.campoLista('corral', 'Corral al que entran', 'corrales', e.corral, { req: true }), { id: 'nota', t: 'Nota', valor: e.nota, ancho: true }]);
    var zona = h('div'), zonaPrecio = h('div'), fp = null;
    function verFilas() {
      zona.innerHTML = '';
      zona.appendChild(h('h3', 'Animales (' + filas.length + ')'));
      var porAnimal = yo.d && fp && fp.c.forma.get() === 'animal';
      filas.forEach(function (x, i) {
        var precio = porAnimal ? h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Precio B/.', value: x.precio === null || x.precio === undefined ? '' : x.precio, oninput: function () { x.precio = U.num(precio.value); resumen(); } }) : null;
        zona.appendChild(h('div.fila-ed.peso', h('div', h('b', '#' + (x.a.numero || 's/n')), ' ', h('span.gris', [x.a.color, x.a.raza, x.a.ferrete].map(function (k) { return c.nombre(k); }).filter(Boolean).join(' · ') + (x.a.sexo ? ' · ' + (x.a.sexo === 'M' ? 'Macho' : 'Hembra') : '')),
          h('div', (x.a.pesoEntrada ? U.lb(x.a.pesoEntrada) + ' lb ' : ''), puede ? h('button.lnk', { type: 'button', onclick: function () { unAnimal(i); } }, 'Corregir') : null)),
          precio || h('span'), (puede && (!x.viejo || yo.d)) ? h('button.quitar', { type: 'button', 'aria-label': 'Quitar', onclick: function () { if (x.viejo) quitados.push(x.a.id); filas.splice(i, 1); verFilas(); resumen(); } }, icono('x')) : h('span')));
      });
      if (!filas.length) zona.appendChild(UI.vacio('Agregue los animales uno por uno.'));
      if (puede) zona.appendChild(UI.boton('+ Agregar animal', function () { unAnimal(-1); }, 'sec ancho'));
    }
    function unAnimal(i) {
      var base = i >= 0 ? filas[i].a : (filas.length ? { color: filas[filas.length - 1].a.color, raza: filas[filas.length - 1].a.raza, ferrete: filas[filas.length - 1].a.ferrete, sexo: filas[filas.length - 1].a.sexo } : {});
      var fa = UI.form(App.camposAnimal(base));
      function tomar() { var v = fa.leer(); if (!v) return null; if (i >= 0) { Object.assign(filas[i].a, v); } else filas.push({ a: Object.assign({ id: U.id('a') }, v), viejo: false, precio: null }); return v; }
      UI.modal({ titulo: i >= 0 ? 'Corregir animal' : 'Agregar animal', cuerpo: fa.el, botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } },
        i < 0 ? { texto: 'Agregar y seguir', clase: 'maiz', accion: function (m) { var v = tomar(); if (!v) return; verFilas(); resumen(); fa.c.numero.set(''); fa.c.pesoEntrada.set(''); fa.c.numero.foco(); UI.toast('Agregado #' + v.numero + '. Van ' + filas.length + '.', 'info'); } } : null,
        { texto: i >= 0 ? 'Listo' : 'Agregar', accion: function (m) { if (!tomar()) return; m.cerrar(); verFilas(); resumen(); } }] });
    }
    var res = h('div.calc');
    function resumen() {
      if (!fp) return;
      var v = { forma: fp.c.forma.get(), monto: fp.c.monto.get(), gastos: fp.c.gastos.get() }, n = filas.length || 1, extra = U.n0(v.gastos) / n, txt;
      fp.c.monto.ver(v.forma !== 'animal');
      fp.c.monto.rotulo(v.forma === 'lote' ? 'Monto de todo el lote (B/.)' : 'Monto por cabeza (B/.)');
      if (v.forma === 'lote') txt = v.monto === null ? 'Falta el monto del lote.' : 'A cada animal le tocan ' + U.B(v.monto / n + extra) + '.';
      else if (v.forma === 'cabeza') txt = v.monto === null ? 'Falta el monto por cabeza.' : 'Cada animal queda en ' + U.B(v.monto + extra) + '.';
      else { var faltan = filas.filter(function (x) { return x.precio === null || x.precio === undefined; }).length; txt = faltan ? 'Falta el precio de ' + faltan + ' animal' + (faltan > 1 ? 'es' : '') + '.' : 'Total del grupo: ' + U.B(U.suma(filas, function (x) { return x.precio; }) + U.n0(v.gastos)) + '.'; }
      res.innerHTML = ''; res.appendChild(h('span', txt, extra ? ' Incluye ' + U.B(extra) + ' de gastos de compra por animal.' : ''));
    }
    if (yo.d) {
      fp = UI.form([{ id: 'forma', t: 'Forma de poner el precio', tipo: 'chips', opciones: FORMAS, valor: ep.forma || 'lote', ancho: true, alCambiar: function () { verFilas(); resumen(); } },
        { id: 'monto', t: 'Monto (B/.)', tipo: 'dinero', valor: ep.monto, alCambiar: resumen }, { id: 'gastos', t: 'Gastos de la compra (B/.)', ayuda: 'Comisión, transporte, guías.', tipo: 'dinero', valor: ep.gastos, alCambiar: resumen }]);
      zonaPrecio.appendChild(h('div.caja', h('h3', 'Precio de entrada'), UI.nota('Esta parte solo la ve y la llena el Dueño. Los de cría propia también llevan precio.', 'chico'), fp.el, res));
    } else if (yo.b && id) {
      var as = c.animalesDeEntrada(id), tot = U.suma(as, function (a) { return c.precioEntrada(a.id) || 0; });
      zonaPrecio.appendChild(h('div.caja', h('h3', 'Precio de entrada'), h('div.calc', h('span', 'Total del grupo ', h('b', U.B(tot))))));
    }
    verFilas(); resumen();
    UI.modal({ titulo: nueva ? 'Anotar entrada' : 'Entrada del ' + U.fFecha(e.fecha), ancha: true, cuerpo: [f.el, zona, zonaPrecio], botones: [
      (!nueva && yo.d) ? { texto: 'Borrar', clase: 'rojo sec', accion: function (m) {
        var as = c.animalesDeEntrada(e.id);
        App.borrar('entradas', e.id, '¿Borrar esta entrada con sus ' + as.length + ' animales? Queda en el historial y se puede devolver.', as.map(function (a) { return { t: 'animales', id: a.id, borrar: true }; })).then(function (si) { if (si) m.cerrar(); });
      } } : null,
      { texto: puede ? 'Cancelar' : 'Cerrar', clase: 'sec', accion: function (m) { m.cerrar(); } },
      puede ? { texto: 'Guardar', accion: function (m) {
        var v = f.leer(); if (!v) return;
        if (!filas.length) { UI.toast('Agregue al menos un animal.', 'mal'); return; }
        var ops = [{ t: 'entradas', o: { id: e.id, fecha: v.fecha, origen: v.origen, corral: v.corral, nota: v.nota } }], avisos = [], vistos = [];
        filas.forEach(function (x) {
          var o = Object.assign({}, x.a, { entrada: e.id, origen: v.origen });
          if (!x.viejo) { o.fechaEntrada = v.fecha; o.corral = v.corral; }
          else if (x.a.fechaEntrada === e.fecha && v.fecha !== e.fecha) o.fechaEntrada = v.fecha;
          delete o.mod; delete o.por; if (!yo.d) delete o.gastadoInicial;
          ops.push({ t: 'animales', o: o });
          avisos = avisos.concat(c.avisoAnimal(o, vistos)); vistos.push(o);
        });
        quitados.forEach(function (qid) { ops.push({ t: 'animales', id: qid, borrar: true }); });
        if (yo.d) {
          var pv = { forma: fp.c.forma.get(), monto: fp.c.forma.get() === 'animal' ? null : fp.c.monto.get(), gastos: fp.c.gastos.get() };
          var hayPrecio = pv.monto !== null || pv.gastos !== null || (pv.forma === 'animal' && filas.some(function (x) { return x.precio !== null && x.precio !== undefined; }));
          if (hayPrecio || ep.id) ops.push({ t: 'entradasPrecio', o: { id: e.id, forma: pv.forma, monto: pv.monto, gastos: pv.gastos } });
          if (pv.forma === 'animal') filas.forEach(function (x) { if ((x.precio !== null && x.precio !== undefined) || c.reg('preciosAnimal', x.a.id)) ops.push({ t: 'preciosAnimal', o: { id: x.a.id, precio: x.precio === undefined ? null : x.precio } }); });
        }
        App.guardarConAvisos(avisos.filter(function (x, i) { return avisos.indexOf(x) === i; }), ops).then(function (si) { if (si) m.cerrar(); });
      } } : null] });
  };

  /* ================= MOVIMIENTOS (4.5) ================= */
  App.registrar('movimientos', { t: 'Movimientos', orden: 6, pintar: function (el, est) {
    var c = C(), yo = App.yo; est.tab = est.tab || 'cambios';
    App.titulo(el, 'Movimientos', 'Cambios de corral, muertes y conteos.');
    if (yo.anota) el.appendChild(UI.acciones(UI.boton('Cambio de corral', function () { App.editarCambio(null); }), UI.boton('Muerte', function () { App.editarMuerte(null); }, 'sec'), UI.boton('Conteo de corral', function () { App.editarConteo(null); }, 'sec')));
    el.appendChild(UI.pestanas([{ id: 'cambios', t: 'Cambios' }, { id: 'muertes', t: 'Muertes' }, { id: 'conteos', t: 'Conteos' }], est.tab, function (t) { est.tab = t; App.pintar(); }));
    var toca = yo.anota;
    if (DB({ cambios: 'cambios', muertes: 'muertes', conteos: 'conteos' }[est.tab] || 'cambios').length > 1) el.appendChild(App.botonOrden());
    if (est.tab === 'cambios') el.appendChild(UI.tabla([{ t: 'Fecha', v: function (x) { return U.fFecha(x.fecha); } }, { t: 'Animales', v: function (x) { var l = (x.animales || []).map(function (id) { var a = c.reg('animales', id); return a ? '#' + a.numero : '?'; }); return l.length + ': ' + l.slice(0, 8).join(', ') + (l.length > 8 ? '…' : ''); } },
      { t: 'De', v: function (x) { return c.nombre(x.de); } }, { t: 'A', v: function (x) { return c.nombre(x.a); } }, { t: 'Nota', v: function (x) { return x.nota; } }], App.porFecha(DB('cambios')), { vacio: 'No hay cambios de corral anotados.', alTocar: toca ? function (x) { App.editarCambio(x.id); } : null }));
    if (est.tab === 'muertes') el.appendChild(UI.tabla([{ t: 'Fecha', v: function (x) { return U.fFecha(x.fecha); } }, { t: 'Animal', v: function (x) { return c.rotulo(x.animal); } }, { t: 'Corral', v: function (x) { return c.nombre(c.ultimoCorral(x.animal)); } }, { t: 'Causa', v: function (x) { return c.nombre(x.causa) || 'Sin anotar'; } }, { t: 'Nota', v: function (x) { return x.nota; } },
      yo.dinero ? { t: 'Pérdida', n: 1, v: function (x) { var p = c.precioEntrada(x.animal); return p === null ? UI.pill('Sin precio', 'oro') : U.B(p); } } : null], App.porFecha(DB('muertes')), { vacio: 'No hay muertes anotadas.', alTocar: toca ? function (x) { App.editarMuerte(x.id); } : null }));
    if (est.tab === 'conteos') el.appendChild(UI.tabla([{ t: 'Fecha', v: function (x) { return U.fFecha(x.fecha); } }, { t: 'Corral', v: function (x) { return c.nombre(x.corral); } }, { t: 'Contados', n: 1, v: function (x) { return x.contados; } }, { t: 'Anotados', n: 1, v: function (x) { return c.conteo(x).anotados; } },
      { t: 'Resultado', v: function (x) { var r = c.conteo(x); return r.diferencia === 0 ? UI.pill('Cuadra', 'verde') : [UI.pill(r.texto, 'rojo'), ' ', x.revisado ? UI.pill('Revisado', 'gris') : UI.pill('Por revisar', 'oro')]; } }, { t: 'Nota', v: function (x) { return x.nota; } }],
      App.porFecha(DB('conteos')), { vacio: 'No hay conteos anotados.', alTocar: toca ? function (x) { App.editarConteo(x.id); } : null }));
  } });

  function botonesReg(tabla, reg, guardar, textoBorrar) {
    return [(reg && App.yo.d) ? { texto: 'Borrar', clase: 'rojo sec', accion: function (m) { App.borrar(tabla, reg.id, textoBorrar).then(function (si) { if (si) m.cerrar(); }); } } : null,
      { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: guardar }];
  }
  App.botonesReg = botonesReg;

  App.editarCambio = function (id) {
    var c = C(), x = id ? c.reg('cambios', id) : { id: U.id('c'), fecha: U.hoy(), de: '', a: '', animales: [] };
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: pon }, App.campoLista('de', 'Corral de donde salen', 'corrales', x.de, { req: true, alCambiar: pon, agregar: null }), App.campoLista('a', 'Corral a donde van', 'corrales', x.a, { req: true })]);
    var fechaAntes = function (v) { return U.fechaOk(v) ? U.sumaDias(v, -1) : U.hoy(); };
    /* se escoge de los que estaban en el corral el día anterior al cambio (el día del cambio ya cuentan en el nuevo) */
    var pick = App.eligeAnimales({ corral: x.de, fecha: id ? fechaAntes(x.fecha) : x.fecha, valor: x.animales });
    function pon() { var d = f.c.de.get(), fe = f.c.fecha.get(); if (d && U.fechaOk(fe)) pick.pon(d, id ? fechaAntes(fe) : fe); }
    var fn = UI.form([{ id: 'nota', t: 'Nota', valor: x.nota, ancho: true }]);
    UI.modal({ titulo: id ? 'Corregir cambio de corral' : 'Cambio de corral', ancha: true, cuerpo: [f.el, pick.el, fn.el], botones: botonesReg('cambios', id ? x : null, function (m) {
      var v = f.leer(); if (!v) return; var ids = pick.get();
      if (!ids.length) { UI.toast('Escoja al menos un animal.', 'mal'); return; }
      if (v.de === v.a) { UI.toast('El corral de salida y el de llegada son el mismo.', 'mal'); return; }
      App.guardarConAvisos(c.avisoSacar(v.de, id ? fechaAntes(v.fecha) : v.fecha, ids), [{ t: 'cambios', o: { id: x.id, fecha: v.fecha, de: v.de, a: v.a, animales: ids, nota: fn.c.nota.get() } }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };

  App.editarMuerte = function (id) {
    var c = C(), x = id ? c.reg('muertes', id) : { id: U.id('m'), fecha: U.hoy(), animal: '', causa: '' };
    var corralIni = id ? c.ultimoCorral(x.animal) : '';
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: pon }, { id: 'corral', t: 'Corral', tipo: 'lista', vacio: 'Toda la ceba', opciones: c.corrales(corralIni), valor: corralIni, alCambiar: pon },
      { id: 'animal', t: 'Animal', tipo: 'lista', req: true, ancho: true, opciones: [], valor: x.animal }, App.campoLista('causa', 'Causa', 'causasMuerte', x.causa, { vacio: 'Sin anotar' }), { id: 'nota', t: 'Nota', tipo: 'nota', valor: x.nota, ancho: true }]);
    function pon() { var fe = f.c.fecha.get(); if (!U.fechaOk(fe)) return; f.c.animal.opciones(App.opcionesAnimal(f.c.corral.get(), id ? U.sumaDias(fe, -1) : fe, f.c.animal.get() || x.animal), f.c.animal.get() || x.animal); }
    pon();
    UI.modal({ titulo: id ? 'Corregir muerte' : 'Anotar muerte', cuerpo: f.el, botones: botonesReg('muertes', id ? x : null, function (m) {
      var v = f.leer(); if (!v) return;
      var otra = DB('muertes').some(function (o) { return o.id !== x.id && o.animal === v.animal; });
      if (otra) { UI.toast('Ese animal ya tiene una muerte anotada.', 'mal'); return; }
      App.guardar([{ t: 'muertes', o: { id: x.id, fecha: v.fecha, animal: v.animal, causa: v.causa, nota: v.nota } }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };

  App.editarConteo = function (id) {
    var c = C(), x = id ? c.reg('conteos', id) : { id: U.id('k'), fecha: U.hoy(), corral: '', contados: null };
    var res = h('div.calc');
    var f = UI.form([{ id: 'fecha', t: 'Fecha', tipo: 'fecha', req: true, valor: x.fecha, alCambiar: ver }, App.campoLista('corral', 'Corral', 'corrales', x.corral, { req: true, alCambiar: ver, agregar: null }),
      { id: 'contados', t: 'Animales contados', tipo: 'entero', req: true, valor: x.contados, alCambiar: ver, grande: true }, { id: 'nota', t: 'Nota', valor: x.nota, ancho: true },
      (id && c.conteo(x).diferencia !== 0) ? { id: 'revisado', t: '¿Ya se revisó la diferencia?', tipo: 'chips', opciones: [{ id: 'no', nombre: 'Por revisar' }, { id: 'si', nombre: 'Ya se revisó' }], valor: x.revisado ? 'si' : 'no', ancho: true } : null]);
    function ver() {
      var v = { fecha: f.c.fecha.get(), corral: f.c.corral.get(), contados: f.c.contados.get() }; res.innerHTML = '';
      if (!v.corral || !U.fechaOk(v.fecha)) return;   /* sin datos, la caja de la cuenta no se muestra */
      var r = c.conteo(v);
      res.appendChild(h('span', 'El programa tiene anotados ', h('b', r.anotados)));
      if (v.contados !== null) res.appendChild(h('span' + (r.diferencia ? '.alerta' : ''), r.diferencia ? r.texto + '. Queda “por revisar”.' : 'Cuadra.'));
    }
    ver();
    UI.modal({ titulo: id ? 'Corregir conteo' : 'Conteo de corral', cuerpo: [f.el, res, UI.nota('El conteo no cambia los números por sí solo. Si falta o sobra, hay que anotar la muerte, el cambio o la entrada que falte.', 'chico')], botones: botonesReg('conteos', id ? x : null, function (m) {
      var v = f.leer(); if (!v) return;
      App.guardar([{ t: 'conteos', o: { id: x.id, fecha: v.fecha, corral: v.corral, contados: v.contados, anotados: c.conteo(v).anotados, nota: v.nota, revisado: v.revisado === 'si' } }]).then(function (si) { if (si) m.cerrar(); });
    }) });
  };
})();
