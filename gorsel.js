// ---------- picture: high range frame, bloom, speed blur, film curve ----------
// some phones announce this format and then refuse it, so it is tried once on a tiny picture
const HDR=(()=>{if(!ren.capabilities.isWebGL2||!(ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float')))return false;const t=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:4});let ok=false;try{ren.setRenderTarget(t);const gl=ren.getContext();ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE}catch(e){}ren.setRenderTarget(null);t.dispose();return ok})(),HT=HDR?T.HalfFloatType:T.UnsignedByteType;
const post=()=>HDR&&Q[q].post,QUAD=new T.PlaneGeometry(2,2),qCam=new T.OrthographicCamera(-1,1,1,-1,0,1),qScene=new T.Scene(),qMesh=new T.Mesh(QUAD);qMesh.frustumCulled=false;qScene.add(qMesh);
const VQ='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',NOISE='float h2(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return s;}\n';
const full=(fs,u,o={})=>new T.ShaderMaterial({vertexShader:VQ,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...o});
function pass(mat,to){qMesh.material=mat;ren.setRenderTarget(to);ren.render(qScene,qCam)}
const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:HT,depthBuffer:false,...o});
let frameRT=null;const bl=[0,1,2,3].map(()=>target(4,4));
function sizePost(){if(!post()){if(frameRT){frameRT.dispose();frameRT=null}return}const r=ren.getPixelRatio(),w=Math.max(8,Math.round(W*r)),h=Math.max(8,Math.round(H*r));if(!frameRT)frameRT=target(w,h,{depthBuffer:true,samples:4});frameRT.setSize(w,h);bl[0].setSize(w>>2,h>>2);bl[1].setSize(w>>2,h>>2);bl[2].setSize(w>>4,h>>4);bl[3].setSize(w>>4,h>>4)}
const brightM=full('uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 s=texture2D(t,vUv+o*px).rgb;float l=max(s.r,max(s.g,s.b));if(!(l>=0.&&l<6e4))s=vec3(0.);s=min(s,vec3(9.));l=max(s.r,max(s.g,s.b));float w=1./(1.+l*.25);c+=s*max(0.,l-1.25)/max(l,1e-3)*w;n+=w;}gl_FragColor=vec4(c/n,1.);}',{t:{value:null},px:{value:new T.Vector2()}});
const blurM_=full('uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
// speed: how much the edges streak | hit: a short jolt after a crash | drops: rain on the lens
const finU={t:{value:null},b0:{value:null},b1:{value:null},speed:{value:0},hit:{value:0},vp:{value:new T.Vector2(.5,.6)},asp:{value:1},time:{value:0},drops:{value:0},inside:{value:0},glow:{value:1}};
const finM=full(`uniform sampler2D t,b0,b1;uniform float speed,hit,asp,time,drops,glow,inside;uniform vec2 vp;varying vec2 vUv;
${NOISE}
void main(){vec2 u=vUv;
if(drops>0.){for(int k=0;k<2;k++){float z=k==0?5.:9.;vec2 g=u*vec2(asp,1.)*z,c=floor(g);float r=h2(c+float(k)*31.),ph=fract(time*(.05+.07*r)+r*7.);vec2 o=vec2(.25+.5*h2(c+3.1),.25+.5*h2(c+9.7)),d=fract(g)-o;float rad=.13*r*(1.-ph)+.02,l=length(d);if(r>.62&&l<rad)u-=d/rad*(1.-l/rad)*.018*drops;}}
vec2 dir=u-vp;float edge=smoothstep(.16,.75,length(dir*vec2(asp*.62,1.)));vec2 car=(u-vec2(.5,.33))*vec2(asp,1.)/vec2(.42,.34);edge*=max(inside*.8,smoothstep(.75,1.5,length(car)));
float am=(speed*.055+hit*.05)*edge+hit*.006;vec3 c=vec3(0.);float j=h2(gl_FragCoord.xy+fract(time)*61.);
if(am>.0006){for(int i=0;i<8;i++){c+=min(texture2D(t,u-dir*am*(float(i)+j)/8.).rgb,vec3(12.));}c/=8.;}else c=texture2D(t,u).rgb;
if(hit>.01){vec2 s=dir*.006*hit;c.r=mix(c.r,texture2D(t,u-s).r,.8);c.b=mix(c.b,texture2D(t,u+s).b,.8);}
if(!(c.r+c.g+c.b>=0.))c=vec3(0.);
c+=(texture2D(b0,u).rgb*.22+texture2D(b1,u).rgb*.2)*glow;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.97);c=mix(c,c*c*(3.-2.*c),.16);
c*=mix(vec3(.985,1.,1.02),vec3(1.02,1.,.975),smoothstep(.05,.6,l));
float v=length((vUv-.5)*vec2(1.05,.95));c*=1.-.42*smoothstep(.42,.86,v);c+=(j-.5)*.014*sqrt(max(l,0.)+.01);
gl_FragColor=vec4(max(c,0.),1.);
#include <encodings_fragment>
}`,finU,{toneMapped:true});
let fxHit=0;
// one full picture on screen
function present(){if(!post()||!frameRT){ren.toneMapping=T.ACESFilmicToneMapping;ren.setRenderTarget(null);ren.render(scene,cam);return}
ren.toneMapping=T.NoToneMapping;ren.setRenderTarget(frameRT);ren.render(scene,cam);const w=frameRT.width,h=frameRT.height;brightM.uniforms.t.value=frameRT.texture;brightM.uniforms.px.value.set(1/w,1/h);pass(brightM,bl[0]);
const B=(a,b,x,y)=>{blurM_.uniforms.t.value=a.texture;blurM_.uniforms.d.value.set(x,y);pass(blurM_,b)};B(bl[0],bl[1],4/w,0);B(bl[1],bl[0],0,4/h);B(bl[0],bl[3],8/w,0);B(bl[3],bl[2],0,16/h);B(bl[2],bl[3],16/w,0);B(bl[3],bl[2],0,28/h);
finU.t.value=frameRT.texture;finU.b0.value=bl[0].texture;finU.b1.value=bl[2].texture;finU.asp.value=w/h;finU.time.value=performance.now()/1000%600;ren.toneMapping=T.ACESFilmicToneMapping;pass(finM,null);ren.toneMapping=T.NoToneMapping}

// ---------- sky: drawn once on the graphics chip, then used as backdrop and as what the paint reflects ----------
const SUN=new V3(30,45,-20).normalize();
const skyU={sun:{value:SUN},wet:{value:0},night:{value:0},env:{value:0},city:{value:0},des:{value:0},storm:{value:0}};
const skyM=full(NOISE+`uniform vec3 sun;uniform float wet,night,env,city,des,storm;varying vec2 vUv;
void main(){float ph=(vUv.x-.5)*6.28318,la=(vUv.y-.5)*3.14159;vec3 d=vec3(cos(ph)*cos(la),sin(la),sin(ph)*cos(la));float y=max(d.y,0.),sd=max(dot(d,sun),0.);
vec3 zen=vec3(.10,.235,.56),hor=mix(vec3(.56,.70,.88),vec3(.80,.78,.72),des),c=mix(hor,zen,1.-exp(-y*3.4));c+=vec3(1.,.82,.55)*(pow(sd,6.)*.10+pow(sd,60.)*.35);
vec2 p=d.xz/(y+.16);vec2 w=vec2(fbm(p*1.1+4.),fbm(p*1.1+31.))-.5;float f=fbm(p*1.05+w*.9+2.),f2=fbm((p+sun.xz*.16)*1.05+w*.9+2.);float cov=smoothstep(.47,.72,f)*smoothstep(.0,.13,y)*(1.-.85*des);
float sh=clamp(.62+(f-f2)*4.2,0.,1.);vec3 cl=mix(vec3(.50,.56,.66),vec3(1.12,1.08,1.02),sh)*(1.-.30*smoothstep(.62,.86,f));cl+=vec3(1.,.8,.55)*pow(sd,10.)*.35;
float ci=smoothstep(.5,.85,fbm(p*vec2(.45,1.7)+60.))*.26*smoothstep(.02,.3,y);c=mix(c,vec3(.95,.97,1.),ci);c=mix(c,cl,cov*.93);
float disc=smoothstep(.99965,.99985,sd)*(1.-cov);c+=vec3(1.,.9,.72)*disc*(env>.5?0.:26.);if(env>.5)c+=vec3(1.,.9,.74)*pow(sd,420.)*7.*(1.-cov*.7);
if(wet>.5){float g=fbm(p*.75+w*1.2),g2=fbm(p*2.3+9.);c=mix(vec3(.40,.43,.47),vec3(.17,.19,.22),smoothstep(.3,.72,g*.75+g2*.25));c=mix(vec3(.43,.46,.50),c,smoothstep(0.,.25,y));}
if(storm>.5){float g=fbm(vec2(ph*3.,y*5.)+w)*.6+fbm(p*.6)*.4;c=mix(vec3(.60,.42,.235),vec3(.44,.315,.19),smoothstep(.3,.7,g));c+=vec3(.5,.36,.18)*(pow(sd,24.)*.5+pow(sd,300.)*.6);}
if(night>.5){float g=wet>.5?1.:cov*.8;c=mix(vec3(.010,.016,.040),vec3(.022,.032,.066),exp(-y*4.));c=mix(c,vec3(.030,.036,.052),g*.7);c+=vec3(.10,.065,.032)*exp(-y*9.)*.35;if(storm>.5)c=vec3(.030,.022,.013);}
if(env>.5){float k=night>.5?.05:wet>.5?.45:1.,tl=.045+.05*fbm(vec2(ph*9.,1.))+(city>.5?.13*step(.4,h2(vec2(floor(ph*7.),3.))):0.);vec3 g=mix(vec3(.12,.12,.118),vec3(.075,.10,.045),smoothstep(-.35,-.05,d.y))*k;if(des>.5)g=vec3(.50,.34,.19)*k*(storm>.5?.6:1.);if(d.y<tl*(1.-.6*des))c=d.y<0.?g:(des>.5?vec3(.42,.25,.14):city>.5?vec3(.42,.36,.29):vec3(.030,.055,.022))*k;}
else if(d.y<0.)c=night>.5?vec3(.01,.014,.024):wet>.5?vec3(.2,.23,.24):storm>.5?vec3(.50,.355,.21):des>.5?vec3(.62,.46,.30):vec3(.40,.50,.56);
gl_FragColor=vec4(max(c,0.),1.);}`,skyU);
const skyRT=target(touch?2048:4096,touch?1024:2048),dome=new T.Mesh(new T.SphereGeometry(3600,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:skyRT.texture}},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'uniform sampler2D t;varying vec3 vD;void main(){vec3 d=normalize(vD);gl_FragColor=vec4(texture2D(t,vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5)).rgb,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}));
dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);let envRT=null,skyDone=false;
function sky(){const tm=ren.toneMapping;ren.toneMapping=T.NoToneMapping;skyU.wet.value=wet;skyU.night.value=night;skyU.city.value=TRACKS[opt.track].street||0;const des=TRACKS[opt.track].desert?1:0;skyU.des.value=des;skyU.storm.value=storm;skyU.env.value=0;pass(skyM,skyRT);
if(envRT)envRT.dispose();envRT=target(1024,512);envRT.texture.mapping=T.EquirectangularReflectionMapping;skyU.env.value=1;pass(skyM,envRT);ren.setRenderTarget(null);ren.toneMapping=tm;scene.environment=envRT.texture;skyDone=true;stars.visible=!!(night&&!wet&&!storm);
scene.fog.color.setRGB(...(night?(wet?[.016,.02,.028]:[.013,.018,.034]):wet?[.36,.39,.42]:[.50,.63,.76]));scene.fog.near=wet?40:160;scene.fog.far=wet?620:2100;if(des&&!night)scene.fog.color.setRGB(.70,.60,.47);if(storm){scene.fog.color.setRGB(...(night?[.028,.020,.012]:[.52,.365,.21]));scene.fog.near=14;scene.fog.far=night?230:300}
hemi.color.setHex(night?0x8fa6e0:wet?0xdfe6ee:0xbcd4ff);hemi.groundColor.setHex(night?0x1a1a22:0x4c4a3c);hemi.intensity=night?.2:wet?.62:.5;sun.intensity=night?.22:wet?.45:2.9;ren.toneMappingExposure=night?1.45:wet?1.05:.84;sun.color.setHex(night?0x9db4ff:wet?0xdfe8f2:0xffe9c8);if(des){hemi.groundColor.setHex(night?0x241a12:0xb0804e);if(!night){sun.color.setHex(0xffdfae);if(storm){sun.intensity=.8;hemi.intensity=.75;hemi.color.setHex(0xe8c89a)}}else if(storm){sun.intensity=.08}}
finU.drops.value=wet?1:0;finU.glow.value=night?1.5:1;beam.visible=!!night;beam.intensity=2.8}
