type Pen=CanvasRenderingContext2D

import type {Item} from './scuba-loot'
import type {Match} from './scuba-tracker'

// The gauge moves once every two camera rows. The diver's screen Y
// drops by 64 on a downward scroll, cancelling the camera increment.
// Filter brief disagreements during redraws without moving any actor.
export function diveLight(){
  let level=0,last=-1,previousRow=-1,target=0
  return (band:number,row:number|undefined,pose:Pick<Match,'slot'|'y'|'h'>|undefined,tick:number)=>{
    if(!band){level=target=0;previousRow=0;last=tick;return 0}
    const camera=row!==undefined&&row>0&&row<=31?row:2*band-1
    if(pose&&pose.slot<68)target=camera+(pose.y+pose.h/2-112)/64
    else if(camera!==previousRow)target=camera
    target=Math.max(1,target)
    previousRow=camera
    if(last<0||tick<last)level=target
    else{
      const dt=Math.min(6,tick-last)
      const delta=(target-Math.max(1,level))*(1-Math.exp(-dt/18))
      level=Math.max(1,level)+Math.max(-dt/80,Math.min(dt/80,delta))
    }
    last=tick
    return level
  }
}

// The cyan marker covers one band of the depth gauge. Check the yellow
// panel and the skill and lives markers as well, including during actor gaps.
export function depthBand({data:d,width,height}:ImageData){
  if(width!==320||height!==240)return
  let yellow=0,skill=false,lives=false,band
  for(let y=80;y<208;y++){
    const i=4*(y*320+252),j=i+64
    if(d[i]<100&&d[i+1]>150&&d[i+2]>150)band=(y-80)>>3
    if(d[j]>150&&d[j+1]>150&&d[j+2]>150){
      if(y<144)skill=true
      else lives=true
    }
    if(d[i-100]===224&&d[i-99]===192&&d[i-98]===16)yellow++
  }
  if(skill&&lives&&yellow>40)return band
}

function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')!
}

// A seamless four-camera pattern, sampled at world coordinates. Building
// it once keeps the fractures and mineral flecks out of the frame loop.
const period=256
export function stoneOffset(cell:number){
  return -(cell*64%period)
}

function stone(s:number){
  const p=canvas(period*s,period*s)
  p.scale(s,s)
  let seed=813
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  p.fillStyle='#100e27'
  p.fillRect(0,0,period,period)
  // Layer broken shelves from the bottom up, with a narrow band of
  // reflected light on each upper face and cool shadow under the lip.
  for(let row=21;row>=0;row--)for(let col=0;col<10;col++){
    const x=(col+random()*.62)*period/10
    const y=(row+random()*.48)*period/22+5*Math.sin(x*Math.PI/64+row*.26)
    const w=22+random()*23,h=11+random()*14
    const tilt=-.19+random()*.29
    const cut=.33+random()*.44,split=.19+random()*.3
    const pale=random()<.28
    const face=new Path2D(`M0 .36L.12 .16L${cut-.16} .09L${cut} 0L.91 .12L1 .3L.96 .77L.64 .92L.21 1L.03 .7Z`)
    const top=new Path2D(`M0 .36L.12 .16L${cut-.16} .09L${cut} 0L.91 .12L1 .3L.72 .22L.61 .29L.39 .2L.18 .32Z`)
    const vein=new Path2D(`M${split} .22l-.064 .22 .03 .08 -.16 .32 .11 -.33 -.02 -.12Z`)
    const chips=Array.from({length:9},()=>[random(),random(),random()])
    for(const dx of [0,-period,period])for(const dy of [0,-period,period]){
      if(x+dx<-52||x+dx>period+6||y+dy<-32||y+dy>period+12)continue
      p.save()
      p.translate(x+dx,y+dy)
      p.rotate(tilt)
      p.scale(w,h)
      const grad=p.createLinearGradient(.4,.08,.51,.92)
      grad.addColorStop(0,pale?'#766593':'#5e527e')
      grad.addColorStop(.45,pale?'#46385f':'#342c55')
      grad.addColorStop(1,'#11112e')
      p.fillStyle=grad;p.fill(face)
      p.clip(face)
      p.fillStyle='#100e2ba8'
      p.fill(new Path2D('M.03 .29L.21 .33L.37 .27L.17 .53L.18 .66L.45 .58L.33 .73L.7 .56L.93 .26L1 .21V1H0Z'))
      p.fillStyle='#b098ce33'
      p.fill(new Path2D('M.2 .54L.6 .34L.8 .32L.66 .44L.37 .47ZM.4 .71L.56 .56L.83 .46L.63 .59Z'))
      p.fillStyle=pale?'#9c83b6':'#766592';p.fill(top)
      p.fillStyle='#0a0921ba';p.fill(vein)
      // Fine bedding and a broken mineral seam on the larger shelves.
      if(w>34){
        p.fillStyle='#b398d438'
        p.fill(new Path2D('M.04 .47L.28 .38L.48 .39L.85 .26L.49 .43L.27 .41ZM.61 .67L.76 .63L1 .49L.84 .62Z'))
        p.fillStyle='#0d0921b0'
        p.fill(new Path2D('M.71 .22L.65 .43L.69 .49L.6 .78L.66 .5L.53 .56L.65 .46L.63 .41Z'))
      }
      for(const [u,v,r] of chips){
        p.fillStyle=v<.3?'#e4cbe48a':'#16133680'
        p.fillRect(u,v,.015+.063*r,.018+.02*r)
      }
      p.restore()
    }
  }
  return p.canvas
}

