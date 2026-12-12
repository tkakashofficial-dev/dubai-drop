import activities from "./activities.json"
import {clips} from "./venues"

export const places=activities
export type Place=typeof places[number]
export type Brief={budget:number,start:number,minutes:number,interests:string[],requested:string}
export type Post={source:string,creator?:string,thumbnail:string,caption?:string}
export type Matches=Record<string,Post[]>

const keywords:Record<string,RegExp>={
  friends:/friend|group|crew/,date:/romantic|\bdate\b|couple|partner/,
  family:/family|kids|children/,beach:/beach|seaside|surf/,
  adventure:/adventur|thrill|sport|active/,food:/food|dinner|lunch|snack|caf[eé]|eat\b/,
  indoor:/indoor|inside|air.condition/,culture:/culture|museum|art\b|history/,
  walk:/walk|stroll|promenade/,views:/view|sunset|skyline|photo|scenic/,
  luxury:/luxur|premium/,ski:/\bski/,flowers:/flower|garden/
}

export function parseBrief(input:string):Brief{
  const text=input.toLowerCase().replace(/(\d),(?=\d{3})/g,"$1")
  const money=text.match(/(?:aed|dhs?)\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:hours?|hrs?|minutes?|mins?|am|pm)\b)/)?.[1]
    ??text.match(/(\d+(?:\.\d+)?)\s*(?:aed|dirhams?|dhs?)\b/)?.[1]
    ??text.match(/(?:budget(?: of)?|under|below|max|up to)\s*(\d+(?:\.\d+)?)\b(?!\s*(?:hours?|hrs?|minutes?|mins?))/)?.[1]
  const budget=money!==undefined?Math.min(1000000,Math.floor(Number(money))):
    /\bfree\b(?!\s+(evening|afternoon|morning|night|time|day|weekend))|no money|zero cost/.test(text)?0:200
  const words=["one","two","three","four","five","six","seven","eight"]
  const duration=text.replace(/\b(one|two|three|four|five|six|seven|eight)\b/g,m=>String(words.indexOf(m)+1))
  const hours=duration.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/)?.[1]
  const mins=duration.match(/(\d+)\s*(?:minutes?|mins?|m)\b/)?.[1]
  const minutes=hours||mins?Math.min(1440,Math.round(Number(hours??0)*60+Number(mins??0))):/all day|full day/.test(text)?480:180
  const time=text.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/)
  const clock=text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  const start=time?(Number(time[1])%12+(time[3]==="pm"?12:0))*60+Number(time[2]??0):
    clock?Number(clock[1])*60+Number(clock[2]):
    (/morning|breakfast|full day|all day/.test(text)?10:/afternoon|lunch/.test(text)?14:/tonight|night/.test(text)?19:17)*60
  const interests=Object.keys(keywords).filter(tag=>keywords[tag].test(text))
  const aliases:Record<string,string>={museum:"Museum of the Future",palm:"Palm Jumeirah",marina:"Dubai Marina",bluewaters:"Ain Dubai",creek:"Dubai Creek Harbour"}
  const requested=places.find(p=>[p.venue,p.query].some(name=>text.includes(name.toLowerCase())))?.venue??
    aliases[text.match(/\b(museum|palm|marina|bluewaters|creek)\b/)?.[1]??""]??""
  return {budget,start,minutes,interests,requested}
}

// OSRM table snapshots (OpenStreetMap): rounded-up kilometres and minutes,
// indexed in activities.json order. Allow extra time for pickup and traffic.
const km=[
  [0,7,13,18,33,24,20,12],[7,0,15,20,35,26,22,15],[12,15,0,18,36,27,23,15],[15,19,16,0,23,14,17,8],
  [32,35,36,21,0,17,28,25],[24,27,28,13,14,0,25,17],[18,18,21,19,28,25,0,13],[12,15,16,11,26,17,11,0]
]
const minutes=[
  [0,12,17,18,32,21,20,14],[12,0,20,22,35,24,23,17],[17,21,0,24,38,27,26,20],[17,20,22,0,24,14,18,11],
  [32,36,38,24,0,18,28,27],[22,25,28,14,16,0,23,16],[21,22,27,23,30,26,0,18],[16,19,22,14,26,17,13,0]
]
function transfer(from:Place|undefined,to:Place){
  if(!from)return {cost:0,duration:0,mode:""}
  const i=places.indexOf(from),j=places.indexOf(to)
  if(i+j===1)return {cost:0,duration:45,mode:"Walk via JBR"}
  return {cost:Math.ceil((15+km[i][j]*3)/5)*5,duration:Math.ceil((minutes[i][j]*1.4+10)/5)*5,mode:"Taxi"}
}

