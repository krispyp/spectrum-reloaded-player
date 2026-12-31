import {canPrepare,marineKey,marineTile,motionVariants,type MarinePose} from './scuba-marine-art'

self.onmessage=({data}:MessageEvent<MarinePose[]>)=>{
  // Prepare ordinary swimming first. Contact-specific jaws are rare
  // and stay on demand, as do all non-standard presentation scales.
  for(const pose of data.filter(canPrepare))for(const breath of motionVariants(pose)){
    const tile=marineTile(pose,3,breath,0)
    if(!(tile instanceof OffscreenCanvas))break
    const bitmap=tile.transferToImageBitmap()
    self.postMessage({key:marineKey(pose,breath,0),bitmap},{transfer:[bitmap]})
  }
  self.postMessage(null)
}
