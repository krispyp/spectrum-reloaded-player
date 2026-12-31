import {effects} from './effects.mjs'
import {instrument,orchestrate} from './synth.mjs'
import {mountain,titleNotes} from './score.mjs'

export const musicAddresses=[0x845b,0x845c,0x845a,0x806b,0x8407,0x80bd,0x80db,0x80dc]
const rate=32000,block=rate/50
const {min,max,round}=Math

// Compile note instructions once. The bank synthesises just the portion
// of each instrument heard so far, rather than buffering an entire track.
function parts(events,title){
  const list=[]
  orchestrate({events},title?'amiga':'hybrid',title,(type,n,t,d,g,pan=0)=>{
    const attack=({bow:.033,reed:.012,flute:.018,horn:.027,pad:.084})[type]??.002
    const tail=title?.045:type==='pad'?.38:.093
    list.push({type,n,start:round(t*rate),attack:attack*rate,tail:tail*rate,
      end:min(rate*2,round((d+tail)*rate)),l:g*Math.sqrt(1-pan),r:g*Math.sqrt(1+pan)})
  })
  return list.sort((a,b)=>a.start-b.start)
}

// One short cadence over the game's six-second surface fanfare. The
// opening climbs with the celebration, the final chord lands at the door.
function homeNotes(){
  const notes=new Map()
  function play(frame,type,n,length,gain,pan=0){
    if(!notes.has(frame))notes.set(frame,[])
    notes.get(frame).push({type,n,attack:type==='pad'?1800:70,
      end:length*block,tail:min(length*block/2,5400),
      l:gain*Math.sqrt(1-pan),r:gain*Math.sqrt(1+pan)})
  }
  for(const [frame,n,len] of [[0,62,15],[12,66,15],[24,69,18],[42,73,12],
    [53,74,42],[92,73,13],[104,71,30],[134,69,20],[154,67,18],[172,66,16],
    [188,64,22],[210,69,18],[228,74,64]]){
    play(frame,'modLead',n,len,.52,.13)
    play(frame,'glass',n+12,len+6,.22,-.28)
  }
  for(const [frame,bass,triad] of [[0,38,[54,57,62]],[53,38,[57,62,66]],
    [104,43,[55,59,62]],[154,40,[55,59,64]],[188,45,[57,61,64]],[228,38,[57,62,66]]]){
    const len=frame===228?74:frame>=154?38:52
    play(frame,'modBass',bass,len,.48)
    triad.forEach((n,i)=>{
      play(frame,'pad',n,len,.19,(i-1)*.42)
      play(frame+i*5,'modKeys',n+12,len,.36,(1-i)*.35)
    })
  }
  return notes
}

function singleStep(samples){
  const i=samples.findIndex(x=>x!==samples[0])
  return i>0 && samples.every((v,k)=>k<i || v===samples[i])
}

function ensemble(){
  const l=new Float32Array(block),r=new Float32Array(block)
  const echoes=[[.029,.23],[.043,.19],[.071,.15],[.113,.12],[.077,.13]].map(([seconds,gain])=>({
    l:new Float32Array(round(seconds*rate)),r:new Float32Array(round(seconds*rate)),pos:0,gain
  }))
  let voices=[]
  function clear(){
    voices=[]
    for(const tap of echoes){tap.l.fill(0);tap.r.fill(0)}
  }
  function add(note,delay=0){voices.push({note,age:-delay})}
  function render(title){
    l.fill(0);r.fill(0)
    for(const v of voices){
      const {type,n,end,attack,tail,l:gl,r:gr}=v.note
      const stop=min(end,v.age+block)
      const wave=instrument(type,n,stop)
      for(let i=max(0,v.age);i<stop;i++){
        const a=wave[i]*min(1,i/attack)*min(1,(end-i)/tail)
        l[i-v.age]+=a*gl;r[i-v.age]+=a*gr
      }
      v.age+=block
    }
    voices=voices.filter(v=>v.age<v.note.end)
    for(let j=title?4:0;j<(title?5:4);j++){
      const tap=echoes[j]
      for(let i=0;i<block;i++){
        const k=tap.pos
        l[i]+=tap.gain*tap.r[k];r[i]+=tap.gain*tap.l[k]
        tap.l[k]=l[i];tap.r[k]=r[i]
        tap.pos=(k+1)%tap.l.length
      }
    }
  }
  return {l,r,add,render,clear}
}

