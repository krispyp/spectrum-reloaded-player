// setup-emulator.ps1 verifies the release ZIP. build-emulator.mjs supplies a
// local archive compiled from source with only the selected firmware inputs.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { baseFiles, checkDistribution, installed, notice } from './distribution.mjs'
import { patch } from './enhancement-runtime.mjs'

const extract = name => execFileSync('tar.exe', ['-xOf', process.argv[2],
  ['COPYING','README.md'].includes(name) ? name : 'jsspeccy/' + name])

function restrictPlayer(source) {
  let ui = patch(source, ',await this.loadRom("roms/pentagon-0.rom",12),await this.loadRom("roms/trdos.rom",13)', '')
  ui = patch(ui, ',5:{default:"tapeloaders/tape_pentagon.szx",usr0:"tapeloaders/tape_pentagon_usr0.szx"}', '')
  ui = patch(ui, 'case 7:n.model=5;break;', '')
  ui = patch(ui, '128!=e&&5!=e&&(e=48),', 'if(e!==48&&e!==128)throw Error("Unsupported Spectrum model");')
  ui = patch(ui, 'loadSnapshot(e){', 'loadSnapshot(e){if(e.model!==48&&e.model!==128)throw Error("Unsupported snapshot model");')
  ui = patch(ui, ',c=i.addItem("Pentagon 128",(()=>{a.setMachine(5),a.focus()}))', '')
  return patch(ui, '48==e?(s.setBullet(),u.unsetBullet(),c.unsetBullet()):128==e?(s.unsetBullet(),u.setBullet(),c.unsetBullet()):(s.unsetBullet(),u.unsetBullet(),c.setBullet())',
    '48==e?(s.setBullet(),u.unsetBullet()):(s.unsetBullet(),u.setBullet())')
}

const files = new Map(baseFiles.map(name => [name, extract(name)]))
files.set('jsspeccy.js', notice + restrictPlayer(files.get('jsspeccy.js').toString()))
let worker = files.get('jsspeccy-worker.js').toString()
for (const model of ['e.data.type','e.model']) {
  const call = 'o.setMachineType(' + model + ')'
  worker = patch(worker, call, 'if(![48,128].includes(' + model + '))throw Error("Unsupported Spectrum model");' + call)
}
files.set('jsspeccy-worker.js', notice + worker)

// The pinned core ends with this exact WASM custom section. Leave executable sections intact.
const core = files.get('jsspeccy-core.wasm')
const map = Buffer.from('\x00\x2a\x10sourceMappingURL\x18./jsspeccy-core.wasm.map')
if (!core.subarray(-map.length).equals(map)) throw Error('Unexpected WebAssembly map section')
files.set('jsspeccy-core.wasm', core.subarray(0,-map.length))

// Migrate the old full extraction only for files identical to the verified ZIP.
for (const name of ['roms/pentagon-0.rom','roms/trdos.rom','tapeloaders/tape_pentagon.szx',
  'tapeloaders/tape_pentagon_usr0.szx','.DS_Store','tapeloaders/.DS_Store','jsspeccy-core.wasm.map','README.md']) {
  const path = join(installed, name)
  if (existsSync(path) && readFileSync(path).equals(extract(name))) unlinkSync(path)
}
for (const [name, data] of files) {
  const path = join(installed, name)
  mkdirSync(dirname(path), {recursive:true})
  writeFileSync(path, data)
}
checkDistribution(installed)
