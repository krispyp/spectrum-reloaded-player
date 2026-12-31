import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const installed = fileURLToPath(new URL('../../public/jsspeccy/', import.meta.url))
export const notice = '/* JSSpeccy 3.2 by Matt Westcott. GPLv3, see COPYING. Modified for Spectrum Reloaded 2026-12-26: 48K/128K only, debug map removed. */\n'
const fingerprints = {
  'tapeloaders/tape_48.szx': '204eefca0e5fc8bd95001ac74235a9ab239e77cf6bc3ac6a9bff0d3e45006c09',
  'tapeloaders/tape_128.szx': '16383eb704ad6583ba2f103586ac7004794b1113d7656fd09fa493747283dd5e',
  'tapeloaders/tape_128_usr0.szx': '1593619d6d4b302f3df50e8b66fbf19905c11717a426b6f041ee1ab51d016bd7',
  'roms/48.rom': 'd55daa439b673b0e3f5897f99ac37ecb45f974d1862b4dadb85dec34af99cb42',
  'roms/128-0.rom': '3ba308f23b9471d13d9ba30c23030059a9ce5d4b317b85b86274b132651d1425',
  'roms/128-1.rom': '8d93c3342321e9d1e51d60afcd7d15f6a7afd978c231b43435a7c0757c60b9a3',
  'COPYING': '8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903',
  'jsspeccy.js.LICENSE.txt': 'd8e3ca5666807c9425ddb472e54b0d2013e0b284fb50828ecd8e28115582c50a'
}
export const baseFiles = [
  ...Object.keys(fingerprints), 'jsspeccy.js', 'jsspeccy-worker.js', 'jsspeccy-core.wasm',
]

export function checkBuild(output) {
  checkDistribution(join(output, 'jsspeccy'), true)
  for (const file of readdirSync(output, {recursive:true})) {
    const name = file.replaceAll('\\','/')
    if (name.startsWith('jsspeccy/')) continue
    if (/\.(rom|szx|tap|tzx|pzx|sna|z80|rzx|dsk|trd|zip|replay\.json|ds_store)$/i.test(name) ||
        /(^|\/)(__MACOSX|workshop|test-results|original|\.git)(\/|$)/i.test(name))
      throw Error('Unexpected media, private files or metadata in build: ' + name)
  }
  const notices = readFileSync(join(output, 'notices.txt'), 'utf8')
  for (const credit of ['Matt Westcott', 'GNU GPL version 3', 'Amstrad', 'react-dom', 'scheduler',
    '@zip.js/zip.js', 'zlib-streams-ts', 'events 3.3.0', 'file-dialog', 'JSZip', 'pako', 'AssemblyScript', 'webpack', 'Vite']) {
    if (!notices.includes(credit)) throw Error('Missing third-party notice: ' + credit)
  }
}

export function checkDistribution(root, built = false) {
  const expected = new Set(baseFiles)
  if (built) for (const name of ['enhanced.js','enhanced-worker.js','enhanced-core.wasm']) expected.add(name)
  for (const entry of readdirSync(root, { recursive:true, withFileTypes:true })) {
    if (entry.isDirectory()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(root, path).replaceAll('\\','/')
    if (!entry.isFile() || !expected.delete(name)) throw Error('Unexpected emulator file: ' + name)
    const data = readFileSync(path)
    if (fingerprints[name] && createHash('sha256').update(data).digest('hex') !== fingerprints[name])
      throw Error('Incorrect emulator file: ' + name)
    if (name.endsWith('.js') && (!data.includes(notice) || /pentagon|trdos/i.test(data.toString())))
      throw Error('Unfiltered JSSpeccy script. Run scripts/setup-emulator.ps1')
    if (name.endsWith('.wasm') && (!WebAssembly.validate(data) || data.includes('sourceMappingURL')))
      throw Error('Unexpected emulator core: ' + name)
  }
  if (expected.size) throw Error('Missing emulator files: ' + [...expected].join(', '))
}
