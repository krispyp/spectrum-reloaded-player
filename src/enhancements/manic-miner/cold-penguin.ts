const coat=[
  '....hh....','...hbbb...','...bhhe...','...bwwbooo',
  '..bbwwwo..','..sbwww...','..bsbww...','..bhbwww..',
  '.sbbswww..','.bbbswww..','.sbbswww..','.sbbwwws..',
  '.sbwwwss..','ssbbsss...',
]
const plumage:Record<string,string>={s:'38406a',b:'45689a',h:'88d8ec',w:'ffefcb',o:'ffa433',e:'16172f'}
const feet=['....o...../...oooo...','..oo.oo.../.oo..oooo.','...o..o.../..ooo.oo..','.....oo.../....oooo..']


export function coldPenguin(slot:number,ink:number,tick=0){
  const c=document.createElement('canvas')
  c.width=c.height=16
  const ctx=c.getContext('2d')!
  const phase=slot<4?slot:7-slot
  const offset=2*(slot%4)
  function dot(x:number,y:number,hex:string){
    ctx.fillStyle='#'+hex
    ctx.fillRect(offset+(slot<4?x:9-x),y,1,1)
  }
  const cap=ink===0xe0c010?'ffda72':'88d8ec'
  const rows=coat.concat(feet[phase].split('/'))
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
    if(plumage[ch])dot(x,y,ch==='h'?cap:plumage[ch])
  }))
  dot(6,2,tick%53===4?'ffefcb':'151832')
  dot(7,3,'fff39a')
  dot(2+[0,1,1,0][phase],8,'7cb9de')
  dot(1+[0,1,1,0][phase],9,'547db8')
  return c
}
