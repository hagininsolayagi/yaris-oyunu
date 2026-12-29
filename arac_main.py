# ---- gövde üreticisi 2: gergin yüzeyler, oyulmuş farlar ve ızgaralar, ayrı cam bölümü ----
import random
SOOT=mat('sTailD',(.10,.002,.002),.08);SCR=mat('sScreen',(.01,.012,.016),.15,0,1,(.25,.55,.9),.6);LINER=mat('sLiner',(.05,.05,.053),.9);DASH=mat('sDash',(.028,.028,.031),.7)
LENS.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.16;LENS.blend_method='BLEND'
def pch(keys):
    k=sorted(keys);x=[a for a,_ in k];y=[b for _,b in k];n=len(x);h=[x[i+1]-x[i] for i in range(n-1)];d=[(y[i+1]-y[i])/h[i] for i in range(n-1)];m=[d[0]]+[0 if d[i-1]*d[i]<=0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]) for i in range(1,n-1)]+[d[-1]]
    def f(t):
        if t<=x[0]:return y[0]
        if t>=x[-1]:return y[-1]
        i=max(j for j in range(n-1) if x[j]<=t);s=(t-x[i])/h[i];return y[i]*(1+2*s)*(1-s)**2+h[i]*m[i]*s*(1-s)**2+y[i+1]*s*s*(3-2*s)+h[i]*m[i+1]*s*s*(s-1)
    return f
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(min(1,max(0,(v-a)/(b-a))))
def rsec(P,rad,crown,nseg,nf=4):
    P=[V((a,b)) for a,b in P];n=len(P);cut=[0]*n
    for i in range(1,n-1):cut[i]=min(rad[i],.46*(P[i]-P[i-1]).length,.46*(P[i+1]-P[i]).length)
    out=[P[0]]
    for i in range(n-1):
        a,b=P[i],P[i+1];L=(b-a).length;u=(b-a)/L if L>1e-6 else V((0,0));A=a+u*cut[i];B=b-u*cut[i+1];nr=V((u.y,-u.x))
        for k in range(1,nseg[i]):
            t=k/nseg[i];out.append(A+(B-A)*t+nr*crown[i]*4*t*(1-t))
        if i<n-2:
            c=P[i+2]-b;w=c/c.length if c.length>1e-6 else V((0,0));C=b+w*cut[i+1]
            for k in range(nf+1):
                t=k/nf;out.append(B*(1-t)**2+b*2*t*(1-t)+C*t*t)
        else:out.append(b)
    return out
def loft(name,rows,mats,fm):
    K=len(rows[0]);vs=[p for r in rows for p in r];fs=[];ms=[]
    for a in range(len(rows)-1):
        for k in range(K-1):fs.append((a*K+k,a*K+k+1,(a+1)*K+k+1,(a+1)*K+k));ms.append(fm(a,k))
    return obj(name,vs,fs,mats,ms)
def tube(pts,w,m,closed=False,name='tube',res=1):
    pp=[p for p in pts if p is not None]
    if len(pp)<2:return
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=w;cu.bevel_resolution=res;cu.use_fill_caps=not closed;sp=cu.splines.new('POLY');sp.points.add(len(pp)-1)
    for q,p in zip(sp.points,pp):q.co=(*p,1)
    sp.use_cyclic_u=closed;o=bpy.data.objects.new(name,cu);sc.collection.objects.link(o);cu.materials.append(m);active(o);bpy.ops.object.convert(target='MESH');o=bpy.context.object
    for p in o.data.polygons:p.use_smooth=True
    objs.append(o);return o
