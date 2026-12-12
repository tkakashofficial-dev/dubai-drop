import { Vector3, MathUtils } from "three";
import {venues,bestKey,loadBest,wonShortCourse,landingZ,finishZ,plazaOffset,guardrailX,guardrailWidth,promenadeEdge} from "./venues";
import {curbInset,palmIndex,palmLength,palmLimits,palmMeters,roadWidth} from "./palm"
import {locationHint} from "./locationHints"
import type {Mission} from "./missions"
export const obstacles: {
  x: number;
  z: number;
  w: number;
  d: number;
  tall: boolean;
}[] = [];
for (const side of [-1, 1])
  for (let i = 0; i < 8; i++) {
    const z = plazaOffset - 256 - i * 9;
    obstacles.push(
      { x: side * 10, z, w: 0.13, d: 0.13, tall: true },
      { x: side * 14, z, w: 1.5, d: 1.5, tall: true },
      { x: side * 10, z: z - 4, w: 0.55, d: 1.5, tall: false },
    );
  }
export type Mode = "home" | "venues" | "select" | "reels" | "help" | "play" | "transport" | "watch" | "pause" | "done" | "failed" | "mystery" | "trip" | "planner";
export const isMenu=(mode:Mode)=>["home","venues","select","reels","help","mystery","trip","planner"].includes(mode)
export const railWidth=4.6
export const railHeight=.74
export const gateWidth=4.1
export const dropWindow=8
export const rides=["Car","Truck","On foot"] as const
export {landingZ}
export const glideLength=-landingZ-10
export type Ride=typeof rides[number]
export class Run {
  view = 0;
  passTime=0
  mission:Mission|null=null
  wrongStop=""
  get nextView(){return this.adjacent(1)}
  adjacent(by:number){
    const stops=this.mission?.stops
    if(stops)return stops[(stops.indexOf(this.view)+by+stops.length)%stops.length]
    return (this.view+by+venues.length)%venues.length
  }
  brief(mission:Mission){
    this.clear()
    this.mission=mission
    this.wrongStop=""
    this.flyOver(mission.stops[0])
    this.mode="mystery"
  }
  drop(){
    if(this.mode==="venues"&&this.mission&&this.view!==this.mission.target){
      this.wrongStop=this.venue.name
      this.sound("miss")
      this.flyOver(this.nextView)
      this.mode="mystery"
      return
    }
    const mission=this.mission
    this.reset()
    this.mission=mission
    this.jump()
  }
  flyOver(view:number){
    this.view=view
    this.passTime=0
  }
  ride:Ride|null=null
  hintsEnabled=true
  dismissed=new Set<string>()
  get hint(){return locationHint(this)}
  get groundMeters(){return MathUtils.clamp((landingZ-this.p.z)/palmLength,0,1)*palmMeters}
  dismissHint(){
    const hint=this.hint
    if(hint)this.dismissed.add(hint.code)
    if(this.mode==="watch")this.mode="play"
  }
  get driving(){return this.ride==="Car"||this.ride==="Truck"}
  get palm(){return this.view===palmIndex}
  readonly finishZ=finishZ
  readonly streetZ=finishZ+105
  limitFor(ride:Ride){return palmLimits[ride]}
  get limit(){return this.limitFor(this.ride??"Car")}
  chooseRide(ride:Ride){
    if(this.mode!=="transport")return
    this.ride=ride
    this.mode="play"
    this.clear()
    this.notice=this.driving?`${ride} · Accelerate to move`:"On foot · Sprint to the finish"
    this.until=this.time+1.35
    this.sound("launch")
  }
  get ready(){return this.phase==="Aircraft"}
  get onRoute(){return this.phase==="Glide"||this.phase==="Road"}
  get altitude(){return this.view===6||this.view===9?158:94}
  height(t:number){return 1+(this.altitude-1)*Math.pow(Math.max(0,1-t),1.65)}
  forward=0
  best=venues.map((_,i)=>loadBest(i))
  won=this.best.map((time,i)=>!!time||wonShortCourse(i))
  record=false
  failure=""
  bank=0
  next=0
  gates=Array.from({length:5},(_,i)=>{
    return new Vector3(0,4,[-45,-88,-131,landingZ-125,landingZ-289][i])
  })
  get venue(){return venues[this.view]}
  get unlocked(){return this.won.filter(Boolean).length}
  get wind(){return this.venue.gust*Math.sin(this.time*.93)}
  get remaining(){return Math.max(0,this.limit-this.time)}
  get barrier(){
    if(!this.ride)return
    const depth=this.depth
    return this.venue.hurdles.find(z=>this.p.z>z+.05 && this.p.z-z<Math.max(this.driving?22:9,depth+this.speed*1.55))
  }
  get hurdle(){
    const z=this.barrier
    if(z===undefined)return
    const offset=this.p.x-this.railX(z,this.crossingTime(z))
    return Math.abs(offset)<railWidth+this.radius+.3?z:undefined
  }
  crossingTime(z:number){
    if(this.speed<1)return this.time
    return this.time+Math.min(1.55,Math.max(0,this.p.z-z-this.depth)/this.speed)
  }
  get radius(){return this.driving?this.ride==="Truck"?1.24:1:.31}
  get depth(){return this.driving?(this.ride==="Truck"?3.1:2.28):.43}
  roadEdge(z:number){
    if(this.palm)return roadWidth(landingZ-z)/2-curbInset
    return z<=this.streetZ?promenadeEdge:guardrailX-guardrailWidth/2
  }
  railX(z:number,time=this.time){
    // The tip touches the curb. Limit peak speed on the wider stretches.
    const travel=this.roadEdge(z)-railWidth
    const frequency=Math.min(this.venue.quota*.48,13/travel)
    return Math.sin(time*frequency+z*.48)*travel
  }
  lastImpact=-1
  moveGates(){
    this.gates.forEach((g,i)=>{
      g.x=this.venue.line[i]+this.venue.sway*Math.sin(this.time*2.26+i*1.5)
      g.y=g.z>landingZ?this.height((-10-g.z)/glideLength)+1:4
    })
  }
  mode: Mode = "home";
  phase: "Aircraft" | "Road" | "Glide" | "Promenade" = "Aircraft";
  p = new Vector3(0, 94, -10);
  keys = new Set<string>();
  stick = { x: 0, z: 0 };
  time = 0;
  speed = 0;
  vy = 0;
  landed = 0;
  notice = "";
  until = 0;
  collected = new Set<number>();
  sound = (_type: string) => {};
  get target() {
    if(this.phase==="Glide"&&this.next>=3)return new Vector3(0,1,landingZ)
    if(this.onRoute&&this.gates[this.next])return this.gates[this.next]
    return new Vector3(0, 1,this.finishZ);
  }
  reset(view=this.view) {
    Object.assign(this, new Run(), { mode: "play", sound: this.sound,view,best:this.best,won:this.won,hintsEnabled:this.hintsEnabled });
    this.p.y=this.altitude
    this.moveGates()
  }
  fail(why:string){
    this.failure=why
    this.mode="failed"
    this.sound("miss")
    this.clear()
  }
  clear() {
    this.keys.clear();
    this.stick = { x: 0, z: 0 };
  }
  jump() {
    if (this.mode !== "play" || this.phase === "Glide") return;
    if (this.ready) {
      this.phase = "Glide";
      this.p.set(0, this.altitude, -10);
      this.notice=""
      this.until=0
      this.sound("launch")
      this.vy = 0;
      if(this.mission){
        this.notice=`Match found · ${this.venue.name}`
        this.until=1.65
      }
    } else if (!this.vy&&!this.driving) this.vy = 6;
  }
  recover() {
    const street = this.phase === "Promenade";
    const road=this.phase==="Road"
    if(!street&&!road){this.ride=null;this.next=0;this.collected.clear()}
    this.phase = street ? "Promenade" : road?"Road":"Aircraft";
    this.p.set(0, street||road ? 1 : this.altitude, street ? this.streetZ : road?landingZ:-10);
    this.forward=0
    this.speed=0
    this.bank=0
    this.vy = 0;
    this.clear();
    this.notice = "Back at checkpoint";
    this.until = this.time + 1.5;
  }
  tick(dt: number) {
    if(this.mode==="venues"){
      this.passTime+=dt
      if(this.passTime>=dropWindow)this.flyOver(this.nextView)
      return
    }
    if(this.mode==="transport"){
      this.landed=Math.max(0,this.landed-dt)
      return
    }
    if (this.mode !== "play") return;
    // Sweep the moving rails in short steps even on a slow frame.
    if(this.ride&&dt>1/60){
      const steps=Math.ceil(dt*60)
      for(let i=0;i<steps&&this.mode==="play";i++)this.tick(dt/steps)
      return
    }
    if(this.ready)return
    this.time+=dt;
    if(this.remaining<=0)return this.fail("Time ran out. Use Shift to go faster and cut tighter turns.")
    const key = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b));
    const x =
      key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + this.stick.x;
    const z = key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp") + this.stick.z;
    const n = Math.hypot(x, z),
      p = this.p;
    const sprint=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight")||Math.hypot(this.stick.x,this.stick.z)>.9
    this.speed = Math.min(1, n) * (sprint?8.8:5.6);
    this.landed = Math.max(0, this.landed - dt);
    if (
      !Number.isFinite(p.lengthSq()) ||
      p.y < 0 ||
      Math.abs(p.x) > 32 ||
      p.z > 18 ||
      p.z < this.finishZ-8
    )
      return this.recover();
    this.moveGates()
    const oldX=p.x,oldZ=p.z
    if (this.phase === "Glide") {
      this.bank=MathUtils.damp(this.bank, MathUtils.clamp(x,-1,1),6,dt)
      p.z -= dt * (11 - 2 * MathUtils.clamp(z, -1, 1));
      const t = Math.min(1, (-10 - p.z) / glideLength);
      p.y = this.height(t)
      p.x = MathUtils.clamp(p.x + dt * (x * 12+this.wind), -16, 16);
      if (t > 0.82) p.x = MathUtils.damp(p.x, 0, 3 + 14 * (t - 0.82), dt);
      if (t >= 1) {
        this.phase = "Road";
        p.set(0, 1, landingZ);
        this.bank=0
        this.mode="transport"
        this.clear()
        this.speed=0
        this.until=0
        this.landed = 0.55;
        this.sound("land");
        return
      }
    }else if(this.driving){
      const truck=this.ride==="Truck"
      const throttle=MathUtils.clamp(-z,-1,1)
      const desired=throttle*(throttle<0?7:truck?sprint?15:12:sprint?22:17)
      this.forward=MathUtils.damp(this.forward,desired,truck?4:6,dt)
      this.bank=MathUtils.damp(this.bank,MathUtils.clamp(x,-1,1),truck?6:10,dt)
      p.x+=this.bank*dt*(truck?8.7:12)
      p.z-=this.forward*dt
      this.speed=Math.abs(this.forward)
    }else{
      const step=this.speed*dt/(n||1)
      p.x+=x*step;p.z+=z*step
      this.bank=MathUtils.damp(this.bank,MathUtils.clamp(x,-1,1),8,dt)
      this.forward=-z
      this.vy-=16*dt;p.y+=this.vy*dt
      if(p.y<=1){p.y=1;this.vy=0}
    }
    if(this.onRoute){
      const gate=this.gates[this.next]
      if(gate&&p.z<=gate.z){
        const crossing=MathUtils.clamp((oldZ-gate.z)/(oldZ-p.z||1),0,1)
        if(Math.abs(MathUtils.lerp(oldX,p.x,crossing)-gate.x)<=gateWidth){
          this.collected.add(this.next);
          this.sound("clip");
          this.notice=this.collected.size===this.venue.quota?"Target met · Reach the finish":"Frame collected"
        }else{
          this.sound("miss")
          this.notice="Missed frame"
        }
        this.until=this.time+1.05
        this.next++
        if(this.collected.size+this.gates.length-this.next<this.venue.quota)
          return this.fail(`Not enough frames. Line up with ${this.venue.quota} of the 5 cyan gates.`)
      }
      if(this.phase==="Glide")return
      if(p.z<=this.streetZ)this.phase="Promenade"
    }
    // Constrain the vehicle before testing contact, including in the Palm taper.
    const limit=Math.min(this.phase==="Road"?16:promenadeEdge,this.roadEdge(p.z)-this.radius)
    p.x=MathUtils.clamp(p.x,-limit,limit)
    for(const z of this.venue.hurdles){
      const depth=this.depth
      if(Math.min(p.z,oldZ)<z+depth&&Math.max(p.z,oldZ)>z-depth && p.y<1+railHeight && Math.abs(p.x-this.railX(z))<railWidth+this.radius){
        if(this.time-this.lastImpact>.7&&Math.abs(oldZ-p.z)>dt*3){
          this.lastImpact=this.time
          this.sound("miss")
        }
        p.z=z+(oldZ>=z?depth:-depth)
        this.forward=0
      }
    }
    if(this.phase==="Road"){
      p.z=Math.min(landingZ+10,p.z)
    }else{
      if(p.z>this.streetZ)this.phase="Road"
      if(!this.palm)for (const o of obstacles) {
        const w = o.w + this.radius,
          d = o.d + (this.driving?2.2:.31);
        if (Math.abs(p.x - o.x) >= w || Math.abs(p.z - o.z) >= d) continue;
        if (Math.abs(oldX - o.x) >= w) p.x = oldX;
        else if (Math.abs(oldZ - o.z) >= d) p.z = oldZ;
        else return this.recover();
      }
      p.z=Math.max(this.finishZ,p.z)
      if (p.z===this.finishZ&&Math.abs(p.x)<5) {
        if(this.collected.size<this.venue.quota)return this.fail("Not enough frames.")
        this.mode = "done";
        this.won[this.view]=true
        this.record=!this.best[this.view]||this.time<this.best[this.view]
        if(this.record){
          this.best[this.view]=this.time
          try{localStorage.setItem(bestKey(this.view),String(this.time))}catch{/* Keep progress in memory if storage is unavailable. */}
        }
        this.sound("finish");
        this.clear();
      }
    }
  }
}
