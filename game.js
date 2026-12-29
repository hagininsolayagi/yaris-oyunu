const $=id=>document.getElementById(id),T=THREE,R=Math.random,root=document.documentElement,V3=T.Vector3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),lin=c=>new T.Color(c).convertSRGBToLinear();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('yaris-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('yaris-'+k,JSON.stringify(v));return true}catch(e){return false}}};
const touch=matchMedia('(pointer:coarse)').matches;root.classList.toggle('touch',touch);
const opt=Object.assign({car:4,track:0,time:0,wx:0,diff:1,steer:0,gas:0,scr:0,sens:1},store.get('ayar',{}));
let HW=7,runAt=[[],[]],kerbAt=[],kerb=0,limL=[],limR=[],racing=[],night=0,wet=0,state='load',t0=0,clock=0,world,trackNo=-1,N=1,P,LEN,STEP,TURNS,LAPS=1;

// ---------- renderer ----------
const ren=new T.WebGLRenderer({antialias:true,canvas:$('gl')});ren.outputEncoding=T.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1;ren.info.autoReset=true;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.4,4500);cam.layers.enable(1);scene.fog=new T.Fog(0xb9cbe0,150,800);
// quality steps down by itself when the frame rate is low
const Q=[{pr:1.5,refl:.5,far:450,post:1},{pr:1.15,refl:.3,far:220,post:1},{pr:1,refl:.3,far:220},{pr:.8,refl:0,far:0}];let q=touch?1:0,slow=0,seen=0;
let W=1,H=1,rot=false;
function size(){const w=innerWidth,h=innerHeight;rot=touch&&opt.scr===0&&state==='race'&&h>w;W=rot?h:w;H=rot?w:h;root.style.setProperty('--vw',W/100+'px');root.style.setProperty('--vh',H/100+'px');root.style.setProperty('--fix',`calc(${w}px - 100vw)`);
root.classList.toggle('rot',rot);root.classList.toggle('port',W<H&&W<=700);root.classList.toggle('low',H<=460);ren.setPixelRatio(Math.min(devicePixelRatio||1,Q[q].pr));ren.setSize(W,H);cam.aspect=W/H;cam.fov=W<H?78:62;cam.updateProjectionMatrix();if(Q[q].refl)refRT.setSize(Math.round(W*Q[q].refl),Math.round(H*Q[q].refl));mirrorLayout();sizePost()}
function adapt(ms){if(state!=='race'||t0<0||ms>200)return;seen++;if(ms>30)slow++;if(seen>=120){if(slow>70&&q<Q.length-1){q++;size()}seen=slow=0}}

