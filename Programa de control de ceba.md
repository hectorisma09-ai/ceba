# Programa de control de ceba

30 dic 2026 · @Hector

Este documento describe completo el programa que hay que construir. Está escrito para dárselo a Claude Code. Todo lo que dice aquí ya fue acordado con el dueño.

## 1. Para qué es y quién lo usa

El programa lleva el control completo de una ceba de ganado estabulado en Panamá: animales, raciones de cada día, pesajes, medicinas, gastos, inventario de alimento y ganancia de cada embarque.

Junta en uno solo dos programas que el dueño ya tiene y quiere mejorar: “Gestión Ceba” y “Ración Escalera”. Esos dos archivos HTML son la base de la que se parte.

Lo usan cuatro tipos de persona:

- **Dueño (Héctor):** anota, revisa y decide. Es el único que ve y hace todo.
- **Boss (el papá del dueño):** mira todo, incluida la ganancia. No anota.
- **Encargado:** anota y corrige el trabajo diario, los gastos y las facturas.
- **Colaboradores (empleados):** anotan en el celular lo que hacen en los corrales y en la manga. También tienen hojas impresas.

Se usa en la finca con el celular y en la casa con computadora o iPad, varias personas a la vez. Lo que alguien anota en un aparato lo ven los demás en menos de medio minuto, sin tener que hacer nada.

Medidas que usa el programa:

- Peso en libras. Los ingredientes también se muestran en quintales (1 quintal = 100 libras).
- Dinero en balboas (B/.), con dos decimales.
- Fechas en día/mes/año.
- Todo en español sencillo, sin palabras técnicas en la pantalla.

## 2. Cómo debe verse y dónde se guardan los datos

El dueño ya tiene un programa para su minisúper, hecho con Claude Code, y este debe parecerse en todo lo siguiente. Si el dueño comparte ese programa, se toma como modelo.

- Se abre con un enlace, desde celular, iPad y computadora. No se instala nada.
- La página se publica en GitHub. Los datos se guardan en una hoja de Google del dueño. No hay mensualidades ni servicios de pago.
- Perfiles con clave. La pantalla de entrada solo pide la clave y nunca muestra qué perfiles existen.
- La clave se revisa del lado de la hoja de Google, no en la página, porque la página la puede abrir cualquiera que tenga el enlace.
- Lo que un perfil no puede ver no se le manda a su aparato. No basta con esconderlo en la pantalla.
- La pantalla se actualiza sola cada 15 a 30 segundos para mostrar lo que anotaron los demás.
- Si algo no se pudo guardar (por ejemplo, se fue la señal), el programa lo dice claro, deja lo escrito en la pantalla y permite volver a intentar. Nunca muestra “guardado” si no se guardó.
- Letras grandes, botones grandes y claros, y nada se sale de la pantalla en el celular.
- Reportes en PDF y en Excel.
- Copia de seguridad automática todos los días.

### Los logos

Los logos son muy importantes para el dueño y deben quedar perfectos. Son dos archivos PNG con fondo transparente, que están en el proyecto “Ceba”:

| Logo | Archivo | Cómo es | Dónde va |
| --- | --- | --- | --- |
| Hierro de la finca (I9) | IMG\_3440.png, 1024 × 1024 | Una “D” tipo herradura con “I9” adentro, verde oscuro con borde dorado | A la izquierda |
| Toro de la ceba | IMG\_3465.png, 1231 × 1231 | Toro tribal de cuerpo entero, dorado | A la derecha |

Reglas de los logos:

1. Se usan los archivos originales tal como están. No se redibujan, no se les cambia el color, no se recortan y no se estiran. Siempre conservan su proporción.
2. Van los dos juntos, grandes: el hierro I9 a la izquierda y el toro a la derecha, con el nombre del programa en el centro.
3. Aparecen en la pantalla de entrada, en el encabezado del programa, en todos los reportes PDF y en todas las hojas para imprimir.
4. Cada logo va siempre sobre un fondo donde se vea bien. El hierro I9 es verde oscuro, así que nunca va sobre fondo verde oscuro: va sobre blanco o crema.
5. En el papel deben salir nítidos, sin bordes borrosos ni cuadros blancos alrededor.
6. Los colores del programa salen de los logos: verde oscuro `#0e3b2e` y dorado `#e5a11b`, sobre fondo claro.

## 3. Qué puede hacer cada perfil

Hay cuatro perfiles: Dueño, Boss, Encargado y Colaborador. El dueño crea y cambia las claves. Cada persona tiene su propia clave y su nombre, para que el historial diga quién hizo cada cambio. Puede haber varias personas en un mismo perfil.

