// Fingerprints of the standard 48K digit cells, in numerical order.
// Read the presented display so refills and deposits follow the game's timing.
const digits=[931988544,3848925786,740642016,3997512319,3314643932,
  1071210529,969157890,2380454881,2015914720,591070398]

export function readPanel({data,width,height}:ImageData){
  if(width!==320||height!==240)return
  function rgb(x:number,y:number){
    const i=(y*320+x)*4
    return (data[i]<<16)|(data[i+1]<<8)|data[i+2]
  }
  const yellow=0xe0c010
  if(rgb(224,24)!==yellow||rgb(287,215)!==yellow||rgb(227,118)!==yellow)return
  function number(x:number,y:number,count:number){
    let value=''
    for(let k=0;k<count;k++){
      let hash=0
      for(let j=0;j<8;j++)for(let i=0;i<8;i++){
        const colour=rgb(x+k*8+i,y+j)
        if(colour!==yellow&&colour!==0)return
        hash=(hash*31+Number(!colour))>>>0
      }
      const digit=digits.indexOf(hash)
      if(digit<0)return
      value+=digit
    }
    return value
  }
  const high=number(232,40,6),score=number(232,56,6),held=number(240,72,4)
  if(!high||!score||!held)return
  function marker(x:number,y:number,count:number,step:number,colours:number[]){
    let index=-1
    for(let i=0;i<count;i++){
      if(!colours.includes(rgb(x,y+i*step)))continue
      if(index!==-1)return -1
      index=i
    }
    return index
  }
  const air=marker(236,82,16,8,[0x40b010,0xc04010])
  const depth=marker(252,82,16,8,[0x50c0b0])
  const skill=marker(264,80,4,16,[0x3040ff])
  const lives=marker(264,152,4,16,[0x3040ff])
  if(Math.min(air,depth,skill,lives)<0)return
  return {high,score,held,air,depth,skill:skill+1,lives:lives+1,warning:rgb(236,82+air*8)===0xc04010}
}

type Panel=NonNullable<ReturnType<typeof readPanel>>
type Pen=CanvasRenderingContext2D

// Single-stroke engravings share a four by six design grid in both views.
const letters:Record<string,string>={
  A:'M0 6V2L1.5 0H2.5L4 2V6M0 3.5H4',C:'M4 1L3 0H1L0 1V5L1 6H3L4 5',
  D:'M0 0H2.5L4 1.5V4.5L2.5 6H0Z',E:'M4 0H0V6H4M0 3H3',
  G:'M4 1L3 0H1L0 1V5L1 6H4V3H2.5',H:'M0 0V6M4 0V6M0 3H4',
  I:'M0 0H4M2 0V6M0 6H4',K:'M0 0V6M4 0L0 3.5M1.5 2.2L4 6',
  L:'M0 0V6H4',N:'M0 6V0L4 6V0',O:'M1 0H3L4 1V5L3 6H1L0 5V1Z',
  P:'M0 6V0H3L4 1V2.5L3 3.5H0',R:'M0 6V0H3L4 1V2L3 3H0M2 3L4 6',
  S:'M4 .5L3 0H1L0 1V2L1 3H3L4 4V5L3 6H1L0 5.5',T:'M0 0H4M2 0V6',
  V:'M0 0V2L2 6L4 2V0',X:'M0 0L4 6M4 0L0 6',Y:'M0 0L2 3L4 0M2 3V6',
  0:'M1 0H3L4 1V5L3 6H1L0 5V1ZM1.6 3.6L2.4 2.4',
  1:'M.5 1.5L2 0V6M.5 6H3.5',2:'M0 1L1 0H3L4 1V2L0 5V6H4',
  3:'M0 0H4L2 3H3L4 4V5L3 6H1L0 5',4:'M3 6V0L0 3.5V4H4',
  5:'M4 0H0V3H3L4 4V5L3 6H0',6:'M4 0H1L0 1V5L1 6H3L4 5V4L3 3H0',
  7:'M0 0H4V1L1.5 6',8:'M1 0H3L4 1V2L3 3H1L0 2V1ZM1 3L0 4V5L1 6H3L4 5V4L3 3',
  9:'M4 3H1L0 2V1L1 0H3L4 1V5L3 6H0'
}

