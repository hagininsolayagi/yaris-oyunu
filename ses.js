// ---------- sound ----------
let ac,eng,muted=false,gear=1,rpm=900,ld=0,scraping=0;const JOBS=[];let jobT=0;
// heavy work is done a slice at a time, so the picture never stutters while the sounds are being made
function work(){jobT=0;const j=JOBS.shift();if(!j)return;try{j()}catch(e){console.error(e)}if(JOBS.length)jobT=setTimeout(work,touch?14:4)}
function job(f,first){first?JOBS.unshift(f):JOBS.push(f);if(!jobT)jobT=setTimeout(work,0)}
const toBuf=x=>{const b=ac.createBuffer(1,x.length,SR);b.getChannelData(0).set(x);return b},SETS={},AN=[[.13,.2,.3,.44,.62,.82,1.02],touch?[.4,.75]:[.32,.55,.85]];
// the loops of one engine: own car gets seven speeds with the throttle open and shut, rivals a few
function engineSet(k,own){const id=k+(own?'o':'r');if(SETS[id])return SETS[id];const S=SETS[id]={at:AN[own?0:1],load:[],coast:[],ready:false},n=S.at.length;let left=own?2*n:n;const done=()=>{if(!--left)S.ready=true};for(let i=n-1;i>=0;i--){const r=Math.round(S.at[i]*ENG[k].red);job(()=>{S.load[i]=toBuf(engineLoop(k,r,1));done()},own);if(own)job(()=>{S.coast[i]=toBuf(engineLoop(k,r,0));done()},own)}return S}
function motor(S,out){const mk=b=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(out);s.start(0,R()*b.duration);return{s,g}},L=S.load.map(mk),C=S.coast.map(mk);
return{S,set(f,load,vol,rate=1){const t=ac.currentTime,A=S.at,n=A.length;f=clamp(f,A[0]*.7,1.08);let i=0;while(i<n-2&&f>A[i+1])i++;const u=clamp(Math.log(f/A[i])/Math.log(A[i+1]/A[i]),0,1);for(let k=0;k<n;k++){const w=k===i?Math.cos(u*1.5708):k===i+1?Math.sin(u*1.5708):0,r=clamp(f/A[k]*rate,.25,3.5);L[k].s.playbackRate.setTargetAtTime(r,t,.018);L[k].g.gain.setTargetAtTime(w*vol*(C[k]?Math.sqrt(load):1),t,.028);if(C[k]){C[k].s.playbackRate.setTargetAtTime(r,t,.018);C[k].g.gain.setTargetAtTime(w*vol*Math.sqrt(1-load)*.72,t,.028)}}},stop(){const t=ac.currentTime;for(const q of[...L,...C]){q.g.gain.setTargetAtTime(0,t,.05);q.s.stop(t+.4)}}}}
function audio(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
const bus=ac.createGain(),cmp=ac.createDynamicsCompressor(),air=ac.createConvolver(),wetG=ac.createGain(),cab=ac.createBiquadFilter(),own=ac.createGain();cmp.threshold.value=-13;cmp.ratio.value=5;cmp.attack.value=.004;cmp.release.value=.16;bus.connect(cmp);{const v=ac.createGain(),sh=ac.createWaveShaper();v.gain.value=.21;sh.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*2));cmp.connect(v);v.connect(sh);sh.connect(ac.destination);cmp.end=sh}air.normalize=false;wetG.gain.value=1;air.connect(wetG);wetG.connect(bus);cab.type='lowpass';cab.frequency.value=14000;cab.Q.value=.4;own.connect(cab);cab.connect(bus);cab.connect(air);
const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);buf.getChannelData(0).forEach((_,i,a)=>a[i]=R()*2-1);const ns=ac.createBufferSource();ns.buffer=buf;ns.loop=true;ns.start();
const band=(type,f,Qv,to=bus)=>{const b=ac.createBiquadFilter(),g=ac.createGain();b.type=type;b.frequency.value=f;b.Q.value=Qv;g.gain.value=0;ns.connect(b);b.connect(g);g.connect(to);return{b,g}};
// kerb: the ridges chop low thump and tyre noise at a rate set by speed
const kOut=ac.createGain(),kLp=ac.createBiquadFilter(),kOsc=ac.createOscillator(),kTone=ac.createGain(),kChop=ac.createGain(),kMod=ac.createGain();kOut.gain.value=0;kLp.type='lowpass';kLp.frequency.value=900;kOsc.type='sawtooth';kOsc.frequency.value=30;kTone.gain.value=.55;kChop.gain.value=.5;kMod.gain.value=.5;kOsc.connect(kTone);kTone.connect(kLp);kOsc.connect(kMod);kMod.connect(kChop.gain);ns.connect(kChop);kChop.connect(kLp);kLp.connect(kOut);kOut.connect(bus);kOsc.start();
const tb=ac.createOscillator(),tbg=ac.createGain();tb.type='sine';tbg.gain.value=0;tb.connect(tbg);tbg.connect(cab);tb.start();
eng={bus,air,cab,own,cmp,buf,tb,tbg,kOut,kOsc,kLp,grass:band('lowpass',300,.7),gravel:band('bandpass',1700,.8),rain:band('highpass',2500,.5),wind:band('lowpass',420,.4),roll:band('bandpass',240,.6),hiss:band('bandpass',2100,.7),pop:[],hit:[[[],[],[]],[[],[],[]]],me:null,meK:-1,near:[],town:-1};
const loop=(x,k)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=toBuf(x);s.loop=true;g.gain.value=0;s.connect(g);g.connect(bus);s.start();eng[k]={s,g}};
for(let v=0;v<6;v++)job(()=>eng.pop.push(toBuf(popSound(v))));job(()=>loop(screechLoop(),'skid'));job(()=>loop(scrapeLoop(),'rub'));for(let v=0;v<2;v++)for(const k of[0,1])for(const s of[0,1,2])job(()=>eng.hit[k][s].push(toBuf(crashBuf(k,s,v))))}
else ac.resume();
engineSet(opt.car,1);const town=STREET?1:0;if(eng.town!==town){eng.town=town;const x=airBuf(town),r=ac.sampleRate/SR,b=ac.createBuffer(1,Math.ceil(x.length*r),ac.sampleRate),y=b.getChannelData(0);for(let i=0;i<y.length;i++){const p=i/r,k=p|0;y[i]=x[k]+((x[k+1]||0)-x[k])*(p-k)}try{eng.air.buffer=b}catch(e){}}
for(const c of cars)if(c.on&&c!==cars[0])engineSet(c.type,0)}
function mute(){muted=!muted;$('snd').textContent=muted?'Ses kapalı':'Ses açık';$('snd').blur()}$('snd').onclick=mute;addEventListener('keydown',e=>{if(e.code==='KeyM')mute()});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():paused||ac.resume()});
// one-off sounds: a buffer, how loud, how fast, and where it goes
function shot(b,vol,rate=1,to=null,pan=0){if(!b||!eng||muted)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);let o=g;if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);o=p}o.connect(to||eng.bus);if(!to)o.connect(eng.air);s.start()}
// kind 1 when steel barrier is involved; far away crashes are quieter and come from their own side
function crashSound(s,kind=0,c=null){if(!eng||muted)return;let v=.42+s*.75,pan=0;if(c&&c!==cars[0]){const dx=c.x-cam.position.x,dz=c.z-cam.position.z,d=Math.hypot(dx,dz);if(d>110)return;v*=1/(1+d/11);pan=(dx*-Math.cos(cars[0].h)+dz*Math.sin(cars[0].h))/(d+4)*.8}const L=eng.hit[kind][s<.24?0:s<.62?1:2];shot(L[R()*L.length|0],v,.9+R()*.22,null,pan)}
const G=[0,60,105,155,205,260,345];
let cut=0,hadGas=false,popWait=0,pops=[],flame=0,fl=null;
// a burst is a list of delays; each one is a bang and a flash from the exhausts
function burst(n){if(popWait>0)return;popWait=.7;let t=.03;pops=Array.from({length:n},()=>t+=.045+R()*.09)}
function bang(){flame=.075;if(eng)shot(eng.pop[R()*eng.pop.length|0],.42+R()*.4,.82+R()*.42,eng.cab)}
// turbo cars sigh when the throttle shuts; a big turbo chatters as the air fights its way back
function whoosh(a){if(!a||!eng||muted)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=eng.buf;f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(3300,t);f.frequency.exponentialRampToValueAtTime(1100,t+.34);v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(.20*a,t+.02);if(a>.6)for(let i=1;i<6;i++){const q=t+.02+i*.045;v.gain.linearRampToValueAtTime(.05*a/i,q-.018);v.gain.linearRampToValueAtTime(.20*a*(1-i/6.5),q)}v.gain.exponentialRampToValueAtTime(.001,t+.40);s.connect(f);f.connect(v);v.connect(eng.cab);s.start(t,R()*1.4,.45)}
__FLAMES__
// the two nearest cars are heard too: louder and brighter up close, shifting in pitch as they pass
function rivalsHeard(on){const me=cars[0],sn=Math.sin(me.h),k=Math.cos(me.h),[mvx,mvz]=velOf(me);const L=on?cars.filter(c=>c!==me&&c.on).map(c=>({c,d:Math.hypot(c.x-me.x,c.z-me.z)})).filter(q=>q.d<95&&SETS[q.c.type+'r']&&SETS[q.c.type+'r'].ready).sort((a,b)=>a.d-b.d).slice(0,touch?1:2):[];
eng.near=eng.near.filter(v=>{if(L.some(q=>q.c===v.c&&q.c.type===v.k))return true;v.m.stop();setTimeout(()=>v.out.disconnect(),700);return false});
for(const{c,d}of L){let v=eng.near.find(q=>q.c===c);if(!v){const f=ac.createBiquadFilter(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();f.type='lowpass';f.frequency.value=2000;f.connect(p);p.connect(eng.bus);p.connect(eng.air);v={c,k:c.type,m:motor(SETS[c.type+'r'],f),f,p,out:p};eng.near.push(v)}
const t=ac.currentTime,dx=c.x-me.x,dz=c.z-me.z,[vx,vz]=velOf(c),vr=((vx-mvx)*dx+(vz-mvz)*dz)/(d+1),kmh=c.v*3.6;let g=c.gr||1;while(g<6&&kmh>G[g])g++;while(g>1&&kmh<G[g-1]-12)g--;c.gr=g;const fr=g===1?.12+kmh/G[1]*.8:kmh/G[g]*.95;v.m.set(clamp(fr,.14,1),1,.85/(1+d/6.5)*(1-d/100),clamp(1-vr/343,.8,1.25));v.f.frequency.setTargetAtTime(700+9000/(1+d/9),t,.1);if(v.p.pan)v.p.pan.setTargetAtTime(clamp((dx*-k+dz*sn)/(d+3),-1,1)*.85,t,.05)}}
function engine(me,dt,gasOn,slip){const kmh=me.v*3.6,race=state==='race',was=gear;
if(kmh>G[gear]&&gear<6)gear++;else if(gear>1&&kmh<G[gear-1]-12)gear--;
if(race&&t0>0){if(gear>was){cut=.13;if(rpm>7200&&R()<.55)burst(1)}else if(gear<was)rpm=Math.min(9000,rpm+1300);if(hadGas&&!gasOn&&rpm>5200){burst(2+(R()*4|0));whoosh(CARS[opt.car].snd[3])}}hadGas=gasOn;cut-=dt;
let want=gear===1?1000+kmh/G[1]*7500:kmh/G[gear]*8500;if(race&&t0<0)want=gasOn?6000:1000;want=clamp(want+slip*900,1000,9000);rpm+=(want-rpm)*Math.min(1,dt*12);
if(!eng)return;const t=ac.currentTime,k=opt.car,on=muted||!race?0:1,live=race&&t0>0,S=SETS[k+'o'],x=rpm/9000,g=(n,v,q=.08)=>n.gain.setTargetAtTime(on*v,t,q);
if(S&&S.ready&&eng.meK!==k){if(eng.me)eng.me.stop();eng.me=motor(S,eng.own);eng.meK=k}
ld+=((gasOn&&cut<=0?1:0)-ld)*Math.min(1,dt*(cut>0?40:13));if(eng.me)eng.me.set(x+(R()-.5)*.004,clamp(ld,0,1),on*(cut>0?.35:.62+.24*x*ld));
const v=VIEWS[opt.cam]||VIEWS[0];eng.cab.frequency.setTargetAtTime(v.in?1500:v.at?6500:12000,t,.1);
const tu=ENG[k].turbo;eng.tb.frequency.setTargetAtTime(1900+rpm*.55+R()*40,t,.16);g(eng.tbg,gasOn?tu*.009*clamp((rpm-3000)/4500,0,1):0,.16);
rivalsHeard(on);const gz=me.v>2&&live?clamp(me.v/32,.15,1):0,cnt=q=>ground2.filter(e=>e===q).length/2;g(eng.grass.g,cnt('grass')*gz*.6,.05);eng.grass.b.frequency.setTargetAtTime(180+me.v*7,t,.05);g(eng.gravel.g,cnt('gravel')*gz*(.25+R()*.34),.02);eng.gravel.b.frequency.setTargetAtTime(1300+R()*1100,t,.02);
const kv=Math.min(1,me.v/45);g(eng.kOut,live&&kerb?.16+kv*.22:0,.018);eng.kOsc.frequency.setTargetAtTime(clamp(me.v/.75,8,110),t,.03);eng.kLp.frequency.setTargetAtTime(450+kv*900,t,.05);
const sl=live?slip:0;if(eng.skid){g(eng.skid.g,wet?sl*.05:Math.pow(sl,1.2)*.85,.05);eng.skid.s.playbackRate.setTargetAtTime(.80+sl*.24+(R()-.5)*.03,t,.06)}g(eng.hiss.g,sl*(wet?.10:.05),.05);
scraping=Math.max(0,scraping-dt*7);if(eng.rub){g(eng.rub.g,live?scraping*(.35+kv*.75):0,.03);eng.rub.s.playbackRate.setTargetAtTime(.7+kv*.5,t,.05)}
g(eng.rain.g,wet?.035:0,.3);g(eng.wind.g,live?Math.min(.13,me.v*me.v*.000019):0,.2);g(eng.roll.g,live?Math.min(.10,me.v*.0013):0,.15);eng.roll.b.frequency.setTargetAtTime(170+me.v*5,t,.1)}
