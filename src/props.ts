import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Run,railHeight,railWidth,landingZ} from './run'
import {palmIndex,palmLength,palmPose,roadWidth} from './palm'
import {boatTraffic,datePalms} from "./coast"
import {buildSurface} from "./palmRoad"
import {venues,plazaOffset} from "./venues"

type Box=(m:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number,ry?:number,rz?:number,rx?:number)=>void
type Flush=(parent:T.Group)=>void
const gold=0xffca75,white=0xe3efff,blue=0x193c66,cyan=0x53edff,pink=0xff7097
const sides=[-1,1]
const tau=Math.PI*2

function streetFurniture(parent:T.Group){
 const loader=new GLTFLoader()
 for(const [name,count] of [['painted_wooden_bench',16],['wooden_lantern_01',6]] as const){
   loader.load(`/${name}.gltf`,({scene})=>{
    scene.updateMatrixWorld()
    const loc=new T.Object3D()
    scene.traverse(part=>{
      if(!(part instanceof T.Mesh))return
      const mesh=new T.InstancedMesh(part.geometry,part.material,count)
      for(let i=0;i<count;i++){
        const side=i%2?1:-1,j=Math.floor(i/2)
        if(count===16){
          loc.position.set(side*10,1.03,-260-9*j)
          loc.rotation.y=-side*Math.PI/2
          loc.scale.set(2.4,1.36,1.62)
        }else{
          loc.position.set(side*6,1.05,-280-j*13)
          loc.scale.setScalar(2.3)
        }
        loc.updateMatrix()
        mesh.setMatrixAt(i,loc.matrix.clone().multiply(part.matrixWorld))
      }
      parent.add(mesh)
    })
   })
 }
}

