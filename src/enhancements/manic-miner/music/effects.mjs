// The workshop and live mixer share the oscillator and envelope.
// All times here are in output samples.
const weight={jump:.6,fall:.7,loss:.85,bonus:.45,boot:.32,kong:.85}
export function soundBurst(dry,offset,rate,{start,end,hz,id}){
  const scale=rate/48000
  const release=(id==='kong'?2200:id==='bonus'?10:id==='jump'||id==='fall'?290:68)*scale
  const attack=Math.min(22*scale,(end-start)/5)
  const limit=Math.min(offset+dry.length,end+release)
  for(let i=Math.max(offset,start);i<limit;i++){
    const t=i-start,p=2*Math.PI*hz*t/rate
    const env=Math.min(1,t/attack)*Math.exp(-4*Math.max(0,i-end)/release)
    const body=Math.sin(p)+weight[id]*Math.sin(.5*p)+(hz<6800?.17*Math.sin(3*p):0)
    dry[i-offset]+=body*env*(hz>6000?.7:1)
  }
}

export function reflections(rate){
  const a=Math.round(353*rate/48000),b=Math.round(491*rate/48000)
  const ring=new Float32Array(2*b+1),n=ring.length
  let k=0
  return (dry,l,r)=>{
    for(let i=0;i<dry.length;i++){
      const x=ring[k]=dry[i]
      l[i]=x+.16*ring[(k+n-a)%n]+.07*ring[(k+n-2*a)%n]
      r[i]=x+.16*ring[(k+n-b)%n]+.07*ring[(k+n-2*b)%n]
      k=(k+1)%n
    }
  }
}

export function effects(size){
  const rate=size*50,scale=rate/48000
  const dry=new Float32Array(size),l=dry.slice(),r=dry.slice()
  const reflect=reflections(rate)
  let clock=0,groups=[],previous,level,room,bonus=false,boot=false
  let lastDrop=0,tail=false
  function process(samples,phase,cavern,pc,skip,drop=0){
    if(room!==undefined && cavern!==room)bonus=true
    room=cavern
    if(skip || pc===0x8753)bonus=false
    if(phase!==255)boot=false
    else if(pc>=0x89a0 && pc<=0x89f1)boot=true
    let id
    if(boot)id='boot'
    else if(previous===255 || phase===255 && previous!==1)id='loss'
    else if(previous===1 || phase===1)id='jump'
    else if(phase>=3 && phase<255)id='fall'
    else if(bonus)id='bonus'
    previous=phase
    // Kong's 16 toggles can follow Willy's movement in the same buffer.
    // Keep the earlier burst and replace only the final group and its tail.
    const step=drop && drop!==lastDrop
    const continued=drop && tail
    lastDrop=drop
    tail=drop && pc>=0x91b5 && pc<=0x91bd
    let onset=size
    if(step || continued){
      let last=-1
      for(let i=0;i<size;i++){
        if(Math.abs(samples[i]-(i?samples[i-1]:level))>.00001){
          if(last<0 || i-last>100*scale)onset=i
          last=i
        }
      }
    }
    const gap=(id==='bonus'?30:100)*scale
    let consumed=false
    if((id || onset<size) && !skip){
      for(let i=0;i<size;i++){
        const delta=samples[i]-(i?samples[i-1]:level)
        if(!delta || Math.abs(delta)<.00001)continue
        const kind=i>=onset?'kong':id
        if(!kind)continue
        const at=clock+i,last=groups.at(-1)
        if(last && last.id===kind && at-last.end<=gap){
          last.end=at
          last.n++
        }else groups.push({start:at,end:at,n:1,id:kind,drop})
        consumed=true
      }
    }
    level=samples[size-1]
    // A short lookahead gives several half cycles even at the low end
    // of the boot sweep. Keep unfinished bursts across emulator frames.
    const offset=clock-Math.round(rate*.004)
    dry.fill(0)
    for(const g of groups){
      if(g.id==='kong'){
        // The original loop length increases with height. Transpose
        // its descending steps down two octaves with a short ringing tail.
        soundBurst(dry,offset,rate,{...g,hz:6000/(1.05+.17*g.drop)})
        continue
      }
      if(g.n<2)continue
      const hz=rate*(g.n-1)/(2*(g.end-g.start))
      if(hz>0 && hz<rate/2)soundBurst(dry,offset,rate,{...g,hz})
    }
    clock+=size
    groups=groups.filter(g=>g.end+(g.id==='kong'?2200:290)*scale>=offset+size)
    reflect(dry,l,r)
    return {consumed,l,r,active:consumed || l.some(Boolean) || r.some(Boolean)}
  }
  return {process,size}
}