// ---------- sky and light ----------
const hemi=new T.HemisphereLight(0xbfd4ff,0x3a3d34,.45);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,1.3);sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1024:2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24});sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;scene.add(sun,sun.target);if(!touch)sun.shadow.radius=1.6;
const beam=new T.SpotLight(0xfff0d0,0,110,.5,.7,1);scene.add(beam,beam.target);
const stars=(()=>{const v=[],c=[];for(let i=0;i<900;i++){const a=R()*6.283,y=.07+R()*.93,q=Math.sqrt(1-y*y),b=.25+R()*R()*.75,w=R();v.push(Math.cos(a)*q*4000,y*4000,Math.sin(a)*q*4000);c.push(b*(.86+w*.14),b*.93,b*(1-w*.12))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
const p=new T.Points(g,new T.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false,toneMapped:false}));p.frustumCulled=false;p.visible=false;scene.add(p);return p})();
__GORSEL__
// ---------- track ----------
const TRACKS=__TRACKS__;
const tan=i=>P[(i+1+N)%N].clone().sub(P[(i-1+N)%N]).normalize(),side=i=>{const t=tan(i);return new V3(t.z,0,-t.x)}; // side: left of travel
const bend=(i,d)=>{const a=tan(i-d),b=tan(i+d);return Math.atan2(a.z*b.x-a.x*b.z,a.dot(b))}; // >0: turns left
function ribbon(a,b,y,mat,col){const v=[],uv=[],c=[],ix=[];if(col){for(let i=0;i<N;i++){const p=P[i],p2=P[(i+1)%N],s=side(i),s2=side(i+1);for(let h=0;h<2;h++){const k=col(h),n=v.length/3;for(const u of[h/2,h/2+.5])for(const o of[a,b]){v.push(p.x+(p2.x-p.x)*u+(s.x+(s2.x-s.x)*u)*o,y,p.z+(p2.z-p.z)*u+(s.z+(s2.z-s.z)*u)*o);uv.push(0,0);c.push(k.r,k.g,k.b)}ix.push(n,n+2,n+1,n+1,n+2,n+3)}}}else for(let i=0;i<=N;i++){const p=P[i%N],s=side(i%N);for(const o of[a,b]){v.push(p.x+s.x*o,y,p.z+s.z*o);uv.push(o/4,i*STEP/4)}if(i<N){const j=i*2;ix.push(j,j+2,j+1,j+1,j+2,j+3)}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(col)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
// flat strips always face up, whichever way the winding falls
const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);mat.side=T.DoubleSide;const m=new T.Mesh(g,mat);m.receiveShadow=true;world.add(m);return m}
function dataTex(n,fn){const d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++)d.set(fn(i),i*4);const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
function noise(fn){const h=Array.from({length:65536},R),t=dataTex(256,i=>fn(h,i).map(v=>clamp(Math.round(v),0,255)));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const nmap=noise((h,i)=>[128+(h[i]-h[(i+1)%65536])*90,128+(h[i]-h[(i+256)%65536])*90,255,255]);
const alb=noise((h,i)=>{const s=h[i]>.95?34:h[i]<.08?-22:0,v=92+h[(i*7)%65536]*24+s;return[v,v,v*.985,255]});alb.encoding=T.sRGBEncoding;
const grassT=noise((h,i)=>{const b=.42*h[i]+.28*h[(i+256)%65536]+.18*h[(i+512)%65536]+.12*h[(i+257)%65536],d=h[(i*13)%65536]>.86?18:0;return[50+b*62+d,60+b*58+d*.8,30+b*34+d*.4,255]});grassT.encoding=T.sRGBEncoding;
const stoneT=noise((h,i)=>{const v=.45+h[i]*.55;return[205*v,186*v,152*v,255]});stoneT.encoding=T.sRGBEncoding;
const shared=new Set([alb,nmap,grassT,stoneT]);
// large soft patches so grass and gravel never look tiled
const h2_=(x,y)=>{const s=Math.sin((x%289)*12.98+(y%289)*78.23)*4375.5;return s-Math.floor(s)},n2_=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return(h2_(i,j)*(1-u)+h2_(i+1,j)*u)*(1-v)+(h2_(i,j+1)*(1-u)+h2_(i+1,j+1)*u)*v};
function patchy(m,amt,scale,dry){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vPw;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPw=(modelMatrix*vec4(transformed,1.)).xyz;');
s.fragmentShader=`varying vec3 vPw;float h2(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float pq=n2(vPw.xz*${scale.toFixed(3)})*.6+n2(vPw.xz*${(scale*5).toFixed(3)})*.4;diffuseColor.rgb*=mix(${(1-amt).toFixed(2)},${(1+amt).toFixed(2)},pq);${dry?'float dq=smoothstep(.48,.8,n2(vPw.xz*.045+40.)*.6+n2(vPw.xz*.31+7.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.38,1.12,.86),dq*.75);':''}`)};return m}
// a strip that exists only where on(i) is true; edges may vary along the track
function strip(on,a,b,y,mat,rep=4){if(a(0)>b(0))[a,b]=[b,a];const v=[],uv=[],ix=[];for(let i=0;i<N;i++){if(!on(i))continue;const n=v.length/3;for(const j of[i,i+1]){const p=P[j%N],s=side(j);for(const f of[a,b]){const o=f(j%N);v.push(p.x+s.x*o,y,p.z+s.z*o);uv.push(v[v.length-3]/rep,v[v.length-1]/rep)}}ix.push(n,n+2,n+1,n+1,n+2,n+3)}
if(!v.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,k)=>k%3===1?1:0),3));g.setIndex(ix);mat.side=T.DoubleSide;const m=new T.Mesh(g,mat);m.receiveShadow=true;world.add(m);return m}
// tarmac with several columns across, darkened where tyres have laid rubber
function tarmac(mat){const C=12,v=[],uv=[],c=[],n=[],ix=[];for(let i=0;i<=N;i++){const k=i%N,p=P[k],s=side(k),w=.94+.06*Math.sin(i*.31)*Math.sin(i*.083);for(let a=0;a<=C;a++){const o=-HW+2*HW*a/C,d=(o-racing[k])/1.9,q=w*(1-.42*Math.exp(-d*d));v.push(p.x+s.x*o,0,p.z+s.z*o);uv.push(o/3.2,i*STEP/3.2);n.push(0,1,0);c.push(q,q,q*.99);if(i<N&&a<C){const j=i*(C+1)+a;ix.push(j,j+C+1,j+1,j+1,j+C+1,j+C+2)}}}
const g=new T.BufferGeometry();for(const[k,x,z]of[['position',v,3],['uv',uv,2],['normal',n,3],['color',c,3]])g.setAttribute(k,new T.Float32BufferAttribute(x,z));g.setIndex(ix);mat.vertexColors=true;mat.side=T.DoubleSide;const m=new T.Mesh(g,mat);m.receiveShadow=true;world.add(m);return m}
// how much room there is on each side: rails keep clear of neighbouring road and tight insides
let STREET=0;
function layout(){STREET=TRACKS[+String(trackNo).split('|')[0]].street||0;const B=P.map((_,i)=>bend(i,3)),soft=(a,w)=>a.map((_,i)=>{let s=0;for(let k=-w;k<=w;k++)s+=a[(i+k+N)%N];return s/(2*w+1)}),b5=soft(B,4),b20=soft(B,16);racing=soft(b5.map((b,i)=>clamp((b-b20[i]*.75)*13,-1,1)*(HW-2.3)),4);
const mk=sg=>{const a=P.map((p,i)=>{const hot=Math.max(...[-6,-3,0,3].map(k=>-sg*B[(i+k+N)%N])),st=i<16||i>N-48;let l=STREET?(st?8.4:HW+(hot>.2?3:2.1)):st?10.2:hot>.2?19:12.5;const s=side(i);for(let j=0;j<N;j++){let d=Math.abs(i-j);d=Math.min(d,N-d);if(d<14)continue;const x=P[j].x-p.x,z=P[j].z-p.z,q=Math.hypot(x,z);if(q<50&&(x*s.x+z*s.z)*sg>0)l=Math.min(l,q/2-1.2)}
const r=B[i]*sg>.02?6*STEP/(B[i]*sg):999;return Math.max(HW+(STREET?1.25:1.6),Math.min(l,r*.8))});const m=a.map((_,i)=>Math.min(...[-4,-3,-2,-1,0,1,2,3,4].map(k=>a[(i+k+N)%N])));return soft(m,3)};limL=mk(1);limR=mk(-1);return B}
// foliage painted once per species, shown on crossed cards
function leafTex(kind){const c=document.createElement('canvas');c.width=kind>1?256:512;c.height=kind>1?256:1024;const g=c.getContext('2d');if(kind<2){g.scale(2,2);
// bark: a tapering trunk, lit from one side, with a few boughs
const w0=kind?7:6,top=kind?150:60,bot=512;for(let y=top;y<bot;y+=2){const u=(y-top)/(bot-top),w=w0*(.25+.75*u)+(u>.96?(u-.96)*90:0),x=128+Math.sin(y*.013)*3*(1-u);for(let q=-1;q<1;q+=.25){const l=.55+.45*Math.sin((q+1)*2.2+.3)+(R()-.5)*.3;g.fillStyle=`rgb(${70*l|0},${60*l|0},${49*l|0})`;g.fillRect(x+q*w,y,w*.27,2.4)}}}
if(kind===0){for(let y=26;y<492;y+=4){const w=5+(y-26)*.21;for(let k=0;k<16;k++){const s=R()*2-1,x=128+s*w*(.65+R()*.42),l=(.42+.5*R())*(.75+.35*Math.abs(s))*(1.08-y/900);g.strokeStyle=`rgb(${44*l+8*R()|0},${66*l+10*R()|0},${40*l+4*R()|0})`;g.lineWidth=1.7;g.beginPath();g.moveTo(128+s*w*.25,y-5);g.quadraticCurveTo(x,y-1,x+s*6,y+8+R()*8);g.stroke()}}}
else if(kind===1){g.strokeStyle='#40372c';for(let k=0;k<7;k++){const y=390-k*30,s=k%2?1:-1;g.lineWidth=3.4-k*.3;g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+s*30,y-22,128+s*(58+R()*20),y-58);g.stroke()}
const bl=Array.from({length:40},()=>{const a=R()*6.28,q=Math.sqrt(R());return[128+Math.cos(a)*q*88,205+Math.sin(a)*q*172,17+R()*20]}).sort((a,b)=>a[2]-b[2]);for(const[x,y,r]of bl){const tone=.8+R()*.3,warm=R()*12;for(let k=0;k<210;k++){const a=R()*6.28,q=Math.sqrt(R())*r*(R()<.12?1.25:1),ly=Math.sin(a)*q,l=tone*(.56-ly/r*.34+R()*.26)*(1.12-y/700);g.fillStyle=`rgb(${(68+warm)*l+8*R()|0},${86*l+9*R()|0},${40*l|0})`;g.beginPath();g.ellipse(x+Math.cos(a)*q,y+ly,2.7,1.5,R()*3,0,7);g.fill()}}}
else if(kind===2){for(let k=0;k<2600;k++){const x=R(),h=Math.max(.05,...[[.2,.62,.2],[.45,.95,.24],[.72,.74,.24],[.88,.45,.13]].map(([a,b,w])=>b*Math.sqrt(Math.max(0,1-((x-a)/w)**2)))),y=R()*h,l=.42+y*.55+R()*.25;g.fillStyle=`rgb(${66*l+10*R()|0},${80*l+8*R()|0},${38*l|0})`;g.beginPath();g.ellipse(x*250+3,254-y*235,5.4,2.8,R()*3,0,7);g.fill()}}
else{for(let k=0;k<90;k++){const x=20+R()*216,h=70+R()*175,s=(R()-.5)*90,l=.45+R()*.75,d=R()<.16;g.strokeStyle=d?`rgb(${112*l|0},${104*l|0},${62*l|0})`:`rgb(${76*l|0},${88*l|0},${42*l|0})`;g.lineWidth=2.6+R()*3;g.beginPath();g.moveTo(x,256);g.quadraticCurveTo(x+s*.2,256-h*.6,x+s,256-h);g.stroke()}}
const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
const leafM=[0,1,2,3].map(k=>{const m=new T.MeshLambertMaterial({map:leafTex(k),alphaTest:.4,side:T.DoubleSide,alphaToCoverage:true});m.onBeforeCompile=s=>{if(k===3)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fd=length((modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz);transformed*=1.-smoothstep(45.,85.,fd);');s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','float cov=clamp((diffuseColor.a-.4)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(cov<.05)discard;').replace('#include <output_fragment>','#include <output_fragment>\ngl_FragColor.a=cov;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal+vec3(0.,0.,.55));vec3 geometryNormal=normal;')};m.customProgramCacheKey=()=>'leaf'+(k===3);return m});
function cards(w,h,K=3){const v=[],u=[],n=[],ix=[];for(let k=0;k<K;k++){const a=k*Math.PI/K,x=Math.cos(a)*w/2,z=Math.sin(a)*w/2,j=k*4;v.push(-x,0,-z,x,0,z,x,h,z,-x,h,-z);u.push(0,0,1,0,1,1,0,1);for(let q=0;q<4;q++)n.push(0,1,0);ix.push(j,j+1,j+2,j,j+2,j+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g}
// wet road: the scene is rendered once more from below the road and laid over it, stronger in puddles
const refRT=new T.WebGLRenderTarget(4,4,{type:HT});if(!HDR)refRT.texture.encoding=T.sRGBEncoding;const refCam=new T.PerspectiveCamera(),refU={tRef:{value:refRT.texture},uRef:{value:0},uRefM:{value:new T.Matrix4()}};
// dry tarmac: worn lanes, repair patches, tar-filled cracks and stains, none of it repeating
function drRoad(m){m.roughness=.88;m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vPw;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPw=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 vPw;\n'+NOISE+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
vec2 w=vPw.xz,a=vec2(vUv.x*3.2,vUv.y*3.2);float big=n2(w*.05)*.6+n2(w*.21)*.4,mid=n2(w*1.3);diffuseColor.rgb*=.78+.34*big+.10*mid;
vec2 c=vec2(floor(a.x/3.3+.5),floor(a.y/21.));float id=h2(c+5.);vec2 f=vec2(fract(a.x/3.3+.5)*3.3,fract(a.y/21.)*21.);float len=5.+id*13.,pt=step(.88,id)*step(f.y,len);diffuseColor.rgb*=1.-pt*(.08+.10*h2(c));
float ed=min(min(f.x,3.3-f.x),min(f.y,abs(len-f.y)));float seam=pt*(1.-smoothstep(.02,.055,ed));
vec2 q=w*.33+vec2(n2(w*1.7),n2(w*1.7+9.))*.5;float cr=abs(n2(q)-.5),far=1.-smoothstep(18.,60.,length(vViewPosition));float tar=(1.-smoothstep(.003,.010,cr))*smoothstep(.62,.74,n2(w*.07+20.))*.6;float k=max(seam,tar)*far;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),k*.8);roughnessFactor=mix(roughnessFactor,.42,k);float oil=smoothstep(.72,.86,n2(w*.6+50.))*.22;diffuseColor.rgb*=1.-oil;roughnessFactor-=oil*.8;`)};m.customProgramCacheKey=()=>'dryroad';return m}
function roadMat(){const m=new T.MeshStandardMaterial({map:alb,normalMap:nmap,roughness:.93,envMapIntensity:.5,color:new T.Color(.4,.395,.39)});if(!wet)return drRoad(m);m.color.setScalar(.26);m.roughness=.42;m.normalScale.setScalar(.5);
m.onBeforeCompile=s=>{Object.assign(s.uniforms,refU);
s.vertexShader='uniform mat4 uRefM;varying vec4 vRef;varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp=modelMatrix*vec4(transformed,1.);vW=wp.xyz;vRef=uRefM*wp;');
s.fragmentShader=`uniform sampler2D tRef;uniform float uRef;varying vec4 vRef;varying vec3 vW;
float hh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <output_fragment>',`#include <output_fragment>
float pud=smoothstep(.42,.68,vn(vW.xz*.22)*.65+vn(vW.xz*.7)*.35);
vec2 wob=(texture2D(normalMap,vUv).xy-.5)*mix(.035,.006,pud);
float fr=.35+.65*pow(1.-abs(normalize(cameraPosition-vW).y),3.);
gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(tRef,clamp(vRef.xy/vRef.w+wob,0.,1.)).rgb,uRef*fr*mix(.45,.9,pud));`)};return m}

function textTex(txt,bg,fg,w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);let s=h*.68;g.font=`italic 700 ${s}px "Barlow Condensed",sans-serif`;const m=g.measureText(txt).width;if(m>w*.9)s*=w*.9/m;g.font=`italic 700 ${s}px "Barlow Condensed",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(txt,w/2,h/2+4);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
const radial=f=>dataTex(128,i=>{const q=Math.min(1,Math.hypot(i%128-63.5,(i/128|0)-63.5)/62);return[255,255,255,Math.round(255*f(q))]});
const glowTex=radial(q=>q<.25?1-q*2:.5*Math.pow((1-q)/.75,1.4)),poolTex=radial(q=>Math.pow(1-q*q,2));
function winTex(){const c=document.createElement('canvas');c.width=512;c.height=1024;const g=c.getContext('2d');g.scale(2,2);g.fillStyle=night?'#1b1712':'#f1eee8';g.fillRect(0,0,256,512);
if(!night)for(let k=0;k<900;k++){g.fillStyle=`rgba(${R()<.5?'90,80,66':'255,255,250'},.045)`;g.fillRect(R()*256,R()*512,3+R()*30,8+R()*50)}const sh=['#5d7468','#6d7f8c','#8a6a50'][R()*3|0];
for(let y=0;y<8;y++)for(let x=0;x<5;x++){const X=x*51+15,Y=y*64+12,lit=R()<.45;if(night){g.fillStyle=lit?['#ffd691','#f2c27a','#ffe7b8'][R()*3|0]:'#15161a';g.fillRect(X,Y,22,38);continue}
if(y===7){g.fillStyle='#2b3238';g.fillRect(X-9,Y-2,40,46);g.fillStyle=['#8c2f28','#2f5a4a','#30476b','#b98a3a'][x%4];g.fillRect(X-11,Y-7,44,8);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(X-11,Y+1,44,3);continue}
g.fillStyle='#cfc8ba';g.fillRect(X-3,Y-3,28,44);const q=g.createLinearGradient(X,Y,X+22,Y+38);q.addColorStop(0,'#26323c');q.addColorStop(.5,'#5a6f80');q.addColorStop(1,'#222b33');g.fillStyle=q;g.fillRect(X,Y,22,38);g.fillStyle='rgba(0,0,0,.42)';g.fillRect(X,Y,22,4);if(R()<.4){g.fillStyle='rgba(235,230,215,.6)';g.fillRect(X,Y,22,8+R()*22)}g.fillStyle='#e9e5dc';g.fillRect(X+10,Y,2,38);
g.fillStyle=sh;g.fillRect(X-10,Y-1,8,40);g.fillRect(X+24,Y-1,8,40);g.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<38;k+=3){g.fillRect(X-10,Y+k,8,1);g.fillRect(X+24,Y+k,8,1)}
if((x+y)%2===0){g.fillStyle='#bdb5a6';g.fillRect(X-9,Y+39,40,3);g.fillStyle='rgba(0,0,0,.26)';g.fillRect(X-7,Y+42,38,5);g.fillStyle='#23272b';g.fillRect(X-9,Y+25,40,1.5);for(let k=0;k<=40;k+=3.3)g.fillRect(X-9+k,Y+26,.8,13)}}
if(!night){g.fillStyle='#d8d0c0';g.fillRect(0,0,256,5);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,5,256,2);g.fillStyle='#c9c0b0';g.fillRect(0,444,256,4)}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
const o3=new T.Object3D(),col=new T.Color(),unit=new T.BoxGeometry(1,1,1);
let flat=[],lampPos=[];
const RSUB=4,RP=[[.29,0],[.33,.045],[.39,.075],[.455,.045],[.49,.008],[.56,.008],[.595,.045],[.66,.075],[.72,.045],[.76,0]]; // rail profile: height, depth
function build(no){const key=no+'|'+night+wet;if(key===trackNo)return;trackNo=key;const tr=TRACKS[no];
if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==unit)o.geometry.dispose();if(o.material&&!leafM.includes(o.material)){if(o.material.map&&!shared.has(o.material.map)&&o.material.map!==glowTex&&o.material.map!==poolTex)o.material.map.dispose();o.material.dispose()}if(o.dispose)o.dispose()})}world=new T.Group();scene.add(world);
const curve=new T.CatmullRomCurve3(tr.pts.map(p=>new V3(p[0],0,p[1])),true,'centripetal');curve.arcLengthDivisions=4000;LEN=curve.getLength();N=Math.round(LEN/6);P=curve.getSpacedPoints(N).slice(0,N);STEP=LEN/N;TURNS=tr.turns;LAPS=tr.laps;
HW=tr.hw;const B=layout(),road=tarmac(roadMat()),wh=lin('#dcdcdc'),rough=wet?.25:.8,grow=(f,n)=>{const a=B.map((_,i)=>f(i));return a.map((_,i)=>{for(let k=-n;k<=n;k++)if(a[(i+k+N)%N])return true;return false})};
const paintM=()=>new T.MeshStandardMaterial({color:wh,roughness:rough});for(const s of[-1,1])strip(()=>1,()=>s*(HW-.28),()=>s*(HW-.12),.012,paintM());
// kerbs only where cars use them
const kb=kerbAt=grow(i=>Math.abs(B[i])>.13,3);{const v=[],c=[],n=[],ix=[],k2=tr.kerb.map(lin);for(let i=0;i<N;i++)if(kb[i])for(const s of[-1,1]){const p=P[i],p2=P[(i+1)%N],a=side(i),b=side(i+1);for(let h=0;h<4;h++){const q=v.length/3,k=k2[h%2];for(const u of[h/4,h/4+.25])for(const[o,y]of[[HW-.05,.014],[HW+.55,.07],[HW+1.05,.02]]){const e=s*o;v.push(p.x+(p2.x-p.x)*u+(a.x+(b.x-a.x)*u)*e,y,p.z+(p2.z-p.z)*u+(a.z+(b.z-a.z)*u)*e);c.push(k.r,k.g,k.b);n.push(0,1,0)}ix.push(...(s>0?[0,3,1,1,3,4,1,4,2,2,4,5]:[0,1,3,1,4,3,1,2,4,2,5,4]).map(e=>e+q))}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:rough,side:T.DoubleSide}));m.receiveShadow=true;world.add(m)}
// run-off on the outside of corners: tarmac or gravel, as at the real track
for(const s of[-1,1]){const lim=s>0?limL:limR,run=runAt[s>0?1:0]=[],on=grow(i=>!STREET&&-s*B[i]>.2,5),tar=i=>tr.run==='asfalt'||(tr.run==='mix'&&(i/70|0)%2===0);
for(let i=0;i<N;i++)run[i]=STREET?'tar':on[i]?tar(i)?'tar':'gravel':'grass';
strip(i=>on[i]&&tar(i),()=>s*(HW-.02),i=>s*(lim[i]-.2),-.008,new T.MeshStandardMaterial({map:alb,roughness:.95,envMapIntensity:.4,color:wet?0x6a6a6a:0xb9b7b3}),3.2);
strip(i=>on[i]&&!tar(i),()=>s*(HW+2.4),i=>s*(lim[i]-.2),-.02,patchy(new T.MeshStandardMaterial({map:stoneT,roughness:1,envMapIntensity:.3,color:wet?0x9a9a9a:0xffffff}),.16,.2),2.2)}
const xs=P.map(p=>p.x),zs=P.map(p=>p.z),ground=new T.Mesh(new T.PlaneGeometry(12000,12000),patchy(new T.MeshStandardMaterial({map:STREET?alb:grassT,roughness:1,envMapIntensity:.3,color:STREET?(wet?0x6c6c6c:0xb4afa6):wet?0x7d8578:0xb9b8a6}),STREET?.12:.34,.03,!STREET));ground.rotation.x=-Math.PI/2;ground.position.set((Math.min(...xs)+Math.max(...xs))/2,-.06,(Math.min(...zs)+Math.max(...zs))/2);ground.geometry.attributes.uv.array.forEach((x,i,a)=>a[i]=x*2600);ground.receiveShadow=true;world.add(ground);
{const cx=ground.position.x,cz=ground.position.z,rad=Math.max(...P.map(p=>Math.hypot(p.x-cx,p.z-cz)))+750,v=[],c=[],ix=[],top=lin(night?'#0a0f18':wet?'#59636a':'#6f8a93'),low=lin(night?'#080c12':wet?'#6b757c':'#8fa7a8'),M=160;for(let i=0;i<=M;i++){const a=i/M*Math.PI*2,h=70+45*Math.sin(a*3+1)+28*Math.sin(a*7+2)+14*Math.sin(a*17);v.push(cx+Math.cos(a)*rad,-2,cz+Math.sin(a)*rad,cx+Math.cos(a)*rad*1.12,Math.max(24,h),cz+Math.sin(a)*rad*1.12);c.push(low.r,low.g,low.b,top.r,top.g,top.b);if(i<M){const j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})))}
flat=[road,ground];
// free-space lookup: which 11 m cells are near the road or already used
const cell=(x,z)=>Math.floor(x/11)+','+Math.floor(z/11),near=new Map();P.forEach((p,i)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=(Math.floor(p.x/11)+a)+','+(Math.floor(p.z/11)+b);if(!near.has(k))near.set(k,[]);near.get(k).push(i)}});
const used=new Set(),at=(i,o,a=0)=>{i=(i+N)%N;const s=side(i),t=tan(i);return new V3(P[i].x+s.x*o+t.x*a,0,P[i].z+s.z*o+t.z*a)};
// true if a spot belongs only to this stretch of road
const free=(i,o)=>{const p=at(i,o),l=near.get(cell(p.x,p.z));return!l||l.every(j=>{let d=Math.abs(j-((i+N)%N));d=Math.min(d,N-d);return d<8||Math.hypot(P[j].x-p.x,P[j].z-p.z)>Math.max(limL[j],limR[j])+3})};
// every prop is one unit box, scaled and tinted: a single draw call
const props=[],lit=[];const box=(i,o,a,y,sx,sy,sz,c,list=props,tilt=0)=>{i=(i+N)%N;const t=tan(i),p=at(i,o,a);o3.position.set(p.x,y,p.z);o3.rotation.set(tilt,Math.atan2(t.x,t.z),0,'YXZ');o3.scale.set(sx,sy,sz);o3.updateMatrix();list.push([o3.matrix.clone(),c]);used.add(cell(p.x,p.z))};
const plane=(i,o,y,w,h,tex,face,bright)=>{const t=tan((i+N)%N),p=at(i,o),m=new T.Mesh(new T.PlaneGeometry(w,h),bright||night?new T.MeshBasicMaterial({map:tex}):new T.MeshLambertMaterial({map:tex}));m.position.set(p.x,y,p.z);m.rotation.y=Math.atan2(t.x,t.z)+face;world.add(m);return m};
// guard rails with posts
const LR=s=>s>0?limL:limR;rails={};bentPosts=[];for(const s of[-1,1]){const lim=LR(s),v=[],ix=[],K=RP.length;for(let i=0;i<=N*RSUB;i++){const a=Math.floor(i/RSUB)%N,b=(a+1)%N,u=(i%RSUB)/RSUB,A=side(a),B_=side(b),x=P[a].x+(P[b].x-P[a].x)*u,z=P[a].z+(P[b].z-P[a].z)*u,sx=A.x+(B_.x-A.x)*u,sz=A.z+(B_.z-A.z)*u,l=lim[a]+(lim[b]-lim[a])*u;for(const[y,d]of RP)v.push(x+sx*s*(l-d),y,z+sz*s*(l-d));if(i<N*RSUB)for(let h=0;h<K-1;h++){const j=i*K+h;ix.push(j,j+1,j+K,j+1,j+K+1,j+K)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(v.length).fill(1),3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x9aa0a4,vertexColors:true,metalness:.72,roughness:.46,side:T.DoubleSide}));m.castShadow=!touch;m.receiveShadow=true;world.add(m);m.base=new Float32Array(v);m.posts=[];rails[s]=m;
for(let i=0;i<N;i++){m.posts.push(props.length);box(i,s*(lim[i]+.08),0,.42,.09,.84,.12,'#6d7277')}}
// grandstands: tiered seats, people, roof
const crowd=[],shirts=['#b8332a','#d9d9d6','#2c5599','#c99a22','#2f6e44','#23272e','#8a8f98','#6b2f3a','#e8e4da'],skin=['#c99a78','#a87350','#e0b596','#7a5238'];
const stand=(i,s,o0)=>{if(!free(i,s*(o0+2))||!free(i,s*(o0+13)))return;for(let r=0;r<8;r++){const o=s*(o0+r*1.35),y=1.3+r*.62;box(i,o,0,y/2,1.35,y,17.6,r%2?'#83888d':'#8f9499');for(let k=0;k<26;k++)if(R()<(touch?.35:.8)){const a=-8.3+k*.65+R()*.2;box(i,o,a,y+.36,.34,.62,.4,shirts[R()*shirts.length|0],crowd);box(i,o,a,y+.79,.2,.24,.2,skin[R()*4|0],crowd)}}
box(i,s*(o0+6),0,10.2,13.4,.18,17.9,'#d5d8da');box(i,s*(o0+6),0,9.95,13,.3,.25,'#5d646c');for(const a of[-8.5,8.5]){box(i,s*(o0+10.6),a,5,.32,10,.32,'#5d646c');box(i,s*(o0+11.6),a,3.2,2.2,.2,.2,'#5d646c')}if(night)box(i,s*(o0+1.5),0,9.9,.4,.1,14,'#fff3d6',lit)};
for(let i=-38;i<=10;i+=3)stand(i,-1,13);
// pit building
for(let i=-32;i<8;i+=3)if(free(i,17)&&free(i,24)){box(i,18.5,0,3.4,9,6.8,17.9,'#cfd3d6');box(i,13.9,0,1.7,.2,3.1,13.5,'#1b1f24');for(const a of[-4.6,0,4.6])box(i,13.8,a,1.7,.25,3.2,.3,'#b9bec3');box(i,13.95,0,5.2,.2,1.5,16.6,night?'#ffe9b8':'#25323f',night?lit:props);box(i,13.9,0,3.7,.25,.55,17.9,'#b3221b');box(i,18,0,7,11,.25,18,'#9aa0a5');box(i,HW+3.4,0,.004,6.2,.01,17.9,'#55575a')}
// start gantry and line
for(const o of[-10.9,10.9])box(0,o,0,3.4,.5,6.8,.5,'#30363d');box(0,0,.25,6.4,22.2,1.5,.4,'#30363d');
{const x=textTex(tr.name,'#e4251b','#fff',1024,128);plane(0,0,6.4,11.4,1.42,x,Math.PI,1).position.addScaledVector(tan(0),-.02);
box(0,0,0,.006,HW*2-.6,.01,.45,'#e8e8e8');for(let k=0;k<12;k++){const o=k%2?-3:3,i=-2-k;box(i,o,1.2,.006,2.4,.01,.14,'#e0e0e0');for(const e of[-1.2,1.2])box(i,o+e,.5,.006,.14,.01,1.5,'#e0e0e0')}}
// corner name boards, chevrons and tyre walls on the outside of tight corners
for(const[f,name]of TURNS){const i=Math.round(f*N);for(const o of[(limL[i%N]||11)+2.2,-(limR[i%N]||11)-2.2])if(free(i,o)){plane(i,o,2.3,5,1.25,textTex(name,'#f4f4f4','#14301f'),Math.PI);box(i,o,.12,2.3,5.2,1.4,.08,'#14301f');box(i,o,.12,.8,.2,1.7,.12,'#444');break}}
{let lastStand=-99;for(let i=0;i<N;i++){const b=B[i];if(Math.abs(b)>.26){const s=b>0?-1:1,l=LR(s)[i];if(free(i,s*(l+2)))for(let k=0;k<4;k++)for(const y of[.25,.72])box(i,s*(l-.55),-2.2+k*1.5,y,.85,.46,1.42,y>.5?'#e2e2e0':(i+k)%4<2?'#a81f18':'#1d1e20')
if(i-lastStand>70&&i>40&&i<N-70&&Math.abs(b)>.34&&free(i,s*(l+6))&&free(i,s*(l+17))){for(const k of[-3,0,3])stand(i+k,s,l+4);lastStand=i}}}
// braking boards before slow corners
for(let i=0;i<N;i++)if(Math.abs(B[i])>.34&&![1,2,3,4,5,6,7,8].some(k=>Math.abs(B[(i-k+N)%N])>.34)){const s=B[i]>0?-1:1;[['50',8],['100',17],['150',25]].forEach(([t,d])=>{const j=(i-d+N)%N,o=s*(LR(s)[j]-1.1);if(free(j,o)){plane(j,o,1.25,1.1,1.1,textTex(t,'#f2f2f0','#14171a',128,128),Math.PI);box(j,o,.08,.4,.09,.8,.09,'#444')}})}}
// billboards
['SEMİHLİNE','V12','VİRAJ LASTİK','KUZEY YAĞ','PİT KAFE'].forEach((s,k,A)=>{const x=textTex(s,['#5b21c9','#111','#f0b91c','#1058c8','#2f8f4e'][k],k===2?'#111':'#fff');for(let n=k;n<LEN/260;n+=A.length){const i=Math.round((n+.6)*260/STEP)%N,o=n%2?limL[i]+3.4:-limR[i]-3.4;if(free(i,o)&&(i>30&&i<N-45)){plane(i,o,3.1,8,2,x,Math.PI+(n%2?.35:-.35));for(const e of[-3,3])box(i,o+e,.3,1.1,.18,2.2,.18,'#444')}}});
// lamps
lampPos=[];const every=Math.max(8,Math.round(60/STEP));for(let i=4;i<N;i+=every){const L=(i/every|0)%2?1:-1;const lo=LR(L)[i]+.9;if(!free(i,L*lo))continue;box(i,L*lo,0,4.6,.16,9.2,.16,'#656c74');box(i,L*(lo-1.6),0,9.2,3.4,.12,.16,'#656c74');box(i,L*(lo-3),0,9.1,.9,.1,.4,night?'#ffd9a0':'#cfd3d6',night?lit:props);lampPos.push(at(i,L*(lo-3)))}
const inst=(list,mat,sh)=>{const m=new T.InstancedMesh(unit,mat,list.length);list.forEach(([x,c],i)=>{m.setMatrixAt(i,x);m.setColorAt(i,lin(c))});m.frustumCulled=false;m.castShadow=!!sh;m.receiveShadow=!!sh;if(list.length)world.add(m);return m};
propsMesh=inst(props,new T.MeshLambertMaterial(),1);inst(crowd,new T.MeshLambertMaterial());inst(lit,new T.MeshBasicMaterial());
if(night){const add={blending:T.AdditiveBlending,transparent:true,depthWrite:false,map:glowTex,fog:false},g=new T.BufferGeometry().setFromPoints(lampPos.map(p=>p.clone().setY(9)));world.add(new T.Points(g,new T.PointsMaterial({...add,color:lin('#ffdcae'),size:5})));
const pool=new T.PlaneGeometry(30,30);pool.rotateX(-Math.PI/2);const m=new T.InstancedMesh(pool,new T.MeshBasicMaterial({...add,map:poolTex,color:lin('#5f594d'),polygonOffset:true,polygonOffsetFactor:-2}),lampPos.length);lampPos.forEach((p,i)=>{o3.position.set(p.x,.08,p.z);o3.rotation.set(0,0,0);o3.scale.setScalar(1);o3.updateMatrix();m.setMatrixAt(i,o3.matrix)});m.frustumCulled=false;world.add(m)}
// trees: up to 23,000 instanced cards in cells, so off-screen cells are culled
const big=new Map(),bk=(x,z)=>Math.floor(x/36)+','+Math.floor(z/36);P.forEach((p,i)=>{const k=bk(p.x,p.z);big.has(k)||big.set(k,[]);big.get(k).push(i)});
const clearOf=(x,z)=>{const a=Math.floor(x/36),b=Math.floor(z/36);for(let u=-1;u<2;u++)for(let w=-1;w<2;w++){const l=big.get((a+u)+','+(b+w));if(l)for(const j of l){const r=Math.max(limL[j],limR[j])+5;if((P[j].x-x)**2+(P[j].z-z)**2<r*r)return false}}return true};
if(STREET){const tx=winTex(),bm=new T.MeshLambertMaterial({map:tx,emissiveMap:tx,emissive:new T.Color(night?.55:0,night?.42:0,night?.22:0)}),hs=[],put=[],tone=['#e6d3b1','#d9b692','#efe4cf','#cfa98a','#d8d2c6','#e3c0a4'];for(let i=0;i<N;i+=2)for(const s of[-1,1])for(let q=0;q<2;q++){const w=11+R()*8,dp=10+R()*7,o=s*(LR(s)[i]+5+dp/2+q*(17+R()*9)),p=at(i,o),rad=Math.hypot(w,dp)/2;if(used.has(cell(p.x,p.z)))continue;let ok=true;for(let j=0;j<N&&ok;j++)if(Math.hypot(P[j].x-p.x,P[j].z-p.z)<Math.max(limL[j],limR[j])+rad*.92+1.5)ok=false;for(const b of put)if(ok&&Math.hypot(b[0]-p.x,b[1]-p.z)<b[2]+rad*.8)ok=false;if(!ok)continue;put.push([p.x,p.z,rad*.8]);const t=tan(i),H_=9+R()*R()*26+q*6;o3.position.set(p.x,H_/2,p.z);o3.rotation.set(0,Math.atan2(t.x,t.z),0);o3.scale.set(dp,H_,w);o3.updateMatrix();hs.push([o3.matrix.clone(),tone[R()*6|0]]);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)used.add(cell(p.x+a*8,p.z+b*8))}
inst(hs,bm)}
const cells={},floor={};let n=0,guard=0;const want=tr.trees*(touch?.5:1);while(n<want&&guard++<400000){const i=R()*N|0,s=side(i),q=R()<.5?-1:1,o=q*((q>0?limL:limR)[i]+6+R()*R()*(tr.trees<12000?230:110)),x=P[i].x+s.x*o,z=P[i].z+s.z*o;if(used.has(cell(x,z))||!clearOf(x,z))continue;const kind=R()<tr.leaf?1:0;(cells[kind+','+Math.floor(x/300)+','+Math.floor(z/300)]??=[]).push([x,z]);if(Math.abs(o)<70)(floor[Math.floor(x/200)+','+Math.floor(z/200)]??=[]).push([x,z]);n++}
// shrubs along the edge of the wood and tufts of grass on the verge
if(!STREET){const few=touch?.45:1;for(let i=0;i<N;i++)for(const q of[-1,1]){const L=(q>0?limL:limR)[i],s=side(i),t=tan(i);for(let k=0;k<4*few;k++){const o=q*(L+4.6+R()*R()*16),a=(R()-.5)*STEP,x=P[i].x+s.x*o+t.x*a,z=P[i].z+s.z*o+t.z*a;if(R()<.5||used.has(cell(x,z))||!clearOf(x,z))continue;(cells['2,'+Math.floor(x/300)+','+Math.floor(z/300)]??=[]).push([x,z])}
if(runAt[q>0?1:0][i]==='grass')for(let k=0;k<20*few;k++){const o=q*(HW+1.3+R()*(L-HW+4)),a=(R()-.5)*STEP,x=P[i].x+s.x*o+t.x*a,z=P[i].z+s.z*o+t.z*a;if(Math.abs(Math.abs(o)-L)<.35||n2_(x*.13,z*.13)<.42)continue;const l=near.get(cell(x,z));if(l&&l.some(j=>Math.hypot(P[j].x-x,P[j].z-z)<HW+1&&Math.abs(((x-P[j].x)*side(j).x+(z-P[j].z)*side(j).z))<HW+1))continue;(cells['3,'+Math.floor(x/170)+','+Math.floor(z/170)]??=[]).push([x,z])}}}
{const pool=new T.PlaneGeometry(1,1);pool.rotateX(-Math.PI/2);const mt=new T.MeshBasicMaterial({map:poolTex,color:lin(night?'#040506':'#0b1206'),transparent:true,opacity:wet?.6:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});for(const list of Object.values(floor)){const g=pool.clone(),m=new T.InstancedMesh(g,mt,list.length),bb=new T.Box3();list.forEach(([x,z],i)=>{const s=8.5+R()*4;o3.position.set(x+.8,-.045+R()*.02,z-.5);o3.rotation.set(0,0,0);o3.scale.set(s,1,s);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);bb.expandByPoint(o3.position)});const s=bb.getBoundingSphere(new T.Sphere());s.radius+=8;g.boundingSphere=s;m.layers.set(1);world.add(m)}}
leafM.forEach((m,k)=>m.color.setScalar((wet?.8:1.02)*(k===3?.86:1)));for(const[key,list]of Object.entries(cells)){const kind=+key[0],g=kind===0?cards(6.4,12.5):kind===1?cards(8.6,11):kind===2?cards(3.4,2.1,2):cards(.95,.34,2),m=new T.InstancedMesh(g,leafM[kind],list.length),bb=new T.Box3();list.forEach(([x,z],i)=>{o3.position.set(x,-.1,z);const s=.6+R()*.65;o3.scale.set(s*(.9+R()*.3),s,s*(.9+R()*.3));o3.rotation.set(0,R()*6,0);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);const l=.72+R()*.4;m.setColorAt(i,col.setRGB(l*(.9+R()*.32),l,l*.9));bb.expandByPoint(o3.position)});
const s=bb.getBoundingSphere(new T.Sphere());s.radius+=16;g.boundingSphere=s;if(kind>1)m.layers.set(1);world.add(m)}}

