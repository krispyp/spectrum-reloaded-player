const start=39140,end=42393
const slots=Array.from({length:5},(_,i)=>0xc3e3+49*i)
export const fleetAddresses=[...slots.flatMap(a=>[a,a+1,a+2,a+3,a+4,a+5,a+19,a+22]),
  ...Array.from({length:end-start},(_,i)=>start+i)]

// Hot core, orange fragments, cooling embers. Only colour submitted debris.
export function ember(x:number,y:number,t:number){
  return [0xff425bff,0xff4398ff,0xff5fcfff,0xffb5faff,0xffefffff][(x*13+y*7+t)%5]
}

type Sprite={bits:number[],left:number,right:number,top:number,bottom:number,ptr:number,role:number}
function sprite(bytes:readonly number[],offset:number,i:number):Sprite|undefined{
  const a=offset+8*i
  const ptr=bytes[a]+256*bytes[a+1],w=bytes[a+2],h=bytes[a+3]
  const address=bytes[a+4]+256*bytes[a+5],role=bytes[a+7]
  if(ptr<start||ptr+w*h>end||w>6||h>32||address<0x4000||address>=0x5800||
      bytes[a+6]===255||!role||role===3)return
  const x=32+(address&31)*8,y=24+((address>>5)&192)+((address>>8)&7)+((address>>2)&56)
  let left=320,right=0,top=216,bottom=0
  const bits:number[]=[]
  for(let j=0;j<h;j++)for(let col=0;col<w;col++){
    const row=bytes[offset+40+ptr-start+j*w+col]
    if(!row)continue
    for(let b=0;b<8;b++){
      const u=x+8*col+b,v=y-j
      if(!(row&(128>>b))||u>=288||v<56||v>=216)continue
      bits.push(v*320+u)
      left=Math.min(left,u)
      right=Math.max(right,u)
      top=Math.min(top,v)
      bottom=Math.max(bottom,v)
    }
  }
  if(bits.length)return {bits,left,right,top,bottom,ptr,role}
}

