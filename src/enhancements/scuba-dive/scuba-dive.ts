import {observeFrames, type Submission} from '../presentation'
import {lossBubbles,drawDiver,collectingDiver,boatDiver} from './scuba-art'
import {smoothFrame} from '../edge-scale'
import {panelPainter,readPanel} from './scuba-panel'
import {idleCave,idlePainter,menuPainter} from './scuba-menu'
import {marineTracker} from './scuba-marine'
import {items,lootAddresses} from './scuba-loot'
import {audioAddresses} from './scuba-audio'
import {localLights,lootPainter} from './scuba-loot-art'
import {marinePainter,type MarinePose} from './scuba-marine-art'
import {spriteBank} from '../sprite-bank'
import {readSurface,startingDive,surfacePainter} from './scuba-surface'
import {caveLight,diveLight,reefPainter} from './scuba-reef'

import {cameraRedraw,tracker,submergedBoat,type Match} from './scuba-tracker'
export {swimmingTable} from './scuba-tracker'
export const scubaAddresses=[...lootAddresses,0xe33b,0xe33c,0xe33d,0xe33e,0xe344,0xe345,0xe34b]
export const playerAddresses=[...scubaAddresses,...audioAddresses]

// Rasterise four kicks once per direction and style. Mirror left-facing
// partners and keep the tank on the left for both vertical headings.
export function swimSprite({slot,w,h}:Pick<Match,'slot'|'w'|'h'>,retro:boolean){
  const heading=slot>>2,phase=slot%4,scale=retro?3:6
  const sheet=document.createElement('canvas')
  if(slot>=65){
    sheet.width=w*scale
    sheet.height=h*scale
    const reach=sheet.getContext('2d')!
    reach.scale(scale,scale)
    if(slot===67){reach.translate(w,0);reach.scale(-1,1)}
    if(slot>=68)boatDiver(reach,retro,slot,w,h)
    else collectingDiver(reach,retro,slot===66)
    return sheet
  }
  // Rotate before sampling onto the Enhanced grid so a diagonal kick
  // doesn't lose the narrow hose or break up the edges of the fins.
  const sample=6
  const size=sheet.width=sheet.height=24*sample
  const c=sheet.getContext('2d')!
  c.translate(size/2,size/2)
  c.scale((heading>8?-1:1)*sample,heading===8?-sample:sample)
  c.rotate(heading===8?-Math.PI/2:(Math.min(heading,16-heading)-4)*Math.PI/8)
  const height=[7,9,8,7][phase]
  drawDiver(c,false,-8,-height/2,16,height,phase)
  const pixels=c.getImageData(0,0,size,size).data
  let left=size,top=size,right=0,bottom=0
  for(let i=0;i<size*size;i++){
    if(pixels[i*4+3]<32)continue
    const x=i%size,y=Math.floor(i/size)
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  const tile=document.createElement('canvas')
  tile.width=w*scale
  tile.height=h*scale
  const out=tile.getContext('2d')!
  out.drawImage(sheet,left,top,right-left+1,bottom-top+1,0,0,tile.width,tile.height)
  return tile
}

// Release a short pair of bubbles at the regulator. Once released they
// rise independently. Drop them on a scroll or a break in recognition.
export function diverBreath(ctx:CanvasRenderingContext2D,scale:number){
  let last=-1,px=0,py=0,start=0,bx=0,by=0
  return (pose:Pick<Match,'slot'|'x'|'y'|'w'|'h'>,tick:number,waterline:number)=>{
    const {slot,x,y,w,h}=pose
    if(last<0||tick<last||tick-last>6||Math.abs(px-x)+Math.abs(py-y)>20||tick-start>=148){
      start=tick
      const heading=slot>>2,angle=(heading-4)*Math.PI/8
      const side=heading>=8?-1:1
      bx=x+w/2+7*Math.cos(angle)-side*Math.sin(angle)
      by=y+h/2+7*Math.sin(angle)+side*Math.cos(angle)
    }
    last=tick;px=x;py=y
    const age=tick-start
    if(age>=42)return
    ctx.save()
    ctx.scale(scale,scale)
    ctx.strokeStyle='#a4e6f4'
    ctx.lineWidth=.31
    for(let i=0;i<2;i++){
      const t=age-i*8
      if(t<0||t>=34)continue
      const u=bx+Math.sin(t*.18+i)*1.25,v=by-.44*t
      if(u<34||u>222||v<waterline+2||v>214)continue
      ctx.globalAlpha=.74*Math.min(1,(34-t)/12)
      ctx.beginPath()
      ctx.arc(u,v,.55+.012*t-i*.15,0,2*Math.PI)
      ctx.stroke()
    }
    ctx.restore()
  }
}

export function diverLayer(layer:HTMLCanvasElement,retro:boolean,table:Uint8Array,bank?:ReturnType<typeof spriteBank>,
  {find=tracker(table),inspect}:{find?:ReturnType<typeof tracker>,inspect?:(data:Uint8ClampedArray)=>void}={}){
  const hull=table.subarray(0x2c9a,0x2d42)
  const poses:MarinePose[]=[]
  const animals=marineTracker(table,bank&&retro?({kind,w,h,phase,left,vertical,outline,turning})=>{
    poses.push({kind,w,h,phase,left,vertical,outline,turning})
  }:undefined)
  if(retro)bank?.prepare(()=>new Worker(new URL('./scuba-sprites.worker.ts',import.meta.url),{type:'module'}),poses)
  function vesselInk(x:number,y:number){
    if(y<73||y>96)return false
    if(y>=80&&y<=87&&x>=32&&x<=47)return true
    // A partial redraw can put the next scanline one pixel ahead.
    for(let i=x-1;i<=x+1;i++)if(i>=0&&i<56&&hull[(y-73)*7+(i>>3)]&(128>>(i%8)))return true
    return false
  }
  const scale=retro?3:6
  layer.width=320*scale
  layer.height=240*scale
  layer.style.imageRendering=retro?'pixelated':'auto'
  const ctx=layer.getContext('2d')!
  const paintPanel=panelPainter(ctx,retro,scale)
  const paintMenu=menuPainter(ctx,retro,scale)
  const paintIdle=idlePainter(ctx,retro,scale)
  const paintAnimals=marinePainter(ctx,scale,bank??spriteBank())
  const paintLoot=lootPainter(ctx,retro,scale)
  const sprites=new Map<number,HTMLCanvasElement>()
  const breathe=diverBreath(ctx,scale)
  const light=diveLight()
  const shadeCave=caveLight(ctx,scale)
  const d=new Uint8ClampedArray(320*240*4)
  // Bounded list of coloured foreground pixels. Leave dense wipes alone.
  const foreground=new Uint32Array(4096)
  ctx.fillStyle='#090d29'
  ctx.fillRect(0,0,layer.width,layer.height)
  ctx.imageSmoothingEnabled=false
  let paintSurface:ReturnType<typeof surfacePainter>|undefined
  let paintReef:ReturnType<typeof reefPainter>|undefined
  const redraw=cameraRedraw()
  let surfaceEdgeUntil=-1
  let time=0,holdUntil=-1,launching=false,burstStart=-1
  return (frame:ImageData,pose?:Match,tick=++time,bytes:number[]=[],sample?:number[])=>{
    const panel=readPanel(frame)
    if(redraw(sample?.[6],tick,!!pose,!!panel)&&!layer.hidden)return []
    const demo=!panel&&idleCave(frame)
    // The Spectrum clears the instruments in strips on loss and game over.
    // Hold the last complete picture through a short wipe in either direction.
    if(!panel&&!demo){
      // The title-to-demo wipe takes 71 submissions on the 48K tape.
      if(paintMenu(frame))holdUntil=tick+80
      layer.hidden=tick>holdUntil
      launching=true
      return []
    }
    const sea=panel&&readSurface(frame)
    // At a surface page boundary, overlap with wildlife can obscure the
    // swimmer before the redraw flag arrives. Keep the complete picture
    // across the same 12-frame window, never across a loss or boarding.
    const swimming=sea&&(sample?.[6]===129||sample?.[6]===undefined)
    if(swimming&&!pose&&tick<=surfaceEdgeUntil&&!layer.hidden)return []
    surfaceEdgeUntil=swimming&&pose&&pose.slot<64&&
      (pose.x-pose.left<=64||pose.x-pose.left>=168)?tick+12:-1
    if(panel?.depth===0&&startingDive(frame)){
      launching=true
      if(!layer.hidden)holdUntil=tick+20
      return []
    }
    // At launch the gauges are ready before the deck and jellyfish.
    if(launching&&sea&&!pose&&tick<=holdUntil)return []
    launching=false
    holdUntil=tick+20
    layer.hidden=false
    const depth=demo?3:sea?0:panel?.depth||1
    d.set(frame.data)
    if(pose?.restore){
      const {x,y,w}=pose
      const pixel=(x:number,y:number,c:number)=>{
        const n=(y*320+x)*4
        d[n]=c>>16
        d[n+1]=(c>>8)&255
        d[n+2]=c&255
      }
      pose.restore.forEach((c,n)=>pixel(x+n%w,y+Math.floor(n/w),c))
      const patch=pose.patch??[]
      for(let i=0;i<patch.length;i+=2)pixel(patch[i]%320,Math.floor(patch[i]/320),patch[i+1])
    }
    paintSurface??=surfacePainter(ctx,retro,scale)
    paintReef??=reefPainter(ctx,retro,scale)
    const b=sea?sea.boat??submergedBoat(d,88):demo?undefined:submergedBoat(d)
    const illumination=light(depth,demo?undefined:bytes[1],pose,tick)
    paintSurface.water(tick,illumination,bytes[0])
    if(!sea&&b!==undefined){
      for(let y=24;y<=32;y++)for(let x=Math.max(32,b+7);x<Math.min(224,b+57);x++){
        for(let u=x-b-1;u<=x-b+1;u++){
          if(u>=0&&u<56&&hull[(y-9)*7+(u>>3)]&(128>>(u%8)))d[4*(320*y+x)+3]=0
        }
      }
    }
    // Keep exposed strands for recognition. The painted hull will
    // occlude the bells after the wildlife has been drawn.
    let count=0
    for(let y=24;y<216;y++)for(let x=32;x<224;x++){
      const i=(y*320+x)*4,rgb=d[i]*65536+d[i+1]*256+d[i+2]
      if(!rgb||rgb===0x50c0b0||sea&&b!==undefined&&(rgb===0x2030c0||rgb===0xc040c0||
        (!pose||pose.slot===71)&&y>=88&&rgb===0xe0c010)&&
        vesselInk(x-b,y))d[i+3]=0
      else if(rgb!==0xc04010&&count<foreground.length)
        foreground[count++]=i>>2
    }
    // The diver and the first fish share ink at contact. Identify both
    // before removing either, then leave the swimmer in front.
    const visible=animals(d,!!sea,true,frame.data,demo,!sea&&b!==undefined,sea?b:undefined,pose)
    if(!pose&&sample&&!demo&&(!sea||sample[1]>=10)){
      pose=find.exposed(frame,sample,visible)
    }
    if(!pose)for(const a of visible){
      if(!a.outline.some(n=>!d[4*(a.at+n)+3]))continue
      pose=find.contact(frame,a)
      if(pose)break
    }
    // The loss burst can cancel ink or leave a complete fish underneath.
    // Only recover an unclaimed fish touching the burst in this submission.
    if(pose?.slot===69){
      for(const fish of animals(frame.data)){
        if(fish.kind!=='fish'||fish.x>=pose.x+pose.w||fish.x+fish.w<=pose.x||
          fish.y>=pose.y+pose.h||fish.y+fish.h<=pose.y)continue
        if(!visible.some(a=>a.ink.some(n=>fish.ink.includes(a.at+n-fish.at))))visible.push(fish)
      }
    }
    if(pose&&!pose.restore){
      for(let j=0;j<(pose.visibleRows??pose.h);j++)for(let i=0;i<pose.w;i++)
        d[4*((pose.y+j)*320+pose.x+i)+3]=0
      for(const n of pose.keep??[])
        d[4*((pose.y+Math.floor(n/pose.w))*320+pose.x+n%pose.w)+3]=255
    }
    for(const n of pose?.fringe??[])d[n*4+3]=0
    // The preview has two fixed shell locations and no playable map.
    // Require their actual lid masks just as in the live dive.
    const loot=items(table,d,demo?[0,0,1,10,22,1,13,22]:bytes,pose)
    paintReef(d,illumination,tick,bytes[0],bytes[1],loot)
    for(const a of visible)for(const n of a.ink)d[(a.at+n)*4+3]=0
    for(const item of loot)for(const n of item.ink)d[n*4+3]=0
    // One continuous light across rock and wildlife, even on large
    // animals. Keep the diver, supplies and instruments easy to read.
    const lights=localLights(loot,demo?[]:visible,tick)
    shadeCave(demo?undefined:illumination,pose,tick,lamp=>{
      // Retain the shape of unresolved fragments in the water palette.
      // Never composite the Spectrum screen over the finished picture.
      if(count&&count<foreground.length){
        ctx.save()
        ctx.scale(scale,scale)
        for(let j=0;j<count;j++){
          const n=foreground[j],k=n*4
          if(!d[k+3])continue
          const x=n%320,y=Math.floor(n/320)
          if(demo&&x>=67&&x<181&&y>=108&&y<124){
            d[k+3]=0 // covered by the enhanced demo prompt
            continue
          }
          const rgb=d[k]*65536+d[k+1]*256+d[k+2]
          if(rgb===0xe0c010&&pose&&find.kickInk(pose,x,y)){
            d[k+3]=0
            continue
          }
          const pale=rgb===0xc0c0c0||rgb===0xffffff
          const gold=!pose&&(rgb===0xe0c010||rgb===0xffe850)
          const light=lamp?lamp.lit*Math.max(0,1-Math.hypot(x-lamp.x,y-lamp.y)/110):1
          ctx.fillStyle=gold?'#ffc575':pale?'#c5c2dc':'#8785ae'
          ctx.globalAlpha=gold||pale ? .5+.35*light : .12+.62*light
          ctx.fillRect(x,y,1,1)
        }
        ctx.restore()
      }
      inspect?.(d)
      paintAnimals(visible,tick,pose,lamp,lights)
    })
    paintLoot(loot,tick,lights)
    const lost=pose?.slot===68||pose?.slot===69
    if(lost&&pose){
      if(burstStart<0||tick<burstStart)burstStart=tick
      lossBubbles(ctx,scale,pose,tick-burstStart,sea?88:24)
    }else burstStart=-1
    if(b!==undefined)paintSurface.vessel(b,pose,tick,illumination)
    if(panel)paintPanel(panel)
    else paintIdle()
    if(!pose||lost)return visible
    const {slot,x,y,w,h}=pose
    if(!sprites.has(slot))sprites.set(slot,swimSprite(pose,retro))
    const rows=pose.visibleRows??h
    if(slot<64&&rows===h)breathe(pose,tick,sea?88:24)
    ctx.save()
    if(pose.keep?.length){
      const visible=new Path2D()
      visible.rect(x*scale,y*scale,w*scale,rows*scale)
      for(const n of pose.keep)visible.rect((x+n%w)*scale,(y+Math.floor(n/w))*scale,scale,scale)
      ctx.clip(visible,'evenodd')
    }
    const boarding=slot===70&&sea?.boat!==undefined
    // A hull redraw alternates the seated mask between offsets (0,0)
    // and (-1,1). Keep the artwork on its seat until the roll is underway.
    const seated=slot===71&&sea?.boat!==undefined&&pose.launch&&pose.launch.d<=1
    const drawX=boarding?sea.boat!+56+pose.left:seated?sea.boat!+pose.launch!.seat-6+pose.left:x
    const drawY=boarding?79+pose.top:seated?78+pose.top:y
    ctx.drawImage(sprites.get(slot)!,0,0,w*scale,rows*scale,drawX*scale,drawY*scale,w*scale,rows*scale)
    ctx.restore()
    return visible
  }
}

export function attachDiver(source:HTMLCanvasElement,layer:HTMLCanvasElement,table:Uint8Array){
  const find=tracker(table)
  let paint:((frame:Submission)=>void)|undefined
  const bank=spriteBank()
  const observer=observeFrames(source,layer,playerAddresses,{
    reset:find.reset,
    draw(frame){paint?.(frame)},
    select(index:number){
      layer.hidden=true
      paint=undefined
      if(index<2)find.reset()
      if(!index)return
      if(index===1){
        layer.width=640
        layer.height=480
        layer.style.imageRendering='auto'
        const smooth=smoothFrame(layer.getContext('2d')!)
        paint=({image})=>{smooth(image);layer.hidden=false}
      }else{
        const draw=diverLayer(layer,index===2,table,index===2?bank:undefined,{find})
        paint=({image,bytes,id})=>{
          const sample=bytes.slice(lootAddresses.length,scubaAddresses.length)
          draw(image,find(image,sample),id,bytes.slice(0,lootAddresses.length),sample)
        }
      }
    }
  })
  return {...observer,dispose(){observer.dispose();bank.dispose()}}
}
