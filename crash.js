// ---------- crashes: real momentum for the cars, damage that is only for the eye ----------
const HL=2.2,HW_=.97,mass=c=>CARS[c.type].m||1,inertia=c=>mass(c)*2.7;
// one dial for how wildly cars are thrown about: 1 is full physics, 0 is no spin at all
const WILD=.6;let stuck=0,crashT=0;
function velOf(c){if(c.far&&c.nx)return[c.nx.vx,c.nx.vz];const h=c.bot?c.hb??c.h:c.h,s=Math.sin(h),k=Math.cos(h),l=c.bot?c.kv||0:c.lat||0;return[s*c.v+k*l,k*c.v-s*l]}
// overlap of two car-sized rectangles: push direction (out of b, towards a), depth and touching point
function touchBoxes(a,b){const ax=[Math.sin(a.h),Math.cos(a.h)],al=[ax[1],-ax[0]],bx=[Math.sin(b.h),Math.cos(b.h)],bl=[bx[1],-bx[0]],dx=a.x-b.x,dz=a.z-b.z;if(dx*dx+dz*dz>24)return null;let best=null;
for(const n of[ax,al,bx,bl]){const r=(f,l)=>Math.abs(n[0]*f[0]+n[1]*f[1])*HL+Math.abs(n[0]*l[0]+n[1]*l[1])*HW_,p=dx*n[0]+dz*n[1],o=r(ax,al)+r(bx,bl)-Math.abs(p);if(o<=0)return null;if(!best||o<best.o)best={o,x:n[0]*Math.sign(p||1),z:n[1]*Math.sign(p||1)}}
const pts=[],corners=(c,f,l,q,qf,ql)=>{for(const i of[-1,1])for(const j of[-1,1]){const x=c.x+f[0]*HL*i+l[0]*HW_*j,z=c.z+f[1]*HL*i+l[1]*HW_*j,u=x-q.x,w=z-q.z;if(Math.abs(u*qf[0]+w*qf[1])<=HL+.06&&Math.abs(u*ql[0]+w*ql[1])<=HW_+.06)pts.push([x,z])}};corners(a,ax,al,b,bx,bl);corners(b,bx,bl,a,ax,al);
const n=pts.length||1;best.px=pts.length?pts.reduce((s,p)=>s+p[0],0)/n:(a.x+b.x)/2;best.pz=pts.length?pts.reduce((s,p)=>s+p[1],0)/n:(a.z+b.z)/2;return best}
// push a car at a point; what the push does depends on where it lands
function shove(c,jx,jz,px,pz){const m=mass(c),rx=px-c.x,rz=pz-c.z,dw=clamp((rz*jx-rx*jz)/inertia(c),-3.4,3.4),dvx=jx/m,dvz=jz/m,dv=Math.hypot(dvx,dvz);
if(c===cars[0]){const s=Math.sin(c.h),k=Math.cos(c.h);c.v+=dvx*s+dvz*k;c.lat+=(dvx*k-dvz*s)*(.35+.65*WILD);c.yr=clamp(c.yr+dw*WILD,-4*WILD,4*WILD);if(dv>1.5)c.daze=Math.max(c.daze||0,clamp(dv/11+Math.abs(dw)/5,0,1.1)*WILD)}
else if(c.bot&&!c.far){const h=c.hb??c.h,s=Math.sin(h),k=Math.cos(h);c.v=clamp(c.v+dvx*s+dvz*k,0,110);c.kv=clamp((c.kv||0)+(dvx*k-dvz*s)*(.35+.65*WILD),-16,16);c.kw=clamp((c.kw||0)+dw*(.3+.7*WILD),-5,5)}return dv}
// how hard two cars meet, as an impulse on a (b gets the opposite)
function impulse(a,b,t){const[ux,uz]=velOf(a),[wx,wz]=velOf(b),ra=[t.px-a.x,t.pz-a.z],rb=[t.px-b.x,t.pz-b.z],ya=a.yr||0,yb=b.far&&b.nx?b.nx.yr:b.kw||0,rvx=ux+ya*ra[1]-(wx+yb*rb[1]),rvz=uz-ya*ra[0]-(wz-yb*rb[0]),vn=rvx*t.x+rvz*t.z;if(vn>=0)return null;
const cr=(r,x,z)=>r[1]*x-r[0]*z,ka=cr(ra,t.x,t.z),kb=cr(rb,t.x,t.z),j=-(1.22)*vn/(1/mass(a)+1/mass(b)+ka*ka/inertia(a)+kb*kb/inertia(b));
const tx=-t.z,tz=t.x,vt=rvx*tx+rvz*tz,f=clamp(-vt*.35,-.3*j,.3*j);return{x:t.x*j+tx*f,z:t.z*j+tz*f,j}}
function crashes(dt){const me=cars[0];crashT-=dt;for(const c of cars.slice(1)){if(!c.on||(net.on&&(c.done||me.done||t0<1.5)))continue;const t=touchBoxes(me,c);if(!t)continue;
const share=c.far?.5:mass(c)/(mass(me)+mass(c));me.x+=t.x*t.o*share;me.z+=t.z*t.o*share;if(c.bot&&!c.far){const h=c.hb??c.h,d=t.o*(1-share);c.kx=(c.kx||0)-(t.x*Math.cos(h)-t.z*Math.sin(h))*d;c.d-=(t.x*Math.sin(h)+t.z*Math.cos(h))*d/STEP}
const J=impulse(me,c,t);if(!J)continue;const dv=shove(me,J.x,J.z,t.px,t.pz);bump(me,t.px,t.pz,t.x,t.z,dv);
if(c.far){if(J.j>1.2){c.hitAt=t0;netHit(c.id,-J.x,-J.z,t.px,t.pz,-t.x,-t.z)}}else bump(c,t.px,t.pz,-t.x,-t.z,shove(c,-J.x,-J.z,t.px,t.pz))}
// computer cars only nudge each other aside
const B=cars.filter(c=>c.on&&c.bot&&!c.far);for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(Math.abs(a.d-b.d)*STEP>4.6)continue;const t=touchBoxes(a,b);if(!t)continue;const q=Math.sign((a.lane+(a.kx||0))-(b.lane+(b.kx||0))||1);a.kv=clamp((a.kv||0)+q*7*dt,-5,5);b.kv=clamp((b.kv||0)-q*7*dt,-5,5)}}
// a computer car knocked off its line slides, swings round, then gathers itself up again
function knocked(c,dt,i,lane){c.kx=(c.kx||0)+(c.kv||0)*dt;c.ka=wrap((c.ka||0)+(c.kw||0)*dt);const lo=-limR[i]+1.15-lane,hi=limL[i]-1.15-lane;if(c.kx<lo||c.kx>hi){const hit=Math.abs(c.kv||0);c.kx=clamp(c.kx,lo,hi);if(hit>2.5){const s=side(i),q=c.kv>0?1:-1;bump(c,c.x+s.x*q,c.z+s.z*q,-s.x*q,-s.z*q,hit);c.kw+=(R()-.5)*hit*.25}c.kv*=-.25;c.v*=.96}
const calm=Math.abs(c.kw||0)<.6?1:0;c.kv=(c.kv||0)*Math.exp(-2.4*dt)-c.kx*1.1*calm*dt;c.kw=(c.kw||0)*Math.exp(-2.1*dt)-c.ka*(calm?9:2)*dt;if(calm)c.ka*=Math.exp(-1.6*dt);c.v*=1-Math.min(.9,Math.abs(Math.sin(c.ka))*.9*dt);c.drift=Math.abs(c.ka)>.25;
if(c.drift&&!wet&&c.v>8&&R()<dt*40)emit(c.x-Math.sin(c.h)*1.3,.25,c.z-Math.cos(c.h)*1.3,R()-.5,1,R()-.5,1.2,.7,3.8,.3)}
// the barrier gives a little back and turns the car along itself
function barrier(me,ox,oz,hit){const px=me.x+ox*1.1+Math.sin(me.h)*HL*.75*Math.sign(Math.sin(me.h)*ox+Math.cos(me.h)*oz),pz=me.z+oz*1.1+Math.cos(me.h)*HL*.75*Math.sign(Math.sin(me.h)*ox+Math.cos(me.h)*oz),rx=px-me.x,rz=pz-me.z,k=rz*-ox-rx*-oz,j=(1+.3*WILD)*hit/(1/mass(me)+k*k/inertia(me));bump(me,px,pz,-ox,-oz,shove(me,-ox*j,-oz*j,px,pz))}
// sound, shake, sparks and a dent
function bump(c,px,pz,nx,nz,dv){if(dv<1.6||t0-(c.bumpAt??-9)<.18)return;c.bumpAt=t0;const s=clamp((dv-1.6)/13,.06,1),me=c===cars[0];if(me){shake=Math.min(1,Math.max(shake,.15+s*.95));crashSound(s)}
const n=Math.round(5+s*22),[vx,vz]=velOf(c);for(let i=0;i<n;i++)emit(px,.35+R()*.5,pz,vx*.6+nx*3*R()+(R()-.5)*9,1.5+R()*4.5,vz*.6+nz*3*R()+(R()-.5)*9,.25+R()*.4,.13,.05,1,[1,.62+R()*.3,.22,1],11);
if(s>.3)for(let i=0;i<s*9;i++)emit(px,.4+R()*.4,pz,vx*.5+(R()-.5)*7,2+R()*3.5,vz*.5+(R()-.5)*7,.8+R()*.6,.15,.12,1,[.08,.08,.09],10);
if(dv<2.6)return;const h=c.h,sn=Math.sin(h),k=Math.cos(h),rx=px-c.x,rz=pz-c.z,lx=clamp(rx*k-rz*sn,-1,1),lz=clamp(rx*sn+rz*k,-2.4,2.4),p=[+lx.toFixed(2),+lz.toFixed(2),+s.toFixed(2)];dent(c,...p);if(net.on&&(me||c.bot))netDent(c.id,p)}
function crashSound(s){if(!eng||muted||t0-crashT<0)return;const t=ac.currentTime,play=(type,f,q,v,len)=>{const b=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();b.buffer=eng.buf;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);b.connect(fl);fl.connect(g);g.connect(ac.destination);b.start(t,R()*1.4,len+.05)};
play('lowpass',320,.8,.35+s*.9,.16+s*.16);play('bandpass',1500+R()*700,1.2,.08+s*.4,.1+s*.25);if(s>.3)play('bandpass',3600+R()*900,3,.05+s*.14,.35+s*.3)}

