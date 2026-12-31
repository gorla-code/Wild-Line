const $=id=>document.getElementById(id),menu=$('menu'),hud=$('hud'),msg=$('msg');
const ren=new THREE.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));ren.toneMapping=THREE.ACESFilmicToneMapping;ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=S.shadows;document.body.prepend(ren.domElement);
const cam=new THREE.PerspectiveCamera(65,1,.1,900),resize=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',resize);resize();
let W,me,race,mode='menu',camMode=0,t0=0,sel=0,pool=[],audio;
const AI=[['Mara (balanced)','#2b6cb0',1,0,1],['Brick (aggressive)','#111111',1.03,3,1.1],['Sable (drifter)','#7b2cbf',.99,-3,.8],['Dash (speedster)','#e6b800',1.1,1,1.5],['Ozzy (wildcard)','#19a974',1,-1,1.2]];
const car=(o)=>makeCar(S.paint,S.rim,S.eq.body,S.eq.aero,o);
function showroom(){W=buildWorld(sel,sel*20+1);const p=W.path[0];me={x:p.x,z:p.z,mesh:car()};W.scene.add(me.mesh);pose(me.mesh,p.x,W.H(p.x,p.z)+.1,p.z,.6,W,0,0,0)}
function btn(label,fn,off){const b=document.createElement('button');b.textContent=label;b.disabled=!!off;b.onclick=fn;menu.append(b)}
function screen(title,back=home){menu.style.display='block';menu.innerHTML=`<h1>${title}</h1><p>Wild Credits: $${S.money}</p>`;if(title!='WILD-LINE')btn('Back',back)}
function home(){mode='menu';race=null;hud.textContent=msg.textContent='';screen('WILD-LINE');btn('Play',regions);btn('Garage and shop',garage);btn('Paint shop',paintShop);btn('Settings',settings)}
const open=r=>r==0||S.prog[r-1]>10;
function regions(){screen('Maps');REGIONS.forEach((R,r)=>btn(`${R.name} (${Math.min(11,S.prog[r])}/11)${open(r)?'':' locked'}`,()=>{sel=r;showroom();races(r)},!open(r)))}
function races(r){screen('Races',regions);for(let i=0;i<11;i++)btn(`${i<10?'Race '+(i+1):'Championship'}${S.best[r+'-'+i]?', best '+S.best[r+'-'+i].toFixed(1)+' s':''}`,()=>start(r,i),i>S.prog[r])}
function garage(){screen('Garage');const s=stats();menu.insertAdjacentHTML('beforeend',`<p>Top speed ${Math.round(s.speed*3.6)} km/h, acceleration ${s.accel.toFixed(1)}, braking ${s.brake.toFixed(0)}<br>Handling ${s.grip.toFixed(2)}, protection ${Math.round(s.protect*100)}%, damage ${Math.round(S.dmg)}%</p>`);
 const cost=Math.ceil(S.dmg*20);btn(`Repair ($${cost})`,()=>{S.money-=cost;S.dmg=0;save();garage()},!cost||S.money<cost);for(const k in PARTS)btn(`${k}: ${PARTS[k][S.eq[k]].n}`,()=>shop(k))}
function shop(k){screen(k,garage);const now=stats();PARTS[k].forEach((p,i)=>{const own=S.own[k].includes(i),s=stats({...S.eq,[k]:i}),d=Math.round((s.speed-now.speed)*3.6);
 btn(`${S.eq[k]==i?'✓ ':''}${p.n} ${own?'(owned)':'$'+p.c}${d?` ${d>0?'+':''}${d} km/h`:''}${p.a&&k!='body'?`, rating ${p.a}%`:''}`,()=>{if(!own){S.money-=p.c;S.own[k].push(i)}S.eq[k]=i;save();showroom();shop(k)},!own&&S.money<p.c)})}
