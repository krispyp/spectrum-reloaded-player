import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {scoreText} from '../../src/enhancements/manic-miner/miner-score.ts'

test('read every ROM digit including leading zeros and reject partial fields',()=>{
  const rom=readFileSync(new URL('../../public/jsspeccy/roms/128-1.rom',import.meta.url))
  const pixels=new Uint8ClampedArray(320*240*4)
  for(const [x,text] of [[120,'012345'],[240,'006789']]){
    for(let i=0;i<6;i++)for(let y=0;y<8;y++){
      const row=rom[0x3d80+8*Number(text[i])+y]
      for(let bit=0;bit<8;bit++)if(row & (128>>bit))
        pixels.set([255,232,80],4*((176+y)*320+x+8*i+bit))
    }
    assert.equal(scoreText(pixels,x),text)
    pixels.set([255,232,80],4*(176*320+x))
    assert.equal(scoreText(pixels,x),undefined)
  }
})
