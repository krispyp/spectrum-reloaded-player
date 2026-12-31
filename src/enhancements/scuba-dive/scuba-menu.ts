import {diveCoast} from './dive-coast'
import {diveTitle,pixelTitle} from './scuba-title'
import {drawBoat} from './scuba-boat'

const prompts=new Map([
  [1785290786,'title'],[3173793826,'save'],[466124800,'load'],
  [1771524320,'Clockwise'],[2468973632,'Anticlockwise'],
  [3257591680,'Accelerate'],[4173756592,'Decelerate']
])

// Only the centre display is stable. JSSpeccy can change the outer border.
// The table heading is fixed but the ten rows and name cursor are live.
export function readMenu({data,width,height}:ImageData){
  if(width!==320||height!==240)return
  function hash(y:number,h:number){
    let n=0
    for(let j=y;j<y+h;j++)for(let i=(j*320+32)*4,end=i+1024;i<end;i+=4)
      n=(31*n+(data[i]<<16)+(data[i+1]<<8)+data[i+2])>>>0
    return n
  }
  const key=hash(24,192)
  const kind=prompts.get(key)
  if(kind)return {kind,key}
  if(hash(24,56)!==1389103984||hash(208,8)!==1684013056)return
  const prompt=hash(192,8)
  if(prompt===226465968)return {kind:'scores',key}
  if(prompt===1684013056){
    // The table temporarily lacks a skill prompt while its rows are being
    // printed. A live name has a single partial yellow field on blue.
    for(let y=80;y<160;y+=8)for(let x=40;x<104;x+=8){
      const i=(320*y+x)*4
      if(data[i]===32||data[i+32]!==32)continue
      let cursor=true
      for(let j=0;j<8;j++)for(let k=0;k<8;k++){
        const p=i+4*(320*j+k)
        if(data[p]!==data[i]||data[p+32]!==32)cursor=false
      }
      if(cursor)return {kind:'entry',key}
    }
    return {kind:'table',key}
  }
}

type Pen=CanvasRenderingContext2D
const gold='#ffda6a',cream='#fff5d8',lavender='#c4b6ec',navy='#0a102c'

// The idle cave has a vertical title in place of the gauges. Everything
// to its left, including the area behind the prompt, can move.
export function idleCave({data:d,width,height}:ImageData){
  if(width!==320||height!==240||d[(24*320+224)*4]!==32)return false
  let hash=0
  for(let y=24;y<216;y++)for(let i=(320*y+224)*4,end=i+256;i<end;i+=4)
    hash=(hash*31+(d[i]<<16)+(d[i+1]<<8)+d[i+2])>>>0
  return hash===2653968224
}

export function idlePainter(ctx:Pen,retro:boolean,scale:number){
  let plaque:HTMLCanvasElement|undefined
  return ()=>{
    if(!plaque){
      plaque=document.createElement('canvas')
      const s=retro?1:scale
      plaque.width=256*s
      plaque.height=192*s
      const c=plaque.getContext('2d')!
      c.scale(s,s)
      const g=c.createLinearGradient(0,0,0,192)
      g.addColorStop(0,'#392f5c')
      g.addColorStop(1,navy)
      c.fillStyle=g;c.fillRect(192,0,64,192)
      c.fillStyle='#9387bc';c.fillRect(192,0,1,192)
      for(const [i,ch] of [...'SCUBADIVE'].entries()){
        const x=i<5?211:237,y=(i<5?14:4)+i*20
        label(c,ch,x+1,y+2,21,'#05112e')
        label(c,ch,x,y,21,i<5?lavender:gold)
      }
      c.fillStyle=navy;c.fillRect(35,84,114,16)
      c.fillStyle=gold;c.fillRect(35,84,114,1);c.fillRect(35,99,114,1)
      label(c,'PRESS ANY KEY',92,92,11,cream)
    }
    ctx.drawImage(plaque,32*scale,24*scale,256*scale,192*scale)
  }
}

function label(c:Pen,value:string,x:number,y:number,size:number,colour:string){
  c.fillStyle=colour
  c.font='bold '+size+'px monospace'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(value,x,y)
}

function heading(c:Pen,y:number,w:number,h:number){
  c.save()
  c.translate(128,y)
  c.transform(1,0,-.17,1,0,0)
  c.font='1000 32px Arial, sans-serif'
  c.textAlign='center'
  c.textBaseline='alphabetic'
  const word='SCUBA DIVE'
  c.scale(w/c.measureText(word).width,h/23)
  c.lineJoin='round'
  c.strokeStyle='#150e37';c.lineWidth=5
  c.strokeText(word,0,3);c.strokeText(word,0,0)
  c.fillStyle='#a43749';c.fillText(word,0,3)
  c.fillStyle='#ed7935';c.fillText(word,0,1.6)
  const light=c.createLinearGradient(0,-23,0,0)
  light.addColorStop(0,'#fffde2');light.addColorStop(.48,'#ffec8a')
  light.addColorStop(.5,'#ffc245');light.addColorStop(1,'#fd962a')
  c.fillStyle=light;c.fillText(word,0,0)
  c.restore()
}

