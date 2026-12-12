import * as T from "three"
import {paint} from "./textures"

// Model axes: nose down -Z, loading ramp at the positive Z end.
export function aircraft(scene:T.Scene){
 const plane=new T.Group()
 scene.add(plane)
 const white=0xf2f5fc, blue=0x10264d,teal=0x00cede,metal=0x869fbe
 const mats=new Map<number,T.Material>()
 const cube=new T.BoxGeometry()
 function add(geo:T.BufferGeometry,color:number,x:number,y:number,z:number,parent=plane){
   if(!mats.has(color))mats.set(color,color===teal?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.43,metalness:.16}))
   const m=new T.Mesh(geo,mats.get(color))
   m.position.set(x,y,z);parent.add(m);return m
 }
 function panel(color:number,x:number,y:number,z:number,w:number,h:number,d:number,parent=plane){
   const m=add(cube,color,x,y,z,parent);m.scale.set(w,h,d);return m
 }
 function foil(points:number[][],height:number,c:number,y:number){
   const path=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
   const geo=new T.ExtrudeGeometry(path,{depth:height,bevelThickness:.045,bevelSize:.048,bevelSegments:2})
   const m=add(geo,c,0,y,0);m.rotation.x=-Math.PI/2
   return m
 }
 function hull(profile:number[][],color:number,x:number,y:number,z:number){
   const geo=new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),40)
   const body=add(geo,color,x,y,z)
   body.rotation.x=Math.PI/2
   return body
 }
 hull([[-9,0],[-8.85,.62],[-8.3,1.19],[-7.4,1.56],[-6.2,1.77],[-4,1.9],[4.5,1.9],[6,1.75],[8.7,1.35],[9,0]],white,0,0,0)
 hull([[-7.5,1.48],[-5,1.8],[5,1.82],[8.5,1.32]],blue,0,-.23,0)
 hull([[3.5,1.925],[4.45,1.925],[5.15,1.865]],teal,0,0,0)
 hull([[5.3,1.836],[6,1.76],[8.72,1.36]],blue,0,0,0)
 panel(0x091429,0,-.3,8.88,2.43,1.96,.3)
 panel(metal,0,-1.27,9.75,2.51,.14,2.1).rotation.x=.07
 // Vertical stabilizer: the silhouette lies in the Y/Z plane.
 const tail=new T.Shape([new T.Vector2(2.5,1),new T.Vector2(8.1,5.45),new T.Vector2(10.6,5.45),new T.Vector2(9.1,.63)])
 const rudder=add(new T.ExtrudeGeometry(tail,{depth:.27,bevelEnabled:false}),blue,.135,0,0)
 rudder.rotation.y=-Math.PI/2
 panel(teal,0,5.41,9.34,.35,.18,2.55)
 const rotors:T.Group[]=[]
 const strobe=new T.SpriteMaterial({
   map:paint(64,64,c=>{
     const grad=c.createRadialGradient(32,32,0,32,32,31)
     grad.addColorStop(0,"white");grad.addColorStop(.25,"#fff5");grad.addColorStop(1,"#fff0")
     c.fillStyle=grad;c.fillRect(0,0,64,64)
   }),depthWrite:false,blending:T.AdditiveBlending
 })
 const decal=paint(512,128,c=>{
   c.fillStyle="#0c2147";c.font="italic 900 65px sans-serif";c.fillText("DUBAI DROP",15,88)
 })
 for(const s of [-1,1]){
   const side=(a:number[][])=>a.map(([x,z])=>[x*s,z])
   foil(side([[.7,-3.65],[9,-2.36],[14.6,.63],[14.6,2.33],[9,1.75],[.7,1.9]]),.34,white,1.29)
   foil(side([[10,-1.79],[14.6,.63],[14.6,2.33],[10,1.8]]),.36,blue,1.3)
   foil(side([[12,-.8],[12.75,-.42],[12.75,2.14],[12,2.05]]),.08,teal,1.64)
   foil(side([[.35,5.23],[5.6,8.5],[5.6,9.6],[.35,8.43]]),.2,white,1.02)
   panel(teal,5.55*s,1.17,9,.18,.22,1.22)
   panel(blue,14.65*s,1.97,1.5,.15,1.24,1.8).rotation.z=-s*.29
   panel(teal,14.8*s,2.55,1.5,.2,.2,1.8)
   const marker=new T.Sprite(strobe)
   marker.position.set(s*14.9,2.67,1.75)
   marker.scale.setScalar(1.8)
   plane.add(marker)
   panel(blue,s*5.65,1.7,.74,7,.025,.032)
   panel(metal,s*5.62,1.703,-1.53,7.4,.026,.034).rotation.y=-s*.15
   for(let i=0;i<7;i++){
     panel(metal,s*1.45,1.18,-3+i*.91,.12,.05,.11)
   }
   for(let i=0;i<6;i++)panel(metal,s*(3+i*1.14),1.68,1.15,.032,.015,1.08)
   const label=new T.Mesh(new T.PlaneGeometry(5.8,1.45),new T.MeshBasicMaterial({map:decal,transparent:true}))
   label.rotation.x=-Math.PI/2;label.position.set(s*6.5,1.71,-.47);plane.add(label)
   panel(blue,s*.69,.89,-7.57,1.4,.87,.18).rotation.set(-.52,-s*.29,0)
   for(let j=0;j<8;j++)panel(blue,s*1.85,.29,-4.44+j*.9,.12,.43,.42)
   for(const x of [4.05,8.25]){
     const z=x>6?-2:-2.9
     hull([[-2,0],[-1.74,.64],[-1.4,.89],[1.67,.87],[2.4,.61],[2.9,.42],[2.9,0]],blue,x*s,1.03,z)
     hull([[-1.45,.9],[-1.05,.91]],teal,x*s,1.03,z)
     hull([[1.25,.89],[1.72,.89]],metal,x*s,1.03,z)
     const blades=new T.Group()
     blades.position.set(s*x,1.03,z-1.94);plane.add(blades);rotors.push(blades)
     const disc=new T.Mesh(new T.RingGeometry(.44,1.92,40),new T.MeshBasicMaterial({color:0x182743,side:T.DoubleSide,transparent:true,opacity:.26,depthWrite:false}))
     blades.add(disc)
     for(let j=0;j<3;j++)panel(0x19283e,0,0,0,.17,3.82,.095,blades).rotation.z=Math.PI*j/3
     add(new T.SphereGeometry(.34,12,10),metal,0,0,-.1,blades)
   }
   panel(teal,s*1.07,-1.2,9.7,.094,.08,2.06)
 }
 return {plane,spin(t:number){
   const phase=t%1.55
   strobe.opacity=phase<.075||phase>.16&&phase<.225?.96:.06
   rotors.forEach(b=>b.rotation.z=t*20)
 }}
}
