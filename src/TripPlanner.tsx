import {useEffect,useRef,useState} from "react"
import {ArrowLeft,ArrowRight,Bookmark,Check,Clock,ExternalLink,MapPin,Plane,Play,Share2,X} from "lucide-react"
import {discover,parseBrief,places,schedule,shareText,shortlist,timeLabel,type Matches,type Plan} from "./planner"
import type {useTrip} from "./Trip"
import {clips} from "./venues"
import "./planner.css"

const examples=[
  "I have AED 200 and a free evening in Dubai with friends. I want views and food.",
  "Free beach walk and photos in the morning for two hours",
  "Romantic date on Palm Jumeirah, AED 300, sunset",
  "Indoor adventure, AED 500, four hours from 2 pm",
]
const planKey="dubai-drop:outings:v1"
function readPlans():Plan[]{
  try{
    const list=JSON.parse(localStorage.getItem(planKey)??"[]")
    if(!Array.isArray(list))return []
    return list.filter((plan:Plan)=>plan?.brief&&Array.isArray(plan.stops)&&plan.stops.length&&
      plan.stops.every(s=>places.some(p=>p.venue===s?.name)&&s.url?.startsWith("https://www.google.com/maps/dir/")&&
        (!s.post||s.post.source?.startsWith("https://www.instagram.com/"))))
  }catch{return []}
}
export function useOutings(){
  const [saved,setSaved]=useState(readPlans)
  const [temporary,setTemporary]=useState(false)
  function store(plans:Plan[]){
    setSaved(plans)
    try{localStorage.setItem(planKey,JSON.stringify(plans));setTemporary(false)}
    catch{setTemporary(true)}
  }
  return {saved,temporary,save:(plan:Plan)=>store([plan,...saved]),remove:(plan:Plan)=>store(saved.filter(p=>p!==plan))}
}
export type Outings=ReturnType<typeof useOutings>
export function OutingList({outings,open}:{outings:Outings,open:(plan:Plan)=>void}){
  if(!outings.saved.length)return null
  return <div className="outingList">
    <small>Saved plans {outings.temporary?"· Session only":""}</small>
    {outings.saved.map((p,i)=><div key={i}>
      <button onClick={()=>open(p)}>
        <span>{p.stops.map(s=>s.name).join(" → ")}<strong>{timeLabel(p.brief.start)} – {timeLabel(p.end)} · AED {p.total}</strong></span>
        <ArrowRight/>
      </button>
      <button aria-label={`Remove plan ${i+1}`} onClick={()=>outings.remove(p)}><X/></button>
    </div>)}
    <small>Saved places</small>
  </div>
}