__EFEKT__
// ---------- skid marks: ring buffer of quads ----------
const SN=1600,sv=new Float32Array(SN*12),sa=new Float32Array(SN*16),sg=new T.BufferGeometry();let si=0,last=[null,null];
{const ix=[];for(let i=0;i<SN;i++){const j=i*4;ix.push(j,j+1,j+2,j+1,j+3,j+2)}sg.setIndex(ix)}sg.setAttribute('position',new T.BufferAttribute(sv,3));sg.setAttribute('color',new T.BufferAttribute(sa,4));
const skid=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));skid.frustumCulled=false;skid.renderOrder=1;scene.add(skid);
function mark(w,x,z,h,a){if(a<=0){last[w]=null;return}const cx=Math.cos(h)*.14,cz=-Math.sin(h)*.14,c=[x-cx,z-cz,x+cx,z+cz,a],p=last[w];if(p&&Math.hypot(p[0]-c[0],p[1]-c[1])<.35)return;last[w]=c;if(!p)return;
sv.set([p[0],.025,p[1],p[2],.025,p[3],c[0],.025,c[1],c[2],.025,c[3]],si*12);for(let k=0;k<4;k++)sa.set([.01,.01,.012,k<2?p[4]:a],si*16+k*4);si=(si+1)%SN;sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true}
// ---------- rain ----------
const rg=new T.BufferGeometry(),RN=touch?1100:2200;{const v=[],e=[];for(let i=0;i<RN;i++){const p=[R()*36,R()*16,R()*36];v.push(...p,...p);e.push(0,1)}rg.setAttribute('position',new T.Float32BufferAttribute(v,3));rg.setAttribute('e',new T.Float32BufferAttribute(e,1))}
const rainU={c:{value:new V3()},t:{value:0},vel:{value:new V3()},a:{value:.3}};
const rain=new T.LineSegments(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainU,vertexShader:'attribute float e;uniform vec3 c,vel;uniform float t;void main(){vec3 b=vec3(36.,16.,36.);vec3 p=mod(position+vec3(0.,-t*17.,0.)-c,b)-b*.5+c;p+=e*(vec3(0.,.55,0.)+vel*.022);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float a;void main(){gl_FragColor=vec4(.75,.82,.92,a);}'}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);