function paintShop(){screen('Paint shop');for(const[k,n]of[['paint','Body color'],['rim','Rim color']]){menu.insertAdjacentHTML('beforeend',`<p><label>${n} <input type="color" id="${k}" value="${S[k]}"></label></p>`);$(k).onchange=e=>{S[k]=e.target.value;save();showroom()}}}
function settings(){screen('Settings');btn('Shadows: '+(S.shadows?'on':'off'),()=>{S.shadows=!S.shadows;ren.shadowMap.enabled=S.shadows;save();showroom();settings()});btn('Sound: '+(S.sound?'on':'off'),()=>{S.sound=!S.sound;save();settings()});
 btn('Reset save',()=>{screen('Erase all progress?',settings);btn('Yes, erase it',()=>{S=fresh();fix();save();showroom();home()})});
 menu.insertAdjacentHTML('beforeend','<p>WASD or arrows drive, Space handbrake, Shift boost, R reset, C camera, B look back, Esc pause. Gamepad works too. Progress saves automatically.</p>')}
function start(r,i){
 sel=r;W=buildWorld(r,r*20+i+1);const P=W.path,N=W.N,h=Math.atan2(P[1].x-P[0].x,P[1].z-P[0].z);
 me={x:P[0].x,z:P[0].z,y:W.H(P[0].x,P[0].z)+.1,gy:W.H(P[0].x,P[0].z)+.1,h,vx:0,vz:0,vy:0,boost:40,speed:0,mesh:car()};W.scene.add(me.mesh);
 const skill=.62+r*.06+i*.012,ais=AI.slice(0,i==10?5:4).map((a,j)=>{const boss=i==10&&j==0,m=makeCar(a[1],'#888888',boss?6:(j+r)%6,boss?3:0);W.scene.add(m);
  return{name:boss?'Champion Vex':a[0],m,s:3+j*3,off:j%2?3:-3,home:a[3],v:0,top:40*(1+r*.08+i*.01)*skill*a[2]*(boss?1.08:1),corner:a[4]*(1.7-skill),done:0}});
 const g=S.ghost[r+'-'+i],gm=g&&car(true);if(gm)W.scene.add(gm);
 race={r,i,ais,g,gm,rec:[],time:-3,idx:0,prog:0,laps:2,score:0,combo:0,comboT:0,clean:true,driftT:0,early:false,perfect:false,passed:new Set()};
 pool=[];for(let k=0;k<50;k++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.3),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));m.life=0;m.visible=false;W.scene.add(m);pool.push(m)}
 mode='race';menu.style.display='none';document.activeElement.blur();
 if(!audio){const a=new AudioContext(),o=a.createOscillator(),v=a.createGain();o.type='sawtooth';v.gain.value=0;o.connect(v).connect(a.destination);o.start();audio={a,o,v}}audio.a.resume()}
function combo(n){race.combo++;race.comboT=4;const c=race.combo,x=c>15?4:c>10?3:c>6?2:c>3?1.5:1.2;race.score+=Math.round(100*x);flash(`${n} x${x}`)}
let flashT=0;const flash=s=>{msg.textContent=s;flashT=1};
const keys={};addEventListener('keydown',e=>{keys[e.code]=1;if(race&&/Arrow|Space/.test(e.code))e.preventDefault();
 if(e.repeat)return;if(e.code=='KeyC')camMode^=1;if(e.code=='Escape'&&race&&mode!='over')pause();if(e.code=='KeyR'&&mode=='race'){const p=W.path[race.idx],q=W.path[(race.idx+1)%W.N];Object.assign(me,{x:p.x,z:p.z,h:Math.atan2(q.x-p.x,q.z-p.z),vx:0,vz:0})}});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function pause(){if(mode=='pause'){mode='race';menu.style.display='none';return}mode='pause';audio.v.gain.value=0;screen('Paused',pause);btn('Restart',()=>start(race.r,race.i));btn('Quit',home)}
function input(){const p=navigator.getGamepads?.()[0],k=(...a)=>a.some(c=>keys[c]),ax=p&&Math.abs(p.axes[0])>.15?-p.axes[0]:0;
 return{gas:k('KeyW','ArrowUp')||p?.buttons[7].value>.2,brake:k('KeyS','ArrowDown')||p?.buttons[6].value>.2,steer:(k('KeyA','ArrowLeft')?1:0)-(k('KeyD','ArrowRight')?1:0)||ax,hand:k('Space')||p?.buttons[0].pressed,boost:k('ShiftLeft','ShiftRight')||p?.buttons[1].pressed}}
