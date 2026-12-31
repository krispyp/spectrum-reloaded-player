export const plane=()=>Object.assign(document.createElement('canvas'),{width:256,height:128})

// All depths use the same 256 by 128 grid. Far ice and the lip of the
// crevasse sit on separate planes so the cable car can vanish behind it.
export function coldBackdrop(){
  const far=plane(),near=plane()
  let c=far.getContext('2d')!,seed=783
  const rnd=(n:number)=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
  const box=(x:number,y:number,w:number,h:number,col:string|CanvasGradient)=>{
    c.fillStyle=col
    c.fillRect(Math.round(x),Math.round(y),w,h)
  }
  const dot=(x:number,y:number,col:string)=>box(x,y,1,1,col)
  function line(x:number,y:number,u:number,v:number,col:string,w=1){
    const n=Math.ceil(Math.max(1,Math.abs(x-u),Math.abs(y-v)))
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col)
  }
  function glow(x:number,y:number,r:number,col:string){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col)
    g.addColorStop(1,col.slice(0,7)+'00')
    box(x-r,y-r,r*2,r*2,g)
  }
  function face(points:number[][],col:string){
    const ys=points.map(p=>p[1])
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cuts:number[]=[]
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length]
        if((y1>y)!==(y2>y))cuts.push(Math.round(x1+(y-y1)*(x2-x1)/(y2-y1)))
      })
      cuts.sort((a,b)=>a-b)
      for(let j=0;j<cuts.length;j+=2)box(cuts[j],y,cuts[j+1]-cuts[j],1,col)
    }
  }
  box(0,0,256,128,'#101630')
  glow(116,61,115,'#204e80ff')
  glow(110,27,71,'#3b9ca1c0')
  // Split ice walls with light caught on alternate planes.
  for(let band=0;band<3;band++){
    const [base,rim,dark]=[
      ['#22537a','#326887','#1f456b'],
      ['#1b395d','#285175','#192c52'],
      ['#121f41','#1c3556','#111936']
    ][band]
    for(const dir of [-1,1]){
      let x=109+dir*(9+band*27)
      while(x>-42 && x<302){
        const w=9+rnd(21),y=68+band*18+rnd(21)
        const tip=x+dir*w,slope=dir*(5+rnd(16))
        face([[x,-1],[tip+dir*8,-1],[tip-slope,y+14],[x-slope,y]],base)
        face([[x,-1],[x+dir*(w>>1),-1],[x-slope,y]],rim)
        face([[tip,-1],[tip-slope,y+14],[tip-slope-dir*8,y+10]],dark)
        for(let n=0;n<7;n++){
          const k=rnd(w),start=rnd(48)
          line(x+dir*k-slope*start/y,start,x+dir*k-slope*(start+22)/y,start+22,'#83deed10')
        }
        x=tip
      }
    }
  }
  for(let i=0;i<3;i++){
    const col=['#1c4264','#152e50','#111e3c'][i]
    for(let x=0;x<256;){
      const y=83+i*13-rnd(15)-Math.floor(Math.abs(x-120)*.22),w=4+rnd(12)
      box(x,y,w,90,col)
      face([[x,y],[x+w,y],[x+w-3,y-rnd(12)]],col)
      x+=w
    }
  }
  glow(105,59,62,'#4ccbd04c')
  for(const [x,w] of [[103,8],[114,2],[123,5],[134,1]]){
    face([[x,0],[x+w,0],[x+w-32,89],[x-41,89]],'#87fff912')
  }
  // The distant gallery has only a few occupied windows.
  for(const x of [75,86,95,136,146,157]){
    const y=74-rnd(9)
    box(x,y,8,24,'#152a47')
    box(x-1,y,10,1,'#203959')
    for(let j=0;j<3;j++)box(x+1+j*2,y+3,1,2,rnd(4)?'#2d5167':'#af8460')
  }
  box(59,78,129,2,'#101f39')
  for(let x=65;x<182;x+=24){
    line(x,79,x+10,86,'#101f39',2)
    line(x+22,79,x+12,86,'#101f39',2)
    box(x+10,85,4,19,'#101f39')
    box(x+9,101,6,3,'#101f39')
  }
  const cable=(x:number)=>Math.round(34+.19*x-.0015*(x-114)**2)
  for(let x=20;x<233;x++)dot(x,cable(x),'#162945')
  c=near.getContext('2d')!
  // A half-buried winding wheel. The ice and the foreground rock mask its rim.
  const iron='#0c1931'
  for(let i=0;i<160;i++){
    const a=i*Math.PI/80
    const x=179+22*Math.cos(a),y=72+22*Math.sin(a)
    box(x,y,3,3,iron)
    if(i%16===0)line(179,72,x,y,iron,2)
  }
  box(175,68,10,10,iron)
  box(178,70,4,4,'#1f3451')
  for(const side of [-1,1]){
    const u=(x:number)=>side<0?x:256-x
    for(let i=0;i<10;i++){
      const x=i*7,y=25+rnd(55)+i*2
      const a=u(x),b=u(x+13),d=u(x+21)
      face([[a,120],[a,y+4],[b,y],[d,120]],'#0f1935')
      face([[a,y+4],[b,y],[d,120],[u(x+9),y+11]],'#172b4c')
      line(a,y+4,b,y,'#224461')
    }
  }
  // Ragged rock overhang frames a narrow break in the ice.
  for(let layer=0;layer<3;layer++){
    const shade=['#1b3859','#132544','#0b142c'][layer]
    for(let x=-3;x<256;){
      const w=6+rnd(17)
      const h=Math.floor((Math.abs(x-123)*.29+6+rnd(12))*(1-layer*.28))
      const y=h-rnd(8)
      face([[x,-1],[x+w+5,-1],[x+w,y],[x+3,h],[x-2,h-6]],shade)
      line(x+3,h-1,x+w,y-1,'#44799c35')
      if(layer===0)for(let j=1;j<w;j+=3){
        const len=rnd(13)
        face([[x+j,h-6],[x+j+3,h-6],[x+j-1,h+len]],'#24507488')
      }
      x+=w
    }
  }
  box(0,104,256,24,'#101c38')
  glow(106,107,49,'#248b9a50')
  for(let i=0;i<170;i++)box(32+rnd(193),104+rnd(23),1+rnd(12),1,rnd(2)?'#40789d33':'#080f2c55')
  for(const side of [0,1]){
    for(let i=0;i<18;i++){
      const x=i*5,y=89+Math.floor(i*1.7)+rnd(8)
      box(side?245-x:x,y,13,40,'#0a1229')
      box(side?245-x:x,y,10,1,'#192947')
    }
  }
  const flecks=Array.from({length:40},()=>[rnd(256),rnd(128),1+rnd(4),rnd(40)])
  return (out:CanvasRenderingContext2D,t:number)=>{
    c=out
    c.drawImage(far,0,0)
    const x=Math.round(120+83*Math.sin(t*.126-.22)),y=cable(x)
    const steel='#101d36'
    box(x-2,y-1,5,2,steel)
    line(x,y,x-4,y+5,steel)
    line(x,y,x+4,y+5,steel)
    box(x-6,y+5,13,1,steel)
    box(x-5,y+6,11,7,steel)
    for(let j=-3;j<5;j+=3)box(x+j,y+7,2,2,'#2f485b')
    const lamp=x+3
    glow(lamp,y+8,8,'#f6934436')
    dot(lamp,y+8,'#ffc572')
    c.drawImage(near,0,0)
    for(let i=0;i<9;i++){
      const u=97+Math.sin(t*.6+i*8)*14
      box(u,105+i*2,2+i%5,1,'#508ba965')
    }
    for(const [u,v,s,k] of flecks){
      const a=Math.sin(t*.8+k)
      dot(u+Math.sin(k+t*.45)*4,(v+t*s)%128,a>.83?'#7eafca99':'#6babcb44')
    }
    for(const [u,v,k] of [[56,48,0],[201,35,4]]){
      const end=u+Math.round(1.2*Math.sin(.74*t+k))
      line(u,0,end,v,'#0b162b')
      box(end-2,v,5,5,'#0a142b')
      box(end-1,v+1,3,3,'#bb7542')
      box(end,v+1,1,2,'#ffdb86')
      c.globalAlpha=.65+.1*Math.sin(t*3+k)
      glow(end,v+2,13,'#ff9a415c')
      c.globalAlpha=1
    }
  }
}
