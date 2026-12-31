import { readFileSync } from "node:fs"
import type { PluginOption } from "vite"
import { enhancementRuntime } from "./scripts/emulator/enhancement-runtime.mjs"
import { baseFiles } from "./scripts/emulator/distribution.mjs"
import { pictures } from "./src/enhancements/sherlock/bands"

// Both builds serve only these player assets plus the three generated emulator files.
const assets = [
  "notices.txt", "enhancements.svg",
  ...baseFiles.map(name => "jsspeccy/" + name),
  ...Object.keys(pictures).flatMap(id => ["png","webp"].map(ext => `art/sherlock/${id}.${ext}`))
]

export function playerRuntime(): PluginOption[] {
  return [enhancementRuntime(), {
    name: "player-assets",
    // The icon has a fixed public URL in both CSS and JSX.
    config: () => ({ build: { rollupOptions: { external: ["/enhancements.svg"] } } }),
    configureServer(server) {
      // The development server serves the same fixed list as the build.
      server.middlewares.use((req,res,next)=>{
        const name=req.url?.split("?")[0].slice(1)
        if(!name || !assets.includes(name))return next()
        const type:Record<string,string>={js:"text/javascript",wasm:"application/wasm",
          png:"image/png",webp:"image/webp",svg:"image/svg+xml",txt:"text/plain",COPYING:"text/plain"}
        res.setHeader("Content-Type",type[name.split(/[./]/).pop()!]??"application/octet-stream")
        res.end(readFileSync(new URL("./public/"+name,import.meta.url)))
      })
    },
    generateBundle() {
      for (const fileName of assets) {
        const source = readFileSync(new URL("./public/" + fileName, import.meta.url))
        this.emitFile({ type: "asset", fileName, source })
      }
    }
  }]
}