def lower(C):
    T={k:pch([(r[0],r[i+1]) for r in C['T']]) for i,k in enumerate(('zb','W','zc','zs','zt'))};F,R0=C['F'],C['R'];Lf,Lr=C.get('Lf',.22),C.get('Lr',.18)
    wf,wr,R,_=C['st'];fs=[R0+Lr*(1-math.sin(i/8*math.pi/2)) for i in range(8,0,-1)][::-1]
    fs=[R0+Lr-Lr*math.sin(i/8*math.pi/2) for i in range(8,-1,-1)];mid=[];n=int((F-Lf-R0-Lr)/.052);mid=[R0+Lr+(F-Lf-R0-Lr)*i/n for i in range(1,n)];fs+=mid+[F-Lf+Lf*math.sin(i/8*math.pi/2) for i in range(9)]
    un,tu=C.get('under',.05),C.get('tum',.09);un=un if callable(un) else (lambda f,v=un:v);tu=pch(tu) if isinstance(tu,list) else (lambda f,v=tu:v)
    rk=pch(C['rakeF']);rr=pch(C['rakeR']);rows=[]
    def deform(x,f,z):
        a=ss(F-.8,F,f);b=ss(R0+.7,R0,f);s=1 if x>=0 else -1
        for w,B in((wf,C.get('bulge',(.05,.06))[0]),(wr,C.get('bulge',(.05,.06))[1])):
            zt=T['zs'](f);h=min(1,max(0,(z-.16)/(zt-.16)));g=math.sin(math.pi*min(1,h*1.02))**.8 if 0<h<1 else 0
            if abs(x)>.35:x+=s*B*math.exp(-abs((f-w)/.46)**2.6)*g*ss(.35,.75,abs(x))
        f-=a*(C.get('bowF',.22)*(abs(x)/.9)**2.3+rk(z));f+=b*(C.get('bowR',.12)*(abs(x)/.9)**2.3+rr(z));return V((x,-f,z))
    for f in fs:
        u=max(0,(f-(F-Lf))/Lf);v=max(0,((R0+Lr)-f)/Lr);d=1-math.sqrt(max(0,1-u*u));e=1-math.sqrt(max(0,1-v*v))
        ix,it,ib=C.get('insF',(.10,.07,.05));jx,jt,jb=C.get('insR',(.09,.06,.06));zb=T['zb'](f)+ib*d+jb*e;W=T['W'](f)-ix*d-jx*e;zs=T['zs'](f)-it*d-jt*e;zt=T['zt'](f)-it*d-jt*e;zc=min(T['zc'](f),zs-.05);U=un(f)
        P=[(0,zb-.014),(W-.10,zb),(W-.018,zb+.05),(W-U,zb+(zc-zb)*.42),(W,zc),(W-tu(f),zs),(0,zt)]
        rows.append([deform(p.x,f,p.y) for p in rsec(P,(0,.05,.04,.16,C.get('rc',.03),C.get('rs',.07),0),(0,0,.0,.004,.010,.004,-0.0+C.get('crown',.018)),(3,1,2,3,4,3,8))] if False else [deform(p.x,f,p.y) for p in rsec(P,(0,.05,.04,.16,C.get('rc',.03),C.get('rs',.07),0),(0,0,0,.004,.010,C.get('crown',.02)),(3,2,3,3,4,9))])
    full=[r+[V((-p.x,p.y,p.z)) for p in r[-2:0:-1]] for r in rows];K=len(full[0]);n=len(full);H=len(rows[0]);vs=[p for r in full for p in r];fc=[]
    for a in range(n-1):
        for k in range(K):fc.append((a*K+k,a*K+(k+1)%K,(a+1)*K+(k+1)%K,(a+1)*K+k))
    # uç kapakları: halkanın eş noktaları arası ızgara
    for a in(0,n-1):
        M=10;idx=[[a*K+t]+[None]*(M-1)+[a*K+(K-t)%K] for t in range(H)]
        f0=fs[a]
        for t in range(1,H-1):
            p=rows[a][t];w=None
            # deform'u düz kapağın üstünde yeniden uygula
            src=raw_x(C,T,fs[a],t,un,tu)
            for i in range(1,M):
                xx=src[0]*(1-2*i/M);idx[t][i]=len(vs);vs.append(deform(xx,f0,src[1]) if abs(xx)<abs(src[0]) else p)
        for t in(0,H-1):
            for i in range(1,M):idx[t][i]=idx[t][0]
        for t in range(H-1):
            for i in range(M):
                q=[idx[t][i],idx[t+1][i],idx[t+1][i+1],idx[t][i+1]];q=[v for j,v in enumerate(q) if v not in q[:j]]
                if len(q)>2:fc.append(tuple(q) if a else tuple(q[::-1]))
    o=obj('body',vs,fc,[PAINT,BLACK]);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0004);bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    nm=[e for e in bm.edges if not e.is_manifold]
    if nm:
        print('MANIFOLD', [(len(e.link_faces),[tuple(round(c,3) for c in v.co) for v in e.verts]) for e in nm][:4])
        for _ in range(4):
            nm=[e for e in bm.edges if not e.is_manifold]
            if not nm:break
            bmesh.ops.collapse(bm,edges=nm,uvs=False);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0003)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    vol=bm.calc_volume(signed=True)
    if vol<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    print('BODY acik',sum(e.is_boundary for e in bm.edges),'bozuk',sum(not e.is_manifold for e in bm.edges),'hacim',round(vol,2));bm.to_mesh(o.data);bm.free();return o,T
def raw_x(C,T,f,t,un,tu):
    F,R0=C['F'],C['R'];front=f>0;ix,it,ib=C.get('insF',(.10,.07,.05)) if front else C.get('insR',(.09,.06,.06));zb=T['zb'](f)+ib;W=T['W'](f)-ix;zs=T['zs'](f)-it;zt=T['zt'](f)-it;zc=min(T['zc'](f),zs-.05);U=un(f)
    P=[(0,zb-.014),(W-.10,zb),(W-.018,zb+.05),(W-U,zb+(zc-zb)*.42),(W,zc),(W-tu(f),zs),(0,zt)];p=rsec(P,(0,.05,.04,.16,C.get('rc',.03),C.get('rs',.07),0),(0,0,0,.004,.010,C.get('crown',.02)),(3,2,3,3,4,9))[t];return p.x,p.y
