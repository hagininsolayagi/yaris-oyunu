import subprocess,sys,json,gzip,base64
r=lambda f:open(f,encoding='utf-8').read()
js=r('game.js').replace('__NET__',r('sezon.js')+r('net.js')).replace('__CRASH__',r('crash.js')).replace('__SESURET__',r('ses_uret.js')).replace('__ARAZI__',r('arazi.js')).replace('__GORSEL__',r('gorsel.js')).replace('__EFEKT__',r('efekt.js')).replace('__COL__',r('col.js')).replace('__TRACKS__',r('tracks.json'))
open('chk.tmp.js','w').write(js);c=subprocess.run(['node','--check','chk.tmp.js'],capture_output=True,text=True)
if c.returncode: sys.exit(c.stderr[:600])
import re,collections
d=[k for k,v in collections.Counter(a or c for a,c in re.findall(r'(?m)^function (\w+)|(?<=[;}])function (\w+)\(',js)).items() if v>1]
if d: sys.exit('ayni isimde iki fonksiyon: '+str(d))
js=js.replace('__SESLER__',r('sesler.json')).replace('__MODELS__',json.dumps({k:base64.b64encode(gzip.compress(base64.b64decode(v),9,mtime=0)).decode() for k,v in json.loads(r('araclar.json')).items()}))
h=r('head.html')+js+'</script></body></html>'
open('../index.html','w',encoding='utf-8').write(h);print('ok',len(h))