function coral(p:Pen,x:number,y:number,style:number,seed:number){
  p.save()
  p.translate(x,y)
  const size=.66+(seed%7)*.055
  p.scale(seed%2?size:-size,size)
  p.rotate((seed%5-2)*.115)
  p.lineCap='round'
  if(style===0){
    for(let i=-3;i<=3;i++){
      p.fillStyle=i%2?'#8979c7':'#55447e'
      p.beginPath();p.moveTo(0,0)
      p.quadraticCurveTo(i*.5-1,-3,i*1.24,-5+Math.abs(i)*.84)
      p.quadraticCurveTo(i*.75+.7,-2,0,0);p.fill()
    }
  }else{
    function branch(x:number,y:number,a:number,length:number,n:number){
      const bend=.27*Math.sin(seed+x*2+y)
      const u=x+Math.sin(a+bend)*length,v=y-Math.cos(a+bend)*length
      p.lineWidth=.32+n*.19
      p.strokeStyle=(style===1?['#ffb593','#ff7870','#ef4563','#b32859']:['#ffd6ac','#fc88c5','#bb509e','#743d91'])[n]
      p.beginPath();p.moveTo(x,y)
      p.quadraticCurveTo((x+u)/2+bend*length,(y+v)/2,u,v);p.stroke()
      if(n){
        branch(u,v,a-.47,length*.72,n-1)
        branch(u,v,a+.52,length*.65,n-1)
      }else{
        p.fillStyle='#ffdbad'
        p.beginPath();p.arc(u,v,.31,0,2*Math.PI);p.fill()
      }
    }
    for(const a of [-.82,0,.82])branch(0,0,a,3.45+.65*Math.sin(a+seed),3)
  }
  p.restore()
}

function caveDepth(worldY:number){
  return Math.min(1,Math.max(0,(worldY/64-5)/13))
}

// Select roots in world coordinates, including the horizontal wrap. Require
// enough clear water above the root to leave narrow cave entrances readable.
export function growth(mask:Uint8Array,column:number,row:number){
  const roots=[]
  for(let x=9;x<192;x+=16)for(let y=14;y<192;y++){
    const n=y*192+x
    if(!mask[n]||mask[n-192]||!mask[n+192])continue
    const u=((x+column*64)&2047)>>4,v=y+row*64
    const seed=(u*73+v*17+u*v*7)%127
    if(seed%4===0||seed<35+70*caveDepth(v))continue
    let clear=true
    for(let j=1;j<=13;j++)if(mask[n-j*192]||j>=5&&(mask[n-j*192-3]||mask[n-j*192+3]))clear=false
    if(clear)roots.push({x,y,seed,deep:caveDepth(v)})
  }
  return roots
}