export function setDress(scene:T.Scene,track:T.Group,box:Box,flush:Flush,glass:T.Material[],mapped:T.Group){
 const furniture=new T.Group()
 furniture.position.z=plazaOffset
 track.add(furniture)
 streetFurniture(furniture)
 const palmRoad=new T.Group()
 mapped.add(palmRoad)
 let mappedBuilt=false
 let sail:((t:number)=>void)|undefined
 function buildRoad(){
   buildSurface(palmRoad)
   const concrete=new T.MeshLambertMaterial({color:0x95a1a9})
   for(let d=-72;d<palmLength+14;d+=2){
     const {point,yaw}=palmPose(d)
     const width=roadWidth(d)
     function strip(c:number|T.Material,x:number,y:number,w:number,h:number,depth:number){
       box(c,point.x+x*Math.cos(yaw),y,point.z-x*Math.sin(yaw),w,h,depth,yaw)
     }
     // Leave the camera clear of the inner wall as the road turns onto the crescent.
     const tunnel=d>=296&&d<=380
     for(const side of sides){
       const edge=side*(width/2-.3)
       if(tunnel){
         if(d%8===0){
           strip(white,side*7,10.3,.32,.15,5)
           strip(cyan,edge-side*.24,2.2,.1,.22,1.25)
           strip(concrete,edge-side*.13,6,.29,9.5,.23)
         }
       }else if(d%18===0){
         strip(concrete,edge,5,.16,8,.16)
         strip(concrete,edge-side*1.5,8.95,3.1,.18,.18)
         strip(gold,edge-side*2.9,8.8,1.4,.14,.48)
         if(d<290)strip(concrete,edge,0,.7,2,1.9)
       }
       if(!tunnel&&d%6===0)strip(gold,edge-side*.25,1.28,.1,.17,.26)
       if(d<280&&d%36===0){
         const h=10+Math.cos(d)*5
         strip(concrete,side*34,h*.5,15,h,25)
         strip(glass[Math.abs(d/36)%6],side*34,h*.5,15.15,h*.76,25.12)
         strip(blue,side*34,h+.21,14,.34,24)
         strip(concrete,side*34,h+1,6,1.71,11)
         for(const j of [-1,1])strip(concrete,side*34+j*6.5,h*.5,1.3,h,25.23)
         for(let level=3;level<h;level+=3)strip(concrete,side*34,level,16,.28,25)
       }
     }
   }
   flush(palmRoad)
   palmRoad.traverse(o=>{
     if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}
   })
   mappedBuilt=true
 }
 const rails=Array.from({length:Math.max(...venues.map(v=>v.hurdles.length))},()=>{
   const group=new T.Group()
   box(0x171b2d,0,railHeight-.22,0,railWidth*2,.44,.28)
   for(let i=-11;i<=11;i++)box(0xff7627,i*.39,railHeight-.22,.15,.19,.46,.04,0,-.42)
   for(const s of sides){
     box(white,s*(railWidth-.12),.35,0,.18,.7,.23)
     box(0xff4023,s*(railWidth-.12),.79,0,.27,.23,.29)
   }
   box(gold,0,railHeight,0,railWidth*2,.035,.28)
   flush(group);track.add(group)
   return group
 })
 const groups=new Map<number,T.Group>()
 const sphere=new T.SphereGeometry(1,20,14)
 const roof=new T.ConeGeometry(1,1,8)
 const sand=new T.TextureLoader().load('/sand.jpg')
 sand.wrapS=sand.wrapT=T.RepeatWrapping;sand.repeat.set(24,32);sand.colorSpace=T.SRGBColorSpace
 const sandMat=new T.MeshLambertMaterial({map:sand})
 const silver=new T.MeshStandardMaterial({color:0xd6e5ff,metalness:.34,roughness:.24})
 function build(id:number){
   const g=new T.Group()
   function mesh(geometry:T.BufferGeometry,color:number|T.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const m=new T.Mesh(geometry,typeof color==='number'?new T.MeshStandardMaterial({color}):color)
    m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
   }
   function arc(x:number,y:number,z:number,w:number,h:number,color:number|T.Material,thickness:number,angle=Math.PI){
    const torus=new T.TorusGeometry(1,thickness,12,64,angle)
    return mesh(torus,color,x,y,z,w,h,w)
   }
   function tower(x:number,z:number,h:number,w:number,n:number){
     box(glass[n%6],x,h*.5,z,w,h,w)
     box(gold,x,h,z,w+.4,.44,w+.4)
     box(blue,x,h+2,z,w*.74,4,w*.74)
     for(const s of sides)box(white,x+w*.46*s,h*.5,z+w*.5,.54,h,.6)
   }
   function skyline(z:number){
    for(let i=-14;i<=14;i++)if(Math.abs(i)>2)tower(i*21,z+Math.cos(i)*15,25+Math.sin(i*4.1)*19+Math.abs(i)*3,16,Math.abs(i))
   }
   function resort(z:number){
    const peach=new T.MeshStandardMaterial({color:0xe39778,roughness:.76})
    const ledge=new T.MeshLambertMaterial({color:0xffccb0})
    for(const s of sides){
     for(let i=0;i<6;i++){
       const x=s*(29+i*15),h=[88,71,53,48,39,53][i]
       box(peach,x,h*.5,z,16,h,20)
       box(glass[4],x,h*.5,z+10,12,h-4,1)
       for(let k=0;k<h;k+=5)box(ledge,x,k,z+11,14,.72,2)
       for(const a of sides)box(peach,x+a*6.9,h*.5,z+11,2.5,h,3)
       mesh(roof,0x49a497,x,h+6,z,11,12,12)
       box(gold,x,h+13,z,.5,5,.5)
     }
    }
    arc(0,28,z,23,38,peach,.2)
    arc(0,28,z+5,23,38,new T.MeshBasicMaterial({color:gold}),.028)
    box(peach,0,72,z,48,12,15)
    box(glass[4],0,71,z+8,40,6,1)
    box(gold,0,79,z,51,1,17)
    box(0xe9bd96,0,1,z,230,2,42)
   }
   function palm(){
    const beach=0xdfb784,lawns=0x375e4b
    const sandStone=new T.MeshLambertMaterial({color:0xfde0ba})
    const slate=new T.MeshLambertMaterial({color:0x655453})
    const terracotta=new T.MeshLambertMaterial({color:0xbf7754})
    const greenery=new T.MeshLambertMaterial({color:0x2f5a40})
    const windows=new T.MeshStandardMaterial({color:0x284263,metalness:.36,roughness:.2})
    const trees:T.Vector3[]=[]
    if(id===palmIndex)sail=boatTraffic(g)
    box(beach,0,.25,-168,48,.4,460)
    box(lawns,0,.49,-168,41,.15,452)
    box(blue,0,.64,-168,9,.12,455)
    for(const s of sides){
     for(let k=0;k<14;k++){
       const h=3+Math.cos(k*3)*1.3
       box(sandStone,24*s,h*.5+.5,45-k*10,8,h,8)
       box(blue,24*s,h+.6,45-k*10,8,.15,7)
       box(glass[k%6],24*s,h*.5+.5,45-k*10,8.1,h*.68,7)
     }
     for(let k=0;k<126;k++){
       if(k===67||k===68)continue
       const a=k*.021*s,x=226*Math.sin(a),z=-195-226*Math.cos(a)
       box(beach,x,.31,z,6,.53,25,-a)
       box(lawns,x,.6,z,5.6,.23,15,-a)
       box(slate,x,.76,z,5.5,.15,3,-a)
       if(k%2===0)trees.push(new T.Vector3(x+Math.sin(a)*3,.74,z-Math.cos(a)*3))
       if(k%2&&k>10){
        const h=2+Math.sin(k*7)**4*6
        box(sandStone,x-5*Math.sin(a),h*.5+.7,z+5*Math.cos(a),6,h,4,-a)
        box(terracotta,x-5*Math.sin(a),h+.75,z+5*Math.cos(a),6,.15,4,-a)
       }
     }
     for(let i=0;i<8;i++){
       const a=2.26-i*.278,z=-119-29*i
       const curve=new T.QuadraticBezierCurve3(new T.Vector3((i>=4?34:23)*s,0,z),
        new T.Vector3((96-6*i)*s,0,z-60+i*4),
        new T.Vector3(s*187*Math.sin(a),0,-195-187*Math.cos(a)))
       const count=Math.ceil(curve.getLength()/5.2)
       for(let k=0;k<count;k++){
         const t=k/count,pt=curve.getPointAt(t),dir=curve.getTangentAt(t)
         const yaw=Math.atan2(-dir.z,dir.x),w=17-5*t
         box(beach,pt.x,.31,pt.z,6.9,.44,w,yaw)
         box(lawns,pt.x,.53,pt.z,6.5,.15,w-3,yaw)
         box(0x655960,pt.x,.65,pt.z,5.9,.16,2.4,yaw)
         for(const b of sides){
           const x=pt.x-dir.z*b*3.54,z=pt.z+dir.x*b*3.54
           const h=1.9+.77*Math.sin(k*61+i*39+b)
           box(sandStone,x,.55+h*.5,z,3.7,h,3.3,yaw)
           box((i+k)%3?terracotta:slate,x,h+.62,z,3.88,.21,3.5,yaw)
           box(windows,x,h+.13,z,3.78,.46,3.38,yaw)
           box(greenery,x+2.29*dir.x,1,z+2.29*dir.z,.81,1.4,4.12,yaw)
           if(k%5===0&&b===1)trees.push(new T.Vector3(x-2.3*dir.x,.6,z-2.3*dir.z))
         }
       }
     }
    }
    flush(g)
    const boulevard=new T.Group()
    boulevard.name="Boulevard"
    g.add(boulevard)
    datePalms(boulevard,trees)
    for(const s of sides)for(let i=0;i<28;i++){
      const x=s*(10+Math.cos(i)*2),z=46-i*13
      const h=6+Math.cos(i*3.83)*3
      box(sandStone,x,h*.5+.44,z,8,h,9)
      box(windows,x,h*.5+.53,z,8.13,h*.71,9.1)
      box(terracotta,x,h+.6,z,8.6,.41,9.5)
      box(greenery,s*17,1.33,z,3,2,10)
    }
    flush(boulevard)
   }
   if(id===0){
    for(let i=0;i<8;i++){
      const z=-54-i*25
      box(blue,42,1,z,36,.7,2)
      for(let j=0;j<3;j++){
       const x=27+j*10
       box(white,x,1.4,z+9,6,2.5,14)
       box(blue,x,3.2,z+9,4.6,1.4,7)
       box(white,x,4.2,z+9,5,.6,9)
       box(gold,x,9,z+9,.12,10,.12)
      }
      tower(70,z,46+Math.cos(i*3)*24,18,i)
    }
   }else if(id===1){
    for(const s of sides)for(let i=0;i<5;i++)box(gold,s*(23+i*4),6,-292,1,1,80)
   }else if(id===2){
     for(const s of sides)for(let i=0;i<18;i++){
      const x=s*(28+Math.sin(i*.35)*5),h=10+8*Math.cos(i)
      box(0xa3ecff,x,h*.5,-70-i*10,.36,h,.36)
      box(cyan,x,1,-70-i*10,2,.3,2)
     }
   }else if(id===3){
    for(let j=-2;j<=2;j++){
      const x=j*16,z=-346+Math.abs(j)*5
      mesh(roof,j%2?0xd3633e:0xf3ae6a,x,6,z,12,9,12)
      box(0xaa4026,x,2,z,14,4,13)
      box(gold,x,2,z+6.6,5,4,.12)
    }
   }else if(id===4||id===12){
    for(const s of sides)for(let i=0;i<10;i++){
     const x=s*(38+i%3*6),z=-85-i*21
     const kite=mesh(new T.OctahedronGeometry(1),[pink,0x32c6d2,0xffcf52][i%3],x,21+i%4*8,z,3,5,.47)
     kite.rotation.z=s*.48
     box(0xf5daba,x,13+i%4*4,z,.045,26+i%4*8,.045)
    }
    if(id===12){
     box(sandMat,0,0,-300,410,1,210)
     for(const s of sides)for(let j=0;j<9;j++){
      const x=s*(24+j%3*8),z=-240-j*12
      mesh(roof,j%2?0xff7156:0x5ddacb,x,3.5,z,3.7,2,3.7)
      box(white,x,2,z,.14,4,.14)
     }
     for(let i=0;i<6;i++)box(i%2?white:0xe75a45,0,4+i*1.7,-348,18,1.7,14)
     box(blue,0,11,-340,15,3,2);box(white,0,15,-348,21,1,18)
    }
   }else if(id===5){
    box(0x275d42,0,.1,-236,360,.6,440)
    const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial(),8*90)
    const m=new T.Matrix4()
    for(let i=0;i<8;i++)for(let k=0;k<90;k++){
      const t=k*tau/90, scale=i===7?2.4:1.3
      const x=16*Math.sin(t)**3*scale,y=(17+13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*scale
      m.makeScale(scale,scale,scale).setPosition(x,y+10,-78-i*39)
      flowers.setMatrixAt(i*90+k,m)
      flowers.setColorAt(i*90+k,new T.Color([0xff1c52,0xff70a1,0xffdc6f,0xf84289][(i+Math.floor(k/5))%4]))
    }
    g.add(flowers)
    for(const s of sides)for(let i=0;i<46;i++)box([pink,gold,0xee436c][i%3],s*(35+5*Math.sin(i)),2,-70-i*7,9,4,7)
   }else if([6,7,9].includes(id)){
    if(id!==7)palm()
    if(id===7)resort(-361)
    else {
      const hotel=new T.Group()
      flush(g)
      const start=g.children.length
      resort(0);hotel.add(...g.children.slice(start));flush(hotel)
      hotel.scale.setScalar(.39);hotel.position.set(0,.65,-421);g.add(hotel)
      hotel.name="Atlantis"
      for(let i=-41;i<=41;i++){
        const x=i*23,z=-820+Math.sin(i*2.7)*85
        const h=12+Math.abs(Math.sin(i*4.3))**5*(38+Math.cos(i)*21)
        tower(x,z,h,17,Math.abs(i))
        const shore=-704+Math.cos(i*.22)*37
        box(0x665e56,x,.55,shore-127,24,2,260)
        box(0xc69365,x,1.45,shore,24,.45,9)
        box(glass[Math.abs(i)%6],x,6,shore-30,18,10,18)
        tower(x+8,z-105,h*1.6,21,Math.abs(i))
        if(i%9===0)box(0x8c8f9e,x,h+10,z,.8,24,.8)
      }
    }
    if(id===9)for(const s of sides)for(let i=0;i<5;i++){
      const x=s*(29+10*Math.sin(i*3)),z=-90-i*42,y=55-i*7
      const canopy=mesh(new T.SphereGeometry(1,24,12,0,tau,0,Math.PI/2),i%2?0xff613c:0x2ca7ef,x,y,z,9,5,6)
      canopy.rotation.z=s*.16
      for(const a of sides)box(white,x+a*4,y-6,z,.1,14,.1,0,-a*.56)
      box(blue,x,y-13,z,2,1.4,1)
    }
   }else if(id===8){
    box(0xd6eaff,0,.15,-227,330,.7,501)
    for(const s of sides)for(let i=0;i<24;i++){
     const x=s*(25+i%5*8),z=-42-14*i
     mesh(roof,0x214e52,x,6,z,5,14,5)
     mesh(roof,0xf5fcff,x,10,z,3,8,3)
    }
    for(let i=0;i<7;i++)arc(0,2,-65-i*47,75,84,silver,.022)
    for(const s of sides)box(blue,s*75,20,-218,3,40,400)
    box(0x71493b,0,9,-359,52,18,26)
    mesh(roof,white,0,26,-359,40,23,28)
    for(let i=-3;i<=3;i++)box(gold,i*7,10,-345,4,6,1)
   }else if(id===10){
    skyline(-418)
    for(const s of sides)for(let i=0;i<9;i++)tower(s*(68+i%3*14),-86-i*34,42+38*Math.sin(i*1.7)**2,21,i)
    for(let i=0;i<6;i++){
      const ring=arc(0,13,-348+i*3,36,12,silver,.047,tau);ring.rotation.x=1.1
    }
    box(blue,0,5,-340,75,10,21);box(gold,0,10,-340,76,.45,23)
   }else if(id===11||id===14){
     skyline(-421)
     for(const s of sides)for(let i=0;i<8;i++)tower(s*(57+9*Math.sin(i)), -68-i*36,48+33*Math.sin(i*4)**2,21,i)
     if(id===11){
      for(const s of sides){
       box(0xc3ada2,s*37,36,-368,28,72,28,0,-s*.15)
       box(glass[1],s*37,36,-353,20,67,2,0,-s*.15)
      }
      box(0xd0b8a2,0,76,-368,117,16,30)
      for(let j=-12;j<=12;j++)box(white,j*4,76,-352,.61,16,.7)
     }else{
      tower(0,-373,121,43,1)
      for(let i=-4;i<=4;i++)box(white,i*5,61,-350,1.6,122,3)
      for(let i=1;i<=18;i++)box(white,0,6.5*i,-350,43,.82,3)
      box(white,0,124,-373,49,8,49)
      box(white,0,143,-373,.51,32,.51)
     }
   }else if(id===13){
     skyline(-486)
     const lattice=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(82,5)),new T.LineBasicMaterial({color:gold}))
     lattice.position.set(0,4,-409);g.add(lattice)
     for(let i=0;i<4;i++)arc(0,2,-404+i*7,82-i*4,82-i*4,new T.MeshBasicMaterial({color:gold}),.009)
     for(const s of sides)for(let i=0;i<10;i++){
       box(white,s*34,15,-56-i*30,1,30,1)
       mesh(roof,0xdcb783,s*34,30,-56-i*30,16,7,16).rotation.x=Math.PI
     }
   }else if(id===15){
     skyline(-447)
     const shell=arc(0,57,-385,59,41,silver,.39,tau)
     shell.rotation.z=.26
     for(let k=0;k<132;k++){
       const a=k*tau/132
       for(let j=-1;j<=1;j++){
        const r=1+j*.19, x=59*r*Math.cos(a),y=41*r*Math.sin(a)
        box(k%4?blue:gold,x*.966-y*.257,57+y*.966+x*.257,-361.8-j*j*2.8,2.6,.96,1,0,Math.sin(k*4+j)+a)
       }
     }
     mesh(sphere,0x347552,0,-4,-385,100,22,50)
   }else if(id===16){
     skyline(-406)
     for(const s of sides){
      box(0x8795aa,s*31,16,-190,13,3,323)
      for(let i=0;i<15;i++)box(0x7d91ae,s*31,8,-42-i*21,3,16,3)
      for(let i=0;i<7;i++){
        const z=-82-i*15+(s>0?-74:0)
        box(white,s*31,20,z,7,5,14.8)
        box(0x116aa5,s*31,20,z,7.18,2.7,15)
        for(let j=0;j<4;j++)box(blue,s*31,20.3,z-5+j*3,7.25,1.5,2.6)
      }
     }
     box(glass[3],0,15,-362,86,30,40)
     mesh(new T.SphereGeometry(1,48,22,0,tau,0,Math.PI/2),0xffad3f,0,30,-361,56,24,34)
     for(let i=-6;i<=6;i++)box(white,i*6,15,-341,.61,30,1)
   }
   flush(g);scene.add(g);groups.set(id,g)
 }
 return (course:number,run:Run,active:boolean,time:number)=>{
    if(!groups.has(course))build(course)
    groups.forEach((g,i)=>g.visible=i===course)
    const racing=course===palmIndex&&active
    if(course!==palmIndex){
      const district=groups.get(course)!
      district.position.z=active?plazaOffset:0
      if(course===9)district.getObjectByName("Boulevard")!.visible=!active
    }
    furniture.visible=!racing
    if(course===palmIndex){
      sail?.(time)
      const island=groups.get(course)!
      const hotel=island.getObjectByName("Atlantis")!
      island.getObjectByName("Boulevard")!.visible=!racing
      if(racing&&!mappedBuilt)buildRoad()
      const parent=racing?mapped:scene
      if(island.parent!==parent)parent.add(island)
      island.position.set(racing?-10:0,0,racing?10:0)
      island.scale.y=racing?.09:1
      const size=racing?.68:.39
      hotel.scale.set(size,size/island.scale.y,size)
      hotel.position.set(racing?-4:0,.65,racing?-414:-421)
    }
    rails.forEach((g,i)=>{
      const z=run.venue.hurdles[i]
      g.visible=active&&z!==undefined
      if(!g.visible)return
      const parent=racing?mapped:track
      if(g.parent!==parent)parent.add(g)
      if(racing){
        const {point,yaw}=palmPose(landingZ-z)
        g.rotation.y=yaw
        g.position.copy(point);g.position.y=1;g.translateX(run.railX(z))
      }else{
        g.rotation.y=0
        g.position.set(run.railX(z),1,z)
      }
    })
 }
}
