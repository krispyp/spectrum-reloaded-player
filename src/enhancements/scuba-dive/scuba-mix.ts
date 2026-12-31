import {scores} from './scuba-score'

// A 50 Hz worker buffer always represents 20 ms, even at 44.1/48 kHz.
// Render at 24 kHz and share the same short stereo delay lines across notes.
const rate=24000, block=rate/50
const sine=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
type Part={phase:number,step:number,bend:number,age:number,length:number,attack:number,
  release:number,decay:number,gain:number,l:number,r:number,filter:number,low:number,slow:number,smooth:number}
const bodies={
  felt:[[1,1,.92],[1.0016,.41,1.25],[2.001,.51,1.7],[3.007,.35,3.2],[4.015,.21,6],[6.04,.15,12]],
  glass:[[1,1,.75],[1.004,.48,.85],[2.71,.28,2],[4.14,.13,3]],
  bass:[[1,1,.09],[2,.38,.33],[3,.14,.74]],
  choir:[[1,.73,.05],[.996,.5,.07],[1.005,.48,.09],[2.003,.24,.14],[3.01,.1,.3]],
  reed:[[1,.85,.24],[1.003,.29,.28],[2,.24,.49],[3,.19,.55],[5,.12,1.1]],
  pluck:[[1,1,3],[2,.33,6],[3.005,.29,8],[5,.08,12]]
}
const attacks={felt:.008,glass:.012,bass:.16,choir:1.25,reed:.17,pluck:.018}

export function bus(room=false){
  let parts:Part[]=[],seed=1729
  const left=new Float32Array(block),right=new Float32Array(block)
  const taps=(room?[811,1229,1867,2971,7177,9601]:[1433,2347,7091]).map((size,i)=>({
    l:new Float32Array(size),r:new Float32Array(size),pos:0,gain:[.24,.21,.18,.2,.24,.22][i]
  }))
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function add(hz:number,seconds:number,level:number,pan:number,attack:number,decay:number,
    delay=0,end=hz,filter=0){
    if(hz>10500)return
    const length=Math.round(seconds*rate)
    parts.push({phase:0,step:hz*4096/rate,bend:(end-hz)*4096/rate/length,
      age:-Math.round(delay*rate),length,attack:Math.max(1,attack*rate),
      release:Math.min(rate*1.65,length*.46),decay:Math.exp(-decay/rate),gain:level,
      l:Math.sqrt(1-pan),r:Math.sqrt(1+pan),filter,low:0,slow:0,smooth:0})
  }
  function phrase(scene:keyof typeof scores,frame:number){
    const score=scores[scene]
    for(const {voice,pitch,frames,level,pan} of score.events.get(frame%score.length)??[]){
      const hz=440*2**((pitch-69)/12)
      for(const [multiple,gain,decay] of bodies[voice]){
        const spread=multiple<1?-.23:multiple>1&&multiple<1.01?.23:0
        add(hz*multiple,frames/50,level*gain,pan+spread,
          Math.min(attacks[voice],frames*.006),decay)
      }
    }
  }
  function wash(seconds:number,level:number,pan:number,attack:number,filter:number,delay=0){
    add(0,seconds,level,pan,attack,1/seconds,delay,0,filter)
  }
  function bubbles(count:number,span:number,level:number,delay=0){
    for(let i=0;i<count;i++){
      const hz=210+random()**2*940
      add(hz,.027+random()*.053,level*(.35+random()*.65),random()-.5,.002,65,
        delay+random()**1.5*span,hz*(1.04+random()*.14))
    }
  }
  function render(){
    left.fill(0);right.fill(0)
    for(const p of parts){
      const stop=Math.min(block,p.length-p.age)
      for(let i=Math.max(0,-p.age);i<stop;i++){
        const t=p.age+i
        let sample
        if(p.filter){
          p.low+=p.filter*(random()*2-1-p.low)
          p.smooth+=p.filter*(p.low-p.smooth)
          p.slow+=p.filter*.24*(p.smooth-p.slow)
          sample=p.smooth-p.slow
        }else{
          sample=sine[(p.phase|0)&4095]
          p.phase+=p.step
          p.step+=p.bend
        }
        const value=sample*p.gain*Math.min(1,t/p.attack,(p.length-t)/p.release)
        left[i]+=value*p.l;right[i]+=value*p.r
        p.gain*=p.decay
      }
      p.age+=block
    }
    parts=parts.filter(p=>p.age<p.length)
    for(const tap of taps){
      for(let i=0;i<block;i++){
        const k=tap.pos
        left[i]+=tap.gain*tap.r[k];right[i]+=tap.gain*tap.l[k]
        tap.l[k]=left[i];tap.r[k]=right[i]
        tap.pos=k+1===tap.l.length?0:k+1
      }
    }
  }
  function clear(){
    parts=[]
    for(const tap of taps){tap.l.fill(0);tap.r.fill(0)}
  }
  return {phrase,add,wash,bubbles,random,render,left,right,clear}
}
