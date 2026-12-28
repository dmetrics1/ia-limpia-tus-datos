# Arma pon_a_prueba/index.html. Correr desde proyecto-0:  python pon_a_prueba/codigo/build.py
# Antes: codigo/4_resumir.py y codigo/5_impacto.py, para que la tabla traiga todas las pruebas.
import base64, csv, json, os
C = 'pon_a_prueba/codigo/'
R = 'respuestas_no_mostrar_a_la_IA/'
leer = lambda p: list(csv.DictReader(open(p, encoding='utf-8')))
datos = {'verdad': leer(R + 'verdad.csv'), 'sucia': leer(R + 'sucia.csv'), 'errores': [{k: e[k] for k in ('fila', 'columna', 'tipo')} for e in leer(R + 'errores.csv')]}

NOMBRES = {'chatgpt': 'ChatGPT', 'claude': 'Claude', 'gemini': 'Gemini', 'reglas': 'Reglas fijas en Python'}
tabla = leer('resultados/tabla_resultados.csv')
imp = {r['archivo']: r for r in leer('resultados/impacto_promedios.csv')}
rango = lambda v: str(min(v)) if min(v) == max(v) else f'{min(v)} a {max(v)}'
filas = []
for ia in dict.fromkeys(r['ia'] for r in tabla):
    rs = [r for r in tabla if r['ia'] == ia]
    base, _, modo = ia.partition('-')
    nombre = NOMBRES[base] + ('' if base == 'reglas' else ', instrucción cuidadosa' if modo else ', instrucción simple')
    if base != 'reglas' and len(rs) != 3: nombre += f' ({len(rs)} de 3 vueltas; en la otra no entregó la base)'
    mag = [float(imp[f"{ia}_{r['vuelta']}"]['error_magdalena_pct']) for r in rs]
    f = lambda x: ('+' if x > 0 else '') + f'{x:.1f}'.replace('.', ',') + ' %'
    filas.append({'nombre': nombre, 'arr': rango([int(r['arreglados_de_53']) for r in rs]), 'dan': rango([int(r['datos_buenos_danados']) for r in rs]),
                  'inv': rango([int(r['valores_inventados']) for r in rs]), 'mag': f(min(mag, key=abs)) if min(mag) == max(mag) else f'{f(min(mag))} a {f(max(mag))}', 'orden': (base, modo)})
filas.sort(key=lambda r: (r['orden'][0] == 'reglas', r['orden'][0], r['orden'][1]))
for r in filas: r.pop('orden')
datos['nuestras'] = filas

core = open('revisor_y_guia/codigo/core.js', encoding='utf-8').read()
core = core[:core.index('/* ---------- comparar')]
cal = open(C + 'califica.js', encoding='utf-8').read().replace("if (typeof module !== 'undefined')", "if (typeof module === 'object' && module)")
ins = lambda p: open(p, encoding='utf-8').read().strip().replace('"', '&quot;')
s = open(C + 'page.html', encoding='utf-8').read()
for k, v in (('__LOGO__', open('revisor_y_guia/codigo/logo.b64').read().strip()), ('__BASE__', base64.b64encode(open('base_sucia_gasolina.xlsx', 'rb').read()).decode()),
             ('__INS1__', ins('instruccion_para_las_IA.txt')), ('__INS2__', ins('instruccion_cuidadosa_para_las_IA.txt')),
             ('__LECTOR__', core), ('__CALIFICA__', cal), ('__DATOS__', json.dumps(datos, ensure_ascii=False))):
    s = s.replace(k, v)
open('pon_a_prueba/index.html', 'w', encoding='utf-8').write(s)
print(len(s), 'bytes;', len(filas), 'filas en la tabla')
