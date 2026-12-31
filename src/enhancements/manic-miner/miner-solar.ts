// The beam changes paper to bright yellow and ink to white. Recover
// the miner's usual silver on a private copy for the shared pose reader.
export function solarBeam(){
  const miner=new ImageData(320,240)
  const cells=new Uint8Array(512)
  function read(frame:ImageData){
    const src=frame.data,dst=miner.data
    dst.set(src)
    cells.fill(0)
    for(let y=24;y<152;y++)for(let x=32;x<288;x+=8){
      const start=4*(320*y+x)
      let i=start
      while(i<start+32 && src[i]===255 &&
        ((src[i+1]===232 && src[i+2]===80) || (src[i+1]===255 && src[i+2]===255)))i+=4
      if(i!==start+32)continue
      cells[((y-24)>>3)*32+((x-32)>>3)]=1
      for(i=start;i<start+32;i+=4)if(src[i+1]===255)dst[i]=dst[i+1]=dst[i+2]=192
    }
    return miner
  }
  function paint(src:Uint8ClampedArray,dst:Uint8ClampedArray,bg:Uint8ClampedArray,tick:number){
    for(let n=0;n<512;n++){
      if(!cells[n])continue
      const x=32+8*(n%32),y=24+8*(n>>5)
      const left=cells[n-1],right=cells[n+1],up=cells[n-32],down=cells[n+32]
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const i=4*((y+v)*320+x+u)
        if(src[i]!==255 || src[i+1]!==232 || src[i+2]!==80)continue
        // A corner connects only the two arms present on this frame.
        const dx=Math.abs(u-3.5),dy=Math.abs(v-3.5)
        const across=left && u<4 || right && u>=4
        const along=up && v<4 || down && v>=4
        const distance=left || right ? up || down ?
          Math.min(across?dy:4,along?dx:4) : dy : dx
        const pulse=Math.sin((x+u-y-v+tick)*.23)
        const strength=distance<1?1:distance<2?.85:distance<3?.58:.33
        dst[i]=bg[i]*(1-strength)+255*strength
        dst[i+1]=bg[i+1]*(1-strength)+(distance<1?255:174+14*pulse)*strength
        dst[i+2]=bg[i+2]*(1-strength)+(distance<1?242+13*pulse:37)*strength
      }
    }
  }
  return {read,paint}
}
