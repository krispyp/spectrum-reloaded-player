import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkBuild, checkDistribution, installed } from '../../scripts/emulator/distribution.mjs'
import { enhancementScripts } from '../../scripts/emulator/enhancement-runtime.mjs'

test('reject unreviewed files, altered firmware and missing licences', {skip:!existsSync(installed)}, t => {
  const root = mkdtempSync(join(tmpdir(), 'spectrum-runtime-'))
  t.after(() => rmSync(root, {recursive:true, force:true}))
  cpSync(installed, root, {recursive:true})
  checkDistribution(root)
  for (const name of ['roms/extra.rom','tapeloaders/.DS_Store','jsspeccy-core.wasm.map']) {
    writeFileSync(join(root, name), 'unexpected')
    assert.throws(() => checkDistribution(root), /Unexpected emulator file/)
    rmSync(join(root, name))
  }
  for (const name of ['COPYING','jsspeccy.js.LICENSE.txt']) {
    rmSync(join(root, name))
    assert.throws(() => checkDistribution(root), /Missing emulator files/)
    cpSync(join(installed, name), join(root, name))
  }
  for (const name of ['roms/48.rom','tapeloaders/tape_48.szx']) {
    writeFileSync(join(root, name), Buffer.alloc(16384))
    assert.throws(() => checkDistribution(root), /Incorrect emulator file/)
    cpSync(join(installed, name), join(root, name))
  }
})

test('build keeps notices and rejects game files outside the emulator', {skip:!existsSync(installed)}, t => {
  const root = mkdtempSync(join(tmpdir(), 'spectrum-build-'))
  t.after(() => rmSync(root, {recursive:true, force:true}))
  const runtime = join(root, 'jsspeccy')
  cpSync(installed, runtime, {recursive:true})
  for (const [name, data] of Object.entries(enhancementScripts())) writeFileSync(join(runtime, name), data)
  const notices = join(root, 'notices.txt')
  writeFileSync(notices, 'incomplete')
  assert.throws(() => checkBuild(root), /Missing third-party notice/)
  cpSync(join(installed, '../notices.txt'), notices)
  checkBuild(root)
  for (const name of ['save.szx','game.TAP','pack.zip','game.tzx','game.replay.json']) {
    writeFileSync(join(root, name), '')
    assert.throws(() => checkBuild(root), /Unexpected media/)
    rmSync(join(root, name))
  }
})
