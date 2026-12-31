const wave=(cycles:number)=>Math.sin(2*Math.PI*cycles)

// Keep the impact centred. Scatter the secondary detonations across
// the field, with independent tails even when two escorts go together.
type Blast={age:number,scale:number,gain:number,pan:number}
export function explosions(mode:number){
  const voices:Blast[]=[]
  let previous=-1,hits=-1,seed=1583,low=0,mid=0,high=0
  let drone=0,phase=0,beat=0
  function blast(delay:number,scale:number,gain:number,pan=0){
    voices.push({age:-delay,scale,gain,pan})
  }
  return (bytes:readonly number[],left:Float32Array,right:Float32Array)=>{
    const routine=bytes[mode]+256*bytes[mode+1]
    const active=bytes[3]===0
    const boss=bytes[0]===5&&bytes[1]===1
    let mask=0
    for(let i=0;i<5;i++){
      const slot=mode+8+i*8
      // Erasure can split one hit into two visible fragments. Follow
      // the role through that gap so the blast only fires once.
      if(bytes[slot+7]!==4)continue
      mask|=1<<i
      if(active&&hits>=0&&!(hits&(1<<i))){
        const pan=((bytes[slot+4]&31)-15)/26
        blast(0,.78,.83,pan)
        blast(.062,.46,.34,-pan)
      }
    }
    hits=mask
    // Both deaths briefly set FCB2 to 1. The handlers distinguish them.
    if(previous>=0&&previous!==routine){
      if(bytes[3]===1&&routine===0xf683){
        blast(0,1.65,1.14)
        blast(.12,1.05,.71,-.55)
        blast(.32,1.36,.64,.52)
        blast(.58,.85,.32,-.28)
      }
      if(boss&&bytes[3]===255&&routine===0xf8ef){
        blast(0,1.85,1.2)
        blast(.21,1.2,.86,-.68)
        blast(.49,1.5,.94,.61)
        blast(.87,1.1,.68,-.41)
        blast(1.03,1.4,.76,.48)
        blast(1.52,2.75,1.25)
        blast(1.84,1.36,.51,-.52)
      }
    }
    previous=routine
    const flagship=active&&boss&&bytes[mode+15]===2
    if(!voices.length&&!flagship&&drone<.0001)return
    const dt=.02/left.length
    const filter=(hz:number)=>1-Math.exp(-2*Math.PI*hz*dt)
    const bass=filter(84),body=filter(500),snap=filter(4400)
    for(let i=0;i<left.length;i++){
      seed=seed*16807%2147483647
      const noise=seed/1073741824-1
      low+=bass*(noise-low)
      mid+=body*(noise-mid)
      high+=snap*(noise-high)
      drone+=((flagship?1:0)-drone)*dt*8
      beat+=dt*.83
      phase+=dt*(54+3*wave(beat))
      const hum=drone*(.084*wave(phase)+.071*wave(phase*2.02)+
        .063*wave(phase*3)+.033*wave(phase*5+.3*wave(beat)))*(.72+.28*wave(beat))
      let l=hum,r=hum
      for(const v of voices){
        const t=v.age/v.scale
        v.age+=dt
        if(t<0||t>=1.35)continue
        const decay=Math.exp(-4*t)
        // Let the longer blasts settle at 36 Hz instead of dropping
        // below audibility. Keep an octave audible on small speakers.
        const pitch=Math.max(36*v.scale,46)*t+3.4*(1-Math.exp(-34*t))
        const shock=.32*wave(pitch)+.09*wave(2*pitch)
        const crack=(high-mid)*.62*Math.exp(-37*t)
        const debris=(mid-low)*1.14*Math.exp(-6*t)
        const boom=(low*3.35+shock*Math.exp(-2*t))*decay
        const sound=v.gain*Math.min(1,t*850)*(crack+debris+boom)
        l+=sound*(1-v.pan*.55)
        r+=sound*(1+v.pan*.55)
      }
      left[i]+=.84*Math.tanh(l*1.42)*(1-Math.abs(left[i]))
      right[i]+=.84*Math.tanh(r*1.42)*(1-Math.abs(right[i]))
    }
    for(let i=voices.length-1;i>=0;i--)
      if(voices[i].age>=1.35*voices[i].scale)voices.splice(i,1)
  }
}
