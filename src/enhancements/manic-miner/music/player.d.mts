import type {Layer} from '../../presentation'
export const musicAddresses:readonly number[]
export function minerMusic(tape:Uint8Array):{
  mixAudio:NonNullable<Layer['mixAudio']>
  select(enabled:boolean):void
  reset():void
}
