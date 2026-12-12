import {useState} from "react"
import {ChevronRight,Plane,Play,X} from "lucide-react"
import {missions,type Mission} from "./missions"

type BriefProps={
  mission:Mission
  wrong:string
  close:()=>void
  board:()=>void
  next:()=>void
}
export function Mystery({mission,wrong,close,board,next}:BriefProps){
  const [watch,setWatch]=useState(false)
  const [missing,setMissing]=useState(false)
  const {clip,code,hint}=mission
  if(watch)return <section className="reelViewer">
    <small>Creator clue · via Oriane</small>
    <button className="closeHint" aria-label="Back to clue" onClick={()=>setWatch(false)}><X/></button>
    <iframe title="Mystery Reel" src={`https://www.instagram.com/reel/${code}/embed/`} sandbox="allow-scripts allow-same-origin allow-forms allow-top-navigation-by-user-activation" allow="fullscreen; encrypted-media"/>
    <a href={clip.source} rel="noreferrer">Open @{clip.creator} on Instagram</a>
    <button className="primary" onClick={()=>setWatch(false)}>Back to clue</button>
  </section>
  return <article className="dossier" aria-label="Mystery drop">
    <button className="close" aria-label="Main menu" onClick={close}><X/></button>
    <div className="evidence">
      <div className={`still ${code==="DgxbHWah2BO"?"rotateFrame":""}`}>
        {!missing&&<img src={clip.thumbnail} alt="Creator Reel clue" onError={()=>setMissing(true)}/>}
        {missing&&<span>Preview unavailable</span>}
      </div>
      <div className="credit"><div><small>Instagram · via Oriane</small>@{clip.creator}</div>
        <button onClick={()=>setWatch(true)}><Play/>Watch Reel</button>
      </div>
    </div>
    <div className="assignment">
      <small>Mystery drop &nbsp; / &nbsp; 0{missions.indexOf(mission)+1}</small>
      <h2>Where in<br/><em>Dubai?</em></h2>
      {wrong&&<b role="alert">{wrong} wasn’t the match. Try the next flyover.</b>}
      <p>{hint}</p>
      <p>Three stops. Jump over the place in the Reel.</p>
      <button className="primary" onClick={board}><Plane/>{wrong?"Try again":"Board the plane"}</button>
      {missions.length>1&&<button className="textAction" onClick={next}>Different clue <ChevronRight/></button>}
    </div>
  </article>
}