def green(C,T):
    G=C['G'];pr=G['prof'];pts=rsec([p for p in pr],[0]+[G.get('rp',.30)]*(len(pr)-2)+[0],[G.get('pc',.012)]*(len(pr)-1),[8]*(len(pr)-1),6);zc=pch([(p.x,p.y) for p in {round(q.x,4):q for q in pts}.values()])
    g0,g3=pr[0][0],pr[-1][0];g1,g2=G['ws'],G['bl'];wb=pch(G['wb']);zb=pch(G['belt']);tn=math.tan(math.radians(G.get('tumble',24)));pil=G['pil'];s0,s1=G['win'];sh=pch(G['shear']) if 'shear' in G else (lambda f:0);cr=G.get('crown',.05)
    B=sorted({g0,g1,g2,g3,s0,s1,*[x for p in pil for x in p[:2]],g0-.035,g1+.03,g2-.03,g3+.035}, reverse=True);fs=[]
    for a,b in zip(B,B[1:]):
        n=max(1,round((a-b)/.075));fs+=[a+(b-a)*i/n for i in range(n)]
    fs.append(B[-1]);bw,br=G.get('bow',.16),G.get('bowr',.10);rows=[];ns=4
    for f in fs:
        z0=zb(f);w=wb(f);zt=zc(f);h=max(.004,zt-z0);k=min(1,h/.25);ze=zt-cr*k;h2=max(.002,ze-z0);we=w-h2*tn
        P=[(w+.012,z0-.05),(w,z0),(we,ze),(0,zt)];r=G.get('rr',.075)*k
        # yan çizgi oranları: eşik, cam, üst çerçeve
        side=[V((w+.012,z0-.05)),V((w,z0))];L=V((we-w,ze-z0));nr=V((L.y,-L.x)).normalized() if L.length>1e-6 else V((1,0));cut=min(r,.45*h2)
        a=V((w,z0));e=V((we,ze))-L.normalized()*cut;fr=[.05,.28,.52,.76,.94,1.0]
        side+=[a+(e-a)*t+nr*.014*4*t*(1-t)*k for t in fr];C2=V((0,zt))-V((we,ze));q=V((we,ze))+C2.normalized()*cut
        fil=[e*(1-t)**2+V((we,ze))*2*t*(1-t)+q*t*t for t in(.25,.5,.75,1)];top=[]
        for t in(.045,.15,.3,.45,.6,.75,.88,1):
            p=q+(V((0,zt))-q)*t;p.y+=.010*4*t*(1-t)*k*.6;top.append(p)
        S=side+fil+top;row=[]
        fw=ss(g1-.25,g0,f);bk=ss(g2+.25,g3,f)
        for p in S:
            rel=min(1,max(0,(p.y-z0)/h2));ff=f+sh(f)*(1-rel);x=p.x/max(.3,w);ff+=fw*bw*(1-min(1,x)**2)-bk*br*(1-min(1,x)**2);row.append(V((p.x,-ff,p.y)))
        rows.append(row)
    full=[r+[V((-p.x,p.y,p.z)) for p in r[-2::-1]] for r in rows];K=len(full[0]);H=len(rows[0])
    def m(a,k):
        f=(fs[a]+fs[a+1])/2;k=k if k<H-1 else K-2-k
        if k<1:return 2 if s1<f<s0 else 0
        if k<7:
            if s1<f<s0:
                if any(p[1]<f<p[0] for p in pil):return 2
                return 1 if 2<=k<=5 else 2
            return 0
        if k>=11:
            fr=k<12
            if g1<f<g0:return 2 if fr or f<g1+.03 or f>g0-.035 else 1
            if g3<f<g2:return 2 if fr or f>g2-.03 or f<g3+.035 else 1
        return 0
    o=loft('gh',full,[PAINT,GLASS,BLACK],m);bm=bmesh.new();bm.from_mesh(o.data);bm.normal_update()
    # dışarı baksın
    c=sum((f.normal.dot(f.calc_center_median()-V((0,-(g1+g2)/2,.9)))>0) for f in bm.faces)
    if c<len(bm.faces)/2:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(o.data);bm.free()
    # iç kaplama: direkler ve tavan içeriden de görünsün
    me=o.data;lv=[];lf=[]
    for p in me.polygons:
        if p.material_index==1:continue
        n0=len(lv);lv+=[me.vertices[i].co-me.vertices[i].normal*.022 for i in p.vertices];lf.append(tuple(range(n0,n0+len(p.vertices)))[::-1])
    obj('liner',lv,lf,[LINER]);return o,dict(zc=zc,zb=zb,wb=wb)
def smooth(L,n):
    if len(L)==1:return [L[0]]*(n+1)
    fx=pch([(i/(len(L)-1),p[0]) for i,p in enumerate(L)]);fy=pch([(i/(len(L)-1),p[1]) for i,p in enumerate(L)]);return[(fx(i/n),fy(i/n)) for i in range(n+1)]
