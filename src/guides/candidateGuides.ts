import type {GameGuide} from "./guides"

export const guideBuckRogersPlanetOfZoom: GameGuide = {
  title: "Buck Rogers: Planet of Zoom", machine: 128,
  enhancementNotes: [
    "I redrew the flight instruments, terrain and ships. Watch the shadow beneath your fighter as the electric gates rush past. Listen for the engine and laser fire.",
    "My arrangements come from Gustav Holst’s The Planets. Jupiter opens the game, Mars accompanies the surface runs and Uranus takes over in orbit. The music falls silent when the flagship arrives.",
  ],
  fingerprints: ["027bc292551e26b398260d75020386041d886e46ced7f5204b9752a605be0caf"],
  description: "Pilot your fighter between the pylons on Planet Zoom. Clear each stage before time runs out, then take the fight into space and destroy the enemy flagship.",
  manual: {
    heading: "Scoring",
    goal: "Fly between each pair of pylons for 500 points on the opening run. Shoot down enemy craft for more points.",
    start: "Press Enter for the menu. Leave Keyboard selected even if you use a controller. Press Space to start.",
  },
  controls: [["Q","Left"], ["P","Right"], ["1","Up"], ["A","Down"], ["Space","Fire"]],
  gamepad: {"left":"Q","right":"P","up":"1","down":"A","b0":"Space"},
  tip: "Use your shadow to line up with the gap between the pylons.",
}
