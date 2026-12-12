import type { Run } from "./run"
import { clips } from "./venues"
import { palmSegment } from "./palm"

// Bind reviewed posts by shortcode, not array order. A missing or replaced
// Reel must never silently substitute a different location.
const posts=new Map(clips.map(clip=>[clip.source.split("/reel/")[1]?.split("/")[0],clip]))
const approaches:Record<string,[string,string]>={
  "Dubai Marina":["Dubai Marina Walk","DguP_U1PPq4"],
  "Ain Dubai":["Ain Dubai","DgSmEIWsdFC"],
  "Burj Khalifa":["Burj Khalifa","DfehfHmt4IB"],
  "Miracle Garden":["Miracle Garden","DgwQpICoD0J"],
  "Ski Dubai":["Ski Dubai","DadI7DWNgAD"],
  "Dubai Creek Harbour":["Dubai Creek Harbour","De9V8M1Ivw7"],
  "Kite Beach":["Kite Beach","DgaV9jPRq-5"],
  "Expo City":["Al Wasl Plaza","DgHXrg5TniF"],
  "Museum of the Future":["Museum of the Future","DgfN6EDNuca"],
}

function match(run:Run,place:string,code:string,clue?:string){
  const clip=posts.get(code)
  if(!clip||run.dismissed.has(code))return
  return {place,code,clip,clue:clue??clip.hint,locked:clip===(run.mission?.prize??clips[run.venue.clip])}
}

export function locationHint(run:Run){
  if(!run.hintsEnabled||(run.mode!=="play"&&run.mode!=="watch"))return
  if(run.palm){
    if(run.phase==="Glide"&&run.p.y>28)
      return match(run,"Skydive Dubai · Palm drop","Df7NqtOgECk","Follow the Palm’s trunk to the landing ring.")
    // OSRM step boundaries: Crescent Road East, between the tunnel
    // connector and the turn onto the Atlantis Hotel driveway (1:10).
    if(run.phase==="Promenade"&&palmSegment(run.groundMeters)==="Crescent Road")
      return match(run,"Crescent Road · Atlantis","Dc_JqqHhLwN","Follow the waterfront past the arch. Turn into Atlantis.")
    return
  }
  // Other courses are stylized: match only the named landmark segment,
  // never a city-wide tag, nearby hotel or arbitrary point on the road.
  if(run.phase!=="Promenade"||Math.abs(run.p.x)>10||run.p.z<run.finishZ||run.p.z>run.finishZ+52)return
  const approach=approaches[run.venue.name]
  if(approach)return match(run,...approach)
}