// ---------- cars ----------
const cars=[],keys={};
// st: stance (wheel x, radius, front, rear) | brk brakes | th slide threshold, dg grip while sliding, dy extra turn while sliding
// lamp, tail, exh: x, height, z | snd: divisor of rpm, harmonic gains, high end, turbo
const CARS=[
{k:'cihat',no:3,n:'Göktuğ V3',c:'#dededa',top:77,acc:14.5,g:2.25,brk:40,th:11,dg:3,dy:1.2,d:'Hot hatch, virajda en iyisi',st:[.785,.325,1.28,-1.34],rim:[5,[[0,0,.028,.046]],'#2a2c30'],m:.88,lamp:[.57,.61,2.08],tail:[.57,.79,-2.12],exh:[.5,.33,-2.14],plate:[.70,'34 GKT 03'],snd:[25,[.34,.28,.3,.06,.14],.8,1]},
{k:'berk',no:10,n:'Cihat V10',c:'#b80f0a',top:97,acc:16.5,g:1.6,brk:40,th:7.5,dg:2.2,dy:1.3,d:'Süper otomobil, hata affetmez',st:[.835,.335,1.36,-1.28],rim:[10,[[0,.026,.011,.01]],'#b9bdc2'],lamp:[.62,.52,2.02],tail:[.6,.715,-2.22],exh:[.16,.43,-2.27],plate:[.54,'34 CHT 10'],snd:[17.5,[.34,.32,.22,.1,.16],1.5,0]},
{k:'mehmed',no:8,n:'Mehmed GT',c:'#7d858d',top:94,acc:15.8,g:1.55,brk:29,th:9.5,dg:2.4,dy:1.2,d:'Büyük coupé, güçlü ama ağır',st:[.835,.35,1.5,-1.34],rim:[7,[[-.008,-.04,.01,.009],[.008,.04,.01,.009]],'#c4c8cc'],m:1.15,lamp:[.65,.615,2.33],tail:[.6,.74,-2.28],exh:[.55,.345,-2.35],plate:[.59,'34 MHD 08'],snd:[29,[.34,.22,.4,.34,.06],.4,0]},
{k:'atanur',no:5,n:'Atanur RS',c:'#0d6a42',top:88,acc:14.2,g:1.85,brk:36,th:8.5,dg:1.9,dy:1.45,d:'Spor sedan, drift ustası',st:[.80,.345,1.42,-1.43],rim:[6,[[-.015,-.024,.009,.011],[.015,.024,.009,.011]],'#8f9398'],m:1.08,lamp:[.62,.65,2.3],tail:[.56,.79,-2.41],exh:[.5,.345,-2.46],plate:[.66,'34 ATN 05'],snd:[23,[.36,.3,.16,.1,.16],1,.4]},
{k:'semi',no:90,n:'Semihline',c:'#5b21c9',p:'#43189c',top:92,acc:15.5,g:1.95,brk:36,th:10,dg:2.6,dy:1.25,d:'Sana özel 90\'lar coupé\'si',st:[.79,.335,1.40,-1.36],rim:[5,[[-.02,-.065,.016,.013],[.02,.065,.016,.013]],'#b9bdc2'],lamp:[.56,.6,2.24],tail:[.5,.73,-2.26],exh:[.52,.285,-2.34],plate:[.65,'34 SMH 90'],snd:[19,[.34,.3,.2,.12,.1],1,0]},
{k:'furkan',no:4,n:'Furkan Coupé',c:'#1763c9',top:89,acc:15,g:1.9,brk:37,th:9.5,dg:2.4,dy:1.35,d:'Geniş, sert spor coupé',st:[.82,.345,1.42,-1.40],rim:[10,[[0,-.03,.007,.007],[0,.03,.007,.007]],'#1c1e21'],lamp:[.62,.595,2.24],tail:[.63,.73,-2.31],exh:[.285,.4,-2.38],plate:[.645,'34 FRK 04'],snd:[21.5,[.36,.32,.24,.06,.18],1.1,.5]},
// off: how much of the grass and gravel penalty it shrugs off | roll: body lean | sy, look: heights for the door name and the menu picture
{k:'suv',no:44,n:'Berk 4x4',c:'#c4601a',top:76,acc:14.4,g:1.82,brk:34,th:10,dg:2.8,dy:1.2,off:.7,roll:1.45,sy:.66,look:.8,d:'SUV, çimde çakılda rahat',st:[.80,.37,1.36,-1.36],rim:[5,[[-.022,-.05,.013,.017],[.022,.05,.013,.017]],'#a4a8ac'],m:1.3,lamp:[.6,.765,2.14],tail:[.6,.965,-2.24],exh:[.52,.42,-2.32],plate:[.80,'34 BRK 44'],snd:[27,[.34,.26,.34,.16,.1],.4,.7]}];
// AI pace: top speed factor, corner factor, acceleration
const DIFF=[{n:'Kolay',v:.86,b:1.12,a:10.5},{n:'Orta',v:1.01,b:.9,a:13},{n:'Zor',v:1.1,b:.76,a:15.5}];
// Semihline: original coupe modelled in Blender for this game
// ---------- wheels: axle along x, outer face towards +x ----------
const WH=(()=>{const join=list=>{const p=[],n=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
const lathe=(pts,seg=56)=>{const g=new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg);g.rotateZ(-Math.PI/2);return g};
// tyre: beads, rounded shoulders and four rain grooves
const pr=[[.262,-.112],[.28,-.124],[.31,-.131],[.345,-.131],[.366,-.124],[.378,-.112],[.3835,-.098]];for(const y of[-.066,-.024,.024,.066])pr.push([.3845,y-.0075],[.377,y-.006],[.377,y+.006],[.3845,y+.0075]);const all=[...pr,...pr.slice(0,7).reverse().map(([r,y])=>[r,-y])];
const ty=lathe(all,72);{let s=[0];for(let i=1;i<all.length;i++)s.push(s[i-1]+Math.hypot(all[i][0]-all[i-1][0],all[i][1]-all[i-1][1]));const u=ty.attributes.uv,L=s[s.length-1];for(let i=0;i<u.count;i++)u.setY(i,s[i%all.length]/L)}
const mk=bump=>{const c=document.createElement('canvas');c.width=2048;c.height=256;const g=c.getContext('2d');g.fillStyle=bump?'#808080':'#1a1a1b';g.fillRect(0,0,2048,256);
// tread blocks: slanted cuts across the middle band
g.strokeStyle=bump?'#101010':'#0c0c0d';g.lineWidth=5;for(let x=-60;x<2100;x+=32){g.beginPath();g.moveTo(x,78);g.quadraticCurveTo(x+26,100,x+20,124);g.moveTo(x+36,132);g.quadraticCurveTo(x+28,156,x+54,178);g.stroke()}
g.font='700 30px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=bump?'#e8e8e8':'#a9a9a6';for(const x of[512,1536]){g.save();g.translate(x,38);g.rotate(Math.PI);g.fillText('SEMİH SPORT',0,0);g.restore()}g.fillStyle=bump?'#c0c0c0':'#2b2b2c';for(const x of[0,1024,2048])g.fillText('265/35 R19',x,38);for(const y of[62,14])g.fillRect(0,y,2048,2);
const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.anisotropy=8;if(!bump)t.encoding=T.sRGBEncoding;return t};
const tyreM=new T.MeshStandardMaterial({map:mk(0),bumpMap:mk(1),bumpScale:.004,roughness:.88,envMapIntensity:.55});
const basis=new T.Matrix4().makeBasis(new V3(0,1,0),new V3(0,0,1),new V3(1,0,0));
// a rim is n copies of a few spokes: centre near the hub, centre at the edge, half widths there
const spokesOf=([n,list])=>{const out=[];for(let k=0;k<n;k++)for(const[c0,c1,w0,w1]of list){const s=new T.Shape();s.moveTo(.04,c0-w0);s.quadraticCurveTo(.13,(c0+c1)/2-(w0+w1)*.42,.25,c1-w1);s.lineTo(.25,c1+w1);s.quadraticCurveTo(.13,(c0+c1)/2+(w0+w1)*.42,.04,c0+w0);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.018,bevelThickness:.007,bevelSize:.003,bevelSegments:1,curveSegments:4});
const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.062+.028*Math.pow(p.getX(i)/.25,2));g.computeVertexNormals();g.applyMatrix4(basis);g.rotateX(k*Math.PI*2/n);out.push(g)}return out};
const hub=new T.CylinderGeometry(.05,.058,.05,24);hub.rotateZ(-Math.PI/2);hub.translate(.07,0,0);const nuts=[];for(let k=0;k<5;k++){const n=new T.CylinderGeometry(.0085,.0085,.02,6);n.rotateZ(-Math.PI/2);n.translate(.098,.037,0);n.rotateX((k+.5)*Math.PI*2/5);nuts.push(n)}const cap=new T.CylinderGeometry(.024,.026,.014,20);cap.rotateZ(-Math.PI/2);cap.translate(.1,0,0);
const lip=lathe([[.245,.085],[.252,.108],[.262,.118],[.269,.116],[.268,.108]]),barrel=lathe([[.262,-.115],[.25,-.1],[.24,-.05],[.238,.03],[.245,.085]]);
const disc=lathe([[.055,.012],[.1,.012],[.1,-.004],[.186,-.004],[.186,-.03],[.1,-.03]]),ringS=new T.Shape();ringS.absarc(0,0,.2,-.5,.5);ringS.absarc(0,0,.125,.5,-.5,true);const cal=new T.ExtrudeGeometry(ringS,{depth:.075,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:12});cal.translate(0,0,-.052);cal.applyMatrix4(basis);cal.rotateX(2.6);
const blur=new T.RingGeometry(.05,.245,48);blur.rotateY(Math.PI/2);blur.translate(.098,0,0);
return{ty,tyreM,rims:CARS.map(c=>join([...spokesOf(c.rim),hub,lip])),rimMs:CARS.map(c=>new T.MeshStandardMaterial({color:lin(c.rim[2]),metalness:.9,roughness:.26,side:T.DoubleSide})),dark:join([barrel,...nuts,cap]),disc,cal,blur,darkM:new T.MeshStandardMaterial({color:lin('#25272b'),metalness:.8,roughness:.4,side:T.DoubleSide}),discM:new T.MeshStandardMaterial({color:lin('#8b8d90'),metalness:.9,roughness:.38,side:T.DoubleSide}),calM:new T.MeshStandardMaterial({color:lin('#b3160f'),roughness:.4,metalness:.2})}})();
function makeWheels(o,blurM,over){return[[1,1],[-1,1],[1,0],[-1,0]].map(([s,f])=>{const st=new T.Group(),sp=new T.Group(),v=new T.Group(),fix=new T.Group();st.rotation.order='YXZ';if(s<0){v.rotation.y=Math.PI;fix.rotation.y=Math.PI}
for(const[g,m]of[[WH.ty,WH.tyreM],[WH.rims[0],WH.rimMs[0]],[WH.dark,WH.darkM],[WH.disc,WH.discM]]){const q=new T.Mesh(g,over||m);q.castShadow=!over&&g===WH.ty;if(g===WH.rims[0])q.name='rim';v.add(q)}if(!over){v.add(new T.Mesh(WH.blur,blurM));fix.add(new T.Mesh(WH.cal,WH.calM))}sp.add(v);st.add(sp,fix);o.add(st);return{st,sp,s,f}})}
function stance(ws,k,plain){const[x,R_,f,b]=CARS[k].st;ws.forEach(w=>{w.st.position.set(w.s*x,R_,w.f?f:b);w.st.scale.setScalar(R_/.385);const m=w.st.getObjectByName('rim');m.geometry=WH.rims[k];if(!plain)m.material=WH.rimMs[k]})}
let COLORS=[],ghost;
const ghostMat=new T.MeshBasicMaterial({color:lin('#7fd8ff'),transparent:true,opacity:.22,depthWrite:false});
const net={on:false,role:null,players:[],bots:true,list:null,fin:{},seq:0},PICK={};
let grid=[4,0,1,2,3,5];
if(!CARS[opt.car])opt.car=4;
function deal(){if(grid[0]!==opt.car||new Set(grid).size<6){const o=CARS.map((_,i)=>i).filter(i=>i!==opt.car);for(let i=o.length-1;i>0;i--){const j=R()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}grid=[opt.car,...o.slice(0,5)]}}
// who is on the grid: alone against the computer, or the people in the room (own car always first)
function paint(){if(!net.on&&inSeason()){field(seasonField());return}deal();const mine=[me_.num,me_.hue],me=net.players.find(p=>p.id===net.id);field(net.on&&me?net.list||[me,...net.players.filter(p=>p!==me)].map(p=>({...p,slot:net.players.indexOf(p)})):grid.map((t,k)=>({car:t,bot:1,slot:k?k-1:5,look:k?[CARS[t].no,-1]:mine})))}
function field(list){COLORS=list.map(q=>hueOf(q.car,q.look?q.look[1]:-1));cars.forEach((c,k)=>{const q=list[k];c.on=!!q;c.o.visible=c.on;c.nx=null;if(!q){tag(c,'');return}Object.assign(c,{id:q.id,bot:!!q.bot&&k>0,slot:q.slot,far:net.on&&k>0&&!(q.bot&&net.role==='host')});setBody(c,q.car,...(q.look||[CARS[q.car].no,-1]));tag(c,q.tag||(net.on&&k&&!q.bot?q.name:''))})}
// names float above other people's cars; layer 1 keeps them out of the mirror and the puddles
function tag(c,text){if((c.tagT||'')===text)return;c.tagT=text;if(c.tag){c.o.remove(c.tag);c.tag.material.map.dispose();c.tag.material.dispose();c.tag=null}if(!text)return;const v=document.createElement('canvas');v.width=512;v.height=96;const x=v.getContext('2d');x.font='700 62px "Barlow Condensed",sans-serif';const w=Math.min(500,x.measureText(text).width+44);x.fillStyle='#0b1c11';x.fillRect(256-w/2,4,w,88);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,51);
const t=new T.CanvasTexture(v);t.encoding=T.sRGBEncoding;c.tag=new T.Sprite(new T.SpriteMaterial({map:t,alphaTest:.5,fog:false,toneMapped:false}));c.tag.scale.set(3.2,.6,1);c.tag.position.y=2.25;c.tag.layers.set(1);c.o.add(c.tag)}
const SRCM=[];
function setBody(c,k,num=CARS[k].no,hue=-1){const tint=()=>c.paint.color.set(hue>=0?hueOf(k,hue):CARS[k].p||CARS[k].c).convertSRGBToLinear();if(c.type===k&&c.num===num){tint();return}c.num=num;if(c.body)repair(c);if(!SRCM[k]){SRC[k].updateMatrixWorld(true);SRC[k].traverse(m=>{if(m.isMesh&&!SRCM[k])SRCM[k]=m.matrixWorld.clone()})}c.paint.userData.u.uCar.value.copy(SRCM[k]);c.type=k;const q=CARS[k];if(c.body)c.o.remove(c.body);tint();c.body=signs(dress(SRC[k].clone(),c.paint),k,num);c.o.add(c.body);ownMats(c,k);partsOf(k);stance(c.wheels,k);
c.lights.children.forEach(s=>{const p=s.name==='tail'?q.tail:s.name==='head'?q.lamp:null;if(p)s.position.set(Math.sign(s.position.x)*p[0],p[1],p[2])})}
function setGhost(k){if(ghost.type===k)return;ghost.type=k;if(ghost.body)ghost.remove(ghost.body);ghost.body=SRC[k].clone();ghost.body.traverse(x=>{if(x.isMesh){x.material=ghostMat;x.castShadow=false}});ghost.add(ghost.body);stance(ghost.wheels,k,true)}
function load(){$('about').textContent=CARS[opt.car].d+'.';const nw=opt.time!==night||opt.wx!==wet||!skyDone;night=opt.time;wet=opt.wx;if(nw)sky();build(opt.track);mapInit();paint();rain.visible=!!wet;rainU.a.value=night?.16:.32;cars.forEach(c=>c.lights.visible=!!(night||wet));loadBest();place();
seen=slow=0;$('msg').textContent=best?`Bu pistteki en iyi turun ${fmt(best.t)}. Hayalet araban seni bekliyor.`:'Bu pistte henüz turun yok. İlk turun hayalet araban olacak.'}
const HUES=[['Kırmızı','#c0100a'],['Turuncu','#f26a1b'],['Sarı','#e8b400'],['Yeşil','#1f8a4c'],['Turkuaz','#22a7bd'],['Mavi','#1763c9'],['Mor','#5b21c9'],['Pembe','#d64a8b'],['Beyaz','#e9e9e4'],['Siyah','#1a1c20']],hueOf=(k,h)=>h>=0&&HUES[h]?HUES[h][1]:CARS[k].c,inkOn=c=>{const v=parseInt(c.slice(1),16);return(v>>16)*.3+(v>>8&255)*.59+(v&255)*.11>140?'#10241a':'#fff'};
const me_=Object.assign({name:store.get('ad','')||'',num:34,hue:-1},store.get('profil',{}));
const syncPick=key=>[...PICK[key].children].forEach((x,j)=>x.setAttribute('aria-pressed',j===opt[key]));
function choices(id,key,list){const bx=PICK[key]=$(id);list.forEach((v,i)=>{const b=document.createElement('button');b.innerHTML=v;b.onclick=()=>{opt[key]=i;b.blur();[...bx.children].forEach((x,j)=>x.setAttribute('aria-pressed',j===i));store.set('ayar',{...opt,...(quick||{})});modes();if(key==='steer')tiltAsk();if(cars.length&&!['steer','gas','scr','sens'].includes(key)){if(net.on)netPick(key);else load()}};b.setAttribute('aria-pressed',i===opt[key]);bx.append(b)})}
choices('cars','car',CARS.map(c=>`<canvas width="360" height="150" aria-hidden="true"></canvas>${c.n}<small>${Math.round(c.top*3.6)} km/sa</small>`));
// the real outline of each track, turned the same way as the map in the race; the red mark is the start line
function outline(t){const xs=t.pts.map(p=>p[0]),zs=t.pts.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs),k=Math.min(108/(b-a),68/(d-c)),f=p=>[60-(p[0]-(a+b)/2)*k,40-(p[1]-(c+d)/2)*k],q=t.pts.filter((_,i)=>i%3===0).map(p=>f(p).map(v=>v.toFixed(1)).join(' ')),s=f(t.pts[0]),e=f(t.pts[2]),l=Math.hypot(e[0]-s[0],e[1]-s[1])||1,nx=-(e[1]-s[1])/l*6,ny=(e[0]-s[0])/l*6;
return`<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M${q.join('L')}Z"/><path class="st" d="M${(s[0]-nx).toFixed(1)} ${(s[1]-ny).toFixed(1)}L${(s[0]+nx).toFixed(1)} ${(s[1]+ny).toFixed(1)}"/></svg>`}
choices('tracks','track',TRACKS.map(t=>`${outline(t)}${t.name}<small>${String(t.km).replace('.',',')} km, ${t.laps} tur</small>`));
choices('time','time',['Gündüz','Gece']);choices('wx','wx',['Açık','Yağmur']);choices('diff','diff',DIFF.map(d=>d.n));choices('steer','steer',['Kaydırarak','Düğmelerle','Eğerek']);choices('sens','sens',['Az','Orta','Çok']);choices('gas','gas',['Otomatik','Elle']);choices('scr','scr',['Yatay','Dikey']);
function modes(){root.classList.toggle('keysteer',opt.steer===1);root.classList.toggle('tilt',opt.steer===2);root.classList.toggle('autogas',opt.gas===0)}modes();
function place(){cars.forEach(c=>{if(!c.on){c.d=-1e9;c.done=0;return}const slot=c.slot,i=(N-8-slot*6)%N,off=slot%2?3:-3,p=P[i].clone().addScaledVector(side(i),off),t=tan(i);Object.assign(c,{x:p.x,z:p.z,h:Math.atan2(t.x,t.z),v:0,lat:0,yr:0,s:0,drift:false,i,d:i-N,off,done:0});c.ln=-1;c.bl=0;c.steer=0;c.hb=c.h;c.kx=c.kv=c.ka=c.kw=c.daze=0;draw(c,0,0)});ghost.visible=false}
function nearest(c){let b=c.i,bd=1e9;for(let k=-7;k<=7;k++){const j=(c.i+k+N)%N,d=(P[j].x-c.x)**2+(P[j].z-c.z)**2;if(d<bd){bd=d;b=j}}let m=b-c.i;if(m>N/2)m-=N;if(m<-N/2)m+=N;c.d+=m;c.i=b}
function sway(c,dt){const q=c.sw||(c.sw={p:0,pv:0,r:0,rv:0,y:0,v:0,h:0,a:0,w:0});if(dt<=0){Object.assign(q,{p:0,pv:0,r:0,rv:0,y:0,v:c.v,h:c.h,a:0,w:0})}else{
q.a+=(clamp((c.v-q.v)/dt,-45,25)-q.a)*Math.min(1,dt*14);q.w+=(clamp(wrap(c.h-q.h)/dt*c.v,-60,60)-q.w)*Math.min(1,dt*12);q.v=c.v;q.h=c.h;
const me=c===cars[0]&&state==='race',soft=me&&ground2.some(k=>k==='grass'||k==='gravel'),bump=me&&c.v>5?(kerb?.5:0)+(soft?.8:0):0;
const lean=CARS[c.type].roll||1,tp=clamp(-q.a*.00125,-.024,.045)*(1+(lean-1)*.6),tr=clamp(q.w*.00105+(me&&c.drift?c.lat*.0012:0),-.05,.05)*lean;
q.pv+=((tp-q.p)*95-q.pv*11+(R()-.5)*bump*3)*dt;q.p+=q.pv*dt;q.rv+=((tr-q.r)*85-q.rv*10+(R()-.5)*bump*4)*dt;q.r+=q.rv*dt;q.y=bump*(R()-.5)*.018}
{const b=c.body;b.rotation.set(clamp(q.p,-.04,.06),0,clamp(q.r,-.09,.09));b.position.y=q.y}}
function draw(c,dt,st){sway(c,dt);damageFx(c,dt);c.o.position.set(c.x,0,c.z);c.o.rotation.y=c.h;c.steer=(c.steer||0)+(st-(c.steer||0))*Math.min(1,dt*10);
const turn=Math.min(c.v*dt/.38,.22+c.v*.0012);c.disc.opacity=clamp((c.v-10)/60,0,.42)*(night?.25:1);
c.wheels.forEach(w=>{w.sp.rotation.x=(w.sp.rotation.x+turn)%(Math.PI*2);if(w.f)w.st.rotation.y=c.steer*.38})}
// headlight and tail glows, plus a pool of light on the road
function carLights(){const g=new T.Group(),m=(c,o)=>({map:glowTex,color:lin(c),opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
for(const x of[-.72,.72]){const a=new T.Sprite(new T.SpriteMaterial(m('#fff2d0',.8)));a.position.set(x,.62,2.45);a.scale.setScalar(1.1);a.name='head';const b=new T.Sprite(new T.SpriteMaterial(m('#ff2010',.9)));b.position.set(x,.78,-2.25);b.scale.setScalar(.9);b.name='tail';g.add(a,b)}
const p=new T.Mesh(new T.PlaneGeometry(7,20),new T.MeshBasicMaterial({...m('#8d8674',1),map:poolTex,polygonOffset:true,polygonOffsetFactor:-3}));p.rotation.x=-Math.PI/2;p.position.set(0,.035,11);p.name='pool';g.add(p);return g}
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,parse=b=>new Promise((ok,no)=>new T.GLTFLoader().parse(b,'',ok,no));
const lacquer=c=>scuffPaint(new T.MeshPhysicalMaterial({color:lin(c),metalness:.4,roughness:.38,clearcoat:1,clearcoatRoughness:.025,envMapIntensity:1.15}));
// textures were left out to keep the page small, so every part gets its look here
const LOOK={carbon:[0x17181a,.4,.32],Material_2:[0x101012,.1,.6],Mechanical:[0x15161a,.5,.55],Dashboard:[0x101010,0,.6],Mirror:[0x9aa0a6,1,.08]};
function dress(m,paintMat){m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;const n=x.material.name,l=LOOK[n];x.userData.nm=n;if(n.startsWith('Paint 1')||n==='sPaint'){x.material=paintMat;return}if(l){x.material.color.setHex(l[0]).convertSRGBToLinear();x.material.metalness=l[1];x.material.roughness=l[2];x.material.emissive.setHex(0)}
if(/^Interior|Panel/.test(n)){x.material.emissive.setHex(0);x.castShadow=false}
if(n==='Glass'||n==='sGlass'){Object.assign(x.material,{transparent:true,opacity:.78,roughness:.03,metalness:.1,envMapIntensity:1.5,depthWrite:false});x.material.color.setHex(0x05070a);x.castShadow=false;x.renderOrder=2}});return m}
// door name and number plate, laid on the bodywork by casting a ray at it
const SRC=[],SIGN=[];
const NUMS={};function numTex(n){if(NUMS[n])return NUMS[n];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#f4f4f0';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.fillStyle='#14171a';x.font='italic 700 86px "Barlow Condensed",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,61,69);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return NUMS[n]=new T.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,map:t,alphaTest:.5})}
function signs(g,k,num){const q=CARS[k];if(!SIGN[k]){const ray=new T.Raycaster(),hit=(o,d)=>{ray.set(new V3(...o),new V3(...d));const h=ray.intersectObject(SRC[k],true)[0];return h&&h.point};SRC[k].updateMatrixWorld(true);const z=(q.st[2]+q.st[3])/2+.12,xs=[-.3,0,.3].map(e=>{const h=hit([3,q.sy||.41,z+e],[-1,0,0]);return h?h.x:0}),b=[-.04,0,.04].map(e=>hit([0,q.plate[0]+e,-5],[0,0,1])).filter(Boolean).sort((u,w)=>u.z-w.z)[0];
const ny=(q.sy||.41)+.235,nh=[-.13,0,.13].map(e=>{const h=hit([3,ny+e*.6,z+e],[-1,0,0]);return h?h.x:0});
SIGN[k]={ny,nx:Math.max(...nh)+.008,x:Math.max(...xs)+.006,z,b:(b?b.z:-2.3)-.004,name:new T.MeshLambertMaterial({map:textTex(q.n,'#0000',k===0?'#15171a':'#f2f2f2',512,96),transparent:true,depthWrite:false}),plate:new T.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,map:textTex(q.plate[1],'#f0f0ec','#15171a',512,100)})}}
const s=SIGN[k];for(const e of[-1,1]){const m=new T.Mesh(new T.PlaneGeometry(.8,.15),s.name);m.name='sign';m.position.set(e*s.x,q.sy||.41,s.z);m.rotation.y=e*Math.PI/2;g.add(m);if(num!=null){const d=new T.Mesh(new T.PlaneGeometry(.29,.29),numTex(num));d.name='sign';d.position.set(e*s.nx,s.ny,s.z);d.rotation.y=e*Math.PI/2;g.add(d)}}const p=new T.Mesh(new T.PlaneGeometry(.42,.082),s.plate);p.name='sign';p.position.set(0,q.plate[0],s.b);p.rotation.y=Math.PI;g.add(p);return g}
// menu pictures: each real model photographed once in its own small, evenly lit studio
function portraits(){const W_=360,H_=150,sc=new T.Scene(),rtp=new T.WebGLRenderTarget(W_,H_,{samples:4}),c=new T.PerspectiveCamera(8.8,W_/H_,1,60),px=new Uint8Array(W_*H_*4),old=new T.Color();rtp.texture.encoding=T.sRGBEncoding;
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u),env=dataTex(64,i=>{const y=(i/64|0)/63;return[...(y<.47?mix([38,40,42],[70,72,74],y/.47):y<.53?[120,126,130]:mix([225,232,240],[120,160,215],(y-.53)/.47)),255].map(Math.round)});env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding;sc.environment=env;
sc.add(new T.HemisphereLight(0xffffff,0x55585c,.55));const l=new T.DirectionalLight(0xfff6e8,1.7);l.position.set(3,7,6);sc.add(l);
const a=ren.getClearAlpha(),sh=ren.shadowMap.enabled;ren.getClearColor(old);ren.setClearColor(0,0);ren.shadowMap.enabled=false;const tm=ren.toneMapping;ren.toneMapping=T.ACESFilmicToneMapping;
CARS.forEach((q,k)=>{const o=new T.Group(),p=lacquer(q.p||q.c);o.add(signs(dress(SRC[k].clone(),p),k));stance(makeWheels(o,new T.MeshBasicMaterial({visible:false})),k);sc.add(o);const mid=(q.lamp[2]+q.tail[2])/2;c.position.set(9.6,2.7,9.2+mid);c.fov=q.look?10:8.8;c.updateProjectionMatrix();c.lookAt(0,q.look||.58,mid);ren.setRenderTarget(rtp);ren.clear();ren.render(sc,c);ren.readRenderTargetPixels(rtp,0,0,W_,H_,px);ren.setRenderTarget(null);sc.remove(o);
const cv=$('cars').children[k].querySelector('canvas'),x=cv.getContext('2d'),im=x.createImageData(W_,H_);for(let y=0;y<H_;y++)for(let i=0;i<W_;i++){const s=((H_-1-y)*W_+i)*4,d=(y*W_+i)*4,al=px[s+3];for(let n=0;n<3;n++)im.data[d+n]=al?Math.min(255,px[s+n]*255/al):0;im.data[d+3]=al}x.putImageData(im,0,0)});
ren.setClearColor(old,a);ren.toneMapping=tm;ren.shadowMap.enabled=sh;rtp.dispose();env.dispose()}
const aoGeo=new T.PlaneGeometry(1,1),aoMat=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,map:dataTex(64,i=>{const x=Math.abs(i%64-31.5)/32,y=Math.abs((i/64|0)-31.5)/32,e=v=>1-clamp((v-.55)/.45,0,1),a=e(x)*e(y);return[0,0,0,Math.round(255*a*a*(3-2*a))]})});
const MODELS=__MODELS__;
Promise.all([document.fonts?Promise.race([document.fonts.load('italic 700 40px "Barlow Condensed"'),new Promise(q=>setTimeout(q,1500))]).catch(()=>0):0,...CARS.map(c=>parse(b64(MODELS[c.k])))]).then(([,...gs])=>{gs.forEach((g,i)=>SRC[i]=g.scene);
for(let k=0;k<6;k++){const o=new T.Group(),blurM=new T.MeshBasicMaterial({color:lin('#7c8086'),transparent:true,opacity:0,depthWrite:false}),wheels=makeWheels(o,blurM),lights=carLights();o.add(lights);scene.add(o);const ao=new T.Mesh(aoGeo,aoMat);ao.rotation.x=-Math.PI/2;ao.position.y=.03;ao.renderOrder=1;ao.scale.set(2.5,5.3,1);o.add(ao);cars.push({o,wheels,ao,disc:blurM,lights,paint:lacquer('#ffffff')})}
ghost=new T.Group();ghost.visible=false;ghost.wheels=makeWheels(ghost,null,ghostMat);setGhost(4);scene.add(ghost);try{portraits()}catch(e){console.error(e)}load();state='menu';badge();if(mode===1)seasonMenu()}).catch(e=>{console.error(e);$('msg').textContent='Araba modelleri yüklenemedi. Sayfayı yenile.'});

