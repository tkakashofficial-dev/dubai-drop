import * as T from "three"
import {palmLength,palmPose} from "./palm"
import {paint} from "./textures"
import {datePalms} from "./coast"

export const roadWidth=(d:number)=>22+15*T.MathUtils.smoothstep(370-d,0,40)

export function buildSurface(parent:T.Group){
  const asphalt=paint(1024,512,c=>{
    c.fillStyle="#484852"
    c.fillRect(0,0,1024,512)
    for(let i=0;i<85000;i++){
      c.fillStyle=Math.random()<.5?"#0a111c40":"#d9ccbb30"
      c.fillRect(Math.random()*1024,Math.random()*512,Math.random()*3,Math.random()*2)
    }
    for(let i=0;i<240;i++){
      c.fillStyle=Math.random()<.5?"#0004100a":"#ffc89108"
      c.fillRect(Math.random()*1024,0,Math.random()*13,512)
    }
    for(const x of [190,512,834]){
      for(const side of [-1,1]){
        const stripe=c.createLinearGradient(x+side*18,0,x+side*84,0)
        stripe.addColorStop(0,"#17132200")
        stripe.addColorStop(.5,"#17132250")
        stripe.addColorStop(1,"#17132200")
        c.fillStyle=stripe;c.fillRect(x+side*18,0,side*66,512)
      }
    }
    for(const x of [337,683]){
      c.fillStyle="#ede6d4";c.fillRect(x,0,6,124);c.fillRect(x,256,6,124)
    }
    for(const x of [36,988]){
      c.fillStyle="#e4ab54";c.fillRect(x,0,5,512)
    }
    for(let i=0;i<16000;i++){
      c.fillStyle="#27273630"
      c.fillRect(Math.random()*1024,Math.random()*512,2,1)
    }
    const edge=c.createLinearGradient(0,0,1024,0)
    edge.addColorStop(0,"#040419aa");edge.addColorStop(.08,"#03041900")
    edge.addColorStop(.92,"#03041900");edge.addColorStop(1,"#040419aa")
    c.fillStyle=edge;c.fillRect(0,0,1024,512)
  })
  const stucco=new T.MeshLambertMaterial({color:0xb4a396})
  const dark=new T.MeshLambertMaterial({color:0x314051})
  const silver=new T.MeshStandardMaterial({color:0xc9c7bc,metalness:.5,roughness:.35})
  const light=new T.MeshBasicMaterial({color:0xffdb9d})
  const tunnel=paint(128,256,c=>{
    c.fillStyle="#526074";c.fillRect(0,0,128,256)
    c.fillStyle="#293954";c.fillRect(0,0,3,256);c.fillRect(0,205,128,51)
    c.fillStyle="#dfa458";c.fillRect(0,181,128,6)
    c.fillStyle="#112537";c.fillRect(0,0,128,33)
    for(let i=0;i<8;i++)c.fillRect(0,i*32,128,1)
  })
  const lining=new T.MeshLambertMaterial({map:tunnel})
  // Continuous ribbons share cross-sections so bends do not produce gaps
  // or overlapping coplanar road markings.
  const approach=90
  const samples=Array.from({length:Math.ceil(palmLength)+20+approach},(_,i)=>palmPose(i-approach))
  function ribbon(mat:T.Material,x0:number,y0:number,x1:number,y1:number,side=0,start=-approach,end=samples.length-approach-1){
    const vertices:number[]=[],uv:number[]=[],faces:number[]=[],shading:number[]=[]
    mat.side=T.DoubleSide
    mat.vertexColors=true
    for(let d=start;d<=end;d++){
      const {point,yaw}=samples[d+approach]
      const width=roadWidth(d)/2
      const shade=T.MathUtils.smoothstep(d,292,301)*T.MathUtils.smoothstep(385-d,0,10)
      const lamp=.5+.5*Math.cos(d*Math.PI/4)
      const intensity=1-shade*(.82-lamp*.17)
      for(const [x,y] of [[x0,y0],[x1,y1]]){
        const lateral=side?(width+x)*side:x*width
        vertices.push(point.x+lateral*Math.cos(yaw),y,point.z-lateral*Math.sin(yaw))
        shading.push(intensity,intensity+shade*.08,intensity+shade*.19)
      }
      if(y0===y1)uv.push(0,d/16,1,d/16)
      else uv.push(d/4,0,d/4,1)
      const i=(d-start)*2
      if(d>start)faces.push(i-2,i-1,i,i,i-1,i+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(shading,3))
    geo.setIndex(faces);geo.computeVertexNormals()
    parent.add(new T.Mesh(geo,mat))
  }
  ribbon(new T.MeshStandardMaterial({map:asphalt,roughness:.68,metalness:.09}),-1,1,1,1)
  const trees:T.Vector3[]=[]
  for(const s of [-1,1]){
    ribbon(stucco,-.45,.02,-.45,1.67,s)
    ribbon(silver,-.45,1.67,.3,1.67,s)
    ribbon(dark,.3,0,.3,1.67,s)
    ribbon(light,-.47,1.49,-.47,1.54,s)
    ribbon(lining,-.39,1.65,-.39,10.8,s,296,380)
    ribbon(stucco,.3,.3,9,.3,s,-72,286)
    for(let d=-58;d<288;d+=12){
      const {point,yaw}=samples[d+approach]
      trees.push(point.clone().add(new T.Vector3(20*s,.15,0).applyAxisAngle(new T.Vector3(0,1,0),yaw)))
    }
  }
  ribbon(dark,-1,10.8,1,10.8,0,296,380)
  datePalms(parent,trees)
}