function sway(c:Pen,roots:ReturnType<typeof growth>,tick:number,retro:boolean,depth:number){
  const t=(retro?Math.floor(tick/5)*5:tick)/50
  const snap=(n:number)=>retro?Math.round(n*2)/2:n
  const hue=236+Math.min(36,depth*2)
  const leaves=[36,28,45].map((l,i)=>`hsl(${hue+i*4} 52% ${l}%)`)
  c.save()
  c.beginPath();c.rect(0,depth?0:65,192,depth?192:127);c.clip()
  for(const {x,y,seed,deep} of roots){
    c.save()
    c.translate(x,y+.5)
    c.scale(1-.38*deep,1-.54*deep)
    const phase=t*1.32+seed,drift=1.6*Math.sin(phase)+.7*Math.sin(t*.69+seed)
    const h=7+seed%6
    for(const k of [-2,2,-1,1,0]){
      const tip=snap(drift+k*1.65+Math.sin(phase+k)*.6)
      const length=snap(h*(1-.17*Math.abs(k))+.55*Math.sin(phase+k))
      const mid=snap(k*1.16+.9*Math.sin(phase-1.4+k*.4))
      c.fillStyle=leaves[Math.abs(k)]
      c.beginPath();c.moveTo(k*.45,0)
      c.bezierCurveTo(mid-1,-length*.38,tip-1.1,-length*.66,tip,-length)
      c.bezierCurveTo(tip+.1,-length*.76,mid+1.25,-length*.48,k*.45+.65,0)
      c.fill()
      c.strokeStyle='#cebbf299'
      c.lineWidth=retro?.5:.32
      c.beginPath();c.moveTo(mid,-length*.47)
      c.quadraticCurveTo(tip-.72,-length*.75,tip,-length);c.stroke()
    }
    // A short staggered pair, with a quiet interval between releases.
    if(seed%3===1&&deep<.6)for(const delay of [0,.48]){
      const age=(t+seed*.43+delay)%5.4
      if(age>3.6)continue
      const u=snap(1.8*Math.sin(age*2+seed)+delay*2),v=snap(-3-age*9)
      c.globalAlpha=Math.min(.68,age*1.7,(3.6-age)*.7)
      c.strokeStyle='#aca2df';c.lineWidth=retro?.5:.29
      c.beginPath();c.arc(u,v,delay?.65:1,0,2*Math.PI);c.stroke()
      c.fillStyle='#fff0fa';c.fillRect(u-.65,v-.8,.62,.52)
    }
    c.restore()
  }
  c.restore()
}

