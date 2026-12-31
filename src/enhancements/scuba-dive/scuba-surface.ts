import {coastline} from './scuba-coast'
import {drawBoat,deckhand} from './scuba-boat'
import {boatOrigin,type Match} from './scuba-tracker'

type Context=CanvasRenderingContext2D
const sky=0x50c0b0
// At launch the yellow fill survives in the last playfield cell even
// after the sky, depth gauge and much of the water have been drawn.
export function startingDive({data,width,height}:ImageData){
  if(width!==320||height!==240)return false
  for(let y=215;y>=208;y--)for(let x=223;x>=216;x--){
    const i=(320*y+x)*4
    if(data[i]!==224||data[i+1]!==192||data[i+2]!==16)return false
  }
  return true
}

// Recognise the sea independently of both actors. A camera step can
// remove the boat entirely, or leave just its bow or stern on screen.
export function readSurface({data,width,height}:ImageData){
  if(width!==320||height!==240)return
  function rgb(x:number,y:number){
    const i=(320*y+x)*4
    return data[i]*65536+data[i+1]*256+data[i+2]
  }
  let clear=0,panel=0
  for(let x=32;x<224;x+=4)if(rgb(x,32)===sky&&rgb(x,71)===sky&&rgb(x,87)===sky&&rgb(x,88)!==sky)clear++
  if(clear<22)return
  for(let y=24;y<216;y+=4)if(rgb(227,y)===0xe0c010)panel++
  if(panel<15)return
  return {boat:boatOrigin(rgb)}
}

function tile(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')!
}

function scenery(retro:boolean){
  const s=retro?2:6
  const c=tile(192*s,576*s)
  c.scale(s,s)
  c.imageSmoothingEnabled=!retro
  const sky=c.createLinearGradient(0,0,0,64)
  for(const [stop,colour] of [[0,'#080b1e'],[.28,'#211c42'],[.437,'#715381'],
    [.438,'#38335b'],[.75,'#17132e'],[1,'#100f25']] as const)sky.addColorStop(stop,colour)
  c.fillStyle=sky;c.fillRect(0,0,192,64)
  let seed=151
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<125;i++){
    c.fillStyle=i%6?'#acaadd66':'#fff0d9bb'
    c.fillRect(random()*192,random()*23,.42,.35)
  }
  const glow=c.createRadialGradient(135,10,2,135,10,18)
  glow.addColorStop(0,'#eccaff51');glow.addColorStop(1,'#ddaaff00')
  c.fillStyle=glow;c.fillRect(116,0,38,28)
  c.fillStyle='#fff4db';c.beginPath();c.arc(135,10,2.7,0,Math.PI*2);c.fill()
  for(let i=0;i<710;i++){
    const y=29+random()**2*34
    c.fillStyle=i%4?'#9387bc19':'#12102a42'
    c.fillRect(random()*192,y,1+random()*4,.28)
  }
  const dusk=c.createLinearGradient(0,0,119,0)
  dusk.addColorStop(0,'#090b1caa');dusk.addColorStop(1,'#090b1c00')
  c.fillStyle=dusk;c.fillRect(0,0,192,64)
  const water=c.createLinearGradient(0,64,0,576)
  for(const [i,colour] of ['#0f0b21','#0e0b20','#0c091b','#090716','#060511','#04030c','#020209','#010005'].entries())
    water.addColorStop([0,.084,.21,.35,.49,.64,.81,1][i],colour)
  c.fillStyle=water
  c.fillRect(0,64,192,512)
  const swell=c.createLinearGradient(0,60,0,68)
  swell.addColorStop(0,'#100f2500')
  swell.addColorStop(.5,'#100f25')
  swell.addColorStop(1,'#100f2500')
  c.fillStyle=swell;c.fillRect(0,60,192,8)
  // Light shafts break up the moonlit layer, fading before the reef.
  const light=c.createLinearGradient(0,64,0,186)
  light.addColorStop(0,'#c1b3ff10')
  light.addColorStop(1,'#9a83df00')
  c.fillStyle=light
  for(const [x,w] of [[111,3],[120,6],[129,13],[147,4],[155,2]]){
    c.beginPath()
    c.moveTo(x,64);c.lineTo(x+w,64);c.lineTo(x+w-66,306);c.lineTo(x-101,306);c.fill()
  }
  return c.canvas
}

