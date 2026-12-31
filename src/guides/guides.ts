import {sherlockHelp} from "../enhancements/sherlock/help"
import {minerRooms} from "../enhancements/manic-miner/miner-rooms"
import type {Practice} from "../controls/Practice"

export interface PlayGuide {
  livePanelLabel?: string
  topics: {
    title: string
    entries: [string, string][]
    controls?: boolean
  }[]
}

export interface GameGuide {
  help?: PlayGuide
  gamepad: Record<string,string> | false
  practice?: Practice
  title: string
  machine: 48 | 128
  tapeAutoLoadMode?: "usr0"
  fingerprints: readonly string[]
  description: string
  manual?: {goal: string; heading: string; start?: string}
  enhancementNotes?: readonly string[]
  controls: readonly [string, string, Record<string,string>?][]
  tip?: string
}

export const scubaDive: GameGuide = {
  practice: {
    release:"scuba-dive-durell",
    options:[
      {key:"air",label:"Freeze oxygen",description:"Keeps your oxygen at its current level while you swim."},
      {key:"protection",label:"Contact protection",description:"Survive fish contact and some missed boarding attempts. You can still run out of oxygen."},
      {key:"cargo",label:"Keep treasure on rock contact",description:"Keep the treasure you carry when you bump into rocks."},
    ],
  },
  title: "Scuba Dive",
  enhancementNotes: [
    "I moved the dive to Moonlight Bay after dark. Watch the lighthouse sweep the shore. Below the surface, the diver’s lamp picks out the reef and the creatures swimming past.",
    "The menu plays the opening of Erik Satie’s Gymnopédie No. 1. Swim into the next screen after diving and you’ll hear my arrangement of Claude Debussy’s The Sunken Cathedral fade in.",
    "Listen for waves and crickets on deck, then the diver’s breathing and distinct sounds for pearls and chests.",
  ],
  gamepad: {left:"Z",right:"X",b0:"Space",b1:"Ctrl",b2:"1",b3:"2",b4:"3",b5:"4"},
  machine: 48,
  fingerprints: ["b0751313fe9d1bfba4c662ed3befe2a3f396375afd14c211648c5266effa402e"],
  description: "Dive for pearls in the open clams. Slip past the octopus to search the caves for treasure chests. Keep an eye on your oxygen and allow time to find the moving boat.",
  manual: {
    heading: "Scoring",
    goal: "Board the boat to bank your treasure and refill your air. A pearl marked 0020 earns 20 points. Brush against a rock and you can lose the lot.",
    start: "Hold 1 until the boat appears, then hold Space to dive.",
  },
  controls: [
    ["1–4", "Choose skill and start",{"1":"Start skill 1","2":"Start skill 2","3":"Start skill 3","4":"Start skill 4"}],
    ["Z / X", "Turn anticlockwise / clockwise",{Z:"Turn anticlockwise",X:"Turn clockwise"}],
    ["Space", "Dive and accelerate"], ["Ctrl", "Slow down"], ["K", "Redefine keys at the title"],
  ],
  tip: "Let the first fish swim past before you dive.",
}

export const manicMiner: GameGuide = {
  practice: {
    release:"manic-miner-bug-byte",
    options:[
      {key:"lives",label:"Infinite lives",description:"Restart the cavern after a death without using a spare life."},
      {key:"air",label:"Infinite air",description:"Keeps the air gauge in its current segment. Extra air can increase your exit bonus."},
      {key:"room",label:"Starting cavern",choices:minerRooms,description:"Your next game starts here. Hold Enter at the title to begin. Restart at title ends your current game."},
    ],
    restartLabel:"Restart at title",
  },
  title: "Manic Miner",
  enhancementNotes: [
    "I redrew all 20 caverns. Watch the guardians turn and the fragile floors crumble under Willy’s boots. The Spectrum still decides exactly when a tile gives way.",
    "The title plays Johann Strauss II’s The Blue Danube on a tracker piano. In the caverns, plucked strings, woodwinds and electronic bass take up Edvard Grieg’s In the Hall of the Mountain King.",
    "I use the pitch and timing of the original beeps to play each effect in stereo, with a short echo.",
  ],
  gamepad: {left:"O",right:"P",b0:"Space",b1:"Enter"},
  machine: 128,
  fingerprints: ["0229ca09bb87c58024d68b05a6a5ecd8ac93fb4932d937883722467f86277f4e"],
  description: "Help Miner Willy escape through 20 caverns. Dodge the guardians, collect every key and reach the flashing portal before your air runs out.",
  manual: {
    heading: "Scoring",
    goal: "Each key earns 100 points. The air left when you leave a cavern turns into bonus points.",
    start: "Hold Enter on the title screen until play starts.",
  },
  controls: [["Enter", "Start"], ["O", "Move left"], ["P", "Move right"], ["Space", "Jump"], ["H", "Toggle gameplay music"]],
  tip: "Hold a direction as you jump to clear gaps. Long falls cost a life.",
}

export const sherlock: GameGuide = {
  help: sherlockHelp,
  title: "Sherlock",
  enhancementNotes: [
    "I redrew 13 illustrations. When the Spectrum shows a scene, the new picture appears above the original text. The game’s sound is unchanged.",
    "The Casebook follows Holmes from room to room. Select a person or object to see possible commands. You decide what to type.",
  ],
  gamepad: false,
  machine: 128,
  fingerprints: ["c51b909bde070de40ab9ad205b047fe6ccb737e07756d48dcb4ba7fec477c499"],
  description: "You are Sherlock Holmes. At Baker Street, Watson is reading the morning paper. Ask him for the news, examine the evidence and follow your leads across London and beyond.",
  manual: {
    heading: "Solving the case",
    goal: "Work out who is responsible and be there to stop them. People move and trains leave while you think. A missed appointment can change the outcome.",
  },
  controls: [
    ["Enter", "Begin with pictures or send a command"],
    ["Space", "Continue at a flashing divider"],
    ["Backspace", "Delete a letter"],
    ["N / S", "North / South"],
    ["E / W", "East / West"],
    ["U / D", "Up / Down"],
    ["L", "Look around (LOOK)"],
    ["I", "Inventory"],
  ],
}
