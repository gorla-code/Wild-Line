const TIME={value:0},SPEED={value:0};
const NOISE=`float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .55*ns(p)+.3*ns(p*2.7)+.15*ns(p*7.1);}\n`;
// noise texture, bump cracks, roughness, cliff rock and fresnel rim
function surf(m,f,crack,rim,cliff,local){
 m.customProgramCacheKey=()=>[f,crack,rim,cliff,local].join();
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
   vec4 q=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   #endif
   wp=${local?'transformed':'(modelMatrix*q).xyz'};`);
  s.fragmentShader='varying vec3 wp;\n'+NOISE+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   float nz=fbm(wp*float(${f})),cr=(1.-smoothstep(0.,.05,abs(ns(wp*float(${f})*1.7)-.5)))*float(${crack});
   float steep=smoothstep(.08,.3,1.-abs(normalize(cross(dFdx(wp),dFdy(wp))).y))*float(${cliff});
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.27,.21)*(.5+ns(wp*vec3(.2,1.5,.2))),steep)*(.65+.7*nz)*(1.-.6*cr);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(nz-.5)*1.2,.05,1.);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),u=cross(b,normal),v=cross(normal,a);float d=dot(a,u),h=nz*.25-cr*.15;
   normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*u+dFdy(h)*v));}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(.5,.65,.9)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.)*float(${rim});`)}}
// GPU fire: rises, curls, blue base to white-orange to red
function fire(){const a=[];for(let i=0;i<360;i++)a.push(Math.random());const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.boundingSphere=new THREE.Sphere(V(0,2,0),4);
 return new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{T:TIME},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`uniform float T;varying float k;void main(){k=fract(position.x+T*(.5+position.y));float s=position.z*6.28+T*3.+k*8.;
  vec3 p=vec3(cos(s)*(1.-k)+sin(s*2.)*k*.5,k*k*4.,sin(s)*(1.-k));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=(1.-k)*420./-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying float k;void main(){float d=1.-length(gl_PointCoord-.5)*2.;if(d<0.)discard;
  vec3 c=k<.1?vec3(.3,.5,2.):k<.35?vec3(2.6,1.9,.9):mix(vec3(2.,.7,.1),vec3(.4,.02,0),(k-.35)/.65);gl_FragColor=vec4(c,d*(1.-k)*.7);}`}))}
