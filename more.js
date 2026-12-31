// marching cubes: each cube's case is worked out from its six faces
const FACES=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]];
const geom=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();return g};
function march(f,min,nx,ny,nz,c){const vals=new Float32Array((nx+1)*(ny+1)*(nz+1)),id=(i,j,k)=>i+(nx+1)*(j+(ny+1)*k),out=[];
 for(let k=0;k<=nz;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)vals[id(i,j,k)]=f(min.x+i*c,min.y+j*c,min.z+k*c);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const v=[0,1,2,3,4,5,6,7].map(n=>vals[id(i+(n&1),j+(n>>1&1),k+(n>>2))]);if(v.every(a=>a>0)||v.every(a=>a<=0))continue;
  const next={},pt={},P=m=>[min.x+(i+(m&1))*c,min.y+(j+(m>>1&1))*c,min.z+(k+(m>>2))*c];
  for(const face of FACES){const hits=[];face.forEach((a,n)=>{const b=face[(n+1)%4];if((v[a]>0)!=(v[b]>0)){const key=Math.min(a,b)*8+Math.max(a,b),t=v[a]/(v[a]-v[b]),pb=P(b);pt[key]=P(a).map((x,d)=>x+(pb[d]-x)*t);hits.push([key,v[b]>0])}});
   hits.forEach(([key,entry],n)=>{if(entry)next[key]=hits[(n+1)%hits.length][0]})}
  for(const start in next){const loop=[];let e=+start;while(e in next){loop.push(pt[e]);const n=next[e];delete next[e];e=n}for(let n=1;n<loop.length-1;n++)out.push(...loop[0],...loop[n],...loop[n+1])}}
 return geom(out)}
function cave(W){const seg=W.path.slice(250,281),xs=seg.map(p=>p.x),zs=seg.map(p=>p.z),ys=seg.map(p=>W.H(p.x,p.z)),c=2;
 const min={x:Math.min(...xs)-15,y:Math.min(...ys)-1,z:Math.min(...zs)-15},len=(a,m)=>Math.ceil((Math.max(...a)+15-m)/c);
 const f=(x,y,z)=>{let best=1e9,b=0;seg.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;b=i}});if(b<1||b>29)return-1;
  const h=y-ys[b],r=Math.hypot(Math.sqrt(best),h*1.1),n=Math.sin(x*.7+Math.sin(z*.9))*Math.sin(y*.8+x*.3)*Math.sin(z*.6+y*.4);
  return Math.min(r-(10+n*1.5-(h>4?Math.max(0,n-.35)*9:0)),13.5+n*2-r)};
 const m=new THREE.Mesh(march(f,min,len(xs,min.x),len(ys,min.y),len(zs,min.z),c),mat(0x6a6070,{side:2}));surf(m.material,1.1,1,.2,0);tri(m,'1.');W.scene.add(m)}
// triplanar rock texture, projected from three axes
const cv=document.createElement('canvas');cv.width=cv.height=256;const g2=cv.getContext('2d'),R=Math.random;g2.fillStyle='#aaa';g2.fillRect(0,0,256,256);
for(let i=0;i<2500;i++){const v=90+R()*150|0;g2.fillStyle=`rgb(${v},${v},${v})`;g2.fillRect(R()*256,R()*256,R()*9,R()*4)}
g2.strokeStyle='#333';for(let i=0;i<30;i++){let a=R()*256,b=R()*256;g2.beginPath();g2.moveTo(a,b);for(let j=0;j<6;j++)g2.lineTo(a+=R()*24-12,b+=R()*20);g2.stroke()}
const rockTex=new THREE.CanvasTexture(cv);rockTex.wrapS=rockTex.wrapT=THREE.RepeatWrapping;
function tri(mesh,amt){const m=mesh.material;if(m.userData.tri)return;m.userData.tri=1;const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'t'+amt;
 m.onBeforeCompile=s=>{old(s);s.uniforms.rock={value:rockTex};s.fragmentShader='uniform sampler2D rock;\n'+s.fragmentShader.replace('#include <alphamap_fragment>',`{vec3 n=pow(abs(normalize(cross(dFdx(wp),dFdy(wp)))),vec3(4.));n/=n.x+n.y+n.z;
  float k=texture2D(rock,wp.zy*.12).r*n.x+texture2D(rock,wp.xz*.12).r*n.y+texture2D(rock,wp.xy*.12).r*n.z;diffuseColor.rgb*=mix(1.,k*1.5,${amt});}
  #include <alphamap_fragment>`)}}
const skin=W=>{for(const m of W.scene.children){if(!m.isMesh||!m.material.isMeshStandardMaterial)continue;
 if(m.material.vertexColors&&m.geometry.parameters)tri(m,'steep');else if([0x77746c,0x9b4a2c,0x8a8478,0x6b625a,0x55504a].includes(m.material.color.getHex()))tri(m,'1.')}};
