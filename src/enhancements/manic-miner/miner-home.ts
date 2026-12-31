// Final Barrier surface, in submitted 320 × 240 coordinates. Keep the
// original 16-row silhouette until Willy turns away at the cottage.
const ink:Record<string,string>={
  k:'#211831',h:'#fff9c5',y:'#ffdf48',o:'#e67725',s:'#a14c34',f:'#ffd99b',
  r:'#e7364c',t:'#52e3ed',b:'#219add',d:'#225599',l:'#ffdc96',a:'#a64832',
  c:'#45d9eb',m:'#144569',w:'#fffbe6',v:'#8ba8d1',g:'#ffbe40'
}
const front=['...hh...','..oyyy..','.oyyyyo.','.skffks.','.sffffs.','..sffs..']
const right=['.....hh.','..oyyyh.','.oyyyyyy','.ssffk..','.ssffff.','..sfff..']
const jacket=['..rrrr..','.ttbbtt.','.tbbbbt.','.tbbbbt.','.kkggkk.','..dddd..']
const stand=['..dbdb..','..dbdb..','.aa..aa.','.ll..ll.']
const stride=['.db..db.','.db...db','aa....aa','ll....ll']
const passing=['..ddbb..','..ddb...','.aa.b...','...all..']
const back=['..yyy..','.oyyyo.','oyyyyyo','.sssss.','.srrrs.','.tbbbt.',
  'ftbbbtf','.kgggk.','.dd.dd.','.db.db.','.ll.ll.']
const fish=[
  '......cc........','...ccchhc.....c.','..chhhhhhcc..cc.',
  '.chkmccccccccc..','ccwcccmcccccmc..','.mwwcccmccm..cc.',
  '...mmmmmmm....c.','......mm........'
]
const sword=['......g.........','.....gg.........','.gg..gwwwwwwww..',
  'gogogggvvvvvvvv.','.gg..gmmmmmmmm..','.....gg.........','......g.........']

export function homecoming(c:CanvasRenderingContext2D,t:number){
  const {min,max,round,floor,sin,PI}=Math
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{
    c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function sprite(rows:string[],x:number,y:number){
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(ink[row[i]])rect(x+i,y+j,1,1,ink[row[i]])
    })
  }
  c.save()
  rect(184,64,16,16,'#101631')
  sprite(fish,184,64)
  sprite(sword,184,73)
  const shine=t%94
  if(shine<8)rect(190+shine,75,1,2,'#ffffff')
  if(shine>=27 && shine<32)rect(187+shine-27,66,1,1,'#ffffff')

  // A hinged door and a short wedge of light across the grass.
  const open=max(0,min(7,floor((t-188)/3),floor((265-t)/2)))
  if(open){
    rect(222,45,open,9,'#ffcc60')
    rect(222,46,open,7,'#fff7bb')
    for(let i=0;i<3;i++)rect(222-i,54+i,open+i*2,1,['#ffdc69','#e3b445','#b6a039'][i])
  }
  if(t>=264){
    for(const x of [210,216])for(const y of [46,49])rect(x,y,4,2,'#fff6a0')
    for(let i=0;i<4;i++){
      const p=(t-264-i*10)/46
      if(p<0 || p>=1)continue
      c.globalAlpha=.7*sin(p*PI)
      rect(224-round(13*p),35-round(p*9),2+floor(p*4),2,'#ffe3c8')
    }
    c.globalAlpha=1
  }
  if(t<248){
    const walk=max(0,min(1,(t-104)/102))
    const x=round(192+33*walk),step=floor(walk*16)%4
    const cheer=t>=51 && t<96
    const leap=cheer?round(4*sin(PI*(t-51)/45)):0
    const y=40+max(0,15-floor(t*.55))-leap-Number(walk>0 && walk<1 && step%2===1)
    c.beginPath();c.rect(180,24,54,32);c.clip()
    if(!leap)rect(x-4,55,9,1,'#453039')
    if(t<211){
      const face=t>=100 || t<33?right:front
      sprite(face,x-4,y)
      if(t===24 || t===25 || t===40 || t===41)rect(x-2,y+3,4,1,ink.f)
      sprite(jacket,x-4,y+6)
      if(cheer){
        for(const dir of [-1,1]){
          const arm=x+(dir<0?-5:3)
          rect(arm,y+6,2,3,ink.b)
          rect(arm+dir,y+4,2,3,ink.t)
          rect(arm+dir,y+2,2,2,ink.f)
        }
        rect(x-1,y+5,2,1,ink.k)
      }else{
        const swing=walk>0 && walk<1?[1,0,-1,0][step]:0
        rect(x-4+swing,y+9,2,2,ink.f)
        rect(x+2-swing,y+9,2,2,ink.f)
      }
      sprite(walk>0 && walk<1?(step%2===0?stride:passing):stand,x-4,y+12)
    }else{
      // Step over the sill facing away, disappearing into the light.
      if(t>=230)c.globalAlpha=(248-t)/18
      sprite(back,222,44-min(1,floor((t-211)/9)))
    }
  }
  c.restore()
}
