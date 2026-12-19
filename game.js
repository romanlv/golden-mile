import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),PI=Math.PI,{sin,cos,abs,hypot,min,max,atan2}=Math,clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,angle=a=>atan2(sin(a),cos(a)),V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x)
let seed=783
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
const renderer=new T.WebGLRenderer({canvas:$('screen'),antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.09,900),world=new T.Group()
scene.add(world);scene.fog=new T.FogExp2(0xfac399,.005)
const sun=new T.DirectionalLight(0xffd7a2,3.6),hemi=new T.HemisphereLight(0xfff5ff,0xca9987,1.28)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:270})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00023;sun.shadow.normalBias=.038
scene.add(sun,sun.target,hemi)
const skyU={sun:{value:V(-.39,.14,-1).normalize()},day:{value:1},night:{value:0}}
const sky=new T.Mesh(new T.SphereGeometry(680,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:`
varying vec3 v;
void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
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
sky.renderOrder=-5;scene.add(sky)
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
// Bake static pieces sharing a material into a single draw.
function bake(g){
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),by=new Map()
 g.traverse(o=>{if(!o.isMesh||o.material.transparent)return
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(!by.has(o.material))by.set(o.material,[])
 by.get(o.material).push([geo,o])})
 for(let [m,list] of by){if(list.length<2)continue
 const geo=mergeGeometries(list.map(l=>l[0]));if(!geo)continue
 list.forEach(([a,o])=>{o.removeFromParent();a.dispose()});mesh(g,geo,m)}
}
// Road surface. Render the city from a reflected eye and project it through
// a multi-scale wetness map, breaking up long reflections along the road.
const pitch=92,N=7,Z=-3*pitch,MAX=N*pitch
const noiseTex=texture(512,512,(c,w,h)=>{
 let a=c.createImageData(w,h)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=rand()*255;a.data[i+1]=rand()*255;a.data[i+2]=rand()*255;a.data[i+3]=255}c.putImageData(a,0,0)
})
noiseTex.colorSpace=T.NoColorSpace;noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping
const mirror=new T.WebGLRenderTarget(768,430,{type:T.HalfFloatType}),eye=cam.clone(),refl=new T.Matrix4()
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
const ocean=box(scene,std(0x135168,.23,.35),west-425,-.55,45,680,.4,south-north+950);ocean.castShadow=false
function reflection(){
 eye.copy(cam);eye.position.y*=-1
 let d=cam.getWorldDirection(V());d.y*=-1;eye.up.set(0,-1,0);eye.lookAt(d.add(eye.position));eye.updateMatrixWorld()
 refl.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
 ground.visible=ocean.visible=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(mirror);renderer.render(scene,eye)
 renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;ground.visible=ocean.visible=true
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
 {type:'Delivery',name:'Glass Express',color:'#ffce4c',x:46,z:0}
]
sites[0].z=-26
const trims=[0xf2dfc8,0xca9e87,0xbab8b9,0x877878,0xefba96].map(x=>std(x)),lamps=std(0xffebbf,.2,0,{emissive:0xffb950,emissiveIntensity:2})
const facades=[]
for(let i=0;i<5;i++){
 const map=texture(512,1024,(c,w,h)=>{
 c.fillStyle=['#564951','#706974','#716461','#323641','#5f5451'][i];c.fillRect(0,0,w,h)
 for(let j=0;j<16;j++)for(let k=0;k<8;k++){
 let x=k*64,y=j*64,lit=rand()<.18
 let grad=c.createLinearGradient(0,y,0,y+59)
 grad.addColorStop(0,lit?'#f4be77':['#253349','#35485b','#354452','#1d3443','#57424a'][i]);grad.addColorStop(1,lit?'#956143':'#131e2c')
 c.fillStyle=grad;c.fillRect(x+2,y+2,60,i%2?58:49)
 c.fillStyle='#f6dee040';c.fillRect(x+3,y+2,59,2);c.fillRect(x+3,y,2,58);c.fillRect(x+32,y,1,55)
 c.fillStyle='#130f263b';c.fillRect(x+3,y+4,58,rand()*22)
 }})
 map.wrapS=map.wrapT=T.RepeatWrapping
 facades.push(std(0xffffff,.28,.33,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13}))
}
const shopGlass=std(0x203544,.17,.55),pink=flat(0xff647d),aqua=flat(0x69f8ff)
function building(x,z,w,d,h){
 let m=pick(trims),f=pick(facades)
 solid(x,z,w,d,h+7)
 let geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(w/3.1)/8,uv.getY(i)*Math.round(h/3.2)/16)
 mesh(town,geo,f,x,h/2+4,z)
 box(town,m,x,2.2,z,w+.15,4.4,d+.15)
 box(town,shopGlass,x,2.05,z,w+.25,3.15,d+.25)
 for(let k=-1;k<=1;k++){
 box(town,m,x+k*(w/2-.3),2.2,z,.75,4.4,d+.38)
 box(town,m,x,2.2,z+k*(d/2-.3),w+.38,4.4,.75)}
 box(town,m,x,h+4,z,w+.55,.78,d+.55)
 box(town,steel,x,h+5,z,w*.42,2.5,d*.45)
 if(rand()<.46){
 for(let y=4.4;y<h+4;y+=3.3)box(town,m,x,y,z,w+1.55,.25,d+1.55)
 }else for(let j of [-1,1])box(town,m,x+j*w*.48,h/2+4,z,.55,h,d+.4)
 if(rand()<.5)box(town,pick([pink,aqua,lamps]),x,4.2,z,w+.7,.15,d+.7)
}
function venue(s){
 let {x,z,type,name,color}=s,bank=type==='Bank',gas=type==='Fuel'
 let w=18,d=bank?24:31,h=bank?10:6,accent=flat(color)
 solid(x+14,z,w,d,h+3)
 box(town,bank?trims[0]:steel,x+14,h/2,z,w,h,d)
 box(town,shopGlass,x+4.91,2.7,z,.3,5.1,d-.4)
 for(let i=-2;i<=2;i++)box(town,bank?concrete:steel,x+4.55,3,z+i*(d-2)/4,1,6,.67)
 box(town,steel,x+4.5,6.1,z,1.8,2.2,d+1)
 box(town,accent,x+4.45,5,z,2,.12,d+1.1)
 label(decor,name.toUpperCase(),x+3.58,6.15,z,13,1.85,-PI/2,color,'#141623')
 label(decor,bank?'BANK':type.toUpperCase(),x+5.6,5.5,z+d/2+.59,7,1.9,0,'#171521',color)
 // Corner glazing and the projecting transit-style sign seen from the boulevard.
 const front=z+d/2
 box(town,steel,x+13.8,h+.13,z,18.7,.28,d+.7)
 box(town,accent,x+13.8,h-.18,z,18.35,.075,d+.35)
 box(town,shopGlass,x+14,2.74,front+.06,16.8,4.54,.16)
 for(let j=0;j<8;j++){
  box(town,steel,x+6.2+j*2.23,2.74,front+.19,.102,4.57,.115)
  if(bank)box(town,shopGlass,x+6.55+j*2.16,7.86,front+.08,1.67,2.28,.16)
 }
 box(town,steel,x+14,5.16,front+.26,18.3,.27,1.03)
 box(town,accent,x+14,5.28,front+.78,18.3,.09,.086)
 for(let sign of [-1,1]){
  box(town,steel,x+4+sign*1.65,.94,front+.28,.108,1.88,.13)
  box(town,sand,x+14+sign*4.4,.49,front+1.1,5.2,.82,1.55)
  box(town,0x425833,x+14+sign*4.4,1.09,front+1.1,4.98,.63,1.35)
 }
 if(bank){
  box(town,shopGlass,x+4.97,8.52,z,.12,1.48,d-.82)
  for(let j=-5;j<=5;j++)box(town,concrete,x+4.82,8.52,z+j*2.21,.39,1.58,.24)
  for(let i of [-1,1])box(town,lamps,x+4.05,3.25,z+i*2.27,.21,2.98,.11)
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
 if(x<west-13.5||x>east+13.5||z<north-13.5||z>south+13.5)return 1
 const plots=soil.get(blockKey(x,z))
 if(plots)for(let b of plots)if(abs(x-b.x)<b.r&&abs(z-b.z)<b.r)return 1
 return 0
}
function wheelSurface(a){
 const c=cos(a.h),s=sin(a.h),w=a.spec.width-.137,l=a.spec.length*.613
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
const grass=std(0x65764b,.98),dryGrass=std(0x90824e,1)
for(let x=west;x<=east;x+=pitch)for(let z=north;z<=south;z+=pitch){
 if(x<east&&(x<0||x>=MAX||z<Z||z>Z+MAX))link(x+46,z,true)
 if(z<south&&(x<0||x>MAX||z<Z||z>=Z+MAX))link(x,z+46,false)
 if(x===east||z===south||x>=0&&x<MAX&&z>=Z&&z<Z+MAX)continue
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
function pine(x,z,h){
 cyl(town,bark,x,h*.24,z,.23,h*.48,6)
 for(let j=0;j<3;j++)cyl(town,j===2?0x496444:0x304733,x,h*(.48+j*.19),z,h*(.31-j*.058),h*.54,8,.07)
}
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
 bake(rotor);rotors.push(rotor)
 for(let k=0;k<7;k++)pine(x+sin(k*2+i)*25,z+k*8-24,6+2*cos(k*i))
}
for(let i=0;i<8;i++){
 let x=46+i*pitch
 for(let k of [-1,1]){
  const z=Z+MAX+46
  box(town,midrise,x+k*16,2.7,z,23,5.4,18)
  solid(x+k*16,z,23,18,9)
  for(let t of [-1,1]){
   box(town,tile,x+k*16,6.7,z+t*4.86,25,.41,10.6).rotation.x=t*.27
   for(let j=-2;j<=2;j++)box(town,j===0?bark:shopGlass,x+k*16+j*4,j===0?1.58:2.82,z+t*9.04,2.6,j===0?3.15:2.2,.12)
   pine(x+k*26,z+t*22,8.4)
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
  box(town,airportBlue,x,6,z,49,12,53);solid(x,z,49,53,17)
  for(let d of [-1,1]){
   box(town,white,x+d*24.6,4.76,z,.25,9.5,40)
   box(town,steel,x+d*12.2,13.83,z,25.6,.46,55).rotation.z=-d*.155
   for(let i=-5;i<=5;i++)box(town,steel,x+d*24.8,4.8,z+i*3.6,.12,9.2,.084)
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
const redStone=std(0xab5b3b),sandstone=std(0xdf9858)
for(let x=46;x<east-184;x+=pitch)for(let z=north+138;z<south;z+=pitch){
 if(outerSites.some(o=>hypot(o.x-x,o.z-z)<41))continue
 const g=sector(x,z),v=sin(x*2.23+z*.819)
 if(z< -552){
  for(let j=0;j<8;j++){
   const X=x+25*sin(j*5+x),Y=z+26*cos(j*4+z),h=8+6*(1+sin(j*5+v))
   cyl(g,bark,X,h*.23,Y,.26,h*.46,6)
   for(let n=0;n<2;n++)cyl(g,n?0x436244:0x283f34,X,h*(.48+n*.25),Y,h*(.26-n*.055),h*.56,7,.09)
  }
  if(v>0){
   box(g,bark,x,2.3,z,16,4.6,11);solid(x,z,16,11,7)
   for(let s of [-1,1]){
    box(g,steel,x,5.56,z+3*s,17,.35,7).rotation.x=s*.36
    box(g,lamps,x+s*4,2.64,z+5.55,3,1.56,.12)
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
for(const {g} of districts.values())bake(g)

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
bake(palm);palm.removeFromParent()
const palms=[]
for(let z=Z-7;z<Z+MAX+10;z+=13)palms.push([-12.6,z])
for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let t of [16,70]){
 palms.push([i*pitch+11,Z+j*pitch+t]);if(i<3)palms.push([i*pitch+81,Z+j*pitch+t])
}
const matrices=palms.map(([x,z])=>{let obj=new T.Object3D();obj.position.set(x,0,z);obj.rotation.y=rand()*6.28;obj.scale.setScalar(.74+rand()*.55);obj.updateMatrix();return obj.matrix})
for(let o of palm.children){const inst=new T.InstancedMesh(o.geometry,o.material,palms.length);matrices.forEach((m,i)=>inst.setMatrixAt(i,m));inst.castShadow=true;world.add(inst)}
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
function poleType(kind,model,count,top){
 bake(model);model.updateMatrixWorld()
 const batches=model.children.map(part=>{
  const batch=new T.InstancedMesh(part.geometry,part.material,count)
  batch.castShadow=batch.receiveShadow=true;world.add(batch)
  return {batch,local:part.matrix}
 })
 let index=0
 return (x,z,yaw=0,extra={})=>{
  const p={x,z,w:.19,d:.19,c:1,s:0,top,index:index++,yaw,pole:true,kind,model,batches,...extra}
  cyl(roads,steel,x,.085,z,.24,.17,10)
  poles.push(p);colliders.push(p);showPole(p,true)
  return p
 }
}
function showPole(p,visible){
 const m=new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,0,p.z)
 if(!visible)m.makeScale(0,0,0)
 for(let {batch,local} of p.batches){
  batch.setMatrixAt(p.index,m.clone().multiply(local));batch.instanceMatrix.needsUpdate=true
 }
 if(p.sign)p.sign.visible=visible
 if(p.flare)p.flare.visible=visible
 if(p.pool){
  pools.setMatrixAt(p.index,visible?p.pool:m);pools.instanceMatrix.needsUpdate=true
 }
}
const signalPost=poleType('signal',mast,2*(N+1)**2,6.4)
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let sign of [-1,1]){
 const x=i*pitch+10.45*sign,z=Z+j*pitch-10.46*sign
 const p=signalPost(x,z,sign>0?0:PI)
 if(i===0&&sign>0)p.sign=label(decor,['NORTH DR','PALM ST','SOL AVE','OCEAN DR','PIER RD','COVE ST','BAY AVE','SOUTH DR'][j],x-1.22,4.26,z+.052,2.71,.56,0,'#fffef1','#165b53')
}
const streetlamp=new T.Group()
cyl(streetlamp,steel,0,3.5,0,.13,7,8,.07)
rod(streetlamp,steel,V(0,7,0),V(2.1,7.6,0),.07)
box(streetlamp,lamps,2.1,7.55,0,1,.12,.42)
const streetPost=poleType('streetlight',streetlamp,(N+1)*N*2,7.6)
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
const lightPost=poleType('floodlight',floodlight,3*(south-north)/46,8.7)
for(let z=north+23;z<south;z+=46)for(let x of [west+11,east-69,east-23])lightPost(x,z)
const coastSign=new T.Group()
box(coastSign,steel,-4.1,4.8,0,9.4,2,.21)
label(coastSign,'←   COAST LOOP   →',-4.1,4.8,.12,9,1.76,0,'#fff5df','#14665f')
cyl(coastSign,steel,0,2.4,0,.095,4.8)
const signPost=poleType('sign',coastSign,4,5.8)
for(let [x,z,r] of [[7,north+62,0],[7,south-62,PI],[east-64,7,-PI/2],[west+57,-7,PI/2]]){
 signPost(x+4.1*cos(r),z-4.1*sin(r),r)
}
for(const [index,places] of shades.entries()){
 const shade=new T.Group()
 cyl(shade,bark,0,1.33,0,.049,2.66)
 cyl(shade,index?pink:white,0,2.9,0,2.4,.94,9,.14)
 const umbrella=poleType('umbrella',shade,places.length,3.4)
 for(const [x,z] of places)umbrella(x,z,0,{w:.065,d:.065})
}
function hitPole(a,p,nx,nz){
 const s=sin(a.h),c=cos(a.h),vx=s*a.v+c*a.slide,vz=-c*a.v+s*a.slide
 const speed=-(vx*nx+vz*nz)
 if(speed<(p.kind==='umbrella'?1:4.2)){
  if(a===player&&speed>.04&&clock>(a.postNotice||0)){
   a.postNotice=clock+1.8
   noiseHit(.12);a.impact=clock;a.kick=-.034*Math.sign(a.v)
   notify('Bumped a post   •   Back up to steer clear',1.5)
  }
  return false
 }
 const x=p.x-a.x,z=p.z-a.z,loss=min(speed*.8,(4+speed*.21)*1450/masses[a.id],24)
 a.v+=loss*(nx*s-nz*c);a.slide+=loss*(nx*c+nz*s)
 a.turn+=clamp((x*nz-z*nx)*loss*.095,-1,1)
 a.impact=clock;a.kick=clamp(loss*(nx*s-nz*c)*.014,-.19,.19)
 crush(a,x*c+z*s,z*c-x*s,min(25,3+speed*.39))
 showPole(p,false)
 const g=p.model.clone()
 for(let part of g.children)if([lamps,signalGreen,signalRed,amber].includes(part.material))part.material=steel
 if(p.sign){const sign=p.sign.clone();sign.visible=true;sign.position.set(-1.22,4.26,.052);g.add(sign)}
 world.add(g);g.position.set(p.x,.1,p.z);g.rotation.order='YXZ';g.rotation.y=p.yaw
 const dir=sin(p.yaw)*vx+cos(p.yaw)*vz<0?-1:1
 falling.push({p,g,dir,yaw:angle(atan2(dir*vx,dir*vz)-p.yaw),t:0,vx:clamp(vx*.65,-24,24),vz:clamp(vz*.65,-24,24),rate:min(7,1.1+speed*.105)})
 p.down=true
 if(distance(a,player)<42){
  noiseHit(.46)
  for(let i=0;i<10;i++)scatter(mesh(scene,chipGeo,i%3?yellow:steel),p.x,.64,p.z,rand()*7-3.5,rand()*7-3.5,rand()*5,.38+rand()*.76)
 }
 return true
}
function updatePoles(dt){
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i],{p,g,dir}=f
  f.t+=dt
  if(!f.landed){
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
bake(roads);bake(town)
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
const models=[
 {name:'Pico S',price:35,speed:39,power:7,grip:8,width:.88,length:1.97,height:1.54,hatch:true},
 {name:'Linea',price:75,speed:47,power:8,grip:9,width:.94,length:2.35,height:1.44},
 {name:'Roamer 4X',price:110,speed:44,power:9,grip:8,width:1.03,length:2.44,height:1.78,hatch:true},
 {name:'Tempo RS',price:160,speed:55,power:12,grip:10,width:.97,length:2.09,height:1.39,hatch:true,wing:true},
 {name:'Coral GT',price:220,speed:62,power:14,grip:10,width:1.05,length:2.3,height:1.23},
 {name:'Strada V10',price:360,speed:74,power:17,grip:12,width:1.08,length:2.36,height:1.16,wing:true},
 {name:'Ion R',price:500,speed:86,power:21,grip:14,width:1.09,length:2.39,height:1.12,wing:true},
 {name:'Patrol',price:0,speed:59,power:13,grip:10,width:1,length:2.42,height:1.46},
 {name:'Lamborghini Huracán STO',price:245,speed:87,power:19,grip:14,width:1.025,length:2.275,height:1.16,wing:true},
 {name:'Ferrari 458 Italia',price:235,speed:89,power:18,grip:12.8,width:.985,length:2.265,height:1.215},
 {name:'Ford Mustang GT',price:145,speed:70,power:14,grip:9.4,width:.96,length:2.4,height:1.39},
 {name:'Ford F-150',price:95,speed:49,power:10,grip:7.6,width:1.05,length:2.79,height:1.93},
 {name:'McLaren Speedtail 500',price:250,speed:500/3.6,power:29,grip:15,width:1.04,length:2.57,height:1.16},
 {name:'BMW M5',price:175,speed:85,power:16,grip:11,width:1,length:2.51,height:1.48},
 {name:'Tesla Roadster',price:195,speed:111,power:25,grip:13,width:1.02,length:2.28,height:1.21},
 {name:'Pagani Zonda R 1000',price:250,speed:1000/3.6,power:64,grip:17,width:1.04,length:2.445,height:1.15,wing:true}
]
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
for(let id of [8,9,10,11,12,13,14,15]){
 const w=group(scene),spokes=id===15?10:id===11?6:5
 axle(w,rubber,0,.35,.274)
 axle(w,black,.136,id===11?.213:.282,.023)
 axle(w,rim,.154,.188,.015)
 for(let i=0;i<spokes;i++){
  const a=i*PI*2/spokes
  for(let j of (id===8||id===10?[-1,1]:[0])){
   const m=id===15?0xcfa456:id===8?rim:silver
   rod(w,m,V(.185,.046*cos(a),.046*sin(a)),V(.17,.262*cos(a+.225*j),.262*sin(a+.225*j)),id===11?.041:.024,6,.015)
  }
  axle(w,silver,.2,.011,.021).position.set(.2,.038*cos(a),.038*sin(a))
 }
 axle(w,black,.181,.055,.03)
 axle(w,id===9?0xfdbd23:rim,.2,.028,.012)
 for(let r of [.267,.309,.33])mesh(w,new T.TorusGeometry(r,.008,6,40),r===.267?rim:rubber,.147,0,0).rotation.y=PI/2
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
 panel(paint,0,(B+floor)/2-.08,-L+.115,W*1.74,B-floor-.1,.29,.07)
 panel(black,0,floor,-L,W*1.79,.062,.31,.02)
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
  card(g,grille,0,pony?.535:.311,-L-.061,pony?1.32:1.47,pony?.26:.19,PI)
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
   panel(black,d*.653,.462,-L-.045,.295,.114,.079,.035)
   for(let j of [-1,1])cyl(g,light,d*(.653+j*.064),.46,-L-.091,.041,.035,18).rotation.x=PI/2
   panel(black,d*.944,1.081,L-.144,.029,.227,.371,.013)
   panel(black,d*.937,.49,.776,.061,.34,.437,.029).rotation.x=.51
   strip(black,[d*1.01,.203,-.95],[d*1.024,.26,1.02],.045)
   strip(paint,[d*.58,1.12,.33],[d*.811,.831,1.88],.051)
   panel(black,d*.432,.31,L+.009,.033,.237,.32)
  }else if(id===14){
   strip(red,[0,.703,rear],[d*.76,.733,rear],.018)
   strip(red,[d*.76,.733,rear],[d*.652,.648,rear],.017)
   strip(light,[d*.37,.461,-L-.046],[d*.823,.542,-L-.046],.022)
   panel(black,d*.667,.329,-L-.047,.287,.114,.036,.018)
   panel(black,d*.672,.911,1.302,.103,.074,.95,.031).rotation.x=.352
  }else if(speedtail){
   strip(red,[d*.19,.661,rear],[d*.754,.685,rear],.016)
   strip(led,[d*.69,.68,rear],[d*.752,.62,rear],.01)
   strip(light,[d*.372,.482,-L-.058],[d*.79,.516,-L-.058],.018)
   strip(black,[d*.904,.296,-.88],[d*1.011,.687,1.09],.049)
   panel(black,d*.882,.523,.78,.075,.31,.68,.037).rotation.x=.62
   panel(black,d*.336,.792,L-.391,.27,.021,.454,.01).rotation.x=.09
   pipe(d*.284,.291,.074)
  }else if(m5){
   panel(silver,d*.231,.583,-L-.056,.442,.274,.06,.029)
   panel(black,d*.231,.583,-L-.084,.407,.239,.049,.023)
   for(let i=0;i<7;i++)panel(rim,d*(.071+i*.054),.583,-L-.119,.014,.22,.014)
   for(let i=0;i<2;i++){
    const x=d*(.545+i*.162)
    strip(light,[x-.047,.687,-L-.079],[x,.622,-L-.079])
    strip(light,[x,.622,-L-.079],[x+.061,.65,-L-.079])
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
   panel(black,d*.71,.333,-L-.041,.361,.22,.06,.02).rotation.z=-d*.34
   strip(light,[d*.37,.472,-L-.065],[d*.728,.547,-L-.065])
   strip(light,[d*.614,.523,-L-.065],[d*.782,.477,-L-.065])
   strip(black,[d*.974,.231,-.98],[d*.982,.356,.91],.044)
  }else if(italia){
   const x=d*.644
   cyl(g,black,x,.67,rear,.146,.075,32).rotation.x=PI/2
   for(let r of [.104,.072])mesh(g,new T.TorusGeometry(r,.018,8,36),r>.08?red:led,x,.67,rear+.046)
   panel(black,d*.628,.438,L+.049,.376,.111,.078,.039)
   strip(black,[d*.58,.474,-L],[d*.762,.74,-1.814],.071)
   for(let k=0;k<8;k++)panel(light,d*(.58+k*.026),.509+k*.038,-L-.057+k*.064,.061,.019,.034)
   strip(black,[d*.91,.394,.33],[d*.963,.689,1.08],.048)
   strip(paint,[d*.85,.794,1.86],[d*.532,1.16,.422],.06)
  }else if(pony){
   for(let j=0;j<3;j++){
    panel(red,d*(.49+j*.126),.719,rear,.071,.178,.034,.013).rotation.z=-d*.14
    panel(light,d*(.56+j*.08),.615,-L-.061,.026,.104,.027).rotation.z=-d*.3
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
  panel(black,0,.164,-L,1.98,.038,.4,.01)
 }
 if(italia)for(let j=-1;j<=1;j++)pipe(j*.137,.285,.064)
 if(sto){
  panel(black,0,1.198,.473,.258,.131,.524,.052)
  panel(black,0,1.039,1.164,.049,.219,1.18,.023).rotation.x=.226
 }
}

const templates=[]
function shell(id){
 if(templates[id])return templates[id]
 const speedtail=id===12,m5=id===13,sto=id===8,italia=id===9,mustang=id===10,truck=id===11,exotic=sto||italia||speedtail||id===14||id===15
 const s=models[id],{width:W,length:L,height:H,hatch,wing}=s,B=truck?1.25:H>1.6?1.01:H>1.3?.92:.835,wheelZ=L*.613
 const g=group(scene),paint=std(0xffaa00,.22,.45,{side:T.DoubleSide}),rows=[],cabin=[],sills=[]
 paint.name='paint'
 for(let i=0;i<=64;i++){
 let t=i/32-1,z=t*L,u=abs(t),fender=Math.exp(-(((u-.61)*6)**2)),w=W*(.927+.07*fender-.115*u**10)
 let hood=B-.075-.19*max(0,-t)**3+.025*t+.032*fender+.025*cos(t*5),shoulder=hood+.072*fender+.022
 if(exotic){
 const nose=max(0,-t),tail=max(0,t)
 hood=.776-.283*nose**2+.038*tail-.052*tail**7
 shoulder=hood+.036+fender*(italia?.174:.125)+tail*.037
 w=W*(.918+.083*fender-.11*u**(sto?14:6)-.036*nose**3)
 if(id===15){hood-=.065*nose;shoulder+=.073*fender;w-=.043*(1-fender)*(1-u)}
 if(speedtail){w-=.14*tail**5;hood-=.091*tail**4;shoulder-=.08*tail**4}
 if(sto&&t>.1&&t<.54)w-=.041*sin((t-.1)*PI/.44)
 }
 if(truck){hood=1.23+.03*fender;shoulder=1.248;w=W*(.968+.03*fender-.049*u**10)}
 if(mustang){hood+=.073*max(0,-t);shoulder+=.07*fender}
 let bottom=.183+.045*u**6,arch=.345+Math.sqrt(max(0,.384**2-(abs(z)-wheelZ)**2))
 if(abs(abs(z)-wheelZ)>.384)arch=bottom
 if(truck){
 bottom=.32
 const d=abs(abs(z)-wheelZ)
 arch=d>.466?bottom:.42+Math.sqrt(max(0,.466**2-d*d))
 }
 let edge=max(bottom,arch),ha=max(shoulder,edge+.046)
 let half=[[0,hood],[w*.52,hood+.016],[w*.79,ha+.009],[w*.94,ha-.024],[w,ha-.075],[w*1.012,mix(ha,edge,.29)],[w*.998,mix(ha,edge,.36)],[w*(1.005-.042*(1-fender)),mix(ha,edge,.78)],[w*.99,edge],[w*.82,edge],[w*.76,bottom],[0,bottom]]
 if(truck&&t>.18&&t<.96){
 half.splice(0,2,[0,.84],[.805,.84],[.805,1.25])
 }
 rows.push([...half.slice(1,-1).reverse().map(([x,y])=>[-x,y,z]),...half.map(([x,y])=>[x,y,z])])
 }
 surface(g,paint,rows)
 // Tapered cabin, raked windscreen, roof panel and rear pillars
 const back=speedtail?.79:m5?.715:truck?.185:sto?.59:italia?.62:mustang?.79:hatch?.91:.68,roofEnd=speedtail?.095:m5?.37:truck?.13:exotic?.185:hatch?.64:.305
 const nose=truck?-.57:exotic?-.63:mustang?-.37:-.5, header=truck?-.34:exotic?-.165:mustang?-.035:-.11
 function section(t){
 let k=clamp(min((t-nose)/(header-nose),(back-t)/(back-roofEnd)),0,1)
 if(italia||speedtail)k=sin(k*PI/2)
 let y=mix(exotic?.665:B-.025,H,k)+.026*sin((t-nose)/(back-nose)*PI),w=W*(.815-(truck?.068:.205)*k)
 return [[-W*.84,B-.04,t*L],[-w,y-.038,t*L],[-w*.81,y,t*L],[0,y+.015,t*L],[w*.81,y,t*L],[w,y-.038,t*L],[W*.84,B-.04,t*L]]
 }
 for(let i=0;i<=32;i++)cabin.push(section(mix(nose,back,i/32)))
 surface(g,glass,cabin)
 let roof=[]
 for(let i=0;i<=12;i++){let a=section(mix(header,roofEnd,i/12));roof.push(a.slice(1,-1).map(([x,y,z])=>[x,y+.012,z]))}
 surface(g,id===14?black:paint,roof)
 for(let sign of [-1,1])rod(g,paint,V(sign*W*(truck?.746:.615),H-.023,header*L),V(sign*W*(truck?.746:.615),H-.023,roofEnd*L),.035,10)
 box(g,black,0,H-.052,.084,1.14,.04,.49,.017)
 for(let side of [-1,1]){
 for(let [t,u,r] of [[nose,header,.041],[truck?-.025:.14,truck?-.025:.14,.045],[back,roofEnd,.086]])rod(g,t===u?black:paint,V(side*W*.828,exotic?.756:B-.035,t*L),V(side*W*(truck?.746:.61),H-.02,u*L),r)
 box(g,black,side*W*.84,B-.025,.13,.05,.054,L*1.18)
 box(g,paint,side*W*.982,B+.05,-.78,.26,.12,.21,.05)
 box(g,black,side*W*.99,B+.045,-.666,.2,.083,.023,.01)
 box(g,black,side*W*.947,.17,0,.106,.085,2*wheelZ-.76)
 box(g,black,side*W*.95,B-.17,.204,.04,.037,.235,.013)
 for(let z of [-.82,hatch?.74:.59]){
  rod(g,black,V(side*W*.949,B-.096,z),V(side*W*.93,.304,z+.055),.006)
 }
 box(g,black,side*W*.93,.241,0,.08,.036,1.48,.014)
 if(id>=4&&id<=6){
  const scoop=box(g,black,side*W*.966,.476,.757,.045,.26,.42,.021)
  scoop.rotation.x=.34
  for(let i=0;i<3;i++)box(g,rim,side*W*.994,.409+i*.058,.752,.023,.014,.28).rotation.x=.05
 }
 if(id<8){
 box(g,black,side*W*.626,B-.352,-L-.024,.441,.127,.058,.022)
 box(g,light,side*W*.626,B-.299,-L-.055,.408,.018,.012)
 box(g,black,side*W*.637,.261,L+.014,.48,.168,.126,.051)
 box(g,red,side*W*.703,.398,L+.059,.214,.029,.02,.008)
 }
 box(g,rubber,speedtail?0:side*.385,.621,.29,.52,.49,.235,.079).rotation.x=.17
 box(g,black,speedtail?0:side*.385,.89,.33,.305,.196,.16,.05)
 if(id<8){
 box(g,black,side*.48,.283,L-.002,.335,.178,.084,.045)
 if(id!==6)for(let q of (id<3?[1]:[-1,1])){
 const tip=cyl(g,silver,side*(.56+q*.077),.29,L+.034,.072,.125,20);tip.rotation.x=PI/2
 const hole=cyl(g,rubber,tip.position.x,.29,L+.099,.057,.012,20);hole.rotation.x=PI/2}
 for(let j=0;j<3;j++){
 box(g,led,side*(.59+j*.089),B-.222,L+.068,.049,.11,.02,.009).rotation.z=-.35*side
 box(g,light,side*(.55+j*.094),B-.35,-L-.039,.055,.074,.028)
 }
 }
 }
 box(g,black,0,.39,0,1.5,.41,2.61)
 box(g,black,0,.7,-.84,1.46,.176,.359,.06)
 mesh(g,new T.TorusGeometry(.155,.017,7,24),black,speedtail?0:-.386,B-.01,-.494).rotation.x=-.37
 box(g,black,speedtail?0:-.386,B-.012,-.494,.29,.046,.046,.018)
 box(g,black,0,H-.123,-.442,.251,.071,.047,.018)
 box(g,red,0,H-.066,roofEnd*L,.431,.024,.071)
 if(id>=8)coachwork(g,paint,id,W,L,B)
 else{
 box(g,paint,0,B-.451,-L+.071,W*1.68,.323,.201,.084)
 box(g,black,0,.29,-L-.04,W*1.39,.184,.075,.038)
 card(g,grille,0,.287,-L-.079,W*1.29,.143,PI)
 box(g,black,0,.16,-L,W*1.76,.057,.34,.02)
 box(g,paint,0,(B+.094)/2,L-.122,W*1.73,B-.22,.343,.094)
 box(g,black,0,.258,L-.029,W*1.62,.184,.213,.063)
 box(g,black,0,.412,L+.038,.587,.175,.05,.021)
 for(let side of [-1,1])card(g,grille,side*W*.564,.471,L+.054,W*.47,.098)
 box(g,black,0,B-.21,L+.045,W*1.58,.173,.059,.025)
 if(id>=4)box(g,red,0,B-.171,L+.078,W*1.53,.023,.018,.007)
 for(let side of [-1,1]){
  box(g,led,side*W*.549,B-.175,L+.082,W*.449,.017,.018)
  if(id===5||id===3)for(let j of [0,1])mesh(g,new T.TorusGeometry(.062,.014,8,22),red,side*(.57+j*.151),B-.219,L+.09)
 }
 box(g,black,0,.161,L-.056,W*1.76,.069,.314,.019)
 for(let j=-3;j<=3;j++)box(g,black,j*.113,.198,L+.03,.022,.129,.25)
 card(g,plateMat,0,.414,L+.066,.445,.126)
 for(let j=-2;j<=2;j++)box(g,silver,j*.061,B-.25,L+.08,.039,.024,.012)
 box(g,black,0,B-.015,L-.018,1.71,.035,.13,.016)
 if(!hatch)for(let j=0;j<6;j++)box(g,rim,0,B+.012,j*.085+L*.68,1.21,.023,.041).rotation.x=-.27
 }
 if(wing){
 for(let i of [-1,1])box(g,black,i*.56,B+.112,L-.194,.035,.28,.15)
 box(g,black,0,B+.239,L-.144,W*1.94,.052,.28,.02).rotation.x=-.12}
 if(id===7)box(g,black,0,H+.056,0,1.28,.09,.3)
 bake(g);g.removeFromParent();templates[id]=g;return g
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
 ['Pacific',0x009591,0xb38a65,0xffdc56]
]
const tones=[0xf7ccaa,0xf1b58f,0xc98459,0xa96848,0x75432e,0x553427]
const cuts=['Long','Cap','Bun','Waves','Shades','Short']
const dyes=[0x20171b,0x603423,0xc59251,0xe9e5e3,0x923348,0x4243ac]
const options=[outfits.map(o=>o[0]),tones,cuts,dyes]
let outfit=[0,2,1,0],draft,field,preview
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
 show('look','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Wardrobe</div><h2>Change your look</h2><div class="looks"><canvas id="portrait" width="426" height="600"></canvas><div>'+rows+'</div></div><p><kbd>↑ ↓</kbd> Select &nbsp; <kbd>← →</kbd> Change &nbsp; <kbd>Esc</kbd> Cancel</p><button data-wear>Wear it · Enter</button>')
 const canvas=$('portrait'),src=$('screen')
 const w=src.width,h=src.height
 portrait.aspect=w/h;portrait.updateProjectionMatrix()
 renderer.render(studio,portrait)
 canvas.getContext('2d').drawImage(src,(w-h*.71)/2,0,h*.71,h,0,0,426,600)
 render()
}
function dress(code){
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
 seatedHero.removeFromParent()
 if(player===foot)return
 player.g.add(seatedHero)
 seatedHero.position.copy(player.driver.position)
 seatedHero.scale.copy(player.driver.scale)
 player.driver.visible=false
}

function human(parent,shirt,seated=false,choice=null){
 let g=group(parent),torso=group(g),arms=[],legs=[],knees=[],elbows=[]
 const skin=choice?tones[choice[1]]:pick([0x75432e,0xa96848,0xf1b58f,0xc98459,0x553427]),hair=choice?dyes[choice[3]]:pick([0x251a14,0x191521,0x69372a,0xb98249,0x39312e])
 const pants=choice?outfits[choice[0]][2]:pick([0x1d2534,0x385376,0x30302c,0xb69973]),style=choice?choice[2]:Math.floor(rand()*6),sleeve=choice?1:style%2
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
 rigid(head)
 cyl(torso,skin,0,1.462,0,.068,.158)
 ell(torso,shirt,0,1.327,0,.244,.121,.138)
 cyl(torso,shirt,0,1.19,0,.171,.36,16,.229).scale.z=.66
 ell(torso,shirt,0,1.006,0,.189,.121,.125)
 cyl(torso,pants,0,.957,0,.185,.109).scale.z=.68
 if(choice){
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
 arm.rotation.z=i*.112
 ell(elbow,sleeve?shirt:skin,0,0,0,.056,.062,.055)
 cyl(elbow,sleeve?shirt:skin,0,-.118,0,.038,.24,10,.058)
 ell(elbow,skin,0,-.282,-.009,.042,.076,.053)
 if(choice)cyl(elbow,outfits[choice[0]][3],0,-.18,0,.052,.053)
 rigid(arm);rigid(elbow)
 if(seated){arm.rotation.x=.55;elbow.rotation.x=1.17;continue}
 let leg=group(g,i*.096,.949,0),knee=group(leg,0,-.427,0)
 legs.push(leg);knees.push(knee)
 cyl(leg,pants,0,-.2,0,.079,.441,12,.099)
 ell(knee,pants,0,0,0,.08,.086,.082);cyl(knee,pants,0,-.209,0,.055,.411,12,.083)
 box(knee,choice?outfits[choice[0]][3]:style%2?0xeee2d5:0x242328,0,-.46,-.051,.145,.103,.274,.041)
 box(knee,0xeae6d9,0,-.5,-.051,.15,.032,.279,.015)
 rigid(leg);rigid(knee)
 }
 g.userData={torso,head,arms,elbows,legs,knees};return g
}
const shadowTex=texture(128,128,(c,w,h)=>{c.filter='blur(7px)';c.fillStyle='#000';c.fillRect(12,12,104,104)})
const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.84,depthWrite:false})
const cars=[],people=[]
function car(id,color,x,z,h,mode='parked'){
 const spec=models[id],g=group(scene,x,0,z),body=shell(id).clone();g.add(body)
 const paint=new T.MeshPhysicalMaterial({color,metalness:.47,roughness:.225,clearcoat:1,clearcoatRoughness:.115,side:T.DoubleSide})
 body.traverse(o=>{if(o.material?.name==='paint')o.material=paint})
 const driver=human(g,0x25273a,true);driver.position.set(id===12?0:-.386,.07,-.043);driver.scale.setScalar((spec.height-.11)/1.84)
 const wheels=[],lights=[],fronts=[],signals=[]
 for(let sign of [-1,1]){
 for(let j of [-1,1]){
 let w=(alloys[id]||wheel).clone();g.add(w)
 if(id===12&&j<0)axle(w,rim,.194,.274,.024)
 if(id===11)w.scale.set(1.06,1.2,1.2)
 w.position.set(sign*(spec.width-.137),id===11?.42:.35,j*spec.length*.613);w.rotation.order='YXZ';wheels.push(w)}
 let belt=id===11?1.25:spec.height>1.6?1.01:spec.height>1.3?.92:.835
 fronts.push(glow(g,sign*.64,belt-.32,-spec.length-.099,1.45,.6,0xffedd2,.33))
 let indicator=box(g,flat(0xff910b),sign*spec.width*.788,belt-.208,spec.length+.09,.076,.059,.024)
 indicator.visible=false;signals.push(indicator)
 lights.push(glow(g,sign*.61,id===11?.99:spec.height>1.3?.73:.65,spec.length+.12,.99,.41,0xff1723,.67))
 }
 let blob=card(g,shadowMat,0,.033,0,spec.width*2.71,spec.length*2.48);blob.rotation.x=-PI/2
 let a={id,g,body,blob,alt:0,paint,driver,wheels,lights,fronts,signals,spec,x,z,h,mode,v:0,slide:0,steer:0,damage:0,fuel:67+rand()*32,last:-10,turn:0,cruise:9+rand()*7,stuck:0}
 if(id===7)equipCruiser(a)
 g.rotation.y=-h;cars.push(a);return a
}
let player=car(8,0xff850e,2.3,23,0,'player')
let avatar=character(scene,outfit),seatedHero=character(scene,outfit,true)
const foot={x:0,z:0,h:0,v:0,g:avatar};avatar.visible=false;seatPlayer()
let active=false,clock=0,solar=.08,night=0,orbit=0,cameraHeading=0,quality=1,lastFrame=0
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,quality?1.35:1));renderer.setSize(innerWidth,innerHeight,false)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 mirror.setSize(min(1080,innerWidth*.67),min(720,innerHeight*.67))
}
addEventListener('resize',resize);resize()
function lighting(){
 const el=sin(solar),day=clamp((el-.12)*1.8,0,1)
 night=clamp(-el*6,0,1);skyU.night.value=night;skyU.day.value=day
 skyU.sun.value.set(-.41,max(.07,el),-1).normalize()
 scene.fog.density=.005-.0024*min(1,(player.alt||0)/100)
 sun.target.position.set(player.x,player.alt||0,player.z);sun.position.copy(sun.target.position).addScaledVector(skyU.sun.value,133)
 sun.intensity=(3.8+day*.8)*(1-night)+.22
 sun.color.set(0xffba78).lerp(C(0xfff4e2),day).lerp(C(0x91b6ff),night)
 hemi.intensity=1.52-night*.92;hemi.color.set(0xffefff).lerp(C(0x879afa),night)
 scene.fog.color.set(0xfabd97).lerp(C(0xb2daff),day).lerp(C(0x2b2445),night)
 lamplight.opacity=.045+night*.32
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
function capture(){
 let g=player.g;g.visible=false;ground.visible=false;sky.position.set(player.x,1.45+(player.alt||0),player.z);probe.position.copy(sky.position)
 probe.update(renderer,scene);ground.visible=true;g.visible=true;scene.environment=env.texture;scene.environmentIntensity=.84
}
function render(){
 for(const d of districts.values())d.g.visible=distance(d,player)<(player.flight?890:610)
 rotors.forEach((r,i)=>{r.rotation.z=clock*.67+i;r.visible=abs(player.z-r.position.z)<455})
 pose();beaconLighting()
 if(quality)reflection()
 renderer.render(scene,cam)
}
function boot(){
 lighting();capture();render()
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
 cam.lookAt(a.target);headlights.intensity=0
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
 a.damage=min(100,a.damage+(speed-2)*(.68+speed*.033))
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
 a.wheels.forEach((w,i)=>{w.position.set((i<2?-1:1)*(a.spec.width-.137),a.id===11?.42:.35,(i%2?1:-1)*a.spec.length*.613);w.userData.bend=0})
 for(let l of [...a.lights,...a.fronts])l.userData.smashed=false
 a.damage=0;a.last=-10;a.kick=a.roll=0;a.broken=false
 a.body.rotation.set(0,0,0)
}
function sync(a,dt){
 a.g.position.set(a.x,a===foot?a.y||0:a.alt,a.z);a.g.rotation.set(a.tilt||0,-a.h,a.bank||0,"YXZ")
 if(a===foot||a.broken)return
 a.blob.visible=!a.flight
 if(a.flight)for(let jet of a.jets.children)jet.scale.y=clamp(1+a.lift*.023+.11*sin(clock*29),.42,1.8)
 a.driver.visible=a!==player&&a.mode!=='parked'
 const recoil=Number.isFinite(a.impact)?cos((clock-a.impact)*19)*Math.exp(-(clock-a.impact)*5):0
 a.body.rotation.z=mix(a.body.rotation.z,clamp(a.flight?0:a.steer*a.v*.009,-.072,.072)+(a.roll||0)*recoil,min(1,dt*27))
 a.body.rotation.x=mix(a.body.rotation.x,clamp((a.acc||0)*.0028,-.065,.056)+(a.kick||0)*recoil,min(1,dt*27))
 for(let [i,w] of a.wheels.entries()){
 if(a.flight){
  w.rotation.set(0,0,(i<2?1:-1)*min(1,a.alt/3)*PI/2,'YXZ')
  continue
 }
 w.rotation.y=(i<2?PI:0)-(i%2?0:a.steer)
 w.rotation.x+=a.v*dt/w.position.y*(i<2?1:-1)
 w.rotation.z=w.userData.bend||0}
 a.fronts.forEach((o,i)=>{
  o.visible=!o.userData.smashed&&a.mode!=='parked'&&a.damage<90
  o.material.opacity=.12+night*.82
  a.signals[i].visible=!!(a.indicate&&(i===1?1:-1)===a.indicate&&sin(clock*9)>0)
 })
 a.lights.forEach((l,i)=>{l.visible=!l.userData.smashed;l.material.opacity=a.mode==='cop'?.55+.4*sin(clock*18+i*PI):a.acc< -3||a===player&&keys.Space?1.45:a.mode==='parked'?0:.33+night*.33
 if(a.id===7)l.material.color.set(i&&a.mode==='cop'?0x128bff:0xff1434)})
}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function pushBox(x,z,r,b){
 let dx=x-clamp(x,b.x-b.w,b.x+b.w),dz=z-clamp(z,b.z-b.d,b.z+b.d),len=hypot(dx,dz)
 if(len>=r)return
 if(len<.00001){let u=b.w-abs(x-b.x),v=b.d-abs(z-b.z)
 return u<v?[x>b.x?1:-1,0,r+u]:[0,z>b.z?1:-1,r+v]}
 return [dx/len,dz/len,r-len]
}
// Remove only outward motion. Parallel travel and the drive back are unrestricted.
function softEdge(a,dt){
 const dx=a.x-clamp(a.x,west-14,east+14),dz=a.z-clamp(a.z,north-14,south+14)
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
for(let [x,z] of palms)solid(x,z,.38,.38)
for(let b of colliders){b.c=1;b.s=0}
// Oriented rectangles. Project each pair on both sets of face normals,
// then locate the overlapping portion of the two contact faces.
function hull(a){
 const c=cos(a.h),s=sin(a.h)
 return {x:a.x,z:a.z,w:a.spec.width*.96,d:a.spec.length,c,s}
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
const masses=[960,1450,1870,1210,1490,1510,1850,1920,1410,1480,1740,2360,1520,2040,1850,1160]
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
  pursue(2);notify('Patrol collision   •   Backup called')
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
 for(let b of colliders){
  if(b.down)continue
  if(b.pole){
   if(abs(a.x-b.x)>travelX+4||abs(a.z-b.z)>travelZ+4)continue
   if(sweepPost(a,b,x,z))continue
  }else if(abs(a.x-b.x)>b.w+3||abs(a.z-b.z)>b.d+3)continue
  resolve(a,null,b)
 }
 for(let b of cars){
  if(b.flight||b===a||abs(a.x-b.x)>6||abs(a.z-b.z)>6)continue
  resolve(a,b)
 }
}
const keys={},held=(...codes)=>+codes.some(c=>keys[c]),approach=(a,b,k)=>a+clamp(b-a,-k,k)
// Electric lift mode. Height is world-space so it holds steady over rooftops.
function flightToggle(){
 const a=player
 if(a.id!==14)return notify('Flight is available in the Tesla Roadster')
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
 let floor=0
 for(let b of colliders){
  if(b.down)continue
  if(abs(x-b.x)<b.w+3.1&&abs(z-b.z)<b.d+3.1)floor=max(floor,b.top+1.4)
 }
 // Clearance around the tower blades.
 for(let r of rotors)if(abs(x-r.position.x)<24&&abs(z-r.position.z)<5)floor=max(floor,66)
 return floor
}
function clearPad(a,x,z){
 return x>west-10&&x<east+10&&z>north-10&&z<south+10&&!skyFloor(x,z)&&
  people.every(p=>hypot(x-p.x,z-p.z)>4)&&cars.every(o=>o===a||hypot(x-o.x,z-o.z)>5.8)
}
function landingPad(a){
 const x=clamp(a.x,west,east),z=clamp(a.z,north,south)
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
    if(occupied(X,Z)||colliders.some(b=>!b.down&&pushBox(X,Z,.35,b)))continue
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
  j.start=occupied(sx,sz)||colliders.some(b=>!b.down&&pushBox(sx,sz,.33,b))?landing:{x:sx,z:sz}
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
 const {power,speed,grip}=a.spec,isPlayer=a===player,drift=isPlayer&&keys.Space
 let gas=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),steer=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 let velocity=abs(a.v),braking=gas*a.v<-.25
 if(!isPlayer){gas=0;steer=0}
 const dirt=wheelSurface(a),traction=1-.55*dirt
 const lock=.59/(1+velocity*.038)
 a.steer=approach(a.steer,steer*lock,dt*(steer?1.94:3.35))
 const gripLimit=clamp((grip*2.5+5)/max(1,velocity),.51,1.66)*traction
 const yaw=clamp(a.v*Math.tan(a.steer)/(a.spec.length*1.226),-gripLimit,gripLimit)*(drift?1.48:1)
 a.h+=yaw*dt;spin(a,dt)
 a.slide-=yaw*a.v*dt*(drift?1.05:.65)
 a.slide*=Math.exp(-dt*(drift||clock-a.last<.48?1.75:grip*(1-a.damage*.003)*(1-.71*dirt)))
 let prev=a.v
 transmission(a,dt,gas&&!braking)
 if(braking)a.v=approach(a.v,0,dt*(a.id===15?39+.14*velocity:24)*traction)
 else if(gas&&a.fuel>0&&a.damage<100){
 let vMax=gas<0?13:speed
 let pull=(a.id===12||a.id===15)&&gas>0?power*(1-.24*(velocity/speed)**2)+velocity*velocity*.00076:power*max(0,1-(velocity/vMax)**2)
 if(a.id===15)pull*=gas<0?.31:.42+.58*clamp((velocity-8)/50,0,1)
 // Loose ground limits wheel thrust even on the high-power runway cars.
 pull=mix(pull,min(pull*.56,a.id===11?8:5.8),dirt)
 a.v+=gas*pull*(a.shift?.28:1)*dt*(1-.0058*a.damage)
 }
 a.v=approach(a.v,0,dt*(dirt*(1.25+.013*velocity*velocity)+(drift?10*traction:!isPlayer?7:gas?.27:1.9)+abs(a.steer)*velocity*.29+velocity*velocity*.00076))
 if(a.id===12||a.id===15)a.v=min(speed,a.v)
 if(isPlayer&&a.id===15&&a.v>=speed&&prev<speed){
  notify('1,000 KM/H   •   Hold S to brake',3)
  tone(1040,.24)
 }
 a.acc=(a.v-prev)/dt
 if(isPlayer)a.fuel=max(0,a.fuel-(velocity*.024+abs(gas)*.09)*dt)
 a.x+=(sin(a.h)*a.v+cos(a.h)*a.slide)*dt;a.z+=(-cos(a.h)*a.v+sin(a.h)*a.slide)*dt
 softEdge(a,dt);clearWalkers(a,x0,z0);contacts(a,x0,z0)
 if(!isPlayer&&abs(a.v)+abs(a.slide)+abs(a.turn)<.04)a.rolling=false
}
function walk(dt){
 let a=foot
 a.vy-=17*dt;a.y=max(0,a.y+a.vy*dt);if(!a.y)a.vy=0
 a.h+=(held('ArrowRight')-held('ArrowLeft'))*dt*2.52
 const lateral=held('KeyD')-held('KeyA'),forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
 const boost=held('ShiftLeft','ShiftRight')
 const pace=(boost?34:4.8)/max(1,hypot(lateral,forward))
 const accel=dt*(boost&&(forward||lateral)?64:138)
 a.strafe=approach(a.strafe,lateral*pace,accel)
 a.v=approach(a.v,forward*pace,accel)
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
 a.g.userData.head.rotation.x=-pitchLook*.55
 sync(a,dt)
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
   if(occupied(X,Z)||colliders.some(b=>!b.down&&pushBox(X,Z,.38,b)))continue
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
function pedestrian(p,dt){
 const {g}=p,x0=p.x,z0=p.z
 let dx=player.x-p.x,dz=player.z-p.z,d=hypot(dx,dz)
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
 let c=closestCar()
 if(!c)return notify('Move closer to a car')
 if(c.damage>=100)return notify('This car is wrecked')
 let alert=onDuty(c)?3:c.mode==='traffic'?1:0
 releaseMouse();orbit=0;cameraHeading=c.h;player=c;seatPlayer();c.indicate=0;c.mode='player';if(alert)pursue(alert);avatar.visible=false;notify(c.spec.name)
 }else{
 if(abs(player.v)>5)return notify('Brake before getting out')
 let c=player
 for(let sign of [-1,1]){
 let x=c.x+sign*cos(c.h)*(c.spec.width+.71),z=c.z+sign*sin(c.h)*(c.spec.width+.71)
 if(colliders.some(b=>!b.down&&pushBox(x,z,.37,b)))continue
 Object.assign(foot,{x,z,h:c.h,v:0,strafe:0,y:0,vy:0});player=foot;seatPlayer();cameraHeading=c.h;orbit=0;pitchLook=.16;lockMouse();avatar.visible=true;c.mode='parked';c.rolling=true;sync(foot,0);return
 }
 notify('No room here')
 }}
// Traffic uses junction waypoints. Patrol cars switch to direct steering in sight.
const gridX=x=>clamp(Math.round(x/pitch)*pitch,west,east),gridZ=z=>clamp(Math.round(z/pitch)*pitch,north,south)
function nextNode(a,cop){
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
 let x1=(o.x-o.w-a.x)/(dx||.0001),x2=(o.x+o.w-a.x)/(dx||.0001),z1=(o.z-o.d-a.z)/(dz||.0001),z2=(o.z+o.d-a.z)/(dz||.0001)
 if(max(0,min(x1,x2),min(z1,z2))<min(1,max(x1,x2),max(z1,z2)))return true}
 return false
}
// Keep a following gap, wait for the exit to clear and use the second
// same-direction lane to pass a stationary obstruction.
function trafficFlow(a,dt,goal,aim){
 const c=cos(a.h),s=sin(a.h),vertical=abs(c)>.71
 const gx=gridX(a.x),gz=gridZ(a.z)
 const stop=vertical?(a.z-gz)*Math.sign(c):(gx-a.x)*Math.sign(s)
 const redLight=(clock%18>11)===vertical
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
  const dx=abs(a.x-gridX(a.x)),dz=abs(a.z-gridZ(a.z))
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
  const a=car([11,12,13,14,2,1][i%6],palette[i%8],i%3===0?west+2.2:i%3===1?MAX+pitch+2.2:12*pitch+2.2,z,0,'traffic')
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
}
let money=250,owned={},best=0,heat=0,loot=0,hidden=0,caught=0,mode='',race=null,vault=null,destination=0,shopIndex=0,tint=0,noticeUntil=0,lastSkid=0
try{let save=JSON.parse(localStorage.getItem('port-sol-1'));if(save){money=save.money;owned=save.owned;best=save.best||0}}catch{}
function save(){try{localStorage.setItem('port-sol-1',JSON.stringify({money,owned,best}))}catch{}}
addEventListener('pagehide',save)
// Two crank revolutions per cycle. Uneven pulse amplitudes retain the
// distinctive low orders under the main firing frequency.
const cylinders=[3,4,6,4,8,10,0,8,10,8,8,8,8,8,0,12],limitsRPM=[6200,6800,5600,7350,7600,8650,16000,6600,8500,9000,7500,5900,8400,7200,16000,9100]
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
 }catch(e){console.warn('Audio unavailable',e);fader=null}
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
 const a=player,v=a===foot?hypot(a.v,a.strafe):abs(a.v),running=a!==foot&&a.damage<100&&a.fuel>0
 smooth(fader.gain,muted?0:.86)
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
function notify(t,d=3){$('toast').textContent=t;noticeUntil=clock+d}
function show(which,html=''){
 if(which)releaseMouse()
 mode=which;$('overlay').hidden=!which;$('panel').innerHTML=html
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
 let g=a.g
 a.beacons=[]
 for(let side of [-1,1]){
  let angle=side*PI/2,color=side<0?0x196eff:0xff152b
  box(g,patrolPaint,.941*side,.6,.017,.053,.42,1.89,.024)
  card(g,policeSign,.974*side,.604,.04,1.24,.344,angle)
  card(g,badge,.985*side,.60,-.763,.305,.305,angle)
  let lens=box(g,flat(color),.315*side,1.587,0,.575,.123,.283,.035)
  let flare=glow(g,.33*side,1.665,0,2.2,1.35,color,.83)
  let pool=card(g,new T.MeshBasicMaterial({color,map:glowTex,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),side*1.3,.046,.38,4.55,7)
  pool.rotation.x=-PI/2
  a.beacons.push({lens,flare,pool,color})
  box(g,black,side*.43,.411,-2.55,.061,.61,.115,.024)
 }
 box(g,black,0,.42,-2.575,1.15,.057,.061)
 box(g,patrolPaint,0,.921,2.074,1.64,.051,.66,.023)
 card(g,policeSign,0,.733,2.517,.902,.193)
 rod(g,black,V(.51,.942,2.15),V(.51,1.537,2.27),.012,6,.004)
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
function pursue(n){
 if(!heat){pursuitStart=clock;caught=0}
 heat=max(n,heat);hidden=0;seenNow=true;lastSight={x:player.x,z:player.z}
 dispatch();dispatched=clock
}
function clearPatrol(){
 heat=0;hidden=caught=0;amnesty=clock+12;seenNow=false;challenge=false
 for(let a of cars)if(a.mode==='cop'){
  a.mode='patrol';a.dest={x:gridX(a.x),z:gridZ(a.z)};a.reverse=0;a.stuck=0
 }
}
function quickChase(){
 if(player===foot||player.damage>=100||player.fuel<=0)return notify('Get a running car first')
 if(race||heat)return notify('Finish your current run first')
 challenge=true;pursue(2)
 notify('Interceptor run   •   Shake both units for $300',3)
}
function chase(dt){
 if(!heat){
  if(clock>=amnesty&&!race&&!player.flight&&player!==foot&&abs(player.x-(east-46))>18&&abs(player.v)>30.56){
   let a=closestOfficer()
   if(a&&distance(a,player)<47&&!blocked(a,player)){
    pursue(1);notify('Speed check   •   '+Math.round(abs(player.v)*3.6)+' km/h   •   Police alerted')
   }
  }
  return
 }
 let close=false
 seenNow=false
 for(let c of cars)if(c.mode==='cop'){
 let d=distance(c,player)
 if(!(player.alt>65)&&d<101&&!blocked(c,player)){
  seenNow=true;lastSight={x:player.x,z:player.z}
  if(!player.flight&&d<6.8&&abs(player.v)<3.8&&clock-pursuitStart+dt>=(loot?3:0))close=true
 }}
 if(clock-dispatched>5&&hidden<1){dispatch();dispatched=clock}
 hidden=seenNow?0:hidden+dt
 caught=close?caught+dt:max(0,caught-dt)
 if(caught>=3){
 clearPatrol();loot=0;money=max(0,money-25);race=null;save();notify('Caught! Bag lost   •   $25 fine',4);tone(118,.46)
 }else if(hidden>4+heat){
 let prize=challenge?300:loot
 clearPatrol();if(prize){money+=prize;notify('Clean getaway!   +$'+prize,4);loot=0;destination=1;save()}else notify('Patrol lost')
 tone(980,.4)
 }}
const arrows=['↑','→','↓','←'],dirs=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'],wasd=['KeyW','KeyD','KeyS','KeyA']
function sequence(bonus){return Array.from({length:bonus?8:6},()=>Math.floor(rand()*4))}
function bank(s){
 vault={site:s,seq:sequence(false),index:0,time:12,bonus:false,choice:false}
 show('vault');drawVault()
}
function drawVault(){
 const v=vault
 $('panel').innerHTML='<div class="eyebrow">'+v.site.name+' &nbsp; / &nbsp; '+(v.bonus?'Vault 02':'Vault 01')+'</div>'+
 (v.choice?'<h2>Take $700 or risk it?</h2>Escape now with enough for any car, or open the second vault for $1,200. Miss the timer and lose half the first bag.<p><kbd>E</kbd> Get away &nbsp; <kbd>Space</kbd> Second vault</p>':
 '<h2>Match the arrows</h2>Use arrow keys or WASD from left to right. A miss costs one second.<div class="tiles">'+v.seq.map((k,i)=>'<div class="'+(i<v.index?'done':i===v.index?'next':'')+'">'+arrows[k]+'</div>').join('')+'</div><em id="timer">'+v.time.toFixed(1)+'s</em> &nbsp; / &nbsp; '+(v.bonus?'$1,200':'$700')+' &nbsp; · &nbsp; Esc to leave')
}
function getaway(amount){
 vault.site.cool=clock+65;vault=null;show('');loot=amount;pursue(amount>700?3:2)
 notify(amount?'$'+amount+' in the bag   •   Lose the patrol':'Alarm! Lose the patrol');tone(215,.45)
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
 if(v.seq[v.index]===dir){v.index++;tone(330+v.index*85)}else{v.time-=1;tone(120);flash=.24}
 if(v.time<=0)return getaway(v.bonus?350:0)
 if(v.index===v.seq.length){if(v.bonus)return getaway(1200);v.choice=true}
 drawVault()
}
function shop(){
 show('shop','<div class="eyebrow">Vista Motors &nbsp; / &nbsp; $'+Math.floor(money)+'</div><h2>Pick your ride</h2>'+
 showroom.map(i=>{const a=models[i];return '<div data-buy="'+i+'" class="row '+(i===shopIndex?'picked':'')+'"><b>'+a.name+'</b><span>'+Math.round(a.speed*3.6)+' km/h</span><b>'+(owned[i]!==undefined?'OWNED':'$'+a.price)+'</b></div>'}).join('')+
 '<div style="display:flex;gap:9px;margin:16px 0">'+palette.map((c,i)=>'<div data-tint="'+i+'" style="cursor:pointer;background:#'+c.toString(16).padStart(6,'0')+';width:30px;height:23px;border:2px solid '+(i===tint?'white':'transparent')+'"></div>').join('')+'</div><kbd>↑ ↓</kbd> Model &nbsp; <kbd>← →</kbd> Paint &nbsp; <kbd>Enter</kbd> Drive &nbsp; <kbd>Esc</kbd> Exit<div id="poor"></div>')
}
function buy(){
 let id=shopIndex,price=owned[id]===undefined?models[id].price:0
 if(money<price){$('poor').textContent='Earn $'+Math.ceil(price-money)+' more';tone(129);return}
 money-=price;owned[id]=tint;save()
 if(player!==foot)player.mode='parked'
 avatar.visible=false
 let spot=[-136,-129,-143,-122,-150,-115,-157].find(z=>cars.every(a=>hypot(a.x-7,a.z-z)>5.6))
 if(!spot)spot=-110
 let old=cars.find(a=>a.owned===id)
 if(old){scene.remove(old.g);cars.splice(cars.indexOf(old),1);repair(old);old.paint.dispose()}
 player=car(id,palette[tint],7,spot,0,'player');seatPlayer();player.owned=id;player.fuel=100;cameraHeading=0
 show('');notify('Your '+player.spec.name+'   •   Saved');tone(750)
}
$('panel').onclick=e=>{
 if(mode==='crash')return respawn()
 if(mode==='look'){
 if(e.target.dataset.wear!=null)return dress('Enter')
 if(e.target.dataset.step){field=+e.target.dataset.row;dress(+e.target.dataset.step>0?'ArrowRight':'ArrowLeft')}
 return
 }
 let i=e.target.closest('[data-buy]')?.dataset.buy,t=e.target.dataset.tint
 if(t!=null){tint=+t;shop()}else if(i!=null){if(+i===shopIndex)buy();else{shopIndex=+i;tint=owned[shopIndex]??tint;shop()}}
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
function nearestSite(){
 if(player.flight)return
 return sites.find(s=>distance(player,s)<(s.type==='Bank'?6:s.type==='Motors'?10:7))
}
function interact(){
 if(heat)return notify('Lose the patrol first')
 if(race)return notify('Finish the run or press X to cancel')
 const s=nearestSite();if(!s)return notify('Follow the gold arrow to the marker')
 if(s.type==='Bank'){
 if(player!==foot)return notify('Park and press F to get out')
 if(s.cool>clock)return notify('Vault resets in '+Math.ceil(s.cool-clock)+'s')
 bank(s);return}
 if(abs(player.v)>3)return notify('Slow down before stopping')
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
function atlas(){
 show('atlas','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Street map</div><h2>'+district(player.x,player.z)+'</h2><canvas id="atlas" width="760" height="840" style="width:100%;max-height:61vh;object-fit:contain"></canvas><p><kbd>Q</kbd> '+sites[destination].name+' &nbsp; · &nbsp; <kbd>N</kbd> Back</p>')
 const c=$('atlas').getContext('2d')
 c.fillStyle='#17374b';c.fillRect(0,0,760,840)
 c.save();const scale=min(740/(east-west+152),820/(south-north+152))
 c.translate(380-(east+west)*scale/2,420-(north+south)*scale/2);c.scale(scale,scale)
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
 for(let b of colliders)if(b.w>2)c.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d)
 c.textAlign='center';c.font='bold 35px Arial';c.lineWidth=7;c.strokeStyle='#16152a'
 for(let [name,x,z,angle] of [['NORTH RIDGE',340,-407,0],['DUNE BEACH',-48,46,-PI/2],['PORT SOL',316,143,0],['SOUTH GARDENS',348,508,0],['EAST AIRFIELD',east-46,46,-PI/2],['IRON QUAY',1012,184,0],['RED MESA',730,842,0],['EVERGREEN',552,-730,0]]){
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
 Object.assign(player,{x:east-46,z:south-12,h:0,v:0,slide:0,turn:0,steer:0})
 cameraHeading=orbit=0
 notify('East Airfield   •   Hold W for a top speed run',4)
}
function recover(){
 if(heat||race)return notify('Recovery unavailable during a chase or run')
 if(player===foot)return
 if(abs(player.v)>4)return notify('Slow down for recovery')
 let a=player,x=gridX(a.x),z=gridZ(a.z)
 let candidates=[]
 for(let i of [0,1,-1,2,-2,3,-3]){
 candidates.push([x+2.4,clamp(a.z+i*7,north,south),0],[clamp(a.x+i*7,west,east),z+2.4,PI/2])}
 let spot=candidates.find(([x,z])=>cars.every(b=>a===b||hypot(x-b.x,z-b.z)>5.5))
 if(!spot)return notify('Road blocked   •   Find another car')
 let wreck=a.damage>=100
 if(wreck){repair(a);money=max(0,money-25)}
 Object.assign(a,{x:spot[0],z:spot[1],h:spot[2],v:0,slide:0,turn:0,fuel:max(7,a.fuel)})
 save();notify(wreck?'Rebuilt and towed to the road':'Back on the road')
}
function pause(){
 show('pause','<div class="eyebrow">Port Sol &nbsp; / &nbsp; Paused</div><h2>Road book</h2><p>L · Roadster flight &nbsp; / &nbsp; Space ↑ &nbsp; Shift ↓<br>K · Wardrobe &nbsp; / &nbsp; V · Speed strip<br>WASD or arrows &nbsp; · &nbsp; Drive and walk<br>Space &nbsp; · &nbsp; Handbrake or jump &nbsp; / &nbsp; Shift &nbsp; · &nbsp; Super sprint<br>F &nbsp; · &nbsp; Enter or exit &nbsp; / &nbsp; E &nbsp; · &nbsp; Interact<br>N · Map &nbsp; / &nbsp; Q · Destination &nbsp; / &nbsp; X &nbsp; · &nbsp; Cancel run<br>Mouse · Look on foot / A D · Strafe<br>Drag · Look while driving &nbsp; / &nbsp; C &nbsp; · &nbsp; Camera<br>R &nbsp; · &nbsp; Recovery &nbsp; / &nbsp; T &nbsp; · &nbsp; Change time<br>J &nbsp; · &nbsp; Police chase &nbsp; / &nbsp; B &nbsp; · &nbsp; Look back<br>H &nbsp; · &nbsp; Horn &nbsp; / &nbsp; G &nbsp; · &nbsp; Graphics &nbsp; / &nbsp; M &nbsp; · &nbsp; Sound</p><em>Park beside a bank, step out and approach the green ring. Escape by turning corners until the patrol loses sight.</em><p><kbd>P</kbd> Resume</p>')
}
let far=false
function start(){
 if(active)return
 active=true;$('front').hidden=true;$('hud').hidden=false;initAudio();notify('F to switch   •   McLaren, M5 and Roadster on the right   •   V for speed strip',5)
}
$('play').onclick=start
function startAtDusk(){
 solar=PI+.078;lighting();capture();start();quickChase()
}
$('run').onclick=startAtDusk
function command(code){
 if(!active){if(code==='KeyZ')return startPagani();if(code==='KeyL')return startFlight();if(code==='KeyJ'){startAtDusk()}else if(['Enter','Space','KeyW'].includes(code))start();return}
 if(accident){if(code==='Enter'||code==='KeyR')respawn();return}
 if(mode==='atlas'){
  if(code==='KeyQ'){destination=(destination+1)%sites.length;atlas()}
  else if(['Escape','KeyN','KeyP'].includes(code))show('')
  return
 }
 if(mode==='look')return dress(code)
 if(mode==='vault')return vaultKey(code)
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
 if(player.flight&&['KeyF','KeyV','KeyR','KeyJ','KeyE'].includes(code))return notify('Press L to land first')
 switch(code){
 case 'KeyL':flightToggle();break
 case 'Space':if(player===foot&&!foot.y)foot.vy=8.35;break
 case 'KeyK':draft=outfit.slice();field=0;wardrobe();break
 case 'KeyJ':quickChase();break
 case 'KeyF':switchCar();break
 case 'KeyE':interact();break
 case 'KeyQ':destination=(destination+1)%sites.length;break
 case 'KeyV':speedStrip();break
 case 'KeyN':atlas();break
 case 'KeyR':recover();break
 case 'KeyX':if(race){race=null;notify('Run cancelled')}break
 case 'KeyT':solar=night>.5?.08:sin(solar)>.48?4.5:1.35;lighting();capture();break
 case 'KeyC':far=!far;break
 case 'KeyG':quality=1-quality;wetLevel.value=quality;resize();notify(quality?'Full reflections':'Performance mode');break
 case 'KeyM':muted=!muted;if(mixBus)smooth(mixBus.gain,muted?0:1);notify(muted?'Muted':'Sound on');break
 }
}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey)return
 if(['Space',...dirs].includes(e.code))e.preventDefault()
 if(!e.repeat)command(e.code)
 if(!mode)keys[e.code]=true
})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('blur',()=>{for(let k in keys)keys[k]=false;if(active&&!mode&&!accident)pause()})
let pitchLook=.16
const screenCanvas=$('screen')
function releaseMouse(){
 if(document.pointerLockElement===screenCanvas)document.exitPointerLock()
}
function lockMouse(){
 if(mode||!active||player!==foot||document.pointerLockElement)return
 try{screenCanvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
screenCanvas.onclick=lockMouse
document.addEventListener?.('pointerlockchange',()=>{
 if(mode||player!==foot)releaseMouse()
})
function mouseLook(e){
 if(mode||!active)return
 if(player===foot){
 if(document.pointerLockElement!==screenCanvas&&!(e.buttons&1))return
 foot.h=angle(foot.h+e.movementX*.00265)
 pitchLook=clamp(pitchLook+e.movementY*.0024,-.99,1.17)
 }else if(e.buttons&1)orbit+=e.movementX*.008
}
addEventListener('mousemove',mouseLook)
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
 for(let b of colliders)if(b.w>2&&abs(b.x-x)<218&&abs(b.z-z)<218)nav.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2)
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
function html(id,s){if($(id)._text!==s){$(id)._text=s;$(id).innerHTML=s}}
function hud(){
 let a=player,s=nearestSite(),driving=a!==foot,r=race,dest=heat?null:r?r.points[r.index]:sites[destination],hint=''
 if(clock>noticeUntil)$('toast').textContent=''
 html('stats','<b>$'+Math.floor(money).toLocaleString()+'</b>'+(heat?'<em>'+('◆ '.repeat(heat))+(loot?' $'+loot+' BAG':'')+'</em>':district(a.x,a.z).toUpperCase()))
 html('speed',driving?a.spec.name+'<br><small><em>'+(a.v<-.4?'R':a.gear||1)+'</em> &nbsp; '+(a.damage>=100||!a.fuel?'OFF':Math.round((a.rpm||850)/50)*50+' RPM')+'</small><br><strong>'+Math.round(abs(a.v)*3.6)+'</strong> <small>KM/H</small><br><small><em>FUEL '+Math.ceil(a.fuel)+'%</em> &nbsp; BODY '+Math.ceil(100-a.damage)+'%</small>':hypot(a.v,a.strafe)>6?'<em>SUPER SPRINT</em><br><strong>'+Math.round(hypot(a.v,a.strafe)*3.6)+'</strong> <small>KM/H</small>':'<kbd>K</kbd> Wardrobe<br><kbd>Space</kbd> Jump<br><kbd>Shift</kbd> Super sprint')
 if(!driving&&closestCar())hint='<kbd>F</kbd> Take '+closestCar().spec.name
 if(s&&!heat&&!r){
 hint=s.type==='Bank'&&driving?'<kbd>F</kbd> Exit to rob the bank':'<kbd>E</kbd> '+({Bank:'Rob '+s.name,Motors:'Browse cars from $35',Fuel:'Fill tank · $0.25 per %',Repair:'Rebuild car · $25',Sprint:'Start sprint'+(best?' · Best '+best.toFixed(1)+'s':''),Delivery:'Deliver fragile glass'})[s.type]
 if(!driving&&closestCar())hint+=' &nbsp; <kbd>F</kbd> Enter car'
 }
 if(driving&&(a.damage>=100||a.fuel===0))hint=(a.damage>=100?'Wrecked':'Empty tank')+' &nbsp; <kbd>F</kbd> Exit'+(heat?'':' &nbsp; <kbd>R</kbd> Recover')
 if(r&&a!==r.car)hint='Return to your mission car or press X to cancel'
 if(a.id===15&&!r&&!heat&&!hint){
  if(abs(a.x-east+46)<17){
   hint='<kbd>W</kbd> Accelerate &nbsp; <kbd>S</kbd> Brake &nbsp; · &nbsp; '+max(0,Math.round(cos(a.h)>0?a.z-north:south-a.z))+' m left'
  }else if(abs(a.v)<4)hint='<kbd>V</kbd> Test the Pagani at East Airfield'
 }
 if(a.id===14&&!r){
  if(a.flight)hint='<em>'+Math.round(a.alt)+' m</em> &nbsp; '+(a.landing?'Auto landing &nbsp; <kbd>L</kbd> Cancel':'<kbd>Space</kbd> Up &nbsp; <kbd>Shift</kbd> Down &nbsp; <kbd>L</kbd> Land')
  else if(a.fuel&&a.damage<100)hint+='<kbd>L</kbd> Fly Roadster'
 }
 if(!driving&&document.pointerLockElement!==screenCanvas)hint+=' &nbsp; Click to look around'
 html('hint',hint)
 let info
 if(heat){
 const unit=closestOfficer(true),range=unit?Math.round(distance(unit,a))+' m':'Dispatch'
 let state=caught>.12?'MOVE  '+(3-caught).toFixed(1)+'s':hidden>.1?'SEARCHING  '+Math.ceil(4+heat-hidden)+'s':'IN PURSUIT'
 info='<b>'+state+'</b>Nearest unit  ·  '+range+' &nbsp; <kbd>B</kbd> Look back'
 }
 else if(r)info='<b>'+(r.sprint?'Coast Sprint':'Glass Express')+' · '+Math.ceil(r.limit-clock+r.start)+'s</b>Gate '+(r.index+1)+' / '+r.points.length+(r.sprint?'':' · Cargo '+Math.ceil(r.integrity)+'%')
 else info='<b style="color:'+dest.color+'">'+dest.name+'</b><kbd>Q</kbd> Next stop &nbsp; <kbd>N</kbd> Map &nbsp; <kbd>P</kbd> Menu'
 html('guide',info)
 if(dest){
 let bearing=angle(atan2(dest.x-a.x,a.z-dest.z)-cameraHeading-(keys.KeyB?PI:0))
 html('target','<span style="display:inline-block;transform:rotate('+bearing+'rad)">➤</span> &nbsp; '+Math.round(distance(dest,a))+' m'.toString())
 $('target').firstElementChild.style.transform='rotate('+(bearing-PI/2)+'rad)'
 }
 if(heat){
 const percent=caught>0?caught/3:hidden/(4+heat)
 html('target','<div id="dispatch">'+(caught>.1?'DRIVE AWAY':hidden>.1?'STAY OUT OF SIGHT':'BREAK LINE OF SIGHT')+'<div><i style="width:'+clamp(percent*100,0,100)+'%"></i></div></div>')
 }
 $('target').hidden=false
 $('hud').className=heat?(hidden>.1?'searching':'pursuit'):''
 let unit=closestOfficer()
 html('radio',heat?(challenge?'INTERCEPTOR &nbsp; / &nbsp; $300':'PATROL &nbsp; / &nbsp; '+cars.filter(c=>c.mode==='cop').length+' UNITS'):r?'':(unit&&distance(unit,a)<56?'RADAR &nbsp; · &nbsp; 110 KM/H':'POLICE')+' &nbsp; <kbd>J</kbd> Chase')
 map(dest)
 routeRing.visible=!!r
 if(r)routeRing.position.set(dest.x,.126,dest.z)
 for(let b of sites){b.marker.visible=!r&&!heat&&!(b.cool>clock);b.marker.children[1].rotation.y=clock*2;b.marker.children[1].position.y=2.63+sin(clock*2)*.19}
}
const headlights=new T.SpotLight(0xffebc3,0,43,.6,.6,1.45)
scene.add(headlights,headlights.target)
function follow(dt){
 let a=player,walking=a===foot,speed=walking?hypot(a.v,a.strafe):abs(a.v)
 cameraHeading=walking?a.h:cameraHeading+angle(a.h-cameraHeading)*(1-Math.exp(-dt*5.9))
 orbit*=Math.exp(-dt*1.58)
 let heading=cameraHeading+orbit+(keys.KeyB?PI:0),back=(walking?4.1:6.58)+min(speed*.047,2)+(far?4.25:0)
 if(a.flight)back+=2.4
 if(walking)back*=cos(pitchLook)
 let F=sin(heading),G=-cos(heading),dist=back
 for(let o of colliders){
  if(o.down)continue
 if(a.flight&&a.alt>o.top)continue
 if(abs(o.x-a.x)>o.w+back||abs(o.z-a.z)>o.d+back)continue
 let x1=(a.x-o.x-o.w-.24)/(F||.001),x2=(a.x-o.x+o.w+.24)/(F||.001),z1=(a.z-o.z-o.d-.24)/(G||.001),z2=(a.z-o.z+o.d+.24)/(G||.001)
 let near=max(min(x1,x2),min(z1,z2))
 if(near>0&&near<min(max(x1,x2),max(z1,z2)))dist=min(dist,near)
 }
 shake*=Math.exp(-dt*8);flash=max(0,flash-dt)
 if(walking){
 const y=max(.28,1.51+a.y*.66+Math.tan(pitchLook)*dist)
 cam.position.set(a.x-F*dist,y,a.z-G*dist)
 cam.lookAt(cam.position.x+F*cos(pitchLook),y-sin(pitchLook),cam.position.z+G*cos(pitchLook))
 }else if(a.flight){
 const rise=clamp(a.alt/45,0,1)
 cam.position.set(a.x-F*dist,a.alt+2.8+dist*(.12+rise*.32),a.z-G*dist)
 cam.lookAt(a.x+F*2.4,a.alt+.96,a.z+G*2.4)
 }else{
 cam.position.set(a.x-F*dist+shake*(rand()-.5),(walking?2.31:2.47)+(far?1.83:0)+(back-dist)*.48+shake*rand(),a.z-G*dist)
 cam.lookAt(a.x+F*2.4,walking?1.28:1.06,a.z+G*2.4)
 }
 cam.fov=mix(cam.fov,59+min(speed*.31,15),dt*5);cam.updateProjectionMatrix()
 headlights.intensity=walking||a.flight?0:night*155*a.fronts.filter(o=>o.visible).length
 headlights.position.set(a.x+sin(a.h)*2.3,.83,a.z-cos(a.h)*2.3)
 headlights.target.position.set(a.x+sin(a.h)*17,.12,a.z-cos(a.h)*17)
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
 solar=(solar+dt*.0065)%(PI*2);lighting()
 updatePoles(dt)
 amber.color.set(clock%18>9.5&&clock%18<=11?0xffab12:0x593324)
 signalRed.color.set(clock%18>11?0xff2611:0x4e2423);signalGreen.color.set(clock%18<=9.5?0x41ffa1:0x23423a)
 if(player===foot)walk(dt);else drive(player,dt)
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
 debris(dt)
 chase(dt);progress();tyres(dt)
 follow(dt)
}
let lastCapture=0,frames=0
function frame(now){
 requestAnimationFrame(frame)
 let dt=min(.065,(now-lastFrame)/1000||.016);lastFrame=now
 if(mode){
 if(mode==='vault'&&!vault.choice){
 vault.time-=dt
 if(vault.time<=0)getaway(vault.bonus?350:0)
 else $('timer').textContent=vault.time.toFixed(1)+'s'}
 return
 }
 clock+=dt
 if(active){
 let steps=Math.ceil(dt/(player!==foot&&abs(player.v)>68?min(.0075,1.15/abs(player.v)):.013))
 for(let i=0;i<steps&&!accident;i++)update(dt/steps)
 if(accident){aftermath(dt);return}
 sound();hud()
 if(clock-lastCapture>9){capture();lastCapture=clock}
 }else if(frames++%2)return
 render()
}
populate()
policeFleet()
for(let a of cars){a.g.visible=distance(a,player)<130;sync(a,0)}
for(let p of people)p.g.visible=false
for(let s of sites)s.marker.visible=false
boot()
requestAnimationFrame(frame)
