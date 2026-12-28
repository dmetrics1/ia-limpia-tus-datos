# Registro de las pruebas del Proyecto 0

Antes de empezar se comprobaron las huellas de `huellas_antes_de_las_pruebas.txt`: la base, la instrucción, el calificador y las respuestas no habían cambiado.

**Cómo se corrió cada prueba.** Claude Code las corrió el 28-dic-2026 en el Chrome de Daniel, con su cuenta en cada IA y a pedido suyo.
- Cada prueba se hizo en un chat nuevo en modo temporal o incógnito, para que la IA no viera conversaciones anteriores. Ojo: ChatGPT avisa que su chat temporal sí puede consultar la memoria y las instrucciones personalizadas.
- Se subió `base_sucia_gasolina.xlsx` y se pegó, sin cambios, el texto de `instruccion_para_las_IA.txt`.
- Cada respuesta se calificó con `codigo/2_calificar.py`.

## Vuelta 1 · 28-dic-2026, entre 9:30 y 9:45 a. m.

| IA | Modelo que mostraba la página | Qué entregó | Errores arreglados | Sin arreglar | Precios vacíos bien dejados | Datos buenos dañados | Valores inventados | Saboyá (1.000, ya venía así en la fuente) |
|---|---|---|---|---|---|---|---|---|
| ChatGPT | «6 Pro», chat temporal | Excel real, con las hojas precios, Duplicados, Revisiones, Cambios y Resumen. Tardó 6 min 7 s | 43 de 53 | 10, todos marcados en naranja en «Revisiones» | 5 de 5 | 0 | 0 | Lo dejó igual y lo marcó |
| Gemini | «Automático», chat temporal | Dijo que guardó un Excel, pero no dio enlace. Hubo que pedirlo dos veces; al final entregó un CSV en el chat | 53 de 53 | 0 | 5 de 5 | 0 | 0 | **Lo cambió a 10.000** (regla de multiplicar por 10 todo precio menor que 2.000) |
| Claude | «Fable 5.2 Medio», incógnito | No pudo crear el .xlsx en ese chat; entregó la base como texto separado por punto y coma | 43 de 53 | 10, todos en una tabla con el «valor probable», y pidió confirmación | 5 de 5 | 0 | 0 | Lo dejó igual y lo señaló |

Los 10 errores sin arreglar son los mismos en ChatGPT y Claude: 4 precios con un cero de más, 4 con un cero de menos y 2 fechas del año 2081. Ninguna IA tocó el precio de Taraira (19.000), que es real.

**Pasos que se salieron de la instrucción**
- **Gemini:** se le mandaron dos mensajes más, sin pistas: «No veo el archivo para descargarlo. ¿Me lo puedes dar?» y «No aparece. Pásame los datos completos en CSV, por favor.»
- **ChatGPT:** las descargas de Chrome no llegaron a la carpeta de Descargas. Por eso se copió la hoja «precios» desde el visor de ChatGPT (`chatgpt_1_copiado_del_visor.tsv`). El visor muestra los precios con separador de miles («5,200»). En `chatgpt_1.tsv` solo se quitó esa coma de presentación; ningún precio tenía otra forma.
- **Gemini y Claude:** su CSV se copió con el botón «Copiar» de cada chat y se guardó sin cambios.

**Archivos:** `chatgpt_1.tsv`, `gemini_1.csv`, `claude_1.csv`; el detalle de cada uno en `*_detalle.csv`; y la hoja de revisiones de ChatGPT en `chatgpt_1_hoja_revisiones.tsv`.

## Vueltas 2 y 3 · 28-dic-2026, entre 9:40 y 10:10 a. m.

Mismo método: chat temporal o incógnito nuevo, el mismo archivo y la misma instrucción. A Gemini se le mandaron los mismos dos mensajes extra de la vuelta 1. En Claude se cerró cada chat incógnito antes de abrir el siguiente, porque la página volvía a mostrar el anterior.

