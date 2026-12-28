"""Limpia la base con reglas escritas a mano, sin IA. Lo que no sabe, no lo inventa.
Uso: python 3_limpiar_con_reglas.py sucia.csv limpia.csv
Aviso: lo hizo quien escondió los errores, así que es una referencia y no un competidor más."""
import sys, re, difflib
import pandas as pd
d = pd.read_csv(sys.argv[1], dtype=str, keep_default_na=False)
d["revisar"] = ""

# 1. El código manda: cada código toma el nombre de municipio más repetido
nombre = d[d.municipio != ""].groupby("codigo_municipio").municipio.agg(lambda s: s.value_counts().idxmax())
d["municipio"] = d.codigo_municipio.map(nombre).fillna(d.municipio)
# 2. Marcas y productos que aparecen una sola vez y se parecen mucho a uno frecuente
for c in ("bandera", "producto"):
    n = d[c].value_counts(); frecuentes = list(n[n >= 5].index)
    for v in n[n <= 1].index:
        m = difflib.get_close_matches(v, frecuentes, 1, 0.75)
        if m: d.loc[d[c] == v, c] = m[0]
# 3. Precios: solo los números
d["precio"] = d.precio.map(lambda p: re.sub(r"\D", "", p))
# 4. Fechas a año-mes-día; un año del futuro solo se marca
mes = dict(enero="01", febrero="02", marzo="03", abril="04", mayo="05")
def fecha(f):
    m = re.fullmatch(r"(\d+) de (\w+) de (\d{4})", f)
    return f"{m[3]}-{mes[m[2]]}-{int(m[1]):02d}" if m else f.replace("/", "-")
d["fecha"] = d.fecha.map(fecha)
d.loc[d.fecha > "2018-12-31", "revisar"] += "fecha imposible; "
# 5. Filas repetidas: iguales en todo menos en el número de fila
d = d.drop_duplicates([c for c in d.columns if c != "fila"])
# 6. Un cero de más o de menos: solo si al corregirlo cae cerca de lo normal en su departamento y producto
x = pd.to_numeric(d.precio); med = x.groupby([d.departamento, d["producto"]]).transform("median")
cuantos = x.groupby([d.departamento, d["producto"]]).transform("count")
for factor in (10, 0.1):
    ok = (cuantos >= 5) & ((x * factor) / med).between(0.75, 1.3) & ~(x / med).between(0.4, 2.5)
    d.loc[ok, "precio"] = (x[ok] * factor).round().astype(int).astype(str); d.loc[ok, "revisar"] += "precio corregido por un cero; "
d.loc[(cuantos < 5) & (x < 3000), "revisar"] += "precio muy bajo y sin con qué comparar; "
d.to_csv(sys.argv[2], index=False)
