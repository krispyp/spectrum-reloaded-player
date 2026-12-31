// A low-contrast star cloud and the limb of the planet sit behind
// the original star field. Cache the plate at native resolution.
export function orbit(){
  let seed=7081
  function random(){
    seed=seed*16807%2147483647
    return seed/2147483647
  }
  const sky=new Uint32Array(320*240)
  for(let y=0;y<240;y++)for(let x=0;x<320;x++){
    const d=Math.abs(y-174+x*.38+6*Math.sin(x/45)+2*Math.sin((x+y)/11))
    sky[y*320+x]=d<13?0xff361827:d<29?0xff331724:d<48?0xff2c1220:d<68?0xff291119:0xff210c0b
  }
  for(let i=0;i<1500;i++){
    const x=Math.floor(random()*320),y=Math.floor(174-x*.38+(random()+random()-1)*70)
    sky.fill(i%3?0xff411d30:0xff2a101d,y*320+x,y*320+x+1+Math.floor(random()*5))
  }
  for(let i=0;i<350;i++)sky[Math.floor(random()*sky.length)]=i%6?0xff57364b:0xff996957
  for(let y=0;y<240;y++)for(let x=0;x<320;x++){
    const d=Math.hypot(x+24,y+96)-170
    if(d<0)sky[y*320+x]=d> -2?0xffa7d5fa:d> -5?0xff776efa:d> -9?0xff6841b2:
      d> -15?0xff623667:d> -22?0xff572a42:0xff40152c
    else if(d<5)sky[y*320+x]=0xff482139
  }
  return sky
}

// Subsequent rounds change the tape's two ground colours. Use a distinct
// tint for each planet without changing the projection or its timing.
export function planet(out:Uint32Array,round:number){
  if(!round)return
  const [r,g,b]=[[0,0,0],[.65,.94,1.55],[.85,.68,1.65],[1.1,.83,.6],
    [.62,1.15,1.13],[1,.73,1.35],[.73,1.05,1.6]][round]
  const pixels=new Uint8ClampedArray(out.buffer)
  for(let k=27*320*4;k<pixels.length;k+=4){
    pixels[k]*=r
    pixels[k+1]*=g
    pixels[k+2]*=b
  }
}
