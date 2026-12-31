const lakes=new WeakMap(),FOG={value:.003},TM={value:new THREE.Matrix4()};
function lakeBed(x,z,h,path,hill,seed){let l=lakes.get(path);if(!l){const p=path[130],q=path[131],a=Math.atan2(q.x-p.x,q.z-p.z);
 l={x:p.x+Math.cos(a)*34,z:p.z-Math.sin(a)*34,y:hill*(Math.sin(p.x*.021+seed)*Math.cos(p.z*.017)+.3*Math.sin(p.x*.05+p.z*.043))-.6};lakes.set(path,l)}
 const d=Math.hypot(x-l.x,z-l.z);if(d>45)return h;const k=Math.min(1,(45-d)/17);return h*(1-k)+(l.y+.6-4.6*Math.max(0,Math.min(1,(24-d)/10)))*k}
// caustics, rolling volumetric dust, and parallax ruts on the road
function dress(m,l,road){const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'d'+!!road;
 m.onBeforeCompile=s=>{old(s);Object.assign(s.uniforms,{T:TIME,dens:FOG,lk:{value:new THREE.Vector4(l.x,l.z,l.y,24)}});
 s.fragmentShader='uniform float T,dens;uniform vec4 lk;\n'+s.fragmentShader
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(wp.y<lk.z&&distance(wp.xz,lk.xy)<lk.w){float c=pow(1.-abs(ns(vec3(wp.xz*.7,T*.7))-ns(vec3(wp.xz*.7+5.,T*.6))),14.);totalEmissiveRadiance+=vec3(.5,.9,.8)*c*.8;}`)
 .replace('#include <fog_fragment>',`#include <fog_fragment>
  {float f=0.;for(int i=0;i<6;i++){vec3 p=mix(cameraPosition,wp,(float(i)+.5)/6.),o=p*.04+vec3(T*.3,0,T*.1);f+=ns(o+ns(o*2.))*exp(-max(p.y-lk.z,0.)*.12);}
  vec3 dust=mix(fogColor,vec3(1.,.75,.45),pow(max(dot(normalize(wp-cameraPosition),normalize(vec3(3.,5.,2.))),0.),4.));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,dust,1.-exp(-f*length(wp-cameraPosition)*dens/6.));}`);
 if(road){s.vertexShader='attribute float lat;attribute vec2 sd;varying float vl;varying vec2 vs;\n'+s.vertexShader.replace('#include <fog_vertex>','vl=lat;vs=sd;\n#include <fog_vertex>');
  s.fragmentShader='varying float vl;varying vec2 vs;\nfloat rut(float l){return .5*exp(-pow((abs(l)-2.3)*1.5,2.));}\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 ey=normalize(cameraPosition-wp);float l=vl,dp=0.,sl=-dot(ey.xz,vs)/max(ey.y,.2)*.07;
   for(int i=0;i<8;i++){if(dp>=rut(l))break;dp+=.07;l+=sl;}diffuseColor.rgb*=1.-dp*1.1;`)
  .replace('h=nz*.25-cr*.15','h=nz*.25-cr*.15-dp')}}}
function roadAttr(g){const p=g.attributes.position,lat=[],sd=[];for(let i=0;i<p.count;i+=4){const x=(p.getX(i+3)-p.getX(i))/14,z=(p.getZ(i+3)-p.getZ(i))/14;for(const v of[-7,-2.5,2.5,7]){lat.push(v);sd.push(x,z)}}
 g.setAttribute('lat',new THREE.Float32BufferAttribute(lat,1));g.setAttribute('sd',new THREE.Float32BufferAttribute(sd,2))}
