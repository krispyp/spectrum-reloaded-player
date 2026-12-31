type Pixel = (x:number,y:number,color:number,opacity?:number)=>void

// Only compare pylon countdowns within the same scale. Flying higher
// changes the reload values. FCB4 counts down 41..1 across those reloads.
export function flightClock(){
  let previous=0,lastScale=-1,lastRemaining=0,tick=0
  return (clock:number,scale:number,remaining:number,active:boolean)=>{
    const tracking=active&&scale<6&&remaining>0
    if(tracking&&scale===lastScale&&remaining<=lastRemaining)
      tick+=lastRemaining-remaining
    else if(previous&&clock&&clock<=41)
      tick+=(previous-clock+41)%41
    previous=clock<=41?clock:0
    lastScale=tracking?scale:-1
    lastRemaining=remaining
    return tick
  }
}

// Average four positions, including intermediate updates when a frame
// was skipped. Dropping the window here would add its lag to the jump.
export function groundClock(){
  const recent:number[]=[]
  let last=-1,position=0
  return (id:number,tick:number,stopped:boolean)=>{
    if(id===last)return position
    const from=recent.at(-1)??tick
    const steps=Math.max(1,Math.floor(tick-from),id-last)
    last=id
    if(stopped)return position
    if(!recent.length||steps>8)recent.length=0
    else for(let i=1;i<steps;i++)recent.push(from+(tick-from)*i/steps)
    recent.push(tick)
    if(recent.length>4)recent.splice(0,recent.length-4)
    position=recent.reduce((sum,t)=>sum+t,0)/recent.length
    return position
  }
}

// A fixed patch of ground travels from 71 to 131 pixels below the
// horizon in 25 + 23 flight updates. For a level camera, z = k / y.
// Keep the same travel speed all the way past the camera.
const projection=48/(1/71-1/131)
// Normalise terrain speed for shortened countdowns on high flights.
const untilContact=[0,0,23,48,73,101,132]

export function approach(){
  let previous=-1,period=0,lastCount=0,lastTick=0
  return (depth:number,remaining:number,height:number,active:boolean,tick:number)=>{
    if(!active||!remaining||depth>6){
      previous=-1
      return 0
    }
    if(previous!==depth){
      const normal=depth===0?29:23
      const skipped=tick-lastTick-lastCount
      period=previous===depth+1&&skipped>=0&&skipped<30
        ? Math.min(normal,remaining+skipped) : normal
      previous=depth
    }
    lastTick=tick
    lastCount=remaining
    period=Math.max(period,remaining)
    if(depth===0)return remaining-period
    if(depth===1)return remaining*23/period
    return untilContact[depth]+remaining+(depth===6&&height===136?33:0)
  }
}
const scanlines=Array.from({length:159},(_,i)=>{
  const y=i+1
  return {y:80+y,z:projection/y,scale:120/y,fade:Math.min(1,y/45),
    footprint:projection/(y*y)}
})

export function surface(){
  let seed=900
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  // Paint a repeating world map once. Long windblown strips across the
  // flight path carry most of the motion, with occasional short seams.
  const map=new Float32Array(1024*512)
  function mark(x:number,z:number,value:number){
    map[(z&511)*1024+(x&1023)]=value
  }
  for(let z=0;z<512;z++){
    const shade=((z>>4)&1) ? .068 : -.08
    map.fill(shade,z*1024,(z+1)*1024)
  }
  for(let i=0;i<1200;i++){
    const x=Math.floor(random()*1024),z=Math.floor(random()*512)
    const length=16+Math.floor(random()*124),height=1+Math.floor(random()*6)
    const shade=(random()-.52)*.26
    for(let j=0;j<height;j++){
      const start=Math.floor(random()*18),end=length-Math.floor(random()*18)
      for(let k=start;k<end;k++)mark(x+k,z+j,shade)
    }
  }
  for(let i=0;i<9500;i++){
    const x=Math.floor(random()*1024),z=Math.floor(random()*512)
    const length=1+Math.floor(random()**3*16),shade=(random()-.53)*.56
    for(let j=0;j<length;j++)mark(x+j,z,shade)
  }
  for(let i=0;i<64;i++){
    let x=Math.floor(random()*1024),z=Math.floor(random()*512)
    const hot=i%3===0
    for(let j=0;j<7;j++){
      const dx=3+Math.floor(random()*10),dz=Math.floor(random()*9)-4
      for(let k=0;k<dx;k++){
        const v=z+Math.round(dz*k/dx)
        mark(x+k,v,-.62)
        mark(x+k,v+1,hot&&j>1&&j<6 ? .85 : .24)
      }
      x+=dx
      z+=dz
    }
  }

  // Average the rows covered by a distant pixel. Without prefiltering
  // fine detail flickers as several world rows pass under one scanline.
  const levels=[map]
  for(let n=1;n<=5;n++){
    const prev=levels[n-1],width=1024>>n,next=new Float32Array(prev.length/4)
    for(let i=0;i<next.length;i++){
      const k=2*i+2*width*Math.floor(i/width)
      next[i]=(prev[k]+prev[k+1]+prev[k+2*width]+prev[k+2*width+1])/4
    }
    levels.push(next)
  }
  return (dot:Pixel,tick:number)=>{
    for(const {y,z,scale,fade,footprint} of scanlines){
      const level=Math.max(0,Math.min(5,Math.round(Math.log2(footprint))))
      const texture=levels[level],width=1024>>level,mask=width-1
      // Match texel centres across resolutions so the filtering itself
      // doesn't shift the time a given patch reaches the viewer.
      const row=(tick+z+.5)/(1<<level)-.5,v=Math.floor(row),weight=row-v
      const a=(v&(width/2-1))*width,b=((v+1)&(width/2-1))*width
      const step=scale/(1<<level)
      for(let x=0;x<320;x++){
        const u=Math.floor((x-160)*step)&mask
        const value=texture[a+u]*(1-weight)+texture[b+u]*weight
        const color=value<0?0x39142a:value>.54?0xff9a39:0xffa458
        dot(x,y,color,Math.abs(value)*fade)
      }
    }
  }
}

export function sky(dot:Pixel,tick:number){
  for(const [x,y] of [[14,29],[64,33],[86,39],[127,31],[160,42],[184,35],[253,30],[278,37],[305,31]]){
    const light=Math.max(0,1-Math.abs((tick+7*x)%113-56)/15)
    dot(x,y,0xfff5cd,.25+.7*light)
    if(light>.6)for(const i of [-1,1])dot(x+i,y,0xffdcee,light-.6)
  }
  // A distant pursuit stays above the playfield. Alternate directions.
  const t=(tick+410)%640
  if(t>=107)return
  const dir=(tick+410)%1280<640?1:-1
  for(const lag of [0,15]){
    const x=160+dir*((t-lag)*4-180),y=32+Math.floor(t/12)+(lag?3:0)
    for(let i=1;i<=11;i++)dot(x-dir*i,y,lag?0x85c6ff:0xff9968,(12-i)/20)
    dot(x,y,0xffefa8,.85)
    dot(x+dir,y,0xe4c7ec,.85)
    dot(x-dir,y-1,0xc3a1d6,.75)
  }
}
