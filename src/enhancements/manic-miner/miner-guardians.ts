import type {guardianPixels} from "./guardian-pixels"
import type {Guardian,Family} from "./miner-artwork"

// Byte-aligned columns, pixel-aligned vertical motion. Compute each byte
// once per presentation. The hash is over pairs of bytes in scanline order.
type Actor={x:number,y:number,ink:number,sprite:HTMLCanvasElement,age:number,clipped?:boolean,nearMiner?:boolean,falling?:boolean}
const emerging=[4269736712,3634778464,1357532362,2659898401,4235494019,4024832312,2928702602,3414758275]
export function guardianLayer(art:Guardian,paper:number,pixelSprite?:typeof guardianPixels){
  const masks=new Uint8Array(128*32)
  // Match the three canvas colour bytes together, ignoring alpha.
  const [blank,mask]=new Uint32Array(new Uint8Array([
    paper>>16,paper>>8,paper,0, 255,255,255,0
  ]).buffer)
  const sprites=new Map<string,HTMLCanvasElement>()
  const slots=new Map<number,number>()
  art.poses.forEach((h,i)=>{if(h)slots.set(h,i)})
  const power=Array.from({length:15}).reduce<number>(n=>Math.imul(n,961),1)
  let presentations=0
  const shapes=new Map<number,Uint8Array>()
  const kong=pixelSprite && art.families[0]==='ape'
  let previous:Actor[]=[]
  return (frame:ImageData,painted:Uint8ClampedArray,bg:Uint8ClampedArray,miner?:{x:number,y:number})=>{
    // Only highlights and blinks use this clock. Keep one step cached.
    const tick=Math.floor(presentations/6)
    if(pixelSprite && presentations++%6===0)sprites.clear()
    const current:Actor[]=[]
    const nearby=(x:number,y:number)=>miner && Math.abs(miner.x-(x+8))<=19 && Math.abs(miner.y-y)<16
    const d=frame.data
    const pixels=new Uint32Array(d.buffer,d.byteOffset,320*240)
    const rgb=(p:number)=>d[p]*65536+d[p+1]*256+d[p+2]
    for(let y=0;y<128;y++){
      let p=(y+24)*320+32
      for(let x=0;x<32;x++){
        let bits=0
        for(let i=0;i<8;i++)bits=bits*2+Number((pixels[p++]&mask)!==(blank|0))
        masks[32*y+x]=bits
      }
    }
    for(let col=0;col<31;col++){
      let hash=0
      for(let row=0;row<128;row++){
        const i=row*32+col
        if(row>=16)hash-=Math.imul(power,31*masks[i-512]+masks[i-511])
        hash=(Math.imul(hash,961)+31*masks[i]+masks[i+1])>>>0
        // The doorway is copied over Kong from y=128. Match the two
        // four-row feet signatures even when the other 12 rows are gone.
        if(kong && col===15 && row>=7 && row<=103 && row%4===3){
          let feet=0
          for(let j=i-96;j<=i;j+=32)feet=(feet*961+31*masks[j]+masks[j+1])>>>0
          const phase=feet===4270454810?2:feet===2171046876?3:0
          if(phase){
            const y=24+row-3,ink=0xe0c010
            const key='drop'+phase
            let sprite=sprites.get(key)
            if(!sprite){
              sprite=pixelSprite('ape',phase,false,masks,tick,ink)
              sprites.set(key,sprite)
            }
            // A split display copy can submit both the old and new feet.
            // Keep the lower pair and erase the old four rows as well.
            const split=current.at(-1)?.falling
            if(split)current.pop()
            current.push({x:152,y,ink,sprite,age:split?1:0,falling:true})
          }
        }
        if(row<15)continue
        // In the Cold Room the lower patrol emerges from behind the
        // portal. Only its left byte is visible until the next cell.
        const clipped=art.design==="penguin" && col===28 && row===119
        let slot=slots.get(hash)
        if(clipped){
          let half=0
          for(let j=i-480;j<=i;j+=32)half=(half*31+masks[j])>>>0
          slot=emerging.indexOf(half)
          if(slot<0)continue
        }
        if(slot===undefined || (kong && (slot===2 || slot===3)))continue
        const x=32+8*col,y=24+row-15
        // Reject splits, overlaps and recoloured fragments.
        let ink=-1,mixed=false
        for(let j=0;j<16;j++)for(let k=0;k<(clipped?8:16);k++){
          const v=rgb(4*((y+j)*320+x+k))
          if(v===paper)continue
          if(ink!==-1 && ink!==v)mixed=true
          ink=v
        }
        if(mixed || ink<0 || (clipped && ink!==0x50c0b0))continue
        const key=slot+"-"+ink
        let sprite=sprites.get(key)
        if(!sprite && pixelSprite){
          let shape=shapes.get(slot)
          if(!shape){
            shape=new Uint8Array(256)
            for(let n=0;n<256;n++){
              const bits=masks[i-480+(n>>4)*32+((n>>3)&1)]
              shape[n]=(bits>>(7-(n&7)))&1
            }
            shapes.set(slot,shape)
          }
          const [first,second]=art.families
          sprite=pixelSprite(art.families[slot>>2],slot,first===second,shape,tick,ink)
          sprites.set(key,sprite)
        }
        if(!sprite){
          sprite=document.createElement("canvas")
          sprite.width=sprite.height=64
          const c=sprite.getContext("2d")!
          c.scale(4,4)
          c.lineJoin=c.lineCap="round"
          const colour="rgb("+(ink>>16)+","+((ink>>8)&255)+","+(ink&255)+")"
          if(art.design==="penguin")penguin(c,slot,colour)
          else drawFamily(c,art.families[slot>>2],slot,colour,masks,i-480)
          sprites.set(key,sprite)
        }
        current.push({x,y,ink,sprite,age:0,clipped,nearMiner:nearby(x,y)})
      }
    }
    // A display copy can splice the old head to the new feet. An exact
    // successor always wins, including a step across a byte boundary.
    for(const actor of previous){
      const {x,y,ink,age}=actor
      // Shared ink can hide the miner anchor on the very first split.
      const contact=miner?nearby(x,y):pixelSprite && actor.nearMiner
      // A contact can share an attribute cell for nine presentations
      // before the wall flash. Still require current ink on every copy.
      if(age>=(contact?9:2) || current.some(a=>Math.abs(a.x-x)<=8 && Math.abs(a.y-y)<=8))continue
      let evidence=0,foreign=false
      const end=actor.falling?Math.min(y+16,128):y+16
      for(let j=y;j<end;j++)for(let k=x;k<x+(actor.clipped?8:16);k++){
        const v=rgb(4*(j*320+k))
        if(v===ink)evidence++
        else if(v!==paper)foreign=true
      }
      if((!foreign || contact || actor.falling) && evidence>=(actor.clipped?2:8))current.push({...actor,age:age+1})
    }
    // Remove confirmed source ink BEFORE edge scaling. Otherwise a
    // coloured fringe survives outside the replacement rectangle.
    for(const {x,y,ink,age,falling} of current){
      const extra=age?4:0
      for(let j=Math.max(24,y-extra);j<Math.min(falling?128:152,y+16+extra);j++){
        const side=falling?0:extra
        for(let k=Math.max(32,x-side);k<Math.min(288,x+16+side);k++){
          const p=4*(j*320+k)
          if(rgb(p)!==ink)continue
          painted[p]=bg[p];painted[p+1]=bg[p+1];painted[p+2]=bg[p+2]
        }
      }
    }
    previous=current
    return (out:CanvasRenderingContext2D)=>{
      for(const {x,y,sprite,clipped} of current){
        if(clipped){
          out.save();out.beginPath();out.rect(x,y,8,16);out.clip()
        }
        out.drawImage(sprite,x,y,16,16)
        if(clipped)out.restore()
      }
    }
  }
}

