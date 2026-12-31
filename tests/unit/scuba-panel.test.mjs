import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {readPanel} from '../../src/enhancements/scuba-dive/scuba-panel.ts'

const path='public/jsspeccy/roms/48.rom'
test('Scuba panel reads every ROM digit and rejects incomplete submissions',{skip:!existsSync(path)},()=>{
  const rom=readFileSync(path)
  const data=new Uint8ClampedArray(320*240*4)
  const frame={data,width:320,height:240}
  const pixel=(x,y,rgb)=>data.set([rgb>>16,(rgb>>8)&255,rgb&255,255],4*(320*y+x))
  for(let y=24;y<216;y++)for(let x=224;x<288;x++)pixel(x,y,0xe0c010)
  const write=(x,y,word)=>{
    for(const [i,ch] of [...word].entries())for(let j=0;j<8;j++)for(let k=0;k<8;k++){
      const row=rom[0x3c00+ch.charCodeAt(0)*8+j]
      pixel(x+i*8+k,y+j,row&(128>>k)?0:0xe0c010)
    }
  }
  write(232,40,'987654')
  write(232,56,'001234')
  write(240,72,'5678')
  assert.equal(readPanel(frame),undefined)
  pixel(236,82+8*14,0xc04010)
  pixel(252,82+8*9,0x50c0b0)
  pixel(264,112,0x3040ff)
  pixel(264,200,0x3040ff)
  assert.deepEqual(readPanel(frame),{high:'987654',score:'001234',held:'5678',air:14,
    warning:true,depth:9,skill:3,lives:4})
  pixel(236,82,0x40b010)
  assert.equal(readPanel(frame),undefined)
  pixel(236,82,0xc0c0c0)
  pixel(232,56,0)
  assert.equal(readPanel(frame),undefined)
})
