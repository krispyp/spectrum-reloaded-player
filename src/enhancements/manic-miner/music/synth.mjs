// Shared instrument bank. All waveforms and percussion are synthesised
// here, including the short, quantised samples in the tracker arrangement.
const {sin,cos,PI,exp,min,max,round,tanh}=Math
const tau=PI*2
const rate=32000
const bank=new Map()
const harmonics={
  reed:[1,.09,.43,.07,.16,.03,.07],
  bow:[1,.66,.45,.27,.25,.17,.15,.13,.06],
  horn:[1,.66,.36,.23,.11,.06],
  flute:[1,.17,.08,.035],
  velvet:[1,.36,.18,.095,.04],
  chip:[1,0,.333,0,.2,0,.143,0,.111,0,.091,0,.077,0,.067],
  pulse:[1,.71,.333,0,-.2,-.235,-.143,0,.111,.14,.091],
}
export function instrument(type,n,limit=rate*2){
  const key=type+n
  if(bank.has(key))return bank.get(key)(limit)
  const f=440*2**((n-69)/12),data=new Float32Array(rate*2)
  let seed=3747+n,prev=0,phase=0
  const sampled=type.startsWith('mod')
  const spectrum=harmonics[type]
  const chip=type==='chip'||type==='pulse'
  const orchestral=['bow','reed','horn','flute'].includes(type)
  let filled=0
  function extend(end){
    end=min(data.length,end)
    if(filled>=end)return data
    for(let i=filled;i<end;i++){
      if(sampled && i%3){data[i]=data[i-1];continue}
      const t=i/rate,w=tau*f*t
      const noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
      let v=0
      if(spectrum){
        phase+=tau*f/rate*(orchestral?1+.0035*sin(tau*5.4*t)*min(1,t*6):1)
        for(let k=0;k<spectrum.length && f*(k+1)<14000;k++)v+=spectrum[k]*sin((k+1)*phase)
        if(orchestral)v=v*.74+.10*noise*exp(-50*t)+.016*noise
        if(type==='bow')v=.6*v+.23*sin(w*.996)+.18*sin(w*1.005)
        if(chip)v*=.77
      }else switch(type){
        case 'pluck':case 'modKeys':
          v=sin(w+1.2*sin(2*w)*exp(-16*t))+.41*sin(2.004*w)*exp(-6*t)+.19*sin(3.01*w)*exp(-10*t)
          v*=exp(-4.6*t);break
        case 'modBass':
          v=tanh(1.7*sin(w)+.65*sin(w*2)+.4*sin(3*w)*exp(-19*t))*exp(-2*t);break
        case 'modLead':
          v=(.78*sin(w)+.42*sin(2*w)+.26*sin(3*w)+.18*sin(w*4.01)+.2*sin(w*1.009))*exp(-2*t);break
        case 'glass':
          v=(sin(w+1.85*exp(-11*t)*sin(w*2))+.27*sin(3.003*w)*exp(-5*t)+.15*sin(w*.997))*exp(-2.8*t);break
        case 'sub':
          v=tanh(1.6*sin(w)+.5*sin(w*2)+.44*sin(3*w)*exp(-12*t));break
        case 'pad':
          v=.4*sin(w*.993)+.45*sin(w*1.005)+.24*sin(2.003*w)+.2*sin(3*w);break
        case 'kick':case 'modKick':
          v=sin(49*tau*t+18*(1-exp(-42*t)))*exp(-13*t)+.18*noise*exp(-200*t);break
        case 'drum':
          v=(sin(tau*78*t+3*(1-exp(-25*t)))+.5*sin(129*tau*t)+noise*.38)*exp(-7*t);break
        case 'snare':case 'modSnare':
          v=.66*noise*exp(-19*t)+sin(190*tau*t)*exp(-32*t);break
        case 'hat':case 'crash':case 'modHat':
          v=(noise-prev)*exp(-(type==='crash'?3:40)*t)*.64;prev=noise;break
        default:throw Error(type)
      }
      data[i]=sampled?round(v*80)/80:v
    }
    filled=end
    return data
  }
  bank.set(key,extend)
  return extend(limit)
}

