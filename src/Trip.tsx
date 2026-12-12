import {useState} from "react"
import {ArrowDown,ArrowUp,Bookmark,Clock,ExternalLink,MapPin,Plus,Trash2,X} from "lucide-react"
import {venues,rewards} from "./venues"
import {palmDirections,palmIndex} from "./palm"
import {OutingList,type Outings} from "./TripPlanner"
import type {Plan} from "./planner"

// Suggested visit windows, not opening hours. Specific venue hours link to
// the operator so guests can check seasonal changes before travelling.
const guides:Record<string,[string,string,string,string?]>={
  "Dubai Marina":["Walk the yacht-lined promenade or take a waterfront cruise.","Sunset","Free walk · cruises extra","Dubai Marina Walk"],
  "Ain Dubai":["Explore Bluewaters Island and take a ride on the observation wheel.","Late afternoon","Wheel ticket required"],
  "Burj Khalifa":["Book a timed observation deck visit and explore the lake below.","Before sunset","Deck ticket required","At the Top Burj Khalifa"],
  "Dubai Desert":["Choose a guided desert safari. Confirm the meeting point with your operator.","Late afternoon","Tour prices vary","Desert safari tour operators"],
  "Burj Al Arab":["Photograph the sail-shaped hotel from the coast or book a guided tour.","Golden hour","Hotel tours are ticketed"],
  "Miracle Garden":["Follow the floral arches and photograph the flower sculptures. Check seasonal opening dates.","Morning","Ticket required","Dubai Miracle Garden"],
  "Palm Jumeirah":["Walk the public boardwalk by Atlantis at sunset. For a longer visit, start with Aquaventure Waterpark.","Sunset walk","Free boardwalk · park extra","Atlantis The Palm"],
  "Atlantis The Palm":["Explore the Lost World Aquarium and book dinner at the resort.","Afternoon","Aquarium ticket required"],
  "Ski Dubai":["Try the indoor slopes or book a snow park session at Mall of the Emirates.","Afternoon","Pass required"],
  "Skydiving Dubai":["Reserve a tandem jump at the Palm drop zone. Check eligibility and weather before travelling.","Morning","Booking required","Skydive Dubai Palm Dropzone"],
  "Dubai Creek Harbour":["Follow the waterfront promenade to the viewing deck for skyline photos.","Sunset","Free waterfront walk","The Viewing Point Dubai Creek Harbour"],
  "DIFC":["Explore the galleries at Gate Village and stop for dinner nearby.","Late afternoon","Dining extra","DIFC Gate Village"],
  "Kite Beach":["Watch the kitesurfers, walk the shore and stop at a food truck.","Early morning","Free beach · rentals extra"],
  "Expo City":["Start at Al Wasl Plaza and check the pavilion and events calendar.","Evening","Attraction prices vary","Expo City Dubai Al Wasl Plaza"],
  "Dubai World Trade Centre":["Choose an exhibition and confirm the hall and entrance on the event listing.","During your event","Event prices vary"],
  "Museum of the Future":["Photograph the calligraphy on the exterior or book a timed exhibition visit.","Morning","Exhibition ticket required"],
  "Dubai Metro":["Ride the elevated Red Line for city views. Check your route and fare zones first.","Outside rush hour","Zone-based fare","Financial Centre Metro Station"],
}

export function Visit({index}:{index:number}){
  const name=venues[index].name
  const [activity,when,cost,place=name]=guides[name]
  const map=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place+", Dubai, UAE")}`
  return <div className="visit">
    <p>{activity}</p>
    <div className="visitFacts"><span><Clock/>{when}</span><span>{cost}</span></div>
    {index===palmIndex&&<p className="hours">Waterpark: daily 10am–6pm. Hours and prices vary by season. <a href="https://www.aquaventureworld.com/about/contact-us" rel="noreferrer">Check hours</a></p>}
    {name==="Atlantis The Palm"&&<p className="hours">Aquarium: daily 11am–8pm. <a href="https://www.aquaventureworld.com/lost-world-aquarium" rel="noreferrer">Check hours</a></p>}
    <div className="visitLinks">
      <a href={index===palmIndex?palmDirections:map} rel="noreferrer"><MapPin/>{index===palmIndex?"4.90 km driving route":"Google Maps"}</a>
      {(index===palmIndex||name==="Atlantis The Palm")&&<a href="https://www.aquaventureworld.com/tickets" rel="noreferrer">Ticket prices <ExternalLink/></a>}
    </div>
  </div>
}

const tripKey="dubai-drop:trip:v1"
function loadTrip():string[]{
  try{
    const stored:unknown=JSON.parse(localStorage.getItem(tripKey)??"[]")
    if(Array.isArray(stored))return [...new Set(stored.filter(name=>venues.some(v=>v.name===name)))]
  }catch{/* Private browsing may disable storage. */}
  return []
}
export function useTrip(){
  const [stops,setStops]=useState(loadTrip)
  const [temporary,setTemporary]=useState(false)
  function save(next:string[]){
    setStops(next)
    try{localStorage.setItem(tripKey,JSON.stringify(next));setTemporary(false)}
    catch{setTemporary(true)}
  }
  function add(name:string){
    if(!stops.includes(name))save([...stops,name])
  }
  function move(i:number,by:number){
    const next=[...stops]
    next.splice(i+by,0,...next.splice(i,1))
    save(next)
  }
  return {stops,temporary,add,move,remove:(name:string)=>save(stops.filter(s=>s!==name))}
}

type TripProps={trip:ReturnType<typeof useTrip>,won:boolean[],close:()=>void,explore:()=>void,outings:Outings,open:(plan:Plan)=>void}
export function Trip({trip,won,close,explore,outings,open}:TripProps){
  const available=venues.filter((v,i)=>won[i]&&!trip.stops.includes(v.name))
  return <article className="library itinerary">
    <div className="shelf">
      <small>{trip.stops.length} places · {outings.saved.length} plans · {trip.temporary||outings.temporary?"Session only":"This browser"}</small>
      <button className="close" aria-label="Close itinerary" onClick={close}><X/></button>
      <h2>My Dubai trip</h2>
    </div>
    <OutingList outings={outings} open={open}/>
    {!trip.stops.length&&<p>Save individual stops from a plan or after completing a game.</p>}
    {trip.stops.map((name,i)=>{
      const index=venues.findIndex(v=>v.name===name)
      const posts=rewards(index)
      return <div key={name} className="stop">
        <div className="stopPhoto">
          <img src={`/views/${index}.webp`} alt=""/>
          <b>{String(i+1).padStart(2,"0")}</b>
        </div>
        <div className="stopDetails">
          <h3>{name}</h3>
          <Visit index={index}/>
          {won[index]&&posts.map(clip=><a key={clip.id} className="extraReel" href={clip.source} rel="noreferrer">Reel by @{clip.creator} · via Oriane</a>)}
        </div>
        <div className="order">
          <button aria-label={`Move ${name} up`} disabled={!i} onClick={()=>trip.move(i,-1)}><ArrowUp/></button>
          <button aria-label={`Move ${name} down`} disabled={i===trip.stops.length-1} onClick={()=>trip.move(i,1)}><ArrowDown/></button>
          <button aria-label={`Remove ${name}`} onClick={()=>trip.remove(name)}><Trash2/></button>
        </div>
      </div>
    })}
    {!!available.length&&<><small>From your discoveries</small>
      <div className="filters">{available.map(v=><button key={v.name} onClick={()=>trip.add(v.name)}><Plus/>{v.name}</button>)}</div></>}
    <button className="primary" onClick={explore}><Bookmark/>Explore more</button>
  </article>
}