export function minerMusic(tape){
  const notes=titleNotes(tape)
  const piano=notes.map(()=>[])
  for(const note of parts(notes.map((e,i)=>({...e,at:i})),true))piano[note.start/rate].push(note)
  const score=mountain(),band=parts(score.events,false)
  const mix=ensemble(),home=homeNotes()
  let endingFrame=0
  let enabled=false,slot=-1,last,room,spill=false,idle=99,time=0,next=0
  let lastTour=0,lastFlags=0,lastAir,tourPlaying=false,invertMute=false
  let baseL=0,baseR=0,fx
  function reset(){
    mix.clear();fx=undefined;endingFrame=0
    lastTour=lastFlags=0;lastAir=undefined;tourPlaying=invertMute=false
    slot=-1;last=room=undefined;spill=false;idle=99;time=next=baseL=baseR=0
  }
  function select(on){enabled=on}
  function mixAudio(bytes,left,right,position){
    if(!position || bytes.length!==musicAddresses.length || !left.length || right.length!==left.length)return
    const {pc,iy}=position
    const [beat,flags,tour,phase,cavern,air,kong,drop]=bytes
    const index=(iy-0x846e)/3
    const title=pc>=0x92dc && pc<0x9337 && Number.isInteger(index) && !!piano[index]
    const leaving=slot!==-1 && !title
    const pulse=last!==undefined && beat===((last+1)&255) && !(flags&2)
    // Enter shares H's keyboard row. On return from attract mode the
    // game can flip its mute bit in the same frame as the title reset.
    // Preserve the listening choice without writing to Spectrum memory.
    if(lastTour && !tour){
      if(beat===0 && ((flags^lastFlags)&2))invertMute=!invertMute
      mix.clear();room=undefined;idle=99;time=next=0;tourPlaying=false
    }
    const muted=Boolean(flags&2)!==invertMute
    // When the native tune is off the air fraction still ticks once per
    // game step. Exclude room loading and bonus conversion.
    const step=pulse || (invertMute && lastAir!==undefined && air===((lastAir-4)&255)
      && ((pc>=0x8700 && pc<0x8900) || (pc>=0x8ff0 && pc<0x9028)) && phase!==255)
    lastAir=air;lastFlags=flags;lastTour=tour
    if(tour && step)tourPlaying=true
    // The room changes before the air bonus. Restart on the first
    // gameplay pulse, leaving the whole bonus and same-room retries alone.
    if(step && !title && !tour && cavern<20 && room!==cavern){
      mix.clear();time=next=0;idle=99;room=cavern
    }
    const ending=cavern===19 && !tour && pc>=0x907c && pc<=0x908f
    const endTail=endingFrame>0 && cavern===0 && pc>=0x9090 && pc<=0x90a5
    if(!ending && endingFrame){mix.clear();endingFrame=0}
    const suppress=title || leaving || pulse || spill || !!tour || ending
    last=beat
    // A 768-iteration beeper burst can cross a frame boundary. The
    // ending PC distinguishes this tail from a subsequent jump or fall.
    spill=pulse && pc>=0x883a && pc<0x885f
    if(ending){
      if(!endingFrame)mix.clear()
      for(const note of home.get(endingFrame)??[])mix.add(note)
      endingFrame++
      idle=99
    }else if(title){
      if(slot!==index){
        if(slot===-1 || index<slot){mix.clear();time=next=0}
        for(const note of piano[index])mix.add(note)
        slot=index
      }
      idle=99
    }else{
      if(leaving){slot=-1;mix.clear()}
      const wasPlaying=idle<7
      idle=step || tourPlaying?0:idle+1
      if(muted || phase===255)idle=99
      if(idle<7){
        while(next<band.length && band[next].start<time+block){
          const note=band[next++]
          mix.add(note,note.start-time)
        }
        time+=block
        if(time>=round(score.duration*rate)){time=next=0}
      }else if(wasPlaying)mix.clear()
    }
    const playing=title || ending || idle<7
    if(playing)mix.render(title)
    if(fx?.size!==left.length)fx=effects(left.length)
    const falling=(cavern===7 || cavern===11) && kong===1 && drop<=100 && drop%4===0
    // The last beeper tail shares the first buffer of the new room.
    // Pass silence to the effect reader so it still arms the air bonus.
    const effect=fx.process(endTail?new Float32Array(left.length):left,phase,cavern,pc,suppress || tour || cavern>=20,falling?drop:0)
    // The muted beeper can stay high between effects. Silence that
    // held level too, so switching to a centred oscillator never clicks.
    const held=!playing && !tour && cavern<20 && left.every(x=>x===left[0]) && right.every(x=>x===right[0])
    // Respawn resets the speaker with one level change at the idle PC.
    const settle=!playing && !tour && phase===0 && pc===0x8753 &&
      singleStep(left) && singleStep(right)
    const replace=suppress || endTail || effect.consumed || held || settle
    if(replace){
      baseL=left[left.length-1];baseR=right[right.length-1]
    }
    if(!playing && !replace && !effect.active)return
    const wet=playing?(title ? .145 : ending ? .115 : .083):0
    for(let i=0;i<left.length;i++){
      const p=i*block/left.length,k=p|0,b=min(k+1,block-1),f=p-k
      const dryL=replace?0:left[i]-baseL,dryR=replace?0:right[i]-baseR
      if(!replace){baseL+=dryL*.002;baseR+=dryR*.002}
      if(!enabled)continue
      left[i]=max(-1,min(1,dryL+.15*effect.l[i]+wet*(mix.l[k]+f*(mix.l[b]-mix.l[k]))))
      right[i]=max(-1,min(1,dryR+.15*effect.r[i]+wet*(mix.r[k]+f*(mix.r[b]-mix.r[k]))))
    }
  }
  return {mixAudio,select,reset}
}
