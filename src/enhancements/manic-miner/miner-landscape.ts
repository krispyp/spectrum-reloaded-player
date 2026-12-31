// Original title panorama, drawn once at each view's native resolution.
export function landscape(scale:number) {
  const canvas=document.createElement("canvas")
  canvas.width=256*scale
  canvas.height=68*scale
  const c=canvas.getContext("2d")!
  c.scale(scale,scale)
  const rect=(x:number,y:number,w:number,h:number,fill:string)=>{
    c.fillStyle=fill
    c.fillRect(x,y,w,h)
  }
  const oval=(x:number,y:number,w:number,h:number,fill:string)=>{
    c.fillStyle=fill
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  const shape=(fill:string,d:string)=>{
    c.fillStyle=fill
    c.fill(new Path2D(d))
  }
  const sky=c.createLinearGradient(0,0,0,48)
  sky.addColorStop(0,"#36afc0");sky.addColorStop(.65,"#78dbcd");sky.addColorStop(1,"#ffdfa2")
  c.fillStyle=sky;c.fillRect(0,0,256,68)
  // The five rays, low sun and reflection share an axis.
  for(let i=-2;i<=2;i++){
    c.save();c.translate(72,48);c.rotate(i*.65)
    const g=c.createLinearGradient(0,-13,0,-34)
    g.addColorStop(0,"#fff693");g.addColorStop(1,"#ffd33f")
    c.fillStyle=g;c.fill(new Path2D("M-2.5 -14L-7 -31Q0 -33 7 -31L2.5 -14Z"))
    c.restore()
  }
  oval(72,48,12,12,"#ffdf45");oval(72,48,10,10,"#fff79a")
  rect(0,48,256,20,"#205eaa")
  for(let i=0;i<44;i++)rect(43+i*13%52,48.4+i*7%16,2+i%6,.55,"#53bfe2")
  for(let i=0;i<13;i++)rect(67+(i*7%4),48+i*1.1,10-i*.5,.9,"#ffec82")
  for(const [x,y,r] of [[104,14,5],[111,16,5],[116,20,3],[122,21,2],[129,22,1.5]]){
    oval(x,y,r,r*.85,"#f5fbec");oval(x,y+1,r*.87,r*.57,"#bcdfdf")
  }
  shape("#307543","M0 49Q27 33 53 50L72 65Q91 49 113 53L102 42Q121 32 139 32H256V68H0Z")
  shape("#84c942","M0 48Q25 35 48 46L68 61Q28 45 0 54ZM85 55L114 53L103 41Q122 32 141 32H256V39Q162 34 115 46L120 55Z")
  // Gnarled tree and low canopy on the left bank.
  shape("#613934","M21 50L25 45L25 24L11 13L26 20L29 7L32 20L45 12L32 25L31 44L36 50L29 48L26 50Z")
  shape("#ed9d3e","M26 48L28 27L24 20L29 23L40 16L30 26L29 44L31 48Z")
  for(const [x,y,r] of [[13,4,10],[42,2,11],[10,15,8],[20,16,9],[34,12,10],[21,4,13],[43,9,8],[30,1,12]]){
    oval(x,y,r,r,"#166549");oval(x,y-2,r*.96,r*.85,"#319444")
    oval(x+1,y-4,r*.8,r*.55,"#6dc138")
    for(let i=0;i<7;i++)oval(x+i*7%11-5,y+i*3%7-4,1.5,.78,"#a4d84488")
  }
  // Tulips, gabled house, four panes and the short white fence.
  for(let i=0;i<10;i++){
    const x=137+i*4
    rect(x,20,1,12,"#268444")
    oval(x+1,27,1.4,.8,"#51ae30")
    c.save();c.translate(x+.5,19+i%2)
    shape(["#ffdc41","#ff8d45","#ec479f","#bd60df"][i%4],"M-1.8 -2L-.7 -1L0 -2.5L.8 -1L1.8 -2Q2 2 0 2Q-2 2 -1.8 -2")
    c.restore()
  }
  rect(176,7,32,25,"#fff1ce");rect(176,8,32,2,"#d59553")
  shape("#a94c31","M173 8L187 -5H198L211 8Z")
  shape("#ffb633","M175 7L188 -5H197L209 7Z")
  for(let x=178;x<208;x+=6)shape("#dc632f","M"+x+" 7l4 -5 1 1 -4 4Z")
  rect(183,7,18,18,"#734538");rect(184,8,16,16,"#1d3550")
  for(const x of [185,192.5])for(const y of [9,16.5]){
    rect(x,y,6.4,6.4,"#8ce1eb")
    c.save();c.translate(x,y);shape("#e4ffff","M0 0H5L0 5Z");c.restore()
  }
  rect(182,24,20,1.4,"#bc7341")
  for(const x of [208,212,216,220,224,228,232]){
    rect(x,18,2.6,14,"#fff7df")
    c.save();c.translate(x,18);shape("#fff7df","M0 0L1.3 -2L2.6 0Z");c.restore()
  }
  rect(208,20,25,1,"#f8ffff");rect(208,27,25,1,"#fff7dd")
  // Front-facing red tourer with exposed tyres, brass lamps and grille.
  oval(243,32,13,1.5,"#255739")
  for(const x of [232,251])rect(x,24,4,8,"#151b31")
  shape("#9f2722","M231 27V21L236 19L237 8H251L252 19L256 21V27Z")
  shape("#5cb4ca","M237 19L238 9H250L251 19Z")
  shape("#b4ebeb","M238 10H245L238 17Z")
  rect(243,10,1,9,"#574150")
  oval(240,18,2,2,"#382c31");oval(240,18,1.3,1.3,"#91dada")
  shape("#f14b27","M230 25Q229 19 236 19H251Q257 19 257 25H252L249 29H238L235 25Z")
  rect(239,22,9,7,"#652932")
  for(let x=240;x<248;x+=1.5)rect(x,23,.6,5,"#f5b155")
  for(const x of [234.5,252.5]){
    oval(x,22.8,2.5,2.5,"#8d3022");oval(x,22.8,2,2,"#ffcd54");oval(x,22.5,1.3,1.3,"#fff8ce")
  }
  rect(233,28.5,21,1,"#ffebbc")
  // Dark cutaway below the house, with a timber lintel and supports.
  rect(152,39,16,26,"#153337");rect(176,39,72,26,"#11212e")
  for(const x of [152,166,176,209,246]){
    rect(x,39,2,26,"#784532");rect(x,39,.6,26,"#ee9d4b")
    c.save();c.translate(x,40)
    shape("#ab643d",x===166||x===246?"M0 0H-7L0 8Z":"M1 0H8L1 8Z")
    c.restore()
  }
  rect(152,39,16,2,"#b87842");rect(176,39,72,2,"#b87842")
  for(let i=0;i<350;i++){
    const x=i*71%256
    if(x>=152 && x<248 && (x<168 || x>=176))continue
    const y=56+i*19%9
    rect(x,y,1,65-y,"#79bb32")
    if(i%3===0)oval(x,y,.85,.85,["#ffbf22","#fff0b0","#ff7544"][i%7%3])
  }
  rect(0,64,256,4,"#a8462b");rect(0,64,256,1,"#ffb638")
  for(let i=0;i<256;i+=4)rect(i,65,1,2,"#ed8033")
  return canvas
}
