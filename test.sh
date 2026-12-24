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
sed -e 's/const renderer=new T.WebGLRenderer.*/const renderer=stub/' game.js >> "$tmp/gmtest.js"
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
chase(.2);assert(seenNow&&hidden===0)
foot.x=-9;chase(7);assert.equal(money,950);assert.equal(sites[0].reserve,500)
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
assert.equal(mode,'prison');assert.equal(player,foot);assert.equal(sentence.charge,'Bank robbery')
assert.equal(sentence.seconds,15);assert.equal(sentence.bag,1200)
for(let key of ['KeyR','Escape','KeyF','KeyV','KeyJ','KeyU','KeyP'])command(key)
assert.equal(mode,'prison')
serveTime(14.9);assert(sentence);serveTime(.2)
assert(!sentence&&!heat&&player===aa&&distance(player,prison)<10)
console.log('Robbery sentence and vehicle release passed')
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
assert.equal(showroom.length,28)
assert.deepEqual(models.map(m=>m.name.split(' ')[0]),[
 'MINI','Toyota','Jeep','Volkswagen','Chevrolet','Audi','Rimac','Dodge',
 'Lamborghini','Ferrari','Ford','Ford','McLaren','BMW','Tesla','Pagani','GMC','Subaru','Mazda','Mercedes-Benz','Bugatti','Honda','ThrustSSC','Yangwang','Honda','Ferrari','Rolls-Royce','McLaren','Rolls-Royce'
])
assert(!showroom.includes(7))
for(let id of [8,9,10,11,12,13,14,15,16,17,18,19,20,21]){
 let a=cars.find(c=>c.id===id)
 assert(a&&a.spec.price<=250)
 transmission(a,.02,true);assert(Number.isFinite(a.rpm))
}
assert.deepEqual(outfit,footballLook)
command('KeyK');assert.equal(mode,'look')
command('ArrowRight')
command('ArrowRight');command('ArrowDown');command('ArrowLeft');command('Enter')
assert.equal(mode,'');assert.deepEqual(JSON.parse(localStorage['port-sol-look']),[1,2,6,0])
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
assert(Math.round(peak*3.6)===367)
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
const counts={signal:128,streetlight:112,floodlight:138,sign:4,umbrella:55,palm:palms.length+2*islandPalmsPerSide+emberPalms,pine:pines.length,evergreen:evergreens.length}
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
 if(p.pool){pools.getMatrixAt(p.slot,matrix);assert.equal(matrix.determinant(),0)}
 for(let n=0;n<180;n++)updatePoles(.02)
 if(p.tree){
  const tree=falling.find(f=>f.p===p)
  assert(tree.landed&&tree.g.scale.equals(p.scale))
  assert(V(0,1,0).applyQuaternion(tree.g.quaternion).z<-.95)
 }
 stage(player,p.x,p.z+4)
 player.v=20
 for(let n=0;n<39;n++)drive(player,.01)
 assert(player.v>16&&player.damage===0&&player.z<p.z-2,kind+' fallen post clearance')
 if(p.tree){
  for(let n=0;n<650;n++)updatePoles(.05)
  assert(p.down,kind+' stays down nearby')
  stage(player,p.x+110,p.z)
  updatePoles(.02)
  assert(!p.down&&falling.every(f=>f.p!==p))
  p.batches[0].batch.getMatrixAt(p.index,matrix)
  assert(matrix.determinant()>0)
  stage(player,p.x,p.z+player.spec.length+p.d+.01)
  player.v=30/3.6
  drive(player,.02)
  assert(p.down,kind+' 30 km/h knockdown')
 }
 console.log(kind,count,'impacts and clearances passed')
}
// Glass can break, but the reinforced slab must stop both hits.
const lobby=colliders.find(b=>b.walls&&b.x===29&&b.z===-26)
const frontPane=lobby.walls.find(p=>!p.alongX&&p.x<lobby.x&&p.z>lobby.z)
const startX=lobby.x-lobby.w-player.spec.length+.1
stage(player,startX,frontPane.z)
Object.assign(player,{h:PI/2,v:89/3.6})
clock++
contacts(player)
assert(!frontPane.down&&player.x<startX)
assert(pushBox(frontPane.x,frontPane.z,.35,lobby))
stage(player,startX,frontPane.z)
Object.assign(player,{h:PI/2,v:27})
for(let i=0;i<125;i++){clock+=.01;drive(player,.01);debris(.01)}
assert(player.x+player.spec.length<=lobby.x-lobby.foundation.w+.001&&player.v<=0)
assert(frontPane.down&&pushBox(frontPane.x,frontPane.z,.35,lobby))
assert.equal(lobby.walls.filter(p=>p.down).length,1)
stage(player,startX,frontPane.z)
Object.assign(player,{h:PI/2,v:18})
drive(player,.01)
assert(player.x+player.spec.length<=lobby.x-lobby.foundation.w+.001&&player.v<=0)
const paneMatrix=new T.Matrix4()
glazing.getMatrixAt(frontPane.index,paneMatrix)
assert.equal(paneMatrix.determinant(),0)
assert(fragments.some(f=>f.o.geometry===splinter))
for(let i=0;i<210;i++)debris(.02)
assert(!fragments.some(f=>f.o.geometry===splinter))
console.log('Glass breakage, repeat foundation impacts and shard cleanup passed')
clearPatrol();race=null;money=250
stage(player,15,46)
interact();assert.equal(mode,'supply')
command('ArrowUp');command('Enter')
assert(gear.turbo&&money===50)
command('Enter');assert.equal(money,50)
command('ArrowUp');command('Enter')
assert(!gear.brakes&&money===50)
command('Escape');assert.equal(mode,'')
command('KeyU');assert.equal(mode,'supply')
command('ArrowDown');command('ArrowDown');command('Enter')
assert(gear.shoes&&money===10)
const receipt=JSON.parse(localStorage['port-sol-1'])
assert.deepEqual(receipt.gear,{turbo:true,shoes:true})
assert.equal(receipt.money,10);assert.deepEqual(receipt.owned,owned)
command('KeyU');assert.equal(mode,'')
player=foot;Object.assign(foot,{x:0,z:0,v:0,h:0,y:0,strafe:0})
keys.KeyW=keys.ShiftLeft=true
for(let i=0;i<80;i++)walk(.01)
assert.equal(foot.v,45)
console.log('Store purchases, balance, ownership and sprint upgrade passed')
player=aa;stage(player,2,23)
Object.assign(closestOfficer(),{x:2,z:18})
amnesty=0;reportDamage(player)
assert.equal(heat,1);assert.equal(offense,'Property damage')
switchCar();assert.equal(player,foot)
Object.assign(closestOfficer(true),{x:foot.x,z:foot.z-4})
chase(3.1)
assert.equal(sentence.seconds,5);assert.equal(sentence.fine,10);assert.equal(money,0)
frame(lastFrame+3000);assert.equal(sentence.seconds,2)
frame(lastFrame+2100)
assert(!sentence&&mode===''&&player===foot&&avatar.visible)
assert(distance(player,prison)<7&&!colliders.some(b=>!b.down&&pushBox(player.x,player.z,.35,b)))
console.log('Witnessed damage, countdown and release on foot passed')
money=500;command('KeyO');assert.equal(mode,'shop')
shopIndex=0;tint=2;shop();command('Enter')
const personal=player
assert.equal(owned[0],2);assert.equal(money,465)
command('KeyI')
assert(player===foot&&inGarage(foot.x,foot.z)&&closestCar()===personal)
assert.equal(distance(personal,bays[0]),0)
command('KeyF');assert.equal(player,personal)
command('KeyY');command('KeyF');command('KeyE')
assert.equal(mode,'home');assert.equal(avatar.parent,room)
keys.KeyW=true;indoorFrame(.05);assert(avatar.position.z<3)
command('KeyR');assert.equal(solar,.38)
command('KeyE');assert.equal(avatar.parent,scene)
assert.equal(people.filter(p=>p.house).length,15)
owned[9]=3;restoreGarage();restoreGarage()
assert.equal(cars.filter(c=>c.owned===9).length,1)
assert.equal(distance(cars.find(c=>c.owned===9),bays[showroom.indexOf(9)]),0)
console.log('Garage parking, dealership, home and saved collection passed')
const targetTree=poles.find(p=>p.tree&&!p.down)
Object.assign(foot,{x:targetTree.x,z:targetTree.z+1.1,h:0})
command('KeyU');gearIndex=stock.findIndex(i=>i.id==='pick');command('Enter');command('Escape')
const earnings=money
for(let j=0;j<3;j++){
 command('KeyX')
 for(let n=0;n<65;n++)updatePick(.01)
 assert.equal(!!targetTree.down,j===2)
}
assert.equal(money,earnings+15)
clearPatrol();bank(banks[1])
for(let i=0;i<3;i++)vaultKey(dirs[(vault.seq[0]+1)%4])
assert(!vault&&heat===3&&loot===0&&banks[1].cool>clock)
console.log('Pickaxe, timber earnings and three-strike bank lockout passed')
clearPatrol()
command('Tab');assert.equal(mode,'inventory')
command('ArrowUp');command('Enter');assert.equal(equipped,null)
assert.equal(JSON.parse(localStorage['port-sol-1']).equipped,null)
command('ArrowDown');command('Enter');command('Tab')
assert.equal(equipped,'pick');assert.equal(mode,'')
Object.assign(foot,{x:home.x,z:home.z})
updateDoors(1);assert.equal(houses[0].open,1)
Object.assign(foot,{x:gate.x,z:gate.z-5})
updateDoors(1.2);assert(gate.down&&houses[0].open===0)
Object.assign(foot,{x:15,z:-26})
updateDoors(1.2)
assert(!gate.down&&entrances.some(e=>e.open===1))
assert(pushBox(gate.x,gate.z,.35,gate))
console.log('Inventory equipment and automatic doors passed')
command('KeyZ');assert(player===foot&&onPitch(foot))
assert(distance(foot,ball)<1.65)
for(let i=0;i<2;i++){
 foot.z=center.z+(i?-1:1);foot.h=i?PI:0
 command('KeyE')
 for(let j=0;j<150;j++){clock+=.01;playBall(.01)}
 assert(keepers[i].ready>clock&&keepers[i].model.visible)
 assert.equal(goals[i],0)
 assert(i?ballVelocity.z<0:ballVelocity.z>0)
 resetBall()
 foot.h=i?PI-.12:.12
 command('KeyE')
 for(let j=0;j<180;j++){clock+=.01;playBall(.01)}
 assert.equal(goals[i],1)
 clock+=2.1;playBall(.01);assert.equal(distance(ball,center),0)
}
ball.x=center.x+19.8;ballVelocity.x=9;playBall(.01)
assert(ballVelocity.x<0)
console.log('Soccer goals, kickoffs and touchline rebound passed')
money=3500;command('KeyU')
assert.equal(stock.length,27)
assert.equal(new Set(stock.map(i=>i.id)).size,stock.length)
for(let n=1;n<categories.length;n++){
 command('ArrowRight');assert.equal(category,n)
 for(const i of catalog()){
  assert(i.cat===n&&icons[i.id]&&stock[gearIndex]===i)
  const before=money,price=gear[i.id]?0:i.price
  command('Enter');assert.equal(money,before-price)
  command('Enter')
  if(isSupply(i)){
   assert.equal(quantity(i.id),2);assert.equal(money,before-price*2)
  }else{
   assert(gear[i.id]);assert.equal(money,before-price)
  }
  command('ArrowDown')
 }
}
assert.equal(equipped,'titanium')
assert(stock.filter(i=>!isSupply(i)).every(i=>JSON.parse(localStorage['port-sol-1']).gear[i.id]))
assert(supplies.every(i=>JSON.parse(localStorage['port-sol-1']).bag[i.id]===2))
assert.equal(ballCover.material.color.getHex(),0xffba18)
command('Escape')
resetBall();Object.assign(foot,{x:center.x,z:center.z+2,h:0,y:0,vy:0})
shoot();assert.equal(ballVelocity.z,-27.5)
command('Space');walk(.05);command('Space');assert(foot.airJump&&foot.vy===8.35)
walk(.05);const rising=foot.vy;command('Space');assert.equal(foot.vy,rising)
const treeToCut=poles.find(p=>p.tree&&!p.down)
Object.assign(foot,{x:treeToCut.x,z:treeToCut.z+1.2,h:0,y:0,vy:0})
const cashBeforeCut=money
swingPick();for(let i=0;i<61;i++)updatePick(.01)
assert(treeToCut.down&&money===cashBeforeCut+25)
player=personal
stage(player,east-46,500)
player.mode='player';keys.KeyW=keys.ShiftLeft=true
for(let i=0;i<301;i++)drive(player,.01)
assert.equal(nitro,0)
keys.KeyW=keys.ShiftLeft=false
for(let i=0;i<905;i++)drive(player,.01)
assert.equal(nitro,3)
repair(player);clock++
crush(player,0,1,10)
assert(abs(player.damage-8*(.68+.33)*.65)<.001)
follow(.01);assert.equal(headlights.distance,70)
{
 const traffic=cars.find(c=>c.mode==='traffic')
 solar=4.5;lighting();sync(player,0);sync(traffic,0);follow(.01)
 assert(roadSpots.every(l=>l.intensity>0&&l.distance===70))
 assert(headlights.position.distanceTo(rightHeadlight.position)>1)
 assert(traffic.beams.every(b=>b.visible))
 player.fronts[0].userData.smashed=true;sync(player,0);follow(.01)
 assert(!headlights.intensity&&rightHeadlight.intensity>0&&!player.beams[0].visible)
 player.fronts[0].userData.smashed=false
 solar=1;lighting();sync(player,0);sync(traffic,0);follow(.01)
 assert(roadSpots.every(l=>!l.intensity)&&traffic.beams.every(b=>!b.visible))
 console.log('Independent headlights, traffic beams and daylight shutoff passed')
}
console.log('Shop categories, receipts, soccer gear, air jump, tools and car upgrades passed')
clearPatrol();player=foot
const branch=banks[0]
Object.assign(foot,{x:branch.x,z:branch.z,h:PI/2,y:0,v:0,strafe:0})
branch.reserve=1200;branch.cool=0
bank(branch)
for(const dir of vault.seq)vaultKey(dirs[dir])
assert(vault.choice)
frame(lastFrame+6100)
assert(!vault&&loot===0&&heat===3&&branch.reserve===1200)
clearPatrol();branch.cool=0
bank(branch)
for(const dir of vault.seq)vaultKey(dirs[dir])
vaultKey('KeyE')
assert.equal(branch.reserve,500)
for(let j=0;j<400&&!sentence;j++){clock+=.01;updateGuard(branch,.01)}
assert(sentence&&sentence.charge==='Detained by bank security')
assert.equal(loot,0);assert.equal(branch.reserve,1200)
serveTime(11)
for(let j=0;j<240;j++){clock+=.01;updateGuard(branch,.01)}
assert(branch.guard.position.x>branch.x+5)
console.log('Guard lockdown, interception, cash recovery and return passed')
const lampTest=fixtures.find(f=>f.post?.kind==='streetlight'&&!f.post.down)
Object.assign(foot,{x:lampTest.x,z:lampTest.z,y:0,h:0})
solar=4.5;lighting();follow(.01);illuminate()
assert(headlights.intensity>0&&headlights.target.position.z<foot.z)
assert(localLights[0].intensity>0&&localLights[0].position.x===lampTest.x)
lampTest.post.down=true;illuminate()
assert(!localLights.some(l=>l.intensity&&l.position.x===lampTest.x&&l.position.z===lampTest.z))
solar=1;lighting();follow(.01);illuminate()
assert(headlights.intensity===0&&localLights.every(l=>!l.intensity))
console.log('Automatic flashlight, streetlight knockdown and daylight shutoff passed')
kickoff()
const startRival=rival.position.clone(),vistaGoals=goals[1]
for(let j=0;j<150;j++){clock+=.01;playBall(.01)}
assert(rival.visible&&rival.position.equals(startRival))
foot.x+=6
for(let j=0;j<1200&&!restart&&!keepers[1].ready;j++){clock+=.01;playBall(.01)}
assert(goals[1]===vistaGoals+1||keepers[1].ready>clock)
resetBall();clock+=2.1
rival.position.set(ball.x,.06,ball.z-.45)
ballVelocity.set(0,0,-19);playBall(.01)
assert(ballVelocity.z>0&&rivalTouch>clock)
kickoff();clock+=2.1
foot.x=center.x;foot.z=center.z+2.4
rival.position.set(center.x,.06,center.z-.8)
tackle()
const firstSlide=slideEnd
for(let j=0;j<18;j++){clock+=.01;walk(.01);playBall(.01)}
assert(wonBall&&ballVelocity.z<0&&rivalReady>clock&&foot.g.position.y<0)
clock+=.4;walk(.01);tackle()
assert.equal(slideEnd,firstSlide)
assert.equal(foot.g.position.y,0)
clock+=1;ball.x+=6;tackle();playBall(.01)
assert(tackling()&&!wonBall)
console.log('Slide tackle, recovery, cooldown and miss passed')
foot.z=center.z+45;playBall(.01)
assert(!rival.visible&&!rivalShadow.visible&&keepers.every(k=>!k.model.visible&&!k.shadow.visible))
console.log('Vista kickoff delay, attack, goal and defensive block passed')
function useFromBag(id){
 if(!mode)command('Tab')
 assert.equal(mode,'inventory')
 selection=inventoryItems().findIndex(i=>i.id===id)
 assert(selection>=0)
 command('Enter')
}
useFromBag('fuelCan');assert.equal(quantity('fuelCan'),2)
command('Tab');player=personal;player.fuel=100
useFromBag('fuelCan');assert.equal(quantity('fuelCan'),2)
player.fuel=21;useFromBag('fuelCan')
assert.equal(player.fuel,71);assert.equal(quantity('fuelCan'),1)
player.damage=80;useFromBag('repairKit');assert.equal(player.damage,0)
useFromBag('nitroShot');assert(runningEffect('nitroShot'))
useFromBag('nitroShot');assert.equal(quantity('nitroShot'),1)
command('Tab');player=foot
for(let id of ['energy','moon','wax','flare','popper'])useFromBag(id)
assert.equal(mode,'');updateFlare()
assert(flareGlow.visible&&flareLight.intensity>0&&fragments.length>=54)
assert(supplies.every(i=>JSON.parse(localStorage['port-sol-1']).bag[i.id]===1))
clock+=61;updateFlare()
assert(!flareGlow.visible&&supplies.every(i=>!runningEffect(i.id)))
console.log('Supply stacks, invalid uses, timed effects and saved counts passed')
{
gear.titanium=true;equipped='titanium'
function swingTest(key='KeyX'){
 clock+=.7;command(key)
 for(let n=0;n<65;n++)updatePick(.01)
}
const tower=colliders.find(b=>b.walls&&b.top>60&&b.walls.every(p=>!p.down))
const windowPane=tower.walls.find(p=>p.z>tower.z&&p.alongX&&abs(p.x-tower.x)<3)
const remaining=colliders.find(b=>b!==tower&&b.walls&&b.top>60)
Object.assign(foot,{x:windowPane.x,z:windowPane.z+1,h:0,y:0})
swingTest()
assert(windowPane.down&&!tower.down&&Number.isFinite(foot.v))
for(let i=0;i<4;i++)swingTest()
assert(!tower.down&&pushBox(tower.x,tower.z,.35,tower))
swingTest()
assert(tower.down&&tower.walls.every(p=>p.down)&&!pushBox(tower.x,tower.z,.35,tower))
const erased=p=>p.object?!p.object.visible:p.buffer.array.subarray(p.start*3,(p.start+p.count)*3).every(x=>!x)
assert(tower.parts.length>5&&tower.parts.every(erased)&&remaining.parts.some(p=>!erased(p)))
const post=poles.find(p=>!p.tree&&!p.down&&!onPitch(p))
Object.assign(foot,{x:post.x,z:post.z+1,h:0});swingTest();swingTest();assert(post.down)
Object.assign(foot,{x:gate.x,z:gate.z-1,h:PI});swingTest();swingTest();updateDoors(2)
assert(gate.down&&!shutter.visible)
const testCar=cars.find(a=>a.owned===9);repair(testCar)
Object.assign(foot,{x:testCar.x-sin(testCar.h)*(testCar.spec.length+1),z:testCar.z+cos(testCar.h)*(testCar.spec.length+1),h:testCar.h})
for(let i=0;i<3;i++)swingTest()
assert(testCar.damage===100&&!accident)
const goalPost=colliders.find(b=>b.w===.075&&b.z===center.z+28)
Object.assign(foot,{x:goalPost.x,z:goalPost.z-1,h:PI})
for(let i=0;i<3;i++)swingTest('KeyH')
assert(goalPost.down&&goalPost.parts.every(erased))
console.log('Pickaxe glass, demolition, street fixture, shutter, car and goalpost passed')
}
clearPatrol();money=1200
assert.equal(bays.length,showroom.length+1)
for(const id of [16,17,18,19,20,21]){
 const balance=money
 shopIndex=id;tint=2;shop();buy()
 assert.equal(player.id,id);assert.equal(money,balance-models[id].price)
 assert.equal(JSON.parse(localStorage['port-sol-1']).owned[id],2)
 assert(player.wheels.every(w=>w.position.y===(id===16?.42:.35)))
 assert(Number.isFinite(masses[id]))
 const bought=player
 visitGarage()
 assert.equal(distance(bought,bays[showroom.indexOf(id)]),0)
}
console.log('Six new vehicles, saved purchases and dedicated garage spaces passed')
{
 const previous=player,falconPrice=aircraft[0].price
 money=falconPrice-1
 command('Digit1');assert.equal(mode,'hangar')
 command('Enter');assert(!gear.falcon&&money===falconPrice-1&&player===previous)
 command('Escape')
 for(const [key,origin] of [['KeyO','shop'],['KeyU','supply']]){
  command(key);command('Digit1');assert.equal(mode,'hangar')
  command('Escape');assert.equal(mode,origin);command('Escape')
 }
 money=falconPrice+20
 command('KeyU');command('Digit1');command('Enter')
 assert.equal(money,20);assert(JSON.parse(localStorage['port-sol-1']).gear.falcon)
 const falcon=activeJet
 assert(player===falcon&&falcon.phase==='Runway')
 keys.KeyW=true
 for(let j=0;j<600;j++){clock+=.01;flyJet(.01)}
 keys.KeyW=false
 assert(falcon.alt>42&&falcon.phase==='Flight')
 const heading=falcon.h
 keys.KeyA=true;keys.Space=true
 for(let j=0;j<70;j++){clock+=.01;flyJet(.01)}
 keys.KeyA=keys.Space=false
 assert(falcon.h<heading&&falcon.bank>0&&falcon.alt>75)
 update(.01);sound();hud();render()
 command('KeyL')
 assert.equal(falcon.phase,'Approach')
 for(let j=0;j<6000&&falcon.phase!=='Parked';j++)flyJet(.01)
 assert.equal(falcon.phase,'Parked')
 assert.equal(falcon.alt,0);assert.equal(falcon.v,0)
 assert.equal(falcon.x,east-46)
 assert(falcon.z>north&&falcon.z<south)
 command('KeyF');assert(player===previous&&!falcon.g.visible)
 command('Digit1');assert(player===falcon&&money===20)
 command('KeyF');assert(player===previous)
 console.log('Aircraft shop, insufficient funds, saved ownership and free reuse passed')
 console.log('F-16 takeoff, bank, climb, runway landing and return passed')
}
{
 money=250;shopIndex=22;tint=1;shop();command('Enter')
 const ssc=player
 assert.equal(ssc.spec.name,'ThrustSSC');assert.equal(money,0)
 assert.equal(JSON.parse(localStorage['port-sol-1']).owned[22],1)
 command('KeyV');keys.KeyW=true
 for(let i=0;i<3600&&ssc.v<ssc.spec.speed;i++){clock+=.004;drive(ssc,.004)}
 assert.equal(Math.round(ssc.v*3.6),1228)
 console.log('ThrustSSC peak',ssc.v*3.6,'km/h with',ssc.z-north,'m left')
 keys.KeyW=false;keys.KeyS=true
 for(let i=0;i<3000&&ssc.v>0;i++){clock+=.004;drive(ssc,.004)}
 keys.KeyS=false
 console.log("ThrustSSC stop",ssc.v,ssc.z-north,ssc.damage,ssc.rpm,!!accident)
 assert(ssc.v<=0&&ssc.z>north&&!accident&&!ssc.damage&&Number.isFinite(ssc.rpm))
 visitGarage();assert.equal(distance(ssc,bays[showroom.indexOf(22)]),0)
 switchCar();assert.equal(player.id,22)
 console.log('ThrustSSC braking, parking and re-entry passed')
}
{
 money=250;shopIndex=23;tint=0;shop();command('Enter')
 const u9=player
 assert.equal(u9.spec.name,'Yangwang U9 Xtreme');assert.equal(money,0)
 assert.equal(JSON.parse(localStorage['port-sol-1']).owned[23],0)
 command('KeyV');keys.KeyW=true
 for(let i=0;i<2000&&u9.v<u9.spec.speed;i++){clock+=.005;drive(u9,.005)}
 assert.equal(Math.round(u9.v*3.6),496)
 keys.KeyW=false;keys.KeyS=true
 for(let i=0;i<2000&&u9.v>0;i++){clock+=.005;drive(u9,.005)}
 keys.KeyS=false
 assert(u9.v<=0&&u9.z>north&&!accident&&!u9.damage&&Number.isFinite(u9.rpm))
 visitGarage();assert.equal(distance(u9,bays[showroom.indexOf(23)]),0)
 switchCar();assert.equal(player.id,23)
 console.log('U9 Xtreme purchase, 496 km/h run, braking and garage re-entry passed')
}
{
 const prior=player
 money=250;command('Digit2')
 assert.equal(jetIndex,1);assert(!gear.su57&&gear.falcon)
 command('ArrowLeft');assert.equal(jetIndex,0)
 command('ArrowRight');command('Enter')
 assert.equal(player.spec.short,'Su-57');assert.equal(money,0)
 assert(JSON.parse(localStorage['port-sol-1']).gear.su57)
 assert.equal(activeJet.plume.children.length,4)
 keys.KeyW=true
 for(let j=0;j<920;j++)flyJet(.01)
 keys.KeyW=false
 assert.equal(player.v,235);assert(player.alt>80)
 command('KeyL')
 for(let j=0;j<6000&&player.phase!=='Parked';j++)flyJet(.01)
 command('KeyF');assert(player===prior)
 command('Digit2');assert.equal(player.spec.short,'Su-57');command('KeyF')
 command('Digit1');assert.equal(player.spec.short,'F-16');command('KeyF')
 command('KeyK');command('Digit1');command('Enter');assert.deepEqual(outfit,footballLook)
 console.log('Su-57 purchase, flight, landing, separate jet ownership and football kit passed')
}
{
 const previous=player
 money=250;command('Digit3');assert.equal(jetIndex,2)
 command('ArrowRight');assert.equal(jetIndex,3)
 command('ArrowRight');assert.equal(jetIndex,4)
 command('ArrowRight');assert.equal(jetIndex,5)
 command('ArrowRight');assert.equal(jetIndex,0)
 command('ArrowLeft');assert.equal(jetIndex,5)
 command('ArrowLeft');assert.equal(jetIndex,4)
 command('ArrowLeft');assert.equal(jetIndex,3)
 command('ArrowLeft');assert.equal(jetIndex,2)
 command('Enter');assert.equal(player.engines.length,6)
 assert.equal(money,0);assert(JSON.parse(localStorage['port-sol-1']).gear.an225)
 assert(player.ramp.visible&&player.hinge.rotation.x>1.5)
 const lastPallet=player.loads[2]
 assert(lastPallet.position.z< -20)
 command('KeyE')
 for(let i=0;i<300;i++)flyJet(.01)
 assert(lastPallet.position.y>.3&&player.v===0)
 for(let i=0;i<400;i++)flyJet(.01)
 assert.equal(player.cargo,3)
 assert(!player.ramp.visible&&player.hinge.rotation.x===0&&lastPallet.parent===player.freight)
 command('KeyH');follow(.01);hud();assert(player.holdView);command('KeyH')
 keys.KeyW=true
 for(let j=0;j<2100;j++)flyJet(.01)
 keys.KeyW=false
 assert.equal(player.v,190);assert(player.alt>40)
 command('KeyE');assert.equal(player.cargo,2);assert.equal(freightDrops.length,1)
 assert(freightDrops[0].pallet===lastPallet)
 for(let j=0;j<600;j++)fallCargo(.1)
 assert.equal(freightDrops.length,0)
 command('KeyL')
 for(let j=0;j<7000&&player.phase!=='Parked';j++)flyJet(.01)
 assert.equal(player.cargo,2)
 command('KeyE');for(let j=0;j<700;j++)flyJet(.01)
 assert.equal(player.cargo,0);assert(player.loads.every(p=>p.position.z< -16))
 const plane=player
 command('KeyF');assert(player===previous)
 assert(plane.delivery.parent===scene&&plane.delivery.children.length===2)
 command('Digit3');command('KeyQ')
 assert(player.transport&&player.loads[0]===previous.g&&!cars.includes(previous))
 keys.KeyW=true
 for(let j=0;j<2000;j++)flyJet(.01)
 keys.KeyW=false
 assert.equal(player.phase,'Flight');assert.equal(player.cargo,1)
 command('KeyE');assert.equal(player.cargo,1)
 command('Digit5')
 for(let j=0;j<7000&&player.phase!=='Parked';j++)flyJet(.01)
 command('KeyF');assert(player===activeJet)
 command('KeyE');for(let j=0;j<700;j++)flyJet(.01)
 const delivered=player.z-19.5
 command('KeyF');assert(player===previous&&player.g.parent===scene&&player.g.scale.x===1)
 assert.equal(player.z,delivered);assert.equal(cars.filter(c=>c===previous).length,1)
 assert(onIsland(player));command('Digit5');assert(!onIsland(player))
 console.log('An-225 flight, cargo drop, landing and return passed')
}
for(const id of [24,25,26,27,28]){
 money=250;shopIndex=id;shop();buy()
 assert.equal(player.id,id);assert.equal(money,250-models[id].price)
 assert.equal(player.wheels.length,id===24?2:4)
 sync(player,.01);if(id===24||id===25)assert(player.racer.visible)
 assert.equal(JSON.parse(localStorage['port-sol-1']).owned[id],tint)
 if(id===24){
  keys.KeyD=true;player.v=10;drive(player,.01);keys.KeyD=false
  assert(player.bank<0&&Number.isFinite(player.bank))
  player.v=player.bank=0
 }
 speedStrip();keys.KeyW=true
 for(let i=0;i<2200&&player.v<player.spec.speed;i++)drive(player,.005)
 assert.equal(player.v,player.spec.speed);assert(Number.isFinite(player.bank||0))
 if(id===27){
  assert.equal(Math.round(player.v*3.6),341)
  assert(Number.isFinite(player.rpm))
  sync(player,.1);assert.equal(player.airBrake.rotation.x,-.22)
  player.acc=-10;sync(player,.3);assert.equal(player.airBrake.rotation.x,-.98)
  assert.equal(abs(displayCar(id).getObjectByName('airBrake').rotation.x),0)
 }
 keys.KeyW=false;keys.KeyS=true
 for(let j=0;j<2000&&player.v>0;j++)drive(player,.005)
 keys.KeyS=false
 assert(!player.damage&&player.v<=0)
 if(id===27){sync(player,.4);assert.equal(abs(player.airBrake.rotation.x),0)}
 visitGarage();switchCar();assert.equal(player.id,id)
 console.log(player.spec.name,'purchase, driving and garage passed')
}
{
 const car=player,before=money
 command('Digit4');assert.equal(mode,'solar')
 for(const [x,y] of scanPoints){
  Object.assign(solarPass,{x,y})
  for(let i=0;i<14;i++)solarFrame(.1)
 }
 assert.equal(money,before+150)
 command('KeyF');assert(!mode&&player===car)
 assert.equal(islandX,-920-2000)
 assert.equal(east-46-islandX,4346)
 assert(ocean.position.x-ocean.scale.x/2<islandX-1200&&ocean.position.x+ocean.scale.x/2>=west-95)
 assert.equal(district(-920,46),'Open Water')
 assert(hangars.every(b=>b.x===islandX+86))
 command('Digit5');assert(onIsland(player)&&!loose(player.x,player.z)&&!skyFloor(player.x,player.z))
 softEdge(player,.01);assert(onIsland(player))
 atlas();command('KeyN');command('Digit5');assert(!onIsland(player))
 for(const key of ['Digit5','KeyL']){
  command('Digit1');assert.equal(player.island,key==='KeyL')
  keys.KeyW=true
  for(let i=0;i<600;i++)flyJet(.01)
  keys.KeyW=false
  command(key);assert.equal(player.phase,'Approach');assert(player.length>4346)
  for(let i=0;i<8000&&player.phase!=='Parked';i++)flyJet(.01)
  assert.equal(player.phase,'Parked');command('KeyF')
  assert(player===foot&&onIsland(player)===(key==='Digit5'))
 }
 console.log('Parker solar survey and Palm Key round trip passed')
}
{
 money=250;command('Digit6');assert.equal(jetIndex,3);command('Enter')
 assert(player.spec.bomber&&JSON.parse(localStorage['port-sol-1']).gear.spirit)
 assert.equal(money,0);command('KeyQ');assert.equal(player.rounds,6)
 keys.KeyW=true;for(let i=0;i<750;i++)flyJet(.01)
 keys.KeyW=false;assert(player.alt>40);assert.equal(player.phase,'Flight')
 command('KeyE');assert.equal(player.rounds,6)
 command('KeyQ');command('KeyQ');assert.equal(player.rounds,5)
 assert.equal(bombs.length,1)
 keys.KeyB=true;follow(.01);assert(cam.position.distanceTo(bombs[0].body.position)<40);keys.KeyB=false
 for(let i=0;i<400;i++)updateBombs(.01)
 assert(bombs[0].time>0&&bombs[0].puffs.length>0)
 for(let i=0;i<850;i++)updateBombs(.01)
 assert.equal(bombs.length,0)
 command('KeyL')
 for(let i=0;i<8000&&player.phase!=='Parked';i++)flyJet(.01)
 assert.equal(player.phase,'Parked');command('KeyF')
 assert(player===foot)
 console.log('B-2 purchase, takeoff, Q bomb release and blast and landing passed')
}
{
 money=250;command('Digit7');assert.equal(jetIndex,4);command('Enter')
 assert.equal(money,25);assert.equal(player.spec.key,'starfighter')
 assert(JSON.parse(localStorage['port-sol-1']).gear.starfighter)
 keys.KeyW=true
 for(let i=0;i<900;i++)flyJet(.01)
 assert.equal(player.phase,'Flight');assert.equal(player.v,260)
 assert(player.alt>100&&player.wheels.scale.y<.03&&player.plume.visible)
 keys.KeyW=false;command('Digit5')
 for(let i=0;i<8000&&player.phase!=='Parked';i++)flyJet(.01)
 assert.equal(player.phase,'Parked');command('KeyR');assert(hangars[4].stored)
 updateDoors(2);updateDoors(4);command('KeyE')
 assert(player.island&&player.spec.key==='starfighter'&&!hangars[4].stored)
 command('KeyF')
 console.log('F-104 purchase, top speed, landing and H05 pickup passed')
}
{
 command('Digit1');keys.KeyW=true
 for(let i=0;i<600;i++)flyJet(.01)
 keys.KeyW=false;command('Digit5')
 for(let i=0;i<8000&&player.phase!=='Parked';i++)flyJet(.01)
 command('KeyR')
 assert(player===foot&&hangars[0].tow&&hangars[0].stored)
 for(let i=0;i<520;i++)updateDoors(.01)
 assert(!hangars[0].tow)
 gear.gulfstream=true
 for(const b of hangars){
  Object.assign(foot,{x:b.x-12,z:b.z});updateDoors(2)
  assert.equal(nearbyHangar(),b)
  assert(b.open===1&&b.gate.down&&!pushBox(b.x,b.z,.35,b.gate))
  if(!b.stored)command('KeyE')
  assert(b.stored&&!b.hull.down&&!b.wings.down)
  const plane=aircraftModel(b.i)
  assert(plane.g.visible&&plane.g.position.x===b.x+19)
  assert.equal(plane.g.position.z,b.z)
  assert(b.wings.d<b.gate.d)
  foot.x=islandX;updateDoors(2)
  assert(!b.gate.down&&pushBox(b.x,b.z,.35,b.gate))
 }
 const saved=JSON.parse(localStorage['port-sol-1']).hangars
 assert.deepEqual(saved,aircraft.map(a=>a.key))
 for(const b of hangars)setStored(b,false)
 restoreHangars(saved)
 assert(hangars.every(b=>b.stored))
 for(const b of hangars){
  Object.assign(foot,{x:b.x-10,z:b.z});updateDoors(2);command('KeyE')
  assert(player===aircraftModel(b.i)&&player.island&&!b.stored&&b.hull.down)
  command('KeyF');assert(player===foot)
 }
 assert.deepEqual(JSON.parse(localStorage['port-sol-1']).hangars,[])
 console.log('Palm Key doors, towing, six stored aircraft, reload and retrieval passed')
}
{
 const tree=poles.find(p=>!p.down&&p.tree&&onIsland(p))
 const drop={body:group(scene,tree.x,.12,tree.z)}
 detonate(drop)
 assert(tree.down&&drop.puffs.length)
 drop.body.removeFromParent()
}
{
 command('Digit8')
 assert.equal(district(player.x,player.z),'Palm Key City')
 assert(!loose(player.x,player.z))
 assert.equal(cityStops.length,5)
 assert(cityStops.every(s=>s.block&&s.marker))
 assert(people.some(p=>p.promenade)&&cars.some(c=>onIsland(c)&&c.mode==='traffic'))
 command('KeyQ');assert.equal(sites[destination],cityStops[1])
 const tune=cityStops[0]
 Object.assign(player,{x:tune.x,z:tune.z,v:0})
 delete gear.steering
 money=84;command('KeyE');assert.equal(mode,'upgrade')
 partIndex=workshopParts.findIndex(p=>p.id==='steering')
 command('Enter');assert(!gear.steering&&money===84)
 money=100;command('Enter');command('Enter')
 assert(gear.steering&&money===15&&JSON.parse(localStorage['port-sol-1']).gear.steering)
 command('Escape');command('Digit9');assert.equal(mode,'upgrade');command('Escape')
 Object.assign(player,{x:cityStops[1].x,z:cityStops[1].z})
 money=250;command('KeyE');assert.equal(mode,'shop')
 shopIndex=0;command('Enter');assert(onIsland(player))
 command('Digit5');assert(!onIsland(player))
 console.log('Palm Key City services, shop, receipts and island delivery passed')
}
{
 // The limousine keeps the Phantom's width and height with a longer cabin.
 const size=id=>new T.Box3().setFromObject(shell(id)).getSize(V()),limo=size(28),phantom=size(26)
 assert(abs(limo.z-phantom.z-2.8)<.05&&abs(limo.x-phantom.x)<.05&&abs(limo.y-phantom.y)<.12)
 const parked=cars.filter(c=>c.id===28&&c.owned===undefined)
 assert(parked.some(c=>onEmber(c))&&parked.some(c=>!fieldAt(c)))
 assert(abs(parked[0].wheels[1].position.z-3.165)<.01)
 console.log('Stretch limousine body and parking passed')
}
{
 // Ember Isle: exactly 4,000 m away, reachable from every kind of travel.
 assert.equal(islandX-emberX,4000);assert.equal(airfields[1].x-airfields[2].x,4000)
 assert.equal(district(emberX+2000,46),'Open Water')
 clearPatrol();race=null;mode='';muted=false
 player=cars.find(a=>a.id===8);Object.assign(player,{damage:0,fuel:100,flight:false})
 command('KeyM');assert(onEmber(player)&&!onIsland(player)&&!muted)
 assert(!loose(player.x,player.z)&&!skyFloor(player.x,player.z)&&onEmber(sites[destination]))
 for(const s of [0,1,2,0]){assert(sites[destination]===emberStops[s]);command('KeyQ')}
 update(.01);hud();atlas();command('KeyN')
 command('KeyJ');assert(!heat)
 for(const s of emberStops)assert(!colliders.some(b=>!b.down&&pushBox(s.x,s.z,1,b)))
 for(let i=0;i<40;i++){
  const a=i*PI/20,x=crater.x+crater.road*cos(a),z=crater.z+crater.road*sin(a)
  assert(!loose(x,z)&&!colliders.some(b=>pushBox(x,z,2.5,b)))
  assert(colliders.some(b=>pushBox(crater.x+60*cos(a),crater.z+60*sin(a),1,b)))
 }
 for(let r=0;r<76;r+=3)assert(skyFloor(crater.x+r,crater.z)>=craterHeight(r))
 // The coast holds a car driven straight out to sea.
 Object.assign(player,{x:emberX+215,z:-60,h:PI/2,v:40})
 for(let i=0;i<900;i++){keys.KeyW=true;drive(player,.01)}
 keys.KeyW=false;assert(emberRadius(player.x,player.z)<290)
 player.v=0;command('KeyR');assert(onEmber(player))
 command('Digit5');assert(onIsland(player));command('KeyM');assert(onEmber(player))
 command('KeyM');assert.equal(fieldAt(player),0)
 command('Comma');assert(muted);command('Comma');assert(!muted)
 // Buy the G700, fly to Ember, step out and fly home from its runway.
 delete gear.gulfstream;money=250;command('Digit0');assert.equal(jetIndex,5);command('Enter')
 assert(gear.gulfstream&&money===0&&player.spec.luxury)
 const plane=player
 command('KeyM');assert.equal(plane.phase,'Runway')
 for(const [key,field] of [['KeyM',2],['Digit5',1],['KeyM',2],['KeyL',0]]){
  if(!activeJet)command('Digit0')
  keys.KeyW=true;for(let i=0;i<900;i++)flyJet(.01);keys.KeyW=false
  assert.equal(plane.phase,'Flight')
  command('KeyH');assert(plane.holdView);follow(.01)
  command(key);assert.equal(plane.phase,'Approach');assert(plane.holdView)
  let t=0;while(plane.phase!=='Parked'&&t<90){flyJet(.01);t+=.01}
  assert.equal(plane.phase,'Parked');assert.equal(plane.x,airfields[field].x);assert.equal(plane.alt,0);assert(t<60)
  hud();command('KeyF');assert.equal(fieldAt(player),field);assert.equal(fieldAt(sites[destination]),field)
 }
 // A flying Roadster descends and touches down on the island.
 const roadster=cars.find(c=>c.id===14)
 if(player!==foot)player.mode='parked'
 player=roadster;Object.assign(player,{mode:'player',x:0,z:40,h:0,v:0,fuel:100,damage:0,flight:false})
 command('KeyL');assert(player.flight);command('KeyM');assert(onEmber(player)&&player.landing)
 for(let i=0;i<4000&&player.flight;i++)fly(player,.01)
 assert(!player.flight&&onEmber(player));command('KeyM')
 console.log('Ember Isle travel, G700 round trip and Roadster landing passed')
}
{
 for(const s of stations){
  for(const row of [s.kick,s.snare,s.hat,s.bass,s.stab])if(row)assert.equal(row.length,16)
  for(const line of s.tunes){
   assert.equal(line.length%(16*4),0)
   for(const n of line)assert(n==='.'||Number.isFinite(s.scale[n]))
  }
  for(let i=0;i<512;i++)radioStep(s,i,1+i*.1)
 }
 player=cars.find(a=>a.id===8);player.damage=0;mode='';station=0
 for(const want of [1,2,3,0]){command('Period');assert.equal(station,want);assert.equal(localStorage['port-sol-radio'],want);sound()}
 player=foot;command('Period');assert.equal(station,0);sound()
 console.log('Car radio passed')
}
{
 // Light copies stand in for far cars only, and never hide damage.
 const near=cars.find(c=>c!==player&&!c.flight&&!c.broken),keep={x:near.x,z:near.z,damage:near.damage}
 near.g.visible=true;near.damage=0;near.distant=false
 near.x=cam.position.x;near.z=cam.position.z+20;chooseCars();assert(near.body.visible&&!near.far.visible)
 near.z=cam.position.z+80;chooseCars();assert(!near.body.visible&&near.far.visible&&near.wheels.every(w=>!w.visible))
 distantCars(true);distantCars(false);assert(near.far.visible&&!near.shade.visible)
 near.damage=20;chooseCars();assert(near.body.visible&&!near.far.visible)
 Object.assign(near,keep)
 const size=g=>g.attributes.position.count
 assert([...lightCars.values()].every(([a,b,c,full])=>size(a)+size(b)+size(c)<size(full)*.6))
 // The surroundings in the paint refresh one side per frame.
 captureFace=0;for(let i=0;i<6;i++){assert(captureFace===i);refreshCapture()}
 assert(captureFace===6&&ground.visible&&skyU.pinned.value===1)
 console.log('Light cars and spread reflections passed')
}
{
 // The obstacle tiles must find everything a full search finds, in order.
 for(let i=0;i<4000;i++){
  const near=colliders[i%colliders.length],x=near.x+((i*37)%41-20)*.7,z=near.z+((i*53)%43-21)*.7
  const touches=b=>abs(x-b.x)<=b.w+3&&abs(z-b.z)<=b.d+3
  const all=colliders.filter(b=>touches(b)&&!movable.includes(b)),found=obstacles(x,z).filter(b=>touches(b)&&!movable.includes(b))
  assert(all.length===found.length&&all.every((b,j)=>b===found[j]))
 }
 // Uneven frames on a fast screen settle to an even rate. Even ones are left alone.
 let now=1e6;steady=false;quickGaps=slowGaps=0;lastTick=now
 for(let i=0;i<200;i++)skipTick(now+=8.3)
 assert(!steady)
 for(let i=0;i<200&&!steady;i++)skipTick(now+=i%2?8.3:16.7)
 assert(steady);lastFrame=now;assert(skipTick(now+8.3)&&!skipTick(now+16.7))
 steady=false
 console.log('Obstacle tiles and steady frames passed')
}
console.log('All game checks passed')
JS
"$builder" "$tmp/gmtest.js" --bundle --platform=node --outfile="$tmp/gmtest.cjs"
node "$tmp/gmtest.cjs"