// planar reflection water, flowing blackbody lava, backlit cloth
const refl=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType}),mirror=new THREE.PerspectiveCamera(),clip=new THREE.Plane(V(0,1,0),1e6);ren.clippingPlanes=[clip];
const wvs='uniform mat4 m;varying vec4 r;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;r=m*p;gl_Position=projectionMatrix*viewMatrix*p;}';
const water=new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:refl.texture},m:TM,T:TIME},vertexShader:wvs,fragmentShader:`uniform sampler2D t;uniform float T;varying vec4 r;varying vec3 w;${NOISE}
 void main(){vec3 o=vec3(w.x*.5-T*.6,T*.3,w.z*.5);vec2 n=vec2(ns(o)-.5,ns(o+7.)-.5);vec3 ref=texture2DProj(t,r+vec4(n*.06*r.w,0,0)).rgb;
 float f=.2+.8*pow(1.-max(normalize(cameraPosition-w).y,0.),3.);gl_FragColor=vec4(mix(vec3(.02,.12,.14),ref,f),.4+.6*f);}`});
const lava=new THREE.ShaderMaterial({uniforms:{m:TM,T:TIME},vertexShader:wvs,fragmentShader:`uniform float T;varying vec3 w;${NOISE}
 void main(){vec2 fl=vec2(1.,sin(w.x*.2));float a=fract(T*.25),b=fract(T*.25+.5);
 float h=mix(fbm(vec3((w.xz-fl*a*4.)*.18,0)),fbm(vec3((w.xz-fl*b*4.)*.18,3.)),abs(a*2.-1.)),k=smoothstep(.65,.35,h);
 gl_FragColor=vec4(k<.5?mix(vec3(.08,.01,0),vec3(1.5,.2,0),k*2.):mix(vec3(1.5,.2,0),vec3(3.,2.2,.9),k*2.-1.),1.);}`});
const flagMat=new THREE.ShaderMaterial({side:2,uniforms:{T:TIME},vertexShader:'uniform float T;varying vec3 w;void main(){vec3 p=position;p.z+=sin(p.x*3.-T*6.)*.2*(p.x+1.);vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:'varying vec3 w;void main(){float s=pow(max(dot(normalize(w-cameraPosition),normalize(vec3(3.,1.5,2.))),0.),3.);gl_FragColor=vec4(vec3(.5,.03,.02)+vec3(1.6,.35,.08)*s,1.);}'});
// per-region color grade
const TINT=[[.97,1.04,.95],[1.12,.97,.83],[.9,.98,1.13],[.86,.92,1.1],[1.03,1.04,.94],[1.15,.87,.8]],pm=post.children[0].material;
pm.uniforms.tint={value:V(1,1,1)};pm.fragmentShader='uniform vec3 tint;'+pm.fragmentShader.replace('gl_FragColor=vec4(c,1.)','gl_FragColor=vec4(c*tint,1.)');pm.needsUpdate=true;
const build1=buildWorld;
buildWorld=(ri,seed)=>{const W=build1(ri,seed),s=W.scene,l=lakes.get(W.path),seen=new Set,spots=[],x=new THREE.Matrix4();let ground;
 W.lake=l;W.ri=ri;pm.uniforms.tint.value.set(...TINT[ri]);
 for(const c of W.chunks)for(let i=0;i<c.count;i++){c.getMatrixAt(i,x);const X=x.elements[12]+c.position.x,Z=x.elements[14]+c.position.z;
  if(Math.hypot(X-l.x,Z-l.z)<27){x.makeScale(0,0,0);c.setMatrixAt(i,x)}else spots.push([X,Z])}
 for(let i=0;i<14;i++){const a=i*2.4,d=4+i,X=l.x+Math.cos(a)*d,Z=l.z+Math.sin(a)*d,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1+i%3*.4),mat(0x8a8478));m.position.set(X,W.H(X,Z)+.5,Z);surf(m.material,1.2,1,.2,0);s.add(m)}
 for(const m of s.children){if(!m.isMesh||!m.material.isMeshStandardMaterial||seen.has(m.material))continue;seen.add(m.material);
  const v=m.material.vertexColors,road=v&&!m.geometry.parameters;if(road)roadAttr(m.geometry);else if(v)ground=m;dress(m.material,l,road)}
 // baked ambient occlusion under trees and rocks
 const col=ground.geometry.attributes.color;for(const[X,Z]of spots){const i=Math.round((Z+400)/5)*161+Math.round((X+400)/5);if(i>=0&&i<col.count)col.setXYZ(i,col.getX(i)*.55,col.getY(i)*.55,col.getZ(i)*.55)}
 W.water=new THREE.Mesh(new THREE.CircleGeometry(23.5,48),ri==5?lava:water);W.water.rotation.x=-Math.PI/2;W.water.position.set(l.x,l.y,l.z);s.add(W.water);
 for(let k=10;k<400;k+=20){const p=side(W,k,9),y=W.H(p.x,p.z),pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,3.4),mat(0xcccccc)),f=new THREE.Mesh(new THREE.PlaneGeometry(2,1.1,16,1),flagMat);
  pole.position.set(p.x,y+1.7,p.z);f.position.set(p.x+1,y+2.8,p.z);s.add(pole,f)}
 return W};