| Qué | Dueño | Boss | Encargado | Colaborador |
| --- | --- | --- | --- | --- |
| Ver inicio, animales, raciones, pesajes, medicinas, gastos e inventario | Sí | Sí | Sí | Sí |
| Ver el precio de entrada o de compra del ganado | Sí | Sí | No | No |
| Ver ventas, precios de venta, compradores y ganancia | Sí | Sí | No | No |
| Anotar y corregir raciones, pesajes, medicinas aplicadas, muertes, cambios de corral y conteos | Sí | No | Sí | Sí |
| Anotar y corregir gastos y facturas | Sí | No | Sí | Sí |
| Anotar los animales que entran y los que salen (sin precios) | Sí | No | Sí | Sí |
| Poner el precio de entrada y los datos de la venta | Sí | No | No | No |
| Agregar y renombrar en las listas de trabajo (tipos de gasto, proveedores, ingredientes, productos, razas, colores, corrales) | Sí | No | Sí | No |
| Crear o cambiar dietas y sus porcentajes | Sí | No | No | No |
| Crear o cambiar “Vacunación de entrada” y “Reaplicación” | Sí | No | No | No |
| Crear o cambiar compradores | Sí | No | No | No |
| Subir datos desde Excel | Sí | No | Sí | No |
| Borrar | Sí | No | No | No |
| Ver el historial de cambios y devolver un cambio | Sí | No | No | No |
| Crear claves y cambiar ajustes | Sí | No | No | No |
| Sacar reportes en PDF y Excel | Todos | Todos | Los que no llevan precios de ganado ni ganancia | Los que no llevan precios de ganado ni ganancia |

Puntos que hay que cuidar:

- El Encargado y el Colaborador nunca ven la ganancia, la venta ni los precios de compra del ganado. Ni en pantallas, ni en reportes, ni en Excel.
- El Colaborador anota y corrige, pero no borra. El Encargado edita, pero tampoco borra.
- El Boss ve todo lo que ve el dueño, menos el historial de cambios y las claves.

## 4. Las pantallas, una por una

En todas las pantallas vale lo mismo: todo registro se puede editar, todo lo que se escoge sale de una lista que el dueño maneja, y cada pantalla muestra solo lo que ese perfil puede ver.

### 4.1 Entrada

Los dos logos, el nombre del programa y un solo campo para la clave. No muestra nombres de perfiles ni de personas. Con la clave correcta entra directo a Inicio.

### 4.2 Inicio

Muestra, de arriba hacia abajo:

1. **Animales hoy:** total en la ceba y cuántos hay en cada corral.
2. **Ración de hoy:** por cada corral, si ya se anotó la mañana y la tarde, y cuánto costó por animal.
3. **Libras ganadas por día:** promedio desde el último pesaje, por corral.
4. **Costo por libra ganada.**
5. **Último embarque:** ganancia total y por animal. Solo lo ven el Dueño y el Boss.
6. **Avisos:** cosas “por revisar”, ingredientes que se están acabando, entradas sin precio (solo Dueño) y conteos que no cuadran.

### 4.3 Animales

Lista de animales con buscador por número y filtros por corral, raza, color y estado. Al tocar un animal se abre su ficha.

De cada animal se guarda:

- Número. Puede cambiar, aunque es raro, y puede repetirse en otro animal.
- Color, raza y ferrete. Con estos tres más el número se distingue un animal de otro.
- Sexo (macho o hembra).
- Origen (cría propia, subasta u otro de la lista).
- Fecha de entrada, peso de entrada y corral actual.
- Estado: en ceba, vendido, muerto o salió a cría.
- Notas.

El programa le pone a cada animal una identificación interna que nunca cambia y que no se muestra. Así, si se cambia el número o hay dos con el mismo número, no se mezclan.

La ficha del animal muestra su historia: pesos, corrales donde ha estado, medicinas aplicadas y lo que lleva gastado (comida, medicinas y gastos generales). El precio de entrada solo lo ven el Dueño y el Boss.

### 4.4 Entrada de animales

Se anota un grupo de entrada:

- Fecha, origen y corral al que entran.
- Los animales, uno por uno o subidos desde Excel: número, color, raza, ferrete, sexo y peso.

La parte del precio solo la ve y la llena el Dueño. Escoge una de tres formas:

- **Por animal:** un monto distinto para cada uno.
- **Total del lote:** un solo monto para todo el grupo, que se reparte en partes iguales.
- **Por cabeza:** el mismo monto para cada animal del grupo.

Los animales de cría propia también llevan precio de entrada. Si la compra tuvo gastos (comisión, transporte, guías), se anota el total, se reparte en partes iguales entre los animales del grupo y se suma a su precio de entrada.

Si alguien anota la entrada y el Dueño aún no pone el precio, queda un aviso en su Inicio: “entrada sin precio”.

### 4.5 Movimientos