function paint(c:Pen,p:Panel,retro:boolean){
  const ink='#090b1c',light='#86719b',shadow='#211c42',steel='#262245'
  const box=(x:number,y:number,w:number,h:number,colour:string|CanvasGradient)=>{
    c.fillStyle=colour;c.fillRect(x,y,w,h)
  }
  function text(word:string,x:number,y:number,colour:string,size=1,spacing=7,vertical=false){
    c.save()
    c.strokeStyle=colour;c.lineWidth=1.15
    c.lineCap=retro?'square':'round'
    c.lineJoin=retro?'bevel':'round'
    for(let i=0;i<word.length;i++){
      const offset=(i-(word.length-1)/2)*spacing
      c.save()
      c.translate(x+(vertical?0:offset),y+(vertical?offset:0))
      c.scale(size,size);c.translate(-2,-3)
      c.stroke(new Path2D(letters[word[i]]))
      c.restore()
    }
    c.restore()
  }
  const enamel=c.createLinearGradient(0,0,64,192)
  for(const [i,col] of ['#51436b','#30284c','#463961','#211c42','#38335b'].entries())
    enamel.addColorStop(i/4,col)
  box(0,0,64,192,ink)
  box(1,1,62,190,shadow)
  box(1,1,61,189,light)
  box(2,2,59,187,enamel)
  for(const x of [4,60]){
    box(x-.5,7,.5,178,'#17152e')
    box(x,7,.5,178,light)
    for(const y of [4,54,96,138,188]){
      box(x-1.5,y-1.5,3,3,light)
      box(x-1.5,y-1.5,3,2.5,shadow)
      box(x-1,y-.5,2,.7,ink)
    }
  }
  for(const [i,[title,value]] of [['HIGH',p.high],['SCORE',p.score],['HELD',p.held]].entries()){
    const y=5+i*17
    const w=i===2?36:51
    text(title,32,y,'#ffe5c7',.79,6.5)
    box(32-w/2,y+3.5,w,10.5,light)
    box(32-w/2,y+3.5,w,10,shadow)
    box(33-w/2,y+4,w-2,9,ink)
    box(33-w/2,y+4,w-2,1.5,'#070719')
    text(value,32,y+8.5,i===1?'#ffffed':'#ffd3a6',1,7.5)
  }
  box(6,54,52,.5,shadow);box(6,54.5,52,.5,light)
  for(const [x,name,band] of [[12,'OXYGEN',p.air],[28,'DEPTH',p.depth]] as const){
    text(name,x+8,120,'#ffe5c7',.86,8,true)
    box(x-5,56,10,129,light)
    box(x-5,56,10,128,shadow)
    box(x-4.5,56.5,9,127,ink)
    for(let j=0;j<16;j++){
      const y=56+j*8
      const active=j===band
      const colour=x===28?'#d6bcff':p.warning?'#ff492e':'#87dfbd'
      box(x-3.5,y+1,7,6,active?colour:steel)
      box(x-3.5,y+1,7,1,active?'#ffffff':'#51436b')
      box(x-3.5,y+2,1,5,active?'#ffffff71':'#403450')
      box(x-3.5,y+4,j%4===0?3:1.5,.5,active?ink:'#acaadd')
      if(active)box(x+1,y+3,1.5,2,ink)
    }
  }
  for(const [y,name,value] of [[56,'SKILL',p.skill],[128,'LIVES',p.lives]] as const){
    text(name,52,y+28,'#ffe5c7',.86,8,true)
    box(38.5,y,11,57,light)
    box(38.5,y,11,56,shadow)
    box(39,y+.5,10,55,ink)
    for(let n=1;n<=4;n++){
      const v=y+4+16*(n-1),active=n===value
      if(active){
        box(39.5,v-3.5,9,7,'#79579d')
        box(39.5,v-3.5,9,.5,'#edb17e')
      }
      text(String(n),44,v,active?'#ffffff':'#acaadd',.86)
    }
  }
}

export function panelPainter(ctx:Pen,retro:boolean,scale:number){
  const tile=document.createElement('canvas'),s=retro?2:6
  tile.width=64*s;tile.height=192*s
  const pen=tile.getContext('2d')!
  pen.scale(s,s)
  let last=''
  return (panel:Panel)=>{
    const key=JSON.stringify(panel)
    if(last!==key){
      paint(pen,panel,retro)
      last=key
    }
    ctx.drawImage(tile,224*scale,24*scale,64*scale,192*scale)
  }
}
