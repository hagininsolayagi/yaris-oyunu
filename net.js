// ---------- online rooms: one player hosts, the others connect straight to that device ----------
// The host relays positions, drives the computer cars and keeps the official results.
const NV=5,MAXP=6,PRE='semihyaris-',LETTERS='ABCDEFGHJKMNPRSTUVYZ',SHARED=['track','time','wx','diff','laps'];
const PEERJS={src:'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',sri:'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'};
const cleanName=s=>String(s??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim().slice(0,12)||'Oyuncu';
const num=(v,a,b,d)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):d,int=(v,a,b,d)=>Math.round(num(v,a,b,d));
const say=t=>$('nst').textContent=t||'';
const lookIn=v=>Array.isArray(v)?[int(v[0],0,99,1),int(v[1],-1,HUES.length-1,-1)]:[1,-1],myLook=()=>[me_.num,me_.hue];
let online=false,peerLib=null;
function loadPeer(){return peerLib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=PEERJS.src;s.integrity=PEERJS.sri;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{peerLib=null;s.remove();no({type:'network'})};document.head.append(s)})}
const newPeer=id=>new Peer(id,window.PEER_OPTS||{});
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(36).padStart(2,'0')).join('');
function why(e){const t=e&&e.type;if(t==='peer-unavailable')return'Bu kodla açık bir oda yok. Kodu kontrol et.';if(t==='browser-incompatible')return'Bu tarayıcı online oyunu desteklemiyor.';
return window.top!==window?'Bu sayfada online bağlantı kurulamıyor. Oyunu GitHub adresinden aç.':'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'}
function mySet(){return{track:opt.track,time:opt.time,wx:opt.wx,diff:opt.diff,laps:opt.laps,bots:net.bots?1:0}}
function applySet(s){if(!s)return;opt.track=int(s.track,0,TRACKS.length-1,0);opt.time=int(s.time,0,1,0);opt.wx=int(s.wx,0,1,0);opt.diff=int(s.diff,0,2,1);opt.laps=int(s.laps,0,LAPC.length-1,0);net.bots=!!s.bots;SHARED.forEach(syncPick)}
function busy(b){$('mk').disabled=$('jn').disabled=b}
function reset(){clearInterval(net.beat);const p=net.peer;Object.assign(net,{on:false,role:null,peer:null,conn:null,players:[],list:null,racing:false,fin:{},over:false,menu:false,seq:0,seen:0});if(p)try{p.destroy()}catch(e){}root.classList.remove('guest')}

