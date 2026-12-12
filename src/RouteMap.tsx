import {palmMap,palmMarker,palmMeters,palmSegment} from "./palm"
import {landingZ,railWidth,type Run} from "./run"

export function RouteMap({run:r}:{run:Run}){
  const air=r.phase==="Glide"||r.ready
  const mapped=r.palm&&!air
  const end=air?landingZ:r.finishZ
  const left=mapped?palmMeters-r.groundMeters:Math.max(0,r.p.z-end)
  const distance=left>1000?`${(left/1000).toFixed(2)} km`:`${Math.ceil(left)} m`
  // For straight courses the start is at the left and the finish on the right.
  const start=air?-10:landingZ
  const x=(z:number)=>10+148*Math.min(1,Math.max(0,(start-z)/(start-end)))
  const y=(lateral:number)=>30+lateral*1.25
  return <div className="routeMap" role="group" aria-label={`${air?"Landing":mapped?"Atlantis":"Finish"} · ${distance} left`}>
    <div><b>{air?"Landing":mapped?"Atlantis":"Finish"}</b><strong>{distance}</strong></div>
    {mapped?<svg viewBox="-12 -2 62 31">
      <polyline points={palmMap} fill="none" stroke="#647d95" strokeWidth="2.6"/>
      <polyline points={palmMap} fill="none" stroke="var(--ice)" strokeWidth="1.5" pathLength="100" strokeDasharray={`${100*r.groundMeters/palmMeters} 100`}/>
      <circle {...palmMarker(palmMeters)} r="1.85" fill="#ffc171"/>
      <circle {...palmMarker(r.groundMeters)} r="1.65" fill="#fff" stroke="#0763a3" strokeWidth=".6"/>
    </svg>:<svg viewBox="0 0 168 60">
      <rect x="6" y="5" width="156" height="50" rx="7" fill="#163453" stroke="#4c6984"/>
      <path d="M10 30H158" stroke="#688096" strokeDasharray="4 4"/>
      {r.gates.map((gate,i)=>air===(i<3)&&<rect key={i} x={x(gate.z)-2} y={y(gate.x)-6} width="4" height="12" rx="1"
        fill={i>=r.next?"var(--ice)":r.collected.has(i)?"#67ffbe":"#7891a8"}/>)}
      {!air&&r.venue.hurdles.map(z=><rect key={z} x={x(z)-1.5} y={y(r.railX(z)-railWidth)} width="3" height={railWidth*2.5} fill="#ff8160"/>)}
      <circle cx="158" cy="30" r="5" stroke={air?"#67ffbe":"#ffc171"} strokeWidth="2" fill="none"/>
      <path transform={`translate(${x(r.p.z)} ${y(r.p.x)})`} d="M8 0 -5 -6 -3 0 -5 6Z" fill="white" stroke="#0758a5" strokeWidth="1.3"/>
    </svg>}
    {mapped?<><span>{palmSegment(r.groundMeters)} · 1:10</span>
      <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">© OpenStreetMap · OSRM</a></>:
      <span>{air?"Glide · cyan gates":"Cyan gates · red rails"}</span>}
  </div>
}
