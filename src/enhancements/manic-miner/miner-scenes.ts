import {drawMinerTitle,titlePicture} from './miner-title'
import {finalRoof} from './miner-surface'
import {homecoming} from './miner-home'
import {cavernScenery} from "./miner-scenery"
import {plane} from "./cold-backdrop"
import {eugene} from "./miner-eugene"
import {minerPanel} from "./miner-panel"
import {alpha,packedInk} from "./miner-pixels"
import {pixelObjects} from "./object-pixels"
import {guardianLayer} from "./miner-guardians"
import {guardianPixels} from "./guardian-pixels"
import {pixelTerrain} from "./terrain-pixels"
import {landscape} from "./miner-landscape"
import {coldRoom} from "./cold-room"
import {bootSole,drawBoot} from "./miner-boot"
import {gameOver} from "./miner-game-over"
import {minerAnchor,sharedMiner} from "./cavern-art"
import {minerInk,type minerMotion} from "./miner-motion"
import {artworkFor} from "../artwork"
import {minerArtwork} from "./miner-artwork"
import {cavernTerrain} from "./miner-terrain"
import type {createModernCavern} from "./modern-cavern"
import {edgeScale} from "../edge-scale"
import {minerRooms} from "./miner-rooms"
import {regionHash} from "../frame-signature"

// Name strip, corner tile, paper colour, distant light, scenery.
// Index follows the starting cavern selector. Only the last room is asymmetric.
const rooms = [
  [1305396448,3146629888,0,"",""],
  [695568576,3146629888,0x2030c0,"#235891","ice"],
  [3246377760,2874903552,0,"#3c355e","arches"],
  [1403906400,1993346176,0,"#225052","mine"],
  [3026064160,2748055680,0xc04010,"#83372d","arches"],
  [2123368256,3916652544,0,"#394755","mine"],
  [166966112,713218048,0,"#344979","arches"],
  [1704251936,1542424512,0,"#622e39","mine"],
  [3130578016,1811775488,0,"#3d2e69","stars"],
  [3284155136,3371294272,0,"#185049","forest"],
  [2067131360,3377545216,0,"#433260","mine"],
  [4045763904,813758088,0,"#185060","mine"],
  [713059072,1811775488,0,"#404954","mine"],
  [1597623808,399561788,0x2030c0,"#293e99","stars"],
  [2013468864,3377545216,0,"#634336","arches"],
  [1273782240,3551658477,0,"#493460","ice"],
  [3762462848,1160761728,0,"#264757","mine"],
  [3485209088,3427307520,0,"#512c59","stars"],
  [1638944000,3146629888,0x40b010,"#316537","stars"],
  [209084544,1281204928,0,"#273851","forest"],
] as const
export type Scene = number | "title" | "boot" | "loss"

// During air conversion all the wall patterns survive in blue on black.
// Both corners agree until the next field replaces the outgoing bitmap.
function bonusWalls(frame:ImageData,room:number){
  if(room===19)return regionHash(frame,32,24,8,8)===2361429344 && regionHash(frame,280,24,8,8)===0
  let blue=0
  for(let y=24;y<32;y++)for(let x=32;x<40;x++){
    const i=4*(320*y+x)
    const colour=ink(frame.data,i)
    if(colour!==ink(frame.data,i+248*4))return false
    if(colour===0x2030c0)blue++
    else if(colour!==0)return false
  }
  return blue>0 && blue<64
}

// The tour recolours the outgoing picture for longer than a life reset.
// Its corners can briefly look normal again before the next name arrives.
export function roomReset(frame:ImageData,room:number,elapsed:number,scene:Scene|undefined,cleared:boolean){
  if(elapsed>=240 || scene==="boot" || scene==="title")return false
  if(typeof scene==="number" && (scene!==room || elapsed<15 || cleared))return false
  const strip=regionHash(frame,32,152,256,8,true)
  const score=regionHash(frame,32,176,80,8)===3782503952
  // The next name precedes the new wall colours, sometimes by a
  // partially copied tile. A confirmed new scene already returned above.
  if(score && strip===rooms[(room+1)%rooms.length][0])return true
  if(bonusWalls(frame,room))return !score || strip===rooms[room][0]
  if(elapsed>=40)return false
  if(score && strip===rooms[room][0])return true
  if(elapsed<16)return elapsed>0 && regionHash(frame,32,24,256,128)===0
  return elapsed>=26 && elapsed<=34 && !score
}

