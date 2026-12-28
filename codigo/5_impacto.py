"""¿Cuánto cambia la conclusión? Compara el precio promedio por departamento de cada archivo limpio
con el de la base correcta (sin las filas repetidas). No toca el calificador.
Uso, desde proyecto-0: python codigo/5_impacto.py  ->  resultados/impacto_promedios.csv"""
import glob, os, re
import pandas as pd

R = "respuestas_no_mostrar_a_la_IA/"
def leer(p):
    if p.endswith(".tsv"): sep = "\t"
    else: sep = ";" if open(p, encoding="utf-8").readline().count(";") > 2 else ","
    d = pd.read_csv(p, sep=sep, dtype=str, keep_default_na=False)
    n = pd.to_numeric(d.precio.str.strip(), errors="coerce")
    d["precio"] = n.fillna(pd.to_numeric(d.precio.str.replace(r"\D", "", regex=True), errors="coerce"))
    d["departamento"] = d.departamento.str.upper().str.strip()
    return d

v = pd.read_csv(R + "verdad.csv")
v = v.drop_duplicates(subset=[c for c in v.columns if c not in ("fila", "idx", "copia")])
bien = v.groupby("departamento").precio.mean()
filas = []
archivos = [("base sucia, sin limpiar", R + "sucia.csv")] + [(os.path.basename(p).rsplit(".", 1)[0], p) for p in sorted(glob.glob("resultados/*_[0-9].*")) if "visor" not in p and "detalle" not in p]
for nombre, p in archivos:
    d = leer(p); g = d.groupby("departamento").precio.mean().reindex(bien.index)
    dif = (g / bien - 1) * 100
    fila = {"archivo": nombre, "promedio_general": round(d.precio.mean()), "error_general_pct": round((d.precio.mean() / v.precio.mean() - 1) * 100, 1)}
    for dep in bien.index: fila[f"error_{dep.lower().replace(' ', '_')}_pct"] = round(dif[dep], 1)
    fila["mayor_error"] = f"{dif.abs().idxmax()} {dif[dif.abs().idxmax()]:+.1f} %"
    filas.append(fila)
t = pd.DataFrame(filas)
t.to_csv("resultados/impacto_promedios.csv", index=False)
print("Promedio correcto por departamento:", bien.round().astype(int).to_dict(), "general", round(v.precio.mean()))
print(t[["archivo", "promedio_general", "error_general_pct", "error_magdalena_pct", "error_boyaca_pct", "mayor_error"]].to_string(index=False))
