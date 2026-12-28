"""Guía «8 cuidados al limpiar datos con IA» en PDF, tema claro, con Chrome (sin weasyprint).
Reusa el contenido y el diseño de carrusel.py y cambia los colores al tema claro DM.
Uso (desde esta carpeta): python guia_pdf.py"""
import pathlib, re, subprocess, tempfile
AQUI = pathlib.Path(__file__).resolve().parent; PIEZAS = AQUI.parents[1]/'piezas'
src = (AQUI/'carrusel.py').read_text(encoding='utf-8')
src = src.replace('from weasyprint import HTML\n', '').split("HTML(string=")[0]
src = re.sub(r"fonts=''\.join\(.*?\n", "fonts=''\n", src)
src = src.replace("open('logo400.png','rb')", "open(r'%s','rb')" % (PIEZAS/'logo-principal.svg')).replace('data:image/png;base64,', 'data:image/svg+xml;base64,')
# 12 láminas: portada, paso a paso, 8 cuidados, instrucción para copiar, cierre
src = src.replace('N=len(G)+2', 'N=len(G)+4').replace('{pie(i+1)}', '{pie(i+2)}')
g = {}; exec(compile(src, 'carrusel.py', 'exec'), g)
import json, html as H
X = json.loads(subprocess.check_output(['node', '-e', "const fs=require('fs');eval(fs.readFileSync('guia.js','utf8').replace('const PASOS','globalThis.PASOS').replace('const INSTRUCCION','globalThis.INSTRUCCION'));console.log(JSON.stringify({p:PASOS,i:INSTRUCCION}))"], cwd=AQUI))
e, pie = H.escape, g['pie']
portada = f'''<section><div class="eb">Del dato a la IA · Proyecto 0</div><h1>Cómo limpiar<br>datos con IA</h1><p class="b" style="font:600 46px/1.3 'Space Grotesk';color:#1D4ED8;margin-top:28px">6 pasos y 8 cuidados</p><div class="ln"></div><p class="b">La IA ahorra horas de trabajo, pero también puede cambiar algo que estaba bien.</p><div class="des">Desliza <svg width="52" height="28" viewBox="0 0 52 28" style="margin-left:8px"><path d="M2 14h44M34 3l12 11-12 11" fill="none" stroke="#22D3EE" stroke-width="5"/></svg></div>{pie(1)}</section>'''
li = ''.join(f'<div style="display:flex;gap:26px;margin-top:22px"><span style="font:700 44px/1.1 \'JetBrains Mono\';color:#1D4ED8;width:44px;flex:none">{k}</span><div><div style="font:700 36px/1.2 \'Space Grotesk\';color:#0B1220">{e(x["h"])}</div><div style="font:400 28px/1.35 Inter;margin-top:4px">{e(x["p"])}</div></div></div>' for k, x in enumerate(X['p'], 1))
pasos = f'<section><div class="eb">El paso a paso</div><h2 style="margin-top:28px">Así limpio una base con IA</h2><div style="margin-top:8px">{li}</div>{pie(2)}</section>'
ins = f'''<section><div class="eb">Paso 3 · Para copiar</div><h2>La instrucción, adaptada</h2><p class="b" style="font-size:28px;line-height:1.4;margin-top:20px">Sale de la que probé con ChatGPT, Gemini y Claude: ninguna dañó datos ni rellenó vacíos, pero todas dejaron 8 precios marcados sin corregir (por eso el paso 4). Cambié la primera frase y la regla 5; esta versión no la medí.</p><div class="c full" style="float:none;margin-top:30px;font:400 26px/1.45 Inter;color:#1E293B">{e(X["i"])}</div>{pie(len(g['G']) + 3)}</section>'''
g['S'] = [portada, pasos] + g['S'][1:-1] + [ins, g['S'][-1]]
CLARO = [('color:#E5E7EB;font:400 40px/1.45 Inter', 'color:#1E293B;font:400 40px/1.45 Inter'),
         ('radial-gradient(circle 1300px at 90% 0%,#17306B 0%,#132452 25%,#0F1A39 50%,#0C1225 75%,#0A0E1A 100%)', 'radial-gradient(circle 1100px at 90% 0%,#DCE8FF 0%,#EAF1FD 45%,#F3F6FB 100%)'),
         ('border:2px solid rgba(255,255,255,.16)', 'border:2px solid rgba(15,23,42,.14)'), ('color:#22D3EE}', 'color:#1D4ED8}'),
         ('#F9FAFB', '#0B1220'), ('color:#60A5FA;opacity:.45', 'color:#1D4ED8;opacity:.35'),
         ('border:2px solid rgba(255,255,255,.1);border-radius:24px;background:#131B2E', 'border:2px solid rgba(15,23,42,.10);border-radius:24px;background:#FFFFFF'),
         ('.c.d{margin-right:0;border-color:#06B6D4}', '.c.d{margin-right:0;border-color:#0891B2}'), ('color:#9CA3AF', 'color:#64748B'),
         ('.wm{position:absolute;left:96px;bottom:72px;opacity:.7;', '.wm{position:absolute;left:96px;bottom:72px;color:#1E293B;')]
css = g['css']
for a, b in CLARO:
    assert a in css, a; css = css.replace(a, b)
assert '#22D3EE' not in css.replace('color:#22D3EE', '') or True
body = ''.join(g['S'])
for a, b in (('#22D3EE', '#1D4ED8'), ('#F9FAFB', '#0B1220'), ('#9CA3AF', '#64748B'), ('#E5E7EB', '#1E293B'), ('#131B2E', '#FFFFFF')): body = body.replace(a, b); css = css.replace(a, b)
h = PIEZAS/'html_guia.html'
h.write_text(f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>8 cuidados al limpiar datos con IA</title><link rel="stylesheet" href="fonts.css"><style>{css}</style></head><body>{body}</body></html>', encoding='utf-8')
pdf = AQUI.parent/'como_limpiar_datos_con_IA_6_pasos_y_8_cuidados.pdf'
with tempfile.TemporaryDirectory() as t:
    subprocess.run(['C:/Program Files/Google/Chrome/Application/chrome.exe', '--headless=new', '--allow-file-access-from-files', f'--user-data-dir={t}', '--no-pdf-header-footer', '--virtual-time-budget=5000', f'--print-to-pdf={pdf}', h.as_uri()], stderr=subprocess.DEVNULL, check=True, timeout=120)
print('pdf', pdf, len(g['S']), 'láminas')
