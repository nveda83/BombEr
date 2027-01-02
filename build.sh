#!/bin/sh
# setzt die Quelldateien unverändert zu einer einzigen HTML-Datei zusammen
cd "$(dirname "$0")" && python3 -I - <<'P'
import re,collections
h=open('src/page.html').read()
F=['engine.js','art.js','audio.js','main.js','room.js','direct.js','net.js','save.js']
# alle Dateien teilen sich einen Namensraum: eine zweite Funktion mit gleichem Namen ersetzt die erste ohne Fehlermeldung
n=collections.Counter(x for f in F for x in re.findall(r'^(?:async )?(?:function\*?|const|let|var|class) +([\w$]+)',open('src/'+f).read(),re.M))
d=[x for x in n if n[x]>1]
if d: raise SystemExit('Name doppelt vergeben: '+', '.join(d))
s=''.join('<script>\n'+open('src/'+f).read()+'</script>\n' for f in F)
open('index.html','w').write(h.replace('<!--SCRIPTS-->',s))
P
