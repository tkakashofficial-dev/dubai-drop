import {CatmullRomCurve3, MathUtils, Vector3} from "three"

// OSRM driving overview, longitude/latitude (OpenStreetMap contributors, ODbL).
const route=[
  [55.14599,25.110296],[55.142552,25.112887],[55.142235,25.112936],
  [55.141073,25.113802],[55.139257,25.11545],[55.13859,25.11566],
  [55.137094,25.115644],[55.135942,25.11629],[55.1218,25.126849],
  [55.121108,25.127011],[55.118139,25.126895],[55.117392,25.126579],
  [55.116054,25.125669],[55.114406,25.125232],[55.113808,25.125244],
  [55.112337,25.125872],[55.112239,25.126125],[55.11249,25.126644],
  [55.115307,25.130474],[55.115772,25.130519],[55.116186,25.130779],
  [55.116465,25.130643],[55.116678,25.130857]
]
export const palmIndex=6
export const palmMeters=4898.4
export const palmLength=palmMeters/10
export const roadWidth=(d:number)=>22+15*MathUtils.smoothstep(370-d,0,40)
export const curbInset=.45
// Cumulative metres from OSRM driving steps, shared by the HUD and Reel zones.
export function palmSegment(metres:number){
  if(metres<2961.9)return "Palm trunk"
  if(metres<3959.8)return "Crescent Tunnel"
  if(metres<4185.2)return "Tunnel exit"
  if(metres<4733.9)return "Crescent Road"
  return "Atlantis Hotel"
}
export const palmLimits={Car:46,Truck:56,"On foot":82}
export const palmDirections=`https://www.google.com/maps/dir/?api=1&origin=${route[0][1]},${route[0][0]}&destination=${route.at(-1)![1]},${route.at(-1)![0]}&travelmode=driving`
const points=route.map(([lon,lat])=>{
  const east=(lon-route[0][0])*10085, north=(lat-route[0][1])*11078
  return {east,north}
})
export const palmMap=points.map(({east,north})=>`${(east+355)/10},${(235-north)/10}`).join(" ")
const lengths=[0]
for(let i=1;i<points.length;i++){
  lengths.push(lengths[i-1]+Math.hypot(points[i].east-points[i-1].east,points[i].north-points[i-1].north))
}
export function palmMarker(metres:number){
  const d=metres/palmMeters*lengths.at(-1)!
  const i=Math.max(1,lengths.findIndex(n=>n>=d))
  const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
  const a=points[i-1],b=points[i]
  return {cx:(355+a.east+(b.east-a.east)*t)/10,cy:(235-a.north-(b.north-a.north)*t)/10}
}

// Rotate the trunk into the game's forward axis. Smooth short driveway turns
// and widen the hairpin so the outer lanes don't fold over the inside lanes.
const path=new CatmullRomCurve3([0,1,5,7,8,10,12,14,16,18,22].map(i=>{
  const {east,north}=points[i]
  const p=new Vector3(.64*east+.768*north,0,.768*east-.64*north)
  if(i===14){p.x=-77;p.z=-348}
  if(i===16){p.x=-74;p.z=-377}
  return p
}))
export function palmPose(distance:number){
  const t=Math.max(0,Math.min(1,distance/palmLength))
  const point=path.getPointAt(t),dir=path.getTangentAt(t)
  point.addScaledVector(dir,distance-t*palmLength)
  return {point,yaw:Math.atan2(-dir.x,-dir.z)}
}
