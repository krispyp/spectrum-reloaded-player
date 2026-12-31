import {plane} from './cold-backdrop'
import {finalSurface} from './miner-surface'

// Sky, distant light, two silhouette depths and the local light source.
const studies=[
  ['211833','794261','382342','180f2a','ffb768','Cages sway on long chains. Watch for eyes opening behind the bars.'],
  ['091b26','387555','183e3c','0b1929','a0f470','A pit lift descends behind a seam of luminous ore.'],
  ['23132c','904447','542137','200f29','ff9669','An abandoned observatory. The great lens follows something in the dark.'],
  ['101d31','386882','203650','0c162b','ffbf70','Interlocking gears turn slowly under the clerestory windows.'],
  ['10132b','514181','282349','120e28','6df2cd','Vapour rises through the sight glasses of a violet distillery.'],
  ['241328','9b523d','502432','210f22','ffb461','A construction crane turns its winch above a copper skyline.'],
  ['121337','354191','27225e','0e1031','70dcee','A microscope field with drifting cells and tiny orbiting nuclei.'],
  ['071d26','3c766c','123e42','081d2b','f2df7e','Moonlight filters through high branches. Fireflies gather between the roots.'],
  ['1c1028','743658','3c2041','180f27','f7a465','A trunk exchange patches calls across rows of old brass sockets.'],
  ['161126','714063','362039','160e24','ef9b62','The ruined tower at dusk. Broken cables swing above a distant searchlight.'],
  ['1c1325','90402d','4e2330','1b1022','ff8744','A furnace pours molten ore beneath soot-black chimneys. Sparks drift upwards.'],
  ['07131c','415765','182b37','0e1925','89ceda','A pressure lock deep in a freighter. A warning sequence runs above the door as coolant vents.'],
  ['16182b','73613f','3e3231','191427','ffca6b','A combination wheel ticks past the locking pins of a buried vault.'],
  ['101430','414c89','22264d','100f2c','92dffa','An underground cathedral of blue crystal. Ripples spread between the spires.'],
  ['131829','4c5466','2a2b3d','111325','ffb875','A travelling hoist carries a slung crate over stacks of freight.'],
  ['1c1030','742857','451b49','1b0c2d','fc7abf','The colony has grown. A giant pulsing cell sends out waves through its tendrils.'],
  ['1c192b','905534','502e35','1a1529','ffc15c','A field of tracking mirrors catches the low sun in sequence.'],
  ['0b1a2c','2b655f','173643','0b1427','96edce','The cottage stands above the mine. A warm stone rim marks the ceiling above each jump.'],
]
const {PI,cos,sin,round,floor}=Math, tau=PI*2
export const sceneryNotes=studies.map(row=>row[5])
export function cavernScenery(n:number){
  const [sky,light,mid,near,accent]=studies[n-3].map(s=>'#'+s)
  const base=plane(),front=plane()
  const surface=n===20?finalSurface():undefined
  let c=base.getContext('2d')!,seed=n*257
  const rnd=(k:number)=>floor(k*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
  const effects:((t:number)=>void)[]=[]
  const rect=(x:number,y:number,w:number,h:number,col:string|CanvasGradient)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
  const dot=(x:number,y:number,col:string)=>rect(x,y,1,1,col)
  function line(x:number,y:number,u:number,v:number,col:string,w=1){
    const len=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))))
    for(let i=0;i<=len;i++)rect(x+(u-x)*i/len,y+(v-y)*i/len,w,w,col)
  }
  function poly(col:string,...p:number[]){
    c.fillStyle=col;c.beginPath()
    for(let i=0;i<p.length;i+=2)c.lineTo(round(p[i]),round(p[i+1]))
    c.closePath();c.fill()
  }
  function oval(x:number,y:number,w:number,h:number,col:string){
    for(let i=-round(h);i<=round(h);i++){
      const r=round(w*Math.sqrt(Math.max(0,1-i*i/(h*h))))
      rect(x-r,y+i,2*r+1,1,col)
    }
  }
  function halo(x:number,y:number,r:number,col:string){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function lamp(x:number,y:number,s=1,col=accent){
    halo(x,y,9*s,col+'48');rect(x,y,s,1,col+'bc')
  }
  function girder(x:number,y:number,w:number,h:number,col=near){
    rect(x,y,2,h,col);rect(x+w,y,2,h,col)
    for(let i=0;i<h-3;i+=w)line(x+(i/w%2?w:0),y+i,x+(i/w%2?0:w),y+Math.min(i+w,h),col)
  }
  function wheel(x:number,y:number,r:number,a:number,teeth=0,col=mid){
    for(let i=0;i<teeth;i++){
      const b=i*tau/teeth+a
      line(x+(r-2)*cos(b)-1,y+(r-2)*sin(b)-1,x+(r+2)*cos(b)-1,y+(r+2)*sin(b)-1,col,3)
    }
    for(let i=0;i<r*8;i++){
      const b=i*tau/(r*8)
      rect(x+cos(b)*r-1,y+sin(b)*r-1,3,3,col)
    }
    for(let i=0;i<6;i++){
      const b=i*PI/3+a
      line(x,y,x+(r-1)*cos(b),y+(r-1)*sin(b),col,2)
    }
    oval(x,y,4,4,col);oval(x,y,2,2,near)
  }
  function city(y:number){
    for(let k=0;k<2;k++){
      for(let i=-2;i<256;){
        const h=y+rnd(25)+k*16,w=8+rnd(18),col=k?near:mid
        rect(i,h,w,128,col);rect(i+3,h-4,5,5,col)
        if(rnd(2))rect(i+4,h-12,1,11,col)
        for(let j=2;j<w-2;j+=4)for(let l=3;l<25;l+=5)if(!rnd(4))rect(i+j,h+l,2,1,accent+'36')
        i+=w+1
      }
    }
  }
  function stone(y:number,depth:number,col:string,down=1){
    for(let x=-9;x<256;){
      const w=6+rnd(22),h=depth+rnd(16)
      poly(col,x,y,x+w+4,y,x+w,y+down*h,x+3,y+down*(h-6))
      poly('#03091c26',x,y,x+3,y+down*(h-6),x+w/2,y)
      x+=w-1
    }
  }
  function chain(x:number,y:number,u:number,v:number){
    line(x,y,u,v,near)
    for(let i=y;i<v;i+=5)rect(x+(u-x)*(i-y)/(v-y)-1,i,3,2,near)
  }
  function rays(x:number,y:number){
    for(let i=0;i<5;i++){
      const dx=rnd(40)
      poly('#bdfff30b',x+dx,y,x+dx+2+rnd(6),y,x+dx-30,128,x+dx-61,128)
    }
  }
  rect(0,0,256,128,sky)
  halo(128,61,145,light)
  for(let i=0;i<1800;i++)dot(rnd(256),rnd(128),'#d1e7ff0b')
  if(n===3){
    for(let x=10;x<256;x+=48){
      oval(x,71,20,32,mid);rect(x-20,71,41,60,mid)
      for(let u=-15;u<=15;u+=6)rect(x+u,54,2,69,near+'66')
    }
    stone(0,2,near)
    for(const [x,y,r] of [[37,48,16],[104,79,23],[168,40,15],[214,67,19]]){
      effects.push(t=>{
        const u=x+2.6*sin(t*.7+x)
        chain(x,0,u,y-r-6)
        oval(u,y-r-4,3,3,near)
        oval(u,y,r,r,near+'b8');rect(u-r,y,r*2+1,r,mid)
        for(let i=-r;i<=r;i++){
          const h=Math.sqrt(r*r-i*i)
          rect(u+i,y-h,1,3,near)
          if((i+r)%6===0)rect(u+i,y-h,2,r+h,near)
        }
        rect(u-r-2,y-2,2*r+5,3,near);rect(u-r-2,y+r-3,2*r+5,5,near)
        rect(u-r,y+r-3,2*r,1,light)
        if((t+x)%7<4.6 && (t+x)%3.6>.16){
          const eye=u+round(2*sin(t*.6+x))
          halo(eye,y+6,9,accent+'45')
          for(const d of [-3,3])rect(eye+d,y+6,2,1,accent+'cf')
        }
      })
    }
  }else if(n===4){
    rays(163,0)
    for(let k=0;k<3;k++)stone(128,k===0?39:15, k?near:mid,-1)
    for(const x of [76,118,175])girder(x,0,10,128,mid)
    for(const x of [91,113])rect(x,0,1,128,mid)
    effects.push(t=>{
      const y=52+50*sin(t*.28)
      line(102,0,102,y,near);rect(90,y,25,23,near)
      for(let x=92;x<114;x+=5)rect(x,y+3,3,11,light)
      lamp(101,y+17,2)
    })
    c=front.getContext('2d')!
    for(const x of [21,48,67,149,186,207,235]){
      const y=110-rnd(22),h=16+rnd(43),s=rnd(18)-9
      poly(mid,x-7,y,x+s-5,y-h,x+s,y-h-7,x+s+6,y-h+2,x+8,y)
      poly(near,x+s,y-h-7,x+s+6,y-h+2,x+8,y,x,y)
      line(x+s-5,y-h,x+s,y-h-7,accent+'85')
      for(let j=0;j<9;j++){
        const v=rnd(h)
        dot(x+round(s*v/h)-rnd(5),y-v,accent+'54')
      }
      effects.push(t=>halo(x+s,y-h,14+4*sin(t+x),accent+'38'))
    }
  }else if(n===5){
    for(let x=0;x<256;x+=24){
      rect(x,0,4,128,mid);rect(x,25,24,2,mid)
      for(let j=0;j<7;j++)rect(x+5+j*2,15-rnd(5),2,10,mid)
    }
    const x=116,y=61
    for(const r of [47,42,36])wheel(x,y,r,0,0,near)
    oval(x,y,33,33,near);oval(x,y,29,29,mid)
    for(let i=0;i<24;i++)rect(x+39*cos(i*PI/12),y+39*sin(i*PI/12),2,2,light)
    effects.push(t=>{
      const u=x+10*sin(t*.57),v=y+6*cos(t*.83)
      const aperture=1-.94*Math.max(0,cos(t*.83+2))**90
      halo(u,v,28,accent+'51')
      oval(u,v,17,17*aperture,light);oval(u,v,14,14*aperture,near)
      oval(u,v,8,10*aperture,mid)
      if(aperture>.55){
        oval(u,v,4,6,near);lamp(u-6,v-7,2)
        dot(u+4,v+4,accent+'89')
      }
    })
  }else if(n===6){
    for(let x=5;x<256;x+=29){
      rect(x,0,6,128,mid);line(x,8,x+27,34,mid,2)
      for(let j=0;j<3;j++)rect(x+8+j*6,6,4,21,'#83dffa17')
    }
    for(const [x,y,r,d] of [[33,65,32,1],[87,75,19,-1],[138,58,31,1],[188,37,19,-1],[218,77,28,1]]){
      effects.push(t=>wheel(x,y,r,d*t*3/r,round(r*.65),near))
    }
    c=front.getContext('2d')!
    for(const y of [13,103,110]){
      rect(0,y,256,5,near);rect(0,y,256,1,mid)
      for(let i=0;i<256;i+=30)rect(i,y-1,4,7,near)
    }
  }else if(n===7){
    for(let i=0;i<10;i++){
      const x=rnd(256)
      rect(x,0,6,128,mid);rect(x+1,0,1,128,light)
    }
    for(const [x,y,r] of [[29,34,24],[92,53,28],[160,23,30],[223,47,21]]){
      rect(x-6,0,12,y,near);oval(x,y,r,14,near);rect(x-r,y,r*2+1,94,near)
      for(const v of [y,y+58])rect(x-r-2,v,r*2+5,4,mid)
      rect(x-r+4,y+6,2,48,mid);rect(x-10,y+6,21,48,mid)
      effects.push(t=>{
        const top=y+17+2*sin(t+x)
        rect(x-9,top,19,y+52-top,'#246066');rect(x-9,top,19,1,accent+'70')
        halo(x,top,19,accent+'25')
        for(let i=0;i<6;i++)dot(x-7+i*3,top+((35-i*7-t*5)%31+31)%31,accent+'7f')
      })
    }
  }else if(n===8 || n===12){
    const wreck=n===12,x=wreck?174:65
    halo(176,51,50,accent+'3a');oval(176,51,20,20,accent+'33')
    for(let i=0;i<35;i++)rect(rnd(256),rnd(80),10+rnd(55),1+rnd(3),mid+'43')
    city(72)
    girder(x,17,17,119)
    rect(x-32,19,137,4,near);line(x-31,18,x+7,4,near);line(x+7,4,x+101,19,near)
    rect(x-28,23,22,12,near)
    if(wreck){
      for(let i=0;i<4;i++){
        line(20,101-i*22,107,69-i*18,mid,4)
        girder(22+i*19,22+i*8,9,106,near)
      }
      effects.push(t=>{
        poly('#ffdc9820',124,102,75+48*sin(t*.35),0,114+48*sin(t*.35),0)
        for(let j=0;j<3;j++)chain(58+15*j,13,58+15*j+6*sin(t+j),56+j*10)
        chain(218,21,218+6*sin(t*.62),62)
        if(sin(t*2)>.5)lamp(181,4)
      })
    }else effects.push(t=>{
      const y=53+19*sin(t*.37)
      for(const u of [146,153])line(u,22,u,y,near)
      wheel(149,y,5,t,0,near)
      for(let i=0;i<3;i++)line(149,y,131+18*i,y+14,near)
      rect(121,y+14,56,4,near);rect(121,y+15,56,1,mid)
      if(sin(t*3)>0)lamp(x+7,4)
    })
  }else if(n===9 || n===18){
    const giant=n===18
    for(let i=0;i<50;i++){
      const x=rnd(256),y=rnd(128),r=1+rnd(8)
      oval(x,y,r,r,mid+'77');oval(x,y,r-1,r-1,sky+'55')
    }
    const cells=giant?[[143,62,45],[31,28,17],[216,112,23]]:[[29,60,21],[95,41,28],[163,85,26],[228,40,19],[61,117,14]]
    for(const [x,y,r] of cells)effects.push(t=>{
      const u=x+6*sin(t*.38+x),v=y+5*cos(t*.54+y)
      const edge=(a:number,k:number)=>k*(1+.10*sin(a*5+t)+.06*sin(a*3-t*.8)+.04*cos(2*t))
      halo(u,v,r*1.6,accent+'23')
      for(let j=0;j<2;j++){
        const p=[]
        for(let i=0;i<100;i++){
          const a=i*tau/100,h=edge(a,r-2*j)
          p.push(u+cos(a)*h,v+sin(a)*h)
          if(giant && !j && i%4===0){
            let px=u+cos(a)*h,py=v+sin(a)*h
            for(let l=1;l<13;l++){
              const b=a+.36*sin(l*.7+t+a*4)
              line(px,py,px+cos(b)*4,py+sin(b)*4,mid,2)
              px+=cos(b)*4;py+=sin(b)*4
            }
            dot(px,py,accent+'68')
          }
        }
        poly(j?sky:light,...p)
      }
      oval(u,v,r*.5,r*.44,mid);halo(u,v,r*.5,accent+'59')
      for(let i=0;i<7;i++){
        const a=i*3+t*.4,k=r*(i%2?.65:.36)
        oval(u+cos(a)*k,v+sin(a)*k,i%3+1,i%3+1,accent+'4a')
      }
    })
  }else if(n===10){
    halo(150,32,45,'#8de2bd50');oval(150,32,15,15,'#abefc04d')
    for(let i=0;i<36;i++){
      const x=rnd(256)
      line(x,-3,x+rnd(21)-10,128,mid+'64',2+rnd(4))
    }
    rays(145,0)
    for(const x of [19,57,101,191,231]){
      const w=7+rnd(10),s=rnd(24)-12
      poly(near,x,0,x+w,0,x+w+s,96,x+w+s+21,128,x+s-19,128,x+s,93)
      for(const d of [-1,1]){
        const y=40+rnd(37)
        poly(near,x+s/2+5,y,x+d*33,y-27,x+d*46,y-31,x+6+s/2,y+9)
        for(let j=0;j<12;j++)oval(x+d*rnd(41),rnd(25),6+rnd(12),4+rnd(6),near)
      }
      for(let i=0;i<4;i++)line(x+w+s/2,56+i*8,x+w+s,97+i*6,mid)
      const u=x+19,h=rnd(49)+18
      effects.push(t=>{
        const end=u+2*sin(t*.7+x)
        line(u,10,end,h,near)
        for(let i=0;i<6;i++)oval(end+2*(i%2?1:-1),h-i*5,2,1,near)
      })
    }
    stone(128,5,near,-1)
    for(let i=0;i<17;i++){
      const x=rnd(256),y=rnd(75)+26
      effects.push(t=>{if(sin(t*1.7+x)>.26)lamp(x+4*sin(t+i),y+3*cos(t*.8+i))})
    }
  }else if(n===11){
    for(let x=0;x<256;x+=45){
      rect(x,8,42,110,near);rect(x+2,10,38,94,mid)
      for(let j=0;j<5;j++)for(let i=0;i<9;i++){
        const u=x+6+j*7,v=18+i*9
        oval(u,v,2,2,light);oval(u,v,1,1,near)
        if(rnd(6)===0)effects.push(t=>{if((t+u*.5+v)%5<1.5)lamp(u,v)})
      }
      for(let i=0;i<3;i++){
        const u=x+6+rnd(5)*7,v=18+rnd(6)*9
        c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u,125,u+48,128,u+42,v+9)
        c.strokeStyle=near;c.lineWidth=2;c.stroke()
        rect(u-2,v-1,5,5,near)
      }
    }
  }else if(n===13){
    city(75)
    for(const x of [36,65,178,198,216]){
      const y=6+rnd(27)
      poly(near,x,y,x+9,y,x+15,107,x-7,107)
      for(let i=0;i<4;i++)rect(x-1,y+3+i*7,11,2,mid)
    }
    rect(78,0,78,42,near);poly(near,78,42,156,42,139,62,98,62)
    for(let i=0;i<5;i++)rect(85+i*14,4,8,33,mid)
    effects.push(t=>{
      const x=119+sin(t*3)
      halo(x,81,53,'#ed602955');rect(x-2,62,5,44,'#b45232')
      line(x,62,x+1,105,accent+'87')
      for(let i=0;i<23;i++){
        const k=(t*12+i*4)%45
        dot(x+sin(i*4)*k,105-k,accent+'ac')
      }
    })
    c=front.getContext('2d')!
    poly(near,68,102,171,102,155,128,83,128);rect(73,102,93,2,light)
  }else if(n===14){
    // A pressure door at the end of a ribbed freight lock.
    const steel='#293e4c',rim='#405765',lit='#80a9ae',black='#080f1b'
    const bulkhead=(x:number,y:number,w:number,h:number,k:number,col:string)=>
      poly(col,x+k,y,x+w-k,y,x+w,y+k,x+w,y+h-k,x+w-k,y+h,x+k,y+h,x,y+h-k,x,y+k)
    rect(0,0,256,128,near)
    for(const d of [-1,1]){
      for(let i=0;i<6;i++){
        const x=128+d*(14+i*18)
        line(x,0,128+d*(5+i*4),48,steel,3)
        line(x,128,128+d*(5+i*4),81,steel)
      }
      for(let i=0;i<6;i++){
        const y=32+i*11
        line(d<0?0:255,y,128,64,steel,5)
        line(d<0?0:255,y,128,64,black,2)
      }
    }
    for(const [x,y,w,h,k] of [[22,-8,212,144,42],[50,7,156,115,33],[74,20,108,89,24],[93,32,70,64,15]]){
      bulkhead(x,y,w,h,k,black)
      bulkhead(x+3,y+3,w-6,h-6,k-1,steel)
      bulkhead(x+5,y+5,w-10,h-10,k-2,near)
      bulkhead(x+9,y+9,w-18,h-18,k-4,mid)
      for(const d of [-1,1]){
        const u=d===-1?x+2:x+w-7
        for(let i=0;i<5;i++)rect(u,y+k+i*7,6,4,black)
        const a=128+d*(w/2-k-2)
        line(a,y+7,a+d*(k-10),y+k-3,rim,3)
        line(a,y+7,a+d*(k-10),y+k-3,lit)
        halo(a,y+8,17,'#98e7de24')
        line(a,y+h-9,a+d*(k-10),y+h-k+1,steel,2)
        rect(u,y+h-k-6,4,1,'#d17745')
      }
      rect(116,y+4,24,3,black);rect(119,y+5,18,1,lit)
    }
    bulkhead(104,44,48,45,10,black)
    bulkhead(107,47,42,39,8,steel)
    rect(127,47,2,39,black)
    for(const x of [112,133]){
      rect(x,54,11,12,near);rect(x+1,55,9,9,rim)
      for(let i=0;i<4;i++)rect(x+1,74+i*2,9,1,near)
    }
    for(const x of [8,230]){
      rect(x,0,18,128,black)
      for(let i=0;i<3;i++){
        rect(x+i*6,0,4,128,steel)
        rect(x+i*6+1,0,1,128,rim)
      }
      for(let j=0;j<5;j++)rect(x-2,j*26+3,22,5,near)
    }
    for(let i=0;i<5;i++){
      c.beginPath();c.moveTo(23+i*6,0);c.quadraticCurveTo(40+i*8,70-i*7,91+i*9,0)
      c.lineWidth=i%2+1;c.strokeStyle=black;c.stroke()
    }
    effects.push(t=>{
      for(const x of [31,65,187,221]){
        if(sin(t*2+x*.18)>.15)lamp(x,60,2,'#ff793e')
      }
      for(let i=0;i<5;i++)rect(119+i*4,41,3,2,(floor(t*2)%5===i)?'#e6a052':near)
      for(let i=0;i<22;i++){
        const f=(t*.27+i*.061)%1
        const x=i%2?52+f*22:206-f*23
        halo(x+4*sin(i+t),92-32*f,3+f*13,'#bee8f30e')
      }
    })
  }else if(n===15){
    for(let x=0;x<256;x+=27)for(let y=0;y<128;y+=17){
      rect(x,y,26,16,mid);rect(x+1,y+1,24,14,near)
      rect(x+9,y+4,8,2,light);dot(x+12,y+9,accent+'6b')
    }
    const x=126,y=63
    for(const r of [60,56,53,50,43,39])oval(x,y,r,r,r%2?mid:near)
    for(let i=0;i<32;i++)oval(x+47*cos(i*PI/16),y+47*sin(i*PI/16),1,1,light)
    effects.push(t=>{
      const a=floor(t)*.12+.12*Math.min(1,t%1*6)
      wheel(x,y,29,a,0,light)
      for(let i=0;i<6;i++){
        const b=a+i*PI/3
        oval(x+29*cos(b),y+29*sin(b),2,2,mid)
      }
      line(x,y,x+9*cos(a),y+9*sin(a),accent+'99')
      lamp(x,y-36)
    })
  }else if(n===16){
    for(let j=0;j<2;j++)for(let i=0;i<17;i++){
      const x=rnd(256),y=93,h=17+rnd(71),w=4+rnd(14),s=rnd(34)-17
      const col=j?near:mid
      poly(col,x-w,y,x+s-w/2,y-h+9,x+s,y-h,x+s+w/2,y-h+7,x+w,y)
      poly(light+'64',x+s,y-h,x+s+w/2,y-h+7,x+w,y,x+1,y)
      line(x+s-w/2,y-h+9,x+s,y-h,accent+'51')
      if(i%4===0)effects.push(t=>halo(x+s,y-h,11+6*sin(t+x),accent+'26'))
    }
    stone(0,1,near)
  }else if(n===17){
    const crate=(x:number,y:number,w:number,col:string)=>{
      rect(x,y,w,w,col);rect(x+2,y+2,w-4,w-4,sky)
      line(x,y,x+w-1,y+w-1,col,2);line(x+w-1,y,x,y+w-1,col,2)
      rect(x+4,y+3,5,2,light)
    }
    for(let x=0;x<256;x+=52){
      rect(x,0,4,128,near)
      for(let y=45;y<134;y+=25){
        rect(x,y,52,3,near)
        for(let j=0;j<3;j++)if(rnd(3))crate(x+4+16*j,y-16,15,mid)
      }
    }
    rect(0,9,256,5,near)
    effects.push(t=>{
      const x=116+87*sin(t*.23),y=20+5*(1+cos(t*.46))
      rect(x,11,21,9,near);lamp(x+9,16,2)
      for(const d of [-1,1])line(x+10,19,x+10+d*11,y,near)
      crate(x-3,y,26,'#696077')
    })
  }else if(n===19){
    halo(158,32,60,accent+'56');oval(158,32,21,21,accent+'55')
    for(let j=0;j<3;j++)for(let x=-20;x<256;x+=22){
      poly(j===2?near:mid+'bb',x-45,99,x,36+rnd(27)+j*14,x+49,102)
    }
    rect(0,95,256,33,near)
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      const x=18+i*43+j*20,y=64+32*j,w=13+6*j
      rect(x-1,y,3,26,mid)
      effects.push(t=>{
        const a=sin(t*.32+i*.35)*.4
        for(let k=-w;k<=w;k++){
          const h=y+a*k+.024*k*k
          rect(x+k,h,1,5,mid);dot(x+k,h,light)
          if(k===round(a*w*2.5))lamp(x+k,h)
        }
      })
    }
  }else if(n===20){
    for(let x=0;x<256;x+=32){
      oval(x,92,14,26,mid);rect(x-14,92,29,18,mid)
      oval(x,92,11,23,sky);rect(x-11,92,23,18,sky)
    }
    stone(0,28,near)
    for(let j=0;j<38;j++){
      const x=rnd(256),y=42+rnd(35)
      line(x,15,x-7,y,near,2);line(x-7,y,x-4,y+9,near)
      line(x-6,y-3,x-14,y+6,near)
    }
    rays(130,39);rays(67,44)
    halo(97,62,40,accent+'29')
    effects.push(t=>{
      for(let i=0;i<8;i++)if(sin(t+i*1.4)>.1)lamp(92+i*9+sin(t+i)*4,82+5*cos(t*.7+i))
    })
  }
  if(n===16 || n===20){
    c=base.getContext('2d')!
    for(let i=0;i<35;i++)c.drawImage(base,0,92-i,256,1,0,93+i,256,1)
    rect(0,93,256,35,sky+'b0')
    effects.push(t=>{
      for(let i=0;i<54;i++)rect((i*31+sin(t+i)*3)%256,94+(i*17)%34,3+i%9,1,light+'8a')
      for(let j=0;j<3;j++){
        const k=(t*6+j*7)%19,x=49+74*j
        line(x-k,101+j*6,x+k,101+j*6,accent+'28')
        dot(x+k,101+j*6,accent+'66')
      }
    })
  }
  c=front.getContext('2d')!
  // Gentle falloff at the perimeter keeps the room furniture legible.
  const shade=c.createRadialGradient(128,65,33,128,65,145)
  shade.addColorStop(0,'#050b1d13');shade.addColorStop(1,'#04081caa')
  rect(0,0,256,128,shade)
  const dust=Array.from({length:22},()=>[rnd(256),rnd(128),rnd(7)+2])
  return (ctx:CanvasRenderingContext2D,t:number)=>{
    c=ctx
    c.drawImage(base,0,0)
    for(const draw of effects)draw(t)
    for(const [x,y,s] of dust)dot(x+sin(t*.3+y)*3,(128+y-t*s*.28%128)%128,accent+'40')
    c.drawImage(front,0,0)
    surface?.(c,t)
  }
}
