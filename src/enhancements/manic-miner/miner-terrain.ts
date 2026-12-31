import {artworkFor} from "../artwork"
import {materials,minerArtwork,type TileArtwork} from "./miner-artwork"
import {tileLayer} from "../tile-layer"
import {conveyor,drawBelt} from "./miner-conveyor"
import {cavernObjects} from "./miner-objects"
import {guardianLayer} from "./miner-guardians"
import {regionHash} from "../frame-signature"

type Anchor={x:number,y:number}
// Indexed by intact display signature, then by the number of cleared
// rows (1..7). Arrays include observed split copies with the same top
// edge. Never register the blank cell or infer damage from elapsed time.
// Recheck these RGB signatures with the manic-miner-erosion replay.
export const sinking:Record<number,(number|number[])[]>={
  515662672:[497898320,[4214116688,3232123904,975734432],3659862192,322053120,[2185043456,3212911104],4118874624,3875801088],
  907088336:[[2496088064,4144333264],[3524213200,2562436096],3253273136,3493610496,[3037377024,2301988352],2254690816,3607513088],
  1446703936:[[3928854528,1951445824],[1959256896,1172148224],3796969472,3086688256,[2746007552,797282304],2856108032,2611896320],
  2028961136:[[1894373376,572837232],[1999500656,2700149760],[2611003024,3504033280],[1296631952,2735655936],3052120576,1447333376,2837895168],
  2034563952:[[2085782896,1288981360],516801536,3000451216,[3134235792,2103217152],3931580928,2015923712,3995736064],
  2894143168:[[4185237184,2130796224],4092841984,[2238277632,2709262656],2769186816,2165573632,2183747584,3920486400],
  3104236032:[[2450228224,2707095552],4092699136,[1288814592,8765440],928801280,[19727360,3895492608],2202477056,[3098272256,1482375168]],
  3312393664:[[228508544,154378240],267224512,[930753408,1986660352],[2170761216,1205595584],554725376,221926848,2837895168],
  3685980400:[[3567772672,534997232],[1362887408,1892934656],189268752,[257937680,1202187264],2160704000,1338883584,3616299008],
  4117262416:[[2523961056,3648020560],[3298819664,3639555808],3019160944,[1853421936,395375616],1713962496,3902093824,1576296960],
}
export type TerrainTile=TileArtwork & {drop?:number}
// A Spectrum sprite can add bits to a platform in the platform's ink.
// Accept additions only. A missing support pixel, erosion or different ink
// is independent evidence of change and must keep the submitted picture.
function merged(frame:ImageData,x:number,y:number,reference:number[],paper:number){
  const ink=reference.find(v=>v!==paper)
  if(ink===undefined)return false
  for(let i=0;i<64;i++){
    const p=4*((y+(i>>3))*frame.width+x+(i&7))
    const rgb=frame.data[p]*65536+frame.data[p+1]*256+frame.data[p+2]
    if(rgb!==reference[i] && !(reference[i]===paper && rgb===ink))return false
  }
  return true
}

function sample(frame:ImageData,x:number,y:number){
  return Array.from({length:64},(_,i)=>{
    const p=4*((y+(i>>3))*frame.width+x+(i&7))
    return frame.data[p]*65536+frame.data[p+1]*256+frame.data[p+2]
  })
}

export function terrainPlan(room:number,slots:number[]){
  const roles=slots.map(slot=>"terrain-"+slot)
  const tiles:TerrainTile[]=[]
  for(const role of roles){
    const art=artworkFor(minerArtwork,room,role)
    if(!art || !("signature" in art))continue
    tiles.push(role==='terrain-2'?{...art,drop:0}:art)
    if(role==="terrain-2"){
      sinking[art.signature]?.forEach((stage,i)=>{
        for(const signature of [stage].flat())tiles.push({...art,signature,drop:i+1})
      })
    }
  }
  const belt=artworkFor(minerArtwork,room,"terrain-4")
  return {tiles,belt:belt?.design==="belt"?belt:undefined}
}

