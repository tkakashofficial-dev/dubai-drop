import assert from "node:assert/strict"
import {chromium} from "playwright"
import {handler} from "../api/discover.mjs"

const base=process.env.PLANNER_URL??"http://127.0.0.1:5173"
// Exercise the server adapter without spending credits or using credentials.
const originalFetch=globalThis.fetch
const source="https://www.instagram.com/example/reel/TestSource1/"
let calls=0
try{
  globalThis.fetch=async(url,options)=>{
    if(url===source)return new Response(`<meta property="og:url" content="${source}">`)
    assert.equal(JSON.parse(options.body).filters.caption.includesExactly.values[0],"Dubai Marina")
    calls++
    const post={caption:"Dubai Marina dinner with friends",profileHandle:"example",platformId:"TestSource1",
      thumbnailMediaUrl:"https://social-catalog-static.oriane.xyz/preview.webp"}
    return Response.json({data:{results:[post,{...post,caption:"unrelated"}]}})
  }
  const api=handler("test-only")
  const query=async place=>{
    let result
    await api({url:`/api/discover?place=${place}`,method:"GET"},{
      writeHead(status){result={status}},end(data){result.body=JSON.parse(data)}
    })
    return result
  }
  assert.equal((await query("unknown")).status,400)
  const [a,b]=await Promise.all([query("Dubai%20Marina"),query("Dubai%20Marina")])
  assert.equal(a.body.posts.length,1)
  assert.equal(b.body.posts[0].source,source)
  assert.equal(calls,1)
}finally{globalThis.fetch=originalFetch}

const browser=await chromium.launch({channel:"chrome"})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  await p.addInitScript(()=>Object.defineProperty(navigator,"share",{value:async({text})=>window.shared=text}))
  await p.route("**/api/discover?*",route=>route.fulfill({json:{mode:"library",posts:[]}}))
  await p.goto(base)
  const results=await p.evaluate(async()=>{
    const {parseBrief,schedule}=await import("/src/planner.ts")
    return ["I have AED 200 and a free evening in Dubai","Free beach walk in the morning",
      "Ski Dubai 500 AED 4 hours at 2pm","AED 200 for a museum in the afternoon",
      "I have AED 20 for 30 minutes","Romantic date on Palm Jumeirah, AED 300, sunset",
      "Free activities with friends"].map(query=>{
        const b=parseBrief(query),plan=schedule(b)
        if(plan.total>b.budget||plan.end>b.start+b.minutes)throw Error(`Over limit: ${query}`)
        return [b.budget,plan.stops[0]?.name??null]
      })
  })
  assert.deepEqual(results,[[200,"Dubai Marina"],[0,"Kite Beach"],[500,"Ski Dubai"],[200,"Museum of the Future"],
    [20,null],[300,"Palm Jumeirah"],[0,"Dubai Marina"]])
  const button=name=>p.getByRole("button",{name,exact:true})
  await button("Plan my Dubai").tap()
  await button("Build my plan").tap()
  await p.locator(".legCard").first().waitFor()
  assert.equal(await p.locator(".legCard").count(),2)
  assert.equal(await p.locator(".reason").first().innerText().then(s=>s.includes("reviewed collection")),true)
  await button("Share").tap()
  assert.match(await p.evaluate(()=>window.shared),/google.com\/maps\/dir\/.+walking/)
  await button("Add to trip").first().tap()
  await button("Save plan").tap()
  await button("Saved · View trip").tap()
  await p.reload()
  await button("My Dubai trip").tap()
  await p.locator(".outingList button").first().tap()
  await button("Explore in 3D").first().tap()
  await button("Pause").tap()
  await button("Back to plan").tap()
  await button("New search").tap()
  await p.locator("textarea").fill("Free beach walk")
  await p.route("**/api/discover?*",route=>route.fulfill({json:{mode:"search",posts:[
    {creator:"example",source,caption:"beach walk",thumbnail:"/views/12.webp"}
  ]}}))
  await button("Build my plan").tap()
  await p.getByText(/Oriane search/).first().waitFor()
  assert.equal(await p.locator(".legImage").first().getAttribute("href"),source)
  assert.deepEqual(errors,[])
  console.log("Planner: 7 budget/time queries, server filtering and cache, fallback, simulated search, share, save/reload and optional play passed")
}finally{await browser.close()}
