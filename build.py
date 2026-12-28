import subprocess,sys
r=lambda f:open(f,encoding='utf-8').read()
js=r('game.js').replace('__TRACKS__',r('tracks.json'))
open('chk.tmp.js','w',encoding='utf-8').write(js);c=subprocess.run(['node','--check','chk.tmp.js'],capture_output=True,text=True)
if c.returncode: sys.exit(c.stderr[:600])
js=js.replace('__SKY__',r('sky.b64')).replace('__GLB__',r('glb.b64')).replace('__SEMIGLB__',r('semiglb.b64'))
h=r('head.html')+js+'</script></body></html>'
open('../index.html','w',encoding='utf-8').write(h);print('ok',len(h))
