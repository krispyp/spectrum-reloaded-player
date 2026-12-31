// Only the non-interactive climb and return use this camera. FCDE
// counts twenty scenery steps, FCDA counts ten updates within each.
export function altitude(bytes:readonly number[],offset:number){
  const step=bytes[offset],count=bytes[offset+1]
  const phase=1-(step-1+count/10)/20
  return Math.max(0,Math.min(1,bytes[1]?phase:1-phase))
}

const clamp=(a:number)=>Math.max(0,Math.min(1,a))
function mix(a:number,b:number,t:number){
  const n=Math.round(256*clamp(t)),m=256-n
  return 0xff000000|((((a&0xff00ff)*m+(b&0xff00ff)*n)>>>8)&0xff00ff)|
    ((((a&0xff00)*m+(b&0xff00)*n)>>>8)&0xff00)
}

type Pixel=(x:number,y:number,color:number,a?:number)=>void
const jet=['w','cwww','ctk','tbk.....kwrk','swkk..kwrwk','wwlwwwwwwk',
  'sbkrrkswwwwsk','kkbccbksllwwrrww','bscwwckkk..kssbk','kkkcckk']
const colors:Record<string,number>={k:0x141330,b:0x403977,s:0x9683bf,l:0xd8c9fa,
  w:0xfff5db,r:0xff4250,c:0x6efaff,t:0x248acc}

function ease(start:number,end:number,t:number){
  const u=clamp((t-start)/(end-start))
  return u*u*(3-2*u)
}

// The camera lags behind ignition, then catches up with the ship.
// All motion is a function of the two countdowns, including on restore.
export function launchShip(dot:Pixel,cx:number,top:number,t:number){
  const power=ease(0,.13,t)*(1-ease(.49,.93,t))
  const lift=ease(.09,.42,t)-ease(.48,.98,t)
  const x=Math.round(cx),y=Math.round(top-115*lift+3*power)
  const length=3+power*(80+7*Math.sin(184*t))
  if(power>0){
    // Twin exhausts merge into a turbulent blue wake.
    for(let j=0;j<length;j++){
      const u=j/length,a=(1-u)*power
      const width=10+u*14,drift=Math.sin(j*.25-t*93)*u*3
      for(let i=-Math.ceil(width);i<=width;i++){
        const f=clamp(1-Math.abs(i-drift)/width)
        dot(x+i,y+9+j,0x327aff,a*f*f*.88)
      }
    }
    for(let i=1;i<=46;i++){
      const u=(i*.618+t*(4+i%4))%1
      const dx=(i%2?1:-1)*(4+u*(4+i%17))
      for(let j=0;j<4;j++)dot(x+dx,y+10+u*122+j, i%3?0x80edff:0xffc676,
        power*(1-u)*(1-j/4))
    }
  }
  for(const side of [-1,1]){
    const nozzle=x+(side===1?3:-4)
    const len=length*(.82+.09*Math.sin(t*159+side))
    for(let j=0;j<len;j++){
      const u=j/len,a=1-u
      const spread=2+power*(1.6+Math.sin(j*.46-t*134+side)*.65)
      for(let i=-5;i<=5;i++){
        const d=Math.abs(i)/spread
        dot(nozzle+i,y+9+j,d<a*.56?0xfcffff:d<a?0x74faff:0x248dff,
          clamp((1.58-d)*a*1.45))
      }
    }
    for(let j=0;j<jet.length;j++)for(let i=0;i<jet[j].length;i++){
      const color=colors[jet[j][i]]
      if(color)dot(x+(side===1?i:-1-i),y+j,color)
    }
    for(let i=0;i<30;i++)dot(nozzle+i*side,y+9,0xb4ffff,power*(1-i/30)**3)
  }
}

// Split the painted plate at the first mountain pixel in each column.
// Read before round tinting so the same skyline works on every planet.
function skyline(plate:Uint32Array){
  const rock=new Set([0x371a28,0x7051b4,0x482345,0x5947a7,0x4a3070,0x4b61e2,
    0x5379f5,0x492961,0x411c38,0x563b8e,0x6b89fa])
  return Uint8Array.from({length:320},(_,x)=>{
    let y=27
    while(y<80&&!rock.has(plate[y*320+x]&0xffffff))y++
    return y
  })
}

