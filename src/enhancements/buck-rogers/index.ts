import { smoothFrame } from '../edge-scale'
import { observeFrames, type Presentation, type Submission } from '../presentation'
import { playerLabels } from '../package'
import { approach, flightClock, groundClock, sky, surface } from './surface'
import { pylonAddresses, pylons, stepEffect } from './pylons'

import { identify, instruments, secondMarker, menu } from './instruments'
import { title } from './title'
import { camera, launchShip, altitude } from './ascent'
import { orbit, planet } from './orbit'
import { ember, fleet, fleetAddresses } from './fleet'
import { craftAddresses, spacecraft } from './craft'
import { flightAudio } from './audio'
import { soundtrack } from './music'
import { weaponAddresses, weapons } from './weapons'

const post=0xc3e3
const addresses=[0xfced,0xfcea,0xfcb3,0xfcb2,0xfcb4,post+40,post+32,post+49+32,
  post+25,post+19,post+36,...craftAddresses,...weaponAddresses,
  0xfce5,0xfce6,0xfccb,0xc370,0xfcc5,0xfcde,0xfcda,0xfcee,...fleetAddresses,...pylonAddresses]
const modeOffset=addresses.indexOf(0xfce5),fleetOffset=modeOffset+8
const weaponOffset=addresses.indexOf(0xfc9d)
const craftOffset=addresses.indexOf(0xc350)
const groundColors=new Set([0xff3040ff,0xfff070ff,0xffff4030])
function horizon(src:Uint32Array){
  // A change of planet slides the mountain strip in eight-pixel steps.
  for(let y=80;y<216;y+=8){
    let n=0
    for(let x=32;x<288;x+=8)if(groundColors.has(src[y*320+x]))n++
    if(n>=12)return y
  }
  return 216
}

function painter(layer:HTMLCanvasElement,plate:HTMLImageElement){
  const ctx=layer.getContext('2d')!
  const cache=document.createElement('canvas')
  cache.width=320
  cache.height=240
  const art=cache.getContext('2d')!
  art.drawImage(plate,0,0)
  const base=art.getImageData(0,0,320,240)
  const frame=ctx.createImageData(320,240), data=frame.data
  const out=new Uint32Array(data.buffer), ink=new Uint32Array(out.length)
  const ground=surface(),stars=orbit(),climb=camera(new Uint32Array(base.data.buffer))
  let enemies=fleet()
  function dot(x:number,y:number,rgb:number,a=1){
    x=Math.round(x)
    y=Math.round(y)
    if(x<0||x>=320||y<0||y>=240)return
    const k=(320*y+x)*4
    data[k]=(rgb>>16)*a+data[k]*(1-a)
    data[k+1]=((rgb>>8)&255)*a+data[k+1]*(1-a)
    data[k+2]=(rgb&255)*a+data[k+2]*(1-a)
  }
  let craft=spacecraft(),fire=weapons()
  let elapsed=flightClock()
  let effect=stepEffect()
  let progress=approach()
  let travel=groundClock()
  let lastTime:number|undefined,world=0,previousTick=0
  let lastScene=-20
  function reset(){
    lastScene=-20
    enemies=fleet()
    craft=spacecraft()
    fire=weapons()
    elapsed=flightClock()
    effect=stepEffect()
    progress=approach()
    travel=groundClock()
    lastTime=undefined
    world=previousTick=0
  }
  function draw({image,bytes,id}:Submission){
    const [stage,space,round,loss,clock,scale,left,right,remaining,status,height]=bytes
    const src=new Uint32Array(image.data.buffer,image.data.byteOffset,image.data.length/4)
    const mode=bytes[modeOffset]+256*bytes[modeOffset+1]
    const screen=identify(src)
    if(!screen&&id-lastScene<=7&&[0xf923,0xf615,0xf7e5,0xf92f].includes(mode)){
      // The menu is being cleared a few rows at a time.
      ctx.putImageData(frame,0,0)
      layer.hidden=false
      return
    }
    lastScene=id
    if(screen==='title'||screen==='menu'){
      data.set(base.data)
      if(screen==='menu'){
        sky(dot,id)
        ground(dot,id*.68)
        menu(src,out)
      }else title(src,out,stars,id,dot)
      ctx.putImageData(frame,0,0)
      layer.hidden=false
      return
    }
    if(!screen||stage<1||stage>5||round>6||space>1){
      reset()
      layer.hidden=true
      return
    }
    const transit=loss===255&&mode===0xf87f
    const prep=loss===255&&mode===0xf859
    const line=loss===255?horizon(src):space?216:80
    const orbital=line===216,changing=line>80&&line<216
    const wreck=loss===1&&mode===0xf683
    const over=loss===1&&mode===0xf720
    const active=!orbital&&status!==255&&!loss
    // FCB4 holds at 16 in orbit. Drive cosmetic cycles from submitted
    // images there, including the boss burst, never from wall time.
    const tick=orbital?id:elapsed(clock,scale,remaining,active)
    const phase=progress(scale,remaining,height,active,tick)
    // Smooth only the landscape. Posts follow submitted Spectrum steps.
    const delta=lastTime===undefined?0:lastTime-phase
    world+=active&&lastTime!==undefined&&delta>=0&&delta<=2*(tick-previousTick)+1
      ?delta:tick-previousTick
    lastTime=active?phase:undefined
    previousTick=tick
    if(transit||prep){
      const t=prep?0:altitude(bytes,modeOffset+5)
      data.set(base.data)
      sky(dot,id)
      ground(dot,world+id*.95)
      planet(out,round)
      climb(out,stars,dot,t,Boolean(space||prep))
      if(space||prep){
        const launch=prep?Math.min(1,bytes[modeOffset+7]/32):0
        launchShip(dot,148+2*(bytes[modeOffset+3]-50)*launch,
          178+(20-bytes[weaponOffset+7])*launch,t)
      }
    }else if(orbital)out.set(stars)
    else{
      data.set(base.data)
      sky(dot,tick)
      ground(dot,travel(id,world,Boolean(loss)))
      planet(out,round)
      if(changing){
        out.copyWithin((line-52)*320,28*320,(320-line)*320)
        out.set(stars.subarray(0,(line-52)*320))
      }
    }
    const first=orbital?56:64
    instruments(src,out,stage)
    ink.fill(0)
    if(!transit&&!prep)for(let y=first;y<216;y++)for(let x=32;x<288;x++){
      const k=y*320+x,c=src[k]
      // The boss can start at y=57. Reserve only the instrument cells
      // in use, leaving the rest of that scanline for incoming craft.
      if(y<64&&stage!==5&&secondMarker(src,x,y))continue
      if(y>=line){
        if(!groundColors.has(c))ink[k]=c
      }else if((orbital||changing&&y<line-12)&&c!==0xff000000){
        ink[k]=c
      }
    }
    if(!orbital&&!changing&&loss!==255)
      pylons(src,ink,dot,tick,bytes,scale,left,right,height,status,remaining,loss,effect)
    if(!wreck&&!over&&!changing&&!transit&&!prep){
      craft(ink,bytes,craftOffset,tick,orbital)
      if(!loss)fire(src,ink,bytes,weaponOffset,tick,dot)
    }
    if(!transit&&!prep&&!changing&&!over&&(stage>1||space))
      enemies(bytes,fleetOffset,ink,src,orbital,id)
    for(let y=first;y<216;y++)for(let x=32;x<288;x++){
      const k=320*y+x,c=ink[k]
      if(!c)continue
      if(over&&x>=88&&x<224&&y>=96&&y<184){
        out[k]=c===0xff000000?0xff2e1224:y<140?0xff9eeaff:0xff676bff
      }else if(wreck&&c===src[k]&&c!==0xff000000&&Math.abs(x-52-2*bytes[modeOffset+3])<32&&y>124){
        out[k]=ember(x,y,id)
        if((x+y+id)%4===0){
          for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
            const dist=Math.abs(i)+Math.abs(j)
            if(!ink[k+320*j+i]&&dist<4)dot(x+i,y+j,0xff6128,.38-dist*.09)
          }
        }
      }else if(orbital&&c===src[k]&&c===0xffffffff&&x%8===7&&!ink[k-1]&&!ink[k+1]){
        out[k]=(x+y+tick)%59<5?0xfffee9c6:0xffbf9283
      }else out[k]=c
    }
    // The game XORs lettering with the scenery. Each letter is made of
    // 8-pixel blocks, so use the majority within each displayed tile.
    if(over||mode===0xf87f&&stage===1){
      for(let y=over?96:88;y<(over?184:128);y+=8){
        if(over&&y===136)continue
        for(let x=over?88:48;x<(over?224:272);x+=8){
          let n=0
          for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(src[(y+j)*320+x+i]===0xffffffff)n++
          if(!over&&n<40)continue
          for(let j=0;j<8;j++)for(let i=0;i<8;i++){
            const k=(y+j)*320+x+i
            out[k]=n<32?0xff2e1224:j===7?0xff4671ec:y<140?0xff9eeaff:0xff676bff
          }
        }
      }
    }
    ctx.putImageData(frame,0,0)
    layer.hidden=false
  }
  return {reset,draw}
}

