import { explosions } from './explosions'
import { altitude } from './ascent'
import { laser } from './weapons'

const wave=(cycles:number)=>Math.sin(2*Math.PI*cycles)
const bcd=(value:number)=>(value>>4)*10+(value&15)

// Audio runs once per emulated frame even if display submissions skip.
// Keep the oscillators local to one play session and view.
export function flightAudio(weapon:number,mode:number){
  const gun=laser(),impacts=explosions(mode)
  let rotor=0,coil=0,wind=0,rumble=0,seed=1066,level=0,pitch=70
  let reward=1,lastScore:number|undefined
  let time=0,warning=1,warningActive=false
  let sectorLevel=0,sectorPhase=0,frequency=0,sectorHz=0
  return (bytes:readonly number[],left:Float32Array,right:Float32Array)=>{
    const [stage,space,,loss,,depth,,,remaining,status]=bytes
    const routine=bytes[mode]+256*bytes[mode+1]
    const pointer=bytes[weapon+9]+256*bytes[weapon+10]
    const alarm=bytes[weapon+8]===2&&(pointer===0xdf0f||pointer===0xdf12)
    if(alarm&&!warningActive)warning=0
    warningActive=alarm
    const climb=routine===0xf87f?Math.sin(Math.PI*altitude(bytes,mode+5)):0
    // Read only the edge spacing during the target refill. The game
    // changes the pitch and length for different stages. Synthesize a
    // new continuous voice and discard all original samples.
    const refill=routine===0xf7d0&&loss===255
    if(refill){
      let period=0,edges=0,last=-1
      for(let i=1;i<left.length;i++){
        if(left[i]===left[i-1])continue
        const gap=i-last
        if(last>=0&&gap>=left.length/90&&gap<=left.length/18){
          period+=gap
          edges++
        }
        last=i
      }
      if(edges>=4)sectorHz=25*left.length*edges/period
      if(!frequency)frequency=sectorHz
    }else sectorHz=0
    left.fill(0)
    right.fill(0)
    const score=bcd(bytes[mode+4])
    const crossing=stage<=3&&!loss&&depth===0&&remaining<=2&&status===0&&
      lastScore!==undefined&&(score-lastScore+100)%100===5
    if(crossing)reward=0
    lastScore=score
    if(!loss)gun(bytes,weapon,left,right)
    impacts(bytes,left,right)
    const dt=.02/left.length
    const approach=space||status!==0||depth>6?0:1-depth/6
    const thrust=loss===1?0:climb?.4+.6*climb:space?.48:.76+.17*approach
    const sweep=!space&&!loss&&status===0&&depth===0&&remaining>0?Math.exp(-remaining/11):0
    for(let i=0;i<left.length;i++){
      seed=seed*16807%2147483647
      const noise=seed/1073741824-1
      wind+=.054*(noise-wind)
      rumble+=.009*(noise-rumble)
      level+=(thrust-level)*dt*18
      pitch+=(69+75*climb+26*approach+(bytes[weapon+7]-20)*.37-pitch)*dt*6
      rotor+=(pitch+1.2*wave(time*2.7))*dt
      coil+=(238+105*approach-126*Math.min(1,reward*7))*dt
      let sound=level*(.044*wave(rotor)+.018*wave(rotor*2)+.011*wave(rotor*3+.18*wave(3*time))+
        .052*wind+.09*rumble)
      // The original crossing has a very short pulse near 686 Hz.
      // Keep it as one electrical contact, receding behind the ship.
      if(sweep||reward<.55){
        const proximity=Math.max(sweep,Math.exp(-reward*7))
        sound+=proximity*(.057*wave(coil)+.024*wave(2*coil)+.22*wind+.24*rumble)
        const field=423*reward+10.52*(1-Math.exp(-25*reward))
        const strike=Math.min(1,reward/.002)*Math.exp(-reward*21)
        sound+=strike*(.113*Math.tanh(1.7*wave(field))+.09*wave(field*.25))
        const tail=Math.min(1,reward/.024)*Math.exp(-reward*8)
        const drift=tail*.052*wave(field*.5+.14*wave(7*reward))
        sound+=drift
      }
      if(climb)sound+=climb*(.15*wind+.036*wave(rotor*4))
      if(alarm){
        const a=warning%.45
        if(a<.16)sound+=.095*Math.sin(Math.PI*a/.16)*wave(a*880)
      }
      if(sectorHz||sectorLevel>.0001){
        sectorLevel+=((sectorHz?1:0)-sectorLevel)*dt*26
        if(sectorHz)frequency+=(sectorHz-frequency)*dt*58
        sectorPhase+=frequency*dt
        const pulse=.83+.17*wave(time*50)
        const carrier=.096*Math.tanh(1.6*wave(sectorPhase))
        const body=.062*wave(sectorPhase/2)+.036*wave(sectorPhase/4)
        sound+=sectorLevel*(carrier*pulse+body+.021*wave(sectorPhase*1.003))
      }
      warning+=dt
      left[i]+=sound*(1-Math.abs(left[i]))
      right[i]+=sound*(1-Math.abs(right[i]))
      time+=dt
      reward+=dt
    }
  }
}