// --- host
function hostRoom(tries=0){const name=saveNick();busy(true);say('Oda kuruluyor…');audio();tiltAsk();
loadPeer().then(()=>{const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>LETTERS[v%LETTERS.length]).join(''),peer=newPeer(PRE+code);let open=false;
peer.on('open',()=>{if(open)return;open=true;reset();Object.assign(net,{on:true,role:'host',peer,code,id:'h',bots:net.bots,players:[{id:'h',name,car:opt.car,look:myLook()}]});net.beat=setInterval(hostBeat,500);busy(false);say('');lobby()});
peer.on('connection',welcome);peer.on('disconnected',()=>{if(net.peer===peer)setTimeout(()=>{try{peer.reconnect()}catch(e){}},1500)});
peer.on('error',e=>{if(open){console.warn(e);return}try{peer.destroy()}catch(x){}if(e.type==='unavailable-id'&&tries<4)return hostRoom(tries+1);busy(false);say(why(e))})}).catch(e=>{busy(false);say(why(e))})}
let pid=0;
function welcome(conn){const p={id:'p'+(++pid),conn,name:'',car:0,rtt:.1,seen:performance.now(),in:false};
conn.on('data',m=>{p.seen=performance.now();try{fromGuest(p,m)}catch(e){console.warn(e)}});conn.on('close',()=>drop(p));conn.on('error',()=>drop(p))}
function send(p,m){if(p.conn&&p.conn.open)try{p.conn.send(m)}catch(e){}}
const toAll=m=>net.players.forEach(p=>send(p,m));
function fromGuest(p,m){if(!m||typeof m!=='object')return;
if(m.t==='hi'){if(p.in)return;const no=m.v!==NV?'Sürümleriniz farklı. İkiniz de sayfayı yenileyin.':net.players.length>=MAXP?'Oda dolu, en fazla 6 kişi girebilir.':'';if(no){send(p,{t:'no',why:no});setTimeout(()=>p.conn.close(),800);return}
p.in=true;p.look=lookIn(m.look);p.name=cleanName(m.name);p.car=int(m.car,0,CARS.length-1,4);net.players.push(p);room();return}
if(!p.in)return;
if(m.t==='me'){p.look=lookIn(m.look);p.name=cleanName(m.name);p.car=int(m.car,0,CARS.length-1,p.car);room()}
else if(m.t==='ping'){send(p,{t:'pong',k:m.k});p.rtt=num(m.rtt,0,2,.1)}
else if(m.t==='s'&&net.racing&&Array.isArray(m.s)){m.s[0]=p.id;heard(m.s)}
else if(m.t==='fin'&&net.racing&&!net.fin[p.id]&&net.list.some(q=>q.id===p.id)){net.fin[p.id]=num(m.time,1,5999,5999);judge()}
else if(m.t==='hit'&&net.racing)passHit(p.id,m)
else if(m.t==='dent'&&net.racing&&Array.isArray(m.p)){const q={t:'dent',id:p.id,p:m.p};seeDent(q);net.players.forEach(o=>o!==p&&send(o,q))}
else if(m.t==='bye')drop(p)}
function drop(p){const i=net.players.indexOf(p);if(i<0)return;net.players.splice(i,1);vanish(p.id);toAll({t:'gone',id:p.id});try{p.conn.close()}catch(e){}room();if(net.racing)judge()}
function room(){if(net.role!=='host')return;const players=net.players.map(({id,name,car,look})=>({id,name,car,look}));net.seq++;net.players.forEach(p=>send(p,{t:'room',n:net.seq,you:p.id,code:net.code,players,set:mySet(),racing:net.racing}));lobby()}
function hostBeat(){const now=performance.now();[...net.players].forEach(p=>{if(p.conn&&now-p.seen>12000)drop(p)});if(net.racing)judge()}
function hostGo(){if(net.role!=='host'||net.racing||state!=='menu')return;const list=net.players.map(({id,name,car,look})=>({id,name,car,look}));
if(net.bots){const free=CARS.map((_,i)=>i).filter(i=>!list.some(q=>q.car===i)).sort(()=>R()-.5);while(list.length<MAXP&&free.length){const c=free.pop();list.push({id:'b'+list.length,name:CARS[c].n,car:c,bot:1,look:[CARS[c].no,-1]})}}
const slots=list.map((_,i)=>i).sort(()=>R()-.5);list.forEach((q,i)=>q.slot=slots[i]);
net.racing=true;net.fin={};net.first=0;const set=mySet();net.players.forEach(p=>send(p,{t:'go',list,set,wait:6-p.rtt/2}));begin(list,set,6)}
// official order: finishers by time, then everyone else by distance
function judge(){if(!net.racing||!net.list)return;for(const c of cars)if(c.on&&c.bot&&c.done&&!net.fin[c.id])net.fin[c.id]=c.done;
const here=id=>id[0]==='b'||net.players.some(p=>p.id===id),man=net.list.filter(q=>!q.bot&&here(q.id)),done=man.filter(q=>net.fin[q.id]);if(done.length&&!net.first)net.first=performance.now();
const over=net.stop||(man.length===done.length)||(net.first&&performance.now()-net.first>120000);
const far=id=>{const c=cars.find(c=>c.on&&c.id===id);return c?c.d:-1e9};const list=net.list.map(q=>({id:q.id,name:q.name,car:q.car,time:net.fin[q.id]||0,gone:here(q.id)?0:1,d:far(q.id)})).sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:b.d-a.d).map(({d,...q})=>q);
const m={t:'res',list,over:over?1:0};toAll(m);if(over){net.racing=false;net.stop=false}results(m);if(over)room()}

