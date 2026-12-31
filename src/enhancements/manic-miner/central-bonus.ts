import {regionHash} from "../frame-signature"
import type {Scene} from "./miner-scenes"

type Pixels=Uint8ClampedArray

// Switching into Enhanced after the colour cycle leaves only a blue
// bitmap. Restore material inks from the surviving pixels in this room.
// The doorway is opaque and all keys have already been taken.
function blueLayout(frame:ImageData){
  const data=frame.data.slice()
  for(let y=24;y<152;y++)for(let x=32;x<288;x++){
    const i=4*(320*y+x)
    const u=x&~7,v=y&~7
    const gate=u>=264 && u<280 && v>=128 && v<144
    if(!gate && !data[i])continue
    const stone=u===32 || u===280 || (v===88 && u>=168 && u<192) ||
      (v===120 && u>=192 && u<256) || (v===64 && u>=144 && u<216 && u!==176)
    const thorn=(v===56 && (u===216 || u===248)) || (v===88 && u===200) || (v===120 && u===128)
    const c=gate ? 0x2030c0 : stone ? 0xc04010 : thorn ? 0x50e010 :
      v===24 ? 0x50c0b0 : v===96 && u>=96 && u<256 ? 0x40b010 :
      y>=80 && y<96 && x>=96 && x<256 ? 0xffe850 : 0xff4030
    data[i]=c>>16
    data[i+1]=(c>>8)&255
    data[i+2]=c&255
  }
  return data
}

export function centralBonus(){
  let layout:Pixels|undefined
  let elapsed=0,bridge=0
  function clear(){
    layout=undefined
    elapsed=bridge=0
  }
  function remember(src:Pixels,open:boolean){
    // The portal can hide Willy even when locked. Require the open stairs.
    if(open){
      layout??=new Uint8ClampedArray(src.length)
      layout.set(src)
    }else clear()
  }
  function update(frame:ImageData,scene:Scene|undefined){
    if(scene===0){elapsed=bridge=0;return}
    if(scene!=="loss" && !elapsed){clear();return}
    const strip=regionHash(frame,32,152,256,8,true)
    const wall=regionHash(frame,32,24,8,8)
    const central=strip===1305396448
    const blue=wall===2987616896 && regionHash(frame,264,128,8,8)===2786824848
    // The first 24 submissions cycle attributes over the exit bitmap.
    // When selecting Enhanced mid-sweep the first wall colour has passed.
    // Both verified approaches leave silver at the open portal's left edge.
    const toe=4*(143*320+263)
    const entering=layout && layout[toe]===192 && layout[toe+1]===192 && layout[toe+2]===192
    const cycling=layout && elapsed<28 && (elapsed>0 || wall===1932066816 || entering)
    if(central && scene==="loss" && (blue || cycling)){
      if(!elapsed){
        if(blue){
          layout=blueLayout(frame)
          elapsed=24
        }
        // The cell immediately left of the exit is empty except for the
        // trailing arm and boot. Clear it only on a confirmed crossing.
        for(let y=128;y<144;y++){
          const i=4*(320*y+256)
          layout!.fill(0,i,i+32)
        }
      }
    }else if(elapsed && bridge<6 && wall===2987616896 &&
      (strip===779091968 || strip===695568576)){
      // Torn heading, then Cold Room lettering over the old blue walls.
      bridge++
    }else{
      clear()
      return
    }
    elapsed++
    return layout
  }
  function light(dst:Pixels,src:Pixels){
    let air=0
    for(let x=64;x<288;x++)if(src[4*(163*320+x)+2]===255)air++
    const cool=Math.min(1,elapsed/24)*(.24+.29*(1-air/224))
    const fade=1-bridge*.13
    for(let y=24;y<152;y++)for(let x=32;x<288;x++){
      const i=4*(320*y+x)
      // Keep the bright lamp cores warm against the cooling rock.
      const amount=dst[i]>230 && dst[i+1]>165 ? cool*.45 : cool
      dst[i]*=(1-amount)*fade
      dst[i+1]*=(1-.24*amount)*fade
      dst[i+2]=(dst[i+2]+amount*(28+dst[i]*.27))*fade
    }
  }
  return {remember,update,light,clear,get bridging(){return bridge>0}}
}