export function orchestrate(score,style,title,play){
  const chip=style==='128k',mod=style==='amiga',modern=style==='modern',orch=style==='orchestra'||style==='hybrid'
  function beat(t,step,strength,down){
    if(chip)return
    if(orch){
      if(down)play('drum',0,t,.55,strength*.52,-.12)
      if(step===7)play('snare',0,t,.13,strength*.16,.3)
    }else{
      if(down)play(mod?'modKick':'kick',0,t,.38,strength*.72)
      if(step===4)play(mod?'modSnare':'snare',0,t,.2,strength*.38,.12)
      if(step%2)play(mod?'modHat':'hat',0,t,.08,strength*.16,step%4===1?.4:-.35)
    }
  }
  for(const [j,event] of score.events.entries()){
    const {at:t,len:d,notes,pass,i,bass,progress:p}=event
    if(title){
      const down=j>=4 && j<70 && (j-4)%3===0
      for(const [voice,n] of notes.entries()){
        const pan=voice?-.29:.19,g=(voice?.52:.72)*(down?1.1:1)
        if(chip)play(voice?'pulse':'chip',n,t,.87*d,g,pan)
        if(mod)play(voice?'modKeys':'modLead',n,t,.86*d,g,pan)
        if(modern){
          play('glass',n,t,.95*d,g,pan)
          play('pad',n,t,d,.24,-pan)
        }
        if(orch){
          play(voice?'reed':j<23?'flute':j<47?'bow':'flute',n,t,d*.82,g,pan)
          play('pluck',n,t,.65*d,.24,-pan)
          if(!voice && j>=47)play('bow',n,t+.005,.86*d,.26,-.43)
        }
        if(!voice && (down || j<3 || j>=71 && j%3===1)){
          const low=n-(n>=66?24:12)
          play(chip?'chip':mod?'modBass':modern?'sub':'pluck',low,t,d*.81,.44,-.08)
        }
      }
      if(j>=4 && j<70)beat(t,down?0:1,.39,down)
      continue
    }
    const step=i%8,down=step===0,last=pass===12
    const power=.49+.51*p,accent=(down?1.14:i%2?.88:1)*power
    const strong=last && i>=12
    if(notes.length){
      const n=notes[0]
      if(chip){
        play(pass%3===1?'pulse':'chip',n,t,d*.76,accent*.76,.1)
        if(pass>0)play('pulse',n+(pass%2?-12:12),t,d*.6,accent*.28,-.32)
      }else if(mod){
        play(pass<2?'modKeys':'modLead',n,t,d*.86,accent*.84,.14)
        if(pass>=2)play('modKeys',n+12,t,d,.31,-.48)
      }else if(modern){
        play('glass',n+12,t,d,accent*.57,.34)
        play('velvet',n,t,d*.8,accent*.64,-.2)
        if(pass>=4)play('pad',n-12,t,1.2*d,.28,.17)
      }else{
        const type=['pluck','reed','horn','flute','pluck','reed','bow','flute','horn','bow','bow','bow','horn'][pass]
        play(type,n,t,d*(pass<5?.66:.85),accent,-.24)
        play('pluck',n,t+.004,d*.9,.32,.32)
        if(pass>=3)play(pass%2?'reed':'bow',n-12,t+.008,d*.93,.41,.41)
        if(pass>=7)play('flute',n+12,t+.003,d*.72,.29,.31)
        if(pass>=9)play('horn',n,t,d*.86,.37,.09)
      }
    }
    if(style==='hybrid' && notes.length){
      // Let the plucked opening breathe before adding glass and low synth.
      const n=notes[0]
      if(pass>=2)play('glass',n+12,t,d*.9,.12+.17*p,.38)
      if(step%2===0)play('sub',bass,t,d*1.39,.22+.18*p,-.04)
      if(pass>=4 && down)play('pad',bass+12,t,d*5,.24,-.33)
      if(pass>=5 && (down || step===4))play('kick',0,t,.34,.34*p)
      if(pass>=7 && step%2)play('hat',0,t,.07,.09*p,.38)
    }
    if(!last && step%2===0 || strong && notes.length){
      const low=bass+(step===2 || step===6?7:0)
      play(chip?'chip':mod?'modBass':modern?'sub':pass<6?'pluck':'horn',low,t,d*(strong?1:1.23),power*.57,-.09)
    }
    if((modern||orch) && ((step===0 && !last) || strong && notes.length)){
      for(const k of [0,7])play(orch?'bow':'pad',bass+12+k,t,strong?d:d*3.1,.2*power,k?.48:-.46)
    }
    if(pass>=2 && (!last || notes.length))beat(t,step,power,down || (pass>6 && step===4) || strong)
    if(!chip && (i===0 && pass>=5 && pass%2===0 || strong && i===16))play('crash',0,t,1,.24,.3)
  }
}