function ascent(out:Uint32Array,surface:Uint32Array,stars:Uint32Array,dot:Pixel,t:number,ridge:Uint8Array){
  const rise=ease(.07,.58,t)
  const night=ease(.08,.53,t)
  const orbit=ease(.46,.76,t)
  const drop=218*rise
  if(orbit===1)out.set(stars)
  else for(let x=0;x<320;x++){
    const edge=80+drop+rise*32*((x-160)/160)**2
    const scale=1-.64*rise
    for(let y=27;y<240;y++){
      const k=y*320+x
      const row=Math.round(80+(y-edge)/scale)
      // Extend the twilight behind the peaks. The far disc and pinpoints
      // have no parallax. Only the terrain moves as we pitch up.
      const disc=(x-219)**2+(y-53)**2<22**2
      // Column 163 stays clear to row 69 except for two cloud pixels.
      const band=y===43?42:y===44?45:Math.min(69,y)
      const twilight=mix(surface[band*320+163],0xff5a1937,ease(69,215,y))
      const sky=y<ridge[x]?surface[k]:disc?0xff538bff:twilight
      const dark=0xff18080a
      const skyColor=mix(sky,dark,night)
      let color=skyColor
      if(row>=ridge[x]){
        const haze=ease(.13,.47,t)
        color=mix(surface[row*320+x],skyColor,haze)
      }
      out[k]=mix(color,stars[k],orbit)
    }
  }
  // Close particles stream past faster than the distant stars.
  const speed=ease(.12,.43,t)*(1-ease(.54,.95,t))
  for(let i=1;i<=112&&speed>0;i++){
    const x=i*193%320,depth=(i%9+1)/10
    const y=(i*71+(t+rise*.38)*(430+depth*720))%330
    const len=1+Math.floor(speed*depth*49)
    for(let j=0;j<len&&y-j>=27;j++){
      const v=y-j
      dot(x+(x-148)*v*.0007,v,i%4?0x91cfff:0xffe3b6,
        speed*depth*(1-j/len)*(.44+depth*.46))
    }
  }
}
export function camera(plate:Uint32Array){
  const ridge=skyline(plate)
  const surface=new Uint32Array(320*240)
  return (out:Uint32Array,stars:Uint32Array,dot:Pixel,t:number,outbound:boolean)=>{
    surface.set(out)
    if(outbound)return ascent(out,surface,stars,dot,t,ridge)
    const p=t*t*(3-2*t)
    const rim=80+211*p
    // Compress the mountain range and curve the horizon as the camera
    // clears the atmosphere. Blend into the sky above the ringed planet.
    for(let x=0;x<320;x++){
      const edge=rim+((x-160)/160)**2*25*p
      for(let y=27;y<240;y++){
        const k=y*320+x,d=y-edge
        const row=Math.max(27,Math.min(239,Math.round(80+d/(1-.57*p))))
        const atmosphere=clamp(1-(-d-32)/82)
        let c=row===27?0xff351819:surface[row*320+x]
        if(d<0)c=mix(stars[k],c,atmosphere*(1-clamp((p-.12)*2.6)))
        else c=mix(c,0xff67302e,p*.75)
        const haze=clamp((p-.12)*2.5)*clamp(1-Math.abs(d+2)/25)
        if(haze>0)c=mix(c,d< -6?0xffe96d64:d<0?0xff9fc9ff:0xff7159f9,haze*haze)
        out[k]=c
      }
    }
    const speed=Math.sin(Math.PI*t)
    for(let i=1;i<=73;i++){
      const x=(i*193)%320,y=((i*71+t*(380+53*(i%7)))%242)|0
      if(y<28||y>rim-42)continue
      const length=1+Math.floor(speed*(i%7))
      for(let j=0;j<length;j++)dot(x,y-j,0xc4deff,.66*speed*(1-j/length))
    }
  }
}
