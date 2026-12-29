// ---------- sound workshop: every sound is computed here from what makes it, nothing is recorded ----------
// engines: fire = crank angles of the cylinders, bank = which exhaust side each one blows into, red = real revs at the top of the dial
const SR=32000,ENG=[
{fire:[0,180,360,540],bank:[0,0,0,0],red:6700,pipe:2.7,rough:1.15,dark:.9,turbo:.9}, // inline four, turbo
{fire:[0,72,144,216,288,360,432,504,576,648],bank:[0,1,0,1,0,1,0,1,0,1],red:7300,pipe:1.8,rough:.7,dark:.95,turbo:0}, // V10
{fire:[0,90,180,270,360,450,540,630],bank:[0,1,1,0,1,0,0,1],red:6300,pipe:3.1,rough:1.25,dark:.82,turbo:0}, // cross-plane V8: the banks fire unevenly, hence the burble
{fire:[0,120,240,360,480,600],bank:[0,1,0,1,0,1],red:6600,pipe:2.4,rough:1,dark:.95,turbo:.4}, // V6, two turbos
{fire:[0,60,120,180,240,300,360,420,480,540,600,660],bank:[0,1,0,1,0,1,0,1,0,1,0,1],red:6300,pipe:2.2,rough:.8,dark:.8,turbo:0}, // V12
{fire:[0,120,240,360,480,600],bank:[0,0,0,0,0,0],red:7000,pipe:2.2,rough:.9,dark:1,turbo:.5}, // inline six
{fire:[0,120,240,360,480,600],bank:[0,1,0,1,0,1],red:5200,pipe:3.0,rough:1.4,dark:.72,turbo:.7}]; // big V6 of the 4x4
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// simple filters over a loop: run twice so the end flows into the beginning
function biq(x,type,f,Q,dB=0,loop=1){const w=2*Math.PI*Math.min(f,SR*.45)/SR,c=Math.cos(w),a=Math.sin(w)/(2*Q),A=Math.pow(10,dB/40);let b0,b1,b2,a0,a1,a2;if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=b0;a0=1+a;a1=-2*c;a2=1-a}else if(type==='hp'){b0=(1+c)/2;b1=-1-c;b2=b0;a0=1+a;a1=-2*c;a2=1-a}else if(type==='bp'){b0=a;b1=0;b2=-a;a0=1+a;a1=-2*c;a2=1-a}else{b0=1+a*A;b1=-2*c;b2=1-a*A;a0=1+a/A;a1=-2*c;a2=1-a/A}
b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;let p=0,q=0,r=0,s=0;const n=x.length,y=new Float32Array(n);for(let k=loop?0:1;k<2;k++)for(let i=0;i<n;i++){const v=b0*x[i]+b1*p+b2*q-a1*r-a2*s;q=p;p=x[i];s=r;r=v;y[i]=v}return y}
const rms=x=>{let s=0;for(const v of x)s+=v*v;return Math.sqrt(s/x.length)},level=(x,to)=>{const k=to/(rms(x)||1);for(let i=0;i<x.length;i++)x[i]*=k;return x};
// one loop of a running engine: each firing is a burst of gas that rings down its exhaust; no two are quite alike
function engineLoop(k,rev,load){const E=ENG[k],T_=120/rev,K=Math.max(6,Math.round(1.25/T_)),n=Math.round(K*T_*SR),cyc=n/K,rr=rnd(k*1000+rev+load*7),B=[new Float32Array(n),new Float32Array(n)],intake=new Float32Array(n),fr=rev/E.red,own=E.fire.map(()=>1+(rr()-.5)*.22*E.rough),late=E.fire.map(()=>(rr()-.5)*.006*E.rough);
const td=(load?.0017:.0025)*SR,tr=.00022*SR,push=cyc*.19,plen=Math.min(cyc*.5,Math.round(td*6+push))|0;
for(let c=0;c<K;c++)for(let j=0;j<E.fire.length;j++){const wob=(load?.10:.30)*E.rough*(1.25-fr),amp=own[j]*(1+(rr()-.5)*wob)*(load?1:(rr()<.10?1.7:.8)),at=(c+E.fire[j]/720+late[j]+(rr()-.5)*.004*(1.4-fr))*cyc,b=B[E.bank[j]],i0=Math.floor(at),nz=(load?.34:.22)*(.5+fr*.5);let g=0;
for(let i=0;i<plen;i++){const t=i-(at-i0);if(t<0)continue;const blow=(1-Math.exp(-t/tr))*Math.exp(-t/td),sw=t<push?Math.sin(Math.PI*t/push):0;g+=((rr()*2-1)-g)*.55;const v=amp*(blow*(1+g*nz*2.2)+sw*(.20+g*nz*.5)-.12*Math.exp(-t/(td*3))),q=(i0+i)%n;b[q]+=v;intake[q]+=amp*sw*(1+g*1.4)}}
// pipes: the pulse runs to the open end and comes back upside down, dulled a little each time
const out=new Float32Array(n);for(let s=0;s<2;s++){const x=B[s],D=Math.round(2*E.pipe*(s?1.045:1)/470*SR),d2=Math.round(2*.42/430*SR),y=new Float32Array(n),z=new Float32Array(n);let l1=0,l2=0;const rf=.56-.10*fr,cut=load?.42:.25;for(let p=0;p<3;p++)for(let i=0;i<n;i++){l1+=(y[(i-D+n*4)%n]-l1)*cut;y[i]=x[i]-rf*l1}for(let p=0;p<2;p++)for(let i=0;i<n;i++){l2+=(z[(i-d2+n)%n]-l2)*.5;z[i]=y[i]-.34*l2}const w=s?.62:1;for(let i=0;i<n;i++)out[i]+=z[i]*w}
let m=0;for(const v of out)m+=v;m/=n;for(let i=0;i<n;i++)out[i]-=m;level(out,.3);const dr=load?2.5:1.15;for(let i=0;i<n;i++)out[i]=Math.tanh(out[i]*dr);
let y=biq(out,'hp',38,.7);y=biq(y,'pk',115,.8,load?5:4);y=biq(y,'pk',330,.9,load?2.5:0);y=biq(y,'pk',1900,1.1,load?1.5:-5);y=biq(y,'lp',(load?2100+2700*fr:700+900*fr)*E.dark,.75);y=biq(y,'lp',(load?6200:2400)*E.dark,.6);level(y,.2);
if(load){let a=biq(intake,'bp',230+260*fr,1.1);a=biq(a,'pk',620,1.4,5);level(a,.05+.07*fr);for(let i=0;i<n;i++)y[i]+=a[i]}
// valve gear and belts, faint
const mec=new Float32Array(n);for(let i=0;i<n;i++)mec[i]=(rr()*2-1)*(.4+.6*Math.pow(.5+.5*Math.sin(2*Math.PI*i/cyc*E.fire.length),6));const mm=biq(mec,'bp',2600,1);level(mm,load?.006:.009);for(let i=0;i<n;i++)y[i]+=mm[i];return level(y,.2)}
// unburnt fuel going off in the pipe: a crack, a thump, and the pipe ringing after it
function popSound(v){const rr=rnd(900+v),big=v%3===0?1:v%3===1?.75:.5,n=SR*.42|0,x=new Float32Array(n),D=Math.round(2*(1.5+rr()*.9)/520*SR),hit=1+(v%2);for(let h=0;h<hit;h++){const o=h*(.018+rr()*.03)*SR|0,a=h?.55:1;for(let i=o;i<n;i++){const t=(i-o)/SR;x[i]+=a*(Math.exp(-t/.0009)*1.6-Math.exp(-t/.004)*.75)+a*(rr()*2-1)*(Math.exp(-t/.007)*.9+Math.exp(-t/.035)*.28*big)}}
const y=new Float32Array(n);let l=0;for(let i=0;i<n;i++){l+=((i>=D?y[i-D]:0)-l)*.38;y[i]=x[i]-.68*l}let z=biq(y,'pk',170,.8,8*big,0);z=biq(z,'pk',760,1,4,0);z=biq(z,'lp',3600+1400*rr(),.7,0,0);z=biq(z,'hp',45,.7,0,0);let ph=0;for(let i=0;i<n;i++){const t=i/SR;ph+=2*Math.PI*(52+75*Math.exp(-t/.02))/SR;z[i]=Math.tanh(z[i]*1.7+Math.sin(ph)*Math.exp(-t/.07)*.75*big)*Math.min(1,(n-i)/900)}return z}
// a struck panel: many clashing vibrations that die at different speeds
function modes(rr,n,lo,hi,dl,dh){return Array.from({length:n},()=>{const f=lo*Math.pow(hi/lo,rr());return{f,d:dl*Math.pow(dh/dl,rr())*Math.pow(300/f,.35),a:(.35+rr())*Math.pow(200/f,.42)}})}
function strike(x,o,ms,amp,rr){for(const m of ms){const w=2*Math.PI*m.f/SR,r=Math.exp(-1/(m.d*SR)),c=2*r*Math.cos(w),q=-r*r;let a=0,b=amp*m.a*Math.sin(w)*(.5+rr()),N=Math.min(x.length-o,m.d*SR*5|0);for(let i=0;i<N;i++){const v=c*b+q*a;x[o+i]+=v;a=b;b=v}}}
// kind 0 car to car, 1 guard rail | sev 0 light, 1 medium, 2 heavy
function crashBuf(kind,sev,v){const rr=rnd(kind*100+sev*10+v+5),len=[.7,1.3,2][sev],n=SR*len|0,x=new Float32Array(n),low=new Float32Array(n),fine=new Float32Array(n);
// the blow itself: tonnes of car, heard as a dull weight
let ph=0;const f0=[70,56,46][sev];for(let i=0;i<n;i++){const t=i/SR;ph+=2*Math.PI*(f0+70*Math.exp(-t/.018))/SR;low[i]=Math.sin(ph)*Math.exp(-t/(.07+.05*sev))*(.7+.25*sev)+(rr()*2-1)*Math.exp(-t/.012)*.8}
// sheet metal folding: a crowd of small blows that thins out
const body=modes(rr,26,kind?110:150,kind?2300:2900,.012,kind?.10:.055),hits=[9,34,72][sev],span=[.10,.30,.52][sev];strike(x,0,body,1.1,rr);for(let h=0;h<hits;h++){const t=Math.pow(rr(),1.8)*span,sub=body.filter(()=>rr()<.34);strike(x,t*SR|0,sub,(.25+rr()*.6)*(1-t/span*.7),rr)}
for(let i=0;i<n;i++){const t=i/SR,e=Math.exp(-t/(span*.38))*(.5+.5*Math.sin(i*.021+Math.sin(i*.0063)*4)**2);x[i]+=(rr()*2-1)*e*.30}
if(kind){const rail=modes(rr,9,95,620,.18,.55);strike(x,0,rail,[.35,.55,.75][sev],rr);strike(x,.06*SR|0,rail,.3,rr)}
// lamps, trim and glass coming down afterwards
const bits=[4,40,110][sev];for(let h=0;h<bits;h++){const t=.03+Math.pow(rr(),1.5)*(len-.25),g=rr()<.55;strike(fine,t*SR|0,[{f:g?3000+rr()*5200:1300+rr()*1900,d:g?.006+rr()*.022:.004+rr()*.008,a:1},{f:g?5200+rr()*5000:2300+rr()*1600,d:.006,a:.6}],(.05+rr()*rr()*.30)*(1-t/len*.6),rr)}
let y=biq(x,'pk',240,.9,4,0);y=biq(y,'lp',5200,.7,0,0);level(y,.16);level(low,.15);const z=new Float32Array(n);let pk=0;for(let i=0;i<n;i++){z[i]=Math.tanh((y[i]*1.7+low[i]*1.35)*1.5)+fine[i]*(.35+.25*sev);pk=Math.max(pk,Math.abs(z[i]))}for(let i=0;i<n;i++)z[i]*=.95/pk*Math.min(1,(n-i)/1600);return z}
// loops: bodywork dragged along steel, and tyres giving way
const seam=(x,k)=>{const n=x.length-k,y=x.slice(0,n);for(let i=0;i<k;i++){const u=i/k;y[i]=x[i]*Math.sqrt(u)+x[n+i]*Math.sqrt(1-u)}return y};
function scrapeLoop(){const rr=rnd(77),n=SR*2.4|0,x=new Float32Array(n),ms=modes(rr,20,240,3600,.01,.05);let t=0;while(t<n-200){strike(x,t|0,ms.filter(()=>rr()<.28),.2+rr()*rr()*.9,rr);t+=(.003+rr()*rr()*.022)*SR}let g=0;for(let i=0;i<n;i++){g+=((rr()*2-1)-g)*.6;x[i]+=g*.12}return level(seam(biq(x,'lp',4600,.7,0,0),SR*.3|0),.16)}
function screechLoop(){const rr=rnd(41),n=SR*3|0,x=new Float32Array(n),V=[[1,.5],[1.013,.36],[.742,.30],[1.49,.12]].map(([m,a])=>({m,a,p:rr()*6,w:0,s:0}));for(let i=0;i<n;i++){let y=0;for(const v of V){if(i%180===0)v.s=(rr()-.5)*.10;v.w+=(v.s-v.w)*.004;v.p+=2*Math.PI*690*v.m*(1+v.w)/SR;const q=Math.sin(v.p);y+=v.a*(q+.42*Math.sin(2*v.p+.6)+.2*Math.sin(3*v.p))}x[i]=y*(.72+.28*Math.sin(i*.0041+Math.sin(i*.0009)*3))+(rr()*2-1)*.55}let y=biq(x,'bp',980,.55,0,0);y=biq(y,'pk',1500,1,3,0);y=biq(y,'lp',3300,.7,0,0);return level(seam(y,SR*.4|0),.16)}
// open air answering back: a few late echoes and a soft tail, denser between buildings
function airBuf(town){const rr=rnd(town?3:2),n=SR*(town?1.3:.9)|0,x=new Float32Array(n);for(const[t,a]of town?[[.021,.5],[.034,.42],[.052,.36],[.077,.3],[.11,.2]]:[[.055,.26],[.09,.18],[.16,.13],[.24,.08]])x[t*SR|0]+=a*(rr()<.5?-1:1);let l=0;for(let i=0;i<n;i++){const t=i/SR;l+=((rr()*2-1)-l)*(town?.45:.3);x[i]+=l*Math.exp(-t/(town?.24:.17))*(town?.12:.05)*Math.min(1,t/.02)}return x}
