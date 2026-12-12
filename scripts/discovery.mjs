import assert from "node:assert/strict"
import {chromium} from "playwright"

const browser=await chromium.launch({channel:"chrome"})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on("pageerror",e=>errors.push(e.message))
  await page.route("**/src/main.tsx*",async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:(await response.text())+"\nwindow.r=run;"})
  })
  await page.goto("http://127.0.0.1:5173")
  const button=name=>page.getByRole("button",{name,exact:true})
  const snap=async name=>{
    await page.waitForTimeout(550)
    await page.screenshot({path:`discovery-${name}.test.png`})
  }
  await button("Mystery drop").click()
  await page.locator(".still img").evaluate(img=>img.decode())
  await button("Board the plane").click()
  await button("Drop here").click()
  await page.getByRole("alert").waitFor()
  assert.deepEqual(await page.evaluate(()=>[r.time,r.unlocked]),[0,0])
  await button("Try again").click()
  await page.keyboard.press("Space")
  assert.deepEqual(await page.evaluate(()=>[r.phase,r.venue.name]),["Glide","Palm Jumeirah"])

  // Steer in real time through the same virtual joystick as the touch UI.
  await page.evaluate(()=>{
    function steer(){
      if(r.mode==="play"){
        if(r.hint?.code==="Dc_JqqHhLwN")window.prizeLocked=r.hint.locked
        const rail=r.venue.hurdles.find(z=>r.p.z-z> -r.depth-.2&&r.p.z-z<38)
        const target=r.driving&&rail!==undefined?7.25:r.gates[r.next]?.x??0
        r.stick.x=Math.max(-1,Math.min(1,(target-r.p.x)*.58))
        r.stick.z=-1
      }
      if(r.mode==="play"||r.mode==="transport")requestAnimationFrame(steer)
    }
    steer()
  })
  await button("Car").click()
  await page.waitForFunction(()=>r.mode==="failed"||r.mode==="done",null,{timeout:60000})
  assert.equal(await page.evaluate(()=>r.mode),"done")
  assert.equal(await page.evaluate(()=>window.prizeLocked),true)
  assert.match(await page.locator(".prize").getAttribute("href"),/Dc_JqqHhLwN/)
  await snap("win")
  await button("Add to My Trip").click()
  await button("Saved · View my trip").click()
  await snap("trip")
  await page.setViewportSize({width:390,height:844})
  await button("Close itinerary").click()
  await snap("mobile-win")
  await page.reload()
  await button("My Dubai trip").click()
  assert.equal(await page.locator(".stop h3").innerText(),"PALM JUMEIRAH")
  await snap("mobile-trip")
  await button("Remove Palm Jumeirah").click()
  await page.reload()
  await button("My Dubai trip").click()
  await page.getByText("From your discoveries").waitFor()
  assert.equal(await page.locator(".stop").count(),0)
  await button("Palm Jumeirah").click()
  assert.equal(await page.locator(".stop").count(),1)
  assert.deepEqual(errors,[])
  console.log("Palm mystery: wrong drop, race, alternate reward, itinerary save/reload/remove/restore passed")
}finally{await browser.close()}
