// One native-pixel backdrop for the study and live Central Cavern.
export function mineBackdrop(first=false){
  const back=Object.assign(document.createElement('canvas'),{width:256,height:128})
  let c=back.getContext('2d')!,seed=441
  const rand=(n:number)=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n)
  const honey='#ffbc57', cream='#fff7b6'
  function box(x:number,y:number,w:number,h:number,col:string){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
  const dot=(x:number,y:number,col:string)=>box(x,y,1,1,col)
  function line(x:number,y:number,u:number,v:number,col:string,w=1){
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
    for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,w,col)
  }
  function glow(x:number,y:number,r:number,col:string,amount:number){
    const a=c.globalAlpha
    for(let i=0;i<7;i++){
      const d=Math.ceil(r*(1-i*.135))
      c.globalAlpha=a*amount*(i+1)/28
      for(let j=-d;j<=d;j++){
        const k=Math.floor(Math.sqrt(d*d-j*j))
        box(x-k,y+j,k*2+1,1,col)
      }
    }
    c.globalAlpha=a
  }
  function sprite(x:number,y:number,rows:string[],p:Record<string,string>){
    rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(p[row[i]])dot(x+i,y+j,p[row[i]])})
  }

  // A deep flooded shaft seen between layered shelves of blue shale.
  box(0,0,256,128,'#141731')
  glow(119,52,125,'#267ca4',.98)
  glow(133,34,66,'#45d5cf',.78)
  glow(48,82,68,'#60428d',.5)
  glow(197,85,61,'#513685',.6)
  for(let i=0;i<3;i++){
    const col=['#276481','#204463','#191f40'][i]
    for(let x=0;x<256;){
      const w=4+rand(13),h=rand(25)+i*11+Math.round(39*Math.abs(x-128)/128)
      let y=51+h
      for(let j=0;j<w;j++){
        if(rand(3)===0)y+=rand(5)-2
        box(x+j,y,1,80,col)
        if(j<3)box(x+j,y,1,rand(14)+5,['#2b7184','#265070','#262b52'][i])
      }
      x+=w
    }
  }
  if(first){
    // Far lift tower, cage, track and tiny signal lamps.
    const iron='#1a3c59'
    for(const x of [100,165]){
      for(let y=21;y<91;y+=12){
        line(x,y,x+11,y+12,iron)
        line(x+11,y,x,y+12,iron)
        box(x,y,12,1,iron)
      }
      box(x-1,19,2,85,iron)
      box(x+11,19,2,85,iron)
      box(x-3,18,18,3,iron)
      box(x+3,15,6,4,iron)
    }
    for(const x of [119,126])box(x,0,1,60,'#214661')
    box(117,49,12,12,'#1a354f')
    for(let j=119;j<128;j+=3)box(j,51,2,6,'#33758a')
    for(const x of [70,83,94,138,149,159,180,197]) {
      box(x,60,5,8,'#193652')
      dot(x+2,62,'#ec986c')
    }
    for(let x=30;x<233;x+=16){
      box(x,68,2,48,'#193052')
      line(x,68,x+16,85,'#193052')
      line(x+16,68,x,85,'#193052')
      box(x,63,1,5,iron)
    }
    box(31,67,200,3,'#172e4d')
    box(31,63,200,1,iron)
  }
  // Faceted ceiling and a dark foreground lip. Avoid mistaking rock for hazards.
  for(let layer=0;layer<3;layer++){
    const shadow=['#203752','#1c2443','#11152d'][layer]
    const rim=['#2b5369','#303353','#232541'][layer]
    for(let x=0;x<256;){
      const w=5+rand(16)
      const h=Math.round((22+13*Math.cos(x/39)+rand(10))*[1,.65,.36][layer])
      for(let j=0;j<w;j++){
        const edge=h-Math.abs(j-Math.floor(w*.6))+(j%3===0?1:0)
        if(edge>0){
          box(x+j,0,1,edge,shadow)
          if(j>w*.6)box(x+j,edge-5,1,5,rim)
        }
      }
      x+=w
    }
  }
  for(const [x,w,h] of [[46,4,32],[60,3,22],[84,3,18],[179,4,23],[205,5,26],[221,4,35]]){
    for(let j=0;j<h;j++)box(x+Math.floor(j*w/h/2),j,Math.ceil(w*(1-j/h)),1,'#151930')
  }
  for(let x=0;x<256;x++){
    const h=4+Math.round(7+5*Math.cos(x/12)+4*Math.sin(x/5))+rand(3)
    box(x,120-h,1,h,'#12172e')
    if(rand(3)===0)dot(x,120-h,'#34405d')
  }
  // Timber pit props, metal bands, rails and suspended power cables.
  if(first)for(const x of [16,54,190,232]){
    const dir=x<128?1:-1
    box(x,0,6,120,'#1a142b')
    box(x+1,0,3,120,'#38253b')
    for(let i=0;i<12;i++)box(x+1+rand(3),rand(107),1,rand(9)+2,'#492d41')
    for(const y of [11,52,88]){
      line(x+1,y+14,x+dir*15,y,'#18162a',4)
      line(x+2,y+14,x+dir*15,y+1,'#493045',2)
      box(x-1,y+12,8,4,'#13182d')
      box(x,y+12,6,1,'#495067')
      dot(x+3,y+14,'#77809a')
    }
  }
  if(first)for(const [x,y,w,drop] of [[6,5,54,10],[54,0,77,9],[137,0,63,13],[193,5,54,7],[11,81,46,12],[190,50,53,9]]){
    for(let i=0;i<=w;i++)dot(x+i,y+4*drop*i*(w-i)/(w*w),'#11152b')
  }
  if(!first){
    // Fade the rock layers together, leaving the warm lights in front.
    box(0,0,256,128,'#0c112995')
    for(const [x,y,w] of [[8,6,57],[57,0,61],[150,2,78]]){
      for(let i=0;i<=w;i++)dot(x+i,y+32*i*(w-i)/(w*w),'#0f1327')
    }
  }
  const lamps=[[32,29],[120,26],[201,20]]
  if(first)for(const [x,y] of lamps){
    box(x,0,1,y,'#19172e')
    for(let j=1;j<y-3;j+=4)dot(x,j,'#735044')
    glow(x,y,30,'#ff713b',.65)
    glow(x,y,14,'#ffae48',.74)
  }
  if(first)for(const [x,y,s] of [[27,115,1],[79,93,-1],[208,88,1],[146,116,1],[228,36,-1]]){
    for(let j=0;j<4;j++){
      const h=3+rand(6),u=x+j*3
      line(u,y,u+s*(j-1),y-h,'#24506a',2)
      line(u,y-1,u+s*(j-1),y-h,'#34788c')
      dot(u+s*(j-1),y-h,'#61adbc')
    }
  }
  const dust=Array.from({length:42},()=>[11+rand(231),rand(118),rand(40)/10])
  // Lamps and particles animate behind all interactive objects.
  function lifts(t:number){
    // Slow counterweights move in opposite directions with a dwell at each end.
    const phase=Math.min(1,Math.max(0,.5+.55*Math.sin(.36*t-.55)))
    for(const [x,y] of [[94,Math.round(14+70*phase)],[151,Math.round(84-70*phase)]]){
      const shade='#10172d'
      c.globalAlpha=.75
      box(x+5,0,1,y-2,shade)
      line(x+5,y-4,x,y,shade)
      line(x+5,y-4,x+10,y,shade)
      box(x-1,y,13,2,shade)
      for(const dx of [0,3,7,10])box(x+dx,y+2,1,7,shade)
      box(x,y+8,11,2,shade)
      box(x-1,y+10,13,1,shade)
      c.globalAlpha=1
    }
  }
  function atmosphere(t:number){
    if(!first)lifts(t)
    for(const [anchor,y] of lamps){
      const x=first?anchor:anchor+Math.round(1.55*Math.sin(t*(1.14+y*.008)+anchor))
      const f=Math.sin(t*3+anchor)+Math.sin(t*7+y)*.45
      if(first)glow(x,y,14+Math.round(f),'#ffab4b',.54+f*.16)
      if(!first){
        line(anchor,0,x,y-5,'#121427')
        glow(x,y,21+Math.round(f),'#ff7936',.46+.05*Math.sin(t*4+anchor))
        glow(x,y,11,'#ffae48',.74+.08*f)
        for(let i=0;i<5;i++){
          const phase=(t*.54+i*.2+x*.07)%1
          const u=x+Math.round((i%2?1:-1)*(4+i+Math.sin(t*1.6+i)))
          c.globalAlpha=.85*Math.sin(Math.PI*phase)**3
          dot(u,y+5-phase*15,cream)
        }
        c.globalAlpha=1
      }
      sprite(x-3,y-5,['...b...','..bbb..','.aaaaa.','bbbbbbb','.byyyb.','.bywyb.','.bwwwb.','.bywyb.','.aaaaa.','..bbb..'],
        {a:'#b45b32',b:'#482337',y:honey,w:cream})
    }
    for(const [x,y,k] of dust){
      c.globalAlpha=.25+.22*Math.sin(t*1.7+k*5)
      dot(x+Math.sin(t*.7+k)*3,(y+120-t*(1+k/2)%120)%120,cream)
    }
    c.globalAlpha=1
    for(const [x,y,start] of [[60,21,2],[205,25,5.5]]){
      const q=(t+start)%8
      if(q<1.4)box(x,y,1,1+Math.floor(q),'#7ed3e0')
      else if(q<1.93)box(x,y+2+Math.floor((36-y)*((q-1.4)/.53)**2),1,2,'#a0eeff')
      else if(q<2.13){
        const d=1+Math.floor((q-1.93)*12)
        dot(x-d,38,'#a0eeff')
        dot(x+d,39,'#a0eeff')
      }
    }
  }
  return (context:CanvasRenderingContext2D,t:number)=>{
    c=context
    c.drawImage(back,0,0)
    atmosphere(t)
  }
}
