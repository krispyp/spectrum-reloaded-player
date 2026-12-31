import type {PlayGuide} from "../../guides/guides"

export const sherlockHelp: PlayGuide = {
  livePanelLabel: "Casebook",
  topics: [
    {title:"Getting started", entries:[
      ["", "You’re at home in Baker Street. Watson is reading the paper. The game describes the room and you decide what Holmes does next."],
      ["", "When you see >, type a short instruction and press Enter. Try EXAMINE LAMP. Read the reply before typing again. If a patterned line flashes, press Space to read on."],
      ["", "You can talk to people, pick things up and explore. To leave a room, open a door and then move in the direction given in the description."],
      ["", "People come and go while you think. Use Pause when you need a break, or save your place under Tools."],
    ]},
    {title:"Keys", controls:true, entries:[["","At the opening screen, N starts a text-only game. During play it means north."]]},
    {title:"Commands & items", entries:[
      ["", "Start with an action, then name the thing you mean. If Holmes asks which one, add a detail from the description."],
      ["EXAMINE LAMP", "Inspect something nearby. Try CLOSELY EXAMINE for a closer look."],
      ["TAKE LAMP", "Pick up the lamp. Use I or INVENTORY to check that you have it."],
      ["DROP LAMP", "Leave it here. You can come back for it later."],
      ["Carrying limits", "If LOOK shows an item but TAKE fails, check I. Holmes can only carry so much weight. Drop something or wear a garment to free up space."],
      ["PUT LAMP ON CHAIR", "Name both the item and where to put it."],
      ["GIVE LAMP TO WATSON", "Offer a carried item to someone in the room."],
      ["READ NOTE", "Read a document you’ve found."],
      ["WAIT", "Let time pass. Check the clock and watch what other people do."],
      ["", "Other verbs from the manual include CARRY, CLOSE, COUNT, ENTER, FOLLOW, GET, LOCK, PAY, SIT and WEAR. What works depends on the situation."],
    ]},
    {title:"Talking to people", entries:[
      ['SAY TO WATSON "HELLO"', "Name the person and put your words in quotes. Make sure they’re still here."],
      ['"TELL ME ABOUT THE PISTOL"', "Keep talking to the same person with just the quoted words. Substitute a subject they might know about."],
      ['SAY TO WATSON "READ NOTE"', "Give someone a task. They may need the object first and can decide whether to help."],
      ['SAY TO WATSON "FOLLOW ME"', "Ask Watson to come with you. Watch for him entering the next room."],
      ["FOLLOW WATSON", "Try to go where Watson goes. Saying hello alone doesn’t mean he’ll come with you."],
    ]},
    {title:"Doors & directions", entries:[
      ["L", "Short for LOOK. Read the exits before choosing a direction."],
      ["OPEN PLAIN DOOR", "Use the description to distinguish two doors. Opening a door leaves you in the same room."],
      ["LOOK THROUGH DOOR", "See what’s beyond an open doorway before going through."],
      ["N   S   E   W", "North, south, east or west. Submit one direction at a time."],
      ["NE   NW   SE   SW", "For a diagonal exit, combine the two letters. NE means northeast."],
      ["U   D", "Go up or down stairs."],
    ]},
    {title:"Cabs", entries:[
      ["HAIL CAB", "Try this on a London street. Wait until a cab arrives."],
      ['SAY TO CABBIE "HELLO"', "Greet the driver once the cab arrives."],
      ["CLIMB INTO CAB", "Get in before giving the driver a destination."],
      ['SAY TO CABBIE "GO TO KINGS CROSS ROAD"', "Give a street name. For Victoria use Buckingham Palace Road, for Paddington use Bishops Road."],
      ["WAIT", "Pass time on the journey. Check for arrival before waiting again."],
      ["GIVE MONEY TO CABBIE", "When the driver quotes the fare, give him your money. You don’t need to type an amount."],
      ["CLIMB OUT", "Step back onto the street."],
    ]},
    {title:"Trains & timetables", entries:[
      ["King’s Cross → Leatherhead", "Ask your cabbie for Kings Cross Road. From the road go NE four times, once to enter the station and three more times to reach platform 3."],
      ["Platform 3 · Morning trains", "Be ready by 9:15 am or 10:45 am. Use WAIT one turn at a time until a steam train enters. Board straight away."],
      ["CLIMB INTO TRAIN", "The 9:15 am train leaves around 9:25 am. Use WAIT during the journey. Expect Leatherhead platform 1 around 10:30 am."],
      ["CLIMB OUT", "Leave the train when it stops. Go S into Leatherhead station."],
      ["Leatherhead → King’s Cross", "Go N twice from Leatherhead station to platform 2. Board for London here. You arrive at King’s Cross platform 4."],
      ["Approximate boarding times", "Every 90 minutes. Look for the train about ten minutes before it leaves."],
      ["AM   12:15   1:45   3:15   4:45\n      6:15   7:45   9:15  10:45", "Morning trains in both directions."],
      ["PM   12:15   1:45   3:15   4:45\n      6:15   7:45   9:15  10:45", "Afternoon and evening trains in both directions."],
      ["Metropolitan Underground", "For Victoria via Paddington use King’s Cross platform 1. Board with CLIMB INTO TRAIN and use CLIMB OUT at your stop. Services run every ten minutes."],
    ]},
  ]
}
