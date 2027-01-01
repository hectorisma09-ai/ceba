# Control de Ceba

Programa para llevar el control de la ceba de ganado: animales, raciones, pesajes, sanidad, gastos, inventario, embarques y reportes.

- **La página** es este repositorio (se abre por un enlace en el celular, la tableta o la computadora).
- **Los datos** viven en una hoja de Google del dueño. Nada de servicios de pago.
- **Las claves** se guardan solo en esa hoja de Google. No están escritas en la página.

## Dónde está publicado

- El programa se abre en https://hectorisma09-ai.github.io/ceba/
- GitHub publica la página desde la rama `claude/programa-ceba`. Todo lo que se guarde en esa rama le llega solo al programa que está en uso, así que ahí solo se guarda lo que ya pasó las revisiones.
- Si cambia `servidor/Codigo.gs`, la página no basta: hay que pegar el código nuevo en la hoja de Google y sacar una versión nueva de la implementación. Los pasos están al final de `INSTALAR.md`.
- El programa guarda en cada aparato una copia de lo último que mandó la hoja (para abrir de una vez) y lo anotado que falte por confirmar. Al tocar **Salir** se borra.

## Para instalarlo

Los pasos están en [INSTALAR.md](INSTALAR.md).

## Qué hay aquí

| Carpeta o archivo | Para qué es |
| --- | --- |
| `index.html`, `css/`, `js/` | La página del programa |
| `js/calc.js` | Todas las cuentas (sección 5 del documento) |
| `servidor/Codigo.gs` | El código que se pega en la hoja de Google |
| `config.js` | El enlace de la hoja de Google |
| `IMG_3440.png`, `IMG_3465.png` | Los dos logos, tal cual |
| `vendor/` | Piezas gratis que usa la página: PDF, Excel, gráficos y las letras Fraunces e Inter |
| `js/iconos.js` | Iconos de línea (Lucide), guardados dentro del programa |
| `iconos/` | Icono de la app (el toro) y el hierro en claro para el encabezado verde |
| `pruebas/` | Revisiones automáticas |
| `Programa de control de ceba.md` | El documento con todo lo que debe hacer el programa |
| `gestion-ceba.html`, `racion-escalera.html` | Los dos programas anteriores |

## Revisiones automáticas

```
node pruebas/cuentas.test.js     # las cuentas, contra los ejemplos de la sección 5
node pruebas/servidor.test.js    # claves, perfiles, historial, devolver y copias
node pruebas/pantallas.test.js   # el programa completo en tamaño de celular, con cada perfil
```

Las pruebas usan una hoja de mentira y una clave de mentira; no tocan la hoja de verdad.