// L-system trees
function jungle(W){let str='F';for(let i=0;i<3;i++)str=str.replace(/F/g,'F[+F][-F]F');
 const wood=[],leaf=[],stack=[],mx=new THREE.Matrix4(),one=V(1,1,1);let p=V(0,0,0),q=new THREE.Quaternion(),w=.3;
 const add=(a,g)=>{g.applyMatrix4(mx.compose(p,q,one));for(const n of g.attributes.position.array)a.push(n)};
 for(const ch of str){if(ch=='F'){const g=new THREE.CylinderGeometry(w*.8,w,.8,5,1,true).toNonIndexed();g.translate(0,.4,0);add(wood,g);p.add(V(0,.8,0).applyQuaternion(q))}
  else if(ch=='['){stack.push([p.clone(),q.clone(),w]);w*=.65}else if(ch==']'){add(leaf,new THREE.IcosahedronGeometry(.55,0));[p,q,w]=stack.pop()}
  else q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,R()*6,ch=='+'?.6:-.6,'YXZ')))}
 for(const[a,col]of[[wood,0x5b4027],[leaf,0x2f7a2a]]){const g=geom(a);g.boundingSphere=new THREE.Sphere(V(0,0,0),500);const m=new THREE.InstancedMesh(g,mat(col),60),o=new THREE.Object3D();
  for(let i=0;i<60;i++){const at=side(W,i*6+12,i%2?15:-15);o.position.set(at.x,W.H(at.x,at.z),at.z);o.rotation.y=i*2;o.scale.setScalar(.8+i%4*.15);o.updateMatrix();m.setMatrixAt(i,o.matrix)}surf(m.material,1.3,.5,.2,0);m.castShadow=true;W.scene.add(m)}}
// billboard imposters: photograph one tree, then use the picture far away
function imposters(W){W.far=W.chunks;W.chunks=[];W.imps=[];const c0=W.far[0],a=new THREE.Matrix4(),b=new THREE.Matrix4(),e=a.elements;let j=0;
 for(;j<c0.count;j++){c0.getMatrixAt(j,a);if(e[0]||e[2])break}if(j==c0.count)return;
 const y0=W.H(c0.position.x+e[12],c0.position.z+e[14]),s=Math.hypot(e[0],e[1],e[2]),shot=new THREE.Scene();shot.fog=new THREE.Fog(0,1e3,2e3);shot.add(new THREE.HemisphereLight(0xffffff,0x555555,1.3));
 for(const c of W.far){if(!c.position.equals(c0.position)||j>=c.count)continue;c.getMatrixAt(j,b);const f=b.elements;if(Math.abs(f[12]-e[12])>.01||Math.abs(f[14]-e[14])>.01)continue;
  const m=new THREE.Mesh(c.geometry,c.material);b.decompose(m.position,m.quaternion,m.scale);m.position.set(0,m.position.y-y0,0);shot.add(m)}
 const rt2=new THREE.WebGLRenderTarget(128,128),cam2=new THREE.OrthographicCamera(-6*s,6*s,12*s,0,.1,100);cam2.position.z=30;ren.setClearColor(0,0);ren.setRenderTarget(rt2);draw(shot,cam2);ren.setRenderTarget(null);ren.setClearColor(0,1);
 const pm2=new THREE.PointsMaterial({map:rt2.texture,size:20,alphaTest:.5});
 for(const c of W.far){if(c.material!==c0.material)continue;const at=[];for(let i=0;i<c.count;i++){c.getMatrixAt(i,a);if(e[0]||e[2]){const x=c.position.x+e[12],z=c.position.z+e[14];at.push(x,W.H(x,z)+6,z)}}
  const p=new THREE.Points(geom(at),pm2);p.userData.cell=c.position;p.visible=false;W.scene.add(p);W.imps.push(p)}}
const quant=g=>{for(const[n,T,k]of[['normal',Int8Array,127],['color',Uint8Array,255]]){const a=g.attributes[n];if(a&&a.array instanceof Float32Array)g.setAttribute(n,new THREE.BufferAttribute(T.from(a.array,v=>Math.max(-1,Math.min(1,v))*k),a.itemSize,true))}};
// boids
function birds(W){const m=new THREE.InstancedMesh(new THREE.ConeGeometry(.35,1.3,3).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0x14110f}),40);m.frustumCulled=false;
 W.flock=[...Array(40)].map(()=>({p:V(R()*40,30+R()*8,R()*40),v:V(R()-.5,0,R()-.5).multiplyScalar(20)}));W.birds=m;W.scene.add(m)}
