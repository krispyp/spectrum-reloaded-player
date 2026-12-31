// Optional artwork tooling. Normal installs use the checked-in PNGs.
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {chromium} from 'playwright-core'
import {drawSky} from './landscape.mjs'
import {cropSheet,sheets} from './sheets.mjs'

const command=process.argv[2]
if(!['--check','--write'].includes(command))throw Error('Use --check or --write')
const root=new URL('../../',import.meta.url)
const outputs=new Map()

// Match the PNG encoder used by the original artwork tools.
const {PNG}=createRequire(import.meta.url)('playwright-core/lib/utilsBundle')
const landscape=new PNG({width:320,height:240})
drawSky(landscape).drawGround()
outputs.set('src/enhancements/buck-rogers/landscape.png',PNG.sync.write(landscape))

const browser=await chromium.launch({chromiumSandbox:true})
try{
  const page=await browser.newPage()
  for(const [group,ids] of sheets){
    const input=await readFile(new URL('./sherlock/'+group+'-retro.png',import.meta.url))
    for(const [id,url] of await cropSheet(page,input,ids)){
      outputs.set('public/art/sherlock/'+id+'.png',Buffer.from(url.split(',')[1],'base64'))
    }
  }
}finally{
  await browser.close()
}

for(const [name,bytes] of outputs){
  const file=new URL(name,root)
  if(command==='--write')await writeFile(file,bytes)
  else if(!bytes.equals(await readFile(file)))throw Error('Artwork differs: '+name)
}
console.log(command==='--write'?'Generated':'Verified',outputs.size,'artwork files')
