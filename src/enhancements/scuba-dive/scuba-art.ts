type Colour = string | CanvasGradient
type Paint = (fill:(colour:Colour,path:string)=>void,
  box:(colour:Colour,x:number,y:number,w:number,h:number)=>void,
  shade:(a:string,b:string,top:number,bottom:number)=>Colour,
  c:CanvasRenderingContext2D)=>void
// Local coordinates measured from the top left of each visible figure.
// Draw at a lower sample rate for the stepped pixel treatment.
export function sprite(ctx:CanvasRenderingContext2D,retro:boolean,x:number,y:number,w:number,h:number,paint:Paint,top=0){
  const s=retro?3:14
  const layer=document.createElement('canvas')
  layer.width=w*s
  layer.height=h*s
  const c=layer.getContext('2d')!
  c.scale(s,s)
  c.translate(0,top)
  const fill:Parameters<Paint>[0]=(colour,path)=>{
    c.fillStyle=colour
    c.fill(new Path2D(path))
  }
  const box:Parameters<Paint>[1]=(colour,...args)=>{
    c.fillStyle=colour
    c.fillRect(...args)
  }
  const shade:Parameters<Paint>[2]=(a,b,top,bottom)=>{
    if(retro)return a
    const gradient=c.createLinearGradient(0,top,0,bottom)
    gradient.addColorStop(0,a)
    gradient.addColorStop(1,b)
    return gradient
  }
  paint(fill,box,shade,c)
  if(retro){
    const image=c.getImageData(0,0,layer.width,layer.height)
    for(let i=3;i<image.data.length;i+=4)image.data[i]=image.data[i]>=128?255:0
    c.putImageData(image,0,0)
  }
  ctx.drawImage(layer,x,y,w,h)
}

const navy='#081932',gold='#ffbc20'

// Keep the same proportions in the swim, reach and boat drawings.
function cylinder(c:CanvasRenderingContext2D,x:number,y:number,length:number,angle=0){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(length/5.8,1)
  const metal=c.createLinearGradient(0,0,0,1.86)
  metal.addColorStop(0,'#ffdc48')
  metal.addColorStop(.28,'#fff69e')
  metal.addColorStop(.54,'#ffcb24')
  metal.addColorStop(1,'#b85b0d')
  c.fillStyle=metal
  c.beginPath()
  c.roundRect(0,0,5.35,1.86,.8)
  c.fill()
  c.fillStyle='#283649'
  c.fillRect(1.12,0,.39,1.86)
  c.fillRect(4.08,0,.39,1.86)
  c.fillRect(5.25,.58,.55,.72)
  c.fillStyle='#a7cad7'
  c.fillRect(5.27,.54,.48,.32)
  c.restore()
}

function hood(c:CanvasRenderingContext2D,x:number,y:number,angle=0,glint=0){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  const paint=(colour:string,path:string)=>{
    c.fillStyle=colour
    c.fill(new Path2D(path))
  }
  paint(navy,'M-1.8 .9L-1.5 -.2Q-1.5 -1.7 .1 -1.7Q1.6 -1.7 1.45 .1L1.16 1.35L.3 1.6L-.65 1Z')
  paint('#386483','M-1.5 -.2Q-1.1 -2.3 1.1 -1.28Q-.8 -1.6 -1.5 -.2')
  paint('#d78b5d','M.1 -.2L1.36 -.25L1.45 .71L.7 1.2L.1 .66Z')
  paint('#2d7790','M-1.5 -.6L.25 -.8L.1 -.27H-1.5Z')
  paint('#6ad5df','M-.1 -.77L1.62 -.85L1.5 .14L.57 .35L.04 .07Z')
  paint('#24617b','M.2 -.12L1.55 -.53L1.46 .07L.54 .31Z')
  c.fillStyle='#ecffff'
  c.fillRect(.44+glint,-.77,.5,.34)
  c.fillStyle=navy
  c.beginPath()
  c.arc(1.22,.9,.54,0,Math.PI*2)
  c.fill()
  c.fillStyle='#9aafae'
  c.fillRect(1.1,.65,.4,.39)
  c.restore()
}