export function explorerPose(scene:Scene,modern:boolean,src:Uint8ClampedArray,previous:ReturnType<typeof minerAnchor>,solar?:Uint8ClampedArray){
  if(typeof scene!=="number")return
  if(modern && artworkFor(minerArtwork,scene,"miner")?.design!=="explorer")return
  const paper=rooms[scene][2]
  if(scene<2)return minerAnchor(src,previous,paper)
  // The solar beam gives adjacent guardians the same ink as Willy.
  return sharedMiner(src,previous,paper) ?? (solar && sharedMiner(solar,previous,paper,0))
}

function pedestal(frame:ImageData) {
  // Visible before the shaft has descended eight rows. Ignore the
  // paper colour cycling behind the white plinth.
  let hash=0
  for(let y=136;y<152;y++)for(let x=152;x<168;x++){
    const i=4*(320*y+x)
    hash=(31*hash+Number(frame.data[i]+frame.data[i+1]+frame.data[i+2]===765))>>>0
  }
  return hash===3736058848
}

function shaft(frame:ImageData) {
  // White checked piston against a changing paper colour.
  for(let y=24;y<32;y++) for(let x=154;x<162;x++) {
    const i=(y*320+x)*4
    const white=frame.data[i]+frame.data[i+1]+frame.data[i+2]===765
    if(white!==(x===154 || x===161 || (x+y)%2===0))return false
  }
  return true
}
export function panelRoom(frame:ImageData){
  const strip=regionHash(frame,32,152,256,8,true)
  return rooms.findIndex(r=>r[0]===strip)
}

export function minerScene(frame: ImageData):Scene|undefined {
  if(frame.width!==320 || frame.height!==240)return
  const strip=regionHash(frame,32,152,256,8,true)
  const room=rooms.findIndex(r=>r[0]===strip)
  if(room>=0) {
    if(shaft(frame) || pedestal(frame))return "boot"
    const corner=rooms[room][1]
    if(regionHash(frame,32,24,8,8)===corner &&
       regionHash(frame,280,24,8,8)===(room===19?1844641792:corner))return room
  }
  // Death recolours the walls, then clears them. During the HUD copy
  // even the score heading disappears for a frame. Require the cleared
  // field or the intact score heading alongside a recognised name.
  if((room===0 || strip===3570262656 || strip===3534571168) &&
     (regionHash(frame,32,176,80,8)===3782503952 ||
      regionHash(frame,32,24,256,128)===0))return "loss"
  // The small figure to the right starts walking during the title music.
  if(regionHash(frame,32,96,144,16)===1792569600 &&
     regionHash(frame,32,120,256,8)===3589294112)return "title"
}

export function backdrop(scene:Scene) {
  const canvas=document.createElement("canvas")
  canvas.width=320
  canvas.height=240
  const c=canvas.getContext("2d")!
  const [, , ,light,theme]=typeof scene==="number" ? rooms[scene] :
    [0,0,0,scene==="boot"?"#70273d":"#39396a","stars"]
  const glow=c.createRadialGradient(152,72,2,152,72,152)
  glow.addColorStop(0,light)
  glow.addColorStop(1,"#080e21")
  c.fillStyle=glow
  c.fillRect(0,0,320,240)
  c.fillStyle="#060d2366"
  c.strokeStyle="#060d2377"
  c.lineWidth=3
  if(theme==="stars"){
    c.fillStyle="#c1e5ff59"
    for(let i=0;i<100;i++) c.fillRect(32+i*71%256,24+i*i*19%127,1,1)
  }else if(theme==="ice"){
    for(let i=0;i<42;i++){
      const x=32+6*i
      const h=12+i*67%46
      c.beginPath()
      c.moveTo(x-8,24);c.lineTo(x+8,24);c.lineTo(x+2,24+h);c.fill()
      c.fillStyle=i%2?"#0a183c66":"#89daff24"
    }
  }else for(let x=36;x<288;x+=44){
    c.fillRect(x,24,6,128)
    c.beginPath()
    if(theme==="arches")c.arc(x+25,74,22,Math.PI,2*Math.PI)
    else {
      c.moveTo(x,theme==="forest"?70:115);c.lineTo(x+44,40)
      c.moveTo(x+44,115);c.lineTo(x,40)
    }
    c.stroke()
    if(theme==="forest"){
      c.beginPath();c.arc(x+10,36,27,0,Math.PI*2);c.fill()
    }else c.fillRect(x,40,44,4)
  }
  return c.getImageData(0,0,320,240).data
}

const ink=(p:Uint8ClampedArray,i:number)=>p[i]*65536+p[i+1]*256+p[i+2]

