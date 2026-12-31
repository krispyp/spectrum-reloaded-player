import {minerRooms} from "./miner-rooms"
import {scoreText} from "./miner-score"

type Pixels=Uint8ClampedArray
const font:Record<string,string>={
  B:"1e11111e11111e",F:"1f10101e101010",J:"0702020212120c",
  K:"11121418141211",P:"1e11111e101010",Q:"0e11111115120d",
  U:"1111111111110e",W:"1111111515150a",X:"11110a040a1111",
  Y:"11110a04040404",Z:"1f01020408101f","'":"04040800000000",
  D:"1e11111111111e",M:"111b1515111111",
  A:"0e11111f111111",C:"0f10101010100f",E:"1f10101e10101f",
  G:"0f10101711110f",H:"1111111f111111",I:"0e04040404040e",L:"1010101010101f",
  N:"11191915131311",O:"0e11111111110e",R:"1e11111e141211",S:"0f10100e01011e",
  T:"1f040404040404",V:"111111110a0a04",
  0:"0e11131519110e",1:"040c040404040e",2:"0e11010204081f",3:"1e01010e01011e",
  4:"02060a121f0202",5:"1f10101e01011e",6:"0e10101e11110e",7:"1f010204080808",
  8:"0e11110e11110e",9:"0e11110f01010e",
}
const honey=0xffbc57,cream=0xfff7b6

function dot(p:Pixels,x:number,y:number,c:number){
  const i=(y*320+x)*4
  p[i]=c>>16
  p[i+1]=(c>>8)&255
  p[i+2]=c&255
  p[i+3]=255
}
function label(p:Pixels,text:string,x:number,y:number,c:number,step=8){
  for(const ch of text){
    const glyph=font[ch]
    if(glyph)for(let j=0;j<7;j++){
      const row=parseInt(glyph.slice(j*2,j*2+2),16)
      for(let u=0;u<5;u++)if(row&(16>>u))dot(p,x+u,y+j,c)
    }
    x+=step
  }
}

// Cache the fixed enamel plate. Dynamic fields always come from this
// presentation, including a partially written score during air conversion.
function plate(room:number){
  const p=new Uint8ClampedArray(320*64*4)
  function box(x:number,y:number,w:number,h:number,c:number){
    for(let v=0;v<h;v++)for(let u=0;u<w;u++)dot(p,x+u,y+v,c)
  }
  box(0,0,320,64,0x0a0c1c)
  box(32,0,256,64,0x0b1124)
  box(32,0,256,8,0x192443)
  for(let x=32;x<288;x+=8)box(x,0,7,1,0x2e405a)
  for(const x of [36,279])box(x,4,3,2,0x536687)
  const title=minerRooms[room].toUpperCase()
  // Leave room for both riveted rails even on the longest name.
  const step=Math.min(8,Math.floor(196/(title.length-1)))
  const left=Math.round((320-5-step*(title.length-1))/2)
  const width=left-53
  for(const x of [45,275-width]){
    box(x,5,width,1,0x995436)
    if(width>16)box(x+8,4,width-16,1,0xf39843)
    for(const u of [x,x+width-2])box(u,4,2,3,honey)
  }
  label(p,title,left,1,room===1?0xa4f6ff:0xffdc87,step)
  label(p,"AIR",35,9,0x8cfff0,7)
  box(63,8,225,8,0x314764)
  box(64,9,224,6,0x080f21)
  for(const y of [20,36])box(32,y,256,1,0x223350)
  label(p,"HIGH SCORE",33,25,0x8faed2)
  label(p,"SCORE",194,25,0x8faed2)
  return p
}
const plates:Pixels[] = []

function spare(u:number,v:number){
  if(!v)return 0xfff9c5
  if(v===1)return u>1 ? 0xffea7d : 0xffbc32
  if(v===2)return 0xed772f
  if(v<=5)return u<0 ? 0x793532 : v===4 && u===1 ? 0x151932 : 0xffc581
  if(v===6)return 0xff4948
  if(v<10)return Math.abs(u)>1 ? 0x56f8ee : v===8 && !u ? cream : 0x209ee2
  if(v<12 && Math.abs(u)>1)return 0xffbd73
  if(v===11)return u===0 ? honey : 0x6c3a42
  if(v<14)return u<0 ? 0x225599 : 0x209ee2
  return v===14 ? 0xa64832 : 0xffdc96
}

export function minerPanel(src:Pixels,dst:Pixels,room:number){
  dst.set(plates[room]??=plate(room),152*320*4)
  for(const x of [120,240]){
    const c=x===120 ? honey : cream
    const digits=scoreText(src,x)
    if(digits)label(dst,digits,x+1,177,c)
    else for(let y=176;y<184;y++)for(let u=x;u<x+48;u++){
      if(src[4*(y*320+u)])dot(dst,u,y,c)
    }
  }
  // Preserve every white unit, including the last pixel of each segment.
  // The 48-pixel reserve marker sits on the bezel, outside the reading.
  for(let x=64;x<288;x++){
    const i=4*(163*320+x)
    if(src[i]!==255 || src[i+1]!==255 || src[i+2]!==255)continue
    const red=x<112
    const seam=x%8===7
    const mid=red ? 0xe55347 : 0x20b995
    const shade=red ? 0x973442 : 0x146b75
    dot(dst,x,162,seam ? shade : red ? 0xffb264 : 0xacffe0)
    for(let y=163;y<=165;y++)dot(dst,x,y,seam && y!==164 ? shade : mid)
    dot(dst,x,166,shade)
  }
  for(const y of [160,161,167])for(const x of [111,112])dot(dst,x,y,cream)
  // Follow the cyan spare silhouettes, including the shifting stride.
  for(let x=32;x<288;x+=16){
    let lamp=x
    while(lamp<x+16 && !src[4*(192*320+lamp)+2])lamp++
    for(let y=192;y<208;y++)for(let u=x;u<x+16;u++){
      const i=4*(y*320+u)
      if(src[i]===80 && src[i+1]===224 && src[i+2]===255)
        dot(dst,u,y,spare(u-lamp+2,y-192))
    }
  }
}
