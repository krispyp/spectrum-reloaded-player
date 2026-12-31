import {materials,shapes,type Pickup,type Exit} from "./miner-artwork"
import {regionHash} from "../frame-signature"

const inks=new Map<number,keyof typeof materials>([
  [0x40b010,"leaf"],[0x50c0b0,"ice"],[0xe0c010,"amber"],[0xc040c0,"rose"]
])
export function pickupInk(frame:ImageData,x:number,y:number,item:Pickup){
  let ink=0,hash=0
  for(let j=0;j<8;j++){
    let p=((y+j)*frame.width+x)*4
    for(let i=0;i<8;i++,p+=4){
      const rgb=frame.data[p]*65536+frame.data[p+1]*256+frame.data[p+2]
      const on=rgb!==item.paper
      if(on){
        if(ink && ink!==rgb || !inks.has(rgb))return
        ink=rgb
      }
      hash=(hash*31+Number(on))>>>0
    }
  }
  if(hash===shapes[item.shape])return inks.get(ink)
}

const icons:Record<Pickup["shape"],string>={
  key:"M3.7 3.7L7.4 7M5 4.9L4 6.1M6.6 6.3L5.6 7.4M1 4Q0 3 2 1C4 -1 6 2 3.7 3.7Q2 5.2 1 4Z",
  flake:"M.6 2L2 .6L5.7 3.8L4 5.7ZM.6 3.7L3.6 .6M2.3 5.3L5 2.6M4.7 4.7L7.5 7.5",
  cube:"M.6 3.6H4.4V7.4H.6ZM.6 3.6L3.5 .6H7.4V4.4L4.4 7.4M4.4 3.6L7.4 .6",
  arrow:"M.6 .6L7.4 7.4L5 7L2.4 3L.6 .6ZM.6 7.4Q1 5 3.5 3.5T7 3.5",
  fruit:"M4 3L4.6 .5M4 3C-1 1.3 1 7.5 3.6 7.4C8.3 8 8.7 1 4 3ZM5 4L6 5",
  coin:"M4 .6A3.4 3.4 0 1 0 4 7.4A3.4 3.4 0 1 0 4 .6M3.5 1V7M5.2 2V6",
  ring:"M4 .6A3.4 3.4 0 1 0 4 7.4A3.4 3.4 0 1 0 4 .6M3 4L4 3L5 4L4 5Z",
  core:"M.7 .5V7.5M2.6 .5V7.5M4.5 .5V7.5M6.4 .5V7.5M.6 2.5H6.5V5.5H.6ZM1 4H6",
  bag:"M3 2L1.6 .6H5.6L4.4 2C9 6 7 7.4 4 7.4S-1 6 3 2ZM2.6 2H5M4 4L5 5L4 6",
  links:"M.6 4.6H3.4V7.4H.6ZM2.5 2.5H5.5V5.5H2.5ZM4.6 .6H7.4V3.4H4.6Z"
}

function sprite(size:number,palette:keyof typeof materials,panel:string){
  const canvas=document.createElement("canvas")
  canvas.width=canvas.height=size*4
  const c=canvas.getContext("2d")!
  c.scale(4,4)
  const [light,mid,dark]=materials[palette]
  const g=c.createLinearGradient(0,0,size*.3,size)
  g.addColorStop(0,light);g.addColorStop(.4,mid);g.addColorStop(.65,light);g.addColorStop(1,mid)
  c.fillStyle=panel;c.fillRect(0,0,size,size)
  c.lineJoin=c.lineCap="round"
  function etch(d:string,width=1.1){
    const path=new Path2D(d)
    c.strokeStyle=dark;c.lineWidth=width+.6;c.stroke(path)
    c.strokeStyle=g;c.lineWidth=width;c.stroke(path)
  }
  return {canvas,c,etch}
}

