import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),PI=Math.PI,{sin,cos,abs,hypot,min,max,atan2}=Math,clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,angle=a=>atan2(sin(a),cos(a)),V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x)
let seed=783
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
const renderer=new T.WebGLRenderer({canvas:$('screen'),antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12
// Skip the shading of lamps that are off or out of range at a pixel. The result
// is identical, and turning lamps on never needs a new shader.
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.split('#if ( NUM_DIR_LIGHTS > 0 )').map((part,i)=>
 i?part:part.replaceAll(/RE_Direct\( directLight,.*?\);/g,'if ( directLight.visible ) { $& }')).join('#if ( NUM_DIR_LIGHTS > 0 )')
// Three.js looks a material's shader up again whenever its output or visible side
// changes, which here is several times a frame. Give each combination its own
// view of the material. Every setting still reads through to the original.
const materialViews=new WeakMap(),drawBuffer=renderer.renderBufferDirect
renderer.renderBufferDirect=(camera,from,geometry,m,object,part)=>{
 if(from===scene&&!m.isShaderMaterial){
  let views=materialViews.get(m)
  if(!views)materialViews.set(m,views=[])
  const i=(renderer.getRenderTarget()?3:0)+m.side
  m=views[i]??=Object.create(m,{id:{value:m.id+(i+1)*1e7},side:{value:m.side},version:{value:0,writable:true}})
 }
 drawBuffer(camera,from,geometry,m,object,part)
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.09,900),world=new T.Group()
scene.add(world);scene.fog=new T.FogExp2(0xfac399,.005)
const sun=new T.DirectionalLight(0xffd7a2,3.6),hemi=new T.HemisphereLight(0xfff5ff,0xca9987,1.28)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:270})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00023;sun.shadow.normalBias=.038
scene.add(sun,sun.target,hemi)
const skyU={sun:{value:V(-.39,.14,-1).normalize()},day:{value:1},night:{value:0},pinned:{value:1}}
const sky=new T.Mesh(new T.SphereGeometry(680,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:`
varying vec3 v;uniform float pinned;
void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(pinned>.5)gl_Position.z=gl_Position.w;}`,
fragmentShader:`
varying vec3 v;uniform vec3 sun;uniform float day,night;
float hash(vec2 p){return fract(sin(dot(p,vec2(34.23,67.41)))*4892.75);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
vec3 d=normalize(v);float h=max(d.y,0.),a=distance(d,sun);
vec3 horizon=mix(vec3(1.36,.55,.24),vec3(.76,1.,1.32),day);
vec3 top=mix(vec3(.115,.125,.39),vec3(.048,.27,.7),day);
vec3 col=mix(horizon,top,smoothstep(.0,.84,pow(h,.69)));
vec2 p=d.xz/(h+.045)*vec2(1.6,3.4);
float f=.52*noise(p)+.26*noise(p*2.2)+.14*noise(p*4.6)+.08*noise(p*9.);
col=mix(col,mix(vec3(1.62,.87,.56),vec3(1.4),day),smoothstep(.52,.74,f)*.56*smoothstep(.01,.21,h));
col=mix(col,vec3(.009,.012,.046)+vec3(.072,.024,.072)*exp(-h*7.),night);
col+=night*step(.9986,hash(floor(d.xy*740.)))*smoothstep(.08,.4,h);
col+=(1.-night)*vec3(1.,.57,.205)*(.16/(a+.027)+2.1*exp(-a*15.)+12.*(1.-smoothstep(.031,.032,a)));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}))
// Drawn last at the far plane, so hidden sky costs nothing.
sky.renderOrder=5;scene.add(sky)
const std=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra}),flat=color=>new T.MeshBasicMaterial({color}),mats=new Map()
function material(m){if(m.isMaterial)return m;if(!mats.has(m))mats.set(m,std(m));return mats.get(m)}
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function mesh(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,material(m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const unit=new T.BoxGeometry()
function box(g,m,x,y,z,w,h,d,r=0){let o=mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):unit,m,x,y,z);if(!r)o.scale.set(w,h,d);return o}
function cyl(g,m,x,y,z,r,h,n=12,top=r){return mesh(g,new T.CylinderGeometry(top,r,h,n),m,x,y,z)}
function rod(g,m,a,b,r,n=8,t=r){let mid=a.clone().lerp(b,.5),o=cyl(g,m,...mid.toArray(),r,a.distanceTo(b),n,t);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o}
function texture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const plane=new T.PlaneGeometry()
function card(g,m,x,y,z,w,h,rot=0){let a=mesh(g,plane,m,x,y,z);a.scale.set(w,h,1);a.rotation.y=rot;a.castShadow=false;return a}
function label(g,text,x,y,z,w,h,rot=0,ink='#fff7da',bg='#17212c'){
 const map=texture(512,128,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=ink;c.font='900 86px Helvetica Neue,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,68,475)})
 return card(g,new T.MeshBasicMaterial({map,transparent:true}),x,y,z,w,h,rot)
}
const glowTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.2,'#ffffff64');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(g,x,y,z,w,h,color,opacity){let o=new T.Sprite(new T.SpriteMaterial({map:glowTex,color,opacity,blending:T.AdditiveBlending,depthWrite:false}));o.position.set(x,y,z);o.scale.set(w,h,1);g.add(o);return o}
// Keep each destructible object's vertex ranges when batching the city.
const partOwners=new WeakMap(),looseProps=[]
function registerScenery(root){
 root.updateWorldMatrix(true,true)
 const blocks=colliders.filter(b=>!b.pole&&b!==gate)
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
  if(bounds.max.y<.18)return
  const {x,z}=bounds.getCenter(V()),size=bounds.getSize(V())
  let owner,best=Infinity
  for(const b of blocks){
   const dx=abs(x-b.x),dz=abs(z-b.z)
   if(dx>b.w+1.6||dz>b.d+1.6)continue
   const score=max(0,dx-b.w,dz-b.d)+.01*(dx+dz)
   if(score<best){owner=b;best=score}
  }
  if(!owner){
   if(bounds.min.y>2.4||max(size.x,size.z)>65)return
   owner={x,z,w:size.x/2,d:size.z/2,top:bounds.max.y,base:bounds.min.y}
   looseProps.push(owner)
  }
  const part={object:o}
  ;(owner.parts??=[]).push(part)
  partOwners.set(o,part)
 })
}
// Bake static pieces sharing a material into a single draw. Large areas pass a
// tile size so that the parts outside the view and the shadow box are culled.
function bake(g,tile=0){
 const at=V()
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),by=new Map()
 g.traverse(o=>{if(!o.isMesh||o.material.transparent)return
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 let key=o.material
 if(tile){
  geo.computeBoundingBox();geo.boundingBox.getCenter(at)
  key=o.material.id+','+Math.floor(at.x/tile)+','+Math.floor(at.z/tile)
 }
 if(!by.has(key))by.set(key,[])
 by.get(key).push([geo,o])})
 for(let list of by.values()){if(list.length<2)continue
 const m=list[0][1].material
 const geo=mergeGeometries(list.map(l=>l[0]));if(!geo)continue
 let start=0
 for(const [a,o] of list){
  const count=a.attributes.position.count,part=partOwners.get(o)
  if(part)Object.assign(part,{object:null,buffer:geo.attributes.position,start,count})
  start+=count;o.removeFromParent();a.dispose()
 }
 mesh(g,geo,m)}
}
// Road surface. Render the city from a reflected eye and project it through
// a multi-scale wetness map, breaking up long reflections along the road.
const pitch=92,N=7,Z=-3*pitch,MAX=N*pitch
const noiseTex=texture(512,512,(c,w,h)=>{
 let a=c.createImageData(w,h)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=rand()*255;a.data[i+1]=rand()*255;a.data[i+2]=rand()*255;a.data[i+3]=255}c.putImageData(a,0,0)
})
noiseTex.colorSpace=T.NoColorSpace;noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping
const mirror=new T.WebGLRenderTarget(768,430,{type:T.HalfFloatType}),eye=new T.PerspectiveCamera(),refl=new T.Matrix4()
const wetLevel={value:1}
const asphalt=std(0x373340,.52,.12)
asphalt.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{wetQuality:wetLevel,reflection:{value:mirror.texture},projector:{value:refl},grain:{value:noiseTex}})
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader='uniform float wetQuality;uniform sampler2D reflection,grain;uniform mat4 projector;varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 p=wp.xz;
 vec4 pr=projector*vec4(wp,1.);
 vec2 uvv=pr.xy/pr.w*.5+.5;
 float grit=texture2D(grain,p*.118).r;
 float wet=texture2D(grain,p*.00062).g*.63+texture2D(grain,p*.002).b*.37;
 vec2 ripple=(texture2D(grain,p*vec2(.061,.14)).gb-.5)*.022+(texture2D(grain,p*.009).gb-.5)*.008;
 uvv+=ripple*(1.35-wet);
 vec3 light=texture2D(reflection,uvv).rgb*.4;
 for(int i=1;i<4;i++){vec2 offs=vec2(.001,.003)*float(i);light+=(texture2D(reflection,uvv+offs).rgb+texture2D(reflection,uvv-offs).rgb)*.1;}
 float facing=1.-normalize(cameraPosition-wp).y;
 float fres=.042+.415*pow(max(facing,0.),3.);
 outgoingLight=outgoingLight*(.56+grit*.85)+min(light,vec3(3.))*fres*wetQuality*(.06+smoothstep(.22,.8,wet))*(.57+.8*grit);
 #include <opaque_fragment>`)
}
const west=-pitch,east=16*pitch,north=-11*pitch,south=12*pitch
const ground=box(scene,asphalt,(east+west)/2,-.06,46,east-west+190,.12,south-north+190);ground.castShadow=false
const islandX=-2920,emberX=islandX-4000
function onIsland(a){return shoreRadius(a.x,a.z)<320}
function shoreRadius(x,z){return hypot(x-islandX,z-clamp(z,-520,612))}
function emberRadius(x,z){return hypot(x-emberX,z-clamp(z,-470,590))}
function onEmber(a){return emberRadius(a.x,a.z)<345}
// Airfields are numbered 0 mainland, 1 Palm Key and 2 Ember Isle.
const fieldAt=a=>onEmber(a)?2:onIsland(a)?1:0
const oceanWest=emberX-1757,oceanEast=west-85
const ocean=box(scene,std(0x135168,.23,.35),(oceanWest+oceanEast)/2,-.55,45,oceanEast-oceanWest,.4,south-north+2300);ocean.castShadow=false
function reflection(){
 // Only the mainland streets are wet.
 if(cam.position.x<ground.position.x-ground.scale.x/2-cam.far)return
 eye.copy(cam);eye.far=520;eye.updateProjectionMatrix();eye.position.y*=-1
 let d=cam.getWorldDirection(V());d.y*=-1;eye.up.set(0,-1,0);eye.lookAt(d.add(eye.position));eye.updateMatrixWorld()
 refl.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
 ground.visible=ocean.visible=false;renderer.shadowMap.autoUpdate=false;distantCars(true)
 // Flat markings and small distant things leave no trace in a wet street.
 roads.visible=false;choosePoles(260)
 const small=people.filter(p=>p.g.visible&&distance(p,player)>40);for(const p of small)p.g.visible=false
 renderer.setRenderTarget(mirror);renderer.render(scene,eye)
 renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;ground.visible=ocean.visible=true;distantCars(false)
 roads.visible=true;for(const p of small)p.g.visible=true
}
const yellow=std(0xffb136),white=std(0xeee4d5),path=std(0xb49c92),steel=std(0x28303b,.35,.45),concrete=std(0xd0b4a4),sand=std(0xd8bb99)
const colliders=[],locations=[],roads=group(world),town=group(world),decor=group(world)
function solid(x,z,w,d,top=14){colliders.push({x,z,w:w/2,d:d/2,top})}
const sites=[
 {type:'Bank',name:'Sol Reserve',color:'#64ffbb',x:15,z:-11},
 {type:'Motors',name:'Vista Motors',color:'#cf9aff',x:15,z:-136},
 {type:'Fuel',name:'Jet Fuel',color:'#ff9950',x:15,z:136},
 {type:'Repair',name:'Pit Lane',color:'#56ddff',x:107,z:-45},
 {type:'Bank',name:'Pearl Trust',color:'#64ffbb',x:291,z:46},
 {type:'Bank',name:'Crown Bank',color:'#64ffbb',x:475,z:-140},
 {type:'Fuel',name:'Jet Fuel',color:'#ff9950',x:383,z:-46},
 {type:'Repair',name:'Pit Lane',color:'#56ddff',x:475,z:230},
 {type:'Sprint',name:'Coast Sprint',color:'#ffce4c',x:0,z:-50},
 {type:'Delivery',name:'Glass Express',color:'#ffce4c',x:46,z:0},
 {type:'Store',name:'Sol Supply',color:'#ff87b8',x:15,z:46}
]
sites[0].z=-26
const trims=[0xf2dfc8,0xca9e87,0xbab8b9,0x877878,0xefba96].map(x=>std(x)),lamps=std(0xffebbf,.2,0,{emissive:0xffb950,emissiveIntensity:2})
const facades=[]
for(let i=0;i<5;i++){
 const map=texture(512,1024,(c,w,h)=>{
 c.fillStyle='#183346';c.fillRect(0,0,w,h)
 for(let j=0;j<16;j++)for(let k=0;k<8;k++){
 let x=k*64,y=j*64,lit=rand()<.18
 let grad=c.createLinearGradient(0,y,0,y+59)
 grad.addColorStop(0,lit?'#f4be77':['#75c2d9','#94b9da','#63bfbe','#598da8','#98bdda'][i]);grad.addColorStop(1,lit?'#956143':'#131e2c')
 c.fillStyle=grad;c.fillRect(x+2,y+2,60,60)
 c.fillStyle='#f6dee040';c.fillRect(x+3,y+2,59,2);c.fillRect(x+3,y,2,58);c.fillRect(x+32,y,1,55)
 c.fillStyle='#130f263b';c.fillRect(x+3,y+4,58,rand()*22)
 }})
 map.wrapS=map.wrapT=T.RepeatWrapping
 facades.push(std(0xffffff,.12,.58,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13}))
}
const shopGlass=std(0x203544,.17,.55),pink=flat(0xff647d),aqua=flat(0x69f8ff)
// The panes can shatter independently. The raised slab behind them
// remains solid even when every pane has gone.
const panes=[]
const lobbyFloor=std(0xffffff,.24,.24,{map:texture(512,512,c=>{
 c.fillStyle='#374755';c.fillRect(0,0,512,512)
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  c.fillStyle=(i+j)%2?'#738795':'#798d9b'
  c.fillRect(i*51.2+1,j*51.2+1,50.2,50.2)
 }
 c.strokeStyle='#e0c598';c.lineWidth=3;c.strokeRect(26,26,460,460)
})})
const entrances=[]
function glassLobby(g,x,z,w,d,top,entry=''){
 const walls=[]
 const foundation={x,z,w:w/2-.14,d:d/2-.14,c:1,s:0}
 colliders.push({x,z,w:w/2,d:d/2,top,walls,foundation})
 for(let alongX of [true,false]){
  for(let side of [-1,1]){
   const opening=entry==='home'&&alongX&&side===1||entry==='shop'&&!alongX&&side===-1
   const length=alongX?w:d,gap=opening?1.3:0
   const count=opening?2*Math.ceil((length/2-gap)/4.6):Math.ceil(length/4.6),step=(length-2*gap)/count
   for(let i=0;i<count;i++){
   const u=(i+.5-count/2)*step+(i<count/2?-gap:gap)
   const pane={x:x+(alongX?u:side*(w/2-.06)),z:z+(alongX?side*(d/2-.06):u),
    w:alongX?step/2:.06,d:alongX?.06:step/2,c:1,s:0,index:panes.length,alongX}
   walls.push(pane);panes.push(pane)
   }
  }
 }
 box(g,concrete,x,.41,z,w-.28,.82,d-.28)
 box(g,steel,x,.83,z,w-.28,.08,d-.28)
 box(g,lobbyFloor,x,.89,z,w-.28,.04,d-.28)
 box(g,steel,x,4,z,w+.16,.18,d+.16)
 for(let side of [-1,1])box(g,lamps,x+side*w*.31,3.89,z,.12,.04,d*.86)
}
function building(x,z,w,d,h){
 let m=pick(trims),f=pick(facades)
 glassLobby(town,x,z,w,d,h+7)
 let geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(w/3.1)/8,uv.getY(i)*Math.round(h/3.2)/16)
 mesh(town,geo,f,x,h/2+4,z)
 box(town,m,x,h+4,z,w+.55,.78,d+.55)
 box(town,steel,x,h+5,z,w*.42,2.5,d*.45)
 if(rand()<.46){
 for(let y=4.4;y<h+4;y+=3.3)box(town,steel,x,y,z,w+.16,.09,d+.16)
 }else for(let j of [-1,1])box(town,m,x+j*w*.48,h/2+4,z,.55,h,d+.4)
 if(rand()<.5)box(town,pick([pink,aqua,lamps]),x,4.2,z,w+.7,.15,d+.7)
}
function venue(s){
 let {x,z,type,name,color}=s,bank=type==='Bank',gas=type==='Fuel'
 let w=18,d=bank?24:31,h=bank?10:6,accent=flat(color)
 glassLobby(town,x+14,z,w,d,h+3,'shop')
 s.block=colliders.at(-1)
 const doors=group(world,x+4.85,0,z)
 entrances.push({x:x+4.85,z,doors,open:0,site:s})
 for(let side of [-1,1]){
  const leaf=group(doors,0,0,side*.65)
  box(leaf,shopGlass,0,2.36,0,.09,3.05,1.29)
  for(let k of [-1,1])box(leaf,steel,-.06,2.36,k*.61,.08,3.08,.08)
  box(leaf,accent,-.06,1.76,0,.03,.09,1.21)
  box(leaf,white,-.13,2,-side*.46,.07,.6,.065)
  bake(leaf)
 }
 box(town,steel,x+4.78,3.92,z,.4,.23,3.12)
 for(let j=0;j<3;j++)box(town,concrete,x+3.6+j*.47,.14+j*.135,z,.53,.28+j*.27,3.05)
 if(bank){
  for(const pane of colliders.at(-1).walls)pane.bank=s
  s.reserve=1200
  for(const side of [-1,1]){
   box(town,steel,x+4.36,3.84,z+side*8,.88,.34,.41).rotation.z=.29
   box(town,pink,x+3.88,3.69,z+side*8,.04,.14,.14)
  }
  box(town,steel,x+7,1.42,z+2,1.7,1,4)
  s.cash=group(scene,x+7,1.96,z+2)
  for(let i=0;i<12;i++){
   const y=.09+Math.floor(i/4)*.19,k=i%4-.5
   box(s.cash,0x589754,0,y,k*.75-.75,.52,.18,.69)
   box(s.cash,white,0,y,k*.75-.75,.53,.19,.14)
  }
  bake(s.cash)
 }
 box(town,shopGlass,x+14,2+h/2,z,w,h-4,d)
 box(town,steel,x+4.5,6.1,z,1.8,2.2,d+1)
 box(town,accent,x+4.45,5,z,2,.12,d+1.1)
 label(decor,name.toUpperCase(),x+3.58,6.15,z,13,1.85,-PI/2,color,'#141623')
 label(decor,bank?'BANK':type.toUpperCase(),x+5.6,5.5,z+d/2+.59,7,1.9,0,'#171521',color)
 // Corner glazing and the projecting transit-style sign seen from the boulevard.
 const front=z+d/2
 box(town,steel,x+13.8,h+.13,z,18.7,.28,d+.7)
 box(town,accent,x+13.8,h-.18,z,18.35,.075,d+.35)
 for(let j=0;j<8;j++){
  if(bank)box(town,shopGlass,x+6.55+j*2.16,7.86,front+.08,1.67,2.28,.16)
 }
 box(town,steel,x+14,5.16,front+.26,18.3,.27,1.03)
 box(town,accent,x+14,5.28,front+.78,18.3,.09,.086)
 if(bank){
  box(town,shopGlass,x+4.97,8.52,z,.12,1.48,d-.82)
  for(let j=-5;j<=5;j++)box(town,concrete,x+4.82,8.52,z+j*2.21,.39,1.58,.24)
  for(let i of [-1,1])box(town,lamps,x+4.05,4.54,z+i*2.27,.21,.86,.11)
 }
 if(gas||type==='Repair'){
 box(town,steel,x-1,5.3,z,10,.5,21);box(town,accent,x-1,5.55,z,10.2,.18,21.2)
 for(let sign of [-1,1]){
 box(town,white,x+1,2.5,z+sign*8,.5,5,.5)
 box(town,accent,x+1,1,z+sign*8,1.3,2,1.3);solid(x+1,z+sign*8,1.3,1.3)}
 }
}
// Index the actual planted rectangles by block, including inner-city parks.
const soil=new Map()
function blockKey(x,z){return Math.floor(x/pitch)*64+Math.floor(z/pitch)}
function plant(x,z,r){
 const key=blockKey(x,z)
 if(!soil.has(key))soil.set(key,[])
 soil.get(key).push({x,z,r})
}
function loose(x,z){
 if(x<emberX+345)return emberPaved(x,z)?0:1
 if(abs(z-30)<374&&abs(x-islandX+134)<91||abs(z-210)<8&&abs(x-islandX)<45)return 0
 if(x<islandX+320)return (abs(x-islandX)<18&&abs(z-46)<710)||(abs(x-islandX-69)<57&&abs(z+42)<280)?0:1
 if(x<west-13.5||x>east+13.5||z<north-13.5||z>south+13.5)return 1
 const plots=soil.get(blockKey(x,z))
 if(plots)for(let b of plots)if(abs(x-b.x)<b.r&&abs(z-b.z)<b.r)return 1
 return 0
}
function wheelSurface(a){
 const c=cos(a.h),s=sin(a.h),w=a.spec.width-.137,l=a.spec.length*a.spec.axle
 let total=0
 for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)
  total+=loose(a.x+i*w*c+j*l*s,a.z+i*w*s-j*l*c)
 return a.dirt=total*.25
}
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
 let x=i*pitch+46,z=Z+j*pitch+46
 box(roads,path,x,.04,z,72,.08,72)
 for(let k of [-1,1]){
 box(roads,concrete,x+k*35.92,.07,z,.18,.14,72)
 box(roads,concrete,x,.07,z+k*35.92,72,.14,.18)}
 let site=sites.find(s=>abs(s.x-x)<35&&abs(s.z-z)<35)
 if(site)venue(site)
 for(let a of [-1,1])for(let b of [-1,1]){
 if(site&&a<0)continue
 if(!site&&rand()<.115){plant(x+a*16,z+b*16,14.5);box(roads,0x466542,x+a*16,.085,z+b*16,29,.04,29);continue}
 building(x+a*16,z+b*16,24+rand()*6,24+rand()*6,6+rand()**2*(i<1?33:83))
 }
}
for(let i=0;i<=N;i++){
 let x=i*pitch,z=Z+i*pitch
 for(let j=0;j<N;j++)for(let axis=0;axis<2;axis++){
 let seg=group(roads,axis?j*pitch+46:x,0,axis?z:Z+j*pitch+46);if(axis)seg.rotation.y=PI/2
 for(let sign of [-1,1]){
 box(seg,yellow,sign*.13,.013,0,.085,.012,71)
 box(seg,white,sign*7.2,.012,0,.115,.013,71)
 for(let k=-5;k<=5;k++)box(seg,white,sign*3.65,.012,k*6,.13,.012,3)
 for(let k=-8;k<=8;k++)box(seg,white,k*1.05,.014,sign*36.5,.53,.014,2.3)
 }
 }}
// Outer districts and coastal bypass. Beyond the painted
// shoulder the surface is a runoff zone, never a collision object.
const outerRoads=[]
function link(x,z,horizontal){
 const seg=group(roads,x,0,z)
 outerRoads.push({x,z,horizontal})
 if(horizontal)seg.rotation.y=PI/2
 for(let s of [-1,1]){
  box(seg,yellow,s*.15,.013,0,.1,.012,72)
  box(seg,white,s*8.55,.012,0,.16,.014,72)
  for(let k=-4;k<=4;k++)box(seg,white,s*4.25,.013,k*8,.14,.012,3.9)
 }
}
const home={type:'Home',name:'Your house',x:30,z:427,color:'#79ffd1'}
const garage={type:'Garage',name:'Your garage',x:46,z:478,color:'#ffce61'}
const stadium={type:'Stadium',name:'South Gardens Stadium',x:138,z:472,color:'#93ff64'}
const center={x:stadium.x,z:506}
const houses=[]
const prison={type:'Prison',name:'Port Sol Prison',x:690,z:76,color:'#ff785a'}
const grass=std(0x65764b,.98),dryGrass=std(0x90824e,1)
for(let x=west;x<=east;x+=pitch)for(let z=north;z<=south;z+=pitch){
 if(x<east&&(x<0||x>=MAX||z<Z||z>Z+MAX))link(x+46,z,true)
 if(z<south&&(x<0||x>MAX||z<Z||z>=Z+MAX))link(x,z+46,false)
 if(x===east||z===south||x>=0&&x<MAX&&z>=Z&&z<Z+MAX)continue
 if(x+46===center.x&&z+46===center.z||x+46===prison.x&&z+76===prison.z||z===Z+MAX&&x>=0&&x<736||x+46===garage.x&&z+18===garage.z)continue
 const coastal=x<0,lot=sin(x*.27+z*.7)>.62
 if(x===east-pitch||x===east-2*pitch&&z>north||x<0&&(z-north)%184===92)continue
 if(!lot){
  plant(x+46,z+46,34.5)
  box(roads,coastal?sand:cos(x+z)>0?grass:dryGrass,x+46,.005,z+46,69,.014,69)
  for(let i=0;i<6;i++){
   let X=x+20+i*10,Z1=z+46+sin(x+i*3.56)*24
   const shrub=mesh(roads,new T.IcosahedronGeometry(1,0),grass,X,.05,Z1)
   shrub.scale.set(1.3,.48,1.1)
  }
 }else{
  for(let i=-4;i<=4;i++)for(let j of [-1,1])box(roads,white,x+46+i*6,.012,z+46+j*26,.14,.012,9)
 }
}
// Reflective shoulder stripes and low dunes mark the way back.
for(const [x,z,h,len] of [[west,(north+south)/2,0,south-north],[east,46,PI,south-north],[(east+west)/2,north,-PI/2,east-west],[(east+west)/2,south,PI/2,east-west]]){
 const verge=group(roads,x,0,z);verge.rotation.y=h
 box(verge,sand,-54,.003,0,81,.009,len+189)
 for(let j=-len/2;j<=len/2;j+=8){
  box(verge,white,-11,.019,j,.36,.015,6)
  box(verge,yellow,-12,.019,j,.36,.015,6)
  for(let d of [-1,1])box(verge,yellow,-20,.023,j+d*1.04,3,.02,.33).rotation.y=d*.81
 }
 for(let j=-len/2;j<=len/2;j+=66){
  if(x===west)continue
  const hill=mesh(verge,new T.IcosahedronGeometry(1,1),dryGrass,-156,-7,j)
  hill.scale.set(60,25+21*cos(j*.22),78)
 }
}
// Distinct districts beyond the original downtown grid.
const rotors=[]
const airportBlue=std(0x275573,.43,.34),tile=std(0x94482d),bark=std(0x573831)
const midrise=std(0xc3b9ac)
function district(x,z){
 if(onEmber({x,z}))return 'Ember Isle'
 if(shoreRadius(x,z)<320)return x<islandX-40?'Palm Key City':'Palm Key Airport'
 if(x<west-95)return 'Open Water'
 if(x>east-180)return 'East Airfield'
 if(x< -16)return 'Dune Beach'
 if(z< -552)return 'Evergreen'
 if(z>644)return 'Red Mesa'
 if(x>810)return 'Iron Quay'
 if(z<Z-12)return 'North Ridge'
 if(z>Z+MAX+12)return 'South Gardens'
 if(x>MAX)return 'Foundry Park'
 return x<115?'Ocean Drive':'Port Sol'
}
const pines=[],evergreens=[]
for(let i=0;i<14;i++){
 let x=46+i*pitch,z=north+46
 cyl(town,white,x,21,z,1.54,42,10,.77);solid(x,z,2.6,2.6,45)
 box(town,white,x,42,z,2.8,2.2,5)
 let rotor=group(scene,x,42,z+2.7)
 for(let j=0;j<3;j++){
  const blade=group(rotor);blade.rotation.z=j*2*PI/3
  cyl(blade,white,0,10,0,1.04,20,6,.11)
  box(blade,pink,0,19,0,.36,1.61,.26)
 }
 bake(rotor);rotor.block=colliders.at(-1);rotors.push(rotor)
 for(let k=0;k<7;k++)pines.push([x+sin(k*2+i)*25,z+k*8-24,6+2*cos(k*i)])
}
for(let i=0;i<8;i++){
 let x=46+i*pitch
 for(let k of [-1,1]){
  const z=Z+MAX+46
  const X=x+k*16,n=houses.length,mine=n===0
  houses.push({x:X,z:z+10.1})
  const siding=[0xcce1d3,0xe3b393,0xc8d2db,0xe6d4ab,0x94b8be][n%5]
  const door=mine?0x117872:[0x874130,0x394858,0x476149][n%3]
  const villa=group(town,X,0,z)
  box(roads,0x58784b,X,.018,z,31,.035,68)
  box(roads,concrete,X,.045,z+22,2.5,.04,26)
  box(roads,path,X+5.6,.045,z+22,5.7,.04,26)
  box(roads,concrete,X,.049,z+32,32,.045,2.1)
  glassLobby(town,X,z,23,18,9,'home')
  houses[n].block=colliders.at(-1)
  box(villa,siding,0,4.74,0,23,1.48,18)
  for(let j=0;j<7;j++)box(villa,siding,0,5.57+j*.2,0,23,.21,18-j*2.5)
  for(let j of [-1,1]){
   box(villa,siding,j*5.5,2.41,9.04,.44,3.2,.18)
   box(villa,siding,j*10.98,2.41,9.04,1,3.2,.18)
   box(villa,bark,j*1.39,2.29,9.11,.32,3.58,.26)
   box(villa,lamps,j*1.39,2.63,9.3,.2,.54,.14)
   box(villa,white,j*6.2,1.13,9.16,7.2,.15,.41)
   for(let a=0;a<4;a++)box(villa,0x35552e,j*(8.8+a*1.1),.47,10.2,1.15,.83+.13*cos(a),1.18)
   for(let a=0;a<4;a++)box(villa,white,j*(3.4+a*2.3),2.47,9.08,.064,2.64,.08)
  }
  const hinge=group(world,X-1.26,0,z+9.13)
  Object.assign(houses[n],{hinge,open:0})
  box(hinge,door,1.26,2.39,0,2.52,3.08,.16)
  box(hinge,shopGlass,1.26,2.84,.09,1.84,1.23,.07)
  box(hinge,yellow,2.16,1.72,.17,.09,.42,.08)
  box(villa,concrete,0,.73,9.24,3.45,.31,.56)
  box(villa,steel,0,3.96,10,4,.18,2.1)
  for(let a=0;a<3;a++)box(villa,concrete,0,.12+a*.16,10.22-a*.38,3.6,.24,.54)
  label(decor,mine?'HOME  /  01':String(n+1).padStart(2,'0'),X,4.57,z+9.04,2.6,.63,0,mine?'#80ffdc':'#ffdba1','#21303a')
  box(villa,0x8f5947,-7.8,7.23,-1,1.4,3,1.6)
  box(villa,steel,-7.8,8.75,-1,1.7,.18,1.9)
  for(let t of [-1,1]){
   box(town,tile,x+k*16,6.7,z+t*4.86,25,.41,10.6).rotation.x=t*.27
   pines.push([x+k*26,z+t*22,8.4])
  }
 }
 if(i%2===0){
  let z=Z-46
  building(x,z,43,35,12+5*i)
  box(town,concrete,x,.037,z,58,.075,51)
 }
}
const shades=[[],[]]
for(let j=0;j<(south-north)/pitch-1;j++){
 let z=north+pitch*1.5+j*pitch
 if(j%3!==2){
  const x=east-138
  glassLobby(town,x,z,49,53,17)
  box(town,shopGlass,x,8,z,49,8,53)
  for(let d of [-1,1]){
   box(town,steel,x+d*12.2,13.83,z,25.6,.46,55).rotation.z=-d*.155
   for(let i=-5;i<=5;i++)box(town,steel,x+d*24.8,6.8,z+i*3.6,.12,5.2,.084)
  }
  box(town,aqua,x+24.7,10.37,z,.26,.26,45)
 }else{
  const x=east-138
  cyl(town,concrete,x,12,z,4,24,12,2.7);solid(x,z,6,6,37)
  cyl(town,shopGlass,x,26,z,5.3,5,10,7)
  cyl(town,white,x,28.76,z,7.4,.62,10)
  cyl(town,steel,x,32,z,.22,7);cyl(town,pink,x,35.6,z,.41,.6)
 }
 if(j%2===0){
  const x=-46
  box(town,white,x,4,z,8,4.3,7);solid(x,z,8,7,8)
  box(town,shopGlass,x,5,z,8.2,1.36,7.2)
  box(town,tile,x,6.33,z,10,.47,9)
  for(let k of [-1,1])for(let t of [-1,1])cyl(town,bark,x+3.8*k,1,z+3*t,.23,2)
  for(let k=-2;k<=2;k++){
   shades[abs(k)%2].push([x+k*13,z+19])
  }
 }
}
// Group the outer scenery by district so that distant meshes can be culled.
const districts=new Map()
function sector(x,z){
 const i=Math.floor(x/368),j=Math.floor(z/368),key=i+','+j
 if(!districts.has(key))districts.set(key,{x:i*368+184,z:j*368+184,g:group(world)})
 return districts.get(key).g
}
const outerSites=[
 {type:'Fuel',name:'Evergreen Fuel',color:'#ff9950',x:291,z:-690},
 {type:'Bank',name:'Quay Savings',color:'#64ffbb',x:935,z:46},
 {type:'Repair',name:'Mesa Customs',color:'#56ddff',x:751,z:874},
 {type:'Fuel',name:'Runway Fuel',color:'#ff9950',x:1119,z:506}
]
for(let stop of outerSites){
 soil.delete(blockKey(stop.x,stop.z))
 sites.push(stop);venue(stop)
 box(roads,concrete,stop.x+31,.04,stop.z,69,.086,69)
}
// Foundry Park prison. The barred cell faces the south access road.
sites.push(prison,home,garage,stadium)
const graphite=std(0x303945,.45,.37)
const arena=group(world,center.x,0,center.z)
const turf=texture(1024,1152,(c,w,h)=>{
 c.translate(w/2,h/2);c.scale(16,16)
 for(let i=-9;i<9;i++){
  c.fillStyle=i%2?'#388853':'#347c47';c.fillRect(-32,i*4,64,4)
 }
 c.strokeStyle=c.fillStyle='#f8ffe6';c.lineWidth=.135
 c.strokeRect(-20,-28,40,56)
 c.fillRect(-20,-.07,40,.14)
 function circle(x,z,r,fill=false){
  c.beginPath();c.arc(x,z,r,0,PI*2);if(fill)c.fill();else c.stroke()
 }
 circle(0,0,6);circle(0,0,.21,true)
 for(const side of [-1,1]){
  c.strokeRect(-11,side*28,22,-side*10);c.strokeRect(-6,side*28,12,-side*4)
  circle(0,side*20,.19,true)
  c.save();c.scale(1,side);c.beginPath();c.arc(0,20,4,PI*7/6,PI*11/6);c.stroke();c.restore()
 }
})
box(arena,std(0xffffff,.96,0,{map:turf}),0,.025,0,64,.05,72)
const netTex=texture(128,128,c=>{
 c.strokeStyle='#ffffff';c.lineWidth=3
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)c.strokeRect(i*16,j*16,16,16)
})
netTex.wrapS=netTex.wrapT=T.RepeatWrapping;netTex.repeat.set(5,2)
const goalNet=new T.MeshBasicMaterial({map:netTex,side:T.DoubleSide,transparent:true,opacity:.56,depthWrite:false})
const stadiumLights=[],scoreboards=[]
const seatColors=[0x125698,0x196ead,0xf2a837,0xf2f0d9,0xc04338]
for(const sign of [-1,1]){
 const end=group(arena);if(sign<0)end.rotation.y=PI
 for(const side of [-1,1]){
  cyl(end,white,side*3.66,1.27,28,.075,2.5)
  solid(center.x+side*3.66,center.z+sign*28,.15,.15,2.55)
  rod(end,white,V(side*3.66,2.47,28),V(side*3.66,.08,30),.054)
  card(end,goalNet,side*3.66,1.27,29,2,2.44,PI/2)
  cyl(end,yellow,side*20,.85,28,.034,1.7)
  box(end,pink,side*20+.28,1.53,28,.56,.32,.035)
  box(end,steel,side*10,3.3,33,.34,6.6,.34)
  box(end,graphite,side*12,2.1,33,15,4.2,1)
  box(end,white,side*12,4.3,33,15,.19,1.35)
  for(let j=0;j<5;j++)box(end,seatColors[sign>0?0:4],side*12,1.15+j*.57,32.39,14.8,.18,.23)
  label(end,sign>0?'VISTA  FC':'PORT  SOL',side*12,2.31,32.2,9,1.86,PI,'#fff8dd',sign>0?'#9e2929':'#144877')
  solid(center.x+side*12,center.z+sign*33,15,1,4.4)
  const mastX=side*23
  cyl(end,steel,mastX,8,29,.24,16)
  box(end,graphite,mastX,16,29,5.6,2.4,.32)
  for(let i=-3;i<=3;i++)for(let j of [-1,1])box(end,lamps,mastX+i*.75,16+j*.52,28.8,.66,.84,.09)
  const light=new T.PointLight(0xd9eeff,0,53)
  light.position.set(mastX,14,25);end.add(light);stadiumLights.push(light)
 }
 rod(end,white,V(-3.66,2.47,28),V(3.66,2.47,28),.075)
 card(end,goalNet,0,1.27,30,7.32,2.44)
 card(end,goalNet,0,2.47,29,7.32,2).rotation.x=PI/2
 box(end,graphite,0,8,33,22,3.4,.58)
 label(end,'SOUTH GARDENS   /   STADIUM',0,8,33.34,21,2.33,0,'#ffe490','#17263b')
 const board=texture(1024,160,()=>{})
 scoreboards.push(board)
 card(end,new T.MeshBasicMaterial({map:board}),0,8,32.67,21,3.2,PI)
 // Stepped terraces with two aisles and alternating team colours.
 const stand=group(end)
 solid(center.x+sign*28,center.z,11,55,13)
 for(let row=0;row<10;row++){
  const x=23+row*1.06,y=.72*row+.52
  box(stand,concrete,x,y/2,0,1.09,y,55)
  for(let j=-30;j<=30;j++){
   if(abs(abs(j)-10)<2)continue
   const z=j*.87,team=sign>0?0:4
   box(stand,seatColors[row===4?3:team],x+.19,y+.42,z,.16,.86,.74)
   if(sin(37*j+11*row+sign)<-.6)continue
   box(stand,seatColors[(j+30+row)%4===0?2:team],x-.09,y+.67,z,.38,.78,.5)
   box(stand,(j+row)%3?0xc7865b:0x663b2c,x-.13,y+1.23,z,.28,.32,.28)
   box(stand,steel,x-.13,y+1.39,z,.31,.1,.31)
  }
 }
 box(stand,graphite,33.6,6.1,0,.38,12.2,55)
 box(stand,graphite,28.5,12.25,0,11,.38,56)
 box(stand,lamps,23,12,0,.19,.19,55)
 box(stand,graphite,22.32,.65,0,.22,1.28,55)
 for(let i=-2;i<=2;i++)label(stand,i%2?'VISTA MOTORS':'GOLDEN MILE',22.18,.68,i*10.8,10.44,1.08,-PI/2,'#ffd788','#19263b')
 bake(stand)
}
const goals=[0,0]
function paintScores(){
 for(const board of scoreboards){
  const c=board.image.getContext('2d')
  c.fillStyle='#111928';c.fillRect(0,0,1024,160)
  c.textAlign='center';c.font='900 65px system-ui';c.fillStyle='#74caff';c.fillText('PORT SOL',210,105)
  c.fillStyle='#ff786a';c.fillText('VISTA',815,105)
  c.fillStyle='#ffe39d';c.font='900 90px system-ui';c.fillText(goals.join(' – '),512,111)
  board.needsUpdate=true
 }
}
paintScores()

// North-facing, drive-through entrance and a clear central aisle.
const bays=[]
const motorHall=group(town,garage.x,0,506)
const goldStrip=flat(0xffbc4b)
box(motorHall,0x777d83,0,.008,-3,60,.028,64)
box(motorHall,graphite,0,4,25,54,8,.6)
solid(46,531,54,.6,8)
box(motorHall,graphite,0,8,0,54,.4,51)
box(motorHall,graphite,0,6.7,-25,54,2.6,.5)
box(motorHall,goldStrip,0,5.42,-25.32,54,.12,.12)
label(decor,'GOLDEN MILE   /   PRIVATE GARAGE',46,6.78,480.67,21,1.89,PI,'#ffd27a','#20232b')
label(decor,'SOUTH GARDENS   •   01',46,3.65,530.62,12,1.2,PI,'#ffe6ac','#20232b')
for(let side of [-1,1]){
 box(motorHall,graphite,side*27,4,0,.6,8,50)
 solid(46+side*27,506,.6,50,8)
 box(motorHall,graphite,side*17.5,3,-25,19,6,.6)
 solid(46+side*17.5,481,19,.6,8)
 box(motorHall,steel,side*17.5,2.8,-25.34,17,5.1,.07)
 for(let j=0;j<12;j++)box(motorHall,0x626874,side*17.5,.5+j*.4,-25.41,17,.06,.09)
 box(motorHall,goldStrip,side*26.64,1.42,0,.09,.22,50)
 for(let j=0;j<11;j++){
  const z=-21.5+j*4.3,num=bays.length+1
  bays.push({x:46+side*20,z:506+z,h:-side*PI/2})
  box(motorHall,0x424952,side*20,.026,z,10,.012,4.16)
  box(motorHall,white,side*20,.038,z-2.15,10,.012,.09)
  box(motorHall,yellow,side*24,.13,z,.28,.19,2.6)
  box(motorHall,lamps,side*19,7.68,z,13,.09,.17)
  box(motorHall,lamps,side*6,7.68,z,9,.09,.17)
  label(decor,String(num).padStart(2,'0'),46+side*26.62,3.05,506+z,2.46,1.45,-side*PI/2,'#ffcd66','#202733')
 }
}
// Keep the rear guest space independent of the numbered collection.
const rearBays=[8,-8,12,-12,4,-4,0]
for(const x of rearBays){
 bays.push({x:46+x,z:526,h:0})
 box(motorHall,0x424952,x,.026,20,3.9,.012,9)
 for(const side of [-1,1])box(motorHall,white,x+side*1.95,.038,20,.09,.012,9)
 label(decor,x!==rearBays.at(-1)?String(bays.length):'GUEST',46+x,1.91,530.62,2.2,1,PI,'#ffcd66','#202733')
}
// Individual horizontal sections follow the overhead tracks.
const shutter=group(world,46,0,481)
const gate={x:46,z:481,w:8,d:.11,top:5.4,open:0}
colliders.push(gate)
for(let i=0;i<10;i++){
 const slat=group(shutter,0,.27+i*.54,0)
 box(slat,graphite,0,0,0,16,.525,.15)
 box(slat,i===0?goldStrip:steel,0,-.205,-.08,16,.065,.04)
 if(i===4)for(let k=-3;k<=3;k++)box(slat,shopGlass,k*2.1,0,-.09,1.7,.34,.05)
}
function updateDoors(dt){
 updateHangars(dt)
 for(const h of houses){
  const near=h===houses[0]?player===foot&&distance(h,foot)<5:
   h.resident&&!h.resident.inside&&distance(h,h.resident)<2.9
  h.open=approach(h.open,near?1:0,dt*2.3)
  h.hinge.rotation.y=1.57*h.open*h.open*(3-2*h.open)
 }
 for(const e of entrances){
  const near=player===foot&&distance(player,e)<6
  e.open=approach(e.open,near||e.site.guardAtDoor?1:0,dt*2.7)
  e.doors.children.forEach((leaf,i)=>leaf.position.z=(i?1:-1)*(.65+1.31*e.open))
 }
 const near=!player.flight&&abs(player.x-gate.x)<11&&abs(player.z-gate.z)<15
 const occupiedGate=gate.open>0&&cars.some(c=>!c.flight&&abs(c.x-gate.x)<11&&abs(c.z-gate.z)<3.5)
 gate.open=approach(gate.open,near||occupiedGate?1:0,dt*.9)
 gate.down=gate.destroyed||gate.open>.48
 shutter.children.forEach((slat,i)=>{
  const h=.27+i*.54+gate.open*5.95,t=clamp((h-4.95)/1.57,0,1)*PI/2
  slat.position.set(0,min(h,4.95)+sin(t),1-cos(t)+max(0,h-6.52))
  slat.rotation.x=t
 })
}
function inGarage(x,z){return abs(x-46)<27&&abs(z-506)<25}
const jail=group(town,prison.x,0,prison.z-9)
const masonry=std(0x77828a),stripe=std(0xcc5726),bar=std(0x353c44,.34,.65)
box(jail,masonry,0,.04,-21,68,.08,71)
box(jail,masonry,0,5,-25,58,10,42)
solid(prison.x,prison.z-34,58,42,10)
for(let side of [-1,1]){
 box(jail,masonry,side*16.75,4.6,-1,25.5,9.2,9)
 solid(prison.x+side*16.75,prison.z-10,25.5,9,10)
 box(jail,stripe,side*16.75,4.4,3.55,25.5,.5,.15)
 for(let j=0;j<6;j++)for(let y of [2.6,6.9]){
  const x=side*(6+j*4)
  box(jail,shopGlass,x,y,3.56,2.3,1.35,.12)
  for(let k=-2;k<=2;k++)box(jail,bar,x+k*.43,y,3.68,.08,1.42,.12)
 }
 const x=side*27
 box(jail,masonry,x,10,-1,4,9,4)
 box(jail,shopGlass,x,14,-1,6,2.6,6)
 box(jail,steel,x,15.45,-1,6.7,.4,6.7)
 box(jail,lamps,x,12.6,2,4,.18,.3)
 solid(prison.x+x,prison.z-10,6,6,16)
}
box(jail,masonry,0,6.7,-.25,8,5,8.5)
solid(prison.x,prison.z-9,8,8,10)
label(decor,'PORT SOL PRISON',prison.x,6.2,prison.z-4.9,12,1.9,0,'#fff2d6','#232e38')
box(jail,bar,0,.1,0,8,.12,8)
box(jail,stripe,0,1.34,-3.94,8,.41,.12)
label(decor,'CELL  07',prison.x,2.82,prison.z-12.9,1.9,.55)
for(let i=-9;i<9;i++)cyl(jail,bar,(i+.5)*.45,2.1,3.52,.038,4.2,8)
for(let y of [.32,3.86])box(jail,bar,0,y,3.52,8,.12,.13)
for(let y of [.5,1.78]){
 box(jail,steel,-2.72,y,-1,1.55,.13,3.5)
 box(jail,0x587981,-2.72,y+.16,-1,1.48,.19,3.39)
 box(jail,white,-2.72,y+.31,-2.25,1.24,.16,.63)
}
for(let x of [-3.45,-2])for(let z of [-2.72,.72])cyl(jail,bar,x,1.1,z,.06,2.2)
box(jail,steel,3.15,.48,-2,1,.96,2.6)
box(jail,concrete,3.15,1,-2,1.15,.13,2.76)
box(jail,lamps,0,4.14,0,3,.08,.5)
const cellLight=new T.PointLight(0xffecd2,0,9)
cellLight.position.set(prison.x,3.6,prison.z-7);scene.add(cellLight)
const redStone=std(0xab5b3b),sandstone=std(0xdf9858)
for(let x=46;x<east-184;x+=pitch)for(let z=north+138;z<south;z+=pitch){
 if(outerSites.some(o=>hypot(o.x-x,o.z-z)<41))continue
 const g=sector(x,z),v=sin(x*2.23+z*.819)
 if(z< -552){
  for(let j=0;j<8;j++){
   const X=x+25*sin(j*5+x),Y=z+26*cos(j*4+z),h=8+6*(1+sin(j*5+v))
   evergreens.push([X,Y,h])
  }
  if(v>0){
   glassLobby(g,x,z,16,11,7)
   for(let s of [-1,1]){
    box(g,steel,x,5.56,z+3*s,17,.35,7).rotation.x=s*.36
    box(g,shopGlass,x,4.38,z+s*5.5,16,.76,.12)
   }
  }
 }else if(z>644){
  if(v<-.55)continue
  const h=8+v*6
  for(let j=0;j<5;j++){
   const r=25-j*3.6
   cyl(g,j%2?redStone:sandstone,x,h*(j+.5),z,r,h,8,r-.75)
  }
  solid(x,z,36,36,h*5)
 }else if(x>810){
  if(v<-.47){
   for(let i of [-1,1]){
    const X=x+15*i
    cyl(g,midrise,X,8,z,11,16,20)
    cyl(g,steel,X,16,z,11.2,.48,20)
    cyl(g,airportBlue,X,8,z,11.1,2,20)
    solid(X,z,21,21,17)
   }
  }else{
   for(let d of [-1,1]){
    const X=x+d*17
    solid(X,z,16,50,10)
    for(let k=0;k<4;k++)for(let j=0;j<2+(k%2);j++){
     box(g,[tile,airportBlue,midrise,steel][(j+k+(d+1))%4],X,1.6+j*3.22,z-18.75+k*12.5,16,3.17,12.3)
    }
   }
   if(v>.48){
    for(let d of [-1,1]){box(g,yellow,x+d*20,15,z,1,30,1.2);solid(x+d*20,z,1,1.2,30)}
    box(g,yellow,x,29,z,57,2,2)
    box(g,shopGlass,x+6,26,z,5,4,3)
    box(g,pink,x+28,30.2,z,.7,.56,.7)
   }
  }
 }
}
for(const {g} of districts.values()){registerScenery(g);bake(g)}

const runway=group(roads,east-46,0,46),halfRun=(south-north)/2
for(let i=-1;i<=1;i++){
 for(let j=-Math.floor((halfRun-29)/8);j<=(halfRun-29)/8;j++)box(runway,white,i*15,.026,j*8,i?.19:.36,.009,i?8:4)
}
for(let d of [-1,1]){
 for(let i=-6;i<=6;i++)box(runway,white,i*2,.027,d*(halfRun-30),1.25,.01,14)
 for(let j=0;j<Math.floor(halfRun/13);j++){
  for(let k of [-1,1])box(runway,j*13>halfRun-140?pink:aqua,k*16,.094,d*(j+.5)*13,.39,.189,.39)
 }
}
for(let j=0;j<32;j++){
 let x=west-167-rand()*270,z=-180-rand()*250
 let rock=mesh(decor,new T.IcosahedronGeometry(1,1),0x48556c,x,-9,z);rock.scale.set(70,14+rand()*38,49)
}
// The far shore forms a second skyline beyond the sea wall.
for(let j=0;j<22;j++){
 let x=west-157-28*sin(j*1.71),z=67-j*14.7,h=16+52*(.5+.5*sin(j*7.94))**2
 box(town,facades[j%5],x,h*.5-1,z,13,h,12)
 box(town,steel,x,h-1,z,10,2.5,9)
 if(j%4===0){
  cyl(town,steel,x,h+3,z,.25,7,6)
  box(town,pink,x,h+6.7,z,.6,.6,.6)
 }
}
// Curved palm fronds with individual leaflets, instanced across the waterfront
const palm=group(scene)
for(let i=0;i<12;i++)rod(palm,0x655042,V(.006*i*i,i*.72,0),V(.006*(i+1)**2,(i+1)*.72,0),.23-i*.006,9,.202-i*.006)
let leaves=[],colors=[]
for(let i=0;i<16;i++){
 let a=i*2.4,len=2.7+rand()*1.65,up=.8+rand()*2.6
 const point=(t,w=0,drop=0)=>[.865+cos(a)*t*len-sin(a)*w,8.58+up*t-3.3*t*t-drop,sin(a)*t*len+cos(a)*w]
 for(let j=0;j<24;j++)for(let side of [-1,1]){
 let t=j/24,w=side*.55*sin(.2+2.8*t),col=C(pick([0x344723,0x52662b,0x6d7731,0x2d4825]))
 leaves.push(...point(t),...point(t+.06),...point(t+.125,w,.15+rand()*.4))
 for(let k=0;k<3;k++)colors.push(...col.toArray())
 }}
let foliage=new T.BufferGeometry()
foliage.setAttribute('position',new T.Float32BufferAttribute(leaves,3));foliage.setAttribute('color',new T.Float32BufferAttribute(colors,3));foliage.computeVertexNormals()
mesh(palm,foliage,std(0xffffff,1,0,{side:T.DoubleSide,vertexColors:true}))
palm.removeFromParent()
const palms=[]
for(let z=Z-7;z<Z+MAX+10;z+=13)palms.push([-12.6,z])
for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let t of [16,70]){
 palms.push([i*pitch+11,Z+j*pitch+t]);if(i<3)palms.push([i*pitch+81,Z+j*pitch+t])
}
// Instanced pavement lighting switches off with each streetlight.
const lamplight=new T.MeshBasicMaterial({map:glowTex,color:0xffac57,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
const pools=new T.InstancedMesh(plane,lamplight,(N+1)*N*2)
scene.add(pools)
const signalRed=flat(0xff2e15),signalGreen=flat(0x4dff97),amber=flat(0x593324)
const mast=new T.Group(),falling=[],poles=[]
cyl(mast,steel,0,3.2,0,.115,6.4,10,.073)
cyl(mast,steel,0,.46,0,.19,.91,10,.15)
for(let h of [.23,.67])cyl(mast,yellow,0,h,0,.193,.095)
rod(mast,steel,V(0,5.25,0),V(-2.3,6.32,0),.054)
box(mast,steel,-3.33,6.32,0,6.75,.125,.125)
box(mast,steel,-6.3,5.68,0,.61,1.48,.41)
for(let k=-1;k<=1;k++){
 const y=5.68+k*.431
 cyl(mast,k===1?signalRed:k===-1?signalGreen:amber,-6.3,y,.215,.153,.08).rotation.x=PI/2
 box(mast,steel,-6.3,y+.176,.32,.41,.034,.25)
}
box(mast,0x165b53,-1.22,4.26,0,2.81,.62,.093)
// Keep geometry instanced but give each upright its own collision and light state.
const poleTiles=new Map()
function poleType(kind,model,top){
 bake(model);model.updateMatrixWorld()
 let slot=0
 return (x,z,yaw=0,extra={})=>{
  const p={x,z,w:.19,d:.19,c:1,s:0,top,slot:slot++,yaw,pole:true,kind,model,...extra}
  const key=kind+Math.floor(x/276)+','+Math.floor(z/276)
  if(!poleTiles.has(key))poleTiles.set(key,[])
  p.index=poleTiles.get(key).push(p)-1
  if(!p.tree)cyl(roads,steel,x,.085,z,.24,.17,10)
  poles.push(p);colliders.push(p)
  return p
 }
}
// Once everything is planted, draw each tile of matching poles together.
const poleBatches=[]
// Thin posts and palms fade completely into the haze well before the towers do.
function choosePoles(range){
 for(const b of poleBatches){
  const {center:c,radius}=b.boundingSphere
  b.visible=hypot(c.x-cam.position.x,c.y-cam.position.y,c.z-cam.position.z)-radius<range
 }
}
function raisePoles(){
 for(const list of poleTiles.values()){
  const batches=list[0].model.children.map(part=>{
   const batch=new T.InstancedMesh(part.geometry,part.material,list.length)
   batch.castShadow=batch.receiveShadow=true;world.add(batch)
   return {batch,local:part.matrix}
  })
  for(const p of list){p.batches=batches;showPole(p,true)}
  for(const {batch} of batches){batch.computeBoundingSphere();poleBatches.push(batch)}
 }
}
function showPole(p,visible){
 const m=new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,0,p.z)
 if(p.tree)m.scale(p.scale)
 if(!visible)m.makeScale(0,0,0)
 for(let {batch,local} of p.batches){
  batch.setMatrixAt(p.index,m.clone().multiply(local));batch.instanceMatrix.needsUpdate=true
 }
 if(p.sign)p.sign.visible=visible
 if(p.flare)p.flare.visible=visible
 if(p.pool){
  pools.setMatrixAt(p.slot,visible?p.pool:m);pools.instanceMatrix.needsUpdate=true
 }
}
// Share the standing meshes. The falling copy keeps the same size and yaw.
const islandPalmsPerSide=38,emberPalms=50
const plantPalm=poleType('palm',palm,11)
for(const [x,z] of palms){
 const yaw=rand()*6.28,size=.74+rand()*.55,r=.23*size
 plantPalm(x,z,yaw,{tree:true,scale:V(size,size,size),top:11*size,w:r,d:r})
}
function plantPines(places,forest){
 const model=new T.Group(),radius=forest?.26:.23
 cyl(model,bark,0,2.4,0,radius,4.8,6)
 if(forest){
  for(let n=0;n<2;n++)cyl(model,n?0x436244:0x283f34,0,4.8+n*2.5,0,2.6-n*.55,5.6,7,.09)
 }else{
  for(let j=0;j<3;j++)cyl(model,j===2?0x496444:0x304733,0,4.8+j*1.9,0,3.1-j*.58,5.4,8,.07)
 }
 const plant=poleType(forest?'evergreen':'pine',model,10)
 for(const [x,z,h] of places){
  const size=h/10,r=radius*size
  plant(x,z,0,{tree:true,scale:V(size,size,size),top:h*(forest?1.01:1.13),w:r,d:r})
 }
}
plantPines(pines,false);plantPines(evergreens,true)
const signalPost=poleType('signal',mast,6.4)
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let sign of [-1,1]){
 const x=i*pitch+10.45*sign,z=Z+j*pitch-10.46*sign
 const p=signalPost(x,z,sign>0?0:PI)
 if(i===0&&sign>0)p.sign=label(decor,['NORTH DR','PALM ST','SOL AVE','OCEAN DR','PIER RD','COVE ST','BAY AVE','SOUTH DR'][j],x-1.22,4.26,z+.052,2.71,.56,0,'#fffef1','#165b53')
}
const streetlamp=new T.Group()
cyl(streetlamp,steel,0,3.5,0,.13,7,8,.07)
rod(streetlamp,steel,V(0,7,0),V(2.1,7.6,0),.07)
box(streetlamp,lamps,2.1,7.55,0,1,.12,.42)
const streetPost=poleType('streetlight',streetlamp,7.6)
for(let i=0;i<=N;i++)for(let j=0;j<N;j++)for(let k of [23,68]){
 const x=i*pitch+(i?-10.6:-11),z=Z+j*pitch+k
 const tr=new T.Object3D()
 tr.position.set(i*pitch-7.1,.041,z);tr.scale.set(15,20,1);tr.rotation.x=-PI/2;tr.updateMatrix()
 const flare=i<2?glow(decor,x+2.1,7.46,z,2,1.5,0xffad65,.58):null
 streetPost(x,z,0,{pool:tr.matrix,flare})
}
const floodlight=new T.Group()
cyl(floodlight,steel,0,4.3,0,.123,8.6,6,.069)
box(floodlight,lamps,0,8.61,0,1.75,.14,.63)
const lightPost=poleType('floodlight',floodlight,8.7)
for(let z=north+23;z<south;z+=46)for(let x of [west+11,east-69,east-23])lightPost(x,z)
const coastSign=new T.Group()
box(coastSign,steel,-4.1,4.8,0,9.4,2,.21)
label(coastSign,'←   COAST LOOP   →',-4.1,4.8,.12,9,1.76,0,'#fff5df','#14665f')
cyl(coastSign,steel,0,2.4,0,.095,4.8)
const signPost=poleType('sign',coastSign,5.8)
for(let [x,z,r] of [[7,north+62,0],[7,south-62,PI],[east-64,7,-PI/2],[west+57,-7,PI/2]]){
 signPost(x+4.1*cos(r),z-4.1*sin(r),r)
}
for(const [index,places] of shades.entries()){
 const shade=new T.Group()
 cyl(shade,bark,0,1.33,0,.049,2.66)
 cyl(shade,index?pink:white,0,2.9,0,2.4,.94,9,.14)
 const umbrella=poleType('umbrella',shade,3.4)
 for(const [x,z] of places)umbrella(x,z,0,{w:.065,d:.065})
}
function hitPole(a,p,nx,nz){
 const s=sin(a.h),c=cos(a.h),vx=s*a.v+c*a.slide,vz=-c*a.v+s*a.slide
 const speed=-(vx*nx+vz*nz)
 if(speed<(p.tree?26/3.6:p.kind==='umbrella'?1:4.2)){
  if(a===player&&speed>.04&&clock>(a.postNotice||0)){
   a.postNotice=clock+1.8
   noiseHit(.12);a.impact=clock;a.kick=-.034*Math.sign(a.v)
   notify(p.tree?'Hit a tree   •   Knock it down at 26 km/h':'Bumped a post   •   Back up to steer clear',1.5)
  }
  return false
 }
 const x=p.x-a.x,z=p.z-a.z,loss=min(speed*.8,(4+speed*.21)*1450/masses[a.id],24)
 a.v+=loss*(nx*s-nz*c);a.slide+=loss*(nx*c+nz*s)
 a.turn+=clamp((x*nz-z*nx)*loss*.095,-1,1)
 a.impact=clock;a.kick=clamp(loss*(nx*s-nz*c)*.014,-.19,.19)
 crush(a,x*c+z*s,z*c-x*s,min(25,3+speed*.39))
 return knockDown(a,p,vx,vz,speed)
}
function knockDown(a,p,vx,vz,speed){
 reportDamage(a)
 p.chops=0
 showPole(p,false)
 const g=p.model.clone()
 for(let part of g.children)if([lamps,signalGreen,signalRed,amber].includes(part.material))part.material=steel
 if(p.sign){const sign=p.sign.clone();sign.visible=true;sign.position.set(-1.22,4.26,.052);g.add(sign)}
 world.add(g);g.position.set(p.x,.1,p.z);g.rotation.order='YXZ';g.rotation.y=p.yaw
 if(p.tree){
  // Rotate about the root, perpendicular to the car's actual travel.
  g.scale.copy(p.scale)
  const axis=V(vz,0,-vx).normalize()
  falling.push({p,g,axis,base:g.quaternion.clone(),tilt:0,t:0,rate:min(3,.65+speed*.065)})
 }else{
  const dir=sin(p.yaw)*vx+cos(p.yaw)*vz<0?-1:1
  falling.push({p,g,dir,yaw:angle(atan2(dir*vx,dir*vz)-p.yaw),t:0,vx:clamp(vx*.65,-24,24),vz:clamp(vz*.65,-24,24),rate:min(7,1.1+speed*.105)})
 }
 p.down=true
 if(distance(a,player)<42){
  noiseHit(.46)
  for(let i=0;i<10;i++)scatter(mesh(scene,chipGeo,p.tree?(i%3?bark:0xd49d62):i%3?yellow:steel),p.x,.64,p.z,rand()*7-3.5,rand()*7-3.5,rand()*5,.38+rand()*.76)
 }
 return true
}
function toppleTree(f,dt){
 const {p,g}=f
 f.rate+=dt*14.7/p.top*sin(f.tilt)
 f.tilt+=f.rate*dt
 const limit=PI/2-(p.kind==='palm'?.09:.18)
 if(f.tilt>=limit){
  f.tilt=limit
  if(!f.bounced&&distance(player,p)<50){
   noiseHit(.31)
   const crown=V(0,p.top*.75,0).applyAxisAngle(f.axis,limit)
   for(let i=0;i<18;i++){
    const leaf=mesh(scene,chipGeo,i%2?0x577633:0x374b27)
    leaf.scale.set(2,.35,3)
    scatter(leaf,p.x+crown.x+rand()*3-1.5,crown.y,p.z+crown.z+rand()*3-1.5,
     rand()*6-3,rand()*6-3,rand()*3,1+rand()*2)
   }
  }
  f.bounced=true;f.rate*=-.14;f.landed=abs(f.rate)<.2
 }
 g.quaternion.setFromAxisAngle(f.axis,f.tilt).multiply(f.base)
}
function updatePoles(dt){
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i],{p,g,dir}=f
  f.t+=dt
  if(!f.landed&&p.tree)toppleTree(f,dt)
  else if(!f.landed){
   g.position.x+=f.vx*dt;g.position.z+=f.vz*dt
   f.vx*=Math.exp(-dt*4);f.vz*=Math.exp(-dt*4)
   f.rate+=dt*5*sin(abs(g.rotation.x)+.2)
   g.rotation.x+=dir*f.rate*dt
   if(abs(g.rotation.x)>=PI/2){
    g.rotation.x=dir*PI/2
    if(!f.bounced&&distance(player,p)<35)noiseHit(.24)
    f.bounced=true;f.rate*=-.2;f.landed=abs(f.rate)<.34
   }
   const k=abs(g.rotation.x)*2/PI
   g.rotation.y=p.yaw+f.yaw*k;g.position.y=.1+(p.kind==='umbrella'?2.2:.28)*k
  }
  if(f.t>35&&distance(player,p)>95&&!occupied(p.x,p.z)){
   world.remove(g);falling.splice(i,1);p.down=false;showPole(p,true)
  }
 }
}
const cityLanes=[-194,-126,-58],cityStreets=Array.from({length:9},(_,i)=>-330+90*i)
const cityStops=[
 {type:'Upgrade',name:'Key Performance',color:'#ffbf49',z:165},
 {type:'Motors',name:'Palm Motors',color:'#ce9dff',z:75},
 {type:'Store',name:'Island Supply',color:'#ff87b8',z:-15},
 {type:'Fuel',name:'Key Fuel',color:'#ff9950',z:-105},
 {type:'Repair',name:'Reef Auto',color:'#56ddff',z:255}
]
const cityLights=[]
function cityRoads(draw){
 for(const x of cityLanes)draw(x,30,18,738)
 for(const z of cityStreets)draw(-126,z,154,18)
 draw(-38,210,42,16);draw(32,210,30,16)
}
function buildPalmCity(){
 const previous=seed
 seed=4108
 const X=islandX,paving=std(0x393e4b,.58,.14),cream=0xfff3d1,teal=0x18bba9
 const slab=(m,x,z,w,d,y)=>box(roads,m,X+x,y-.01,z,w,.02,d)
 slab(0xbcac98,-126,30,166,746,.003)
 cityRoads((x,z,w,d)=>slab(paving,x,z,w,d,.019))
 for(const x of cityLanes)for(let i=0;i<8;i++){
  const z=cityStreets[i]+45
  for(const s of [-1,1]){
   slab(yellow,x+s*.16,z,.09,66,.032)
   slab(cream,x+s*8,z,.16,69,.032)
   for(let k=-3;k<=3;k++)slab(cream,x+k*2,z+s*34,1.12,2.8,.034)
   const px=X+x-9.5,pz=z+s*24
   cyl(town,steel,px,3.6,pz,.11,7.2)
   box(town,steel,px+1.3,7.2,pz,2.8,.18,.34)
   box(town,lamps,px+2.1,7.06,pz,1.3,.14,.32)
   cityLights.push({x:px+2.1,y:6.9,z:pz,color:0xffe8c5,power:146})
  }
 }
 for(const z of cityStreets)for(const x of [-160,-92]){
  for(let j=-2;j<=2;j++)slab(cream,x+j*9,z,4,.18,.032)
 }
 for(let i=0;i<8;i++){
  const z=cityStreets[i]+45,site=cityStops.find(s=>s.z===z)
  if(site){
   site.x=X-114
   sites.push(site);venue(site)
   slab(paving,-114,z,8,32,.025)
   if(site.type==='Upgrade'){
    for(const d of [-1,1])box(town,lamps,X-109,2.1,z+d*10,.35,4.2,.32)
    label(decor,'UPGRADES',X-100,8.6,z+15.7,16,3.3,0,'#141623','#ffc34e')
    box(town,steel,X-100,8.6,z+15.4,16,3.4,.44)
   }
  }else{
   building(X-92,z-15,34,25,17+i*2)
   building(X-92,z+16,32,25,31-i*2)
  }
  const h=[19,32,48,64,90,53,37,22][i]
  building(X-160,z-13,32,30,h)
  building(X-160,z+18,36,22,13+i%3*9)
  for(let j=0;j<3;j++)box(town,j===1?aqua:lamps,X-160,h+3-j*.48,z-13,32.4,.13,30.4)
  if(i===4){
   cyl(town,steel,X-160,h+13,z-13,.32,22)
   cyl(town,pink,X-160,h+24,z-13,.55,1)
   label(decor,'PALM KEY',X-143.5,h-2,z-13,24,4,PI/2,'#ffebbf','#195468')
  }
 }
 for(const d of [-1,1]){
  box(town,teal,X-45,3.6,210+d*8.6,.76,7.2,.76)
  solid(X-45,210+d*8.6,.76,.76,7.2)
 }
 box(town,teal,X-45,7.5,210,.85,2.3,18)
 label(decor,'PALM KEY CITY',X-44.5,7.5,210,17.6,2.14,PI/2,'#fff8ce','#12676a')
 label(decor,'AIRPORT',X-45.5,7.5,210,17.6,2.14,-PI/2)
 slab(0xdcc6ab,-217,30,15,745,.05)
 for(let i=0;i<30;i++){
  const z=-328+i*25
  box(town,white,X-224,.41,z,.2,.82,25)
  box(town,lamps,X-224,.87,z,.28,.12,25)
  box(town,steel,X-219,.37,z,.69,.52,2.8)
  box(town,0xa65d3b,X-219,.68,z,.89,.14,3)
 }
 seed=previous
}
buildPalmCity()
// Ember Isle. Its runway lies exactly 4,000 metres west of Palm Key's.
// Rectangles are [x, z, width, depth] from the runway centre line.
const emberRoads=[[0,46,36,1420],[66,84,104,272],[140,50,12,760],[129,-38,34,14],[129,205,34,14],[-26,60,30,14]]
const crater={x:emberX-125,z:60,r:78,h:82,road:92}
const emberStops=[
 {type:'Fuel',name:'Ember Fuel',color:'#ff9950',x:emberX+62,z:20},
 {type:'Repair',name:'Crater Garage',color:'#56ddff',x:emberX+62,z:66},
 {type:'Store',name:'Lava Outfitters',color:'#ff87b8',x:emberX+62,z:112}
]
const emberIsle=group(world),lavaSmoke=[]
let craterGlow
const craterHeight=r=>crater.h*clamp((crater.r-r)/(crater.r-17),0,1)**1.5
function emberPaved(x,z){
 return emberRoads.some(([X,Z,w,d])=>abs(x-emberX-X)<w/2&&abs(z-Z)<d/2)||abs(hypot(x-crater.x,z-crater.z)-crater.road)<7
}
function buildEmber(){
 const previous=seed
 seed=7331
 const g=emberIsle,X=emberX,lava=flat(0xff6a1c),hot=flat(0xffc04a),wood=std(0x6b4630),thatch=std(0xb38a4d,.95),lamp=flat(0xffd9a0)
 // Shallows, sand and grass meet edge to edge, so they cannot flicker from the air.
 const outline=(r,path)=>{
  for(let i=0;i<=96;i++){
   const a=i*PI/48,wave=r+(r>290?7:4)*sin(a*7)+4*sin(a*11+1),x=wave*cos(a),z=(sin(a)<0?-470:590)+wave*sin(a)
   if(i)path.lineTo(x,-z);else path.moveTo(x,-z)
  }
  return path
 }
 for(const [r,y,color,inner] of [[332,-.24,0x1f9aa0,300],[300,-.056,0x51464a,258],[258,-.03,0x4f6b46]]){
  const shape=outline(r,new T.Shape())
  if(inner)shape.holes.push(outline(inner,new T.Path()))
  mesh(g,new T.ShapeGeometry(shape),color,X,y,0).rotation.x=-PI/2
 }
 const slab=(m,x,z,w,d,y=0)=>box(g,m,X+x,y-.025,z,w,.05,d)
 // Draw the road in front of the grass, and paint in front of the road, at any distance.
 const layer=(color,units)=>std(color,.65,0,{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-units})
 const tarmac=layer(0x32343f,8),apron=layer(0x6c6a70,5),line=layer(0xeee4d5,16),centre=layer(0xffb136,16)
 emberRoads.forEach(([x,z,w,d],i)=>slab(i===1?apron:tarmac,x,z,w,d,i===1?-.012:i?-.006:0))
 const ring=mesh(g,new T.RingGeometry(crater.road-6,crater.road+6,96),tarmac,crater.x,.012,crater.z);ring.rotation.x=-PI/2
 for(let i=0;i<48;i++){
  const a=i*PI/24,dash=box(g,line,crater.x+crater.road*cos(a),.016,crater.z+crater.road*sin(a),.18,.02,4.4);dash.rotation.y=-a
  if(i%3===0&&abs(angle(a))>.16)box(g,lamp,crater.x+99.5*cos(a),.4,crater.z+99.5*sin(a),.3,.8,.3)
 }
 // Runway markings and edge lights.
 for(let z=-594;z<=686;z+=32)slab(line,0,z,.66,15,.012)
 for(const side of [-1,1]){
  slab(line,side*16,46,.26,1410,.012)
  for(let z=-654;z<=746;z+=20)if(side<0?abs(z-60)>8:abs(z-84)>138)box(g,lamp,X+side*17,.17,z,.45,.34,.65)
  for(let i=-5;i<=5;i++)slab(line,i*2.7,46+side*680,1.4,22,.012)
 }
 for(let z=-320;z<430;z+=14)slab(centre,140,z,.16,6,.012)
 // Mountain with a sunken crater, ridged flanks and glowing lava channels.
 const ridge=(a,r)=>1-(.1+.07*sin(a*9)+.05*sin(a*17+r*.09))*sin(clamp((crater.r-r)/(crater.r-17),0,1)*PI)
 const rows=[]
 for(const r of [78,72,66,60,54,48,42,36,31,26,21,17])rows.push(Array.from({length:97},(_,i)=>{
  const a=i*PI/48,q=r*ridge(i%96*PI/48,r)
  return [q*cos(a),craterHeight(r)-(r===78?.4:0)+(r===17?2.5*sin(a*5):0),q*sin(a)]
 }))
 rows.push(Array.from({length:97},(_,i)=>[12*cos(i*PI/48),71,12*sin(i*PI/48)]))
 const peak=group(g,crater.x,0,crater.z)
 surface(peak,std(0x5b4b4b,.98,0,{side:T.DoubleSide}),rows.slice(0,6))
 surface(peak,std(0x453a40,.98,0,{side:T.DoubleSide}),rows.slice(5))
 cyl(peak,lava,0,72.4,0,13.5,.4,40);cyl(peak,hot,2,72.7,1,7,.3,24)
 for(const [start,end,w] of [[.35,72,2.6],[1.9,64,2],[2.75,74,2.8],[4.3,58,1.8],[5.35,72,2.3]])
  for(const [m,k,lift] of [[lava,1,.75],[hot,.36,1]]){
   const strip=[]
   for(let i=0;i<=36;i++){
    const r=17+(end-17)*i/36,a=start+.13*sin(i*.45)+.07*sin(i*.9),wide=k*w*(1.15-i/70)*(i===36?.3:1)
    strip.push([-1,1].map(s=>{const b=a+s*wide/r,q=r*ridge(b,r);return [q*cos(b),craterHeight(r)+lift,q*sin(b)]}))
   }
   surface(peak,new T.MeshBasicMaterial({color:m.color,side:T.DoubleSide}),strip).castShadow=false
  }
 for(const a of [.35,2.75,5.35])cityLights.push({x:crater.x+80*cos(a),y:4,z:crater.z+80*sin(a),color:0xff5a1e,power:230})
 craterGlow=glow(scene,crater.x,80,crater.z,62,34,0xff5a18,.2)
 for(let i=0;i<9;i++){
  const puff=glow(scene,crater.x,90,crater.z,30,30,0x6b5d66,.3)
  puff.material.blending=T.NormalBlending;lavaSmoke.push(puff)
 }
 // Four rotated rectangles approximate each contour of the round mountain.
 const contour=[77,60,45,32,20]
 contour.forEach((r,i)=>{
  for(const deg of [15,35,55,75])solid(crater.x,crater.z,2*r*cos(deg*PI/180),2*r*sin(deg*PI/180),i<4?craterHeight(contour[i+1]):84)
 })
 for(let i=0;i<70;i++){
  const a=rand()*6.28,r=80+rand()*4,s=.5+rand()*1.5
  mesh(g,new T.DodecahedronGeometry(s),0x443a40,crater.x+r*cos(a),s*.3,crater.z+r*sin(a)).rotation.set(a,r,0)
 }
 for(const s of emberStops){sites.push(s);venue(s)}
 // Arrivals pavilion and the beach bungalows.
 for(const dx of [-1,1])for(const dz of [-1,1]){cyl(g,wood,X+80+dx*9,3,168+dz*13,.5,6);solid(X+80+dx*9,168+dz*13,1,1,8)}
 cyl(g,thatch,X+80,8.6,168,20,5.4,4,3).rotation.y=PI/4
 label(g,'EMBER ISLE',X+70,5.4,168,24,3.4,-PI/2,'#ffd28a','#3b2026')
 label(g,'WELCOME',X+80,5.4,182,14,2.6,0,'#ffd28a','#3b2026')
 for(let i=0;i<9;i++){
  const x=X+172+4*sin(i*3),z=-300+i*82
  box(g,wood,x,.5,z,13,.7,12);box(g,0xe9d9bd,x+.6,2.7,z,10,3.8,9.6)
  cyl(g,thatch,x+.5,6.1,z,9.8,3.6,4,.8).rotation.y=PI/4
  box(g,wood,x-4.5,2,z,.16,2.6,1.4);box(g,lamp,x-4.52,2.9,z-2.8,.14,1.3,1.6);box(g,lamp,x-4.52,2.9,z+2.8,.14,1.3,1.6)
  solid(x,z,13,12,8);cityLights.push({x:x-7,y:3.2,z,color:0xffc070,power:80})
 }
 for(let j=0;j<emberPalms;j++){
  const east=j%2,size=.85+.33*sin(j*9),r=.23*size,k=Math.floor(j/2)
  plantPalm(X+(east?212+13*sin(j*5):-243+9*sin(j*7)),-430+k*41+7*sin(j*3),j,{tree:true,scale:V(size,size,size),top:11*size,w:r,d:r})
 }
 registerScenery(g);bake(g,230)
 seed=previous
}
function animateEmber(){
 const near=abs(player.x-emberX)<1400
 emberIsle.visible=craterGlow.visible=near
 craterGlow.material.opacity=.16+dusk*.6
 lavaSmoke.forEach((p,i)=>{
  p.visible=near
  const t=(clock*.05+i/lavaSmoke.length)%1
  p.position.set(crater.x+t*38+3*sin(clock*.3+i),80+t*82,crater.z+5*sin(i*4+t*3))
  p.scale.setScalar(18+t*46);p.material.opacity=.32*sin(PI*t)
 })
}
buildEmber()
for(const root of [town,decor,arena])registerScenery(root)
bake(roads,276);roads.traverse(o=>o.castShadow=false);bake(town,276)
// Palm Key uses the same rounded coastline for rendering, maps and driving limits.
const aircraft=[
 {key:'falcon',name:'F-16 Fighting Falcon',short:'F-16',price:200,speed:196},
 {key:'su57',name:'Sukhoi Su-57',short:'Su-57',price:250,speed:235},
 {key:'an225',name:'Antonov An-225',short:'An-225',price:250,speed:190,cargo:true},
 {key:'spirit',name:'B-2 Spirit',short:'B-2',price:250,speed:211,bomber:true},
 {key:'starfighter',name:'Lockheed F-104 Starfighter',short:'F-104',price:225,speed:260},
 {key:'gulfstream',name:'Gulfstream G700',short:'G700',price:250,speed:273,luxury:true}
]
const jetKeys=['Digit1','Digit2','Digit3','Digit6','Digit7','Digit0']
const jetShortcut=index=>jetKeys[index].slice(-1)
const airport=group(world),hangars=[]
function buildAirport(){
 const g=airport,X=islandX,white=0xfff4d9,blue=0x18334b,gold=0xff993a
 const glass=std(0x2386a5,.18,.4),lamp=flat(0xa3faff),red=flat(0xff3930)
 for(const [r,y,color] of [[286,-.24,0x209b9d],[260,-.056,0xeacf97],[225,-.025,0x729858]]){
  const outline=new T.Shape()
  for(let i=0;i<=32;i++){
   const a=i*PI/32
   if(!i)outline.moveTo(r,612)
   else outline.lineTo(r*cos(a),612+r*sin(a))
  }
  for(let i=0;i<=32;i++)outline.lineTo(-r*cos(i*PI/32),-520-r*sin(i*PI/32))
  mesh(g,new T.ShapeGeometry(outline),color,X,y,92).rotation.x=-PI/2
 }
 const slab=(m,x,z,w,d,y=0)=>box(g,m,X+x,y-.025,z,w,.05,d)
 slab(0x70777a,69,-42,114,560,-.01)
 slab(0x343b46,0,46,36,1420)
 for(let z=-594;z<=686;z+=32)slab(white,0,z,.66,15,.012)
 for(const side of [-1,1]){
  slab(white,side*16,46,.26,1410,.012)
  for(let z=-654;z<=746;z+=20)box(g,lamp,X+side*17,.17,z,.45,.34,.65)
  for(let i=-5;i<=5;i++){
   slab(white,i*2.7,46+side*680,1.4,22,.012)
   box(g,red,X+i*3,.15,46+side*706,.5,.3,.5)
  }
  for(let j=0;j<4;j++)slab(white,side*10,46+side*(592-36*j),3,16,.012)
 }
 slab(gold,43,-42,.27,554,.01)
 for(let z=50;z<=210;z+=40)slab(gold,65,z,44,.24,.01)
 for(let i=0;i<aircraft.length;i++){
  const z=-15-i*52,x=X+86
  slab(gold,78,z,70,.25,.014)
  box(g,blue,X+105,12,z,40,1,51)
  box(g,white,X+123.6,5.8,z,.8,11.6,50)
  solid(X+123.6,z,.8,50,13)
  for(const side of [-1,1]){
   box(g,white,X+105,5.8,z+side*24.6,38,11.6,.8)
   solid(X+105,z+side*24.6,38,.8,13)
   box(g,blue,x,5.8,z+side*23.5,1,11.6,2)
   solid(x,z+side*23.5,1,2,13)
   slab(gold,104,z+side*21,34,.18,.013)
   for(let j=0;j<5;j++){
    box(g,blue,X+89+j*8,5.65,z+side*24,.38,11.3,.46)
    box(g,lamp,X+89+j*8,11.41,z+side*10,.26,.15,13)
   }
  }
  box(g,blue,x,10.8,z,1,2.2,48)
  label(g,'H0'+(i+1)+'  /  '+aircraft[i].short,x-.6,10.8,z,18,2,-PI/2)
  const door=group(world,x,0,z)
  for(let j=0;j<10;j++){
   const slat=group(door,0,j+.5)
   box(slat,0x52657a,0,0,0,.28,.995,45)
   box(slat,j?blue:gold,-.16,-.44,0,.09,.105,45)
   if(j===4)for(let k=-5;k<=5;k++)box(slat,glass,-.16,0,k*3.9,.12,.59,3.45)
  }
  const gate={x,z,w:.16,d:22.5,top:10}
  const hull={x:X+105,z,w:[7.5,8,12.6,8,8.6,11.4][i],d:i===2?1.7:i===5?1.3:1.1,top:4,down:true}
  const wings={x:X+107,z,w:2.1,d:[4.9,6.7,13.4,21.5,3.65,10.4][i],top:3,down:true}
  colliders.push(gate,hull,wings)
  hangars.push({i,x,z,door,gate,hull,wings,open:0,stored:false,tow:0})
 }
 // Glazed departures hall and cantilevered shade canopy.
 box(g,glass,X+100,5,97,32,10,76)
 solid(X+100,97,32,76,12)
 for(let z=59;z<=135;z+=4)box(g,white,X+83.8,5,z,.5,10,.38)
 for(let x=84;x<=116;x+=4)box(g,white,X+x,5,135,.4,10,.4)
 box(g,blue,X+98,10,97,40,1,81)
 box(g,gold,X+97.8,10.65,97,41,.4,82)
 box(g,white,X+81,4,97,9,.4,78)
 label(g,'PALM KEY  /  DEPARTURES',X+77.8,9.5,97,45,4,-PI/2)
 label(g,'PALM KEY',X+98,8,137.6,23,4)
 const x=X+77,z=30
 solid(x,z,8,8,43)
 cyl(g,white,x,14,z,4,28,12,2.6)
 for(const y of [6,10,14])cyl(g,gold,x,y,z,4-y*.05+.05,1.4,12)
 cyl(g,blue,x,28,z,3,4,12,8)
 cyl(g,glass,x,32,z,7,4,12,8)
 cyl(g,white,x,34.4,z,8.8,.9)
 cyl(g,blue,x,38,z,.24,8)
 cyl(g,red,x,42,z,.55,1)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  rod(g,blue,V(x+7*cos(a),30,z+7*sin(a)),V(x+8*cos(a),34,z+8*sin(a)),.14)
 }
 for(const side of [-1,1])for(let j=0;j<islandPalmsPerSide;j++){
  const size=.85+.33*sin(j*9),r=.23*size
  plantPalm(X+(side<0?-212:175+29*sin(j*12.1)),j*31-528,j,{tree:true,scale:V(size,size,size),top:11*size,w:r,d:r})
 }
 registerScenery(g);bake(g,230)
}
buildAirport()
raisePoles()

const paneMap=texture(256,256,c=>{
 const tint=c.createLinearGradient(0,0,0,256)
 tint.addColorStop(0,'#275578');tint.addColorStop(.56,'#98e4f4');tint.addColorStop(1,'#396485')
 c.fillStyle=tint;c.fillRect(0,0,256,256)
 c.fillStyle='#e9ffff35'
 for(let x of [30,48,165]){
  c.beginPath();c.moveTo(x,0);c.lineTo(x+9,0);c.lineTo(x+117,256);c.lineTo(x+108,256);c.fill()
 }
 c.strokeStyle='#143247';c.lineWidth=5;c.strokeRect(0,0,256,256)
 c.fillStyle='#e4ffff';c.fillRect(3,3,1,250);c.fillRect(3,160,250,2)
})
const glazing=new T.InstancedMesh(unit,std(0xffffff,.1,.46,{map:paneMap,transparent:true,opacity:.68,
 emissiveMap:paneMap,emissive:0xffffff,emissiveIntensity:.22}),panes.length)
for(let p of panes)glazing.setMatrixAt(p.index,new T.Matrix4().makeScale(p.w*2,3.92,p.d*2).setPosition(p.x,1.96,p.z))
world.add(glazing)
// Car workshop. Cross sections run from the front splitter to the rear deck.
const rubber=std(0x101016,.83),black=std(0x10101a,.27,.46),silver=std(0xa7aab0,.26,.78),rim=std(0x383941,.24,.74),red=flat(0xff1829),led=flat(0xff5435),light=flat(0xfff6e4),blue=flat(0x158bff)
const glass=std(0x192739,.085,.38,{transparent:true,opacity:.66,side:T.DoubleSide,depthWrite:false}),cracked=std(0xa1b9cb,.29,.24,{side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,map:texture(512,512,c=>{
 c.fillStyle='#405264';c.fillRect(0,0,512,512)
 for(let [x,y] of [[191,123],[395,349],[68,220]]){
  for(let i=0;i<25;i++){
   c.strokeStyle=i%3?'#cfeeffac':'#ffffff44';c.lineWidth=i%4?.9:1.8
   c.beginPath();c.moveTo(x,y)
   for(let j=1;j<=9;j++){
    const a=i*.252+.07*sin(i*7+j*3.6),r=j*(11+6*cos(i*3))
    c.lineTo(x+cos(a)*r,y+sin(a)*r)
   }
   c.stroke()
  }
 }
})})
const palette=[0xff8114,0xd21c32,0x146edb,0xfff6e4,0x29ae95,0x36323d,0x8c4deb,0xe6d446]
// Model order is shared by save files, audio, bodywork and garage bays.
const models=[
 {name:'MINI Cooper',price:35,speed:39,power:7,grip:8,width:.88,length:1.97,height:1.54,hatch:true},
 {name:'Toyota Camry',price:75,speed:47,power:8,grip:9,width:.94,length:2.35,height:1.44},
 {name:'Jeep Grand Cherokee',price:110,speed:44,power:9,grip:8,width:1.03,length:2.44,height:1.78,hatch:true},
 {name:'Volkswagen Golf R',price:160,speed:55,power:12,grip:10,width:.97,length:2.09,height:1.39,hatch:true,wing:true},
 {name:'Chevrolet Corvette Stingray',price:220,speed:62,power:14,grip:10,width:1.05,length:2.3,height:1.23},
 {name:'Audi R8 V10',price:360,speed:74,power:17,grip:12,width:1.08,length:2.36,height:1.16,wing:true},
 {name:'Rimac Nevera',price:500,speed:86,power:21,grip:14,width:1.09,length:2.39,height:1.12,wing:true},
 {name:'Dodge Charger Pursuit',price:0,speed:59,power:13,grip:10,width:1,length:2.42,height:1.46},
 {name:'Lamborghini Huracán STO',price:245,speed:87,power:19,grip:14,width:1.025,length:2.275,height:1.16,wing:true},
 {name:'Ferrari 458 Italia',price:235,speed:89,power:18,grip:12.8,width:.985,length:2.265,height:1.215},
 {name:'Ford Mustang GT',price:145,speed:70,power:14,grip:9.4,width:.96,length:2.4,height:1.39},
 {name:'Ford F-150',price:95,speed:49,power:10,grip:7.6,width:1.05,length:2.79,height:1.93},
 {name:'McLaren Speedtail',price:250,speed:367/3.6,power:29,grip:15,width:1.04,length:2.57,height:1.16},
 {name:'BMW M5',price:175,speed:85,power:16,grip:11,width:1,length:2.51,height:1.48},
 {name:'Tesla Roadster',price:195,speed:111,power:25,grip:13,width:1.02,length:2.28,height:1.21},
 {name:'Pagani Zonda R',price:250,speed:1000/3.6,power:64,grip:17,width:1.04,length:2.445,height:1.15,wing:true},
 {name:'GMC Yukon',price:135,speed:50,power:11,grip:7.7,width:1.045,length:2.67,height:1.94,hatch:true},
 {name:'Subaru Outback',price:85,speed:52,power:9,grip:9.7,width:.94,length:2.435,height:1.63,hatch:true},
 {name:'Mazda CX-5',price:90,speed:54,power:10,grip:10,width:.925,length:2.29,height:1.68,hatch:true},
 {name:'Mercedes-Benz GLS 450',price:210,speed:68,power:14,grip:10.3,width:1.015,length:2.605,height:1.84,hatch:true},
 {name:'Bugatti Chiron',price:250,speed:420/3.6,power:24,grip:14,width:1.02,length:2.27,height:1.21},
 {name:'Honda Civic',price:60,speed:52,power:8,grip:9.5,width:.9,length:2.335,height:1.42},
 {name:'ThrustSSC',price:250,speed:1228/3.6,power:76,grip:13,width:1.14,length:3.55,height:1.37},
 {name:'Yangwang U9 Xtreme',price:250,speed:496/3.6,power:31,grip:16,width:1.035,length:2.49,height:1.29},
 {name:'Honda CBR1000RR-R',price:70,speed:299/3.6,power:17,grip:12,width:.42,length:1.12,height:1.55,bike:true},
 {name:'Ferrari SF-24',price:225,speed:355/3.6,power:25,grip:20,width:1,length:2.69,height:1.13,formula:true},
 {name:'Rolls-Royce Phantom',price:240,speed:250/3.6,power:11,grip:9.8,width:1.01,length:2.88,height:1.65,phantom:true},
 {name:'McLaren 720S',price:250,speed:341/3.6,power:18,grip:15,width:.965,length:2.272,height:1.196,mclaren720:true},
 {name:'Rolls-Royce Phantom Limousine',price:250,speed:225/3.6,power:10,grip:9.2,width:1.01,length:4.28,height:1.65,phantom:true,limo:true,axle:.7395}
]
// Wheel position as a share of half the body length.
for(const m of models)m.axle??=.613
const showroom=models.map((_,i)=>i).filter(i=>i!==7).sort((a,b)=>models[a].price-models[b].price)
function surface(g,m,rows){
 let pos=[],uv=[],idx=[],w=rows[0].length
 rows.forEach((row,i)=>row.forEach((p,j)=>{
 pos.push(...p);uv.push(j/(w-1),i/(rows.length-1));let n=i*w+j
 if(i*j)idx.push(n-w-1,n-w,n,n-w-1,n,n-1)
 }))
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(g,geo,m)
}
const wheel=group(scene)
function axle(g,m,x,r,d){let o=cyl(g,m,x,0,0,r,d,32);o.rotation.z=PI/2;return o}
axle(wheel,rubber,0,.35,.26);axle(wheel,rim,.134,.281,.018);axle(wheel,black,.145,.253,.018);axle(wheel,silver,.154,.193,.012);axle(wheel,rim,.169,.071,.045)
for(let i=0;i<10;i++){
 let a=i*PI/5;box(wheel,i%2?black:rim,.17,.14*cos(a),.14*sin(a),.035,.222,.036).rotation.x=a+.16
 if(i%2)axle(wheel,silver,.195,.009,.01).position.set(.195,.046*cos(a),.046*sin(a))
}
for(let radius of [.263,.286,.321]){
 const ring=mesh(wheel,new T.TorusGeometry(radius,radius===.263?.008:.004,6,40),radius===.263?silver:rubber,.151,0,0)
 ring.rotation.y=PI/2
}
for(let i=0;i<24;i++){
 let t=i*PI/12
 for(let s of [-1,1])box(wheel,rubber,s*.072,.348*cos(t),.348*sin(t),.105,.006,.023).rotation.set(t,s*.24,0,'XYZ')
 axle(wheel,black,.162,.007,.004).position.set(.162,.166*cos(t),.166*sin(t))
}
bake(wheel);wheel.removeFromParent()
const alloys={}
for(let id=0;id<models.length;id++){
 const w=group(scene),spokes=[8,10,5,5,5,10,7,6,5,5,5,6,7,5,10,10,6,5,10,5,8,5,12,7,6,10,20,5,20][id]
 axle(w,rubber,0,.348,.225)
 for(const side of [-1,1])mesh(w,new T.TorusGeometry(.316,.034,6,36),rubber,side*.107,0,0).rotation.y=PI/2
 axle(w,black,.136,id===11?.213:.282,.023)
 axle(w,rim,.154,.207,.015)
 mesh(w,new T.TorusGeometry(.246,.012,6,36),silver,.158,0,0).rotation.y=PI/2
 for(let i=0;i<spokes;i++){
  const a=i*PI*2/spokes
  for(let j of ([2,3,4,8,10,13,16,17,19,21,23,27].includes(id)?[-1,1]:[0])){
   const m=id===15?0xcfa456:[3,7,8,11,27].includes(id)?rim:silver
   rod(w,m,V(.185,.046*cos(a),.046*sin(a)),V(.17,.262*cos(a+.225*j),.262*sin(a+.225*j)),id===11?.041:.024,6,.015)
  }
  axle(w,silver,.2,.011,.021).position.set(.2,.038*cos(a),.038*sin(a))
 }
 if(models[id].bike){
  axle(w,rim,-.145,.214,.02)
  mesh(w,new T.TorusGeometry(.246,.012,6,36),silver,-.158,0,0).rotation.y=PI/2
  for(let i=0;i<spokes;i++){
   const a=i*PI*2/spokes
   rod(w,silver,V(-.185,0,0),V(-.17,.262*cos(a),.262*sin(a)),.021)
  }
 }
 axle(w,black,.181,.055,.03)
 axle(w,id===9?0xfdbd23:rim,.2,.028,.012)
 for(let r of [.267,.309,.33])mesh(w,new T.TorusGeometry(r,.008,6,40),r===.267?rim:rubber,.147,0,0).rotation.y=PI/2
 if(models[id].phantom){
  axle(w,silver,.194,.154,.024)
  axle(w,black,.211,.071,.016)
  mesh(w,new T.TorusGeometry(.291,.008,6,40),white,.145,0,0).rotation.y=PI/2
 }
 bake(w);w.removeFromParent();alloys[id]=w
}
const plateMat=new T.MeshBasicMaterial({map:texture(384,100,c=>{
 c.fillStyle='#ffedc4';c.fillRect(0,0,384,100);c.fillStyle='#21172b';c.textAlign='center';c.font='900 65px Helvetica Neue';c.fillText('PS • 072',192,80)
 c.fillStyle='#bf5127';c.font='bold 17px Arial';c.fillText('P O R T   S O L',192,18)
})})
const grille=new T.MeshStandardMaterial({roughness:.44,metalness:.45,map:texture(768,96,(c,w,h)=>{
 c.fillStyle='#0d0d12';c.fillRect(0,0,w,h)
 for(let i=0;i<60;i++)for(let j=0;j<9;j++){
 let x=i*14+(j%2)*7,y=j*12
 c.beginPath()
 for(let a=0;a<6;a++)c.lineTo(x+6.6*sin(a*PI/3),y+6.6*cos(a*PI/3))
 c.closePath();c.strokeStyle='#525158';c.lineWidth=1.5;c.stroke()
 }
})})
// Model-specific fascias, light signatures and engine covers.
function coachwork(g,paint,id,W,L,B){
 const speedtail=id===12,m5=id===13,sto=id===8,italia=id===9,truck=id===11,pony=id===10
 const panel=(m,x,y,z,w,h,d,r=0)=>box(g,m,x,y,z,w,h,d,r)
 const pipe=(x,y,r)=>{
  for(const [m,d,k] of [[silver,.118,1],[rubber,.128,.81]])
   cyl(g,m,x,y,L+d,r*k,.084,24).rotation.x=PI/2
 }
 const strip=(m,a,b,r=.014)=>rod(g,m,V(...a),V(...b),r)
 const floor=truck?.32:.16
 panel(paint,0,(B+floor)/2,L-.15,W*1.72,B-floor,.36,.08)
 panel(black,0,floor+.1,L,W*1.76,.19,.18,.04)

 card(g,plateMat,0,truck?.67:.436,L+.086,.398,.112)
 if(truck){
  panel(rubber,0,.85,1.56,1.607,.03,1.94)
  for(let j=-7;j<=7;j++)panel(black,j*.105,.868,1.57,.029,.022,1.93)
  panel(black,0,1.12,L+.04,.364,.08,.05,.018)
  panel(silver,0,.424,L+.064,1.92,.146,.184,.032)
  panel(silver,0,.812,-L,1.48,.62,.16,.04)
  card(g,grille,0,.812,-L-.088,1.39,.54,PI)
  for(let j=-1;j<=1;j++)panel(rim,0,.812+j*.132,-L-.094,1.38,.042,.025)
 }else{
  panel(black,0,B-.195,L+.037,1.69,.204,.063,.031)
  card(g,grille,0,B-.19,L+.073,1.58,.172)

  for(let j=-4;j<=4;j++)panel(black,j*.129,.188,L+.019,.02,.115,.254).rotation.x=-.19
  if(!pony&&!m5&&!speedtail&&id!==14){
   panel(black,0,.827,1.642,1.115,.068,.92,.031).rotation.x=.056
   for(let j=0;j<7;j++)panel(sto?rim:silver,0,.91-.007*j,1.37+j*.106,.984-.021*j,.021,.043).rotation.x=.39
  }
 }
 for(let d of [-1,1]){
  const rear=L+.091
  if(id===15){
   // Four high central exhausts and recessed circular lights.
   for(let j of [-1,1])pipe(d*.069,.645+j*.067,.063)
   for(let j=0;j<3;j++){
    const x=d*(.49+.124*j)
    cyl(g,black,x,.651,rear,.066,.054,22).rotation.x=PI/2
    mesh(g,new T.TorusGeometry(.044,.011,7,22),j===1?led:red,x,.651,rear+.032)
   }
   panel(black,d*.944,1.081,L-.144,.029,.227,.371,.013)
   panel(black,d*.937,.49,.776,.061,.34,.437,.029).rotation.x=.51
   strip(black,[d*1.01,.203,-.95],[d*1.024,.26,1.02],.045)
   strip(paint,[d*.58,1.12,.33],[d*.811,.831,1.88],.051)
   panel(black,d*.432,.31,L+.009,.033,.237,.32)
  }else if(id===14){
   strip(red,[0,.703,rear],[d*.76,.733,rear],.018)
   strip(red,[d*.76,.733,rear],[d*.652,.648,rear],.017)
   panel(black,d*.672,.911,1.302,.103,.074,.95,.031).rotation.x=.352
  }else if(speedtail){
   strip(red,[d*.19,.661,rear],[d*.754,.685,rear],.016)
   strip(led,[d*.69,.68,rear],[d*.752,.62,rear],.01)
   strip(black,[d*.904,.296,-.88],[d*1.011,.687,1.09],.049)
   panel(black,d*.882,.523,.78,.075,.31,.68,.037).rotation.x=.62
   panel(black,d*.336,.792,L-.391,.27,.021,.454,.01).rotation.x=.09
   pipe(d*.284,.291,.074)
  }else if(m5){
   for(let i=0;i<2;i++){
    pipe(d*(.526+i*.157),.29,.066)
   }
   strip(red,[d*.279,.74,rear],[d*.785,.761,rear],.024)
   strip(red,[d*.492,.668,rear],[d*.785,.681,rear],.019)
   strip(led,[d*.283,.734,rear],[d*.403,.672,rear],.017)
   panel(black,d*.934,.781,.965,.048,.038,.195)
   panel(black,d*.408,.921,L-.054,.821,.032,.111)
  }else if(sto){
   for(let k=0;k<3;k++){
    const x=d*(.442+k*.146)
    strip(red,[x,.648,rear],[x+d*.076,.697,rear])
    strip(led,[x,.648,rear],[x+d*.076,.598,rear])
   }
   pipe(d*.294,.593,.085)
   panel(black,d*.918,.528,.692,.065,.31,.504,.032).rotation.x=.52
   panel(black,d*.414,.914,1.61,.086,.192,1.05,.037).rotation.x=.23
   panel(black,d*.95,1.082,L-.142,.034,.154,.341,.02)
   strip(black,[d*.974,.231,-.98],[d*.982,.356,.91],.044)
  }else if(italia){
   const x=d*.644
   cyl(g,black,x,.67,rear,.146,.075,32).rotation.x=PI/2
   for(let r of [.104,.072])mesh(g,new T.TorusGeometry(r,.018,8,36),r>.08?red:led,x,.67,rear+.046)
   panel(black,d*.628,.438,L+.049,.376,.111,.078,.039)
   strip(black,[d*.91,.394,.33],[d*.963,.689,1.08],.048)
   strip(paint,[d*.85,.794,1.86],[d*.532,1.16,.422],.06)
  }else if(pony){
   for(let j=0;j<3;j++){
    panel(red,d*(.49+j*.126),.719,rear,.071,.178,.034,.013).rotation.z=-d*.14
    panel(black,d*(.226+j*.056),.918,-1.085,.036,.028,.326).rotation.x=.054
   }
   for(let j of [0,1])pipe(d*(.558+j*.148),.303,.064)
   panel(black,d*.56,.939,L-.09,.581,.057,.168,.021)
  }else{
   panel(black,d*.829,.938,L+.019,.197,.538,.12,.045)
   panel(red,d*.829,.938,rear,.144,.468,.028,.013)
   panel(light,d*.829,.899,rear+.018,.131,.051,.023)
   panel(black,d*.826,.866,-L,.25,.461,.168,.035)
   for(let j of [-1,1])panel(light,d*.826,.866+.152*j,-L-.09,.23,.042,.03)
   panel(light,d*.919,.866,-L-.09,.04,.32,.03)
   panel(rubber,d*.941,1.267,1.61,.135,.044,2.26)
   panel(silver,d*1.018,.317,-.17,.202,.065,1.98)
   pipe(d*.78,.317,.074)
  }
 }
 if(id===15){
  panel(black,0,1.204,.278,.336,.151,.746,.066)
  panel(rim,0,1.029,1.141,.072,.289,1.276,.028).rotation.x=.238
  panel(black,0,.864,L-.19,1.73,.047,.179)
 }
 if(italia)for(let j=-1;j<=1;j++)pipe(j*.137,.285,.064)
 if(sto){
  panel(black,0,1.198,.473,.258,.131,.524,.052)
  panel(black,0,1.039,1.164,.049,.219,1.18,.023).rotation.x=.226
 }
}

// Cabin endpoints, roof span, roof half-width, front edge height and sweep.
const profiles=[
 [-.50,-.27,.58,.91,.716,.80,.20], // MINI
 [-.51,-.16,.32,.73,.635,.70,.21],
 [-.49,-.24,.61,.93,.739,.95,.13],
 [-.55,-.20,.53,.90,.688,.72,.18],
 [-.58,-.13,.16,.60,.542,.53,.32],
 [-.60,-.18,.23,.60,.579,.57,.23],
 [-.60,-.13,.16,.68,.54,.49,.37],
 [-.48,-.14,.33,.71,.65,.76,.18],
 [-.65,-.14,.18,.56,.555,.50,.32],
 [-.61,-.14,.16,.63,.534,.53,.36],
 [-.39,-.045,.225,.81,.61,.77,.21],
 [-.56,-.32,.15,.20,.751,1.19,.09],
 [-.65,-.13,.10,.83,.504,.48,.41],
 [-.49,-.16,.36,.72,.661,.76,.17],
 [-.62,-.13,.21,.75,.56,.49,.36],
 [-.55,-.17,.12,.52,.485,.45,.37],
 [-.49,-.26,.84,.975,.779,1.19,.09],
 [-.54,-.21,.69,.96,.723,.81,.17],
 [-.46,-.14,.56,.93,.695,.86,.21],
 [-.48,-.21,.74,.97,.746,1.04,.13],
 [-.58,-.18,.23,.64,.578,.54,.21],
 [-.54,-.18,.35,.805,.671,.735,.165],
 null, // ThrustSSC uses its own body mesh.
 [-.606,-.169,.237,.699,.563,.499,.253],
 null,null, // Motorcycle and single-seater have dedicated bodies.
 [-.395,-.19,.47,.797,.734,1.02,.074],
 [-.585,-.145,.21,.655,.565,.473,.286]
]
// Four family vehicles share the wagon shell but have individual trim and lamps.
function wagonTrim(g,id,W,L,B,H,paint){
 const yukon=id===16,outback=id===17,mazda=id===18,gls=id===19
 const y=B-(yukon?.31:.29),width=yukon?1.28:gls?1.19:mazda?1.13:.94
 const h=yukon?.59:gls?.49:mazda?.48:.39
 const front=-L-.058
 box(g,paint,0,(B+.21)/2,-L+.085,W*1.78,B-.24,.24,.102)
 box(g,silver,0,y,front,width,h,.098,.048)
 box(g,grille,0,y+.009,front-.036,width-.072,h-.073,.068,.033)
 if(yukon||gls||outback){
  const n=gls?2:outback?3:5
  for(let i=0;i<n;i++)box(g,outback?rim:silver,0,y+(i-(n-1)/2)*(gls?.152:.087),front-.078,width-.094,gls?.055:.019,.021)
 }
 if(yukon)label(g,'GMC',0,y,front-.098,.38,.126,PI,'#ee2634','#17191d')
 else if(gls){
  cyl(g,black,0,y,front-.094,.155,.03,32).rotation.x=PI/2
  mesh(g,new T.TorusGeometry(.148,.012,6,36),silver,0,y,front-.114)
  for(let i=0;i<3;i++)rod(g,silver,V(0,y,front-.12),V(.144*sin(i*PI*2/3),y+.144*cos(i*PI*2/3),front-.12),.013)
 }else{
  ell(g,silver,0,y,front-.082,.117,.079,.025)
  ell(g,outback?0x123b81:black,0,y,front-.096,.102,.065,.021)
  for(const d of [-1,1]){
   if(mazda)rod(g,silver,V(0,y-.026,front-.121),V(d*.092,y+.036,front-.115),.011)
   else for(let i=0;i<3;i++)ell(g,silver,(i-1)*.052,y+d*.022,front-.118,.012,.009,.005)
  }
 }
 box(g,black,0,.34,-L,1.69,.19,.115,.045)
 box(g,silver,0,.269,-L-.047,1.09,.043,.045,.019)
 box(g,paint,0,(B+.24)/2,L-.095,W*1.77,B-.18,.29,.093)
 box(g,black,0,.34,L-.017,W*1.8,.194,.21,.063)
 box(g,silver,0,.299,L+.087,1.14,.048,.028)
 box(g,black,0,.598,L+.057,.53,.174,.026,.012)
 card(g,plateMat,0,.6,L+.073,.436,.119)
 label(g,yukon?'Y U K O N':outback?'OUTBACK':mazda?'CX-5':'GLS 450',0,B-.105,L+.062,.41,.073,0,'#fafafa','#191d24')
 box(g,paint,0,H-.046,profiles[id][2]*L,1.51,.07,.265,.032)
 for(const d of [-1,1]){
  const x=d*(width/2+.835)*.5,w=.89-width/2
  box(g,black,x,B-.139,-L,w,yukon?.363:.158,.132,.049)
  box(g,light,x,B-.085,-L-.07,w-.016,.031,.029,.012)
  if(yukon){
   box(g,light,d*.85,B-.228,-L-.071,.04,.307,.03)
   box(g,light,x,B-.374,-L-.069,w,.034,.03)
  }else{
   ell(g,light,x,B-.15,-L-.072,.047,.039,.024)
   rod(g,silver,V(d*width*.44,y-h*.43,front-.051),V(d*.798,B-.117,-L-.064),.015)
  }
  box(g,red,d*(yukon?.797:.61),B-.19,L+.064,yukon?.138:.44,yukon?.57:.118,.069,.028)
  box(g,led,d*.667,B-.17,L+.103,.276,.028,.018)
  if(mazda)mesh(g,new T.TorusGeometry(.069,.018,6,24),led,d*.694,B-.19,L+.104)
  box(g,black,d*W*.975,.305,0,.099,.143,L*.86,.04)
  box(g,silver,d*W*.995,.342,0,.066,.027,L*.83)
  if(!mazda){
   const a=-.41,b=profiles[id][2]*L-.15
   rod(g,outback?black:silver,V(d*.65,H+.057,a),V(d*.65,H+.057,b),outback?.048:.029)
   for(const t of [a,b])box(g,black,d*.65,H+.005,t,.078,.12,.191,.033)
  }
  if(outback||mazda)for(const end of [-1,1]){
   const arch=mesh(g,new T.TorusGeometry(.409,outback?.047:.03,6,24,PI),black,d*W*.983,.35,end*L*.613)
   arch.rotation.y=PI/2
  }
 }
}
function noseDetail(g,paint,id,W,L){
 const [, , , , ,top,sweep]=profiles[id]
 const sport=[4,5,6,8,9,12,14,15].includes(id)
 const depth=x=>-L+sweep*(x/W)**2
 // Fit grille sections to the bumper curvature, with a separate lower lip.
 function insert(mat,x,width,y,h,lower=1,offset=.021){
  const path=[]
  for(let j=0;j<=16;j++){
   const u=j/8-1
   path.push([1,0].map(k=>{
    const xx=x+width*.5*u*(k?1:lower)
    return [xx,y+h*(k-.5),depth(xx)-offset]
   }))
  }
  surface(g,mat,path.reverse())
 }
 function line(mat,a,b,r=.015){
  rod(g,mat,V(a[0],a[1],depth(a[0])-.046),V(b[0],b[1],depth(b[0])-.046),r,8)
 }
 const floor=id===11?.301:sport?.13:.164
 insert(black,0,1.68*W,floor+.032,.064,1.035,.055)
 if(id===11)return
 if(id===0){
  box(g,silver,0,.499,-L,.976,.41,.095,.047)
  box(g,black,0,.502,-L-.036,.917,.36,.08,.039)
  for(let j=-2;j<=2;j++)box(g,rim,0,.5+j*.055,-L-.082,.805,.013,.011)
  insert(black,0,.75,.246,.079)
 }else if(id===2){
  for(let j=-3;j<=3;j++){
   const x=j*.129
   box(g,silver,x,.756,depth(x)-.018,.119,.296,.061,.03)
   box(g,black,x,.756,depth(x)-.042,.081,.261,.035,.017)
  }
  insert(black,0,1.51,.423,.172,.86)
  insert(silver,0,1.21,.257,.064,.93,.045)
 }else if(id===13){
  for(const d of [-1,1]){
   box(g,silver,d*.219,.576,-L-.021,.416,.275,.083,.039)
   box(g,black,d*.219,.576,-L-.05,.382,.241,.061,.029)
   for(let i=0;i<7;i++)box(g,rim,d*(.063+i*.052),.576,-L-.089,.014,.219,.015)
  }
  insert(grille,0,.94,.283,.148,.92)
 }else if(id===5||id===10){
  insert(id===5?silver:rim,0,1.05,top-.227,.384,.81)
  insert(grille,0,.996,top-.227,.337,.8,.034)
  if(id===5)for(let j=-1.5;j<=1.5;j++)mesh(g,new T.TorusGeometry(.041,.007,5,16),silver,j*.068,.445,-L-.061)
 }else if(id===3||id===7){
  insert(black,0,1.49,top-.131,.146)
  insert(grille,0,1.45,.327,.214,.86)
  if(id===3)insert(silver,0,1.31,top-.134,.02,1,.056)
 }else if(id===1){
  insert(grille,0,.94,.364,.304,1.47)
  for(let i=0;i<4;i++)insert(rim,0,1.25-i*.105,.263+i*.063,.014,1,.038)
  insert(black,0,1.13,.59,.064,.47)
 }else{
  insert(grille,0,id===14?1.22:.91,.264,id===14?.089:.158,id===8?1.23:.83)
 }
 for(const d of [-1,1]){
  if(sport||[1,10,13].includes(id)){
   const x=d*W*.646
   insert(black,x,.39,.327,id===14?.118:.207,id===8?1.26:.76)
   for(let j=0;j<2;j++)insert(rim,x,.29,.294+.049*j,.012,.96,.039)
  }
  if(id===0||id===15){
   const x=d*W*.691,y=id===0?.71:.524,r=id===0?.146:.095
   const pod=group(g,x,y,depth(x)-.01)
   pod.rotation.y=-d*.34;pod.rotation.x=.29
   for(let k of (id===0?[0]:[-1,1])){
    const xx=k*.09
    cyl(pod,black,xx,0,0,r,.119,24).rotation.x=PI/2
    mesh(pod,new T.TorusGeometry(r*.88,.014,6,26),id===0?light:silver,xx,0,-.068)
    cyl(pod,light,xx,0,-.065,r*.43,.02,20).rotation.x=PI/2
   }
  }else{
   const y=top-(sport?.041:.128),rise=sport?.105:.036
   const start=W*(id===2?.49:.445),end=W*.841
   const band=[]
   for(let j=0;j<=10;j++){
    const u=j/10,x=d*mix(start,end,u),h=y+rise*u
    band.push([[x,h+.053,depth(x)-.025],[x,h-.043-.057*sin(PI*u),depth(x)-.021]])
   }
   surface(g,black,d>0?band.reverse():band)
   const a=[d*start,y],b=[d*W*.65,y+rise*.46],c=[d*end,y+rise]
   line(light,a,b);line(light,b,c)
   if(id===8||id===6)line(light,b,[d*.77,y-.02])
   if(id===13||id===10)for(let j=0;j<(id===10?3:2);j++){
    const x=d*(.515+j*(id===10?.076:.147))
    line(light,[x,y],[x+d*.036,y-.058],.011)
   }
   if(id===9){
    const z=depth(c[0])
    rod(g,black,V(c[0],c[1],z),V(d*.79,.827,-1.59),.066)
    for(let j=0;j<7;j++)box(g,light,d*.814,c[1]+.044+j*.031,z+j*.064,.068,.015,.027)
   }
  }
 }
}
const templates=[]
function chironTrim(g,paint,L){
 // Rounded horseshoe intake, quad LED clusters and a continuous tail lamp.
 const z=-L-.039
 box(g,black,0,.175,z,1.79,.072,.12,.033)
 box(g,silver,0,.373,z,.452,.478,.172,.085)
 box(g,grille,0,.371,z-.044,.407,.447,.135,.067)
 ell(g,red,0,.525,z-.114,.047,.026,.009)
 box(g,paint,0,.486,L-.117,1.72,.568,.31,.105)
 box(g,grille,0,.536,L+.037,1.67,.347,.072,.035)
 box(g,led,0,.607,L+.082,1.68,.035,.023,.011)
 box(g,black,0,.239,L-.018,1.78,.178,.233,.052)
 card(g,plateMat,0,.451,L+.078,.384,.108)
 for(let i=-3;i<=3;i++)box(g,rim,i*.144,.81,1.715,.058,.058,.65,.02).rotation.x=.11
 for(const d of [-1,1]){
  box(g,grille,d*.552,.326,-L+.024,.553,.212,.156,.057)
  const pod=group(g,d*.607,.535,-L+.035)
  pod.rotation.y=-d*.25
  box(pod,black,0,0,0,.466,.113,.139,.045)
  for(let j=0;j<4;j++)box(pod,light,(j-1.5)*.106,0,-.069,.076,.054,.023,.01)
  box(g,black,d*.937,.552,.68,.117,.52,.63,.058)
  const curve=new T.CatmullRomCurve3([V(d*.6,1.16,.24),V(d*.84,.969,.795),V(d*.992,.645,.99),V(d*.996,.351,.795),V(d*.967,.242,.09),V(d*.939,.242,-.78)])
  mesh(g,new T.TubeGeometry(curve,28,.024,7,false),silver)
  for(const mat of [silver,black])cyl(g,mat,d*.31,.244,L+(mat===black?.117:.101),mat===black?.072:.089,.093,16).rotation.x=PI/2
 }
}
function civicNose(g,L){
 box(g,black,0,.64,-L-.008,1.405,.124,.089,.041)
 box(g,grille,0,.347,-L-.02,1.02,.229,.069,.033)
 box(g,rim,0,.21,-L-.021,1.41,.049,.076,.023)
 for(const d of [-1,1]){
  const lamp=group(g,d*.59,.653,-L+.014)
  lamp.rotation.y=-d*.24;lamp.rotation.z=d*.109
  box(lamp,black,0,0,0,.439,.117,.125,.046)
  box(lamp,light,0,.025,-.067,.407,.022,.018,.008)
  ell(lamp,light,d*.09,-.009,-.069,.054,.031,.013)
  box(g,black,d*.651,.355,-L+.026,.176,.179,.144,.057)
  box(g,silver,d*.035,.639,-L-.06,.012,.071,.013)
 }
 box(g,silver,0,.636,-L-.06,.07,.011,.013)
}
function u9Trim(g,paint,W,L){
 const carbon=std(0x11151c,.38,.43)
 const path=(mat,points,r)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),18,r,6,false),mat)
 box(g,carbon,0,.155,-L+.015,1.874,.081,.318,.038)
 box(g,grille,0,.271,-L-.007,1.15,.192,.112,.051)
 box(g,paint,0,.495,L-.113,1.745,.585,.276,.096)
 box(g,carbon,0,.292,L-.022,1.78,.288,.257,.067)
 box(g,carbon,0,.651,L+.028,1.716,.167,.098,.047)
 box(g,led,0,.663,L+.083,1.605,.028,.021,.01)
 card(g,plateMat,0,.428,L+.112,.415,.115)
 for(let i=-3;i<=3;i++)box(g,carbon,i*.206,.207,L-.026,.028,.222,.428).rotation.x=-.18
 for(const d of [-1,1]){
  const face=(x,y)=>V(d*x,y,-L+.253*(x/W)**2-.039)
  const fork=[face(.38,.481),face(.631,.532),face(.819,.595),face(.817,.45),face(.725,.257)]
  box(g,carbon,d*.71,.366,-L+.087,.307,.285,.114,.052)
  path(carbon,fork,.049)
  path(light,fork.map(v=>v.clone().add(V(0,0,-.048))),.016)
  path(light,[face(.56,.437),face(.676,.472),face(.787,.54)].map(v=>v.add(V(0,0,-.058))),.012)
  box(g,carbon,d*.403,.668,-1.86,.192,.027,.492,.012).rotation.x=-.336
  box(g,carbon,d*.98,.516,.844,.089,.42,.44,.044).rotation.x=.41
  path(carbon,[V(d*.94,.256,-.918),V(d*.961,.247,.39),V(d*1.021,.446,.958),V(d*1.012,.797,1.176)],.055)
  for(let j=0;j<4;j++)box(g,led,d*(.517+j*.085),.628,L+.086,.024,.091,.018).rotation.z=-d*.34
  rod(g,carbon,V(d*.518,.774,L-.455),V(d*.518,1.154,L-.16),.047)
  box(g,carbon,d*.994,1.158,L-.18,.036,.195,.423,.017)
  box(g,paint,d*1.014,1.196,L-.18,.012,.031,.391)
 }
 box(g,carbon,0,1.154,L-.18,2.008,.064,.349,.031).rotation.x=-.115
}
function thrustBody(){
 const g=group(scene),paint=std(0x163e70,.21,.58,{side:T.DoubleSide})
 paint.name='paint'
 const dark=std(0x101827,.29,.64,{side:T.DoubleSide})
 // Elliptical sections form the long spine, cockpit fairing and twin nacelles.
 function loft(m,x,y,sections){
  surface(g,m,sections.map(([z,w,h])=>Array.from({length:29},(_,i)=>{
   const a=i*PI/14
   return [x+w*cos(a),y+h*sin(a),z]
  })))
 }
 loft(paint,0,.528,[[-3.55,.006,.008],[-3.25,.154,.109],[-2.51,.324,.233],[-1.21,.41,.349],[.44,.377,.351],[1.54,.293,.284],[3.29,.172,.194],[3.54,.012,.023]])
 ell(g,dark,0,.811,-.554,.315,.34,1.17)
 ell(g,glass,0,.92,-.688,.275,.311,.747)
 box(g,dark,0,.356,-.12,1.96,.127,4.55,.06)
 for(const d of [-1,1]){
  const x=d*.704
  loft(paint,x,.679,[[-1.83,.369,.399],[-1.67,.409,.443],[-.39,.428,.447],[1.22,.411,.409],[1.89,.343,.342]])
  for(const [z,r,m,len] of [[-1.83,.391,silver,.105],[-1.892,.351,black,.035],[1.923,.356,steel,.27],[2.086,.321,rim,.12],[2.15,.272,black,.03]]){
   cyl(g,m,x,.679,z,r,len,32).rotation.x=PI/2
  }
  for(const z of [-1.91,2.17]){
   mesh(g,new T.TorusGeometry(.237,.019,6,32),z<0?rim:yellow,x,.679,z)
   cyl(g,steel,x,.679,z,.113,.095,20,.025).rotation.x=PI/2
  }
  rod(g,yellow,V(x,1.115,-1.66),V(x,1.092,1.19),.025)
  label(g,'THRUST SSC',d*1.134,.703,-.19,1.76,.234,d*PI/2,'#ffe3a0','#0b1424')
  for(const z of [-2.176,2.176]){
   rod(g,rim,V(0,.52,z),V(d*.95,.35,z),.079)
   box(g,paint,d*.996,.658,z,.259,.162,.743,.079)
  }
  rod(g,yellow,V(d*.165,.58,-3.21),V(d*.32,.7,-2.02),.015)
 }
 const fin=new T.Shape([new T.Vector2(1.38,.67),new T.Vector2(2.86,1.65),new T.Vector2(3.36,1.65),new T.Vector2(3.24,.55)])
 const geo=new T.ExtrudeGeometry(fin,{depth:.063,bevelEnabled:false})
 geo.translate(0,0,-.0315);geo.rotateY(-PI/2);mesh(g,geo,dark)
 box(g,yellow,0,1.656,3.11,.079,.054,.53)
 box(g,paint,0,1.447,3.06,1.34,.055,.418,.024)
 box(g,led,0,.564,3.48,.169,.046,.079)
 bake(g);g.removeFromParent()
 return g
}
function trackBody(bike){
 const g=group(scene),paint=std(0xe32032,.25,.54,{side:T.DoubleSide})
 paint.name='paint'
 if(bike){
  ell(g,steel,0,.47,0,.213,.26,.292)
  ell(g,paint,0,.852,-.148,.223,.201,.317)
  box(g,rubber,0,.836,.294,.338,.103,.54,.047).rotation.x=-.136
  box(g,paint,0,.861,.611,.293,.14,.514,.06).rotation.x=-.254
  box(g,led,0,.927,.856,.224,.043,.038,.016)
  box(g,paint,0,.863,-.654,.473,.278,.455,.116).rotation.x=.295
  ell(g,glass,0,1.034,-.613,.182,.212,.153).rotation.x=.53
  rod(g,steel,V(-.373,1.01,-.398),V(.373,1.01,-.398),.03)
  for(const d of [-1,1]){
   rod(g,yellow,V(d*.117,.35,-.69),V(d*.117,1.027,-.482),.034)
   rod(g,rim,V(d*.133,.35,.69),V(d*.133,.49,.066),.059)
   rod(g,silver,V(d*.214,.304,.161),V(d*.214,.507,.703),.068)
   rod(g,black,V(d*.17,.94,-.646),V(d*.359,1.077,-.58),.016)
   ell(g,black,d*.364,1.079,-.58,.081,.045,.038)
   box(g,light,d*.128,.886,-.872,.174,.049,.037,.017).rotation.z=d*.251
   box(g,paint,d*.166,.572,-.25,.139,.565,.5,.066).rotation.x=-.224
   box(g,black,d*.239,.606,-.255,.018,.141,.378).rotation.x=.373
   rod(g,white,V(d*.24,.724,-.432),V(d*.24,.567,-.027),.019)
  }
 }else{
  box(g,black,0,.14,.344,1.47,.089,2.635,.042)
  ell(g,paint,0,.411,.376,.398,.323,1.742)
  ell(g,black,0,.669,-.157,.282,.115,.446)
  ell(g,paint,0,.654,.981,.253,.377,.963)
  box(g,black,0,.891,.386,.245,.152,.11,.048)
  box(g,paint,0,.346,-1.674,.348,.22,1.907,.106).rotation.x=-.106
  box(g,black,0,.101,-2.398,1.935,.064,.516,.03)
  box(g,black,0,.952,2.204,1.302,.096,.334,.047).rotation.x=-.23
  box(g,paint,0,1.067,2.285,1.32,.068,.211,.029)
  box(g,led,0,.304,2.216,.114,.165,.038)
  for(const d of [-1,1]){
   ell(g,paint,d*.423,.391,.456,.343,.245,1.009)
   box(g,black,d*.51,.474,-.395,.344,.146,.119,.058)
   rod(g,yellow,V(d*.693,.492,.025),V(d*.563,.441,1.119),.019)
   for(let j=0;j<3;j++)box(g,j===1?black:paint,d*.559,.168+.054*j,-2.434+j*.124,.743,.043,.157,.016).rotation.x=-.28
   box(g,paint,d*.939,.219,-2.387,.047,.273,.534,.02)
   box(g,paint,d*.65,.846,2.255,.053,.512,.463,.02)
   rod(g,black,V(d*.173,.27,1.769),V(d*.173,.973,2.145),.05)
   for(const end of [-1,1])for(const y of [.216,.436])for(const offset of [-.367,.367])
    rod(g,black,V(d*.186,y,end*1.65+offset),V(d*.84,.342,end*1.65),.025)
   rod(g,black,V(d*.276,.654,.243),V(d*.212,.859,-.231),.031)
   rod(g,black,V(d*.212,.859,-.231),V(0,.818,-.506),.03)
   rod(g,black,V(d*.311,.592,-.509),V(d*.585,.71,-.559),.016)
   box(g,paint,d*.587,.722,-.569,.156,.073,.11,.029)
  }
  rod(g,black,V(0,.819,-.507),V(0,.61,-.57),.029)
 }
 bake(g);g.removeFromParent();return g
}
function raceDriver(g,bike){
 const rider=group(g)
 const y=bike?1.388:.794,z=bike?-.282:-.066
 ell(rider,white,0,y,z,.166,.183,.193)
 ell(rider,black,0,y+.008,z-.088,.169,.089,.141)
 if(bike){
  rod(rider,black,V(0,.904,.227),V(0,1.269,-.142),.177)
  for(const d of [-1,1]){
   rod(rider,black,V(d*.139,.925,.221),V(d*.265,.638,-.112),.102)
   rod(rider,steel,V(d*.265,.638,-.112),V(d*.243,.385,.284),.081)
   box(rider,black,d*.238,.371,.218,.142,.11,.258,.049)
   rod(rider,red,V(d*.136,1.256,-.111),V(d*.292,1.042,-.187),.071)
   rod(rider,black,V(d*.292,1.042,-.187),V(d*.303,1.01,-.416),.059)
  }
 }
 bake(rider);return rider
}
function phantomTrim(g,paint,L,B){
 const chrome=std(0xe5ebf0,.17,.83)
 box(g,paint,0,.594,-L+.071,1.835,.849,.222,.095)
 box(g,chrome,0,.684,-L-.041,.842,.728,.134,.039)
 box(g,black,0,.676,-L-.104,.77,.645,.052,.018)
 for(let i=-10;i<=10;i++)box(g,chrome,i*.036,.676,-L-.136,.014,.638,.032,.006)
 box(g,chrome,0,1.03,-L-.076,.88,.069,.119,.024)
 label(g,'RR',0,1.028,-L-.138,.062,.054,PI,'#ffffff','#141414')
 cyl(g,chrome,0,1.081,-L+.012,.029,.05)
 for(const d of [-1,1]){
  rod(g,chrome,V(0,1.1,-L),V(d*.039,1.16,-L+.055),.012)
  box(g,black,d*.651,.858,-L-.033,.419,.154,.106,.04)
  box(g,light,d*.651,.901,-L-.093,.377,.023,.017,.008)
  for(let i of [-1,1])box(g,light,d*.651+i*.08,.839,-L-.093,.097,.046,.023,.011)
  box(g,grille,d*.647,.357,-L-.039,.378,.136,.064,.029)
  box(g,chrome,d*.647,.331,-L-.078,.298,.018,.021)
  rod(g,chrome,V(d*.855,B-.024,-1.123),V(d*.855,B-.024,2.16),.019)
  for(let z of [.169,.543])box(g,chrome,d*.993,.873,z,.039,.035,.22,.016)
  box(g,chrome,d*.966,.256,0,.038,.034,2.75)
  box(g,chrome,d*.731,.836,L+.022,.223,.30,.098,.048)
  box(g,red,d*.731,.836,L+.073,.191,.258,.056,.026)
  box(g,light,d*.731,.827,L+.104,.116,.047,.012)
  box(g,chrome,d*.625,.257,L+.042,.317,.098,.092,.043)
  box(g,black,d*.625,.257,L+.088,.269,.062,.021,.01)
 }
 box(g,grille,0,.239,-L-.057,1.56,.09,.049,.019)
 box(g,paint,0,.642,L-.086,1.807,.842,.279,.103)
 box(g,chrome,0,.818,L+.067,1.117,.037,.031)
 label(g,'RR',0,.912,L+.065,.073,.084,0,'#ffffff','#101218')
 card(g,plateMat,0,.645,L+.062,.455,.126)
}
// 720S. Wrap the light pockets around the nose and sweep the door skins into the rear haunches.
function trim720(g,paint,L){
 const carbon=std(0x10131b,.32,.48,{side:T.DoubleSide}),voidMat=std(0x05060a,.75,0,{side:T.DoubleSide})
 const tube=(m,pts,r)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),28,r,8,false),m)
 box(g,carbon,0,.15,-L+.092,1.79,.067,.313,.032)
 box(g,voidMat,0,.253,-L-.006,1.33,.18,.104,.051)
 box(g,paint,0,.536,L-.129,1.71,.474,.29,.095)
 box(g,carbon,0,.293,L-.031,1.76,.261,.213,.079)
 box(g,grille,0,.619,L+.012,1.689,.237,.085,.042)
 card(g,plateMat,0,.412,L+.079,.434,.117)
 label(g,'McLaren',0,.665,L+.061,.256,.049,0,'#eeeeee','#101119')
 for(let j=-3;j<=3;j++)box(g,carbon,j*.207,.202,L-.043,.024,.179,.407).rotation.x=-.22
 for(let j=0;j<7;j++)box(g,carbon,0,.869-j*.005,1.47+j*.069,.86,.036,.052,.014).rotation.x=.16
 for(const d of [-1,1]){
  const P=(x,y,z)=>V(x*d,y,z)
  const face=(x,y)=>P(x,y,-L+.286*(x/.965)**2-.046)
  const contour=[face(.381,.444),face(.49,.544),face(.698,.606),face(.81,.574),face(.802,.436),face(.724,.32),face(.577,.351)]
  const ring=new T.CatmullRomCurve3(contour,true).getPoints(36)
  const center=face(.65,.472)
  surface(g,voidMat,[ring.map(p=>p.toArray()),ring.map(()=>center.toArray())])
  tube(carbon,ring,.018)
  tube(light,[face(.394,.457),face(.516,.531),face(.681,.568),face(.779,.56)].map(p=>p.add(V(0,0,-.026))),.014)
  for(let j=0;j<2;j++){
   const p=face(.635+j*.084,.461)
   ell(g,rim,p.x,p.y,p.z-.021,.047,.044,.03)
   ell(g,light,p.x,p.y,p.z-.049,.026,.021,.009)
  }
  tube(paint,[face(.284,.383),face(.49,.32),face(.711,.221),face(.847,.235)],.041)
  tube(carbon,[face(.05,.15),face(.52,.155),face(.868,.17)],.031)
  tube(paint,[P(.46,.518,-2.07),P(.523,.642,-1.77),P(.58,.731,-1.409),P(.671,.76,-1.19)],.014)
  const arc=[[.926,.66,-.94],[.918,.644,-.51],[.927,.633,-.1],[.951,.696,.456],[.987,.796,.946],[.971,.868,1.26]]
  const rail=arc.map(p=>P(...p))
  surface(g,carbon,[rail.map(p=>p.toArray()),rail.map((p,i)=>P(abs(p.x)-.012,p.y-[0,.099,.178,.249,.181,0][i],p.z).toArray())])
  tube(paint,rail,.023)
  tube(paint,[P(.929,.222,-.9),P(.923,.238,-.3),P(.946,.321,.46),P(.99,.61,.965)],.036)
  tube(carbon,[P(.77,.79,-.946),P(.87,.868,-.856),P(.968,.881,-.79)],.023)
  tube(paint,[P(.527,1.131,.484),P(.637,1.036,.849),P(.742,.932,1.272),P(.727,.845,1.798)],.044)
  tube(red,[P(.344,.688,L+.061),P(.592,.712,L+.062),P(.781,.703,L+.054),P(.811,.657,L+.049),P(.701,.592,L+.061)],.015)
  for(const [m,r,z] of [[silver,.092,.065],[voidMat,.077,.089]])cyl(g,m,d*.283,.574,L+z,r,.093,28).rotation.x=PI/2
 }
}
function airBrake720(g,paint,L){
 const wing=group(g,0,.826,L-.268)
 wing.name='airBrake'
 const rows=[]
 for(let i=-16;i<=16;i++){
  const t=i/16,z=-.133*t*t,y=.026*t*t
  rows.push([[-.028,0],[.064,.032],[.278,.032],[.282,.006],[.034,-.009],[-.028,0]].map(([a,b])=>[t*.83,y+b,z+a]))
 }
 surface(wing,paint,rows)
 for(const d of [-1,1])box(wing,black,d*.49,-.053,.09,.035,.115,.083)
}
// Lengthen the Phantom behind its front doors, then furnish the added cabin.
function limousine(){
 const g=group(scene),source=shell(26),half=1.4
 const stretch=z=>z<.72?z-half:z>1.2?z+half:mix(.72-half,1.2+half,(z-.72)/.48)
 source.updateMatrixWorld(true)
 const base=source.matrixWorld.clone().invert()
 source.traverse(o=>{
  if(!o.isMesh)return
  const geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(base,o.matrixWorld)),p=geo.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,stretch(p.getZ(i)))
  p.needsUpdate=true
  mesh(g,geo,o.material).castShadow=o.castShadow
 })
 const trim=group(g),chrome=std(0xe5ebf0,.17,.83),hide=std(0xeadcc4,.6),walnut=std(0x5c3420,.28,.15),neon=flat(0xc95cff),amber=flat(0xffc46b)
 for(const d of [-1,1]){
  for(const z of [-.35,.72,1.79])rod(trim,black,V(d*.868,1.05,z),V(d*.757,1.575,z),.036)
  for(const z of [-.35,1.79])rod(trim,black,V(d*.975,.97,z),V(d*.955,.31,z+.05),.006)
  box(trim,chrome,d*.99,.873,2.45,.039,.035,.22,.016)
  box(trim,amber,d*.985,.29,.9,.02,.022,4.1)
  box(trim,neon,d*.6,1.5,.9,.04,.025,3.3)
 }
 // Side bench, rear seat and a lit bar with glasses.
 box(trim,hide,.55,.66,.75,.52,.2,2.7,.07);box(trim,hide,.77,.92,.75,.14,.46,2.7,.06)
 box(trim,hide,0,.7,2.55,1.4,.22,.52,.08);box(trim,hide,0,1,2.8,1.4,.56,.17,.07)
 box(trim,walnut,-.62,.78,.7,.36,.42,1.7,.03);box(trim,neon,-.43,.86,.7,.015,.025,1.6)
 for(let i=0;i<5;i++)cyl(trim,amber,-.6,1.06,.1+i*.3,.02,.13,10,.032)
 // Boomerang aerial on the boot.
 rod(trim,black,V(0,1.05,3.65),V(0,1.2,3.7),.018)
 for(const d of [-1,1])rod(trim,black,V(0,1.2,3.62),V(d*.3,1.23,3.8),.017)
 bake(trim)
 g.removeFromParent();return g
}
function shell(id){
 if(templates[id])return templates[id]
 if(models[id].limo)return templates[id]=limousine()
 if(models[id].bike||models[id].formula)return templates[id]=trackBody(models[id].bike)
 if(id===22)return templates[id]=thrustBody()
 const speedtail=id===12,m5=id===13,sto=id===8,italia=id===9,mustang=id===10,truck=id===11,exotic=sto||italia||speedtail||id===14||id===15
 const phantom=models[id].phantom,wagon=id>=16&&id<=19,tall=truck||id===16
 const s=models[id],{width:W,length:L,height:H,hatch,wing}=s,B=phantom?1.078:wagon?[1.25,.99,1.04,1.145][id-16]:truck?1.25:id===2?1.04:id===0?.99:H>1.3?.92:.835,wheelZ=L*.613
 const [nose,header,roofEnd,back,roofWidth,frontY,sweep]=profiles[id]
 const sport=s.mclaren720||id===23||id===20||exotic||id>=4&&id<=6
 const g=group(scene),paint=std(0xffaa00,.22,.45,{side:T.DoubleSide}),rows=[],cabin=[],sills=[]
 paint.name='paint'
 for(let i=0;i<=64;i++){
 let t=i/32-1,z=t*L,u=abs(t),fender=Math.exp(-(((u-.61)*6)**2)),w=W*(.927+.07*fender-.115*u**10)
 let hood=B-.075-.19*max(0,-t)**3+.025*t+.032*fender+.025*cos(t*5),shoulder=hood+.072*fender+.022
 if(sport){
 const nose=max(0,-t),tail=max(0,t)
 hood=.776-.283*nose**2+.038*tail-.052*tail**7
 shoulder=hood+.036+fender*(italia?.174:.125)+tail*.037
 w=W*(.918+.083*fender-.11*u**(sto?14:6)-.036*nose**3)
 if(id===15){hood-=.065*nose;shoulder+=.073*fender;w-=.043*(1-fender)*(1-u)}
 if(s.mclaren720){
  shoulder+=.053*fender-.049*(1-fender)*(1-u)
  hood-=.039*nose;w+=.018*fender-.023*(1-fender)*(1-u)
 }
 if(speedtail){w-=.14*tail**5;hood-=.091*tail**4;shoulder-=.08*tail**4}
 if(sto&&t>.1&&t<.54)w-=.041*sin((t-.1)*PI/.44)
 }
 if(phantom){hood=B-.031+.013*fender;shoulder=B-.012+.026*fender;w=W*(.969+.028*fender-.057*u**10)}
 if(wagon){hood=B-.019+.023*fender;shoulder=B+.025*fender;w=W*(.957+.036*fender-.057*u**10)}
 if(truck){hood=1.23+.03*fender;shoulder=1.248;w=W*(.968+.03*fender-.049*u**10)}
 if(mustang){hood+=.073*max(0,-t);shoulder+=.07*fender}
 const blend=T.MathUtils.smoothstep(-t,.66,1)
 hood=mix(hood,frontY,blend)
 shoulder=mix(shoulder,frontY+(sport?.11:.038),blend)
 w=mix(w,W*(truck?.94:sport?.885:.919),blend)
 if(id===2||id===0)w+=.024*(1-u)
 let bottom=.183+.045*u**6,arch=.345+Math.sqrt(max(0,.384**2-(abs(z)-wheelZ)**2))
 if(abs(abs(z)-wheelZ)>.384)arch=bottom
 if(tall){
 bottom=.32
 const d=abs(abs(z)-wheelZ)
 arch=d>.466?bottom:.42+Math.sqrt(max(0,.466**2-d*d))
 }
 let edge=max(bottom,arch),ha=max(shoulder,edge+.046)
 let half=[[0,hood],[w*.52,hood+.016],[w*.79,ha+.009],[w*.94,ha-.024],[w,ha-.075],[w*1.012,mix(ha,edge,.29)],[w*.998,mix(ha,edge,.36)],[w*(1.005-.042*(1-fender)),mix(ha,edge,.78)],[w*.99,edge],[w*.82,edge],[w*.76,bottom],[0,bottom]]
 if(truck&&t>.18&&t<.96){
 half.splice(0,3,[0,.84],[.805,.84],[.805,1.25])
 }
 const cross=[...half.slice(1,-1).reverse().map(([x,y])=>[-x,y]),...half]
 const row=cross.map(([x,y])=>[x,y,z+sweep*(x/W)**2*max(0,-t)**9])
 if(i===0){
  // Roll the hood down into the bumper instead of ending in a flat box.
  for(const [height,dz] of [[tall?.30:sport?.125:.162,.03],[frontY*.69,-.012],[frontY-.065,-.014]]){
   rows.push(row.map(([x,y,z],n)=>[x,n>=6&&n<=14?height+(n===6||n===14?-.03:0):min(y,height),z+dz]))
  }
 }
 rows.push(row)
 }
 surface(g,paint,rows)
 const upper=phantom?std(0xd0c9bb,.23,.62,{side:T.DoubleSide}):paint
 if(phantom){
  surface(g,upper,rows.slice(3,23).map(row=>row.slice(8,13).map(([x,y,z])=>[x,y+.009,z])))
  phantomTrim(g,paint,L,B)
 }else if(s.mclaren720)trim720(g,paint,L)
 else if(id===23)u9Trim(g,paint,W,L)
 else if(id===20)chironTrim(g,paint,L)
 else if(id===21)civicNose(g,L)
 else if(wagon)wagonTrim(g,id,W,L,B,H,paint)
 else noseDetail(g,paint,id,W,L)
 // Rounded longitudinal glass profile with crowned roof and inset side windows.
 const base=sport?.75:B-.025
 function section(t){
  const u=clamp((t-nose)/(back-nose),0,1)
  const f=clamp(min((t-nose)/(header-nose),(back-t)/(back-roofEnd)),0,1)
  const k=mix(f,sin(f*PI/2),truck?.32:sport?.95:.68)
  const y=mix(base,H-.035,k)+.045*sin(u*PI),w=W*mix(.83,roofWidth,k)
  const points=[[0,y+.019],[w*.61,y+.009],[w*.91,y-.019],[w,y-.056],[mix(w,W*.848,.52),mix(y-.056,base,.5)+.014],[W*.848,base-.027]]
  return [...points.slice(1).reverse().map(([x,y])=>[-x,y,t*L]),...points.map(([x,y])=>[x,y,t*L])]
 }
 for(let i=0;i<=42;i++)cabin.push(section(mix(nose,back,i/42)))
 surface(g,glass,cabin)
 const roof=[]
 for(let i=0;i<=14;i++){
  const row=section(mix(header-.019,roofEnd+.025,i/14))
  roof.push(row.slice(2,-2).map(([x,y,z])=>[x,y+.014,z]))
 }
 surface(g,s.mclaren720||id===23||id===14||id===0||id===6?black:upper,roof)
 for(const side of [-1,1]){
  function pillar(t,u,r,mat){
   let last
   for(let j=0;j<=6;j++){
    const q=j/6,at=mix(t,u,q)
    const p=section(at)[8]
    const point=V(side*(p[0]+.009),t===u?mix(base,p[1],q):p[1],p[2])
    if(last)rod(g,mat,last,point,r,8)
    last=point
   }
  }
  pillar(nose,header,.032,s.mclaren720?black:upper)
  pillar(back,roofEnd,phantom?.097:hatch?.072:.058,upper)
  const post=clamp(.12,header,roofEnd)
  pillar(post,post,sport?.025:.039,black)
  rod(g,black,V(side*W*.848,base-.017,nose*L),V(side*W*.848,base-.017,back*L),.023)
  rod(g,upper,V(side*W*roofWidth,H-.052,header*L),V(side*W*roofWidth,H-.052,roofEnd*L),.031)
  if(wagon)pillar(.49,.49,.042,black)
  if(id===2)rod(g,rim,V(side*.61,H+.038,-.44),V(side*.61,H+.038,1.22),.033)
 }
 box(g,black,0,H-.052,.084,1.14,.04,.49,.017)
 for(let side of [-1,1]){
 if(wagon||[1,2,3,7,13,21].includes(id)){
  box(g,black,side*W*.98,B-.16,1.055,.026,.029,.176,.012)
  rod(g,black,V(side*W*.943,B-.1,.269),V(side*W*.941,.275,.245),.006)
 }
 box(g,red,side*(W-.153),tall?.42:.35,-wheelZ+.17,.051,.182,.081,.019)
 box(g,black,side*W*.84,B-.025,.13,.05,.054,L*1.18)
 box(g,paint,side*W*.982,B+.05,-.78,.26,.12,.21,.05)
 box(g,black,side*W*.99,B+.045,-.666,.2,.083,.023,.01)
 box(g,black,side*W*.947,.17,0,.106,.085,2*wheelZ-.76)
 if(!phantom&&!s.mclaren720)box(g,black,side*W*.95,B-.17,.204,.04,.037,.235,.013)
 for(let z of (phantom?[-1.11,.36,1.316]:[-.82,hatch?.74:.59])){
  rod(g,black,V(side*W*.949,B-.096,z),V(side*W*.93,.304,z+.055),.006)
 }
 box(g,black,side*W*.93,.241,0,.08,.036,1.48,.014)
 if(id>=4&&id<=6){
  const scoop=box(g,black,side*W*.966,.476,.757,.045,.26,.42,.021)
  scoop.rotation.x=.34
  for(let i=0;i<3;i++)box(g,rim,side*W*.994,.409+i*.058,.752,.023,.014,.28).rotation.x=.05
 }
 box(g,rubber,speedtail?0:side*.385,.621,.29,.52,.49,.235,.079).rotation.x=.17
 box(g,black,speedtail?0:side*.385,.89,.33,.305,.196,.16,.05)
 if(id<8){
 box(g,black,side*.48,.283,L-.002,.335,.178,.084,.045)
 if(id!==6)for(let q of (id<3?[1]:[-1,1])){
 const tip=cyl(g,silver,side*(.56+q*.077),.29,L+.034,.072,.125,20);tip.rotation.x=PI/2
 const hole=cyl(g,rubber,tip.position.x,.29,L+.099,.057,.012,20);hole.rotation.x=PI/2}

 }
 }
 box(g,black,0,.39,0,1.5,.41,2.61)
 box(g,black,0,.7,-.84,1.46,.176,.359,.06)
 mesh(g,new T.TorusGeometry(.155,.017,7,24),black,speedtail?0:-.386,B-.01,-.494).rotation.x=-.37
 box(g,black,speedtail?0:-.386,B-.012,-.494,.29,.046,.046,.018)
 box(g,black,0,H-.123,-.442,.251,.071,.047,.018)
 box(g,red,0,H-.066,roofEnd*L,.431,.024,.071)
 if(id>=8&&id<=15)coachwork(g,paint,id,W,L,B)
 else if(!s.mclaren720&&!phantom&&!wagon&&id!==20&&id!==23){
 box(g,paint,0,(B+.094)/2,L-.122,W*1.73,B-.22,.343,.094)
 box(g,black,0,.258,L-.029,W*1.62,.184,.213,.063)
 box(g,black,0,.412,L+.038,.587,.175,.05,.021)
 if(sport||id===7)box(g,black,0,B-.21,L+.045,W*1.64,.184,.064,.028)
 if(id===7||id===6)for(const h of (id===7?[.14,.27]:[.16]))box(g,red,0,B-h,L+.09,W*1.5,.026,.022,.009)
 for(const side of [-1,1]){
  const x=side*W*.605,y=B-.19
  if(id===21){
   box(g,red,x,y,L+.072,.481,.091,.051,.02)
   box(g,led,side*.761,y-.078,L+.072,.046,.151,.046,.017)
   box(g,red,side*.634,y-.148,L+.071,.296,.036,.041,.014)
  }else if(id===0){
   box(g,black,x,y,L+.05,.195,.31,.071,.035)
   box(g,red,x,y,L+.082,.164,.272,.045,.021)
   box(g,light,x,y,L+.11,.13,.025,.014)
  }else{
   box(g,red,x,y,L+.084,.42,.093,.038,.018).rotation.z=side*(id===1?.15:.02)
   box(g,led,x,y-.068,L+.091,.33,.021,.031,.009)
   if(id===4||id===5)box(g,black,x,y,L+.104,.28,.042,.02,.009)
   if(id===7)box(g,red,side*W*.75,B-.201,L+.092,.027,.143,.028)
  }
 }
 box(g,black,0,.161,L-.056,W*1.76,.069,.314,.019)
 for(let j=-3;j<=3;j++)box(g,black,j*.113,.198,L+.03,.022,.129,.25)
 card(g,plateMat,0,.414,L+.066,.445,.126)
 for(let j=-2;j<=2;j++)box(g,silver,j*.061,B-.25,L+.08,.039,.024,.012)
 box(g,black,0,B-.015,L-.018,1.71,.035,.13,.016)
 if(sport)for(let j=0;j<6;j++)box(g,rim,0,B+.012,j*.085+L*.68,1.21,.023,.041).rotation.x=-.27
 }
 if(wing&&id!==3&&id!==5&&id!==6){
 for(let i of [-1,1])box(g,black,i*.56,B+.112,L-.194,.035,.28,.15)
 box(g,black,0,B+.239,L-.144,W*1.94,.052,.28,.02).rotation.x=-.12}
 if(id===3)box(g,black,0,H-.08,.84*L,1.59,.06,.27,.024)
 if(id===7)box(g,black,0,H+.056,0,1.28,.09,.3)
 bake(g)
 if(s.mclaren720)airBrake720(g,paint,L)
 g.removeFromParent();templates[id]=g;return g
}
const skinMesh=std(0xffffff,.82,0,{vertexColors:true})
const oval=new T.SphereGeometry(1,12,9)
function ell(g,m,x,y,z,w,h,d){let o=mesh(g,oval,m,x,y,z);o.scale.set(w,h,d);return o}
// Combine rigid pieces within each segment so each joint costs one draw.
function rigid(g){
 let pieces=[]
 for(let o of [...g.children])if(o.isMesh){
  o.updateMatrix();let a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  a.applyMatrix4(o.matrix);a.deleteAttribute('uv')
  let col=new Float32Array(a.attributes.position.count*3)
  for(let j=0;j<col.length;j+=3)o.material.color.toArray(col,j)
  a.setAttribute('color',new T.BufferAttribute(col,3));pieces.push(a);g.remove(o)
 }
 if(pieces.length)mesh(g,mergeGeometries(pieces),skinMesh)
}
const outfits=[
 ['Sunset',0xe78b28,0x202735,0xfff4cb],
 ['Circuit',0xc51b2a,0x151621,0xfff5e1],
 ['Volt',0x182135,0x171925,0xa7fa31],
 ['Glacier',0xe6efff,0x254078,0x33b9ec],
 ['Orchid',0x813add,0x2e1e46,0xff80ce],
 ['Pacific',0x009591,0xb38a65,0xffdc56],
 ['Port Sol 10',0x154ac3,0x122b71,0xffdc58]
]
const tones=[0xf7ccaa,0xf1b58f,0xc98459,0xa96848,0x75432e,0x553427]
const cuts=['Long','Cap','Bun','Waves','Shades','Short','Curls']
const dyes=[0x20171b,0x603423,0xc59251,0xe9e5e3,0x923348,0x4243ac]
const options=[outfits.map(o=>o[0]),tones,cuts,dyes]
const footballLook=[6,3,6,0]
let outfit=footballLook.slice(),draft,field,preview
try{
 const look=JSON.parse(localStorage.getItem('port-sol-look'))
 if(Array.isArray(look)&&look.length===4&&look.every((n,i)=>Number.isInteger(n)&&options[i][n]!==undefined))outfit=look
}catch{}
function character(parent,choice,seated=false){
 return human(parent,outfits[choice[0]][1],seated,choice)
}
function discardFigure(g){
 g.removeFromParent()
 g.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
}
const studio=new T.Scene(),portrait=new T.PerspectiveCamera(31,.71,.05,10)
studio.background=C(0x35334b)
const keyLight=new T.DirectionalLight(0xffe9ce,2.6),edgeLight=new T.DirectionalLight(0xa4dfff,3.6)
keyLight.position.set(-2,4,3);edgeLight.position.set(2,1,-2)
studio.add(keyLight,edgeLight,new T.HemisphereLight(0xffffff,0xc6c4ff,1.55))
cyl(studio,0x191728,0,-.075,0,.49,.09,48)
portrait.position.set(0,1.15,3.86);portrait.lookAt(0,.9,0)
function wardrobe(){
 if(preview)discardFigure(preview)
 preview=character(studio,draft)
 preview.rotation.y=PI-.32
 let rows=options.map((list,i)=>{
 const n=draft[i],color=typeof list[n]==='number'
 const value=color?list.map((c,j)=>'<i style="background:#'+c.toString(16).padStart(6,'0')+';border-color:'+(j===n?'white':'transparent')+'"></i>').join(''):list[n]
 return '<div class="lookrow '+(field===i?'chosen':'')+'"><small>'+['Outfit','Skin tone','Hair & accessories','Hair color'][i]+'</small><div><button data-step="-1" data-row="'+i+'">‹</button><b>'+value+'</b><button data-step="1" data-row="'+i+'">›</button></div></div>'
 }).join('')
 show('look','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Wardrobe</div><h2>Change your look</h2><div class="looks"><canvas id="portrait" width="426" height="600"></canvas><div>'+rows+'</div></div><p><kbd>↑ ↓</kbd> Select &nbsp; <kbd>← →</kbd> Change &nbsp; <kbd>Esc</kbd> Cancel</p><button data-wear>Wear it · Enter</button> <button data-kit>Port Sol 10 · 1</button>')
 const canvas=$('portrait'),src=$('screen')
 const w=src.width,h=src.height
 portrait.aspect=w/h;portrait.updateProjectionMatrix()
 renderer.render(studio,portrait)
 canvas.getContext('2d').drawImage(src,(w-h*.71)/2,0,h*.71,h,0,0,426,600)
 render()
}
function dress(code){
 if(code==='Digit1'){draft=footballLook.slice();field=0;return wardrobe()}
 if(code==='Escape'||code==='KeyK')return show('')
 if(code==='Enter'){
  outfit=draft.slice()
  try{localStorage.setItem('port-sol-look',JSON.stringify(outfit))}catch{}
  discardFigure(avatar);discardFigure(seatedHero)
  avatar=foot.g=character(scene,outfit);avatar.visible=player===foot;sync(foot,0)
  seatedHero=character(scene,outfit,true);seatPlayer()
  show('');notify(outfits[outfit[0]][0]+'   •   Look saved')
  return
 }
 if(!dirs.includes(code))return
 field=(field+(code==='ArrowDown')-(code==='ArrowUp')+4)%4
 const n=options[field].length
 draft[field]=(draft[field]+(code==='ArrowRight')-(code==='ArrowLeft')+n)%n
 wardrobe()
}
function seatPlayer(){
 if(seatedHero.children.length>1)bake(seatedHero)
 seatedHero.removeFromParent()
 if(player===foot)return
 if(player.racer){player.racer.visible=true;return}
 player.g.add(seatedHero)
 seatedHero.position.copy(player.driver.position)
 seatedHero.scale.copy(player.driver.scale)
 player.driver.visible=false
}

function human(parent,shirt,seated=false,choice=null){
 let g=group(parent),torso=group(g),arms=[],legs=[],knees=[],elbows=[]
 const skin=choice?tones[choice[1]]:pick([0x75432e,0xa96848,0xf1b58f,0xc98459,0x553427]),hair=choice?dyes[choice[3]]:pick([0x251a14,0x191521,0x69372a,0xb98249,0x39312e])
 const kit=choice?.[0]===6
 const pants=choice?outfits[choice[0]][2]:pick([0x1d2534,0x385376,0x30302c,0xb69973]),style=choice?choice[2]:Math.floor(rand()*6),sleeve=kit?0:choice?1:style%2
 const head=group(torso,0,1.6,-.027)
 ell(head,skin,0,.02,0,.112,.15,.122);ell(head,skin,0,-.032,-.036,.091,.101,.095)
 ell(head,hair,0,.091,.018,.121,.1,.126)
 ell(head,hair,0,.04,.072,.112,.107,.08)
 if(style===0||style===3)ell(head,hair,0,-.062,.101,.129,.19,.086)
 if(style===1){ell(head,shirt,0,.108,0,.132,.096,.143);ell(head,shirt,0,.085,-.116,.129,.015,.11)}
 if(style===2)ell(head,hair,0,.152,.098,.082,.082,.082)
 ell(head,skin,0,-.017,-.13,.016,.026,.021)
 box(head,0x814636,0,-.061,-.125,.053,.009,.009)
 for(let i of [-1,1]){
 ell(head,skin,i*.11,0,0,.018,.036,.022)
 ell(head,black,i*.045,.015,-.115,style===4?.05:.012,style===4?.037:.008,.009)
 box(head,hair,i*.044,.041,-.113,.049,.009,.01)
 }
 if(choice&&style===3)for(let i=-2;i<=2;i++)ell(head,hair,.042*i,.146,-.036,.053,.058,.094)
 if(style===6)for(let j=0;j<32;j++){
  const r=Math.sqrt(j/32),t=j*2.4
  ell(head,hair,.123*r*cos(t),.191-.103*r*r,.127*r*sin(t)-.011,.041,.042+.008*cos(j),.044)
 }
 rigid(head)
 cyl(torso,skin,0,1.462,0,.068,.158)
 ell(torso,shirt,0,1.327,0,.244,.121,.138)
 cyl(torso,shirt,0,1.19,0,.171,.36,16,.229).scale.z=.66
 ell(torso,shirt,0,1.006,0,.189,.121,.125)
 cyl(torso,pants,0,.957,0,.185,.109).scale.z=.68
 if(kit){
  const scarlet=0xc42344,gold=0xffdc58
  for(const d of [-1,1]){
   for(const x of [-.124,0,.124])box(torso,scarlet,x,1.218,d*(x?.107:.135),.061,.381,.014).rotation.y=d*x*3
   for(const y of [1.12,1.278])box(torso,gold,d*.047,y,d*.15,.087,.022,.012)
   for(const x of [-.066,.012,.082])box(torso,gold,d*x,1.199,d*.15,.021,.174,.012)
  }
  cyl(torso,gold,0,1.438,0,.091,.018).scale.z=.86
 }else if(choice){
 const accent=outfits[choice[0]][3]
 for(let i of [-1,1]){
 box(torso,accent,i*.108,1.308,.108,.044,.25,.019).rotation.z=-i*.48
 box(torso,accent,i*.095,1.282,-.108,.046,.24,.016).rotation.z=i*.38
 }
 cyl(torso,accent,0,1.05,0,.19,.044).scale.z=.681

 }
 if(choice?!seated&&choice[0]===0:style===5){
 box(torso,0x263145,0,1.214,.151,.29,.365,.15,.051)
 box(torso,0x464c54,0,1.131,.234,.226,.135,.034,.016)
 for(let i of [-1,1])box(torso,0x30333b,i*.13,1.272,-.088,.041,.31,.047)
 }
 rigid(torso)
 for(let i of [-1,1]){
 let arm=group(torso,i*.224,1.34,0),elbow=group(arm,0,-.294,0)
 arms.push(arm);elbows.push(elbow)
 ell(arm,shirt,0,0,0,.083,.088,.093)
 cyl(arm,shirt,0,-.09,0,.075,.18,10,.084);cyl(arm,sleeve?shirt:skin,0,-.232,0,.054,.13,10,.067)
 if(kit)cyl(arm,0xc42344,0,-.157,0,.08,.046)
 arm.rotation.z=i*.112
 ell(elbow,sleeve?shirt:skin,0,0,0,.056,.062,.055)
 cyl(elbow,sleeve?shirt:skin,0,-.118,0,.038,.24,10,.058)
 ell(elbow,skin,0,-.282,-.009,.042,.076,.053)
 if(choice)cyl(elbow,outfits[choice[0]][3],0,-.18,0,.052,.053)
 rigid(arm);rigid(elbow)
 if(seated){arm.rotation.x=.55;elbow.rotation.x=1.17;continue}
 let leg=group(g,i*.096,.949,0),knee=group(leg,0,-.427,0)
 legs.push(leg);knees.push(knee)
 if(kit){
  cyl(leg,skin,0,-.336,0,.072,.21)
  cyl(leg,pants,0,-.13,0,.097,.29)
  cyl(leg,0xc42344,0,-.262,0,.099,.036)
  cyl(knee,shirt,0,-.117,0,.076,.047)
 }else cyl(leg,pants,0,-.2,0,.079,.441,12,.099)
 ell(knee,kit?skin:pants,0,0,0,.08,.086,.082);cyl(knee,kit?shirt:pants,0,-.209,0,.055,.411,12,.083)
 box(knee,choice?outfits[choice[0]][3]:style%2?0xeee2d5:0x242328,0,-.46,-.051,.145,.103,.274,.041)
 box(knee,0xeae6d9,0,-.5,-.051,.15,.032,.279,.015)
 rigid(leg);rigid(knee)
 }
 g.userData={torso,head,arms,elbows,legs,knees};return g
}
const shadowTex=texture(128,128,(c,w,h)=>{c.filter='blur(7px)';c.fillStyle='#000';c.fillRect(12,12,104,104)})
const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.84,depthWrite:false})
const cars=[],people=[]
// A soft pool for each working lamp keeps the whole traffic fleet lit without
// adding a separate WebGL spotlight for every vehicle on the map.
const beamMap=texture(128,256,(c,w,h)=>{
 for(let y=0;y<h;y++){
  const t=1-y/h,r=6+t*57
  const grad=c.createLinearGradient(w/2-r,0,w/2+r,0)
  for(const [stop,alpha] of [[0,0],[.2,.29],[.5,1],[.8,.29],[1,0]])
   grad.addColorStop(stop,'rgba(255,255,255,'+alpha+')')
  c.globalAlpha=min(1,t*8)*(1-t)**1.65
  c.fillStyle=grad;c.fillRect(0,y,w,1)
 }
})
function roadBeam(g,lamp){
 const m=new T.MeshBasicMaterial({map:beamMap,color:0xffedc5,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const beam=card(g,m,lamp.position.x,.043,lamp.position.z-14,10,28)
 beam.rotation.x=-PI/2;beam.receiveShadow=beam.visible=false
 return beam
}
// Far cars and road reflections use a light copy: the same shape with details
// finer than a pixel or two merged away, in three draws instead of about forty.
const lightCars=new Map(),carTrim=std(0xffffff,.42,.35,{vertexColors:true,side:T.DoubleSide})
function lighten(list,cell,tinted){
 const seen=new Map(),pos=[],nor=[],col=[],v=V(),n=V(),turn=new T.Matrix3()
 for(const {geo,matrix,color} of list){
  const p=geo.attributes.position,q=geo.attributes.normal,idx=geo.index
  turn.getNormalMatrix(matrix)
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   const tri=[0,1,2].map(j=>{
    const k=idx?idx.getX(i+j):i+j
    v.fromBufferAttribute(p,k).applyMatrix4(matrix);n.fromBufferAttribute(q,k).applyMatrix3(turn).normalize()
    const key=Math.round(v.x/cell)+','+Math.round(v.y/cell)+','+Math.round(v.z/cell)
    if(!seen.has(key))seen.set(key,v.toArray())
    return {key,at:seen.get(key),n:n.toArray()}
   })
   if(tri[0].key===tri[1].key||tri[1].key===tri[2].key||tri[0].key===tri[2].key)continue
   for(const c of tri){pos.push(...c.at);nor.push(...c.n);if(tinted)col.push(color.r,color.g,color.b)}
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 if(tinted)geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 return geo
}
function lightCar(a){
 if(!lightCars.has(a.id)){
  const paint=[],panes=[],trim=[]
  const add=(root,matrix)=>root.traverse(o=>{
   if(!o.isMesh)return
   const at=o.matrixWorld.clone().premultiply(matrix),part={geo:o.geometry,matrix:at,color:o.material.color}
   ;(o.material===a.paint?paint:o.material.transparent?panes:trim).push(part)
  })
  a.g.updateMatrixWorld(true)
  const inv=a.g.matrixWorld.clone().invert()
  add(a.body,inv);for(const w of a.wheels)add(w,inv)
  lightCars.set(a.id,[lighten(paint,.045),lighten(panes,.045),lighten(trim,.055,true),castShape([...paint,...panes,...trim])])
 }
 const g=group(a.g),[paint,panes,trim,shape]=lightCars.get(a.id)
 for(const o of [mesh(g,paint,a.paint),mesh(g,panes,glass),mesh(g,trim,carTrim)])o.castShadow=false
 a.shade=mesh(a.g,shape,carTrim)
 g.visible=a.shade.visible=false;a.far=g
}
// The full bodywork as one piece, drawn only into the shadow map.
function castShape(list){
 const pos=[],v=V()
 for(const {geo,matrix} of list){
  const p=geo.attributes.position,idx=geo.index
  for(let i=0;i<(idx?idx.count:p.count);i++){
   v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(matrix);pos.push(v.x,v.y,v.z)
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));return geo
}
const castShadows=renderer.shadowMap.render
renderer.shadowMap.render=(lights,from,camera)=>{
 if(from!==scene||!renderer.shadowMap.autoUpdate)return castShadows(lights,from,camera)
 const shaded=carsShown().filter(a=>a.g.visible&&intact(a))
 for(const a of shaded){
  a.shade.visible=true;a.far.visible=a.body.visible=false
  for(const w of a.wheels)w.visible=false
 }
 castShadows(lights,from,camera)
 for(const a of shaded){a.shade.visible=false;showCar(a,a.distant)}
}
const exhibits=[],carsShown=()=>exhibits.concat(cars)
function showCar(a,far){
 a.far.visible=far;a.body.visible=!far
 for(const w of a.wheels)w.visible=!far
 a.far.rotation.copy(a.body.rotation);a.shade.rotation.copy(a.body.rotation)
}
// A dented or flying car always keeps its own bodywork.
const intact=a=>!a.damage&&!a.flight&&!a.broken
function distantCars(mirrored){
 for(const a of carsShown())if(a.g.visible&&intact(a)&&a.far.visible!==(mirrored||a.distant))showCar(a,mirrored||a.distant)
}
function chooseCars(){
 for(const a of carsShown()){
  if(!a.g.visible)continue
  const range=hypot(a.x-cam.position.x,(a.alt||0)-cam.position.y,a.z-cam.position.z)
  a.distant=a!==player&&intact(a)&&range>(a.distant?50:54)
  showCar(a,a.distant)
 }
}
function car(id,color,x,z,h,mode='parked'){
 const spec=models[id],g=group(scene,x,0,z),body=shell(id).clone();g.add(body)
 const paint=new T.MeshPhysicalMaterial({color,metalness:.47,roughness:.225,clearcoat:1,clearcoatRoughness:.115,side:T.DoubleSide})
 body.traverse(o=>{if(o.material?.name==='paint')o.material=paint})
 const driver=human(g,0x25273a,true);driver.position.set(id===12?0:-.386,.07,-.043);driver.scale.setScalar((spec.height-.11)/1.84)
 if(spec.limo)driver.position.z-=1.4
 bake(driver)
 if(id===22){driver.position.set(0,.074,-.62);driver.scale.setScalar(.58)}
 const wheels=[],lights=[],fronts=[],signals=[]
 for(let sign of [-1,1]){
 for(let j of [-1,1]){
 if(spec.bike&&sign<0)continue
 let w=(alloys[id]||wheel).clone();g.add(w)
 if(id===12&&j<0)axle(w,rim,.194,.274,.024)
 if(id===11||id===16)w.scale.set(1.06,1.2,1.2)
   if(spec.bike)w.scale.x=.71
   if(spec.formula)w.scale.x=1.28
 w.position.set(spec.bike?0:sign*(spec.width-.137),[11,16].includes(id)?.42:.35,j*spec.length*spec.axle);w.rotation.order='YXZ';wheels.push(w)}
 let belt=spec.bike?1.22:id===11||id===16?1.25:spec.height>1.6?1.01:spec.height>1.3?.92:.835
 fronts.push(glow(g,sign*(spec.bike?.116:.64),belt-.32,spec.bike?-.911:-spec.length-.099,1.45,.6,0xffedd2,.33))
 let indicator=box(g,flat(0xff910b),sign*spec.width*.788,belt-.208,spec.bike?.77:spec.length+.09,.076,.059,.024)
 indicator.visible=false;signals.push(indicator)
 lights.push(glow(g,sign*(spec.bike?.078:.61),spec.bike?.93:id===11||id===16?.99:spec.height>1.3?.73:.65,spec.bike?.91:spec.length+.12,.99,.41,0xff1723,.67))
 }
 let blob=card(g,shadowMat,0,.033,0,spec.width*2.71,spec.length*2.48);blob.rotation.x=-PI/2
 let a={id,g,body,blob,alt:0,paint,driver,wheels,lights,fronts,beams:fronts.map(l=>roadBeam(g,l)),signals,spec,x,z,h,mode,v:0,slide:0,steer:0,damage:0,fuel:67+rand()*32,last:-10,turn:0,cruise:9+rand()*7,stuck:0}
 if(spec.mclaren720)a.airBrake=body.getObjectByName('airBrake')
 if(spec.bike||spec.formula)a.racer=raceDriver(g,spec.bike)
 if(id===7)equipCruiser(a)
 lightCar(a)
 g.rotation.y=-h;cars.push(a);return a
}
let player=car(8,0xff850e,2.3,23,0,'player')
let avatar=character(scene,outfit),seatedHero=character(scene,outfit,true)
const foot={x:0,z:0,h:0,v:0,g:avatar};avatar.visible=false;seatPlayer()
let active=false,clock=0,solar=.08,night=0,orbit=0,cameraHeading=0,quality=1,sharpness=1.35,lastFrame=0
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,quality?sharpness:1));renderer.setSize(innerWidth,innerHeight,false)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 mirror.setSize(min(1080,innerWidth*.67),min(720,innerHeight*.67))
}
addEventListener('resize',resize);resize()
// Reuse three local lights across the city to keep the shader cost bounded.
const fixtures=[...cityLights]
for(const post of poles){
 if(post.kind==='streetlight'||post.kind==='floodlight'){
  const street=post.kind==='streetlight'
  fixtures.push({post,x:post.x+(street?2.1:0),y:post.top-.32,z:post.z,color:street?0xffcf88:0xe2f1ff,power:street?116:160})
 }
}
for(const h of houses)fixtures.push({x:h.x,y:3.3,z:h.z,color:0xffc888,power:41})
for(const e of entrances)fixtures.push({x:e.x-.75,y:3.63,z:e.z,color:0xffe9c7,power:58})
for(const side of [-1,1])for(const z of [488,506,524])fixtures.push({x:46+side*17,y:7.2,z,color:0xd4ebff,power:155})
const localLights=Array.from({length:3},()=>{
 const lamp=new T.PointLight(0xffce86,0,22)
 scene.add(lamp);return lamp
})
let dusk=0
function illuminate(){
 const nearby=[]
 if(dusk>0&&!sentence)for(const f of fixtures){
  if(f.post?.down)continue
  const dx=f.x-player.x,dz=f.z-player.z
  f.range=dx*dx+dz*dz
  if(f.range<32*32)nearby.push(f)
 }
 nearby.sort((a,b)=>a.range-b.range)
 localLights.forEach((light,i)=>{
  const f=nearby[i]
  if(!f){light.intensity=0;return}
  light.position.set(f.x,f.y,f.z)
  light.color.setHex(f.color)
  light.intensity=dusk*f.power*clamp((1024-f.range)/400,0,1)
 })
}
function lighting(){
 const el=sin(solar),day=clamp((el-.12)*1.8,0,1)
 night=clamp(-el*6,0,1);skyU.night.value=night;skyU.day.value=day
 skyU.sun.value.set(-.41,max(.07,el),-1).normalize()
 scene.fog.density=.005-.0024*min(1,(player.alt||0)/100)
 sun.target.position.set(player.x,player.alt||0,player.z);sun.position.copy(sun.target.position).addScaledVector(skyU.sun.value,133)
 sun.intensity=(3.8+day*.8)*(1-night)+.22
 sun.color.set(0xffba78).lerp(C(0xfff4e2),day).lerp(C(0x91b6ff),night)
 dusk=1-T.MathUtils.smoothstep(el,-.08,.12)
 hemi.intensity=1.52-night*.55;hemi.color.set(0xffefff).lerp(C(0x879afa),night)
 scene.fog.color.set(0xfabd97).lerp(C(0xb2daff),day).lerp(C(0x2b2445),night)
 lamplight.opacity=.015+dusk*.5
 lamps.emissiveIntensity=.55+dusk*2.9
 facades.forEach(m=>m.emissiveIntensity=.19+night*.8)
}
function pose(){
 if(!active){
 let a=.62+sin(clock*.16)*.095,r=6.53
 cam.position.set(player.x+r*sin(a),1.29,player.z+r*cos(a));cam.lookAt(player.x-1.64,1.02,player.z+1.14)
 }
 sky.position.copy(cam.position)
}
const env=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const probe=new T.CubeCamera(.5,540,env)
probe.coordinateSystem=T.WebGLCoordinateSystem;probe.updateCoordinateSystem()
// Each frame draws the scene several times, so place its objects once. Hidden
// objects are placed again when they come back.
scene.matrixWorldAutoUpdate=false
function placeObjects(){for(const o of scene.children)if(o.visible)o.updateMatrixWorld()}
let captureFace=6
function captureSide(face){
 const g=player.g,shown=g.visible,last=face===5
 if(!face){probe.position.set(player.x,1.45+(player.alt||0),player.z);probe.updateMatrixWorld()}
 g.visible=ground.visible=false;sky.position.copy(probe.position)
 placeObjects()
 // The city's light balance relies on the zenith staying out of this capture.
 skyU.pinned.value=0;renderer.shadowMap.autoUpdate=false;env.texture.generateMipmaps=last
 renderer.setRenderTarget(env,face);renderer.render(scene,probe.children[face]);renderer.setRenderTarget(null)
 renderer.shadowMap.autoUpdate=true;skyU.pinned.value=1
 ground.visible=true;g.visible=shown
 if(last){env.texture.needsPMREMUpdate=true;scene.environment=env.texture;scene.environmentIntensity=.84}
}
function capture(){captureFace=6;for(let i=0;i<6;i++)captureSide(i)}
// Refresh the surroundings mirrored in the paint one side per frame.
function refreshCapture(){if(captureFace<6)captureSide(captureFace++)}
function render(){
 illuminate();animateEmber()
 arena.visible=distance(player,center)<480||!!player.flight
 for(const light of stadiumLights)light.intensity=dusk*580
 for(const d of districts.values())d.g.visible=distance(d,player)<(player.flight?890:610)
 rotors.forEach((r,i)=>{r.rotation.z=clock*.67+i;r.visible=!r.block.down&&abs(player.z-r.position.z)<455})
 pose();beaconLighting();chooseCars();placeObjects()
 if(quality)reflection()
 choosePoles(1.9/scene.fog.density)
 renderer.render(scene,cam)
}
// Prepare every material behind the title screen, for the view and the road
// reflection, so nothing pauses the game when it first comes into sight.
function warmUp(){
 // Hiding a lamp with its stadium would make every material need a new shader.
 scene.updateMatrixWorld();for(const light of stadiumLights)scene.attach(light)
 const spare=group(scene)
 for(const m of [cracked,carTrim,...glints])mesh(spare,plane,m)
 for(const target of [mirror,null]){renderer.setRenderTarget(target);renderer.compile(scene,cam)}
 // Draw the whole world once at a tiny size. This sends every district to the
 // graphics chip now instead of when the player first drives into it.
 const kept=[]
 scene.traverse(o=>{kept.push([o,o.visible,o.frustumCulled]);if(!o.isLight){o.visible=true;o.frustumCulled=false}})
 scene.updateMatrixWorld()
 const ratio=renderer.getPixelRatio();renderer.setPixelRatio(.1)
 for(const target of [mirror,null]){ground.visible=!target;renderer.setRenderTarget(target);renderer.render(scene,cam)}
 renderer.setPixelRatio(ratio)
 for(const [o,visible,culled] of kept){o.visible=visible;o.frustumCulled=culled}
 spare.removeFromParent()
}
function boot(){
 lighting();capture();warmUp();render()
}
// Contact impulses and deformation. Keep the shared showroom meshes untouched.
const fragments=[],chipGeo=new T.TetrahedronGeometry(.072)
let shake=0,flash=0
// Split the actual dented mesh into spatial chunks. Each chunk carries
// its paint, glazing, trim and lamps through the same rigid motion.
let accident=null
function scatter(o,x,y,z,vx,vz,vy,life,r=.08,owned=false){
 scene.add(o);o.position.set(x,y,z)
 fragments.push({o,v:V(vx,vy,vz),spin:V(rand()*12-6,rand()*14-7,rand()*15-7),life,r,owned})
}
function breakup(a,x,z,dv){
 const lethal=dv>=49||dv>=42&&a.priorDamage>55
 const c=cos(a.h),s=sin(a.h),parts=new Map()
 const force=min(1.8,dv/42)
 function toss(o,lx,y,lz,r,owned){
  const dx=lx*c-lz*s,dz=lx*s+lz*c
  const kx=(lx-x*.7)*2.3,kz=(lz-z*.7)*1.52
  o.rotation.y=-a.h
  scatter(o,a.x+dx,y,a.z+dz,(kx*c-kz*s+rand()*3-1.5)*force,(kx*s+kz*c+rand()*3-1.5)*force,2+rand()*5,6,r,owned)
 }
 a.body.updateMatrix()
 a.body.traverse(m=>{
  if(!m.isMesh)return
  m.updateMatrix()
  const matrix=a.body.matrix.clone().multiply(m.matrix),geo=m.geometry
  const p=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index
  const tri=[V(),V(),V()]
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   let x=0,y=0,z=0
   for(let j=0;j<3;j++){
    const v=tri[j].fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(matrix)
    x+=v.x/3;y+=v.y/3;z+=v.z/3
   }
   const key=(x<-.33?-1:x>.33?1:0)+3*Math.floor(z+.5)+(y>.88?60:0)
   let chunk=parts.get(key)
   if(!chunk){chunk={materials:new Map(),center:V(),count:0};parts.set(key,chunk)}
   let list=chunk.materials.get(m.material)
   if(!list){list={p:[],uv:[]};chunk.materials.set(m.material,list)}
   for(let j=0;j<3;j++){
    const k=idx?idx.getX(i+j):i+j
    list.p.push(...tri[j].toArray());list.uv.push(uv?uv.getX(k):0,uv?uv.getY(k):0)
    chunk.center.add(tri[j]);chunk.count++
   }
  }
 })
 for(let part of parts.values()){
  const g=new T.Group(),v=part.center.divideScalar(part.count)
  for(let [mat,list] of part.materials){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(list.p,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(list.uv,2))
   geo.translate(-v.x,-v.y,-v.z);geo.computeVertexNormals()
   mesh(g,geo,mat)
  }
  toss(g,v.x,v.y,v.z,.22,true)
 }
 for(let w of a.wheels){
  const g=new T.Group(),copy=w.clone()
  copy.position.set(0,0,0);g.add(copy)
  toss(g,w.position.x,.52,w.position.z,.35,false)
 }
 a.broken=true;a.damage=100;a.g.visible=false
 accident={lethal,time:0,dv,origin:cam.position.clone(),target:V(a.x,.74,a.z)}
 a.v=a.slide=a.turn=0
 clearPatrol();loot=0;race=null
 $('hud').hidden=true
 if(fader)smooth(fader.gain,0,.1)
 for(let k in keys)keys[k]=false
}
function debris(dt){
 for(let i=fragments.length-1;i>=0;i--){
  let f=fragments[i],p=f.o.position
  f.v.y-=12*dt;p.addScaledVector(f.v,dt)
  f.o.rotation.x+=f.spin.x*dt;f.o.rotation.y+=f.spin.y*dt;f.o.rotation.z+=f.spin.z*dt
  if(p.y<f.r){
   p.y=f.r;f.v.y=abs(f.v.y)*.39
   const damp=Math.exp(-dt*6)
   f.v.x*=damp;f.v.z*=damp;f.spin.multiplyScalar(damp)
  }
  f.life-=dt
  if(f.life<=0){
   scene.remove(f.o);if(f.owned)f.o.traverse(m=>{if(m.isMesh)m.geometry.dispose()})
   fragments.splice(i,1)
  }
 }
}
function aftermath(dt){
 const a=accident
 a.time+=dt;debris(dt*(a.time<.9?.39:.86))
 cam.position.copy(a.origin);cam.position.y+=min(2,a.time*1.1)
 cam.lookAt(a.target);headlights.intensity=rightHeadlight.intensity=0
 render()
 if(a.time>=2.35){
  show('crash','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Run ended</div><h2>'+(a.lethal?'Fatal crash':'Car totaled')+'</h2><p>'+player.spec.name+' &nbsp; · &nbsp; '+Math.round(a.dv*3.6)+' km/h change in speed</p><p>Your cash, garage and outfit are safe. Any getaway bag is lost.</p><button data-restart>Respawn &nbsp; ↵</button>')
 }
}
function respawn(){
 if(mode!=='crash')return
 debris(10);accident=null
 let a=player;repair(a)
 let z=23
 for(let i=0;i<70;i++){
  const pos=23+i*7
  if(cars.every(o=>o===a||hypot(o.x-2.3,o.z-pos)>7)){z=pos;break}
 }
 Object.assign(a,{x:2.3,z,h:0,v:0,slide:0,turn:0,steer:0,acc:0,fuel:100,gear:1,rpm:850})
 cameraHeading=orbit=shake=flash=0;amnesty=clock+8
 a.g.visible=true;sync(a,0);follow(.016);$('hud').hidden=false;show('');save()
 notify('Back in Port Sol   •   Ride restored')
}

function crush(a,x,z,speed){
 if(a.broken||speed<3||clock-a.last<.16&&speed<max(13,(a.lastHit||0)*1.4))return
 a.lastHit=speed;a.priorDamage=a.damage
 a.last=clock
 const {width:w,length:l}=a.spec,front=abs(z)>l*.66,energy=clamp((speed-2)/26,0,1)
 if(speed>11){
  for(let [i,lamp] of (z<0?a.fronts:a.lights).entries()){
   if(abs(z)>l*.55&&abs((i?1:-1)*.62-x)<speed*.056)lamp.userData.smashed=true
  }
 }
 a.damage=min(100,a.damage+(speed-2)*(.68+speed*.033)*(a===player&&gear.armor?.65:1))
 let radius=.75+energy*1.57
 a.body.traverse(o=>{
 if(!o.isMesh)return
 if(!o.userData.original){
 o.userData.original=o.geometry;o.geometry=o.geometry.clone()
 }
 const geo=o.geometry,p=geo.attributes.position,src=o.userData.original.attributes.position
 o.updateMatrix()
 let inv=o.matrix.clone().invert(),b=V(),v=V()
 for(let i=0;i<p.count;i++){
 b.fromBufferAttribute(src,i).applyMatrix4(o.matrix)
 let d=hypot(b.x-x,(b.y-.54)*1.45,b.z-z)
 if(d>=radius)continue
 let r=1-d/radius,f=r*r*(3-2*r)*energy,fold=sin(b.x*12+b.z*11+b.y*5)
 v.fromBufferAttribute(p,i).applyMatrix4(o.matrix)
 v.x+=f*(front?-x*.23:-Math.sign(x)*(.5+.069*fold))
 v.z+=f*(front?-Math.sign(z)*(.86+.125*fold):-.11*z)
 v.y+=f*(.24*fold+(b.y>.52?.156:-.08))
 v.x=clamp(v.x,b.x-.61,b.x+.61);v.z=clamp(v.z,b.z-.94,b.z+.94);v.y=clamp(v.y,max(.078,b.y-.33),b.y+.39)
 v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z)
 }
 p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
 if(o.material===glass&&speed>16)o.material=cracked
 })
 for(let wheel of a.wheels){
 let p=wheel.position
 if(hypot(p.x-x,p.z-z)<1.45){
 p.z-=Math.sign(p.z)*energy*.146;p.x-=Math.sign(p.x)*energy*.067
 wheel.userData.bend=min(.43,(wheel.userData.bend||0)+energy*.28)
 }}
 if(distance(a,player)<45){
 for(let k=0;k<energy*19&&fragments.length<105;k++){
 let o=mesh(scene,chipGeo,pick([black,rim,a.paint,led]),a.x+x*cos(a.h)-z*sin(a.h),.67,a.z+x*sin(a.h)+z*cos(a.h))
 o.scale.set(.4+rand(),.15+rand()*.4,.61+rand())
 scatter(o,o.position.x,.67,o.position.z,rand()*9-4,rand()*9-4,rand()*5,1+rand()*2)}
 noiseHit(energy*.52/(1+distance(a,player)/10))
 }
 if(a===player&&speed>=36){breakup(a,x,z,speed);return}
 if(a===player){shake=energy*.45;flash=.28;if(a.damage>=100)notify('Engine wrecked   •   F to leave or R for recovery')}
}
function repair(a){
 a.body.traverse(o=>{if(o.userData.original){o.geometry.dispose();o.geometry=o.userData.original;delete o.userData.original}
 if(o.material===cracked)o.material=glass})
 a.wheels.forEach((w,i)=>{w.position.set(a.spec.bike?0:(i<2?-1:1)*(a.spec.width-.137),[11,16].includes(a.id)?.42:.35,(i%2?1:-1)*a.spec.length*a.spec.axle);w.userData.bend=0})
 for(let l of [...a.lights,...a.fronts])l.userData.smashed=false
 a.damage=0;a.last=-10;a.kick=a.roll=0;a.broken=false
 a.body.rotation.set(0,0,0)
}
function sync(a,dt){
 a.g.position.set(a.x,a===foot?a.y||0:a.alt,a.z);a.g.rotation.set(a.tilt||0,-a.h,a.bank||0,"YXZ")
 if(a===foot||a.broken)return
 a.blob.visible=!a.flight
 if(a.flight)for(let jet of a.jets.children)jet.scale.y=clamp(1+a.lift*.023+.11*sin(clock*29),.42,1.8)
 if(a.racer)a.racer.visible=a===player||a.mode!=='parked'
 a.driver.visible=!a.racer&&a!==player&&a.mode!=='parked'
 const recoil=Number.isFinite(a.impact)?cos((clock-a.impact)*19)*Math.exp(-(clock-a.impact)*5):0
 a.body.rotation.z=mix(a.body.rotation.z,clamp(a.flight?0:a.steer*a.v*.009,-.072,.072)+(a.roll||0)*recoil,min(1,dt*27))
 if(a.airBrake){
  const speed=abs(a.v),braking=speed>20&&a.acc< -6
  a.airBrake.rotation.x=approach(a.airBrake.rotation.x,braking?-.98:speed>46?-.22:0,dt*3)
  a.airBrake.position.y=.826-.109*a.airBrake.rotation.x
 }
 a.body.rotation.x=mix(a.body.rotation.x,clamp((a.acc||0)*.0028,-.065,.056)+(a.kick||0)*recoil,min(1,dt*27))
 for(let [i,w] of a.wheels.entries()){
 if(a.flight){
  w.rotation.set(0,0,(i<2?1:-1)*min(1,a.alt/3)*PI/2,'YXZ')
  continue
 }
 w.rotation.y=(!a.spec.bike&&i<2?PI:0)-(i%2?0:a.steer)
 w.rotation.x+=a.v*dt/w.position.y*(!a.spec.bike&&i<2?1:-1)
 w.rotation.z=w.userData.bend||0}
 a.fronts.forEach((o,i)=>{
  o.visible=!o.userData.smashed&&a.mode!=='parked'&&a.damage<90
  o.material.opacity=.1+dusk*1.24
  const beam=a.beams[i]
  beam.visible=o.visible&&!a.flight&&dusk>.01
  beam.material.opacity=dusk*(a===player?.42:.31)
  a.signals[i].visible=!!(a.indicate&&(i===1?1:-1)===a.indicate&&sin(clock*9)>0)
 })
 a.lights.forEach((l,i)=>{l.visible=!l.userData.smashed;l.material.opacity=a.mode==='cop'?.55+.4*sin(clock*18+i*PI):a.acc< -3||a===player&&keys.Space?1.45:a.mode==='parked'?0:.33+night*.33
 if(a.id===7)l.material.color.set(i&&a.mode==='cop'?0x128bff:0xff1434)})
}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function pushBox(x,z,r,b){
 if(b.down)return
 if(b.walls){
  if(abs(x-b.x)>b.w+r||abs(z-b.z)>b.d+r)return
  for(let p of b.walls)if(!p.down){
   const hit=pushBox(x,z,r,p)
   if(hit)return hit
  }
  return pushBox(x,z,r,b.foundation)
 }
 let dx=x-clamp(x,b.x-b.w,b.x+b.w),dz=z-clamp(z,b.z-b.d,b.z+b.d),len=hypot(dx,dz)
 if(len>=r)return
 if(len<.00001){let u=b.w-abs(x-b.x),v=b.d-abs(z-b.z)
 return u<v?[x>b.x?1:-1,0,r+u]:[0,z>b.z?1:-1,r+v]}
 return [dx/len,dz/len,r-len]
}
// Remove only outward motion. Parallel travel and the drive back are unrestricted.
function softEdge(a,dt){
 let dx=a.x-clamp(a.x,west-14,east+14),dz=a.z-clamp(a.z,north-14,south+14)
 if(onEmber(a)){
  const r=emberRadius(a.x,a.z)
  if(r<=225)return
  dx=(a.x-emberX)*(1-225/r);dz=(a.z-clamp(a.z,-470,590))*(1-225/r)
 }else if(onIsland(a)){
  const r=shoreRadius(a.x,a.z)
  if(r<=188)return
  dx=(a.x-islandX)*(1-188/r);dz=(a.z-clamp(a.z,-520,612))*(1-188/r)
 }
 const d=hypot(dx,dz)
 if(!d)return
 const nx=dx/d,nz=dz/d,s=sin(a.h),c=cos(a.h),walk=a===foot
 const side=walk?a.strafe:a.slide,f=s*nx-c*nz,t=c*nx+s*nz
 const out=a.v*f+side*t
 if(out<=0)return
 const k=clamp(d/62,0,1)
 if(walk){
  const drag=out*k*k
  a.x-=nx*drag*dt;a.z-=nz*drag*dt
 }else{
  const drop=out*min(1,dt*k*(2+9*k))
  a.v-=drop*f;a.slide-=drop*t
  const dir=a.v<0?-1:1
  let delta=angle(atan2(-nx*dir,nz*dir)-a.h)
  a.h+=clamp(delta,-1,1)*dt*3.3*k
  a.turn*=Math.exp(-dt*6*k)
 }
 if(d>62){a.x-=nx*(d-62);a.z-=nz*(d-62)}
 if(a===player&&d>9&&clock>noticeUntil)notify('Coast Loop   •   Turn back toward the stripes',1.8)
}
for(let b of colliders){b.c=1;b.s=0}
// Obstacles by 24 m tile, in their original order, so each car or walker only
// checks what stands within 12 m. The gate and parked planes are in every tile.
const plot=24,reach=12,obstacleTiles=new Map(),movable=[gate,...hangars.flatMap(b=>[b.hull,b.wings])]
for(const b of colliders)if(!movable.includes(b))
 for(let i=Math.floor((b.x-b.w-reach)/plot);i<=(b.x+b.w+reach)/plot;i++)
  for(let j=Math.floor((b.z-b.d-reach)/plot);j<=(b.z+b.d+reach)/plot;j++){
   const key=i*4096+j
   if(!obstacleTiles.has(key))obstacleTiles.set(key,[])
   obstacleTiles.get(key).push(b)
  }
for(const list of obstacleTiles.values())list.push(...movable)
const obstacles=(x,z)=>obstacleTiles.get(Math.floor(x/plot)*4096+Math.floor(z/plot))||movable
// Oriented rectangles. Project each pair on both sets of face normals,
// then locate the overlapping portion of the two contact faces.
function hull(a){
 const c=cos(a.h),s=sin(a.h)
 return {x:a.x,z:a.z,w:a.spec.width*.96,d:a.spec.length,c,s}
}
const glassBreakSpeed=90/3.6 // 90 km/h perpendicular to the pane
const splinter=new T.BufferGeometry()
splinter.setAttribute('position',new T.Float32BufferAttribute([-.48,-.36,0,.42,-.28,0,.06,.64,0],3))
splinter.computeVertexNormals()
const glints=[0xd4ffff,0x7fdfff,0xffffff,0x4b9dc9].map(color=>std(color,.07,.38,
 {side:T.DoubleSide,emissive:color,emissiveIntensity:.46}))
function removePane(p){
 p.down=true
 glazing.setMatrixAt(p.index,new T.Matrix4().makeScale(0,0,0))
 glazing.instanceMatrix.needsUpdate=true
}
function propertyDamage(a,bank){
 if(bank&&a===player&&!heat){
  bank.cool=max(bank.cool||0,clock+30)
  bank.alertUntil=clock+30
  pursue(2,'Bank vandalism')
  notify('Bank camera alarm   •   Police dispatched')
 }else reportDamage(a)
}
function shatter(a,p,vx,vz){
 removePane(p)
 const first=a.glassTime!==clock
 a.glassTime=clock
 if(first){
  propertyDamage(a,p.bank)
  if(a!==foot){a.v*=.93;a.slide*=.93}
  if(a===player)shake=max(shake,.22)
  if(distance(a,player)<35){
   noiseHit(.29)
   for(let f of [1780,2640,3920,5210])tone(f,.18+rand()*.34,.038)
  }
 }
 if(distance(a,player)>85)return
 const drift=min(.27,13/hypot(vx,vz))
 for(let i=0;i<48;i++){
  const o=new T.Mesh(splinter,pick(glints)),size=.08+rand()**2*.72
  o.scale.set(size*(.28+rand()),size,1)
  o.rotation.set(rand()*PI,rand()*PI,rand()*PI)
  scatter(o,p.x+(rand()*2-1)*p.w,rand()*3.9,p.z+(rand()*2-1)*p.d,
   vx*drift+rand()*10-5,vz*drift+rand()*10-5,rand()*6-1,1.3+rand()*2,.09)
 }
}
function resolve(a,b,wall){
 const A=hull(a),B=b?hull(b):wall
 const dx=A.x-B.x,dz=A.z-B.z
 let depth=Infinity,nx=0,nz=0
 function radius(o,x,z){return o.w*abs(o.c*x+o.s*z)+o.d*abs(o.c*z-o.s*x)}
 for(let o of [A,B])for(let i=0;i<2;i++){
  let x=i?-o.s:o.c,z=i?o.c:o.s
  let d=dx*x+dz*z,k=radius(A,x,z)+radius(B,x,z)-abs(d)
  if(k<=0)return
  if(k<depth){depth=k;nx=d<0?-x:x;nz=d<0?-z:z}
 }
 if(wall?.alongX!==undefined){
  const vx=A.s*a.v+A.c*a.slide,vz=-A.c*a.v+A.s*a.slide
  if(abs(wall.alongX?vz:vx)>=glassBreakSpeed||a.glassTime===clock)return shatter(a,wall,vx,vz)
 }
 if(wall?.pole){
  // Deep overlaps at runway speeds can select the side face on a frontal hit.
  const f=Math.sign(a.v)
  if(abs(a.v)>30&&f*(dz*A.c-dx*A.s)>A.d-1.16&&abs(dx*A.c+dz*A.s)<A.w){
   nx=-f*A.s;nz=f*A.c
  }
  if(hitPole(a,wall,nx,nz))return
 }
 function support(o,sign){
  let start=0,span=0
  for(const [x,z,len] of [[o.c,o.s,o.w],[-o.s,o.c,o.d]]){
   const n=x*nx+z*nz,t=z*nx-x*nz
   if(abs(n)<.035)span+=len*abs(t)
   else start+=sign*Math.sign(n)*len*t
  }
  return [start-span,start+span]
 }
 const [lo,hi]=support(A,-1),[l,h]=support(B,1)
 const shift=dx*nz-dz*nx
 let u=(max(lo,l+shift)+min(hi,h+shift))*.5
 let r=radius(A,nx,nz)-depth*.5
 bump(a,nx,nz,depth,0,b,0,A.x-r*nx-u*nz,A.z-r*nz+u*nx)
}
const masses=[960,1450,1870,1210,1490,1510,1850,1920,1410,1480,1740,2360,1520,2040,1850,1160,2580,1670,1620,2490,1995,1330,10500,2480,202,798,2570,1419,3350]
function bump(a,nx,nz,dep,offset,b,otherOffset,px,pz){
 if(a.broken||b?.broken)return
 if(px===undefined){px=a.x+sin(a.h)*offset-nx*a.spec.width;pz=a.z-cos(a.h)*offset-nz*a.spec.width}
 function contact(o){
  const s=sin(o.h),c=cos(o.h),x=px-o.x,z=pz-o.z,im=1/masses[o.id],ii=im*3/(o.spec.width**2+o.spec.length**2)
  return {o,s,c,x,z,im,ii,vx:s*o.v+c*o.slide-z*o.turn,vz:-c*o.v+s*o.slide+x*o.turn,
   arm:x*nz-z*nx,tan:x*nx+z*nz}
 }
 const A=contact(a),B=b?contact(b):{vx:0,vz:0,im:0,ii:0,arm:0,tan:0}
 const sum=A.im+B.im,sep=dep/sum
 a.x+=nx*sep*A.im;a.z+=nz*sep*A.im
 if(b){b.x-=nx*sep*B.im;b.z-=nz*sep*B.im}
 const vx=A.vx-B.vx,vz=A.vz-B.vz,closing=-(vx*nx+vz*nz)
 if(closing<=0)return
 if(b&&!heat&&clock>amnesty&&!race&&closing>6&&((a===player&&onDuty(b))||(b===player&&onDuty(a)))){
  pursue(2,'Patrol collision');notify('Patrol collision   •   Backup called')
 }
 const bounce=closing<1?0:.055+.18*Math.exp(-closing/9)
 const impulse=(1+bounce)*closing/(sum+A.arm**2*A.ii+B.arm**2*B.ii)
 const friction=clamp((vx*nz-vz*nx)/(sum+A.tan**2*A.ii+B.tan**2*B.ii),-impulse*.31,impulse*.31)
 const ix=nx*impulse-nz*friction,iz=nz*impulse+nx*friction
 function apply(q,k){
  let {o,x,z,c,s,im,ii}=q,dv=impulse*im
  const fore=k*(ix*s-iz*c)*im,lat=k*(ix*c+iz*s)*im
  o.v+=fore;o.slide+=lat
  o.turn=clamp(o.turn+k*(x*iz-z*ix)*ii,-5,5)
  if(dv>2){
   o.kick=clamp(fore*.006,-.19,.19)
   o.roll=clamp(lat*.009,-.26,.26)
   o.impact=clock
  }
  crush(o,x*c+z*s,z*c-x*s,dv)
  if(o.mode==='parked')o.rolling=true
 }
 apply(A,1);if(b)apply(B,-1)
}
function spin(a,dt){
 const phi=a.turn*dt,c=cos(phi),s=sin(phi),v=a.v
 a.h+=phi
 a.v=v*c+a.slide*s;a.slide=a.slide*c-v*s
 a.turn*=Math.exp(-dt*2.65)
}
function bodyPoints(a){let d=a.spec.length-a.spec.width;return [-d,0,d]}
// Intersect a post with the swept car in vehicle coordinates. Check the
// entry face before the overlap solver can mistake a fast hit for a scrape.
function sweepPost(a,p,x,z){
 const s=sin(a.h),c=cos(a.h),dx=a.x-x,dz=a.z-z
 const vx=dx*c+dz*s,vz=dx*s-dz*c
 const side=(p.x-x)*c+(p.z-z)*s,front=(p.x-x)*s-(p.z-z)*c
 const w=a.spec.width+p.w,l=a.spec.length+p.d
 const tx=(side-w)/(vx||1e-10),ux=(side+w)/(vx||1e-10)
 const tz=(front-l)/(vz||1e-10),uz=(front+l)/(vz||1e-10)
 const lateral=min(tx,ux),forward=min(tz,uz),t=max(lateral,forward)
 if(t<0||t>1||t>min(max(tx,ux),max(tz,uz)))return false
 const nx=lateral>forward?-Math.sign(vx)*c:-Math.sign(vz)*s
 const nz=lateral>forward?-Math.sign(vx)*s:Math.sign(vz)*c
 const speed=hypot(a.v,a.slide)
 a.x=x+dx*t;a.z=z+dz*t
 if(hitPole(a,p,nx,nz)){
  const before=hypot(dx,dz),remaining=(1-t)*before
  const scale=remaining/max(.01,speed)
  a.x+=(s*a.v+c*a.slide)*scale;a.z+=(s*a.slide-c*a.v)*scale
 }else{
  bump(a,nx,nz,.002,0,null,0,p.x,p.z)
 }
 return true
}
function contacts(a,x=a.x,z=a.z){
 const travelX=abs(x-a.x),travelZ=abs(z-a.z)
 for(let b of max(travelX,travelZ)>7?colliders:obstacles(a.x,a.z)){
  if(b.down)continue
  if(b.pole){
   if(abs(a.x-b.x)>travelX+4||abs(a.z-b.z)>travelZ+4)continue
   if(sweepPost(a,b,x,z))continue
  }else if(abs(a.x-b.x)>b.w+3||abs(a.z-b.z)>b.d+3)continue
  if(b.walls){
   for(let p of b.walls)if(!p.down&&abs(a.x-p.x)<p.w+3&&abs(a.z-p.z)<p.d+3)resolve(a,null,p)
   resolve(a,null,b.foundation)
  }else resolve(a,null,b)
 }
 for(let b of cars){
  if(b.flight||b===a||abs(a.x-b.x)>6||abs(a.z-b.z)>6)continue
  resolve(a,b)
 }
}
const keys={},held=(...codes)=>max(...codes.map(c=>+keys[c]||0)),approach=(a,b,k)=>a+clamp(b-a,-k,k)
// Electric lift mode. Height is world-space so it holds steady over rooftops.
function flightToggle(){
 const a=player
 if(a.id!==14)return notify('Flight is available in the Tesla Roadster')
 if(!a.flight&&(inGarage(a.x,a.z)||hangars.some(b=>abs(a.x-b.x-19)<19&&abs(a.z-b.z)<25)||colliders.some(b=>!b.down&&b.walls&&abs(a.x-b.x)<b.w&&abs(a.z-b.z)<b.d)))return notify('Drive outside to take off')
 if(a.flight){
  a.landing=!a.landing||!a.fuel
  a.pad=null;a.targetY=a.alt
  tone(a.landing?380:680)
  return
 }
 if(!a.fuel||a.damage>=100)return notify('Refuel or repair before takeoff')
 if(race)return notify('Finish your road event or press X to cancel')
 Object.assign(a,{flight:true,landing:false,alt:0,lift:0,targetY:106,bank:0,tilt:0,pad:null,slide:0,turn:0,steer:0})
 if(!a.jets){
  a.jets=group(a.g)
  for(let side of [-1,1])for(let z of [-1.4,1.4]){
   const pod=group(a.jets,side*.87,.19,z)
   mesh(pod,new T.TorusGeometry(.233,.024,8,28),aqua).rotation.x=PI/2
   glow(pod,0,-.06,0,.99,.66,0x2dfdff,.96)
   glow(pod,0,-.36,0,.42,1.13,0x349bff,.78)
  }
 }
 a.jets.visible=true
 notify('Roadster flight   •   W / S thrust   •   A / D steer',4)
 tone(640,.38)
}
function skyFloor(x,z){
 if(hangars.some(b=>abs(x-b.x-19)<22&&abs(z-b.z)<28))return 14
 let floor=abs(x-46)<30&&abs(z-506)<28?10:0
 for(let b of colliders){
  if(b.down)continue
  if(abs(x-b.x)<b.w+3.1&&abs(z-b.z)<b.d+3.1)floor=max(floor,b.top+1.4)
 }
 // Clearance around the tower blades.
 for(let r of rotors)if(!r.block.down&&abs(x-r.position.x)<24&&abs(z-r.position.z)<5)floor=max(floor,66)
 return floor
}
function clearPad(a,x,z){
 return (shoreRadius(x,z)<240||emberRadius(x,z)<270||x>west-10&&x<east+10&&z>north-10&&z<south+10)&&!skyFloor(x,z)&&
  people.every(p=>hypot(x-p.x,z-p.z)>4)&&cars.every(o=>o===a||hypot(x-o.x,z-o.z)>5.8)
}
function landingPad(a){
 const home=!fieldAt(a),x=home?clamp(a.x,west,east):a.x,z=home?clamp(a.z,north,south):a.z
 if(clearPad(a,a.x,a.z))return {x:a.x,z:a.z}
 for(let r=0;r<=64;r+=4)for(let i=0;i<16;i++){
  const X=x+r*sin(i*PI/8),Z1=z+r*cos(i*PI/8)
  if(clearPad(a,X,Z1))return {x:X,z:Z1}
 }
 return null
}
function fly(a,dt){
 const vertical=held('Space')-held('ShiftLeft','ShiftRight')
 if(!a.fuel)a.landing=true
 if(vertical&&!a.landing)a.targetY=clamp(a.alt+vertical*16,10,175)
 else if(a.manualLift&&!a.landing)a.targetY=clamp(a.alt+a.lift*.08,10,175)
 a.manualLift=vertical&&!a.landing
 const thrust=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
 const steer=a.landing?0:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 a.steer=approach(a.steer,steer,dt*4)
 const old=a.v
 a.v=approach(a.v,a.landing?0:thrust>0?103:thrust<0?-14:0,dt*(a.landing?64:thrust<0?47:thrust?28:13))
 a.acc=(a.v-old)/dt
 a.h+=a.steer*dt*1.83/(1+abs(a.v)*.011)
 a.bank=mix(a.bank,-a.steer*min(.52,abs(a.v)*.017),dt*5)
 a.tilt=mix(a.tilt,clamp(a.lift*.005-a.acc*.002,-.22,.22),dt*4)
 const x=a.x,z=a.z
 a.x+=sin(a.h)*a.v*dt;a.z-=cos(a.h)*a.v*dt
 softEdge(a,dt);a.slide=0
 let target=a.targetY
 if(a.landing){
  target=max(12,a.alt)
  if(abs(a.v)<1){
   if(!a.pad||!clearPad(a,a.pad.x,a.pad.z))a.pad=landingPad(a)
   if(a.pad){
    const d=distance(a,a.pad),f=min(1,dt*19/max(.001,d))
    a.x+=(a.pad.x-a.x)*f;a.z+=(a.pad.z-a.z)*f
    if(d<.12)target=0
   }
  }
 }
 let floor=skyFloor(a.x,a.z)
 if(floor>a.alt+.05&&floor>skyFloor(x,z)){
  a.x=x;a.z=z;a.v=0
  a.targetY=max(a.targetY,floor+2);target=max(target,floor+2)
  floor=skyFloor(x,z)
 }
 target=max(target,floor)
 const speed=clamp((target-a.alt)*2,-30,32)
 a.lift=approach(a.lift,speed,dt*(vertical?136:82))
 a.alt=clamp(a.alt+a.lift*dt,min(floor,a.alt),175)
 if(a.landing&&target===0&&a.alt<.1&&clearPad(a,a.x,a.z)){
  Object.assign(a,{flight:false,landing:false,alt:0,lift:0,bank:0,tilt:0,steer:0,v:0,acc:0})
  a.jets.visible=false;tone(340);notify('Touchdown   •   Road mode')
 }
 a.fuel=max(0,a.fuel-dt*(.23+abs(a.v)*.012+max(0,a.lift)*.021))
 transmission(a,dt,thrust>0)
}
// East Airfield flight session. The previous car stays parked during the sortie.
// Flying wing with a sawtooth trailing edge and recessed exhausts.
function makeSpirit(spec){
 const g=group(scene),skin=std(0x414958,.59,.32,{side:T.DoubleSide}),edge=std(0x252933,.49,.33,{side:T.DoubleSide})
 const seams=std(0x161c27,.74),canopy=std(0x173041,.15,.65)
 for(const d of [-1,1]){
  const wing=[],trailing=[]
  for(const [x,z] of [[0,5.7],[1.4,4.6],[3.25,3],[5.9,5.44],[8.6,3.19],[11.4,5.62],[14.1,3.48],[21.5,8.55]]){
   const front=-8.05+x*.724,y=2.42-x*.022,r=.12+1.22*Math.exp(-x*x/24)+.37*(1-x/22)
   const point=(t,h)=>[d*x,y+r*h,mix(front,z,t)]
   wing.push([point(0,0),point(.11,.46),point(.33,.86),point(.56,.71),point(.83,.23),point(1,0),point(.59,-.36),point(.19,-.24),point(0,0)])
   trailing.push([point(.84,.24),point(1,.012)])
   if(x>5)rod(g,seams,V(...point(.841,.26)),V(...point(1,.028)),.022)
  }
  surface(g,skin,wing);surface(g,edge,trailing)
  rod(g,edge,V(0,2.42,-8.05),V(21.5*d,1.95,7.52),.079,8,.038)
  ell(g,skin,d*3.45,3.13,-.62,1.52,.62,3.75)
  ell(g,seams,d*3.46,3.33,-3.45,1.19,.328,.59)
  for(const j of [-1,1]){
   box(g,edge,d*3.55+j*.59,3.19,2.17,1.16,.23,1.68,.09).rotation.x=.31
   box(g,seams,d*3.55+j*.59,3.35,2.01,.99,.131,.91,.055).rotation.x=.31
  }
  for(let j=0;j<4;j++)rod(g,edge,V(d*(7+j*2),2.66-j*.072,-1.62+j*1.52),V(d*(7+j*2),2.38-j*.05,3.49+j*.22),.018)
  ell(g,d<0?red:flat(0x41ff93),d*21.47,1.98,7.89,.105,.126,.29)
 }
 ell(g,skin,0,3.25,-3.45,1.7,1.07,3.81)
 ell(g,canopy,0,3.79,-5.21,1.31,.493,1.33)
 rod(g,edge,V(0,4.06,-6.39),V(0,4.33,-4.9),.064)
 for(const d of [-1,1])rod(g,edge,V(d*1.21,3.85,-5.7),V(d*.78,4.26,-5.14),.052)
 bake(g)
 const wheels=group(g)
 for(const d of [-1,0,1]){
  const z=d?1.17:-4.61,r=d?.48:.36
  rod(wheels,steel,V(d*3,2.23,z),V(d*3,r,z),.13)
  for(const side of [-1,1])for(const dz of d?[-.48,.48]:[0]){
   const x=d*3+side*.26
   cyl(wheels,rubber,x,r,z+dz,r,.36,20).rotation.z=PI/2
   cyl(wheels,rim,x,r,z+dz,r*.56,.39,20).rotation.z=PI/2
  }
 }
 bake(wheels)
 const shadow=card(scene,shadowMat,0,.062,0,42,16);shadow.rotation.x=-PI/2
 g.visible=shadow.visible=false
 return {g,wheels,shadow,flight:true,spec,damage:0,slide:0,fuel:100}
}
const bombs=[],shockRing=new T.RingGeometry(.94,1,48)
const flareCore=flat(0xfff3bc),flareEdge=flat(0xff7719),ash=std(0x39333b,1)
const flameSkins=[0xff4d08,0xff9c23,0xffe68a].map(color=>std(color,.85,0,{emissive:color,emissiveIntensity:.37}))
const bombFin=new T.BoxGeometry(.12,.91,.45)
function releaseBomb(a){
 if(a.phase!=='Flight'||a.alt<40)return notify('Climb to 40 m to drop a bomb')
 if(!a.rounds)return notify('Bomb bay empty · Land and relaunch to reload')
 if(clock<a.nextDrop)return
 a.rounds--;a.nextDrop=clock+.5
 const body=group(scene,a.x,a.alt+1,a.z)
 ell(body,rim,0,0,0,.32,.32,1.06)
 mesh(body,bombFin,yellow,0,0,.76)
 mesh(body,bombFin,yellow,0,0,.76).rotation.z=PI/2
 body.rotation.y=-a.h
 bombs.push({body,vx:sin(a.h)*a.v,vz:-cos(a.h)*a.v,vy:0,time:0})
 notify('Bomb released · Hold B to follow · '+a.rounds+' left',1.6)
}
function detonate(drop){
 const b=drop.body,p=b.position
 b.clear();b.rotation.set(0,0,0)
 drop.time=.001
 drop.ring=mesh(b,shockRing,flareCore)
 drop.ring.rotation.x=-PI/2
 drop.flash=glow(b,0,4,0,43,43,0xff922a,1)
 drop.puffs=Array.from({length:16},(_,i)=>{
  const cloud=ell(b,flareCore,0,0,0,1,1,1)
  cloud.castShadow=false
  return cloud
 })
 for(let i=0;i<24;i++){
  const angle=i*2.4,v=5+rand()*16
  const spark=new T.Mesh(chipGeo,flareEdge)
  spark.scale.setScalar(.28+rand()*.36)
  scatter(spark,p.x,p.y+1,p.z,v*cos(angle),v*sin(angle),5+rand()*13,.7+rand())
 }
 // Affect scenery within the expanding flash, including glass along block edges.
 for(const block of colliders){
  if(block.down||abs(block.x-p.x)>block.w+12||abs(block.z-p.z)>block.d+12)continue
  if(block.pole&&p.y<block.top+12&&distance(block,p)<12){
   const dir=atan2(block.x-p.x,block.z-p.z)
   knockDown(p,block,16*sin(dir),16*cos(dir),24)
  }
  if(block.walls&&p.y<16)for(const pane of block.walls){
   if(!pane.down&&distance(pane,p)<12)removePane(pane)
  }
 }
}
function updateBombs(dt){
 for(let i=bombs.length-1;i>=0;i--){
  const drop=bombs[i],b=drop.body,p=b.position
  if(drop.time){
   const t=drop.time+=dt
   if(t>3.5){drop.flash.material.dispose();b.removeFromParent();bombs.splice(i,1);continue}
   drop.flash.material.opacity=max(0,1.6-1.9*t)
   drop.ring.visible=t<.52
   drop.ring.scale.setScalar(1+22*t)
   drop.puffs.forEach((cloud,j)=>{
    const u=t/(2.4+j*.07),r=(2+j%6)*min(1,t*4)+u*3
    cloud.material=t<.12?flareCore:t<.32+j*.042?flameSkins[j%3]:ash
    cloud.position.set(cos(j*2.4)*r,t*(3+j%5),sin(j*2.4)*r)
    cloud.scale.setScalar(max(0,1-u)*min(1,t*6)*(2.3+j%4))
   })
   continue
  }
  drop.vy-=29*dt
  p.x+=drop.vx*dt;p.z+=drop.vz*dt;p.y+=drop.vy*dt
  drop.vx*=1-dt*1.85;drop.vz*=1-dt*1.85
  b.rotation.order='YXZ';b.rotation.x=atan2(drop.vy,hypot(drop.vx,drop.vz))
  const floor=skyFloor(p.x,p.z)
  if(p.y>floor+.12)continue
  p.y=floor+.12
  detonate(drop)
 }
}
// Slim single-engine fuselage, wingtip tanks and an all-moving T-tail profile.
function starfighterBody(g,foil){
 const alloy=std(0xc4ccd1,.32,.61,{side:T.DoubleSide}),orange=std(0xff591a,.38,.27)
 const trim=std(0x485568,.42,.52,{side:T.DoubleSide}),radome=std(0xf4eee0,.39,.18,{side:T.DoubleSide})
 const y=1.81
 const sections=[[-8.23,.025],[-7.53,.21],[-6.52,.41],[-5.87,.48],[-4.39,.568],[-2.4,.619],[-1.2,.695],[1.8,.71],[4.3,.674],[6.6,.585],[7.18,.56]]
 const rows=sections.map(([z,r])=>Array.from({length:33},(_,i)=>[r*cos(i*PI/16),y+r*sin(i*PI/16),z]))
 surface(g,radome,rows.slice(0,4));surface(g,alloy,rows.slice(3))
 rod(g,steel,V(0,y,-8.19),V(0,y,-9.18),.031,8,.009)
 ell(g,trim,0,2.19,-4.93,.422,.214,1.32)
 ell(g,alloy,0,2.31,-2.16,.454,.34,2.45)
 ell(g,std(0x184264,.1,.55),0,2.34,-4.05,.413,.512,1.187)
 for(const z of [-4.56,-3.48]){
  const point=i=>V(.392*cos(i*PI/12),2.34+.475*sin(i*PI/12),z)
  for(let i=0;i<12;i++)rod(g,alloy,point(i),point(i+1),.025)
 }
 for(const d of [-1,1]){
  const x=d*3.34
  ell(g,alloy,d*.558,y,-.38,.405,.51,2.43)
  ell(g,black,d*.67,y,-2.23,.297,.432,.281)
  rod(g,trim,V(d*.577,y,-2.25),V(d*.577,y,-2.91),.253,20,.009)
  const wing=foil([[d*.5,-.94],[x,.64],[x,1.67],[d*.48,1.95]],radome)
  wing.position.y=y;wing.rotation.z=-d*.14
  rod(g,trim,V(d*.73,1.79,1.39),V(x,1.43,1.29),.015)
  ell(g,alloy,x,1.35,.72,.267,.267,2.38)
  for(const j of [-1,1]){
   cyl(g,orange,x,1.35,.72+j*1.33,.233,.46,24,j>0?.205:.25).rotation.x=PI/2
  }
  foil([[x,2.2],[x+d*.55,2.87],[x,2.74]],orange).position.y=1.35
  ell(g,d<0?red:aqua,x+d*.255,1.36,.65,.065,.058,.144)
  foil([[d*.035,5.62],[d*1.86,6.74],[d*1.86,7.48],[0,7.65]],alloy).position.y=4.08
  label(g,'104',d*.094,3.51,6.57,.87,.36,d*PI/2,'#162132','#e1e4df')
  label(g,'GM-104',d*.705,1.89,2.83,1.32,.34,d*PI/2,'#162132','#cbd1d6')
 }
 foil([[2.32,2.67],[2.59,4.31],[4.1,6.03],[4.1,7.61],[2.24,6.77]],alloy,true)
 foil([[3.76,5.64],[4.1,6.03],[4.1,7.61],[3.76,7.46]],orange,true).scale.x=1.18
 foil([[1.34,4.71],[1.27,6.46],[.79,6.61],[.81,5.91]],trim,true)
 for(const [m,r,z,len] of [[steel,.578,7.04,.62],[rim,.549,7.49,.42],[black,.476,7.72,.074]])
  cyl(g,m,0,y,z,r,len,32,r*.958).rotation.x=PI/2
}
function makeJet(spec){
 const twin=spec.key==='su57'
 const g=group(scene),skin=std(twin?0x739abb:0x919eaa,.47,.39),slate=std(twin?0x283f59:0x445467,.42,.42),trim=std(0xd8e2e9)
 function foil(points,mat,fin=false){
  const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)))
  const geo=new T.ExtrudeGeometry(shape,{depth:.092,bevelThickness:.026,bevelSize:.032,bevelSegments:1})
  geo.translate(0,0,-.046);geo.rotateX(PI/2)
  if(fin)geo.rotateZ(PI/2)
  return mesh(g,geo,mat)
 }
 const star=spec.key==='starfighter'
 if(star)starfighterBody(g,foil)
 else fighterBody(g,foil,twin,skin,slate,trim)
 bake(g)
 const plume=group(g,0,1.81,star?7.77:twin?7.23:7.08)
 for(const engine of (twin?[-1.32,1.32]:[0]))
 for(const [color,r,len] of [[0x60adff,.5,3.55],[0xffeabc,.31,2.03]]){
  const flame=mesh(plume,new T.ConeGeometry(r,len,24),new T.MeshBasicMaterial({color,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}),engine,0,len/2)
  flame.rotation.x=PI/2
 }
 const wheels=group(g)
 for(const d of [-1,0,1]){
  const z=d?1.24:-3.12,r=d?.337:.25
  rod(wheels,trim,V(d*.49,1.63,z+.32),V(d*1.22,r,z),.077)
  cyl(wheels,black,d*1.22,r,z,r,.231,18).rotation.z=PI/2
  cyl(wheels,silver,d*1.22,r,z,r*.55,.245,18).rotation.z=PI/2
 }
 const shadow=card(scene,shadowMat,0,.062,0,11,17);shadow.rotation.x=-PI/2
 g.visible=shadow.visible=false
 return {g,wheels,plume,shadow,flight:true,spec,damage:0,slide:0,fuel:100}
}
function fighterBody(g,foil,twin,skin,slate,trim){
 const canopy=std(0x365771,.12,.66,{transparent:true,opacity:.79})
 const rows=[]
 for(const [z,y,w,r] of [[-7.5,1.55,.025,.03],[-6.6,1.6,.29,.285],[-5.3,1.68,.48,.45],[-4.1,1.77,.57,.51],[-2.5,1.88,.71,.62],[-1,1.86,.93,.76],[1,1.83,1.04,.87],[3.4,1.81,.905,.83],[5.55,1.8,.724,.728],[6.45,1.8,.675,.676]]){
  rows.push(Array.from({length:33},(_,i)=>[w*cos(i*PI/16),y+r*sin(i*PI/16),z]))
 }
 surface(g,slate,rows.slice(0,3));surface(g,skin,rows.slice(2))
 if(!twin){
 ell(g,skin,0,1.21,-.39,.79,.59,3.2)
 ell(g,slate,0,1.23,-3.28,.702,.43,.47)
 ell(g,black,0,1.24,-3.46,.63,.35,.366)
 }
 ell(g,black,0,2.14,-2.96,.594,.443,1.93)
 ell(g,canopy,0,2.22,-2.96,.58,.71,1.88)
 ell(g,slate,0,2.47,-2.91,.29,.342,.306)
 ell(g,black,0,2.48,-3.05,.27,.2,.244)
 for(let i=0;i<14;i++){
  const point=j=>V(.59*cos(j*PI/14),2.26+.69*sin(j*PI/14),-2.46)
  rod(g,slate,point(i),point(i+1),.037)
 }
 if(twin){
  const ice=std(0xbecee0,.47,.22)
  for(const d of [-1,1]){
   function panel(points,m,y){
    const part=foil(points.map(([x,z])=>[d*x,z]),m)
    part.position.y=y
    return part
   }
   panel([[.22,-5.14],[2.16,-2.47],[6.68,2.21],[6.24,3.38],[2.03,4.91],[.15,4.56]],skin,1.96)
   panel([[1.29,4.29],[3.98,5.78],[3.66,6.62],[1.33,7.41]],slate,1.77)
   panel([[.43,-4.81],[2.22,-2.4],[1.92,-1.44],[.44,-2.14]],slate,2.075)
   panel([[2.04,-2.35],[6.65,2.23],[6.25,3.36],[5.85,2.88],[6.14,2.29]],ice,2.045)
   panel([[2.1,-.63],[3.78,.88],[3.27,.88],[3.27,1.36],[2.15,1.36]],slate,2.044)
   panel([[3.05,3.12],[4.94,2.76],[4.94,3.18],[4.46,3.18],[4.46,3.48],[3.05,3.76]],ice,2.044)
   const x=d*1.32
   ell(g,skin,x,1.79,1.99,.797,.81,5.32)
   box(g,slate,x,1.46,-2.59,1.43,.96,1.18,.18)
   box(g,black,x,1.46,-3.146,1.24,.765,.181,.086)
   const fin=foil([[0,3.07],[2.89,5.49],[2.64,6.56],[0,6.22]],slate,true)
   fin.position.set(d*1.77,2.02,0);fin.rotation.z=-d*.405
   const cap=foil([[2.54,5.215],[2.9,5.5],[2.65,6.56],[2.36,6.52]],ice,true)
   cap.position.copy(fin.position);cap.rotation.z=fin.rotation.z;cap.scale.x=1.19
   for(const [m,r,z,len] of [[steel,.681,6.25,1.48],[rim,.61,7,.41],[black,.528,7.17,.1]])
    cyl(g,m,x,1.81,z,r,len,32,r*.933).rotation.x=PI/2
   ell(g,d<0?red:aqua,d*6.62,2.03,2.26,.079,.078,.136)
  }
 }else{
 for(const d of [-1,1]){
  foil([[d*.46,-4],[d*1.44,-1.19],[d*4.86,2.01],[d*4.86,2.93],[d*.62,3.3]],skin).position.y=1.96
  foil([[d*.65,3.49],[d*2.8,5.52],[d*2.72,6.75],[d*.57,6.05]],skin).position.y=1.6
  rod(g,slate,V(d*4.86,1.96,1.54),V(d*4.86,1.96,3.27),.069)
  rod(g,slate,V(d*1.25,2.039,2.43),V(d*4.76,2.039,2.51),.015)
  rod(g,trim,V(d*1.37,2.04,-1.16),V(d*4.81,2.04,2.06),.034)
  ell(g,d<0?red:aqua,d*4.87,1.97,2.92,.093,.089,.138)
  box(g,slate,d*.697,1.07,4.46,.078,.626,1.5).rotation.z=d*.29
 }
 foil([[2.31,1.2],[2.81,3.3],[4.95,5.35],[4.92,6.31],[2.27,5.83]],slate,true)
 foil([[4.66,5.1],[4.97,5.36],[4.94,6.32],[4.66,6.28]],yellow,true).scale.x=1.22
 for(const d of [-1,1])label(g,'GM  16',d*.086,3.79,5.25,1.22,.39,d*PI/2,'#ffffff','#445467')
 for(const [m,r,z,len] of [[steel,.71,6.38,.68],[rim,.656,6.84,.4],[black,.564,7,.14]])
  cyl(g,m,0,1.81,z,r,len,32,r*.916).rotation.x=PI/2
 }
}
// Long-range private jet. Press H in flight to sit in the furnished cabin.
function makeGulfstream(spec){
 const g=group(scene),pearl=std(0xf8f4ea,.2,.34),navy=std(0x14233f,.24,.45),gold=std(0xd9a94c,.22,.82),pane=std(0x101b2b,.08,.7)
 const rings=[[-11.3,1.93,.03,.03],[-11,1.95,.3,.27],[-10.3,2,.6,.55],[-9.3,2.1,.88,.84],[-8,2.22,1.09,1.1],[-6.5,2.26,1.18,1.2],[4,2.26,1.18,1.2],[6.4,2.4,1.02,1.05],[8.8,2.68,.66,.7],[10.8,2.95,.26,.3],[11.5,3.03,.04,.06]]
 const arc=(z,y,w,h,from,to,k=1)=>Array.from({length:25},(_,i)=>{const a=from+(to-from)*i/24;return [w*k*cos(a),y+h*k*sin(a),z]})
 surface(g,pearl,rings.map(r=>arc(...r,-.35,PI+.35)))
 surface(g,navy,rings.map(r=>arc(...r,PI+.35,2*PI-.35)))
 for(const d of [-1,1]){
  const line=offset=>new T.CatmullRomCurve3(rings.slice(1,-1).map(([z,y,w,h])=>V(d*w*cos(.35)*1.004,y-h*sin(.35)+offset,z)))
  mesh(g,new T.TubeGeometry(line(0),60,.045,6,false),gold)
  mesh(g,new T.TubeGeometry(line(.13),60,.018,6,false),gold)
  for(let i=0;i<9;i++)for(const [m,s,out] of [[gold,.31,1.19],[pane,.27,1.2]]){
   const w=mesh(g,new T.CircleGeometry(s,24),m,d*out,2.56,-6+i*1.12);w.rotation.y=d*PI/2;w.scale.y=1.25;w.castShadow=false
  }
  box(g,gold,d*1.12,2.35,-7.6,.03,1.72,.05);box(g,gold,d*1.15,2.35,-6.72,.03,1.72,.05)
 }
 function panel(points,m,y,fin=false){
  const geo=new T.ExtrudeGeometry(new T.Shape(points.map(([x,z])=>new T.Vector2(x,z))),{depth:.12,bevelThickness:.03,bevelSize:.03,bevelSegments:1})
  geo.translate(0,0,-.06);geo.rotateX(PI/2);if(fin)geo.rotateZ(PI/2)
  return mesh(g,geo,m,0,y,0)
 }
 // Wrapped windscreen panes over the nose.
 for(const x of [-.62,-.21,.21,.62]){
  const p=box(g,pane,x,2.83-abs(x)*.22,-9.02+abs(x)*.62,.4,.52,.06,.02);p.rotation.set(-.86,-x*.9,0,'YXZ')
 }
 for(const d of [-1,1]){
  panel([[d*.8,-2.6],[d*10.2,3.3],[d*10.3,4.35],[d*3.4,2.3],[d*.8,2.3]],pearl,1.62).rotation.z=d*.055
  rod(g,silver,V(d*1.1,1.7,-2.45),V(d*10.2,2.2,3.24),.06)
  const tip=panel([[0,3.25],[1.75,4.55],[1.75,5.05],[0,4.35]],navy,2.16,true);tip.position.x=d*10.27;tip.rotation.z=-d*.2
  ell(g,d<0?red:aqua,d*10.36,2.2,3.5,.08,.07,.16)
  // Rear engines on short pylons.
  box(g,pearl,d*1.35,2.75,5.7,.9,.2,1.8,.06)
  for(const [m,r,z,len] of [[pearl,.68,5.65,3.1],[gold,.695,4.2,.12],[silver,.64,4.06,.18],[black,.55,3.95,.06],[steel,.5,7.35,.6],[black,.42,7.66,.06]])cyl(g,m,d*2.05,2.82,z,r,len,28,r*(m===pearl?.86:1)).rotation.x=PI/2
  for(let n=0;n<12;n++)box(g,rim,d*2.05+.28*cos(n*PI/6),2.82+.28*sin(n*PI/6),3.9,.46,.03,.03).rotation.z=n*PI/6
  panel([[0,10.1],[d*4,11.5],[d*4,12.3],[0,11.7]],pearl,6.5)
 }
 panel([[2.9,6.9],[6.45,10],[6.45,11.7],[2.9,10.3]],navy,0,true)
 for(const d of [-1,1])label(g,'G700',d*.1,4.9,10,1.6,.42,d*PI/2,'#e9c67c','#14233f')
 bake(g)
 const wheels=group(g)
 for(const d of [-1,0,1]){
  const x=d*1.6,z=d?1.6:-8,r=d?.42:.3
  rod(wheels,silver,V(x,1.7,z),V(x,r,z),.09)
  for(const s of [-1,1])for(const [m,k,w] of [[rubber,1,.2],[silver,.55,.23]])cyl(wheels,m,x+s*.19,r,z,r*k,w,18).rotation.z=PI/2
 }
 bake(wheels)
 // The shell has real window openings, so the sea and wings show through.
 const cabin=group(g),cream=std(0xf0e4cf,.72,0,{emissive:0xf0dcc0,emissiveIntensity:.3}),leather=std(0xe6d3b3,.55),walnut=std(0x5c3420,.26,.18),carpet=std(0x1c2a49,.95),warm=flat(0xffe2ae)
 box(cabin,carpet,0,1.3,-1.5,2.3,.08,11.6);box(cabin,cream,0,3.38,-1.5,1.7,.06,11.6)
 for(const d of [-1,1]){
  box(cabin,cream,d*1.13,1.76,-1.5,.07,.9,11.6);box(cabin,walnut,d*1.09,2.18,-1.5,.09,.07,11.6)
  box(cabin,cream,d*1.02,3.13,-1.5,.07,.6,11.6).rotation.z=d*.5
  box(cabin,warm,d*.8,3.32,-1.5,.07,.03,11.4);box(cabin,gold,d*1.1,2.9,-1.5,.05,.03,11.6)
  for(let i=0;i<=10;i++)box(cabin,cream,d*1.13,2.55,-7.12+i*1.12,.07,.76,.5,.02)
  for(let i=0;i<4;i++){
   const z=-5.6+i*2.05,face=i%2?1:-1,x=d*.7,seat=group(cabin,x,1.34,z)
   box(seat,walnut,0,.14,0,.5,.28,.5);box(seat,leather,0,.4,0,.62,.24,.62,.08)
   box(seat,leather,0,.86,face*.3,.6,.86,.19,.07).rotation.x=face*.13
   box(seat,cream,0,1.24,face*.31,.36,.2,.15,.05)
   for(const s of [-1,1]){box(seat,leather,s*.34,.6,0,.1,.18,.6,.04);box(seat,gold,s*.34,.7,0,.06,.02,.46)}
  }
  for(const z of [-4.57,-.47]){
   box(cabin,walnut,d*.76,2.02,z,.62,.05,.62,.02);cyl(cabin,gold,d*.8,1.67,z,.04,.68)
   for(const s of [-1,1]){cyl(cabin,gold,d*.62,2.055,z+s*.14,.035,.012);cyl(cabin,gold,d*.62,2.11,z+s*.14,.007,.1);cyl(cabin,warm,d*.62,2.21,z+s*.14,.016,.13,12,.034)}
  }
 }
 box(cabin,walnut,0,2.35,-7.2,2.3,2.2,.1);box(cabin,gold,0,2.2,-7.13,.86,1.8,.02);box(cabin,cream,0,2.2,-7.12,.8,1.74,.03)
 box(cabin,walnut,0,2.35,4.25,2.3,2.2,.1)
 label(cabin,'EMBER  AIR',0,3.2,-7.1,.8,.16,0,'#e9c67c','#3a2115')
 bake(cabin);cabin.visible=false
 const shadow=card(scene,shadowMat,0,.062,0,21,24);shadow.rotation.x=-PI/2
 g.visible=shadow.visible=false
 return {g,wheels,cabin,shadow,flight:true,spec,damage:0,slide:0,fuel:100}
}
function makeAntonov(spec){
 const g=group(scene),skin=std(0xf3f6fa,.34,.28,{side:T.DoubleSide}),blue=std(0x174baf),gold=std(0xffca14)
 const sections=[[-12.6,1.82,.04,.04],[-12.35,1.89,.59,.56],[-11.79,2,.99,.94],[-10.78,2.19,1.26,1.29],[-9.6,2.29,1.36,1.52],[-7,2.33,1.42,1.58],[3.6,2.33,1.42,1.58],[6.2,2.48,1.28,1.43],[9,2.93,.89,.99],[11.4,3.19,.48,.563],[12.4,3.2,.033,.08]]
 const nose=new T.Group()
 for(const [part,rings] of [[nose,sections.slice(0,5)],[g,sections.slice(4)]])
 surface(part,skin,rings.map(([z,y,w,h])=>Array.from({length:41},(_,i)=>[w*cos(i*PI/20),y+h*sin(i*PI/20),z])))
 function panel(points,m,y,fin=false){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)))
  const geo=new T.ExtrudeGeometry(shape,{depth:.135,bevelThickness:.03,bevelSize:.03,bevelSegments:1})
  geo.translate(0,0,-.0675);geo.rotateX(PI/2)
  if(fin)geo.rotateZ(PI/2)
  return mesh(g,geo,m,0,y,0)
 }
 const engines=[]
 for(const d of [-1,1]){
  for(const [m,offset,r] of [[blue,-.15,.103],[gold,.018,.062]]){
   for(const [part,rings] of [[nose,sections.slice(0,5)],[g,sections.slice(4)]]){
    const pts=rings.map(([z,y,w,h])=>V(d*w,y+offset,z))
    mesh(part,new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,r,6,false),m)
   }
  }
  ell(g,skin,d*1.189,1.32,1.39,.572,.614,4.53)
  for(let j=0;j<3;j++)box(nose,black,d*(.183+j*.333),3.065,-11.06+j*j*.163,.308,.294,.194,.051).rotation.y=-d*j*.45
  label(g,'ANTONOV  225',d*1.412,2.83,-6.92,3.95,.498,d*PI/2,'#1247a4','#f2f5fe')
  panel([[d*.538,-4.27],[d*13.1,1.9],[d*13.36,3.56],[d*4.08,1.92],[d*1.03,1.92]],skin,3.35)
  rod(g,rim,V(d*1.17,3.37,-3.93),V(d*13.09,3.37,1.93),.078)
  rod(g,steel,V(d*3.96,3.46,1.33),V(d*13.23,3.46,3.16),.024)
  ell(g,d<0?red:aqua,d*13.32,3.39,3.35,.134,.12,.21)
  panel([[0,8.54],[d*5.04,9.83],[d*5.02,11.91],[0,11.34]],skin,3.38)
  panel([[1.93,10.07],[3.4,8.72],[6.74,10.86],[6.74,12.03],[2.24,11.95]],skin,0,true).position.x=d*4.79
  for(const [m,y] of [[blue,5.84],[gold,6.17]])box(g,m,d*4.79,y,11.23,.223,.318,1.52)
  label(g,'225',d*4.91,4.669,10.83,1.44,.56,d*PI/2,'#1247a4','#f2f5fe')
  for(let j=0;j<3;j++){
   const x=d*(3.51+2.876*j),z=-3.15+1.415*j
   box(g,skin,x,2.83,z+.568,.243,1.04,1.91,.106)
   const engine=group(g,x,2.068,z)
   engines.push(engine.position.clone())
   for(const [m,r,len,t] of [[skin,.658,2.01,0],[blue,.677,.327,-.8],[rim,.68,.129,-.99],[black,.608,.078,-1.066],[steel,.477,.681,1.12],[black,.412,.045,1.465]])
    cyl(engine,m,0,0,t,r,len,28).rotation.x=PI/2
   for(let n=0;n<15;n++)box(engine,rim,.336*cos(n*.419),.336*sin(n*.419),-1.114,.492,.039,.03).rotation.z=n*.419+.19
   ell(engine,silver,0,0,-1.12,.153,.153,.155)
  }
 }
 bake(g)
 const wheels=group(g)
 for(const d of [-1,1])for(let i=-1;i<7;i++){
  const x=d*(i<0?.378:1.336),z=i<0?-8.32:-1.28+i*.812
  rod(wheels,steel,V(x,.345,z),V(x,1.33,z),.074)
  for(const q of [-1,1])for(const m of [rubber,rim])cyl(wheels,m,x+q*.122,.329,z,m===rim?.18:.329,m===rim?.23:.213,14).rotation.z=PI/2
 }
 bake(wheels)
 const shadow=card(scene,shadowMat,0,.064,0,27,26);shadow.rotation.x=-PI/2
 g.visible=shadow.visible=false
 // The nose and ramp move independently of the static airframe.
 const hinge=group(g,0,3.81,-9.6)
 hinge.add(nose);nose.position.set(0,-3.81,9.6)
 bake(nose)
 const ramp=group(g,0,1.26,-9.6)
 box(ramp,steel,0,-.058,-3.16,1.98,.116,6.32)
 for(const d of [-1,1]){
  box(ramp,gold,d*.934,.018,-3.16,.078,.038,6.32)
  for(let j=0;j<23;j++)box(ramp,rim,d*.54,.012,-.14-j*.273,.54,.022,.073)
 }
 bake(ramp)
 const hold=group(g)
 box(hold,steel,0,1.206,-2.3,2.04,.11,14.6)
 box(hold,steel,0,2.3,4.92,2.08,2.24,.14)
 for(const d of [-1,1]){
  box(hold,gold,d*.91,1.27,-2.3,.057,.016,14.58)
  box(hold,lamps,d*.653,3.476,-2.3,.085,.054,14.54)
  for(let j=0;j<15;j++){
   box(hold,rim,d*1.15,2.28,-9.49+j,.076,1.83,.08)
   box(hold,silver,d*.49,1.265,-9.36+j,.636,.014,.09)
  }
 }
 bake(hold)
 const freight=group(g)
 const pallets=[0xe08427,0x267eaa,0xc94e35].map((color,i)=>{
  const pallet=group(freight)
  box(pallet,0x754532,0,.069,0,1.52,.138,2.24)
  box(pallet,color,0,.737,0,1.41,1.21,2.11,.037)
  for(const d of [-1,1]){
   box(pallet,steel,d*.481,.73,0,.07,1.262,2.16)
   box(pallet,steel,0,.73,d*.674,1.45,1.262,.073)
   box(pallet,white,0,.79,d*1.062,.46,.281,.025)
   for(let k=0;k<=i;k++)box(pallet,black,(k-i/2)*.082,.79,d*1.079,.045,.179,.014)
  }
  bake(pallet)
  return pallet
 })
 freight.visible=false;ramp.visible=false
 return {g,wheels,engines,shadow,flight:true,spec,damage:0,slide:0,fuel:100,hinge,ramp,freight,pallets}
}
const freightDrops=[],chuteFabric=std(0xff6222,.6,0,{side:T.DoubleSide})
function stageCargo(a,vehicle=false){
 a.holdView=false;a.transport=vehicle;a.cargo=0;a.transfer=0;a.direction=0
 a.freight.visible=true
 for(const pallet of a.pallets)pallet.visible=!vehicle
 if(vehicle){
  const car=a.previous
  cars.splice(cars.indexOf(car),1)
  seatedHero.removeFromParent()
  a.freight.add(car.g);car.g.visible=true
  car.g.scale.setScalar(.71);car.g.rotation.set(0,PI,0)
  if(car.racer)car.racer.visible=false
  a.loads=[car.g]
 }else a.loads=a.pallets.slice()
 positionCargo(a)
}
function releaseVehicle(a,deliver){
 const car=a.previous
 scene.add(car.g);cars.push(car);car.g.scale.setScalar(1)
 if(deliver)Object.assign(car,{x:a.x,z:a.z-19.5,h:0,bank:0,steer:0})
 sync(car,0)
 a.transport=false
}
function positionCargo(a){
 // Slide the freight up the inclined deck, then retract the ramp before lowering the nose.
 const t=a.transfer
 a.hinge.rotation.x=1.84*(1-T.MathUtils.smoothstep(t,5.52,6.8))
 a.ramp.visible=t<5.55
 const stow=T.MathUtils.smoothstep(t,4.5,5.55)
 a.ramp.scale.z=1-.93*stow
 a.ramp.rotation.x=mix(-.192,.22,stow)
 const fraction=T.MathUtils.smoothstep(t,0,4.5)
 a.loads.forEach((load,i)=>{
  const z=a.transport?mix(-19.5,-3.9,fraction):mix(-17.26,1.4,fraction)-i*3.29
  const slope=clamp((z+15.8)/6.2,0,1)
  load.position.set(0,.061+slope*1.219,z)
  load.rotation.set(slope>0&&slope<1?-.192:0,a.transport?PI:0,0,'XYZ')
 })
}
function transferCargo(a,dt,gas){
 if(a.phase!=='Runway'&&a.phase!=='Parked')return false
 if(gas&&a.phase==='Runway'&&a.transfer<6.8&&!a.direction)a.direction=1
 if(a.direction){
  a.transfer=clamp(a.transfer+a.direction*dt,0,6.8)
  positionCargo(a)
  if(a.transfer===6.8||a.transfer===0){
   a.direction=0
   a.cargo=a.transfer?a.loads.length:0
   notify(a.transfer?'Load secured   •   Hold W to take off':'Unloaded at '+district(a.x,a.z)+'   •   F to exit',2)
  }
  return true
 }
 return a.transfer<6.8
}
function cargoAction(a){
 if(a.direction)return
 if((a.phase==='Runway'||a.phase==='Parked')&&!a.v){
  if(!a.loads.length)return notify('Cargo hold empty')
  a.holdView=false
  a.direction=a.transfer? -1:1
  return
 }
 if(a.transport)return notify('Land with L to unload your vehicle')
 if(!a.cargo||a.phase!=='Flight'||a.alt<40)return notify('Drop cargo in flight above 40 m')
 const drop=group(scene,a.x-10*sin(a.h),a.alt+1,a.z+10*cos(a.h))
 const pallet=a.loads.pop()
 drop.add(pallet);pallet.position.set(0,-.7,0)
 const rig=group(drop)
 for(const d of [-1,1])for(const q of [-1,1])rod(rig,white,V(d*.72,.62,q*1.02),V(d*1.96,5,q*1.96),.033)
 const chute=mesh(rig,new T.SphereGeometry(2.82,24,10,0,PI*2,0,PI/2),chuteFabric,0,5,0)
 chute.scale.y=.61
 bake(rig)
 freightDrops.push({drop,rig,pallet,t:0,floor:skyFloor(drop.position.x,drop.position.z)+.77})
 a.cargo=a.loads.length;notify('Cargo released   •   '+a.cargo+' left',1)
}
function fallCargo(dt){
 for(let i=freightDrops.length-1;i>=0;i--){
  const f=freightDrops[i],p=f.drop.position
  p.y=max(f.floor,p.y-dt*8)
  if(p.y===f.floor&&((f.t+=dt)>5)){
   f.drop.removeFromParent()
   f.pallet.removeFromParent()
   for(const o of f.rig.children)o.geometry.dispose()
   freightDrops.splice(i,1)
  }
 }
}
const jetModels=new Map()
function aircraftModel(index){
 const spec=aircraft[index]
 if(!jetModels.has(index))jetModels.set(index,spec.bomber?makeSpirit(spec):spec.cargo?makeAntonov(spec):spec.luxury?makeGulfstream(spec):makeJet(spec))
 return jetModels.get(index)
}
function nearbyHangar(){
 if(player.flight||!onIsland(player))return
 return hangars.find(b=>player.x>b.x-36&&player.x<b.x+38&&abs(player.z-b.z)<24)
}
function updateHangars(dt){
 for(const b of hangars){
  const near=!player.flight&&player.x>b.x-42&&player.x<b.x+39&&abs(player.z-b.z)<25
  const occupied=b.open>0&&cars.some(c=>!c.flight&&abs(c.x-b.x)<4&&abs(c.z-b.z)<25)
  const next=approach(b.open,near||occupied||b.tow?1:0,dt*.68)
  if(next!==b.open){
   b.open=next;b.gate.down=next>.28
   b.door.children.forEach((slat,i)=>{
    const h=i+.5+next*10.8,t=clamp(h-9.5,0,PI/2)
    slat.position.set(sin(t)*sin(t)+max(0,h-9.5-PI/2),min(h,9.5)+sin(t),0)
    slat.rotation.z=-t
   })
  }
  if(b.tow&&b.open===1){
   b.tow=approach(b.tow,0,dt*.32)
   positionStoredPlane(b)
  }
 }
}
function positionStoredPlane(b){
 const a=aircraftModel(b.i)
 const x=islandX+105-34*T.MathUtils.smoothstep(b.tow,0,1)
 a.g.position.set(x,0,b.z);a.g.rotation.set(0,PI/2,0)
 a.shadow.position.set(x,.061,b.z);a.shadow.rotation.z=-PI/2
 b.hull.x=x;b.wings.x=x+2
}
function setStored(b,stored,tow=false){
 const a=aircraftModel(b.i)
 b.stored=stored;b.tow=tow?1:0
 b.hull.down=b.wings.down=!stored
 a.g.visible=a.shadow.visible=stored
 if(!stored)return
 if(a.plume)a.plume.visible=false
 if(a.spec.cargo){
  a.hinge.rotation.x=0;a.ramp.visible=a.freight.visible=false
 }
 a.wheels.scale.y=1;a.wheels.position.y=0
 positionStoredPlane(b)
}
function storeLandedJet(){
 const a=activeJet
 if(!a.island||a.phase!=='Parked')return notify('Land at Palm Key and wait for a full stop')
 if(a.spec.cargo&&(a.cargo||a.direction||a.transfer))return notify('Press E to finish unloading first')
 const b=hangars[aircraft.indexOf(a.spec)]
 if(cars.some(c=>c.x>b.x-20&&c.x<b.x+38&&abs(c.z-b.z)<23))return notify('Clear the hangar and apron first')
 exitJet()
 if(player!==foot)player.mode='parked'
 player=foot;seatPlayer();avatar.visible=true
 Object.assign(foot,{x:b.x-34,z:b.z+8,h:PI/2-.15,v:0,strafe:0,y:0,vy:0})
 cameraHeading=foot.h;orbit=0;sync(foot,0);follow(0)
 setStored(b,true,true);save()
 notify(a.spec.short+'   •   Parking in H0'+(b.i+1),3)
}
function useHangar(b){
 const spec=aircraft[b.i]
 if(!gear[spec.key])return openHangar(b.i)
 if(b.tow)return notify('Parking in progress')
 if(b.stored)return launchJet(b.i)
 if(player.x>b.x||cars.some(c=>c.x>b.x&&c.x<b.x+38&&abs(c.z-b.z)<23))return notify('Clear the bay and stand outside first')
 setStored(b,true);save()
 notify(spec.short+' stored   •   E to fly')
}
function restoreHangars(keys){
 if(!Array.isArray(keys))return
 for(const b of hangars){
  const key=aircraft[b.i].key
  if(gear[key]&&keys.includes(key))setStored(b,true)
 }
}
let activeJet=null
const airfields=[
 {name:'East Airfield',x:east-46,start:south-50,land:south-80,end:north+170},
 {name:'Palm Key',x:islandX,start:710,land:710,end:-630},
 {name:'Ember Isle',x:emberX,start:710,land:710,end:-630}
]
function launchJet(index=0){
 if(travelBlocked())return
 start()
 if(!gear[aircraft[index].key])return openHangar(index)
 if(hangars[index].stored){setStored(hangars[index],false);save()}
 const a=activeJet=aircraftModel(index),field=fieldAt(player)
 Object.assign(a,{previous:player,originField:field,field,island:field===1,x:airfields[field].x,z:airfields[field].start,holdView:false,v:0,h:0,alt:0,lift:0,bank:0,tilt:0,phase:'Runway',rounds:6,nextDrop:0,cargo:0,route:null,autoClimb:true})
 if(player===foot)avatar.visible=false
 else Object.assign(player,{mode:'parked',v:0,slide:0,turn:0,rolling:false})
 if(a.spec.cargo){
  a.delivery?.removeFromParent()
  a.delivery=null
  for(const p of a.pallets){
   if(p.parent!==a.freight){
    if(p.parent?.name==='delivered'){a.freight.add(p);continue}
    const fresh=p.clone()
    a.pallets[a.pallets.indexOf(p)]=fresh;a.freight.add(fresh)
   }
  }
  stageCargo(a)
 }
 player=a;a.g.visible=true
 cameraHeading=orbit=0
 flyJet(0);follow(0)
 notify(a.spec.cargo?'E Load freight   •   W Load and take off':district(a.x,a.z)+'   •   Hold W to take off',4)
}
function exitJet(){
 const a=activeJet,carried=a.transport
 if(a.transport){
  if(a.phase==='Parked'&&(a.transfer||a.direction))return notify('Unload your vehicle with E before exiting')
  releaseVehicle(a,a.phase==='Parked')
 }else if(a.spec.cargo&&a.phase==='Parked'&&!a.transfer&&!a.direction&&a.loads.length){
  a.delivery=group(scene,a.x,0,a.z)
  a.delivery.name='delivered'
  for(const pallet of a.loads)a.delivery.add(pallet)
 }
 a.g.visible=a.shadow.visible=false
 if(a.phase==='Parked'&&a.field!==a.originField&&!carried){
  a.previous=foot
  Object.assign(foot,{x:a.x+4,z:a.z,h:PI/2,v:0,y:0,vy:0,strafe:0})
  sync(foot,0)
 }
 player=a.previous;activeJet=null;seatPlayer()
 if(player===foot)avatar.visible=true
 else player.mode='player'
 if(fieldAt(sites[destination])!==fieldAt(player))nextStop()
 cameraHeading=player.h;orbit=0;follow(0)
 notify(district(player.x,player.z)+'   •   '+jetShortcut(aircraft.indexOf(a.spec))+' to fly again')
}
function landJet(field=0){
 const a=activeJet
 if(a.phase!=='Flight')return a.phase==='Approach'?undefined:notify('Take off first')
 a.field=field;a.island=field===1;if(!a.cabin)a.holdView=false
 const {x,land:z}=airfields[field]
 // Approach from the south with a straight final segment over the runway.
 a.route=new T.CatmullRomCurve3([V(a.x,a.alt,a.z),V(a.x+sin(a.h)*160,max(a.alt,118),a.z-cos(a.h)*160),
  V(x-300,176,z+120),V(x-107,149,z+295),V(x,103,z+198),V(x,65,z),V(x,0,z-430)])
 a.phase='Approach';a.travel=0;a.length=a.route.getLength()
}
function flyJet(dt){
 const a=activeJet,up=held('Space')-held('ShiftLeft','ShiftRight')
 const gas=held('KeyW','ArrowUp'),brake=held('KeyS','ArrowDown')
 const loading=a.spec.cargo&&transferCargo(a,dt,gas)
 const weight=a.spec.cargo?a.cargo*(a.transport?.32:.14):0
 let turn=0
 if(loading)a.v=0
 else if(a.phase==='Runway'||a.phase==='Rollout'){
  a.v=approach(a.v,a.phase==='Runway'&&gas&&!brake?77:0,dt*(brake?31:a.spec.cargo?10/(1+weight):19))
  a.z-=dt*a.v
  if(a.phase==='Runway'&&a.v>=66){a.phase='Flight';a.lift=14}
  if(!a.v&&a.phase==='Rollout')a.phase='Parked'
  if(a.phase==='Runway'&&a.z<airfields[a.field].end){a.z=airfields[a.field].start;a.v=0}
 }else if(a.phase==='Flight'){
  a.v=approach(a.v,brake?52:gas?a.spec.speed:97,dt*(a.spec.cargo?16/(1+weight):a.spec.key==='starfighter'?41:32))
  turn=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const aheadX=a.x+sin(a.h)*a.v*1.35,aheadZ=a.z-cos(a.h)*a.v*1.35
  if(aheadX<emberX-325||aheadX>east+110||aheadZ<north-110||aheadZ>south+110){
   turn=clamp(angle(atan2(620-a.x,a.z-46)-a.h)*3,-1,1)
  }
  a.h+=dt*turn*(a.spec.bomber?.77:a.spec.cargo?.89:a.spec.key==='starfighter'?1.12:a.spec.key==='su57'?1.51:1.32)
  a.x+=sin(a.h)*a.v*dt;a.z-=cos(a.h)*a.v*dt
  const safe=max(28,skyFloor(a.x,a.z)+8,skyFloor(a.x+sin(a.h)*a.v*.45,a.z-cos(a.h)*a.v*.45)+8)
  if(up)a.autoClimb=false
  const climb=a.autoClimb?clamp((127-a.alt)*.58,0,a.spec.key==='starfighter'?38:27):up*(a.spec.key==='starfighter'?62:49)
  a.lift=approach(a.lift,max(climb,min(59,(safe-a.alt)*4)),dt*86)
  a.alt=clamp(a.alt+dt*a.lift,min(safe,a.alt+59*dt),310)
 }else if(a.phase==='Approach'){
  const t=a.travel/a.length
  a.v=approach(a.v,t<.71?max(148,a.length/28):68,dt*32)
  a.travel=min(a.length,a.travel+dt*a.v)
  const u=a.travel/a.length,p=a.route.getPointAt(u),dir=a.route.getTangentAt(u)
  const delta=angle(atan2(dir.x,-dir.z)-a.h)
  a.h+=clamp(delta,-dt*2.8,dt*2.8);turn=clamp(delta*4,-1,1)
  a.x=p.x;a.z=p.z;a.alt=max(0,p.y);a.lift=dir.y*a.v
  if(u>=1){a.phase='Rollout';a.h=a.lift=0}
 }
 a.bank=mix(a.bank,-turn*((a.spec.cargo||a.spec.bomber)?.47:.93),dt*4)
 a.tilt=mix(a.tilt,clamp(atan2(a.lift,max(1,a.v)),-.4,.46),dt*4)
 a.g.position.set(a.x,a.alt,a.z);a.g.rotation.set(a.tilt,-a.h,a.bank,'YXZ')
 a.wheels.scale.y=approach(a.wheels.scale.y,a.alt<43?1:.02,dt*2)
 a.wheels.position.y=1.54*(1-a.wheels.scale.y)
 if(a.cabin)a.cabin.visible=a.holdView
 if(a.plume){
 a.plume.visible=a.v>3
 a.plume.scale.z=(gas&&a.phase!=='Approach'?1:.29)+sin(clock*44)*.06
 }
 a.shadow.visible=a.alt<40;a.shadow.position.set(a.x,.062,a.z);a.shadow.rotation.z=a.h
}
$('falcon').onclick=()=>launchJet(0)
$('su57').onclick=()=>launchJet(1)
$('an225').onclick=()=>launchJet(2)
$('spirit').onclick=()=>launchJet(3)
$('starfighter').onclick=()=>launchJet(4)
$('gulfstream').onclick=()=>launchJet(5)
// An independent arcade mission keeps the player's place in Port Sol.
let solarPass
const scanPoints=[ [.34,.15,'FIELDS'],[-.2,-.39,'SWEAP'],[-.68,.32,'ISʘIS'],[.49,-.17,'WISPR'] ]
function buildSolarPass(){
 const space=new T.Scene(),lens=new T.OrthographicCamera(-10,10,5,-5,.1,100)
 lens.position.z=21
 const skyMat=new T.ShaderMaterial({
  depthWrite:false,uniforms:{time:{value:0},aspect:{value:1}},
  vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`
 varying vec2 coord;
 uniform float time,aspect;
 float hash(vec2 n){return fract(sin(dot(n,vec2(127.1,311.7)))*43758.54);}
 float noise(vec2 p){
  vec2 b=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(b),hash(b+vec2(1,0)),u.x),mix(hash(b+vec2(0,1)),hash(b+1.),u.x),u.y);
 }
 float plasma(vec2 p){
  float f=0.;float k=.54;
  for(int i=0;i<5;i++){f+=noise(p)*k;p=mat2(1.65,1.21,-1.21,1.65)*p+9.5;k*=.51;}
  return f;
 }
 void main(){
  vec2 p=vec2(coord.x*aspect,coord.y);
  vec2 q=p-vec2(aspect+.56,-.46);
  float r=length(q),a=atan(q.y,-q.x),t=time*.035,d=r-1.16;
  float n=plasma(vec2(26.*a,d*6.-t));
  vec3 c=vec3(.012,.023,.064)+vec3(.06,.041,.1)*noise(p*2.);
  c+=vec3(1.,.32,.056)*(.12+.8*n)*exp(-max(0.,d)*3.3);
  c+=vec3(1.,.49,.095)*exp(-abs(d)*19.)*(.8+n);
  c+=smoothstep(.997,1.,hash(floor(p*320.)))*smoothstep(.1,.7,d);
  if(d<.015){
   float m=plasma(q*9.+t+plasma(q*7.-t)*3.);
   float v=plasma(q*49.+m*5.-t);
   vec3 disc=mix(vec3(.86,.055,.006),vec3(1.3,.83,.14),smoothstep(.17,.86,m*v+.25*v));
   disc+=vec3(.28,.5,.48)*exp(-abs(d)*65.);
   c=mix(c,disc,1.-smoothstep(-.005,.004,d));
  }
  gl_FragColor=vec4(c,1.);
 }`})
 const background=new T.Mesh(new T.PlaneGeometry(2,2),skyMat)
 background.frustumCulled=false;background.renderOrder=-10;space.add(background)
 const key=new T.DirectionalLight(0xffce80,5),fill=new T.DirectionalLight(0xc4e5ff,2.5)
 key.position.set(6,-1,-3);fill.position.set(-3,2,5)
 space.add(key,fill,new T.HemisphereLight(0xffefd6,0x485c90,1.13))
 const craft=group(space),foil=std(0xd99b40,.35,.59),carbon=std(0x343846),cell=std(0x1f4595,.28,.3)
 // Local +X points at the Sun. The instruments sit behind the shield.
 function disc(m,x,r,h){const o=cyl(craft,m,x,0,0,r,h,32);o.rotation.z=PI/2}
 disc(carbon,.71,.977,.153);disc(white,.805,.994,.062)
 disc(foil,-.19,.448,.994);disc(steel,-.724,.416,.082)
 for(let j=0;j<8;j++){
  const angle=j*PI/4,y=cos(angle),z=sin(angle)
  rod(craft,silver,V(.28,y*.31,z*.31),V(.65,y*.769,z*.769),.026)
  if(j%2)rod(craft,rim,V(.555,y*.285,z*.285),V(.743,y*1.675,z*1.675),.017)
  box(craft,foil,-.121,y*.443,z*.443,.622,.13,.224).rotation.x=angle
 }
 for(const d of [-1,1]){
  const wing=group(craft,-.24,d*.43,0)
  wing.rotation.z=d*.26
  box(wing,silver,0,d*.77,0,.612,1.56,.05)
  for(let j=0;j<7;j++)for(let k=-1;k<=1;k++)box(wing,cell,k*.188,d*(.135+j*.214),.038,.17,.195,.022)
  rod(craft,silver,V(-.67,.13*d,0),V(-2.37,0,0),.025)
 }
 rod(craft,silver,V(-.63,0,0),V(-2.88,0,0),.043)
 box(craft,foil,-2.63,0,0,.27,.187,.18)
 box(craft,black,-.329,.04,.494,.576,.32,.147,.041)
 label(craft,'NASA',-.329,.04,.571,.475,.151,0,'#ffffff','#153fa9')
 bake(craft)
 const target=group(space,0,0,-1.9)
 const cyan=flat(0x5af8fc)
 mesh(target,new T.TorusGeometry(1.11,.028,6,80),cyan)
 for(let i=0;i<16;i++){
  const a=i*PI/8
  box(target,cyan,1.24*cos(a),1.24*sin(a),0,i%4?.064:.23,.03,.03).rotation.z=a
 }
 const arc=mesh(target,new T.RingGeometry(1.31,1.405,96),flat(0xffd472))
 arc.rotation.z=PI/2
 const dust=new T.BufferGeometry(),pts=[]
 for(let i=0;i<340;i++)pts.push((i*1.618%1)*36-18,(i*.731%1)*12-6,-3)
 dust.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const wind=new T.Points(dust,new T.PointsMaterial({color:0xffcc85,size:1.6,sizeAttenuation:false,transparent:true,opacity:.63}))
 space.add(wind)
 return {space,lens,craft,target,arc,skyMat,wind}
}
function startProbe(){
 if(travelBlocked())return
 start();show('solar');$('overlay').hidden=true;$('hud').hidden=true;$('mission').hidden=false
 const p=solarPass??=buildSolarPass()
 Object.assign(p,{x:-.4,y:0,t:0,index:0,scan:0})
 solarFrame(0)
}
function solarFrame(dt){
 const p=solarPass,aspect=innerWidth/innerHeight
 p.t+=dt;p.skyMat.uniforms.time.value=p.t;p.skyMat.uniforms.aspect.value=aspect
 p.lens.left=-5*aspect;p.lens.right=5*aspect;p.lens.updateProjectionMatrix()
 const dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),dy=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
 const stride=dt*.78/max(1,hypot(dx,dy))
 p.x=clamp(p.x+dx*stride/aspect,-.8,.8);p.y=clamp(p.y+dy*stride,-.64,.64)
 p.craft.position.set(5*aspect*p.x,5*p.y,0)
 p.craft.rotation.set(.27*sin(p.t*.67),.59,atan2(-.46-p.y,aspect*(1-p.x)+.56),'ZYX')
 p.craft.scale.setScalar(min(.763,.49*aspect))
 const pos=p.wind.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i)-dt*(2+i%9)
  if(x< -18)x+=36
  pos.setX(i,x)
 }
 pos.needsUpdate=true
 const point=scanPoints[p.index]
 if(point){
  const [x,y,name]=point
  p.target.visible=true;p.target.position.set(x*5*aspect,y*5,-1.9)
  p.target.rotation.z=p.t*.24
  const inside=hypot((p.x-x)*aspect,p.y-y)<.225
  p.scan=inside?min(1,p.scan+dt*.88):0
  p.arc.geometry.setDrawRange(0,6*Math.floor(96*p.scan))
  html('sample',name+' &nbsp; / &nbsp; '+(inside?'Scanning '+Math.round(100*p.scan)+'%':'Enter the cyan ring'))
  if(p.scan>=1){
   p.index++;p.scan=0
   if(p.index===scanPoints.length){
    p.target.visible=false;money+=150;save()
    html('sample','Data transmitted &nbsp; · &nbsp; +$150')
   }
  }
 }
 html('scanCount',p.index+' / 4 SAMPLES')
 renderer.render(p.space,p.lens)
}
function exitProbe(){
 $('mission').hidden=true;$('hud').hidden=false
 show('');hud();render()
}
$('parker').onclick=startProbe
function startPagani(){
 if(active)return
 player.mode='parked'
 player=cars.find(c=>c.id===15&&c.mode==='parked')
 player.mode='player';player.fuel=100;seatPlayer()
 start();speedStrip();sync(player,0);follow(.016);lighting();capture()
}
$('pagani').onclick=startPagani
function startFlight(){
 if(active)return
 player.mode='parked'
 player=cars.find(c=>c.id===14&&c.mode==='parked')
 player.mode='player';seatPlayer();cameraHeading=player.h
 start();flightToggle();follow(.016)
}
$('fly').onclick=startFlight

// Sweep the vehicle footprint so fast passes cannot skip a walker. A late
// reaction redirects the walker out of the lane without changing the car.
function clearWalkers(a,x,z){
 if(a.alt>2.2)return
 const dx=a.x-x,dz=a.z-z,c=cos(a.h),s=sin(a.h),travel=hypot(dx,dz)
 if(travel<1e-8)return
 const side=dx*c+dz*s,along=dx*s-dz*c
 const w=a.spec.width+.33,l=a.spec.length+.38
 for(const p of people){
  if(p.inside)continue
  const X=p.x-x,Z=p.z-z
  if(abs(X)>abs(dx)+5||abs(Z)>abs(dz)+5)continue
  const u=X*c+Z*s,v=X*s-Z*c
  if(abs(u)>w+abs(side)||abs(v)>l+abs(along))continue
  const left=(u-w)/(side||1e-10),right=(u+w)/(side||1e-10)
  const rear=(v-l)/(along||1e-10),front=(v+l)/(along||1e-10)
  const enter=max(0,min(left,right),min(rear,front))
  if(enter>1||enter>min(max(left,right),max(rear,front)))continue
  const ex=-dz/travel,ez=dx/travel
  const across=X*ex+Z*ez
  const extent=w*abs(along/travel)+l*abs(side/travel)
  const force=clamp(hypot(a.v,a.slide)/18,0,1)
  // Prefer the nearer shoulder. Try the opposite side and extra space
  // along the curb if a wall, another walker or a parked car blocks it.
  let best=Infinity,landing
  for(const gap of [.34+.83*force,.1,1.9,3.1])for(const sign of [1,-1]){
   const offset=sign*(extent+gap)-across
   for(const step of [.56*force,0,-.8,1.2,-2,2.4]){
    const cost=abs(offset)+abs(step-.56*force)+abs(gap-.34-.83*force)*2
    if(cost>=best)continue
    const X=p.x+offset*ex+step*ez,Z=p.z+offset*ez-step*ex
    if(occupied(X,Z)||obstacles(X,Z).some(b=>!b.down&&pushBox(X,Z,.35,b)))continue
    if(people.some(q=>q!==p&&abs(q.x-X)<.64&&abs(q.z-Z)<.64))continue
    best=cost;landing={x:X,z:Z,sign}
   }
  }
  if(!landing)continue
  const origin=p.jump?.origin||{x:p.x,z:p.z}
  const j=p.jump={a,origin,x:landing.x-origin.x,z:landing.z-origin.z,
   t:0,duration:.22+.16*force,height:.018+.17*force,recoil:landing.sign*(.13+.23*force)}
  // Clear the bodywork now, then carry the remaining momentum into a
  // short balancing step. Keep the mesh and simulation position together.
  const fraction=clamp((extent+.04-landing.sign*across)/max(.01,abs(landing.x*ex+landing.z*ez-p.x*ex-p.z*ez)),0,1)
  const sx=mix(p.x,landing.x,fraction),sz=mix(p.z,landing.z,fraction)
  j.start=occupied(sx,sz)||obstacles(sx,sz).some(b=>!b.down&&pushBox(sx,sz,.33,b))?landing:{x:sx,z:sz}
  p.x=j.start.x;p.z=j.start.z;p.alert=clock+1.7
  p.g.position.set(p.x,.12,p.z)
 }
}
function occupied(x,z){
 for(const a of cars){
  const dx=x-a.x,dz=z-a.z
  if(a.alt>2.2||abs(dx)>5||abs(dz)>5)continue
  const c=cos(a.h),s=sin(a.h)
  if(abs(dx*c+dz*s)<a.spec.width+.33&&abs(dx*s-dz*c)<a.spec.length+.38)return true
 }
 return false
}
function drive(a,dt){
 const x0=a.x,z0=a.z
 if(a.flight){fly(a,dt);clearWalkers(a,x0,z0);return}
 const {power,speed}=a.spec,isPlayer=a===player,drift=isPlayer&&keys.Space
 const grip=a.spec.grip*(isPlayer&&gear.suspension?1.15:1)
 let gas=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),steer=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 let velocity=abs(a.v),braking=gas*a.v<-.25
 if(!isPlayer){gas=0;steer=0}
 const dirt=wheelSurface(a)*(isPlayer&&gear.tires?.5:1),traction=1-.55*dirt
 const lock=.59/(1+velocity*.038)
 a.steer=approach(a.steer,steer*lock,dt*(steer?1.94:3.35)*(isPlayer&&gear.steering?1.3:1))
 const gripLimit=clamp((grip*2.5+5)/max(1,velocity),.51,1.66)*traction
 const yaw=clamp(a.v*Math.tan(a.steer)/(a.spec.length*1.226),-gripLimit,gripLimit)*(drift?1.48:1)
 if(a.spec.bike)a.bank=mix(a.bank||0,clamp(-yaw*a.v*.025,-.66,.66),dt*7)
 a.h+=yaw*dt;spin(a,dt)
 a.slide-=yaw*a.v*dt*(drift?1.05:.65)
 a.slide*=Math.exp(-dt*(drift||clock-a.last<.48?1.75:grip*(1-a.damage*.003)*(1-.71*dirt)))
 const boost=isPlayer&&gear.nitro&&gas>0&&!braking&&a.fuel>0&&a.damage<100&&held('ShiftLeft','ShiftRight')
 if(isPlayer&&gear.nitro&&(!boost||runningEffect('nitroShot')))nitro=min(3,nitro+dt/3)
 let prev=a.v
 transmission(a,dt,gas&&!braking)
 if(braking)a.v=approach(a.v,0,dt*(a.id===22?45+.19*velocity:a.id===15?39+.14*velocity:24)*traction*(isPlayer&&gear.brakes?1.35:1))
 else if(gas&&a.fuel>0&&a.damage<100){
 let vMax=gas<0?13:speed
 let pull=(a.id===12||a.id===15||a.id===20||a.id===22||a.id===23||a.spec.bike||a.spec.formula||a.spec.phantom||a.spec.mclaren720)&&gas>0?power*(1-.24*(velocity/speed)**2)+velocity*velocity*.00076:power*max(0,1-(velocity/vMax)**2)
 if(a.id===22)pull*=gas<0?.14:.33+.67*clamp(velocity/79,0,1)
 if(a.id===15)pull*=gas<0?.31:.42+.58*clamp((velocity-8)/50,0,1)
 // Loose ground limits wheel thrust even on the high-power runway cars.
 if(isPlayer&&gear.turbo&&gas>0)pull*=1.25
 pull=mix(pull,min(pull*.56,a.id===11?8:5.8),dirt)
 if(isPlayer&&gas>0&&runningEffect('nitroShot'))pull*=1.6
 else if(boost&&nitro>0){pull*=1.6;nitro=max(0,nitro-dt)}
 a.v+=gas*pull*(a.shift?.28:1)*dt*(1-.0058*a.damage)
 }
 a.v=approach(a.v,0,dt*(dirt*(1.25+.013*velocity*velocity)+(drift?10*traction:!isPlayer?7:gas?.27:1.9)+abs(a.steer)*velocity*.29+velocity*velocity*.00076))
 if(a.id===12||a.id===15||a.id===20||a.id===22||a.id===23||a.spec.bike||a.spec.formula||a.spec.phantom||a.spec.mclaren720)a.v=min(speed,a.v)
 if(isPlayer&&(a.id===15||a.id===22||a.id===23)&&a.v>=speed&&prev<speed){
  notify(Math.round(speed*3.6).toLocaleString('en-US')+' KM/H   •   Hold S to brake',3)
  tone(1040,.24)
 }
 a.acc=(a.v-prev)/dt
 if(isPlayer)a.fuel=max(0,a.fuel-(velocity*.024+abs(gas)*.09)*dt*(gear.eco?.5:1))
 a.x+=(sin(a.h)*a.v+cos(a.h)*a.slide)*dt;a.z+=(-cos(a.h)*a.v+sin(a.h)*a.slide)*dt
 softEdge(a,dt);clearWalkers(a,x0,z0);contacts(a,x0,z0)
 if(!isPlayer&&abs(a.v)+abs(a.slide)+abs(a.turn)<.04)a.rolling=false
}
let tool=null,swing=0
function swingPick(){
 if(!stock.some(i=>isTool(i)&&gear[i.id]))return notify('Buy a pickaxe at Sol Supply   •   U')
 if(!equipped)return notify('Equip a pickaxe in your inventory   •   Tab')
 if(!swing)swing=.6
}
function demolish(b){
 b.destroyed=b.down=true
 for(const p of b.walls||[])if(!p.down)removePane(p)
 for(const part of b.parts||[]){
  if(part.object){part.object.visible=false;continue}
  // Collapse only these triangles. Neighbouring buildings share this buffer.
  const {buffer,start,count}=part
  buffer.array.fill(0,start*3,(start+count)*3)
  buffer.needsUpdate=true
 }
 for(const e of entrances)if(e.site.block===b)e.doors.visible=false
 for(const h of houses)if(h.block===b)h.hinge.visible=false
 if(b===gate)shutter.visible=false
}
function pickStrike(){
 const dx=sin(foot.h),dz=-cos(foot.h),power=itemById[equipped].power
 let hit,nearest=2.18
 // Intersect the swing with the near face, including long walls and rotated cars.
 function aim(obj,b,name,hp,extra=.14){
  if(obj.destroyed||b.top<foot.y+.22||b.base>foot.y+2.1)return
  const c=b.c??1,s=b.s??0,x=foot.x-b.x,z=foot.z-b.z
  let t=0,end=nearest
  for(const [origin,dir,r] of [[x*c+z*s,dx*c+dz*s,b.w+extra],[z*c-x*s,dz*c-dx*s,b.d+extra]]){
   if(abs(dir)<.00001){if(abs(origin)>r)return;continue}
   const a=(-r-origin)/dir,f=(r-origin)/dir
   t=max(t,min(a,f));end=min(end,max(a,f))
   if(end<t)return
  }
  if(t<nearest){hit={obj,name,hp,x:foot.x+dx*t,z:foot.z+dz*t};nearest=t}
 }
 for(const e of entrances)if(e.doors.visible)aim(e,{x:e.x,z:e.z,w:.12,d:1.4,top:4},'Door',6)
 for(const h of houses)if(h.hinge.visible)aim(h,{x:h.x,z:h.z-.97,w:1.3,d:.15,top:4},'Door',6)
 for(const a of cars)if(!a.broken&&!a.flight&&a.damage<100&&distance(a,foot)<6)aim(a,hull(a),'Vehicle',18)
 for(const b of colliders){
  if((b.down&&b!==gate)||abs(b.x-foot.x)>b.w+3||abs(b.z-foot.z)>b.d+3)continue
  if(b.pole)aim(b,b,b.tree?'Tree':'Street fixture',b.tree?6:8,.48)
  else if(b.walls){
   for(const p of b.walls)if(!p.down&&foot.y<4)aim(p,p,'Glass',6)
   aim(b,b.foundation,'Foundation',30)
  }else if(b===gate||b.parts)aim(b,b,b===gate?'Garage door':'Structure',b===gate?12:18)
 }
 for(const b of looseProps)if(!b.down&&abs(b.x-foot.x)<b.w+3&&abs(b.z-foot.z)<b.d+3)aim(b,b,'Prop',6)
 if(!hit)return notify('Face an object within 2 metres',1)
 const {obj:o,name,hp,x,z}=hit
 noiseHit(.19)
 if(o.spec){
  const {c,s}=hull(o),u=x-o.x,v=z-o.z
  const damage=min(100,o.damage+power*100/hp)
  crush(o,u*c+v*s,v*c-u*s,10+power)
  o.damage=damage>99.99?100:damage
  reportDamage(foot)
  return notify(o.damage===100?'Vehicle wrecked':o.spec.name+'   •   '+Math.ceil(100-o.damage)+'% body',1)
 }
 o.chops=(o.chops||0)+power
 if(o.chops<hp)return notify(name+'   •   '+Math.ceil((hp-o.chops)/power)+' hits left',1)
 if(o.pole){
  knockDown(foot,o,dx,dz,4)
  if(!o.tree)return notify('Street fixture knocked down',1)
  const pay=(gear.timber?25:15)+(runningEffect('wax')?10:0)
  money+=pay;save()
  return notify('Timber   +$'+pay+(heat?'   •   Police alerted':''))
 }
 if(o.alongX!==undefined)return shatter(foot,o,dx*6,dz*6)
 if(o.doors||o.hinge){
  (o.doors||o.hinge).visible=false;o.destroyed=true
 }else demolish(o)
 for(let i=0;i<22;i++)scatter(mesh(scene,chipGeo,i%2?steel:concrete),x,.9,z,rand()*8-4,rand()*8-4,rand()*6,.5+rand())
 shake=max(shake,.24)
 propertyDamage(foot,banks.find(b=>b===o.site||b.block===o));notify(name+' broken'+(heat?'   •   Police alerted':''),1)
}
function updatePick(dt){
 if(!equipped){if(tool)tool.visible=false;return}
 const {arms,elbows}=avatar.userData
 if(!tool||tool.parent!==elbows[1]){
  tool=group(elbows[1],0,-.285,0)
  cyl(tool,bark,0,-.32,0,.028,.99,9)
  cyl(tool,0x332533,0,.04,0,.033,.28,9)
  const head=group(tool,0,-.78,0)
  for(const side of [-1,1])rod(head,steel,V(),V(0,.086,side*.36),.072,7,.009)
  box(head,silver,0,0,0,.13,.14,.17)
 }
 tool.visible=true
 tool.children[2].children[2].material=equipped==='titanium'?aqua:equipped==='steelPick'?yellow:silver
 if(!swing)return
 const t=1-swing/.6
 arms[1].rotation.x=t<.44?2.58*t/.44:2.58*max(0,1-(t-.44)/.56)
 elbows[1].rotation.x=.15
 if(swing>.175&&swing-dt<=.175)pickStrike()
 swing=max(0,swing-dt)
}
function walk(dt){
 let a=foot
 a.vy-=(runningEffect('moon')?8.5:17)*dt;a.y=max(0,a.y+a.vy*dt);if(!a.y)a.vy=0
 a.h+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.52
 const lateral=held('KeyD')-held('KeyA'),forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
 const boost=held('ShiftLeft','ShiftRight')
 const pace=(boost?(gear.shoes?45:34):4.8)*(runningEffect('energy')?1.25:1)/max(1,hypot(lateral,forward))
 const accel=dt*(boost&&(forward||lateral)?64:138)
 a.strafe=approach(a.strafe,lateral*pace,accel)
 a.v=approach(a.v,forward*pace,accel)
 if(tackling()){
  a.h=slideHeading;a.strafe=0;a.v=10*(slideEnd-clock)/.44
 }
 a.x+=(sin(a.h)*a.v+cos(a.h)*a.strafe)*dt;a.z+=(sin(a.h)*a.strafe-cos(a.h)*a.v)*dt
 for(let b of colliders){
  if(b.down)continue
 let h=pushBox(a.x,a.z,.35,b);if(h){a.x+=h[0]*h[2];a.z+=h[1]*h[2]}}
 for(let b of cars)if(a.y<b.spec.height&&distance(a,b)<4)for(let o of bodyPoints(b)){
 let dx=a.x-b.x-sin(b.h)*o,dz=a.z-b.z+cos(b.h)*o,d=hypot(dx,dz)||1
 if(d<b.spec.width+.32){a.x+=dx/d*(b.spec.width+.32-d);a.z+=dz/d*(b.spec.width+.32-d)}
 }
 softEdge(a,dt)
 const paceNow=hypot(a.v,a.strafe)
 animateHuman(a.g,a.phase=(a.phase||0)+dt*min(21,paceNow*2.8)*(a.v<0?-1:1),min(1,paceNow/5))
 if(a.y>0){
  a.g.userData.legs[0].rotation.x=.76;a.g.userData.legs[1].rotation.x=-.34
  a.g.userData.knees[0].rotation.x=-.87;a.g.userData.arms[0].rotation.x=-.8
 }
 if(onPitch(a)&&!swing){
  if(tool)tool.visible=false
  if(a.kickUntil>clock)a.g.userData.legs[1].rotation.x=1.34*sin((a.kickUntil-clock)*PI/.34)
 }else updatePick(dt)
 a.g.userData.head.rotation.x=-pitchLook*.55
 sync(a,dt)
 if(tackling()){
  const k=min(1,(slideEnd-clock)/.14,(clock+.44-slideEnd)/.1)
  const {legs,knees,arms}=a.g.userData
  a.g.rotation.x=.48*k
  a.g.position.y-=.57*k
  legs[0].rotation.x=1.03*k;legs[1].rotation.x=1.48*k
  knees[0].rotation.x=0;knees[1].rotation.x=-1.18*k
  arms[0].rotation.x=-.87*k;arms[1].rotation.x=.64*k
 }
}
function animateHuman(g,t,k){
 const {torso,head,arms,elbows,legs,knees}=g.userData
 let jog=max(0,k-.72)*2.9
 torso.position.y=(.019+.023*jog)*abs(cos(t))*k
 torso.rotation.y=sin(t)*.133*k
 head.rotation.y=sin(clock*1.7+g.id)*.19*(1-k)
 for(let i=0;i<2;i++){
 let phase=t+i*PI
 arms[i].rotation.x=-sin(phase)*.63*k
 elbows[i].rotation.x=.21+.84*jog+.1*k
 legs[i].rotation.x=(.14+.74*sin(phase))*k
 knees[i].rotation.x=-(.12+(.78+.52*jog)*max(0,cos(phase)))*k
 }
}
// Reserve a clear landing spot beside the projected path, including reverse and skids.
function sidestep(p,dt,d){
 const g=p.g
 if(!p.jump){
  if(d>100||clock<p.scan)return false
  p.scan=clock+.05
  let threat,best=.86
  for(const a of cars){
   if(a.flight&&a.alt>2||abs(a.x-p.x)>95||abs(a.z-p.z)>95)continue
   const s=sin(a.h),c=cos(a.h),vx=s*a.v+c*a.slide,vz=-c*a.v+s*a.slide
   const v=hypot(vx,vz)
   if(v<.25)continue
   const dx=p.x-a.x,dz=p.z-a.z,front=(dx*vx+dz*vz)/v,side=(dz*vx-dx*vz)/v
   const reach=(a.spec.length*abs(a.v)+a.spec.width*abs(a.slide))/v
   const time=(front-reach-.65)/v
   const span=(a.spec.width*abs(a.v)+a.spec.length*abs(a.slide))/v
   if(front<0||abs(side)>span+.67||time>best)continue
   threat={a,v,side,span,x:-vz/v,z:vx/v};best=time
  }
  if(!threat)return false
  const {a,v,side,span,x,z}=threat
  let score=-Infinity,chosen
  for(const i of [1,-1])for(const step of [0,1.2,-1.2,2.4,-2.4]){
   const offset=i*(span+1.18)-side
   const X=p.x+x*offset+z*step,Z=p.z+z*offset-x*step
   if(occupied(X,Z)||obstacles(X,Z).some(b=>!b.down&&pushBox(X,Z,.38,b)))continue
   const value=-abs(offset)-abs(step)-(cars.some(b=>b!==a&&!b.flight&&hypot(b.x-X,b.z-Z)<2.7)?9:0)
   if(value>score){
    score=value;chosen={origin:{x:p.x,z:p.z},x:X-p.x,z:Z-p.z,t:0,duration:clamp(best*.83,.08,.4),height:.035+.24*clamp((v-2)/13,0,1),a}
   }
  }
  if(chosen)p.jump=chosen
  if(!p.jump)return false
  p.alert=clock+1.7
 }
 const j=p.jump
 j.t+=dt
 let k=min(1,j.t/j.duration),back=0
 if(j.t>j.duration+.7){
  const blocked=occupied(j.origin.x,j.origin.z)||distance(j.a,j.origin)<j.a.spec.length+.85
  if(!blocked)j.back=(j.back||0)+dt
  back=min(1,(j.back||0)/.62)
 }
 const u=k*(2-k)*(1-back)
 g.visible=d<80
 const start=j.start||j.origin
 const X=j.origin.x+j.x*u+(start.x-j.origin.x)*(1-k)**2
 const Z=j.origin.z+j.z*u+(start.z-j.origin.z)*(1-k)**2
 if(!occupied(X,Z)){p.x=X;p.z=Z}
 else if(back>0){j.back=max(0,j.back-dt);back=0}
 g.position.set(p.x,.12+4*k*(1-k)*j.height,p.z)
 const face=-atan2(j.a.x-g.position.x,g.position.z-j.a.z)
 g.rotation.y+=angle(face-g.rotation.y)*min(1,dt*13)
 const weight=clamp(j.height/.19,.15,1)
 const landing=clamp((j.t-j.duration)/.26,0,1)
 const settle=sin(PI*landing)
 animateHuman(g,j.t*15,back>0?.73:k<1?.45+.55*weight:0)
 // Knees flex briefly as the trailing foot takes the weight.
 g.userData.torso.position.y-=.073*settle*weight
 const {arms,knees,torso}=g.userData
 const startle=max(0,1-max(0,j.t-j.duration)*1.6)
 const recoil=j.recoil||0
 torso.rotation.z=recoil*sin(PI*min(1,k*1.35))*startle
 if(recoil){
  const lead=recoil>0?1:0
  g.userData.legs[lead].rotation.z=recoil*1.5*sin(PI*k)
  g.userData.legs[1-lead].rotation.z=0
 }else for(const leg of g.userData.legs)leg.rotation.z=0
 for(let i=0;i<2;i++){
  arms[i].rotation.z=(i?1:-1)*(.112+(.38+.87*weight)*startle)
  knees[i].rotation.x-=(sin(PI*k)*.62+.49*settle)*weight
 }
 torso.rotation.x=(.2*sin(PI*k)+.16*settle)*weight
 if(back>=1)p.jump=null
 return true
}
let lastThanks=-20
function resident(p,dt,d){
 const {g,house:h}=p
 if(p.inside){
  if(night>.25||clock<p.until){g.visible=false;return}
  p.inside=false;p.step=0
 }
 if(sidestep(p,dt,d))return
 const target=p.route[p.step],dx=target.x-p.x,dz=target.z-p.z,len=hypot(dx,dz)
 if(len<.06){
  if(++p.step===p.route.length){
   p.inside=true;p.until=clock+12+h.x%18;g.visible=false;return
  }
  p.until=clock+1.5
 }
 const speed=clock<p.until||len<.06?0:p.v
 if(speed){
  const x=p.x+dx/len*speed*dt,z=p.z+dz/len*speed*dt
  if(!occupied(x,z)){p.x=x;p.z=z;p.phase+=dt*6}
  g.rotation.y+=angle(-atan2(dx,-dz)-g.rotation.y)*min(1,dt*8)
 }
 g.visible=d<80
 if(!g.visible)return
 g.position.set(p.x,.08,p.z)
 animateHuman(g,p.phase,speed*.45)
 if(player===foot&&d<5){g.rotation.y=-atan2(player.x-p.x,p.z-player.z);g.userData.arms[1].rotation.z=2.3+.31*sin(clock*11)}
 else g.userData.arms[1].rotation.z=.11
}
function populateHomes(){
 for(const [i,h] of houses.entries()){
  if(!i)continue
  const g=human(scene,pick(palette)),side=i%2?-1:1
  const route=[{x:h.x,z:446},{x:h.x+side*11,z:446},{x:h.x,z:446},h]
  h.resident={g,house:h,x:h.x,z:h.z+i%5*3,route,step:0,until:0,v:1.1+i%4*.15,phase:i,alert:0,scan:0}
  people.push(h.resident)
 }
}
function pedestrian(p,dt){
 const {g}=p,x0=p.x,z0=p.z
 let dx=player.x-p.x,dz=player.z-p.z,d=hypot(dx,dz)
 if(p.promenade){
  if(sidestep(p,dt,d))return
  p.z+=p.v*dt
  if(abs(p.z-30)>360){p.z=clamp(p.z,-330,390);p.v*=-1}
  g.visible=d<85
  if(g.visible){
   g.position.set(p.x,.05,p.z);g.rotation.y=p.v>0?PI:0
   animateHuman(g,p.phase+=dt*5,.62)
  }
  return
 }
 if(p.house)return resident(p,dt,d)
 if(sidestep(p,dt,d))return
 if(p.officer){
  g.position.set(p.x,.13,p.z);g.rotation.y=1.19
  g.userData.arms[0].rotation.x=.64;g.userData.elbows[0].rotation.x=1.78
  return
 }
 let near=player!==foot&&!player.flight&&d<15&&(keys.KeyH||abs(player.v)>6&&abs(dx*cos(player.h)+dz*sin(player.h))<2.45)
 if(near)p.alert=clock+1.4
 let rush=p.alert>clock
 if(!p.cross){
 const side=p.v>0?1:-1,z0=gridZ(p.z+side*10),stop=z0-side*9.65
 if(p.z*side>=stop*side&&abs(p.z-stop)<.35&&abs(stop-p.last)>1){
 p.last=stop
 if(rand()<.56){p.cross=true;p.z=stop;p.target=p.x+(p.x<gridX(p.x)?1:-1)*23.6;p.wait=true}
 }
 }
 let vx=0,vz=p.v
 if(p.cross){
 if(player!==foot&&!player.flight&&d<16&&abs(player.v)<.65&&clock-lastThanks>8&&!heat&&!race){
  const ahead=-dx*sin(player.h)+dz*cos(player.h)
  if(ahead>3&&ahead<11&&abs(dx*cos(player.h)+dz*sin(player.h))<5){
   lastThanks=clock;p.wave=clock+1.55;money+=10;save();notify('Thanks for stopping!   +$10',2);tone(760,.19)
  }
 }
 if(p.wait&&clock%18>11.3&&clock%18<12.45){
 let lane=gridX(p.x)
 if(!cars.some(c=>abs(c.x-lane)<9&&abs(c.z-p.z)<16&&abs(c.v)>3))p.wait=false
 }
 vz=0;vx=p.wait?0:Math.sign(p.target-p.x)*(rush?5.4:4.5)
 if(abs(p.target-p.x)<.12){p.x=p.target;p.cross=false;p.v*=-1}
 }else if(rush&&d<6)vx=clamp(-dx*2,-3,3)
 p.x+=vx*dt;p.z+=vz*dt*(rush?1.65:1)
 if(!p.cross)p.x=gridX(p.x)+Math.sign(p.x-gridX(p.x))*clamp(abs(p.x-gridX(p.x)),10.8,13.4)
 if(p.z<Z+2||p.z>Z+MAX-2){p.z=clamp(p.z,Z+2,Z+MAX-2);p.v*=-1}
 if(d<65&&occupied(p.x,p.z)){p.x=x0;p.z=z0}
 g.visible=d<58
 if(!g.visible)return
 let speed=hypot(vx,vz)
 p.phase+=dt*min(12,speed*4.4)*(rush?1.35:1)
 let target=p.wait&&p.cross?atan2(p.target-p.x,0):atan2(vx,-vz)
 g.rotation.y+=angle(-target-g.rotation.y)*min(1,dt*9)
 g.position.set(p.x,p.cross&&!p.wait?.01:.113,p.z)
 animateHuman(g,p.phase,min(1,speed*(rush?.78:.39)))
 const wave=clock<p.wave
 g.userData.arms[1].rotation.z=wave?2.42+.31*sin(clock*15):.112
 if(wave||rush)g.userData.head.rotation.y=clamp(angle(-atan2(dx,-dz)-g.rotation.y),-1,1)
}
function closestCar(){let best=null,d=3.65;for(let c of cars)if(distance(c,foot)<d){best=c;d=distance(c,foot)}return best}
function switchCar(){
 if(player===foot){
 swing=0
 let c=closestCar()
 if(!c)return notify('Move closer to a car')
 if(c.damage>=100)return notify('This car is wrecked')
 let alert=onDuty(c)?3:c.mode==='traffic'?1:0
 releaseMouse();orbit=0;cameraHeading=c.h;player=c;seatPlayer();c.indicate=0;c.mode='player';if(alert)pursue(alert,alert===3?'Police car theft':'Vehicle theft');avatar.visible=false;notify(c.spec.name)
 }else{
 if(abs(player.v)>5)return notify('Brake before getting out')
 let c=player
 for(let sign of [-1,1]){
 let x=c.x+sign*cos(c.h)*(c.spec.width+.71),z=c.z+sign*sin(c.h)*(c.spec.width+.71)
 if(obstacles(x,z).some(b=>!b.down&&pushBox(x,z,.37,b)))continue
 Object.assign(foot,{x,z,h:c.h,v:0,strafe:0,y:0,vy:0});player=foot;seatPlayer();cameraHeading=c.h;orbit=0;pitchLook=.16;lockMouse();avatar.visible=true;c.mode='parked';c.rolling=true;sync(foot,0);return
 }
 notify('No room here')
 }}
// Traffic uses junction waypoints. Patrol cars switch to direct steering in sight.
const gridX=x=>clamp(Math.round(x/pitch)*pitch,west,east),gridZ=z=>clamp(Math.round(z/pitch)*pitch,north,south)
const keyGridX=x=>islandX+clamp(Math.round((x-islandX+126)/68),-1,1)*68-126
const keyGridZ=z=>clamp(Math.round((z-30)/90),-4,4)*90+30
function nextNode(a,cop){
 if(onIsland(a)){
  const x=keyGridX(a.x),z=keyGridZ(a.z)
  let best=Infinity
  for(const h of [0,PI/2,PI,-PI/2]){
   const X=x+Math.round(sin(h))*68,Y=z-Math.round(cos(h))*90
   if(X<islandX-194||X>islandX-58||Y< -330||Y>390)continue
   const score=abs(angle(h-a.h))+1.8*(.5+.5*sin(X*13+Y+clock))
   if(score<best){best=score;a.dest={x:X+cos(h)*2.12,z:Y+sin(h)*2.12}}
  }
  return
 }
 let x=gridX(a.x),z=gridZ(a.z),best=Infinity
 for(let h of [0,PI/2,PI,-PI/2]){
 let X=x+Math.round(sin(h))*pitch,Y=z-Math.round(cos(h))*pitch
 if(X<west||X>east||Y<north||Y>south)continue
 if(!cop&&X===east&&x!==east)continue
 let score=cop?hypot(X-lastSight.x,Y-lastSight.z):rand()*3+abs(angle(a.h-h))*.76
 if(score<best){best=score;a.indicate=abs(angle(h-a.h))>.75?Math.sign(angle(h-a.h)):0;a.dest={x:X+cos(h)*2.12,z:Y+sin(h)*2.12}}
 }}
function blocked(a,b){
 let dx=b.x-a.x,dz=b.z-a.z
 for(let o of colliders){
  if(o.down)continue
 if(o.w<2||o.d<2)continue
 if(o.x+o.w<min(a.x,b.x)||o.x-o.w>max(a.x,b.x)||o.z+o.d<min(a.z,b.z)||o.z-o.d>max(a.z,b.z))continue
 for(let wall of o.walls||[o]){
 if(wall.down)continue
 let x1=(wall.x-wall.w-a.x)/(dx||.0001),x2=(wall.x+wall.w-a.x)/(dx||.0001),z1=(wall.z-wall.d-a.z)/(dz||.0001),z2=(wall.z+wall.d-a.z)/(dz||.0001)
 if(max(0,min(x1,x2),min(z1,z2))<min(1,max(x1,x2),max(z1,z2)))return true}
 }
 return false
}
// Keep a following gap, wait for the exit to clear and use the second
// same-direction lane to pass a stationary obstruction.
function trafficFlow(a,dt,goal,aim){
 const c=cos(a.h),s=sin(a.h),vertical=abs(c)>.71
 const gx=onIsland(a)?keyGridX(a.x):gridX(a.x),gz=onIsland(a)?keyGridZ(a.z):gridZ(a.z)
 const stop=vertical?(a.z-gz)*Math.sign(c):(gx-a.x)*Math.sign(s)
 const redLight=!onIsland(a)&&(clock%18>11)===vertical
 let waiting=false,lead=null,nearest=Infinity,rearClear=true
 if(redLight&&stop>10.25&&stop<30){
  goal=min(goal,max(0,(stop-14)*1.5));waiting=true
 }
 for(let p of people)if(p.cross&&!p.wait&&!p.jump){
  let dx=p.x-a.x,dz=p.z-a.z,ahead=dx*s-dz*c
  if(ahead>0&&ahead<19&&abs(dx*c+dz*s)<4){
   goal=min(goal,max(0,(ahead-4)*1.2));waiting=true
  }
 }
 for(let b of cars){
  if(b.flight||b===a||abs(b.x-a.x)>34||abs(b.z-a.z)>34)continue
  let dx=b.x-a.x,dz=b.z-a.z,along=dx*s-dz*c,side=dx*c+dz*s
  if(along<0&&along>-8&&abs(side)<2.6)rearClear=false
  if(along<=0||along>=nearest||along>30)continue
  const across=abs(sin(b.h-a.h))
  if(abs(side)>a.spec.width+b.spec.width+.18+across*.95)continue
  if(across>.72&&along>10&&abs(b.v)>2)continue
  nearest=along;lead=b
 }
 // If the exit stays blocked across a green, look for a clear bypass.
 const blockedExit=lead&&stop>11&&stop<23&&nearest>stop&&abs(lead.v)<1&&nearest-stop<15
 a.exitWait=blockedExit&&!redLight?(a.exitWait||0)+dt:0
 if(lead){
  const gap=a.spec.length+lead.spec.length+1.65
  const pace=max(0,lead.v*cos(lead.h-a.h))
  goal=min(goal,max(0,(nearest-gap)*1.25+pace*.66))
  if(blockedExit&&a.exitWait<2.5){
   goal=min(goal,max(0,(stop-14)*1.3));waiting=true
  }
  if(lead.waiting&&lead.mode!=='parked'&&lead!==player&&nearest<14&&stop>10)waiting=true
 }
 a.waiting=waiting
 a.delay=!waiting&&lead&&nearest<13&&abs(lead.v)<.8&&a.v<3?(a.delay||0)+dt:0
 if(!a.pass&&a.delay>1.65&&abs(aim)<.38){
  const lane=vertical?(a.x-gx)*Math.sign(c):(a.z-gz)*Math.sign(s)
  const sign=lane>3.8?-1:1
  const target=sign>0?5.55:2.05
  const tx=vertical?gx+target*Math.sign(c):a.x,tz=vertical?a.z:gz+target*Math.sign(s)
  const free=!cars.some(b=>{
   if(a===b||b.flight)return false
   const dx=b.x-tx,dz=b.z-tz
   return abs(dx*c+dz*s)<2.35&&dx*s-dz*c<17&&dx*s-dz*c> -10
  })
  if(free){
   a.pass={x:tx+s*(nearest+7),z:tz-c*(nearest+7),s,c,sign,until:clock+6}
   a.delay=0
  }
 }
 if(a.pass){
  const m=a.pass,dx=m.x-a.x,dz=m.z-a.z
  if(dx*m.s-dz*m.c<1||clock>m.until){a.pass=null;a.indicate=0}
  else{
   const lateral=dx*m.c+dz*m.s
   aim=angle(atan2(m.s,m.c)+atan2(lateral,4.4)-a.h)
   a.indicate=m.sign
   if(!waiting&&rearClear&&nearest<5.7&&abs(lateral)>2.5&&a.v<.5)a.reverse=.65
   if(!waiting&&nearest>5.6)goal=min(6,max(3.3,goal))
  }
 }
 if(!rearClear)a.reverse=0
 return {goal,aim,rearClear}
}
function ai(a,dt){
 const x0=a.x,z0=a.z
 let cop=a.mode==='cop',dist=distance(a,player)
 if(!a.dest||distance(a,a.dest)<(cop?6.5:4.3))nextNode(a,cop)
 if(!cop&&!a.pass){
  // Rejoin the lane locally after a turn instead of cutting across an entire block.
  const dx=a.dest.x-a.x,dz=a.dest.z-a.z
  if(abs(dx)>18&&abs(dz)<12) a.guide={x:a.x+Math.sign(dx)*10,z:a.dest.z}
  else if(abs(dz)>18&&abs(dx)<12) a.guide={x:a.dest.x,z:a.z+Math.sign(dz)*10}
  else a.guide=null
 }
 let direct=cop&&dist<103&&!blocked(a,player)
 let dest=direct?player:cop&&distance(a,lastSight)<80&&!blocked(a,lastSight)?lastSight:(!cop&&a.guide)||a.dest
 // Don't aim at the nose of an oncoming vehicle. Pass in the other
 // lane, then turn behind it. Ease off as the target stops.
 let closingHeadOn=direct&&player.v>4&&cos(a.h-player.h)<-.46&&((player.x-a.x)*sin(a.h)-(player.z-a.z)*cos(a.h)>-1)
 if(closingHeadOn){
  const lane=(player.x-a.x)*cos(a.h)+(player.z-a.z)*sin(a.h)
  const offset=clamp(4.7+lane,0,4.7)
  dest={x:a.x+sin(a.h)*11+cos(a.h)*offset,z:a.z-cos(a.h)*11+sin(a.h)*offset}
 }
 let aim=angle(atan2(dest.x-a.x,a.z-dest.z)-a.h)
 if(direct&&!closingHeadOn&&abs(aim)>2.35&&a.x<1&&cos(a.h)<0)aim=-abs(aim)
 if(abs(aim)<.19)a.indicate=0
 if(!cop&&a.dest){
  const dx=abs(a.x-(onIsland(a)?keyGridX(a.x):gridX(a.x))),dz=abs(a.z-(onIsland(a)?keyGridZ(a.z):gridZ(a.z)))
  if(min(dx,dz)>8&&!a.rejoin){a.dest=null;a.reverse=1.05;a.rejoin=true}
  if(min(dx,dz)<6)a.rejoin=false
 }
 let goal=(cop?clamp(5+dist*.58+(direct?abs(player.v)*.72:6),6,42):a.cruise)/(1+abs(aim)*2.8)
 if(direct&&!closingHeadOn&&dist<26&&abs(aim)<1.4){
  let gap=player===foot?3.65:5.4
  let movingAway=clamp(((player.x-a.x)*sin(player.h)-(player.z-a.z)*cos(player.h))/max(dist,.1),0,1)
  goal=min(goal,max(0,player.v*movingAway+(dist-gap)*1.34))
 }
 let rearClear=true
 if(!cop)({goal,aim,rearClear}=trafficFlow(a,dt,goal,aim))
 if(a.damage>=100){a.mode='parked';a.rolling=true;return}
 a.stuck=abs(a.v)<.65&&(cop?goal>1:!a.waiting)?a.stuck+dt:0
 if(a.stuck>4.8||cop&&a.stuck>2.7){
  if(rearClear)a.reverse=1.15
  a.dest=null;a.stuck=0;a.pass=null
 }
 if(a.reverse>0){a.reverse-=dt;goal=-5}
 let oldV=a.v
 const dirt=wheelSurface(a)
 goal*=1-.53*dirt
 a.v=approach(a.v,goal,dt*(goal<a.v?(direct?25:16):cop?12:5)*(1-.5*dirt))
 a.acc=(a.v-oldV)/dt;transmission(a,dt,a.acc>1)
 a.steer=clamp(aim,-.44,.44)
 a.h+=clamp(aim*3,-1.68,1.68)*min(1,abs(a.v)*.4)*dt*(1-.5*dirt);spin(a,dt)
 a.slide*=Math.exp(-dt*(6-4*dirt))
 a.x+=dt*(a.v*sin(a.h)+a.slide*cos(a.h));a.z+=dt*(-a.v*cos(a.h)+a.slide*sin(a.h))
 softEdge(a,dt)
 if(dist<105||cop){clearWalkers(a,x0,z0);contacts(a,x0,z0)}
}
function populate(){
 for(let i=0;i<23;i++){
  const z=north+46+i*92
  const a=car([11,12,13,14,2,1,16,17,18,19,20,21][i%12],palette[i%8],i%3===0?west+2.2:i%3===1?MAX+pitch+2.2:12*pitch+2.2,z,0,'traffic')
  a.dest={x:a.x,z:z-46};a.v=10
 }
 car(9,0xe10c17,-7.8,20,PI)
 car(10,0x1665bd,7.8,34,0)
 car(12,0x39ccdd,7.8,21,0)
 car(13,0x1a3a89,7.8,27.5,0)
 car(14,0xda0f23,7.8,40.5,0)
 car(15,0xffc000,-7.8,26,PI)
 car(11,0xbdbbb2,-7.8,32,PI)
 for(let j=0;j<43;j++){
 let x=pick([0,0,1,1,2,3,4,5,8,9,10,11,6])*pitch,z=Z+Math.floor(rand()*N)*pitch+pick([21,47,67]),h=pick([0,PI])
 x+=cos(h)*7.96
 if(hypot(x-7.64,z-12.8)>7&&cars.every(a=>hypot(a.x-x,a.z-z)>7)&&sites.every(a=>hypot(a.x-x,a.z-z)>9))car(pick([0,1,1,2,3,4,5]),pick(palette),x,z,h)
 }
 for(let j=0;j<69;j++){
 let x=(j<39?j%6:j%3)*pitch,z=Z+(j%7)*pitch,h=(j%4)*PI/2
 if(!x&&sin(h)<-.5)h=PI/2
 if(z===Z&&cos(h)>.5)h=PI
 let X=x+2.1*cos(h)+sin(h)*22,Y=z+2.1*sin(h)-cos(h)*22
 if(cars.every(a=>hypot(a.x-X,a.z-Y)>12)&&!(abs(X)<9&&abs(Y-23)<26)){
 let a=car([0,1,2,3,4,10,11,1,2,9,0,11,8][j%13],pick(palette),X,Y,h,'traffic')
 a.dest={x:x+Math.round(sin(h))*pitch+cos(h)*2.12,z:z-Math.round(cos(h))*pitch+sin(h)*2.12};a.v=8}
 }
 for(let i=0;i<104;i++){
 let x=i%3===0?-11.14:Math.floor(rand()*5)*pitch+12.36,z=Z+rand()*MAX
 const g=human(scene,pick(palette));g.scale.setScalar(.91+rand()*.17);people.push({x,z,g,last:-1000,phase:rand()*6,alert:0,v:(rand()>.5?-1:1)*(1+rand())})
 }
 // One limousine waits downtown and another meets arrivals on Ember Isle.
 const previous=seed
 let z=41
 while(cars.some(c=>hypot(c.x+7.8,c.z-z)<7.4))z+=2
 car(28,0x14161d,-7.8,z,PI);car(28,0xfff6e4,emberX+42,160,0)
 seed=previous
}
let gear={},gearIndex=0,equipped=null,bag={}
const effects={}
const runningEffect=id=>effects[id]>clock
let money=250,owned={},best=0,heat=0,loot=0,hidden=0,caught=0,mode='',race=null,vault=null,destination=0,shopIndex=0,tint=0,noticeUntil=0,lastSkid=0
let savedHangars
try{let save=JSON.parse(localStorage.getItem('port-sol-1'));if(save){money=save.money;owned=save.owned;best=save.best||0;gear=save.gear||{};savedHangars=save.hangars;bag=save.bag||{};equipped=save.equipped===undefined?(gear.steelPick?'steelPick':gear.pick?'pick':null):save.equipped}}catch{}
function updateJetButtons(){
 for(const jet of aircraft)$(jet.key).textContent=gear[jet.key]?'Fly '+jet.short+' ✈':jet.short+' · $'+jet.price
}
updateJetButtons()
function save(){try{localStorage.setItem('port-sol-1',JSON.stringify({money,owned,best,gear,equipped,bag,hangars:hangars.filter(b=>b.stored).map(b=>aircraft[b.i].key)}))}catch{}}
addEventListener('pagehide',save)
// Two crank revolutions per cycle. Uneven pulse amplitudes retain the
// distinctive low orders under the main firing frequency.
const cylinders=[3,4,6,4,8,10,0,8,10,8,8,8,8,8,0,12,8,4,4,6,16,4,0,0,4,6,12,8,12],limitsRPM=[6200,6800,5600,7350,7600,8650,16000,6600,8500,9000,7500,5900,8400,7200,16000,9100,5900,6200,6500,6600,6800,6700,10500,30000,14500,15000,5900,8500,5900]
const ratios=[.235,.364,.505,.663,.833,1.04]
function transmission(a,dt,load){
 let v=abs(a.v),u=v/a.spec.speed,gear=a.gear||1,limit=limitsRPM[a.id]
 a.shift=max(0,(a.shift||0)-dt)
 let electric=!cylinders[a.id]
 if(!electric&&!a.shift){
 if(gear<6&&u>ratios[gear-1]*(load?.945:.79))gear++
 else if(gear>1&&u<ratios[gear-2]*(load?.72:.54))gear--
 if(a.gear&&gear!==a.gear){a.shift=.145;if(a===player&&gear>a.gear)thump()}
 }
 a.gear=gear
 a.load=mix(a.load||0,+load,min(1,dt*10))
 let rpm=electric?limit*u:max(800+sin(clock*12)*24+sin(clock*4)*32+a.load*min(1400,limit*.21),limit*u/ratios[gear-1])
 a.rpm=mix(a.rpm||850,min(limit,rpm),min(1,dt*(a.shift?19:11)))
}
let audio,fader,muted=false,mixBus,low,high,intake,road,squeal,wind,wail,city,horns,voices=[],waves={}
function smooth(param,value,t=.047){param.setTargetAtTime(value,audio.currentTime,t)}
function firing(n,bright){
 const key=n+'-'+bright
 if(waves[key])return waves[key]
 let re=new Float32Array(121),im=new Float32Array(121)
 for(let i=1;i<121;i++)for(let j=0;j<n;j++){
 let phase=2*PI*i*(j+(n===8?[0,.04,-.08,.03,0,-.04,.08,-.03][j]:.023*sin(j*3)))/n
 let amp=(1+.28*cos(j*3.5)+.16*sin(j*2))*Math.exp(-i/(n*(bright?6:1.85)))*(bright?i/n:1)
 re[i]+=cos(phase)*amp;im[i]+=sin(phase)*amp
 }
 return waves[key]=audio.createPeriodicWave(re,im)
}
function initAudio(){
 try{
 audio=new AudioContext();audio.resume()
 const limiter=audio.createDynamicsCompressor()
 limiter.threshold.value=-14;limiter.ratio.value=5;limiter.attack.value=.005
 limiter.connect(audio.destination)
 mixBus=audio.createGain();mixBus.connect(limiter)
 fader=audio.createGain();fader.connect(mixBus)
 let buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function voice(type,hz,Q=.7){
  let src=type==='noise'?audio.createBufferSource():audio.createOscillator()
  if(type==='noise'){src.buffer=buf;src.loop=true}else src.type=type
  let filter=audio.createBiquadFilter();filter.type=type==='noise'?'bandpass':'lowpass';filter.frequency.value=hz;filter.Q.value=Q
  let gain=audio.createGain(),pan=audio.createStereoPanner();gain.gain.value=0
  src.connect(filter).connect(pan).connect(gain).connect(fader)
  if(type==='noise')src.start(0,Math.random()*2);else src.start()
  return {src,filter,set(vol,f,cut,p=0){
    smooth(gain.gain,vol);if(f)smooth(src.frequency,f,.027);if(cut)smooth(filter.frequency,cut);smooth(pan.pan,p)
  }}
 }
 low=voice('sine',500);high=voice('sine',1500);intake=voice('noise',330,2.5)
 wind=voice('noise',1500);road=voice('noise',220);squeal=voice('noise',1040,32)
 city=voice('noise',330);wail=voice('triangle',2100)
 horns=[voice('sawtooth',1100),voice('sawtooth',1270)]
 for(let i=0;i<6;i++){
  let motor=voice('sine',550);motor.src.setPeriodicWave(firing(i%2?4:6,false))
  voices.push({motor,hiss:voice('noise',750),car:null})
 }
 initRadio(buf)
 }catch(e){console.warn('Audio unavailable',e);fader=null}
}
// Car radio. Each station is a short score played live by a step sequencer.
// Drum rows hold one bar of sixteenths. Bass digits are 0 root, 1 octave,
// 5 fifth. Lead digits index the station's pentatonic scale.
const stations=[
 {name:'Sol FM',style:'Synthwave',bpm:102,swing:0,level:1,
  chords:[[33,57,60,64],[29,57,60,65],[36,55,60,64],[31,55,59,62]],pad:'sawtooth',padCut:950,
  kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...xx',
  bass:'0.0.1.0.0.0.1.1.',bassCut:620,arp:true,lead:'square',scale:[69,72,74,76,79,81,84,86,88],
  tunes:['5..4..5.6.......6..5..4.5.......3..4..6.4.......7..6..4.2.......','8..7..6.5...6.7.6.....5...4.5...8..7..6.4...6.7.7.........4.6.7.']},
 {name:'Palm Lounge',style:'Island chill',bpm:86,swing:.3,level:1.15,
  chords:[[38,53,57,60,64],[43,53,57,59,64],[36,52,55,59,62],[33,55,60,64,67]],stab:'x.....x...x.....',
  kick:'x......x..x.....',snare:'....x.......x..x',hat:'x.x.x.x.x.x.x.x.',soft:true,
  bass:'0.....5.1...5...',bassCut:480,lead:'triangle',scale:[72,74,76,79,81,84,86,88,91],
  tunes:['..4...3.1.........2..3..4.......3...2.......1.2.4.......2.......','6..5..4.......3.4...3...2.......7..6..3.....2...5.......4...3...']},
 {name:'Redline',style:'Drum and bass',bpm:172,swing:0,level:.95,
  chords:[[40,59,64,67],[40,59,64,67],[36,60,64,67],[36,60,64,67],[31,59,62,67],[31,59,62,67],[38,57,62,66],[38,57,62,66]],pad:'sawtooth',padCut:700,
  kick:'x.........x.....',snare:'....x..x.x..x...',hat:'x.x.x.x.x.x.x.xx',
  bass:'0..0..1...0.5.0.',bassCut:900,lead:'sawtooth',scale:[64,67,69,71,74,76,79,81,83],
  tunes:['5.....3.....2...1.......0.......4.....3.....1...2...............4.....3.....1...3...............2.....4.....5...4.......2.......','5..5..6..5..3...5.......3.......5..5..6..5..4...3...............6..6..5..4..3...4...............4..4..5..4..2...4...5...7.......']}
]
let station=0,radio
try{const saved=Number(localStorage.getItem('port-sol-radio'));if(saved>=0&&saved<=stations.length&&saved%1===0)station=saved}catch{}
const stationName=()=>stations[station]?.name||'Radio off'
const noteHz=midi=>440*2**((midi-69)/12)
function initRadio(noise){
 const tone=audio.createBiquadFilter(),volume=audio.createGain()
 tone.type='lowpass';tone.frequency.value=16000;volume.gain.value=0
 tone.connect(volume).connect(fader)
 radio={noise,tone,volume,bus:null}
 tune()
}
// Every station gets its own bus, so ringing notes stop when you switch.
function tune(){
 const old=radio.bus
 if(old){smooth(old.gain,0,.02);setTimeout(()=>old.disconnect(),250)}
 radio.bus=null
 const s=stations[station]
 if(!s)return
 const bus=radio.bus=audio.createGain(),send=radio.send=audio.createGain(),delay=audio.createDelay(1),repeat=audio.createGain()
 bus.gain.value=s.level;send.gain.value=.36;repeat.gain.value=.38
 delay.delayTime.value=45/s.bpm
 bus.connect(radio.tone);send.connect(delay).connect(bus);delay.connect(repeat).connect(delay)
 // Open on the last four bars of the intro so the melody arrives quickly.
 radio.step=64;radio.next=audio.currentTime+.12
}
function changeStation(){
 station=(station+1)%(stations.length+1)
 try{localStorage.setItem('port-sol-radio',station)}catch{}
 const s=stations[station]
 notify(s?'♪ '+s.name+'   •   '+s.style:'Radio off')
 if(!fader)return
 tune()
 if(!muted)radioNoise(audio.currentTime,.09,.05,2600,radio.tone)
}
function radioNote(type,midi,t,dur,vol,cut,echo){
 const o=audio.createOscillator(),f=audio.createBiquadFilter()
 o.type=type;o.frequency.value=noteHz(midi)
 f.type='lowpass';f.frequency.setValueAtTime(cut*1.8,t);f.frequency.exponentialRampToValueAtTime(cut*.6,t+dur)
 o.connect(f)
 const g=audio.createGain()
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008)
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 f.connect(g).connect(radio.bus);if(echo)g.connect(radio.send)
 o.start(t);o.stop(t+dur+.02)
}
function radioPad(type,midi,t,dur,vol,cut){
 const f=audio.createBiquadFilter(),g=audio.createGain()
 f.type='lowpass';f.frequency.value=cut
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.09)
 g.gain.setValueAtTime(vol,t+dur*.8);g.gain.linearRampToValueAtTime(.0001,t+dur*1.06)
 f.connect(g).connect(radio.bus)
 for(const cents of [-8,8]){
  const o=audio.createOscillator();o.type=type;o.frequency.value=noteHz(midi+cents/100)
  o.connect(f);o.start(t);o.stop(t+dur*1.06+.02)
 }
}
function radioNoise(t,dur,vol,hz,out=radio.bus){
 const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain()
 n.buffer=radio.noise;f.type=hz>4000?'highpass':'bandpass';f.frequency.value=hz;f.Q.value=.6
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 n.connect(f).connect(g).connect(out);n.start(t,Math.random()*2);n.stop(t+dur+.02)
}
function radioKick(t,vol){
 const o=audio.createOscillator(),g=audio.createGain()
 o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(46,t+.11)
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.24)
 o.connect(g).connect(radio.bus);o.start(t);o.stop(t+.26)
}
// Eight bar sections: groove, first tune, second tune, then a breakdown.
function radioStep(s,step,t){
 const i=step%16,bar=Math.floor(step/16),part=(bar>>3)%4,six=15/s.bpm,rest=part===3&&bar%8<6
 const [root,...chord]=s.chords[bar%s.chords.length],soft=s.soft?.6:1
 if(s.kick[i]==='x'&&!rest)radioKick(t,.34*soft)
 if(s.snare[i]==='x'&&!rest){
  const ghost=i%8===4?1:.4
  radioNoise(t,s.soft?.07:.17,.2*ghost*soft,s.soft?2900:1900)
  if(!s.soft)radioNote('triangle',55,t,.09,.12*ghost,900)
 }
 if(s.hat[i]==='x')radioNoise(t,.045,(i%4?.045:.07)*soft,7600)
 const low=s.bass[i]
 if(low!=='.'&&!(rest&&i))radioNote(s.soft?'triangle':'sawtooth',root+(low==='1'?12:low==='5'?7:0),t,rest?six*14:six*(s.soft?4:1.9),s.soft?.27:.17,s.bassCut)
 if(s.pad&&!i)for(const n of chord)radioPad(s.pad,n,t,six*16,.026,rest?s.padCut*1.5:s.padCut)
 if(s.stab?.[i]==='x')for(const n of chord)radioNote('triangle',n,t,six*5,.062,1700,true)
 if(s.arp&&(part===0||rest)&&i%2===0)radioNote('square',chord[(i/2)%3]+12,t,six*1.8,.03,2100,true)
 if(part&&!(s.arp&&rest)){
  const line=s.tunes[part===2?1:0],at=step%line.length,n=line[at]
  if(n!=='.'){
   let length=1
   while(length<8&&line[(at+length)%line.length]==='.')length++
   radioNote(s.lead,s.scale[n],t,six*(length+1),s.soft?.13:.062,s.soft?3000:2300,true)
  }
 }
}
function playRadio(){
 const s=stations[station],inside=player!==foot&&player!==activeJet&&player.damage<100
 if(!radio)return
 // Stepping out shuts the door on the music: it dulls first, then fades.
 smooth(radio.volume.gain,inside?1:0,inside?.08:.35);smooth(radio.tone.frequency,inside?16000:420,.06)
 if(!s||!inside||muted)return
 const now=audio.currentTime,six=15/s.bpm
 // After a menu the song picks up at the step where it stopped.
 if(radio.next<now)radio.next=now+.04
 while(radio.next<now+.22){
  radioStep(s,radio.step,radio.next+(radio.step%2?six*s.swing:0))
  radio.step++;radio.next+=six
 }
}
function thump(){
 if(!audio||muted)return
 let s=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 s.frequency.value=123;s.frequency.exponentialRampToValueAtTime(39,t+.092)
 g.gain.value=.105;g.gain.exponentialRampToValueAtTime(.001,t+.13)
 s.connect(g).connect(fader);s.start();s.stop(t+.14)
}
let previousCar=null
function sound(){
 if(!fader)return
 const a=player,v=a===foot?hypot(a.v,a.strafe):abs(a.v),running=a!==activeJet&&a!==foot&&a.damage<100&&a.fuel>0
 smooth(fader.gain,muted?0:.86)
 playRadio()
 if(running){
 const n=cylinders[a.id],rpm=a.rpm||830,rev=rpm/limitsRPM[a.id],load=a.shift?.1:a.load||0
 if(previousCar!==a){
 if(n){low.src.setPeriodicWave(firing(n,false));high.src.setPeriodicWave(firing(n,true))}
 else{low.src.type='sine';high.src.type='triangle'}
 previousCar=a
 }
 let f=rpm/120*(1+.003*sin(clock*22)+a.damage*.00032*sin(clock*43))
 if(n){
 low.set(.135+.16*load+.064*rev,f,240+rev*640+load*410)
 high.set(.018+.135*load+.042*rev,f*1.001,610+rev*1900+load*950)
 }else{low.set(.02+.044*load,88+rev*590,1500);high.set(.008+.013*load,275+rev*1220,2300)}
 intake.set(.018+load*.16,0,175+rev*580)
 }else{low.set(0);high.set(0);intake.set(0);previousCar=null}
 if(a.flight){
  low.set(.09,112+v*1.7+a.lift*.81,890)
  high.set(.034,339+v*4+a.lift*2.3,1900)
  intake.set(.13+abs(a.lift)*.003,0,450+v*7)
 }
 const dirt=a.flight?0:a.dirt||0
 road.set(a.flight?0:min(.235,v*.006)*(1+dirt*(.8+.32*sin(clock*83))),0,155+v*6+dirt*430)
 wind.set(min(.12,v*v*.000046),0,900+v*16)
 squeal.set(a===foot||a.flight?0:clamp((abs(a.slide)-2)*.16+(keys.Space&&v>6?.42:0),0,.88)*(1-dirt),0,940+sin(clock*32)*45+v*4)
 city.set(a===foot?.065:.028,0,390)
 let horn=keys.KeyH&&a!==foot
 horns[0].set(horn?.082:0,392);horns[1].set(horn?.065:0,493)
 const near=cars.filter(c=>c!==a&&(c.mode==='traffic'||c.mode==='patrol'||c.mode==='cop')&&distance(c,a)<78).sort((b,c)=>distance(b,a)-distance(c,a)).slice(0,6)
 for(let o of voices)if(!near.includes(o.car))o.car=null
 for(let c of near)if(!voices.some(o=>o.car===c))voices.find(o=>!o.car).car=c
 let siren=0,pan=0
 for(let o of voices){
 let c=o.car
 if(!c){o.motor.set(0);o.hiss.set(0);continue}
 let d=max(1,distance(c,a)),x=(c.x-a.x)/d,z=(c.z-a.z)/d
 let rel=x*(sin(c.h)*c.v-sin(a.h)*a.v)-z*(cos(c.h)*c.v-cos(a.h)*a.v)
 let p=clamp(x*cos(cameraHeading+orbit)+z*sin(cameraHeading+orbit),-.96,.96)
 let gain=1/(1+(d/10)**1.67),doppler=343/(343+clamp(rel,-100,100))
 o.motor.set(gain*.091,(c.rpm||900)/120*doppler,300+abs(c.v)*24,p)
 o.hiss.set(gain*min(.24,abs(c.v)*.014),0,610*doppler,p)
 if(c.mode==='cop'&&!siren){siren=.09/(1+d/32);pan=p}
 }
 if(heat&&!siren){let unit=closestOfficer(true);if(unit)siren=.056/(1+distance(unit,player)/72)}
 wail.set(siren,795+sin(clock*5.1)*277,2000,pan)
}
function tone(freq,dur=.15,vol=.075){
 if(!audio||muted)return
 let o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=freq
 g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+dur)
 o.connect(g).connect(mixBus);o.start();o.stop(audio.currentTime+dur)
}
function noiseHit(vol){
 if(!audio||muted)return
 const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.8),audio.sampleRate),d=buf.getChannelData(0)
 let bass=0
 for(let i=0;i<min(d.length,buf.length||d.length);i++){
  const t=i/audio.sampleRate,n=Math.random()*2-1
  bass+=.066*(n-bass)
  const crack=t>.041&&vol>.21?n*abs(sin(t*143)*cos(t*71))*Math.exp(-t*5):0
  d[i]=vol*(bass*5*Math.exp(-t*9)+n*Math.exp(-t*21)+crack+sin(t*1681)*Math.exp(-t*11)*.19)
 }
 let o=audio.createBufferSource();o.buffer=buf;o.connect(mixBus);o.start();tone(58,.55,vol*.54)
}
function notify(t,d=3){$('toast').textContent=touchWords(t);noticeUntil=clock+d}
function show(which,html=''){
 if(which)releaseMouse()
 mode=which;$('overlay').hidden=!which;$('panel').innerHTML=touchHtml(html,true)
 for(let k in keys)keys[k]=false
 if(!mode&&player===foot)lockMouse()
 if(fader)smooth(fader.gain,0,.012)
}
// A single fleet stays in the world. Only the closest pair of beacons cast
// dynamic light; the rest use emissive lenses and projected pools on the road.
const redBeacon=new T.PointLight(0xff0921,0,10,1.55),blueBeacon=new T.PointLight(0x1265ff,0,10,1.55)
scene.add(redBeacon,blueBeacon)
const policeSign=new T.MeshBasicMaterial({map:texture(512,128,c=>{
 c.fillStyle='#101b33';c.fillRect(0,0,512,128)
 c.fillStyle='#ffbf45';c.fillRect(0,116,512,8);c.fillRect(0,4,512,6)
 c.fillStyle='white';c.font='italic 1000 100px Arial';c.textAlign='center';c.fillText('POLICE',256,98)
})})
const badge=new T.MeshBasicMaterial({map:texture(128,128,c=>{
 c.fillStyle='#101b33';c.fillRect(0,0,128,128);c.fillStyle='#ffc14e';c.beginPath()
 for(let i=0;i<14;i++){let r=i%2?31:59;c.lineTo(64+r*sin(i*PI/7),64-r*cos(i*PI/7))}
 c.fill();c.fillStyle='#162947';c.beginPath();c.arc(64,64,21,0,PI*2);c.fill()
})})
const patrolPaint=std(0x0a1730,.23,.58)
function equipCruiser(a){
 let g=a.g,kit=group(g)
 a.beacons=[]
 for(let side of [-1,1]){
  let angle=side*PI/2,color=side<0?0x196eff:0xff152b
  box(kit,patrolPaint,.941*side,.6,.017,.053,.42,1.89,.024)
  card(kit,policeSign,.974*side,.604,.04,1.24,.344,angle)
  card(kit,badge,.985*side,.60,-.763,.305,.305,angle)
  let lens=box(g,flat(color),.315*side,1.587,0,.575,.123,.283,.035)
  let flare=glow(g,.33*side,1.665,0,2.2,1.35,color,.83)
  let pool=card(g,new T.MeshBasicMaterial({color,map:glowTex,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),side*1.3,.046,.38,4.55,7)
  pool.rotation.x=-PI/2
  a.beacons.push({lens,flare,pool,color})
  box(kit,black,side*.43,.411,-2.55,.061,.61,.115,.024)
 }
 box(kit,black,0,.42,-2.575,1.15,.057,.061)
 box(kit,patrolPaint,0,.921,2.074,1.64,.051,.66,.023)
 card(kit,policeSign,0,.733,2.517,.902,.193)
 rod(kit,black,V(.51,.942,2.15),V(.51,1.537,2.27),.012,6,.004)
 bake(kit)
}
function onDuty(a){return a.mode==='cop'||a.mode==='patrol'||a.mode==='radar'}
function flashers(a){
 let lit=a.mode==='cop'||a.mode==='radar'
 for(let [i,b] of a.beacons.entries()){
 let k=lit?(.5+.5*sin(clock*(a.mode==='cop'?12:6)+i*PI))**2:0
 b.lens.material.color.set(b.color).multiplyScalar(.29+k*4)
 b.flare.material.opacity=k*.91;b.pool.material.opacity=k*(.6+night*.38)
 b.flare.visible=b.pool.visible=lit
 }
}
function beaconLighting(){
 let closest=null,range=50
 for(let a of cars)if(a.beacons&&a.g.visible){
  flashers(a)
  if((a.mode==='cop'||a.mode==='radar')&&distance(a,player)<range){range=distance(a,player);closest=a}
 }
 for(let [i,l] of [blueBeacon,redBeacon].entries()){
  if(!closest){l.intensity=0;continue}
  let dx=i?1.06:-1.06
  l.position.set(closest.x+cos(closest.h)*dx,1.77,closest.z+sin(closest.h)*dx)
  l.intensity=closest.beacons[i].flare.material.opacity*(36+night*32)
 }
}
function policeFleet(){
 const navy=0x11213c
 // The seafront radar unit can pull out into the northbound lane.
 const unit=car(7,0xf3f3eb,7.64,12.8,-.093,'radar')
 const officer=human(scene,navy)
 people.push({officer:true,x:10.8,z:13.5,v:0,g:officer})
 officer.position.set(10.8,.13,13.5);officer.rotation.y=1.19
 cyl(officer,navy,0,1.784,0,.142,.102,14)
 ell(officer,black,0,1.75,-.145,.114,.015,.088)
 box(officer,0xf4cb69,.098,1.342,-.131,.054,.061,.012)
 box(officer,black,0,1.01,0,.399,.079,.276,.027)
 officer.userData.arms[0].rotation.x=.64;officer.userData.elbows[0].rotation.x=1.78
 for(let j=0;j<3;j++){
  const x=6.2+j*.76,z=15.84+j*.52
  box(decor,rubber,x,.05,z,.39,.078,.39)
  cyl(decor,0xec5323,x,.31,z,.167,.51,14,.036)
  cyl(decor,white,x,.346,z,.111,.086,14,.084)
 }
 for(let [x,z,h] of [[-2.16,-32,PI],[2.13,-126,0],[94,56,0],[180,94,PI/2],[278,-60,0],[370,244,0],[460,-90,-PI/2],[550,150,PI],[29,186,PI/2],[77,-186,-PI/2],[184,278,PI/2],[369,-188,0]]){
 if(cars.some(a=>distance(a,{x,z})<6))continue
 let a=car(7,0xf2f3ed,x,z,h,'patrol')
 a.cruise=10+rand()*3;a.v=7
 let nodeX=gridX(x),nodeZ=gridZ(z)
 if((nodeX-x)*sin(h)-(nodeZ-z)*cos(h)<4){nodeX+=Math.round(sin(h))*pitch;nodeZ-=Math.round(cos(h))*pitch}
 a.dest={x:nodeX+cos(h)*2.12,z:nodeZ+sin(h)*2.12}
 }
}
let pursuitStart=-10,amnesty=0,challenge=false,seenNow=false,lastSight={x:0,z:0},dispatched=0
function closestOfficer(activeOnly=false){
 let best=null,d=Infinity
 for(let c of cars)if(activeOnly?c.mode==='cop':onDuty(c)){
  let r=distance(player,c)
  if(r<d){best=c;d=r}
 }
 return best
}
function assign(a){
 a.mode='cop';a.pass=null;a.waiting=false;a.dest=null;a.reverse=0;a.indicate=0;a.stuck=0
}
function dispatch(){
 let units=cars.filter(a=>a.mode==='cop').length
 const idle=cars.filter(c=>c.mode==='patrol'||c.mode==='radar').sort((a,b)=>distance(a,player)-distance(b,player))
 for(let a of idle){
  if(units>=heat)break
  if(distance(a,player)<104&&!blocked(a,player)){assign(a);units++}
 }
 // Approach along the nearest road from a clear spot, never on top of a car.
 const X=gridX(player.x),Y=gridZ(player.z)
 for(let axis of [abs(X-player.x)<=abs(Y-player.z),abs(X-player.x)>abs(Y-player.z)]){
 for(let offset of [48,-55,75,-86]){
  if(units>=heat)return
  let h=axis?(offset>0?0:PI):(offset>0?-PI/2:PI/2)
  let x=axis?X+cos(h)*2.14:X+offset,z=axis?Y+offset:Y+sin(h)*2.14
  if(x<west-6||x>east+6||z<north-6||z>south+6||distance({x,z},player)<32||cars.some(c=>hypot(c.x-x,c.z-z)<8))continue
  let a=idle.findLast(c=>c.mode==='patrol'&&distance(c,player)>155)
  if(a){
   Object.assign(a,{x,z,h,turn:0,slide:0})
  }else a=car(7,0xeceff4,x,z,h,'patrol')
  assign(a);a.v=14;a.dest={x:X,z:Y};units++
 }}
}
let sentence=null,offense='',robbedBank=null
// Guards reach the sidewalk through the doorway and stay near their branch.
function updateGuard(s,dt){
 const g=s.guard,p=g.position,d=distance(s,player)
 const alarm=s===robbedBank&&heat
 const tracking=alarm&&player===foot&&d<17&&foot.x<s.x+4.7
 const rushing=tracking&&clock>=pursuitStart+.65
 const watch=alarm||s.alertUntil>clock||d<9
 const outside=p.x<s.x+5.65
 let x=s.x+5.8,z=watch?s.z:s.z-1.1+2.6*sin(clock*.65+s.x)
 if(rushing){
  if(p.x>s.x+3.55){x=p.x>s.x+5.65&&abs(p.z-s.z)>.1?s.x+5.8:s.x+3.5;z=s.z}
  else{x=min(foot.x,s.x+3.5);z=foot.z}
 }else if(outside){
  x=abs(p.z-s.z)>.1?s.x+3.5:s.x+5.8;z=s.z
 }
 s.guardAtDoor=outside||!!alarm
 const dist=hypot(x-p.x,z-p.z),step=min(dist,dt*(rushing?4.8:watch?2.8:1.7))
 const k=step/max(.001,dist),nx=mix(p.x,x,k),nz=mix(p.z,z,k)
 const clear=nx>s.x+3.4||(!occupied(nx,nz)&&!obstacles(nx,nz).some(b=>!b.down&&pushBox(nx,nz,.32,b)))
 if(clear){p.x=nx;p.z=nz}
 p.y=.09+.83*clamp((p.x-s.x-3.3)/1.7,0,1)
 g.visible=d<100
 s.cash.visible=!s.block.down&&d<100&&s.reserve>0
 if(g.visible){
  const moving=clear&&dist>.06
  g.rotation.y=watch?-atan2(player.x-p.x,p.z-player.z):moving?-atan2(x-p.x,p.z-z):PI/2
  animateHuman(g,clock*(rushing?14:7),moving?(rushing?1:.54):0)
  if(watch&&!moving){g.userData.arms[1].rotation.x=1.1;g.userData.elbows[1].rotation.x=1.64}
 }
 if(rushing&&p.x<=s.x+3.6&&distance(p,foot)<1.32&&!blocked(p,foot)){
  offense='Detained by bank security'
  bookPlayer()
 }
}
function reportDamage(a){
 if(a!==player||heat||race||clock<amnesty||accident)return
 if(cars.some(c=>onDuty(c)&&distance(a,c)<55&&!blocked(c,a))){
  pursue(1,'Property damage')
  notify('Property damage   •   Police alerted')
 }
}
function bookPlayer(){
 const fine=min(25,money)
 sentence={car:player===foot?null:player,seconds:heat*5,charge:offense,fine,bag:loot}
 clearPatrol();loot=0;money-=fine;race=null;save()
 releaseMouse()
 for(let k in keys)keys[k]=false
 if(tool)tool.visible=false
 swing=0
 if(sentence.car){
  Object.assign(player,{v:0,slide:0,turn:0,steer:0,rolling:false,mode:'parked'})
  player.g.visible=false
 }
 player=foot;seatPlayer();avatar.visible=true
 Object.assign(foot,{x:prison.x,z:prison.z-8,h:PI,v:0,strafe:0,y:.16,vy:0})
 sync(foot,0);avatar.userData.head.rotation.x=0
 mode='prison';cellLight.intensity=26;headlights.intensity=rightHeadlight.intensity=0
 $('hud').hidden=true;$('custody').hidden=false
 $('charge').textContent=sentence.charge+'  ·  $'+fine.toFixed(2)+' fine'+(sentence.bag?'  ·  Loot confiscated':'')
 cam.position.set(prison.x,1.6,prison.z-3.45);cam.lookAt(prison.x,1.26,prison.z-8)
 cam.fov=48;cam.updateProjectionMatrix()
 lighting();sound();tone(118,.46);serveTime(0)
}
function serveTime(dt){
 sentence.seconds-=dt
 if(sentence.seconds>0){
  $('remaining').textContent=Math.ceil(sentence.seconds)+'s'
  animateHuman(avatar,0,0)
  return
 }
 const car=sentence.car
 sentence=null;mode='';cellLight.intensity=0
 $('custody').hidden=true;$('hud').hidden=false
 for(let k in keys)keys[k]=false
 const offset=[0,7,-7,14,-14,21,-21,28,-28].find(x=>cars.every(c=>c===car||hypot(c.x-prison.x-x,c.z-prison.z-3)>5.5))??0
 player=car||foot
 Object.assign(player,{x:prison.x+offset,z:prison.z+3,h:PI,v:0,y:0})
 avatar.visible=!car;player.g.visible=true
 if(car){car.mode='player';seatPlayer()}
 else lockMouse()
 cameraHeading=PI;orbit=0;pitchLook=.16;amnesty=clock+12
 sync(player,0);lighting();follow(0)
 tone(740,.25);notify('Released   •   Keep it under 110 km/h',4)
}
function pursue(n,reason='Evading police'){
 if(!heat||n>heat)offense=reason
 if(!heat){pursuitStart=clock;caught=0}
 heat=max(n,heat);hidden=0;seenNow=true;lastSight={x:player.x,z:player.z}
 dispatch();dispatched=clock
}
function clearPatrol(recoverCash=true){
 if(robbedBank&&recoverCash){
  robbedBank.reserve=min(1200,robbedBank.reserve+loot)
  robbedBank.cash.visible=true
 }
 robbedBank=null
 heat=0;hidden=caught=0;amnesty=clock+12;seenNow=false;challenge=false
 for(let a of cars)if(a.mode==='cop'){
  a.mode='patrol';a.dest={x:gridX(a.x),z:gridZ(a.z)};a.reverse=0;a.stuck=0
 }
}
function quickChase(){
 if(player===foot||player.damage>=100||player.fuel<=0)return notify('Get a running car first')
 if(race||heat)return notify('Finish your current run first')
 if(onEmber(player))return notify('No police on Ember Isle   •   Head back to town for a chase')
 challenge=true;pursue(2)
 notify('Interceptor run   •   Shake both units for $300',3)
}
function chase(dt){
 if(!heat){
  if(clock>=amnesty&&!race&&!player.flight&&player!==foot&&abs(player.x-(east-46))>18&&abs(player.v)>30.56){
   let a=closestOfficer()
   if(a&&distance(a,player)<47&&!blocked(a,player)){
    pursue(1,'Speeding');notify('Speed check   •   '+Math.round(abs(player.v)*3.6)+' km/h   •   Police alerted')
   }
  }
  return
 }
 let close=false
 seenNow=!!robbedBank&&!player.flight&&distance(robbedBank,player)<18&&player.x<robbedBank.x+5&&!blocked(robbedBank,player)
 if(seenNow)lastSight={x:player.x,z:player.z}
 for(let c of cars)if(c.mode==='cop'){
 let d=distance(c,player)
 if(!(player.alt>65)&&d<101&&!blocked(c,player)){
  seenNow=true;lastSight={x:player.x,z:player.z}
  if(!player.flight&&d<6.8&&(player===foot?hypot(player.v,player.strafe):abs(player.v))<3.8&&clock-pursuitStart+dt>=(loot?3:0))close=true
 }}
 if(clock-dispatched>5&&hidden<1){dispatch();dispatched=clock}
 hidden=seenNow?0:hidden+dt
 caught=close?caught+dt:max(0,caught-dt)
 if(caught>=3){
 bookPlayer()
 }else if(hidden>4+heat){
 let prize=challenge?300:loot
 clearPatrol(false);if(prize){money+=prize;notify('Clean getaway!   +$'+prize,4);loot=0;destination=1;save()}else notify('Patrol lost')
 tone(980,.4)
 }}
const arrows=['↑','→','↓','←'],dirs=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'],wasd=['KeyW','KeyD','KeyS','KeyA']
function sequence(bonus){return Array.from({length:bonus?8:6},()=>Math.floor(rand()*4))}
function bank(s){
 vault={site:s,misses:0,seq:sequence(false),index:0,time:12,bonus:false,choice:false}
 show('vault');drawVault()
}
function drawVault(){
 const v=vault
 $('panel').innerHTML=touchHtml('<div class="eyebrow">'+v.site.name+' &nbsp; / &nbsp; '+(v.bonus?'Vault 02':'Vault 01')+'</div>'+
 '<p><em>$'+v.site.reserve.toLocaleString()+' in reserve</em> &nbsp; · &nbsp; '+v.misses+'/3 alarms</p>'+
 '<div class="security">Guard locks the vault in <b id="timer">'+v.time.toFixed(1)+'s</b></div>'+
 (v.choice?'<h2>Take $700 or risk it?</h2>Escape now with enough for any car, or open the second vault for $1,200. The guard confiscates both bags if time runs out.<p><kbd>E</kbd> Get away &nbsp; <kbd>Space</kbd> Second vault</p>':
 '<h2>Match the arrows</h2>Use arrow keys or WASD from left to right. A miss costs one second. Three misses or a timeout let the guard seize all the cash.<div class="tiles">'+v.seq.map((k,i)=>'<div class="'+(i<v.index?'done':i===v.index?'next':'')+'">'+arrows[k]+'</div>').join('')+'</div><em>Prize</em> &nbsp; '+(v.bonus?'$1,200':'$700')+(touchUI?'<div class="vaultPad">'+[3,0,2,1].map(k=>'<button data-now data-key="'+dirs[k]+'">'+arrows[k]+'</button>').join('')+'<button data-key="Escape">Leave</button></div>':' &nbsp; · &nbsp; Esc to leave')),true)
}
function guardLockdown(){
 getaway(0,true)
}
function getaway(amount,locked=false){
 const {site,misses}=vault
 robbedBank=site;site.alertUntil=clock+15
 site.reserve-=amount;site.cool=clock+65;site.cash.visible=site.reserve>0
 vault=null;show('');loot=amount;pursue(locked||amount>700||misses>=3?3:2,'Bank robbery')
 notify(locked?'Guard secured the cash   •   Backup called':amount?'$'+amount+' in the bag   •   Run from the guard!':'Alarm! Run from the guard!',3);tone(215,.45)
}
function vaultKey(code){
 let v=vault
 if(code==='Escape')return getaway(v.choice?700:v.bonus?350:0)
 if(v.choice){
 if(code==='KeyE'||code==='Enter')getaway(700)
 else if(code==='Space'){Object.assign(v,{seq:sequence(true),index:0,time:6,bonus:true,choice:false});drawVault()}
 return
 }
 let dir=max(dirs.indexOf(code),wasd.indexOf(code));if(dir<0)return
 if(v.seq[v.index]===dir){v.index++;tone(330+v.index*85)}else{v.time-=1;tone(120);flash=.24;if(++v.misses>=3)return guardLockdown()}
 if(v.time<=0)return guardLockdown()
 if(v.index===v.seq.length){if(v.bonus)return getaway(1200);v.choice=true;v.time=6}
 drawVault()
}
const categories=['All','Driving','On foot','Tools','Soccer','Supplies']
const stock=[
 {id:'shoes',cat:2,name:'Speed trainers',price:40,detail:'Hold Shift to sprint 32% faster on foot.'},
 {id:'springs',cat:2,name:'Jump springs',price:65,detail:'Jump about 70% higher on foot.'},
 {id:'doubleJump',cat:2,name:'Air jump',price:125,detail:'Press Space again in midair for a second jump. Recharges when you land.'},
 {id:'eco',cat:1,name:'Fuel saver',price:90,detail:'Use half as much fuel on the road.'},
 {id:'lights',cat:1,name:'Rally lights',price:60,detail:'Double headlight intensity and extend the beam from 43 to 70 metres at night.'},
 {id:'tires',cat:1,name:'All-terrain tires',price:110,detail:'Cut the loss of traction and acceleration on grass and sand in half.'},
 {id:'armor',cat:1,name:'Reinforced body',price:185,detail:'Take 35% less body damage in collisions. Severe crashes can still wreck your car.'},
 {id:'nitro',cat:1,name:'Nitro tank',price:275,detail:'Hold Shift while accelerating for 60% more thrust. Lasts 3 seconds and refills in 9.'},
 {id:'pick',cat:3,name:'Iron pickaxe',price:55,power:2,detail:'X breaks glass, trees, vehicles and structures. Three hits per tree.'},
 {id:'steelPick',cat:3,name:'Steel pickaxe',price:140,power:3,detail:'Break objects 50% faster than iron. Two hits per tree.'},
 {id:'titanium',cat:3,name:'Titanium pickaxe',price:320,power:6,detail:'One hit breaks a tree or pane. Five demolish a foundation.'},
 {id:'timber',cat:3,name:'Log splitter',price:100,detail:'Earn $25 instead of $15 for each tree you fell with a pickaxe.'},
 {id:'boots',cat:4,name:'Striker boots',price:85,detail:'Kick the ball 25% faster with E at South Gardens Stadium.'},
 {id:'touch',cat:4,name:'Grip socks',price:45,detail:'Keep the ball closer while dribbling and shoot from up to 2.2 metres away.'},
 {id:'goldBall',cat:4,name:'Golden ball',price:150,detail:'Give the stadium ball a metallic gold finish with black panels.'},
 {id:'fuelCan',cat:5,name:'Fuel can',price:15,detail:'Add up to 50 percentage points of fuel to your current vehicle.'},
 {id:'repairKit',cat:5,name:'Repair kit',price:35,detail:'Fully repair your current car, including broken lights and bent wheels.'},
 {id:'nitroShot',cat:5,name:'Nitro shot',price:25,duration:8,detail:'Get 60% more thrust for 8 seconds while accelerating. No nitro tank needed.'},
 {id:'energy',cat:5,name:'Energy drink',price:12,duration:30,detail:'Walk and sprint 25% faster for 30 seconds.'},
 {id:'moon',cat:5,name:'Moon boots',price:20,duration:30,detail:'Enjoy half gravity on foot for 30 seconds. Jump higher and float down slowly.'},
 {id:'wax',cat:5,name:'Blade wax',price:18,duration:60,detail:'Earn an extra $10 per tree for 60 seconds with any equipped pickaxe.'},
 {id:'flare',cat:5,name:'Signal flare',price:8,duration:45,detail:'Place a glowing red beacon at your feet for 45 seconds.'},
 {id:'popper',cat:5,name:'Confetti cannon',price:5,detail:'Launch a burst of colorful confetti in front of you.'},
 {id:'steering',cat:1,name:'Quick steering',price:85,detail:'Turn the front wheels and return them to centre 30% faster.'},
 {id:'suspension',cat:1,name:'Sport suspension',price:145,detail:'Increase cornering grip by 15% and reduce sideways sliding.'},
 {id:'brakes',cat:1,name:'Sport brakes',price:120,detail:'Get 35% more braking force.'},
 {id:'turbo',cat:1,name:'Turbo kit',price:200,detail:'Add 25% more forward thrust.'}
]
const itemById=Object.fromEntries(stock.map(i=>[i.id,i]))
const isTool=item=>!!item.power
const isSupply=item=>item.cat===5
const supplies=stock.filter(isSupply)
const quantity=id=>Number.isSafeInteger(bag[id])&&bag[id]>0?bag[id]:0
let category=0,nitro=3
const catalog=()=>stock.filter(i=>!category||i.cat===category)
const cashText=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
const pickArt='M5 21 16 8M3 19l2 2M9 4Q17 2 21 15L15 9Z'
const ballArt='M12 2a10 10 0 1 0 .01 0M12 8l4 3-1.5 5h-5L8 11ZM12 8V2M8 11 3 9m6.5 7-3 4m8-4 3 4M16 11l5-2'
const icons={
 steering:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M3 10h18M4 12l6 3 1 6m9-9-6 3-1 6',
 suspension:'M12 2v4M6 6h12L6 9l12 3-12 3 12 3H6m6 0v4',
 fuelCan:'M4 7h16v14H4ZM6 7V3h6v4M15 7l3-4 3 2-2 3M8 11l8 7m0-7-8 7',
 repairKit:'M3 7h18v13H3ZM8 7V4h8v3M12 10v7m-3.5-3.5h7',
 nitroShot:'M9 3h6v4l2 2v12H7V9l2-2ZM9 7h6m-2 3-3 4h4l-3 4',
 energy:'M6 3h12l-1 18H7ZM6 6h12m-5 2-4 6h6l-4 5',
 moon:'M19 17A9 9 0 0 1 9 3a9.5 9.5 0 1 0 10 14ZM17 3v6m-3-3h6',
 wax:'M4 8q8-7 16 0v10q-8 6-16 0ZM4 9q8 6 16 0M4 14q8 6 16 0',
 flare:'M9 12h6v10H9ZM12 9C3 7 11 4 11 1c5 3 6 7 1 8ZM5 7H2m17 0h3',
 popper:'M3 21l5-14 9 9ZM6 13l5 5m2-10 2-5m1 9 6-1M7 3h.2M19 6h.2',

 shoes:'M3 16V8l4-2q4 6 13 8l1 4H3ZM3 15l17 1M9 10l3-2m0 4 3-2',
 springs:'M6 3h12L6 7l12 3-12 4 12 3-12 4h12',
 doubleJump:'M3 13l9-9 9 9M3 21l9-9 9 9',
 eco:'M3 21h13M5 21V3h9v18M6 6h7v5H6ZM14 12h2q2 0 2 2v3a1.5 1.5 0 0 0 3 0V8l-3-3',
 lights:'M13 5Q2 5 2 12t11 7Q16 12 13 5ZM17 7l5-2m-5 7h5m-5 5 5 2',
 tires:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2',
 armor:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6ZM8 12l3 3 5-6',
 nitro:'M13 2 4 14h7l-1 8 10-13h-8Z',
 pick:pickArt,steelPick:pickArt,titanium:pickArt,
 timber:'M3 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0M5 11l9-7a5 5 0 0 1 7 7l-10 8M8 15h.2M13 10l4-3',
 boots:'M2 16V8l5-3q2 6 13 9l1 3H2ZM5 17v3m5-3v3m7-3v3M9 11l3-2',
 touch:'M10 3h9v12L9 21Q3 23 3 17l7-6ZM10 7h9m-4 11q-1-4 4-6',
 goldBall:ballArt,brakes:'M12 3a9 9 0 1 0 .1 0M12 9a3 3 0 1 0 .1 0M16 4l-1 4 3 4h4V6Z',
 turbo:'M12 3a9 9 0 1 0 9 9V3ZM12 8a4 4 0 1 0 .01 0M16 12h5'
}
function productIcon(item){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[item.id]+'"/></svg>'
}
let inventoryOrigin='',selection=0
function inventoryTools(){
 return [{id:null,name:'Empty hands'},...stock.filter(i=>isTool(i)&&gear[i.id])]
}
const flareLight=new T.PointLight(0xff3820,0,15)
scene.add(flareLight)
const flareGlow=glow(scene,0,0,0,2.8,2.8,0xff3219,1)
flareGlow.visible=false
function updateFlare(){
 flareGlow.visible=runningEffect('flare')
 flareLight.intensity=flareGlow.visible?42+5*sin(clock*19):0
}
const confettiColors=[0xff475c,0x5affd2,0xffcb44,0x599aff,0xff57bc].map(flat)
function useSupply(item){
 const id=item.id,a=player
 if(!quantity(id))return
 function reject(message){tone(145,.1);inventory(message)}
 if(inventoryOrigin==='home')return reject('Step outside first.')
 if(runningEffect(id))return reject(item.name+' is already active.')
 if(['fuelCan','repairKit','nitroShot'].includes(id)){
  if(a===foot)return reject('Get in a vehicle first.')
  if(id==='fuelCan'){
   if(a.fuel>=100)return reject('Your tank is already full.')
   a.fuel=min(100,a.fuel+50)
  }else if(id==='repairKit'){
   if(a.flight)return reject('Land before repairing your car.')
   if(!a.damage)return reject('Your car is already in perfect condition.')
   repair(a)
  }else if(a.flight||!a.fuel||a.damage>=100)return reject('Use a nitro shot in a running car on the ground.')
 }else{
  if(a!==foot)return reject('Get out of the car first.')
  if(id==='wax'&&!equipped)return reject('Equip a pickaxe first.')
  if(id==='flare'){
   flareLight.position.set(a.x,.5,a.z)
   flareGlow.position.copy(flareLight.position)
  }
  if(id==='popper'){
   for(let i=0;i<54;i++){
    const piece=new T.Mesh(unit,pick(confettiColors))
    piece.scale.set(.075,.013,.145)
    const h=a.h+rand()*1.9-.95,speed=2+rand()*5
    scatter(piece,a.x+sin(a.h)*.6,1.25+a.y,a.z-cos(a.h)*.6,sin(h)*speed,-cos(h)*speed,3+rand()*6,1.9+rand(),.09)
   }
  }
 }
 if(item.duration)effects[id]=clock+item.duration
 bag[id]--;save();closeInventory();tone(715,.16)
 notify(item.name+' used   •   '+quantity(id)+' left',2)
}
function inventoryItems(){
 return [...supplies.filter(item=>quantity(item.id)),...inventoryTools()]
}
function inventory(message=''){
 const tools=inventoryTools(),carried=supplies.filter(i=>quantity(i.id))
 const upgrades=stock.filter(i=>!isTool(i)&&!isSupply(i)&&gear[i.id]),collection=showroom.filter(i=>owned[i]!==undefined)
 show('inventory','<div class="supply inventory"><div class="eyebrow">Port Sol &nbsp; / &nbsp; Inventory <b>$'+money.toLocaleString('en-US',{maximumFractionDigits:2})+'</b></div>'+
 (loot?'<p><em>$'+loot+' in your bag · Lose the police to keep it</em></p>':'')+
 '<h2>Supplies</h2><div role="status">'+(message||'Use one item at a time. Unused supplies stay in your bag.')+'</div>'+
 (carried.map((item,i)=>'<button data-gear="'+i+'" class="bagRow '+(selection===i?'picked':'')+'">'+productIcon(item)+'<span>'+item.name+' × '+quantity(item.id)+'<small>'+item.detail+'</small></span><b>Use</b></button>').join('')||'<p>Buy supplies at Sol Supply with U.</p>')+
 '<h3>Tools</h3>'+tools.map(({id,name},i)=>'<button data-gear="'+(i+carried.length)+'" class="'+(i+carried.length===selection?'picked':'')+'"><span>'+name+'</span><b>'+(equipped===id?'✓ Equipped':'Select')+'</b></button>').join('')+
 '<p>'+(equipped?'Swing with X on foot or H on the pitch. Break glass first, then keep hitting the foundation.':'Pickaxes are available at Sol Supply.')+'</p>'+
 '<h3>Permanent upgrades</h3>'+(upgrades.map(i=>'<div class="upgrade"><b>'+i.name+'</b><small>'+i.detail+'</small></div>').join('')||'<p>Visit Sol Supply with U for upgrades.</p>')+
 (aircraft.some(j=>gear[j.key])?'<h3>Hangar</h3>'+aircraft.map((j,i)=>gear[j.key]?'<div class="ownedCar">'+j.name+' · Press '+jetShortcut(i)+' to fly</div>':'').join(''):'')+
 '<h3>Garage &nbsp; '+collection.length+' / '+showroom.length+'</h3>'+(collection.map(id=>'<div class="ownedCar"><i style="background:#'+palette[owned[id]].toString(16).padStart(6,'0')+'"></i>'+models[id].name+'</div>').join('')||'<p>Buy your first car at Vista Motors with O.</p>')+
 '<div class="inventoryKeys"><kbd>↑ ↓</kbd> Select &nbsp; <kbd>Enter</kbd> Use / Equip <button data-leave>Tab · Close</button></div></div>')
 const panel=$('panel')
 if(message)panel.scrollTop=0
 else panel.querySelector?.('.picked')?.scrollIntoView({block:'nearest'})

}
function selectInventory(i){
 const choice=inventoryItems()[i]
 if(!choice)return
 if(isSupply(choice)){selection=i;return useSupply(choice)}
 selection=i;equipped=choice.id;swing=0
 if(tool)tool.visible=false
 save();tone(620,.12);inventory()
}
function closeInventory(){
 show(inventoryOrigin)
 if(inventoryOrigin==='home')$('overlay').hidden=true
}
// Use the same ownership flags as Sol Supply so upgrades are never charged twice.
const workshopParts=stock.filter(item=>item.cat===1)
let partIndex=0
function upgradeShop(message=''){
 const item=workshopParts[partIndex],installed=!!gear[item.id],cost=item.price
 const total=workshopParts.filter(p=>gear[p.id]).length
 const status=installed?'Installed on all your cars':money<cost?'You need '+cashText(cost-money)+' more.':'After installation · '+cashText(money-cost)
 show('upgrade','<div class="market" style="--accent:#ffbf49"><div class="marketTitle"><h2>Key Performance</h2><strong>'+cashText(money)+'</strong><button data-leave aria-label="Close shop">×</button></div>'+
 '<div class="eyebrow" style="margin:14px 0">Palm Key City &nbsp; / &nbsp; Upgrade shop &nbsp; / &nbsp; '+total+' of '+workshopParts.length+' installed</div>'+
 '<div class="catalog"><div class="products">'+workshopParts.map((p,i)=>'<button data-part="'+i+'" class="'+(p===item?'chosenItem':'')+'">'+productIcon(p)+'<span>'+p.name+'</span><b>'+(gear[p.id]?'Installed':cashText(p.price))+'</b></button>').join('')+'</div>'+
 '<div class="product"><div class="productArt">'+productIcon(item)+'</div><div class="eyebrow">Permanent · All cars</div><h3>'+item.name+'</h3><p>'+item.detail+'</p><div role="status">'+(message||status)+'</div>'+
 '<button data-install data-purchase '+(installed||money<cost?'disabled':'')+'>'+(installed?'Installed':'Install · '+cashText(cost))+'</button></div></div>'+
 '<div class="marketKeys">↑ ↓ Browse &nbsp; · &nbsp; Enter Install &nbsp; · &nbsp; Esc Close</div></div>')
 $('panel').querySelector?.('.chosenItem')?.scrollIntoView({block:'nearest'})
}
function workshopKey(code){
 if(code==='Escape'||code==='Digit9'||code==='KeyP')return show('')
 if(dirs.includes(code)){
  partIndex=(partIndex+workshopParts.length+(['ArrowLeft','ArrowUp'].includes(code)?-1:1))%workshopParts.length
  return upgradeShop()
 }
 if(code!=='Enter')return
 const item=workshopParts[partIndex]
 if(gear[item.id]||money<item.price)return
 money-=item.price;gear[item.id]=true;save()
 upgradeShop(item.name+' installed · '+cashText(item.price))
}
function changeCategory(n){
 category=(n+categories.length)%categories.length
 gearIndex=stock.indexOf(catalog()[0]);supply()
}
function supply(message=''){
 const previous=$('panel').querySelector?.('.products')?.scrollTop||0
 const item=stock[gearIndex],has=!isSupply(item)&&!!gear[item.id],cost=item.price
 const usable=isTool(item)&&equipped!==item.id
 const action=has?(usable?'Equip':isTool(item)?'Equipped':'Installed'):'Buy · '+cashText(cost)
 const status=has?(usable?'Available in your inventory.':'Ready to use.'):money<cost?'You need '+cashText(cost-money)+' more.':'After purchase · '+cashText(money-cost)
 const color=['','#77cfff','#ffa1bf','#ffcb67','#72edc6','#c9a6ff'][item.cat]
 show('supply','<div class="market" style="--accent:'+color+'"><div class="marketTitle"><h2>Sol Supply</h2><strong>'+cashText(money)+'</strong><button data-leave aria-label="Close shop">×</button></div>'+
 '<nav><button data-aircraft>✈ Jets</button>'+categories.map((name,i)=>'<button data-cat="'+i+'" aria-pressed="'+(category===i)+'">'+name+'</button>').join('')+'</nav>'+
 '<div class="catalog"><div class="products">'+catalog().map(i=>'<button data-gear="'+stock.indexOf(i)+'" class="'+(item===i?'chosenItem':'')+'">'+productIcon(i)+'<span>'+i.name+'</span><b>'+(isSupply(i)?(quantity(i.id)?'× '+quantity(i.id)+' · ':'')+cashText(i.price):gear[i.id]?(equipped===i.id?'Equipped':'Owned'):cashText(i.price))+'</b></button>').join('')+'</div>'+
 '<div class="product"><div class="productArt">'+productIcon(item)+'</div><div class="eyebrow">'+categories[item.cat]+(isSupply(item)?' / Single use':isTool(item)?' / Tool':' / Permanent')+'</div><h3>'+item.name+'</h3><p>'+item.detail+(isSupply(item)?'<br><em>Tab · In bag × '+quantity(item.id)+'</em>':'')+'</p>'+
 '<div role="status">'+(message||status)+'</div><button data-purchase '+((has&&!usable)||(!has&&money<cost)?'disabled':'')+'>'+action+'</button></div></div>'+
 '<div class="marketKeys">← → Categories &nbsp; · &nbsp; ↑ ↓ Browse &nbsp; · &nbsp; Enter Select &nbsp; · &nbsp; Esc Close</div></div>')
 const list=$('panel').querySelector?.('.products')
 if(list){
  const row=list.querySelector('.chosenItem')
  list.scrollTop=clamp(previous,row.offsetTop+row.offsetHeight-list.clientHeight,row.offsetTop)
 }
}
function buyGear(){
 const item=stock[gearIndex],has=gear[item.id]
 if(isSupply(item)){
  if(money<item.price){tone(129);return supply()}
  money-=item.price;bag[item.id]=quantity(item.id)+1
  save();tone(840,.24)
  return supply('Added to bag · Press Tab to use.')
 }
 if(has&&(!isTool(item)||equipped===item.id))return supply(item.name+' already owned.')
 if(!has){
  if(money<item.price){tone(129);return supply()}
  money-=item.price;gear[item.id]=true
 }
 if(isTool(item)){equipped=item.id;swing=0}
 if(item.id==='goldBall')applyBallFinish()
 save();tone(840,.24)
 supply(has?'Equipped for free.':'Purchased for '+cashText(item.price)+'.')
}
// The same model and finish appear in the showroom and on the road.
const displays=new Map()
function displayCar(id){
 if(!displays.has(id)){
  const g=new T.Group(),body=shell(id).clone(),spec=models[id]
  const finish=new T.MeshPhysicalMaterial({metalness:.48,roughness:.2,clearcoat:1,side:T.DoubleSide})
  body.traverse(m=>{if(m.material?.name==='paint')m.material=finish})
  g.add(body)
  for(let side of [-1,1])for(let end of [-1,1]){
   if(spec.bike&&side<0)continue
   const w=(alloys[id]||wheel).clone()
   w.position.set(spec.bike?0:side*(spec.width-.137),[11,16].includes(id)?.42:.35,end*spec.length*spec.axle)
   if(side<0)w.rotation.y=PI
   if(id===11||id===16)w.scale.set(1.06,1.2,1.2)
   if(spec.bike)w.scale.x=.71
   if(spec.formula)w.scale.x=1.28
   g.add(w)
  }
  if(spec.bike)g.scale.setScalar(1.64)
  if(spec.phantom)g.scale.setScalar(spec.limo?.7:.94)
  if(id===22)g.scale.setScalar(.79)
  g.userData.finish=finish
  displays.set(id,g)
 }
 return displays.get(id)
}
const showroomStage=new T.Scene(),dealerCam=new T.PerspectiveCamera(32,2,.1,100)
showroomStage.background=C(0x171c29)
const dealerKey=new T.DirectionalLight(0xffe4cb,3.4),dealerRim=new T.DirectionalLight(0x82ccff,4.2)
dealerKey.position.set(3,6,-4);dealerRim.position.set(-3,3,3)
showroomStage.add(dealerKey,dealerRim,new T.HemisphereLight(0xe7f4ff,0x997888,1.8))
cyl(showroomStage,0x394154,0,-.14,0,4,.26,80)
cyl(showroomStage,goldStrip,0,-.19,0,4.02,.04,80)
card(showroomStage,shadowMat,0,.002,0,3.6,6).rotation.x=-PI/2
dealerCam.position.set(4.9,2.34,-6.1);dealerCam.lookAt(0,.68,0)
let exhibit=null
let hangarOrigin,jetIndex=0
const jetDisplays=[]
function openHangar(index=0){
 if(travelBlocked())return
 if(mode!=='hangar')hangarOrigin=mode
 jetIndex=index
 const jet=aircraft[index],has=gear[jet.key],shortfall=max(0,Math.ceil(jet.price-money))
 const action=has?'Owned · Fly':shortfall?'Need $'+shortfall+' more':'Buy & fly · $'+jet.price
 show('hangar','<div class="dealer"><div class="eyebrow">'+airfields[fieldAt(player)].name+' &nbsp; / &nbsp; Hangar <em>$'+Math.floor(money)+'</em></div>'+
  '<canvas id="vehicle" width="980" height="400"></canvas><div class="choose"><button data-jet="-1" aria-label="Previous jet">‹</button><strong>'+jet.name+'</strong><button data-jet="1" aria-label="Next jet">›</button></div>'+
  '<div class="specs">'+(index+1)+' of '+aircraft.length+' &nbsp; · &nbsp; '+Math.round(jet.speed*3.6)+' km/h &nbsp; · &nbsp; '+(has?'Owned':'$'+jet.price)+'</div>'+
  '<p>'+(has?'Press ':'Buy once and press ')+jetShortcut(index)+' in free roam to fly anytime.</p>'+
  '<button data-order '+(!has&&shortfall?'disabled':'')+'>'+action+'</button><button data-exit>Back</button>'+
  '<small>← → Jet &nbsp; · &nbsp; W Take off &nbsp; · &nbsp; A / D Turn &nbsp; · &nbsp; 5 Palm Key · M Ember Isle · L East &nbsp; · &nbsp; F Exit</small></div>')
 if(!jetDisplays[index]){
  const plane=aircraftModel(index),display=jetDisplays[index]=plane.g.clone()
  display.visible=true
  if(jet.cargo){
   display.children[plane.g.children.indexOf(plane.hinge)].rotation.x=0
   for(const part of [plane.ramp,plane.freight])display.children[plane.g.children.indexOf(part)].visible=false
  }
  if(plane.plume)display.children[plane.g.children.indexOf(plane.plume)].visible=false
  display.scale.setScalar(jet.bomber?.145:jet.cargo?.201:jet.luxury?.226:index?.312:.347)
  display.rotation.set(0,jet.bomber?-.25:.24,0)
  display.position.set(0,0,0)
 }
 dealerPreview(jetDisplays[index])
}
function hangarAction(code){
 if(code==='Escape')return hangarOrigin==='supply'?supply():hangarOrigin==='shop'?shop():show('')
 if(dirs.includes(code))return openHangar((jetIndex+(['ArrowLeft','ArrowUp'].includes(code)?-1:1)+aircraft.length)%aircraft.length)
 if(jetKeys.includes(code))return openHangar(jetKeys.indexOf(code))
 if(code!=='Enter')return
 const jet=aircraft[jetIndex]
 if(!gear[jet.key]){
  if(money<jet.price)return
  money-=jet.price;gear[jet.key]=true;save();updateJetButtons()
 }
 show('');launchJet(jetIndex)
}
function dealerPreview(model){
 if(exhibit)exhibit.removeFromParent()
 exhibit=model||displayCar(shopIndex)
 if(!model)exhibit.userData.finish.color.setHex(palette[tint])
 showroomStage.environment=env.texture
 showroomStage.add(exhibit)
 const canvas=$('vehicle'),src=$('screen'),w=src.width,h=src.height
 const width=min(w,h*2.45),height=width/2.45
 dealerCam.aspect=w/h;dealerCam.fov=2*Math.atan(.226*h/height)*180/PI;dealerCam.updateProjectionMatrix()
 renderer.render(showroomStage,dealerCam)
 canvas.getContext('2d').drawImage(src,(w-width)/2,(h-height)/2,width,height,0,0,980,400)
 render()
}
function shop(){
 const spec=models[shopIndex],has=owned[shopIndex]!==undefined
 show('shop','<div class="dealer"><div class="eyebrow">Vista Motors &nbsp; / &nbsp; Dealership <em>$'+Math.floor(money)+'</em></div>'+
 '<canvas id="vehicle" width="980" height="400"></canvas><div class="choose"><button data-next="-1">‹</button><strong>'+spec.name+'</strong><button data-next="1">›</button></div>'+
 '<div class="specs">'+(showroom.indexOf(shopIndex)+1)+' of '+showroom.length+' &nbsp; · &nbsp; '+Math.round(spec.speed*3.6)+' km/h &nbsp; · &nbsp; '+masses[shopIndex].toLocaleString()+' kg</div>'+
 '<div class="paints">'+palette.map((c,i)=>'<button aria-label="Paint '+(i+1)+'" data-tint="'+i+'" style="background:#'+c.toString(16).padStart(6,'0')+';border-color:'+(i===tint?'white':'transparent')+'"></button>').join('')+'</div>'+
 '<button data-order>'+(has?'Owned · Drive':'Buy & drive · $'+spec.price)+'</button><button data-aircraft>✈ Jets</button><button data-exit>Close</button><div id="poor"></div>'+
 '<small>↑ ↓ Model &nbsp; · &nbsp; ← → Paint &nbsp; · &nbsp; Enter Buy &nbsp; · &nbsp; Esc Exit</small></div>')
 dealerPreview()
}
function buy(){
 let id=shopIndex,price=owned[id]===undefined?models[id].price:0
 if(money<price){$('poor').textContent='Earn $'+Math.ceil(price-money)+' more';tone(129);return}
 const [pickupX,pickupZ]=[[7,-136],[islandX-119,75],[emberX+32,150]][fieldAt(player)]
 money-=price;owned[id]=tint;save()
 if(player!==foot){player.mode='parked';if(player.owned!==undefined)parkInBay(player)}
 avatar.visible=false
 let spot=pickupZ
 for(let i=0;cars.some(a=>hypot(a.x-pickupX,a.z-spot)<=max(5.6,a.spec.length+models[id].length+.3));i++)
  spot=pickupZ+(i%2?-1:1)*7*(1+Math.floor(i/2))
 let old=cars.find(a=>a.owned===id)
 if(old){scene.remove(old.g);cars.splice(cars.indexOf(old),1);repair(old);old.paint.dispose()}
 player=car(id,palette[tint],pickupX,spot,0,'player');seatPlayer();player.owned=id;player.fuel=100;cameraHeading=0
 show('');notify('Your '+player.spec.name+'   •   Saved');tone(750)
}
$('panel').onclick=e=>{
 const key=e.target.closest?.('[data-key]')
 if(key)return press(key.dataset.key)
 if(mode==='upgrade'){
  if(e.target.closest('[data-leave]'))return show('')
  if(e.target.closest('[data-install]'))return workshopKey('Enter')
  const row=e.target.closest('[data-part]')
  if(row){partIndex=+row.dataset.part;upgradeShop()}
  return
 }
 if(mode==='hangar'){
  if(e.target.closest('[data-jet]'))return hangarAction(e.target.closest('[data-jet]').dataset.jet==='1'?'ArrowRight':'ArrowLeft')
  if(e.target.closest('[data-order]'))hangarAction('Enter')
  if(e.target.closest('[data-exit]'))hangarAction('Escape')
  return
 }
 if((mode==='shop'||mode==='supply')&&e.target.closest('[data-aircraft]'))return openHangar()
 if(mode==='inventory'){
  if(e.target.closest('[data-leave]'))return closeInventory()
  const row=e.target.closest('[data-gear]')
  if(row)selectInventory(+row.dataset.gear)
  return
 }
 if(mode==='supply'){
  if(e.target.closest('[data-leave]'))return show('')
  if(e.target.closest('[data-purchase]'))return buyGear()
  const tab=e.target.closest('[data-cat]'),row=e.target.closest('[data-gear]')
  if(tab)return changeCategory(+tab.dataset.cat)
  if(row){gearIndex=+row.dataset.gear;supply()}
  return
 }
 if(mode==='crash')return respawn()
 if(mode==='look'){
 if(e.target.dataset.kit!=null)return dress('Digit1')
 if(e.target.dataset.wear!=null)return dress('Enter')
 if(e.target.dataset.step){field=+e.target.dataset.row;dress(+e.target.dataset.step>0?'ArrowRight':'ArrowLeft')}
 return
 }
 if(mode==='shop'){
  const d=e.target.dataset
  if(d.exit!=null)return show('')
  if(d.order!=null)return buy()
  if(d.next)return command(+d.next>0?'ArrowDown':'ArrowUp')
  if(d.tint!=null){tint=+d.tint;shop()}
 }
}
function startRun(s){
 const sprint=s.type==='Sprint'
 const points=sprint?[[0,-178],[0,-275],[92,-276],[184,-276],[184,-184],[92,-184],[0,-184],[0,-52]]:[[92,0],[92,92],[276,92],[276,184]]
 race={sprint,points:points.map(([x,z])=>({x,z})),index:0,start:clock,limit:sprint?68:54,integrity:100,car:player,last:player.damage}
 tone(880);notify(sprint?'Beat the clock! Follow the gold gates':'Keep the glass intact for a bigger payout')
}
function progress(){
 let r=race
 if(!r)return
 if(clock-r.start>r.limit){race=null;notify('Time up   •   Try again');return}
 if(player!==r.car)return
 r.integrity=max(0,r.integrity-max(0,player.damage-r.last)*2);r.last=player.damage
 if(distance(player,r.points[r.index])<9){
 tone(660);r.index++
 if(r.index===r.points.length){
 let dt=clock-r.start,pay=r.sprint?300+Math.ceil((r.limit-dt)*3):125+Math.round(r.integrity*2)
 if(r.sprint&&(!best||best>dt))best=dt
 money+=pay;save();race=null;notify((r.sprint?'Finish in '+dt.toFixed(1)+'s':'Glass delivered')+'   +$'+pay,4)
 }
 }}
// A cutaway keeps the camera clear of the house roof.
const room=new T.Scene(),roomCam=new T.OrthographicCamera(-7,7,5,-5,.1,80)
room.background=C(0x172330)
roomCam.position.set(0,12,15);roomCam.lookAt(0,.85,0)
const sunRoom=new T.DirectionalLight(0xffe0bd,2.3)
sunRoom.position.set(3,8,4)
room.add(sunRoom,new T.HemisphereLight(0xfff8ef,0xf4ab8b,1.88))
const furniture=[]
function furnish(color,x,y,z,w,h,d){
 furniture.push({x,z,w:w/2,d:d/2})
 return box(room,color,x,y,z,w,h,d,.06)
}
const oak=0xb67f54,linen=0xf1dfc5,sofa=0x297975
box(room,bark,0,-.16,0,12,.3,8)
for(let j=0;j<24;j++)box(room,j%3===0?0xba855f:0xc89166,0,-.01,j/3-3.83,12,.025,.327)
box(room,linen,0,1.7,-4,12,3.4,.17)
for(let side of [-1,1])box(room,linen,side*6,1.7,0,.16,3.4,8)
box(room,0x244d55,2,1.7,-3.88,7.8,3.4,.18)
box(room,0x92c9d6,-3.3,2,-3.87,4.25,2,.08)
for(let i=-2;i<=2;i++)box(room,white,-3.3+i,2,-3.8,.06,2,.09)
for(let y of [1,2,3])box(room,white,-3.3,y,-3.76,4.3,.08,.09)
furnish(bark,-4,.26,-2.1,2.9,.52,3)
box(room,white,-4,.56,-2.1,2.86,.28,2.96,.1)
box(room,0x437e98,-4,.71,-1.67,2.94,.21,2.14,.085)
for(let x of [-4.65,-3.35])box(room,linen,x,.79,-3.13,1.17,.24,.65,.1)
furnish(oak,-1.48,1.22,-3.24,1.42,2.44,1.05)
for(let x of [-1.63,-1.33])box(room,yellow,x,1.3,-2.69,.046,.34,.06)
box(room,0x311f27,3.56,1.95,-3.7,3.38,1.82,.09)
box(room,0x30415a,3.56,1.95,-3.63,3.18,1.62,.07)
furnish(oak,3.56,.36,-3.34,4.15,.72,.79)
box(room,0xd7b490,3.25,.02,.15,4.86,.04,4.29)
box(room,0xb45d3a,3.25,.047,.15,4.56,.02,3.98)
furnish(sofa,3.4,.35,1.77,4,.58,1.36)
box(room,sofa,3.4,.9,2.32,4,.97,.32,.13)
for(let x of [1.58,5.22])box(room,sofa,x,.77,1.77,.38,.55,1.32,.1)
for(let x of [2.21,4.59])box(room,0xf7bf58,x,.99,1.95,.65,.66,.28,.1)
furnish(bark,3.4,.31,-.27,2.3,.57,1.03)
box(room,oak,3.4,.64,-.27,2.44,.1,1.1)
furnish(0x2b5361,-5.1,.54,2.12,1.3,1.08,3.12)
box(room,white,-5.1,1.12,2.12,1.43,.12,3.23)
for(let z of [1.66,2.86])cyl(room,bark,-3.6,.38,z,.37,.76)
for(let x of [.65,5.33]){
 cyl(room,tile,x,.41,-3.24,.34,.82,12,.46)
 for(let j=0;j<7;j++)ell(room,j%2?0x326247:0x68934f,x+.26*cos(j),1.21+.32*sin(j),-3.24+.26*sin(j),.21,.58,.18)
}
bake(room)
let roomPhase=0
function enterHome(){
 houses[0].open=1;houses[0].hinge.rotation.y=PI/2
 releaseMouse();mode='home';save()
 for(let k in keys)keys[k]=false
 if(tool)tool.visible=false
 room.add(avatar);avatar.position.set(0,0,3);avatar.rotation.set(0,0,0)
 $('hud').hidden=true;$('inside').hidden=false
 $('homeTitle').textContent='South Gardens  /  Your house'
 if(fader)smooth(fader.gain,0,.05)
}
function indoorFrame(dt){
 const p=avatar.position,dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),dz=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
 const speed=3.3*dt/max(1,hypot(dx,dz))
 p.x+=dx*speed;p.z+=dz*speed
 for(const b of furniture){
  const hit=pushBox(p.x,p.z,.31,b)
  if(hit){p.x+=hit[0]*hit[2];p.z+=hit[1]*hit[2]}
 }
 p.x=clamp(p.x,-5.53,5.53);p.z=clamp(p.z,-3.52,3.63)
 if(dx||dz)avatar.rotation.y=-atan2(dx,-dz)
 animateHuman(avatar,roomPhase+=dt*10,(dx||dz)?.76:0)
 const aspect=innerWidth/innerHeight,half=max(5.38,6.7/aspect)
 Object.assign(roomCam,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
 roomCam.updateProjectionMatrix();renderer.render(room,roomCam)
}
function leaveHome(){
 scene.add(avatar);sync(foot,0)
 $('inside').hidden=true;$('hud').hidden=false
 for(let k in keys)keys[k]=false
 mode='';lockMouse();lighting();capture()
}
function restoreGarage(){
 for(const [i,id] of showroom.entries())if(owned[id]!==undefined&&!cars.some(c=>c.owned===id)){
  const b=bays[i],a=car(id,palette[owned[id]],b.x,b.z,b.h)
  a.owned=id;a.fuel=100
 }
}
function parkInBay(a){
 const b=bays[a.owned===undefined?bays.length-1:showroom.indexOf(a.owned)]
 if(cars.some(c=>c!==a&&distance(c,b)<4))return false
 Object.assign(a,b,{mode:'parked',rolling:false,v:0,turn:0,slide:0,steer:0,acc:0})
 sync(a,0)
 return true
}
function travelBlocked(){
 if(heat||race||activeJet||player.flight){notify('Finish your run, lose police or land first');return true}
 return false
}
const football=group(scene),ballVelocity=V(),ball=football.position
const ballRadius=.16,ballFloor=.05+ballRadius
const ballCover=mesh(football,new T.SphereGeometry(ballRadius,28,18),std(0xfffafa))
function applyBallFinish(){
 if(gear.goldBall){ballCover.material.color.setHex(0xffba18);ballCover.material.metalness=.62;ballCover.material.roughness=.24}
}
applyBallFinish()
const goldenRatio=(1+Math.sqrt(5))/2
for(const a of [-1,1])for(const b of [-goldenRatio,goldenRatio])for(const v of [V(0,a,b),V(a,b,0),V(b,0,a)]){
 v.normalize()
 const patch=mesh(football,new T.CircleGeometry(.063,5),0x131928)
 patch.position.copy(v).multiplyScalar(ballRadius+.001)
 patch.quaternion.setFromUnitVectors(V(0,0,1),v)
}
const ballShadow=card(scene,shadowMat,center.x,.061,center.z,.57,.57)
ballShadow.rotation.x=-PI/2
// Vista defends the north goal and attacks toward increasing Z.
const rival=human(scene,0xe03036,false,[1,3,2,0])
const jersey=texture(128,160,c=>{
 c.fillStyle='#fffcdf';c.textAlign='center';c.font='900 28px system-ui';c.fillText('VISTA',64,33)
 c.font='900 109px system-ui';c.fillText('9',64,138)
})
card(rival.userData.torso,new T.MeshBasicMaterial({map:jersey,transparent:true}),0,1.24,.158,.31,.38)
const rivalShadow=card(scene,shadowMat,0,.058,0,.91,.68)
rivalShadow.rotation.x=-PI/2
rival.visible=rivalShadow.visible=false
let slideEnd=0,tackleReady=0,slideHeading=0,wonBall=false
function tackling(){
 return clock<slideEnd&&player===foot&&onPitch(foot)&&!heat&&!race&&!restart
}
function tackle(){
 if(clock<tackleReady||restart||heat||race||foot.y||foot.vy||foot.kickUntil>clock)return
 const aim=atan2(ball.x-foot.x,foot.z-ball.z)
 slideHeading=distance(foot,ball)<3.8&&abs(angle(aim-foot.h))<1.1?aim:foot.h
 slideEnd=clock+.44;tackleReady=clock+1.35;wonBall=false
 tone(85,.12,.05)
}
function tackleContact(){
 if(wonBall||ball.y>.74)return
 const x=sin(slideHeading),z=-cos(slideHeading)
 const dx=ball.x-foot.x,dz=ball.z-foot.z,reach=dx*x+dz*z
 if(reach<-.16||reach>1.42||abs(dx*z-dz*x)>.65)return
 wonBall=true
 const steal=distance(rival.position,ball)<2.3
 if(steal)rivalReady=max(rivalReady,clock+.93)
 ballVelocity.set(x*5.6,.65,z*5.6)
 tone(210,.1,.09)
 if(steal)notify('Ball won!',.85)
}
let restart=0,rivalReady=0,rivalTouch=0,rivalStride=0
const keepers=[-1,1].map(side=>{
 const model=human(scene,side<0?0xffa21a:0x21da84,false,side<0?[1,2,1,1]:[0,0,2,0])
 const shadow=card(scene,shadowMat,0,.059,0,1.08,.7)
 shadow.rotation.x=-PI/2
 model.visible=shadow.visible=false
 for(const elbow of model.userData.elbows)ell(elbow,0xf7ffff,0,-.29,-.016,.084,.118,.09)
 return {side,model,shadow,team:side<0?'Vista':'Port Sol'}
})
function guardGoal(k,dt){
 const {model,shadow,side}=k,p=model.position
 model.visible=shadow.visible=rival.visible
 if(!model.visible||restart)return
 const speed=side*ballVelocity.z,range=side*(p.z-ball.z)
 const eta=speed>4?range/speed:Infinity
 const projected=ball.x-center.x+ballVelocity.x*clamp(eta,0,.32)
 // Commit to a dive only in the last quarter second of a shot.
 if(clock>=k.recover&&eta>=0&&eta<.26&&abs(projected)<4.1){
  k.dive=clamp(projected+center.x-p.x,-1,1)
  k.recover=clock+.78
 }
 const time=k.recover-clock
 const stretch=clamp(min((.78-time)/.19,time/.34),0,1)
 const target=center.x+clamp((ball.x-center.x)*.31,-2.75,2.75)
 const before=p.x
 if(time<=0)p.x=approach(p.x,target,dt*3.7)
 else if(time>.55)p.x+=k.dive*dt*2.1
 p.x=clamp(p.x,center.x-3.23,center.x+3.23)
 const lean=k.dive*stretch
 p.y=.06+.18*abs(lean)
 model.rotation.set(0,side<0?PI:0,-side*lean*.98,'YXZ')
 shadow.position.set(p.x,.059,p.z)
 k.phase+=abs(p.x-before)*4
 animateHuman(model,k.phase,min(1,abs(p.x-before)/max(.001,dt*3)))
 const {arms,elbows}=model.userData
 for(let i=0;i<2;i++){
  arms[i].rotation.z=(i?1:-1)*(.61+stretch*1.12)
  arms[i].rotation.x=.42;elbows[i].rotation.x=.7
 }
 // Check the crossing even when a fast shot travels through the keeper in one frame.
 if(speed<=0||range<-.25||range>.44+speed*dt||clock<k.ready)return
 const t=clamp(range/speed,0,dt)
 const dx=ball.x+ballVelocity.x*t-p.x
 if(abs(dx-lean*.55)>.71+.19*stretch||ball.y+ballVelocity.y*t>1.91-.32*abs(lean))return
 k.ready=clock+.65
 ball.z=p.z-side*.5
 ballVelocity.set(dx<0?-6:6,3,-side*max(10,speed*.58))
 tone(245,.15,.11);notify(k.team+' save!',1)
}
function playRival(dt){
 const active=player===foot&&onPitch(foot)&&!heat&&!race
 rival.visible=rivalShadow.visible=active
 if(!active)return
 const p=rival.position,dx=ball.x-p.x,dz=ball.z-p.z,d=hypot(dx,dz)
 const canMove=!restart&&clock>=rivalReady
 const incoming=ballVelocity.z< -6&&dz>0
 const lead=incoming?min(.4,dz/-ballVelocity.z):.12
 const tx=clamp(ball.x+ballVelocity.x*lead,center.x-19.8,center.x+19.8)
 const tz=clamp(ball.z+ballVelocity.z*lead-.54,center.z-27.6,center.z+27.6)
 const reach=hypot(tx-p.x,tz-p.z)
 const stride=canMove?min(reach,dt*(incoming?6.6:5.25)):0
 if(stride){
  p.x+=(tx-p.x)*stride/reach;p.z+=(tz-p.z)*stride/reach
  rivalStride+=stride*3.25
 }
 rivalShadow.position.set(p.x,.058,p.z)
 if(d>.05)rival.rotation.y+=angle(-atan2(dx,-dz)-rival.rotation.y)*min(1,dt*13)
 animateHuman(rival,rivalStride,min(1,stride/(dt*5)))
 if(rivalTouch>clock)rival.userData.legs[0].rotation.x=1.2*sin((rivalTouch-clock)*PI/.36)
 if(!canMove||clock<rivalTouch||ball.y>1.64||distance(p,ball)>.91)return
 if(ballVelocity.length()>10){
  // A block deflects the ball, giving either player a chance to recover it.
  ballVelocity.set(dx>=0?5:-5,2,6)
 }else{
  const goalZ=center.z+28,range=goalZ-ball.z
  const shooting=range<17&&abs(ball.x-center.x)<13
  const aim=center.x+(shooting?2.4*sin(clock*1.3):0)
  const direction=atan2(aim-ball.x,max(.5,range))
  const power=shooting?18:5.8
  ballVelocity.set(sin(direction)*power,shooting?3.5:.5,cos(direction)*power)
 }
 rivalTouch=clock+.36;tone(152,.08,.065)
}
function resetBall(){
 for(const k of keepers){
  k.phase=k.dive=k.recover=k.ready=0
  k.model.position.set(center.x,.06,center.z+k.side*26.9)
  k.model.rotation.set(0,k.side<0?PI:0,0)
  k.shadow.position.set(center.x,.059,k.model.position.z)
 }
 slideEnd=tackleReady=0
 rival.position.set(center.x-3.25,.06,center.z-10)
 rival.rotation.y=PI;rivalReady=clock+2;rivalTouch=0
 ball.set(center.x,ballFloor,center.z)
 ballShadow.position.set(center.x,.061,center.z)
 ballVelocity.set(0,0,0);restart=0
}
resetBall()
function onPitch(a){
 return abs(a.x-center.x)<22.5&&abs(a.z-center.z)<32
}
function kickoff(){
 if(travelBlocked())return
 if(player!==foot){
  const parking=[-11,11,-18,18,-25,25].find(dx=>cars.every(c=>c===player||hypot(c.x-center.x-dx,c.z-stadium.z)>5.6))
  if(parking===undefined)return notify('Parking full   •   Get out first')
  Object.assign(player,{x:center.x+parking,z:stadium.z,h:PI/2,v:0,turn:0,slide:0,steer:0,rolling:false,mode:'parked'})
  sync(player,0);player=foot;seatPlayer();avatar.visible=true
 }
 Object.assign(foot,{x:center.x-.32,z:center.z+1,h:0,v:0,y:0,vy:0,strafe:0})
 cameraHeading=orbit=0;pitchLook=.22;destination=sites.indexOf(stadium)
 resetBall();sync(foot,0);lockMouse()
 notify('You play for Port Sol   •   E Shoot   •   X Slide tackle')
}
function shoot(){
 if(restart||tackling())return
 if(distance(foot,ball)>(gear.touch?2.2:1.65)||ball.y>1.3||foot.y>.4)return notify('Get closer to the ball')
 const dx=sin(foot.h),dz=-cos(foot.h)
 ball.x=foot.x+dx*.64;ball.z=foot.z+dz*.64
 const power=gear.boots?27.5:22
 ballVelocity.set(dx*power,4.2,dz*power)
 foot.kickUntil=clock+.34;tone(115,.12,.14)
}
function playBall(dt){
 if(tackling())tackleContact()
 else slideEnd=0
 playRival(dt)
 for(const keeper of keepers)guardGoal(keeper,dt)
 if(restart){
  if(clock>=restart)resetBall()
  else return
 }
 if(!tackling()&&player===foot&&onPitch(foot)&&foot.y<.3&&ball.y<.65&&distance(foot,ball)<.53&&ballVelocity.length()<9){
  const x=ball.x-foot.x,z=ball.z-foot.z,r=hypot(x,z)||1
  const speed=min(8,hypot(foot.v,foot.strafe)+(gear.touch?.35:1.1))
  ballVelocity.set(speed*x/r,.54,speed*z/r)
 }
 if(!tackling()&&player===foot&&onPitch(foot)&&ballVelocity.z>9&&ball.y<1.65&&distance(foot,ball)<.57&&clock>=(foot.kickUntil||0)){
  ballVelocity.set(ball.x>=foot.x?4:-4,1.6,-5);tone(125,.1)
 }
 if(!ballVelocity.lengthSq())return
 ballVelocity.y-=9.81*dt
 ball.addScaledVector(ballVelocity,dt)
 if(ball.y<=ballFloor){
  ball.y=ballFloor;ballVelocity.y=abs(ballVelocity.y)>.85?-ballVelocity.y*.5:0
  const drag=Math.exp(-1.25*dt)
  ballVelocity.x*=drag;ballVelocity.z*=drag
  if(ballVelocity.length()<.065)ballVelocity.set(0,0,0)
 }
 const x=ball.x-center.x,z=ball.z-center.z
 if(abs(z)>28+ballRadius&&abs(x)<3.66-ballRadius&&ball.y<2.47-ballRadius){
  const team=z<0?0:1
  goals[team]++;paintScores();tone(820,.5)
  notify('GOAL!   •   '+(team?'Vista':'Port Sol')+'   •   '+goals.join(' – '),2)
  restart=clock+2;ballVelocity.set(0,0,0)
 }else{
  if(abs(x)>20-ballRadius){ball.x=center.x+Math.sign(x)*(20-ballRadius);ballVelocity.x*=-.68}
  if(abs(z)>28-ballRadius&&(abs(x)>=3.66-ballRadius||ball.y>=2.47-ballRadius)){
   ball.z=center.z+Math.sign(z)*(28-ballRadius);ballVelocity.z*=-.68
  }
 }
 football.rotation.x+=ballVelocity.z*dt/ballRadius
 football.rotation.z-=ballVelocity.x*dt/ballRadius
 ballShadow.position.set(ball.x,.061,ball.z)
}
function visitGarage(){
 if(travelBlocked())return
 if(player!==foot){
  const a=player
  if(!parkInBay(a))return notify('Bay occupied   •   Move the parked car first')
  player=foot;seatPlayer();avatar.visible=true
  if(a.z===526)Object.assign(foot,{x:a.x+1.91,z:a.z,h:-PI/2})
  else Object.assign(foot,{x:a.x+Math.sign(46-a.x)*(a.id===22?2.7:3.25),z:a.z+(a.id===22?1.88:0),h:-a.h})
 }else Object.assign(foot,{x:46,z:486,h:PI})
 Object.assign(foot,{v:0,strafe:0,vy:0,y:0})
 sync(foot,0);cameraHeading=foot.h;orbit=0;pitchLook=.16;lockMouse()
 destination=sites.indexOf(garage)
 notify('Private garage   •   '+Object.keys(owned).length+' / '+showroom.length+' owned   •   F to drive',4)
}
function goHome(){
 if(travelBlocked())return
 const a=player
 const x=a===foot?home.x:home.x+5.6,z=home.z+1
 if(cars.some(c=>c!==a&&hypot(c.x-x,c.z-z)<(a===foot?3:5.4)))return notify('Driveway occupied   •   Follow the home marker')
 Object.assign(a,{x,z,h:0,v:0,strafe:0,vy:0,y:0,slide:0,turn:0,steer:0})
 cameraHeading=orbit=0;destination=sites.indexOf(home);sync(a,0)
 notify(a===foot?'E to enter your house':'F to get out   •   E to enter your house')
}
function nearestSite(){
 if(player.flight)return
 return sites.find(s=>distance(player,s)<(s.type==='Bank'?6:s.type==='Motors'||s.type==='Home'?10:7))
}
function interact(){
 if(player===foot&&onPitch(foot)&&!heat&&!race)return shoot()
 if(heat)return notify('Lose the patrol first')
 if(race)return notify('Finish the run or press X to cancel')
 const bay=nearbyHangar()
 if(bay)return useHangar(bay)
 const s=nearestSite();if(!s)return notify('Follow the gold arrow to the marker')
 if(s.type==='Home')return player===foot?enterHome():notify('Press F to get out first')
 if(s.type==='Garage')return visitGarage()
 if(s.type==='Stadium')return kickoff()
 if(s.type==='Bank'){
 if(player!==foot)return notify('Park and press F to get out')
 if(s.cool>clock)return notify('Vault resets in '+Math.ceil(s.cool-clock)+'s')
 bank(s);return}
 if(abs(player.v)>3)return notify('Slow down before stopping')
 if(s.type==='Prison')return notify('Port Sol Prison   •   Arrests carry 5–15 seconds and a $25 fine',4)
 if(s.type==='Upgrade')return upgradeShop()
 if(s.type==='Store')return supply()
 if(s.type==='Motors'){shop();return}
 if(player===foot)return notify('Bring a car')
 if(s.type==='Fuel'){
 let amount=min(100-player.fuel,money*4)
 if(amount<=0)return notify(money<.25?'Earn cash to refuel':'Tank full')
 money-=amount*.25;player.fuel+=amount;notify('Refuelled   −$'+(amount*.25).toFixed(2));tone(490);save()
 }else if(s.type==='Repair'){
 if(money<25)return notify('Repairs cost $25')
 repair(player);money-=25;save();tone(755);notify('Rebuilt   −$25')
 }else startRun(s)
}
function visitCity(){
 if(travelBlocked())return
 start()
 const x=islandX-123
 let z=198
 while(cars.some(c=>c!==player&&hypot(c.x-x,c.z-z)<7))z-=8
 Object.assign(player,{x,z,h:0,v:0,turn:0,steer:0,slide:0,bank:0,rolling:false,strafe:0,vy:0,y:0})
 destination=sites.indexOf(cityStops[0])
 sync(player,0);cameraHeading=orbit=0;follow(0)
 notify('Palm Key City   •   9 Upgrades   •   Q Next stop',4)
}
function nextStop(){
 const stops=[sites.filter(s=>!fieldAt(s)),cityStops,emberStops][fieldAt(player)]
 destination=sites.indexOf(stops[(stops.indexOf(sites[destination])+1)%stops.length])
}
const arrivals=[
 {x:east-46,z:south-50,h:0},{x:islandX+42,z:164,h:.38},{x:emberX+30,z:190,h:-.62}
]
function travel(field){
 if(travelBlocked())return
 start()
 let {x,z,h}=arrivals[field]
 while(cars.some(c=>c!==player&&hypot(c.x-x,c.z-z)<6))z-=8
 Object.assign(player,{x,z,h,v:0,turn:0,steer:0,slide:0,bank:0,rolling:false,strafe:0,vy:0,y:0})
 destination=field?sites.indexOf((field===1?cityStops:emberStops)[0]):0
 sync(player,0);cameraHeading=h;orbit=0;follow(0)
 notify(district(x,z)+'   •   '+(field===2?'5 Palm Key   •   M Return':'1–3 / 6–7 / 0 Fly   •   5 '+(field?'Return':'Palm Key')+'   •   M Ember Isle'),4)
}
function visitIsland(){travel(onIsland(player)?0:1)}
// Jets fly the approach. A flying Roadster descends beside the runway.
function visitEmber(){
 if(activeJet)return landJet(2)
 const a=player
 if(!a.flight)return travel(onEmber(a)?0:2)
 if(heat||race)return travelBlocked()
 if(!onEmber(a)){
  Object.assign(a,{x:emberX+30,z:300,h:-.3,v:40,alt:70,lift:0,targetY:70,turn:0,steer:0,bank:0})
  cameraHeading=a.h;orbit=0;destination=sites.indexOf(emberStops[0]);sync(a,0);follow(0)
 }
 a.landing=true;a.pad=null;notify('Landing at Ember Isle',3)
}
function paintIslandMap(c){
 c.save();c.lineCap='round'
 for(const [r,color] of [[260,'#debd82'],[225,'#527359']]){
  c.strokeStyle=color;c.lineWidth=r*2
  c.beginPath();c.moveTo(islandX,-520);c.lineTo(islandX,612);c.stroke()
 }
 c.fillStyle='#acac9e';c.fillRect(islandX-224,-343,181,746)
 c.fillStyle='#414454'
 cityRoads((x,z,w,d)=>c.fillRect(islandX+x-w/2,z-d/2,w,d))
 c.fillStyle='#81868b';c.fillRect(islandX+12,-322,114,560)
 for(const b of hangars){
  c.fillStyle=b.stored?'#76f5ce':'#364b69';c.fillRect(b.x,b.z-24,38,48)
 }
 c.fillStyle='#353948';c.fillRect(islandX-18,-664,36,1420)
 c.fillStyle='#ffeec2'
 for(let z=-644;z<746;z+=40)c.fillRect(islandX-2,z,4,21)
 c.restore()
}
function paintEmberMap(c){
 c.save();c.lineCap='round'
 for(const [r,color] of [[300,'#6b5d5c'],[258,'#4f6b46']]){
  c.strokeStyle=color;c.lineWidth=r*2
  c.beginPath();c.moveTo(emberX,-470);c.lineTo(emberX,590);c.stroke()
 }
 c.strokeStyle='#353948';c.lineWidth=13;c.beginPath();c.arc(crater.x,crater.z,crater.road,0,PI*2);c.stroke()
 emberRoads.forEach(([x,z,w,d],i)=>{c.fillStyle=i===1?'#81868b':'#353948';c.fillRect(emberX+x-w/2,z-d/2,w,d)})
 for(const [r,color] of [[78,'#453a40'],[40,'#6a4a44'],[17,'#ff7a26']]){
  c.fillStyle=color;c.beginPath();c.arc(crater.x,crater.z,r,0,PI*2);c.fill()
 }
 c.fillStyle='#ffeec2'
 for(let z=-644;z<746;z+=40)c.fillRect(emberX-2,z,4,21)
 c.restore()
}
function atlas(){
 show('atlas','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Street map</div><h2>'+district(player.x,player.z)+'</h2><canvas id="atlas" width="1520" height="840" style="width:100%;max-height:61vh;object-fit:contain"></canvas><p><kbd>Q</kbd> '+sites[destination].name+' &nbsp; · &nbsp; <kbd>N</kbd> Back</p>')
 const c=$('atlas').getContext('2d')
 c.fillStyle='#17374b';c.fillRect(0,0,1520,840)
 c.save();const scale=min(1480/(east-islandX+412),820/(south-north+152))
 // West of the halfway point the same window slides over Ember Isle.
 const westView=player.x<(islandX+emberX)/2
 c.translate(760-(westView?emberX+islandX:east+islandX-260)*scale/2,420-(north+south)*scale/2);c.scale(scale,scale);paintIslandMap(c);paintEmberMap(c)
 c.fillStyle='#696047';c.fillRect(west-76,north-76,east-west+152,south-north+152)
 c.fillStyle='#425441';c.fillRect(west-10,north-10,east-west+20,south-north+20)
 c.fillStyle='#313040';c.fillRect(-10,Z-10,MAX+20,MAX+20)
 c.fillStyle='#8e8793'
 for(let r of outerRoads){
  const w=r.horizontal?51:6,h=r.horizontal?6:51
  c.fillRect(r.x-w,r.z-h,2*w,2*h)
 }
 for(let i=0;i<=N;i++){
  c.fillRect(i*pitch-7,Z-7,14,MAX+14);c.fillRect(-7,Z+i*pitch-7,MAX+14,14)
 }
 c.fillStyle='#c1c2c9';c.fillRect(east-60,north,28,south-north)
 c.fillStyle='#252333'
 for(let b of colliders)if(b.w>2&&b.x!==crater.x)c.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d)
 c.textAlign='center';c.font='bold 35px Arial';c.lineWidth=7;c.strokeStyle='#16152a'
 for(let [name,x,z,angle] of [['EMBER ISLE',emberX+190,46,-PI/2],[westView?'':'← EMBER ISLE · 4,000 M',islandX+30,-860,0],[westView?'PALM KEY · 4,000 M →':'',islandX-30,-860,0],['PALM KEY CITY',islandX-158,46,-PI/2],['NORTH RIDGE',340,-407,0],['DUNE BEACH',-48,46,-PI/2],['PORT SOL',316,143,0],['SOUTH GARDENS',348,508,0],['EAST AIRFIELD',east-46,46,-PI/2],['IRON QUAY',1012,184,0],['RED MESA',730,842,0],['EVERGREEN',552,-730,0]]){
  c.save();c.translate(x,z);c.rotate(angle);c.strokeText(name,0,0);c.fillStyle='#fff5cb';c.fillText(name,0,0);c.restore()
 }
 sites.forEach((o,i)=>{
  c.beginPath();c.arc(o.x,o.z,i===destination?19:10,0,PI*2);c.fillStyle=o.color;c.fill();c.stroke()
 })
 const dest=sites[destination]
 c.beginPath();c.setLineDash([10,8]);c.strokeStyle=dest.color;c.lineWidth=4;c.moveTo(player.x,player.z);c.lineTo(dest.x,dest.z);c.stroke()
 c.translate(player.x,player.z);c.rotate(player.h);c.fillStyle='white'
 c.beginPath();c.moveTo(0,-19);c.lineTo(15,16);c.lineTo(0,10);c.lineTo(-15,16);c.closePath();c.fill();c.restore()
}

function speedStrip(){
 if(player===foot||player.damage>=100)return notify('Get a running car first')
 if(heat||race)return notify('Finish your run first')
 if(abs(player.v)>4)return notify('Stop before travelling to the strip')
 const chooseLane=player.id===22||player.id===23||player.spec.bike||player.spec.formula||player.spec.phantom||player.spec.mclaren720
 const lanes=chooseLane?[0,-7,7,-11,11]:[0]
 const lane=lanes.find(offset=>!chooseLane||cars.every(c=>c===player||c.flight||c.z<north||c.z>south||
  abs(c.x-(east-46+offset))>player.spec.width+abs(cos(c.h))*c.spec.width+abs(sin(c.h))*c.spec.length+.6))
 if(lane===undefined)return notify('Runway occupied   •   Clear a lane first')
 Object.assign(player,{x:east-46+lane,z:south-12,h:0,v:0,slide:0,turn:0,steer:0})
 cameraHeading=orbit=0
 notify('East Airfield   •   Hold W for a top speed run',4)
}
function recover(){
 if(heat||race)return notify('Recovery unavailable during a chase or run')
 if(player===foot)return
 if(abs(player.v)>4)return notify('Slow down for recovery')
 let a=player,x=gridX(a.x),z=gridZ(a.z)
 let candidates=[]
 if(fieldAt(a)){
  for(let i=0;i<24;i++)candidates.push([(onEmber(a)?emberX+30:islandX+42),164-i*8,0])
 }else for(let i of [0,1,-1,2,-2,3,-3]){
 candidates.push([x+2.4,clamp(a.z+i*7,north,south),0],[clamp(a.x+i*7,west,east),z+2.4,PI/2])}
 let spot=candidates.find(([x,z])=>cars.every(b=>a===b||hypot(x-b.x,z-b.z)>5.5))
 if(!spot)return notify('Road blocked   •   Find another car')
 let wreck=a.damage>=100
 if(wreck){repair(a);money=max(0,money-25)}
 Object.assign(a,{x:spot[0],z:spot[1],h:spot[2],v:0,slide:0,turn:0,fuel:max(7,a.fuel)})
 save();notify(wreck?'Rebuilt and towed to the road':'Back on the road')
}
function pause(){
 if(touchUI)return touchMenu()
 show('pause','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Paused</div><h2>Road book</h2><p>4 · Parker Solar Probe &nbsp; / &nbsp; 5 · Island airport · R to store after landing &nbsp; / &nbsp; M · Ember Isle<br>8 · Palm Key City &nbsp; / &nbsp; 9 · Upgrade shop<br>1 · F-16 &nbsp; / &nbsp; 2 · Su-57 &nbsp; / &nbsp; 3 · An-225 &nbsp; / &nbsp; 6 · B-2 Spirit (Q drops bombs) &nbsp; / &nbsp; 7 · F-104 &nbsp; / &nbsp; 0 · G700 (H for the cabin) &nbsp; / &nbsp; L · Auto land<br>L · Roadster flight &nbsp; / &nbsp; Space ↑ &nbsp; Shift ↓<br>Z · Soccer stadium &nbsp; / &nbsp; Y · Home &nbsp; / &nbsp; I · Garage &nbsp; / &nbsp; O · Dealership<br>Tab · Inventory &nbsp; / &nbsp; U · Store &nbsp; / &nbsp; K · Wardrobe &nbsp; / &nbsp; V · Speed strip<br>WASD or arrows &nbsp; · &nbsp; Drive and walk<br>Space &nbsp; · &nbsp; Handbrake or jump &nbsp; / &nbsp; Shift &nbsp; · &nbsp; Super sprint<br>F &nbsp; · &nbsp; Enter or exit &nbsp; / &nbsp; E &nbsp; · &nbsp; Interact<br>N · Map &nbsp; / &nbsp; Q · Destination &nbsp; / &nbsp; X &nbsp; · &nbsp; Cancel run or swing pickaxe<br>Mouse · Look on foot / A D · Strafe<br>Drag · Look while driving &nbsp; / &nbsp; C &nbsp; · &nbsp; Camera<br>R &nbsp; · &nbsp; Recovery &nbsp; / &nbsp; T &nbsp; · &nbsp; Change time<br>J &nbsp; · &nbsp; Police chase &nbsp; / &nbsp; B &nbsp; · &nbsp; Look back<br>H &nbsp; · &nbsp; Horn &nbsp; / &nbsp; . (period) &nbsp; · &nbsp; Radio station &nbsp; / &nbsp; G &nbsp; · &nbsp; Graphics &nbsp; / &nbsp; , (comma) &nbsp; · &nbsp; Sound</p><em>Arrest means 5–15 seconds in Port Sol Prison and a $25 fine. Police watch for speeding, theft and property damage.</em><p>Park beside a bank, step out and approach the green ring. Escape by turning corners until the patrol loses sight.</p><p><kbd>P</kbd> Resume</p>')
}
let far=false
function start(){
 if(active)return
 active=true;$('front').hidden=true;$('hud').hidden=false;initAudio();notify('Z Soccer   •   Y Home   •   I Garage   •   O Dealership   •   U Shop   •   Tab Inventory',5)
}
$('play').onclick=start
function startAtDusk(){
 solar=PI+.078;lighting();capture();start();quickChase()
}
$('run').onclick=startAtDusk
function command(code){
 if(sentence)return
 if(mode==='solar'){
  if(['KeyF','Escape','Digit4'].includes(code))exitProbe()
  return
 }
 if(code==='Digit8'&&!mode&&!accident)return visitCity()
 if(code==='Digit9'&&!mode&&!accident&&!travelBlocked()){start();return upgradeShop()}
 if(code==='Digit5'&&!mode&&!accident)return activeJet?landJet(1):visitIsland()
 if(code==='KeyM'&&!mode&&!accident)return visitEmber()
 if(code==='Digit4'&&!mode&&!accident)return startProbe()
 if(mode==='upgrade')return workshopKey(code)
 if(mode==='hangar')return hangarAction(code)
 if((mode==='shop'||mode==='supply')&&jetKeys.includes(code))return openHangar(jetKeys.indexOf(code))
 if(mode==='inventory'){
  if(code==='Tab'||code==='Escape')return closeInventory()
  if(code==='Enter')return selectInventory(selection)
  if(code==='ArrowDown'||code==='ArrowUp'){
   const count=inventoryItems().length
   selection=(selection+count+(code==='ArrowDown'?1:-1))%count
   inventory()
  }
  return
 }
 if(code==='Tab'&&active&&player!==activeJet&&!accident&&(!mode||mode==='home')){
  inventoryOrigin=mode;selection=supplies.some(i=>quantity(i.id))?0:max(0,inventoryTools().findIndex(i=>i.id===equipped))
  return inventory()
 }
 if(mode==='home'){
  if(code==='KeyE'||code==='Escape')leaveHome()
  else if(code==='KeyR'){solar=.38;save();tone(685);$('homeTitle').textContent='Good morning  /  Progress saved'}
  return
 }
 if(!active){if(jetKeys.includes(code))return launchJet(jetKeys.indexOf(code));if(code==='KeyZ')return startPagani();if(code==='KeyL')return startFlight();if(code==='KeyJ'){startAtDusk()}else if(['Enter','Space','KeyW'].includes(code))start();return}
 if(accident){if(code==='Enter'||code==='KeyR')respawn();return}
 if(mode==='atlas'){
  if(code==='KeyQ'){nextStop();atlas()}
  else if(['Escape','KeyN','KeyP'].includes(code))show('')
  return
 }
 if(mode==='look')return dress(code)
 if(mode==='vault')return vaultKey(code)
 if(mode==='supply'){
  if(['Escape','KeyU','KeyP'].includes(code))return show('')
  if(code==='Enter')return buyGear()
  if(code==='ArrowLeft'||code==='ArrowRight')return changeCategory(category+(code==='ArrowRight'?1:-1))
  if(code==='ArrowUp'||code==='ArrowDown'){
   const list=catalog(),next=(list.indexOf(stock[gearIndex])+(code==='ArrowDown'?1:-1)+list.length)%list.length
   gearIndex=stock.indexOf(list[next]);supply()
  }
  return
 }
 if(mode==='shop'){
 if(code==='Escape')return show('')
 if(code==='Enter')return buy()
 let delta=+(code==='ArrowDown')-+(code==='ArrowUp')
 shopIndex=showroom[(showroom.indexOf(shopIndex)+delta+showroom.length)%showroom.length]
 if(delta)tint=owned[shopIndex]??tint
 tint=(tint+(code==='ArrowRight')-(code==='ArrowLeft')+8)%8
 return shop()
 }
 if(code==='Escape'||code==='KeyP')return mode?show(''):pause()
 if(mode)return
 if(player===activeJet){
  if(code==='KeyH'&&activeJet.cabin){activeJet.holdView=!activeJet.holdView;return}
  if(activeJet.spec.cargo){
   const a=activeJet
   if(code==='KeyH'){a.holdView=!a.holdView;return}
   if(code==='KeyQ'&&a.phase==='Runway'&&!a.transfer&&!a.direction&&a.previous!==foot){
    const vehicle=!a.transport
    if(a.transport)releaseVehicle(a,false)
    stageCargo(a,vehicle)
    return
   }
  }
  if(code==='KeyR')return storeLandedJet()
  if(code==='KeyQ'&&activeJet.spec.bomber)return releaseBomb(activeJet)
  if(code==='KeyE'&&activeJet.spec.cargo)return cargoAction(activeJet)
  if(code==='KeyL')return landJet()
  if(code==='KeyF'||jetKeys.includes(code))return activeJet.v===0?exitJet():notify('5 Palm Key · M Ember Isle · L East · Wait for a full stop')
  if(!['KeyC','KeyT','KeyG','Comma','KeyN'].includes(code))return
 }
 if(jetKeys.includes(code))return launchJet(jetKeys.indexOf(code))
 if(player.flight&&['KeyF','KeyV','KeyR','KeyJ','KeyE'].includes(code))return notify('Press L to land first')
 switch(code){
 case 'KeyZ':kickoff();break
 case 'KeyY':goHome();break
 case 'KeyI':visitGarage();break
 case 'KeyO':
  if(!travelBlocked())shop()
  break
 case 'KeyL':flightToggle();break
 case 'Space':
  if(player===foot&&!tackling()){
   if(!foot.y&&!foot.vy){foot.vy=gear.springs?11:8.35;foot.airJump=false}
   else if(gear.doubleJump&&foot.y>0&&!foot.airJump){foot.vy=8.35;foot.airJump=true;tone(620,.12)}
  }
  break
 case 'KeyU':
  if(heat||race)return notify('Finish your run or lose the patrol to shop')
  supply();break
 case 'KeyK':draft=outfit.slice();field=0;wardrobe();break
 case 'KeyJ':quickChase();break
 case 'KeyF':switchCar();break
 case 'KeyE':interact();break
 case 'KeyQ':nextStop();break
 case 'KeyV':speedStrip();break
 case 'KeyN':atlas();break
 case 'KeyR':recover();break
 case 'KeyH':if(player===foot&&!race)swingPick();break
 case 'KeyX':if(race){race=null;notify('Run cancelled')}else if(player===foot){if(onPitch(foot))tackle();else swingPick()};break
 case 'KeyT':solar=night>.5?.08:sin(solar)>.48?4.5:1.35;lighting();capture();break
 case 'KeyC':far=!far;break
 case 'Period':if(player!==foot)changeStation();break
 case 'KeyG':quality=1-quality;wetLevel.value=quality;resize();notify(quality?'Full reflections':'Performance mode');break
 case 'Comma':muted=!muted;if(mixBus)smooth(mixBus.gain,muted?0:1);notify(muted?'Muted':'Sound on');break
 }
}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey)return
 if(/^(Key|Digit|Arrow|Space|Period|Comma)/.test(e.code))setTouch(false)
 if(['Space',...dirs].includes(e.code)||active&&e.code==='Tab'||(mode==='supply'||mode==='inventory')&&e.code==='Enter')e.preventDefault()
 if(!e.repeat)command(e.code)
 if(!mode||mode==='home'||mode==='solar')keys[e.code]=true
})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('blur',()=>{for(let k in keys)keys[k]=false;if(active&&!mode&&!accident)pause()})
let pitchLook=.16
const screenCanvas=$('screen')
function releaseMouse(){
 if(document.pointerLockElement===screenCanvas)document.exitPointerLock()
}
function lockMouse(){
 if(touchUI||mode||!active||player!==foot||document.pointerLockElement)return
 try{screenCanvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
screenCanvas.onclick=lockMouse
document.addEventListener?.('pointerlockchange',()=>{
 if(mode||player!==foot)releaseMouse()
})
function look(dx,dy){
 if(mode||!active)return
 if(player===foot){
 foot.h=angle(foot.h+dx*.00265)
 pitchLook=clamp(pitchLook+dy*.0024,-.99,1.17)
 }else orbit+=dx*.008
}
function mouseLook(e){
 if(touchUI)return
 if(e.buttons&1||player===foot&&document.pointerLockElement===screenCanvas)look(e.movementX,e.movementY)
}
addEventListener('mousemove',mouseLook)
// Touch controls feed the same key state and commands as the keyboard. The
// stick writes fractional values, so steering and walking are analog.
let touchUI=false,touchMode=''
const fingers=new Map(),stickReach=62
const flying=c=>c==='jet'||c==='hover',driven=c=>c==='car'||flying(c),walking=c=>c==='foot'||c==='soccer'
// Phones show only what the moment needs. The rest waits behind the ••• button,
// which closes itself a few seconds after the last tap.
let phone=false,drawerUntil=0,landUntil=0
const drawer=()=>!phone||clock<drawerUntil,slow=()=>!phone||abs(player.v)<4||player.damage>=100||!player.fuel
// Each pad returns its label for a context, or a falsy value to stay hidden.
const pads=[
 ['More','menuPad',c=>phone&&(driven(c)||walking(c))&&'•••'],
 ['KeyP','menuPad',c=>c!=='home'&&c!=='solar'&&'☰'],
 ['KeyF','smallPads',c=>c==='car'?slow()&&'Exit':c==='solar'&&'Return'],
 ['KeyR','smallPads',c=>c==='home'&&'Rest'],
 ['KeyH','smallPads',c=>drawer()&&(c==='car'?'Horn':phone&&c==='jet'&&(activeJet.cabin?'Cabin':activeJet.spec.cargo&&'Cargo view'))],
 ['Period','smallPads',c=>drawer()&&(c==='car'||c==='hover')&&'Radio'],
 ['KeyC','smallPads',c=>drawer()&&(driven(c)||walking(c))&&'Camera'],
 ['KeyB','smallPads',c=>(phone?heat||c==='jet'&&bombs.length:driven(c)||walking(c)&&heat)&&'Look back'],
 ['KeyQ','smallPads',c=>c==='jet'&&activeJet.spec.bomber&&activeJet.phase==='Flight'&&'Bomb · '+activeJet.rounds],
 ['KeyX','midPads',c=>c==='soccer'?'Tackle':c==='foot'&&equipped&&'Swing'],
 ['KeyE','midPads',c=>c==='soccer'?'Shoot':c==='home'&&'Leave'],
 ['ShiftLeft','midPads',c=>flying(c)?'Descend':walking(c)?'Sprint':c==='car'&&gear.nitro&&'Nitro'],
 ['Space','midPads',c=>flying(c)?'Climb':walking(c)?'Jump':c==='car'&&'Drift'],
 ['KeyS','bigPads',c=>driven(c)&&'Brake'],
 ['KeyW','bigPads',c=>driven(c)&&'Gas']
].map(([code,row,label])=>({code,row,label,text:''}))
const padCode=new Map([['Esc','Escape'],['Space','Space'],['Tab','Tab'],['1–3 / 6–7 / 0','Jets']])
const phrases=[
 [/^Z Soccer.*/,'Tap ☰ for shops, cars, jets and soccer'],
 [/Hold W to load/g,'Hold GAS to load'],[/Hold W\b/g,'Hold GAS'],[/Hold S\b/g,'Hold BRAKE'],[/W Load and take off/,'GAS Load and take off'],
 [/W \/ S thrust/,'GAS / BRAKE thrust'],[/A \/ D steer/,'Stick steers'],[/W \/ S &nbsp; THROTTLE/,'GAS / BRAKE'],
 [/F to leave or R for recovery/,'EXIT, or ☰ to recover'],[/press X to cancel/g,'cancel it from ☰'],
 [/Hold B to follow/,'Hold LOOK BACK to follow'],[/Land with L\b/,'Land'],[/Press L to land first/,'Land first'],
 [/(Press )?E to finish unloading/,'Finish unloading'],[/Unload your vehicle with E before/,'Unload your vehicle before'],
 [/E to fly/,'Tap to fly'],[/E Load freight/,'Load freight'],[/   •   (U|Tab)$/,'   •   ☰'],
 [/E Shoot   •   X Slide tackle/,'Walk into the ball to dribble'],[/F to (drive|exit)/,'Exit when stopped'],
 [/E to enter your house/,'Tap to enter your house'],[/(Home · )?F to get out/,'Tap EXIT to get out'],[/[Pp]ress F to get out/,'tap EXIT'],
 [/9 Upgrades   •   Q Next stop/,'Walk or drive to a marker'],[/1–3 \/ 6–7 \/ 0 Fly.*/,'☰ to fly or travel'],[/5 Palm Key   •   M Return/,'☰ to travel'],
 [/5 Palm Key · M Ember Isle · L East · Wait/,'Pick a landing field · Wait'],[/\d to fly again/,'☰ Jets to fly again'],
 [/SHIFT · NITRO/,'NITRO'],[/Hold Shift to sprint/,'Hold SPRINT to run'],[/Hold Shift while/,'Hold NITRO while'],
 [/Press Space again/,'Tap JUMP again'],[/X breaks glass/,'SWING breaks glass'],[/ with E at/,' at'],[/Press Tab to use/,'Use it from ☰ Inventory'],
 [/Tab · /g,''],[/ with [UO]\b/g,''],[/ · Press \d to fly/g,''],[/(Buy once and press|Press) \d in free roam to fly anytime/,'Fly anytime from ☰ Jets once you own it'],
 [/Swing with X on foot or H on the pitch\./,'Tap SWING on foot.'],[/Wear it · Enter/,'Wear it'],[/Port Sol 10 · 1/,'Port Sol 10'],
 [/Use arrow keys or WASD from left to right/,'Tap the arrows in order from left to right']
]
function touchWords(s){
 if(touchUI)for(const [from,to] of phrases)s=s.replace(from,to)
 return s
}
// Turn "[key] label" hints into buttons. Keys already covered by a pad are dropped.
function touchHtml(s,panel=false){
 if(!touchUI)return s
 return touchWords(s).replace(/<kbd>(.*?)<\/kbd>(?:\s|&nbsp;)*([^<]*)/g,(all,key,label)=>{
  const code=padCode.get(key)||(/^[A-Z]$/.test(key)?'Key'+key:/^\d$/.test(key)?'Digit'+key:'')
  if(!code||!panel&&(code==='Space'||'WASD'.includes(key)||pads.some(p=>p.text&&p.code===code)))return ''
  label=label.replace(/(\s|&nbsp;|·)+$/,'')
  if(!panel&&player.flight){
   // The Roadster lands where it is. Only jets choose an airfield.
   if(player!==activeJet&&code==='Digit5')return ''
   if(player===activeJet?/^(Palm Key|East|Ember Isle)$/.test(label):label==='East')label=player===activeJet?'Land · '+label:'Land here'
  }
  return '<button data-key="'+code+'">'+(label||key)+'</button> '
 }).trim()
}
function touchMenu(){
 const jet=player===activeJet
 const groups=[
  ['',[['KeyP','Resume'],['KeyN','Map'],...jet?[]:[['Tab','Inventory']],
   ...!jet&&race?[['KeyX','Cancel run']]:[],...!jet&&player!==foot?[['KeyR','Recover car']]:[],...!jet&&player.id===14?[['KeyL',player.flight?'Land Roadster':'Fly Roadster']]:[]]],
  ...jet?[]:[
   ['Shops',[['KeyO','Car dealer'],['Digit9','Upgrades'],['KeyU','Sol Supply'],['Jets','Jets'],['KeyK','Wardrobe']]],
   ['Go to',[['KeyI','Garage'],['KeyY','Home'],['Digit8','Palm Key City'],['Digit5',onIsland(player)?'Fly to mainland':'Island airport'],['KeyM',onEmber(player)?'Fly to mainland':'Ember Isle']]],
   ['Play',[['KeyJ','Police chase'],['KeyZ','Soccer'],['KeyV','Speed strip'],['Digit4','Solar probe']]]],
  ['Settings',[['KeyT','Time of day'],['KeyG',quality?'Faster graphics':'Full graphics'],['Comma',muted?'Sound on':'Mute']]]
 ]
 show('pause','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Paused</div><h2>Menu</h2>'+
  groups.map(([title,items])=>(title?'<h3 class="menuTitle">'+title+'</h3>':'')+'<div class="menuGrid">'+
   items.map(([code,label])=>'<button data-key="'+code+'">'+label+'</button>').join('')+'</div>').join('')+
  '<p>Drag the scene to look around. The stick steers, walks and banks. Tap the map to see the whole city.</p>'+
  '<em>Arrest means 5–15 seconds in Port Sol Prison and a $25 fine.</em>')
}
function press(code){
 if(code==='More'){drawerUntil=clock<drawerUntil?0:clock+5;return}
 if(code==='Land'){landUntil=clock+6;return}
 if(clock<drawerUntil)drawerUntil=clock+5
 if(mode==='pause'){
  show('')
  if(code==='KeyP')return
 }
 if(code==='Jets')return openHangar()
 command(code)
}
function setTouch(on){
 if(touchUI===on)return
 touchUI=on;fingers.clear();touchMode=''
 for(const k in keys)keys[k]=false
 document.body.classList.toggle('touch',on);fitPhone()
 if(on)releaseMouse()
 else $('touch').hidden=true
}
// The short side tells a phone from a tablet whichever way it is held.
function fitPhone(){
 phone=touchUI&&min(innerWidth,innerHeight)<=500
 document.body.classList.toggle('phone',phone)
 for(const p of pads)if(p.el&&['KeyF','KeyQ','KeyB'].includes(p.code)){
  const row=$(phone?'midPads':'smallPads')
  if(p.el.parentElement!==row)row.prepend(p.el)
 }
}
addEventListener('resize',fitPhone)
function touchContext(){
 if(!active||accident||sentence)return ''
 if(mode)return mode==='home'||mode==='solar'?mode:''
 if(player===foot)return onPitch(foot)?'soccer':'foot'
 return player===activeJet?'jet':player.flight?'hover':'car'
}
function stickKeys(x,y,c){
 keys.KeyD=max(0,x);keys.KeyA=max(0,-x)
 if(!driven(c)){keys.KeyS=max(0,y);keys.KeyW=max(0,-y)}
}
function touchFrame(){
 if(!touchUI)return
 const c=touchContext()
 if(c!==touchMode){
  touchMode=c;$('touch').hidden=!c;drawerUntil=landUntil=0
  for(const k in keys)keys[k]=false
 }
 for(const p of pads){
  const text=c&&p.label(c)||''
  if(p.text!==text){
   if(!text)keys[p.code]=false
   p.text=p.el.textContent=text;p.el.hidden=!text
  }
 }
 if(!c)return
 for(const f of fingers.values()){
  if(f.pad){if(f.pad.text)keys[f.pad.code]=true;if(clock<drawerUntil)drawerUntil=clock+5}
  else if(f.stick){
   const dx=(f.x-f.x0)/stickReach,dy=(f.y-f.y0)/stickReach,r=hypot(dx,dy)
   const k=r<.12?0:min(1,(r-.12)/.88)/r
   stickKeys(dx*k,dy*k,c)
  }
 }
}
function drawStick(f){
 const base=$('stick').style,knob=$('knob').style
 if(!f){base.left=base.top=base.bottom=knob.transform='';return}
 const dx=f.x-f.x0,dy=f.y-f.y0,k=min(1,stickReach/(hypot(dx,dy)||1))
 const half=$('stick').offsetWidth/2
 base.left=f.x0-half+'px';base.top=f.y0-half+'px';base.bottom='auto'
 knob.transform='translate('+dx*k+'px,'+dy*k+'px)'
}
function touchStart(e){
 setTouch(true);liftFingers(e)
 for(const t of e.changedTouches){
  const button=t.target.closest('[data-key]'),native=t.target.closest('#overlay,#front')
  // Panels keep native taps and scrolling, except for the timed vault keys.
  if(native&&button?.dataset.now==null)continue
  e.preventDefault()
  const f={x:t.clientX,y:t.clientY,x0:t.clientX,y0:t.clientY}
  if(button){
   f.button=true;f.pad=pads.find(p=>p.el===button)
   f.pad?.el.classList.add('down')
   press(button.dataset.key)
  }else if(t.target.id==='stickZone'&&![...fingers.values()].some(o=>o.stick)){f.stick=true;drawStick(f)}
  fingers.set(t.identifier,f)
 }
}
function touchMove(e){
 for(const t of e.changedTouches){
  const f=fingers.get(t.identifier)
  if(!f)continue
  e.preventDefault()
  // Sliding off a held pad also turns the view, so you can steer a sprint.
  if(!f.stick&&(!f.button||f.pad&&player===foot))look((t.clientX-f.x)*2,(t.clientY-f.y)*2)
  f.x=t.clientX;f.y=t.clientY
  if(f.stick)drawStick(f)
 }
}
function touchEnd(e){
 // iOS suspends audio in the background and only resumes it from a touch end.
 if(audio&&audio.state!=='running')audio.resume()
 liftFingers(e)
}
// Release everything no longer on the glass, including touches whose end was lost.
function liftFingers(e){
 const down=new Set([...e.touches].map(t=>t.identifier))
 for(const [id,f] of fingers){
  if(down.has(id))continue
  fingers.delete(id)
  if(f.pad){f.pad.el.classList.remove('down');keys[f.pad.code]=false}
  if(f.stick){stickKeys(0,0,touchMode);drawStick()}
 }
}
function initTouch(){
 for(const p of pads){
  p.el=document.createElement('button')
  p.el.hidden=true
  p.el.dataset.key=p.code
  $(p.row).append(p.el)
 }
 for(const [type,fn] of [['touchstart',touchStart],['touchmove',touchMove],['touchend',touchEnd],['touchcancel',touchEnd]])document.addEventListener(type,fn,{passive:false})
 // A tablet trackpad sends mouse events, which act as one more finger.
 const asTouch=(e,held=true)=>{
  const t={identifier:'mouse',target:e.target,clientX:e.clientX,clientY:e.clientY}
  const others=[...fingers.keys()].filter(id=>id!=='mouse').map(identifier=>({identifier}))
  return {changedTouches:[t],touches:held?[...others,t]:others,preventDefault(){}}
 }
 addEventListener('mousedown',e=>touchUI&&touchStart(asTouch(e)))
 addEventListener('mousemove',e=>touchUI&&touchMove(asTouch(e)))
 addEventListener('mouseup',e=>touchUI&&touchEnd(asTouch(e,false)))
 // Safari ignores user-scalable, so block pinch zoom here.
 document.addEventListener('gesturestart',e=>e.preventDefault())
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return
  save()
  if(active&&!mode&&!accident&&!sentence)pause()
 })
 setTouch(matchMedia('(pointer:coarse)').matches)
 $('more').onclick=()=>$('front').classList.toggle('all')
}
if(globalThis.matchMedia)initTouch()
// Drop to the lighter renderer once if a tablet cannot hold a playable rate.
let paceTime=-3,paceFrames=0,paceChecked=false
function checkPace(elapsed){
 if(!touchUI||paceChecked||!quality||elapsed>.5)return
 paceTime+=elapsed
 if(paceTime<=0)return
 paceFrames++
 if(paceTime<4)return
 if(paceFrames/paceTime<32){paceChecked=true;command('KeyG')}
 paceTime=paceFrames=0
}
// Ease the resolution down a little when a screen cannot hold a smooth rate, and
// put it back if that turns out not to be what was slow.
let easeTime=-3,easeFrames=0,slowSpells=0,lastRate=0,eased=false
function easeResolution(elapsed){
 if(eased||!quality||elapsed>.5)return
 easeTime+=elapsed
 if(easeTime<=0)return
 easeFrames++
 if(easeTime<2)return
 const rate=easeFrames/easeTime
 easeTime=easeFrames=0
 if(lastRate){
  if(rate<lastRate*1.04){eased=true;sharpness=min(1.35,sharpness+.175);resize();return}
  lastRate=0
 }
 slowSpells=rate<50?slowSpells+1:0
 if(slowSpells<2)return
 slowSpells=0
 if(min(devicePixelRatio,sharpness)<=1){eased=true;return}
 lastRate=rate;sharpness=max(1,sharpness-.175);resize();easeTime=-.5
}
const routeRing=new T.Mesh(new T.RingGeometry(2.92,3.06,64),new T.MeshBasicMaterial({color:0xffcc44,side:T.DoubleSide}))
routeRing.rotation.x=-PI/2;scene.add(routeRing)
for(let s of sites){
 let g=group(scene,s.x,.15,s.z)
 let mat=new T.MeshBasicMaterial({color:s.color,transparent:true,opacity:.84,side:T.DoubleSide})
 let marker=mesh(g,new T.RingGeometry(2.21,2.38,48),mat);marker.rotation.x=-PI/2;marker.castShadow=false
 let arrow=mesh(g,new T.OctahedronGeometry(.49),mat,0,2.63,0);arrow.scale.y=1.56;arrow.castShadow=false;s.marker=g
}
const nav=$('map').getContext('2d')
function map(dest){
 let x=player.x,z=player.z,k=1.07,a=-cameraHeading-(keys.KeyB?PI:0)
 nav.setTransform(1,0,0,1,190,190);nav.fillStyle='#14475b';nav.fillRect(-190,-190,380,380)
 nav.save();nav.rotate(a);nav.scale(k,k);nav.translate(-x,-z)
 if(abs(x-islandX)<520)paintIslandMap(nav)
 if(abs(x-emberX)<560)paintEmberMap(nav)
 nav.fillStyle='#625b45';nav.fillRect(west-76,north-76,east-west+152,south-north+152)
 nav.fillStyle='#464e3a';nav.fillRect(west-12,north-12,east-west+24,south-north+24)
 nav.fillStyle='#85838d'
 for(let r of outerRoads)if(abs(x-r.x)<235&&abs(z-r.z)<235){
  const w=r.horizontal?55:9,h=r.horizontal?9:55
  nav.fillRect(r.x-w,r.z-h,2*w,2*h)
 }
 nav.fillStyle='#b5aba6';nav.fillRect(east-62,north,32,south-north)
 nav.fillStyle='#242435';nav.fillRect(-14,Z-12,MAX+26,MAX+24)
 nav.fillStyle='#777383'
 for(let i=0;i<=N;i++){
 nav.fillRect(i*pitch-9,Z-9,18,MAX+18)
 nav.fillRect(-9,Z+i*pitch-9,MAX+18,18)}
 nav.fillStyle='#15152588'
 for(let b of colliders)if(b.w>2&&b.x!==crater.x&&abs(b.x-x)<218&&abs(b.z-z)<218)nav.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2)
 nav.restore()
 function dot(o,r,color,edge=false){
 let dx=(o.x-x)*k,dy=(o.z-z)*k,d=hypot(dx,dy)
 if(d>171&&!edge)return
 let f=min(1,169/(d||1)),u=(dx*cos(a)-dy*sin(a))*f,v=(dx*sin(a)+dy*cos(a))*f
 nav.beginPath();nav.arc(u,v,r,0,PI*2);nav.fillStyle=color;nav.fill();nav.strokeStyle='#101220';nav.lineWidth=2;nav.stroke()
 }
 for(let s of sites)dot(s,7,s.color)
 for(let c of cars)if(c!==player&&!onDuty(c))dot(c,3,'#bdbbc8')
 for(let c of cars)if(onDuty(c)){
  const d=distance(c,player),chasing=c.mode==='cop'
  if(!chasing&&d>161)continue
  let dx=(c.x-x)*k,dz=(c.z-z)*k,f=min(1,166/(d*k||1))
  nav.save();nav.translate((dx*cos(a)-dz*sin(a))*f,(dx*sin(a)+dz*cos(a))*f)
  nav.fillStyle=chasing&&sin(clock*9)>0?'#ff3748':'#1966ef'
  nav.strokeStyle='white';nav.lineWidth=2;nav.beginPath()
  nav.moveTo(-10,-10);nav.lineTo(10,-10);nav.lineTo(9,3);nav.lineTo(0,12);nav.lineTo(-9,3);nav.closePath();nav.fill();nav.stroke()
  nav.fillStyle='white';nav.fillRect(-5,-4,10,3);nav.restore()
 }
 if(dest){dot(dest,16,'#fff',true);dot(dest,11,dest.color||'#ffbb33',true)}
 nav.rotate(player.h-cameraHeading-(keys.KeyB?PI:0));nav.fillStyle='white';nav.beginPath();nav.moveTo(0,-17);nav.lineTo(13,14);nav.lineTo(0,9);nav.lineTo(-13,14);nav.closePath();nav.fill();nav.stroke()
}
function html(id,s){s=touchHtml(s);if($(id)._text!==s){$(id)._text=s;$(id).innerHTML=s}}
// Phone readouts: the speed, plus fuel and bodywork only once they matter.
function phoneSpeed(a,driving){
 if(!driving)return ''
 const low=[a.fuel<25&&'FUEL '+Math.ceil(a.fuel)+'%',a.damage>40&&'BODY '+Math.ceil(100-a.damage)+'%',gear.nitro&&!a.flight&&nitro>.1&&nitro<2.9&&'NITRO '+Math.round(nitro/3*100)+'%'].filter(Boolean)
 return '<strong>'+Math.round(abs(a.v)*3.6)+'</strong> <small>KM/H</small>'+(low.length?'<br><small><em>'+low.join(' · ')+'</em></small>':'')
}
function phoneFlight(a,html){
 html('stats',a.phase.toUpperCase())
 html('speed','<strong>'+Math.round(a.v*3.6)+'</strong> <small>KM/H</small> &nbsp; <strong>'+Math.round(a.alt)+'</strong> <small>M</small>')
 html('guide',a.spec.cargo?a.direction?(a.direction>0?'Loading':'Unloading')+' · '+Math.round(100*(a.direction>0?a.transfer:6.8-a.transfer)/6.8)+'%':a.cargo?'Cargo on board':'':'')
 if(a.phase==='Flight'&&clock>landUntil)html('hint',(a.cargo&&!a.transport?'<kbd>E</kbd> Drop pallet ':'')+'<button data-key="Land">Land at…</button>')
 if(a.island&&a.phase==='Parked')html('hint','<kbd>F</kbd> Exit aircraft &nbsp; <kbd>R</kbd> Store in hangar')
}
function hud(){
 let a=player,s=nearestSite(),driving=a!==foot,r=race,dest=heat?null:r?r.points[r.index]:sites[destination],hint=''
 if(clock>noticeUntil)$('toast').textContent=''
 if(a===activeJet){
  const stopped=a.v===0
  // Phones replace most of these lines, so write each one once at the end.
  const lines={},set=phone?(id,text)=>{lines[id]=text}:html
  const field=airfields[a.field].name
  set('stats',field.toUpperCase()+' &nbsp; / &nbsp; '+a.phase.toUpperCase())
  set('speed',a.spec.name+'<br><strong>'+Math.round(a.v*3.6)+'</strong> KM/H<br><em>'+Math.round(a.alt)+' m</em> ALTITUDE')
  set('hint',a.phase==='Flight'?'<kbd>A D</kbd> Turn · <kbd>Space</kbd> Climb · <kbd>Shift</kbd> Descend · <kbd>5</kbd> Palm Key · <kbd>M</kbd> Ember Isle · <kbd>L</kbd> East':a.phase==='Runway'?'<kbd>W</kbd> Hold for takeoff · <kbd>S</kbd> Brake':stopped?'<kbd>F</kbd> Exit aircraft':'Automatic landing · '+field)
  set('guide',stopped?'<kbd>F</kbd> Exit aircraft':'<kbd>C</kbd> Camera · <kbd>B</kbd> Look back')
  set('radio',a.cabin?'<kbd>H</kbd> '+(a.holdView?'Outside':'Cabin'):a.phase==='Flight'?'W / S &nbsp; THROTTLE':a.spec.short)
  if(a.spec.bomber&&a.phase==='Flight')set('guide','<kbd>Q</kbd> Drop bomb · '+a.rounds+' remaining · 40 m minimum')
  if(a.spec.cargo){
   const load=a.transport?a.previous.spec.name:a.loads.length+(a.loads.length===1?' pallet':' pallets')
   set('radio','<kbd>H</kbd> '+(a.holdView?'Outside':'Cargo camera'))
   set('guide',a.direction?(a.direction>0?'Loading':'Unloading')+' · '+Math.round(100*(a.direction>0?a.transfer:6.8-a.transfer)/6.8)+'%':a.cargo?'On board · '+load:a.phase==='Runway'?'Ready · '+load:'Hold empty')
   if(stopped&&a.direction)hint='Cargo moving · Please wait'
   else if(stopped&&a.phase==='Runway'&&!a.transfer)hint=(a.previous!==foot?'<kbd>Q</kbd> '+(a.transport?'Pallets':'Your vehicle')+' · ':'')+'<kbd>E</kbd> Load · <kbd>W</kbd> Load & fly'
   else if(stopped&&a.cargo)hint='<kbd>E</kbd> Unload · '+(a.phase==='Runway'?'<kbd>W</kbd> Take off':field)
   else if(stopped&&a.phase==='Parked')hint='<kbd>F</kbd> '+(a.transport?'Drive unloaded vehicle':'Exit aircraft')
   else if(a.phase==='Flight'&&a.cargo)hint=(a.transport?'Vehicle secured':'<kbd>E</kbd> Drop pallet')+' · <kbd>Space</kbd> Climb · <kbd>Shift</kbd> Descend · <kbd>5</kbd> Palm Key · <kbd>M</kbd> Ember Isle · <kbd>L</kbd> East'
   if(hint)set('hint',hint)
  }
  if(a.island&&a.phase==='Parked')set('guide','<kbd>R</kbd> Store in H0'+(aircraft.indexOf(a.spec)+1)+' · <kbd>F</kbd> Exit')
  if(phone)phoneFlight(a,set)
  set('target',String((Math.round(a.h*180/PI)%360+360)%360).padStart(3,'0')+'°')
  for(const id in lines)html(id,lines[id])
  $('target').hidden=phone;routeRing.visible=false;map(null);return
 }
 html('stats','<b>$'+Math.floor(money).toLocaleString()+'</b>'+(heat?'<em>'+('◆ '.repeat(heat))+(loot?' $'+loot+' BAG':'')+'</em>':phone?'':district(a.x,a.z).toUpperCase()))
 html('speed',phone?phoneSpeed(a,driving):driving?'<small id="tuner">♪ '+stationName()+' &nbsp;<kbd>.</kbd></small><br>'+(gear.nitro&&!a.flight?'<small>SHIFT · NITRO '+Math.round(nitro/3*100)+'%</small><br>':'')+a.spec.name+'<br><small><em>'+(a.v<-.4?'R':a.gear||1)+'</em> &nbsp; '+(a.damage>=100||!a.fuel?'OFF':Math.round((a.rpm||850)/50)*50+' RPM')+'</small><br><strong>'+Math.round(abs(a.v)*3.6)+'</strong> <small>KM/H</small><br><small><em>FUEL '+Math.ceil(a.fuel)+'%</em> &nbsp; BODY '+Math.ceil(100-a.damage)+'%</small>':hypot(a.v,a.strafe)>6?'<em>SUPER SPRINT</em><br><strong>'+Math.round(hypot(a.v,a.strafe)*3.6)+'</strong> <small>KM/H</small>':'<kbd>K</kbd> Wardrobe<br><kbd>Space</kbd> Jump<br><kbd>Shift</kbd> Super sprint')
 if(!driving&&closestCar())hint='<kbd>F</kbd> Take '+closestCar().spec.name
 if(s&&!heat&&!r){
 hint=s.type==='Bank'&&driving?'<kbd>F</kbd> Exit to rob the bank':'<kbd>E</kbd> '+({Bank:s.cool>clock?'Vault locked · '+Math.ceil(s.cool-clock)+'s':'Rob '+s.name+' · $1,200',Home:driving?'Home · F to get out':'Enter your house',Garage:'Visit garage',Stadium:'Play soccer',Prison:'Prison rules',Store:'Shop at '+s.name,Upgrade:'Upgrade shop',Motors:'Browse cars from $35',Fuel:'Fill tank · $0.25 per %',Repair:'Rebuild car · $25',Sprint:'Start sprint'+(best?' · Best '+best.toFixed(1)+'s':''),Delivery:'Deliver fragile glass'})[s.type]
 if(!driving&&closestCar())hint+=' &nbsp; <kbd>F</kbd> Enter car'
 }
 if(driving&&(a.damage>=100||a.fuel===0))hint=(a.damage>=100?'Wrecked':'Empty tank')+' &nbsp; <kbd>F</kbd> Exit'+(heat?'':' &nbsp; <kbd>R</kbd> Recover')
 if(r&&a!==r.car)hint='Return to your mission car or press X to cancel'
 if((a.id===15||a.id===22||a.id===23)&&!r&&!heat&&!hint){
  if(abs(a.x-east+46)<17){
   hint='<kbd>W</kbd> Accelerate &nbsp; <kbd>S</kbd> Brake &nbsp; · &nbsp; '+max(0,Math.round(cos(a.h)>0?a.z-north:south-a.z))+' m left'
  }else if(abs(a.v)<4)hint='<kbd>V</kbd> Test '+a.spec.name+' at East Airfield'
 }
 if(a.id===14&&!r){
  if(a.flight)hint='<em>'+Math.round(a.alt)+' m</em> &nbsp; '+(a.landing?'Auto landing &nbsp; <kbd>L</kbd> Cancel':'<kbd>Space</kbd> Up &nbsp; <kbd>Shift</kbd> Down &nbsp; <kbd>5</kbd> Palm Key · <kbd>M</kbd> Ember Isle · <kbd>L</kbd> East')
  else if(a.fuel&&a.damage<100)hint+='<kbd>L</kbd> Fly Roadster'
 }
 const soccer=!driving&&onPitch(a)&&!heat&&!r
 if(soccer)hint='<kbd>E</kbd> Shoot &nbsp; · &nbsp; <kbd>X</kbd> Tackle'+(clock<tackleReady?' · '+(tackleReady-clock).toFixed(1)+'s':'')
 if(robbedBank&&!driving&&distance(robbedBank,player)<17)hint='Guard approaching   •   <kbd>Shift</kbd> Sprint away'
 const bay=nearbyHangar()
 if(bay&&!heat&&!r){
  const spec=aircraft[bay.i]
  hint=bay.tow?'Parking '+spec.short:'<kbd>E</kbd> '+(!gear[spec.key]?'Shop':bay.stored?'Fly':'Store')+' '+spec.short
 }
 if(!phone&&district(a.x,a.z)==='Palm Key City'&&!hint&&!heat&&!r)hint='<kbd>9</kbd> Upgrade shop · <kbd>5</kbd> East Airfield'
 if(!phone&&fieldAt(a)&&!hint&&!heat&&!r)hint='<kbd>1–3 / 6–7 / 0</kbd> Fly · '+(onEmber(a)?'<kbd>5</kbd> Palm Key · <kbd>M</kbd> East Airfield':'<kbd>5</kbd> East Airfield · <kbd>M</kbd> Ember Isle')
 if(!driving&&!hint&&equipped)hint='<kbd>X</kbd> '+itemById[equipped].name
 if(!driving&&!touchUI&&document.pointerLockElement!==screenCanvas)hint+=' &nbsp; Click to look around'
 html('hint',hint)
 let info
 if(heat){
 const unit=closestOfficer(true),range=unit?Math.round(distance(unit,a))+' m':'Dispatch'
 let state=caught>.12?'MOVE  '+(3-caught).toFixed(1)+'s':hidden>.1?'SEARCHING  '+Math.ceil(4+heat-hidden)+'s':'IN PURSUIT'
 info='<b>'+state+'</b>Nearest unit  ·  '+range+' &nbsp; <kbd>B</kbd> Look back'
 }
 else if(r)info='<b>'+(r.sprint?'Coast Sprint':'Glass Express')+' · '+Math.ceil(r.limit-clock+r.start)+'s</b>Gate '+(r.index+1)+' / '+r.points.length+(r.sprint?'':' · Cargo '+Math.ceil(r.integrity)+'%')
 else if(onEmber(a)){
  if(!onEmber(dest))dest=emberStops[0]
  info='<b style="color:'+dest.color+'">'+dest.name+'</b><kbd>Q</kbd> Next stop &nbsp; <kbd>N</kbd> Map &nbsp; <kbd>P</kbd> Menu'
 }
 else if(onIsland(a)){
  dest=bay||(onIsland(dest)?dest:cityStops[0])
  info='<b>'+(bay?'H0'+(bay.i+1)+' · '+aircraft[bay.i].short:dest.name)+'</b><kbd>Q</kbd> Next · <kbd>8</kbd> City &nbsp; <kbd>N</kbd> Map'
 }
 else info='<b style="color:'+dest.color+'">'+dest.name+'</b><kbd>Q</kbd> Next stop &nbsp; <kbd>N</kbd> Map &nbsp; <kbd>P</kbd> Menu'
 const activeItems=supplies.filter(i=>runningEffect(i.id))
 if(activeItems.length)info+='<div class="timed">'+activeItems.map(i=>i.name+' '+Math.ceil(effects[i.id]-clock)+'s').join(' · ')+'</div>'
 if(phone&&onPitch(a)&&!driving&&!heat&&!r)html('guide','')
 else if(phone&&!heat&&!r){
  html('guide','<button data-key="KeyQ"><i id="stopArrow">➤</i><b id="stopName"></b><span id="stopRange"></span></button>'+(activeItems.length?info.slice(info.indexOf('<div class="timed">')):''))
  html('stopName',dest.name);html('stopRange',Math.round(distance(dest,a))+' m')
  $('stopArrow').style.transform='rotate('+(angle(atan2(dest.x-a.x,a.z-dest.z)-cameraHeading-(keys.KeyB?PI:0))-PI/2)+'rad)'
 }else html('guide',info)
 if(dest){
 let bearing=angle(atan2(dest.x-a.x,a.z-dest.z)-cameraHeading-(keys.KeyB?PI:0))
 html('target','<span style="display:inline-block;transform:rotate('+bearing+'rad)">➤</span> &nbsp; '+Math.round(distance(dest,a))+' m'.toString())
 $('target').firstElementChild.style.transform='rotate('+(bearing-PI/2)+'rad)'
 }
 if(heat){
 const percent=caught>0?caught/3:hidden/(4+heat)
 html('target','<div id="dispatch">'+(caught>.1?'DRIVE AWAY':hidden>.1?'STAY OUT OF SIGHT':'BREAK LINE OF SIGHT')+'<div><i style="width:'+clamp(percent*100,0,100)+'%"></i></div></div>')
 }
 if(soccer){
  const range=distance(ball,foot)
  const arrow=angle(atan2(ball.x-foot.x,foot.z-ball.z)-cameraHeading)-PI/2
  html('target',range>2?'<span style="display:inline-block;transform:rotate('+arrow+'rad)">➤</span> Ball · '+Math.ceil(range)+' m':'PORT SOL &nbsp; '+goals.join(' – ')+' &nbsp; VISTA')
  if(!phone)html('speed','<kbd>WASD</kbd> Dribble<br><kbd>E</kbd> Shoot<br><kbd>Z</kbd> Reset ball')
 }
 $('target').hidden=phone&&!heat&&!soccer&&!r
 $('hud').className=heat?(hidden>.1?'searching':'pursuit'):''
 let unit=closestOfficer()
 html('radio',heat?(challenge?'INTERCEPTOR &nbsp; / &nbsp; $300':'PATROL &nbsp; / &nbsp; '+cars.filter(c=>c.mode==='cop').length+' UNITS'):r?'':onEmber(a)?'NO PATROLS':(unit&&distance(unit,a)<56?'RADAR &nbsp; · &nbsp; 110 KM/H':'POLICE')+' &nbsp; <kbd>J</kbd> Chase')
 map(dest)
 routeRing.visible=!!r
 if(r)routeRing.position.set(dest.x,.126,dest.z)
 for(let b of sites){b.marker.visible=!r&&!heat&&!(b.cool>clock);b.marker.children[1].rotation.y=clock*2;b.marker.children[1].position.y=2.63+sin(clock*2)*.19}
}
const headlights=new T.SpotLight(0xffebc3,0,43,.6,.6,1.45)
const rightHeadlight=headlights.clone(),roadSpots=[headlights,rightHeadlight],upAxis=V(0,1,0)
for(const spot of roadSpots)scene.add(spot,spot.target)
function follow(dt){
 let a=player,walking=a===foot,speed=walking?hypot(a.v,a.strafe):abs(a.v)
 cameraHeading=walking?a.h:cameraHeading+angle(a.h-cameraHeading)*(1-Math.exp(-dt*5.9))
 orbit*=Math.exp(-dt*1.58)
 let heading=cameraHeading+orbit+(keys.KeyB?PI:0),back=(walking?4.1:6.58)+min(speed*.047,2)+(far?4.25:0)
 if(a.id===22)back+=2.7
 if(a.spec?.limo)back+=2.2
 if(a===activeJet)back=(a.spec.bomber?35:a.spec.cargo?39:a.spec.luxury?31:21)+(far?9:0)
 else if(a.flight)back+=2.4
 if(walking)back*=cos(pitchLook)
 let F=sin(heading),G=-cos(heading),dist=back
 for(let o of colliders){
  if(o.down)continue
 if(a.flight&&a.alt>o.top)continue
 if(abs(o.x-a.x)>o.w+back||abs(o.z-a.z)>o.d+back)continue
 for(let wall of (!a.flight&&o.walls)||[o]){
 if(wall.down)continue
 let x1=(a.x-wall.x-wall.w-.24)/(F||.001),x2=(a.x-wall.x+wall.w+.24)/(F||.001),z1=(a.z-wall.z-wall.d-.24)/(G||.001),z2=(a.z-wall.z+wall.d+.24)/(G||.001)
 let near=max(min(x1,x2),min(z1,z2))
 if(near>0&&near<min(max(x1,x2),max(z1,z2)))dist=min(dist,near)
 }
 }
 shake*=Math.exp(-dt*8);flash=max(0,flash-dt)
 const underRoof=!a.flight&&colliders.some(b=>!b.down&&b.walls&&abs(a.x-b.x)<b.w+back&&abs(a.z-b.z)<b.d+back)
 if(walking&&onPitch(a)){
  // Offset the camera so the ball stays visible ahead of the player's feet.
  const lift=clamp(2.8+Math.tan(pitchLook)*dist,1.65,7)
  cam.position.set(a.x-F*dist-G*1.86,lift+a.y*.55,a.z-G*dist+F*1.86)
  cam.lookAt(a.x+F*3,.98,a.z+G*3)
 }else if(walking){
 const y=min(underRoof?3.65:Infinity,max(.28,1.51+a.y*.66+Math.tan(pitchLook)*dist))
 cam.position.set(a.x-F*dist,y,a.z-G*dist)
 cam.lookAt(cam.position.x+F*cos(pitchLook),y-sin(pitchLook),cam.position.z+G*cos(pitchLook))
 }else if(a===activeJet&&a.spec.bomber&&keys.KeyB&&bombs.length){
  const target=bombs.at(-1).body.position
  cam.position.set(target.x+13,target.y+32,target.z+12)
  cam.lookAt(target.x,target.y+2,target.z)
 }else if(a===activeJet&&a.holdView&&a.cabin){
  // Seated at the back of the cabin. Drag or hold B to look around.
  const turn=orbit+(keys.KeyB?PI:0)
  cam.position.copy(a.g.localToWorld(V(0,2.72,2.9)))
  cam.lookAt(a.g.localToWorld(V(sin(turn)*5,2.42,2.9-cos(turn)*5)))
 }else if(a===activeJet&&a.holdView){
  cam.position.copy(a.g.localToWorld(V(0,3.14,-9.31)))
  cam.lookAt(a.g.localToWorld(V(0,1.85,-4.34)))
 }else if(a===activeJet&&a.spec.cargo&&a.transfer<6.8){
  cam.position.set(a.x+11.8,6.1,a.z-23.8)
  cam.lookAt(a.x,1.78,a.z-13.41)
 }else if(a===activeJet){
 cam.position.set(a.x-F*back,a.alt+(a.spec.bomber?15:a.spec.cargo?12:a.spec.luxury?9.5:7.8)-a.tilt*7,a.z-G*back)
 cam.lookAt(a.x+F*5,a.alt+1.95+a.tilt*5,a.z+G*5)
 }else if(a.flight){
 const rise=clamp(a.alt/45,0,1)
 cam.position.set(a.x-F*dist,a.alt+2.8+dist*(.12+rise*.32),a.z-G*dist)
 cam.lookAt(a.x+F*2.4,a.alt+.96,a.z+G*2.4)
 }else{
 cam.position.set(a.x-F*dist+shake*(rand()-.5),min(underRoof?3.65:Infinity,2.47+(far?1.83:0)+(back-dist)*.48+shake*rand()),a.z-G*dist)
 cam.lookAt(a.x+F*2.4,walking?1.28:1.06,a.z+G*2.4)
 }
 cam.fov=mix(cam.fov,59+min(speed*.31,15),dt*5);cam.updateProjectionMatrix()
 // Share the left spotlight with the flashlight when walking.
 if(walking){
  rightHeadlight.intensity=0
  headlights.intensity=dusk*68;headlights.distance=25;headlights.angle=.48
  headlights.color.setHex(0xfff5da)
  headlights.position.set(a.x+sin(a.h)*.3,1.4+a.y,a.z-cos(a.h)*.3)
  headlights.target.position.set(a.x+sin(a.h)*8,1.4+a.y-clamp(pitchLook,.03,.75)*8,a.z-cos(a.h)*8)
 }else if(a.flight||a.broken){
  headlights.intensity=rightHeadlight.intensity=0
 }else{
  for(const [i,spot] of roadSpots.entries()){
   const lamp=a.fronts[i],p=lamp.position
   spot.intensity=lamp.visible?dusk*(gear.lights?390:195):0
   spot.distance=gear.lights?70:43;spot.angle=.41;spot.color.setHex(0xfff1d9)
   spot.position.copy(p).applyAxisAngle(upAxis,-a.h).add(a.g.position)
   spot.target.position.set(p.x*1.75,.03,-a.spec.length-(gear.lights?24:15)).applyAxisAngle(upAxis,-a.h).add(a.g.position)
  }
 }
}
// Fading smoke and two parallel tyre trails after a handbrake slide.
const marks=[],smoke=[]
const trailMat=new T.MeshBasicMaterial({color:0x0b0811,transparent:true,opacity:.53,depthWrite:false})
for(let i=0;i<160;i++){
 let o=card(scene,trailMat,0,0,0,.21,.5);o.rotation.order='YXZ';o.rotation.x=-PI/2;o.visible=false;marks.push(o)
}
let trailIndex=0
function tyres(dt){
 const a=player
 if(a!==foot&&!a.flight&&a.damage>48&&clock-(a.lastSmoke||0)>.12&&smoke.length<36){
  a.lastSmoke=clock
  let z=[5,8,9,12].includes(a.id)?1.3:-1.3
  const puff=glow(scene,a.x-sin(a.h)*z+.21*sin(clock*20),.91,a.z+cos(a.h)*z,.92,.82,a.damage>85?0x3d3a40:0x9d9ca0,.16+a.damage*.002)
  puff.material.blending=T.NormalBlending;smoke.push(puff)
 }
 if(a!==foot&&!a.flight&&abs(a.v)>7&&(a.dirt||keys.Space||abs(a.slide)>5)&&clock-lastSkid>(a.dirt?.052:.024)){
  lastSkid=clock
  for(let sign of [-1,1]){
   let x=a.x+cos(a.h)*sign*.86-sin(a.h)*1.39,z=a.z+sin(a.h)*sign*.86+cos(a.h)*1.39
   if(loose(x,z)){
    if(smoke.length<36){
     const dust=glow(scene,x,.24,z,1.45,1.1,0xc7ac78,.21)
     dust.material.blending=T.NormalBlending;smoke.push(dust)
    }
    continue
   }
   if(!keys.Space&&abs(a.slide)<=5)continue
   let mark=marks[trailIndex++%marks.length];mark.position.set(x,.031,z);mark.scale.y=abs(a.v)*.06;mark.rotation.y=-a.h;mark.visible=true;mark.userData.born=clock
   if(smoke.length<36){
    let puff=glow(scene,x,.34,z,.86,.61,0xeee2db,.18);puff.material.blending=T.NormalBlending;smoke.push(puff)
   }
  }
 }
 for(let o of marks)if(o.visible&&clock-o.userData.born>12)o.visible=false
 for(let i=smoke.length-1;i>=0;i--){let o=smoke[i];o.position.y+=dt*.74;o.scale.addScalar(dt*1.65);o.material.opacity-=dt*.235
 if(o.material.opacity<=0){scene.remove(o);o.material.dispose();smoke.splice(i,1)}}
}
function update(dt){
 for(const s of banks){
  if(s.cool&&s.cool<=clock&&s!==robbedBank){s.cool=0;s.reserve=1200;s.cash.visible=true}
  updateGuard(s,dt)
  if(sentence)return
 }
 solar=(solar+dt*.0065)%(PI*2);lighting()
 updatePoles(dt);updateDoors(dt);updateFlare()
 playBall(dt)
 amber.color.set(clock%18>9.5&&clock%18<=11?0xffab12:0x593324)
 signalRed.color.set(clock%18>11?0xff2611:0x4e2423);signalGreen.color.set(clock%18<=9.5?0x41ffa1:0x23423a)
 if(player===activeJet)flyJet(dt);else if(player===foot)walk(dt);else drive(player,dt)
 for(let a of cars){
 if(a!==player){
 if(a.mode==='cop'||a.mode==='patrol'||a.mode==='traffic')ai(a,dt)
 else if(a.rolling)drive(a,dt)
 }
 if(accident)return
 a.g.visible=distance(a,player)<138
 if(a.g.visible)sync(a,dt)
 }
 for(let p of people)pedestrian(p,dt)
 debris(dt);fallCargo(dt);updateBombs(dt)
 chase(dt);if(sentence)return
 progress();tyres(dt)
 follow(dt)
}
let lastCapture=0,frames=0
// On a 120 Hz screen a rate between 60 and 120 shows some frames twice as long
// as others, which reads as stutter. Hold an even 60 there until there is room
// for the full rate again.
let steady=false,lastTick=0,quickGaps=0,slowGaps=0,workTime=0,steadyUntil=0,steadySpan=5000
function skipTick(now){
 const gap=now-lastTick;lastTick=now
 if(steady){
  if(now>steadyUntil&&workTime<4)steady=false
  else return now-lastFrame<13.5
 }
 if(gap<12)quickGaps++;else if(gap<100)slowGaps++
 if(quickGaps+slowGaps<90)return false
 if(quickGaps>9&&slowGaps>24){
  steady=true;steadyUntil=now+steadySpan;steadySpan=min(60000,steadySpan*2)
 }
 quickGaps=slowGaps=0
 return false
}
function frame(now){
 requestAnimationFrame(frame)
 if(active&&!mode&&skipTick(now))return
 const began=performance.now()
 playFrame(now)
 workTime+=(performance.now()-began-workTime)*.05
}
function playFrame(now){
 const elapsed=max(0,(now-lastFrame)/1000)
 let dt=min(.065,elapsed||.016);lastFrame=now
 touchFrame()
 if(sentence){
  serveTime(elapsed)
  if(!sentence){sound();hud()}
  render();return
 }
 if(mode==='solar')return solarFrame(dt)
 if(mode==='home')return indoorFrame(dt)
 if(mode){
 if(mode==='vault'){
 vault.time-=elapsed
 if(vault.time<=0)guardLockdown()
 else $('timer').textContent=vault.time.toFixed(1)+'s'}
 return
 }
 clock+=dt
 if(active){
 checkPace(elapsed);easeResolution(elapsed)
 let steps=Math.ceil(dt/(player!==foot&&abs(player.v)>68?min(.0075,1.15/abs(player.v)):.013))
 for(let i=0;i<steps&&!accident&&!sentence;i++)update(dt/steps)
 if(sentence){render();return}
 if(accident){aftermath(dt);return}
 sound();hud()
 if(clock-lastCapture>9){captureFace=0;lastCapture=clock}
 refreshCapture()
 }else if(frames++%2)return
 render()
}
populate()
policeFleet()
populateHomes()
const banks=sites.filter(s=>s.type==='Bank')
for(const s of banks){
 const guard=s.guard=human(scene,0x192e4b)
 guard.position.set(s.x+5.8,.92,s.z-2.2)
 guard.rotation.y=PI/2
 box(guard,0xf4c253,.105,1.36,-.16,.09,.12,.03)
 cyl(guard,0x1b2d4a,0,1.76,0,.162,.11)
 box(guard,steel,0,1.73,-.14,.24,.035,.21)
}
for(let i=0;i<8;i++){
 const x=islandX+cityLanes[i%3],z=-285+i*90
 const c=car([1,3,9,17,21,18,10,13][i],palette[i],x+2.12,z,0,'traffic')
 c.dest={x:x+2.12,z:z-45};c.v=9
 car([1,9,17,20][i%4],palette[7-i],islandX-201,z+12,PI)
}
for(let i=0;i<28;i++)people.push({promenade:true,x:islandX-215+(i%2)*5,z:-315+i*25,g:human(scene,palette[i%8]),phase:i,alert:0,v:(i%2?1:-1)*(1+i%3*.27)})
restoreGarage()
restoreHangars(savedHangars)
for(let [i,id] of [8,11,15].entries()){
 const model=displayCar(id).clone(),finish=displayCar(id).userData.finish.clone()
 finish.color.setHex(palette[[1,3,7][i]])
 model.traverse(m=>{if(m.material===displayCar(id).userData.finish)m.material=finish})
 model.position.set(23.5,.92,-145+i*9);model.rotation.y=1.06;scene.add(model)
 const [body,...wheels]=model.children,a={id,g:model,body,wheels,paint:finish,x:23.5,z:-145+i*9}
 lightCar(a);exhibits.push(a)
}
for(let a of cars){a.g.visible=distance(a,player)<130;sync(a,0)}
for(let p of people)p.g.visible=false
for(let s of sites)s.marker.visible=false
boot()
requestAnimationFrame(frame)
