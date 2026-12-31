/* Pantallas: Listas, y lo que es solo del Dueño: Historial, Claves, Ajustes y Copias. */
(function () {
  'use strict';
  var C = function () { return App.C; }, DB = function (t) { return App.DB[t] || []; };

  /* ================= LISTAS (4.14) ================= */
  var LISTAS = [['corrales', 'Corrales'], ['razas', 'Razas'], ['colores', 'Colores'], ['ferretes', 'Ferretes'], ['origenes', 'Orígenes'], ['proveedores', 'Proveedores'], ['tiposGasto', 'Tipos de gasto'], ['causasMuerte', 'Causas de muerte']];
  App.LISTAS = LISTAS;
  App.registrar('listas', { t: 'Listas', orden: 13, ver: function (yo) { return yo.d || yo.b || yo.e; }, pintar: function (el) {
    var c = C(), yo = App.yo;
    App.titulo(el, 'Listas', yo.listas ? 'Las opciones que salen para escoger. Si le cambia el nombre a una, cambia en todo lo anotado.' : 'Las opciones que salen para escoger.');
    LISTAS.forEach(function (L) {
      var items = DB('listas').filter(function (x) { return x.lista === L[0] && (x.activo !== false || yo.d); });
      el.appendChild(UI.caja(L[1], items.length ? h('div', items.map(function (x) {
        return h('span.chip' + (x.activo === false ? '.inactivo' : ''), x.nombre, yo.listas && x.activo !== false ? h('button.ren', { type: 'button', 'aria-label': 'Cambiar nombre de ' + x.nombre, onclick: function () { renombrar(x, L[1]); } }, icono('lapiz')) : null,
          yo.d ? h('button', { type: 'button', 'aria-label': (x.activo === false ? 'Volver a usar ' : 'Quitar ') + x.nombre, onclick: function () { quitar(x, L); } }, icono(x.activo === false ? 'devolver' : 'x')) : null);
      })) : h('p.sub', 'Todavía no hay ninguna.'), yo.listas ? UI.boton('+ Agregar', function () { App.agregarALista(L[0], 'Agregar a ' + L[1].toLowerCase()); }, 'sec chico') : null));
    });
    el.appendChild(UI.caja('Ingredientes', UI.tabla([{ t: 'Ingrediente', v: function (i) { return h('b', i.nombre); } }, { t: 'Precio hoy (quintal)', n: 1, v: function (i) { var p = c.precioIng(i.id, U.hoy()); return p === null ? UI.pill('Sin precio', 'oro') : U.B(p * 100); } },
      { t: 'Aviso de inventario', n: 1, v: function (i) { return U.corto(i.diasAviso === null || i.diasAviso === undefined ? c.aj('diasInventario') : i.diasAviso, 0) + ' días'; } }], DB('ingredientes').filter(function (i) { return i.activo !== false; }), { vacio: 'Todavía no hay ingredientes.', alTocar: yo.listas ? function (i) { App.editarIngrediente(i.id); } : null }),
      yo.listas ? UI.boton('+ Agregar ingrediente', function () { App.editarIngrediente(null); }, 'sec chico') : null));
    el.appendChild(UI.caja('Productos sanitarios', UI.nota(DB('productos').filter(function (p) { return p.activo !== false; }).map(function (p) { return p.nombre; }).join(' · ') || 'Todavía no hay productos.'), UI.boton('Ver productos', function () { App.ir('sanitario', { tab: 'prod' }); }, 'sec chico')));
    if (yo.dinero) el.appendChild(UI.caja('Compradores', UI.tabla([{ t: 'Comprador', v: function (p) { return h('b', p.nombre); } }, { t: 'Precio normal por lb en canal', n: 1, v: function (p) { return U.B(p.precioLb); } }], DB('compradores').filter(function (p) { return p.activo !== false; }), { vacio: 'Todavía no hay compradores.', alTocar: yo.d ? function (p) { App.editarComprador(p.id); } : null }),
      yo.d ? UI.boton('+ Agregar comprador', function () { App.editarComprador(null); }, 'sec chico') : null));
  } });
  function renombrar(x, titulo) {
    var f = UI.form([{ id: 'nombre', t: 'Nombre', req: true, valor: x.nombre, ancho: true }]);
    UI.modal({ titulo: 'Cambiar nombre', chica: true, cuerpo: [f.el, UI.nota('Cambia en todo lo que ya está anotado con este nombre.', 'chico')], botones: [{ texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
      var v = f.leer(); if (!v) return; var otro = C().buscaLista(x.lista, v.nombre);
      if (otro && otro.id !== x.id) { UI.toast('Ya hay otro con ese nombre en ' + titulo.toLowerCase() + '.', 'mal'); return; }
      App.guardar([{ t: 'listas', o: { id: x.id, nombre: v.nombre } }]).then(function (si) { if (si) m.cerrar(); });
    } }] });
  }
  function quitar(x, L) {
    if (x.activo === false) { App.guardar([{ t: 'listas', o: { id: x.id, activo: true } }], { exito: 'Vuelve a salir para escoger ✓' }); return; }
    var hay = L[0] === 'corrales' ? C().enCorral(x.id, U.hoy()).length : 0;
    UI.confirmar((hay ? 'Ojo: ' + x.nombre + ' tiene ' + hay + ' animales hoy. ' : '') + '¿Quitar “' + x.nombre + '” de la lista? Ya no sale para escoger, pero lo anotado con ese nombre se queda igual.', { si: 'Quitar', peligro: true }).then(function (si) { if (si) App.guardar([{ t: 'listas', o: { id: x.id, activo: false } }], { exito: 'Quitado de la lista.' }); });
  }
  App.editarIngrediente = function (id) {
    return new Promise(function (ok) {
      var c = C(), p = id ? c.reg('ingredientes', id) : { id: U.id('in'), activo: true }, hecho = false;
      var f = UI.form([{ id: 'nombre', t: 'Nombre del ingrediente', req: true, valor: p.nombre, ancho: true }, { id: 'precioInicial', t: 'Precio para empezar, por quintal (B/.)', tipo: 'dinero', valor: p.precioInicial, ayuda: 'Solo mientras no haya una factura de este ingrediente.' },
        { id: 'diasAviso', t: 'Avisar cuando queden (días)', tipo: 'entero', valor: p.diasAviso, ayuda: 'Vacío: lo normal (' + c.aj('diasInventario') + ' días).' }]);
      UI.modal({ titulo: id ? 'Corregir ingrediente' : 'Nuevo ingrediente', cuerpo: f.el, alCerrar: function () { if (!hecho) ok(null); }, botones: [
        (id && App.yo.d) ? { texto: 'Quitar', clase: 'rojo sec', accion: function (m) { UI.confirmar('¿Quitar ' + p.nombre + ' de la lista? Lo ya anotado se queda igual.', { si: 'Quitar' }).then(function (si) { if (si) App.guardar([{ t: 'ingredientes', o: { id: p.id, activo: false } }]).then(function (g) { if (g) m.cerrar(); }); }); } } : null,
        { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
          var v = f.leer(); if (!v) return; var otro = DB('ingredientes').filter(function (q) { return q.id !== p.id && U.norm(q.nombre) === U.norm(v.nombre) && q.activo !== false; })[0];
          if (otro) { UI.toast('Ya hay un ingrediente con ese nombre.', 'mal'); return; }
          App.guardar([{ t: 'ingredientes', o: { id: p.id, nombre: v.nombre, precioInicial: v.precioInicial, diasAviso: v.diasAviso, activo: true } }]).then(function (si) { if (si) { hecho = true; m.cerrar(); ok(p.id); } });
        } }] });
    });
  };

  /* ================= SOLO DEL DUEÑO (4.16) ================= */
  var TABLAS = { animales: 'Animal', entradas: 'Entrada de animales', entradasPrecio: 'Precio de una entrada', preciosAnimal: 'Precio de un animal', cambios: 'Cambio de corral', muertes: 'Muerte', conteos: 'Conteo de corral', raciones: 'Ración', pesajes: 'Pesaje', aplicaciones: 'Paquete aplicado',
    tratamientos: 'Tratamiento', facturas: 'Factura o gasto', inventario: 'Inventario', salidas: 'Salida', ventas: 'Datos de venta', listas: 'Lista', ingredientes: 'Ingrediente', productos: 'Producto', dietas: 'Dieta', paquetes: 'Paquete', compradores: 'Comprador', personas: 'Persona', ajustes: 'Ajuste' };
  var ACCIONES = { crear: 'Anotó', cambiar: 'Corrigió', borrar: 'Borró', devolver: 'Devolvió' };
  var PERFILES = [{ id: 'd', nombre: 'Dueño' }, { id: 'b', nombre: 'Boss' }, { id: 'e', nombre: 'Encargado' }, { id: 'c', nombre: 'Colaborador' }];
  var AJ = [['nombrePrograma', 'Nombre del programa (va entre los dos logos)', 'texto'], ['limPesoDia', 'Peso raro: avisar si gana más de (lb por día)', 'num'], ['limRacionPct', 'Ración rara: avisar si cambia más de (%) contra el día anterior', 'num'], ['limRacionDia', 'Ración rara: avisar si el día pasa de (%)', 'num'],
    ['limPrecioPct', 'Precio raro: avisar si cambia más de (%)', 'num'], ['diasInventario', 'Inventario: avisar cuando queden (días)', 'num'], ['pctAtrasado', 'Animal atrasado: si gana menos de (%) del promedio de su corral', 'num'], ['escDesde', 'Ración escalera: desde (%)', 'num'], ['escHasta', 'Ración escalera: hasta (%)', 'num'], ['escPaso', 'Ración escalera: de cuánto en cuánto (%)', 'num']];
  function valor(k, v) {
    var c = C();
    if (v === null || v === undefined || v === '') return '(vacío)';
    if (v === true) return 'sí'; if (v === false) return 'no';
    if (/^(fecha|desde|hasta|fechaEntrada)$/.test(k) && U.fechaOk(v)) return U.fFecha(v);
    if (k === 'animal' && c.reg('animales', v)) return c.rotulo(v);
    if (k === 'animales' && Array.isArray(v)) return v.length + ' animales';
    if (k === 'turno') return c.TURNOS[v] || v;
    if (k === 'perfil') { var p = PERFILES.filter(function (x) { return x.id === v || x.nombre === v; })[0]; return p ? p.nombre : v; }
    if (typeof v === 'object') { var t = JSON.stringify(v); return t.length > 70 ? t.slice(0, 70) + '…' : t; }
    if (typeof v === 'string') { var n = c.nombre(v); return n === '(quitado)' ? v : n; }
    return typeof v === 'number' ? U.corto(v, 4) : String(v);
  }
  function resumen(tabla, o) {
    if (!o) return ''; var c = C();
    if (tabla === 'animales') return '#' + (o.numero || 's/n');
    if (tabla === 'ajustes') { var aj = AJ.filter(function (x) { return x[0] === o.id; })[0]; return (aj ? aj[1] : o.id) + ': ' + valor('valor', o.valor); }
    if (o.nombre) return o.nombre;
    var p = []; if (o.fecha) p.push(U.fFecha(o.fecha)); if (o.animal) p.push(c.rotulo(o.animal)); if (o.corral) p.push(c.nombre(o.corral)); if (o.peso) p.push(U.lb(o.peso) + ' lb'); if (o.monto) p.push(U.B(o.monto)); if (o.dieta) p.push(c.nombre(o.dieta)); if (Array.isArray(o.animales)) p.push(o.animales.length + ' animales');
    return p.join(' · ');
  }
  function diferencias(a, d) {
    var l = []; Object.keys(d || {}).forEach(function (k) { if (k === 'id' || k === 'borrado') return; var x = a ? a[k] : undefined, y = d[k]; if (JSON.stringify(x === undefined ? null : x) !== JSON.stringify(y === undefined ? null : y) && !((x === null || x === '' || x === undefined) && (y === null || y === ''))) l.push({ k: k, a: valor(k, x), d: valor(k, y) }); });
    return l;
  }
  App.registrar('mas', { t: 'Ajustes', orden: 20, ver: function (yo) { return yo.d; }, pintar: function (el, est) {
    est.tab = est.tab || 'hist';
    if (est.fresco) { est.fresco = false; est.h = null; est.c = null; }      /* al entrar, se trae lo último */
    App.titulo(el, 'Ajustes del dueño', 'Historial, claves, ajustes y copias. Esto solo lo ve el dueño.');
    el.appendChild(UI.pestanas([{ id: 'hist', t: 'Historial' }, { id: 'claves', t: 'Claves' }, { id: 'ajustes', t: 'Ajustes' }, { id: 'copias', t: 'Copias' }], est.tab, function (t) { est.tab = t; est.h = null; est.c = null; App.pintar(); }));
    ({ hist: historial, claves: claves, ajustes: ajustes, copias: copias })[est.tab](el, est);
  } });

  function historial(el, est) {
    var zona = h('div'); el.appendChild(UI.acciones(UI.boton('Actualizar', function () { est.h = null; cargar(0); }, 'sec chico'))); el.appendChild(zona);
    function cargar(desde) {
      if (!desde) zona.innerHTML = ''; zona.appendChild(h('p.cargando', 'Buscando el historial…'));
      Api.pedir('historial', { desde: desde, cuantos: 80 }).then(function (r) { est.h = { filas: (desde && est.h ? est.h.filas : []).concat(r.filas), total: r.total }; pintar(); }, function (e) { zona.innerHTML = ''; zona.appendChild(h('div.aviso.rojo', 'No se pudo traer el historial: ' + e.aviso)); });
    }
    function devolver(txt, datos) {
      UI.confirmar(txt, { si: 'Devolver', titulo: 'Devolver un cambio' }).then(function (si) { if (!si) return;
        var velo = h('div.velo', h('div.velo-caja', 'Devolviendo…')); document.body.appendChild(velo);
        Api.pedir('devolver', datos).then(function () { velo.remove(); UI.toast('Devuelto ✓', 'ok'); est.h = null; return Api.sync().catch(function () {}); }, function (e) { velo.remove(); UI.alerta(e.aviso, 'NO se devolvió'); }).then(function () { if (!est.h && App.seccion === 'mas') App.pintar(); });
      });
    }
    function pintar() {
      zona.innerHTML = ''; var H = est.h; zona.appendChild(h('p.sub', 'Van ' + H.total + ' cambios anotados. Lo más nuevo sale arriba.'));
      if (!H.filas.length) zona.appendChild(UI.vacio('Todavía no hay cambios.'));
      var grupos = {};
      H.filas.forEach(function (x) {
        var dif = x.accion === 'cambiar' || x.accion === 'devolver' ? diferencias(x.antes, x.despues) : [], primeroDelGrupo = x.grupo && !grupos[x.grupo]; if (x.grupo) grupos[x.grupo] = 1;
        zona.appendChild(h('div.caja.plana', { style: { marginBottom: '10px' } }, h('div', h('b', (ACCIONES[x.accion] || x.accion) + ': ' + (TABLAS[x.tabla] || x.tabla)), ' ', h('span', resumen(x.tabla, x.despues || x.antes)), ' ', x.devuelto ? UI.pill('Devuelto', 'gris') : null, x.grupo ? UI.pill('Subida de Excel', 'oro') : null),
          h('div.sub.chico', U.fHora(x.fecha) + ' · ' + x.persona + ' (' + x.perfil + ')'),
          dif.length ? h('ul.cambio', dif.slice(0, 12).map(function (d) { return h('li', d.k + ': ', h('span.a', d.a), ' → ', h('span.d', d.d)); })) : null,
          x.nota ? h('div.aviso', { style: { margin: '6px 0 0' } }, x.nota) : null,
          (!x.devuelto && x.accion !== 'devolver') ? h('div.acciones.izq', UI.boton('Devolver este cambio', function () { devolver('¿Devolver este cambio? ' + (x.accion === 'crear' ? 'Lo anotado se quita.' : (x.accion === 'borrar' ? 'Lo borrado vuelve a aparecer.' : 'Vuelve a como estaba antes.')), { id: x.id }); }, 'sec chico'),
            primeroDelGrupo ? UI.boton('Devolver toda la subida', function () { devolver('¿Devolver TODA esa subida de Excel? Se quita todo lo que entró con ella.', { grupo: x.grupo }); }, 'rojo sec chico') : null) : null));
      });
      if (H.filas.length < H.total) zona.appendChild(UI.boton('Ver más antiguos', function () { cargar(H.filas.length); }, 'sec ancho'));
    }
    if (est.h) pintar(); else cargar(0);
  }

  function claves(el) {
    el.appendChild(UI.nota('Cada persona entra con su propia clave. La pantalla de entrada nunca muestra quiénes tienen clave.'));
    el.appendChild(UI.acciones(UI.boton('+ Agregar persona', function () { persona(null); })));
    el.appendChild(UI.tabla([{ t: 'Nombre', v: function (p) { return h('b', p.nombre); } }, { t: 'Perfil', v: function (p) { var x = PERFILES.filter(function (q) { return q.id === p.perfil; })[0]; return x ? x.nombre : p.perfil; } }, { t: 'Clave', v: function (p) { return p.clave ? 'Tiene clave' : UI.pill('Sin clave', 'rojo'); } },
      { t: 'Estado', v: function (p) { return p.activo === false ? UI.pill('No puede entrar', 'gris') : UI.pill('Puede entrar', 'verde'); } }], DB('personas'), { alTocar: function (p) { persona(p.id); } }));
    el.appendChild(UI.nota('Las claves se guardan en la hoja de Google, en la pestaña “personas”. También las puede escribir o cambiar directo ahí.', 'chico'));
  }
  function persona(id) {
    var p = id ? C().reg('personas', id) : { id: U.id('pe'), perfil: 'c', activo: true };
    var f = UI.form([{ id: 'nombre', t: 'Nombre', req: true, valor: p.nombre, ancho: true }, { id: 'perfil', t: 'Perfil', tipo: 'chips', opciones: PERFILES, valor: p.perfil, ancho: true },
      { id: 'clave', t: id ? 'Clave nueva (vacío: se queda la que tiene)' : 'Clave', tipo: 'clave', req: !id, ayuda: 'Mínimo 4 letras o números. Cada persona una distinta.', ancho: true },
      { id: 'activo', t: 'Puede entrar', tipo: 'chips', opciones: [{ id: 'si', nombre: 'Sí' }, { id: 'no', nombre: 'No' }], valor: p.activo === false ? 'no' : 'si' }]);
    UI.modal({ titulo: id ? 'Corregir persona' : 'Agregar persona', cuerpo: f.el, botones: [id ? { texto: 'Borrar', clase: 'rojo sec', accion: function (m) { App.borrar('personas', p.id, '¿Borrar a ' + p.nombre + '? Ya no podrá entrar.').then(function (si) { if (si) m.cerrar(); }); } } : null,
      { texto: 'Cancelar', clase: 'sec', accion: function (m) { m.cerrar(); } }, { texto: 'Guardar', accion: function (m) {
        var v = f.leer(); if (!v) return; var o = { id: p.id, nombre: v.nombre, perfil: v.perfil, activo: v.activo !== 'no' }; if (v.clave) o.clave = v.clave;
        App.guardar([{ t: 'personas', o: o }]).then(function (si) { if (si) m.cerrar(); });
      } }] });
  }

  function ajustes(el) {
    var c = C(), f = UI.form(AJ.map(function (a) { return { id: a[0], t: a[1], tipo: a[2], valor: c.aj(a[0]), ancho: true, req: true }; }));
    el.appendChild(UI.caja(null, f.el, UI.acciones(UI.boton('Guardar ajustes', function () {
      var v = f.leer(); if (!v) return;
      var ops = AJ.filter(function (a) { return JSON.stringify(v[a[0]]) !== JSON.stringify(C().aj(a[0])); }).map(function (a) { return { t: 'ajustes', o: { id: a[0], valor: v[a[0]] } }; });
      if (!ops.length) { UI.toast('No cambió nada.', 'info'); return; }
      App.guardar(ops).then(function (si) { if (si) window.location.reload(); });
    }))));
    el.appendChild(UI.nota('Los avisos nunca impiden guardar: solo preguntan si se quiere corregir o guardar así.', 'chico'));
  }

  function copias(el, est) {
    var zona = h('div'); el.appendChild(UI.nota('Todos los días a las 2 de la mañana se guarda sola una copia de toda la hoja en su Google Drive. Se guardan las últimas 30.'));
    var btn = UI.boton('Hacer una copia ahora', function () { UI.espera(btn, Api.pedir('copiaAhora')).then(function (r) { est.c = r; UI.toast('Copia hecha ✓', 'ok'); pintar(); }, function (e) { UI.alerta(e.aviso, 'NO se hizo la copia'); }); });
    el.appendChild(UI.acciones(btn)); el.appendChild(zona);
    function pintar() {
      zona.innerHTML = ''; var r = est.c;
      zona.appendChild(h('div.aviso' + (r.automatica ? '.verde' : '.rojo'), r.automatica ? 'La copia de todos los días está activa. Carpeta en su Drive: “' + r.carpeta + '”.' : 'La copia de todos los días NO está activa. En la hoja de Google abra el menú Ceba y toque “Instalar o actualizar”.'));
      zona.appendChild(UI.tabla([{ t: 'Copia', v: function (x) { return x.nombre; } }, { t: 'Hecha el', v: function (x) { return U.fHora(x.fecha); } }], r.copias, { vacio: 'Todavía no hay copias.' }));
    }
    if (est.c) pintar(); else { zona.appendChild(h('p.cargando', 'Buscando las copias…')); Api.pedir('copias').then(function (r) { est.c = r; pintar(); }, function (e) { zona.innerHTML = ''; zona.appendChild(h('div.aviso.rojo', 'No se pudo ver las copias: ' + e.aviso)); }); }
  }
})();
