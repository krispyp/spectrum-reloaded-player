import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {checkpoint} from '../../scripts/emulator/checkpoint.mjs'
import {practiceController} from '../../scripts/emulator/practice.mjs'
import {enhancementScripts,inputMixer} from '../../scripts/emulator/enhancement-runtime.mjs'

const installed=existsSync(new URL('../../public/jsspeccy/jsspeccy-core.wasm',import.meta.url))
for(const model of [48,128]) test(model+'K checkpoint repeats video, stereo and CPU timing',{skip:!installed},()=>{
  const core=enhancementScripts()['enhanced-core.wasm']
  const o=new WebAssembly.Instance(new WebAssembly.Module(core)).exports
  o.setMachineType(model)
  o.setAudioSamplesPerFrame(882)
  const c=new Uint8Array(o.memory.buffer)
  // Cycle the border and beeper continuously. No tape or ROM required.
  c.set([0xf3,0x3c,0xd3,0xfe,0x18,0xfb],+o.MACHINE_MEMORY+5*16384)
  o.setPC(0x4000)
  const h=c.subarray(+o.FRAME_BUFFER,26112)
  const practice=practiceController()
  const p={nextBlockIndex:3}
  const control=runInNewContext('('+checkpoint.toString()+')',{c,o,h,practice,p,replayInput:inputMixer(),self:{replayAddresses:[]}})
  const run=()=>{
    assert.equal(o.runFrame(),0)
    return [o.getPC(),o.getTStates(),h.slice(),...['LEFT','RIGHT'].map(side=>
      new Float32Array(o.memory.buffer,+o['AUDIO_BUFFER_'+side],882).slice())]
  }
  run()
  let save
  control({postMessage:data=>{save=data}},'save')
  assert.ok(save.globals.length>0)
  const expected=Array.from({length:6},run)
  assert.ok(expected[0][2].some(Boolean))
  p.nextBlockIndex=0
  control({postMessage:data=>assert.ok(data)},'load',save)
  assert.equal(p.nextBlockIndex,3)
  assert.deepEqual(Array.from({length:6},run),expected)
})

for(const model of [48,128]) test(model+'K joystick port and independent keyboard holds',{skip:!installed},()=>{
  const o=new WebAssembly.Instance(new WebAssembly.Module(enhancementScripts()['enhanced-core.wasm'])).exports
  o.setMachineType(model)
  const mix=inputMixer(), rows=new Uint8Array(8)
  rows[0]=2
  for(let stick=0;stick<32;stick++){
    mix.gamepad(o,{rows,stick})
    assert.equal(o.readPort(0xab1f),stick)
  }
  mix.key(o,{message:'keyDown',row:0,mask:2})
  mix.gamepad(o,{rows:new Uint8Array(8),stick:0})
  assert.equal(o.readPort(0xfefe)&2,0)
  mix.gamepad(o,{rows,stick:17})
  mix.key(o,{message:'keyUp',row:0,mask:2})
  assert.equal(o.readPort(0xfefe)&2,0)
  mix.clear(o)
  assert.equal(o.readPort(0xfefe)&2,2)
  assert.equal(o.readPort(31),0)
})

test('Scuba aids wait for the release code and restore all original bytes',()=>{
  const practice=practiceController()
  const ram=new Uint8Array(65536)
  const cpu={peek:a=>ram[a],poke:(a,n)=>{ram[a]=n}}
  const release='scuba-dive-durell'
  practice.configure({release,air:true,protection:true,cargo:true})
  practice.frame(cpu)
  assert.ok(!ram.some(Boolean))
  ram[0xda25]=0x3d
  ram[0xd99f]=3
  ram.set([0xed,0x52],0xe37f)
  ram.set([0xcd,0x3a,0xe4],0xe3cd)
  ram.set([0x21,0,0],0xe405)
  const initial=ram.slice()
  practice.frame(cpu)
  assert.deepEqual([...ram.slice(0xe405,0xe408)],[0x2a,0xff,0xde])
  practice.configure({release})
  practice.frame(cpu)
  assert.deepEqual(ram,initial)
})
