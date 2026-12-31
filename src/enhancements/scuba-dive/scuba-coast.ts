// One circuit in 32 camera steps. The sky stays fixed while the coast
// moves 24 pixels for each 64 pixels of travel through the foreground.
const step=24,width=32*step
export function coastline(retro:boolean){
  const strip=document.createElement('canvas')
  const scale=retro?2:4
  strip.width=width*scale;strip.height=34*scale
  const c=strip.getContext('2d')!
  c.scale(scale,scale)
  let seed=151
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function rect(x:number,y:number,w:number,h:number,colour:string){
    c.fillStyle=colour;c.fillRect(x,y,w,h)
  }
  // Each profile crosses the join inside the same slope.
  function ridge(points:number[][],base:number,colour:string,rough:number,trees=false){
    for(let i=1;i<points.length;i++){
      const [a,h]=points[i-1],[b,k]=points[i]
      for(let x=a;x<b;x+=.5){
        const u=(x+width)%width
        const rise=h+(k-h)*(x-a)/(b-a)
        const height=Math.max(0,rise+rough*(Math.sin(u*.63)+.5*Math.sin(u*1.9)+random()-.5))
        if(!height||!rise)continue
        rect(u,base-height,.5,height,colour)
        if(trees&&height>3&&random()<.13){
          const top=base-height-1-random()*3
          for(let y=0;y<5;y+=.5){
            const r=.15+y*random()*.32
            rect(u-r,top+y,2*r,.5,colour)
          }
        }
      }
    }
  }
  ridge([[-92,0],[-46,9],[-25,5],[13,17],[30,12],[44,6],[60,11],[75,6],[84,10],[110,3],[127,0],
    [142,0],[189,10],[209,6],[241,13],[260,9],[287,10],[320,0],[346,0],[361,4],[370,2],[388,6],[407,0],
    [499,0],[540,7],[566,5],[583,11],[600,8],[619,17],[641,11],[660,6],[676,0]],28,'#403560',.63)
  ridge([[-118,0],[-67,7],[-51,4],[-20,13],[7,8],[37,5],[45,8],[64,3],[74,6],[114,0],
    [125,0],[167,6],[196,11],[225,3],[253,8],[273,4],[291,5],[309,0],
    [332,0],[344,3],[350,2],[364,4],[377,0],[456,0],[465,1],[472,0],
    [512,0],[546,4],[566,2],[580,6],[602,5],[633,10],[650,0]],28.5,'#211d3c',.42)
  const ink='#0c0d24'
  ridge([[-55,0],[-19,10],[12,5],[62,0],[144,0],[155,3],[162,3],[188,7],[206,8],[222,0],
    [249,0],[265,4],[278,5],[284,1],[298,0],[320,0],[333,2],[339,0],
    [550,0],[573,3],[575,11],[591,13],[598,8],[600,4],[619,1],[625,0],
    [635,0],[643,3],[644,9],[652,11],[658,2],[672,0],[691,0],[696,6],[699,6],[701,1],[713,0]],29,ink,.29,true)
  // Lantern gallery on the opening headland.
  for(let y=0;y<15;y++){
    const r=1+y*.085
    rect(156.5-r,20+y*.5,2*r,.5,ink)
    rect(156.5-r,20+y*.5,r,.5,y>=5&&y<8?'#9b4856':'#807292')
  }
  rect(154,19.5,5,1,ink);rect(155,17.5,3,2,ink);rect(155.5,18,2,1.2,'#ffd497')
  rect(154.5,17,4,.6,ink);rect(155.5,16,2,1,ink);rect(156.25,15,.5,1,ink)
  rect(151,25,3,2,ink);rect(152,24,1.5,1,ink)
  for(const x of [41,44,47,48,54,152,179,187,189,264,266,267,272,582,584,589]){
    rect(x,27-random()*1.5,.65,.4,'#ffcb8c')
    for(let j=0;j<5;j++)rect(x+random()-.5,29+random()*4,random()*1.4,.25,'#ffbe8940')
  }
  // Duplicate only the visible overlap for a single blit across the seam.
  const loop=document.createElement('canvas')
  loop.width=(width+192)*scale;loop.height=strip.height
  const l=loop.getContext('2d')!
  l.drawImage(strip,0,0);l.drawImage(strip,strip.width,0)
  return (ctx:CanvasRenderingContext2D,column:number)=>{
    const offset=((column+2)&31)*step
    ctx.drawImage(loop,offset*scale,0,192*scale,34*scale,0,0,192,34)
    return (156.5-offset+width+96)%width-96
  }
}
