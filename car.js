function makeCar(color,rim,body=0,aero=0,ghost){
 const [w,l,ch,cl]=[[2,3.6,.9,1.6],[2,4,.75,1.9],[2.5,4.1,.6,1.5],[2.3,4,1,2.2],[2.2,4.2,.75,1.4],[2.2,4.4,.55,1.8],[2.5,4.6,.5,1.5]][body];
 const g=new THREE.Group(),P=mat(color,{roughness:.35,metalness:.5,flatShading:false}),D=mat(0x151515),G=mat(0x223344,{roughness:.1,metalness:.9});
 const add=(geo,m,x,y,z,parent=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!ghost;parent.add(o);return o};
 const box=(sx,sy,sz,m,x,y,z)=>add(new THREE.BoxGeometry(sx,sy,sz),m,x,y,z);
 box(w*.85,.3,l,D,0,.65,0);box(w,.5,l*.92,P,0,1,0);
 const cab=new THREE.BoxGeometry(w*.9,ch,cl),p=cab.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.82);p.setZ(i,p.getZ(i)*.7)}cab.computeVertexNormals();
 add(cab,G,0,1.25+ch/2,-.3);box(w*.76,.1,cl*.72,P,0,1.3+ch,-.3);
 box(w*.5,.14,l*.2,D,0,1.3,l*.28);box(w*1.05,.25,.25,D,0,.8,l/2);box(w*1.05,.25,.25,D,0,.8,-l/2);
 for(const s of[-1,1]){box(.4,.2,.1,mat(0xffffee,{emissive:0xffeeaa}),s*w*.32,1.05,l*.47);box(.4,.18,.1,mat(0xaa0000,{emissive:0x770000}),s*w*.32,1.05,-l*.47);
  box(.25,.2,.15,P,s*w*.56,1.55,.55);box(.18,.18,.6,mat(0x999999,{metalness:1,roughness:.3}),s*w*.25,.65,-l/2-.1)}
 if(body>1||aero){const h=1.6+aero*.12;box(w*(1+aero*.04),.1,.5,P,0,h,-l*.47);for(const s of[-1,1])box(.1,h-1.2,.15,D,s*w*.35,(h+1.2)/2,-l*.47)}
 g.wheels=[];const tire=new THREE.CylinderGeometry(.6,.6,.5,14),hub=new THREE.CylinderGeometry(.3,.3,.54,6);tire.rotateZ(Math.PI/2);hub.rotateZ(Math.PI/2);
 for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const pivot=new THREE.Group();pivot.position.set(x*w*.55,.6,z*l*.34);g.add(pivot);const spin=new THREE.Group();pivot.add(spin);
  add(tire,D,0,0,0,spin);add(hub,mat(rim,{metalness:.8,roughness:.3}),0,0,0,spin);g.wheels.push({pivot,spin,front:z>0})}
 g.rotation.order='YXZ';if(ghost)g.traverse(o=>{if(o.material)o.material=new THREE.MeshBasicMaterial({color:0x66ffff,transparent:true,opacity:.28,depthWrite:false})});
 return g}
function drive(c,i,dt,W,st){
 const on=W.dist(c.x,c.z)<8,grip=W.R.grip*st.grip*(on?1:.75),max=st.speed*(on?1:.65)*(1-S.dmg*.004);
 let vf=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);
 c.h+=i.steer*1.8*st.steer*(i.hand?1.5:1)*Math.max(-1,Math.min(1,vf/10))*(1-Math.min(.45,Math.abs(vf)/150))*dt;
 const sin=Math.sin(c.h),cos=Math.cos(c.h);vf=c.vx*sin+c.vz*cos;let vs=c.vx*cos-c.vz*sin;
 const boosting=i.boost&&c.boost>1&&i.gas;
 if(i.gas&&vf<max)vf+=st.accel*dt;if(boosting){if(vf<max*(1+st.boost))vf+=st.accel*(1+st.boost*3)*dt;c.boost-=30*dt}
 if(i.brake)vf=Math.max(-12,vf-(vf>0?st.brake:8)*dt);
 if(!i.gas||vf>max)vf*=1-.35*dt;
 vs*=Math.exp(-(i.hand?1.2:7*Math.min(1,grip))*dt);
 c.drift=Math.abs(vs)>3.5&&vf>10;c.boost=Math.min(100,c.boost+(c.drift?18:3)*dt);
 c.vx=sin*vf+cos*vs;c.vz=cos*vf-sin*vs;c.x=Math.max(-390,Math.min(390,c.x+c.vx*dt));c.z=Math.max(-390,Math.min(390,c.z+c.vz*dt));
 const gy=W.H(c.x,c.z)+.1;c.vy-=28*dt;c.y+=c.vy*dt;if(c.y<=gy){c.vy=Math.max(-2,Math.min(12,(gy-c.gy)/dt));c.y=gy}c.gy=gy;
 c.speed=vf;c.on=on;c.boosting=boosting}
function pose(m,x,y,z,h,W,v,steer,dt){
 const s=Math.sin(h),c=Math.cos(h),pitch=Math.atan2(W.H(x+s*2,z+c*2)-W.H(x-s*2,z-c*2),4),roll=Math.atan2(W.H(x+c,z-s)-W.H(x-c,z+s),2);
 m.position.set(x,y,z);m.rotation.set(-pitch,h,roll+steer*v*.0015);
 for(const w of m.wheels){w.spin.rotation.x+=v*dt/.6;if(w.front)w.pivot.rotation.y=steer*.4}}