// The panel replaces rows 152–215. Compare one complete pixel at a time
// in the playfield and only unpack foreground ink for edge shading.
function paintPlayfield(frame:ImageData,dst:Uint8ClampedArray,bg:Uint8ClampedArray,
  paper:number,palette:Map<number,number>,cutaway:boolean){
  const src=new Uint32Array(frame.data.buffer,frame.data.byteOffset,320*240)
  const out=new Uint32Array(dst.buffer),back=new Uint32Array(bg.buffer)
  const blank=packedInk(paper)
  out.fill(alpha|packedInk(0x090e20))
  for(let y=24;y<152;y++)for(let x=32;x<288;x++){
    const p=y*320+x
    const pixel=src[p]&~alpha
    if(pixel===blank || (cutaway && y<24+finalRoof(x-32))){
      out[p]=back[p]|alpha
    }else if(!pixel){
      out[p]=alpha|packedInk(0x090d1c)
    }else{
      const rgb=ink(frame.data,p*4)
      const colour=palette.get(rgb)??rgb
      const gain=(src[p-320]&~alpha)!==pixel ? 1.16 : (src[p+320]&~alpha)!==pixel ? .8 : 1
      dst[p*4]=(colour>>16)*gain
      dst[p*4+1]=((colour>>8)&255)*gain
      dst[p*4+2]=(colour&255)*gain
    }
  }
}

