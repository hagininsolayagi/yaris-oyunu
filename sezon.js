// ---------- racing driver: name, number, colour and career ----------
const DRIVERS=['Göktuğ','Cihat','Mehmed','Atanur','Semih','Furkan','Berk'],PTS=[25,18,15,12,10,8];
let mode=0,quick=null,career=Object.assign({races:0,wins:0,podiums:0,titles:0,seasons:0,km:0},store.get('kariyer',{}));
const row=(cells,cls)=>{const li=document.createElement('li');if(cls)li.className=cls;for(const[c,t,bg]of cells){const s=document.createElement('span');s.className=c;s.textContent=t;if(bg)s.style.background=bg;li.append(s)}return li};
function tally(pos,laps){career.races++;if(pos===1)career.wins++;if(pos<=3)career.podiums++;career.km+=laps*LEN/1000;store.set('kariyer',career)}
function badge(){const b=$('me');b.textContent='';const n=document.createElement('b'),s=document.createElement('span');n.textContent=me_.num;n.style.background=hueOf(opt.car,me_.hue);n.style.color=inkOn(hueOf(opt.car,me_.hue));s.textContent=me_.name||'Profilini oluştur';b.append(n,s)}
function openProfile(){$('pname').value=me_.name;$('pnum').value=me_.num;const h=$('phue');h.textContent='';[-1,...HUES.keys()].forEach(i=>{const b=document.createElement('button');b.style.background=i<0?hueOf(opt.car,-1):HUES[i][1];b.title=b.ariaLabel=i<0?'Arabanın kendi rengi':HUES[i][0];b.setAttribute('aria-pressed',i===me_.hue);b.onclick=()=>{me_.hue=i;keepMe();openProfile()};h.append(b)});
$('pcar').textContent='Tüm arabalarında kullanılır. İlk seçenek, arabanın kendi rengi.';const st=$('pstat');st.textContent='';for(const[a,b]of[['Yarış',career.races],['Galibiyet',career.wins],['Podyum',career.podiums],['Şampiyonluk',career.titles],['Tamamlanan sezon',career.seasons],['Toplam yol',Math.round(career.km)+' km']]){const d=document.createElement('div'),x=document.createElement('b'),y=document.createElement('span');x.textContent=b;y.textContent=a;d.append(x,y);st.append(d)}
const l=$('plaps');l.textContent='';for(const t of TRACKS){const f=k=>{const b=store.get(`tur-${t.name}-${k}`,null);return b&&b.t?fmt(b.t):'–'};l.append(row([['w',t.name],['t',f('kuru')],['t',f('yagmur')]]))}$('prof').hidden=false}
function keepMe(){store.set('profil',me_);badge();if(cars.length&&state==='menu')load();netPick('car')}
$('me').onclick=openProfile;$('pclose').onclick=()=>{$('prof').hidden=true;$('me').focus({preventScroll:true})};
$('pname').addEventListener('change',()=>{me_.name=$('pname').value.trim()?cleanName($('pname').value):'';$('pname').value=me_.name;if(me_.name){store.set('ad',me_.name);$('nick').value=me_.name}keepMe()});
$('pnum').addEventListener('change',()=>{me_.num=int(Number($('pnum').value),0,99,me_.num);$('pnum').value=me_.num;keepMe()});
for(const id of['pname','pnum'])$(id).addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')e.target.blur()});

