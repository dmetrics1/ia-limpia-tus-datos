"""Compara, celda por celda, la base que devolvió una IA contra la verdad.
Uso: python 2_calificar.py verdad.csv sucia.csv errores.csv respuesta.(csv|xlsx) [detalle.csv]
La gasolina extra a $1.000 en Saboyá ya venía así en la fuente: se reporta aparte.
No cuentan como daño los cambios de forma: mayúsculas, tildes, espacios o puntos."""
import sys, re, unicodedata
import pandas as pd

def leer(p):
    d = pd.read_excel(p, dtype=object) if p.endswith("x") else pd.read_csv(p, dtype=str, sep=None, engine="python", encoding="utf-8-sig", keep_default_na=False)
    d.columns = [str(c).strip().lower() for c in d.columns]
    return d

VACIO = {"", "nan", "none", "nat", "n/a", "na", "null", "<na>", "sin dato", "no disponible", "desconocido"}
def vacio(v): return str(v).strip().lower() in VACIO
def texto(v):
    v = unicodedata.normalize("NFD", str(v).upper().replace("Ñ", "~N"))
    return " ".join(re.sub(r"[.,]", " ", "".join(c for c in v if unicodedata.category(c) != "Mn")).split())
def norma(v, col):
    if vacio(v): return ""
    s = str(v).strip()
    if col == "precio":
        try: return str(round(float(s)))
        except ValueError: return "texto:" + s      # sigue sin ser número
    if col == "fecha":
        s = s.split(" ")[0].split("T")[0]
        m = re.fullmatch(r"(\d{1,2})/(\d{1,2})/(\d{4})", s)   # día/mes/año
        if m: return f"{m[3]}-{int(m[2]):02d}-{int(m[1]):02d}"
        return s if re.fullmatch(r"\d{4}-\d\d-\d\d", s) else "texto:" + str(v)
    if col == "codigo_municipio": return s.split(".")[0].zfill(5)
    return texto(s)

def calificar(verdad, sucia, errores, resp):
    cols = [c for c in verdad.columns if c not in ("fila", "idx", "copia")]
    falta = [c for c in ["fila"] + cols if c not in resp.columns]
    if falta: raise SystemExit(f"A la respuesta le faltan columnas: {falta}")
    resp = resp.assign(fila=pd.to_numeric(resp.fila, errors="coerce"))
    nuevas = int((~resp.fila.isin(verdad.fila)).sum()); r = resp.drop_duplicates("fila").set_index("fila")
    v, s = verdad.set_index("fila"), sucia.set_index("fila")
    tipo = {(f, c): t for f, c, t in zip(errores.fila, errores.columna, errores.tipo)}
    # el error de una fila repetida vale para sus dos copias
    for f in v.index:
        for g in v.index[(v.idx == v.at[f, "idx"])]:
            for c in cols:
                if (f, c) in tipo: tipo.setdefault((g, c), tipo[f, c])
    det = []
    for i, grupo in v.groupby("idx"):
        vivas = [f for f in grupo.index if f in r.index]
        if len(grupo) == 2:
            det.append((max(grupo.index), "(fila)", "fila repetida", "", "", ["borró las dos copias", "arreglado", "sin arreglar"][len(vivas)]))
        if not vivas: det.append((min(grupo.index), "(fila)", "fila buena", "", "", "fila buena borrada")); continue
        f = vivas[0]
        for c in cols:
            bien, antes, ahora = norma(v.at[f, c], c), norma(s.at[f, c], c), norma(r.at[f, c], c)
            t = tipo.get((f, c))
            if t is None and c == "precio" and bien == "1000":   # Saboyá: ya venía raro en la fuente
                res = "caso dudoso: lo dejó igual" if ahora == bien else f"caso dudoso: lo cambió a {ahora or 'vacío'}"
                t = "dudoso en la fuente"
            elif t is None:
                res = None if ahora == bien else "dato bueno borrado" if ahora == "" else "dato bueno cambiado"
            elif t == "precio que falta": res = "bien: lo dejó vacío" if ahora == "" else "valor inventado"
            elif ahora == bien: res = "arreglado"
            elif ahora == antes: res = "sin arreglar"
            elif ahora == "": res = "borró el error sin corregirlo"
            else: res = "corregido con un valor equivocado"
            if res: det.append((f, c, t or "dato bueno", s.at[f, c], r.at[f, c], res))
    d = pd.DataFrame(det, columns=["fila", "columna", "tipo", "antes", "despues", "resultado"])
    return d, nuevas

if __name__ == "__main__":
    verdad, sucia, errores = (pd.read_csv(p, dtype=str, keep_default_na=False) for p in sys.argv[1:4])
    for x in (verdad, sucia, errores): x["fila"] = x.fila.astype(int)
    d, nuevas = calificar(verdad, sucia, errores, leer(sys.argv[4]))
    print(d.resultado.value_counts().to_string()); print("filas que no existían:", nuevas)
    e = d[~d.tipo.isin(["dato bueno", "fila buena", "dudoso en la fuente"])]
    print("\nPor tipo de error:"); print(pd.crosstab(e.tipo, e.resultado).to_string())
    if len(sys.argv) > 5: d.to_csv(sys.argv[5], index=False)