export const flight:Presentation={
  audio:"sound-and-music",
  border:"extended",
  labels:playerLabels,addresses,
  description:'Enhanced adds a pixel-art flight deck, moving terrain, orbital skies, animated spacecraft and sound across all five stages.',
  async prepare(){
    const plate=new Image()
    plate.src=new URL('./landscape.png',import.meta.url).href
    await plate.decode()
    return (source,layer)=>{
      const scene=painter(layer,plate)
      let paint:((frame:Submission)=>void)|undefined
      let sound:ReturnType<typeof flightAudio>|undefined,enhanced=false
      const music=soundtrack(modeOffset)
      function checkTitle(image:ImageData){
        music.title(identify(new Uint32Array(image.data.buffer,image.data.byteOffset,image.data.length/4))==='title')
      }
      const frames=observeFrames(source,layer,addresses,{
        draw(frame){checkTitle(frame.image);paint?.(frame)},
        inactive:checkTitle,
        reset:scene.reset,
        select(index){
          paint=undefined
          if(!index)return
          const smooth=index===1
          layer.setAttribute('aria-label',smooth?'Original+ view':'Enhanced flight')
          layer.width=smooth?640:320
          layer.height=smooth?480:240
          layer.style.imageRendering=smooth?'auto':'pixelated'
          if(smooth){
            const scale=smoothFrame(layer.getContext('2d')!)
            paint=({image})=>{scale(image);layer.hidden=false}
          }else paint=scene.draw
        }
      })
      function effects(bytes:readonly number[],left:Float32Array,right:Float32Array){
        const [stage,,round,loss]=bytes
        const mode=bytes[modeOffset]+256*bytes[modeOffset+1]
        if(stage<1||stage>5||round>6||
            !loss&&mode!==0xf61b&&mode!==0xf64b){
          left.fill(0)
          right.fill(0)
          sound=undefined
          return
        }
        sound??=flightAudio(weaponOffset,modeOffset)
        sound(bytes,left,right)
      }
      return {...frames,
        sound(on){enhanced=on;sound=undefined},
        music:music.enable,
        reset(){frames.reset();sound=undefined;music.reset()},
        mixAudio(bytes,left,right){
          if(enhanced)effects(bytes,left,right)
          music.mix(bytes,left,right)
        }
      }
    }
  }
}