- **Cambio de corral:** fecha, uno o varios animales, corral de donde salen y corral a donde van.
- **Muerte:** fecha, animal, causa (de una lista) y nota.
- **Conteo de corral:** fecha, corral y cuántos animales se contaron. El programa muestra cuántos tiene anotados y la diferencia. Si no cuadra, queda como “por revisar”. El conteo no cambia los números por sí solo.

Con las entradas, cambios, muertes y salidas, el programa sabe cuántos animales hay en cada corral cada día.

### 4.6 Ración del día

Se anota una ración por turno. Lleva:

- Fecha y turno (mañana o tarde).
- Dieta, escogida de la lista.
- Corrales que comieron esa ración. Pueden ser uno o varios, y la combinación cambia de un día a otro.
- Animales de cada corral. El número sale solo, y se puede corregir a mano para esa ración si no cuadra con lo que hay en el corral.
- Forma de anotar, a escoger en cada ración: **por porcentaje** (el porcentaje que se echó de la ración completa) o **por libras** (el total de libras de la mezcla). El programa calcula lo otro.
- Comedero, opcional y de un solo toque por corral: “limpio”, “sobró poco” o “sobró mucho”.

Al guardar muestra: libras totales, libras de cada ingrediente, costo total y costo por animal. La mañana y la tarde juntas pueden pasar de 100%.

### 4.7 Dietas, ración escalera y hoja de mezcla

Solo el Dueño crea y cambia dietas. Cada dieta lleva:

- Nombre libre (por ejemplo R1, R3, “finalización”).
- Libras por animal al 100%.
- Ingredientes con su porcentaje. Deben sumar 100%.

Al lado de cada dieta se ve su costo por libra con los precios de hoy. Si el Dueño cambia una dieta, el cambio vale desde ese día: las raciones ya anotadas se quedan con la receta que tenían.

**Ración escalera:** se escoge la dieta y la cantidad de animales, y sale una tabla con las libras de cada ingrediente y el total para cada nivel, del 25% al 65% de 5 en 5. El Dueño puede cambiar desde dónde, hasta dónde y el salto.

**Hoja de mezcla:** un solo nivel, con libras, quintales y báscula acumulada por ingrediente.

Las dos se imprimen en tamaño carta, aprovechando toda la hoja, con números grandes y claros, los porcentajes resaltados con color y las libras con decimales.

### 4.8 Pesajes

Cada pesaje lleva fecha, corral y tipo (entrada, intermedio o salida). Se pesa al entrar, después cuando se puede, y otra vez al salir. Hay tres formas de anotar:

- **En la manga, animal por animal:** se escribe el número, el programa muestra el animal (o los animales) con ese número y se escribe el peso. Botones grandes, pensado para usar con una mano.
- **Desde Excel:** con la plantilla fija del programa (fecha, corral, número, color, raza, ferrete, peso). Antes de guardar muestra lo que va a entrar y marca lo que no coincide.
- **Pesaje por promedio:** cuando no hay pesos individuales. Se anota fecha, corral, cantidad de animales y peso promedio, y cuenta como un pesaje más en la historia del corral.

Si el número no existe, o lo tienen dos animales, el programa avisa y deja escoger: elegir el animal correcto (muestra color, raza y ferrete), crear un animal nuevo, o guardarlo como “por revisar”.

### 4.9 Sanitario

Tiene tres partes:

- **Paquetes:** “Vacunación de entrada” y “Reaplicación”. Funcionan como una dieta: el Dueño arma la lista de productos y la dosis por animal. El Dueño puede crear más paquetes y cambiarles el nombre.
- **Aplicar un paquete:** fecha, paquete, y a quiénes se aplicó (un corral completo o una lista de animales). El programa muestra el costo por animal, calculado con el precio de cada producto. El Dueño puede corregir ese monto a mano. El costo se le carga a esos animales.
- **Tratamiento suelto:** para un animal con dolor, infección u otro problema. Se anota fecha, animal, producto y motivo. No lleva precio: el dinero entra por la factura.

Cada producto de la lista lleva: nombre, presentación, cuántas dosis trae, días de retiro (opcional) y una marca que dice si se cobra por paquete o por factura.

### 4.10 Facturas y gastos

Toda compra y todo gasto se anota aquí. Cada factura lleva fecha, proveedor, monto y nota. Según lo que sea, el programa hace una cosa distinta:

| Qué se compró | Qué se anota además | Qué hace el programa |
| --- | --- | --- |
| Ingrediente de comida | Ingrediente, cantidad y precio | Pone el precio desde esa fecha y sube el inventario. No suma al costo, porque el costo lo cuenta la ración. |
| Producto de un paquete sanitario | Producto, cantidad y precio | Pone el precio por dosis desde esa fecha. Queda solo como registro. No suma al costo, porque el costo lo cuenta la aplicación. |
| Medicina para tratamientos sueltos | Si es para toda la ceba o para un corral | Suma al costo. Se reparte en partes iguales entre los animales que había ese día. |
| Gasto general (diésel, luz, trabajadores y otros) | Tipo de gasto y el período que cubre (por defecto, el mes) | Suma al costo. Se reparte entre todos los animales de la ceba según los días que estuvo cada uno. |

