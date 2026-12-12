import assert from "node:assert/strict"
import {chromium} from "playwright"

const browser=await chromium.launch({channel:"chrome"})
try{
  const p=await browser.newPage({hasTouch:true,isMobile:true})
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.route("**/src/main.tsx*",async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:(await response.text())+"\nwindow.r=run;"})
  })
  await p.goto(process.env.PLANNER_URL??"http://127.0.0.1:5173")
  await p.locator("main").waitFor()
  const sizes=[[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1366,768],[1280,600],[2560,1080]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    for(const mode of ["home","venues","planner","mystery","select","play","transport","road","done"]){
      await p.evaluate(async mode=>{
        const {missions}=await import("/src/missions.ts")
        r.reset(mode==="venues"?14:6)
        if(mode==="mystery")r.brief(missions[0])
        if(mode==="play")r.jump()
        if(mode==="road"){
          r.phase="Promenade";r.ride="On foot";r.next=5;r.p.set(0,1,-596)
          mode="play"
        }
        if(mode==="done"){r.phase="Promenade";r.p.set(0,1,r.finishZ)}
        r.mode=mode
      },mode)
      const selector={home:"main:not(.tour)",venues:"main.tour",planner:".askGrid",mystery:".dossier",select:".tiles",play:".routeMap",transport:".pickup",road:".routeMap a",done:".discovered"}[mode]
      await p.locator(selector).waitFor()
      await p.evaluate(()=>document.getAnimations().forEach(a=>{if(a.effect.getTiming().iterations!==Infinity)a.finish()}))
      const issues=await p.evaluate(mode=>{
        const list=[]
        const box=s=>document.querySelector(s)?.getBoundingClientRect()
        for(const el of document.querySelectorAll("main,article,header,footer,section,.finishDetails,.pickup,.routeMap,aside,.homeActions,.locationHint,.steer")){
          const b=el.getBoundingClientRect()
          // Mobile results scroll vertically; the skewed wordmark may
          // overhang main but must stay inside the viewport.
          const overhang=el.tagName==="MAIN"?b.left+el.scrollWidth>innerWidth:el.scrollWidth>el.clientWidth+2
          if(b.left< -1||b.right>innerWidth+1||b.top< -1||b.bottom>innerHeight+1&&!el.matches(".finishDetails")||overhang)
            list.push(`${el.className||el.tagName} overflow ${Math.round(b.left)},${Math.round(b.top)} ${el.scrollWidth}/${el.clientWidth}`)
        }
        const pairs=[[".homeLinks","footer"],["main .primary","footer"],[".routeMap","aside"],[".routeMap",".steer"],[".routeMap",".locationHint"],[".stick",".locationHint"],["aside",".locationHint"],["aside",".steer"],[".locationHint",".steer"]]
        for(const [a,b] of pairs){
          const x=box(a),y=box(b)
          if(x&&y&&x.left<y.right&&y.left<x.right&&x.bottom>y.top&&y.bottom>x.top)list.push(`${a} overlaps ${b}`)
        }
        if(mode==="done"&&(box(".discovered").height!==innerHeight||box(".discovered").width!==innerWidth))list.push("results not full screen")
        if(mode==="play"&&box(".routeMap").left<innerWidth/2)list.push("map not on right")
        if(document.querySelector('a[target="_blank"]'))list.push("external popup")
        return list
      },mode)
      if(issues.length)errors.push({width,mode,issues})
      if([320,844,1366].includes(width)&&["home","play","done"].includes(mode))await p.screenshot({path:`responsive-${width}-${mode}.test.png`})
    }
  }
  await p.route("https://www.instagram.com/**",route=>route.fulfill({contentType:"text/html",body:"<p>Instagram navigation</p>"}))
  await p.locator(".prize").click()
  await p.locator(".cinema iframe").waitFor()
  const bounds=await p.locator(".cinema").boundingBox()
  assert.deepEqual(bounds,{x:0,y:0,width:2560,height:1080})
  await p.getByRole("button",{name:"Results"}).click()
  await p.locator(".prize").click()
  await p.getByText("Open on Instagram").click()
  await p.waitForURL("https://www.instagram.com/**")
  assert.equal(p.context().pages().length,1)
  console.log(`${sizes.length} viewport sizes x 9 screens; full-screen viewer and same-tab navigation`,JSON.stringify(errors))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