DIRS={'F':V((0,-1,0)),'B':V((0,1,0)),'L':V((1,0,0)),'R':V((-1,0,0)),'T':V((0,0,1))}
def proj(ax):return {'F':pfront(0),'B':pback(0),'L':pside(1,0),'R':pside(-1,0),'T':ptop(0)}[ax]
class Pocket:
    """yüzeyi izleyen bir çukur: (u,v) ve derinlik ile içine parça yerleştirilir"""
    def __init__(s,body,ax,lo,hi,depth=.05,nu=14,nv=5,cut=True,mt=None):
        P=proj(ax);s.d=DIRS[ax];s.n=(nu,nv);a=smooth(lo,nu);b=smooth(hi,nu);s.g=[]
        for j in range(nv+1):
            row=[]
            for i in range(nu+1):
                t=j/nv;q=(a[i][0]*(1-t)+b[i][0]*t,a[i][1]*(1-t)+b[i][1]*t);h=P(*q)
                if h is None:print('BOS',ax,q);h=row[-1] if row else (s.g[-1][i] if s.g else V((0,0,0)))
                row.append(h.copy())
            s.g.append(row)
        if cut:
            W=nu+1;N=W*(nv+1);vs=[p-s.d*depth for r in s.g for p in r]+[p+s.d*.12 for r in s.g for p in r];f=[]
            for j in range(nv):
                for i in range(nu):q=(j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i);f+=[q,tuple(N+k for k in q[::-1])]
            ring=[i for i in range(W)]+[j*W+nu for j in range(1,nv+1)]+[nv*W+i for i in range(nu-1,-1,-1)]+[j*W for j in range(nv-1,0,-1)]
            for x,y in zip(ring,ring[1:]+ring[:1]):f.append((x,N+x,N+y,y))
            carve(body,vs,f,mt or BLACK)
    def at(s,u,v,dep=0):
        nu,nv=s.n;x=min(nu-1e-6,max(0,u*nu));y=min(nv-1e-6,max(0,v*nv));i,j=int(x),int(y);a,b=x-i,y-j;g=s.g;return(g[j][i]*(1-a)+g[j][i+1]*a)*(1-b)+(g[j+1][i]*(1-a)+g[j+1][i+1]*a)*b-s.d*dep
    def sheet(s,m,dep=.002,inset=0,nu=None,nv=None,name='sheet'):
        nu=nu or s.n[0];nv=nv or s.n[1];r=lambda t:inset+(1-2*inset)*t;vs=[s.at(r(i/nu),r(j/nv),dep) for j in range(nv+1) for i in range(nu+1)];return obj(name,vs,[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)],[m])
    def path(s,uv,w,m,dep=0,n=14,closed=False):
        q=smooth(uv,n) if len(uv)>2 else [(uv[0][0]+(uv[1][0]-uv[0][0])*i/n,uv[0][1]+(uv[1][1]-uv[0][1])*i/n) for i in range(n+1)];return tube([s.at(u,v,dep) for u,v in q],w,m,closed)
    def rim(s,w=.004,m=None,dep=0):
        nu,nv=s.n;L=[s.g[0][i] for i in range(nu+1)]+[s.g[j][nu] for j in range(1,nv+1)]+[s.g[nv][i] for i in range(nu-1,-1,-1)]+[s.g[j][0] for j in range(nv-1,0,-1)];tube([p-s.d*dep for p in L],w,m or TRIM,True)
def carve(body,vs,f,m):
    me=bpy.data.meshes.new('c');me.from_pydata(vs,[],f);me.materials.append(m);c=bpy.data.objects.new('c',me);sc.collection.objects.link(c);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    n=len(body.data.polygons);old=body.data.copy();A0=sum(p.area for p in old.polygons)
    for k,(sv,dx) in enumerate((('EXACT',0),('EXACT',.0011),('EXACT',-.0023),('FAST',.0007))):
        c.location=(dx,dx*1.3,dx*.7);bpy.context.view_layer.update()
        b=body.modifiers.new('b','BOOLEAN');b.operation='DIFFERENCE';b.object=c;b.solver=sv
        if hasattr(b,'material_mode') and sv=='EXACT':b.material_mode='TRANSFER'
        apply(body);bb=[v.co.z for v in body.data.vertices]
        if len(body.data.polygons)>n*.55 and sum(p.area for p in body.data.polygons if p.material_index==0)>A0*.35:break
        print('BOOL TEKRAR',k,len(body.data.polygons),n);body.data=old.copy()
    else:print('BOOL OLMADI')
    bpy.data.objects.remove(c)
