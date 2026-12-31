// bots: stay around you in separate slots, take racing lines, change lanes, dodge rocks
function bots(q,dt,hit){
 const P=W.path,N=W.N,seg=P[0].distanceTo(P[1]),at=s=>P[((Math.floor(s)%N)+N)%N];
 const head=s=>{const a=at(s),b=at(s+1);return Math.atan2(b.x-a.x,b.z-a.z)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 const latOf=(o,k)=>{const h=head(k),p=at(k);return-(o.x-p.x)*Math.cos(h)+(o.z-p.z)*Math.sin(h)};
 for(const o of W.rocks)if(o.k===undefined){let best=1e9;P.forEach((p,k)=>{const d=(p.x-o.x)**2+(p.z-o.z)**2;if(d<best){best=d;o.k=k}});o.lat=latOf(o,o.k)}
 const mine=latOf(me,q.idx);let ahead=0;
 for(const a of q.ais){
  const dir=head(a.s),bend=wrap(head(a.s+12)-dir),gap=a.s-q.prog;
  if(q.time>0){const pace=a.top/(1+Math.abs(wrap(head(a.s+9)-dir))*a.corner*.7),diff=a.slot+Math.sin(q.time*.25+a.ph)*5-gap;
   a.v+=lim(pace*lim(1+diff*.015,.72,diff>25?1.5:1.22)-a.v,-25*dt,14*dt);a.s+=a.v*dt/seg}
  let lat=a.lane+Math.sin(q.time*a.weave+a.ph)*2.2-lim(bend*6,-4,4);
  for(const b of q.ais)if(b!==a&&Math.abs(b.s-a.s)<3&&Math.abs(b.off-lat)<2.6)lat=b.off+(b.off>0?-3:3);
  if(Math.abs(gap)<4&&Math.abs(mine-lat)<3)lat=mine+(mine>0?-3.5:3.5);
  for(const o of W.rocks)if(((o.k-a.s)%N+N)%N<9&&Math.abs(o.lat-lat)<3)lat=o.lat+(o.lat>0?-3.8:3.8);
  const old=a.off;a.off+=(lim(lat,-5.5,5.5)-a.off)*Math.min(1,dt*3);const sway=(a.off-old)/Math.max(dt,.001);
  const p=at(a.s),n=at(a.s+1),f=a.s-Math.floor(a.s),d=head(a.s),x=p.x+(n.x-p.x)*f-Math.cos(d)*a.off,z=p.z+(n.z-p.z)*f+Math.sin(d)*a.off;
  const yaw=d+wrap(head(a.s+1)-d)*f-Math.atan2(sway,Math.max(8,a.v))+lim(bend*a.slide,-.45,.45);
  a.yaw=a.yaw===undefined?yaw:a.yaw+wrap(yaw-a.yaw)*Math.min(1,dt*8);
  pose(a.m,x,W.H(x,z)+.1,z,a.yaw,W,a.v,lim(bend*1.6-sway*.15,-1,1),dt);
  if(hit(x,z,2.4)){const h=Math.atan2(me.x-x,me.z-z);me.x=x+Math.sin(h)*2.45;me.z=z+Math.cos(h)*2.45;me.vx*=.97;me.vz*=.97}
  if(a.was>0&&gap<0&&q.time>3)combo('Overtake');a.was=gap;
  if(!a.done&&a.s>=N*q.laps)a.done=q.time;if(a.s>q.prog)ahead++}
 return ahead}
const start3=start;start=(r,i)=>{start3(r,i);race.ais.forEach((a,j)=>Object.assign(a,{slot:[11,5,-4,-9,17][j],lane:[-3.5,3.5,-1,1.5,0][j],ph:j*1.9,weave:[.5,1.1,.8,.6,1.4][j],slide:[.25,.5,1,.25,.7][j],s:4+j*3.5,off:j%2?3.5:-3.5,color:['#4ea1ff','#ff8a8a','#c86bff','#ffd500','#2ee6a0'][j]}))};
// minimap
const mini=document.createElement('canvas');mini.width=mini.height=180;mini.style.cssText='position:fixed;left:12px;bottom:12px;background:#000a;border:2px solid #e8a33d;border-radius:8px;display:none';document.body.append(mini);
function drawMap(){const g=mini.getContext('2d'),X=v=>90+v*.32;
 g.clearRect(0,0,180,180);g.strokeStyle='#cbb894';g.lineWidth=4;g.beginPath();for(const p of W.path)g.lineTo(X(p.x),X(p.z));g.closePath();g.stroke();
 const s=W.path[0],x=X(s.x),y=X(s.z);g.fillStyle='#fff';g.fillRect(x-5,y-5,10,10);g.fillStyle='#000';g.fillRect(x-5,y-5,5,5);g.fillRect(x,y,5,5);
 for(const a of race.ais){g.fillStyle=a.color;g.beginPath();g.arc(X(a.m.position.x),X(a.m.position.z),4,0,7);g.fill()}
 g.save();g.translate(X(me.x),X(me.z));g.rotate(-me.h);g.fillStyle='#ff3b1f';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,8);g.lineTo(-5,-5);g.lineTo(5,-5);g.closePath();g.fill();g.stroke();g.restore()}
const render3=ren.render;ren.render=(s,c)=>{mini.style.display=mode=='race'?'block':'none';if(mode=='race')drawMap();if(W.spin)W.spin.rotation.z+=.012;render3(s,c)};
