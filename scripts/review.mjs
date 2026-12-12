import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const all=JSON.parse(await readFile('candidates.json','utf8'))
const start=Number(process.argv[2]||0)
const clips=all.slice(start,start+80)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1040,height:160}})
 await p.evaluate(({clips,start})=>{
   document.body.style="margin:0;display:grid;grid-template-columns:repeat(8,1fr);background:#10162b;color:white;font:13px sans-serif"
   for(const [index,c] of clips.entries()){
     const card=document.createElement('div')
     card.textContent=`${start+index} ${c.platform.slice(0,2)} ${c.creator?.slice(0,10)}`
     const img=new Image(126,141)
     img.src=c.thumbnail
     img.style='display:block;object-fit:contain'
     card.append(img)
     document.body.append(card)
   }
 },{clips,start})
 await p.evaluate(()=>Promise.allSettled([...document.images].map(i=>i.decode())))
 await p.screenshot({path:'review.test.png',fullPage:true})
}finally{await browser.close()}
