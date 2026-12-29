# shrink a GLB: 16-bit positions, 8-bit normals, merged vertices (KHR_mesh_quantization, read natively by three.js)
import sys,json,struct,numpy as np,base64
def go(src,dst):
    b=open(src,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
        st=v.get('byteStride');assert not st or st==np.dtype(t).itemsize*c;return np.frombuffer(B,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
    nd=[x for x in j['nodes'] if 'mesh' in x];assert len(nd)==1 and not any(k in nd[0] for k in('rotation','scale','matrix'))
    pr=j['meshes'][nd[0]['mesh']]['primitives'];Ps=[acc(p['attributes']['POSITION']) for p in pr];A=np.vstack(Ps);lo,hi=A.min(0),A.max(0);c=(lo+hi)/2;h=float((hi-lo).max()/2)*1.0001
    out=b'';views=[];accs=[];prims=[]
    def add(raw,target,stride=None):
        nonlocal out
        out+=b'\0'*(-len(out)%4);v=dict(buffer=0,byteOffset=len(out),byteLength=len(raw),target=target)
        if stride:v['byteStride']=stride
        out+=raw;views.append(v);return len(views)-1
    tri=0
    for p,P in zip(pr,Ps):
        q=np.round((P-c)/h*32767).astype(np.int16);N=np.round(acc(p['attributes']['NORMAL'])*127).astype(np.int8);I=acc(p['indices']).ravel()
        at=p['attributes'];co=acc(at['COLOR_0']) if 'COLOR_0' in at else None;co=np.full((len(q),1),255) if co is None else np.round(co[:,:1]*(255. if co.dtype.kind=='f' else 255./np.iinfo(co.dtype).max));key=np.c_[q,N.astype(np.int16),(np.round(co/8)*8).clip(0,255).astype(np.int16)];u,inv=np.unique(key,axis=0,return_inverse=True);I=inv.ravel()[I].reshape(-1,3);I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])];tri+=len(I)
        # order vertices by first use, so neighbours sit together
        o,first=np.unique(I.ravel(),return_index=True);o=o[np.argsort(first)];mp=np.zeros(len(u),int);mp[o]=np.arange(len(o));u=u[o];I=mp[I]
        qp=np.c_[u[:,:3],np.zeros(len(u),np.int16)].astype('<i2');nn=np.c_[u[:,3:6],np.zeros(len(u))].astype(np.int8);cc=np.c_[u[:,6],u[:,6],u[:,6],np.full(len(u),255)].astype(np.uint8);small=len(u)<65536
        a=len(accs);accs+=[dict(bufferView=add(qp.tobytes(),34962,8),componentType=5122,normalized=True,count=len(u),type='VEC3',min=[int(x) for x in u[:,:3].min(0)],max=[int(x) for x in u[:,:3].max(0)]),
          dict(bufferView=add(nn.tobytes(),34962,4),componentType=5120,normalized=True,count=len(u),type='VEC3'),dict(bufferView=add(I.astype('<u2' if small else '<u4').tobytes(),34963),componentType=5123 if small else 5125,count=I.size,type='SCALAR'),dict(bufferView=add(cc.tobytes(),34962,4),componentType=5121,normalized=True,count=len(u),type='VEC4')]
        prims.append(dict(attributes=dict(POSITION=a,NORMAL=a+1,COLOR_0=a+3),indices=a+2,material=p['material']))
    t=np.array(nd[0].get('translation',[0,0,0]))
    J=dict(asset=dict(version='2.0'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=nd[0].get('name','car'),mesh=0,translation=[float(x) for x in c+t],scale=[h]*3)],
      meshes=[dict(primitives=prims)],materials=[{k:v for k,v in m.items() if k!='extensions'} for m in j['materials']],accessors=accs,bufferViews=views,buffers=[dict(byteLength=len(out))])
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*(-len(js)%4);out+=b'\0'*(-len(out)%4)
    r=struct.pack('<4sII',b'glTF',2,28+len(js)+len(out))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(out),b'BIN\0')+out
    open(dst,'wb').write(r);print(src,len(b)//1024,'->',len(r)//1024,'KB',tri,'ucgen')
    return base64.b64encode(r).decode()
D={k:go(k+'.glb',k+'.q.glb') for k in('cihat','berk','mehmed','atanur','semi','furkan','suv')}
json.dump(D,open('araclar.json','w'))