def lampF(B,lo,hi,proj_=(),drl=None,w=.006,depth=.075,dw=.0065):
    for s in(-1,1):
        k=Pocket(B,'F',[(s*x,z) for x,z in lo],[(s*x,z) for x,z in hi],depth,16,5)
        k.sheet(DASH,depth*.55,.10)
        for u,v,r in proj_:
            p=k.at(u,v,.040);cyl((p.x,-p.y,p.z),r*1.28,.045,CHROME,seg=18);cyl((p.x,-p.y+.012,p.z),r,.045,HEAD,seg=18)
        for d in(drl or []):k.path(d,dw,HEAD,.014,16)
        if s>0:p=k.at(.45,.5);INFO_['lamp']=[round(p.x,3),round(p.z,3),round(-p.y,3)]
        k.sheet(LENS,.002,0,name='lens');k.rim(.0035,BLACK,-.0005)
def lampR(B,lo,hi,bars,depth=.03,both_=True,bw=.0075):
    for s in((-1,1) if both_ else (1,)):
        k=Pocket(B,'B',[(s*x,z) for x,z in lo],[(s*x,z) for x,z in hi],depth,16,5)
        k.sheet(SOOT,.005,0)
        for d in bars:k.path(d,bw,TAIL,.004,16)
        k.rim(.0035,BLACK)
        if s>0:p=k.at(.4,.5);INFO_['tail']=[round(p.x,3),round(p.z,3),round(-p.y,3)]
def grille(B,ax,lo,hi,depth=.09,kind='h',n=4,w=.004,m=None,rim=None,nu=18,nv=6,dep=.018,sym=False):
    for s in((-1,1) if sym else (1,)):
        a=ax if ax!='S' else ('L' if s>0 else 'R');f=(lambda q:(s*q[0],q[1])) if a in 'FBT' and sym else (lambda q:q)
        k=Pocket(B,a,[f(q) for q in lo],[f(q) for q in hi],depth,nu,nv);m_=m or TRIM
        if kind=='h':[k.path([(0,(i+1)/(n+1)),(1,(i+1)/(n+1))],w,m_,dep,nu) for i in range(n)]
        if kind=='v':[k.path([((i+1)/(n+1),0),((i+1)/(n+1),1)],w,m_,dep,4) for i in range(n)]
        if kind=='x':
            L=sum((k.at(i/8,.5)-k.at((i+1)/8,.5)).length for i in range(8));H=(k.at(.5,0)-k.at(.5,1)).length;st=H/n;t=H/L
            for i in range(-int(1/(st/L))-1,int(1/(st/L))+int(n)+2):
                for sg in(1,-1):
                    u0=i*st/L;ps=[]
                    for j in range(13):
                        v=j/12;u=u0+(v if sg>0 else 1-v)*t
                        if 0<=u<=1:ps.append(k.at(u,v,dep))
                    if len(ps)>1:tube(ps,w,m_,res=0)
        if rim:k.rim(*rim)
        last=k
    return last
def arches2(B,C,m=None):
    wf,wr,R,_=C['st'];fl=C.get('lip',.008)
    for f in(wf,wr):
        for s in(-1,1):
            c0=R+.042;zc=R+.012
            vs=[];n=44;fc=[]
            for x in(.60,1.2):vs+=[(s*x,-(f+math.cos(2*math.pi*i/n)*c0),zc+math.sin(2*math.pi*i/n)*c0) for i in range(n)]
            fc=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)];carve(B,vs,fc,BLACK)
            P=pside(s,0);L=[];w=C.get('lipw',.026);rowsL=[(c0-.002,-.03),(c0-.001,fl*.6),(c0+.006,fl),(c0+w*.7,fl*.85),(c0+w,-.002)]
            for t in range(37):
                a=math.radians(-9+198*t/36)
                for r,o in rowsL:
                    rr=max(r,c0+.004);q=P(f+math.cos(a)*rr,zc+math.sin(a)*rr)
                    if q is None or q.z<0:q=V((s*.80,0,0)) if not L else V((L[-1][0],0,0))
                    L.append((s*(abs(q.x)+o),-(f+math.cos(a)*r),zc+math.sin(a)*r))
            obj('lip',L,[(t*5+k,t*5+k+1,(t+1)*5+k+1,(t+1)*5+k) for t in range(36) for k in range(4)],[m or PAINT])
def edge(ax,xs,z,out,thick=.014,m=None,back=.10,n=22,name='edge'):
    """burun ya da kuyruk kıvrımını izleyen ince dudak"""
    P=proj(ax);d=DIRS[ax];vs=[]
    for i in range(n+1):
        x=xs*(2*i/n-1);p=P(x,z+.03) or P(x*.96,z+.05);t=1-.75*abs(2*i/n-1)**5;y=p.y
        for a,b in((-back,0),(out*t,0),(out*t+.004,thick*.5),(out*t,thick),(-back,thick)):vs.append((x,y+d.y*a,z+b))
    fs=[(i*5+k,i*5+(k+1)%5,(i+1)*5+(k+1)%5,(i+1)*5+k) for i in range(n) for k in range(5)]+[tuple(range(5)),tuple(n*5+k for k in range(5))[::-1]]
    o=obj(name,vs,fs,[m or TRIM]);o.data.use_auto_smooth=True;o.data.auto_smooth_angle=.7;return o
