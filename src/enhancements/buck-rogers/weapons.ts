// Slot one holds the last drawn projectile. Width is two bytes for
// every alignment. The two smaller families have blank top rows.
const slot=0xc350+49
export const weaponAddresses=[0xfc9d,slot,slot+1,slot+2,slot+3,slot+4,slot+5,0xc374,0xfcb1,0xfcae,0xfcaf]
const sizes=[
  {ptr:0x8725,rows:8,w:8,h:8},
  {ptr:0x8765,rows:7,w:6,h:6},
  {ptr:0x879d,rows:5,w:4,h:3}
]
function position(bytes:readonly number[],start:number){
  const ptr=bytes[start+1]+256*bytes[start+2],addr=bytes[start+5]+256*bytes[start+6]
  if(bytes[start+3]!==2||addr<0x4000||addr>=0x5800)return
  for(const {ptr:base,rows,w,h} of sizes){
    const shift=(ptr-base)/(2*rows)
    if(!Number.isInteger(shift)||shift<0||shift>3||rows!==bytes[start+4])continue
    const x=32+(addr&31)*8+2*shift+(8-w)/2
    const y=25+((addr>>5)&192)+((addr>>8)&7)+((addr>>2)&56)-h
    return {x,y,w,h}
  }
}

type Dot=(x:number,y:number,rgb:number,alpha:number)=>void
const plasma=[0xff4740fc,0xff419bff,0xff83eaff,0xffeeffff]
export function weapons(){
  let previous:ReturnType<typeof position>,erase=0
  return (src:Uint32Array,ink:Uint32Array,bytes:readonly number[],start:number,tick:number,dot:Dot)=>{
    const current=position(bytes,start)
    const old=previous
    // The last few rows can persist for two submitted images after
    // FC9D clears, even though the erase byte has already changed.
    if(bytes[start]===2)erase=2
    else if(!erase){previous=undefined;return}
    else erase--
    previous=current
    let trail=false
    for(const pose of [current,old]){
      if(!pose)continue
      const {x,y,w,h}=pose
      if(x<32||x+w>288||y+h<=80||y+h>216)continue
      const pixels:number[]=[]
      for(let j=0;j<h;j++){
        const inset=h===8?(j<2||j>=6?2:0):h===6?(j===2||j===3?0:2):j===1?0:1
        for(let i=inset;i<w-inset;i++){
          const k=(y+j)*320+x+i
          // The old footprint may cross a newly restored wing. Only
          // colour untouched source pixels on the trailing scanout.
          if(y+j>=80&&ink[k]&&(pose===current||ink[k]===src[k]))pixels.push(k)
        }
      }
      if(!pixels.length)continue
      for(const k of pixels){
        const dx=Math.abs(k%320-x-(w-1)/2),dy=Math.abs(Math.floor(k/320)-y-(h-1)/2)
        const r=Math.max(dx,dy)
        ink[k]=plasma[r<1?3:r<w/2-1?2:r===dx&&tick%4<2?0:1]
      }
      if(trail||pixels.length<w)continue
      trail=true
      const cx=x+w/2
      for(let j=0;j<w/2;j++){
        dot(cx-1,y+h+j,0xff683a,(1-j*2/w)*(tick%2?.55:.85))
        dot(cx,y+h+j,0xffbd45,(1-j*2/w)*.8)
      }
      if(w===8){
        // Brief lateral flare only while the bolt leaves the hull.
        const nose=198-bytes[start+7]
        const gap=nose-y
        if(gap>=0&&gap<=12){
          const light=1-gap/16
          for(const dir of [-1,1])for(let i=4;i<=10;i++)
            dot(cx+(dir<0?-1:0)+dir*i,y+4,i<6?0xfff6b0:0xff853b,light*(11-i)/7)
          for(let j=0;j<10;j++)for(let i=-14;i<14;i++){
            const k=(nose+j)*320+cx+i
            if(ink[k]===0xffe2f6ff||ink[k]===0xffe8ccd3||ink[k]===0xffc28f80)
              ink[k]=light>.5?0xffb3edff:0xff9ad4ff
          }
        }
      }
    }
  }
}

// One launch on the tape is four descending sweeps. Preserve that
// cadence with a rounded pulse wave, octave body and stereo reflections.
const duration=31
function discharge(n:number){
  const rate=n*50
  const direct=new Float32Array(n*duration)
  const left=direct.slice(),right=direct.slice()
  const sin=(cycles:number)=>Math.sin(2*Math.PI*cycles)
  let phase=0
  for(let i=0;i<direct.length;i++){
    const t=i/rate
    const burst=Math.floor(t/.15)
    const u=t-burst*.15
    if(burst<4){
      // The steep first 20 ms resolve into a much slower pitch bend.
      const hz=575+4380*Math.exp(-u*155)+830*Math.exp(-u*15)
      phase+=hz/rate
      const attack=Math.min(1,u/.002)
      const env=attack*Math.min(1,(.15-u)/.025)*(1-.095*burst)
      const carrier=.21*Math.tanh(2.1*sin(phase))
      const core=.12*sin(phase/2)+.074*sin(phase/4)
      direct[i]=env*(carrier+core)*(.76+.24*Math.cos(2*Math.PI*u*50))
    }
    const echo=(delay:number)=>direct[i-Math.round(rate*delay)]||0
    const fade=Math.min(1,(.62-t)*38)
    left[i]=fade*(direct[i]+.19*echo(.024)+.11*echo(.067))
    right[i]=fade*(direct[i]+.19*echo(.033)+.11*echo(.078))
  }
  return {left,right}
}

export function laser(){
  const voices:number[]=[]
  let last:number|undefined,clip:ReturnType<typeof discharge>|undefined
  return (bytes:readonly number[],start:number,left:Float32Array,right:Float32Array)=>{
    const shot=bytes[start]
    if(last===0&&shot===2)voices.push(0)
    last=shot
    if(!voices.length)return
    const n=left.length
    if(clip?.left.length!==duration*n)clip=discharge(n)
    for(let v=voices.length-1;v>=0;v--){
      const offset=voices[v]*n
      for(let i=0;i<n;i++){
        left[i]+=clip.left[offset+i]*(1-Math.abs(left[i]))
        right[i]+=clip.right[offset+i]*(1-Math.abs(right[i]))
      }
      if(++voices[v]>=duration)voices.splice(v,1)
    }
  }
}