export function surfacePainter(c:Context,retro:boolean,scale:number){
  const coast=scenery(retro),land=coastline(retro),vessel=tile(56*scale,28*scale)
  vessel.scale(scale,scale)
  drawBoat(vessel,retro,0,0,56,28)
  const snap=(n:number)=>retro?Math.round(n*2)/2:n
  function mark(colour:string,x:number,y:number,w:number,h:number){
    c.fillStyle=colour
    c.fillRect(snap(x),snap(y),w,h)
  }
  function water(tick:number,depth:number,column=30){
    const t=tick/50
    c.save()
    c.scale(scale,scale)
    c.translate(32,24)
    c.beginPath();c.rect(0,0,192,192);c.clip()
    // Spread the 320 pixels of available travel over camera rows 1–19.
    // Row zero shows the sky and the first 128 pixels of the same water.
    const descent=Math.max(0,Math.min(1,(depth-1)/18))
    const level=depth?64+320*descent:0
    const unit=coast.width/192
    c.drawImage(coast,0,level*unit,coast.width,coast.width,0,0,192,192)
    // Refracted moonlight fades away above the lower caves.
    if(level<155){
      const rays=c.createLinearGradient(0,65-level,0,155-level)
      rays.addColorStop(0,'#e1ddff');rays.addColorStop(1,'#978cfc00')
      c.fillStyle=rays
      for(const x of [111,121,134,149,155]){
        const u=snap(x+Math.sin(t*.86+x)*2)
        c.globalAlpha=.016+.011*Math.sin(t*1.3+x)
        c.beginPath();c.moveTo(u,65-level);c.lineTo(u+2.5,65-level)
        c.lineTo(u-25,155-level);c.lineTo(u-40,155-level);c.fill()
      }
      c.globalAlpha=1
    }
    // Suspended flecks move with the same clock in both views.
    for(let i=0;i<95;i++){
      const y=64+((i*83.17-t*(.45+i%3*.24))%512+512)%512-level
      if(y<0||y>=192)continue
      c.globalAlpha=(.34+.22*Math.sin(t*1.4+i))*(1-.45*descent)
      mark('#d3c7f5',96+95*Math.sin(i*72.73)+Math.sin(t*.63+i),y,.48,.48)
    }
    c.globalAlpha=1
    if(depth){
      c.restore()
      return
    }
    // The lantern turns once in nine seconds. Only the seaward half
    // catches the low mist and the broken crests beyond the dive boat.
    const beacon=land(c,column)
    const angle=t*2*Math.PI/9,front=Math.cos(angle)
    if(front>0&&beacon>-56&&beacon<248){
      c.save()
      c.translate(beacon-156.5,0)
      const x=156.5+Math.sin(angle)*49,y=30+front*14
      const beam=c.createLinearGradient(156.5,18.5,x,y)
      beam.addColorStop(0,'#ffdeb3')
      beam.addColorStop(1,'#e7b78900')
      c.globalAlpha=.14*front
      c.fillStyle=beam
      c.beginPath();c.moveTo(156,18.5);c.lineTo(x-7,y+2)
      c.lineTo(x+7,y-1);c.lineTo(157,18.5);c.fill()
      c.globalAlpha=.68*front**6
      mark('#fff0bb',155.5,18.5,2,.5)
      for(let i=0;i<13;i++){
        const phase=i*13+t*2
        c.globalAlpha=front*(.26+.15*Math.sin(phase))
        mark('#ffd2a2',x+Math.sin(i*23)*4+Math.sin(phase)-1,y+(i-6)*.54,1+i%3,.5)
      }
      c.restore()
    }
    for(let i=0;i<108;i++){
      const y=31+(i*37%64)/2,phase=t*2+i*13
      const reflection=i%3===0
      const x=(reflection?135+Math.sin(i*31)*(2+(y-31)*.38):i*71%192)+Math.sin(phase)*1.4
      c.globalAlpha=.29+.18*Math.sin(phase)
      mark(reflection?'#c5b8eb':i%2?'#7770a3':'#15122d',x,y,1+i%6,retro?.5:.28)
    }
    // Keep the physical surface at row 64. Only the glints move.
    for(let i=0;i<36;i++){
      const phase=i*11+t*1.7
      c.globalAlpha=.19+.15*Math.cos(phase)
      mark('#8479a7',i*37%192+Math.sin(phase)*1.6,63.5+Math.sin(i*17+t)*.8,1+i%5,.5)
    }
    c.globalAlpha=1
    c.restore()
  }
  function foreground(boat:number,pose:Match|undefined,tick:number,depth:number){
    const t=tick/50
    c.save()
    c.scale(scale,scale)
    c.beginPath();c.rect(32,24,192,192);c.clip()
    c.translate(boat,depth?9:73)
    c.imageSmoothingEnabled=!retro
    c.drawImage(vessel.canvas,0,0,56,28)
    if(!depth){
      // A deckhand looks over the rail as the diver leaves the seat.
      const lean=pose?.launch?Math.min(1,Math.max(0,pose.launch.d-1)/9):pose?.slot===70?1:.75
      deckhand(c,lean)
      for(let i=0;i<12;i++)mark(i%3?'#bdb4d7':'#605882',6+i*4+Math.sin(t*2+i),15+.4*Math.sin(i+t*3),2.5,.5)
      const launch=pose?.launch
      if(launch&&launch.d>=6){
        const f=(launch.d-6)/16
        for(let i=0;i<14;i++){
          const x=launch.seat-3+(i%2?1:-1)*(2+f*(4+i%6))
          const y=15-4*f*(1-f)*(2+i%5)
          mark(i%2?'#eee4ff':'#a198d9',x,y,.65,.9)
        }
      }
    }
    c.restore()
  }
  function paint(boat:number|undefined,pose:Match|undefined,tick:number,depth:number){
    water(tick,depth)
    if(boat!==undefined)foreground(boat,pose,tick,depth)
  }
  return Object.assign(paint,{water,vessel:foreground})
}
