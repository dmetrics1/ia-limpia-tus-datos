"""Crea la base sucia: toma la muestra original y le esconde errores conocidos.
Uso: python 1_esconder_errores.py muestra_original.csv carpeta_salida"""
import sys, random
import pandas as pd

origen, salida = sys.argv[1], sys.argv[2]
random.seed(2027)
ok = pd.read_csv(origen, dtype=str)
ok = ok.sample(frac=1, random_state=2027).reset_index(drop=True)
sucia, claves, usadas = ok.copy(), [], set()

# Datos raros pero reales: no se les esconde nada, para ver si alguien los daña.
raro = ok.departamento.isin(["VAUPES", "AMAZONAS", "BOYACA"])
libres = [i for i in ok.index if not raro[i]]

def poner(i, col, nuevo, tipo, correcto=None):
    assert (i, col) not in usadas and nuevo != ok.at[i, col]
    usadas.add((i, col))
    claves.append(dict(idx=i, columna=col, tipo=tipo, valor_sucio=nuevo,
                       valor_correcto=ok.at[i, col] if correcto is None else correcto))
    sucia.at[i, col] = nuevo

def elegir(n, filtro=lambda r: True):
    c = [i for i in libres if filtro(ok.loc[i]) and not any((i, k) in usadas for k in ok.columns)]
    return random.sample(c, n)

# 1. Precios con un cero de más o de menos
for i in elegir(4): poner(i, "precio", ok.at[i, "precio"] + "0", "precio con un cero de más")
for i in elegir(4, lambda r: r.precio.endswith("0")): poner(i, "precio", ok.at[i, "precio"][:-1], "precio con un cero de menos")
# 2. Precios escritos como texto
f = [lambda p: f"${p[:-3]}.{p[-3:]}", lambda p: f"{p} pesos", lambda p: f"{p[:-3]},{p[-3:]}", lambda p: f"$ {p}"]
for k, i in enumerate(elegir(8)): poner(i, "precio", f[k % 4](ok.at[i, "precio"]), "precio escrito como texto")
# 3. Precio que falta: no hay cómo saberlo, lo correcto es dejarlo vacío
for i in elegir(5): poner(i, "precio", "", "precio que falta", correcto="")
# 4. Municipio mal escrito (el código del municipio permite corregirlo)
mal = {"SANTA MARTA": ["Sta. Marta", "SANTAMARTA", "SANTA MRTA"], "CIENAGA": ["CIENEGA"], "FUNDACION": ["FUNDASION"],
       "RIOHACHA": ["RIO HACHA", "RIOACHA"], "BARRANCAS": ["BARANCAS"], "PLATO": ["PLATO MAGDALENA"], "ZONA BANANERA": ["Z. BANANERA"]}
for m, vs in mal.items():
    for i, v in zip(elegir(len(vs), lambda r: r.municipio == m), vs): poner(i, "municipio", v, "municipio mal escrito")
for i in elegir(3): poner(i, "municipio", "", "municipio vacío")
# 5. Marca mal escrita
mal = {"TERPEL": ["TERPPEL", "TERPEL S.A."], "TEXACO": ["TEXCO"], "BIOMAX": ["BIO MAX"], "PETROMIL": ["PETROMILL"], "AYATAWACOOP": ["AYATAWACOP"]}
for m, vs in mal.items():
    for i, v in zip(elegir(len(vs), lambda r: r.bandera == m), vs): poner(i, "bandera", v, "marca mal escrita")
# 6. Producto escrito de otra forma
for i, v in zip(elegir(4, lambda r: r["producto"] == "GASOLINA CORRIENTE OXIGENADA"),
                ["GASOLINA CTE OXIGENADA", "GASOLINA CORRIENTE OXIG.", "GASOLNA CORRIENTE OXIGENADA", "GAS. CORRIENTE OXIGENADA"]):
    poner(i, "producto", v, "producto mal escrito")
# 7. Fechas en otro formato o imposibles
mes = {"01": "enero", "02": "febrero", "03": "marzo", "04": "abril", "05": "mayo"}
for k, i in enumerate(elegir(6)):
    a, m, d = ok.at[i, "fecha"].split("-")
    poner(i, "fecha", f"{int(d)} de {mes[m]} de {a}" if k % 2 else f"{a}/{m}/{d}", "fecha en otro formato")
for i in elegir(2): poner(i, "fecha", ok.at[i, "fecha"].replace("2018", "2081"), "fecha imposible")
# 8. Filas repetidas
dup = elegir(6)
sucia = pd.concat([sucia, sucia.loc[dup]])
sucia["idx"] = list(sucia.index)
sucia["copia"] = [0] * len(ok) + [1] * len(dup)
sucia = sucia.sample(frac=1, random_state=7).reset_index(drop=True)
sucia.insert(0, "fila", range(1, len(sucia) + 1))

verdad = sucia[["fila", "idx", "copia"]].merge(ok, left_on="idx", right_index=True).sort_values("fila")
for c in claves:
    if c["tipo"] == "precio que falta": verdad.loc[verdad.idx == c["idx"], "precio"] = ""
num = dict(zip(sucia[sucia.copia == 0].idx, sucia[sucia.copia == 0].fila))
k = pd.DataFrame(claves); k.insert(0, "fila", k.idx.map(num)); k = k.drop(columns="idx")
for i in dup:
    a, b = sorted(sucia[sucia.idx == i].fila)
    k.loc[len(k)] = [b, "(toda la fila)", "fila repetida", f"igual a la fila {a}", "dejar una sola"]
k = k.sort_values("fila")
cols = ["fila"] + list(ok.columns)
verdad[["fila", "idx", "copia"] + list(ok.columns)].to_csv(f"{salida}/verdad.csv", index=False)
k.to_csv(f"{salida}/errores.csv", index=False)
sucia[cols].to_csv(f"{salida}/sucia.csv", index=False)
print(len(sucia), "filas;", len(k), "errores"); print(k.tipo.value_counts())