De diésel, luz y trabajadores se anota solo la parte que le toca a la ceba. En la finca no hay gasto de agua.

Los gastos de comprar ganado (comisión, transporte, guías de entrada) y los de vender (guías y transporte de salida) no van aquí: van en la entrada y en la salida de los animales, y solo los ve el Dueño.

### 4.11 Inventario

Muestra cuánto queda de cada ingrediente, en libras y en quintales, y para cuántos días alcanza.

- Arranca con un **inventario inicial**: un día el Dueño mete cuánto hay de cada cosa, y de ahí el programa sigue calculando solo.
- Sube con cada factura de ingrediente.
- Baja con cada ración, según las libras de cada ingrediente.
- **Conteo real:** cuando se mide lo que hay de verdad, se anota y el programa guarda la diferencia.
- Avisa cuando a un ingrediente le quedan pocos días (7 por defecto, y se puede cambiar por ingrediente).

### 4.12 Salidas y embarques

Cada salida es un embarque. Hay dos tipos: **venta** a un comprador, y **salida a cría** (el animal se queda en la finca para cría o se va a otra finca).

Primera parte, la anota cualquiera que pueda anotar:

- Fecha y tipo de salida.
- Los animales que salen, escogidos del corral.
- Peso en pie de cada animal, pesado en la finca.

El peso en finca de cada animal queda guardado también como su pesaje de salida.

Segunda parte, solo la ve y la llena el Dueño:

- Comprador (un matadero o el minisúper).
- Peso del grupo al llegar al matadero.
- Libras en canal. Se puede escribir el total, o la lista de canales una por una y el programa las suma. No se amarra cada canal a un animal, porque el matadero no dice cuál es cuál.
- Precio por libra en canal. Es uno solo para todo el embarque.
- Lo pagado en guías y en transporte, y lo que el comprador devolvió de eso (puede ser cero).
- Número de la factura del matadero.

Al meter los datos de la factura, la venta se toma como pagada. El programa no lleva cuentas por cobrar.

El minisúper de la familia es un comprador más, con su propio precio por libra en canal. Sus salidas son de 1 a 3 animales cada 2 o 3 días, así que esta pantalla debe ser rápida para embarques pequeños.

En una salida a cría, el precio de salida es opcional. Si se pone, sale ganancia o pérdida. Si se deja vacío, el animal solo se lleva lo gastado.

### 4.13 Reportes

Una pantalla para escoger el reporte, las fechas y los filtros, verlo en pantalla y sacarlo en PDF o Excel. Los reportes están en la sección 7.

### 4.14 Listas

Aquí se agregan, se renombran y se quitan las opciones que después solo se escogen:

- Corrales, razas, colores, ferretes y orígenes.
- Tipos de gasto y proveedores.
- Ingredientes y productos sanitarios.
- Causas de muerte.
- Compradores, dietas y paquetes sanitarios (solo el Dueño).

No hay límite de cantidad en ninguna lista. Renombrar algo lo cambia en todos lados. Si se quita algo que ya se usó, deja de salir para escoger, pero los registros viejos lo conservan.

Listas con las que arranca:

- Corrales: Lote 1, Lote 2, Lote 3, Lote 4.
- Razas: Brahman, Cruzado.
- Colores: Blanco, Rojo, Negro, Amarillo, Azulejo, Chocolate, Pintado.
- Ferrete: DID.
- Tipos de gasto: Diésel, Luz, Trabajadores, Medicamentos.

### 4.15 Subir desde Excel

El programa da una plantilla fija para cada cosa que se puede subir: animales, pesajes, raciones y facturas. Al subir un archivo muestra primero lo que va a entrar, marca lo que no coincide y guarda solo cuando la persona confirma. Respeta el orden de las filas del archivo.

El programa no lee fotos. Las fotos de la libreta se pasan a Excel fuera del programa y luego se sube el Excel.

### 4.16 Historial, claves y copias (solo el Dueño)

- **Historial de cambios:** cada cosa que se crea, se cambia o se borra queda anotada con fecha, hora, quién lo hizo, y cómo estaba antes y después. Cada cambio tiene un botón “Devolver”.
- **Claves:** crear personas, darles perfil y clave, y cambiarlas.
- **Ajustes:** los límites de los avisos y los días de aviso del inventario.
- **Copias de seguridad:** una copia automática de la hoja de Google cada día, guardando las últimas 30, y un botón para hacer una copia en el momento.

## 5. Las cuentas que hace el programa

