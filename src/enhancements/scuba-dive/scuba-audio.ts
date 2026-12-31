import {bus} from './scuba-mix'

// Append after the visual sample. Mode is the last visual byte (E34B).
export const audioAddresses=[0xe361,0x581c,0xdeff,0xdf00,0x5b48,0xde5c,0xda25]
type Scene='title'|'deck'|'dive'|'loss'|'quiet'
function sceneFor(mode:number,flags:number,panel:number,ready:number):Scene{
  if(ready!==0x3d)return 'quiet'
  if(panel!==48)return panel===65||panel===13||panel===15||panel===32?'title':'quiet'
  if(mode&32)return 'loss'
  return mode&128||flags===1||flags===3?'dive':'deck'
}

function ambience(fx:ReturnType<typeof bus>,scene:Scene,t:number,mode:number){
  const {wash,random,add,bubbles}=fx
  if(scene==='deck'){
    // Independent wave periods on either side of the hull.
    if(t%137===0)wash(4.7,.53,-.58,1.23,.048)
    if(t%173===0)wash(5.5,.5,.6,1.82,.072)
    if(t%79===0){
      const pan=random()-.5
      wash(1.65,.089,pan,.52,.36)
      for(let i=0;i<9;i++)wash(.11+random()*.18,.09,pan,.043,.14+random()*.23,.5+random()*.78)
      bubbles(12,.67,.025,.7)
    }
    if(t%213===81){
      const hz=3760+random()*320
      for(let i=0;i<6;i++)add(hz,.068,.006,.58,.012,10,i*.104,hz+100)
    }
    if(t%2071===730){
      add(428,.66,.028,-.46,.11,1,0,373)
      add(382,1.32,.021,-.46,.25,.6,.94,341)
    }
  }
  if(scene==='dive'){
    if(t%148===44){
      wash(1.04,.064,-.12,.19,.25)
      bubbles(20,.79,.033)
      wash(1.17,.042,.1,.6,.43,1.44)
    }
    if((mode&0x99)===0x81&&t%31===0)
      wash(.65,.25,t%62?.18:-.18,.24,.033+random()*.02)
  }
}

export function scubaAudio(){
  const score=bus(true),fx=bus()
  let music=false,sound=false,last:Scene|undefined,frame=0,volume=0
  let launchX=0,launchY=0,diveFrame=-1
  let cargo=0,chests=0,air=0,contact=false,refilling=false,tail=0
  function reset(){
    last=undefined;volume=tail=frame=0;refilling=false
    score.clear();fx.clear()
  }
  function mixAudio(bytes:readonly number[],left:Float32Array,right:Float32Array){
    const offset=bytes.length-audioAddresses.length
    const mode=bytes[offset-1]
    const [flags,panel,lo,hi,count,tank,ready]=bytes.slice(offset)
    const scene=sceneFor(mode,flags,panel,ready)
    const held=lo+256*hi,touch=(mode&0x98)===0x98
    if(last!==scene){
      frame=0
      if(scene==='title'||scene==='dive'){score.clear();volume=tail=0}
      // The boat may move between lives. Anchor each jump to its actual camera.
      if(scene==='dive'){
        launchX=bytes[0];launchY=bytes[1];diveFrame=-1
      }
    }
    if(scene==='dive'&&(diveFrame>=0||bytes[0]!==launchX||bytes[1]!==launchY))diveFrame++
    // Air rises one high-byte step at a time over several frames.
    const refill=touch&&contact&&tank>air&&!refilling
    refilling=touch&&(refilling||refill)
    if(sound){
      const {wash,add,bubbles}=fx
      if(last==='deck'&&scene==='dive'){
        wash(.76,.31,-.12,.08,.42)
        wash(1.25,.72,.15,.14,.067)
        bubbles(58,1.08,.056,.18)
      }
      if(last==='dive'&&scene==='loss'){
        add(106,1.12,.18,0,.035,2,0,38)
        wash(1.49,.58,0,.15,.085)
        bubbles(41,1.16,.065)
      }
      if(last==='dive'&&scene==='deck'){
        wash(.9,.34,.18,.08,.32)
        add(158,.4,.128,-.12,.006,15,.28,137)
        if(cargo)add(802,.55,.046,.21,.005,7,.49)
      }
      if(scene==='dive'&&last==='dive'){
        if(touch&&!contact){
          wash(.35,.4,-.2,.022,.13)
          add(148,.21,.09,0,.006,22,0,103)
        }
        if(held>cargo||count>chests){
          const heavy=count>chests||held-cargo>5
          const hz=heavy?465:1136
          wash(.22,.107,.2,.006,.55)
          add(hz,.85,.095,-.1,.004,5)
          add(hz*1.54,.64,.059,.19,.005,7,.044)
          if(heavy)add(179,.42,.11,0,.009,9,.068)
          bubbles(5,.28,.039)
        }
        if(refill){wash(1.2,.15,0,.15,.47);bubbles(18,.81,.051)}
        if(held<cargo)bubbles(12,.5,.042)
      }
      ambience(fx,scene,frame,mode)
      fx.render()
    }
    last=scene;cargo=held;chests=count;air=tank;contact=touch
    const playing=scene==='title'||(scene==='dive'&&diveFrame>=0)
    if(music&&playing){
      score.phrase(scene,scene==='dive'?diveFrame:frame)
      tail=48
    }
    frame++
    if(!music&&!sound)return
    const wet=music&&tail>0
    if(wet){score.render();if(!playing)tail--}
    const target=playing&&music ? .55 : 0
    const rise=scene==='dive' ? .55/175 : .04
    const change=Math.max(-.014,Math.min(rise,target-volume))
    const size=fx.left.length
    for(let i=0;i<left.length;i++){
      const pos=i*size/left.length,k=pos|0,j=Math.min(k+1,size-1),f=pos-k
      let l=sound ? .68*(fx.left[k]*(1-f)+fx.left[j]*f) : left[i]
      let r=sound ? .68*(fx.right[k]*(1-f)+fx.right[j]*f) : right[i]
      if(wet){
        const g=volume+change*i/left.length
        l+=g*(score.left[k]*(1-f)+score.left[j]*f)
        r+=g*(score.right[k]*(1-f)+score.right[j]*f)
      }
      left[i]=Math.max(-1,Math.min(1,l))
      right[i]=Math.max(-1,Math.min(1,r))
    }
    volume+=change
  }
  return {mixAudio,reset,
    music(on:boolean){music=on;if(!on){score.clear();volume=tail=0}},
    sound(on:boolean){sound=on;if(!on)fx.clear()}}
}
