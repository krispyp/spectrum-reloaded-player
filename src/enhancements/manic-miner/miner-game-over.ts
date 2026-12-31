import {bootCaption} from './miner-boot'

// Hand-cut capitals. Each half leaves the centre of the piston clear.
const letters=[
  ['..#####..','.##...##.','##.....#.','##.......','##..#####','##....##.','##....##.','.##..###.','..####.#.'],
  ['...###...','...###...','..##.##..','..##.##..','.##...##.','.#######.','.##...##.','##.....##','###...###'],
  ['###...###','###...###','####.####','##.###.##','##..#..##','##.....##','##.....##','##.....##','###...###'],
  ['#########','.##....##','.##......','.##..#...','.#####...','.##..#...','.##......','.##....##','#########'],
  ['..#####..','.##...##.','##.....##','##.....##','##.....##','##.....##','##.....##','.##...##.','..#####..'],
  ['###...###','##.....##','##.....##','.##...##.','.##...##.','..##.##..','..##.##..','...###...','....#....'],
  [],
  ['#######..','.##...##.','.##...##.','.##...##.','.######..','.##.##...','.##..##..','.##...##.','####..###'],
]
letters[6]=letters[3]
const leather:Record<string,string>={
  k:'#1a1028',d:'#482139',s:'#742e2b',r:'#a34729',o:'#e17a36',h:'#ffb656',
  l:'#ffeb8a',b:'#39304c',g:'#79708a',w:'#fee0a8',
}
const shoe=[
  '..kkkkkkkkkk........',
  '..dohhhhhood........',
  '..dsrrrrsssd........',
  '..drossrhlrd........',
  '..dsrrroorrdk.......',
  '..drrrsrhllrd.......',
  '..dorssssrordkkk....',
  '.kdrrsssrhlloroodk..',
  '.dohorssssrorhhwhok.',
  '.dsrrosrrsrrrroohod.',
  '.ddsssdssssdssrrrsd.',
  '.roohhhhhhohhhhhhho.',
  'kbbbbbbbbbbbbbbbbbbk',
  'kgggggbkkbbggggggggk',
  'kkbkkbk..kbkkbkkkbkk',
]
const brass=['#743331','#ec862c','#ffdb69','#fff3a6','#e99c39','#be5e28','#ffbd48','#8e4036']
const steel=['#211631','#514769','#c6c4e6','#fff7ef','#a39bc0','#706589','#3f345e','#1c152b']

export function gameOver(){
  let previous=0,age=-1,tick=0
  return (c:CanvasRenderingContext2D,frame:ImageData,sole:number,reset:boolean)=>{
    if(reset){previous=0;age=-1;tick=0}
    if(sole===135){
      if(previous && previous<135)age=0
      else if(age>=0)age++
    }else age=-1
    previous=sole
    tick++
    const box=(x:number,y:number,w:number,h:number,col:string)=>{
      c.fillStyle=col;c.fillRect(x,y,w,h)
    }
    const dot=(x:number,y:number,col:string)=>box(x,y,1,1,col)
    c.save()
    c.setTransform(1,0,0,1,0,0)
    c.beginPath();c.rect(32,24,256,128);c.clip()
    for(let i=0;i<22;i++){
      const x=32+i*71%256,y=24+i*i*19%127
      const glow=(tick+17*i)%97
      if(glow>18)continue
      c.globalAlpha=Math.sin(glow*Math.PI/18)*.8
      dot(x,y,'#ffefcb')
      if(glow>6 && glow<12 && x>33 && x<287){
        box(x-1,y,3,1,'#ffecd591');box(x,y-1,1,3,'#c0dfff87')
      }
    }
    c.globalAlpha=1
    // Fluted stone. The top stays on row 136 throughout the impact.
    box(153,137,14,15,'#261934')
    for(const x of [154,157,160,163]){
      box(x,141,2,11,'#655481');box(x,142,1,10,'#b5acd2')
    }
    box(152,136,16,5,'#4e426b')
    box(152,136,16,1,'#fff1bf')
    for(const x of [153,158,163]){
      box(x,137,4,3,'#a89ec8');box(x+1,138,2,2,'#40355a');dot(x+2,139,'#ece2cc')
    }
    // Shade the supplied miner silhouette. Lift a glove to the brim,
    // then let the descending sole progressively hide the original rows.
    const looks=sole>=55,hand=sole>=69 && sole<=91
    for(let y=Math.max(120,sole+1);y<136;y++)for(let x=152;x<168;x++){
      const i=4*(320*y+x)
      if(frame.data[i]+frame.data[i+1]+frame.data[i+2]!==765)continue
      const v=y-120
      if(hand && x>=162 && v>=9 && v<12)continue
      dot(x,y,v===0?'#fff7b0':v<3?(x<159?'#ed791a':'#ffcd3a'):
        v<=5?(x<159?'#8e352e':'#ffbd70'):v===6?'#ff503e':
        v<10?(x===159?'#a0ffff':'#279fdc'):v<12 && (x<158||x>161)?'#ffb061':
        v<15?'#4479bc':'#ffb552')
    }
    if(sole<120){
      box(161,looks?120:121,3,1,'#fff091')
      dot(161,looks?123:124,'#20152a')
      if(hand){
        box(162,126,2,3,'#45bced');box(163,123,2,3,'#ffb66e')
        dot(163,122,'#fff2a8')
      }
    }
    const collar=sole-17
    if(collar>24){
      steel.forEach((col,i)=>box(154+i,24,1,collar-24,col))
      for(let y=collar-12;y>24;y-=23){
        box(154,y,8,1,'#302446');box(155,y+1,5,1,'#b2a6be')
      }
    }
    brass.forEach((col,i)=>box(154+i,collar,1,3,col))
    dot(155,collar+1,'#5b3033');dot(160,collar+1,'#5b3033')
    shoe.forEach((row,y)=>{
      for(let x=0;x<row.length;x++)if(row[x]!=='.')dot(150+x,sole-14+y,leather[row[x]])
    })
    if(sole===135){
      if(age>=0 && age<22){
        c.globalAlpha=1-age/22
        for(const side of [-1,1])for(let i=0;i<12;i++){
          const x=160+side*(13+Math.floor(age*(.32+i%5*.21)))
          const y=135+Math.round(age*(age-19-i%4)*(.02+i%4*.018))
          box(x,y,1+i%3,1+i%2,['#986076','#d39478','#ffdb92'][i%3])
        }
        c.globalAlpha=1
      }
      if(bootCaption(frame).colours.some(Boolean)){
        const glint=age<0?-1:age*3+68
        for(const offset of [3,2,1,0])letters.forEach((rows,i)=>{
          const x=(i<4?86:178)+15*(i%4)
          rows.forEach((row,y)=>{
            const col=offset?['','#ad4628','#681f44','#250f29'][offset]:
              ['#fffadb','#ffefae','#ffdf83','#ffd264','#ffc043','#ffb52c','#ff9b1f','#ffab24','#ffd35a'][y]
            for(let j=0;j<9;j++){
              const u=x+Math.floor(j*1.4)
              if(row[j]==='#')box(u,70+y+offset,Math.floor((j+1)*1.4)-Math.floor(j*1.4),1,
                !offset && Math.abs(glint-u-y)<3?'#fffad9':col)
            }
          })
        })
      }
    }
    c.restore()
  }
}
