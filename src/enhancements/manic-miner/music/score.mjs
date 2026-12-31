const pitch=d=>59+Math.round(12*Math.log2(128/(d||256)))
export const chord=(a,b)=>a===b?[]:[...new Set([pitch(a),pitch(b)])]

export function titleNotes(tape){
  // The verified Bug-Byte release's last CODE block starts at byte 399.
  const table=tape.subarray(399+0x46e,399+0x58c)
  if(table.length!==286 || table[285]!==255)throw Error('Missing title music')
  return Array.from({length:95},(_,j)=>{
    const [weight,a,b]=table.subarray(j*3,j*3+3)
    return {at:0,len:weight*.00412,notes:chord(a,b)}
  })
}

// A concert-length variation for gameplay and the workshop, in B minor. Eight pulses
// per bar, rests marked null. Each pair of sections adds another voice.
const a=[0,2,3,5,7,3,7,null,6,2,6,null,5,1,5,null]
const b=[0,2,3,5,7,3,7,12,10,7,3,7,10,null,10,null]
const d=[0,2,3,5,7,3,7,12,10,7,3,7,0,null,0,null]
const e=[7,9,10,12,14,10,14,null,13,9,13,null,12,8,12,null]
const f=[7,9,10,12,14,10,14,19,17,14,10,14,17,null,17,null]
const main=[...a,...b,...a,...d]
const answer=[...e,...f,...a,...d]
const chase=[...a,...e,...b,...d]
export function mountain(){
  const events=[],sections=[]
  let at=0
  const names=['Footsteps','The pursuit','In the hall','Faster','The chase','Finale']
  const parts=[main,main,answer,main,answer,chase,main,answer,chase,main,chase,main]
  for(const [pass,part] of parts.entries()){
    if(pass%2===0)sections.push([at,names[pass/2]])
    for(const [i,semitone] of part.entries()){
      const progress=(pass+i/64)/parts.length
      const len=.212-.113*progress
      const octave=[0,12,0,12,12,0,12,12,12,12,12,12][pass]
      const root=part[i-i%16]
      const bass=35+root+(i%16>=8 && i%16<12 && part[i-i%16+8]===root+6?6:
        i%16>=12 && part[i-i%16+12]===root+5?5:0)
      const notes=semitone===null?[]:[47+octave+semitone]
      events.push({at,len,notes,pass,i,bass,progress})
      at+=len
    }
  }
  // Closing tutti and three spaced final accents.
  for(const [i,n] of [71,70,69,68,67,66,65,64,63,62,61,60,59,null,59,null,59].entries()){
    const len=i===16?1.1:i<12?.097:.23
    events.push({at,len,notes:n?[n]:[],pass:12,i,bass:35,progress:1})
    at+=len
  }
  return {events,sections,duration:at+1.6}
}
