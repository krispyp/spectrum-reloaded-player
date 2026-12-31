import type {Item} from './scuba-loot'
import type {Animal} from './scuba-marine'

// Draw both styles in the same 16-unit space. Pixelise the small cached
// tiles once so that fine ribs and metalwork stay still at Retro scale.
function tile(item:Item,retro:boolean){
  const {kind,open,empty}=item
  const size=kind==='large'||kind==='chest'?16:8
  const s=retro?3:6
  const el=document.createElement('canvas')
  el.width=size*s
  el.height=(kind==='large'?16:8)*s
  const c=el.getContext('2d')!
  c.scale(el.width/16,el.width/16)
  const path=(colour:string,shape:string,width=0)=>{
    const p=new Path2D(shape)
    if(width){c.lineWidth=width;c.strokeStyle=colour;c.stroke(p)}
    else{c.fillStyle=colour;c.fill(p)}
  }
  const box=(colour:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=colour;c.fillRect(x,y,w,h)
  }
  if(kind==='chest'){
    path('#261438','M2 8V2Q2 0 5 0H11Q14 0 14 2V8Z')
    box('#ad5435',3,1,10,6)
    box('#632a43',3,4,10,1)
    box('#ffd271',3,1,10,.8)
    for(const x of [3,11.5]){
      box('#ffaa48',x,1,1.5,6)
      box('#fff7b9',x,1,1,1.5)
    }
    box('#48203e',2,2.7,12,.9)
    box('#ffe883',7,2.5,2,3)
    box('#50213d',7.6,3.5,.8,1.5)
  }else if(kind==='air'){
    box('#251843',4,1,8,4)
    box('#ffc55d',4,0,6,2)
    for(const x of [2,9]){
      box('#15496b',x,4,5,12)
      box('#4de4df',x+1,4,4,10)
      box('#eeffff',x+1,5,1.5,8)
      box('#286187',x,8,5,2)
    }
  }else{
    if(open){
      path('#645449','M13 13L9 1Q16 1 14 14Z')
      path('#b29d82','M13 13Q9 10 9 1Q14 3 13 13')
      path('#e3dacf','M9 2Q13 5 12 11Z')
    }else{
      path('#645449','M1 8Q9 1 14 13Z')
      path('#b29d82','M1 8Q8 3 13 12Z')
    }
    path('#645449','M1 7Q6 12 14 13Q4 19 1 7')
    path('#b29d82','M1 8Q4 13 14 13Q6 18 1 8')
    path('#e9dcc1','M1 8Q6 13 13 13'+(open?'L9 2':''),.9)
    for(let i=0;i<6;i++)path(i%2?'#826e59':'#51493e','M'+(2+i*1.9)+' '+(10+Math.sqrt(i)*1.5)+'l1 1.8',.65)
    if(open&&!empty){
      for(const [i,col] of ['#8494ae','#b7d6cf','#f0ffff'].entries()){
        c.fillStyle=col;c.beginPath();c.arc(6-i*.45,10-i*.45,[2.4,2,1][i],0,Math.PI*2);c.fill()
      }
    }
  }
  if(retro){
    const img=c.getImageData(0,0,el.width,el.height)
    for(let i=3;i<img.data.length;i+=4)img.data[i]=img.data[i]>110?255:0
    c.putImageData(img,0,0)
  }
  return el
}

// Reuse two soft lights at both display scales. Draw them under all
// the collectible art so adjacent shells never wash out a pearl.
function itemLight(rgb:string){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  const glow=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,.38],[.19,.22],[.45,.085],[.72,.024],[1,0]])
    glow.addColorStop(r,'rgba('+rgb+','+a+')')
  c.fillStyle=glow
  c.fillRect(0,0,128,128)
  return canvas
}

export type LocalLight={x:number,y:number,r:number,power:number,colour:'amber'|'pearl'|'electric'}

export function localLights(items:Item[],animals:Animal[]=[],tick=0){
  const lights:LocalLight[]=[]
  for(const a of items){
    const chest=a.kind==='chest',small=a.kind==='small'
    if(a.kind==='air'||(!chest&&a.empty))continue
    const r=chest?20:small?11:17
    const x=a.x+(chest?8:small?3:6),y=a.y+(chest?4:small?5:10)
    lights.push({x,y,r,colour:chest?'amber':'pearl',power:chest?.62:a.open?.7:.28})
  }
  for(const a of animals){
    // 'ray' is the narrow electric swimmer. 'eel' is the spotted moray.
    if(a.kind!=='ray')continue
    // Two soft pools along the body, locked to the Spectrum frame clock.
    const power=.08+.68*((1+Math.cos(tick*Math.PI/55))/2)**3
    for(const t of [.25,.75]){
      const x=a.x+a.w*(a.vertical?.5:t),y=a.y+a.h*(a.vertical?t:.5)
      lights.push({x,y,r:23,power,colour:'electric'})
    }
  }
  return lights
}

export function lootPainter(c:CanvasRenderingContext2D,retro:boolean,s:number){
  const cache=new Map<string,HTMLCanvasElement>()
  const glow={pearl:itemLight('177,161,255'),amber:itemLight('255,155,66'),electric:itemLight('105,209,222')}
  let previous=new Map<number,Item>()
  const starts=new Map<number,number>()
  return (items:Item[],tick:number,lights=localLights(items))=>{
    c.save();c.scale(s,s)
    if(lights.length){
      c.save()
      c.beginPath();c.rect(32,24,192,192);c.clip()
      c.globalCompositeOperation='lighter'
      c.imageSmoothingEnabled=true
      for(const {x,y,r,colour,power} of lights){
        c.globalAlpha=power
        c.drawImage(glow[colour],x-r,y-r,2*r,2*r)
      }
      c.restore()
    }
    for(const a of items){
      const {kind,x,y,open,empty,id}=a
      const key=kind+open+empty
      if(!cache.has(key))cache.set(key,tile(a,retro))
      const w=kind==='large'||kind==='chest'?16:8,h=kind==='large'?16:8
      c.drawImage(cache.get(key)!,x,y,w,h)
      const before=previous.get(id)
      if(!before||!empty||before.x!==x||before.y!==y)starts.delete(id)
      else if(!before.empty)starts.set(id,tick)
      const age=tick-(starts.get(id)??-100)
      if(open&&!empty&&(tick+id)%85<10){
        const u=x+w*.35,v=y+h*.59
        c.fillStyle='white'
        c.fillRect(u-1.5,v-.3,3,.6);c.fillRect(u-.3,v-1.5,.6,3)
      }
      if(age<22&&y>=36){
        c.globalAlpha=1-age/22
        c.strokeStyle='#c3fffe';c.lineWidth=.48
        for(let k=0;k<3;k++){
          c.beginPath()
          c.arc(x+w*.4+k*1.6-2+Math.sin(age*.25+k),y+h*.59-age*.52+k*1.3,.65+k*.15,0,Math.PI*2)
          c.stroke()
        }
        c.globalAlpha=1
      }
    }
    previous=new Map(items.map(a=>[a.id,a]))
    c.restore()
  }
}
