import { readFileSync } from 'node:fs'
import { checkBuild, checkDistribution, installed } from './distribution.mjs'
import { practiceController } from './practice.mjs'
import { checkpointCore, checkpoint, control } from './checkpoint.mjs'

// Generate a separate GPLv3 JSSpeccy 3.2 runtime for registered packages.
// Both versions start from the same 48K/128K installation.
export function patch(source, before, after) {
  if (source.split(before).length !== 2) throw Error('Unexpected JSSpeccy build. Run scripts/setup-emulator.ps1 for 3.2')
  return source.replace(before, after)
}

// Keep independent sources so releasing one never cancels a shared held key.
export function inputMixer() {
  const keyboard = new Uint8Array(8)
  let pad = new Uint8Array(8)
  function update(core,row,before) {
    const after = keyboard[row] | pad[row]
    if (before & ~after) core.keyUp(row,before & ~after)
    if (after & ~before) core.keyDown(row,after & ~before)
  }
  return {
    key(core,{message,row,mask}) {
      const before = keyboard[row] | pad[row]
      if (message === 'keyDown') keyboard[row] |= mask
      else keyboard[row] &= ~mask
      update(core,row,before)
    },
    gamepad(core,{rows,stick}) {
      core.kempston.value = stick
      const old = pad
      pad = rows
      for (let i=0; i<8; i++) update(core,i,keyboard[i] | old[i])
    },
    clear(core) {
      keyboard.fill(0)
      pad.fill(0)
      core.kempston.value = 0
      for (let i=0; i<8; i++) core.keyUp(i,31)
    }
  }
}

