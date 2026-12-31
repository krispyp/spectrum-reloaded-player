import type {createModernCavern} from "./modern-cavern"

// The full white sole moves in two-line steps. The pedestal's top is
// also white, immediately below the last legal position.
export function bootSole(frame:ImageData){
  for(let y=39;y<=135;y+=2){
    let i=4*(320*y+152)
    const end=i+64
    while(i<end && frame.data[i]+frame.data[i+1]+frame.data[i+2]===765)i+=4
    if(i===end)return y
  }
}

export function drawBoot(c:CanvasRenderingContext2D,frame:ImageData,sole:number,
  explorer:ReturnType<typeof createModernCavern>["explorer"]){
  const path=(d:string,fill:string|CanvasGradient)=>{
    c.fillStyle=fill
    c.fill(new Path2D(d))
  }
  const metal=(x:number,w:number,...colours:string[])=>{
    const g=c.createLinearGradient(x,0,x+w,0)
    colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v))
    return g
  }
  const brass=metal(0,16,"#b76225","#fff2ae","#ffba52","#944321")
  const steel=metal(2,8,"#516180","#fff7e7","#8399b5","#313850")
  const rim="#ffe6a0"
  c.save()
  c.translate(152,0)
  // Fluted column and paired scrolls.
  c.fillStyle=metal(2,12,"#805168","#ffe0a0","#fff6d5","#cb9077","#613950")
  c.fillRect(2,138,12,14)
  for(let x=3;x<=12;x+=3){
    c.fillStyle="#773d4f99";c.fillRect(x,141,1,11)
    c.fillStyle="#fff8d9";c.fillRect(x+1,141,.4,11)
  }
  c.fillStyle=brass;c.fillRect(0,136,16,2)
  c.fillStyle=rim;c.fillRect(0,136,16,.45)
  for(const x of [2.5,13.5]){
    c.save();c.translate(x,139.5);c.scale(x<8?1:-1,1)
    c.fillStyle=brass;c.beginPath();c.arc(0,0,2.45,0,2*Math.PI);c.fill()
    c.strokeStyle="#7a4453";c.lineWidth=.55
    c.stroke(new Path2D("M2 0C2-3 -2-2 -1.5 0Q-1 2 .5 1Q1.5 0 0-.4"))
    c.restore()
  }
  // The source erases Willy a row at a time underneath the moving shoe.
  if(sole<135){
    c.save();c.beginPath();c.rect(0,sole+1,16,135-sole);c.clip()
    explorer(8,120,1,2,8)
    c.restore()
  }
  const collar=sole-13
  c.fillStyle=steel;c.fillRect(2,24,8,collar-24)
  for(let y=24;y<collar;y++){
    c.fillStyle="#17223a99"
    for(let x=3+(y%2);x<9;x+=2)c.fillRect(x,y,1,1)
  }
  c.fillStyle="#fcf7df";c.fillRect(2,24,.55,collar-24)
  c.translate(0,collar)
  c.fillStyle=brass;c.fillRect(2,0,8,1)
  c.fillStyle=steel;c.fillRect(4,1,4,2.5)
  const leather=metal(1,14,"#653143","#c66435","#8a392b","#de8a44","#733342")
  path("M3 3H9V6Q9 8 12 8Q15 8 15 12H1Q1 9 3 7Z",leather)
  c.fillStyle=brass;c.fillRect(2.6,3,6.8,1.4)
  c.fillStyle=rim;c.fillRect(3,3,6,.35)
  path("M1 12V10Q4 8 5 12ZM10 12Q10 8 13 8.4Q15 9 15 12Z",
    metal(10,5,"#883f2d","#ffd58e","#ac5234"))
  c.strokeStyle="#ffdc9e";c.lineWidth=.48
  c.stroke(new Path2D("M6 5L8.8 6L6 7.2L9.5 8.4L7 9.3M2 10L3.7 8V5"))
  c.fillStyle="#341d2d";c.fillRect(.5,11.6,15,1.6)
  c.fillStyle=brass;c.fillRect(0,13,16,1)
  c.fillStyle=rim;c.fillRect(0,13.5,16,.5)
  c.restore()

  if(sole!==135)return
  const {xs,colours}=bootCaption(frame)
  if(!colours.some(Boolean))return
  c.save()
  c.textAlign="center";c.textBaseline="middle"
  c.font="bold 10px Georgia, serif"
  xs.forEach((x,i)=>{
    const letter="GameOver"[i],rgb=colours[i]
    c.fillStyle="#150f24";c.fillText(letter,x+4,77,8)
    c.fillStyle=rgb?"#"+rgb.toString(16).padStart(6,"0"):"#beb3cd"
    c.fillText(letter,x+4,76,8)
  })
  c.restore()
}

export function bootCaption(frame:ImageData){
  // Ignore solid paper during the last flash. Use muted ink for the
  // dark phase of each letter while its neighbours light up.
  const xs=[112,120,128,136,176,184,192,200]
  const colours=xs.map(x=>{
    let rgb=0,lit=0,middle=false
    for(let y=72;y<80;y++)for(let j=x;j<x+8;j++){
      const i=4*(320*y+j)
      if(frame.data[i]+frame.data[i+1]+frame.data[i+2]>0){
        lit++
        if(y===75 || y===76)middle=true
        rgb=frame.data[i]*65536+frame.data[i+1]*256+frame.data[i+2]
      }
    }
    // The last copy leaves only the bottom of each glyph.
    return middle && lit<48?rgb:0
  })
  return {xs,colours}
}
