// Canvas bytes are RGBA. Compare colours without alpha, then restore
// opaque alpha when copying a background pixel into the display.
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1
export const alpha=littleEndian?0xff000000:0xff
export function packedInk(rgb:number){
  return littleEndian?(rgb>>16)|(rgb&0xff00)|((rgb&255)<<16):rgb<<8
}
