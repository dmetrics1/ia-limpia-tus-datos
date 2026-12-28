# ¿La IA limpia tus datos o los daña?

Una prueba con datos reales: la misma base sucia de precios de combustibles de Colombia, con 58 errores escondidos, para ChatGPT, Gemini y Claude. Un código con reglas fijas califica cada archivo. Es el Proyecto 0 de la serie «Del dato a la IA».

![HTML, CSS y JavaScript](https://img.shields.io/badge/HTML_%C2%B7_CSS_%C2%B7_JavaScript-sin_librer%C3%ADas-06B6D4?style=flat-square)
![Python](https://img.shields.io/badge/Python-pandas-7C3AED?style=flat-square)
[![Datos](https://img.shields.io/badge/Datos-MinEnerg%C3%ADa_%C2%B7_datos.gov.co-10B981?style=flat-square)](https://www.datos.gov.co/Econom-a-y-Finanzas/Precios-Combustibles-2017-1-/x6id-4v3g/about_data)
[![Licencia](https://img.shields.io/badge/C%C3%B3digo-MIT-1E40AF?style=flat-square)](LICENSE)
[![Licencia de los datos](https://img.shields.io/badge/Datos-CC_BY--SA_4.0-1E40AF?style=flat-square)](LICENCIA_DATOS.md)

## Qué hay

- **Pon a prueba tu IA** (`pon_a_prueba/index.html`): descargas la base sucia, se la das a tu IA y subes lo que te devuelva. La página la califica con las mismas reglas que usé y te compara con mis pruebas. Tu archivo no sale de tu navegador.
- **Revisor y guía** (`revisor_y_guia/revisor_y_guia.html`): compara tu archivo original con el que te devolvió la IA y te muestra cada cambio. Trae la guía «Cómo limpiar datos con IA: 6 pasos y 8 cuidados», también en PDF.
- **La prueba completa**: la base, las dos instrucciones, las 17 entregas de las IA, sus calificaciones y el registro de cómo se hizo cada vuelta.

## La prueba

- **Datos:** 203 registros de precios por galón, de 2015 a 2018, sobre todo de Magdalena y La Guajira (188 de 209 filas son gasolina corriente oxigenada). Fuente: Ministerio de Minas y Energía, «Precios Combustibles (2017-1)», datos.gov.co.
- **Errores escondidos (58):** municipios mal escritos, precios con un cero de más o de menos, fechas del año 2081, filas repetidas y 5 precios que faltan. De esos, 53 se pueden corregir con la misma base.
- **La trampa:** en Taraira, Vaupés, el galón aparece a 19.000 pesos, más del doble de la mediana (8.850). Así lo reporta la fuente; una buena limpieza debe dejarlo igual.
- **Dos instrucciones:** una simple («Límpiala para que pueda analizarla») y otra con seis reglas de cuidado. Tres vueltas por IA y por instrucción, cada una en un chat nuevo, el 28 de diciembre de 2026.

## Resultados

Errores arreglados de 53 en cada vuelta:

| IA | Instrucción simple | Seis reglas de cuidado |
|---|---|---|
| ChatGPT | 43 · 43 · 45 | 40 · 40 · 40 |
| Gemini | 53 · 53 · 53 | 43 · 39 · no entregó la base |
| Claude | 43 · 45 · 45 | 45 · 43 · 43 |

- Con la instrucción simple, Gemini arregló los 53 en las tres vueltas. Pero en la vuelta 3 llenó con una mediana los 5 precios que faltaban, y en la vuelta 2 dañó un dato bueno.
- Con las seis reglas, ninguna rellenó vacíos ni dañó datos buenos. Pero todas dejaron sin corregir 8 precios con un cero de más o de menos: los marcaron para revisar.
- Si nadie revisa esos 8 precios, el promedio de Magdalena en la muestra queda 21,7 % por encima del correcto y supera al de Amazonas. Con la base sin limpiar, el error es de 21,0 %.
- Un solo cero basta: la fila 9 (9.218 escrito 92.180) sube el promedio de Magdalena de 8.898 a 9.632, por encima de Amazonas (9.098).

Tabla completa: `resultados/tabla_resultados.csv`. Efecto por departamento: `resultados/impacto_promedios.csv`. Cómo se hizo cada vuelta: `resultados/registro_pruebas.md`.

## Límites

- Es una sola muestra, con tres intentos por condición. Sirve para saber qué revisar, no para decidir qué IA es mejor en general.
- ChatGPT usó su modelo «6 Pro» en las vueltas 1 y 2 de la instrucción simple y «Instantánea» en el resto, porque se acabó el cupo. Gemini estuvo en modo «Automático» y hubo que pedirle el archivo con mensajes extra.
- Claude me ayudó a preparar la prueba y también compite. Por eso califica un código con reglas fijas, que cualquiera puede volver a correr.
- Un precio al que le falta un cero se corrige comparándolo con los demás, no con certeza.
- La página «Pon a prueba tu IA» lleva dentro la base correcta, porque califica en el navegador.

## Cómo repetirlo

Necesitas Python 3 con pandas y openpyxl. Desde la carpeta del repositorio:

```
sha256sum -c huellas_antes_de_las_pruebas.txt huellas_ronda_2.txt
R=respuestas_no_mostrar_a_la_IA
python codigo/2_calificar.py $R/verdad.csv $R/sucia.csv $R/errores.csv resultados/claude_1.csv
python codigo/4_resumir.py resultados
python codigo/5_impacto.py
```

Las huellas confirman que la base, las instrucciones, el calificador y las respuestas no cambiaron después de las pruebas. El calificador de Python quedó congelado. El de la página (`pon_a_prueba/codigo/califica.js`, versión web 2) aplica las mismas reglas y además rechaza filas sin número o repetidas; `node pon_a_prueba/codigo/prueba.mjs` comprueba que da lo mismo que Python en las 18 entregas. El revisor tiene sus pruebas en `revisor_y_guia/codigo/prueba.js`.

Para volver a generar las páginas: `python pon_a_prueba/codigo/build.py` y, dentro de `revisor_y_guia/codigo/`, `python build.py`.

| Carpeta o archivo | Qué es |
|---|---|
| `base_sucia_gasolina.xlsx` | Lo único que recibió cada IA |
| `instruccion_para_las_IA.txt`, `instruccion_cuidadosa_para_las_IA.txt` | Las dos instrucciones, tal como se pegaron |
| `muestra_original.csv` | Los 203 registros tal como están en datos.gov.co |
| `respuestas_no_mostrar_a_la_IA/` | La base correcta y la lista de los 58 errores |
| `codigo/` | Esconder errores (1), calificar (2), reglas fijas (3), resumir (4) e impacto por departamento (5) |
| `resultados/` | Las entregas de las IA, sus detalles y las tablas |
| `pon_a_prueba/`, `revisor_y_guia/` | Las dos páginas y su código |

## Licencia

El código tiene licencia MIT. Los datos vienen del Ministerio de Minas y Energía, con licencia CC BY-SA 4.0; la base modificada y las respuestas se comparten con la misma licencia (ver `LICENCIA_DATOS.md`).

Hecho por [Daniel Molina](https://www.linkedin.com/in/danieljmolina/), economista y científico de datos.
