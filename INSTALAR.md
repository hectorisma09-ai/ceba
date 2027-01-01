# Cómo instalar el programa

Se hace una sola vez. Son tres partes: la hoja de Google, el enlace y la página.

## Parte 1. La hoja de Google (donde viven los datos)

1. Entre a **sheets.google.com** con su cuenta de Google y toque **En blanco** para crear una hoja nueva.
2. Arriba a la izquierda, póngale nombre: **Control de Ceba**.
3. En el menú de arriba toque **Extensiones** y luego **Apps Script**. Se abre otra pestaña.
4. Borre todo lo que aparece escrito ahí.
5. Abra el archivo `servidor/Codigo.gs` de este repositorio, copie todo y péguelo ahí.
6. Toque el dibujo del **disquete** (Guardar).
7. Arriba, donde dice el nombre de una función, escoja **instalar** y toque **Ejecutar**.
8. Google le pide permiso: **Revisar permisos** → su cuenta → **Configuración avanzada** → **Ir a … (no seguro)** → **Permitir**.
   (Sale ese aviso porque el código es suyo y no de una empresa. Es normal.)
9. Vuelva a la hoja. Ya tiene muchas pestañas abajo. Abra la pestaña **personas**.
10. En la fila de **Héctor**, en la columna **clave**, escriba la clave que usted quiera (4 letras o números como mínimo).
    Esa clave solo queda en su hoja.

## Parte 2. El enlace de la hoja

1. En la pestaña de Apps Script toque **Implementar** → **Nueva implementación**.
2. En la ruedita escoja **Aplicación web**.
3. En **Ejecutar como** deje **Yo**. En **Quién tiene acceso** escoja **Cualquier usuario**.
4. Toque **Implementar** y copie el enlace que termina en `/exec`.
5. Ese enlace se escribe en el archivo `config.js`, entre las comillas.
   (No es una clave: sin la clave de cada persona, ese enlace no entrega nada.)

## Parte 3. La página

1. En GitHub, en este repositorio, toque **Settings** → **Pages**.
2. En **Branch** escoja la rama del programa y la carpeta **/ (root)**, y toque **Save**.
3. En un par de minutos GitHub muestra el enlace de la página. Ese es el enlace del programa.
4. Ábralo en el celular. En el menú del navegador toque **Agregar a la pantalla de inicio**: queda con el icono del toro.

## Después

- **Otras personas:** dentro del programa, en **Ajustes → Claves**, o directo en la pestaña **personas** de la hoja.
- **Copias:** se hacen solas todos los días a las 2 de la mañana, en una carpeta de su Google Drive. Se guardan las últimas 30.
- **Si se cambia el código de la hoja:** vea los pasos al final de esta guía.
- **No borre ni cambie los títulos de la primera fila** de las pestañas de la hoja.

## Cuando cambie el código de la hoja

Casi todos los arreglos llegan solos al programa. Solo cuando cambia el archivo `servidor/Codigo.gs` hay que pegarlo otra vez en la hoja. El enlace del programa no cambia.

1. Abra el archivo `servidor/Codigo.gs` de GitHub en modo "Raw", seleccione todo y cópielo.
2. En la hoja de Google: **Extensiones → Apps Script**. Borre todo lo que hay en `Código.gs`, pegue lo copiado y toque **Guardar**.
3. Arriba a la derecha: **Implementar → Administrar implementaciones** (en algunas cuentas dice **Gestionar implementaciones**).
4. Toque el **lápiz** (Editar). En **Versión** escoja **Nueva versión**. Toque **Implementar**.

No hace falta correr `instalar` otra vez ni cambiar nada en la página.
