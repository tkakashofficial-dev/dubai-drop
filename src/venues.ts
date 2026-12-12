import manifest from "./clips.json";
import {palmIndex,palmLimits,palmLength} from "./palm"

export type Clip = {
  id: string;
  source: string;
  thumbnail: string;
  hint: string;
  creator?: string;
  platform?: string;
  views?: number;
  date?: string;
  duration?: number;
};
export const clips: Clip[] = manifest;
const extras:Record<number,number[]>={0:[5],2:[25],4:[21],8:[18,24],9:[10],10:[19,26],11:[20],13:[22],16:[23]}
export function rewards(index:number){
 const first=venues[index].clip
 return [first,...(extras[first]??[])].map(n=>clips[n]).filter(Boolean)
}

// Palm sets the challenge for every course. The other venues retain their
// own lateral gate patterns and an unmapped, straight approach.
export const landingZ=-166
export const finishZ=landingZ-palmLength
export const plazaOffset=finishZ+312
export const guardrailX=18, guardrailWidth=.62, promenadeEdge=9
const hurdles=[landingZ-73,landingZ-205,landingZ-340,finishZ+85,finishZ+40]
function course(name:string,course:string,clip:number,line:number[],surface:string,origin=[0,0,0]){
  return {name,course,clip,line,surface,origin,quota:4,sway:1.4,gust:1.3,hurdles}
}
export const venues = [
  course("Dubai Marina","Yacht club",1,[0,-7,6,0,-7],"dark_wooden_planks",[114,0,60]),
  course("Ain Dubai","Bluewaters",0,[-7,7,-8,8,0],"brick_pavement_03"),
  course("Burj Khalifa","Downtown",2,[8,-9,0,10,-8],"marble_01",[-119,0,-85]),
  course("Dubai Desert","Dune camp",3,[-6,-10,9,-8,7],"sand",[-530,19,-18]),
  course("Burj Al Arab","Jumeirah",4,[8,-9,10,-8,8],"concrete_pavement_02",[239,0,106]),
  course("Miracle Garden","Flower tunnel",6,[-5,4,9,-7,4],"brick_pavement_03"),
  course("Palm Jumeirah","Trunk to Atlantis",9,[10,5,-10,-6,9],"dark_wooden_planks"),
  course("Atlantis The Palm","Royal arch",10,[5,-9,8,0,-10],"marble_01"),
  course("Ski Dubai","Snow park",11,[7,-7,9,-9,7],"concrete_floor_01"),
  course("Skydiving Dubai","Palm drop",7,[-11,9,-10,10,-9],"sand"),
  course("Dubai Creek Harbour","Creekside",8,[0,8,-9,0,8],"dark_wooden_planks"),
  course("DIFC","Gate district",12,[8,0,-10,9,-7],"marble_01"),
  course("Kite Beach","Kite run",13,[-8,0,10,-8,0],"sand"),
  course("Expo City","Al Wasl Plaza",14,[4,10,-9,6,-7],"brick_pavement_03"),
  course("Dubai World Trade Centre","Sheikh Rashid Tower",15,[-9,8,-6,9,-8],"concrete_pavement_02"),
  course("Museum of the Future","Silver loop",16,[10,-9,11,-8,10],"marble_01"),
  course("Dubai Metro","Red line",17,[-6,-11,7,10,-6],"concrete_pavement_02"),
];
export const clockKey="dubai-drop:best:v1:";
export function bestKey(index:number){
  return clockKey+venues[index].name+(index===palmIndex?":atlantis":":long")
}
export function loadBest(index:number) {
  try{
    const seconds=Number(localStorage.getItem(bestKey(index)))
    return seconds>0&&seconds<=palmLimits["On foot"]?seconds:0
  } catch{return 0}
}
export function wonShortCourse(index:number){
  try{return index!==palmIndex&&Number(localStorage.getItem(clockKey+venues[index].name))>0}
  catch{return false}
}
