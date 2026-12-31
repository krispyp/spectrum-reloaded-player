import {regionHash} from "../frame-signature"
import {materials,type BeltArtwork} from "./miner-artwork"

// Match cyclic shifts by undoing each candidate displacement in turn.
// Never infer the return run from the forward one during a partial copy.
export function conveyor<T>(art:BeltArtwork,draw:(art:BeltArtwork,forward:number,back:number)=>T){
  const cache=new Map<number,T>()
  function phase(frame:ImageData,x:number,y:number){
    const offset=4*(frame.width*y+x)
    for(let step=0;step<4;step++){
      let hash=0
      for(let j=0;j<8;j++){
        const p=offset+4*((j-2*step)&7)
        for(let k=0;k<3;k++)hash=(hash*31+frame.data[p+k])>>>0
      }
      if(hash===art.tread)return step
    }
    return -1
  }
  return (frame:ImageData,x:number,y:number)=>{
    if(regionHash(frame,x,y+1,8,1)!==art.rail || regionHash(frame,x,y+3,8,5)!==art.base)return
    const forward=phase(frame,x,y),back=phase(frame,x,y+2)
    if(forward<0 || back<0)return
    const key=forward*4+back
    let sprite=cache.get(key)
    if(!sprite){
      sprite=draw(art,forward,back)
      cache.set(key,sprite)
    }
    return sprite
  }
}

export function drawBelt({palette,depth}:BeltArtwork,forward:number,back:number){
  const canvas=document.createElement("canvas")
  canvas.width=canvas.height=32
  const c=canvas.getContext("2d")!
  c.scale(4,4)
  const [light,mid,dark]=materials[palette]
  const track=c.createLinearGradient(0,0,0,depth)
  track.addColorStop(0,dark);track.addColorStop(.5,"#131c34");track.addColorStop(1,dark)
  c.fillStyle=track;c.fillRect(0,0,8,depth)
  if(depth>3){
    c.fillStyle=mid;c.fillRect(0,depth-.7,8,.7)
    const r=(depth-2)*.48
    c.fillStyle=dark;c.beginPath();c.arc(4,depth/2+.35,r,0,2*Math.PI);c.fill()
    c.strokeStyle=mid;c.lineWidth=.55;c.stroke()
    c.fillStyle=light;c.beginPath();c.arc(4,depth/2+.35,r*.36,0,2*Math.PI);c.fill()
  }
  for(const [step,y] of [[forward,0],[back,depth-1]]){
    for(const repeat of [0,8]){
      const x=repeat-2*step
      c.fillStyle=mid;c.fillRect(x,y,4,1)
      c.fillStyle=light;c.fillRect(x+.1,y+.04,3.8,.48)
      c.fillStyle=dark;c.fillRect(x+2,y,.35,1)
    }
  }
  return canvas
}