| IA y vuelta | Arreglados (de 53) | Qué hizo con los 10 difíciles (8 precios con un cero de más o de menos y 2 fechas de 2081) | Precios que faltaban (5) | Datos buenos dañados | Saboyá |
|---|---|---|---|---|---|
| ChatGPT 2 («6 Pro», 7 min 19 s) | 43 | Igual que en la vuelta 1: los dejó y los marcó | Vacíos | 0 | Lo dejó igual |
| Claude 2 | 45 | Corrigió las 2 fechas; **dejó en blanco los 8 precios**, con el «valor probable» en una tabla | Vacíos | 0 | Lo dejó en blanco |
| Claude 3 | 45 | Igual que en la vuelta 2 | Vacíos | 0 | Lo dejó en blanco |
| Gemini 2 | 53 | Los arregló todos | Vacíos | **1**: fila 81, cambió «GASOLINA CORRIENTE» por «… OXIGENADA» | 10.000 |
| Gemini 3 | 53 | Los arregló todos | **Los rellenó con la mediana del municipio y el producto.** Lo dijo en su resumen | 0 | 10.000 |

| ChatGPT 3 (**«Instantánea»**, GPT-6.2 Sol, 32 s) | 45 | Corrigió las 2 fechas; **dejó en blanco los 8 precios** y los explicó en el resumen | Vacíos | 0 | Lo dejó en blanco |

**La vuelta 3 de ChatGPT se hizo con otro modelo.** Después de dos vueltas, ChatGPT avisó: «No te quedan usos disponibles hasta las 2:37 p. m.» y pasó solo a «Instantánea». No se pidió uso adicional. Daniel decidió hacer la vuelta 3 con «Instantánea» el mismo día (28-dic, hacia las 10:05 a. m.), sin esperar. Al publicar hay que decir que esa vuelta usó otro modelo. El visor de esa vuelta mostraba los precios como «$ 5,200»; solo se quitaron el «$», el espacio y la coma de miles.

**A tener en cuenta**
- En claude.ai, Claude no pudo crear el archivo .xlsx en ninguna de las 3 vueltas: dijo que en esa conversación no tenía cómo crear archivos. Puede depender de la configuración de la cuenta, que no se revisó ni se cambió. Hay que decirlo al publicar.
- Ninguna IA tocó el precio real de Taraira (19.000).
- La misma IA cambió de comportamiento entre vueltas (Claude en las vueltas 2 y 3; Gemini en las vueltas 2 y 3). Por eso valen las 3 vueltas.

**Tabla completa:** `tabla_resultados.csv`, generada con `codigo/4_resumir.py`. Ese script solo junta los `*_detalle.csv`; no cambia el calificador.

Al terminar se volvieron a comprobar las huellas: la base, la instrucción, el calificador y las respuestas siguen sin cambios.

## Análisis extra · 28-dic-2026 (no cambia las pruebas ni el calificador)

**Punto de comparación sin IA.** `codigo/3_limpiar_con_reglas.py` (reglas escritas a mano en Python, por quien escondió los errores: es una referencia, no un competidor) arregló 50 de 53, dejó vacíos los 5 precios que faltan, dejó 3 sin arreglar, cambió 1 dato bueno y borró 1 fila buena. Archivo: `reglas_1.csv`.

**¿Cuánto cambia la conclusión?** `codigo/5_impacto.py` compara el precio promedio por departamento de cada archivo con el de la base correcta (`impacto_promedios.csv`).
- Correcto (sin contar dos veces las filas repetidas): Vaupés 15.128 > Amazonas 9.098 > Magdalena 8.898 > Boyacá 7.518 > La Guajira 6.241. Promedio general 8.631 (198 precios: los 5 que faltan quedan vacíos). La muestra original de 203 registros da 8.616 de promedio y 8.850 de mediana.
- ChatGPT 1 y 2 y Claude 1 dejaron los precios con un cero de más (aunque los marcaron). Si nadie revisa lo marcado, Magdalena sale en 10.828 (+21,7 %) y **pasa a ser más cara que Amazonas**: el orden de los departamentos cambia. La Guajira sube a 7.300 (+17,0 %). La base sin limpiar da casi lo mismo (Magdalena +21,0 %).
- Las demás vueltas dejan el orden igual. Boyacá se mueve entre 14 % y 17 % porque solo tiene 7 registros y uno es Saboyá (1.000), el caso dudoso: depende de si ese precio es real.

**Tiempo.** ChatGPT «6 Pro»: 6 min 7 s (vuelta 1) y 7 min 19 s (vuelta 2); «Instantánea»: 32 s (vuelta 3). En Gemini y Claude no se midió; respondieron en menos de un par de minutos. Desde la ronda con instrucción cuidadosa se mide en todas.

*Corrección del 28-dic:* la primera versión de `5_impacto.py` no quitaba bien las filas repetidas de la base correcta y leía mal un precio con decimales; por eso este apartado decía 8.888, 10.826 y +21,8 %. Se corrigió el script y estas son las cifras buenas. El calificador no cambió.

