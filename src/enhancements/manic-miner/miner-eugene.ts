// The Lair's central figure is separate from the ordinary patrol slots.
// Match the distinctive rows in the two central bytes only. A video copy
// can combine adjacent positions during a one-pixel vertical step.
const signature=[0x3c0,0xff0,0x1ff8,0x1ff8,0x318c,0xe70,0x6ff6,0xae75,
  0xb18d,0x9ff9,0x9bd9,0x8c31,0x47e2,0x240,0x240,0xe70]
const portrait=[
  '.....w.ww.w.....',
  '...w.wwhhww.w...',
  '..whwhhwwhhwhw..',
  '...hhgggggghh...',
  '.whggyyyyyygghw.',
  '..gyyyyyyyyyyg..',
  '.hgyciibbiicygh.',
  '.hgywbibbibwygh.',
  'hsgybbiggibbygsh',
  'h.sggggooggggs.h',
  'w..srrryyrrrs..w',
  'w.rrroo..oorrr.w',
  '.v.pvvgyygvvp.v.',
  '...ppvvggvvpp...',
  '.....ss..ss.....',
  '...gggs..sggg...',
]
const palette:Record<string,number>={
  w:0xfff7cf,h:0xafdafa,s:0x614171,g:0xcd682f,y:0xffcc51,
  c:0x52effd,i:0x2695ba,b:0x21203e,o:0xff9752,r:0xe34838,
  p:0x794acd,v:0xc69bff,
}
const glasses=new Map([
  [0,0x72568e],[0x2030c0,0x5185ff],[0x40b010,0x9eea57],
  [0x50c0b0,0x56f9ff],[0xc040c0,0xff6bc6],[0xe0c010,0xffee77],
])
type Pixels=Uint8ClampedArray
export function eugene(){
  // Stop just above the exit. Eugene becomes the paper colour for
  // part of the final cycle. No visible outline means no replacement.
  const rows=new Uint16Array(104)
  let tick=0
  return (src:Pixels,dst:Pixels,bg:Pixels)=>{
    tick++
    for(let y=0;y<rows.length;y++){
      let bits=0
      for(let i=4*((y+24)*320+152),end=i+64;i<end;i+=4)
        bits=bits*2+Number(src[i]!==192 || src[i+1]!==64 || src[i+2]!==16)
      rows[y]=bits
    }
    let top=-1
    for(let y=0;y<=rows.length-16;y++){
      if(rows[y-1] || (rows[y]!==signature[0] && rows[y]!==signature[1]))continue
      let score=0
      for(let j=0;j<16;j++){
        const row=rows[y+j]
        // The two bytes can come from different copies of the pose.
        const candidates=signature.slice(Math.max(0,j-1),j+2)
        if(candidates.some(bits=>(bits>>8)===(row>>8)) &&
           candidates.some(bits=>(bits&255)===(row&255)))score++
      }
      if(score===16){top=y;break}
    }
    if(top<0)return
    const first=4*((top+24)*320+158)
    const ink=src[first]*65536+src[first+1]*256+src[first+2]
    const lens=glasses.get(ink)
    for(let j=0;j<=16;j++){
      const row=rows[top+j]
      if(j===16 && row!==signature[15])continue
      for(let u=0;u<16;u++){
        const i=4*((top+j+24)*320+152+u)
        const old=row&(0x8000>>u)
        // Clear only the confirmed silhouette. Never paint into the exit.
        let key=portrait[j]?.[u]
        if(j===7 && (u===5 || u===10) && tick%153<6)key='y'
        if(j===6 && (u===4 || u===11) && tick%104<7)key='w'
        const rgb=lens && (key==='c' || key==='i')?lens:palette[key]
        if(rgb){
          dst[i]=rgb>>16;dst[i+1]=rgb>>8&255;dst[i+2]=rgb&255
        }else if(old){
          dst[i]=bg[i];dst[i+1]=bg[i+1];dst[i+2]=bg[i+2]
        }
      }
    }
  }
}