// The submitted pose supplies the exact ink bounds. Draw the local design
// inside them, so a compressed spring, leaning runner or shrinking fragment
// keeps its observed extent. No independent animation timer.
function drawFamily(c:CanvasRenderingContext2D,family:Family,slot:number,colour:string,
  m:Uint8Array,start:number){
  let l=16,r=0,t=16,b=0
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    if(!(m[start+y*32+(x>>3)]&(128>>(x&7))))continue
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  c.translate(l,t);c.scale((r-l+1)/16,(b-t+1)/16)
  c.beginPath();c.rect(0,0,16,16);c.clip()
  const mirrored=slot>=4 && ["bird","orb","lavatory","jaw","runner","walker","dish"].includes(family)
  if(mirrored){c.translate(16,0);c.scale(-1,1)}
  const phase=mirrored?7-slot:slot%4
  const swing=[0,1,0,-1][phase]
  const dark="#121730",cream="#fff4c9",brass="#ffbd50"
  const enamel=c.createLinearGradient(0,0,3,16)
  enamel.addColorStop(0,"#fffae5");enamel.addColorStop(.24,colour)
  enamel.addColorStop(.75,colour);enamel.addColorStop(1,"#ffde9d")
  type Paint=string|CanvasGradient
  function line(d:string,w=1.25,paint:Paint=enamel){
    c.strokeStyle=paint;c.lineWidth=w;c.stroke(new Path2D(d))
  }
  function shape(d:string,paint:Paint=enamel){
    c.fillStyle=paint;c.fill(new Path2D(d))
  }
  function oval(x:number,y:number,rx:number,ry:number,paint:Paint=enamel){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=paint;c.fill()
  }
  function panel(x:number,y:number,w:number,h:number,paint:Paint=enamel){
    c.beginPath();c.roundRect(x,y,w,h,.7);c.fillStyle=paint;c.fill()
  }
  function eye(x:number,y:number){
    oval(x,y,1.45,1.2,cream);oval(x+.35,y,.73,.9,dark);oval(x+.62,y-.45,.26,.26,"white")
  }
  function feet(y:number){
    const step=[2,4.5,6,3][phase]
    for(const side of [-1,1]){
      const x=8+side*step
      line("M8 "+y+"L"+x+" 14.9",1.35)
      panel(x-1.25,14.5,3.5,1.5,brass)
    }
  }
  switch(family){
    case "bird":
      line("M10 9C18 7 10 5 11 2",1.8)
      shape("M0 6L4 8Q8 5 13 8C11 14 3 13 2 9Z")
      oval(11.5,1.9,3,1.9);shape("M13 1.7L16 2.8H13Z",brass);eye(11.7,1.4)
      c.save();c.translate(9,9);c.rotate(phase===3?1.1:swing*.25)
      shape("M0 0Q-4 3-7 -1Q-2 -3 0 0",cream)
      line("M-6 -1Q-3 1-1 0",.6,colour);c.restore()
      if(phase!==2)line("M7 12V14L5 15.6M7 14L9 15.6",1,brass)
      else line("M7 12L4 15M7 12L10 15",1.25,brass)
      break
    case "orb":
      shape("M0 14L4 12L9 11H13L16 15L9 14L3 16Z")
      line("M11 12V6M8 10V8H12",1.6)
      oval(10,3.6,5.8,3.6)
      oval(10+2*swing,3.6,[1,3,1,4][phase],3,dark)
      oval(8,1.5,1.6,.5,cream);oval(11,12,1,1,brass)
      break
    case "lavatory":
      panel(.2,0,3,10);line("M2 9H6M1 16V13H9",1.5)
      panel(6,12,6,4);shape("M4 9H16Q14 14 8 13Z")
      oval(10,8.8,5.9,1.1,cream);oval(10,8.8,4,.55,dark)
      line(["M5 8H15","M5 8L14 4","M5 8L10 2","M5 8L7 .6"][phase],1.2,colour)
      break
    case "jaw":{
      const h=[11,12.5,15,12.5][phase]
      line("M6 9V15H10V9",1.2);panel(4.5,14.7,7,1.3,brass)
      oval(8,h/2,7.9,h/2)
      const gap=[3,.5,3,2][phase]
      shape("M7 "+h/2+"L16 "+(h/2-gap)+"V"+(h/2+gap)+"Z",dark)
      eye(7,3);break
    }
    case "runner":
      feet(10)
      shape("M5 11L6 6L8 3L5 1L8 0L11 2L10 6L13 11Z")
      line("M9 3H15V2M6 7L3 10M9 6L13 8",1.45)
      eye(9.3,2.1);break
    case "walker":
      feet(11)
      oval(7,9.8,4,3.6);panel(3,0,6,6)
      panel(6,3,6,3.4);eye(7,2)
      line("M7 5V8M6 8L1 11M10 8L15 11",1.6)
      panel(5,9,4,1.5,cream);break
    case "ape":
      if(phase>=2){c.translate(8,8);c.rotate(phase===2?Math.PI:Math.PI+.17);c.translate(-8,-8)}
      line(phase%2?"M6 7L1 3V1M10 7L15 3V1":"M6 7L2 9L1 12M10 7L14 9L15 12",2.3)
      line("M6 10L4 13L2 15M10 10L12 13L14 15",2)
      oval(8,8.5,4.5,4);oval(8,3.5,4,3.5)
      oval(8,4.7,2.7,1.4,dark);eye(6.3,2.5);eye(9.7,2.5)
      line("M6 9Q8 10 10 9",.65,cream);break
    case "barrel":
      oval(8,11,6.9,5);oval(8,11,5.1,3.8,dark)
      c.save();c.translate(8,11);c.rotate(phase*Math.PI/4)
      line("M-4 0H4",1.2,colour);c.restore()
      for(const x of [4,8,12]){
        c.save();c.translate(x,0);c.scale(swing===-1?-1:1,1)
        line("M0 6Q-2 5 0 3T0 .5",1);c.restore()
      }
      break
    case "amoeba":
    case "jelly":
      if(family==="amoeba"){
        for(let i=0;i<10;i++){
          c.save();c.translate(8,8);c.rotate(i*Math.PI/5)
          line("M0 1Q"+swing+" 5 0 7.5",1.3);c.restore()
        }
      }else for(let x=2;x<=14;x+=3){
        c.save();c.translate(x,7)
        line("M0 0Q"+(2*swing)+" 2 0 4T0 8.5",1.25);c.restore()
      }
      oval(8,7,5.6,5.3);eye(6,6);eye(10,6)
      line("M6 9Q8 10 10 9",.7,dark);break
    case "blade":
      shape("M7 0H9L10 8L8 10L6 8Z")
      line("M8 0V8",.6,cream);panel(.5,8,15,1.4)
      line("M8 9V14",1.6,brass)
      for(const x of [4+swing,12-swing]){
        oval(x,13,2.7,2.6);oval(x,13,1.3,1.3,dark)
      }
      break
    case "phone":
      c.translate(8,7);c.rotate(swing*.22);c.translate(-8,-7)
      shape("M1 6V3Q8 -1 15 3V6H11V4H5V6Z")
      shape("M1 15V12L5 8V6H11V8L15 12V15Z")
      oval(8,11,3,2.7,dark);oval(8,11,1.5,1.4,brass)
      line("M3 13H13",.5,cream);break
    case "switch":
      oval(8,13,7.5,2.8);oval(8,13,5,2,dark)
      panel(0,12,16,1.7);panel(7,0,2,13)
      if(phase!==2){
        const span=[7,3,0,5][phase]
        line("M8 .6L"+(8+span)+" 5L8 10L"+(8-span)+" 5Z",1.15)
      }
      oval(8,10,1.3,1,brass);break
    case "eye":
      shape("M0 8Q8 -7 16 8Q8 23 0 8Z")
      shape("M1 8Q8 -3 15 8Q8 19 1 8Z",dark)
      oval(8+swing*2,8,3.6,4);oval(8+swing*2,8,1.8,2.7,dark)
      oval(7+swing*2,7,.9,.9,cream)
      for(const x of [4,8,12])line("M"+x+" 4l-1 -3",1)
      break
    case "spring":
      panel(2,14,12,2);line("M8 8V14",1.8)
      panel(0,7,16,2)
      for(const x of [4,12]){oval(x,4,3.6,4);eye(x,4)}
      break
    case "station":
      panel(0,1,16,3);panel(6,0,4,6)
      line("M2 4L14 15M14 4L2 15",2)
      for(let x=1;x<16;x+=2)panel(x,1.5,1,2,dark)
      oval(8,9,2,2,brass);break
    case "debris":
      for(let i=0;i<26;i++){
        const x=(i*7+phase*3+i*i*5)%17,y=(i*13+phase*i+i*i)%17
        oval(x,y,.55+i%3*.24,.55,i%4?colour:cream)
      }
      line("M2 15L5 11M8 12L11 15M14 9L15 13",1.3)
      break
    case "safe":
      panel(0,0,16,16);panel(1,1,14,14,dark)
      panel(2,2,12,12);panel(3,3,10,10,dark)
      oval(8,8,4,4);oval(8,8,2.8,2.8,dark)
      c.translate(8,8);c.rotate(phase*Math.PI/4)
      line("M-3 0H3M0 -3V3",1.1,brass);break
    case "note":
      panel(0,0,16,16);panel(1,2,14,12,dark)
      panel(2,4,12,8);oval(8,8,2.5,4,cream);break
    case "dish":
      line("M8 12L4 15M8 12V15M8 12L13 15",1)
      shape("M1 10Q13 11 15 7Q14 14 8 14Q3 14 1 10")
      line("M2 10Q0 6 5 3",1.1)
      c.translate(6,3);c.rotate(swing*.5)
      for(let i=-2;i<=2;i++)line("M"+(i*1.6)+" -2l4 4",.72)
      break
    case "press":
      panel(0,0,16,4);panel(0,12,16,4)
      line("M1 4V12M15 4V12",1.8)
      for(let y=5;y<12;y+=2)line("M2 "+y+"H14",.8)
      panel(5,1,6,1.6,dark);panel(5,13,6,1.6,dark);break
    case "tripod":
      line("M6 5L1 15M10 5L15 15",1.4)
      panel(1,14,2.5,2);panel(13,14,2.5,2)
      panel(1,0,14,6);panel(3,1,10,4,dark)
      oval(8+swing*2,3,1.5,1.5,brass);break
    case "rotor":
      oval(8,8,8,8);oval(8,8,6.9,6.9,dark)
      c.translate(8,8);c.rotate(phase*.4)
      for(let i=0;i<4;i++){
        shape("M0 0L0 -7Q5 -7 6 -3Z",colour)
        line("M0 -6L1 -2",.52,cream);c.rotate(Math.PI/2)
      }
      oval(0,0,1.7,1.7,brass);break
    case "scope":
      line("M1 6L8 1M5 4L12 9L6 12M1 12H15",1.65)
      oval(12,9,2,2,brass);panel(0,12,5,4)
      for(const x of [7,13])oval(x,14,1.7,1.7)
      break
    case "signal":
      for(const x of [3,13]){
        oval(x,13.7,3,2.3);oval(x,13.7,1.6,1.2,dark)
        line("M"+x+" 11V4",1.2)
      }
      panel(1,9.5,14,1.5)
      oval(8,5,5.5,4.7);oval(8,5,3.7,3.1,dark)
      oval(8+swing*2,5,1.8,1.8,brass)
      line("M3 4L1 3M13 4L15 3",1.3);break
  }
}

