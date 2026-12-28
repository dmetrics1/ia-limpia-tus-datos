import json,subprocess,html,base64,glob
from weasyprint import HTML
G=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');eval(fs.readFileSync('guia.js','utf8').replace('const GUIA','globalThis.GUIA'));console.log(JSON.stringify(GUIA))"]))
e=html.escape
def ff(fam,peso):
    d={'Space Grotesk':'space-grotesk','Inter':'inter','JetBrains Mono':'jetbrains-mono'}[fam]
    f=[x for x in glob.glob(f'/home/user/rev/lib/fontsource-{d}*/**/{d}-latin-{peso}-normal.woff*',recursive=True)]
    return f"@font-face{{font-family:'{fam}';font-weight:{peso};src:url(file://{sorted(f)[-1]})}}"
fonts=''.join(ff(*x) for x in [('Space Grotesk',700),('Space Grotesk',600),('Inter',400),('Inter',600),('JetBrains Mono',500),('JetBrains Mono',700)])
logo='data:image/png;base64,'+base64.b64encode(open('logo400.png','rb').read()).decode()
N=len(G)+2
def pie(n): return f'<div class="wm"><img src="{logo}"><span>Daniel Molina</span></div><div class="pg">{n}/{N}</div>'
S=[f'''<section><div class="eb">Del dato a la IA · Proyecto 0</div><h1>8 cuidados<br>al limpiar<br>datos con IA</h1><div class="ln"></div><p class="b">La IA ahorra horas de trabajo, pero también puede cambiar algo que estaba bien.</p><div class="des">Desliza <svg width="52" height="28" viewBox="0 0 52 28" style="margin-left:8px"><path d="M2 14h44M34 3l12 11-12 11" fill="none" stroke="#22D3EE" stroke-width="5"/></svg></div>{pie(1)}</section>''']
for i,g in enumerate(G,1):
    S.append(f'''<section><div class="nu">{i}</div><h2>{e(g['h'])}</h2><p class="b">{e(g['p'])}</p><div class="cs"><div class="c"><small>{e(g['a'])}</small>{e(g['x'])}</div><div class="c d"><small>{e(g['b'])}</small>{e(g['y'])}</div></div>{pie(i+1)}</section>''')
S.append(f'''<section><div class="eb">Para llevar</div><h2 style="margin-top:40px">La IA propone. Tú decides.</h2><div class="ln"></div><p class="b">Guarda esta lista para la próxima vez que limpies una base.</p><div class="cs" style="top:760px"><div class="c d full"><small>¿Qué te ha cambiado a ti una IA?</small>Cuéntalo en los comentarios</div></div><p class="fu">Fuentes: precios del Ministerio de Minas y Energía (datos.gov.co, CC BY-SA 4.0). Vaupés en 2022: El País. Estudio: «Cleaning or Recalling?», arXiv 2611.08106, sin revisión de pares. El ensayo del punto 6 es propio. Hecho con ayuda de Claude.</p>{pie(N)}</section>''')
css=fonts+'''
@page{size:1080px 1350px;margin:0}*{box-sizing:border-box}body{margin:0;color:#E5E7EB;font:400 40px/1.45 Inter}
section{position:relative;width:1080px;height:1350px;padding:96px;background:radial-gradient(circle 1300px at 90% 0%,#17306B 0%,#132452 25%,#0F1A39 50%,#0C1225 75%,#0A0E1A 100%);page-break-after:always;overflow:hidden}
section:last-child{page-break-after:auto}
.eb{display:inline-block;border:2px solid rgba(255,255,255,.16);border-radius:99px;padding:12px 28px;font:600 28px/1.3 Inter;color:#22D3EE}
h1{font:700 104px/1.06 'Space Grotesk';color:#F9FAFB;margin:170px 0 0;letter-spacing:-2px}
h2{font:700 72px/1.12 'Space Grotesk';color:#F9FAFB;margin:36px 0 0;letter-spacing:-1px}
.ln{width:160px;height:10px;border-radius:9px;margin:52px 0;background:linear-gradient(135deg,#1E40AF,#2563EB 50%,#06B6D4)}
.b{margin:40px 0 0;font-size:40px}.ln+.b{margin:0}
.nu{font:700 150px/1 'JetBrains Mono';color:#60A5FA;opacity:.45}
.cs{position:absolute;left:96px;right:96px;top:880px}
.c{float:left;width:432px;margin-right:24px;height:268px;border:2px solid rgba(255,255,255,.1);border-radius:24px;background:#131B2E;padding:30px 32px;font:500 34px/1.35 'JetBrains Mono';color:#F9FAFB}
.c.d{margin-right:0;border-color:#06B6D4}.c.full{width:888px;height:auto}
.c small{display:block;font:400 28px/1.3 Inter;color:#9CA3AF;margin-bottom:12px}
.des{position:absolute;left:96px;bottom:200px;font:600 38px Inter;color:#22D3EE}
.wm{position:absolute;left:96px;bottom:72px;opacity:.7;font:600 28px/40px Inter}.wm img{height:36px;vertical-align:middle;margin-right:16px}
.pg{position:absolute;right:96px;bottom:72px;font:500 28px/40px 'JetBrains Mono';color:#9CA3AF}
.fu{position:absolute;left:96px;right:96px;bottom:150px;font-size:26px;line-height:1.45;color:#9CA3AF;margin:0}
'''
HTML(string=f'<html lang="es"><head><title>8 cuidados al limpiar datos con IA</title><style>{css}</style></head><body>{"".join(S)}</body></html>').write_pdf('carrusel.pdf')
import pypdfium2 as P
from PIL import Image
d=P.PdfDocument('carrusel.pdf');print(len(d),d[0].get_size())
im=[p.render(scale=540/p.get_width()).to_pil() for p in d]
sh=Image.new('RGB',(540*5+40,675*2+10),'#888')
for i,x in enumerate(im): sh.paste(x,((i%5)*550,(i//5)*685))
sh.save('car.png')
