import {plane} from './cold-backdrop'
import {titlePicture} from './miner-title'

// Local playfield coordinates. In the Bug-Byte room 20 map, wall 0x26
// spans row 4 under the house and row 7 under the meadow. Columns 21
// and 31 continue down for three rows beside the door and right wall.
export function finalRoof(x:number){
  return x<152 || (x>=168 && x<176) || x>=248 ? 64 : 40
}
export function finalSurface(){
  const picture=titlePicture()
  if(!picture)return
  const rock=plane(),c=rock.getContext('2d')!
  const image=c.createImageData(256,128)
  const src=new Uint32Array(picture.data.buffer),dst=new Uint32Array(image.data.buffer)
  const {sin,cos,floor,round}=Math
  const grass=[]
  // Retain the foreground bank by the water. On the hill, stop at
  // the lawn just beyond the cottage foundations and the wheels.
  for(let x=0;x<256;x++){
    const u=Math.min(1,Math.max(0,(x-103)/49))
    const slope=u*u*(3-2*u)
    const depth=round(59-27*slope+sin(x*.15)*.7+sin(x*.47)*.5)
    grass.push(depth)
    const height=100-26*slope
    for(let y=0;y<depth;y++){
      dst[256*y+x]=src[320*floor((y+.5)*height/depth)+floor((x+.5)*1.25)]
    }
  }
  c.putImageData(image,0,0)
  const dot=(x:number,y:number,s:string,w=1,h=1)=>{
    c.fillStyle=s;c.fillRect(x,y,w,h)
  }
  // Cottage doorway, aligned to the garden path in the ending.
  dot(189,20,'#582734',9,11)
  dot(190,21,'#a14b36',7,9)
  for(const x of [191,193,195])dot(x,21,'#7f342e',1,9)
  dot(191,25,'#ffd468')
  dot(189,30,'#d69055',9)
  // Facets vary inside the solid mass. Keep the rim precisely on the
  // last solid pixel, including the stepped returns either side of the exit.
  for(let x=0;x<256;x++){
    const bottom=finalRoof(x)
    const top=grass[x]
    for(let y=top;y<bottom;y++){
      const j=y-top
      const seam=y+floor(2*sin(x*.34)+sin(x*.7))
      const joint=(x+floor(y*.6)+(seam>>2)*5)%11
      const shade=(floor((x+floor(y*.6)+(seam>>2)*5)/11)*7+(seam>>2)*3)%5
      let col=j===0?'#859832':j===1?'#47592b':j<4?'#83412e':
        ['#573142','#38253b','#482636','#693544','#37223b'][shade]
      if(j>1 && (!joint || seam%4===3))col='#271a31'
      else if(j>2 && seam%4===0)col=shade<2?'#a5523b':'#74404a'
      if(j===1 && x%7<3)col='#a1a839'
      if(y===bottom-2)col='#3b2038'
      if(y===bottom-1)col='#ed9952'
      if(y>=40 && (x===151 || x===168 || x===175 || x===248))col='#e69653'
      dot(x,y,col)
    }
  }
  for(const x of [149,169,249]){
    for(let y=40;y<63;y+=4)dot(x,y,'#ffb252',2)
  }
  return (ctx:CanvasRenderingContext2D,t:number)=>{
    ctx.save()
    // Light falls behind all live objects. No opaque decoration in
    // the space where a jump can pass.
    for(const x of [157,182]){
      const glow=ctx.createRadialGradient(x,40,0,x,40,30)
      glow.addColorStop(0,'#ffae5359')
      glow.addColorStop(1,'#ffae5300')
      ctx.globalAlpha=1
      ctx.fillStyle=glow
      ctx.fillRect(x-30,40,60,30)
      for(let y=0;y<38;y++){
        ctx.globalAlpha=(1-y/38)**2*(.18+.03*sin(t*2+x))
        ctx.fillStyle='#ffb448'
        ctx.fillRect(round(x-y*.52),40+y,3+floor(y*.24),1)
      }
      for(let i=0;i<5;i++){
        const y=(i*7+t*3)%33
        ctx.globalAlpha=.55*sin(Math.PI*y/33)
        ctx.fillStyle='#ffdb84'
        ctx.fillRect(round(x-y*.4+cos(t+i)*2),40+floor(y),1,1)
      }
    }
    ctx.globalAlpha=1
    ctx.drawImage(rock,0,0)
    ctx.fillStyle='#fff1ab'
    for(let i=0;i<6;i++){
      ctx.globalAlpha=.36+.28*sin(t*2.7+i*4)
      ctx.fillRect(70+(i*7)%12+round(2*sin(t+i)),47+i,3+i%3,1)
    }
    ctx.globalAlpha=.16+.08*sin(t*2)
    for(const x of [178,184])for(const y of [22,25])ctx.fillRect(x,y,4,2)
    for(let i=0;i<4;i++){
      const u=(t*.18+i/4)%1
      ctx.globalAlpha=.4*sin(Math.PI*u)
      ctx.fillRect(round(192-34*u),round(12-5*u+sin(t+u*8)),2+floor(u*4),1)
    }
    ctx.restore()
  }
}
