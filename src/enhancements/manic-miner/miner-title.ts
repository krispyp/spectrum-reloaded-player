// Only the countryside and lettering are static. The emulator supplies
// the piano, the coloured strip and the complete scrolling message.
let plate:ImageData|undefined
export function titlePicture(){return plate}
export async function prepareTitle(){
  if(plate)return
  const image=new Image()
  image.src=new URL('./miner-title.png',import.meta.url).href
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=320
  canvas.height=240
  const c=canvas.getContext('2d')!
  c.imageSmoothingEnabled=false
  c.drawImage(image,0,0,320,240)
  plate=c.getImageData(0,0,320,240)
}

export function drawMinerTitle(out:CanvasRenderingContext2D,frame:ImageData,tick:number){
  if(!plate)return false
  const source=frame.data
  out.putImageData(plate,0,0)
  const rect=(x:number,y:number,w:number,h:number,colour:string)=>{
    out.fillStyle=colour
    out.fillRect(x,y,w,h)
  }
  const time=tick/50
  out.save()
  out.setTransform(1,0,0,1,0,0)
  // Small, independent glints in the reflection and cottage panes.
  for(let i=0;i<8;i++){
    out.globalAlpha=.32+.28*Math.sin(time*2.7+i*4)
    rect(87+(i*7)%14+Math.round(2*Math.sin(time+i)),80+i*2,3+i%4,1,'#fff9b6')
  }
  out.globalAlpha=.15+.1*Math.sin(time*2)+.04*Math.sin(time*5)
  for(const x of [222,230])for(const y of [50,58])rect(x,y,6,6,'#fff8b4')
  for(const [x,y] of [[94,13],[142,7],[192,10],[274,5],[311,18]]){
    out.globalAlpha=Math.max(0,Math.sin(time*1.6+x))**6*.7
    rect(x-1,y,3,1,'#fff7d8')
    rect(x,y-1,1,3,'#fff7d8')
  }
  // A few pale wisps follow the chimney plume and disperse to the left.
  for(let i=0;i<5;i++){
    const u=(time*.18+i/5)%1
    const x=Math.round(240-43*u)
    const y=Math.round(28-11*u+1.5*Math.sin(12*u+time))
    const w=2+Math.floor(u*5)
    out.globalAlpha=.31*Math.sin(Math.PI*u)
    rect(x,y,w,2,'#ffdfac')
    rect(x+1,y-1,w-1,1,'#fff1c9')
  }
  // Limit the travelling highlight to the warm faces of the logo.
  const sweep=Math.floor(tick%440)*2-32
  if(sweep<323){
    out.fillStyle='#fffad0'
    for(let y=109;y<133;y++)for(let d=0;d<6;d++){
      const x=sweep+d-((y-109)>>1)
      if(x<0 || x>=320)continue
      const p=(320*y+x)*4
      if(plate.data[p]<220 || plate.data[p+1]<125)continue
      out.globalAlpha=(6-d)*.06
      out.fillRect(x,y,1,1)
    }
  }
  out.globalAlpha=1
  rect(0,177,320,27,'#25132d')
  for(let k=0;k<32;k++){
    const i=(144*320+32+k*8)*4
    const red=source[i]===255 && source[i+1]===64
    const blue=source[i]===80 && source[i+1]===192
    const x=k*10+1
    rect(x,178,9,23,red?'#bf3959':blue?'#238dac':'#b37971')
    rect(x,178,9,red||blue?22:21,red?'#ff645c':blue?'#19deec':'#ffebba')
    rect(x,178,9,2,red?'#ed4853':blue?'#14bbd3':'#eec690')
    rect(x,198,9,1,red?'#ffa686':blue?'#9effff':'#fff6d8')
  }
  for(let k=1;k<32;k++){
    if(source[4*(136*320+32+8*k)]!==0)continue
    rect(k*10-3,177,6,13,'#140d25')
    rect(k*10-2,178,4,10,'#291638')
    rect(k*10-2,187,4,1,'#552645')
  }
  // Scale all 256 columns, including partial changes during a redraw.
  for(let x=0;x<312;x++){
    const i=4*(164*320+32+Math.floor(x*256/312))
    rect(4+x,208,1,5,source[i]>source[i+1]?'#ff685f':'#85ecae')
  }
  rect(0,214,320,26,'#100e29')
  for(let y=0;y<8;y++)for(let x=0;x<256;x++){
    const i=4*((176+y)*320+32+x)
    if(!source[i]&&!source[i+1]&&!source[i+2])continue
    rect(32+x,223+y,1,1,y<3?'#fff1c5':'#ffca67')
  }
  out.restore()
  return true
}
