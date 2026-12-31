import { scoreText } from "./miner-score"
import { keyCell, patrolPose, type minerAnchor } from "./cavern-art"

type Paint = string | CanvasGradient

export function createModernCavern(c:CanvasRenderingContext2D, cave:HTMLCanvasElement) {
  const stock=document.createElement("canvas")
  stock.width=320
  stock.height=240
  const copy=stock.getContext("2d")!
  const box=(x:number,y:number,w:number,h:number,r:number,fill:Paint)=>{
    c.fillStyle=fill
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  const oval=(x:number,y:number,w:number,h:number,fill:Paint)=>{
    c.fillStyle=fill
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  const line=(colour:string,width:number,...points:number[])=>{
    c.strokeStyle=colour
    c.lineWidth=width
    c.beginPath()
    c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  const gradient=(y:number,h:number,...stops:string[])=>{
    const g=c.createLinearGradient(0,y,0,y+h)
    stops.forEach((colour,i)=>g.addColorStop(i/(stops.length-1),colour))
    return g
  }
  const fractures=[
    "M2.5 0L4 2.2L3 3.4L4.7 5L4 7M3 3.4L1.6 3L0 4",
    "M5.8 0L4.2 1.4L4.8 3L2.7 4L3 5.8L2 7M4.8 3L6 3.6L8 3",
    "M3.5 0L2.9 1.6L5 3L4.1 4.8L6 7M4.1 4.8L2.4 4.4L1.5 5.5",
    "M5 0L5.4 1.5L3.2 2.5L4 4.2L2.5 7M3.2 2.5L1.6 1.7M4 4.2L6 4.4L7 5.5"
  ].map(d=>new Path2D(d))
  function crackedStone(x:number,y:number,drop:number){
    c.save()
    // The tile slides down behind the cell boundary. Clip the original
    // drawing so the cracks move with the stone through each erosion step.
    c.beginPath()
    c.rect(x,y,8,8)
    c.clip()
    c.translate(x,y+drop)
    const crack=fractures[((x>>3)+(y>>3))%fractures.length]
    c.beginPath()
    c.roundRect(.06,0,7.88,7,.65)
    c.clip()
    c.fillStyle=gradient(0,7,"#ffcc8b","#cf794c","#874039")
    c.fillRect(0,0,8,7)
    line("#ffe1a7",.42,.5,.3,7.5,.3)
    line("#622e37",.65,.3,6.7,7.7,6.7)
    c.translate(.36,.18)
    c.strokeStyle="#ffce8b";c.lineWidth=.58;c.stroke(crack)
    c.translate(-.36,-.18)
    c.strokeStyle="#502638";c.lineWidth=.78;c.stroke(crack)
    c.restore()
  }
  const glow=(x:number,y:number,r:number,colour:string)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,colour)
    g.addColorStop(1,"#ffaf4000")
    oval(x,y,r,r,g)
  }
  // Fit the ink, not the browser's font box, to the measured Spectrum bounds.
  function label(text:string,x:number,y:number,w:number,h:number,colour:string){
    c.save()
    c.font="bold 64px monospace"
    c.textAlign="left"
    const m=c.measureText(text)
    c.translate(x,y)
    c.scale(w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),
      h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
    c.fillStyle=colour
    c.fillText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)
    c.restore()
  }
  // Feather the beam perpendicular to the light axis as well as along it.
  // Cache one right-facing texture and mirror it at the actual lamp.
  const beam=document.createElement("canvas")
  beam.width=256;beam.height=160
  const light=beam.getContext("2d")!
  const image=light.createImageData(256,160)
  for(let x=0;x<256;x++)for(let y=0;y<160;y++){
    const offset=(y-80-x*.055)/(5+x*.24)
    const alpha=Math.exp(-offset*offset*1.6)*Math.pow(1-x/256,1.65)
    image.data.set([255,222,142,Math.round(153*alpha)],4*(256*y+x))
  }
  light.putImageData(image,0,0)
  function headlight(x:number,y:number,dir:number){
    c.save()
    c.beginPath();c.rect(40,24,240,120);c.clip()
    c.translate(x+dir*2.22,y+1.53)
    c.scale(dir,1)
    c.globalCompositeOperation="screen"
    c.drawImage(beam,0,-20,64,40)
    c.restore()
  }
  function explorer(x:number,y:number,dir:number,stride:number,width=8) {
    c.save()
    c.translate(x,y)
    c.scale(dir,1)
    // The complete profile is six, eight or ten pixels wide. Preserve
    // the narrow passing step instead of spreading both boots apart.
    const span=width===6 || width===10 ? width : 8
    stride=span===6 ? .45 : span===10 ? 3.3 : Math.min(2.05,stride)
    const gold=gradient(0,3.5,"#ffffba","#ffb72d","#d75814")
    for(const side of [-1,1]){
      const foot=side*stride
      line(side<0?"#336caa":"#51c6df",1.8,side*.8,11,foot*.6+.5,13,foot,14.7)
      box(foot-1,14.1,2.6,1.9,.7,gradient(14,2,"#e79449","#904127"))
      line("#ffd690",.38,foot-.65,15.75,foot+1.1,15.75)
    }
    line("#edd1ad",1.35,1.35,7.8,1.8,9,Math.min(span/2-1,stride+.7),10.6)
    oval(Math.min(span/2-1,stride+.7),10.6,.85,.9,"#ffbc80")
    box(-2.1,6,4.1,5.7,1.5,gradient(6,5,"#99ffff","#16b2d3","#285091"))
    box(-2,10,4,.85,.25,"#453854")
    box(.15,10,1,.85,.15,"#ffe378")
    line("#ff6352",1,-1.7,6.4,1.6,6.7)
    const hand=1-span/2
    line("#84edff",1.35,-1.4,7.7,-1.85,9.35,hand,10.5)
    oval(hand,10.5,.9,.95,"#ffbc80")
    // The gap below the peak reads as an eye in profile. Leave the
    // cheek and projecting nose visible rather than covering the face.
    oval(.25,4.2,2.12,2.18,gradient(2,4,"#df7738","#ffda92"))
    oval(-1.4,3.55,1.15,1.6,"#6e392a")
    oval(-.95,4.15,.65,.72,"#eda06a")
    oval(2.4,4.45,.92,.68,"#ffb979")
    oval(1.31,3.8,.4,.68,"#272336")
    line("#95442a",.32,1.15,5.32,1.91,5.42)
    oval(-.45,2,2.42,1.34,gold)
    box(-3,2.22,5.55,.78,.34,"#ffc239")
    line("#fff2a4",.32,-2,1.55,-1,1,0,.95)
    oval(2,1.22,1,1.16,"#714224")
    oval(2.22,1.53,.68,.71,"#fffde0")
    glow(2.4,1.53,2.2,"#fff5a87a")
    c.restore()
  }
  function sentry({centre,dir,reach,stride}:NonNullable<ReturnType<typeof patrolPose>>){
    c.save()
    c.translate(centre,80)
    c.scale(dir,1)
    const brass=gradient(4,7,"#fff197","#eaa024","#99501b")
    const rim=reach-2
    // Clockwork legs open, plant and pass directly under the round body.
    for(const side of [-1,1]){
      const foot=side*stride*.86, knee=foot*.66+.38
      const lift=stride===4?1.5:0
      line("#d69535",1.4,side*.85,10,knee,12,foot,14.65-lift)
      oval(knee,12,.83,.85,"#ffdc69")
      box(foot-1.2,14-lift,3.35,2,.88,gradient(14-lift,2,"#fff398","#c47c1c"))
    }
    line("#ffcf50",1,-2,6.55,-5.2,6.55)
    const turn=reach===6?.28:reach===8?1.65:1.16
    for(const side of [-1,1]){
      c.beginPath()
      c.ellipse(-4.66,6.55+side*turn,1.05,turn,.18*side,0,Math.PI*2)
      c.lineWidth=.76
      c.strokeStyle="#ffe070"
      c.stroke()
    }
    oval(.1,7.48,3.28,3.64,brass)
    line("#a25d21",.34,-2.9,7.8,2.98,7.8)
    oval(-.85,6.45,1.15,1.15,"#995829")
    oval(-.85,6.45,.73,.73,"#ffe089")
    line("#ffe580",.66,1.4,5.27,2.15,5.7)
    // A long flared snout with an upright lip, as in the yellow profile.
    oval(0,2.4,2.88,2.38,gradient(0,5,"#fff6ac","#eda325","#aa5e1d"))
    box(1.6,1.14,rim-1.6,1.93,.45,"#f8be38")
    oval(rim,2.04,.63,2.02,"#ffec81")
    oval(rim+.18,2.04,.29,1.38,"#8c4825")
    oval(.55,1.98,.92,1.13,"#372434")
    oval(.87,1.63,.31,.38,"#fff3b2")
    oval(-1.98,2.35,.67,.81,"#af6223")
    c.restore()
  }


  function draw(src:Uint8ClampedArray, fallback:ImageData, anchor:ReturnType<typeof minerAnchor>){
    const rgb=(x:number,y:number)=>{
      const i=(320*y+x)*4
      return src[i]*65536+src[i+1]*256+src[i+2]
    }
    copy.putImageData(fallback,0,0)
    c.setTransform(4,0,0,4,0,0)
    c.lineCap="round"
    c.lineJoin="round"
    c.fillStyle="#090e20"
    c.fillRect(0,0,320,240)
    c.drawImage(cave,128,96,1024,512,32,24,256,128)
    hud(src,"Central Cavern",105,109)
    for(const [x,y] of [[64,56],[152,74],[233,48]]){
      box(x-1.75,y-1,3.5,5,.8,"#694039")
      box(x-1.25,y,2.5,3,.8,"#fff6ae")
      glow(x,y+1,9,"#ffcc6099")
    }
    const patrol=patrolPose(src)
    // Keep the helmet glow behind the moving machinery and fixed hazards.
    if(anchor)headlight(anchor.x+.5,anchor.y,anchor.direction)
    // Recover each tread from the majority of the repeating belt. A
    // passing player changes the ink in at most two of the twenty cells.
    const treads=Array.from({length:8},(_,i)=>{
      let votes=0
      for(let x=96;x<256;x+=8)if(rgb(x+i,96))votes++
      return votes>10
    })
    let silverLeft=288,silverRight=0,boot=288,toe=0
    const stone=gradient(0,4,"#ffda82","#bd6433","#793c33")
    const occlusion=new Path2D()
    occlusion.rect(40,24,240,128)
    occlusion.rect(264,128,16,16)
    for(let y=24;y<152;y+=8)for(let x=32;x<288;x+=8){
      let ink=0,top=8,n=0
      for(let j=0;j<8;j++)for(let i=0;i<8;i++){
        const px=x+i,py=y+j,col=rgb(px,py)
        if(!col)continue
        if(col===0xffe850 && patrol && py>=80 && py<96)continue
        if(col===0xc0c0c0 && anchor && Math.abs(px-anchor.x)<=10 && py>=anchor.y-4 && py<anchor.y+20){
          silverLeft=Math.min(silverLeft,px);silverRight=Math.max(silverRight,px)
          if(py>=anchor.y+13){boot=Math.min(boot,px);toe=Math.max(toe,px)}
          continue
        }
        if(!ink)ink=col
        top=Math.min(top,j);n++
      }
      if(y===96 && x>=96 && x<256){
        box(x,y,8,8,0,"#164044")
        for(let i=0;i<8;i++)if(treads[i])box(x+i,y,1,1.35,.2,"#93ee70")
        box(x,y+6,8,1.35,0,"#48b474")
        oval(x+4,y+3.8,2.5,2.5,"#58b762")
        oval(x+4,y+3.8,1.1,1.1,"#143546")
        continue
      }
      if(x===128 && y===120)ink=0x50e010
      else if(!n)continue
      if(x>=264 && x<280 && y>=128 && y<144){
        if(x===264 && y===128){
          const flash=ink===0x2030c0
          box(x,y,16,16,.75,flash?"#fff2ac":"#263595")
          const grille=flash?"#5664fa":"#ffd15e"
          for(let i=.5;i<16;i+=3){
            line(grille,.92,x+i,y+.5,x+i,y+15.5)
            line(grille,.92,x+.5,y+i,x+15.5,y+i)
          }
          if(flash)glow(x+8,y+8,15,"#fff5bcaa")
        }
      }else if(x===32 || x===280 || (n===64 && ink!==0xff4030 && ink!==0xc04010)){
        c.save()
        c.translate(x,y)
        box(.1,.05,7.8,3.85,.65,stone)
        c.translate(0,4)
        box(.1,.05,3.8,3.85,.55,stone)
        box(4.1,.05,3.8,3.85,.55,stone)
        c.restore()
      }else if(ink===0xff4030 || ink===0xc04010){
        // Willy's ink can fill the empty bottom row on a jump. Only
        // missing rows at the top signal erosion in Central Cavern.
        if(ink===0xc04010){
          occlusion.rect(x,y+top,8,Math.min(7,8-top))
          crackedStone(x,y,top)
        }else{
          occlusion.rect(x,y,8,6)
          box(x,y,8,6,.65,gradient(y,6,"#ff9676","#d84438","#692a40"))
          oval(x+4,y+3,.62,.62,"#ffb581")
        }
      }else if(keyCell(x,y) && n===15){
        const hue=ink===0x2030c0?"#699aff":"#"+ink.toString(16).padStart(6,"0")
        glow(x+3,y+3,5,"#ffdc6130")
        line(hue,1.08,x+3.85,y+3.85,x+6.45,y+6.45,x+5.45,y+7.45,x+4.5,y+6.55)
        c.beginPath();c.ellipse(x+2.5,y+2.5,2.23,1.65,-Math.PI/4,0,Math.PI*2);c.stroke()
        line("#fff9c8",.65,x+1,y+2,x+2,y+1)
      }else if(ink===0x50e010){
        line("#7ad63d",1.05,x+3.5,y+7.6,x+3.5,y+2.6,x+1.6,y+.6)
        line("#b6fc64",.82,x+3.5,y+2.7,x+5.4,y+.5)
        line("#87d92e",.95,x+.5,y+5.5,x+1.8,y+4.8,x+3.6,y+6.5,x+6.8,y+5.6,x+7.4,y+3.5)
        line("#aff260",.8,x+.6,y+2.5,x+2,y+3.3,x+1.8,y+5)
        line("#adf44c",.78,x+5.5,y+5.8,x+5.6,y+3.7,x+4.7,y+2.8)
      }else if(ink===0x50c0b0){
        c.fillStyle=gradient(y,8,"#34a9a7","#bcfff7")
        c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y);c.lineTo(x+5.5,y+8)
        c.lineTo(x+3.8,y+3);c.lineTo(x+1.6,y+6);c.fill()
      }else c.drawImage(stock,x,y,8,8,x,y,8,8)
    }
    if(patrol)sentry(patrol)
    if(anchor && silverRight>silverLeft){
      c.save()
      c.clip(occlusion,"evenodd")
      const centre=silverRight===263 && anchor.y===128 ? silverLeft+4 : (silverRight+silverLeft+1)/2
      // Either boot can be hidden by a ledge. Keep the visible foot's
      // distance from the centre instead of halving the remaining width.
      const stride=Math.max(1,Math.min(3.4,Math.max(centre-boot-1,toe-centre)))
      explorer(centre,anchor.y,anchor.direction,stride,silverRight-silverLeft+1)
      c.restore()
    }
  }
  function scores(src:Uint8ClampedArray){
    for(const x of [120,240]){
      const text=scoreText(src,x)
      if(text)label(text,x+1,177,46,6,"#ffdc88")
      else {
        c.imageSmoothingEnabled=false
        c.drawImage(stock,x,176,48,8,x,176,48,8)
        c.imageSmoothingEnabled=true
      }
    }
  }
  function hud(src:Uint8ClampedArray,title:string,left:number,width:number){
    const rgb=(x:number,y:number)=>{
      const i=(320*y+x)*4
      return src[i]*65536+src[i+1]*256+src[i+2]
    }
    c.fillStyle="#090e20"
    c.fillRect(32,152,256,64)
    scores(src)
    box(32,152,256,8,0,"#183350")
    label(title,left,153,width,6,"#ffdc88")
    label("High Score",33,177,77,7,"#abc8e5")
    label("Score",193,177,37,6,"#abc8e5")
    label("AIR",33,161,22,6,"#abc8e5")
    let end=64
    while(end<288 && rgb(end,164)===0xffffff)end++
    box(64,162,224,4,2,"#243851")
    if(end>64)box(64,162,end-64,4,2,gradient(162,4,...(end<=112?
      ["#ffbb77","#ff5443"]:["#beffef","#28c9b7"])))
    line("#ffae79",.7,112,161.5,112,166.5)
    for(let x=32;x<=48;x+=16){
      let l=x+16,r=x
      for(let j=192;j<208;j++)for(let i=x;i<x+16;i++)if(rgb(i,j)){
        l=Math.min(l,i);r=Math.max(r,i)
      }
      if(r>l)explorer((l+r+1)/2,192,1,Math.max(1,(r-l-2)/2),r-l+1)
    }
  }
  function panel(frame:ImageData,title:string,reset=false){
    copy.putImageData(frame,0,0)
    if(reset)return hud(frame.data,title,105,109)
    let left=288,right=32
    for(let y=152;y<160;y++)for(let x=32;x<288;x++){
      if(frame.data[(320*y+x)*4]!==0)continue
      left=Math.min(left,x)
      right=Math.max(right,x)
    }
    if(right>left)hud(frame.data,title,left,right-left+1)
  }
  return {draw,panel,explorer,headlight}
}
