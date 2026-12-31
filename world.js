const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o});
function buildWorld(ri,seed){
 const R=REGIONS[ri];let n=seed*97+13;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
 const scene=new THREE.Scene();scene.background=new THREE.Color(R.sky);scene.fog=new THREE.Fog(R.sky,60,ri==3?220:420);
 const pts=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=130+rnd()*120;pts.push(V(Math.cos(a)*r,0,Math.sin(a)*r))}
 const N=400,path=new THREE.CatmullRomCurve3(pts,true).getSpacedPoints(N).slice(0,N);
 const coarse=path.filter((p,i)=>i%4==0);
 const dist=(x,z)=>Math.sqrt(coarse.reduce((m,p)=>Math.min(m,(p.x-x)**2+(p.z-z)**2),1e9));
 const H=(x,z)=>{let h=R.hill*(Math.sin(x*.021+seed)*Math.cos(z*.017)+.3*Math.sin(x*.05+z*.043));const d=dist(x,z);
  if(d>18)h+=Math.min(1,(d-18)/60)*R.hill*3*Math.abs(Math.sin(x*.031)*Math.sin(z*.027));return typeof lakeBed=='function'?lakeBed(x,z,h,path,R.hill,seed):h};
 const paint=(g,c)=>{const col=new THREE.Color(c),a=[];for(let i=0;i<g.attributes.position.count;i++){const k=.85+rnd()*.3;a.push(col.r*k,col.g*k,col.b*k)}g.setAttribute('color',new THREE.Float32BufferAttribute(a,3))};
 const ground=(g,c,extra)=>{paint(g,c);g.computeVertexNormals();const m=new THREE.Mesh(g,mat(0xffffff,{vertexColors:true,side:2,...extra}));m.receiveShadow=true;scene.add(m)};
 const tg=new THREE.PlaneGeometry(800,800,160,160);tg.rotateX(-Math.PI/2);const tp=tg.attributes.position;
 for(let i=0;i<tp.count;i++)tp.setY(i,H(tp.getX(i),tp.getZ(i))-.15);ground(tg,R.ground);
 const rv=[],ix=[];
 for(let i=0;i<=N;i++){const p=path[i%N],t=path[(i+1)%N].clone().sub(path[(i+N-1)%N]).normalize();
  for(const s of[-7,-2.5,2.5,7]){const x=p.x-t.z*s,z=p.z+t.x*s;rv.push(x,H(x,z)+.2,z)}
  if(i<N)for(let j=0;j<3;j++){const a=i*4+j;ix.push(a,a+1,a+4,a+1,a+5,a+4)}}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rv,3));rg.setIndex(ix);ground(rg,R.road,{polygonOffset:true,polygonOffsetFactor:-2});
 const spots=[];while(spots.length<900){const x=rnd()*700-350,z=rnd()*700-350;if(dist(x,z)>12&&spots.every(p=>(p.x-x)**2+(p.z-z)**2>64))spots.push({x,z,y:H(x,z),s:.6+rnd(),r:rnd()*6})}
 const inst=(geo,color,list,dy,extra)=>{const m=new THREE.InstancedMesh(geo,mat(color,extra),list.length),o=new THREE.Object3D();list.forEach((p,i)=>{o.position.set(p.x,p.y+dy*p.s,p.z);o.rotation.set(0,p.r,0);o.scale.setScalar(p.s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=true;scene.add(m)};
 const trees=spots.slice(0,650),C=(a,b,h,s=7)=>new THREE.CylinderGeometry(a,b,h,s),K=(r,h)=>new THREE.ConeGeometry(r,h,7);
 const T={pine:[[C(.3,.5,3),0x5a3d25,1.5],[K(2.4,5),0x1f4d2b,4.5],[K(1.8,4),0x2c6238,6.5]],cactus:[[C(.45,.5,4),0x3d7a3f,2],[C(1.3,.3,.7),0x3d7a3f,2.6]],
  snow:[[C(.3,.5,3),0x4a3526,1.5],[K(2.4,5),0x2e5148,4.5],[K(1.6,3.5),0xf4f8ff,7]],spike:[[K(1.6,9),0x6b6478,4]],
  oak:[[C(.4,.6,4),0x6b4a2e,2],[new THREE.IcosahedronGeometry(2.8,1),0x4c8c2b,5.5]],dead:[[C(.1,.5,6),0x17100d,3],[C(.05,.15,3),0x17100d,5]]}[R.plant];
 for(const[g,c,dy]of T)inst(g,c,trees,dy);
 inst(new THREE.DodecahedronGeometry(1.4),ri==1?0x9b4a2c:0x77746c,spots.slice(650),.4);
 if(ri==3)inst(new THREE.OctahedronGeometry(1),0x55ddff,spots.slice(0,60),1,{emissive:0x2299cc});
 if(ri==5)inst(C(4,4,.3,9),0xff5a10,spots.slice(0,90),.1,{emissive:0xff3300});
 const rocks=[],crates=[];
 for(let i=30;i<N-10;i+=23){const p=path[i],isRock=rnd()<.5,x=p.x+(rnd()-.5)*10,z=p.z+(rnd()-.5)*10;
  const m=new THREE.Mesh(isRock?new THREE.DodecahedronGeometry(1.3):new THREE.BoxGeometry(1.3,1.3,1.3),mat(isRock?0x5d5a55:0xb07b3c));
  m.position.set(x,H(x,z)+.7,z);m.castShadow=true;scene.add(m);(isRock?rocks:crates).push({x,z,m})}
 scene.add(new THREE.HemisphereLight(0xdfefff,0x443322,ri==3?.55:.8));
 const sun=new THREE.DirectionalLight(ri==5?0xff8855:0xffe2b8,ri==3?.5:1.1);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,far:200});scene.add(sun,sun.target);
 let snow;if(ri==2||ri==5){const a=[];for(let i=0;i<900;i++)a.push(rnd()*80-40,rnd()*30,rnd()*80-40);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));snow=new THREE.Points(g,new THREE.PointsMaterial({color:ri==2?0xffffff:0xff9955,size:.2}));scene.add(snow)}
 return{R,scene,path,N,H,dist,rocks,crates,sun,snow}}
