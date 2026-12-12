import activities from "../src/activities.json" with {type:"json"}

// One bounded cache entry per venue, including in-flight requests. Only
// curated place names, never a user's prompt or budget, go to Oriane.
const cache=new Map()
async function search(query,key){
  const response=await fetch("https://connect.oriane.xyz/rest/contents/search?limit=8",{
    method:"POST",signal:AbortSignal.timeout(4000),
    headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
    body:JSON.stringify({operator:"and",filters:{
      platform:{includes:["instagram"]},format:{includes:["video"]},
      caption:{includesExactly:{values:[query]}}
    }})
  })
  if(!response.ok)throw Error("Search unavailable")
  const results=(await response.json()).data.results
  const candidates=results.filter(post=>
    post.caption?.toLowerCase().includes(query.toLowerCase())&&
    !/for sale|for rent|off.plan|real estate|hiring|investment opportunity/i.test(post.caption)&&
    /^[\w-]{5,32}$/.test(post.platformId??"")&&/^[\w.]{1,30}$/.test(post.profileHandle??"")&&
    /^https:\/\/social-catalog-static\.oriane\.xyz\//.test(post.thumbnailMediaUrl)
  ).slice(0,2)
  // The search response has a platform ID, not a canonical source URL.
  // Only expose matches confirmed by Instagram's public post metadata.
  const posts=await Promise.all(candidates.map(async post=>{
    const source=`https://www.instagram.com/${post.profileHandle}/reel/${post.platformId}/`
    try{
      const page=await fetch(source,{signal:AbortSignal.timeout(2200)})
      if(!page.ok||!(await page.text()).includes(`property="og:url" content="${source}"`))return null
      return {source,creator:post.profileHandle,thumbnail:post.thumbnailMediaUrl,
        caption:post.caption.replace(/\s+/g," ").slice(0,240)}
    }catch{return null}
  }))
  return posts.filter(Boolean)
}

export function handler(key){
  return async(req,res)=>{
    const query=new URL(req.url,"http://localhost").searchParams.get("place")
    const finish=(status,payload)=>{
      res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"})
      res.end(JSON.stringify(payload))
    }
    if(req.method!=="GET"||!activities.some(a=>a.query===query))return finish(400,{posts:[]})
    if(!key)return finish(200,{posts:[],mode:"library"})
    let item=cache.get(query)
    if(!item||item.expires<Date.now()){
      item={expires:Date.now()+900000,promise:search(query,key)}
      cache.set(query,item)
    }
    try{
      const posts=await item.promise
      finish(200,{posts,mode:"search"})
    }catch{
      item.expires=Math.min(item.expires,Date.now()+60000)
      finish(503,{posts:[]})
    }
  }
}
export default handler(process.env.ORIANE_API_KEY)