def skirt(f0,f1,z,out=.035,m=None):
    for s in(-1,1):
        P=pside(s,0);vs=[];n=16
        for i in range(n+1):
            f=f0+(f1-f0)*i/n;p=P(f,z+.07);x=abs(p.x) if p else .84;k=.3+.7*min(1,min(i,n-i)/2.5)
            for a,b in((-.10,0),(out*k,0),(out*k+.003,.008),(out*k,.016),(-.02,.03),(-.10,.03)):vs.append((s*(x+a),-f,z+b))
        fs=[(i*6+k,i*6+(k+1)%6,(i+1)*6+(k+1)%6,(i+1)*6+k) for i in range(n) for k in range(6)]+[tuple(range(6)),tuple(n*6+k for k in range(6))[::-1]];o=obj('skirt',vs,fs,[m or TRIM]);o.data.use_auto_smooth=True;o.data.auto_smooth_angle=.7
def mirror2(f,z,w,m=None):
    for s in(-1,1):
        vs=[];n=14;rows=[(-.062,.80,.86),(-.055,1,1),(-.01,1,1),(.03,.86,.88),(.058,.55,.60),(.068,.15,.2)]
        for a,sx,sz in rows:
            for i in range(n):
                t=2*math.pi*i/n;c,q=math.cos(t),math.sin(t);k=(abs(c)**4+abs(q)**4)**-.25;vs.append((s*(w+.115+.088*sx*c*k*.97+(.02*(1-sx))),-(f+a-.03*c*0),z+.045+.058*sz*q*k*.97))
        fs=[(r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i) for r in range(5) for i in range(n)]+[tuple(range(n)),tuple(5*n+i for i in range(n))[::-1]];obj('mirror',vs,fs,[m or PAINT])
        box((s*(w+.115),f-.0635,z+.045),(.150,.004,.092),CHROME,.0018);box((s*(w+.03),f+.004,z-.012),(.13,.036,.020),TRIM,.008);box((s*(w+.115),f+.004,z-.014),(.13,.10,.008),TRIM,.003);box((s*(w+.175),f+.034,z+.045),(.05,.012,.009),AMBER,.003)
def cabin2(C,g):
    G=C['G'];g0,g1=G['prof'][0][0],G['ws'];zb,wb=g['zb'],g['wb'];w=wb(g1)-.09;ft=.30+C.get('lift',0);zd=zb(g0-.2)-.03
    # ön konsol: sürücü tarafında siperlik, ortada ekran
    vs=[];n=20;prof=[(g0+.06,zd-.02),(g0-.12,zd+.012),(g0-.30,zd+.018),(g0-.42,zd-.01),(g0-.46,zd-.06),(g0-.42,zd-.14),(g0-.36,zd-.24),(g0-.10,zd-.34)]
    for i in range(n+1):
        x=w*1.0*(2*i/n-1)
        for j,(f,z) in enumerate(prof):
            h=math.exp(-((x-.36)/.17)**4)*(.055 if j in(2,3) else .02 if j==4 else 0);vs.append((x,-(f+.10*(x/w)**2*(1 if j<3 else .4)),z+h))
    k=len(prof);obj('dash',vs,[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(n) for j in range(k-1)],[DASH])
    fd=g0-.47;box((.0,fd+.02,zd-.02),(.27,.018,.13),SCR,.006,rot=(-.18,0,0));box((.36,fd+.075,zd-.005),(.27,.02,.10),SCR,.008,rot=(-.35,0,0))
    for x in(-w+.10,-.21,.17,w-.08):box((x,fd+.02,zd-.075),(.11,.02,.045),TRIM,.006)
    box((0,g0-.95,ft+.17),(.22,1.0,.22),DASH,.04);cyl((0,g0-.80,ft+.33),.028,.05,CHROME,'z',14);cyl((0,g0-.80,ft+.38),.024,.05,TRIM,'z',14);box((0,(g0+G['prof'][-1][0])/2,ft-.01),(w*2,g0-G['prof'][-1][0]-.1,.02),LINER)
    fe=C['eye'][2]-.05;q=C.get('sk',1);rz=.24+(1-q)*.9
    for x in(-.36,.36):
        y=fe;dy=(1-q)*.35
        box((x,y+.26,ft+.13*q),(.50,.52,.15*q),SEAT,.055*q,rot=(-.10,0,0));box((x,y-.06-dy*.5,ft+.42*q),(.47,.13,.62*q),SEAT,.055,rot=(rz,0,0));box((x,y-.02-dy*.5,ft+.44*q),(.23,.11,.50*q),RED,.04,rot=(rz,0,0));box((x,y-.17-dy,ft+.79*q),(.25,.09,.17*q),SEAT,.035,rot=(rz*.8,0,0))
        for e in(-1,1):box((x+e*.225,y+.01-dy*.5,ft+.40*q),(.06,.17,.44*q),SEAT,.027,rot=(rz,0,0));box((x+e*.22,y+.28,ft+.19*q),(.07,.44,.10),SEAT,.03)
    if C.get('back',True):
        y=fe-.95;box((0,y+.22,ft+.14),(w*1.7,.46,.16),SEAT,.05);box((0,y-.06,ft+.42),(w*1.7,.13,.58),SEAT,.05,rot=(.3,0,0))
    for s in(-1,1):box((s*(w+.045),g0-.95,zb(0)-.10),(.05,1.15,.10),DASH,.02);box((s*(w+.02),g0-.88,zb(0)-.16),(.07,.42,.05),SEAT,.02)
