// Decode our own arrangements only for the matched release. Mix on the
// emulator clock, so pause and audio-buffer scheduling also govern music.
const urls={
  jupiter:new URL('./jupiter.mp3',import.meta.url).href,
  mars:new URL('./mars.mp3',import.meta.url).href,
  launch:new URL('./launch.mp3',import.meta.url).href,
  uranus:new URL('./uranus.mp3',import.meta.url).href
}
type Cue=keyof typeof urls
const rate=32000
type Track={left:Float32Array,right:Float32Array}
const loops={mars:Math.round(rate*320*60/162),uranus:Math.round(rate*80*60/84)}

async function decode(url:string){
  const response=await fetch(url)
  if(!response.ok)throw Error('Missing flight music')
  const decoder=new OfflineAudioContext(2,1,rate)
  const sound=await decoder.decodeAudioData(await response.arrayBuffer())
  return {left:sound.getChannelData(0),right:sound.getChannelData(1)}
}

export function soundtrack(mode:number){
  const tracks:Partial<Record<Cue,Track>>={}
  const pending=new Set<Cue>()
  let enabled=false,title=false,selected:Cue|undefined
  type Voice={cue:Cue,pos:number,gain:number}
  let voices:Voice[]=[]
  function load(cue:Cue){
    if(tracks[cue]||pending.has(cue))return
    pending.add(cue)
    // Missing music must never interrupt tape playback or the effects.
    return decode(urls[cue]).then(track=>{tracks[cue]=track})
      .catch(()=>console.warn('Could not load',cue)).finally(()=>pending.delete(cue))
  }
  function choose(bytes:readonly number[],routine:number):Cue|undefined{
    const [stage,space,round,loss]=bytes
    if(round>6||stage>5||space>1)return
    if(routine===0xf941||routine===0xf923||routine===0xf92f||(!stage&&title))return 'jupiter'
    if(routine===0xf615||routine===0xf7e5)return selected
    if(stage===5||routine===0xf720)return
    if(loss===255&&routine===0xf87f)return space?'launch':undefined
    if(stage===4&&(routine===0xf859||routine===0xf829))return 'mars'
    if(stage===4&&space)return 'uranus'
    if(stage>=1&&stage<=3&&!space)return 'mars'
  }
  return {
    title(visible:boolean){title=visible},
    async enable(on:boolean){
      enabled=on
      if(on)await Promise.all((Object.keys(urls) as Cue[]).map(load))
    },
    reset(){title=false;selected=undefined;voices=[]},
    mix(bytes:readonly number[],left:Float32Array,right:Float32Array){
      const routine=bytes[mode]+256*bytes[mode+1]
      const next=choose(bytes,routine)
      if(next!==selected){
        selected=next
        if(next){
          voices=voices.filter(v=>v.cue!==next)
          voices.push({cue:next,pos:0,gain:0})
        }
      }
      if(!voices.length)return
      const dt=.02/left.length
      for(const v of voices){
        const track=tracks[v.cue]
        if(!track)continue
        const current=v.cue===selected
        const loop=v.cue==='jupiter'?track.left.length:
          v.cue==='launch'?0:Math.min(loops[v.cue],track.left.length)
        const volume={jupiter:.64,mars:.34,launch:.47,uranus:.55}[v.cue]
        const duck=bytes[3]===1 ? .24 : routine===0xf7d0 ? .55 : 1
        const target=enabled&&current?volume*duck:0
        const fade=!enabled||bytes[0]===5 ? .02 : current ? .12 : next==='launch' ? .8 : .38
        const delta=Math.sign(target-v.gain)*volume*dt/fade
        for(let i=0;i<left.length;i++){
          if(loop&&v.pos>=loop)v.pos-=loop
          if(v.pos>=track.left.length){v.gain=0;break}
          v.gain=delta>0?Math.min(target,v.gain+delta):Math.max(target,v.gain+delta)
          const a=Math.floor(v.pos),f=v.pos-a
          const b=a+1===(loop||track.left.length)?0:a+1
          left[i]+=v.gain*((1-f)*track.left[a]+f*track.left[b])*(1-Math.abs(left[i]))
          right[i]+=v.gain*((1-f)*track.right[a]+f*track.right[b])*(1-Math.abs(right[i]))
          v.pos+=dt*rate
        }
      }
      voices=voices.filter(v=>v.cue===selected||v.gain>0)
    }
  }
}