const bo=new THREE.Object3D();
function flap(dt){const f=W.flock,c=V(0,0,0),av=V(0,0,0),t=TIME.value;for(const b of f){c.add(b.p);av.add(b.v)}c.divideScalar(f.length);av.divideScalar(f.length);
 const goal=V(me.mesh.position.x+Math.sin(t*.2)*40,me.mesh.position.y+24,me.mesh.position.z+Math.cos(t*.2)*40);
 f.forEach((b,i)=>{const acc=c.clone().sub(b.p).multiplyScalar(.4).addScaledVector(av.clone().sub(b.v),1.2).addScaledVector(goal.clone().sub(b.p),.2);
  for(const o of f){const d=b.p.distanceToSquared(o.p);if(o!==b&&d<9)acc.addScaledVector(b.p.clone().sub(o.p),7/(d+.2))}
  b.v.addScaledVector(acc,dt).clampLength(9,18);b.p.addScaledVector(b.v,dt);bo.position.copy(b.p);bo.lookAt(b.p.clone().add(b.v));bo.scale.set(2.4+Math.sin(t*12+i)*1.3,.3,1);bo.updateMatrix();W.birds.setMatrixAt(i,bo.matrix)});W.birds.instanceMatrix.needsUpdate=true}
// fluid simulation: advection, vorticity confinement, pressure projection
const N=40,CS=1.2,Z=()=>new Float32Array(N*N);let fu=Z(),fv=Z(),fd=Z(),gx=0,gz=0;
const texels=new Uint8Array(N*N*4).fill(255),dustTex=new THREE.DataTexture(texels,N,N);dustTex.magFilter=dustTex.minFilter=THREE.LinearFilter;
const each=f=>{for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++)f(i+j*N,i,j)};
const samp=(a,x,y)=>{x=Math.max(0,Math.min(N-1.01,x));y=Math.max(0,Math.min(N-1.01,y));const i=x|0,j=y|0,s=x-i,t=y-j,k=i+j*N;return(a[k]*(1-s)+a[k+1]*s)*(1-t)+(a[k+N]*(1-s)+a[k+N+1]*s)*t};
const shift=(a,dx,dz)=>{const b=Z();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i+dx,y=j+dz;if(x>=0&&y>=0&&x<N&&y<N)b[i+j*N]=a[x+y*N]}return b};
function fluid(dt){const nx=Math.round(me.x/CS)-N/2,nz=Math.round(me.z/CS)-N/2;if(nx!=gx||nz!=gz){const dx=nx-gx,dz=nz-gz;fu=shift(fu,dx,dz);fv=shift(fv,dx,dz);fd=shift(fd,dx,dz);gx=nx;gz=nz}
 const sx=Math.floor((me.x-Math.sin(me.h)*2.5)/CS)-gx,sz=Math.floor((me.z-Math.cos(me.h)*2.5)/CS)-gz;
 if(Math.abs(me.speed)>6)for(const o of[0,1,N,N+1]){const k=sx+sz*N+o;fd[k]=Math.min(1,fd[k]+dt*(me.drift?12:me.on?1.5:6));fu[k]+=me.vx*dt*2;fv[k]+=me.vz*dt*2}
 const curl=Z();each(k=>curl[k]=(fv[k+1]-fv[k-1]-fu[k+N]+fu[k-N])/2);
 each(k=>{const x=Math.abs(curl[k+1])-Math.abs(curl[k-1]),y=Math.abs(curl[k+N])-Math.abs(curl[k-N]),q=6*dt*curl[k]/(Math.hypot(x,y)+1e-5);fu[k]+=y*q;fv[k]-=x*q});
 for(const o of W.rocks){const i=Math.round(o.x/CS)-gx,j=Math.round(o.z/CS)-gz;if(i>0&&j>0&&i<N-1&&j<N-1){const k=i+j*N;fu[k]=fv[k]=fd[k]=0}}
 const div=Z(),p=Z();each(k=>div[k]=(fu[k+1]-fu[k-1]+fv[k+N]-fv[k-N])/2);for(let n=0;n<12;n++)each(k=>p[k]=(p[k-1]+p[k+1]+p[k-N]+p[k+N]-div[k])/4);
 each(k=>{fu[k]-=(p[k+1]-p[k-1])/2;fv[k]-=(p[k+N]-p[k-N])/2});
 const adv=a=>{const b=Z();each((k,i,j)=>b[k]=samp(a,i-fu[k]*dt,j-fv[k]*dt));return b},u=adv(fu),v=adv(fv);fd=adv(fd);fu=u;fv=v;
 each(k=>{fd[k]*=1-.6*dt;texels[k*4+3]=fd[k]*140});dustTex.needsUpdate=true;
 race.dust.forEach((m,i)=>m.position.set((gx+N/2-.5)*CS,me.y+.5+i*.6,(gz+N/2-.5)*CS))}