const palettes=[
  [0xff56322d,0xff7257ed,0xff548bff,0xff76ecff,0xfff5ffff],
  [0xff662636,0xffad588e,0xffffa870,0xffffeb92,0xfff6ffff],
  [0xff502432,0xff87782d,0xff8fcb47,0xffadffac,0xfff3ffdf]
]
export function fleet(){
  let prior:(Sprite|undefined)[]=[]
  return (bytes:readonly number[],offset:number,ink:Uint32Array,src:Uint32Array,space:boolean,tick:number)=>{
    const now=slots.map((_,i)=>sprite(bytes,offset,i))
    for(const s of [...now,...prior]){
      if(!s)continue
      const {bits,left,right,top,bottom,ptr,role}=s
      const exploding=ptr>=41122&&ptr<41937
      const boss=ptr>=40736&&ptr<41122
      const palette=palettes[boss?1:role===5?2:ptr>=41937?1:0]
      const w=right-left+1,h=bottom-top+1
      // Mountains share XOR cells at the horizon. Confirm that the
      // approaching craft has actually coloured a cell before using its mask.
      const horizon=!space&&top<80&&now.includes(s)&&bits.some(k=>k<80*320&&
        src[k]!==0xffffffff&&src[k]!==0xff000000)
      for(const k of bits){
        const x=k%320,y=Math.floor(k/320)
        if(!space&&y<80){
          if(!horizon)continue
        }else if(!ink[k]||ink[k]!==src[k])continue
        const u=Math.abs(2*x-left-right)/w,v=(y-top)/h
        const dx=x-left,dy=y-top
        const beat=(tick+role*7)%40
        let paint
        if(exploding)paint=ember(x,y,tick)
        else if(boss){
          // Four engine rings ignite in opposing pairs as a charge
          // spreads through the hull from the central iris.
          const radius=Math.hypot(u,(v-.47)*1.65)
          const charge=beat/30
          const port=Math.hypot(u-.85,(v-.47)*1.65-.69*Math.sign(v-.47))
          if(port<.19){
            const a=Math.atan2(dy-(v<.5?2:16),dx-(dx<17?2:31))
            const spin=Math.cos(a*2-beat*Math.PI/5)
            paint=spin>.45?palette[4]:spin>-.2?0xfffffc83:0xff4959ff
          }else if(radius<.24){
            paint=radius<.09+.07*Math.cos(beat*Math.PI/10)?palette[4]:0xff71faff
          }else if(Math.abs(radius-charge)<.09)paint=0xff488fff
          else if(v>.7)paint=(beat+dy)%6<2?palette[3]:palette[1]
          else paint=palette[(dy+Math.floor(u*8))%5===0?2:v<.4?4:3]
        }else if(ptr>=41937){
          // A rotating belt of lamps. Chase the lower reflections
          // back the other way beneath a moving canopy highlight.
          const lane=Math.floor(tick/2)
          if(v<.26)paint=Math.abs(dx-w*(.5+.24*Math.sin(tick*.17)))<1.6?palette[4]:palette[2]
          else if(v<.64){
            const rim=(dx+lane)%10
            paint=palette[rim<2?4:rim<4?3:rim<7?1:2]
          }else paint=palette[(dx+8-lane%8)%8<2?3:1]
        }else if(role===5){
          // The escort vanes flex around a lit hinge. The sweep
          // reverses at each tip, keeping the wing ends in place.
          const flex=.36+.28*Math.cos(tick*.31)
          paint=palette[Math.abs(v-flex*u)<.18?4:u<.34?3:v>.65?1:2]
          if(v>.76&&u<.38)paint=palette[(tick>>2)&1?4:2]
        }else{
          // Tripods carry a scanning eye and three staggered sliding
          // pistons. The foot stays planted as the knee travels.
          const leg=dx<w*.33?0:dx>w*.66?2:1
          const knee=.69+.14*Math.sin(tick*.24+leg*2.1)
          const visor=.5+.32*Math.sin(tick*.17)
          if(v>.46)paint=palette[Math.abs(v-knee)<.075?4:v>.9?3:v<knee?2:1]
          else if(Math.abs(dx/w-visor)<.13)paint=palette[4]
          else if(v<.15)paint=palette[3]
          else paint=palette[u>.66?2:1]
        }
        ink[k]=paint
      }
      // Articulate secondary parts only in the open space inside a
      // confirmed pose. Never extend a tip, cover a shot or trail an
      // old position through an erase.
      if(exploding||!now.includes(s)||w<9||h<5||
          !bits.every(k=>ink[k]&&ink[k]!==src[k]))continue
      const centre=(left+right)/2
      function detail(x:number,y:number,c:number){
        x=Math.round(x)
        y=Math.round(y)
        if(x<=left||x>=right||y<=top||y>=bottom)return
        const k=320*y+x
        if(!ink[k])ink[k]=c
      }
      for(const side of [-1,1]){
        if(role===5){
          // Feathered vanes pivot from the centre of the escort.
          const flap=Math.sin(tick*.27+left*.02)
          for(let i=1;i<w*.44;i++){
            const x=centre+side*i
            const y=top+h*.36+i*(.58*flap-.12)
            detail(x,y,palette[3])
            if(i<w*.31)detail(x,y+1,palette[1])
          }
        }else if(ptr<40210&&h>=10){
          // A hinged strut connects shoulder, piston and fixed foot.
          const phase=tick*.22+side*1.57
          const fold=1.5+Math.sin(phase)
          for(let i=0;i<=9;i++){
            const x=centre+side*(w*.39-fold*Math.sin(Math.PI*i/9))
            const y=top+h*(.46+i*.05)
            detail(x,y,palette[i===4||i===5?4:i<4?2:1])
          }
        }else if(boss){
          // Counter-rotating spokes in each circular engine housing.
          for(const dy of [-1,1]){
            const a=tick*.23*side+dy
            const x=centre+side*14.5,y=top+9+dy*7
            detail(x,y,0xff488fff)
            detail(x+Math.cos(a),y+Math.sin(a),0xfffffc83)
          }
        }else if(w>=12){
          const x=centre+side*(w*.42)*Math.sin(tick*.19)
          detail(x,top+(h-1)/2,palette[4])
        }
      }
    }
    prior=now
  }
}
