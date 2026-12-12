import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {landingZ,type Run} from './run'
import {paint as texture} from './textures'

export function vehicle(scene:T.Scene,truck:boolean){
 const root=new T.Group(),body=new T.Group()
 scene.add(root);root.add(body)
 const paint=truck?0xff8428:0x05cadd,glass=0x10213a,trim=0x111923,steel=0x91afc8,red=0xff3042
 const mats=new Map<number,T.Material>()
 function part(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=.05){
   if(!mats.has(c))mats.set(c,c===red||c===0xffffff?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:.31,roughness:.32}))
   const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mats.get(c));m.position.set(x,y,z);body.add(m);return m
 }
 const length=truck?5.92:4.45,w=truck?2.35:2
 const glowMap=texture(64,64,c=>{
   const fade=c.createRadialGradient(32,32,1,32,32,31)
   fade.addColorStop(0,"#fff");fade.addColorStop(.32,"#ffffff50");fade.addColorStop(1,"#ffffff00")
   c.fillStyle=fade;c.fillRect(0,0,64,64)
 })
 const glow=new T.SpriteMaterial({map:glowMap,color:0xff3520,blending:T.AdditiveBlending,depthWrite:false})
 const beam=new T.MeshBasicMaterial({map:glowMap,color:0xfff1cd,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 part(trim,0,truck?.69:.36,0,w,.31,length,.14)
 part(paint,0,truck?1.15:.68,0,w,truck?.8:.57,length,.21)
 if(truck){
   part(paint,0,1.77,-1.86,2.33,2.26,2.18,.22)
   part(glass,0,2.25,-1.86,2.38,.84,2.14,.17)
   part(steel,0,2.91,-1.86,2.5,.18,2.45)
   part(0x314968,0,1.78,1.08,2.26,1.12,3.7,.12)
   for(let i=0;i<8;i++)part(trim,0,1.81,-.58+i*.47,2.3,1.18,.084)
   part(steel,0,1.37,2.97,2.24,.11,.09)
   for(let i=-1;i<=1;i++)part(0xffffff,i*.66,2.99,-2.88,.31,.14,.12)
 }else{
   part(glass,0,1.005,.04,1.83,.73,2.65,.32)
   part(paint,0,1.36,.06,1.57,.103,1.63)
   part(glass,0,1.15,.99,1.57,.13,1.04).rotation.x=.39
   part(trim,0,.73,2.2,1.85,.35,.095)
   part(trim,0,1.07,2.02,2.12,.074,.28)
   for(const s of [-1,1])part(trim,s*.69,.98,2.03,.045,.19,.17)
 }
 for(const s of [-1,1]){
   part(red,s*w*.315,truck?1.04:.78,length*.5,.55,.11,.06)
   const rear=new T.Sprite(glow)
   rear.scale.set(1.35,.58,1);rear.position.set(s*w*.315,truck?1.04:.78,length*.5+.055)
   body.add(rear)
   const pool=new T.Mesh(new T.PlaneGeometry(5,15),beam)
   pool.rotation.x=-Math.PI/2
   pool.position.set(s*1.23,.043,-length*.5-4)
   root.add(pool)
   part(steel,s*w*.33,truck?.61:.28,length*.49,.24,.13,.21)
   part(trim,s*w*.33,truck?.61:.28,length*.49+.02,.19,.083,.21)
   part(0xffffff,s*w*.32,truck?1.13:.69,-length*.5,.47,.11,.04)
   part(steel,s*(w*.5+.11),truck?2.14:1.03,truck?-2.33:-.68,.25,.14,.23)
   part(trim,s*w*.49,truck?.64:.31,0,.12,.123,length*.48)
 }
 const plate=part(0xffffff,0,truck?.87:.57,length*.5+.055,.48,.17,.05)
 plate.material=new T.MeshBasicMaterial({map:texture(128,44,c=>{
   c.fillStyle="#f9fafb";c.fillRect(0,0,128,44)
   c.fillStyle="#07152f";c.font="bold 26px sans-serif";c.fillText("DXB  17",13,33)
 })})
 const wheels:T.Group[]=[]
 const r=truck?.54:.38
 for(const s of [-1,1])for(const z of truck?[-1.95,1.03,2.22]:[-1.43,1.43]){
   const wheel=new T.Group();wheel.position.set(s*w*.469,r,z)
   const tyre=new T.Mesh(new T.CylinderGeometry(r,r,.34,24),mats.get(trim))
   tyre.rotation.z=Math.PI/2;wheel.add(tyre)
   const hub=new T.Mesh(new T.CylinderGeometry(r*.62,r*.62,.36,20),mats.get(steel))
   hub.rotation.z=Math.PI/2;wheel.add(hub)
   for(let i=0;i<4;i++){
     const spoke=new T.Mesh(new T.BoxGeometry(.37,.047,r*1.09),mats.get(trim))
     spoke.rotation.x=i*Math.PI/4;wheel.add(spoke)
   }
   root.add(wheel);wheels.push(wheel)
 }
 root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}})
 let lastSpeed=0
 return (run:Run,dt:number,visible:boolean)=>{
   root.visible=visible
   if(!visible)return
   root.position.copy(run.p)
   if(run.mode!=="play")return
   const turn=run.bank
   const route=landingZ-run.p.z
   beam.opacity=run.palm?.09+.61*T.MathUtils.smoothstep(route,275,296)*T.MathUtils.smoothstep(391-route,0,17):0
   const accel=T.MathUtils.clamp((run.forward-lastSpeed)/Math.max(.001,dt)/50,-1,1)
   lastSpeed=run.forward
   root.rotation.y=-turn*.24
   body.rotation.z=turn*.05
   body.position.y=-.12*Math.sin(run.landed/.55*Math.PI*2)*run.landed/.55
   body.rotation.x=T.MathUtils.damp(body.rotation.x,.037*accel,9,dt)
   glow.opacity=T.MathUtils.damp(glow.opacity,accel<-.05?.95:.27,11,dt)
   for(const wheel of wheels){
     wheel.rotation.order="YXZ"
     wheel.rotation.y=wheel.position.z<0?-turn*.23:0
     wheel.rotation.x-=run.forward*dt/r
   }
 }
}
