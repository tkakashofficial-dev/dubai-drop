import {defineConfig,loadEnv} from "vite"
import {handler} from "./api/discover.mjs"

export default defineConfig(({mode})=>{
  const api=handler(loadEnv(mode,process.cwd(),"ORIANE_").ORIANE_API_KEY)
  function mount(server){
    server.middlewares.use("/api/discover",api)
  }
  return {plugins:[{name:"oriane-discovery",configureServer:mount,configurePreviewServer:mount}]}
})