La idea que manda en todas las cuentas: cada balboa se cuenta una sola vez. Los números de los ejemplos son inventados, solo para mostrar la cuenta.

### 5.1 Precio de entrada de un animal

- Por animal: se anota B/. 650 para ese animal.
- Total del lote: B/. 13,000 para 20 animales. A cada uno le tocan 13,000 ÷ 20 = B/. 650.
- Por cabeza: B/. 650 para cada uno de los 20.
- Gastos de la compra: se compran 10 animales y se gastan B/. 120 en comisión, transporte y guías. A cada uno se le suman 120 ÷ 10 = B/. 12. Un animal de B/. 650 queda con entrada de B/. 662.

### 5.2 Precio de un ingrediente según el día

Vale el precio de la última factura con fecha igual o anterior al día de la ración. Un precio nuevo no cambia los días pasados.

Ejemplo: el maíz estaba a B/. 14.00 el quintal (B/. 0.14 la libra). El 11 de marzo llega una factura a B/. 15.50. Las raciones hasta el 10 de marzo se calculan con 14.00 y las del 11 en adelante con 15.50.

### 5.3 Costo por libra de una dieta

Se suma, por cada ingrediente, su porcentaje por su precio por libra.

| Ingrediente | Porcentaje | Precio por libra | Aporta |
| --- | --- | --- | --- |
| Maíz | 60% | B/. 0.14 | B/. 0.084 |
| Soya | 10% | B/. 0.30 | B/. 0.030 |
| Melaza | 10% | B/. 0.08 | B/. 0.008 |
| Paca | 20% | B/. 0.05 | B/. 0.010 |
| **Dieta** | **100%** |  | **B/. 0.132 por libra** |

### 5.4 Ración anotada por porcentaje

Libras = animales × libras por animal al 100% × porcentaje.

Ejemplo: dieta de 27.5 libras por animal, corral con 50 animales.

- Mañana al 40%: 50 × 27.5 × 0.40 = 550 libras.
- Tarde al 60%: 50 × 27.5 × 0.60 = 825 libras.
- Día completo: 1,375 libras.
- De las 550 libras de la mañana: maíz 330, soya 55, melaza 55 y paca 110.

### 5.5 Ración anotada por libras

Porcentaje = libras de la mezcla ÷ (animales × libras por animal al 100%).

Ejemplo: anotan 600 libras para 50 animales con la dieta de 27.5. La ración completa sería 1,375 libras. 600 ÷ 1,375 = 43.6%.

### 5.6 Costo de comida por animal por día

Costo de la ración = libras × costo por libra de la dieta ese día. Se divide entre los animales que comieron.

Ejemplo con lo anterior: mañana 550 × 0.132 = B/. 72.60. Tarde 825 × 0.132 = B/. 108.90. Día: B/. 181.50. Entre 50 animales: B/. 3.63 por animal ese día.

Si el número de animales se corrigió a mano en la ración, las libras se calculan con ese número. El costo se reparte entre los animales que el programa tiene anotados en esos corrales, y la ración queda “por revisar” hasta que se arregle la diferencia.

### 5.7 Una ración para varios corrales

Las libras y el costo se reparten según los animales de cada corral.

Ejemplo: una mezcla de 1,100 libras para Lote 1 (30 animales) y Lote 2 (50 animales). Son 80 animales, a 13.75 libras cada uno. Lote 1 recibe 412.5 libras y Lote 2 recibe 687.5. La mezcla cuesta 1,100 × 0.132 = B/. 145.20: B/. 54.45 para Lote 1 y B/. 90.75 para Lote 2.

### 5.8 Animales en un corral cada día

El programa lo calcula con entradas, cambios de corral, muertes y salidas.

Ejemplo: el Lote 1 arranca con 30. El día 6 entran 10 y quedan 40. El día 9 muere uno y quedan 39. El día 12 salen 3 y quedan 36. La ración de cada día usa el número de ese día.

### 5.9 Costo de “Vacunación de entrada” y “Reaplicación”

Precio por dosis = precio del frasco ÷ dosis que trae. El costo por animal es la suma de los productos del paquete.

| Producto | Frasco | Dosis | Por animal |
| --- | --- | --- | --- |
| Vacuna | B/. 60 | 50 | B/. 1.20 |
| Desparasitante | B/. 45 | 30 | B/. 1.50 |
| Vitamina | B/. 80 | 40 | B/. 2.00 |
| **Paquete** |  |  | **B/. 4.70** |

Si se aplica a 40 animales: 40 × 4.70 = B/. 188, cargados a esos 40. Las facturas de esos productos quedan solo como registro.

### 5.10 Tratamientos sueltos

La factura se reparte en partes iguales entre los animales del corral escogido (o de toda la ceba) ese día.

