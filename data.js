const REGIONS=[['Greenwild Forest',0x9fc7e8,0x3f6b2f,0x8a6a44,.85,1,'pine',5],['Redstone Desert',0xf2b880,0xc8672f,0x9a6a45,.75,1.25,'cactus',6],['Frostfall Mountains',0xbcd4ee,0xe8eef5,0x8fa9bd,.55,1.5,'snow',9],['Hollowdeep Caves',0x151a2c,0x45404e,0x6a616c,.7,1.8,'spike',7],['Wildwater Plains',0x8fd0ff,0x6fa53a,0x8f7a55,.8,2.1,'oak',4],['Emberfall Volcano',0x3a130b,0x231b18,0x55433c,.7,2.6,'dead',8]]
.map(([name,sky,ground,road,grip,mult,plant,hill])=>({name,sky,ground,road,grip,mult,plant,hill}));
const PARTS={
body:'Trail Buggy:0|Ridge Runner:2500|Desert Stalker:5000|Forest Raider:8000|Mountain X:12000|Wildcat GT:18000|Inferno R:28000',
frame:'Basic:0|Reinforced:2000:8|Steel:5000:15|Rally:9000:23|Titanium:15000:32|Carbon:24000:40',
engine:'4-Cylinder:0|Sport 4-Cyl:3000:5:8|V6:7000:12:12|V8:13000:20:17|Twin Turbo V8:22000:28:23|Wild-Line V12:35000:38:30',
gearbox:'Standard:0|Sport:2000:5|Rally:5000:10|Racing:9000:16|Sequential:15000:22|Competition:23000:28',
turbo:'None:0|Small:2500:5|Sport:5000:10|Twin:10000:16|Competition:18000:23|Extreme:28000:30',
exhaust:'Standard:0|Reinforced:1500:4|Sport:3500:8|Performance:7000:12|Competition:12000:16|Titanium:20000:20',
tires:'Standard:0|Road:1500:10|Dirt:2500:15|Mud:3500:18|Rally:6000:22|Extreme Off-Road:10000:28',
brakes:'Standard:0|Sport:1500:8|Performance:4000:15|Racing:8000:22|Competition:14000:30',
aero:'None:0|Small:3000:3|Sport:7000:6|Competition:14000:10',
steering:'Standard:0|Sport:2000:8|Rally:5000:15|Extreme:10000:23',
nos:'None:0|Small:4000:15:2|Sport:8000:23:3|Racing:15000:32:4|Extreme:25000:42:5',
overclock:'None:0|Basic:6000:8:5|Advanced:12000:15:10|Extreme:22000:23:18'};
for(const k in PARTS)PARTS[k]=PARTS[k].split('|').map(s=>{const[n,c,a=0,b=0]=s.split(':');return{n,c:+c,a:+a,b:+b}});
const fresh=()=>({money:1500,own:{},eq:{},prog:[0,0,0,0,0,0],best:{},ghost:{},dmg:0,paint:'#c8391f',rim:'#c9c9c9',shadows:true,sound:true});
let S=fresh();
try{const d=JSON.parse(localStorage.wildline);if(Number.isFinite(d.money))Object.assign(S,d)}catch{}
function fix(){for(const k in PARTS){S.eq[k]??=0;S.own[k]??=[0]}}fix();
function save(){try{localStorage.wildline=JSON.stringify(S)}catch{}}
function stats(eq=S.eq){const g=k=>PARTS[k][eq[k]];return{
speed:40*(1+(g('engine').a+g('turbo').a+g('aero').a+g('overclock').a-g('nos').b)/100),
accel:15*(1+(g('engine').b+g('gearbox').a)/100),brake:30*(1+g('brakes').a/100),
grip:1+g('tires').a/100,steer:1+g('steering').a/100,
protect:(g('frame').a+g('exhaust').a)/100,boost:.25+g('nos').a/100,risk:g('overclock').b/100}}