// Construct the mask from the submitted picture, never from an assumed
// room map. Only rebuild its clipped artwork when the silhouette changes.
export function reefPainter(c:Pen,retro:boolean,scale:number){
  const s=retro?3:6,p=canvas(192*s,192*s)
  const pattern=p.createPattern(stone(s),'repeat')!
  const mask=new Uint8Array(192*192)
  const pixel=(x:number,y:number)=>mask[y*192+x]
  const colonies:{x:number,y:number,seed:number,strength:number}[]=[]
  let shaft:{paths:Path2D[],top:number}|undefined
  const glow=canvas(16*s,16*s)
  glow.scale(s,s)
  const halo=glow.createRadialGradient(8,8,0,8,8,8)
  halo.addColorStop(0,'#ab8affbc')
  halo.addColorStop(.4,'#8460da44')
  halo.addColorStop(1,'#634ca500')
  glow.fillStyle=halo;glow.fillRect(0,0,16,16)
  for(const [x,y] of [[5,9],[7,7],[8,10],[10,7],[11,8]]){
    glow.fillStyle='#c2b1ff';glow.fillRect(x,y,1,1)
    glow.fillStyle='#fff1de';glow.fillRect(x,y,.66,.5)
  }
  p.scale(s,s)
  function rebuild(column:number,row:number){
    colonies.length=0
    shaft=undefined
    // The lower passage crosses world row 8. Only light columns with
    // uninterrupted water down to the throat of the opening.
    const top=(8-row)*64
    if(top>=0&&top<=128){
      const paths=Array.from({length:5},()=>new Path2D())
      const ends=new Uint8Array(192)
      for(let x=0;x<192;x++){
        let y=0
        while(y<top+64&&!pixel(x,y))y++
        if(y>top+39)ends[x]=y
      }
      for(let x=0;x<192;x++){
        if(!ends[x])continue
        let edge=0
        while(edge<8&&ends[x-edge-1]&&ends[x+edge+1])edge++
        const band=Math.min(4,Math.floor(edge/2))
        const start=Math.max(0,top-64)
        paths[band].rect(x,start,1,ends[x]-start)
      }
      shaft={paths,top}
    }
    pattern.setTransform(new DOMMatrix().translate(stoneOffset(column),stoneOffset(row)).scale(1/s))
    p.clearRect(0,0,192,192)
    const shape=new Path2D(),rim=new Path2D(),shade=new Path2D()
    for(let y=0;y<192;y++){
      let start=-1
      for(let x=0;x<=192;x++){
        if(x<192&&pixel(x,y)){
          if(start<0)start=x
          if(y>0&&!pixel(x,y-1))rim.rect(x,y,1,1)
          else if(y<191&&!pixel(x,y+1))shade.rect(x,y,1,1)
        }else if(start>=0){
          shape.rect(start,y,x-start,1)
          start=-1
        }
      }
    }
    p.save()
    p.clip(shape)
    p.fillStyle=pattern;p.fillRect(0,0,192,192)
    // Distance from the exposed ledge changes the light across each cliff.
    // Work in columns so even a narrow gap between rocks stays open.
    for(let x=0;x<192;x++)for(let y=1;y<192;y++){
      if(!pixel(x,y)||pixel(x,y-1))continue
      let end=y+1
      while(end<192&&pixel(x,end))end++
      const tint=p.createLinearGradient(0,y,0,y+46)
      tint.addColorStop(0,'#c2a4eb68')
      tint.addColorStop(.12,'#9166be33')
      tint.addColorStop(.4,'#2e234a00')
      tint.addColorStop(1,'#0b092475')
      p.fillStyle=tint;p.fillRect(x,y,1,end-y)
      y=end
    }
    // Undercut lips shade the last few pixels of the rock above open water.
    for(let j=1;j<=5;j++){
      p.translate(0,-1)
      p.fillStyle='rgba(6,5,24,'+(.5-j*.08)+')'
      p.fill(shade)
    }
    p.translate(0,5)
    // World depth keeps each colony fixed even as the diver approaches.
    for(let x=5;x<192;x+=8)for(let y=1;y<191;y++){
      if(!pixel(x,y))continue
      const u=(x+column*64)&2047,v=y+row*64
      const k=(u*13+v*23+u*v)%29
      const deep=caveDepth(v)
      if(!pixel(x,y-1)&&k<18-17*deep&&y+12<192&&pixel(x,y+12))
        coral(p,x,y+12,k<8||x%16===5?0:k%2+1,k)
      if(deep>.2&&k<9&&(!pixel(x,y-1)||!pixel(x,y+1))){
        const cy=y+(pixel(x,y-1)?-5:5)
        if(cy>=3&&cy<189&&pixel(x,cy)&&pixel(x-3,cy)&&pixel(x+3,cy))
          colonies.push({x,y:cy,seed:k+u,strength:(deep-.2)/.8})
      }
    }
    p.fillStyle='#d4bcf1aa';p.fill(rim)
    p.fillStyle='#080719';p.fill(shade)
    p.restore()
  }
  let roots:ReturnType<typeof growth>=[]
  return (d:Uint8ClampedArray,depth:number,tick:number,column=0,row=0,loot:Item[]=[])=>{
    let changed=false,count=0
    for(let y=0;y<192;y++)for(let x=0;x<192;x++){
      const i=((y+24)*320+x+32)*4,n=y*192+x
      const rock=Number(d[i]===192&&d[i+1]===64&&d[i+2]===16)
      if(rock){d[i+3]=0;count++}
      if(mask[n]!==rock){mask[n]=rock;changed=true}
    }
    // Camera RAM can advance several submissions before the old rock
    // picture changes. Don't slide the texture over a stationary cliff.
    if(changed){
      if(count)rebuild(column,row)
      roots=growth(mask,column,row)
    }
    if(!count)return
    c.save()
    c.scale(scale,scale)
    c.translate(32,24)
    if(shaft){
      const {top,paths}=shaft
      const beam=c.createLinearGradient(0,top-64,0,top+64)
      beam.addColorStop(0,'#bda4ea00')
      beam.addColorStop(.48,'#d6c5ff13')
      beam.addColorStop(.72,'#b49de808')
      beam.addColorStop(1,'#a485da00')
      c.fillStyle=beam
      for(let i=0;i<paths.length;i++){
        c.globalAlpha=(i+1)/paths.length
        c.fill(paths[i])
      }
      c.globalAlpha=1
    }
    // Leave the reach area around clams and supplies clear.
    const visible=roots.filter(({x,y})=>!loot.some(a=>
      Math.abs(a.y-24-y)<23&&x+32>=a.x-5&&x+32<a.x+(a.kind==='small'||a.kind==='air'?13:21)))
    sway(c,visible,tick,retro,depth)
    c.restore()
    c.save()
    // Stone loses more colour at depth than the hazards in front of it.
    c.globalAlpha=.84-Math.min(.18,depth*.014)-.25*Math.min(1,Math.max(0,(depth-3)/5))
    c.drawImage(p.canvas,32*scale,24*scale,192*scale,192*scale)
    if(colonies.length){
      c.scale(scale,scale)
      c.translate(32,24)
      c.beginPath();c.rect(0,0,192,192);c.clip()
      for(const {x,y,seed,strength} of colonies){
        c.globalAlpha=strength*(.79+.19*Math.sin(tick*.019+seed))
        c.drawImage(glow.canvas,x-8,y-8,16,16)
      }
    }
    c.restore()
  }
}

