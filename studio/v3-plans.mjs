import {insist} from './core.mjs';
import {stagePlaces,maximumNewAssets,theoryLabel} from './factory-core.mjs';

// A new episode is planned as scenes with a cast, objects and a staging. The
// beats are directed once the pictures and the voice exist, see v3-acting.mjs.
// "directing":"cuts" in factory.local.json brings back beats from the writer.
export function staged(c){
 const mode=c.directing??'stage';insist(['stage','cuts'].includes(mode),'directing must be stage or cuts');return mode==='stage';
}
export const planShape='{"id":"SC01","groups":["G01"],"backgrounds":["background-id"],"cast":[{"role":"host","assets":["pose-id"]}],"props":["object-id"],"staging":"who does what with which object, clause by clause"}';

// What the writer plans and which pictures it orders. Nothing can be drawn later.
export function pictureRules(req){
 const places=stagePlaces(req.minutes),images=maximumNewAssets(req.minutes);
 return [
  'STAGES. The video works like a small theatre play. The viewer stays in one place for 15 to 35 seconds and watches people and objects act out the narration word by word. Plan the scenes for that. A scene holds one to three groups and names one background, or two when the story really moves to another place. Its staging tells the play in spoken order, clause by clause: who does what with which object, how that object changes, who reacts and how. It must be clear without sound. Another director later sets positions and timing from it, using only the pictures named in the scene.',
  'ACTION. The play is about what people do and what happens to them, not about papers. A price is money that leaves a drawer, a deadline is a door or a shutter that closes, a shortage is an empty shelf, a gain is a full van. At most one scene in four may turn on something written, and at no moment does the picture carry more than one short line of words. A clue is the thing itself, never a note about it; a theory is played by the people and objects, never pinned to a board. Nobody only stands and points: in every scene somebody takes, moves, opens, breaks, pays for, loses or gives away something, and it looks different afterwards.',
  'PEOPLE. One or two fictional people carry the story and come back in most scenes. The host opens the episode, comments and closes it; the first scene lists the idle and the surprised pose of the host. The main character needs four to six poses that the stagings really use, three at the very least: first "idle", a calm stance that is the reference for all the others, then poses such as holding the key object in both hands, presenting something with an open hand, talking on the phone, worried, relieved. Say in the prompt of a pose exactly what both hands do. Everybody stands and is seen from head to shoes.',
  'OBJECTS. Choose one to three key objects on which the story turns, such as a box, a contract or a machine. Request every state that is shown as its own picture, with the first state as reference: closed and open, empty and full, whole and broken, same colours and material; a box that opens with something in it is a state of its own. The drawing model copies its reference closely, so the prompt of a later state or pose begins with what is different now: where the lid lies, what each of the two hands does. Unless the library has one, request one plain sheet of paper, sign or screen, seen straight from the front, with a large, blank, evenly coloured area: all words on screen are written there later. An object is drawn alone, whole, without hands and without any writing.',
  'PLACES. Use at least '+places+' different backgrounds and come back to them. A new background is an empty room or street seen from the front at eye level, with a wide free floor along the lower fifth of the picture, a table, counter or bench at waist height with a free top, and a free piece of wall or a board at head height.',
  'IMAGES. At most '+images+' new images; every pose and every state is one image. Library pictures are free. Spend new ones in this order: poses of the main character, the key object in its states, then a place the library does not have. Request nothing that no scene uses.'
 ].join('\n');
}

// Until the scenes are directed, each group has one empty beat. It keeps the
// roles, the place and the label of a theory for the checks of the script.
export function placeholders(plans,story){
 const theories=story?.theories??[],labels=new Map(theories.map(t=>[t.group,theoryLabel(theories,t)]));
 return plans.map((p,i)=>({id:p.id,groups:p.groups.map((id,k)=>({id,beats:[{id:'B01',phrase:'',meaning:p.staging,background:p.backgrounds[0],title:labels.get(id)??'',props:[],overlays:[],
  actors:p.cast.map((c,n)=>({role:c.role,asset:c.assets[0],x:Math.min(.85,.2+.25*n),ground:.92,height:.6,label:''})),
  motion:{template:i||k?'stage':'signature',cutReason:'Directed after the recording',actions:[]}}]}))}));
}
export function withPlans(draft){
 insist(Array.isArray(draft?.scenes)&&draft.scenes.every(s=>Array.isArray(s?.groups)&&s.groups.every(g=>typeof g==='string')&&Array.isArray(s.backgrounds)&&Array.isArray(s.cast)&&s.cast.every(c=>Array.isArray(c?.assets)&&c.assets.length)),'Return every scene in the planned form '+planShape);
 return {...draft,plans:draft.scenes,scenes:placeholders(draft.scenes,draft.script?.story)};
}
