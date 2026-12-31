// beveled box: support loops at each edge, smooth weighted normals, flat faces
function bbox(w,h,d,r=Math.min(w,h,d)*.25){const g=new THREE.BoxGeometry(w,h,d,3,3,3),P=g.attributes.position,Q=g.attributes.normal,half=[w/2,h/2,d/2];
 for(let i=0;i<P.count;i++){const v=[P.getX(i),P.getY(i),P.getZ(i)].map((x,a)=>Math.abs(x)<half[a]-1e-4?Math.sign(x)*(half[a]-r):x),c=v.map((x,a)=>Math.max(r-half[a],Math.min(half[a]-r,x))),n=V(v[0]-c[0],v[1]-c[1],v[2]-c[2]).normalize();
  P.setXYZ(i,c[0]+n.x*r,c[1]+n.y*r,c[2]+n.z*r);Q.setXYZ(i,n.x,n.y,n.z)}return g}
const merge=list=>{const p=[],n=[];for(let g of list){if(g.index)g=g.toNonIndexed();for(const x of g.attributes.position.array)p.push(x);for(const x of g.attributes.normal.array)n.push(x)}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return o};
// collects parts and merges them into one mesh per color
function kit(){const bins={},base=new THREE.Matrix4(),m=new THREE.Matrix4(),q=new THREE.Quaternion();
 return{base,add(c,g,x=0,y=0,z=0,ry=0,rx=0,rz=0){m.compose(V(x,y,z),q.setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)).premultiply(base);(bins[c]??=[]).push((g.index?g.toNonIndexed():g.clone()).applyMatrix4(m))},
  make(parent,opt,grime){for(const c in bins){const o=new THREE.Mesh(merge(bins[c]),mat(+c,opt));o.castShadow=true;if(grime)surf(o.material,1.2,.45,0,0);parent.add(o)}}}}
