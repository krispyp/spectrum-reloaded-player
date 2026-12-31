import type {Family} from './miner-artwork'
import {coldPenguin} from './cold-penguin'

// Each grid is relative to the occupied columns of the
// current pose, including the narrower steps at the ends of a stride.
const ramps={
  sea:['294473','367ba2','62d6d6','caffee'],
  frost:['34416d','5479ad','9ec9ec','f3fcff'],
  fire:['94394b','da543c','ffaa46','fff2a8'],
  berry:['663873','b84679','ff8292','ffe2bd'],
  leaf:['325365','4a9683','9cdb69','fffca8'],
  violet:['433876','745bb3','bd9af6','ffe3ff'],
}
const materials:Record<Exclude<Family,'penguin'|'runner'|'ape'|'walker'>,keyof typeof ramps>={
  bird:'berry',orb:'leaf',lavatory:'frost',jaw:'fire',barrel:'fire',
  amoeba:'leaf',blade:'frost',phone:'berry',switch:'fire',eye:'sea',
  spring:'violet',station:'frost',debris:'fire',safe:'sea',note:'leaf',dish:'frost',
  press:'fire',tripod:'sea',jelly:'violet',rotor:'sea',scope:'fire',signal:'berry',
}
// Rows start at the occupied corner. The two patrols turn by mirroring
// these drawings. Kong faces forward and shifts his weight between fists.
const kangaroo=[
  ['...h.h...','...ohh...','....hoeh.','....soowe','....ohww.',
   '....ow...','...howoo.','...oow.s.','..hoow...','..oosw...',
   '..oss.o..','.os.o..s.','.o..s..ss','h..o.....','...sooo..'],
  ['....h.h...','....ohh...','.....hoeh.','.....soowe','.....ohww.',
   '....how...','....oowoo.','...hoow.s.','..hooow...','.oossoos..',
   'oos.o..s..','...o..sss.','..s.......','..sooo....'],
  ['....h.h....','....ohh....','.....hoeh..','.....soowe.','.....ohww..',
   '....how.oo.','...hoowos..','..hooow....','hoooossooo.',
   '.ss.oo..sss','.....so....','......sooo.'],
  ['...h.h....','...ohh....','....hoeh..','....soowe.','....ohww..',
   '....ow....','...howoo..','..hoow.s..','..ooow....','.ooosoo...',
   'oos.so.s..','...os..sss','...s......','...sooo...'],
]
const rabbit=[
  ['.w..w...','.wp.wp..','.wp.wp..','.bp.wp..','..bww...','..wwww..',
   '..bwwewp','..bbwww.','..bww...','.bwwwwb.','wbbww.s.','wbbbww..',
   '.bbsbb..','..s..b..','.bb..s..','.sww.bww'],
  ['w..w..','wp.wp.','wp.wp.','bp.wp.','.bww..','.wwww.','.bwewp','.bbww.',
   '.bww..','.bwww.','wbbwbb','wbbww.','.bbbs.','..sb..','..b...','..swww'],
  ['w...w...','wp..wp..','.wp.wp..','.bp.wp..','..bww...','..wwww..',
   '..bwwewp','..bbwww.','..bww...','.bwwwbb.','wbbww.s.','wbbbww..',
   '.bbsbb..','..b..s..','..s..bb.','..bww.sw'],
  ['.w..w.....','.wp.wp....','..wp.wp...','..bp.wp...','...bww....','...wwww...',
   '...bwwewp.','...bbwww..','...bww....','..bwwwbb..','.wbbww.s..','.wbbbww...',
   '..bbsbb...','.bb...b...','.s.....b..','sww....sww'],
]
const gorilla=[
  '.....hhhh.....','....hbbbbh....','...hbbbbbbh...','..shhsssshhs..',
  '..osewssweso..','..sbooppoobs..',
  '.hbsopssposbh.','hbbsoooooosbbh','bbbsbssssbsbbb','bbsbhhbbhhbsbb',
  'bssbbhhhhbbssb','oss.sbbbbs.sso',
  'oos.bssssb.soo','sss.bs..sb.sss','...bb....bb...','..oos....soo..',
]
const fur:Record<string,Record<string,string>>={
  runner:{h:'ffca71',o:'e88339',s:'964052',w:'ffedbb',e:'211831'},
  walker:{w:'fff4dd',p:'ff8196',b:'aecbed',s:'766aab',e:'32203d'},
  ape:{h:'8497bf',b:'505a89',s:'282541',o:'d68b65',p:'ffbe89',w:'ffda65',e:'121225'},
}