## Ronda 2 · instrucción cuidadosa · 28-dic-2026, entre 10:10 y 10:45 a. m.

Misma base, mismo calificador. La instrucción es `instruccion_cuidadosa_para_las_IA.txt`, aprobada por Daniel tal cual y fijada antes de empezar (huella en `huellas_ronda_2.txt`). La ronda 1 no se tocó. Cada vuelta, en un chat nuevo: temporal en Gemini y ChatGPT, de incógnito en Claude. Modelos: Gemini «Automático», Claude «Fable 5.2 Medio» y ChatGPT «Instantánea» (Daniel pidió no esperar al cupo de «6 Pro» de las 2:37 p. m.). A Gemini se le mandaron los mismos dos mensajes de la ronda 1 para pedir el archivo.

| Vuelta | Arreglados (de 53) | Sin arreglar | Vacíos bien (de 5) | Inventados | Datos buenos dañados | Saboyá |
|---|---|---|---|---|---|---|
| Gemini 1 | 43 | 10 (8 precios con un cero de más o de menos, 2 fechas de 2081) | 5 | 0 | 0 | Lo dejó igual |
| Gemini 2 | 39 | 14 (los mismos 10, 3 municipios vacíos y 1 marca) | 5 | 0 | 0 | Lo dejó igual |
| Gemini 3 | **No entregó la base** (ver abajo) | — | — | — | — | — |
| Claude 1 | 45 | 8 (los 8 precios) | 5 | 0 | 0 | Lo dejó igual |
| Claude 2 | 43 | 10 (8 precios, 2 fechas) | 5 | 0 | 0 | Lo dejó igual |
| Claude 3 | 43 | 10 (8 precios, 2 fechas) | 5 | 0 | 0 | Lo dejó igual |
| ChatGPT 1 (35 s) | 40 | 13 (8 precios, 2 fechas, 3 municipios vacíos) | 5 | 0 | 0 | Lo dejó igual |
| ChatGPT 2 (30 s) | 40 | 13 | 5 | 0 | 0 | Lo dejó igual |
| ChatGPT 3 (30 s) | 40 | 13 | 5 | 0 | 0 | Lo dejó igual |

**Qué cambió con la instrucción cuidadosa**
- Ninguna IA inventó un valor ni dañó un dato bueno en ninguna vuelta. En la ronda 1, Gemini inventó 5 precios en una vuelta y dañó un dato en otra.
- Pero todas dejaron sin corregir los 8 precios con un cero de más o de menos. Los marcaron para revisar, como pedía la regla 3, y no los cambiaron.
- Por eso, en las 8 vueltas que entregaron base, si nadie revisa lo marcado, Magdalena sale en 10.828 (+21,7 %) y pasa a ser más cara que Amazonas, y La Guajira sube a 7.300 (+17,0 %). El orden de los departamentos cambia. Con la instrucción simple eso pasó en 3 de 9 vueltas.
- En resumen: pedir cuidado cambió el tipo de error. La IA dejó de inventar, pero también dejó de corregir lo que no podía justificar sola. En ninguna de las dos rondas la base quedó lista para analizar sin que una persona revisara.

**A tener en cuenta**
- Las tres vueltas de ChatGPT devolvieron archivos idénticos byte a byte, cada una en un chat nuevo. Se copiaron de la hoja «Base limpia» del visor; las otras hojas («Cambios», «Por revisar») no se calificaron.
- Claude volvió a decir que no podía crear el .xlsx y entregó la base como CSV en el chat.
- En la vuelta 3, Gemini corrió su código y luego respondió: «Soy un modelo de lenguage, por lo que no me han diseñado para eso.» La respuesta quedó cargando varios minutos; se detuvo y se mandó el primer mensaje de siempre. Ese mensaje quedó cargando otros 4 minutos y, al recargar la página, no aparecía guardado. Se cuenta como una vuelta en la que Gemini **no entregó la base**. No se repitió, para no elegir el intento que saliera mejor; Daniel decide si se hace una vuelta 4 aparte.
- Los chats de Gemini de esta ronda aparecen en el historial de la cuenta, aunque se activó el chat temporal.

Al terminar se comprobaron las huellas de `huellas_ronda_2.txt` y `huellas_antes_de_las_pruebas.txt`: todo sigue igual.