function endingEmblem(c:CanvasRenderingContext2D){
  c.save()
  c.translate(184,64)
  c.fillStyle="#101631"
  c.fillRect(0,0,16,16)
  const path=(d:string,fill:string)=>{c.fillStyle=fill;c.fill(new Path2D(d))}
  path("M0 5Q2 2 5 2L10 0L9 2L12 4L16 1L15 4L16 7L12 5Q6 10 0 6L3 5Z","#45d9eb")
  path("M2 4Q6 1 11 4L6 3.4L5 5Z","#d3ffff")
  path("M3 3H4.5V4.5H3ZM6 4L9 5L6 6Z","#144569")
  path("M7 10H14L16 12L14 14H7Z","#fffbe6")
  path("M7 12H16L14 14H7Z","#8ba8d1")
  path("M7 9H8V16H7V13H4L3 14L1 13V11L3 10L4 11H7Z","#ffbe40")
  path("M2 11H3V12H2ZM7 9H8V11H7Z","#fff8c5")
  c.restore()
}
export function scenePainter(out:CanvasRenderingContext2D,art:ReturnType<typeof createModernCavern>,
  cavern:Uint8ClampedArray,motion:ReturnType<typeof minerMotion>,beam:ReturnType<typeof import('./miner-solar').solarBeam>) {
  const valley=[landscape(1),landscape(4)]
  const press=gameOver()
  let homeFrame=0
  const scale=edgeScale(320,240)
  const terrain=cavernTerrain()
  let guards:ReturnType<typeof guardianLayer>|undefined
  let objects:ReturnType<typeof pixelObjects>|undefined
  let surfaces:ReturnType<typeof pixelTerrain>|undefined
  const sky=plane().getContext('2d',{willReadFrequently:true})!
  let scenery:ReturnType<typeof cavernScenery>|undefined
  let inventor:ReturnType<typeof eugene>|undefined
  let tick=0
  let frozen:ReturnType<typeof coldRoom>|undefined
  let terrainRoom:number|undefined
  let previous:Scene|undefined, bg:Uint8ClampedArray
  return (scene:Scene,frame:ImageData,result:ImageData,modern:boolean,palette:Map<number,number>,anchor:ReturnType<typeof minerAnchor>,reset:boolean,minerFrame:ImageData)=>{
    if(reset || !modern || typeof scene!=="number")terrainRoom=undefined
    if(previous!==scene || reset){
      const animated=!modern && typeof scene==='number' && scene>=2
      scenery=animated?cavernScenery(scene+1):undefined
      inventor=!modern && scene===4?eugene():undefined
      tick=0
      bg=animated?new Uint8ClampedArray(320*240*4):scene==="loss"?cavern:backdrop(scene)
      previous=scene
    }
    if(scene==='title' && !modern && drawMinerTitle(out,frame,tick++))return
    // Refresh the shared backing plane before masking actors and terrain.
    // The original picture supplies all non-paper pixels, including the garden.
    if(scenery && tick++%3===0){
      scenery(sky,(tick-1)/50)
      const pixels=sky.getImageData(0,0,256,128).data
      for(let y=0;y<128;y++)bg.set(pixels.subarray(y*1024,(y+1)*1024),4*((y+24)*320+32))
    }
    const src=frame.data,dst=result.data
    const cutaway=!modern && scene===19 && !!titlePicture()
    const garden=cutaway && regionHash(frame,184,32,16,24)===720719296 &&
      regionHash(frame,184,64,16,16)===1920049754
    if(reset || !garden)homeFrame=0
    const sole=scene==="boot" && pedestal(frame)?bootSole(frame):undefined
    if(!modern && sole!==undefined){
      const room=panelRoom(frame)
      if(room>=0){
        new Uint32Array(dst.buffer).fill(0xff200e09)
        for(let y=24;y<152;y++){
          const start=4*(320*y+32)
          dst.set(bg.subarray(start,start+1024),start)
        }
        minerPanel(src,dst,room)
        out.putImageData(result,0,0)
        press(out,frame,sole,reset)
        return
      }
    }
    const paper=typeof scene==="number"?rooms[scene][2]:scene==="boot"?ink(src,4*(24*320+32)):0
    const playerInk=(rgb:number,x:number,y:number)=>anchor && typeof scene==="number" &&
      (scene===1?Math.abs(x-anchor.x)<=8:x>=anchor.x-5 && x<=anchor.x+6) &&
      y>=anchor.y && y<anchor.y+16 &&
        minerInk(scene,anchor,x,y,rgb)
    let left=288,right=0,boot=288,toe=0
    if(!modern && typeof scene==="number")paintPlayfield(frame,dst,bg,paper,palette,cutaway)
    else for(let y=0;y<240;y++)for(let x=0;x<320;x++){
      const i=4*(y*320+x)
      const rgb=ink(src,i)
      let colour=palette.get(rgb)??rgb
      if(x<32||x>=288||y<24||y>=216)colour=0x090e20
      else if(sole!==undefined && y<152)colour=ink(bg,i)
      else if(scene!=="title" && y>=152){
        colour=!rgb?0x0c1225:y<160?0xffd374:colour
      }else if(modern && anchor && playerInk(rgb,x,y)){
        left=Math.min(left,x);right=Math.max(right,x)
        if(y>=anchor.y+13){boot=Math.min(boot,x);toe=Math.max(toe,x)}
        colour=ink(bg,i)
      }else if(rgb===paper && (scene!=="title"||y>=168)){
        colour=ink(bg,i)
      }else if(scene==="title" && y>=92 && y<136 && rgb===0xc04010)colour=0x8b3852
      else if(!rgb)colour=0x090d1c
      else {
        // Shade edges within the live mask, retaining one-pixel hazards.
        const gain=ink(src,i-1280)!==rgb?1.16:ink(src,i+1280)!==rgb ? .8 : 1
        dst[i]=(colour>>16)*gain;dst[i+1]=((colour>>8)&255)*gain;dst[i+2]=(colour&255)*gain
        continue
      }
      dst[i]=colour>>16;dst[i+1]=(colour>>8)&255;dst[i+2]=colour&255
    }
    if(!modern){
      if(reset){
        const art=typeof scene==='number'?artworkFor(minerArtwork,scene,'guardian'):undefined
        guards=art && 'poses' in art?guardianLayer(art,paper,guardianPixels):undefined
        objects=typeof scene==='number'?pixelObjects(scene):undefined
        surfaces=typeof scene==='number'?pixelTerrain(scene,paper):undefined
      }
      const background=scene===1?(frozen??=coldRoom())(frame,dst,reset):bg
      // Clear patrol ink before restoring the suit. Contact can give
      // Willy and the guardian the same ink for several presentations.
      const patrol=guards?.(frame,dst,background,anchor)
      if(scene===18)beam.paint(src,dst,background,tick)
      if(typeof scene==='number' && !garden)motion(scene,minerFrame,dst,anchor,reset,paper,background)
      // A platform owns its whole cell, including holes that look like
      // paper to the miner's lamp while the helmet passes behind it.
      inventor?.(src,dst,background)
      objects?.(frame,dst)
      surfaces?.(frame,dst,background,anchor)
      if(typeof scene==="number")minerPanel(src,dst,scene)
      out.putImageData(result,0,0)
      patrol?.(out)
      if(garden)homecoming(out,homeFrame++)
      if(scene==="title")out.drawImage(valley[0],32,24)
      return
    }
    if(typeof scene==="number" && terrainRoom!==scene){
      terrain.enter(scene,bg,paper)
      terrainRoom=scene
    }
    const actors=typeof scene==="number"?terrain.prepare(frame,dst,bg,anchor):undefined
    const stock=scale(src,result)
    out.save()
    out.setTransform(4,0,0,4,0,0)
    out.imageSmoothingEnabled=true
    out.drawImage(stock,0,0,320,240)
    let emerged=false
    if(scene===19){
      // Willy emerges into the garden during the ending. Only replace
      // that changed panorama with both the surface and doorway present.
      const ending=regionHash(frame,184,32,16,24)===720719296 &&
        regionHash(frame,184,64,16,16)===1920049754
      if(ending && regionHash(frame,32,24,152,40)===695758480 &&
         regionHash(frame,200,24,88,40)===1820456128){
        out.drawImage(valley[1],0,0,1024,160,32,24,256,40)
        emerged=true
        art.explorer(194,40,1,3,10)
        endingEmblem(out)
      }else if(regionHash(frame,32,24,256,40)===1197646912)
        out.drawImage(valley[1],0,0,1024,160,32,24,256,40)
      for(const [x,y,w,h,hash] of [[32,64,152,24,3603088432],
        [200,64,8,24,1368379024],[280,64,8,24,1457800256]]){
        if(regionHash(frame,x,y,w,h)===hash)
          out.drawImage(valley[1],(x-32)*4,(y-24)*4,w*4,h*4,x,y,w,h)
      }
    }
    if(!emerged && anchor && right>left){
      // Keep the moving penguin, the conveyor and platforms in front.
      const mask=new Path2D()
      const centre=(left+right+1)/2
      art.headlight(centre,anchor.y,anchor.direction)
      for(let y=anchor.y;y<anchor.y+16;y++)for(let x=left-5;x<=right+5;x++){
        const rgb=ink(src,4*(320*y+x))
        if(rgb===paper || playerInk(rgb,x,y))mask.rect(x,y,1,1)
      }
      out.save()
      out.clip(mask)
      out.lineCap="round";out.lineJoin="round"
      art.explorer(centre,anchor.y,anchor.direction,Math.max(1,Math.min(3.4,Math.max(centre-boot-1,toe-centre))),right-left+1)
      out.restore()
    }
    if(typeof scene==="number"){
      terrain.paint(out,frame,anchor)
      actors?.(out)
      art.panel(frame,minerRooms[scene])
    }
    if(scene==="loss")art.panel(frame,minerRooms[0],true)
    if(scene==="boot"){
      if(sole!==undefined)drawBoot(out,frame,sole,art.explorer)
      art.panel(frame,minerRooms[panelRoom(frame)])
    }
    if(scene==="title"){
      out.drawImage(valley[1],32,24,256,68)
      const band=out.createLinearGradient(0,92,0,136)
      band.addColorStop(0,"#412541");band.addColorStop(1,"#131830")
      out.fillStyle=band;out.fillRect(32,92,256,44)
      // Original layout in 320×240 coordinates. Fit the ink itself,
      // independent of the operating system's fallback font metrics.
      function lettering(text:string,x:number,y:number,w:number,h:number,colour:string){
        const m=out.measureText(text)
        out.save()
        out.translate(x,y)
        out.scale(w/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
        out.fillStyle=colour
        out.fillText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)
        out.restore()
      }
      out.textAlign="left"
      out.textBaseline="alphabetic"
      out.font="bold 32px 'Times New Roman', serif"
      const ivory="#fff1d1",gold="#ffcb58"
      lettering("MANIC",50,98,54,10,ivory)
      lettering("MINER",120,98,55,10,ivory)
      out.strokeStyle=ivory
      out.lineWidth=.85
      out.stroke(new Path2D("M54 98C38 96 46 107 48 101M53 99C49 103 46 111 42 108C39 106 43 104 44 106M124 98C109 96 116 107 118 101M124 98L119 108M46 109.5H172M173 107C182 114 185 103 179 105Q177 107 181 109.5H188"))
      out.font="bold 24px sans-serif"
      lettering("STARRING",206,98,44,5,"#ffa781")
      lettering("MINER WILLY",200,104,56,5,gold)
      lettering("PRESS",80,120,39,8,ivory)
      lettering("ENTER",128,120,39,8,gold)
      lettering("TO START",176,120,63,8,ivory)
      // Follow the title's own walking cycle, including the stationary intro.
      let left=280,right=263
      for(let x=264;x<280;x++)for(let y=96;y<112;y++){
        if(ink(src,4*(320*y+x))===0xc04010)continue
        left=Math.min(left,x);right=Math.max(right,x)
      }
      if(left<right)art.explorer((left+right+1)/2,96,1,2,right-left+1)
    }
    out.restore()
  }
}
