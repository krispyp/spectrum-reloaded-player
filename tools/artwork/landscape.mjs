// Draw the sky first. The foreground gradient is separate for animated studies.
export function drawSky(image){
  const pen={target:image,bounds:null}
  const colors=new Map()
  function dot(x,y,c,a=1){
   const {target,bounds}=pen
   x=Math.round(x);y=Math.round(y)
   if(x<0||x>=target.width||y<0||y>=target.height)return
   if(bounds){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y)
    bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)
   }
   if(typeof c==='string'){
    if(!colors.has(c))colors.set(c,Buffer.from(c,'hex'))
    c=colors.get(c)
   }
   const i=(y*target.width+x)*4
   for(let j=0;j<3;j++)target.data[i+j]=Math.round(a*c[j]+(1-a)*target.data[i+j])
   target.data[i+3]=255
  }
  function box(x,y,W,H,c,a=1){
   for(let j=0;j<H;j++)for(let i=0;i<W;i++)dot(x+i,y+j,c,a)
  }
  let seed=900
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
  // Full artwork on the original display grid.
  const white='fff9d9'
  function ramp(y1,y2,stops,step=1){
   for(let y=y1;y<y2;y++){
    const v=Math.floor((y-y1)/step)*step/(y2-y1)*(stops.length-1),i=Math.floor(v)
    const a=Buffer.from(stops[i],'hex'),b=Buffer.from(stops[i+1],'hex')
    box(0,y,320,1,a.map((n,k)=>Math.round(n+(b[k]-n)*(v-i))))
   }
  }
  ramp(0,80,['0b0d28','21194e','56378b','e45291','ffab66'],2)
  for(let i=0;i<125;i++){
   const x=Math.floor(rnd()*320),y=Math.floor(rnd()*52)
   dot(x,y,white,.4+.6*rnd())
   if(i%15===0){box(x-1,y,3,1,white);box(x,y-1,1,3,white)}
  }
  const sun=219
  for(let j=-23;j<=23;j++){
   if(j>5&&(j%5===0||j>14&&j%5===1))continue
   const r=Math.floor(Math.sqrt(23*23-j*j))
   box(sun-r,54+j,2*r+1,1,j<-12?'fff4ab':j<-4?'ffe885':j<5?'ffd46c':j<13?'ffb153':'ff8b53')
  }
  for(let i=0;i<39;i++){
   const y=44+Math.floor(rnd()*30),x=Math.floor(rnd()*315)
   if(Math.abs(x-sun)<27)continue
   const len=3+Math.floor(rnd()*29)
   box(x,y,len,1,y<55?'ff85bb':'ffac89',.58)
   if(len>15)box(x+7,y-1,len-11,1,'ff9b9e',.55)
  }
  // The rings disappear behind the disc on the far side.
  for(let x=-44;x<=44;x++){
   const y=Math.sqrt(1-(x/44)**2)*5
   for(const s of [-1,1]){
    const j=Math.round(s*y-x*.25)
    if(s<0&&x*x+j*j<=23**2)continue
    dot(sun+x,54+j,'ff9b77')
    if(s===1){dot(sun+x,55+j,'ed6782');dot(sun+x,53+j,'ffdf85')}
   }
  }
  // Distant dust, serrated ridgelines and fractured volcanic spires.
  function poly(points,c,a=1){
   const ys=points.map(p=>p[1])
   for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const hits=[]
    for(let i=0;i<points.length;i++){
     const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length]
     if((y0>y)!==(y1>y))hits.push(Math.round(x0+(y-y0)*(x1-x0)/(y1-y0)))
    }
    hits.sort((a,b)=>a-b)
    for(let i=0;i<hits.length;i+=2)box(hits[i],y,hits[i+1]-hits[i],1,c,a)
   }
  }
  function ridge(path,base,c,light){
   for(let i=1;i<path.length;i++){
    const [x0,y0]=path[i-1],[x1,y1]=path[i]
    for(let x=x0;x<x1;x++){
     const y=Math.round(y0+(y1-y0)*(x-x0)/(x1-x0)+rnd()*1.5)
     box(x,y,1,base-y,c)
     if((y1>y0)===(x<sun))box(x,y,1,Math.min(base-y,Math.floor(1+rnd()*3)),light)
    }
   }
  }
  ridge([[0,62],[20,44],[29,57],[46,52],[63,65],[78,47],[81,54],[86,51],[107,68],[123,57],[130,61],[135,52],[142,64],[146,59],[162,72],[173,62],[180,67],[195,61],[204,72],[214,68],[222,72],[244,55],[246,64],[252,60],[267,68],[277,46],[294,59],[308,47],[320,58]],80,'b45170','fa896b')
  function crag(x,y,r,base,flip=false){
   const p=(coords,c)=>poly(coords.map(([u,v])=>[x+(flip?-1:1)*Math.round(r*u),y+Math.round((base-y)*v)]),c)
   p([[-1,1],[-.72,.68],[-.54,.59],[-.42,.31],[-.27,.33],[0,0],[.1,.25],[.18,.21],[.35,.57],[.54,.64],[.63,.82],[1,1]],'452348')
   p([[0,0],[.1,.25],[.18,.21],[.35,.57],[.54,.64],[.63,.82],[1,1],[.28,.86],[.07,.51],[-.13,.61]],'a74759')
   p([[0,0],[.09,.28],[-.12,.43]],'f57953')
   p([[.17,.22],[.34,.57],[.53,.64],[.63,.82],[.38,.68],[.22,.63]],'e2614b')
   p([[-.42,.31],[-.27,.33],[-.51,.72]],'8e3b56')
   p([[-.7,.7],[-.43,.62],[-.19,.38],[-.54,1],[-1,1]],'612949')
   p([[-.22,.76],[0,.48],[-.08,.8],[.17,.72],[.36,1],[-.48,1]],'381c41')
  }
  for(const [x,y,r] of [[9,48,28],[36,34,24],[58,55,20],[94,46,29],[113,58,16],[155,60,20],[184,66,16],[239,65,17],[261,49,20],[292,37,26],[316,55,26]])crag(x,y,r,80,x>sun)
  ridge([[0,59],[8,65],[16,62],[30,72],[40,66],[51,73],[61,69],[85,77],[100,72],[110,77],[117,72],[145,78],[172,76],[205,79],[219,77],[234,78],[256,70],[262,72],[271,65],[281,71],[298,61],[304,66],[320,52]],80,'281a37','70304a')
  function drawGround(){
    ramp(80,240,['ffaa60','e77148','be5040','a63c39','813142','602439','411d37'],5)
  }
  return {pen,dot,box,rnd,poly,drawGround}
}
