// Room IDs in reading order. The hall occupies a full sheet.
export const sheets=[['hall',[6]],['town',[5,11,12,54]],['country',[62,92,89,88]],['rooms',[74,71,61,95]]]

export function cropSheet(page,file,ids,size=128){
  return page.evaluate(async({src,ids,size})=>{
    const image=new Image()
    image.src=src
    await image.decode()
    const w=image.width/(ids.length===1?1:2)
    const inset=ids.length===1?0:3
    return ids.map((id,i)=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const c=canvas.getContext('2d')
      c.imageSmoothingQuality='high'
      c.drawImage(image,i%2*w+inset,Math.floor(i/2)*w+inset,w-inset*2,w-inset*2,0,0,size,size)
      return [id,canvas.toDataURL(size===128?'image/png':'image/webp',0.92)]
    })
  },{src:'data:image/png;base64,'+file.toString('base64'),ids,size})
}