Ejemplo: factura de B/. 25 en antibiótico para el Lote 2, que tiene 50 animales. A cada uno se le suman B/. 0.50.

### 5.11 Gastos generales

Se reparten entre todos los animales de la ceba según los días que estuvo cada uno en el período del gasto.

Ejemplo: la luz de marzo fue B/. 310. Hubo 200 animales los 31 días: 200 × 31 = 6,200 días de animal. 310 ÷ 6,200 = B/. 0.05 por animal por día. Un animal que estuvo los 31 días carga B/. 1.55. Uno que entró el día 21 estuvo 11 días y carga B/. 0.55.

Si un gasto se anota cuando un animal ya salió, igual se le carga por los días que estuvo, y la ganancia de ese embarque se actualiza sola. El reporte del embarque muestra la fecha de la última actualización.

### 5.12 Muerte de un animal

- Su precio de entrada va aparte, como pérdida.
- Lo que llevaba gastado en comida, medicinas y gastos generales se reparte en partes iguales entre los animales que quedan en su corral ese día. No se cuenta otra vez como pérdida.

Ejemplo: muere un animal con entrada de B/. 662 y B/. 138 gastados. La pérdida es B/. 662. En su corral quedan 46 animales: a cada uno se le suman 138 ÷ 46 = B/. 3.00.

Si el animal muerto era el último de su corral, lo gastado se reparte entre todos los animales de la ceba ese día.

### 5.13 Lo que lleva gastado un animal

Es la suma de todo lo que se le ha cargado.

| Concepto | Monto |
| --- | --- |
| Precio de entrada, con gastos de compra | B/. 662.00 |
| Comida: 120 días a B/. 3.63 | B/. 435.60 |
| Vacunación de entrada | B/. 4.70 |
| Tratamientos sueltos | B/. 0.50 |
| Gastos generales: 120 días a B/. 0.05 | B/. 6.00 |
| Reparto por una muerte en su corral | B/. 3.00 |
| **Total** | **B/. 1,111.80** |

### 5.14 Libras ganadas por día

(Peso de ahora − peso anterior) ÷ días entre los dos pesajes. Para un corral se saca el promedio de sus animales.

Ejemplo: entra con 500 libras y 120 días después pesa 860. Ganó 360 libras: 360 ÷ 120 = 3.00 libras por día.

### 5.15 Costo por libra ganada

Lo gastado sin contar el precio de entrada, entre las libras ganadas.

Ejemplo con el mismo animal: 1,111.80 − 662.00 = B/. 449.80 gastados. 449.80 ÷ 360 libras = B/. 1.25 por libra ganada.

### 5.16 Embarque: rendimiento y ganancia

Ejemplo: salen 10 animales a un matadero.

| Dato | Cuenta | Resultado |
| --- | --- | --- |
| Peso en finca | Suma de los 10 pesos | 8,600 lb |
| Peso en matadero | Lo da el matadero | 8,342 lb |
| Merma del viaje | (8,600 − 8,342) ÷ 8,600 | 3.0% |
| Libras en canal | Lo da el matadero | 4,730 lb |
| Rendimiento en canal | 4,730 ÷ 8,600 | 55.0% |
| Promedio en canal | 4,730 ÷ 10 | 473 lb por animal |
| Venta | 4,730 × B/. 2.60 | B/. 12,298.00 |
| Guías y transporte | Pagó B/. 180, le devolvieron B/. 100 | − B/. 80.00 |
| Lo gastado en los 10 animales | Suma de sus totales | − B/. 11,118.00 |
| **Ganancia del embarque** | 12,298 − 80 − 11,118 | **B/. 1,100.00** |
| **Ganancia por animal** | 1,100 ÷ 10 | **B/. 110.00** |

El rendimiento se calcula con el peso en finca. El reporte muestra también el rendimiento contra el peso en matadero (4,730 ÷ 8,342 = 56.7%).

La ganancia se puede ver por embarque, sumada por mes y sumada por comprador.

### 5.17 Salida a cría

- Sin precio: el animal sale con lo que lleva gastado (por ejemplo B/. 900). No cuenta como ganancia ni como pérdida.
- Con precio: si se le pone B/. 1,000 y llevaba B/. 900, la ganancia es B/. 100.

### 5.18 Resultado general de la ceba en un período

Ganancia de los embarques + ganancia de las salidas a cría con precio − pérdidas por muertes.

Ejemplo de un mes: dos embarques con B/. 1,100 y B/. 640 de ganancia, y una muerte con B/. 662 de pérdida. Resultado: 1,100 + 640 − 662 = B/. 1,078.

### 5.19 Inventario y días que alcanza

Existencia = inventario inicial + compras − lo usado en raciones, corregido por los conteos reales. Días que alcanza = existencia ÷ uso promedio por día de los últimos 7 días.