// ---------- best lap and ghost ----------
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0').replace('.',',')}`;
let raceBest=0,best=null,rec=[],lapNo=-1,lapAt=0,gp=0,delta=null,lastLap=0,newBest=false;
const bestKey=()=>`tur-${TRACKS[opt.track].name}-${wet?'yagmur':'kuru'}`;
function loadBest(){best=store.get(bestKey(),null);if(best&&(!best.s||best.n!==N))best=null}
// a sample every 0.1 s: x, z, heading, track index
function lapTick(me){const l=Math.floor(me.d/N);if(l>lapNo&&me.d>=0){if(lapNo>=0){lastLap=t0-lapAt;if(!raceBest||lastLap<raceBest)raceBest=lastLap;if(!best||lastLap<best.t){best={t:lastLap,car:opt.car,n:N,s:rec};newBest=true;store.set(bestKey(),best)}}lapNo=l;lapAt=t0;rec=[];gp=0;delta=null}
if(lapNo<0)return;const t=t0-lapAt;while(rec.length/4<=t*10)rec.push(+me.x.toFixed(1),+me.z.toFixed(1),+me.h.toFixed(2),((me.d%N)+N)%N|0);
if(!best){ghost.visible=false;return}const s=best.s,n=s.length/4,f=t*10,a=Math.floor(f);if(a+1<n){const u=f-a,j=a*4;ghost.visible=true;ghost.position.set(s[j]+(s[j+4]-s[j])*u,0,s[j+1]+(s[j+5]-s[j+1])*u);ghost.rotation.y=s[j+2]+wrap(s[j+6]-s[j+2])*u;setGhost(CARS[best.car]?best.car:4);
const near=ghost.position.distanceTo(cars[0].o.position);ghostMat.opacity=near<5?.07:.24}else ghost.visible=false;
const di=((me.d%N)+N)%N;while(gp<n-1&&s[gp*4+3]<di)gp++;if(t>2)delta=t-gp/10}