export type DiveLight = {x:number,y:number,lit:number}

// Use the same pool for detail on swimmers and shading across the reef.
// Brief gaps in tracking retain the last pool of light.
export function caveLight(c:Pen,scale:number){
  let x=0,y=0,last=-Infinity
  return (depth:number|undefined,pose:Pick<Match,'x'|'y'|'w'|'h'>|undefined,tick:number,
          wildlife?:(light?:DiveLight)=>void)=>{
    // Only the idle demo has no diver. Distance matters even on deck.
    if(depth===undefined){last=-Infinity;wildlife?.();return}
    if(pose){
      x=pose.x+pose.w/2
      y=pose.y+pose.h/2
      last=tick
    }
    const age=tick-last
    const lit=age<0?0:Math.max(0,Math.min(1,(40-age)/30))
    wildlife?.({x,y,lit})
    if(depth<=3)return
    // Moonlight falls away after the first octopus. Keep a little
    // remaining contrast for the descent through the lower caves.
    const t=Math.min(1,(depth-3)/5)
    const strength=.75*t*t*(3-2*t)+.25*Math.min(1,(depth-3)/16)
    c.save()
    c.scale(scale,scale)
    if(lit<1){
      c.globalAlpha=strength*(1-lit)
      c.fillStyle='#01000766'
      c.fillRect(32,24,192,192)
    }
    if(lit){
      c.globalAlpha=strength*lit
      const pool=c.createRadialGradient(x,y,0,x,y,107)
      pool.addColorStop(0,'#cab7ff22')
      pool.addColorStop(.2,'#a692e113')
      pool.addColorStop(.34,'#7965b900')
      pool.addColorStop(.34,'#01000700')
      pool.addColorStop(.72,'#01000747')
      pool.addColorStop(1,'#01000766')
      c.fillStyle=pool
      c.fillRect(32,24,192,192)
    }
    c.restore()
  }
}