// ---------- season: nine races, the same five rivals, one car ----------
const CAL=[0,7,8,4,1,3,2,6,5],SKY=[[0,0],[0,0],[0,0],[0,0],[0,1],[0,1],[1,0],[1,0],[1,1]];
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let sz=store.get('sezon',null);if(sz&&(!Array.isArray(sz.cal)||sz.cal.length!==CAL.length||!CARS[sz.car]))sz=null;
const inSeason=()=>mode===1&&sz&&!sz.over,keepSz=()=>store.set('sezon',sz),who=k=>k===sz.car?me_.name||'Sen':DRIVERS[k];
function newSeason(){const sky=mix(SKY);if(sky[0][0]+sky[0][1]){const i=sky.findIndex(s=>!s[0]&&!s[1]);[sky[0],sky[i]]=[sky[i],sky[0]]}const low=t=>t.toLocaleLowerCase('tr'),riv=mix(CARS.map((_,i)=>i).filter(i=>i!==opt.car).sort((a,b)=>(low(DRIVERS[a])===low(me_.name))-(low(DRIVERS[b])===low(me_.name))).slice(0,5)),no=(sz?sz.no:0)+1;
sz={no,round:0,car:opt.car,diff:opt.diff,riv,skill:Object.fromEntries(riv.map((k,i)=>[k,i])),cal:CAL.map((t,i)=>[t,...sky[i]]),pts:Object.fromEntries([opt.car,...riv].map(k=>[k,0])),win:{},last:null,log:[],over:false};newRound()}
// each rival has a usual level, plus good and bad days; the last result sets the starting grid
function newRound(){const form=sz.riv.map(k=>[k,sz.skill[k]*.8+R()*4.2]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]),at=sz.last||[...form,sz.car];sz.now={form,slot:Object.fromEntries(at.map((k,i)=>[k,i]))};keepSz()}
function seasonField(){const n=sz.now;return[{car:sz.car,slot:n.slot[sz.car],look:[me_.num,me_.hue]},...n.form.map(k=>({car:k,bot:1,slot:n.slot[k],look:[CARS[k].no,-1],tag:DRIVERS[k]}))]}
const seasonPush=()=>inSeason()?1+Math.min(sz.no-1,5)*.012:1;
const table=()=>Object.keys(sz.pts).map(Number).sort((a,b)=>sz.pts[b]-sz.pts[a]||(sz.win[b]||0)-(sz.win[a]||0)||(a===sz.car?-1:1));
const colorIn=k=>hueOf(k,k===sz.car?me_.hue:-1),sky_=(a,b)=>(a?'Gece':'Gündüz')+', '+(b?'yağmurlu':'açık');
function seasonFinish(me){const order=cars.filter(c=>c.on).sort((a,b)=>a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.d-a.d),pos=order.indexOf(me)+1,time=me.done;let fast=me,ft=raceBest||1e9;for(const c of order)if(c!==me&&c.bl&&c.bl<ft){ft=c.bl;fast=c}
const got={};order.forEach((c,i)=>{const p=PTS[i]+(c===fast?1:0);got[c.type]=p;sz.pts[c.type]+=p});sz.win[order[0].type]=(sz.win[order[0].type]||0)+1;sz.last=order.map(c=>c.type);sz.log.push(pos);const name=TRACKS[sz.cal[sz.round][0]].name,rows=order.map((c,i)=>row([['n',i+1+'.'],['dot','',colorIn(c.type)],['w',who(c.type)+(c===fast?', en hızlı tur':'')],['t',c===me?fmt(time):c.done?fmt(c.done):''],['p','+'+got[c.type]]],c===me?'me':''));
tally(pos,LAPS);sz.round++;if(sz.round>=CAL.length){sz.over=true;career.seasons++;if(table()[0]===sz.car)career.titles++;store.set('kariyer',career);keepSz()}else newRound();
toMenu();seasonMenu();board(name+(pos===1?': kazandın!':`: ${pos}. oldun`),rows,'Puan durumu',standings)}
const stand=()=>table().map((k,i)=>row([['n',i+1+'.'],['dot','',colorIn(k)],['w',who(k)],['t',sz.win[k]?sz.win[k]+' galibiyet':''],['p',sz.pts[k]+' p']],k===sz.car?'me':''));
function standings(){if(sz.over){const t=table()[0];board(t===sz.car?`${sz.no}. sezonun şampiyonu sensin!`:`Şampiyon ${who(t)}`,stand(),'Kapat',()=>seasonMenu(),t===sz.car)}else board(`${sz.no}. sezon, ${sz.round}/${CAL.length} yarış`,stand(),'Devam et',()=>seasonMenu())}
let after=null;function board(title,rows,btn,fn,win){$('bh').textContent=title;$('bl').replaceChildren(...rows);$('bgo').textContent=btn;after=fn;$('board').classList.toggle('win',!!win);$('board').hidden=false;$('bgo').focus({preventScroll:true})}
$('bgo').onclick=()=>{$('board').hidden=true;const f=after;after=null;f&&f()};
let sure=0;function dropSeason(){if(!sure){sure=1;$('sdel').textContent='Emin misin? Puanlar silinir';setTimeout(()=>{sure=0;$('sdel').textContent='Sezonu bırak'},4000);return}sure=0;$('sdel').textContent='Sezonu bırak';const no=sz.no-1;sz=no>0?{no,over:true,cal:CAL.map(t=>[t,0,0]),car:sz.car,pts:{[sz.car]:0},win:{},gone:true}:null;store.set('sezon',sz);seasonMenu()}
$('sdel').onclick=dropSeason;$('sall').onclick=()=>standings();
function seasonGo(){if(!inSeason()){newSeason();seasonMenu();return}start()}
function seasonMenu(){const on=inSeason();root.classList.toggle('racing-season',!!on);$('go').hidden=$('go').disabled=false;$('sbox').hidden=!on;$('go').textContent=on?`${sz.round+1}. yarışa başla`:`${(sz?sz.no:0)+1}. sezonu başlat`;SHARED.forEach(k=>[...PICK[k].children].forEach(b=>b.disabled=false));
if(on){const[t,a,b]=sz.cal[sz.round];Object.assign(opt,{car:sz.car,track:t,time:a,wx:b,diff:sz.diff});['car',...SHARED].forEach(syncPick);if(cars.length)load();const T_=TRACKS[t],s=sz.now.slot[sz.car]+1,p=table().indexOf(sz.car)+1;
$('sinfo').innerHTML=outline(T_)+`<div><b></b><span></span></div>`;$('sinfo').querySelector('b').textContent=T_.name;$('sinfo').querySelector('span').textContent=`${sky_(a,b)}. ${T_.laps} tur, ${s}. sıradan başlıyorsun.`;
$('scal').replaceChildren(...sz.cal.map(([t,a,b],i)=>row([['n',i+1+'.'],['w',TRACKS[t].name],['t',i<sz.round?sz.log[i]+'. oldun':i===sz.round?'sırada':(a?'gece':'')+(a&&b?', ':'')+(b?'yağmur':'')]],i===sz.round?'me':i<sz.round?'past':'')));
$('msg').textContent=`${sz.no}. sezon. ${sz.round?`${sz.pts[sz.car]} puanla ${p}. sıradasın.`:'Rakiplerin: '+sz.riv.map(k=>DRIVERS[k]).join(', ')+'.'}`}
else{if(cars.length)load();$('msg').textContent=sz&&sz.over&&!sz.gone?`${sz.no}. sezonu ${table().indexOf(sz.car)+1}. bitirdin. Yeni sezon için arabanı ve zorluğu seç.`:'9 yarış, 5 sabit rakip. Arabanı ve zorluğu seç; sezon boyunca değişmez.'}}