const cyl=(a,b,h,s=7)=>new THREE.CylinderGeometry(a,b,h,s),ring=(r,t,arc)=>new THREE.TorusGeometry(r,t,6,14,arc);
const decal=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));return new THREE.CanvasTexture(c)};
// vehicle detail
const SIZES=[[2,3.6,.9,1.6],[2,4,.75,1.9],[2.5,4.1,.6,1.5],[2.3,4,1,2.2],[2.2,4.2,.75,1.4],[2.2,4.4,.55,1.8],[2.5,4.6,.5,1.5]];
const car2=makeCar;makeCar=(...a)=>{const g=car2(...a);if(a[4])return g;
 const[w,l,ch,cl]=SIZES[a[2]||0],k=kit(),B=0x1c1c1e,M=0xc4c9cf,RIM=parseInt(a[1].slice(1),16),cz=-.3,H=Math.PI/2;
 g.traverse(o=>{if(!o.material?.isMeshStandardMaterial)return;o.material.flatShading=false;const p=o.geometry.parameters;if(o.geometry.type=='BoxGeometry'&&o.material.color.getHex()!=0x223344)o.geometry=bbox(p.width,p.height,p.depth)});
 const wk=kit(),deep=[.05,.03,.08,.13,.09,.16][S.eq.tires];
 for(let i=0;i<16;i++){const t=i/16*Math.PI*2;wk.add(B,bbox(.54,deep,.14),0,Math.cos(t)*.6,Math.sin(t)*.6,0,t)}
 for(let i=0;i<5;i++){const t=i/5*Math.PI*2;wk.add(RIM,bbox(.58,.34,.08),0,Math.cos(t)*.21,Math.sin(t)*.21,0,t);wk.add(M,cyl(.035,.035,.64,6),0,Math.cos(t+.6)*.12,Math.sin(t+.6)*.12,0,0,H)}
 const tmp=new THREE.Group();wk.make(tmp,{flatShading:false,metalness:.5,roughness:.45});for(const wh of g.wheels)for(const o of tmp.children)wh.spin.add(o.clone());
 for(const x of[-1,1]){
  for(const z of[-1,1]){k.add(B,ring(.74,.1,Math.PI),x*w*.56,.6,z*l*.34,H);k.add(M,bbox(w*.3,.07,.1),x*w*.36,.55,z*l*.34);
   for(let i=0;i<4;i++)k.add(M,ring(.12,.03),x*w*.37,.62+i*.09,z*l*.34,0,H);
   for(const b of[.2,.44])k.add(M,cyl(.045,.045,.07,6),x*w*b,.8,z*(l/2+.14),0,H)}
  k.add(B,bbox(.18,.2,l*.4),x*w*.53,.68,0);for(const z of[.5,-.75])k.add(B,bbox(.02,.45,.04),x*w*.505,1,z);k.add(B,bbox(.02,.02,l*.27),x*w*.37,1.255,l*.31);
  for(const z of[cz-cl/2,cz+cl/2])k.add(M,cyl(.06,.06,ch+.15),x*w*.47,1.3+ch/2,z);k.add(M,cyl(.06,.06,cl),x*w*.47,1.38+ch,cz,0,H)}
 for(const z of[cz-cl/2,cz+cl/2])k.add(M,cyl(.06,.06,w*.94),0,1.38+ch,z,0,0,H);
 for(const z of[-1,1])k.add(B,cyl(.07,.07,w*1.05),0,.55,z*l*.34,0,0,H);
 k.add(B,bbox(w*1.16,.08,.5),0,.5,l/2+.05);k.add(M,bbox(w*.6,.07,.9),0,.47,l*.36);k.add(M,cyl(.08,.08,l*.5),w*.22,.52,-l*.25,0,H);
 for(let i=-1.5;i<2;i++)k.add(B,bbox(.06,.3,.5),i*w*.18,.55,.05-l/2);
 for(let i=0;i<4;i++)k.add(M,bbox(w*.46,.035,.05),0,.87+i*.09,l*.46+.04);
 for(let i=-1;i<2;i++)k.add(B,bbox(w*.13,.04,.36),i*w*.2,1.262,l*.41);
 k.make(g,{flatShading:false,metalness:.45,roughness:.45});
 const num=a[1]==S.rim?7:2+Math.floor(Math.random()*97);
 const plate=(map,pw,ph,x,y,z,ry,rx=0)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshStandardMaterial({map,transparent:true,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2}));o.rotation.set(rx,ry,0,'YXZ');o.position.set(x,y,z);g.add(o)};
 const door=decal(64,64,c=>{c.fillStyle='#fff';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.fillStyle='#111';c.font='bold 34px sans-serif';c.textAlign='center';c.fillText(num,32,44)});
 for(const x of[-1,1])plate(door,.46,.46,x*(w/2+.008),1,-.12,x*H);
 plate(decal(128,128,c=>{c.fillStyle='#fff';c.fillRect(32,0,22,128);c.fillRect(74,0,22,128)}),w*.6,cl*.7,0,1.357+ch,cz,0,-H);
 plate(decal(256,48,c=>{c.fillStyle='#111';c.fillRect(0,0,256,48);c.fillStyle='#ffd500';c.font='italic bold 32px sans-serif';c.textAlign='center';c.fillText('WILD-LINE',128,36)}),w*.55,.24,0,1.08,-l*.46-.012,Math.PI);
 return g};
// organic boulders
const lump=(r,seed)=>{const g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.3*Math.sin(x*3+seed)*Math.sin(y*4+seed)+.22*Math.sin(z*5+x*2+seed);p.setXYZ(i,x*f,y*f*.85,z*f)}return g};
const organic=W=>{for(const o of W.rocks)if(o.m?.geometry.type=='DodecahedronGeometry')o.m.geometry=lump(o.m.geometry.parameters.radius,o.x+o.z);
 for(const o of W.crates)if(o.m.geometry.type=='BoxGeometry'&&o.m.geometry.parameters?.width==1.3){o.m.geometry=bbox(1.3,1.3,1.3,.14);o.m.material.flatShading=false}};