export function enhancementScripts() {
  const read = name => readFileSync(new URL('../../public/jsspeccy/' + name, import.meta.url), 'utf8')
  const notice = '/* Spectrum Reloaded, 16–26 December 2026: frame and audio hooks, input, practice, checkpoints and 48K compatibility. */\n'
  let worker = read('jsspeccy-worker.js')
  worker = 'const replayInput = (' + inputMixer.toString() + ')();\n' + worker
  worker = patch(worker,'case"keyDown":o.keyDown(e.data.row,e.data.mask);break;case"keyUp":o.keyUp(e.data.row,e.data.mask);break;',
    'case"keyDown":case"keyUp":replayInput.key(o,e.data);break;case"gamepad":replayInput.gamepad(o,e.data);break;')
  worker = patch(worker, 'jsspeccy-core.wasm', 'enhanced-core.wasm')
  worker = patch(worker, 'case"runFrame":', 'case"checkpoint":('+checkpoint.toString()+')(e.ports[0],e.data.action,e.data.state);break;case"runFrame":')
  worker = 'const practice = (' + practiceController.toString() + ')();\n' + worker
  worker = patch(worker, 'case"runFrame":', 'case"practice":practice.configure(e.data.options);break;case"runFrame":')
  worker = patch(worker, 'let U=o.runFrame()', 'practice.frame(o);let U=o.runFrame()')
  // Configure each worker once. Keep the package's order, including repeated
  // or non-contiguous addresses. Both audio paths carry the same sample.
  worker = patch(worker, 'case"loadCore":', 'case"loadCore":self.replayAddresses=e.data.addresses||[];')
  worker = patch(worker, 'if(n.set(h),y)', 'const sample=self.replayAddresses.map(address=>o.peek(address));if(n.set(h),y)')
  const message = 'message:"frameCompleted",frameBuffer:s'
  if (worker.split(message).length !== 3) throw Error('Unexpected JSSpeccy frame messages')
  worker = worker.replaceAll(message, message + ',sample')
  // The CPU location belongs to the completed audio buffer, even when
  // the display drops its frame. JSSpeccy's register slot 9 is IY.
  worker = patch(worker, 'audioBufferLeft:a,audioBufferRight:m',
    'audioBufferLeft:a,audioBufferRight:m,audioPosition:{pc:o.getPC(),iy:u[9]}')

  let ui = read('jsspeccy.js')
  // The Z80R flags are at byte 34. JSSpeccy 3.2 reads byte 37, the
  // next block's ID in tape_48.szx. Keep both standard loaders unchanged.
  ui = patch(ui,'this.autoLoadTapes=t.autoLoadTapes','this.compatibility48=t.compatibility48,this.autoLoadTapes=t.autoLoadTapes')
  ui = patch(ui,'t.endsWith(".szx")?e=>{const t=function(e){',
    't.endsWith(".szx")?e=>{const compatibility48=this.compatibility48;const t=function(e){')
  ui = patch(ui,'n.halted=!!(2&t.getUint8(s+37))',
    'n.halted=!!(2&t.getUint8(s+(compatibility48&&n.model===48?34:37)))')
  ui = patch(ui,'loadSnapshotFromStruct:e=>','gamepad:(rows,stick)=>a.worker.postMessage({message:"gamepad",rows,stick}),loadSnapshotFromStruct:e=>')
  // Retain only submitted Spectrum frames and mapped Spectrum keys for a short issue report.
  ui = patch(ui,'this.renderer.showFrame(this.frameBuffers[this.bufferBeingShown])',
    'this.record?.(this.frameBuffers[this.bufferBeingShown]),this.renderer.showFrame(this.frameBuffers[this.bufferBeingShown])')
  ui = patch(ui,'this.displayHandler=new a(this.canvas)',`this.displayHandler=new a(this.canvas),
    this.recent=[],this.inputs=[],
    this.displayHandler.record=buffer=>{
      this.recent.push([performance.now(),new Uint8Array(buffer.slice(0))]);
      if(this.recent.length>100)this.recent.shift()
    },this.worker.recordKey=(down,row,mask)=>{
      this.inputs.push([performance.now(),down,row,mask]);
      if(this.inputs.length>128)this.inputs.shift()
    }`)
  ui = patch(ui,'sendKeyMessage(e,t){','sendKeyMessage(e,t){this.worker.recordKey(t,e.row,e.mask);')
  ui = patch(ui,'loadSnapshotFromStruct:e=>','history:()=>({frames:a.recent,keys:a.inputs.filter(k=>k[0]>=a.recent[0]?.[0])}),loadSnapshotFromStruct:e=>')
  ui = patch(ui,'loadSnapshotFromStruct:e=>','control:(action,state)=>('+control.toString()+')(a,r,action,state),loadSnapshotFromStruct:e=>')
  ui = patch(ui,'e>this.nextFrameTime?', '!this.frozen&&e>this.nextFrameTime?')
  ui = patch(ui,'e>this.nextFrameTime&&', '!this.frozen&&e>this.nextFrameTime&&')
  ui = patch(ui,'loadSnapshotFromStruct:e=>','setPractice:options=>a.worker.postMessage({message:"practice",options}),loadSnapshotFromStruct:e=>')
  ui = patch(ui, 'window.JSSpeccy=', 'window.ReplayEnhanced=')
  ui = patch(ui, '"jsspeccy-worker.js"', '"enhanced-worker.js"')
  ui = patch(ui, 'new Xr(n,{machine:', 'new Xr(n,{compatibility48:r.compatibility48,addresses:r.addresses,onSample:r.onSample,onAudio:r.onAudio,machine:')
  ui = patch(ui, 'message:"loadCore",baseUrl:Gr', 'message:"loadCore",baseUrl:Gr,addresses:t.addresses')
  ui = patch(ui, 'case"frameCompleted":', `case"frameCompleted":
    this.showSample=()=>t.onSample(e.data.sample);
    if(t.onAudio && e.data.audioBufferLeft) t.onAudio(e.data.sample,new Float32Array(e.data.audioBufferLeft),new Float32Array(e.data.audioBufferRight),e.data.audioPosition);
  `)
  // JSSpeccy can skip pending frames. Present only the sample whose buffer
  // actually reached the original canvas on this animation frame.
  ui = patch(ui, 'this.displayHandler.show()', '(this.displayHandler.show(),this.showSample())')
  const core = checkpointCore(readFileSync(new URL('../../public/jsspeccy/jsspeccy-core.wasm',import.meta.url)))
  return { 'enhanced.js': notice + ui, 'enhanced-worker.js': notice + worker, 'enhanced-core.wasm':core }
}

export function enhancementRuntime() {
  return {
    name: 'spectrum-enhancements',
    buildStart() {
      checkDistribution(installed)
    },
    writeBundle(options) {
      checkBuild(options.dir)
    },
    configureServer(server) {
      server.middlewares.use('/jsspeccy', (req, res, next) => {
        if (!/^\/enhanced((-worker)?\.js|-core\.wasm)$/.test(req.url)) return next()
        res.setHeader('Content-Type', req.url.endsWith('.wasm')?'application/wasm':'text/javascript')
        res.end(enhancementScripts()[req.url.slice(1)])
      })
    },
    generateBundle() {
      for (const [name, source] of Object.entries(enhancementScripts())) {
        this.emitFile({ type: 'asset', fileName: 'jsspeccy/' + name, source })
      }
    },
  }
}