const c2=document.createElement('canvas');c2.width=c2.height=64;const cx=c2.getContext('2d'),gr=cx.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'#000d');gr.addColorStop(1,'#0000');cx.fillStyle=gr;cx.fillRect(0,0,64,64);const blob=new THREE.CanvasTexture(c2);
const car1=makeCar;makeCar=(...a)=>{const g=car1(...a);if(!a[4]){const b=new THREE.Mesh(new THREE.PlaneGeometry(3.8,5.8),new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));b.rotation.x=-Math.PI/2;b.position.y=.16;g.add(b)}return g};
const render1=ren.render;
ren.render=(s,c)=>{const l=W.lake,t=W.sun.target.position;FOG.value=.003+(W.ri==1?Math.max(0,Math.sin(TIME.value*.15))**16*.06:0);
 if(W.ri==1)W.sun.position.set(t.x+50,t.y+20,t.z+30);
 if(W.ri!=5&&Math.hypot(c.position.x-l.x,c.position.z-l.z)<150){W.water.visible=false;mirror.projectionMatrix.copy(c.projectionMatrix);mirror.position.copy(c.position);mirror.position.y=2*l.y-c.position.y;
  const d=c.getWorldDirection(V(0,0,0));d.y*=-1;mirror.up.set(0,1,0).applyQuaternion(c.quaternion);mirror.up.y*=-1;mirror.lookAt(d.add(mirror.position));mirror.updateMatrixWorld();
  TM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  clip.constant=-l.y;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(refl);draw(s,mirror);ren.setRenderTarget(null);ren.shadowMap.autoUpdate=true;clip.constant=1e6;W.water.visible=true}
 render1(s,c)};
// four NOS pipes
const start1=start;start=(r,i)=>{start1(r,i);const q=race,g=new THREE.Group();me.mesh.remove(q.flame);
 for(const x of[-.75,-.3,.3,.75]){const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.5,8),mat(0xbbbbbb,{metalness:1,roughness:.25}));pipe.rotation.x=Math.PI/2;pipe.position.set(x,.7,-2.2);me.mesh.add(pipe);
  const f=fire();f.material.vertexShader=f.material.vertexShader.replace('420.','110.');f.scale.set(.16,.4,.16);f.rotation.x=-Math.PI/2;f.position.set(x,.7,-2.45);g.add(f)}
 me.mesh.add(g);g.visible=false;q.flame=g};
// start timing bar, perfect landing, lake drag
const update1=update;update=dt=>{update1(dt);if(mode!='race')return;const q=race,l=W.lake;
 if(q.time<0)msg.innerHTML=`${Math.ceil(-q.time)}<div style="position:relative;width:300px;height:16px;margin:auto;background:#0008"><i style="position:absolute;right:0;width:13%;height:100%;background:#5d5"></i><i style="position:absolute;left:${100+q.time/3*100}%;width:4px;height:100%;background:#fff"></i></div>`;
 if(me.y>W.H(me.x,me.z)+.5)q.air=(q.air||0)+dt;else{if(q.air>.35&&keys.Space)combo('Perfect landing');q.air=0}
 if(Math.hypot(me.x-l.x,me.z-l.z)<23){me.vx*=1-dt*1.5;me.vz*=1-dt*1.5;if(W.ri==5)S.dmg=Math.min(80,S.dmg+12*dt);else if(me.speed>5)puff(me.x,l.y,me.z,0xcfefff)}};
addEventListener('keydown',e=>{if(e.code=='KeyT'&&race&&!e.repeat)start(race.r,race.i)});
showroom();home();
