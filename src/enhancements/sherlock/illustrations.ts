import { smoothFrame } from "../edge-scale"
import { regionHash } from "../frame-signature"
import { observeFrames } from "../presentation"
import { graphicsOrder } from "../package"
import { pictures } from "./bands"
import { addresses } from "./notebook"

export const pictureRoom=0xa00a
const roomIndex=addresses.indexOf(pictureRoom)
const paper=4069523456 // 128 × 8 blank grey pixels
// Bottom edge after ink moves but before the attribute copy (sherlock-scroll).
const movingEdge:Record<number,number>={
  74:3258449920,71:1091649536,89:3962153664,88:2567471104,54:3086073856,
  11:1038319616,62:3258449920,92:4100580352,95:480837632,61:2401880064,12:662257664
}
const starts=new Map<number,{id:number,first:number}[]>()
for(const key of Object.keys(pictures)){
  const id=Number(key)
  pictures[id].forEach((hash,first)=>{
    const list=starts.get(hash)??[]
    list.push({id,first})
    starts.set(hash,list)
  })
}

// The room changes before old artwork scrolls out. Prefer the visible suffix.
// Only use the room while the game has cleared the surrounding prose to draw.
export function pictureReader(){
  let previous=0,rows=0,partial=0,edge=0
  function show(id:number,count:number){
    previous=id
    rows=count
    partial=0
    return {id,height:count*8}
  }
  return (frame:ImageData,room:number)=>{
    const hashes:number[]=[]
    const band=(i:number)=>hashes[i]??=regionHash(frame,160,24+8*i,128,8)
    const id=room===55?54:room
    for(const candidate of starts.get(band(0))??[]){
      const {id:key,first}=candidate
      // A single solid black band is also common outside the game.
      if(first===15 && key!==previous && key!==id)continue
      let i=first+1
      while(i<16 && band(i-first)===pictures[key][i])i++
      if(i===16)return show(key,16-first)
    }
    // A scroll copies ink and attributes over up to two intermediate frames.
    // Require remnants of the old image or its one-line shift for a hold.
    if(previous && partial<2){
      const old=pictures[previous]
      // Sometimes every complete band differs on the second copy frame.
      // The top of the first copy is still present (e.g. west bank 1684).
      if(partial===1 && edge!==paper && band(0)===edge){
        partial++
        return {id:previous,height:rows*8}
      }
      edge=band(0)
      for(let i=rows-1;i>=0;i--){
        const value=band(i)
        if(value!==paper && (value===old[16-rows+i] || value===old[17-rows+i] || value===movingEdge[previous])){
          partial++
          return {id:previous,height:rows*8}
        }
      }
      if(rows<=3 && band(0)!==paper && band(1)===paper){
        partial++
        return {id:previous,height:rows*8}
      }
    }
    if(pictures[id]){
      // No prose on the left or below the square during a new illustration.
      // This also allows a switch into an enhanced mode partway through drawing.
      for(let i=17;i>=0;i--)if(regionHash(frame,32,24+8*i,128,8)!==paper)return show(0,0)
      // The piano legs and cottage path extend one scanline below the square.
      if(band(17)===paper && (band(16)===paper || ((id===61 || id===92) && regionHash(frame,160,153,128,8)===paper))){
        for(let i=15;i>=1;i--)if(band(i)!==paper)return show(id,16)
      }
    }
    return show(0,0)
  }
}

export function prepareSherlock(){
  return prepareIllustrations()
}

// A comparison host can supply a second set. Normal play loads only Enhanced.
export async function prepareIllustrations(alternate?:ReadonlyMap<number,HTMLImageElement>){
  const images=new Map<number,HTMLImageElement>()
  await Promise.all(Object.keys(pictures).map(async id=>{
    const image=new Image()
    image.src="/art/sherlock/"+id+".png"
    try{
      await image.decode()
      images.set(Number(id),image)
    }catch{ /* Keep the source visible if this one illustration is unavailable. */ }
  }))
  return (source:HTMLCanvasElement,layer:HTMLCanvasElement)=>{
    const out=layer.getContext("2d")!
    const smooth=smoothFrame(out)
    let mode:typeof graphicsOrder[number]="Original"
    let last=""
    let read=pictureReader()
    return observeFrames(source,layer,addresses,{
      select(index){
        mode=graphicsOrder[index]
        layer.dataset.partial=String(mode==="Retro" || mode==="Modern")
        const scale=mode==="Modern"?4:2
        layer.width=320*scale
        layer.height=240*scale
        layer.style.imageRendering=mode==="Retro"?"pixelated":""
        out.imageSmoothingEnabled=false
        read=pictureReader()
        last=""
      },
      draw({image,bytes}){
        if(mode==="Smooth"){
          smooth(image)
          layer.hidden=false
          return
        }
        const {id,height}=read(image,bytes[roomIndex])
        const modern=mode==="Modern"
        const art=id && (modern?alternate:images)?.get(id)
        const key=id+"/"+height
        if(art && key!==last){
          const s=modern?4:2
          const h=height*art.height/128
          out.clearRect(160*s,24*s,128*s,129*s)
          out.drawImage(art,0,art.height-h,art.width,h,160*s,24*s,128*s,height*s)
          if(id===61 || id===92){
            out.fillStyle="rgb("+image.data[0]+" "+image.data[1]+" "+image.data[2]+")"
            out.fillRect(160*s,(24+height)*s,128*s,s)
          }
        }
        last=key
        layer.hidden=!art
      }
    })
  }
}