// ---------- start, finish, input ----------
function start(){if(state!=='menu')return;cars.forEach(repair);sweep();fixRails();fxHit=0;joltV.set(0,0,0);jolt.set(0,0,0);stuck=0;place();kerb=shake=flame=cut=0;pops=[];hadGas=false;ground2=['road','road'];state='race';t0=-3;gear=1;lapNo=-1;raceBest=0;delta=null;lastLap=0;newBest=false;rec=[];sa.fill(0);sg.attributes.color.needsUpdate=true;last=[null,null];pl.forEach(p=>p.life=0);for(const k in keys)keys[k]=0;steerAxis=0;root.classList.add('race');$('go').blur();audio();size();if(rot)t0=-5;tiltAsk();landscape();awake()}
// keep the phone's screen on while racing
let lock=null;function awake(){if(navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>{lock=l;if(state!=='race')l.release()}).catch(()=>{})}
// Android can turn the screen itself; elsewhere the turned stage does the job
function landscape(){if(!touch||opt.scr!==0||!screen.orientation||!screen.orientation.lock)return;try{const go=()=>screen.orientation.lock('landscape').catch(()=>{});if(document.fullscreenElement)go();else if(root.requestFullscreen)root.requestFullscreen({navigationUI:'hide'}).then(go).catch(()=>{})}catch(e){}}
function toMenu(msg){unpause();state='menu';if(lock){lock.release().catch(()=>{});lock=null}root.classList.remove('race');try{screen.orientation.unlock()}catch(e){}size();ghost.visible=false;for(const k in keys)keys[k]=0;if(msg)$('msg').textContent=msg}
const go=()=>online?hostGo():mode===1?seasonGo():start();$('go').onclick=go;
// ---------- pause: 0 running, 1 paused, 2 counting back in ----------
let paused=0,backIn=0;
function pause(){if(state!=='race'||paused===1)return;if(net.on){if(cars[0].done||net.over)return;net.menu=true;for(const k in keys)keys[k]=0;root.classList.add('paused');$('resume').focus({preventScroll:true});return}paused=1;for(const k in keys)keys[k]=0;root.classList.add('paused');$('count').textContent='';if(ac)ac.suspend();$('resume').focus({preventScroll:true})}
function resume(){if(net.menu){net.menu=false;root.classList.remove('paused');document.activeElement&&document.activeElement.blur();return}if(paused!==1)return;paused=2;backIn=2;root.classList.remove('paused');document.activeElement&&document.activeElement.blur()}
function unpause(){paused=0;root.classList.remove('paused');if(ac&&!document.hidden)ac.resume()}
$('quit').onclick=()=>{$('quit').blur();pause()};$('resume').onclick=resume;$('again').onclick=()=>{toMenu();start()};$('leave').onclick=()=>net.on?leave():inSeason()?(toMenu(),seasonMenu()):toMenu('Yarıştan çıktın. Hazır olunca yeniden başla.');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!net.on)pause()});if(!touch)addEventListener('blur',()=>{if(!net.on)pause()});
const map={ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'h',ShiftLeft:'h'};
function rescue(){const c=cars[0],t=tan(c.i);c.x=P[c.i].x;c.z=P[c.i].z;c.h=Math.atan2(t.x,t.z);c.v=c.lat=c.yr=c.s=c.daze=0;c.drift=false;last=[null,null];sway(c,0)}
addEventListener('keydown',e=>{if(!$('prof').hidden||!$('board').hidden){if(e.code==='Escape'&&!$('prof').hidden)$('pclose').click();return}
if(e.code==='Space'&&state==='menu'){e.preventDefault();if(!e.repeat){go();return}}
if(state!=='race')return;if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)paused===1||net.menu?resume():pause();return}if(paused===1||net.menu)return;if(map[e.code]){keys[map[e.code]]=1;e.preventDefault()}if(e.code==='KeyR'&&!paused)rescue()});
addEventListener('keyup',e=>{if(map[e.code])keys[map[e.code]]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;steerAxis=0});
// touch: the whole lower left is the steering area, the thumb can land anywhere in it
let steerAxis=0,sid=null,sx0=0;const zone=$('zone'),wheel=$('wheel'),knob=$('knob');
function steerTo(v){steerAxis=v;knob.style.transform=`translateX(${-v*(wheel.clientWidth/2-(opt.steer===2?14:38))}px)`;wheel.classList.toggle('l',v>0);wheel.classList.toggle('r',v<0)}
// tilt: the phone is the wheel. Only gravity is used, so it does not matter how far back it is held
let tiltDeg=null,tiltZero=0,tiltOn=false,noteT=0;
function note(t){$('note').textContent=t;clearTimeout(noteT);noteT=setTimeout(()=>$('note').textContent='',5000)}
function onTilt(e){if(e.beta===null||e.gamma===null)return;const b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180,x=-Math.cos(b)*Math.sin(c),y=Math.sin(b);
const a=((screen.orientation&&screen.orientation.angle!=null?screen.orientation.angle:window.orientation||0)+(rot?90:0)+360)%360,side=a===90?-y:a===180?-x:a===270?y:x,d=Math.asin(clamp(-side,-1,1))*180/Math.PI;tiltDeg=tiltDeg===null?d:tiltDeg+(d-tiltDeg)*.45}
function tiltFail(t){opt.steer=0;modes();[...$('steer').children].forEach((x,j)=>x.setAttribute('aria-pressed',j===0));if(state==='race')note(t);else $('msg').textContent=t}
// iPhones ask for permission, and only straight after a tap
function tiltAsk(){if(!touch||opt.steer!==2||tiltOn)return;const D=window.DeviceOrientationEvent,no='Telefon hareket sensörüne izin vermedi. Kaydırarak sürüyorsun.',on=t=>{tiltOn=true;addEventListener('deviceorientation',onTilt);setTimeout(()=>{if(tiltDeg===null){tiltOn=false;removeEventListener('deviceorientation',onTilt);if(opt.steer===2)tiltFail(t||'Hareket sensöründen veri gelmiyor. Kaydırarak sürüyorsun.')}},2500)};
if(!D)return tiltFail(no);if(D.requestPermission)D.requestPermission().then(q=>on(q==='granted'?'':no)).catch(()=>on(no));else on()}
function tiltSteer(){if(!touch||opt.steer!==2||tiltDeg===null)return;if(t0<=0)tiltZero=clamp(tiltDeg,-12,12);const d=tiltDeg-tiltZero,v=clamp((Math.abs(d)-1.5)/([32,24,17][opt.sens]-1.5),0,1);steerTo(-Math.sign(d)*Math.pow(v,1.2))}
const along=e=>rot?e.clientY:e.clientX; // position along the game's own left-right axis
function steerMove(e){if(e.pointerId!==sid)return;e.preventDefault();const x=along(e);if(opt.steer===1){const r=wheel.getBoundingClientRect();steerTo(x<(rot?r.top+r.height/2:r.left+r.width/2)?1:-1)}else{const d=clamp((x-sx0)/58,-1,1);if(Math.abs(x-sx0)>58)sx0=x-Math.sign(d)*58;steerTo(-Math.sign(d)*Math.pow(Math.abs(d),1.35))}}
zone.addEventListener('pointerdown',e=>{if(sid!==null||opt.steer===2)return;sid=e.pointerId;sx0=along(e);try{zone.setPointerCapture(sid)}catch(x){}steerMove(e)});zone.addEventListener('pointermove',steerMove);
for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,e=>{if(e.pointerId===sid){sid=null;steerTo(0)}});
document.querySelectorAll('#pedals button').forEach(b=>{const set=v=>{keys[b.dataset.k]=v;b.classList.toggle('on',!!v)};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}set(1)});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>set(0))});
document.addEventListener('touchmove',e=>{if(state==='race')e.preventDefault()},{passive:false});for(const n of['gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>e.preventDefault());

// ---------- sound ----------
let ac,eng,muted=false,gear=1,rpm=900;
function audio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
const out=ac.createGain(),lp=ac.createBiquadFilter(),sh=ac.createWaveShaper(),mix=ac.createGain();lp.type='lowpass';lp.Q.value=.8;sh.curve=Float32Array.from({length:512},(_,i)=>Math.tanh((i/256-1)*1.8));out.gain.value=0;mix.connect(sh);sh.connect(lp);lp.connect(out);out.connect(ac.destination);
const h=new Float32Array([0,1,.6,.38,.22,.13,.08,.04]),wave=ac.createPeriodicWave(new Float32Array(h.length),h);
// frequency multiples of the V12 firing rate; two banks slightly detuned
const osc=[[1,.34],[1.004,.3],[.5,.2],[.25,.12],[1.5,.1],[2.003,.08]].map(([m,v])=>{const o=ac.createOscillator(),g=ac.createGain();o.setPeriodicWave(wave);g.gain.value=v;o.connect(g);g.connect(mix);o.start();return{o,m,g}});
const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);buf.getChannelData(0).forEach((_,i,a)=>a[i]=R()*2-1);const ns=ac.createBufferSource();ns.buffer=buf;ns.loop=true;ns.start();
const band=(type,f,Qv,to)=>{const b=ac.createBiquadFilter(),g=ac.createGain();b.type=type;b.frequency.value=f;b.Q.value=Qv;g.gain.value=0;ns.connect(b);b.connect(g);g.connect(to);return{b,g}};
const sq=ac.createOscillator(),sqg=ac.createGain();sq.type='triangle';sq.frequency.value=620;sqg.gain.value=0;sq.connect(sqg);sqg.connect(ac.destination);sq.start();
// kerb: the ridges chop low thump and tyre noise at a rate set by speed
const kOut=ac.createGain(),kLp=ac.createBiquadFilter(),kOsc=ac.createOscillator(),kTone=ac.createGain(),kChop=ac.createGain(),kMod=ac.createGain();kOut.gain.value=0;kLp.type='lowpass';kLp.frequency.value=900;kOsc.type='sawtooth';kOsc.frequency.value=30;kTone.gain.value=.55;kChop.gain.value=.5;kMod.gain.value=.5;
kOsc.connect(kTone);kTone.connect(kLp);kOsc.connect(kMod);kMod.connect(kChop.gain);ns.connect(kChop);kChop.connect(kLp);kLp.connect(kOut);kOut.connect(ac.destination);kOsc.start();
const tb=ac.createOscillator(),tbg=ac.createGain();tb.type='sine';tbg.gain.value=0;tb.connect(tbg);tbg.connect(ac.destination);tb.start();
eng={tb,tbg,buf,grass:band('lowpass',300,.7,ac.destination),gravel:band('bandpass',1700,.8,ac.destination),kOut,kOsc,kLp,out,lp,osc,intake:band('bandpass',400,1.2,mix),skid:band('bandpass',950,3.5,ac.destination),rain:band('highpass',2500,.5,ac.destination),wind:band('lowpass',420,.4,ac.destination),sq,sqg}}
function mute(){muted=!muted;$('snd').textContent=muted?'Ses kapalı':'Ses açık';$('snd').blur()}$('snd').onclick=mute;addEventListener('keydown',e=>{if(e.code==='KeyM')mute()});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():paused||ac.resume()});
const G=[0,60,105,155,205,260,345];
let cut=0,hadGas=false,popWait=0,pops=[],flame=0,fl=null;
// a burst is a list of delays; each one is a bang and a flash from the exhausts
function burst(n){if(popWait>0)return;popWait=.7;let t=.03;pops=Array.from({length:n},()=>t+=.045+R()*.09)}
function bang(){flame=.075;if(!eng||muted)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),o=ac.createOscillator(),ov=ac.createGain(),k=.6+R()*.4;s.buffer=eng.buf;f.type='bandpass';f.frequency.value=500+R()*900;f.Q.value=.7;v.gain.setValueAtTime(.62*k,t);v.gain.exponentialRampToValueAtTime(.001,t+.075);s.connect(f);f.connect(v);v.connect(ac.destination);s.start(t,R()*1.5,.1);
o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(55,t+.07);ov.gain.setValueAtTime(.34*k,t);ov.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(ov);ov.connect(ac.destination);o.start(t);o.stop(t+.1)}
// turbo cars sigh when the throttle shuts
function whoosh(a){if(!a||!eng||muted)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=eng.buf;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(3800,t);f.frequency.exponentialRampToValueAtTime(1300,t+.28);v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(.12*a,t+.03);v.gain.exponentialRampToValueAtTime(.001,t+.32);s.connect(f);f.connect(v);v.connect(ac.destination);s.start(t,R()*1.4,.35)}
function flames(me,dt){if(!fl){const sp=(c,o)=>new T.Sprite(new T.SpriteMaterial({map:glowTex,color:lin(c),opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));fl=new T.Group();for(const s of[-1,1]){const g=new T.Group();g.userData.s=s;[['#ff7a1a',1],['#ffd27a',1],['#6fa8ff',.9]].forEach(([c,o],i)=>{const q=sp(c,o);q.position.z=[-.2,-.1,-.02][i];q.userData.k=[.62,.36,.24][i];g.add(q)});fl.add(g)}me.o.add(fl)}
popWait-=dt;pops=pops.map(t=>t-dt).filter(t=>{if(t>0)return true;if(state==='race')bang();return false});flame-=dt;fl.visible=flame>0&&state==='race';if(fl.visible){const e=CARS[opt.car].exh;fl.children.forEach(g=>{g.position.set(g.userData.s*e[0],e[1],e[2]);g.children.forEach(q=>q.scale.setScalar(q.userData.k*(.75+R()*.6)))})}}
function engine(me,dt,gasOn,slip){const kmh=me.v*3.6,race=state==='race',was=gear;
if(kmh>G[gear]&&gear<6)gear++;else if(gear>1&&kmh<G[gear-1]-12)gear--;
if(race&&t0>0){if(gear>was){cut=.13;if(rpm>7200&&R()<.55)burst(1)}else if(gear<was)rpm=Math.min(9000,rpm+1300);if(hadGas&&!gasOn&&rpm>5200){burst(2+(R()*4|0));whoosh(CARS[opt.car].snd[3])}}hadGas=gasOn;cut-=dt;
let want=gear===1?1000+kmh/G[1]*7500:kmh/G[gear]*8500;if(race&&t0<0)want=gasOn?6000:1000;want=clamp(want+slip*900,1000,9000);rpm+=(want-rpm)*Math.min(1,dt*12);
if(eng){const t=ac.currentTime,SN=CARS[opt.car].snd,f=rpm/SN[0],x=rpm/9000,on=muted||!race?0:1,g=(n,v,k=.08)=>n.gain.setTargetAtTime(on*v,t,k);eng.osc.forEach(o=>o.o.frequency.setTargetAtTime(f*o.m,t,.025));eng.osc[5].g.gain.setTargetAtTime((.02+x*x*.1)*SN[2],t,.05);SN[1].forEach((v,i)=>eng.osc[i].g.gain.setTargetAtTime(v,t,.05));eng.tb.frequency.setTargetAtTime(1500+rpm*.42,t,.12);g(eng.tbg,gasOn?SN[3]*.014*clamp((rpm-3000)/4500,0,1):0,.12);
eng.lp.frequency.setTargetAtTime(300+rpm*(gasOn?.28:.15),t,.05);eng.intake.b.frequency.setTargetAtTime(f*3,t,.05);eng.intake.g.gain.setTargetAtTime(gasOn?.04+x*.12:.02,t,.05);g(eng.out,(gasOn?.17:.09)*(cut>0?.18:1),cut>0?.012:.04);
const gz=me.v>2&&race&&t0>0?clamp(me.v/32,.15,1):0,cnt=k=>ground2.filter(q=>q===k).length/2;g(eng.grass.g,cnt('grass')*gz*.5,.05);eng.grass.b.frequency.setTargetAtTime(180+me.v*7,t,.05);g(eng.gravel.g,cnt('gravel')*gz*(.22+R()*.3),.02);eng.gravel.b.frequency.setTargetAtTime(1300+R()*1100,t,.02);
const kv=Math.min(1,me.v/45);g(eng.kOut,race&&t0>0&&kerb?.14+kv*.2:0,.018);eng.kOsc.frequency.setTargetAtTime(clamp(me.v/.75,8,110),t,.03);eng.kLp.frequency.setTargetAtTime(450+kv*900,t,.05);
g(eng.skid.g,slip*(wet?.12:.3),.05);g(eng.sqg,wet?0:slip*.022,.05);eng.sq.frequency.setTargetAtTime(560+slip*160+R()*50,t,.04);g(eng.rain.g,wet?.035:0,.3);g(eng.wind.g,Math.min(.12,me.v*me.v*.000018),.2)}}

// ---------- map and gauges ----------
const mc=$('map').getContext('2d'),dc=$('dash').getContext('2d'),om=document.createElement('canvas');om.width=om.height=360;let mx,mz;
function mapInit(){const xs=P.map(p=>p.x),zs=P.map(p=>p.z),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs),k=320/Math.max(b-a,d-c);
mx=x=>180-(x-(a+b)/2)*k;mz=z=>180-(z-(c+d)/2)*k;const g=om.getContext('2d');g.clearRect(0,0,360,360);g.beginPath();P.forEach((p,i)=>g[i?'lineTo':'moveTo'](mx(p.x),mz(p.z)));g.closePath();g.strokeStyle='#ddd';g.lineWidth=7;g.lineJoin='round';g.stroke();g.fillStyle='#e4251b';g.fillRect(mx(P[0].x)-4,mz(P[0].z)-12,8,24)}
function minimap(){mc.clearRect(0,0,360,360);mc.drawImage(om,0,0);const dot=(x,z,r,c)=>{mc.beginPath();mc.arc(mx(x),mz(z),r,0,7);mc.fillStyle=c;mc.fill()};if(ghost.visible)dot(ghost.position.x,ghost.position.z,8,'#7fd8ff');
for(let i=cars.length-1;i>=0;i--){if(!cars[i].on)continue;dot(cars[i].x,cars[i].z,i?9:12,COLORS[i]);if(!i){mc.lineWidth=4;mc.strokeStyle='#fff';mc.stroke()}}}
function dial(x,val,max,n,label,red){const y=170,r=150,a=v=>Math.PI*(.75+1.5*v/max);dc.beginPath();dc.arc(x,y,r+12,0,7);dc.fillStyle='#000b';dc.fill();
if(red){dc.beginPath();dc.arc(x,y,r-6,a(red),a(max));dc.strokeStyle='#e4251b';dc.lineWidth=14;dc.stroke()}
dc.fillStyle=dc.strokeStyle='#fff';dc.textAlign='center';dc.textBaseline='middle';dc.font='600 26px "Barlow Condensed",sans-serif';
for(let i=0;i<=n;i++){const v=max*i/n,c=Math.cos(a(v)),s=Math.sin(a(v));dc.lineWidth=4;dc.beginPath();dc.moveTo(x+c*r,y+s*r);dc.lineTo(x+c*(r-16),y+s*(r-16));dc.stroke();dc.fillText(Math.round(v),x+c*(r-40),y+s*(r-40))}
dc.fillText(label,x,y+112);const w=a(Math.min(val,max));dc.strokeStyle='#ff5a2a';dc.lineWidth=8;dc.beginPath();dc.moveTo(x,y);dc.lineTo(x+Math.cos(w)*(r-24),y+Math.sin(w)*(r-24));dc.stroke()}
function dash(me){dc.clearRect(0,0,720,340);dial(180,rpm/1000,9,9,'x1000 d/dk',8.2);dial(540,Math.abs(me.v)*3.6,360,9,'km/sa');dc.font='italic 700 56px "Barlow Condensed",sans-serif';dc.fillStyle='#fff';dc.fillText(gear,180,232);dc.fillText(Math.round(Math.abs(me.v)*3.6),540,232)}

