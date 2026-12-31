// Fingerprint fixed artwork on the submitted frame. Select regions away
// from animated ink. A match describes pixels, never simulation state.
export function regionHash(frame: ImageData,x:number,y:number,w:number,h:number,redOnly=false) {
  let hash=0
  for(let row=y;row<y+h;row++) {
    let i=(row*frame.width+x)*4
    for(let col=0;col<w;col++,i+=4) {
      hash=(hash*31+frame.data[i])>>>0
      if(!redOnly) {
        hash=(hash*31+frame.data[i+1])>>>0
        hash=(hash*31+frame.data[i+2])>>>0
      }
    }
  }
  return hash
}