function penguin(c:CanvasRenderingContext2D,slot:number,colour:string){
  const step=slot<4?slot:7-slot
  if(slot>=4){c.translate(16,0);c.scale(-1,1)}
  c.translate(step*2,0)
  function fill(path:string,paint:string|CanvasGradient){
    c.fillStyle=paint;c.fill(new Path2D(path))
  }
  const coat=c.createLinearGradient(1,3,7,11)
  coat.addColorStop(0,colour);coat.addColorStop(.45,"#192341");coat.addColorStop(1,colour)
  const spread=[0,1,2,1][step]
  for(const side of [-1,1]){
    c.save();c.translate(side*spread,0)
    fill("M4 13H5L5.4 14.9Q7 15 7 16H3.6L4.3 14.8Z","#ffac32")
    c.restore()
  }
  const body=new Path2D("M.5 13.7Q1.3 12 1.7 8L3.3 2Q3.8 -.2 5.6 .4Q7 .6 7.4 3L6.6 5Q8 7 7.5 12Q7 14.4 3 13.6L2 13Z")
  c.fillStyle=coat;c.fill(body);c.strokeStyle=colour;c.lineWidth=.7;c.stroke(body)
  fill("M6.4 3.6Q4 4 4 9Q3.7 13.5 6.7 12.9Q8.1 10 6.4 3.6","#fff2cd")
  fill("M6.6 2.6L10 3.6L6.4 4.2Z","#ffb531")
  fill("M4.8 2.2A1 1 0 1 0 6.8 2.2A1 1 0 1 0 4.8 2.2","white")
  c.fillStyle="#121628";c.beginPath();c.arc(6.1,2.2,.48,0,Math.PI*2);c.fill()
  c.translate(3.1,6);c.rotate([-.38,-.7,-.45,-.15][step])
  fill("M0 0Q2 1 .6 5Q-1 3 0 0",colour)
}