// ---------- mirror: frame and image are drawn together in WebGL, so they cannot drift apart ----------
const rt=new T.WebGLRenderTarget(512,150,{type:HT});if(!HDR)rt.texture.encoding=T.sRGBEncoding;
const back=new T.PerspectiveCamera(32,3.4,.5,500),hud=new T.Scene(),ortho=new T.OrthographicCamera(0,1,1,0,-1,1);
const frameM=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x050505,fog:false,depthTest:false})),glassM=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:rt.texture,fog:false,depthTest:false,toneMapped:true}));frameM.renderOrder=0;glassM.renderOrder=1;hud.add(frameM,glassM);
function rounded(w,h,r){const s=new T.Shape();s.moveTo(r,0);s.lineTo(w-r,0);s.quadraticCurveTo(w,0,w,r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(r,h);s.quadraticCurveTo(0,h,0,h-r);s.lineTo(0,r);s.quadraticCurveTo(0,0,r,0);const g=new T.ShapeGeometry(s),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,1-p.getX(i)/w,p.getY(i)/h);return g} // u is flipped: a mirror image
function mirrorLayout(){const m=$('mir'),r={width:m.offsetWidth,height:m.offsetHeight};if(!r.width)return;const x=(W-r.width)/2,y=H-m.offsetTop-r.height,b=4;ortho.right=W;ortho.top=H;ortho.updateProjectionMatrix();
frameM.geometry.dispose();glassM.geometry.dispose();frameM.geometry=rounded(r.width,r.height,14);frameM.position.set(x,y,0);glassM.geometry=rounded(r.width-2*b,r.height-2*b,10);glassM.position.set(x+b,y+b,0)}
let frame=0;
function mirror(){if(state!=='race')return;const me=cars[0];if(frame%2===0){const f=new V3(Math.sin(me.h),0,Math.cos(me.h));back.position.copy(me.o.position).setY(1.5);back.lookAt(back.position.clone().addScaledVector(f,-10).setY(1.1));
me.o.visible=false;const rv=rain.visible,u=refU.uRef.value,sh=ren.shadowMap.autoUpdate;rain.visible=false;refU.uRef.value=0;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(rt);ren.render(scene,back);ren.setRenderTarget(null);me.o.visible=true;rain.visible=rv;refU.uRef.value=u;ren.shadowMap.autoUpdate=sh}
ren.autoClear=false;const tm=ren.toneMapping;ren.toneMapping=post()?T.ACESFilmicToneMapping:T.NoToneMapping;ren.render(hud,ortho);ren.toneMapping=tm;ren.autoClear=true}
function reflect(){const on=wet&&Q[q].refl;refU.uRef.value=on?1:0;if(!on)return;cam.updateMatrixWorld();const d=new V3();cam.getWorldDirection(d);refCam.position.copy(cam.position);refCam.position.y*=-1;refCam.up.set(0,-1,0);refCam.lookAt(refCam.position.x+d.x,refCam.position.y-d.y,refCam.position.z+d.z);
refCam.fov=cam.fov;refCam.aspect=cam.aspect;refCam.near=cam.near;refCam.far=Q[q].far;refCam.view=cam.view&&{...cam.view};refCam.updateProjectionMatrix();refCam.updateMatrixWorld();
refU.uRefM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(refCam.projectionMatrix).multiply(refCam.matrixWorldInverse);
const hide=[...flat,skid,puff,rain,shard,...cars.map(c=>c.ao),...cars.map(c=>c.lights.getObjectByName('pool'))],v=hide.map(o=>o.visible),sh=ren.shadowMap.autoUpdate;hide.forEach(o=>o.visible=false);ren.shadowMap.autoUpdate=false;ren.setRenderTarget(refRT);ren.render(scene,refCam);ren.setRenderTarget(null);hide.forEach((o,i)=>o.visible=v[i]);ren.shadowMap.autoUpdate=sh}