// --- guest
function joinRoom(){const code=$('code').value.toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==5){say('Oda kodu 5 harf olmalı.');$('code').focus();return}const name=saveNick();busy(true);say('Odaya bağlanılıyor…');audio();tiltAsk();
let settled=false;const fail=t=>{if(settled)return;settled=true;clearTimeout(late);try{peer&&peer.destroy()}catch(e){}busy(false);say(t)};let peer;const late=setTimeout(()=>fail('Odaya ulaşılamadı. İkiniz de Wi-Fi’ye geçip tekrar deneyin.'),15000);
loadPeer().then(()=>{if(settled)return;peer=newPeer(rid());peer.on('error',e=>fail(why(e)));
peer.on('open',()=>{const conn=peer.connect(PRE+code,{serialization:'json',reliable:false});
conn.on('open',()=>conn.send({t:'hi',v:NV,name,car:opt.car,look:myLook()}));
conn.on('data',m=>{if(!m||typeof m!=='object')return;if(m.t==='no')return fail(String(m.why).slice(0,90));
if(!settled&&m.t==='room'){settled=true;clearTimeout(late);reset();Object.assign(net,{on:true,role:'guest',peer,conn,code,rtt:.1,seen:performance.now()});root.classList.add('guest');busy(false);say('');net.beat=setInterval(guestBeat,1000)}
if(net.conn===conn){net.seen=performance.now();try{fromHost(m)}catch(e){console.warn(e)}}});
conn.on('close',()=>{if(net.conn===conn)leave('Odayı kuran ayrıldı, oda kapandı.');else fail('Odaya ulaşılamadı.')})})}).catch(e=>fail(why(e)))}
const up=m=>{if(net.conn&&net.conn.open)try{net.conn.send(m)}catch(e){}};
function guestBeat(){up({t:'ping',k:performance.now(),rtt:net.rtt});if(performance.now()-net.seen>12000)leave('Bağlantı koptu. Odaya yeniden katılabilirsin.')}
function fromHost(m){
if(m.t==='room'){if(m.n<=net.seq)return;net.seq=m.n;net.id=String(m.you);net.players=(Array.isArray(m.players)?m.players:[]).slice(0,MAXP).map(p=>({id:String(p.id),name:cleanName(p.name),look:lookIn(p.look),car:int(p.car,0,CARS.length-1,4)}));net.hostRacing=!!m.racing;if(state==='menu')applySet(m.set);lobby()}
else if(m.t==='pong')net.rtt=net.rtt*.7+num((performance.now()-m.k)/1000,0,2,.1)*.3;
else if(m.t==='go'){const list=(Array.isArray(m.list)?m.list:[]).slice(0,MAXP).map((q,i)=>({id:String(q.id),name:cleanName(q.name),look:lookIn(q.look),car:int(q.car,0,CARS.length-1,4),bot:q.bot?1:0,slot:int(q.slot,0,MAXP-1,i)}));if(list.some(q=>q.id===net.id)){net.racing=true;begin(list,m.set,num(m.wait,1,10,5))}}
else if(m.t==='w'&&Array.isArray(m.c))m.c.forEach(heard);
else if(m.t==='gone')vanish(String(m.id));
else if(m.t==='hit')takeHit(cars[0],m);
else if(m.t==='dent'&&Array.isArray(m.p))seeDent(m);
else if(m.t==='res'&&net.list&&Array.isArray(m.list)){if(m.over)net.racing=false;results({over:m.over,list:m.list.slice(0,MAXP).map(q=>({id:String(q.id),name:cleanName(q.name),car:int(q.car,0,CARS.length-1,4),time:num(q.time,0,5999,0),gone:q.gone}))})}}