function clearAt(W,x,z,r){const m=new THREE.Matrix4();for(const c of W.scene.children)if(c.isInstancedMesh&&c!==W.birds)for(let i=0;i<c.count;i++){c.getMatrixAt(i,m);const e=m.elements;if(Math.hypot(e[12]+c.position.x-x,e[14]+c.position.z-z)<r){m.makeScale(0,0,0);c.setMatrixAt(i,m);c.instanceMatrix.needsUpdate=true}}}
// village: varied walls with real window openings, pitched and curved roofs, porches, props
function house(W,v,at,off,n){const p=side(W,at,off),w=5+n%3*1.4,h=3+n%2*1.5,d=5,wood=0x5a3d25,trim=0xeee3c8,wall=[0xb08a62,0x9a5b45,0xc2b28f][n%3],roof=[0x7a2f22,0x3f4d57,0x5d6b3a][n%3];
 clearAt(W,p.x,p.z,8);W.rocks.push({x:p.x,z:p.z});
 v.base.compose(V(p.x,W.H(p.x,p.z)-.1,p.z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),p.h-Math.sign(off)*Math.PI/2),V(1,1,1));
 const pts=a=>a.map(([x,y])=>new THREE.Vector2(x,y)),sh=new THREE.Shape(pts([[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]]));
 for(const x of[-w*.3,w*.3])sh.holes.push(new THREE.Path(pts([[x-.55,1.1],[x+.55,1.1],[x+.55,2.2],[x-.55,2.2]])));
 v.add(wall,new THREE.ExtrudeGeometry(sh,{depth:.3,bevelEnabled:false}),0,0,d/2-.3);v.add(wall,bbox(w,h,.3),0,h/2,.15-d/2);v.add(0x14100c,bbox(w-.7,h-.15,d-.9),0,h/2,-.1);
 for(const x of[-1,1]){v.add(wall,bbox(.3,h,d),x*(w/2-.15),h/2,0);for(const z of[-1,1])v.add(wood,bbox(.24,h,.24),x*w/2,h/2,z*d/2);
  for(const y of[1.05,2.25])v.add(trim,bbox(1.3,.1,.16),x*w*.3,y,d/2+.03);v.add(trim,bbox(.07,1.1,.07),x*w*.3,1.65,d/2-.12);
  for(const s of[-1,1])v.add(roof,bbox(.3,1.15,.08),x*w*.3+s*.76,1.65,d/2+.05)}
 v.add(wood,bbox(.95,2,.12),0,1,d/2+.02);v.add(0xd8b13a,bbox(.1,.1,.1),.3,1,d/2+.12);
 const r=new THREE.Shape();r.moveTo(-w/2-.4,0);if(n%3==2){r.quadraticCurveTo(-w/2,2.4,0,2.5);r.quadraticCurveTo(w/2,2.4,w/2+.4,0)}else{r.lineTo(0,1.5+n%2);r.lineTo(w/2+.4,0)}
 v.add(roof,new THREE.ExtrudeGeometry(r,{depth:d+.8,bevelSize:.06,bevelThickness:.06,bevelSegments:1}),0,h,-d/2-.4);v.add(0x6d645c,bbox(.6,2,.6),w*.25,h+1.2,-1);
 if(n%2==0){v.add(wood,bbox(w,.18,1.6),0,.12,d/2+.8);v.add(roof,bbox(w+.3,.14,1.8),0,2.6,d/2+.8);for(const x of[-1,1])v.add(wood,cyl(.09,.12,2.5),x*w*.46,1.3,d/2+1.5)}
 for(const[x,y,z]of[[.8,.45,1],[.85,.45,-.05],[.8,1.36,.5]])v.add(0xb07b3c,bbox(.9,.9,.9,.1),w/2+x,y,z,y>1?.4:0);
 v.add(0x8a2f22,cyl(.45,.45,1.1,10),-w/2-.8,.55,1);v.add(wood,bbox(.12,1,.12),w/2+.2,.5,d/2+2);v.add(0x2b5f8a,bbox(.35,.3,.55),w/2+.2,1.1,d/2+2)}