// ---------- simulation ----------
const camPos=new V3(0,5,-40);let camH=0,slip=0;const carWas=new V3();
// what a tyre stands on, and what that does to the car
const SURF={road:{grip:1,drag:0,free:99},tar:{grip:.93,drag:.1,free:14},grass:{grip:.62,drag:.32,free:14},gravel:{grip:.5,drag:1,free:9}};let ground2=['road','road'],shake=0,wallT=0;
function surfAt(x,z,i){const s=side(i),o=(x-P[i].x)*s.x+(z-P[i].z)*s.z,a=Math.abs(o);if(a<HW+(kerbAt[i]?1.1:.1))return'road';const t=runAt[o>0?1:0][i];return t==='gravel'&&a<HW+2.3?'grass':t}
function dirt(me,dt,w,rx,rz,vx,vz){const g=ground2[w];if(me.v<4||(g!=='grass'&&g!=='gravel'))return;const f=clamp(me.v/30,.2,1),slide=1+slip*1.5;
if(g==='gravel'){if(R()<dt*46*f*slide)emit(rx,.2,rz,vx*.3+R()*2-1,.8+R()*1.6,vz*.3+R()*2-1,wet?.5:1.2+R()*.9,.7,wet?1.8:4.6,wet?.3:.42,[1.02,.9,.7]);if(R()<dt*60*f)emit(rx,.1,rz,vx*.55+R()*3-1.5,2+R()*2.6,vz*.55+R()*3-1.5,.55,.16,.12,1,[.62,.55,.44],9)}
else{if(!wet&&R()<dt*16*f*slide)emit(rx,.15,rz,vx*.3+R()-.5,.5+R()*.8,vz*.3+R()-.5,.8+R()*.5,.5,2.6,.2,[.8,.72,.52]);if(R()<dt*46*f*slide)emit(rx,.1,rz,vx*.5+R()*3-1.5,2+R()*2.4,vz*.5+R()*3-1.5,.55,.2,.14,1,R()<.5?[.24,.34,.12]:[.3,.22,.13],9)}}
function player(me,dt,gasOn){ground2=[.85,-.85].map(a=>surfAt(me.x+Math.cos(me.h)*a,me.z-Math.sin(me.h)*a,me.i));const c=CARS[opt.car],off=c.off||0,mix=k=>(SURF[ground2[0]][k]+SURF[ground2[1]][k])/2,rawG=mix('grip')*(wet&&ground2.some(q=>q==='grass')?.8:1),sg=rawG+(1-rawG)*off,gr=(wet?.86:1)*sg,inp=clamp((keys.l?1:0)-(keys.r?1:0)+steerAxis,-1,1),hb=!!keys.h;
const rate=(Math.abs(inp)<Math.abs(me.s)||inp*me.s<0?(touch?11:8):touch&&opt.steer!==1?9:4.2)*dt;me.s+=clamp(inp-me.s,-rate,rate);
const want=me.s*Math.min(me.v/12,1)*c.g*gr/(1+me.v/45)*(hb?1.5:me.drift?c.dy:1);me.daze=Math.max(0,(me.daze||0)-dt);const dz_=clamp(me.daze*1.6,0,1);me.yr+=(want*(1-dz_*.75)-me.yr)*Math.min(1,dt*((me.drift?5:11)*(1-dz_)+1.7*dz_));
// the car turns, its momentum keeps going; tyres pull the two back together
const vx=Math.sin(me.h)*me.v+Math.cos(me.h)*me.lat,vz=Math.cos(me.h)*me.v-Math.sin(me.h)*me.lat;me.h+=me.yr*dt;const s=Math.sin(me.h),k=Math.cos(me.h);me.v=vx*s+vz*k;me.lat=vx*k-vz*s;
if((hb&&me.v>9&&Math.abs(me.s)>.15)||Math.abs(me.lat)>c.th)me.drift=true;if(Math.abs(me.lat)<1.4&&!hb)me.drift=false;
const grip=(hb?1.1:me.drift?c.dg:10)*(1-dz_*.6)*(wet?.72:1)*sg*sg,l1=me.lat*Math.exp(-grip*dt),sp=Math.sqrt(me.v*me.v+me.lat*me.lat-l1*l1);if(me.v>0)me.v+=(sp-me.v)*.8*(1-dz_*.7);me.lat=l1;if(me.v<0)me.v=Math.min(0,me.v+9*dt);
me.v+=((gasOn?c.acc*gr*(1-(me.v/c.top)**2)*(hb?.35:1):-me.v*.08-.6)-(keys.b?c.brk*gr:0)-(hb?7:0)-ground2.reduce((q,k)=>q+Math.max(0,me.v-SURF[k].free)*SURF[k].drag/2,0)*(1-off))*dt;me.v=clamp(me.v,-7,c.top);
me.x+=(Math.sin(me.h)*me.v+Math.cos(me.h)*me.lat)*dt;me.z+=(Math.cos(me.h)*me.v-Math.sin(me.h)*me.lat)*dt;nearest(me);
const p=P[me.i],dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz);const sd=side(me.i),lm=(dx*sd.x+dz*sd.z>0?limL:limR)[me.i]-1.15;wallT-=dt;if(d>lm){const hit=((Math.sin(me.h)*me.v+Math.cos(me.h)*me.lat)*dx+(Math.cos(me.h)*me.v-Math.sin(me.h)*me.lat)*dz)/d;const ox=dx/d,oz=dz/d;if(hit>2&&wallT<=0)barrier(me,ox,oz,hit);else if(hit>0){const vx=(Math.sin(me.h)*me.v+Math.cos(me.h)*me.lat)-ox*hit,vz=(Math.cos(me.h)*me.v-Math.sin(me.h)*me.lat)-oz*hit;me.v=vx*Math.sin(me.h)+vz*Math.cos(me.h);me.lat=vx*Math.cos(me.h)-vz*Math.sin(me.h);
// leaning on the rail scrapes along it and slowly lines the car up
const t=tan(me.i),w=wrap(Math.atan2(t.x,t.z)-me.h);if(Math.abs(w)<1.5)me.h+=w*Math.min(1,dt*2.2);if(me.v>10)for(let n=dt*(60+me.v*3);n>R();n--){const e=(R()-.5)*3.6;zap(me.x+ox*1.05+Math.sin(me.h)*e,.35+R()*.45,me.z+oz*1.05+Math.cos(me.h)*e,vx*(.4+R()*.4)-ox*R()*3+(R()-.5)*2,.4+R()*2.6,vz*(.4+R()*.4)-oz*R()*3+(R()-.5)*2,.15+R()*.45)}}wallT=.25;me.x=p.x+dx/d*lm;me.z=p.z+dz/d*lm;me.v*=1-.7*dt}
{const s2=side(me.i),lo=Math.abs((me.x-P[me.i].x)*s2.x+(me.z-P[me.i].z)*s2.z);kerb=kerbAt[me.i]&&me.v>2&&[-.85,.85].some(w=>lo+w>HW-.1&&lo+w<HW+1.1)?1:0}
slip=me.v>4?clamp(me.drift?Math.abs(me.lat)/9:keys.b&&me.v>14?.35:0,0,1):0;
for(let w=0;w<2;w++){const a=w?-.85:.85,rx=me.x-s*1.35+k*a,rz=me.z-k*1.35-s*a;const soft=ground2[w]==='grass'||ground2[w]==='gravel';mark(w,rx,rz,me.h,soft?.38:wet?0:slip>.12?.25+slip*.5:0);dirt(me,dt,w,rx,rz,vx,vz);if(soft&&me.v>4){me.mud=Math.min(1,(me.mud||0)+dt*.05*clamp(me.v/25,.3,1)*(wet?2.2:1));me.paint.userData.u.uDirt.value=me.mud}if(!wet&&!soft&&me.drift&&slip>.25&&R()<dt*55*slip)emit(rx,.25,rz,vx*.25+R()-.5,.9+R(),vz*.25+R()-.5,1.1+R()*.7,.7,4.2,.34)}return me.s}
function spray(c,dt){if(!wet||c.v<14)return;const s=Math.sin(c.h),k=Math.cos(c.h),far=(c.x-cam.position.x)**2+(c.z-cam.position.z)**2;if(far>14000)return;for(let w=0;w<2;w++)if(R()<dt*c.v*.75){const a=w?-.9:.9;emit(c.x-s*1.9+k*a,.2,c.z-k*1.9-s*a,s*c.v*.45+R()*2-1,1.2+R()*2.2,k*c.v*.45+R()*2-1,.45+R()*.4,.3,1.9,.13)}}
__CRASH__
function rivals(dt){const D=DIFF[opt.diff],W_=wet?.93:1;cars.slice(1).forEach((c,k)=>{if(!c.on)return;if(c.far){remote(c,dt);return}const a=tan(c.i),b=tan(c.i+6),turn=Math.max(a.angleTo(b),b.angleTo(tan(c.i+15))),max=Math.max(STREET?12:17,([74,72.5,71,69.5,68][k]*D.v-turn*42*D.b)*W_*seasonPush());c.v+=clamp(max-c.v,-30*dt,(D.a-k*.5)*(1-c.v/110)*dt);
c.d+=c.v*dt/STEP;const f=((c.d%N)+N)%N,i=f|0,j=(i+1)%N,u=f-i,s=side(i),go=clamp((t0-2)/6,0,1),lane=c.lane=clamp(c.off*(1-go)+((racing[i]+(racing[j]-racing[i])*u)*.9+(k%3-1)*1.1+Math.sin(c.d*.012+k*2)*.6)*go,-HW+1.4,HW-1.4);c.i=i;if(c.kx||c.kv||c.ka||c.kw)knocked(c,dt,i,lane);const at=lane+(c.kx||0);c.x=P[i].x+(P[j].x-P[i].x)*u+s.x*at;c.z=P[i].z+(P[j].z-P[i].z)*u+s.z*at;const t=tan(i),t2=tan(i+1);c.hb=Math.atan2(t.x+(t2.x-t.x)*u,t.z+(t2.z-t.z)*u);c.h=c.hb+(c.ka||0);c.lat=c.kv||0;c.yr=c.kw||0;draw(c,dt,0);spray(c,dt)})}
function step(dt){const me=cars[0];if(!me)return;let st=0;if(state==='race')tiltSteer();if(net.on&&(me.done||net.menu)){for(const k in keys)keys[k]=0;steerAxis=0;if(me.done)keys.b=me.v>.5?1:0}const gasOn=state==='race'&&!(net.on&&(me.done||net.menu||net.over))&&!!(keys.g||(touch&&opt.gas===0&&!keys.b));
if(state==='race'){if(net.on)t0=(performance.now()-net.startAt)/1000;else t0+=dt;if(t0>0){st=player(me,dt,gasOn);rivals(dt);spray(me,dt);
for(const c of cars)if(c.on&&c.bot){const l=Math.floor(c.d/N);if(l>c.ln){if(c.ln>=0){const q=t0-c.lt;if(!c.bl||q<c.bl)c.bl=q}c.ln=l;c.lt=t0}}crashes(dt);unstick(me,dt,gasOn);
lapTick(me);if(net.on)ghost.visible=false;for(const c of cars)if(c.on&&!c.done&&c.d>=LAPS*N)c.done=t0;
if(me.done&&net.on)netFinish(me);else if(me.done&&inSeason())seasonFinish(me);else if(me.done){const pos=1+cars.filter(c=>c!==me&&c.done).length;tally(pos,LAPS);const nb=newBest;toMenu(`Yarışı ${pos}. bitirdin, süren ${fmt(me.done)}. ${nb?'Yeni en iyi turun: ':'En iyi turun: '}${fmt(best.t)}.`)}}}
particles(dt);draw(me,dt,st);
me.lights.children.forEach(o=>{if(o.name==='tail')o.material.opacity=keys.b||keys.h?1:.55});
const dir=me.v>3?Math.atan2(me.lat,me.v):0;camH=me.h+(camH=wrap(camH-me.h)+(dir*.55-wrap(camH-me.h))*Math.min(1,dt*6));
const f=new V3(Math.sin(camH),0,Math.cos(camH)),want=me.o.position.clone();
if(state==='menu'){const a=performance.now()/4000;want.x+=Math.sin(a)*7;want.y=2;want.z+=Math.cos(a)*7}else{const pull=Math.pow(clamp(me.v/92,0,1),1.5);want.addScaledVector(f,-((W<H?8.3:touch?6.9:7.3)+pull*(touch?.35:.9)));want.y=touch?2.6:2.75}
// the camera rides along with the car, so only turning is smoothed and speed cannot leave it behind
const mv=me.o.position.clone().sub(carWas);carWas.copy(me.o.position);if(state==='race'&&mv.length()<20)camPos.add(mv);
if(camPos.distanceTo(want)>60)camPos.copy(want);camPos.lerp(want,1-Math.exp(-(state==='menu'?4:9)*dt));cam.position.copy(camPos);cam.lookAt(state==='menu'?me.o.position.clone().setY(.7):me.o.position.clone().addScaledVector(f,6).setY(H<=460?.1:.8));
// speed widens the view; kerbs, rough ground and knocks shake it
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,race=state==='race',fov=(W<H?78:62)+(race?(touch?4:8)*Math.pow(clamp(me.v/92,0,1),1.7):0);if(Math.abs(cam.fov-fov)>.02){cam.fov+=(fov-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}
shake=race?Math.max(0,shake-dt*1.9):0;fxHit=race?Math.max(0,fxHit-dt*2.4):0;joltV.addScaledVector(jolt,-190*dt).multiplyScalar(Math.exp(-13*dt));jolt.addScaledVector(joltV,dt);if(race&&!calm)cam.position.add(jolt);finU.hit.value=calm?0:fxHit*fxHit;finU.speed.value=race&&t0>0&&!calm?Math.pow(clamp((me.v-22)/70,0,1),1.4):0;if(race&&t0>0&&!calm){const sp=clamp(me.v/45,0,1),rough=ground2.reduce((q,k)=>q+(k==='gravel'?.5:k==='grass'?.32:0),0),m=shake*shake*.5+(kerb*.034+rough*.045)*sp+Math.pow(clamp(me.v/92,0,1),4)*(touch?.003:.007);cam.position.x+=(R()-.5)*m;cam.position.y+=(R()-.5)*m;cam.position.z+=(R()-.5)*m;cam.rotateZ((R()-.5)*m*.12)}
flames(me,dt);
// menu: keep the car clear of the option panel
if(state==='menu'){if(W>700)cam.setViewOffset(W,H,-Math.min(230,W*.2),0,W,H);else cam.setViewOffset(W,H,0,H*.3,W,H)}else if(cam.view&&cam.view.enabled)cam.clearViewOffset();
const fh=new V3(Math.sin(me.h),0,Math.cos(me.h));beam.position.copy(me.o.position).addScaledVector(fh,1.5).setY(1.3);beam.target.position.copy(me.o.position).addScaledVector(fh,24).setY(0);
sun.target.position.copy(me.o.position);sun.position.copy(me.o.position).add(new V3(30,45,-20));
stars.position.copy(cam.position);stars.material.size=1.7*ren.getPixelRatio();rainU.c.value.copy(cam.position);rainU.t.value=performance.now()/1000%1000;rainU.vel.value.copy(fh).multiplyScalar(state==='race'?-me.v:0);puff.material.uniforms.h.value=H*ren.getPixelRatio()*.9;spark.material.uniforms.asp.value=W/H;spark.material.uniforms.px.value=1.1/H;dome.position.set(cam.position.x,0,cam.position.z);glassM.material.toneMapped=true;
engine(me,dt,gasOn,state==='race'&&t0>0?slip:0);if(state==='race'){hudText(me);minimap();dash(me)}}
function hudText(me){$('turn').classList.toggle('on',rot&&t0<0);$('count').textContent=t0<0?Math.ceil(-t0):t0<.8?'Başla':'';const pos=1+cars.filter(c=>c.on&&c!==me&&(c.done&&me.done?c.done<me.done:c.d>me.d)).length,name=(TURNS.filter(x=>x[0]<=me.i/N+.008).pop()||[0,''])[1];
$('info').innerHTML=`<b>${pos}/${cars.filter(c=>c.on).length}</b> sıra<br>Tur ${clamp(Math.floor(me.d/N)+1,1,LAPS)}/${LAPS}, ${(Math.max(0,me.d)*STEP/1000).toFixed(1).replace('.',',')} km<br>${fmt(Math.max(0,lapNo<0?t0:t0-lapAt))}${delta!==null?` <span class="${delta>0?'up':'dn'}">${delta>0?'+':'−'}${Math.abs(delta).toFixed(1).replace('.',',')}</span>`:''}${best?`<br>En iyi ${fmt(best.t)}`:''}${name?`<br>${name}`:''}`}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));size();
__NET__
ren.setAnimationLoop(t=>{const ms=t-clock,dt=Math.min(ms/1000,.05)||0;clock=t;frame++;if(paused===2){backIn-=dt;$('count').textContent=backIn>0?Math.ceil(backIn):'';if(backIn<=0)unpause()}if(!paused){adapt(ms);if(net.on&&state==='race'){let l=Math.min(ms/1000,.4);while(l>.0005&&state==='race'){step(Math.min(l,.05));l-=.05}netTick(ms/1000)}else step(dt)}ren.toneMapping=post()&&frameRT?T.NoToneMapping:T.ACESFilmicToneMapping;if(cars.length&&P)reflect();present();if(cars.length)mirror()});