// Expand from the game's loss marker, then let the last breath disperse.
// Keep the lantern's warm glints in the centre for the first few steps.
export function lossBubbles(c:CanvasRenderingContext2D,scale:number,
  pose:{x:number,y:number,w:number,h:number},age:number,waterline?:number){
  const t=Math.min(1,Math.floor(age/2)/30)
  c.save()
  c.scale(scale,scale)
  if(waterline!==undefined){
    c.beginPath()
    c.rect(32,waterline,192,216-waterline)
    c.clip()
  }
  c.translate(pose.x+pose.w/2,pose.y+pose.h/2)
  for(let i=0;i<18;i++){
    const a=i*2.4,r=(.22+.78*Math.min(1,t*4))*(3+i%6)
    const x=r*Math.cos(a)+t*Math.sin(i+t*8)*2
    const y=r*Math.sin(a)-t*t*(6+i%5*3)
    const size=.54+(i%4)*.28
    c.globalAlpha=Math.min(1,(1-t)*3)
    c.beginPath()
    c.arc(x,y,size,0,2*Math.PI)
    c.fillStyle=i%3===0&&t<.32?'#ffd68d':'#696da984'
    c.fill()
    c.lineWidth=.32
    c.strokeStyle='#bfbfee'
    c.stroke()
    c.fillStyle='#fff5dd'
    c.fillRect(x-size*.6,y-size*.7,.57,.46)
  }
  c.restore()
}

// The boat roll is drawn in a 16-unit cell, clipped to the measured
// bounds of each pose. Both styles use the same joints and equipment.
export function boatDiver(ctx:CanvasRenderingContext2D,retro:boolean,slot:number,w:number,h:number){
  sprite(ctx,retro,0,0,w,h,(fill,box,_shade,c)=>{
    if(slot===68||slot===69){
      lossBubbles(c,1,{x:0,y:0,w,h},12)
      return
    }
    if(slot<=71){
      fill(navy,'M1 3H3L4 5V9H1V4Z')
      c.save()
      c.translate(4,0)
      c.scale(-1,1)
      hood(c,2,1.8)
      c.restore()
      box('#3287ba',1,4,1,3)
      cylinder(c,2.27,7.93,4.75,-Math.PI/2)
      if(slot===70){
        fill(navy,'M1 7H5L4 10L2 13H0L2 10Z')
        fill(gold,'M1 10L3 11L2 13H0Z')
        fill('#3796c3','M1 5L4 6L5 4L6 5L5 7H1Z')
        box('#ff9863',5,4,1,1)
      }
      return
    }
    const tuck=slot===72,roll=slot===73
    if(tuck){
      fill(navy,'M0 1L2 0L4 4L6 3L9 4L11 1L12 2L10 6L7 7L3 6Z')
      fill(gold,'M0 1L2 0L3 2L1 3Z M10 2L11 0L12 1L12 3Z')
      fill('#3883ad','M2 3L5 4L8 3L9 5H4Z')
      cylinder(c,3,5,6)
    }else{
      fill(navy,roll?'M0 0L2 1L6 6L8 5L14 8L12 12L7 10L4 7L2 5L0 4L3 4Z':
        'M0 1L2 0L4 4L7 4L10 5L9 8L4 6L1 7L0 5L2 4Z')
      fill(gold,roll?'M0 0L3 2L2 3Z M0 3L3 4L3 5L0 4Z':'M0 1L2 0L3 3L1 3Z M0 5L3 4L2 6L0 7Z')
      const y=roll?6:3
      box('#3287ba',4,y+1,5,1.4)
      cylinder(c,5,y,5)
      fill(navy,`M${w-6} ${h-4}l1 3h2v1h-3l-1.5-4Z`)
      fill('#3684ab',`M${w-6.5} ${h-3.7}l1.2 2.5h-.65l-1.3-2.5Z`)
      box('#f69861',w-5,h-1,1.5,.8)
    }
    const x=tuck?4:w-4,y=tuck?1:h-5
    hood(c,x+2,y+2,tuck?-Math.PI/2:.23)
  })
}
export function drawDiver(ctx:CanvasRenderingContext2D,retro:boolean,x:number,y:number,w:number,h:number,phase=0){
  sprite(ctx,retro,x,y,w,h,(fill,box,_shade,c)=>{
    // Knee, ankle and fin tip for each leg. The blades flex after the
    // ankle moves. Keep the tank, eye and outstretched hand steady.
    const kicks=[
      [[4.8,2.5,2.8,1.1,.1,.25],[4.8,3.4,3,3.36,0,3.78]],
      [[4.7,2.2,2.35,.1,.25,-1.7],[4.9,3.4,3.2,4.58,0,3.8]],
      [[4.7,3.4,2.7,4,.2,4.75],[4.8,2.37,2.8,1.5,.15,-.76]],
      [[4.6,2.85,2.6,2.8,.15,2.49],[4.5,2.52,2.6,1.96,.1,1.55]]
    ]
    c.lineCap='round'
    c.lineJoin='round'
    const stroke=(path:string,colour:string,width:number)=>{
      c.strokeStyle=colour
      c.lineWidth=width
      c.stroke(new Path2D(path))
    }
    for(const [i,[kx,ky,ax,ay,tx,ty]] of kicks[phase].entries()){
      stroke(`M7.9 2.6Q6.3 2.35 ${kx} ${ky}L${ax} ${ay}`,navy,i?1.42:1.16)
      stroke(`M7.6 2.56L${kx+.54} ${ky}`,i?'#102943':navy,1.73)
      stroke(`M7.7 2.43L${kx} ${ky-.2}L${ax} ${ay-.12}`,i?'#397da2':'#215175',.45)
      c.save()
      c.translate(ax,ay)
      c.rotate(Math.atan2(ay-ty,ax-tx))
      const len=Math.hypot(ax-tx,ay-ty)
      c.scale(len/3,1)
      fill(i?gold:'#e99013','M.25 -.28Q-1 -.27 -3 -.64L-2.77 .61Q-1.25 .51 0 .23Z')
      fill('#fff086','M0 -.22L-3 -.64L-2.92 -.29Z')
      fill('#a54a12','M-.55 .05L-2.66 .18L-2.91 -.04Z')
      c.restore()
    }
    fill(navy,'M6 2Q8 1 11.8 1.45L13.75 2.4L12.1 4.16Q10 4.36 7.4 3.27L6 3.2Z')
    fill('#23577b','M6 2L11.7 1.6L12.9 2.47L10.4 3.06L7 2.67Z')
    fill('#417e98','M7 2.15L10 1.76L8.5 2.38Z')
    box('#112039',7.7,1.66,.62,1.91)
    box('#95b1b8',7.71,2.8,.6,.42)
    cylinder(c,6.94,.03,5.35)
    fill(navy,'M9.9 1.62L10.6 1.46L11.83 3.3L11.1 3.6Z')
    hood(c,14.19,2.77,0,[0,.24,.44,.22][phase])
    stroke('M12 .98Q13 1.33 12.4 2.94C11.74 5.2 14.2 5.59 15.38 3.76',navy,.5)
    stroke('M12.38 3.47Q12.6 5.91 15.27 3.95','#76a0ae',.19)
    // Leading arm and the foreshortened far glove.
    stroke('M11.8 3.42L12.9 5.1L14.4 5.67','#122d48',.72)
    stroke('M10.68 3.1L11.85 5.41L13.94 6.37',navy,1.18)
    stroke('M10.63 2.91L11.97 5.13L13.62 5.94','#347da2',.48)
    fill('#e49b6c','M13.47 5.94L14.48 5.98L15.33 6.53L14.09 6.92L13.42 6.62Z')
    box('#edc348',13.02,5.76,.34,.89)
  },[0,2,1,0][phase])
}