const build2=buildWorld;
buildWorld=(ri,seed)=>{const W=build2(ri,seed);if(ri==0||ri==4)jungle(W);if(ri==3)cave(W);skin(W);imposters(W);for(const m of W.scene.children)if(m.isMesh)quant(m.geometry);birds(W);return W};
// smashable barrels and signs, flying planks, dust layers
const start2=start;start=(r,i)=>{start2(r,i);const q=race;skin(W);fu=Z();fv=Z();fd=Z();texels.forEach((_,n)=>{if(n%4==3)texels[n]=0});
 for(let k=320;k<=352;k+=4){const at=side(W,k,k%8?6:-6),sign=k>340,m=new THREE.Mesh(sign?new THREE.BoxGeometry(1.8,1,.15):new THREE.CylinderGeometry(.6,.6,1.4,10),mat(sign?0xd8b13a:0x8a2f22));m.position.set(at.x,W.H(at.x,at.z)+(sign?1.5:.7),at.z);m.rotation.y=at.h;W.scene.add(m);W.crates.push({x:at.x,z:at.z,m})}
 q.bits=[...Array(60)].map(()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.8,.12,.2),mat(0xa8733a));m.visible=false;m.life=0;m.v=V(0,0,0);W.scene.add(m);return m});
 q.dust=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(N*CS,N*CS),new THREE.MeshBasicMaterial({map:dustTex,color:W.R.ground,transparent:true,depthWrite:false,side:2}));m.rotation.x=Math.PI/2;W.scene.add(m);return m})};
// music that hushes before danger and returns loud
let beat=0,nextNote=0,vol=.05,tense=false;
function music(dt){const a=audio.a;vol+=((tense?.004:.05)-vol)*Math.min(1,dt*(tense?4:12));while(nextNote<a.currentTime+.1){nextNote=Math.max(nextNote,a.currentTime);const o=a.createOscillator(),g=a.createGain(),low=beat%2==0;
 o.type=low?'square':'triangle';o.frequency.value=low?[55,55,65.4,49][(beat>>4)%4]:[220,261.6,329.6,392][(beat*3>>1)%4];g.gain.setValueAtTime(S.sound?vol:0,nextNote);g.gain.exponentialRampToValueAtTime(.001,nextNote+.2);o.connect(g).connect(a.destination);o.start(nextNote);o.stop(nextNote+.22);nextNote+=.15;beat++}}
const update2=update;update=dt=>{update2(dt);if(mode!='race')return;const q=race;fluid(dt);
 tense=q.trees.some(t=>t.t>=0&&t.t<2.2)||(q.idx>155&&q.idx<172)||(W.ri==3&&q.idx>232&&q.idx<250);music(dt);
 for(const o of W.crates)if(!o.m.visible&&!o.done){o.done=1;q.bits.filter(m=>m.life<=0).slice(0,10).forEach(m=>{m.life=2.5;m.visible=true;m.position.copy(o.m.position);m.v.set(me.vx*.6+R()*8-4,4+R()*6,me.vz*.6+R()*8-4)})}
 for(const m of q.bits)if(m.life>0){m.life-=dt;m.v.y-=22*dt;m.position.addScaledVector(m.v,dt);const y=W.H(m.position.x,m.position.z)+.25;if(m.position.y<y){m.position.y=y;m.v.multiplyScalar(.5);m.v.y*=-1}m.rotation.x+=dt*7;m.rotation.z+=dt*5;m.visible=m.life>0}};
// occlusion culling behind hills, level of detail by distance
const blocked=(a,x,y,z)=>{for(let i=1;i<10;i++){const k=i/10;if(W.H(a.x+(x-a.x)*k,a.z+(z-a.z)*k)>a.y+(y-a.y)*k)return true}return false};
const render2=ren.render;let tick=0,last=0;
ren.render=(s,c)=>{const dt=Math.max(0,Math.min(.05,TIME.value-last));last=TIME.value;flap(dt);
 if(tick++%15==0)for(const m of W.far)m.userData.hid=[[-70,-70],[70,-70],[-70,70],[70,70],[0,0]].every(([a,b])=>{const x=m.position.x+a,z=m.position.z+b;return blocked(c.position,x,W.H(x,z)+12,z)});
 const d=p=>Math.hypot(p.x-c.position.x,p.z-c.position.z),hid=new Set;
 for(const m of W.far){if(m.userData.hid)hid.add(m.position.x+','+m.position.z);m.visible=!m.userData.hid&&d(m.position)<230}
 for(const p of W.imps){const at=p.userData.cell;p.visible=d(at)>=230&&!hid.has(at.x+','+at.z)}
 if(tense&&mode=='race'){c.fov-=.6;c.updateProjectionMatrix()}
 render2(s,c)};
showroom();home();