function finish(){
 mode='over';audio.v.gain.value=0;const{r,i,ais,time}=race,key=r+'-'+i,place=1+ais.filter(a=>a.done).length,old=S.best[key];
 let pay=Math.round([1000,700,450,250,150,50][place-1]*REGIONS[r].mult)+(race.clean?150:0)+(race.perfect?100:0)+Math.round(race.score/20);
 if(!old||time<old){if(old)pay+=250+300;S.best[key]=time;S.ghost[key]=race.rec}
 const won=place<=(i==10?1:3);if(won&&i==S.prog[r])S.prog[r]++;S.money+=pay;save();msg.textContent='';
 screen(place==1?'You won':'Finished '+place,()=>{showroom();home()});
 menu.insertAdjacentHTML('beforeend',`<p>Time ${time.toFixed(2)} s${old?` (${time<old?'new record':'+'+(time-old).toFixed(2)+' off your best'})`:''}<br>Earned $${pay}, combo score ${race.score}, damage ${Math.round(S.dmg)}%<br>${won?'Next race unlocked.':i==10?'Win to take the championship.':'Finish in the top 3 to advance.'}</p>`);
 btn('Retry now',()=>start(r,i));if(won&&i<10)btn('Next race',()=>start(r,i+1))}
function puff(x,y,z,c){const m=pool.find(m=>m.life<=0);if(m){m.life=.7;m.visible=true;m.material.color.set(c);m.position.set(x+Math.random()-.5,y+.3,z+Math.random()-.5)}}
function update(dt){
 const q=race,P=W.path,N=W.N,i=input(),st=stats();const before=q.time;q.time+=dt;
 if(q.time<0){if(i.gas&&q.time<-.4)q.early=true;msg.textContent=Math.ceil(-q.time);i.gas=i.brake=false;i.steer=0}
 else{if(before<0){flash('GO');if(i.gas&&!q.early){q.perfect=true;me.vx=Math.sin(me.h)*12;me.vz=Math.cos(me.h)*12;flash('Perfect start')}}}
 drive(me,i,dt,W,st);
 if(i.gas&&Math.random()<st.risk*dt)S.dmg=Math.min(80,S.dmg+2);
 const hit=(x,z,r)=>(me.x-x)**2+(me.z-z)**2<r*r;
 for(const o of W.rocks)if(hit(o.x,o.z,2.3)){const d=Math.atan2(me.x-o.x,me.z-o.z);if(Math.abs(me.speed)>8){S.dmg=Math.min(80,S.dmg+Math.abs(me.speed)*.3*(1-st.protect));q.combo=0;q.clean=false;flash('Crash')}me.x=o.x+Math.sin(d)*2.4;me.z=o.z+Math.cos(d)*2.4;me.vx*=-.2;me.vz*=-.2}
  else if(!q.passed.has(o)&&hit(o.x,o.z,4.2)&&me.speed>18){q.passed.add(o);combo('Near miss')}
 for(const o of W.crates)if(o.m.visible&&hit(o.x,o.z,2.2)){o.m.visible=false;combo('Smash');for(let k=0;k<8;k++)puff(o.x,o.m.position.y,o.z,0xb07b3c)}
 q.driftT=me.drift?q.driftT+dt:0;if(q.driftT>1.2){q.driftT=0;combo('Drift')}
 q.comboT-=dt;if(q.comboT<0)q.combo=0;
 let best=q.idx,bd=1e9;for(let k=-12;k<=12;k++){const j=(q.idx+k+N)%N,d=(P[j].x-me.x)**2+(P[j].z-me.z)**2;if(d<bd){bd=d;best=j}}
 q.prog+=((best-q.idx+N*1.5)%N)-N/2;q.idx=best;
 const seg=P[0].distanceTo(P[1]);let ahead=0;
 for(const a of q.ais){
  const at=s=>P[((Math.floor(s)%N)+N)%N],f=a.s%1,p=at(a.s),n=at(a.s+1),dir=Math.atan2(n.x-p.x,n.z-p.z),far=at(a.s+9),next=at(a.s+10);
  let curve=Math.abs(Math.atan2(far.x-next.x,far.z-next.z)-Math.atan2(p.x-n.x,p.z-n.z));curve=Math.min(curve,Math.PI*2-curve);
  if(q.time>0){a.v+=Math.max(-25*dt,Math.min(13*dt,a.top/(1+curve*a.corner*.7)-a.v));a.s+=a.v*dt/seg}
  const gap=a.s-q.prog;a.off+=((Math.abs(gap)<5?(a.off>0?4.5:-4.5):a.home)-a.off)*dt*2;
  const x=p.x+(n.x-p.x)*f-Math.cos(dir)*a.off,z=p.z+(n.z-p.z)*f+Math.sin(dir)*a.off;
  pose(a.m,x,W.H(x,z)+.1,z,dir,W,a.v,0,dt);
  if(hit(x,z,2.4)){const d=Math.atan2(me.x-x,me.z-z);me.x=x+Math.sin(d)*2.45;me.z=z+Math.cos(d)*2.45;me.vx*=.97;me.vz*=.97}
  if(a.was>0&&gap<0&&q.time>3)combo('Overtake');a.was=gap;
  if(!a.done&&a.s>=N*q.laps)a.done=q.time;if(a.s>q.prog)ahead++}
 pose(me.mesh,me.x,me.y,me.z,me.h,W,me.speed,i.steer,dt);
 if(q.time>0){while(q.rec.length<q.time*10)q.rec.push([me.x,me.y,me.z,me.h].map(v=>Math.round(v*100)/100))}
 if(q.gm){const f=q.g[Math.max(0,Math.min(q.g.length-1,Math.floor(q.time*10)))];if(f)pose(q.gm,...f,W,30,0,dt)}
 if(me.drift||me.boosting||(!me.on&&me.speed>8))puff(me.x-Math.sin(me.h)*2.3,me.y,me.z-Math.cos(me.h)*2.3,me.boosting?0xff7711:me.on?0xbbbbbb:W.R.ground);
 for(const m of pool)if(m.life>0){m.life-=dt;m.position.y+=dt;m.scale.setScalar(2-m.life*1.5);m.material.opacity=Math.max(0,m.life);m.visible=m.life>0}
 audio.o.frequency.value=40+(Math.abs(me.speed)%16)*7+Math.abs(me.speed)*1.4+(me.boosting?50:0);audio.v.gain.value=S.sound?.04:0;
 flashT-=dt;if(flashT<0&&q.time>0)msg.textContent='';
 hud.textContent=`Position ${ahead+1}/${q.ais.length+1}\nLap ${Math.max(1,Math.min(q.laps,Math.floor(q.prog/N)+1))}/${q.laps}\n${Math.max(0,q.time).toFixed(1)} s\n${Math.round(Math.abs(me.speed)*3.6)} km/h\nBoost ${Math.round(me.boost)}%\nDamage ${Math.round(S.dmg)}%\nScore ${q.score}`;
 if(q.prog>=N*q.laps)finish()}