const segDist=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)};
const near=(p,r)=>Math.hypot(me.x-p.x,me.z-p.z)<r;
const side=(W,k,off)=>{const p=W.path[k],q=W.path[k+1],h=Math.atan2(q.x-p.x,q.z-p.z);return{x:p.x+Math.cos(h)*off,z:p.z-Math.sin(h)*off,h}};
function block(W,x,z,size,color,list){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(size),mat(color));m.position.set(x,W.H(x,z)+size*.6,z);m.castShadow=true;surf(m.material,1.2,1,.25,0);W.scene.add(m);list.push({x,z,m})}
const build0=buildWorld;
buildWorld=(ri,seed)=>{const W=build0(ri,seed),s=W.scene,A=W.path[290],B=W.path[360];
 W.cut=[A,B,{x:(A.x+B.x)/2,z:(A.z+B.z)/2}];W.chunks=[];
 for(const m of[...s.children]){
  if(m.isMesh&&m.material.isMeshStandardMaterial){if(!m.isInstancedMesh){const flat=m.material.vertexColors;surf(m.material,flat?.35:1.3,flat?.5:1,flat?0:.25,flat?1:0);continue}}
  if(!m.isInstancedMesh)continue;
  surf(m.material,1.3,.5,.25,0);m.material.emissiveIntensity=2.5;
  // split into cells so off-screen and far scenery is skipped
  const cells={},x=new THREE.Matrix4();
  for(let i=0;i<m.count;i++){m.getMatrixAt(i,x);const e=x.elements;if(segDist(e[12],e[14],A,B)<8)continue;(cells[Math.floor(e[12]/140)+','+Math.floor(e[14]/140)]??=[]).push(x.clone())}
  for(const k in cells){const[a,b]=k.split(',').map(Number),cx=a*140+70,cz=b*140+70,geo=m.geometry.clone();geo.boundingSphere=new THREE.Sphere(V(0,0,0),135);
   const c=new THREE.InstancedMesh(geo,m.material,cells[k].length);c.position.set(cx,0,cz);cells[k].forEach((v,i)=>{v.elements[12]-=cx;v.elements[14]-=cz;c.setMatrixAt(i,v)});c.castShadow=true;s.add(c);W.chunks.push(c)}
  s.remove(m)}
 for(let k=25;k<390;k+=ri==5?30:90){const p=side(W,k,11),f=fire();f.position.set(p.x,W.H(p.x,p.z),p.z);s.add(f)}
 if(ri!=3){W.sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{T:TIME,c:{value:new THREE.Color(W.R.sky)},w:{value:ri==5?.1:.75}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float T,w;uniform vec3 c;varying vec3 d;${NOISE}
  void main(){vec3 r=normalize(d);float h=max(r.y,0.);vec3 col=mix(c,c*vec3(.35,.55,.9),pow(h,.6));
  float s=max(dot(r,normalize(vec3(3.,5.,2.))),0.);col+=vec3(1.,.7,.4)*(pow(s,8.)*.25+pow(s,600.)*4.);
  if(r.y>.02){float a=0.;for(int i=0;i<8;i++){vec3 p=r*(90.+float(i)*6.)/(r.y+.15);a+=max(fbm(p*.012+vec3(T*.05,float(i)*.09,0))-.5,0.)*.8*(1.-a);}
  col=mix(col,mix(c,vec3(1.),w),clamp(a,0.,1.)*smoothstep(.02,.2,r.y));}gl_FragColor=vec4(col,1.);}`}));s.add(W.sky)}
 return W};
const car0=makeCar;
makeCar=(...a)=>{const g=car0(...a);g.traverse(o=>{if(o.material?.isMeshStandardMaterial&&o.material.metalness>.2)surf(o.material,5,.25,.4,0,true)});return g};
// post: speed blur, bloom, ACES, color grade
ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.NoToneMapping;ren.outputEncoding=THREE.LinearEncoding;
const rt=new(ren.capabilities.isWebGL2?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget)(1,1,{type:THREE.HalfFloatType}),px=new THREE.Vector2(),size=new THREE.Vector2();
const post=new THREE.Scene(),flatCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},v:SPEED,px:{value:px}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position,1.);}',
fragmentShader:`uniform sampler2D t;uniform float v;uniform vec2 px;varying vec2 u;void main(){vec2 d=u-.5;vec3 c=vec3(0),b=vec3(0);
for(int i=0;i<6;i++)c+=texture2D(t,u-d*v*float(i)*.05*dot(d,d)).rgb/6.;
for(int i=0;i<16;i++){float a=float(i)*2.4,r=3.+float(i)*1.6;b+=max(texture2D(t,u+vec2(cos(a),sin(a))*r*px).rgb-1.,0.)/8.;}
c=(c+b)*.85;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.12)*(1.-dot(d,d)*.45);gl_FragColor=vec4(c,1.);}`})));
const draw=ren.render.bind(ren);
ren.render=(s,c)=>{TIME.value=performance.now()/1000;SPEED.value=mode=='race'?Math.min(1,Math.abs(me.speed)/70):0;
 ren.getDrawingBufferSize(size);if(rt.width!=size.x||rt.height!=size.y){rt.setSize(size.x,size.y);px.set(1/size.x,1/size.y)}
 W.sky?.position.copy(c.position);for(const m of W.chunks)m.visible=Math.hypot(m.position.x-c.position.x,m.position.z-c.position.z)<360;
 ren.setRenderTarget(rt);draw(s,c);ren.setRenderTarget(null);draw(post,flatCam)};
// race mechanics
const start0=start;
start=(r,i)=>{start0(r,i);const q=race;Object.assign(q,{pot:0,dmg:S.dmg,cut:false,wasDrift:0,driftEnd:-9,boostKey:false,passT:0});
 q.trees=[90,240].map(k=>{const p=side(W,k,8),m=new THREE.Group(),log=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,9,7),mat(0x5a3d25));log.position.y=4.5;log.castShadow=true;m.add(log);m.position.set(p.x,W.H(p.x,p.z),p.z);m.rotation.set(0,p.h,0,'YXZ');W.scene.add(m);return{k,m,t:-1}});
 for(let k=170;k<=206;k+=4)for(const o of[-5,5]){const p=side(W,k,o);block(W,p.x,p.z,2.2,0x6b625a,W.rocks)} // closing space
 for(let k=40;k<70;k+=2){const p=side(W,k,6);block(W,p.x,p.z,.6,0xb07b3c,W.crates)} // breakable posts
 for(const t of[.35,.65]){const[a,b]=W.cut;block(W,a.x+(b.x-a.x)*t+3,a.z+(b.z-a.z)*t,1.3,0x55504a,W.rocks)}
 const f=fire();f.scale.set(.35,.5,.35);f.rotation.x=-Math.PI/2;f.position.set(0,.7,-2.4);me.mesh.add(f);q.flame=f};
const update0=update;
update=dt=>{const q=race,g=input(),press=g.boost&&!q.boostKey;q.boostKey=g.boost;
 update0(dt);if(mode!='race')return;
 q.flame.visible=me.boosting;
 if(me.drift)q.wasDrift=1;else if(q.wasDrift){q.wasDrift=0;q.driftEnd=q.time}
 if(press&&q.time-q.driftEnd<.5){q.driftEnd=-9;me.boost=Math.min(100,me.boost+25);combo('Perfect nitro')}
 q.passT-=dt;for(const a of q.ais){const d=Math.hypot(me.x-a.m.position.x,me.z-a.m.position.z);if(q.passT<0&&d>2.5&&d<4&&me.speed>18){q.passT=3;combo('Close pass')}}
 for(const t of q.trees){const p=W.path[t.k];
  if(t.t<0&&near(p,50)){t.t=0;flash('Tree falling!')}
  if(t.t>=0&&t.t<2.2){t.t+=dt;audio.v.gain.value=S.sound?.006:0; // quiet before the crash
   t.m.rotation.z=t.t<1.3?Math.sin(t.t*40)*.04:Math.min(1.5,(t.t-1.3)**2*1.9);
   if(t.t>=2.2){for(const o of[6,4,2]){const s=side(W,t.k,o);W.rocks.push({x:s.x,z:s.z})}audio.v.gain.value=.12;flash('Crash!')}}}
 const[A,B,M]=W.cut;if(near(M,10))q.cut=true;
 if(q.cut&&near(B,12)){q.cut=false;q.prog+=Math.max(0,360-q.idx);q.idx=360;S.money+=200;flash('Secret trail +$200')}
 if(S.dmg>q.dmg&&q.pot){q.pot=0;flash('Streak lost')}q.dmg=S.dmg;
 if(keys.KeyQ&&q.pot){S.money+=q.pot;me.boost=100;flash('Banked $'+q.pot);q.pot=0;save()}
 if(q.pot)hud.textContent+=`\nAt risk $${q.pot} (Q to bank)`};
const combo0=combo;
combo=n=>{combo0(n);race.pot=Math.min(2000,race.pot?Math.round(race.pot*1.4):40)};
const finish0=finish;
finish=()=>{const q=race;S.money+=q.pot;const won=q.ais.filter(a=>a.done).sort((a,b)=>a.done-b.done)[0];finish0();
 if(won&&q.time-won.done<2)menu.insertAdjacentHTML('beforeend',`<p><b>So close: ${(q.time-won.done).toFixed(2)} s behind ${won.name}. One more try?</b></p>`)};
const garage0=garage;
garage=()=>{garage0();for(const[name,cost,prizes]of[['Common',500,[200,600,1500]],['Rare',4000,[2000,5000,12000]]])
 btn(`${name} crate $${cost} (60%: $${prizes[0]}, 30%: $${prizes[1]}, 10%: $${prizes[2]})`,()=>{const x=Math.random(),win=prizes[x<.6?0:x<.9?1:2];S.money+=win-cost;save();garage();flash('');menu.insertAdjacentHTML('afterbegin',`<p><b>The crate held $${win}</b></p>`);menu.scrollTop=0},S.money<cost)};
showroom();home();