function portal({trim,panel,motif}:Exit){
  const {canvas,c,etch}=sprite(16,trim,panel)
  etch("M.6 .6H15.4V15.4H.6Z",.85)
  switch(motif){
    case "bars": case "gate":
      for(const x of [2,5,8,11,14])etch("M"+x+" 1V15",motif==="gate"?.95:1.45)
      if(trim==="leaf")etch("M3 10H13")
      break
    case "weave":
      for(const x of [2,6,10,14])etch("M"+x+" 1l-1 3 2 4 -2 4 1 3")
      break
    case "slash":
      for(let i=-12;i<16;i+=4)etch("M"+i+" 0l16 16")
      break
    case "frame":etch("M7 2H2V7M9 2H14V7M2 9V14H7M9 14H14V9",1.7);break
    case "cross":etch("M8 1V15M1 8H15",2);break
    case "fan":etch("M1 2L8 10L15 2M1 6L8 14L15 6M1 10L5 15M15 10L11 15");break
    case "diamond":etch("M8 3L13 8L8 13L3 8ZM7.5 8H8.5",trim==="rose"?2.6:1);break
    case "maze":etch("M2 13H4V3H2V6M7 14V8H9V2H6V5M12 3H14V8H12V13H9V11");break
    case "grid":
      for(const y of [3,6.3,9.7,13])etch("M1 "+y+"H15")
      etch(panel==="#a02036"?"M4 1V15M12 1V15":"M8 1V15",1.6);break
    case "slot":etch("M5 4H11V12H5ZM6 8H10",2.5);break
    case "skull":
      etch("M2 10L14 14M2 14L14 10M1 9V11M15 9V11M1 13V15M15 13V15",1.25)
      c.fillStyle="#e1ffff";c.beginPath();c.arc(8,5,4,0,Math.PI*2);c.fill();c.fillRect(6,7,4,3)
      c.fillStyle=panel
      for(const x of [6.4,9.6]){c.beginPath();c.arc(x,5,1,0,Math.PI*2);c.fill()}
      c.fillRect(7.5,7,1,1);break
    case "sun":etch("M1 8H15M4 5V11M2 6L6 10M2 10L6 6M10 8Q12 5 14 8");break
    case "square":etch("M4 4H12V12H4ZM7 7H9V9H7Z",1.6);break
    case "omega":etch("M2 14H6V11C0 9 2 2 8 2S16 9 10 11V14H14",1.55);break
    default:throw Error("Unknown exit motif")
  }
  return canvas
}

export function cavernObjects(item:Pickup,exit:Exit,backing:HTMLCanvasElement){
  const door=portal(exit)
  const flash=portalFlash(door)
  const iconsByInk=new Map<string,HTMLCanvasElement>()
  return (out:CanvasRenderingContext2D,frame:ImageData)=>{
    for(const cell of item.cells){
      const x=32+8*(cell%32),y=24+8*(cell>>5)
      const ink=pickupInk(frame,x,y,item)
      if(!ink)continue
      let icon=iconsByInk.get(ink)
      if(!icon){
        const {canvas,etch}=sprite(8,ink,"transparent")
        etch(icons[item.shape],1)
        iconsByInk.set(ink,icon=canvas)
      }
      out.drawImage(backing,x,y,8,8,x,y,8,8)
      out.drawImage(icon,x,y,8,8)
    }
    const x=32+8*(exit.cell%32),y=24+8*(exit.cell>>5)
    if(regionHash(frame,x,y,16,16)===exit.rgbHash)out.drawImage(door,x,y,16,16)
    else if(swappedDoor(frame,x,y,exit.rgbHash))out.drawImage(flash,x,y,16,16)
  }
}

// Spectrum FLASH exchanges ink and paper. Require the entire reversed
// picture to match, including all four attribute cells.
export function swappedDoor(frame:ImageData,x:number,y:number,expected:number){
  let first=-1,second=-1
  const d=frame.data
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const p=4*((y+j)*frame.width+x+i)
    const v=d[p]*65536+d[p+1]*256+d[p+2]
    if(first===-1)first=v
    if(v===first)continue
    if(second===-1)second=v
    if(second!==v)return false
  }
  if(second===-1)return false
  let hash=0
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const p=4*((y+j)*frame.width+x+i)
    const v=d[p]*65536+d[p+1]*256+d[p+2]===first?second:first
    hash=(hash*29791+(v>>16)*961+((v>>8)&255)*31+(v&255))>>>0
  }
  return hash===expected
}

function portalFlash(door:HTMLCanvasElement){
  const flash=document.createElement("canvas")
  flash.width=flash.height=64
  const c=flash.getContext("2d")!
  c.filter="invert(1)"
  c.drawImage(door,0,0)
  return flash
}