type Props={
  plan:Plan|null,change:(p:Plan|null)=>void,trip:ReturnType<typeof useTrip>,outings:Outings,
  back:()=>void,openTrip:()=>void,play?:(name:string)=>void
}
export function Planner({plan,change,trip,outings,back,openTrip,play}:Props){
  const [text,setText]=useState(examples[0])
  const [busy,setBusy]=useState(false)
  const [matches,setMatches]=useState<Matches>({})
  const [copied,setCopied]=useState("")
  const [manual,setManual]=useState("")
  const request=useRef<AbortController|null>(null)
  const root=useRef<HTMLElement>(null)
  const brief=plan?.brief??parseBrief(text)
  const stored=!!plan&&outings.saved.includes(plan)
  useEffect(()=>()=>request.current?.abort(),[])
  function show(next:Plan|null){
    setCopied("");setManual("")
    root.current?.scrollTo(0,0)
    change(next)
  }
  async function build(){
    request.current?.abort()
    const controller=new AbortController()
    request.current=controller
    setBusy(true)
    const result=await discover(brief,AbortSignal.any([controller.signal,AbortSignal.timeout(7500)]))
    if(controller.signal.aborted)return
    setBusy(false)
    setMatches(result)
    show(schedule(brief,result))
  }
  async function share(p:Plan){
    const text=shareText(p)
    if(navigator.share){
      try{await navigator.share({title:"My Dubai trip",text});return}
      catch(e){if(e instanceof DOMException&&e.name==="AbortError")return}
    }
    try{await navigator.clipboard.writeText(text);setCopied("Plan copied")}
    catch{setManual(text)}
  }
  const summary=<div className="briefTags">
    <span>{brief.budget?`AED ${brief.budget}`:"Free"}</span>
    <span>{timeLabel(brief.start)}</span><span>{brief.minutes} min</span>
    {brief.interests.map(tag=><span key={tag}>{tag}</span>)}
  </div>
  return <article className="planner" ref={root} aria-label="Dubai planner">
    <div className="plannerBar">
      <button onClick={back}><ArrowLeft/>Home</button>
      <small>Dubai Drop / Trip planner</small>
      <button onClick={openTrip}><Bookmark/>My trip</button>
    </div>
    {!plan?<div className="askGrid">
      <form onSubmit={e=>{e.preventDefault();if(text.trim()&&!busy)void build()}}>
        <small>Travel ideas from real Reels · via Oriane</small>
        <h2>What’s your<br/><em>Dubai plan?</em></h2>
        <label htmlFor="request">Your budget, time and interests</label>
        <textarea id="request" rows={3} value={text} maxLength={350} disabled={busy}
          onChange={e=>setText(e.target.value)} onFocus={e=>e.target.select()}/>
        {summary}
        <p>Per adult, Dubai time. Defaults to AED 200, 5 pm and 3 hours if not specified.</p>
        <button className="primary" disabled={busy||!text.trim()}>{busy?"Finding creator Reels…":"Build my plan"}<ArrowRight/></button>
        <div className="presets">{["Friends","Free beach day","Date night","Adventure"].map((name,i)=>
          <button type="button" key={name} disabled={busy} aria-pressed={text===examples[i]} onClick={()=>setText(examples[i])}>{name}</button>)}</div>
      </form>
      {clips[1]&&<a className="plannerPoster" href={clips[1].source} rel="noreferrer"><img src={clips[1].thumbnail} alt="Dubai Marina waterfront" onError={e=>e.currentTarget.hidden=true}/>
        <div><small>Dubai Marina</small><b>Walk the waterfront</b><span>@{clips[1].creator} · via Oriane</span></div>
      </a>}
    </div>:<div className="schedule">
      <button className="textAction" onClick={()=>show(null)}><ArrowLeft/>New search</button>
      {plan.stops.length===0?<><h2>No route fits yet</h2>{summary}
        <p>Try at least 45 minutes during the day or evening. We only schedule activities with known costs.</p></>:<>
        <div className="planTitle"><div><small>{stored?"Saved itinerary":"Your itinerary"} · {plan.stops.length} {plan.stops.length===1?"stop":"stops"} · Dubai time</small>
          <h2>{timeLabel(brief.start)} – {timeLabel(plan.end)}</h2></div>
          <div className="planActions"><button onClick={()=>share(plan)}><Share2/>{copied||"Share"}</button>
            <button className="primary" onClick={()=>stored?openTrip():outings.save(plan)}>{stored?<><Check/>Saved · View trip</>:<><Bookmark/>Save plan</>}</button>
          </div>
        </div>
        {manual&&<textarea aria-label="Copy trip details" readOnly value={manual} onFocus={e=>e.target.select()}/>}
        {outings.temporary&&<p role="status">Storage unavailable. Saved only for this session.</p>}
        <div className="costStrip">
          <div><b>AED {plan.total}</b> of {brief.budget} per adult</div>
          <span>Entry <b>{plan.stops.reduce((sum,s)=>sum+s.entry,0)}</b></span>
          <span>Transfers <b>{plan.stops.reduce((sum,s)=>sum+s.leg.cost,0)}</b></span>
          <span>Food allowance <b>{plan.food}</b></span>
        </div>
        <p>Estimated AED between the first and last stop. Getting there and home is extra. Check seasonal openings, ticket availability and fares before leaving.</p>
        {brief.requested&&!plan.stops.some(s=>s.name===brief.requested)&&<p role="status">{brief.requested} didn’t fit this window or budget. Here’s an alternative.</p>}
        {!!brief.interests.length&&!plan.stops.some(s=>s.why.length)&&<p>No direct interest match in your budget and time. Try these alternatives.</p>}
        {plan.stops.map((s,i)=>{
          const p=places.find(p=>p.venue===s.name)!
          const added=trip.stops.includes(s.name)
          return <div className="leg" key={s.name}>
            {s.leg.duration>0&&<div className="transfer"><Clock/>{s.leg.mode} · ~{s.leg.duration} min · {s.leg.cost?`AED ${s.leg.cost} allowance`:"Free"}</div>}
            <div className="legCard">
              {s.post?<a className="legImage" href={s.post.source} rel="noreferrer">
                <img src={s.post.thumbnail} alt="" onError={e=>e.currentTarget.hidden=true}/>
                <span><Play/>Watch Reel</span><b>@{s.post.creator}</b>
              </a>:<div className="legImage">Reel unavailable</div>}
              <div className="legBody">
                <small>{timeLabel(s.start)} – {timeLabel(s.end)} · {s.entry?`AED ${s.entry}`:"Free entry"}</small>
                <h3>{s.name}</h3>
                <b>{p.activity}</b>
                <p>{p.tip}</p>
                <div className="reason">{s.why.length?`Matches: ${s.why.join(", ")}`:"Fits your time and budget"} · {s.live?"Oriane search · caption match":"Oriane · reviewed collection"}</div>
                {s.live&&s.post?.caption&&<p className="quote">{s.post.caption}</p>}
                <div className="legLinks">
                  <a href={s.url} rel="noreferrer"><MapPin/>Directions</a>
                  <a href={p.source} rel="noreferrer">Visit info <ExternalLink/></a>
                </div>
                <div className="legButtons">
                  {play&&<button onClick={()=>play(s.name)}><Plane/>Explore in 3D</button>}
                  <button disabled={added} onClick={()=>trip.add(s.name)}>{added?<><Check/>Added</>:<><Bookmark/>Add to trip</>}</button>
                </div>
              </div>
            </div>
          </div>
        })}
        {!stored&&<div className="presets"><span>Start somewhere else</span>{shortlist(brief).filter(p=>p.venue!==plan.stops[0].name).map(p=>
          <button key={p.venue} onClick={()=>show(schedule(brief,matches,p.venue))}>{p.venue}</button>)}</div>}
        <p>Transfer allowances use <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">OpenStreetMap</a> / OSRM route estimates, not live traffic or fare quotes.</p>
      </>}
    </div>}
  </article>
}