function design(W,ri){const s=W.scene,v=kit(),wood=0x5a3d25;
 // vertex painting: height tint on terrain, road edges blended into the ground
 for(const m of s.children){if(!m.isMesh||!m.material.vertexColors)continue;const col=m.geometry.attributes.color,pos=m.geometry.attributes.position,A=col.array,top=col.normalized?255:1;
  if(m.geometry.parameters)for(let i=0;i<pos.count;i++){const f=.86+.32*Math.max(0,Math.min(1,pos.getY(i)/(W.R.hill*2.5)));for(let c=0;c<3;c++)A[i*3+c]=Math.min(top,A[i*3+c]*f)}
  else{const g=new THREE.Color(W.R.ground),t=[g.r,g.g,g.b];for(let i=0;i<pos.count;i+=1)if(i%4==0||i%4==3)for(let c=0;c<3;c++)A[i*3+c]=A[i*3+c]*.3+t[c]*top*.7}}
 (W.far||[]).forEach((c,i)=>{if([0x77746c,0x9b4a2c].includes(c.material.color.getHex())){c.geometry=lump(1.4,i);c.geometry.boundingSphere=new THREE.Sphere(V(0,0,0),135)}});organic(W);
 if(ri!=3){[[360,17],[368,-18],[376,19],[383,-17],[390,17],[396,-19]].forEach(([at,off],n)=>house(W,v,at,off,n));v.base.identity();
  let prev;for(let i=5;i<400;i+=24){const p=side(W,i,-13),y=W.H(p.x,p.z),t=V(p.x,y+8,p.z);v.add(wood,cyl(.14,.24,8.4),p.x,y+4,p.z);v.add(wood,bbox(1.8,.18,.18),p.x,y+7.8,p.z,p.h);
   if(prev){const mid=prev.clone().add(t).multiplyScalar(.5);mid.y-=1.4;v.add(0x15120f,new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(prev,mid,t),10,.04,3))}prev=t}
  // jagged background peaks
  const peaks=[];for(let i=0;i<24;i++){const a=i/24*6.283,h=45+i*37%60,g=new THREE.ConeGeometry(75,h,9,3),p=g.attributes.position;
   for(let j=0;j<p.count;j++)if(p.getY(j)<h/2-1){const f=1+.35*Math.sin(p.getX(j)*.13+i)*Math.sin(p.getZ(j)*.17);p.setXYZ(j,p.getX(j)*f,p.getY(j)*f,p.getZ(j)*f)}
   g.translate(Math.cos(a)*440,h/2-6,Math.sin(a)*440);peaks.push(g)}
  s.add(new THREE.Mesh(merge(peaks),new THREE.MeshBasicMaterial({color:new THREE.Color(W.R.sky).lerp(new THREE.Color(0x2c3c4a),.45),fog:false})));if(W.sky)W.sky.renderOrder=-1}
 v.base.identity();
 // guardrails that follow the road curve
 for(const[from,to]of[[12,36],[212,236],[330,356]])for(const o of[-8.2,8.2]){const pts=[];for(let i=from;i<=to;i+=2){const p=side(W,i,o),y=W.H(p.x,p.z);pts.push(V(p.x,y+1,p.z));v.add(0x6b5138,bbox(.22,1.2,.22),p.x,y+.6,p.z)}v.add(0xb9bec4,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.1,5))}
 // landmarks
 if(ri==0||ri==4){const p=side(W,215,22),y=W.H(p.x,p.z);clearAt(W,p.x,p.z,9);v.add(0xd9cbb0,cyl(1.5,2.8,15,10),p.x,y+7.5,p.z);v.add(0x7a2f22,new THREE.ConeGeometry(2.1,2.6,10),p.x,y+16.3,p.z);
  const sails=new THREE.Group(),sk=kit();for(let i=0;i<4;i++){sk.base.makeRotationZ(i*Math.PI/2);sk.add(0xf2e8d0,bbox(1.4,5.6,.1),.55,4.2,0);sk.add(wood,bbox(.2,7.2,.2),0,3.6,0)}sk.make(sails);
  sails.position.set(p.x,y+14,p.z);sails.rotation.y=p.h-Math.PI/2;sails.translateZ(2.4);s.add(sails);W.spin=sails}
 if(ri==1||ri==2){const p=side(W,150,0),g=ring(11,2.3,Math.PI).clone(),a=g.attributes.position;
  for(let i=0;i<a.count;i++){const f=1+Math.max(0,Math.sin(a.getX(i)*1.3)*Math.sin(a.getY(i)*1.1+a.getZ(i)*2))*.16;a.setXYZ(i,a.getX(i)*f,a.getY(i)*f,a.getZ(i)*f*1.4)}
  const o=new THREE.Mesh(g,mat(ri==1?0x9b4a2c:0xbfd9ee));o.position.set(p.x,W.H(p.x,p.z),p.z);o.rotation.y=p.h;o.castShadow=true;surf(o.material,.8,1,.2,0);s.add(o);
  for(const off of[-11,11]){const q=side(W,150,off);W.rocks.push({x:q.x,z:q.z});clearAt(W,q.x,q.z,5)}}
 if(ri==5){const o=new THREE.Mesh(new THREE.CylinderGeometry(14,110,130,16,5,true),new THREE.MeshBasicMaterial({color:0x1a0c0a,fog:false}));o.position.set(0,55,-460);
  const top=new THREE.Mesh(cyl(13,13,2,16),new THREE.MeshBasicMaterial({color:new THREE.Color(0xff5a10).multiplyScalar(3),fog:false}));top.position.set(0,120,-460);
  const f=fire();f.material.vertexShader=f.material.vertexShader.replace('420.','16000.');f.scale.set(12,14,12);f.position.set(0,118,-460);f.frustumCulled=false;s.add(o,top,f)}
 // finish line and gantry
 const start0h=side(W,0,0),check=decal(128,32,c=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#111':'#fff';c.fillRect(i*8,j*8,8,8)}});check.magFilter=THREE.NearestFilter;
 const line=new THREE.PlaneGeometry(14,4,14,4),lp=line.attributes.position;
 for(let i=0;i<lp.count;i++){const p=side(W,0,lp.getX(i)),f=lp.getY(i),x=p.x+Math.sin(p.h)*f,z=p.z+Math.cos(p.h)*f;lp.setXYZ(i,x,W.H(x,z)+.32,z)}line.computeVertexNormals();
 s.add(new THREE.Mesh(line,new THREE.MeshStandardMaterial({map:check,side:2,polygonOffset:true,polygonOffsetFactor:-4})));
 const sign=decal(512,64,c=>{c.fillStyle='#c8391f';c.fillRect(0,0,512,64);for(let i=0;i<8;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#111':'#fff';c.fillRect(i*16,j*16,16,16);c.fillRect(384+i*16,j*16,16,16)}c.fillStyle='#fff';c.font='bold 50px sans-serif';c.textAlign='center';c.fillText('FINISH',256,50)});
 for(const o of[-8.3,8.3]){const p=side(W,0,o);v.add(0xdddddd,cyl(.25,.32,8.4,8),p.x,W.H(p.x,p.z)+4,p.z)}
 for(const turn of[0,Math.PI]){const o=new THREE.Mesh(new THREE.PlaneGeometry(16.6,2),new THREE.MeshBasicMaterial({map:sign}));o.position.set(start0h.x,W.H(start0h.x,start0h.z)+7.2,start0h.z);o.rotation.y=start0h.h+turn;s.add(o)}
 v.make(s,{},true)}
const build3=buildWorld;buildWorld=(ri,seed)=>{const W=build3(ri,seed);design(W,ri);return W};
const start4=start;start=(r,i)=>{start4(r,i);organic(W)};
showroom();home();
