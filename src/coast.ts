import * as T from "three"
import {paint} from "./textures"

export function boatTraffic(parent:T.Group){
  const foam=paint(128,512,c=>{
    for(let j=0;j<512;j++){
      const t=j/512
      const spread=6+52*t
      for(let i=0;i<110;i++){
        const edge=i%2?1:-1
        const x=i<60?64+edge*spread+(Math.random()-.5)*(5+20*t):64+(Math.random()-.5)*spread*1.65
        c.fillStyle=`rgba(222,250,255,${Math.random()*(1-t)*.48})`
        c.fillRect(x,j,1+Math.random()*2,2)
      }
    }
  })
  const material=new T.MeshBasicMaterial({map:foam,transparent:true,depthWrite:false})
  const fleet=new T.Group()
  parent.add(fleet)
  const wake=new T.Mesh(new T.PlaneGeometry(13,62),material)
  wake.rotation.x=-Math.PI/2
  wake.position.set(0,.14,26)
  fleet.add(wake)
  const yacht=new T.Group()
  fleet.add(yacht)
  const deck=new T.Shape()
  deck.moveTo(-2.1,6)
  deck.lineTo(-2.2,-1)
  deck.quadraticCurveTo(-2.1,-5,0,-8)
  deck.quadraticCurveTo(2.1,-5,2.2,-1)
  deck.lineTo(2.1,6)
  deck.closePath()
  const hull=new T.Mesh(new T.ExtrudeGeometry(deck,{depth:1.45,bevelSize:.18,bevelThickness:.23,bevelSegments:2}),new T.MeshStandardMaterial({color:0xf5f2e7}))
  hull.rotation.x=Math.PI/2
  hull.position.y=1.27
  yacht.add(hull)
  const cube=new T.BoxGeometry()
  for(const [color,y,z,w,h,d] of [
    [0xa87953,1.5,4.3,3.9,.1,3.2],[0x142536,1.98,.2,3.8,1,6.8],
    [0xfdfbf4,2.58,.4,4.2,.23,7.6],[0x233656,3,.4,2.65,.7,4.5],
    [0xf8edda,3.42,.8,3,.2,5],[0xeee7cf,4,.9,.12,1.4,.13],
  ]){
    const part=new T.Mesh(cube,new T.MeshStandardMaterial({color}))
    part.position.set(0,y,z);part.scale.set(w,h,d);yacht.add(part)
  }
  const boats=[fleet,fleet.clone(),fleet.clone(),fleet.clone()]
  parent.add(...boats.slice(1))
  return (t:number)=>{
    boats.forEach((boat,i)=>{
      const sign=i%2?1:-1,radius=[267,202,258,288][i]
      const a=[1.1,-1.95,-.53,.15][i]+sign*t*(.029+i*.004)
      boat.position.set(Math.sin(a)*radius,0,-195-Math.cos(a)*radius)
      boat.scale.y=1/parent.scale.y
      boat.rotation.y=-a-sign*Math.PI/2
      boat.children[1].rotation.set(.034*Math.sin(t*2+i),0,.053*Math.cos(t*1.4+i))
    })
    material.opacity=.86+.08*Math.sin(9*t)
  }
}

// A single instanced crown mesh per grove. Serrated edges break up the
// silhouette without alpha-textured foliage or a draw call per frond.
export function datePalms(parent:T.Group,locations:T.Vector3[]){
  const positions:number[]=[],colors:number[]=[]
  for(let i=0;i<17;i++){
    const a=i*2.4,reach=2.1+1.15*Math.sin(i*12.45)**2
    const color=new T.Color([0x526031,0x214333,0x657535,0x3b5930][i%4])
    function vertex(t:number,edge:number){
      const x=t*reach,z=edge*.42*Math.sin(t*Math.PI)**.55
      positions.push(x*Math.cos(a)-z*Math.sin(a),t*(1.9+i%4*.9)-3.9*t*t-Math.abs(z)*.45,x*Math.sin(a)+z*Math.cos(a))
      colors.push(color.r,color.g,color.b)
    }
    for(let j=0;j<12;j++)for(const s of [-1,1]){
      const start=j/12,end=(j+1)/12
      vertex(start,0);vertex(end,0);vertex(end,s)
      vertex(start,0);vertex(end,s);vertex(start+.03,s*.5)
    }
  }
  const crown=new T.BufferGeometry()
  crown.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  crown.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  crown.computeVertexNormals()
  const leaves=new T.InstancedMesh(crown,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),locations.length)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.16,.31,7,8),new T.MeshLambertMaterial({color:0x805434}),locations.length)
  const m=new T.Object3D()
  locations.forEach((pos,i)=>{
    const k=.82+.25*Math.sin(i*83)**2
    m.position.copy(pos);m.position.y+=3.5*k
    m.scale.setScalar(k);m.rotation.y=i*1.91;m.updateMatrix()
    trunks.setMatrixAt(i,m.matrix)
    m.position.y+=3.5*k;m.updateMatrix()
    leaves.setMatrixAt(i,m.matrix)
  })
  parent.add(leaves,trunks)
}
