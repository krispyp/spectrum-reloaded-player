import {artworkFor} from '../artwork'
import {minerArtwork,materials,type Exit} from './miner-artwork'
import {pickupInk,swappedDoor} from './miner-objects'
import {regionHash} from '../frame-signature'
import {shaft} from './central-exit'

type Pixels=Uint8ClampedArray
const read=(d:Pixels,i:number)=>d[i]*65536+d[i+1]*256+d[i+2]
function put(d:Pixels,i:number,c:number){
  d[i]=c>>16;d[i+1]=(c>>8)&255;d[i+2]=c&255
}
const hex=(s:string)=>parseInt(s.slice(1),16)
const ramps=new Map(Object.entries(materials).map(([name,ramp])=>[name,ramp.map(hex)]))

// The two brightnesses of each Spectrum engraving share a metal finish.
function engraving(trim:Exit['trim'],rgb:number){
  switch(trim){
    case 'blue':return rgb===0x2030c0
    case 'rose':return rgb===0xc040c0 || rgb===0xff70f0
    case 'ice':return rgb===0xffffff
    case 'leaf':return rgb===0x50e010
    default:return rgb===0xe0c010 || rgb===0xffe850
  }
}

export function pixelObjects(room:number){
  const items=artworkFor(minerArtwork,room,'pickup')
  const door=artworkFor(minerArtwork,room,'exit')
  if(items?.design!=='pickup' || door?.design!=='exit')return
  const x=32+8*(door.cell%32),y=24+8*(door.cell>>5)
  const [light,mid,dark]=ramps.get(door.trim)!
  const panel=hex(door.panel)
  const recess=(panel&0xfefefe)>>1
  const frozen=room===1
  let tick=0,opening=0
  return (frame:ImageData,dst:Pixels)=>{
    tick++
    const src=frame.data
    for(const cell of items.cells){
      const left=32+8*(cell%32),top=24+8*(cell>>5)
      const ink=pickupInk(frame,left,top,items)
      if(!ink)continue
      opening=0
      const [rim,body,shade]=ramps.get(ink)!
      const shine=Math.floor(((tick+cell*17)%163)/2)
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const i=4*((top+v)*320+left+u)
        if(read(src,i)===items.paper)continue
        const high=!v || read(src,i-1280)===items.paper
        const low=v===7 || read(src,i+1280)===items.paper
        put(dst,i,u+v===shine?0xffffff:high?(low && v>3?body:rim):low?shade:body)
      }
    }
    // A merged or torn tile cannot prove either collection or unlock.
    // Keep the lift moving through normal FLASH phases once confirmed.
    const normal=regionHash(frame,x,y,16,16)===door.rgbHash
    if(!normal && !swappedDoor(frame,x,y,door.rgbHash))return
    if(!normal || opening)opening=Math.min(42,opening+1)
    const lift=Math.ceil(opening/3)
    const raised=(u:number,v:number)=>engraving(door.trim,read(src,4*((y+v)*320+x+u)))===normal
    for(let v=0;v<16;v++)for(let u=0;u<16;u++){
      const edge=Math.min(u,15-u),row=v+lift
      let c:number
      if(!edge && (v===0 || v===15))c=0xffbc53
      else if(!v || !edge)c=frozen?(v?0x417caf:0xeaffff):u===15?dark:light
      else if(v===15)c=lift?0xffd77b:frozen?0x55bbdb:dark
      else if(edge===1)c=frozen?0x98efff:dark
      else if(row>14)c=shaft(u,v,!normal,tick)
      else if(row===14 && lift)c=0xffc867
      else if(frozen)c=row===4 || row===11?0x995037:u%3===0?0xffb74b:u%3===1?0xba603d:0x342442
      else if(raised(u,row))c=!raised(u,row-1) || u+row===(tick+room*7)%193?light:
        !raised(u,row+1)?dark:mid
      else c=raised(u,row-1) || raised(u-1,row)?recess:panel
      put(dst,4*((y+v)*320+x+u),c)
    }
  }
}
