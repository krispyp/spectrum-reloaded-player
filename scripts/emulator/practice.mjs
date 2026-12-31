// Serialized into the dedicated JSSpeccy worker. Only named release options
// cross the worker boundary. No addresses or machine code come from the UI.
export function practiceController() {
  let options, airRoom, livesPatched = false, selected = false
  return {
    save() { return {options,airRoom,livesPatched,selected} },
    restore(state) { ({options,airRoom,livesPatched,selected}=state) },
    configure(next) {
      if (next?.release === 'scuba-dive-durell') options = next
      if (next?.release === 'manic-miner-bug-byte' &&
          Number.isInteger(next.room) && next.room >= 0 && next.room < 20)
        options = next
    },
    frame(cpu) {
      if (!options) return
      const {peek, poke} = cpu
      if (options.release === 'scuba-dive-durell') {
        const changes = [
          [0xe37f,[0xed,0x52],[0,0],options.air],
          [0xe3cd,[0xcd,0x3a,0xe4],[0,0,0],options.protection],
          [0xe405,[0x21,0,0],[0x2a,0xff,0xde],options.cargo]
        ]
        const matches = (address,bytes) => bytes.every((value,i)=>peek(address+i)===value)
        if (peek(0xda25)!==0x3d || peek(0xd99f)!==3 ||
            !changes.every(([address,off,on])=>matches(address,off)||matches(address,on))) return
        for (const [address,off,on,enabled] of changes) {
          const bytes = enabled ? on : off
          if (!matches(address,bytes)) bytes.forEach((value,i)=>poke(address+i,value))
        }
        return
      }
      const pc = cpu.getPC()
      // Wait for the actual game code. Never patch the tape loader.
      if (peek(0x85cc)!==0xaf || peek(0x8691)!==0x3a || peek(0x8692)!==7 ||
          peek(0x8693)!==0x84 || peek(0x8940)!==0x35 || peek(0x8a47)!==13) return
      // The title music polls for start after the new-game reset. Use the
      // normal record copy, including spawn, objects, terrain and guardians.
      const title = (pc >= 0x92dc && pc < 0x9337) || (pc >= 0x863a && pc < 0x867f)
      if (title && peek(0x845a)===0 && (options.room || selected)) {
        if (peek(0x8407)!==options.room) poke(0x8407, options.room)
        selected = options.room!==0
      }

      // Jump straight to cavern setup after death, even on the last life.
      if (options.lives && !livesPatched && peek(0x893d)===0xca &&
          peek(0x893e)===0x44 && peek(0x893f)===0x89) {
        poke(0x893d,0xc3); poke(0x893e,0x91); poke(0x893f,0x86)
        livesPatched = true
      } else if (!options.lives && livesPatched) {
        poke(0x893d,0xca); poke(0x893e,0x44); poke(0x893f,0x89)
        livesPatched = false
      }
      // Keep the low counter cycling for animation. Skip only the borrow.
      // The exit changes rooms before the bonus uses this same routine.
      const room = peek(0x8407)
      if (airRoom !== undefined && (!options.air || room!==airRoom ||
          (pc>=0x9028 && pc<0x90ed) || peek(0x845a)!==0)) {
        if (peek(0x8a46)===0x18) poke(0x8a46,0x20)
        airRoom = undefined
      }
      if (options.air && (pc===0x8753 || pc===0x87ab) && peek(0x845a)===0 &&
          peek(0x8a46)===0x20) {
        poke(0x8a46,0x18)
        airRoom = room
      }
    }
  }
}
