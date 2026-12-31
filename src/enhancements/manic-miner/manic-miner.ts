import {observeFrames} from '../presentation'
import {graphicsOrder} from "../package"
import { smoothFrame } from "../edge-scale"
import { regionHash } from "../frame-signature"
import { minerRooms } from "./miner-rooms"
import { material, minerAnchor } from "./cavern-art"
import { createModernCavern } from "./modern-cavern"
import { minerMotion } from "./miner-motion"
import { mineBackdrop } from "./miner-backdrop"
import { centralTerrain } from "./central-terrain"
import { centralHazards } from "./central-hazards"
import { centralExit } from "./central-exit"
import { minerPanel } from "./miner-panel"
import { centralBonus } from "./central-bonus"
import { solarBeam } from "./miner-solar"

import { explorerPose, minerScene, panelRoom, roomReset, scenePainter } from "./miner-scenes"

// Original scenery in the negative space behind the live foreground.
function cavern(scale: number) {
  const modern = scale>1
  const c = document.createElement("canvas")
  c.width = 320*scale
  c.height = 240*scale
  const ctx = c.getContext("2d")!
  ctx.scale(scale,scale)
  const light = ctx.createRadialGradient(181, 69, 3, 181, 69, 143)
  light.addColorStop(0, modern ? "#245066" : "#342751")
  light.addColorStop(1, "#090e22")
  ctx.fillStyle = light
  ctx.fillRect(0,0,320,240)
  const rock = (x:number, y:number, w:number, h:number, colour:string) => {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(x-w,y)
    ctx.lineTo(x+w,y)
    ctx.lineTo(x+w*.3,y+h)
    ctx.fill()
  }
  for (let i=0; i<44; i++) {
    const x = 32+i*6
    rock(x,24,11,8+(i*73%39),modern ? "#10273d" : "#191633")
    rock(x,24,8,4+(i*47%23),"#0b1126")
    rock(x,152,16,-10-(i*61%45),modern ? "#12293e" : "#211937")
    rock(x,152,10,-5-(i*31%28),"#0b1022")
  }
  // Distant timber trestle and hanging lamps.
  ctx.fillStyle = "#0c122880"
  ctx.fillRect(32,83,256,3)
  for (let x=46; x<288; x+=32) {
    ctx.fillRect(x,86,4,65)
    for (let j=0; j<17; j++) {
      ctx.fillRect(x+4+j,86+j,2,2)
      ctx.fillRect(x-j-1,86+j,2,2)
    }
  }
  for (const [x,y] of [[64,56],[152,74],[233,48]]) {
    ctx.fillStyle = "#0b1022"
    ctx.fillRect(x,24,1,y-24)
    const halo = ctx.createRadialGradient(x,y,0,x,y,22)
    halo.addColorStop(0,"#ff994878")
    halo.addColorStop(1,"#ff794400")
    ctx.fillStyle = halo
    ctx.fillRect(x-22,y-22,44,44)
    ctx.fillStyle = "#e49b60"
    ctx.fillRect(x-1,y,3,3)
  }
  return c
}

const colours = [
  [0xff4030,0xe77045,0x47baca], [0xc04010,0xcb7393,0x699acd],
  [0xe0c010,0xffce62,0xffbc54], [0xffe850,0xfffa9b,0xffec98],
  [0x40b010,0x62db94,0x91e488], [0x50e010,0xaff974,0xb9ff85],
  [0x50c0b0,0x68deff,0x82faff], [0xc040c0,0xff88df,0xff80cd],
  [0x2030c0,0x797bff,0xaa79ff], [0xc0c0c0,0xfff5dd,0xf4ffff],
]

export const minerViews=graphicsOrder