// --- race
function begin(list,set,wait){net.startAt=performance.now()+wait*1000;if(state==='race')toMenu();$('res').classList.remove('on');applySet(set);net.list=[...list.filter(q=>q.id===net.id),...list.filter(q=>q.id!==net.id)];net.over=net.sent=net.menu=false;net.acc=0;load();start();t0=-wait}
const pack=c=>[c.id,+t0.toFixed(3),+c.x.toFixed(2),+c.z.toFixed(2),+c.h.toFixed(3),+c.v.toFixed(2),+(c.lat||0).toFixed(2),+(c.yr||0).toFixed(3),+(c.steer||0).toFixed(2),Math.round(c.d),c.drift?1:0];
function heard(s){if(!Array.isArray(s)||s.length<11||!s.slice(1).every(v=>typeof v==='number'&&isFinite(v)))return;const c=cars.find(c=>c.on&&c.far&&c.id===s[0]);if(!c||(c.nx&&s[1]<=c.nx.t))return;const h=s[4],v=clamp(s[5],-5,110),l=clamp(s[6],-60,60);
c.nx={raw:s,t:s[1],x:s[2],z:s[3],h,v,lat:l,yr:clamp(s[7],-6,6),steer:clamp(s[8],-1,1),d:clamp(s[9],-200,LAPS*N+N),drift:s[10]===1,vx:Math.sin(h)*v+Math.cos(h)*l,vz:Math.cos(h)*v-Math.sin(h)*l}}
// other people's cars: keep rolling on their last known course and ease onto each new report
function remote(c,dt){const n=c.nx;if(!n){draw(c,dt,0);return}const age=clamp(t0-n.t,0,.5),k=1-Math.exp(-11*dt),x=n.x+n.vx*age,z=n.z+n.vz*age,h=n.h+n.yr*Math.min(age,.25);
if(Math.hypot(x-c.x,z-c.z)>25){c.x=x;c.z=z;c.h=h}else{c.x+=n.vx*dt;c.z+=n.vz*dt;c.x+=(x-c.x)*k;c.z+=(z-c.z)*k;c.h+=n.yr*dt+wrap(h-c.h)*k}
c.v=n.v;c.lat=n.lat;c.drift=n.drift;c.d=n.d+n.v*age/STEP;c.i=((Math.round(n.d)%N)+N)%N;draw(c,dt,n.steer);spray(c,dt);
if(!wet&&n.drift&&Math.abs(n.lat)>3)for(const a of[-.85,.85])if(R()<dt*30)emit(c.x-Math.sin(c.h)*1.35+Math.cos(c.h)*a,.25,c.z-Math.cos(c.h)*1.35-Math.sin(c.h)*a,n.vx*.2,1,n.vz*.2,1.2,.7,3.8,.3)}
// a crash seen on one screen is passed to the other driver, who feels it unless their own screen caught it too
function netHit(to,x,z,px,pz,nx,nz){const m={t:'hit',to,by:net.id,j:[x,z,px,pz,nx,nz].map(v=>+v.toFixed(2))};if(net.role==='host')passHit('h',m);else up(m)}
function passHit(from,m){m={t:'hit',to:String(m.to),by:from,j:m.j};if(m.to==='h')takeHit(cars[0],m);else{const c=cars.find(c=>c.on&&c.bot&&c.id===m.to);if(c)takeHit(c,m);else{const p=net.players.find(p=>p.id===m.to);if(p)send(p,m)}}}
function takeHit(c,m){const j=m.j;if(!net.on||state!=='race'||!Array.isArray(j)||j.length!==6||!j.every(v=>typeof v==='number'&&isFinite(v))||c.done)return;const o=cars.find(q=>q.on&&q.id===m.by);if(c===cars[0]&&o&&t0-(o.hitAt??-9)<.4)return;if(o)o.hitAt=t0;
const l=Math.hypot(j[0],j[1]),k=l>28?28/l:1,px=clamp(j[2],c.x-2.6,c.x+2.6),pz=clamp(j[3],c.z-2.6,c.z+2.6);bump(c,px,pz,clamp(j[4],-1,1),clamp(j[5],-1,1),shove(c,j[0]*k,j[1]*k,px,pz))}
function netDent(id,p){const m={t:'dent',id,p};if(net.role==='host')toAll(m);else up(m)}
function seeDent(m){const p=m.p,c=cars.find(c=>c.on&&c.far&&c.id===String(m.id));if(c&&p.length===3&&p.every(v=>typeof v==='number'&&isFinite(v))){const q=[clamp(p[0],-1,1),clamp(p[1],-2.4,2.4),clamp(p[2],0,1)];dentFx(c,...q);dent(c,...q)}}
function vanish(id){const c=cars.find((c,k)=>k&&c.on&&c.id===id);if(c&&net.list){c.on=false;c.o.visible=false;c.d=-1e9}}
function netTick(dt){if(!net.on||state!=='race'||!net.list)return;net.acc+=dt;if(net.acc<.05)return;net.acc=0;
if(net.role==='guest')up({t:'s',s:pack(cars[0])});else toAll({t:'w',c:cars.filter(c=>c.on).map(c=>c.far?c.nx&&c.nx.raw:pack(c)).filter(Boolean)})}
setInterval(()=>{if(net.on&&net.role==='host'&&document.hidden)netTick(.25)},250);
function netFinish(me){if(net.sent)return;net.sent=true;if(net.role==='host'){net.fin.h=me.done;judge()}else up({t:'fin',time:me.done});if(net.menu)resume();$('res').classList.add('on')}
function results(m){const was=net.over;net.over=!!m.over;if(net.over&&!was){const i=m.list.findIndex(q=>q.id===net.id);if(i>=0&&m.list[i].time)tally(i+1,LAPS)}const ol=$('resl');ol.textContent='';m.list.forEach((q,i)=>{const li=document.createElement('li'),mk=(c,t)=>{const s=document.createElement('span');s.className=c;s.textContent=t;li.append(s);return s};if(q.id===net.id)li.className='me';mk('n',i+1+'.');const dot=mk('dot','');const lq=net.list&&net.list.find(x=>x.id===q.id);dot.style.background=hueOf(q.car,lq&&lq.look?lq.look[1]:-1);mk('w',q.name);mk('t',q.time?fmt(q.time):q.gone?'ayrıldı':m.over?(q.id[0]==='b'?'yoldaydı':'bitiremedi'):'yarışıyor');ol.append(li)});
{const i=m.list.findIndex(q=>q.id===net.id),q=m.list[i],ok=q&&q.time;$('resp').hidden=!ok;if(ok){$('resp').textContent=i+1+'.';$('resp').style.setProperty('--md',MEDAL[i]||'#fff')}$('resh').textContent=!m.over?'Diğerleri bekleniyor':ok?words(i+1,m.list.length):'Sonuçlar'}if(m.over&&state==='race'){if(net.menu)resume();$('res').classList.add('on')}
$('back').hidden=!m.over&&net.role==='host';$('stop').hidden=m.over||net.role!=='host'}
function backToRoom(){$('res').classList.remove('on');net.list=null;toMenu('Odadasın. Yeni yarış için hazır bekle.');load();if(net.role==='host')room();else lobby()}
function leave(msg){up({t:'bye'});const was=net.on;reset();$('res').classList.remove('on');if(state==='race')toMenu();if(was){lobby();load();say(msg||'Odadan çıktın.')}}