export function timeLabel(time:number){
  return `${Math.floor(time/60)%12||12}:${String(time%60).padStart(2,"0")} ${time<720?"am":"pm"}`
}

export function directions(place:Place,previous?:Place,walking=false){
  const query=new URLSearchParams({api:"1",destination:`${place.place}, Dubai, UAE`})
  if(previous){
    query.set("origin",`${previous.place}, Dubai, UAE`)
    query.set("travelmode",walking?"walking":"driving")
  }
  return `https://www.google.com/maps/dir/?${query}`
}

function fit(p:Place,b:Brief){
  return b.interests.filter(tag=>p.tags.includes(tag))
}
export function shortlist(b:Brief){
  return places.filter(p=>p.entry<=b.budget&&p.minutes<=b.minutes&&p.start*60<=b.start&&b.start+p.minutes<=p.end*60)
    .sort((a,c)=>Number(c.venue===b.requested)-Number(a.venue===b.requested)||fit(c,b).length-fit(a,b).length)
}
export async function discover(brief:Brief,signal:AbortSignal){
  const matches:Matches={}
  if(import.meta.env.MODE==="static")return matches
  await Promise.all(shortlist(brief).slice(0,4).map(async p=>{
    try{
      const response=await fetch(`/api/discover?place=${encodeURIComponent(p.query)}`,{signal})
      if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))return
      const result=await response.json()
      if(result.mode==="search"&&Array.isArray(result.posts))matches[p.venue]=result.posts
    }catch{/* A static deployment or unavailable API uses the reviewed manifest. */}
  }))
  return matches
}

type Stop={
  name:string,start:number,end:number,entry:number,leg:ReturnType<typeof transfer>,
  why:string[],post?:Post,live:boolean,url:string
}
export type Plan={brief:Brief,stops:Stop[],total:number,food:number,end:number}

// At most three stops. Compare full sequences, rather than choosing each
// stop independently and discovering too late that the transfers don't fit.
export function schedule(brief:Brief,matches:Matches={},first=""):Plan{
  const {start,minutes,budget,requested}=brief
  let best:Plan={brief,stops:[],total:0,food:0,end:start}
  let bestScore=0
  function extend(stops:Stop[],last:Place|undefined,time:number,spent:number,score:number){
    if(stops.length===3)return
    for(const p of places){
      if(!last&&first&&p.venue!==first||stops.some(s=>s.name===p.venue))continue
      const leg=transfer(last,p)
      const arrival=time+leg.duration,end=arrival+p.minutes,total=spent+p.entry+leg.cost
      if(total>budget||end>start+minutes||arrival<p.start*60||end>p.end*60)continue
      const why=fit(p,brief)
      const social=matches[p.venue]??[]
      const hit=(post:Post)=>brief.interests.some(tag=>keywords[tag].test(post.caption?.toLowerCase()??""))
      const live=social.find(hit)??social[0]
      const post=live??clips.find(c=>c.source.endsWith(`/reel/${p.code}/`))
      const next=[...stops,{name:p.venue,start:arrival,end,entry:p.entry,leg,why,post,live:!!live,url:directions(p,last,leg.mode.startsWith("Walk"))}]
      const relevance=why.length?why.length*(last?10:14):brief.interests.length?-7:0
      const value=score+8+relevance+(requested===p.venue?(last?100:125):0)+(live?hit(live)?5:2:0)-
        leg.duration*.09-leg.cost*.04
      if(value>bestScore){
        bestScore=value
        const food=next.some(s=>s.why.includes("food"))?Math.min(60,budget-total):0
        best={brief,stops:next,total:total+food,food,end}
      }
      extend(next,p,end,total,value)
    }
  }
  extend([],undefined,start,0,0)
  return best
}

export function shareText(plan:Plan){
  const lines=plan.stops.map((s,i)=>{
    const leg=s.leg.duration?`${s.leg.mode} · ${s.leg.duration} min · AED ${s.leg.cost}\n`:""
    const p=places.find(p=>p.venue===s.name)!
    return `${leg}${i+1}. ${timeLabel(s.start)} – ${timeLabel(s.end)} | ${s.name} · AED ${s.entry}\n${p.activity}. ${p.tip}\n${s.url}${s.post?`\nReel via Oriane: ${s.post.source}`:""}`
  })
  return ["My Dubai trip · Dubai Drop",...lines,`Estimated AED ${plan.total} per adult including AED ${plan.food} for food. Excludes travel to the first stop and home. Confirm hours and prices before going.`].join("\n\n")
}