export function attachCavern(source: HTMLCanvasElement, layer: HTMLCanvasElement) {
  const out = layer.getContext("2d")!
  const result = out.createImageData(320,240)
  const bg = cavern(1).getContext("2d")!.getImageData(0,0,320,240).data
  const modern = createModernCavern(out,cavern(4))
  const motion=minerMotion()
  const scenery=mineBackdrop()
  const backdrop=Object.assign(document.createElement('canvas'),{width:256,height:128})
    .getContext('2d',{willReadFrequently:true})!
  let tick=0,background:Uint8ClampedArray
  function centralBackground(reset:boolean){
    if(reset)tick=0
    if(tick%3===0){
      scenery(backdrop,tick/50)
      background=backdrop.getImageData(0,0,256,128).data
    }
    tick++
    return background
  }
  const terrain=centralTerrain()
  const hazards=centralHazards()
  const exit=centralExit()
  const bonus=centralBonus()
  const palettes = [1,2].map(n => new Map(colours.map(row => [row[0],row[n]])))
  const beam=solarBeam()
  const paintScene=scenePainter(out,modern,bg,motion,beam)
  const smooth=smoothFrame(out)
  let mode:typeof minerViews[number]="Original"
  let lastScene:ReturnType<typeof minerScene>
  let lastPose:ReturnType<typeof minerAnchor>
  let resetFrames=0
  let cleared=false
  // The bonus recolours every tile. Keep one clean submission so that
  // selecting Enhanced halfway through can rebuild the outgoing scene.
  let retained:ImageData|undefined, retainedRoom:number|undefined
  function remember(frame:ImageData,scene:ReturnType<typeof minerScene>){
    if(typeof scene==="number"){
      retained??=out.createImageData(320,240)
      retained.data.set(frame.data)
      retainedRoom=scene
    }else if(scene==="title" || scene==="boot")retainedRoom=undefined
  }
  function fadingPanel(frame:ImageData){
    // The next room is already selected during the blue bonus countdown.
    // Trust the outgoing name and heading while the playfield fades.
    if(mode!=="Retro" || regionHash(frame,32,176,80,8)!==3782503952)return
    const room=panelRoom(frame)
    if(room<0)return
    minerPanel(frame.data,result.data,room)
    out.putImageData(result,0,0,32,152,256,64)
  }
  function present(frame:ImageData){
    const detected=minerScene(frame)
    if(mode==="Smooth"){
      remember(frame,detected)
      smooth(frame)
      layer.hidden=false
      return
    }
    if(mode==="Retro" && lastScene===undefined && retained && retainedRoom!==undefined &&
       typeof detected!=="number" && roomReset(frame,retainedRoom,0,detected,false)){
      paint(retained,retainedRoom)
    }
    remember(frame,detected)
    paint(frame,detected)
  }
  function paint(frame:ImageData,detected:ReturnType<typeof minerScene>){
    const layout=mode==="Retro"?bonus.update(frame,detected):undefined
    const scene=layout ? 0 : detected
    // The game removes the pedestal and copies the title in strips.
    if(lastScene==="boot" && (scene==="loss" || scene===undefined) && resetFrames<4){
      const strip=regionHash(frame,32,152,256,8,true)
      if(strip===3534571168 || strip===779091968){
        out.save()
        out.fillStyle="#090e2080"
        out.fillRect(0,0,layer.width,layer.height)
        out.restore()
        resetFrames++
        return
      }
    }
    // The first cavern's name arrives before the title picture clears.
    if(lastScene==="title" && scene==="loss" && resetFrames<5){
      resetFrames++
      return
    }
    if(typeof lastScene==="number" && roomReset(frame,lastScene,resetFrames,scene,cleared)){
      if(resetFrames<16 && regionHash(frame,32,24,256,128)===0)cleared=true
      // Fade the last complete view while the Spectrum rewrites attributes.
      out.save()
      const scale=mode==="Modern"?4:1
      out.setTransform(scale,0,0,scale,0,0)
      // Stop darkening once the colour sweep ends. The bonus can last
      // several seconds, with the air gauge and score still changing.
      if(resetFrames<24){
        out.fillStyle="#0819540a"
        out.fillRect(32,24,256,128)
      }
      if(resetFrames>=24 && lastScene===19 && regionHash(frame,32,152,256,8,true)===209084544){
        if(mode==="Modern")modern.panel(frame,minerRooms[19])
      }
      out.restore()
      fadingPanel(frame)
      resetFrames++
      lastPose=undefined
      return
    }
    const reset=scene!==lastScene || resetFrames>0
    // The panorama, piano and scrolling message fill all 320 by 240 pixels.
    if(scene!==lastScene)layer.toggleAttribute("data-full-frame",mode==="Retro" && scene==="title")
    cleared=false
    resetFrames=0
    if (reset)lastPose=undefined
    lastScene=scene
    if (scene===undefined) { lastPose=undefined; layer.hidden = true; return }
    const src = layout??frame.data, dst = result.data
    if(!bonus.bridging)dst.set(frame.data)
    const palette = palettes[mode==="Modern"?1:0]
    const minerFrame=scene===18 && mode==="Retro"?beam.read(frame):frame
    lastPose=layout?undefined:explorerPose(scene,mode==="Modern",src,lastPose,minerFrame!==frame?minerFrame.data:undefined)
    if (scene!==0) {
      paintScene(scene,frame,result,mode==="Modern",palette,lastPose,reset,minerFrame)
      if(scene==="loss")fadingPanel(frame)
      layer.hidden=false
      return
    }
    const anchor=lastPose
    const mine=mode==="Retro"?centralBackground(reset):undefined
    for (let y=0; y<240; y++) for (let x=0; x<320; x++) {
      const i = (y*320+x)*4
      if (x<32 || x>=288 || y<24 || y>=216) {
        dst[i]=10; dst[i+1]=12; dst[i+2]=28
      } else if (y<152) {
        const rgb = src[i]*65536 + src[i+1]*256 + src[i+2]
        if (!rgb) {
          const j=mine?4*((y-24)*256+x-32):i
          const paper=mine??bg
          dst[i]=paper[j]; dst[i+1]=paper[j+1]; dst[i+2]=paper[j+2]
        } else {
          const tint=material(rgb,x,y,mode==="Modern",anchor,palette.get(rgb) ?? rgb)
          dst[i]=tint>>16
          dst[i+1]=(tint>>8)&255
          dst[i+2]=tint&255
        }
      }
    }
    if(mine){
      motion(0,frame,dst,anchor,reset,0,mine)
      terrain(src,dst,mine,reset,anchor)
      hazards(src,dst,mine,reset)
      const open=exit(src,dst,reset)
      if(layout)bonus.light(dst,frame.data)
      else bonus.remember(src,open)
      if(!bonus.bridging)minerPanel(frame.data,dst,0)
    }
    if (mode==="Modern") modern.draw(src,result,anchor)
    else out.putImageData(result,0,0)
    layer.hidden = false
  }
  return observeFrames(source,layer,[],{
    inactive(image){remember(image,minerScene(image))},
    reset(){retainedRoom=undefined},
    draw({image}){ present(image) },
    select(index:number) {
      layer.removeAttribute("data-full-frame")
      bonus.clear()
      cleared=false
      resetFrames=0
      lastPose=undefined
      mode = minerViews[index] ?? "Original"
      lastScene=undefined
      const scale = mode==="Modern" ? 4 : mode==="Smooth" ? 2 : 1
      layer.width=320*scale
      layer.height=240*scale
      layer.style.imageRendering = scale>1 ? "auto" : "pixelated"
    }
  })
}
