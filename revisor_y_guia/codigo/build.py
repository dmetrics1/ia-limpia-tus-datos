s=open('page.html').read()
for k,f in (('__LOGO__','logo.b64'),('__CORE__','core.js'),('__GUIA__','guia.js')): s=s.replace(k,open(f).read())
open('index.html','w').write(s); print(len(s))
