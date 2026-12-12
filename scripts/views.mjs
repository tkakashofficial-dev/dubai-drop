import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'

// Render selection thumbnails with the same camera and meshes as the game.
await mkdir('public/views',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:900,height:530}})
 page.on("pageerror",e=>console.error(e))
 await page.route('**/views/*.webp',route=>route.abort())
 await page.goto('http://127.0.0.1:5173')
 await page.getByText('Start flight').click()
 await page.getByText('All venues').click()
 const count=await page.locator('[data-venue]').count()
 await page.locator('[data-venue="0"]').click()
 await page.addStyleTag({content:'#root>*:not(canvas){visibility:hidden!important}'})
 for(let i=0;i<count;i++){
   if(i)await page.getByLabel('Next view').evaluate(e=>e.click())
   await page.waitForTimeout(i?650:1400)
   const data=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
     const c=document.createElement('canvas');c.width=480;c.height=336
     c.getContext('2d').drawImage(document.querySelector('canvas'),148,0,752,530,0,0,480,336)
     resolve(c.toDataURL('image/webp',.89).split(',')[1])
   })))
   await writeFile(`public/views/${i}.webp`,Buffer.from(data,'base64'))
   console.log(i,await page.locator('main h2').textContent(),data.length)
 }
}finally{await browser.close()}