// A bent waist, trailing fins and a hand reaching down to the shell.
// These are held interactions, independent of the four swimming kicks.
export function collectingDiver(ctx:CanvasRenderingContext2D,retro:boolean,down:boolean){
  sprite(ctx,retro,0,0,down?8:16,down?16:8,(fill,box,_shade,c)=>{
    const suit='#235689',light='#3684ab'
    if(down){
      fill(navy,'M5 0 H6 L5 3 L7 1 H8 L5 5 L3 8 L5 10 L6 13 L3 14 L1 11 L0 8 L4 3Z')
      fill(gold,'M5 0 H6 L5 3 H4Z M7 1 H8 L6 4 H5Z')
      fill(light,'M5 4 L3 8 L4 10 L2 9 L2 7Z')
      cylinder(c,1.86,6.1,5.9,1.42)
      fill(suit,'M3 9 L7 10 L8 13 H7 L6 11 L4 11Z')
      box('#ff9863',7,12,1,1)
      hood(c,4,14.14,Math.PI/2)
    }else{
      fill(navy,'M0 5 L5 2 L8 1 H12 L14 4 L10 5 L6 4 L2 8 L1 7 L4 4 L0 6Z')
      fill(gold,'M0 5 L3 3 V4 L0 6Z M1 7 L3 5 L4 6 L2 8Z')
      fill(light,'M4 3 L8 2 L9 3 L5 4Z')
      cylinder(c,6.25,0,5.8)
      fill(suit,'M9 3 H11 L12 7 H11 L10 5 L9 8 H8Z')
      box('#ff9863',8,7,1,1)
      hood(c,14.05,4,.38)
    }
  })
}
