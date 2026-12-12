import {chromium} from "playwright"
import assert from "node:assert/strict"

const b=await chromium.launch({channel:"chrome"})
try {
 const p=await b.newPage()
 await p.goto("http://127.0.0.1:5173")
 const results=await p.evaluate(async()=>{
   const {Run,rides,railWidth}=await import("/src/run.ts")
   const {palmIndex}=await import("/src/palm.ts")
   const {venues,clips}=await import("/src/venues.ts")
   const failures=[],palmTimes={}
   let runs=0
   for(const [index,v] of venues.entries()){
     if(v.quota!==4||v.hurdles.length!==5||v.sway<=0||v.gust<=0)failures.push(v.name+" challenge mismatch")
     if(!clips[v.clip]?.source.includes('/reel/'))failures.push(v.name+' has no reward')
     for(const ride of rides){
       const r=new Run()
       r.reset(index);r.jump()
       const dt=1/60
       while((r.mode==='play'||r.mode==='transport')&&r.time<100){
         if(r.mode==="transport"){
           const landed=r.time
           r.tick(.5)
           if(r.time!==landed||r.p.y!==1||r.ride!==null||r.next!==3)failures.push("invalid touchdown")
           r.chooseRide(ride)
         }
         let target=r.gates[r.next]?.x??0
         const rail=v.hurdles.find(z=>r.p.z-z> -r.depth-.2&&r.p.z-z<38)
         if(r.driving&&rail!==undefined)target=7.25
         const x=Math.max(-1,Math.min(1,(target-r.p.x)*.58))
         r.stick.x=x
         r.stick.z=-1
         if(ride==="On foot"&&rail!==undefined&&r.p.z-rail<2.95)r.jump()
         r.tick(dt)
       }
       runs++
       if(Math.abs(r.p.z+655.84)>.01||r.time>r.limit||r.limit!=={Car:46,Truck:56,"On foot":82}[ride])failures.push(v.name+" finish")
       if(r.palm){
         palmTimes[ride]=r.time.toFixed(1)
       }
       if(r.mode!=="done")failures.push([v.name,ride,r.failure,r.p.toArray(),r.collected.size])
     }
   }
   localStorage.clear()
   const r=new Run()
   r.reset(palmIndex);r.jump()
   if(r.hint?.code!=="Df7NqtOgECk")failures.push("wrong Palm air hint")
   r.p.y=20
   if(r.hint)failures.push("air hint followed the player to landing")
   r.phase="Promenade";r.ride="Truck"
   for(const [metres,shown] of [[3400,false],[4185,false],[4186,true],[4733,true],[4734,false],[4300,true]]){
     r.p.z=-166-metres/10
     if(r.hint?.code!==(shown?"Dc_JqqHhLwN":undefined))failures.push(["Crescent Road hint",metres])
   }
   r.dismissHint()
   if(r.hint)failures.push("hint dismissal")
   // Sample a complete sweep on each road profile, including Palm's tunnel.
   let edgeChecks=0
   for(const index of [0,palmIndex]){
     r.reset(index)
     for(const rail of r.venue.hurdles){
       for(const side of [-1,1]){
         let peak=0
         for(let t=0;t<8;t+=1/120){
           if(side*r.railX(rail,t)>side*r.railX(rail,peak))peak=t
         }
         if(Math.abs(side*r.railX(rail,peak)+railWidth-r.roadEdge(rail))>.01)
           failures.push([index,rail,side,"rail missed curb"])
         for(const ride of ["Car","Truck"]){
           r.reset(index)
           r.phase=rail<r.streetZ?"Promenade":"Road"
           r.ride=ride;r.next=5;r.forward=ride==="Car"?22:15;r.stick.z=-1
           r.time=peak
           r.p.set(side*Math.min(16,r.roadEdge(rail)-r.radius),1,rail+r.depth+.5)
           r.tick(.1)
           if(r.p.z<rail+r.depth||r.forward!==0||r.lastImpact<0)
             failures.push([index,rail,side,ride,"passed closed side"])
           r.p.x=-side*7;r.tick(.1)
           if(r.p.z>=rail+r.depth)failures.push([index,rail,side,ride,"blocked open lane"])
           edgeChecks++
         }
       }
     }
   }
   r.reset(4);r.jump();r.keys.add("ArrowUp")
   for(let i=0;i<1200;i++)r.tick(.016)
   if(r.mode!=="failed"||r.unlocked)failures.push("missed gates unlocked Reel")
   r.reset();r.jump()
   r.phase="Road";r.ride="Car";r.p.set(0,1,-166);r.next=3
   for(let i=0;i<700;i++)r.tick(.1)
   if(r.mode!=="failed"||r.unlocked)failures.push("timeout unlocked Reel")
   r.reset();r.phase="Promenade";r.p.set(0,-2,-299);r.tick(.016)
   if(r.p.z!==r.streetZ)failures.push("checkpoint")
   return {runs,edgeChecks,palmTimes,failures}
 })
 console.log(results)
 assert.deepEqual(results.failures,[])
}finally{await b.close()}
