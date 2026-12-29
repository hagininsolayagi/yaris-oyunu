s=open('semi_body.py').read();head=s[:s.index('S=[')];h=s[s.index('def tree(o):'):s.index('WF,WR,WZ=')].replace("TR=tree(body)","TR=None").replace("/.035)","/.06)").replace("b.segments=seg;b.limit_method","b.segments=min(seg,2);b.limit_method")
m=open('bodies_main.py').read();keep=''.join(m[m.index(a):m.index(b)] for a,b in[('def both(fn)','def mirrors('),('def handle(','def sills('),('def pipes(','def slats('),('def wing(','def lip(')])
open('arac_gen.py','w').write(head.replace("import bpy,bmesh,math,sys","import bpy,bmesh,math,sys,os")+"\n"+h+keep+open('arac_main.py').read())
