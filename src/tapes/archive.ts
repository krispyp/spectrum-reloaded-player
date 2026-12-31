import {BlobReader, ZipReader} from "@zip.js/zip.js/lib/zip-core-native.js"

// Keep extracted data in memory. Never unpack unrelated files or write paths to disk.
export async function readArchive(file:File) {
  if(file.size>10_000_000)throw Error("Choose a ZIP up to 10 MB, or extract the tape first.")
  const reader=new ZipReader(new BlobReader(file),{useWebWorkers:false,checkSignature:true})
  const tapes:File[]=[]
  let count=0, total=0
  try {
    for await (const entry of reader.getEntriesGenerator()){
      if(++count>256)throw Error()
      if(entry.directory || !/\.(tap|tzx)$/i.test(entry.filename) || /(^|[\\/])(__MACOSX[\\/]|\._)/.test(entry.filename))continue
      total+=entry.uncompressedSize
      if(entry.encrypted || entry.uncompressedSize>2_000_000 || total>8_000_000 || tapes.length>=16)throw Error()
      const data=new Uint8Array(entry.uncompressedSize)
      let offset=0
      await entry.getData(new WritableStream<Uint8Array>({
        write(chunk){
          data.set(chunk,offset)
          offset+=chunk.length
        }
      }))
      if(offset!==data.length)throw Error()
      tapes.push(new File([data],entry.filename.split(/[\\/]/).pop()!))
    }
  } catch {
    throw Error("Couldn’t read this ZIP. Extract it and choose a .tap or .tzx file up to 2 MB.")
  } finally {
    await reader.close()
  }
  if(!tapes.length)throw Error("This ZIP contains no .tap or .tzx files.")
  return tapes
}