def cabcut(B,C,g):
    G=C['G'];a,b=G['prof'][0][0]-.03,G['prof'][-1][0]+G.get('shelf',.16);n=12;vs=[];ft=.285+C.get('lift',0)
    for z in(ft,1.6):
        for s in(1,-1):
            for i in(range(n+1) if s>0 else range(n,-1,-1)):
                f=a+(b-a)*i/n;vs.append((s*(g['wb'](f)-.055),-f,z))
    m=2*(n+1);carve(B,vs,[tuple(range(m)),tuple(range(2*m-1,m-1,-1))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],LINER)
TB=TG=None;INFO_={};CLEAN=[]
def use(t):
    global TR
    TR=t
def gapS(P_,w=.0032):both(lambda s:line(pside(s,.0004),P_,w))
def gapT(P_,w=.0032,mir=True):[line(ptop(.0004),[(s*x,f) for x,f in P_],w) for s in((-1,1) if mir else (1,))]
def gapB(P_,w=.0032,mir=False):[line(pback(.0004),[(s*x,z) for x,z in P_],w) for s in((-1,1) if mir else (1,))]
def beltline(C,g,m=None,w=.0085):
    G=C['G'];s0,s1=G['win'];sh=pch(G['shear']) if 'shear' in G else (lambda f:0)
    for s in(-1,1):tube([V((s*(g['wb'](f)+.013),-(f+sh(f)),g['zb'](f)+.001)) for f in[s0+.02+(s1-s0-.02)*i/24 for i in range(25)]],w,m or TRIM)
def plate(z,w=.24,h=.055):
    INFO_['plate']=z
    Pocket(None,'B',[(-w,z-h),(w,z-h)],[(-w,z+h),(w,z+h)],0,8,3,cut=False).sheet(TRIM,-.003)
def fuel(f,z,r=.075):line(pside(-1,.0004),[(f+r*math.cos(t*.5236),z+r*math.sin(t*.5236)) for t in range(12)],.0026,BLACK,True)
def fin(f,g):
    z=g['zc'](f);vs=[(0,-(f+.09),z-.005),(.018,-(f-.07),z-.008),(-.018,-(f-.07),z-.008),(0,-(f-.075),z+.055),(0,-(f-.03),z+.045)];obj('finn',vs,[(0,1,4),(1,3,4),(0,4,2),(2,4,3),(1,2,3)],[PAINT],smooth=False)
def wiper(C,g):
    G=C['G'];g0=G['prof'][0][0]
    for x0,x1 in((-.02,.50),(-.55,-.06)):
        ps=[]
        for i in range(9):
            x=x0+(x1-x0)*i/8;f=g0+.015+G.get('bow',.16)*(1-(x/.8)**2)-.05-.05*i/8;ps.append(V((x,-f,g['zc'](g0-.05-.05*i/8)+.014)))
        tube(ps,.0055,BLACK,res=0)
def common(C):
    global TB,TG
    B,T=lower(C);TB=tree(B);CLEAN[:]=[B.data.copy()];g_o,g=green(C,T);TG=tree(g_o);use(TB);return B,T,g
SPEC={}
exec(open('arac_spec.py').read())
def renormal(B):
    """kesilmiş kaportaya, kesilmeden önceki pürüzsüz yüzeyin normallerini geri ver"""
    m0=CLEAN[0];m0.calc_loop_triangles();tris=[tuple(t.vertices) for t in m0.loop_triangles];vs=[v.co.copy() for v in m0.vertices];vn=[v.normal.copy() for v in m0.vertices];tr=BVHTree.FromPolygons(vs,tris)
    from mathutils.interpolate import poly_3d_calc
    me=B.data;me.use_auto_smooth=True;me.auto_smooth_angle=.62
    for p in me.polygons:p.use_smooth=True
    me.calc_normals_split();out=[l.normal.copy() for l in me.loops];n=0
    for p in me.polygons:
        if p.material_index!=0:continue
        for li in p.loop_indices:
            co=me.vertices[me.loops[li].vertex_index].co;h=tr.find_nearest(co,.004)
            if h[0] is None:continue
            t=tris[h[2]];w=poly_3d_calc([vs[i] for i in t],h[0]);N=(vn[t[0]]*w[0]+vn[t[1]]*w[1]+vn[t[2]]*w[2]).normalized()
            if p.area>2e-6 and N.dot(p.normal)<.3:continue
            out[li]=N;n+=1
    me.normals_split_custom_set(out);print('NORMAL',n,len(out))