function frame(t){
 requestAnimationFrame(frame);const dt=Math.min(.05,(t-t0)/1000||0);t0=t;
 if(mode=='race')update(dt);
 const m=me.mesh.position;
 if(mode=='menu'){const a=t/9000;cam.position.set(m.x+Math.sin(a)*9,m.y+4,m.z+Math.cos(a)*9);cam.lookAt(m.x,m.y+1,m.z);if(innerWidth>700)cam.setViewOffset(innerWidth,innerHeight,-200,0,innerWidth,innerHeight);else cam.clearViewOffset()}
 else{cam.clearViewOffset();const h=me.h+(keys.KeyB?Math.PI:0),s=Math.sin(h),c=Math.cos(h),back=camMode?-.6:8+Math.abs(me.speed)*.04,target=V(m.x-s*back,m.y+(camMode?2.3:3.8),m.z-c*back);
  if(camMode||keys.KeyB)cam.position.copy(target);else cam.position.lerp(target,1-Math.exp(-9*dt));cam.lookAt(m.x+s*5,m.y+1.4,m.z+c*5);
  cam.fov+=((me.boosting?82:65)-cam.fov)*.08;cam.updateProjectionMatrix()}
 W.sun.position.set(m.x+30,m.y+50,m.z+20);W.sun.target.position.copy(m);
 if(W.snow){W.snow.position.set(m.x,m.y-((t/300)%10),m.z)}
 ren.render(W.scene,cam)}
showroom();home();requestAnimationFrame(frame);
