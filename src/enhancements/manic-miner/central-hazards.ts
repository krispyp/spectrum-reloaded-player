import {patrolPose} from "./cavern-art"
import {thorn} from "./hazard-pixels"

type Pixels=Uint8ClampedArray
function colour(data:Pixels,i:number){
  return data[i]*65536+data[i+1]*256+data[i+2]
}
function put(data:Pixels,i:number,c:number){
  data[i]=c>>16
  data[i+1]=(c>>8)&255
  data[i+2]=c&255
}

// Keep the winding key, extending horn and scissoring feet on their
// displayed scanlines. The head and feet can belong to different steps.
export function clockwork(src:Pixels,dst:Pixels,tick:number){
  const pose=patrolPose(src)
  if(!pose)return
  const {dir,centre}=pose
  const gold=0xffbd33, brass=0xd36b27, rim=0xfff1af, shadow=0x783043
  const cx=Math.floor(centre)
  const shine=tick%137
  for(let y=0;y<16;y++)for(let x=96;x<256;x++){
    const i=4*((80+y)*320+x)
    const u=(x-cx)*dir
    const rgb=colour(src,i)
    // The opening can lag the crown by one copy. Seat the lens on the
    // crown even over brass, while leaving other actors' ink alone.
    if((y===1 || y===2) && (u===0 || u===1) && (!rgb || rgb===0xffe850)){
      put(dst,i,y===1 && u===1 ? 0xfffef2 : y===2 && u===1 ? 0x6ce3fc : 0x38203a)
      continue
    }
    if(rgb!==0xffe850)continue
    let c=gold
    if(!y)c=u>2 ? rim : u===shine-2 ? 0xfffef2 : gold
    else if(y<=3){
      if(u>=3)c=y===1 ? rim : y===2 ? gold : brass
      else if(y===3)c=brass
      else c=u<0 ? (y===1 ? rim : gold) : 0xff913e
    }else if(y<10){
      if(u<=-3)c=y===6 ? gold : (y<6 ? rim : brass)
      else if(y===4 || y===9)c=brass
      else if(y===5)c=gold
      else if(y===6)c=u===0 ? rim : gold
      else if(y===7)c=u===0 ? 0xff8035 : shadow
      else c=u===-1 ? rim : gold
    }else if(y===10 || y===13)c=brass
    else if(y===11)c=shadow
    else if(y===12)c=rim
    else if(y===15)c=0xffe394
    put(dst,i,c)
  }
}

const ice=[
  'hhhhhhhh','hlmmmml.','.hmmmld.','.hmlmd..',
  '.m..hd..','.l..md..','....m...','....h...',
]
const palette:Record<string,number>={
  t:0xeeff78,g:0x84d650,r:0x39824c,h:0xb7ffff,l:0x7fe3ef,m:0x52bfda,d:0x2272a7,
}
const spikes=[[120,24],[160,24],[216,56],[248,56],[200,88],[128,120]]

export function centralHazards(){
  let tick=0
  return (src:Pixels,dst:Pixels,mine:Pixels,reset:boolean)=>{
    if(reset)tick=0
    clockwork(src,dst,tick)
    for(const [x,y] of spikes){
      const hanging=y===24
      const rows=hanging ? ice : thorn
      const ink=hanging ? 0x50c0b0 : 0x50e010
      const start=4*(y*320+x)
      if(colour(src,start+(hanging?0:4))!==ink)continue
      const phase=(tick+3*x+y)%211
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const i=start+1280*v+4*u
        const rgb=colour(src,i)
        if(rgb && rgb!==ink)continue
        const pixel=rows[v][u]
        let c=palette[pixel]
        if(!c){
          if(rgb)put(dst,i,colour(mine,4*((y+v-24)*256+x+u-32)))
          continue
        }
        // A glint travels down one facet. Only the thorn tips catch light.
        if(hanging && u===4 && v===Math.floor(phase/3))c=0xf5ffff
        if(!hanging && pixel==='t' && phase>=2*u && phase<2*u+6)c=0xfffbd1
        put(dst,i,c)
      }
    }
    tick++
  }
}
