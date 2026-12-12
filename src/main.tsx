import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Play,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  MapPin,
  Gamepad2,
  RotateCcw,
  Timer,
  Clapperboard,
  Pause,
  X,
  ArrowUp,
  Moon,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  LayoutGrid,
  Check,
  Wind,
  Scan,
  Car,Truck,Footprints,Plane,Bookmark,
} from "lucide-react";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "@fontsource-variable/manrope";
import "./style.css";
import "./discovery.css"
import {Mystery} from "./Mystery"
import {missions} from "./missions"
import {Trip,useTrip,Visit} from "./Trip"
import {Planner,useOutings} from "./TripPlanner"
import {places,timeLabel,type Plan} from "./planner"
import { play } from "./game";
import { Run, gateWidth,rides,dropWindow, type Mode } from "./run";
import {venues,clips,rewards,type Clip} from "./venues";
import {RouteMap} from "./RouteMap"
import "./responsive.css"

const run = new Run();
let audio: ReturnType<typeof play>;
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai",
  hour: "2-digit",
  minute: "2-digit",
});
function Reward({clip}:{clip?:Clip}) {
  const [watch,setWatch]=useState(false)
  const viewer=useRef<HTMLDialogElement>(null)
  useEffect(()=>{if(watch)viewer.current?.showModal()},[watch])
  if (!clip)
    return (
      <div className="card">
        <Clapperboard />
        <div>
          Reel pending<small>via Oriane</small>
        </div>
      </div>
    );
  const code=clip.source.split("/reel/")[1]?.split("/")[0]
  return <>
    <a className="prize" href={clip.source} rel="noreferrer" aria-label="Watch Reel"
      onClick={e=>{if(code){e.preventDefault();setWatch(true)}}}>
      <img className={code==="DgxbHWah2BO"?"sideways":undefined} src={clip.thumbnail} alt={clip.hint} onError={e=>e.currentTarget.hidden=true}/>
      <span><Play fill="currentColor"/>Watch Reel</span>
      <div>@{clip.creator}<small>Instagram · via Oriane</small></div>
    </a>
    {watch&&<dialog className="cinema" aria-label="Unlocked Reel" ref={viewer} onClose={()=>setWatch(false)}>
      <img src={clip.thumbnail} alt=""/>
      <div>
        <button autoFocus onClick={()=>viewer.current?.close()}><ChevronLeft/>Results</button>
        <a href={clip.source} rel="noreferrer">Open on Instagram</a>
      </div>
      <iframe title={`Reel by ${clip.creator}`} src={`https://www.instagram.com/reel/${code}/embed/`}
        sandbox="allow-scripts allow-same-origin allow-forms allow-top-navigation-by-user-activation" allow="fullscreen; encrypted-media"/>
    </dialog>}
  </>
}
function Library({collection,go}:{collection:boolean,go:(mode:Mode)=>void}){
 const [filter,setFilter]=useState("All")
 const list=venues.map((v,i)=>({...v,i})).filter(v=>filter==="All"||run.won[v.i]===(filter==="Won"))
 return <article className="library">
    <div className="shelf"><small>Dubai Drop / {run.unlocked} of {venues.length} won</small>
    <button className="close" aria-label={collection?"Main menu":"Back to flight"} onClick={()=>go(collection?"home":"venues")}><X/></button>
    <h2>{collection?"My Reels":"Choose your drop zone"}</h2>
    <div className="filters">{["All","Won","Unfinished"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div></div>
    {list.length===0&&<p>{filter==="Won"?"Win your first venue to unlock a creator Reel.":"All venues complete."}</p>}
    <div className="tiles">{list.map(v=>{
      const won=run.won[v.i],clip=clips[v.clip],time=run.best[v.i]
      const title=<><span>{won?<Check/>:<LockKeyhole/>}{collection?won?"Watch Reel":"Locked":"Hard · 4/5 gates"}</span><b>{v.name}</b><small>{time?`Best ${time.toFixed(1)}s`:v.course}</small></>
      return collection&&won&&clip?rewards(v.i).map(item=><a key={item.id} className="tile" href={item.source} rel="noreferrer"><img src={item.thumbnail} alt=""/><span><Play/> Watch Reel</span><b>{v.name}</b><small>@{item.creator}</small></a>):
      <button key={v.name} className="tile" onClick={()=>{run.flyOver(v.i);go('venues')}} data-venue={v.i}>
        <img src={`/views/${v.i}.webp`} alt=""/>{title}</button>
    })}</div></article>
}
function Touch() {
  const [pos, set] = useState({ x: 0, y: 0 });
  const stick=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    // A held joystick can unmount at the finish, leaving a synthetic tap on Replay.
    const el=stick.current!
    const suppressTap=(event:TouchEvent)=>event.preventDefault()
    el.addEventListener("touchstart",suppressTap,{passive:false})
    return ()=>el.removeEventListener("touchstart",suppressTap)
  },[])
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      reach = Math.min(38,b.width*.32),
      d = Math.max(reach, Math.hypot(x, y));
    run.stick = { x: x / d, z: y / d };
    set({ x: (x / d) * reach, y: (y / d) * reach });
  }
  return (
    <div className="touch">
      <div
        className="stick"
        ref={stick}
        onPointerDown={(e) => {
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onLostPointerCapture={() => {
          run.stick = { x: 0, z: 0 };
          set({ x: 0, y: 0 });
        }}
      >
        <span style={{ transform: `translate(${pos.x}px,${pos.y}px)` }} />
      </div>
      {!run.ready&&!run.driving&&run.phase !== "Glide" && (
        <button className="jump" onPointerDown={() => run.jump()}>
          <ArrowUp />
          Jump
        </button>
      )}
    </div>
  );
}
function ReelHint({go,refresh}:{go:(mode:Mode)=>void,refresh:()=>void}){
  const hint=run.hint
  if(!hint)return null
  const {clip,place,code,clue,locked}=hint
  const close=<button className="closeHint" aria-label="Close Reel hint" title="Close hint (H)" onClick={()=>{run.dismissHint();refresh()}}><X/></button>
  if(run.mode==="watch")return <section className="reelViewer" aria-label="Location Reel">
    {close}<small>Race paused · via Oriane</small>
    <b>{place}</b>
    <iframe title={`Reel by ${clip.creator}`} src={`https://www.instagram.com/reel/${code}/embed/`} sandbox="allow-scripts allow-same-origin allow-forms allow-top-navigation-by-user-activation" allow="fullscreen; encrypted-media" />
    <a href={clip.source} rel="noreferrer">Open @{clip.creator} on Instagram</a>
    <button className="primary" onClick={()=>{run.dismissHint();refresh()}}>Back to race</button>
  </section>
  return <div className={`locationHint ${run.driving?"inVehicle":""}`} role="region" aria-label="Location hint">
    <img src={clip.thumbnail} alt="" onError={e=>{e.currentTarget.hidden=true}}/>
    <div><small>{place}</small><b>{clue}</b><span>@{clip.creator} · via Oriane</span>
      {locked?<span>Finish to unlock Reel</span>:<button className="viewHint" onClick={()=>{if(run.hint?.code===code)go("watch")}}><Play/>View Reel</button>}
    </div>{close}
  </div>
}
function Transport({refresh}:{refresh:()=>void}){
  return <div className="pickup" role="dialog" aria-labelledby="pickup-title">
    <small>{run.venue.name} · Landed in {run.time.toFixed(1)}s · Clock paused</small>
    <h2 id="pickup-title">Choose your ride</h2>
    <div className="pickupGrid">
      {rides.map((ride,i)=>{
        const Icon=[Car,Truck,Footprints][i]
        return <button key={ride} aria-label={ride} onClick={()=>{run.chooseRide(ride);refresh()}}>
          <kbd>{i+1}</kbd><Icon/>
          <b>{ride}</b>
          <span>{["Quick turns","Heavy steering","Jump rails"][i]}</span>
          <strong>{(run.limitFor(ride)-run.time).toFixed(1)}s left</strong>
        </button>
      })}
    </div>
  </div>
}
function RailWarning(){
  const z=run.barrier
  if(z===undefined)return null
  const danger=run.hurdle!==undefined
  const side=run.railX(z,run.crossingTime(z))>0?"← Left":"Right →"
  const cue=!danger?"Clear":run.driving?side:run.p.z-z<=3.5?"Jump now":"Get ready"
  return <div className={`steer railWarning ${danger?"danger":"aligned"}`}>{cue} · Rail {Math.ceil(run.p.z-z)} m</div>
}
function App() {
  const trip=useTrip()
  const outings=useOutings()
  const [plan,setPlan]=useState<Plan|null>(null)
  const [fromPlan,setFromPlan]=useState(false)
  const tripFrom=useRef<Mode>("home")
  const [, redraw] = useState(0),
    refresh = () => redraw((x) => x + 1);
  const [muted, mute] = useState(false),
    [error, setError] = useState(false);
  useEffect(() => {
    try {
      audio = play(document.querySelector("canvas")!, run, refresh);
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, []);
  function go(mode: Mode) {
    run.clear();
    if(mode==="home"||mode==="select")run.mission=null
    if(mode==="home"||mode==="select"||mode==="venues")setFromPlan(false)
    run.mode = mode;
    refresh();
  }
  function openPlan(p:Plan|null){
    setPlan(p)
    run.mission=null
    setFromPlan(false)
    go("planner")
  }
  function playStop(name:string){
    const index=venues.findIndex(v=>v.name===name)
    if(index<0)return
    run.flyOver(index)
    setFromPlan(true)
    start()
    run.notice=`Your trip · ${name}`
    run.until=1.75
  }
  function start() {
    run.drop()
    audio.enable(!muted);
    refresh();
    (document.activeElement as HTMLElement)?.blur();
  }
  function openTrip(){
    tripFrom.current=run.mode
    go("trip")
  }
  function board(){
    run.mission=null
    run.flyOver(6)
    audio.enable(!muted)
    go("venues")
  }
  const mission=run.mission
  function mystery(next=false){
    const index=next&&mission?(missions.indexOf(mission)+1)%missions.length:0
    run.brief(missions[index])
    refresh()
  }
  const { mode, phase, time, collected } = run,
    home = mode === "home"||mode==="venues",
    fly = phase === "Glide",
    street = phase === "Promenade";
  const total = `${collected.size} / 5`;
  const elapsed = `${time.toFixed(1)}s`;
  const distance = Math.round(run.p.distanceTo(run.target));
  const view = run.venue;
  const prizeClips=rewards(run.view)
  const reel=mission?.prize??prizeClips[0]
  const saved=trip.stops.includes(view.name)
  const stopIndex=fromPlan&&plan?plan.stops.findIndex(s=>s.name===view.name):-1
  const stop=stopIndex>=0?plan?.stops[stopIndex]:undefined
  const nextStop=stop?plan?.stops[stopIndex+1]:undefined
  const rotate = (by: number) => {
    run.flyOver(run.adjacent(by));
    go('venues')
  };
  return (
    <>
      <canvas />
      <div
        className={
          home
            ? mode==="venues"
              ? "shade vista"
              : "shade"
            : mode === "play"||mode==="transport"
              ? "hud"
              : "blur"
        }
      />
      {mode!=="done"&&<header>
        <div className="brand">
          <svg width="46" height="38" viewBox="0 0 54 40" fill="currentColor">
            <path d="M0 4h31L19 15H8zm11 15h12l17-15h14L26 36z" />
            <path d="M35 32l17-16-6 16z" opacity=".65" />
          </svg>
          <b>DUBAI DROP</b>
        </div>
        {mode === "play" && (
          <div className={`stats ${run.remaining<8?"urgent":""}`}>
            <Timer />
            <span>{run.ride?`${run.remaining.toFixed(1)}s left`:`${run.time.toFixed(1)}s air`}</span>
            <Scan />
            {total}
          </div>
        )}
        <nav>
          {mode==="home"&&<button className="tripNav" aria-label="My Dubai trip" onClick={openTrip}><Bookmark/><span>My trip</span><strong>{trip.stops.length+outings.saved.length}</strong></button>}
          {home&&<button className="collection" onClick={()=>go("reels")}><Clapperboard/>My Reels <strong>{run.unlocked}/{venues.length}</strong></button>}
          <button
            aria-label={muted ? "Enable sound" : "Mute sound"}
            onClick={() => {
              audio.enable(muted);
              mute(!muted);
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          {mode === "play" ? (
            <button aria-label="Pause" onClick={() => go("pause")}>
              <Pause />
            </button>
          ) : (
            document.fullscreenEnabled && (
              <button
                aria-label="Toggle fullscreen"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                }
              >
                {document.fullscreenElement ? <Minimize /> : <Maximize />}
              </button>
            )
          )}
        </nav>
      </header>}
      {mode==="planner"?<Planner plan={plan} change={setPlan} outings={outings} trip={trip} back={()=>go("home")} openTrip={openTrip} play={error?undefined:playStop}/>
      :mode==="trip"?<Trip trip={trip} outings={outings} open={openPlan} won={run.won} close={()=>go(tripFrom.current)} explore={()=>go("home")}/>
      :error ? (
        <section>
          WebGL 2 is required. Enable hardware acceleration and reload.
          <button className="primary" onClick={()=>openPlan(null)}>Plan my Dubai</button>
        </section>
      ) :mode==="mystery"&&mission?<Mystery key={mission.code} mission={mission} wrong={run.wrongStop}
        close={()=>go("home")} next={()=>mystery(true)} board={()=>{
          run.wrongStop=""
          audio.enable(!muted)
          go("venues")
        }}/>:mode==="select"||mode==="reels"?<Library collection={mode==="reels"} go={go}/>:home ? (
        <>
          {mode==="venues" ? (
            <main className="tour flight" key={view.name}>
              <div className="kicker">
                <Plane size={18}/> {mission?`Mystery · ${mission.stops.indexOf(run.view)+1} / 3`:`In flight · ${String(run.view+1).padStart(2,"0")} / ${venues.length}`}
              </div>
              <h2>{view.name}</h2>
              <div className="brief"><Scan/>{view.quota} of 5 gates <Timer/>{run.limitFor("Car")}–{run.limitFor("On foot")}s</div>
              <div className={`passTimer ${run.passTime>dropWindow-3?"closing":""}`}>
                <div>Drop window <b>{Math.ceil(dropWindow-run.passTime)}s</b></div>
                <progress aria-label="Drop window remaining" max={dropWindow} value={dropWindow-run.passTime}/>
                <div>Next stop <strong>{venues[run.nextView].name}</strong></div>
              </div>
              {mission?<button className="flightClue" onClick={()=>go("mystery")}><Scan/>Review Reel clue</button>:<>
                <small className="routeLabel">Glide first · Choose your ride on landing</small>
                <p>{run.palm?"Palm trunk to Atlantis · 4.90 km at 1:10 scale":"Drop here or stay aboard for the next stop."}</p>
              </>}
              <button className="primary" onClick={start}>
                <ArrowUp style={{transform:"rotate(180deg)"}}/>
                {mission?"Drop here":"Drop now"} <kbd aria-hidden="true">Space</kbd>
              </button>
            </main>
          ) : (
            <main>
              <div className="kicker">
                <i />
                Sky to Street
              </div>
              <h1>
                DUBAI
                <br />
                <em>DROP</em>
              </h1>
              <p>
                Don't scroll Dubai. <b>Explore it.</b>
              </p>
              <div className="homeActions">
              <div className="actions">
                <button className="primary" onClick={()=>openPlan(null)}><MapPin/>Plan my Dubai</button>
                {missions.length>0&&<button onClick={()=>mystery()}><Scan/>Mystery drop</button>}
              </div>
              <div className="homeLinks">
                <button className="textAction" onClick={board}><Plane/>Start flight</button>
                <button className="textAction" onClick={() => go("help")}>
                  <Gamepad2 />
                  How to play
                </button>
              </div>
              </div>
            </main>
          )}
          <footer>
            {mode==="venues"?<span className="places">
              <button aria-label="Previous view" onClick={() => rotate(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label="Next view" onClick={() => rotate(1)}>
                <ChevronRight />
              </button>
              {mission?<button className="all" onClick={()=>go("home")}><X/>Exit mission</button>:<button className="all" onClick={()=>go("select")}><LayoutGrid/>All venues</button>}
            </span>:<span><MapPin/>17 venues · Win to unlock Reels</span>}
            <span>
              <Moon />
              {clock.format(new Date())} GST
            </span>
          </footer>
        </>
      ) : mode==="watch"?<ReelHint go={go} refresh={refresh}/>:mode==="transport"?<Transport refresh={refresh}/>:mode === "play" ? (
        <>
          <aside>
            <small>
              {stop&&`Stop ${stopIndex+1} · `}{view.name} &nbsp; / &nbsp; {run.palm&&!fly?"Ground":`${distance} m`}
            </small>
            {run.onRoute
              ? fly&&run.next===3?"Land in the green ring":run.next<5?`Gate ${run.next+1} / 5 · Hit ${view.quota}`:run.palm?"Follow the tunnel":"Follow the cyan arrows"
              : street
                ? run.hurdle?run.driving?"Dodge the rail":"Jump or steer around":run.p.z===run.finishZ?run.p.x>0?"Steer left into the ring":"Steer right into the ring":"Reach the finish"
                : run.ready
                  ? "Ready to drop"
                  : "Deploying"}
            {fly && <small>{Math.round(run.p.y)} m altitude</small>}
            {fly&&!!view.gust&&<small><Wind size={14}/> {run.wind<0?"Left":"Right"} {Math.abs(run.wind).toFixed(1)} m/s</small>}
            {run.driving&&!fly&&!run.ready&&<small>{run.ride} · {Math.round(run.forward*3.6)} km/h</small>}
          </aside>
          <RouteMap run={run}/>
          {run.hint&&<ReelHint key={run.hint.code} go={go} refresh={refresh}/>}
          {run.until > time ? (
            <div className="toast">
              {run.notice}
            </div>
          ) : (
            run.ready && (
              <button className="toast primary deploy" onClick={()=>{run.jump();refresh()}}>Drop in</button>
            )
          )}
          {(fly||run.driving&&run.speed>(run.ride==="Truck"?13:19)) && <div className="speed" />}
          {time-run.lastImpact<.3&&<div className="impact" aria-hidden="true"/>}
          {run.barrier!==undefined?<RailWarning/>:run.onRoute&&run.next<(fly?3:5)?<div className={`steer ${Math.abs(run.target.x-run.p.x)<=gateWidth?'aligned':''}`}>
            {Math.abs(run.target.x-run.p.x)<=gateWidth?"Aligned":run.target.x<run.p.x?"← Left":"Right →"} · {Math.round(run.p.z-run.target.z)} m
          </div>:(run.onRoute || street) && distance > 8 && (!run.palm||fly) && (
            <div
              className="guide"
              style={{
                left: `${50 - Math.max(-36, Math.min(36, (run.p.x / Math.max(1, Math.abs(run.p.z - run.target.z))) * 90))}%`,
              }}
            >
              <MapPin />
              {distance} m
            </div>
          )}
          <div className="hints">
            {run.ready
              ? "Press SPACE to drop"
              : fly
                ? "A / D   Steer    ·    W / S   Adjust speed"
                :run.driving?"↑  Drive   ·   ↓  Reverse   ·   ← →  Steer   ·   Shift  Boost":"Arrows / WASD  Move   ·   Shift  Run   ·   Space  Jump"}
          </div>
          <Touch />
        </>
      ) : (
        <section key={mode} className={mode==="done"?"discovered":undefined}>
          {mode === "help" ? (
            <>
              <button
                className="close"
                aria-label="Close"
                onClick={() => go("home")}
              >
                <X />
              </button>
              <small>Sky to street</small>
              <h2>How to play</h2>
              <p>
                <b>01 &nbsp; Launch</b>
                <br />
                The plane passes a new venue every 8 seconds. Press Space or tap Drop now to choose the current stop. Your race timer starts when you jump.
              </p>
              <p>
                <b>02 &nbsp; Hit the gates</b>
                <br />
                Glide through three gates, then choose car, truck or on foot at touchdown. The clock waits for your choice. Use arrows, WASD or the joystick to reach two more gates.
              </p>
              <p>
                <b>03 &nbsp; Earn the Reel</b>
                <br />
                Boost with Shift or push the joystick fully. Dodge rails or jump on foot. Close local hints with X or H. Beat the clock to unlock the venue's Reel.
              </p>
              <button className="primary" onClick={board}>
                Start flight
                <ChevronRight />
              </button>
            </>
          ) : mode === "pause" ? (
            <>
              <h2>Paused</h2>
              {stop&&<p>{timeLabel(stop.start)} · {places.find(p=>p.venue===stop.name)?.activity}</p>}
              <button aria-pressed={run.hintsEnabled} onClick={()=>{run.hintsEnabled=!run.hintsEnabled;refresh()}}>Reel hints: {run.hintsEnabled?"On":"Off"}</button>
              <button className="primary" onClick={() => go("play")}>
                Resume
              </button>
              <button onClick={start}>Restart</button>
              {fromPlan&&<button onClick={()=>openPlan(plan)}>Back to plan</button>}
              <button onClick={() => go("select")}>All venues</button>
            </>
          ) :mode==="failed"?<>
            <small>{view.name} · {collected.size} of {view.quota} gates</small><h2>Try again</h2>
            <p>{run.failure}</p><button className="primary" onClick={start}><RotateCcw/>Retry</button>
            {fromPlan&&<button onClick={()=>openPlan(plan)}>Back to plan</button>}
            <button onClick={()=>go("select")}>All venues</button></>: (
            <>
              <button className="close" aria-label="Main menu" onClick={()=>go("home")}><X/></button>
              <Reward clip={reel}/>
              <div className="finishDetails">
              <small>{stop?`Trip stop ${stopIndex+1} of ${plan?.stops.length} complete`:mission?"Mystery solved":"Destination discovered"} · {run.unlocked}/{venues.length}</small>
              <h2>{view.name}</h2>
              <div className="summary">{elapsed} · {collected.size}/5 gates {run.record?"· Personal best":""}</div>
                  {prizeClips.filter(item=>item!==reel).map(item=><a className="extraReel" key={item.id} href={item.source} rel="noreferrer"><Play size={16}/> More from @{item.creator}</a>)}
                  <small>{run.palm?"Visit Atlantis, The Palm":"Plan your visit"}</small>
                  {stop?<div className="visit">
                    <p>{timeLabel(stop.start)} – {timeLabel(stop.end)} · {stop.entry?`AED ${stop.entry}`:"Free entry"}</p>
                    <p>{places.find(p=>p.venue===stop.name)?.tip}</p>
                    <a href={stop.url} rel="noreferrer">Directions to this stop</a>
                  </div>:<Visit index={run.view}/>}
                  <button className="primary" onClick={()=>saved?openTrip():trip.add(view.name)}>
                    {saved?<><Check/>Saved · View my trip</>:<><Bookmark/>Add to My Trip</>}
                  </button>
                  {trip.temporary&&<p role="status">Storage unavailable. Saved for this session only.</p>}
              {nextStop&&<button onClick={()=>playStop(nextStop.name)}>Next stop · {nextStop.name}<ChevronRight/></button>}
              <div className="afterRace">
                {fromPlan?<button onClick={()=>openPlan(plan)}>Back to plan</button>:mission?<button onClick={()=>mystery(true)}>Next mystery<ChevronRight/></button>:<button onClick={()=>rotate(1)}>Next venue<ChevronRight/></button>}
                <button onClick={start}><RotateCcw/>Replay</button>
                <button onClick={() => go("reels")}>My Reels</button>
              </div>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
