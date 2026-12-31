type Voice='felt'|'glass'|'choir'|'reed'|'bass'|'pluck'
type Note={voice:Voice,pitch:number,frames:number,level:number,pan:number}
function score(length:number){
  const events=new Map<number,Note[]>()
  function play(time:number,voice:Voice,pitch:number,seconds:number,level:number,pan=0){
    const at=Math.round(time*50)%length
    if(!events.has(at))events.set(at,[])
    events.get(at)!.push({voice,pitch,frames:Math.round(seconds*50),level,pan})
  }
  return {length,events,play}
}

// Gymnopédie No. 1. Two bars of introduction leave room for the
// complete first phrase and its long final note before the repeat.
function gymnopedie(){
  const piece=score(1500)
  for(let i=0;i<8;i++){
    const t=i*3.75
    piece.play(t,'felt',i%2?38:31,4.2,.14,-.14)
    const chord=i%2?[54,57,61]:[55,59,62]
    chord.forEach((n,j)=>{
      piece.play(t+1.25+j*.02,'felt',n,2.95,.065-j*.006,(j-1)*.3)
      piece.play(t+.3,'choir',n+12,4.4,.017,(1-j)*.55)
    })
  }
  ;[78,81,79,78,73,71,73,74,69].forEach((n,i)=>{
    const beat=i<8?7+i:18
    piece.play(beat*1.25,'felt',n,i>=7?6:2.25,.112-i*.002,.13)
  })
  return piece
}

// A free arrangement of La cathédrale engloutie. Each row describes
// two bars of 6/4. The low pedal, sustained harmony and chant move
// independently. Reprise the cathedral over a quieter moving bass.
const phrases=[
  [31,50,57,59, 62,64,71,74,76],
  [29,48,55,59, 62,64,69,71,74],
  [28,47,54,59, 62,64,71,74,76],
  [37,52,56,63, 76,73,71,68,71],
  [33,52,59,61, 76,73,68,71,73],
  [28,47,56,61, 71,68,66,64,61],
  [36,48,55,62, 62,64,71,74,76],
  [36,50,55,59, 62,64,69,71,74],
  [35,51,54,61, 61,63,70,73,75],
  [35,49,56,63, 66,68,73,75,78],
  [39,55,58,65, 65,67,74,77,79],
  [39,53,60,67, 70,72,77,79,82],
  [31,50,53,59, 62,64,69,71,74],
  [31,48,53,57, 72,69,67,65,62],
  [31,50,55,59, 62,64,67,71,74],
  [31,53,57,62, 77,76,74,71,67],
  [36,48,55,64, 60,62,67,72,74],
  [36,50,57,65, 62,64,69,74,76],
  [36,52,59,67, 64,65,71,76,79],
  [36,53,58,65, 65,67,70,74,77],
  [36,51,58,63, 75,74,70,67,65],
  [36,48,55,64, 72,71,67,64,62],
  [37,52,56,63, 76,73,71,68,64],
  [33,49,56,59, 73,71,68,64,61],
  [30,49,52,57, 69,68,66,64,61],
  [32,51,54,61, 68,66,63,61,59],
  [36,48,55,64, 60,62,67,72,74],
  [36,50,57,65, 62,64,69,74,76],
  [36,53,58,65, 65,67,70,74,77],
  [36,48,55,64, 72,71,67,64,62],
  [28,47,54,59, 62,64,71,74,76],
  [36,48,55,62, 62,64,67,71,74]
]
function cathedral(){
  const piece=score(phrases.length*480)
  const {play}=piece
  phrases.forEach(([root,a,b,c,...line],i)=>{
    const t=i*9.6,full=i>=8&&i<22,echo=i>=26
    play(t,'bass',root,10.5,.095)
    ;[a,b,c,b+12].forEach((n,j)=>{
      play(t+j*.18,'choir',n,10.7,j===3?.022:.041,[-.35,.4,-.6,.65][j])
    })
    const rhythm=i%2?[0,2,3,5,8]:[1,2,3,6,7]
    line.forEach((n,j)=>{
      const at=t+.8*rhythm[j],duration=.8*((rhythm[j+1]??12)-rhythm[j])
      play(at,i<3||echo?'felt':'reed',n-(echo?12:0),duration+.55,echo?.065:.092,.14)
      if(i<3||i===6||full)play(at,'felt',n-12,duration+.8,.055,-.3)
      if(full&&i>=16)play(at,'choir',n-5,duration+1,.037,-.23)
    })
    if(i<3||i>=30){
      play(t,'glass',i===2?88:86,7,.038,.38)
      play(t+4.8,'glass',76,4,.025,-.5)
    }else if(i<6||i===22){
      for(let j=0;j<4;j++)play(t+j*2.4,'glass',76,3.1,.029,j%2?.4:-.4)
    }
    // Leave air between the replies. The B and E-flat passages use triplets.
    const pattern=i>=8&&i<12?[0,2/3,4/3,2,4,14/3,16/3]:[0,1.5,2,3.5,5]
    for(let half=0;half<2;half++){
      const start=t+half*4.8
      if(i<30)pattern.forEach((beat,j)=>{
        if(!full&&j>2||i<2&&!half)return
        const pitch=[b,c,a+12,b+12,c+12,b,c][j]
        play(start+beat*.8,'pluck',pitch,1.5,(full?.044:.033)*(1-j*.075),j%2?.5:-.5)
      })
      if(i>=2&&i<30){
        play(start+2.4,'bass',root+12,1.4,.06,-.08)
        play(start+3.6,'pluck',a,1.35,.045,.15)
      }
    }
  })
  return piece
}

export const scores={title:gymnopedie(),dive:cathedral()}
