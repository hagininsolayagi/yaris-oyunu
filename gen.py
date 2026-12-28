import re
s=open('semi_body.py').read()
# reuse the modelling helpers from the Semihline script: everything before its station table, and the helper section after the shell
head=s[:s.index('S=[')]
helpers=s[s.index('def tree(o):'):s.index('WF,WR,WZ=')]
helpers=helpers.replace("TR=tree(body)","TR=None").replace("/.035)","/.07)").replace("b.segments=seg;b.limit_method","b.segments=min(seg,2);b.limit_method")
open('bodies.py','w').write(head.replace("import bpy,bmesh,math,sys","import bpy,bmesh,math,sys,os")+"\n"+helpers+open('bodies_main.py').read())
