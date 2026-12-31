// Hash the eight displayed rows against the 128K ROM digit signatures.
// Do not infer a value from a previous frame during a partial copy.
const digits=[3785533332,978054010,3603837186,3611344394,3531368902,
  2103221246,3659427068,217520696,3657580026,3662940484]

export function scoreText(src:Uint8ClampedArray,x:number){
  let text=""
  for(let col=x;col<x+48;col+=8){
    let hash=0
    for(let y=176;y<184;y++){
      let row=0
      for(let i=col;i<col+8;i++){
        const p=4*(320*y+i)
        const rgb=src[p]*65536+src[p+1]*256+src[p+2]
        if(rgb!==0 && rgb!==0xe0c010 && rgb!==0xffe850)return
        row=row*2+Number(rgb!==0)
      }
      hash=(31*hash+row)>>>0
    }
    const digit=digits.indexOf(hash)
    if(digit<0)return
    text+=digit
  }
  return text
}