function scene(c:Pen,coast:HTMLCanvasElement,retro:boolean){
  c.drawImage(coast,0,0,400,104,0,0,256,76)
  const water=c.createLinearGradient(0,76,0,153)
  water.addColorStop(0,'#332e59');water.addColorStop(.31,'#242047')
  water.addColorStop(.72,'#171631');water.addColorStop(1,navy)
  c.fillStyle=water;c.fillRect(0,76,256,116)
  const rays=c.createLinearGradient(0,76,0,148)
  rays.addColorStop(0,'#c1b3ff36');rays.addColorStop(1,'#9a83df00')
  c.fillStyle=rays
  for(const x of [15,54,89,101,155,173,185,211,250]){
    c.beginPath();c.moveTo(x,76);c.lineTo(x+5,76);c.lineTo(x-12,148);c.lineTo(x-36,148);c.fill()
  }
  for(let i=0;i<95;i++){
    const x=i*87.37%256
    c.fillStyle=i%3?'#9387bc66':'#ffd3a655'
    c.fillRect(x,67+(i*5.71%9),1+i%5,.4)
    c.fillStyle='#d3c7f597';c.fillRect(x,78+(i*13.32%66),.6,.55)
  }
  c.fillStyle=lavender;c.fillRect(0,76,256,.6)
  drawBoat(c,retro,126,55,43,21.5)
  heading(c,32,198,23)
}

function choices(c:Pen){
  label(c,'1-4  SELECT SKILL     K  REDEFINE KEYS',128,170,10,lavender)
}

function scores(c:Pen,frame:ImageData,kind:string,retro:boolean){
  c.fillStyle='#0b0c23f5';c.fillRect(0,41,256,151)
  for(const [x,word] of [[32,'NAME'],[96,'CHESTS'],[160,'PEARLS'],[224,'SCORE']] as const)
    label(c,word,x,49,8,gold)
  for(let row=0;row<10;row++){
    const top=56+row*9
    c.fillStyle=row%2?'#211c42':'#262245';c.fillRect(4,top,248,8.8)
    // Keep arbitrary initials, punctuation and the live block cursor. Only
    // light the black dots the Spectrum actually printed on this row.
    for(let y=0;y<8;y++)for(let x=0;x<256;x++){
      const i=4*((80+row*8+y)*320+x+32)
      if(frame.data[i]||frame.data[i+1]||frame.data[i+2])continue
      c.fillStyle=x>=192?gold:x<64?cream:lavender
      if(retro)c.fillRect(x,top+y,1,1)
      else{c.beginPath();c.arc(x+.5,top+y+.5,.54,0,2*Math.PI);c.fill()}
    }
  }
  if(kind==='entry')label(c,'ENTER NAME',128,167,11,cream)
  if(kind==='scores')choices(c)
}

export function menuPainter(ctx:Pen,retro:boolean,scale:number){
  let last:number|undefined
  const s=retro?2:6,tile=document.createElement('canvas')
  tile.width=256*s;tile.height=192*s
  const c=tile.getContext('2d')!
  c.scale(s,s)
  c.imageSmoothingEnabled=!retro
  let coast:HTMLCanvasElement|undefined
  return (frame:ImageData)=>{
    const menu=readMenu(frame)
    if(!menu)return false
    const {key,kind}=menu
    if(key!==last){
      if(kind==='title'||kind==='save'){
        if(retro)c.drawImage(pixelTitle(frame),0,0)
        else diveTitle(c,false)
        if(kind==='save'){
          c.fillStyle='black';c.fillRect(0,168,256,24)
          label(c,'Start tape, then press any key.',128,176,10,cream)
        }
      }else{
        coast??=diveCoast()
        scene(c,coast,retro)
        if(kind==='scores'||kind==='entry'||kind==='table')scores(c,frame,kind,retro)
        else{
          c.fillStyle='#10132bee';c.fillRect(16,94,224,61)
          if(kind==='load')label(c,'LOAD ?  (Y/N)',128,124,13,gold)
          else{
            label(c,'PRESS ANY KEY FOR',128,110,9,lavender)
            label(c,kind.toUpperCase(),128,133,15,gold)
          }
        }
      }
      last=key
    }
    ctx.fillStyle='#090d29';ctx.fillRect(0,0,320*scale,240*scale)
    ctx.drawImage(tile,32*scale,24*scale,256*scale,192*scale)
    return true
  }
}
