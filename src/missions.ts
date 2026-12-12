import {clips,venues} from "./venues"

// Only reviewed Reel/landmark pairs can generate a mystery flight. The first
// three stops are different even when two courses share the same scenery.
const clues = [
  {
    code:"DgxbHWah2BO", target:"Palm Jumeirah", stops:[0,6,10],
    prize:"Dc_JqqHhLwN",
    hint:"Trace the shoreline. A single spine branches into islands inside a crescent.",
  },
  {
    code:"DfehfHmt4IB", target:"Burj Khalifa", stops:[2,15,11],
    hint:"Look for a tower that gets narrower in steps, ending in a needle.",
  },
  {
    code:"DgupBEZB077", target:"Burj Al Arab", stops:[1,0,4],
    hint:"Find a hotel shaped like a sail, standing on its own island.",
  },
  {
    code:"De9V8M1Ivw7", target:"Dubai Creek Harbour", stops:[6,10,0],
    hint:"The downtown skyline is across a wide stretch of water. Look for the harbour viewing deck.",
  },
]

export const missions=clues.flatMap(clue=>{
  const clip=clips.find(c=>c.source.endsWith(`/reel/${clue.code}/`))
  const target=venues.findIndex(v=>v.name===clue.target)
  if(!clip?.thumbnail||!clue.stops.includes(target))return []
  const prize=clue.prize?clips.find(c=>c.source.endsWith(`/reel/${clue.prize}/`)):clips[venues[target].clip]
  if(!prize||prize===clip)return []
  return [{...clue,clip,target,prize}]
})
export type Mission=typeof missions[number]