// --- waiting room
function saveNick(){const n=cleanName($('nick').value);$('nick').value=n;store.set('ad',n);me_.name=n;store.set('profil',me_);badge();return n}
function setMode(m){if(m===mode)return;if(mode===2&&net.on)leave('');if(mode===1&&quick){Object.assign(opt,quick);quick=null;['car',...SHARED].forEach(syncPick)}mode=m;online=m===2;if(m===1)quick={car:opt.car,track:opt.track,time:opt.time,wx:opt.wx,diff:opt.diff,laps:opt.laps};[...$('mode').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===m));root.classList.toggle('season',m===1);root.classList.remove('racing-season');$('sbox').hidden=true;if(m<2)store.set('mod',m);lobby();if(m===1)seasonMenu();else if(cars.length)load()}
function lobby(){root.classList.toggle('online',online);$('online').hidden=!online;$('lob0').hidden=net.on;$('lob1').hidden=!net.on;const go=$('go'),g=net.role==='guest';
go.hidden=online&&!net.on;go.disabled=online&&(net.role!=='host'||net.racing);go.textContent=!online?'Yarışa başla':!net.on?'Önce oda kur ya da katıl':g?(net.hostRacing?'Yarış sürüyor, bitmesini bekle':'Kuran başlatınca yarış başlar'):net.racing?'Yarış sürüyor':'Yarışı başlat';
SHARED.forEach(k=>[...PICK[k].children].forEach(b=>b.disabled=g));
if(!net.on)return;$('rc').textContent=net.code;const ul=$('who');ul.textContent='';net.players.forEach((p,i)=>{const li=document.createElement('li'),d=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');d.style.background=hueOf(p.car,(p.look||[0,-1])[1]);b.textContent=p.name;s.textContent=CARS[p.car].n+(i?'':', kuran')+(p.id===net.id?', sen':'');li.append(d,b,s);ul.append(li)});
$('cnt').textContent=net.players.length+'/'+MAXP+' kişi';[...$('bots').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===(net.bots?0:1));b.disabled=g});if(state==='menu'&&cars.length)load()}
function netPick(key){if(!net.on)return;if(key==='car'){if(net.role==='host'){net.players[0].car=opt.car;net.players[0].look=myLook();room()}else{const p=net.players.find(p=>p.id===net.id);if(p){p.car=opt.car;p.look=myLook()}up({t:'me',name:$('nick').value,car:opt.car,look:myLook()});lobby()}}else if(SHARED.includes(key))room()}
function invite(){const link=window.top===window&&location.protocol.startsWith('http')?location.href.split('#')[0]+'#oda='+net.code:'',text='Yarışa gel! Oda kodu: '+net.code;const copied=()=>say('Davet kopyalandı, gruba yapıştır.');
if(navigator.share&&touch){navigator.share(link?{text,url:link}:{text}).catch(()=>{});return}const full=link?text+' '+link:text;if(navigator.clipboard)navigator.clipboard.writeText(full).then(copied).catch(()=>say(full));else say(full)}
[...$('mode').children].forEach((b,i)=>b.onclick=()=>setMode(i));$('mk').onclick=()=>hostRoom();$('jn').onclick=joinRoom;$('share').onclick=invite;$('out').onclick=()=>leave();$('back').onclick=backToRoom;$('stop').onclick=()=>{net.stop=true;judge()};
[...$('bots').children].forEach((b,i)=>b.onclick=()=>{net.bots=i===0;room()});
for(const id of['nick','code']){const el=$(id);el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){el.blur();if(id==='code')joinRoom()}})}
$('nick').value=store.get('ad','');$('nick').addEventListener('change',()=>{const n=saveNick();if(net.role==='host'){net.players[0].name=n;room()}else if(net.on)up({t:'me',name:n,car:opt.car,look:myLook()})});
addEventListener('pagehide',()=>{if(net.on){up({t:'bye'});try{net.peer.destroy()}catch(e){}}});
{const m=/oda=([A-Za-z]{5})/.exec(location.hash);if(m){setMode(2);$('code').value=m[1].toUpperCase();say('Adını yaz, arabanı seç ve Katıl’a bas.')}else{lobby();if(store.get('mod',0)===1)setMode(1)}}