def finish(nm,B,C):
    renormal(B)
    from collections import Counter
    cn=Counter()
    for o in objs:cn[o.name.split('.')[0]]+=sum(len(p.vertices)-2 for p in o.data.polygons)
    print('SAYIM',cn.most_common(9))
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.name.split('.')[0] in('liner','gh','body'):continue
        active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs:
        if not o.data.use_auto_smooth:o.data.use_auto_smooth=True;o.data.auto_smooth_angle=.62
        for p in o.data.polygons:
            if o.name.split('.')[0]!='finn':p.use_smooth=True
    # sert kenarlar birleşince kaybolmasın
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=B;B.data.use_auto_smooth=True;B.data.auto_smooth_angle=.62;bpy.ops.object.join();B.name=nm;return B
def bake(B):
    """girintilerin ne kadar gök gördüğü: her köşeden yarımküreye ışın"""
    me=B.data;names=[m.name for m in me.materials];thru={i for i,n in enumerate(names) if n in('sGlass','sLens')};vs=[v.co.copy() for v in me.vertices]
    T_=BVHTree.FromPolygons(vs,[tuple(p.vertices) for p in me.polygons if p.material_index not in thru]);random.seed(4);D=[]
    n=36
    for k in range(n):
        z=math.sqrt(1-(k+.5)/n);r=math.sqrt(1-z*z);a=k*2.39996;D.append((r*math.cos(a),r*math.sin(a),z))
    a=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=a;me.color_attributes.render_color_index=0;tot=0;L=.55
    for v in me.vertices:
        N=v.normal;t=N.orthogonal().normalized();b=N.cross(t);o=v.co+N*.006;oc=0
        for x,y,z in D:
            h=T_.ray_cast(o,t*x+b*y+N*z,L)
            if h[0] is not None:oc+=(1-h[3]/L)**.7
        q=1-oc/n;q=q**1.25*(.80+.20*min(1,max(0,v.co.z/.45)));a.data[v.index].color=(q,q,q,1);tot+=q
    print('AO ort',round(tot/len(me.vertices),2))
def view(nm,C,B,outs,res=(760,430)):
    wf,wr,R,wx=C['st'];sc.world=sc.world or bpy.data.worlds.new('w');wd=sc.world;wd.use_nodes=True;nt=wd.node_tree
    if 'Sky' not in nt.nodes:
        sk=nt.nodes.new('ShaderNodeTexSky');sk.name='Sky';sk.sky_type='HOSEK_WILKIE';sk.sun_direction=(.4,-.5,.75);nt.links.new(sk.outputs[0],nt.nodes['Background'].inputs[0])
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.6,.35,.3);sc.collection.objects.link(l);bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(mat('yer',(.16,.16,.165),.85))
    for f in(wf,wr):
        for s in(-1,1):
            cyl((s*wx,f,R),R,.22,BLACK,'x',40);cyl((s*(wx+.012),f,R),R*.74,.205,TRIM,'x',40)
            for k in range(5):box((s*(wx+.112),f,R),(.012,.045,R*1.42),CHROME,.004,rot=(k*math.pi/5,0,0))
    sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='Filmic';sc.view_settings.exposure=.35;sc.view_settings.look='Medium High Contrast'
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(c);sc.camera=c;c.data.lens=50
    V_={'on':(4.0,-5.6,1.35),'arka':(4.0,5.7,1.5),'yan':(8.2,0,1.0),'yuz':(0,-7.4,1.0),'sirt':(0,7.4,1.1)}
    for v in outs:
        p=V_[v];c.location=p;c.rotation_euler=(V((0,0,.58))-V(p)).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'/tmp/n_{nm}_{v}.png';bpy.ops.render.render(write_still=True)
A=sys.argv[sys.argv.index('--')+1:];names=[a for a in A if a in SPEC] or list(SPEC);views=[a[1:] for a in A if a[0]=='+']
for nm in names:
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    objs.clear();C=SPEC[nm];PAINT.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*C['col'],1);B=C['make'](C);arches2(B,C,C.get('lipm'));B=finish(nm,B,C);INFO_['eye']=C['eye'];INFO_['st']=C['st'];print('BILGI',nm,INFO_,flush=True);print('CAR',nm,sum(len(p.vertices)-2 for p in B.data.polygons),flush=True)
    if '--bake' in A:
        bake(B);bpy.ops.object.select_all(action='DESELECT');active(B);bpy.ops.export_scene.gltf(filepath=os.path.abspath(nm+'.glb'),export_apply=True,export_texcoords=False,export_animations=False,use_selection=True)
    if views:view(nm,C,B,views)