export function supportResolver<T>(room:number,paper:number,
  track:((frame:ImageData,x:number,y:number)=>T|undefined)|undefined){
  const fixed=artworkFor(minerArtwork,room,"terrain-1")
  const supports=new Map<number,{sprite:T,pixels:number[]}>()
  const tracks=new Set<number>()
  return (frame:ImageData,anchor?:Anchor)=>(x:number,y:number,sprite:T|undefined)=>{
    const id=y*320+x
    if(sprite){
      if(!supports.has(id) && !tracks.has(id)){
        if(fixed && "signature" in fixed && regionHash(frame,x,y,8,8)===fixed.signature)
          supports.set(id,{sprite,pixels:sample(frame,x,y)})
        else if(track?.(frame,x,y))tracks.add(id)
      }
      return sprite
    }
    if(!anchor || x>anchor.x+6 || x+8<anchor.x-6 || y>=anchor.y+16 || y+8<anchor.y)return
    const support=supports.get(id)
    if(support && merged(frame,x,y,support.pixels,paper))return support.sprite
    if(!track || !tracks.has(id))return
    // Only borrow a phase from a complete cell on this same run.
    for(const side of [-8,8]){
      for(let dx=side;Math.abs(dx)<=24 && tracks.has(id+dx);dx+=side){
        const other=track(frame,x+dx,y)
        if(other && merged(frame,x,y,sample(frame,x+dx,y),paper))return other
      }
    }
  }
}

export function cavernTerrain(){
  const layer=tileLayer(8,{x:32,y:24,width:256,height:128},drawTile)
  let objects:ReturnType<typeof cavernObjects>|undefined
  let guards:ReturnType<typeof guardianLayer>|undefined
  let resolve:((frame:ImageData,anchor?:Anchor)=>Parameters<typeof layer.paint>[2])|undefined
  return {
    enter(room:number,bg:Uint8ClampedArray,paper:number){
      const guard=artworkFor(minerArtwork,room,"guardian")
      guards=guard && "poses" in guard?guardianLayer(guard,paper):undefined
      const {tiles,belt}=terrainPlan(room,[1,2,3,5,6,7])
      const pickup=artworkFor(minerArtwork,room,"pickup")
      const exit=artworkFor(minerArtwork,room,"exit")
      objects=pickup?.design==="pickup" && exit?.design==="exit"?cavernObjects(pickup,exit,layer.backing):undefined
      const track=belt?conveyor(belt,drawBelt):undefined
      layer.reset(tiles,bg,320,240,track)
      resolve=supportResolver(room,paper,track)
    },
    prepare(frame:ImageData,painted:Uint8ClampedArray,bg:Uint8ClampedArray,anchor?:Anchor){
      return guards?.(frame,painted,bg,anchor)
    },
    paint(out:CanvasRenderingContext2D,frame:ImageData,anchor?:Anchor){
      layer.paint(out,frame,resolve?.(frame,anchor))
      objects?.(out,frame)
    }
  }
}

