# desert sprint: a closed course on paper, raced only from the start to `fin`
import json,numpy as np
W=[(0,0),(0,300),(0,640),(50,930),(230,1150),(320,1420),(215,1690),(260,1970),(520,2110),(800,2010),(1030,2110),(1290,2240),(1530,2260),(1660,2130),(1590,1990),(1420,1930),(1350,1790),(1450,1670),(1660,1640),(1930,1590),(2130,1420),(2100,1170),(2250,930),(2210,700),(2060,610),(1890,640),(1770,540),(1760,360),(1580,270),(1350,350),(1130,240),(960,30),(730,-150),(480,-310),(190,-400),(20,-260)]
p=np.array(W,float);n=len(p);out=[]
def cr(a,b,c,d,t): # centripetal
    k=[0]
    for u,v in((a,b),(b,c),(c,d)):k.append(k[-1]+np.hypot(*(v-u))**.5)
    t=k[1]+(k[2]-k[1])*t
    L=lambda P,Q,i,j:P*(k[j]-t)/(k[j]-k[i])+Q*(t-k[i])/(k[j]-k[i])
    A1,A2,A3=L(a,b,0,1),L(b,c,1,2),L(c,d,2,3);B1=L(A1,A2,0,2);B2=L(A2,A3,1,3);return L(B1,B2,1,2)
for i in range(n):
    for t in np.linspace(0,1,60,endpoint=False):out.append(cr(p[i-1],p[i],p[(i+1)%n],p[(i+2)%n],t))
q=np.array(out);s=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[q,q[:1]],axis=0).T))];L=s[-1];g=np.arange(0,L,6);Q=np.r_[q,q[:1]]
r=np.c_[np.interp(g,s,Q[:,0]),np.interp(g,s,Q[:,1])]
for _ in range(6):r=(np.roll(r,1,0)+2*r+np.roll(r,-1,0))/4   # rounds the joints
r-=r[0];d=np.roll(r,-1,0)-r;h=np.unwrap(np.arctan2(d[:,1],d[:,0]));R=6/np.maximum(1e-6,abs(np.diff(np.r_[h,h[:1]+(h[-1]-h[0]>0 and 2*np.pi or -2*np.pi)])))
i0=int(np.argmin(np.hypot(*(r-(np.array([860,-50])-np.array(W[0]))).T)));fin=round(i0/len(r),3)
print('boy',L,'yaris',fin*L,'fin',fin,'en dar R',R[:i0].min().round(),[round(i/len(r),3) for i in range(1,i0) if R[i]<110 and R[i]==R[max(0,i-25):i+25].min()])
T=[t for t in json.load(open('tracks.json')) if t['name']!='Çöl Sprinti']
T.append(dict(name='Çöl Sprinti',km=round(fin*L/1000,1),laps=fin,fin=fin,desert=1,pts=[[round(a,1),round(b,1)] for a,b in r[::2]],turns=[[.09,'Kum Kapısı'],[.2,'Vaha'],[.27,'Yılan Sırtı'],[.4,'Kızıl Kanyon'],[.5,'Büyük Tepe'],[.6,'Deve Hörgücü'],[.7,'Rüzgâr Geçidi'],[.8,'Tuz Düzlüğü']],kerb=['#c41a14','#e6e6e6'],run='kum',trees=0,leaf=0,hw=7.5))
json.dump(T,open('tracks.json','w'),ensure_ascii=False,separators=(',',':'))
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;plt.figure(figsize=(6,5));plt.plot(-r[:i0,0],r[:i0,1]);plt.plot(-r[i0:,0],r[i0:,1],':');[plt.annotate(n,(-r[int(f*len(r)),0],r[int(f*len(r)),1]),fontsize=7) for f,n in T[-1]['turns']];plt.axis('equal');plt.savefig('/tmp/rota.png')
