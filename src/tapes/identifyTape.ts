export type TapeProps = { fullscreen?:boolean; tape: File; close: () => void; error?:string; realTime?:boolean; identity?:string }

export async function fingerprintTape(bytes: ArrayBuffer): Promise<string | undefined> {
  // Plain HTTP on a LAN can lack Web Crypto. Keep Original available.
  if (!globalThis.crypto?.subtle) return undefined
  try {
    const digest = await crypto.subtle.digest("SHA-256", bytes)
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("")
  } catch {
    return undefined
  }
}

const incomplete = "This tape has a missing or incomplete block."

export async function identifyTape(file: File) {
  if (!/\.(tap|tzx)$/i.test(file.name) || !file.size || file.size > 2_000_000)
    throw Error("Choose a Spectrum .tap or .tzx file up to 2 MB.")
  const data = new DataView(await file.arrayBuffer())
  if (/\.tzx$/i.test(file.name)) {
    const realTime=validateTzx(data)
    // TZX settings are per file. Keep the key distinct from registered TAP hashes.
    const hash=await fingerprintTape(data.buffer)
    return { realTime, fingerprint: hash && "tzx-"+hash }
  }
  for (let i = 0; i < data.byteLength;) {
    const length = i + 2 <= data.byteLength ? data.getUint16(i, true) : 0
    i += length + 2
    if (length < 2 || i > data.byteLength) throw Error(incomplete)
  }
  return { realTime: false, fingerprint: await fingerprintTape(data.buffer) }
}

// Walk the blocks before replacing a running tape. JSSpeccy handles playback.
function validateTzx(data: DataView) {
  if (data.byteLength < 10 || ![90,88,84,97,112,101,33,26,1].every((b,i)=>data.getUint8(i)===b))
    throw Error("Choose a valid TZX version 1 tape.")
  let pos = 10
  function take(size: number) {
    const start = pos
    pos += size
    if (pos > data.byteLength) throw Error(incomplete)
    return start
  }
  const byte = () => data.getUint8(take(1))
  const word = () => data.getUint16(take(2), true)
  let realTime = false
  let loadable = false
  let loop = false
  while (pos < data.byteLength) {
    const id = byte()
    if (id >= 0x11 && id <= 0x14) realTime = true
    switch (id) {
      case 0x10: case 0x11: case 0x14: {
        take(id === 0x10 ? 2 : id === 0x11 ? 15 : 7)
        const size = word() + (id === 0x10 ? 0 : byte() << 16)
        if (!size) throw Error(incomplete)
        take(size)
        loadable = true
        break
      }
      case 0x12: take(4); break
      case 0x13: take(2 * byte()); break
      case 0x20: take(2); break
      case 0x21: case 0x30: take(byte()); break
      case 0x22: break
      case 0x24:
        if (loop || !word()) throw Error("Unsupported TZX loop.")
        loop = true
        break
      case 0x25:
        if (!loop) throw Error(incomplete)
        loop = false
        break
      case 0x2a: case 0x2b: take(data.getUint32(take(4), true)); break
      case 0x31: take(1); take(byte()); break
      case 0x32: take(word()); break
      case 0x33: take(3 * byte()); break
      case 0x5a: take(9); break
      default: throw Error("This TZX uses an unsupported block. Try another release.")
    }
  }
  if (loop) throw Error(incomplete)
  if (!loadable) throw Error("This TZX has no loadable data blocks.")
  return realTime
}