function drawTile(tile:TerrainTile):HTMLCanvasElement{
  const {design,palette,depth:h,drop}=tile
  const canvas=document.createElement("canvas")
  canvas.width=canvas.height=32
  const c=canvas.getContext("2d")!
  c.scale(4,4)
  if(drop){
    // Shift the finished tile so strokes clipped at its top stay clipped.
    c.drawImage(drawTile({...tile,drop:0}),0,drop,8,8)
    return canvas
  }
  const [light,mid,dark]=materials[palette]
  const shade="#10182f"
  const line=(color:string,width:number,...points:number[])=>{
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  const bar=(x:number,y:number,w:number,d:number,r=.4)=>{
    const g=c.createLinearGradient(0,y,0,y+d)
    g.addColorStop(0,light);g.addColorStop(.32,mid);g.addColorStop(1,dark)
    c.fillStyle=g
    c.beginPath();c.roundRect(x,y,w,d,r);c.fill()
    line("#ffffff60",.32,x+r,y+.35,x+w-r,y+.35)
  }
  const stud=(x:number,y:number)=>{
    c.fillStyle=dark
    c.beginPath();c.arc(x,y,.66,0,2*Math.PI);c.fill()
    c.fillStyle=light;c.fillRect(x-.35,y-.45,.48,.48)
  }
  const fill=(color:string)=>{c.fillStyle=color;c.fillRect(0,0,8,h)}
  const jewel=(x:number,y:number,r:number)=>{
    c.fillStyle=dark;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    c.fillStyle=mid;c.beginPath();c.arc(x,y-.25,r*.82,0,Math.PI*2);c.fill()
    c.fillStyle=light;c.beginPath();c.arc(x-.35,y-.6,r*.32,0,Math.PI*2);c.fill()
  }
  switch(design){
    case "lever":
      line(mid,1,0,0,1,3,4,5,7,3,8,0)
      line(light,1,4,4,2,7.5)
      bar(0,0,8,1)
      jewel(4,4,1.2)
      break
    case "frame":
      for(const x of [0,7])bar(x,0,1,8)
      bar(0,0,8,1)
      break
    case "post":
      bar(3,1,2,7)
      bar(0,0,8,2)
      stud(4,1)
      break
    case "thorn":
      line(dark,1.25,3.5,8,3.5,3,1.5,.3)
      line(mid,.95,3.5,8,3.5,3,1.5,.3)
      line(light,.65,3.3,3,5.45,.2)
      line(mid,1,3.6,6.9,1.3,5.5,.4,2.6)
      line(light,.7,3.5,6,6,5.1,7.6,3.4)
      line(mid,.85,5.9,5.3,5.1,3.8)
      line(light,.6,.9,4.6,2.2,3.7)
      break
    case "icicle":
    case "shard":{
      const wide=design==="icicle"
      const gradient=c.createLinearGradient(1,0,7,1)
      gradient.addColorStop(0,dark);gradient.addColorStop(.45,light);gradient.addColorStop(1,mid)
      c.fillStyle=gradient
      c.beginPath();c.moveTo(wide?0:1,0);c.lineTo(wide?8:7,0)
      c.lineTo(4.5,8);c.lineTo(3.6,3)
      if(wide)c.lineTo(1.6,5.8)
      c.closePath();c.fill()
      line(light,.48,1,.36,6.5,.36)
      break
    }
    case "wire":
      line(mid,.96,3.5,0,3.5,8)
      line(light,.35,3.25,0,3.25,8)
      break
    case "pendant":
    case "spider":{
      const y=design==="spider"?3.6:5
      line(mid,.8,3.5,0,3.5,y)
      for(const s of [-1,1]){
        line(mid,.8,3.5,y,3.5+s*2.35,y-1.6,3.5+s*3.15,y-2.6)
        line(light,.63,3.5,y,3.5+s*2.2,y+.4,3.5+s*2.9,7.6)
        line(mid,.72,3.5,y,3.5+s*3.15,y)
      }
      jewel(3.5,y,1.9)
      break
    }
    case "gear":
    case "spark":
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        line(i%2?mid:light,design==="spark"?.78:1.6,4,4,4+4*Math.cos(a),4+4*Math.sin(a))
      }
      jewel(4,4,2.65);stud(4,4)
      break
    case "vine":
      line(mid,1.15,1,0,4,2,3,5,6,8)
      for(let i=0;i<4;i++){
        const x=i%2?5.8:2.1,y=i*1.65+1.5
        c.fillStyle=mid;c.beginPath();c.ellipse(x,y,2,.95,i%2?-.6:.6,0,Math.PI*2);c.fill()
        line(light,.4,x-.65,y-.42,x+.5,y)
      }
      break
    case "spikes":
      bar(0,6.4,8,1.6)
      for(const x of [1.5,5.5]){
        line(mid,1.25,x,0,x,7)
        line(light,.65,x-.25,.35,x-.25,6)
        line(mid,1.2,x-1.1,6.5,x+1,6.5)
      }
      break
    case "coil":
      for(const y of [2,5])line(mid,1.2,.25,y,2,y+1.6,4,y-1.4,6,y+1.6,7.75,y)
      line(light,.55,.5,4,7.5,4)
      jewel(4,4,1.55)
      break
    case "shelf":
      bar(.03,0,7.94,h,.65)
      line(dark,.4,0,h-1,8,h-1)
      stud(4,2.8)
      break
    case "fracture":
      bar(.08,0,7.84,h-.65,.65)
      line(dark,.85,1,h-1,3,h-.45,5,h-1,7,h-1.25)
      line(shade,.68,4.9,0,3.2,2.3,5,3.4,3.8,h-.6)
      line(light,.32,5.35,.2,3.8,2.2,5.42,3.24)
      line(dark,.48,3.45,2.4,1.4,2)
      break
    case "brick":
      fill(dark)
      bar(.12,0,7.76,3.8)
      for(const x of [.12,4.12])bar(x,4,3.76,3.8)
      break
    case "grate":
    case "truss":
      for(const x of [0,4]){
        line(dark,1.4,x,h-1,x+4,1)
        line(mid,.8,x,h-1.4,x+4,1)
        if(design==="grate")line(light,.65,x,1,x+4,h-1)
      }
      bar(0,0,8,1.65,.12)
      bar(0,h-1.65,8,1.65,.12)
      break
    case "mesh":
      for(const x of [-8,0,8]){
        line(dark,.9,x,0,x+8,8)
        line(mid,.8,x,8,x+8,0)
      }
      line(mid,.7,0,.45,8,.45)
      line(light,.42,3.5,4,4.5,4)
      break
    case "branch":
      line(dark,1.8,0,2,3,2,6,3,8,2)
      line(mid,1.35,0,1,4,1,6,2,8,1)
      line(light,.45,1,.5,4,.35,6,1.3)
      line(mid,.85,4,2,5,4,6,h-.25)
      for(const [x,y] of [[2,2],[5,4]]){
        c.fillStyle=mid;c.beginPath();c.ellipse(x,y,1.5,.72,-.6,0,2*Math.PI);c.fill()
        line(light,.35,x-.8,y+.5,x+.3,y-.2)
      }
      break
    case "bracket":
      bar(0,0,8,1.65)
      line(mid,1.45,7.2,1,7.2,8)
      line(dark,1.5,.5,1,7,7.4)
      line(light,.6,.5,1,7,7.4)
      stud(6.9,1.1)
      break
    case "cross":
      fill(palette==="ice"?shade:"#26337e")
      line(mid,1.25,0,0,8,8)
      line(light,1.25,8,0,0,8)
      stud(4,4)
      break
    case "pipes":
    case "trunk":
      fill(dark)
      for(const x of [1,5]){
        const bend=design==="trunk"?1.3:0
        line(mid,2.55,x,0,x+bend,4,x,8)
        line(light,.5,x-.5,0,x+bend-.5,4,x-.5,8)
      }
      break
    case "check":
      fill("#e8dfac")
      for(let y=0;y<4;y++)for(let x=y%2;x<4;x+=2)bar(x*2,y*2,2,2,.1)
      break
    case "panel":
      fill(dark)
      bar(.16,.16,7.68,7.68,.8)
      for(const n of [1.5,6.5])stud(n,n)
      line(dark,.4,2,5,4,3,5,3)
      break
    case "ladder":
      fill(dark)
      for(const x of [0,6.5])bar(x,0,1.5,8,.15)
      for(const y of [0,4])bar(1,y,6,1.8,.2)
      break
  }
  return canvas
}
