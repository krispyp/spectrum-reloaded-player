// One finite set per release, view and scale. Only immutable art crosses
// the worker boundary. Frame timing and sprite selection stay synchronous.
export function spriteBank(){
  const tiles=new Map<string,CanvasImageSource>()
  let worker:Worker|undefined,started=false,disposed=false
  function stop(){
    worker?.terminate()
    worker=undefined
  }
  return {
    prepare(create:()=>Worker,request:unknown){
      if(started||disposed||typeof OffscreenCanvas==='undefined')return
      started=true
      try{
        worker=create()
        worker.onmessage=({data}:MessageEvent<{key:string,bitmap:ImageBitmap}|null>)=>{
          if(!data){stop();return}
          if(disposed||tiles.has(data.key))data.bitmap.close()
          else tiles.set(data.key,data.bitmap)
        }
        worker.onerror=worker.onmessageerror=stop
        worker.postMessage(request)
      }catch{stop()}
    },
    get(key:string,paint:()=>CanvasImageSource){
      let tile=tiles.get(key)
      if(!tile){
        tile=paint()
        tiles.set(key,tile)
      }
      return tile
    },
    dispose(){
      disposed=true
      stop()
      for(const tile of tiles.values())if('close' in tile)tile.close()
      tiles.clear()
    }
  }
}
