set -eu
cd "$(dirname "$0")"
. ./tools.sh
tmp=$(mktemp -d)
trap 'rm -f "$tmp/gmtest.js" "$tmp/gmtest.cjs"; rmdir "$tmp"' EXIT
# Stub the GPU, canvas, keyboard and audio for deterministic simulation checks.
cat > "$tmp/gmtest.js" <<'JS'
import assert from 'node:assert/strict'
const stub=new Proxy(function(){return stub},{get:(t,k)=>k==='setTargetAtTime'?v=>{assert(Number.isFinite(v));ramps++}:k==='createImageData'?(x,y)=>({data:new Uint8Array(x*y*4)}):k==='getContext'?()=>stub:stub})
let ramps=0
class AudioContext{
 constructor(){return new Proxy({sampleRate:12000,currentTime:1,createBuffer:()=>({getChannelData:()=>new Float32Array(36000)})},{get:(obj,k)=>obj[k]??stub})}
}
const boxels={}
const document={createElement:()=>({getContext:()=>stub}),getElementById:k=>boxels[k]??={style:{},firstElementChild:stub,getContext:()=>stub}}
const innerWidth=1300,innerHeight=700,devicePixelRatio=1,addEventListener=()=>{},requestAnimationFrame=()=>{},localStorage={setItem(k,v){this[k]=v}}
JS
sed -e 's/const renderer=new T.WebGLRenderer.*/const renderer=stub/' -e 's/probe.update(renderer,scene);//' game.js >> "$tmp/gmtest.js"
cat >> "$tmp/gmtest.js" <<'JS'
start()
for(let j=0;j<6;j++)frame(16*(j+1))
console.log('cars',cars.length,'scene',scene.children.length)
assert(ramps>0)
let engineTest={id:4,spec:models[4],v:0}
for(let i=0;i<200;i++){engineTest.v=i*.29;transmission(engineTest,.02,true)}
assert.equal(engineTest.gear,6)
engineTest.v=0
for(let i=0;i<100;i++)transmission(engineTest,.02,false)
assert.equal(engineTest.gear,1)
assert(cars.filter(onDuty).length>=10)
assert(distance(closestOfficer(),player)<15)
assert(closestOfficer().beacons.length===2)
let first=player
player.x=8;player.z=-26;switchCar();assert.equal(player,foot)
foot.x=14;interact();assert.equal(mode,'vault')
for(let d of vault.seq)vaultKey(dirs[d])
assert(vault.choice);vaultKey('KeyE');assert.equal(loot,700);assert.equal(heat,2)
for(let a of cars.filter(a=>a.mode==='cop')){a.x=460;a.z=0}
chase(7);assert.equal(money,950)
foot.x=14;foot.z=-136;interact();assert.equal(mode,'shop');shopIndex=6;buy();assert.equal(money,450);assert.equal(JSON.parse(localStorage['port-sol-1']).owned[6],0)
clock+=1;let aa=player;aa.v=33;bump(aa,0,1,.2,aa.spec.length-aa.spec.width);assert(aa.damage>40)
let maxD=0;aa.body.traverse(o=>{if(!o.userData.original)return;const orig=o.userData.original.attributes.position.array;o.geometry.attributes.position.array.forEach((p,i)=>{assert(Number.isFinite(p));maxD=Math.max(maxD,Math.abs(orig[i]-p))})})
assert(maxD>.5);console.log('crumple',maxD)
repair(aa);assert.equal(aa.damage,0)
aa.v=0;aa.x=15;aa.z=136;aa.fuel=10;interact();assert.equal(aa.fuel,100)
startRun(sites[8]);for(let p of race.points){Object.assign(player,p);progress()}
assert(!race)
for(let j=0;j<200;j++)frame(100+j*16)
assert(cars.every(c=>Number.isFinite(c.x+c.z+c.v)))
bank(sites[4])
for(let d of vault.seq)vaultKey(wasd[d])
vaultKey('Space')
for(let d of vault.seq)vaultKey(wasd[d])
assert.equal(heat,3);assert.equal(loot,1200)
const patrol=cars.find(a=>a.mode==='cop')
patrol.x=player.x;patrol.z=player.z;player.v=0
const cash=money;chase(3.1);assert.equal(loot,0);assert.equal(money,cash-25)
let crossings=0
for(let i=0;i<1350;i++){
 clock+=.02
 for(let p of people){pedestrian(p,.02);if(p.cross&&!p.wait)crossings++}
 for(let c of cars)if(c.mode==='traffic')ai(c,.02)
}
assert(crossings>0)
assert(people.every(p=>Number.isFinite(p.x+p.z)))
console.log('Audio ramps',ramps,'moving cars',cars.filter(c=>c.mode==='traffic'&&c.v>1).length,'walking',people.length)
// Sight lost behind a full building, then regain sight before payout.
amnesty=0;player.x=2;player.z=23;player.v=32
const observer=closestOfficer()
Object.assign(observer,{x:2,z:5})
chase(.016)
assert.equal(heat,1)
clearPatrol();quickChase();assert(challenge&&heat===2)
assert.equal(cars.filter(a=>a.mode==='cop').length,2)
let balance=money
for(let a of cars.filter(a=>a.mode==='cop'))Object.assign(a,{x:92,z:25})
chase(2);assert(hidden===2)
Object.assign(closestOfficer(true),{x:2,z:0});chase(.02);assert.equal(hidden,0)
for(let a of cars.filter(a=>a.mode==='cop'))Object.assign(a,{x:92,z:25})
chase(6.1);assert.equal(money,balance+300);assert(!heat&&!challenge)
assert(cars.some(c=>c.mode==='patrol'))
assert.equal(first.id,8)
assert.equal(showroom.length,15)
assert(!showroom.includes(7))
for(let id of [8,9,10,11,12,13,14,15]){
 let a=cars.find(c=>c.id===id)
 assert(a&&a.spec.price<=250)
 transmission(a,.02,true);assert(Number.isFinite(a.rpm))
}
command('KeyK');assert.equal(mode,'look')
command('ArrowRight');command('ArrowDown');command('ArrowLeft');command('Enter')
assert.equal(mode,'');assert.deepEqual(JSON.parse(localStorage['port-sol-look']),[1,1,1,0])
assert.equal(seatedHero.parent,player.g)
player.v=0;switchCar();assert.equal(player,foot)
document.pointerLockElement=screenCanvas
mouseLook({movementX:150,movementY:100});assert(pitchLook>.3)
document.pointerLockElement=null
Object.assign(foot,{h:0,x:92,z:32})
keys.ShiftLeft=true;keys.KeyW=true
for(let i=0;i<60;i++)walk(.012)
assert.equal(foot.v,34)
keys.ShiftLeft=keys.KeyW=false
for(let i=0;i<25;i++)walk(.012)
assert.equal(foot.v,0)
keys.KeyD=true;walk(.012);assert(foot.strafe>0&&foot.h===0)
command('KeyK');command('ArrowRight');command('Escape');assert.equal(outfit[0],1)
keys.KeyD=false
command('Space')
let height=0
for(let i=0;i<150;i++){walk(.008);height=max(height,foot.y)}
assert(height>1.9&&foot.y===0)
command('KeyN');assert.equal(mode,'atlas');command('KeyQ');command('KeyN');assert(!mode)
const mc=cars.find(c=>c.id===12&&c.mode==='parked')
foot.x=mc.x;foot.z=mc.z;switchCar();assert.equal(player,mc)
mc.v=0;mc.damage=0;command('KeyV')
assert.equal(mc.x,east-46)
keys.KeyW=true
let peak=0
for(let i=0;i<1850;i++){
 clock+=.008;drive(mc,.008);peak=max(peak,mc.v)
 assert(!accident&&mc.damage===0)
 assert(mc.z>=north-76.01&&mc.z<=south+76.01)
}
console.log('Speed strip',peak*3.6,mc.x,mc.z,mc.h)
assert(Math.round(peak*3.6)===500)
keys.KeyW=false
for(let [x,z,h] of [[west,46,-PI/2],[east,46,PI/2],[184,north,0],[184,south,PI]]){
 Object.assign(mc,{x,z,h,v:139,slide:0,turn:0,steer:0})
 for(let i=0;i<220;i++){
  mc.x+=sin(mc.h)*mc.v*.008+cos(mc.h)*mc.slide*.008
  mc.z+=-cos(mc.h)*mc.v*.008+sin(mc.h)*mc.slide*.008
  softEdge(mc,.008)
 }
 assert(mc.z>=north-76.01&&mc.z<=south+76.01&&mc.x<=east+76.01&&mc.x>=west-76.01)
 assert(mc.damage===0)
}
const wall={x:0,z:-3.5,c:1,s:0,w:10,d:1}
function ram(speed){
 clock+=1
 Object.assign(mc,{x:0,z:0,h:0,v:speed,turn:0,slide:0})
 sync(mc,.016);follow(.016);resolve(mc,null,wall)
}
const wallet=money
ram(39)
assert(mc.broken&&accident&&!accident.lethal)
assert(fragments.filter(f=>f.owned).length>8)
aftermath(.03);accident.time=2.4;aftermath(.01);command('Enter')
assert(!accident&&!mc.broken&&mc.damage===0&&money===wallet&&fragments.length===0)
ram(58);assert(accident.lethal);accident.time=2.4;aftermath(.01);command('KeyR')
assert(!accident&&player===mc)
clock+=2
Object.assign(mc,{x:0,z:0,h:0,v:120,slide:1,turn:0})
resolve(mc,null,{x:1.93,z:0,c:1,s:0,w:1,d:10})
assert(!accident&&mc.v>115&&mc.damage===0)
let truck=cars.find(c=>c.id===11)
Object.assign(truck,{x:0,z:-5.29,h:0,v:0,turn:0,slide:0})
mc.v=21;mc.slide=0
resolve(mc,truck)
assert(truck.v>0&&mc.v<truck.v)
assert(abs(masses[12]*(mc.v-21)+masses[11]*truck.v)<.001)
active=false;clearPatrol();command('KeyL')
const tesla=player
assert(tesla.id===14&&tesla.flight)
const tickAir=n=>{
 for(let i=0;i<n;i++){
 clock+=.01;drive(tesla,.01);sync(tesla,.01);follow(.01)
 assert(Number.isFinite(tesla.alt+tesla.v+cam.position.y))
 }
 sound();hud()
}
tickAir(510);assert(tesla.alt>100&&cam.position.y>tesla.alt)
assert(tesla.jets.visible&&!tesla.blob.visible)
command('KeyF');assert(player===tesla)
keys.KeyW=keys.KeyD=true;tickAir(86);assert(tesla.h>.5&&tesla.v>16&&tesla.bank<-.1)
keys.KeyD=keys.KeyW=false;keys.Space=true;tickAir(150)
assert(tesla.alt>130);keys.Space=false;keys.ShiftLeft=true;tickAir(110);keys.ShiftLeft=false
assert(tesla.alt<135)
const roof=colliders.find(b=>b.top>65)
Object.assign(tesla,{x:roof.x,z:roof.z,alt:112,v:0,lift:0})
command('KeyL');tickAir(900)
console.log('Rooftop landing',tesla.alt,tesla.x,tesla.z)
assert(!tesla.flight&&tesla.alt===0&&!skyFloor(tesla.x,tesla.z))
assert(!tesla.jets.visible&&tesla.blob.visible)
command('KeyL');tickAir(250);tesla.fuel=0;tickAir(700)
assert(tesla.alt===0&&!tesla.flight)
active=false;clearPatrol();command('KeyZ')
const zonda=player
assert.equal(zonda.id,15)
assert.equal(zonda.x,east-46)
keys.KeyW=true
let remaining=0
for(let i=0;i<2700;i++){
 clock+=.004;drive(zonda,.004)
 if(zonda.v>=1000/3.6){remaining=zonda.z-north;break}
}
console.log('Pagani peak',zonda.v*3.6,'runway left',remaining)
assert.equal(Math.round(zonda.v*3.6),1000)
assert(!accident&&zonda.damage===0)
keys.KeyW=false;keys.KeyS=true
for(let i=0;i<2500&&zonda.v>0;i++){clock+=.004;drive(zonda,.004)}
console.log('Stopped with',zonda.z-north,'m remaining')
assert(zonda.z>north&&zonda.v<=0&&!accident&&zonda.damage===0)
keys.KeyS=false
command('KeyV');keys.KeyW=true
for(let i=0;i<3500;i++){
 clock+=.004;drive(zonda,.004)
 assert(zonda.z>=north-76.01&&!accident&&zonda.damage===0)
}
keys.KeyW=false
const driver=cars.find(b=>b.mode==='traffic')
const block=cars.find(b=>b.mode==='parked')
function stage(a,x,z){
 Object.assign(a,{x,z,h:0,v:0,slide:0,turn:0,reverse:0,stuck:0,pass:null,delay:0,waiting:false,damage:0,last:-10,steer:0,fuel:100})
}
stage(driver,922.12,-319);stage(block,922.12,-332)
driver.dest={x:922.12,z:-368}
stage(player,932,-310)
clock=180
let passed=false
for(let i=0;i<500;i++){
 clock+=.02;ai(driver,.02)
 if(driver.pass)passed=true
}
console.log('Pass',passed,driver.x,driver.z,driver.damage)
assert(passed&&driver.z<block.z-6&&!driver.damage)
const patch=[...soil.values()].flat().find(b=>b.x>700&&b.z>0&&b.z<300&&b.r>30)
stage(player,patch.x,patch.z)
assert.equal(wheelSurface(player),1)
assert.equal(wheelSurface({...player,x:patch.x+34.5}),.5)
assert.equal(wheelSurface({...player,x:patch.x+46}),0)
keys.KeyW=true
function surfaceSpeed(x){
 stage(player,x,patch.z)
 player.v=28
 for(let i=0;i<40;i++){clock+=.01;drive(player,.01)}
 return player.v
}
const turfV=surfaceSpeed(patch.x),pavedV=surfaceSpeed(patch.x+46)
console.log('Grass vs paved',turfV,pavedV)
assert(turfV<28&&pavedV>28)
keys.KeyW=false
const post=poles.find(b=>!b.down&&b.sign)
stage(player,post.x,post.z+player.spec.length+.12)
player.v=2;contacts(player)
assert(!post.down&&player.v<1)
stage(player,post.x,post.z+player.spec.length+.12)
player.v=21;contacts(player)
assert(post.down&&player.damage>0&&player.v>0&&player.v<21&&!post.sign.visible)
for(let i=0;i<200;i++)updatePoles(.02)
assert(falling.find(f=>f.p===post).landed)
stage(player,922,-300);player.v=18
const walker=people[0]
Object.assign(walker,{x:922,z:-313,jump:null,scan:0,cross:false})
for(let i=0;i<36;i++){clock+=.02;player.z-=.36;pedestrian(walker,.02)}
assert(walker.jump&&abs(walker.g.position.x-player.x)>player.spec.width)
assert.equal(walker.g.position.x,walker.x)
assert.equal(walker.g.position.z,walker.z)
stage(player,922,-307)
Object.assign(walker,{x:922,z:-313,jump:null,cross:true,wait:false,target:931})
const beforeThanks=money
heat=0;race=null;pedestrian(walker,.02)
assert.equal(money,beforeThanks+10)
console.log('Signals, pedestrian dodge and yield passed')
const fleet=cars.filter(a=>a.mode==='traffic'||a.mode==='patrol')
const origins=fleet.map(a=>({x:a.x,z:a.z,max:0,wait:0,travel:0}))
for(let i=0;i<1600;i++){
 clock+=.04
 for(const p of people)pedestrian(p,.04)
 for(const [index,a] of fleet.entries()){
  const o=origins[index]
  ai(a,.04)
  o.travel+=distance(a,o)
  o.x=a.x;o.z=a.z
  o.wait=abs(a.v)<.6?o.wait+.04:0
  o.max=max(o.max,o.wait)
 }
}
const longestStop=max(...origins.map(o=>o.max)),shortestTrip=min(...origins.map(o=>o.travel))
console.log('64s traffic',fleet.length,'longest stop',longestStop,'shortest trip',shortestTrip)
assert(longestStop<22&&shortestTrip>80)
// Late contact redirects walkers while preserving normal vehicle physics.
const laneX=east-46
for(const [v,slide,dx,dz,dt] of [[1000/3.6,0,0,5,.04],[-12,0,0,-3,.09],[0,36,-2,0,.06],[2,0,0,player.spec.length+.39,.02]]){
 Object.assign(walker,{x:laneX,z:500,jump:null,scan:Infinity})
 stage(player,laneX+dx,500+dz)
 player.v=v;player.slide=slide
 drive(player,dt)
 assert(walker.jump?.recoil&&!occupied(walker.x,walker.z))
 assert.equal(walker.g.position.x,walker.x)
 assert.equal(walker.g.position.z,walker.z)
 assert(v?player.v*v>0:player.slide*slide>0)
 const motion=[player.x,player.z,player.v,player.slide,player.h,player.turn]
 walker.x=laneX+10
 stage(player,laneX+dx,500+dz)
 player.v=v;player.slide=slide
 drive(player,dt)
 assert.deepEqual([player.x,player.z,player.v,player.slide,player.h,player.turn],motion)
}
stage(player,laneX,504)
player.v=24
Object.assign(walker,{x:laneX+player.spec.width+.36,z:500,jump:null})
for(let i=0;i<40;i++)drive(player,.01)
assert(player.v>20&&player.z<496&&!walker.jump)
const crowd=people.slice(0,3)
for(const [i,p] of crowd.entries())Object.assign(p,{x:laneX+(i-1)*.7,z:500,jump:null,scan:Infinity,cross:true,wait:true})
stage(player,laneX,500+player.spec.length+.39)
player.v=12;keys.KeyW=true
drive(player,.01)
assert(crowd.every(p=>p.jump?.recoil))
for(let i=0;i<75;i++){
 clock+=.01
 for(const p of crowd)pedestrian(p,.01)
 drive(player,.01)
 assert(player.v>11&&crowd.every(p=>!occupied(p.x,p.z)))
}
keys.KeyW=false
assert(player.z<497)
for(let i=0;i<130;i++)for(const p of crowd)if(p.jump)pedestrian(p,.01)
assert(crowd.every(p=>!p.jump&&p.z===500))
console.log('Pedestrian deflection, uninterrupted movement and recovery passed')
const counts={signal:128,streetlight:112,floodlight:138,sign:4,umbrella:55}
for(const [kind,count] of Object.entries(counts)){
 const posts=poles.filter(p=>p.kind===kind)
 assert.equal(posts.length,count)
 for(const p of posts)assert(colliders.includes(p))
 const p=posts.find(p=>!p.down&&people.every(o=>distance(o,p)>10)&&cars.every(o=>distance(o,p)>10)&&colliders.every(b=>b===p||abs(b.x-p.x)>b.w+1.5||abs(b.z-p.z)>b.d+7))
 stage(player,p.x,p.z+player.spec.length+p.d+.01)
 player.v=kind==="umbrella"?.8:2
 drive(player,.025)
 assert(!p.down&&player.v<.5,kind+' slow bump')
 player.v=-3;drive(player,.02)
 assert(player.v<0&&player.z>p.z+player.spec.length+p.d,kind+' reverse away')
 stage(player,p.x+player.spec.width+p.w+.06,p.z+4)
 player.v=20
 for(let n=0;n<39;n++)drive(player,.01)
 assert(!p.down&&player.v>16&&player.damage===0,kind+' close pass')
 stage(player,p.x,p.z+4)
 player.v=1000/3.6
 clock+=1
 drive(player,.034)
 assert(p.down&&player.damage>0&&player.v<260,kind+' swept impact')
 assert(falling.find(f=>f.p===p).g.children.length===p.model.children.length+Number(!!p.sign))
 if(p.flare)assert(!p.flare.visible)
 const matrix=new T.Matrix4()
 for(const {batch} of p.batches){
  batch.getMatrixAt(p.index,matrix)
  assert.equal(matrix.determinant(),0)
 }
 if(p.pool){pools.getMatrixAt(p.index,matrix);assert.equal(matrix.determinant(),0)}
 for(let n=0;n<180;n++)updatePoles(.02)
 stage(player,p.x,p.z+4)
 player.v=20
 for(let n=0;n<39;n++)drive(player,.01)
 assert(player.v>16&&player.damage===0&&player.z<p.z-2,kind+' fallen post clearance')
 console.log(kind,count,'impacts and clearances passed')
}
console.log('All game checks passed')
JS
"$builder" "$tmp/gmtest.js" --bundle --platform=node --outfile="$tmp/gmtest.cjs"
node "$tmp/gmtest.cjs"