// --- dents: each damaged car gets its own copy of the shape, pressed in where it was hit; scuffs are drawn by the paint
const DENTS=7;
function scuffPaint(m){const u={uHit:{value:Array.from({length:DENTS},()=>new T.Vector4(0,0,0,0))},uCar:{value:new T.Matrix4()}};m.userData.u=u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
s.vertexShader='uniform mat4 uCar;varying vec3 vCar;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCar=(uCar*vec4(position,1.)).xyz;');
s.fragmentShader=`uniform vec4 uHit[${DENTS}];varying vec3 vCar;
float sh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float scf=0.;for(int i=0;i<${DENTS};i++){float w=uHit[i].w;if(w>0.){vec3 q=vCar-uHit[i].xyz;q.y*=1.5;scf=max(scf,(1.-smoothstep(.1,.32+.42*w,length(q)))*(.55+.45*w));}}
if(scf>0.){float a=sn(vec2((vCar.x+vCar.z)*5.,vCar.y*46.)),b=sn(vec2((vCar.x+vCar.z)*17.,vCar.y*9.)+7.);float bare=smoothstep(.75,.85,a*.72+scf*.42)*smoothstep(.1,.5,scf),dirt=scf*(.32+.45*b);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-dirt*.62),vec3(.30,.31,.32),bare*.8);roughnessFactor=mix(roughnessFactor,.75,max(bare,dirt*.8));}`).replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-clamp(scf*1.1,0.,.9);\n#endif')};m.customProgramCacheKey=()=>'scuff';return m}
// soft folds: neighbouring layers (paint, lamps, trim) move together, so nothing pokes through
const fold=(x,y,z)=>Math.sin(x*7.3+z*5.1+1.3)*Math.sin(y*10.7+x*3.9)+.6*Math.sin(z*12.1-y*6.7+x*8.3);
function dent(c,lx,lz,s){if(!c.body)return;const nose=Math.abs(lz)/HL>Math.abs(lx)/HW_*.98,q=CARS[c.type],len=lz>0?q.lamp[2]+.06:-q.tail[2]+.04,y=(q.look?.72:.55)+(R()-.5)*.12,at=nose?[lx,y,Math.sign(lz)*len]:[Math.sign(lx||1)*(q.st[0]+.1),y,lz],dir=nose?[0,0,-Math.sign(lz)]:[-Math.sign(lx||1),0,0];
const u=c.paint.userData.u.uHit.value;c.hits=(c.hits||0)+1;u[(c.hits-1)%DENTS].set(at[0],at[1],at[2],clamp(.15+s*.85,0,1));
const rad=.34+.42*s,deep=(nose?.035:.024)+(nose?.11:.06)*s,cap=nose?.14:.075;
c.body.traverse(m=>{if(!m.isMesh||m.name==='sign')return;const from=m.userData.whole||m.geometry,pa=from.attributes.position;if(!pa.data)return;m.updateWorldMatrix(true,false);
const M=m.userData.mx||(m.userData.mx=SRCM[c.type]),sc=M.elements[0],tx=M.elements[12],ty=M.elements[13],tz=M.elements[14],src=pa.data.array,st=pa.data.stride,F=32767/sc;let mine=m.userData.whole?m.geometry:null,arr=mine&&mine.attributes.position.data.array,na=mine&&mine.attributes.normal.data.array,any=false;const ns=from.attributes.normal.data.stride;
for(let i=0,n=pa.count;i<n;i++){const k=i*st,x=src[k]/F+tx,yy=src[k+1]/F+ty,z=src[k+2]/F+tz,dx=x-at[0],dy=(yy-at[1])*.8,dz=z-at[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>=rad)continue;
if(!mine){mine=from.clone();m.userData.whole=from;m.geometry=mine;arr=mine.attributes.position.data.array;na=mine.attributes.normal.data.array}
const f=(1-d/rad)**1.3,g=deep*f*(.8+.28*fold(x,yy,z));any=true;for(let a=0;a<3;a++){const moved=(arr[k+a]-src[k+a])/F+dir[a]*g+(a===1?-g*.15:0);arr[k+a]=src[k+a]+clamp(moved,-cap,cap)*F}
const e=i*ns;for(let a=0;a<3;a++)na[e+a]=clamp(na[e+a]+(dir[a]?0:fold(x+a*1.7,yy,z+a))*92*f*(.5+s*.5),-127,127)}
if(any){mine.attributes.position.data.needsUpdate=true;mine.attributes.normal.data.needsUpdate=true}})}
function repair(c){c.hits=0;c.bumpAt=-9;c.kx=c.kv=c.ka=c.kw=c.daze=0;if(c.paint.userData.u)c.paint.userData.u.uHit.value.forEach(v=>v.set(0,0,0,0));if(c.body)c.body.traverse(m=>{if(m.isMesh&&m.userData.whole){m.geometry.dispose();m.geometry=m.userData.whole;delete m.userData.whole}})}
// facing a wall or the wrong way at walking pace: put the car back, since phones have no R key
function unstick(me,dt,gasOn){const t=tan(me.i),off=Math.abs(wrap(me.h-Math.atan2(t.x,t.z)));stuck=t0>3&&!me.done&&gasOn&&((me.v<3)||(off>1.7&&me.v<14))?stuck+dt:0;if(stuck>1.7){stuck=0;rescue();note('Araba piste geri alındı.')}}
