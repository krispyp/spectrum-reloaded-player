// JSSpeccy 3.2 stores CPU, paging and sound state in private WASM globals.
// Export these in the generated copy. The separate joystick input is transient.
export function checkpointCore(bytes) {
  let pos = 8
  function read() {
    let n = 0, shift = 0
    do {
      n |= (bytes[pos] & 127) << shift
      shift += 7
    } while (bytes[pos++] & 128)
    return n
  }
  const encode = n => n < 128 ? [n] : [128 | (n & 127), ...encode(n >>> 7)]
  const extra = []
  let count = 0, globalsStart, globalsEnd, globals, body
  while (pos < bytes.length) {
    const start = pos, section = read(), size = read(), end = pos + size
    if (section === 2) throw Error('Unexpected WASM imports')
    if (section === 6) {
      globalsStart = start
      globalsEnd = end
      globals = read()
      body = pos
      if (globals >= 127) throw Error('Unexpected JSSpeccy global count')
      for (let i = 0; i < globals; i++) {
        pos++ // value type
        if (bytes[pos++]) {
          const name = Buffer.from('replay' + i)
          extra.push(name.length, ...name, 3, ...encode(i))
          count++
        }
        const opcode = bytes[pos++]
        if (opcode === 65 || opcode === 66) read()
        else if (opcode === 67) pos += 4
        else if (opcode === 68) pos += 8
        else throw Error('Unexpected WASM initializer')
        if (bytes[pos++] !== 11) throw Error('Unexpected WASM global')
      }
    }
    if (section === 7 && count) {
      const stick = Buffer.from('kempston')
      extra.push(stick.length, ...stick, 3, globals)
      const length = encode(read() + count + 1)
      const header = [7, ...encode(length.length + end - pos + extra.length), ...length]
      // JSSpeccy 3.2 readPort: replace the Kempston branch's i32.const 0
      // with global.get of the same size. Leave the floating bus branch intact.
      const code = Buffer.from(bytes.subarray(end))
      const branch = Buffer.from('41e00171047f4101232f22024180014620024130461b047f101f23250541ff010b054100','hex')
      const offset = code.indexOf(branch)
      if (offset < 0 || offset !== code.lastIndexOf(branch)) throw Error('Unexpected Kempston implementation')
      code.set([0x23,globals],offset + branch.length - 2)
      const old = bytes.subarray(body,globalsEnd)
      return Buffer.concat([bytes.subarray(0,globalsStart),Buffer.from([6,...encode(old.length+6),globals+1]),
        old,Buffer.from([0x7f,1,0x41,0,0x0b]),bytes.subarray(globalsEnd,start),
        Buffer.from(header),bytes.subarray(pos,end),Buffer.from(extra),code])
    }
    pos = end
  }
  throw Error('Missing WASM globals')
}

// Inserted in the worker. Messages are ordered after any pending frame.
export function checkpoint(port, action, state) {
  try {
    const globals = Object.keys(o).filter(key => /^replay\d+$/.test(key))
    if (action === 'save') {
      port.postMessage({
        memory:c.slice(), globals:globals.map(key => o[key].value),
        block:p?.nextBlockIndex, practice:practice.save()
      })
      return
    }
    if (action === 'load') {
      if (state.memory.length !== c.length || state.globals.length !== globals.length)
        throw Error('Incompatible state')
      c.set(state.memory)
      globals.forEach((key,i) => { o[key].value = state.globals[i] })
      if (p) p.nextBlockIndex = state.block
      practice.restore(state.practice)
    }
    replayInput.clear(o)
    port.postMessage({frame:h.slice().buffer, sample:self.replayAddresses.map(address=>o.peek(address))})
  } catch {
    port.postMessage(null)
  }
}

// Inserted in the host. Keep the animation loop alive while the CPU is paused.
export async function control(machine, options, action, state) {
  const display = machine.displayHandler
  if (action === 'resume') {
    machine.nextFrameTime = performance.now()
    machine.frozen = false
    machine.keyboardHandler?.start()
    return
  }
  if (action === 'pause') {
    machine.frozen = true
    machine.keyboardHandler?.stop()
  }
  const {port1,port2} = new MessageChannel()
  const result = await new Promise((resolve,reject) => {
    const timeout = setTimeout(()=>{port1.close(); reject(Error('Worker timeout'))},3000)
    port1.onmessage = ({data})=>{
      clearTimeout(timeout)
      port1.close()
      if (data) resolve(data)
      else reject(Error('Checkpoint unavailable'))
    }
    machine.worker.postMessage({message:'checkpoint',action,state:state?.core},[port2])
  })
  if (display.readyToShow()) {
    display.show()
    machine.showSample()
  }
  if (action === 'save') return { core:result, phase:display.renderer.flashPhase }
  machine.audioHandler.readPtr = machine.audioHandler.writePtr
  if (action === 'load') {
    machine.recent.length = machine.inputs.length = 0
    display.renderer.flashPhase = (state.phase + 31) % 32
    options.onRestore?.()
    display.renderer.showFrame(result.frame)
    options.onSample(result.sample)
  }
}
