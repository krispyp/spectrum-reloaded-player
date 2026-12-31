// The 400 x 240 inlet used by the Scuba Dive menu.
export function diveCoast(){
  const canvas=document.createElement("canvas")
  canvas.width=400
  canvas.height=240
  let seed=151
  const ctx=canvas.getContext("2d")!
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function rect(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c
    ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
  }
  const ink="#0b0c23"
  function pine(x:number,y:number,h:number){
    rect(x-1,y-h,2,h,ink)
    for(let i=0;i<h*.85;i++){
      const w=(i%7+i*.42)*.48
      rect(x-w,y-h+i,w*2,1,ink)
    }
  }
  const night=ctx.createLinearGradient(0,0,0,canvas.height)
  night.addColorStop(0,"#080b1e")
  night.addColorStop(.21,"#211c42")
  night.addColorStop(.32,"#594373")
  night.addColorStop(.33,"#38335b")
  night.addColorStop(.56,"#10132b")
  night.addColorStop(1,"#090b1c")
  ctx.fillStyle=night
  ctx.fillRect(0,0,canvas.width,canvas.height)
  for(let i=0;i<125;i++)rect(random()*canvas.width,random()*68,1,1,i%6?"#acaadd66":"#fff0d9bb")
  const haze=ctx.createLinearGradient(0,34,0,79)
  haze.addColorStop(0,"#242042")
  haze.addColorStop(1,"#51436b")
  for(let x=0;x<canvas.width;x++){
    const ridge=14+7*Math.sin(x*.052+2)+4*Math.cos(x*.146)+random()*2
    const near=6+4*Math.cos(x*.081)+Math.max(0,Math.abs(x-270)-52)*.075
    rect(x,79-ridge,1,ridge,"#262042")
    rect(x,80-near,1,near,"#16152f")
    if(x<214){
      // The far peaks rise through haze behind two lower spurs.
      const crags=1.8*Math.sin(x*.39)+Math.cos(x*.83)+random()*1.5
      const far=Math.max(48-Math.abs(x-28)*.65,37-Math.abs(x-63)*.8,
        29-Math.abs(x-126)*.49,33-Math.abs(x-178))+crags
      if(far<=0)continue
      ctx.fillStyle=haze
      ctx.fillRect(x,Math.floor(79-far),1,Math.ceil(far))
      const middle=Math.min(far,Math.max(7,29-x*.19,24-Math.abs(x-88)*.38,17-Math.abs(x-157)*.4)+crags*.6)
      rect(x,79-middle,1,middle,"#242142")
      const spur=Math.max(0,21-x*.15+2*Math.cos(x*.09)+crags*.4,near)
      rect(x,80-spur,1,spur,"#12142e")
      rect(x,80,1,spur*.4,"#17183288")
      continue
    }
    const bank=Math.max(0,Math.abs(x-260)-46)*.28
    if(bank>0){
      const tip=bank+random()*Math.min(4,bank)
      rect(x,81-tip,1,tip,"#0b0d22")
      rect(x,81,1,tip*.42,"#0b0d2299")
    }
  }
  for(let x=0;x<228;x+=4){
    rect(x,82+random()*24,3,1,"#acaadd1f")
  }
  for(let i=0;i<620;i++)rect(random()*canvas.width,81+random()**2*(canvas.height/3),1+random()*9,1,"#9387bc12")
  // A distant beacon just above the headland.
  for(let x=308;x<canvas.width;x++){
    const height=Math.min(14,(x-308)*.54)+Math.sin(x*.17)+random()
    rect(x,82-height,1,height,ink)
    if(x>340 && x%4===0)pine(x,76,12+random()*15)
  }
  rect(325,54,3,19,"#17162e")
  rect(324,64,5,10,"#17162e")
  rect(325,56,1,8,"#403450")
  rect(323,54,7,1,ink)
  rect(324,51,5,3,ink)
  rect(325,52,3,2,"#d4a478")
  rect(326,48,1,3,ink)
  rect(325,50,3,1,ink)
  for(let i=0;i<6;i++)rect(325+random()*3,82+i*2,1+random()*3,1,"#ffbe893d")
  for(const [x,h] of [[358,22],[364,29],[374,42],[383,32],[394,61],[401,50]])pine(x,84,h)
  return canvas
}
