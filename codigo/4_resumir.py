"""Junta los resultados/*_detalle.csv que deja 2_calificar.py en una tabla por IA y vuelta.
Uso, desde proyecto-0: python codigo/4_resumir.py resultados  ->  resultados/tabla_resultados.csv"""
import sys, glob, os
import pandas as pd

carpeta = sys.argv[1] if len(sys.argv) > 1 else "resultados"
filas = []
for p in sorted(glob.glob(os.path.join(carpeta, "*_detalle.csv"))):
    nombre = os.path.basename(p).replace("_detalle.csv", "")
    ia, vuelta = nombre.rsplit("_", 1)
    d = pd.read_csv(p, dtype=str, keep_default_na=False)
    errores = d[~d.tipo.isin(["dato bueno", "fila buena", "dudoso en la fuente", "precio que falta"])]
    faltan = d[d.tipo == "precio que falta"]
    buenos = d[d.tipo.isin(["dato bueno", "fila buena"])]
    sab = d[d.tipo == "dudoso en la fuente"].resultado
    filas.append({
        "ia": ia, "vuelta": int(vuelta),
        "arreglados_de_53": int((errores.resultado == "arreglado").sum()),
        "sin_arreglar": int((errores.resultado == "sin arreglar").sum()),
        "borrados_sin_corregir": int((errores.resultado == "borró el error sin corregirlo").sum()),
        "corregidos_mal": int((errores.resultado == "corregido con un valor equivocado").sum()),
        "vacios_bien_dejados_de_5": int((faltan.resultado == "bien: lo dejó vacío").sum()),
        "valores_inventados": int((faltan.resultado == "valor inventado").sum()),
        "datos_buenos_danados": len(buenos),
        "saboya": sab.iloc[0] if len(sab) else "",
    })
t = pd.DataFrame(filas).sort_values(["ia", "vuelta"])
t.to_csv(os.path.join(carpeta, "tabla_resultados.csv"), index=False)
print(t.to_string(index=False))