Ejemplo: hay 200 quintales de maíz (20,000 libras). Hoy las raciones usan 1,200 libras y quedan 18,800. Cuando queden 6,000 libras: 6,000 ÷ 1,200 = 5 días, y el programa avisa “maíz para 5 días”.

### 5.20 Conteo de corral

Diferencia = animales contados − animales anotados.

Ejemplo: el programa tiene 50 en el Lote 2 y se cuentan 49. Muestra “falta 1” y lo deja “por revisar”.

### 5.21 Comparar dietas

Para cada corral, entre dos pesajes seguidos en los que comió una sola dieta, se saca libras ganadas por día y costo de comida por libra ganada.

Ejemplo: con R2 ganaron 2.6 libras por día a B/. 3.20 de comida por día: 3.20 ÷ 2.6 = B/. 1.23 por libra. Con R3 ganaron 3.0 libras por día a B/. 3.63: 3.63 ÷ 3.0 = B/. 1.21 por libra. R3 sale mejor.

Si entre los dos pesajes el corral comió más de una dieta, ese período se muestra como “mezclado” y no se le atribuye a ninguna.

### 5.22 Animales atrasados

Lista de los animales ordenada de menos a más libras ganadas por día. Se marca como atrasado el que gana menos del 70% del promedio de su corral (el Dueño puede cambiar ese porcentaje).

Ejemplo: el corral promedia 3.0 libras por día. Un animal gana 1.8, que es el 60%. Sale marcado.

### 5.23 Comparar compradores

Por cada comprador: número de embarques y de animales, rendimiento en canal promedio, merma del viaje, precio promedio por libra en canal, guías y transporte no devueltos, y ganancia por animal.

## 6. Avisos antes de guardar algo raro

El programa avisa, dice qué le parece raro y ofrece dos botones: “Corregir” y “Guardar así”. Nunca impide guardar. Si la persona guarda así, queda anotado en el historial. El Dueño puede cambiar los límites en Ajustes.

| Aviso | Cuándo salta |
| --- | --- |
| Peso raro | El animal pesa menos que en el pesaje anterior, o ganó más de 6 libras por día desde el anterior |
| Ración rara | Las libras por animal cambian más de 20% contra el mismo turno del día anterior en ese corral, o el día pasa de 120% |
| Ración repetida | Ya hay una ración anotada para ese corral, ese día y ese turno |
| Animales distintos | El número de animales puesto a mano en la ración no es el que tiene anotado el programa |
| Precio raro | Un ingrediente o producto cambia más de 20% contra su factura anterior |
| Monto raro | Un gasto es más del doble o menos de la mitad del promedio de los últimos 3 de ese tipo |
| Factura repetida | Mismo proveedor, misma fecha y mismo monto que otra |
| Animal repetido | Mismo número, ferrete y color que otro animal que está en la ceba |
| No cuadra | Se quieren sacar de un corral más animales de los que tiene |
| Dieta incompleta | Los porcentajes de la dieta no suman 100% |

## 7. Reportes y hojas para imprimir

Todos salen en PDF y en Excel, con los dos logos arriba, el nombre del reporte, las fechas que cubre y la fecha en que se sacó. Se escoge el rango de fechas y, donde aplique, corral, dieta o comprador. Los PDF deben quedar bien arreglados, con tablas claras y gráficos, listos para imprimir en tamaño carta.

| Reporte | Qué trae | Quién lo ve |
| --- | --- | --- |
| Embarque | Animales, pesos en finca y en matadero, merma, libras en canal, rendimiento, venta, guías y transporte, lo gastado y la ganancia. Uno solo, o sumados por mes o por comprador | Dueño y Boss |
| Compradores | Comparación entre mataderos y minisúper | Dueño y Boss |
| Resultado general | Ganancia de embarques, salidas a cría y pérdidas por muertes en el período | Dueño y Boss |
| Pesajes por corral | Evolución del peso entre pesajes (1.º, 2.º, 3.º), libras ganadas por día, comparación por raza, animales atrasados y números que no coinciden entre pesajes | Todos |
| Comida | Consumo y costo por día, por corral y por animal; total usado de cada ingrediente; comparación de dietas; comedero | Todos |
| Gastos | Por tipo y por mes | Todos |
| Inventario | Existencia, entradas, salidas, conteos y días que alcanza | Todos |
| Sanitario | Qué se aplicó, a quién, cuándo, y días de retiro | Todos |
| Muertes | Fecha, animal, causa y corral. La pérdida en dinero solo la ven Dueño y Boss | Todos |

En los reportes con gráficos, el Dueño escoge cuáles gráficos quiere incluir. Las tablas respetan el orden en que se anotaron los datos, salvo que se pida ordenar.

Hojas para imprimir, tamaño carta, con los dos logos:

1. **Ración escalera** de una dieta para un número de animales.
2. **Hoja de mezcla** de un nivel.
3. **Hoja de pesaje** en blanco para anotar a mano: número, color, raza, ferrete y peso.
4. **Hoja de raciones del día** en blanco para que el trabajador anote a mano: fecha, turno, dieta, corrales, animales, porcentaje o libras, y comedero.

## 8. Reglas que nunca se pueden romper

1. **Cada balboa se cuenta una sola vez.** La comida cuenta por la ración, no por la factura. Los paquetes sanitarios cuentan por la aplicación, no por la factura. Los tratamientos sueltos y los gastos generales cuentan por la factura. Lo que comió un animal muerto no se vuelve a contar como pérdida.
2. **El pasado no cambia solo.** Un precio nuevo o un cambio en una dieta vale desde su fecha. Las raciones y costos de días anteriores quedan como estaban.
3. **Solo el Dueño borra.** Y lo borrado no desaparece: queda en el historial y se puede devolver.
4. **Todo cambio queda en el historial**, con fecha, hora, quién lo hizo, y cómo estaba antes y después. Solo el Dueño lo ve.
5. **La pantalla nunca muestra qué perfiles existen.** Solo pide la clave.
6. **El Encargado y los Colaboradores nunca ven la ganancia, la venta ni los precios de compra del ganado.** Ni en pantalla, ni en reportes, ni en Excel, y esos datos no se mandan a su aparato.
7. **Nada se pierde en silencio.** Si algo no se guardó, el programa lo dice y deja volver a intentar.
8. **Todo registro se puede editar.** Nadie tiene que borrar algo y volver a hacerlo por no poder corregirlo.
9. **Nada está limitado.** Se puede agregar la cantidad que se quiera de corrales, dietas, ingredientes, tipos de gasto, compradores y demás, y renombrarlos o quitarlos.
10. **Dos animales no se mezclan por tener el mismo número.** El número puede cambiar y puede repetirse. El programa nunca junta ni reemplaza un animal solo por el número: pregunta.
11. **Los avisos avisan, no bloquean.** Siempre se puede guardar después de confirmar.
12. **Los datos son del Dueño.** Viven en su hoja de Google. No hay mensualidades ni servicios de pago.
13. **Copia de seguridad todos los días**, sin que nadie tenga que acordarse.
14. **Las libras de las raciones llevan decimales.** No se redondean a números enteros.
15. **Se lee bien en el celular.** Letras grandes, botones grandes, nada se sale de la pantalla.
16. **Los logos van perfectos**, según las reglas de la sección 2.
17. **Se respeta el orden en que se anotaron o subieron los datos**, salvo que la persona pida ordenar.

## 9. Lo necesario para empezar y lo que queda para después

### Primera etapa

Todo lo descrito en las secciones 1 a 8. Se construye en este orden, y cada paso debe quedar funcionando antes de seguir con el otro:

1. **La base:** hoja de Google, claves y perfiles, historial, copias de seguridad, listas y logos.
2. **Los animales:** animales, entradas, movimientos y pesajes, con subida desde Excel.
3. **La comida:** dietas, ración del día, ración escalera, hoja de mezcla, facturas de ingredientes e inventario.
4. **Sanitario y gastos:** paquetes, aplicaciones, tratamientos sueltos y gastos generales.
5. **Salidas y resultados:** embarques, compradores, ganancia, pantalla de Inicio completa y reportes.

Datos con los que arranca el programa, que el Dueño entrega:

- Los animales que hay hoy en cada corral, en la plantilla de Excel.
- El inventario inicial de cada ingrediente.
- Las dietas que usa y los precios actuales de los ingredientes.
- Los productos de “Vacunación de entrada” y “Reaplicación”, con sus dosis y precios.
- Los pesajes viejos que tiene en libretas y en Excel, en la plantilla.

Para los animales que ya están en la ceba el día del arranque, el Dueño puede poner un monto de “gastado hasta hoy” además del precio de entrada. Si no lo pone, sus costos se cuentan desde el día del arranque.

### Segunda etapa

- Costo de medicina por cada animal tratado, en vez de repartirlo por factura.
- Enlace con el programa del minisúper, para que el animal que sale de la ceba aparezca allá como compra.
- Enlace con el programa de la lechería.
- Anotar sin señal y que se suba solo cuando vuelva.
- Inventario de productos sanitarios.
- Fotos de las facturas.

### Lo que el Dueño decidió no incluir

- Aviso de días de retiro al armar un embarque. Los días de retiro solo se muestran en el reporte sanitario.
- Cuentas por cobrar o control de pagos. La venta se toma como pagada al meter la factura.
- Peso meta para la venta y proyección de fecha de salida.
- Lectura de fotos dentro del programa, porque requiere un servicio de pago.