export function guardianPixels(family:Family,slot:number,paired:boolean,mask:Uint8Array,tick:number,ink:number){
  if(family==='penguin')return coldPenguin(slot,ink,tick)
  let left=16,right=0,top=16,bottom=0
  const falling=family==='ape' && slot>=2
  for(let i=0;!falling && i<256;i++)if(mask[i]){
    left=Math.min(left,i%16);right=Math.max(right,i%16)
    top=Math.min(top,i>>4);bottom=Math.max(bottom,i>>4)
  }
  const canvas=Object.assign(document.createElement('canvas'),{width:16,height:16})
  const c=canvas.getContext('2d')!
  if(falling){
    // The exit can leave only the feet visible in the source mask.
    left=top=0;right=bottom=15
    c.translate(16,16);c.rotate(Math.PI)
  }
  const mirror=slot>=4 && paired
  const phase=mirror?7-slot:slot%4
  const width=right-left+1
  function dot(x:number,y:number,hex:string){
    if(x<0 || x>=width || y<top || y>bottom)return
    c.fillStyle='#'+hex
    c.fillRect(mirror?right-x:left+x,y,1,1)
  }
  if(family==='runner' || family==='ape' || family==='walker'){
    const rows=family==='runner'?kangaroo[phase]:family==='walker'?rabbit[phase]:gorilla
    const paint=(row:string,x:number,y:number)=>[...row].forEach((key,i)=>{
      if(key!=='.')dot(x+i,y,fur[family][key])
    })
    if(family==='ape'){
      const inset=(width-14)/2
      rows.forEach((row,y)=>{
        // Spread the shoulders on the wide beat and lift one knuckle.
        if(falling && y>=14){
          const kick=phase===2?1:2
          paint(row.slice(0,7),inset-kick,y)
          paint(row.slice(7),inset+7+kick,y)
          return
        }
        if(y>=7 && y<=13){
          paint(row.slice(0,3),0,y-Number(phase===2))
          paint(row.slice(3,11),3+inset,y)
          paint(row.slice(11),width-3,y-Number(phase===0 || phase===3))
          if(inset && y<11){paint('b',3,y);paint('b',12,y)}
        }else paint(row,inset,y)
      })
    }else rows.forEach((row,y)=>paint(row,0,top+y))
    return canvas
  }
  const p=ramps[materials[family]]
  const gold=ramps.fire,ice=ramps.frost
  const glint=tick%39
  const on=(x:number,y:number)=>x>=0 && x<16 && y>=0 && y<16 && mask[y*16+x]
  for(let y=top;y<=bottom;y++)for(let col=left;col<=right;col++){
    if(!on(col,y))continue
    const x=mirror?right-col:col-left
    let ramp=p
    let shade=!on(col,y-1)?3:!on(col,y+1)?1:!on(col-1,y)?2:!on(col+1,y)?0:2
    if(!on(col,y-1) && !on(col,y+1))shade=(x+y)%3===1?3:2
    switch(family){
      case 'bird': if(y>11 || (y<5 && x>=8))ramp=gold
        else if(y<5)ramp=ramps.sea
        break
      case 'orb': if(y>6)ramp=gold
        else if(x>=width-3)shade=1
        break
      case 'lavatory': if(x<=1 || y===8 || y===7)ramp=gold
        break
      case 'jaw': if(y>=bottom-4 || (x>=width-2 && y>2))ramp=ice
        break
      case 'barrel': if(y===7 || y===10)ramp=ramps.sea
        break
      case 'amoeba': case 'jelly': if(y>7 && (x+phase)%3===0)ramp=ramps.sea
        if((x+2*y+tick)%13===0)shade=3
        break
      case 'blade': if(y>=10)ramp=gold
        break
      case 'phone': if(y>=8 && y<=11)ramp=gold
        else if(y>=14)shade=1
        break
      case 'switch': case 'signal': if(y>=10)ramp=ice
        break
      case 'eye': if(y>=12)ramp=gold
        break
      case 'spring': if(y<5 || y>12)ramp=gold
        break
      case 'station': if(x>=6 && x<=9)ramp=gold
        break
      case 'debris': shade=(tick+x+y)%4
        break
      case 'safe': if(y<5 || (y>=8 && y<=12))ramp=gold
        break
      case 'note': if(y===top || y===bottom)ramp=gold
        break
      case 'dish': if(y<6 || y>12)ramp=gold
        break
      case 'press': if(y>top+2 && y<bottom-1)ramp=ice
        break
      case 'tripod': if(y<6 || y>=14)ramp=gold
        break
      case 'rotor': if(y===6 || y===9)ramp=gold
        break
      case 'scope': if(y>9)ramp=ice
        break
    }
    dot(x,y,x+y===glint?'fffbe1':ramp[shade])
  }
  // Small moving details stay inside the observed box, even on compression.
  function lens(x:number,y:number){
    dot(x-1,y,'fff3c7');dot(x,y,'182340');dot(x,y-1,'fffce9')
  }
  switch(family){
    case 'bird':lens(8,2);break
    case 'jaw':lens(5,2);break
    case 'orb':dot(width-3,2,'d8fffd');dot(width-4,3,'74ffc6');break
    case 'phone':dot(7+[0,1,1,0][phase],9,'fffae6');break
    case 'eye':{
      const x=7+[0,1,1,0,-1,-1][Math.floor(tick/4)%6],y=top+5
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
        if(i*i+j*j<=5)dot(x+i,y+j,i*i+j*j<2?'202343':'55dae4')
      dot(x-1,y-1,'fffdeb')
      break
    }
    case 'signal':case 'station':case 'tripod':
      dot(Math.floor(width/2),top+2,tick%12<2?'fff9ac':'ff634a')
      break
  }
  return canvas
}
