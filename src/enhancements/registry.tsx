import { sherlockPresentation } from "./sherlock"
import { minerPresentation } from "./manic-miner"
import type { ComponentType } from "react"
import type { TapeProps } from "../tapes/identifyTape"
import { manicMiner, scubaDive, sherlock, type GameGuide } from "../guides/guides"
import { Player } from "../controls/Player"
import { guideBuckRogersPlanetOfZoom } from "../guides/candidateGuides"
import { flight } from "./buck-rogers"
import { EnhancementPlayer } from "./EnhancementPlayer"
import { scubaPresentation } from "./scuba-dive"
import type { Presentation } from "./presentation"
import type {GameProfile} from "../controls/preferences"
import { validatePackage, type Enhancement } from "./package"

export const gamePlayers = new Map<string, ComponentType<TapeProps>>()
export const gameTitles = new Map<string,string>()
export const gameProfiles = new Map<string,GameProfile>()

export function PlayTape(props: TapeProps) {
  const TapePlayer = (props.identity && gamePlayers.get(props.identity)) || Player
  return <TapePlayer {...props}/>
}

export function registerGuide(guide: GameGuide, play: ComponentType<TapeProps> =
  props => <Player {...props} guide={guide}/>) {
  const hashes = new Set(guide.fingerprints)
  if (hashes.size !== guide.fingerprints.length ||
      [...hashes].some(hash => !/^[a-f0-9]{64}$/.test(hash) || gamePlayers.has(hash)))
    throw Error("Invalid or duplicate TAP fingerprint for " + guide.title)
  for (const hash of hashes) {
    gamePlayers.set(hash, play)
    gameTitles.set(hash,guide.title)
  }
}

export function register<State>(game: Enhancement<State>) {
  validatePackage(game)
  registerGuide(game, props => <EnhancementPlayer game={game} {...props}/>)
}

present(guideBuckRogersPlanetOfZoom,flight)

function present(guide:GameGuide, presentation:Presentation){
  const profile={machine:guide.machine,extended:presentation.border==="extended",
    audio:presentation.audio,guide}
  registerGuide(guide,props=><Player {...props} guide={guide} presentation={presentation} profile={profile}/>)
  for(const hash of guide.fingerprints)gameProfiles.set(hash,profile)
}

present(scubaDive, scubaPresentation)
present(manicMiner, minerPresentation)
present(sherlock, sherlockPresentation)
