import { chromium } from "playwright";
import assert from "node:assert/strict";
import clips from "../src/clips.json" with { type: "json" };

const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      hasTouch: phone,
      isMobile: phone,
    });
    p.setDefaultTimeout(70000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const name = phone ? "phone" : "desktop";
    const snap = (label) => p.screenshot({ path: `${name}-${label}.test.png` });
    await p.route("**/src/main.tsx*",async route=>{
      const response=await route.fetch()
      await route.fulfill({response,body:(await response.text())+"\nwindow.currentRun=run;"})
    })
    await p.goto("http://127.0.0.1:5173");
    await p.locator("main").waitFor();
    await p.waitForTimeout(1500);
    await snap("home");
    await p.getByText("How to play").click();
    await p.locator("section .primary").click();
    await p.waitForTimeout(700);await snap('palm')
    if(!phone){
      await p.locator('main h2').filter({hasText:'Atlantis The Palm'}).waitFor({timeout:15000})
      assert.equal(await p.evaluate(()=>window.currentRun.time),0)
      await p.keyboard.press("Space")
      await p.waitForFunction(()=>window.currentRun.phase==="Glide")
      assert.equal(await p.evaluate(()=>window.currentRun.view),7)
      await p.keyboard.press("Escape")
    }
    await p.getByText("All venues").click()
    await p.locator('.tile').first().waitFor()
    assert.equal(await p.locator('.tile').count(),17)
    await p.locator('.tile img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
    await snap('venues')
    await p.locator('[data-venue="0"]').click()
    assert.equal(await p.locator('.pickupGrid').count(),0)
    assert.equal(await p.locator('a').count(),0)
    await p.waitForTimeout(700)
    await snap("aircraft");
    if(phone)await p.locator('main .primary').tap()
    else await p.keyboard.press('Space')
    await p.waitForFunction(()=>window.currentRun.phase==="Glide")
    await p.evaluate(() => {
      window.framesSeen = 0;
      window.begin = performance.now();
      function frame() {
        window.framesSeen++;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    let point;
    if (phone) {
      const b = await p.locator(".stick").boundingBox();
      point = { x: b.x + b.width/2, y: b.y+b.height/2-45, id: 1 };
      await touch("touchStart", [point]);
    } else {
      await p.keyboard.press("Escape");
      await p.getByText("Resume").click();
      for(const [key,check] of [['ArrowDown','p.z < -13'],['ArrowRight','p.x > 2'],['ArrowLeft','p.x < 0.6']]){
        await p.keyboard.down(key)
        await p.waitForFunction(`window.currentRun.${check}`)
        await p.keyboard.up(key)
      }
      await p.keyboard.down("ArrowUp");
    }
    await p.waitForFunction(()=>window.currentRun.next===1)
    await p.locator(".routeMap").waitFor()
    await snap("glide")
    if(phone){
      await touch("touchMove",[{...point,x:point.x-40}])
      await p.waitForFunction(()=>window.currentRun.p.x< -6)
      await touch("touchMove",[point])
    }else{
      await p.keyboard.down("ArrowLeft")
      await p.waitForFunction(()=>window.currentRun.p.x< -5.5)
      await p.keyboard.up("ArrowLeft")
    }
    await p.waitForFunction(()=>window.currentRun.next===2)
    if(phone){
      await touch("touchMove",[{...point,x:point.x+40}])
      await p.waitForFunction(()=>window.currentRun.p.x>5)
      await touch("touchMove",[point])
    }else{
      await p.keyboard.down("ArrowRight")
      await p.waitForFunction(()=>window.currentRun.p.x>5)
      await p.keyboard.up("ArrowRight")
    }
    await p.locator('.pickupGrid').waitFor()
    if(phone)await touch('touchEnd',[])
    else await p.keyboard.up('ArrowUp')
    const landed=await p.evaluate(()=>window.currentRun.time)
    await p.waitForTimeout(800)
    await snap('pickup')
    assert.equal(await p.evaluate(()=>window.currentRun.time),landed)
    if(phone)await p.getByRole("button",{name:"On foot",exact:true}).tap()
    else await p.keyboard.press('1')
    await p.waitForFunction(()=>window.currentRun.mode==='play'&&window.currentRun.phase==="Road")
    if(phone)await touch("touchStart",[point])
    else await p.keyboard.down("ArrowUp")
    await snap("road")
    if(phone){
      const jump = await p.locator(".jump").boundingBox();
      await touch("touchStart", [point,{x:jump.x+40,y:jump.y+40,id:2}])
      await p.waitForFunction(()=>window.currentRun.p.y>1.3)
      await touch("touchEnd",[])
      await touch("touchStart",[point])
    }
    if(!phone)await p.keyboard.down("Shift")
    // Keep the joystick held through the finish. Steer through both
    // ground gates and react to the five sliding rails at frame rate.
    await p.evaluate(()=>{
      const r=window.currentRun
      function steer(){
        if(r.mode!=="play")return
        const rail=r.venue.hurdles.find(z=>r.p.z-z> -r.depth-.2&&r.p.z-z<38)
        const target=r.driving&&rail!==undefined?7.25:r.gates[r.next]?.x??0
        r.stick.x=Math.max(-1,Math.min(1,(target-r.p.x)*.58))
        if(!r.driving&&rail!==undefined&&r.p.z-rail<2.95)r.jump()
        requestAnimationFrame(steer)
      }
      steer()
    })
    await p.waitForFunction(()=>window.currentRun.p.z< -315||window.currentRun.mode!=="play")
    await snap("long-road")
    await p.waitForFunction(()=>window.currentRun.mode!=="play",null,{timeout:90000})
    assert.equal(await p.evaluate(()=>window.currentRun.mode),"done")
    assert.equal(await p.locator('.prize').getAttribute("href"),clips[1].source)
    await p.locator(".prize img").evaluate(img=>img.decode())
    await p.waitForTimeout(500);await snap("win")
    if (phone) await touch("touchEnd", []);
    else {await p.keyboard.up("ArrowUp");await p.keyboard.up("Shift")}
    await p.waitForTimeout(400)
    assert.equal(await p.evaluate(()=>window.currentRun.mode),"done","Release must not tap through the results screen")
    console.log(
      name,
      await p.locator("section .summary").innerText(),
      await p.evaluate(() =>
        Math.round(
          (window.framesSeen * 1000) / (performance.now() - window.begin),
        ),
      ),
      "fps",
    );
    await p.getByText("Replay").click();
    await p.waitForFunction(()=>window.currentRun.phase==="Glide")
    assert.equal(await p.evaluate(()=>window.currentRun.collected.size),0)
    await p.reload()
    await p.locator('.collection').click()
    await p.locator('a.tile').waitFor()
    assert.equal(await p.locator("a.tile").count(),1)
    assert.equal(await p.locator("a.tile").getAttribute('href'),clips[1].source)
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  console.log("browser errors", errors);
  await browser.close();
}
