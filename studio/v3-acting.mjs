import {limitReached} from './ai-limits.mjs';
import {insist} from './core.mjs';
import {validateSceneBeats,reserveHost,checkPanels,stagingProblems,unlabelledTheories,theoryLabel,tokens} from './factory-core.mjs';
import {compileDraft} from './v3-rehearsal.mjs';
import {estimateActivity} from './v3-qa.mjs';
import {bounded} from './v3-research.mjs';
import {earlier,fingerprint,hit,remember} from './v3-cache.mjs';
import {panelKinds} from './v3-motion.mjs';
import {TONES,MOODS,largest,wordProblems} from './v3-stage.mjs';
import {photoRules,settlePhotos} from './v3-photos.mjs';

// Directs scenes after the pictures are drawn and the voice is recorded. The
// director sees the pictures, knows where hands and tables are and when each word
// is spoken, and then looks at stills of its own result before anything is rendered.
export const actingRules=[
 'You direct an animated explainer like a small theatre play. The viewer stays in one place and watches people and objects act out what the narrator says, word by word. Somebody who watches without sound should still follow the story.',
 'STAGE. One stage is one long beat with template "stage": one background, one to three people and one to four objects that stay there. Change what they do, not the place. Start a new stage only when the story itself moves to another place or another version of events, about every 15 to 35 seconds. A stage may last as long as its group. Only people who are really in that place appear there; a telephone call is shown where the caller is.',
 'CHAIN. Take the narration clause by clause. For each clause choose the one word that carries it and let something visible happen exactly there: a person acts, then an object changes because of it, then another person reacts about half a second later. Cause before effect. Never let two unrelated things change on the same word.',
 'RHYTHM. Something meaningful changes every 1 to 3 seconds and never later than 4 seconds after the last change. A decision or a joke gets a moment of its own: hold still for about a second after it. An important stamp or word stays at least 1.5 seconds before the place changes. Do not change a pose only to keep moving, and use each strong reaction, such as a thumbs-up or a shock, once in a scene.',
 'PEOPLE. Use the pose whose gesture and feeling fit the word; look at the pictures. A person who hears bad news worries, one who decides points or takes the thing, one who waits folds the arms or looks at the phone. Those who talk to each other look at each other, and an open or pointing hand is on the side of the thing it shows: "flip" mirrors a person. Show whole bodies side by side, feet on the same floor, 0.6 to 0.7 of the picture high, at least 0.2 apart, never in front of each other or of an important object.',
 'PICTURE. Use the whole width. The person who acts stands near the middle or on a third, what the clause needs stands on both sides within reach, and what hangs on a wall is beside a head, never above it. No half of the picture stays without anything that matters.',
 'OBJECTS. Show things instead of naming them. An object stands on a named surface or on the floor, hangs on a named wall, lies in a measured hand, or belongs to a drawn pose. It never floats. It slides along the surface it stands on; to get anywhere else a person right beside it takes it and puts it down. Heavy things stay where they are. What is only planned, wished for or missing is a "ghost" and becomes solid when it is real. When its state changes, change the object itself: a tag such as HOLD or APPROVED, a line that gets a check mark, another picture of it. Keep it large: boxes at least 0.1 wide; a paper that is read is as large as its place allows and hangs on a wall if there is one, beside the person who points at it.',
 'PLAY IT. A written sheet is the last resort: show the thing, its amount and what happens to it. People do things: they carry, open, push, count, hide, hand over, block and drop. A person who only stands and points is a wasted person. A theory is acted out with the people and objects of the scene; only the title says THEORY. Do not write down what the viewer hears or already sees.',
 'WORDS ON SCREEN. At any moment the picture carries at most ONE short line of words, of at most four words: one name, one number or one verdict, on one object, as its text or as its tag, never both. When the next words come, the ones before are gone. Most of the time there are none. Use only words, names and numbers from the narration. The title names the chapter in at most four words and changes only when the chapter changes. Never repeat the narration in a title.',
 'TWO VERSIONS. When the narration compares two outcomes, play both from the same starting picture. Show the way back: the stamps are gone, people and objects stand at the start again, and the title says so. Then show what is done differently.',
 'CAMERA. Start at scale 1. Push in slowly, 1.5 to 3 seconds to 1.06 to 1.16, toward the person or object that the clause is about, hold, and go back to 1 when the next idea starts. At most one slow camera move in 5 seconds.',
 'CLOSE-UPS. A wide picture shows what happens, a close-up shows what it means to somebody. Cut to a face on the word on which that person understands, decides, fears or loses something, and change the pose on the same word; cut to an object when it is the clue or the thing at stake. Hold it for 1.5 to 4 seconds, then cut back to the wide picture. Every scene of more than 15 seconds has one or two, never two in a row, and not always the same person. A tilt of 2 to 4 degrees is for the one moment in which everything goes wrong.',
 'LIGHT. The light follows the feeling and changes on the word that turns it: warm for hope, relief and a good day, cold for doubt, waiting and offices, dark for a loss, a secret or a threat, alarm for sudden danger, day for plain facts. One or two changes in a scene; go back to day when the feeling is over. End a scene close to what the viewer should remember, not on a wide picture.',
 'HONESTY. Show only what the narration says. Invent no numbers, dates, companies, quotes or official seals.'
].join('\n');

const forms=[
 'A beat: {"id":"B01","phrase":"","meaning":"what the viewer understands here","background":"place id","title":"UP TO FOUR WORDS","camera":{"scale":1,"x":0,"y":0},"actors":[{"role":"role-id","asset":"pose id","x":0.3,"ground":0.93,"height":0.62,"flip":false}],"props":[{"id":"box","asset":"object id","on":"surface name","x":0.5,"size":0.14}],"overlays":[],"motion":{"template":"stage","cutReason":"why a new picture starts here","actions":[]}}.',
 'actors: x is the middle of the figure, ground the height of the soles, height the size of the figure. The state in actors and props is what is seen on the first frame. Someone who comes later has an "enter" action.',
 'props: "size" is the width of the object. Place it with "on" (a surface of this background) and "x"; or with "on" (a wall of this background), "x" and "y", the middle of the object, and it hangs there; or with "on":"floor", "x" and "y" (the lower edge); or with "heldBy":"role-id" and "hand":"left|right" as seen on screen. Options: "hidden":true when it appears later, "ghost":true, "text":{"heading":"UP TO 24","lines":[{"text":"up to 30 letters","mark":"check|cross|open"}],"big":"UP TO 14","tone":"'+TONES.join('|')+'"} on pictures with an empty area, or "tag":{"text":"UP TO 18","tone":"red"}. Use one of heading, one line or big, not several. Text breaks into rows by itself.',
 'Every action has "phrase": one to six exact words of the narration inside this beat that occur only once in it. It starts on the first of these words; "wordOffset":2 starts it on the third. "" is the first frame. "seconds" is its length.',
 '{"kind":"pose","role","asset","phrase"} changes the pose of a person; "flip":true or false turns the person around at the same time. When the new drawing holds an object itself, add "takes":"box" so that the separate object disappears into the hands. When the drawing before held it, add "puts":{"prop":"box","on":"surface name","x":0.5} to the next pose.',
 '{"kind":"enter","role","phrase","seconds":0.4} and {"kind":"exit",...}: a person comes or goes.',
 '{"kind":"prop-reveal","prop":"box","phrase","seconds":0.4} shows a hidden object. {"kind":"prop-hide",...} removes it.',
 '{"kind":"prop-look","prop":"form","phrase","seconds":0.3,"text":{...}} changes how an object looks from now on. "text" is the new line and replaces the one before; "text":null leaves the object empty. Also possible: "asset":"other picture of the same thing", "ghost":true or, to make a ghost solid, leave ghost out.',
 '{"kind":"tag","prop":"box","text":"HOLD","tone":"red","phrase","seconds":0.25} stamps a tag on an object; "text":"" takes it off.',
 '{"kind":"prop-move","prop":"box","to":{"on":"surface name","x":0.6},"phrase","seconds":0.8} slides an object along the surface it already stands on, never to another one; "to":{"role":"role-id","hand":"left"} puts it into the hand of a person beside it.',
 '{"kind":"title","text":"NEW CHAPTER","phrase","seconds":0.3} changes the title.',
 '{"kind":"reframe","scale":1.1,"x":-60,"y":20,"phrase","seconds":2} moves the camera; x and y shift the picture in pixels, at most (scale-1)*960 and (scale-1)*540. To look at something on the right, x is negative; to look at something low, y is negative. With "cut":true the new view is there at once.',
 '{"kind":"reframe","closeup":"role or object id","cut":true,"tilt":0,"phrase"} is a close-up of a face or an object; size and place are measured for you. Without "cut" the camera travels there in "seconds". It lasts 1 to 5 seconds, until the next reframe; {"kind":"reframe","scale":1,"x":0,"y":0,"cut":true,"phrase"} goes back to the wide picture.',
 '{"kind":"light","mood":"'+MOODS.join('|')+'","phrase","seconds":0.8} changes the light of the whole picture from now on. A stage starts in day.',
 'Only when two or three numbers of one kind must be compared and no object can show them, end the stage and use one ordinary beat with bars, at most one in a scene: "template":"data" with one action {"kind":"data-bars","heading":"UP TO 48","unit":"UP TO 24","sourceId":"a source of this group","phrase","seconds":0.6,"x":0.53,"y":0.24,"items":[{"label":"UP TO 28","value":12,"display":"12%","phrase"}]}. Every item has its own later phrase, in spoken order; the last one at least 2 seconds before the beat ends. Such a beat has no props and at most one person, at x 0.2.'
].join('\n');

const words=list=>list.map(w=>w.word.trim()+'@'+w.start.toFixed(1)).join(' ');
const about=(a,x,objects)=>({id:a.id,...(x.fault?{fault:x.fault.what}:{}),...(x.kind==='place'?{shows:x.shows,floor:x.ground,surfaces:x.surfaces,...(x.walls.length?{walls:x.walls}:{}),largest:Object.fromEntries(objects.map(([id,eye])=>[id,largest(x,eye)]))}:x.kind==='object'?{shows:x.shows,widthToHeight:Number(((x.box.right-x.box.left)/(x.box.bottom-x.box.top)).toFixed(2)),canCarryText:!!x.area}:
 {identity:a.identity,pose:a.pose,shows:x.shows,looks:x.facing,freeHands:x.hands.map(h=>({side:h.side,state:h.state,height:Number(((x.box.bottom-h.y)/(x.box.bottom-x.box.top)).toFixed(2)),fromMiddle:Number(((h.x-(x.box.left+x.box.right)/2)/(x.box.bottom-x.box.top)).toFixed(2))})),...(x.held.length?{alreadyHolds:x.held.map(h=>h.what)}:{})})});

// The moments worth looking at: every change once it has settled.
export function keyMoments(scene,spoken,limit=18){
 const all=[];
 for(const b of scene.beats){
  const clip=scene.audio.find(c=>b.from>=c.from&&b.from<c.from+c.duration),said=(from,to)=>(spoken[clip.id]??[]).filter(w=>{const f=Math.round(w.start*30)+clip.from-b.from;return f>=from&&f<to}).map(w=>w.word.trim()).join(' ');
  const starts=[0,...new Set(b.motion.actions.filter(a=>a.kind!=='reframe'||a.closeup).map(a=>a.at))].sort((x,y)=>x-y).filter((f,i,l)=>!i||f-l[i-1]>4);
  starts.forEach((f,i)=>{const end=starts[i+1]??b.duration,shown=Math.min(end-1,f+20);all.push({frame:b.from+shown,beat:b.id,seconds:Number(((b.from+shown)/30).toFixed(1)),words:said(f,end)})});
 }
 // Too many for one look: keep them evenly spread, always with first and last.
 return all.length<=limit?all:Array.from({length:limit},(_,i)=>all[Math.round(i*(all.length-1)/(limit-1))]);
}

// The channel always opens the same way, so this beat is written here: the
// presenter alone, startled by the second What. The director starts after it.
export function signatureBeat({group,plan,index,looks}){
 const host=(plan.cast.find(c=>c.role==='host')?.assets??[]).map(id=>index.get(id)),startled=host.find(a=>/surpris/i.test(a.pose??'')),calm=host.find(a=>a.pose==='idle')??host.find(a=>a!==startled);
 insist(calm&&startled,'The first scene needs the idle and the surprised pose of the host');
 const place=plan.backgrounds.find(id=>looks[id]?.ground);insist(place,'The first scene needs a background with a floor');
 const {y0,y1}=looks[place].ground;
 return {next:tokens(group.en).slice(2,6).join(' '),beat:{id:'B01',phrase:'',meaning:'The presenter hears something that makes no sense',background:place,title:'',camera:{scale:1,x:0,y:0},actors:[{role:'host',asset:calm.id,x:.5,ground:Math.max(y0,Math.min(.93,y1)),height:.64,label:''}],props:[],overlays:[],
  motion:{template:'signature',cutReason:'The episode opens with the presenter',actions:[{kind:'pose',role:'host',asset:startled.id,phrase:'What What',wordOffset:1,reason:'Startled by the second What'}]}}};
}
export const castOf=plan=>[...new Set([...plan.backgrounds,...plan.cast.flatMap(c=>c.assets),...plan.props])];
// Ids, the first phrase and empty fields follow from the form, so a slip there
// costs no correction.
function tidy(beats,signature){
 insist(Array.isArray(beats)&&beats.length&&beats.every(b=>b&&Array.isArray(b.motion?.actions)),'Every group needs beats with motion.actions');
 const list=signature?beats.filter(b=>b.motion.template!=='signature'):beats,from=signature?2:1;insist(list.length,'Direct the words after the opening too');
 return [...(signature?[signature.beat]:[]),...list.map((b,i)=>({camera:{scale:1,x:0,y:0},actors:[],props:[],overlays:[],title:'',...b,id:'B'+String(i+from).padStart(2,'0'),phrase:i?b.phrase:signature?.next??'',actors:(b.actors??[]).map(a=>({...a,label:''})),
  motion:{...b.motion,cutReason:String(b.motion.cutReason??'').trim().length>=12?b.motion.cutReason:'The story moves on to its next picture',actions:b.motion.actions.map(a=>b.motion.template==='stage'||a.reason?a:{...a,reason:'Follows the spoken words'})}}))];
}

// `before` holds earlier directions of this scene and `problem` what is wrong
// with them. Without a problem they are only checked again. `keep` receives
// directions that work and are about to be reviewed.
export async function actScene({scene,groups,cast,context,index,words:spoken,audio,project,sources,measure,looks,fileOf,ask,stills=null,opening=false,theories=[],must=[],requested=[],before=null,problem='',reviews=1,keep=()=>{},log=console.log}){
 const pictures=[...new Set(cast)].map(id=>{const a=index.get(id);insist(a,'Unknown picture '+id);insist(looks[id],'This picture was not looked at: '+id);return a}),known=new Map(pictures.map(a=>[a.id,a]));
 const anchors=ids=>{const m=measure(ids);return Object.fromEntries(Object.entries(m).map(([id,x])=>[id,looks[id]?{...x,hands:looks[id].hands}:x]))};
 const ids=groups.map(g=>g.id),own=Object.fromEntries(ids.map(id=>[id,spoken[id]])),labels=theories.filter(t=>ids.includes(t.group));
 const signature=opening?signatureBeat({group:groups[0],plan:scene,index,looks}):null;
 const compile=answer=>{
  insist(Array.isArray(answer?.groups)&&JSON.stringify(answer.groups.map(g=>g?.id))===JSON.stringify(ids),'Return exactly the groups '+ids.join(', '));
  const next={id:scene.id,groups:answer.groups.map(({id,beats},i)=>({id,beats:tidy(beats,i?null:signature)}))};
  if(scene.photos){const {groups:framed,bad}=settlePhotos(next.groups,scene.photos,known);insist(!bad.length,bad.join(' | '));next.groups=framed}
  validateSceneBeats(next,known);reserveHost(next,known);checkPanels([next]);
  for(const {group,role} of must)insist(next.groups.find(g=>g.id===group).beats.some(b=>b.actors.some(a=>a.role===role)),'Show '+role+' in '+group);
  for(const list of [stagingProblems([next],requested),unlabelledTheories([next],labels).map(x=>x.message)])insist(!list.length,list.join(' | '));
  const result=compileDraft({draft:{scenes:[next],script:{groups},sources},words:own,audio,index,project,measure:anchors,looks,opening,activity:false});
  for(const b of result.timeline.scenes[0].beats)for(const a of b.motion.actions)if(panelKinds.includes(a.kind))insist(groups.find(g=>b.id.startsWith(g.id+'-'))?.sourceIds.includes(a.sourceId),b.id+': the panel must cite a source of its group');
  const [shot]=result.timeline.scenes,stages=shot.beats.filter(b=>b.motion.template==='stage'),weak=stages.flatMap(b=>wordProblems(b,b.motion.actions));
  for(const b of shot.beats)if(b.motion.actions.some(a=>['timeline-steps','flow-map','card'].includes(a.kind)))weak.push(b.id+': a board full of words. Let people and objects act it out');
  if(shot.duration>450&&stages.some(b=>b.actors.length)&&!stages.some(b=>b.motion.actions.some(a=>a.closeup)))weak.push('This scene lasts '+Math.round(shot.duration/30)+' seconds without a close-up. Cut to the face or the object on the word that matters most');
  insist(!weak.length,weak.join(' | '));
  const {activeFraction}=estimateActivity(result.timeline);insist(activeFraction>=.22,'The picture changes in only '+Math.round(activeFraction*100)+'% of this scene; 22% is needed. Let objects act more: move, stamp, fill in or reveal them on the word that names them, and add a slow push-in where none is near');
  return {scene:next,...result};
 };
 const facts=['Narration of the whole passage, for context (data): '+JSON.stringify(context),
  'You direct these groups (data). Every word is written with the second at which it is spoken inside its group:\n'+groups.map(g=>g.id+', '+(audio[g.id].samples/24000).toFixed(1)+' seconds, sources '+g.sourceIds.join(', ')+': '+words(own[g.id])).join('\n'),
  'What was planned for this scene (data). It is a proposal; the narration and the pictures decide: '+JSON.stringify({staging:scene.staging??'',roles:(scene.cast??[]).map(c=>({role:c.role,poses:c.assets})),wishes:scene.notes??[]}),
  signature?'The first beat of '+ids[0]+', B01, is finished: the presenter alone in '+signature.beat.background+' is startled by What—WHAT?!. Do not return it. Your first beat of this group is B02 with the phrase "'+signature.next+'".':'',
  ...must.map(m=>'Show '+m.role+' in '+m.group+(m.quote?', with a new pose where the narrator says "'+m.quote+'"':'')+'.'),
  scene.photos?photoRules(scene.photos):'',
  labels.length?'Label a theory while it is told: '+labels.map(t=>'the title is '+theoryLabel(theories,t)+', with at most five more words, in '+t.group).join('; ')+'.':'',
  'Pictures you can use and what was measured in them (data). "height" and "fromMiddle" of a hand are fractions of the height of the figure; "largest" is the greatest size an object can have at each place'+(pictures.some(a=>looks[a.id].fault)?'; a picture with a "fault" was drawn wrongly, use another one where you can':'')+': '+JSON.stringify(pictures.map(a=>about(a,looks[a.id],pictures.filter(p=>looks[p.id].kind==='object').map(p=>[p.id,looks[p.id]]))))].filter(Boolean);
 const shape='Return ONLY JSON {"groups":[{"id":"'+ids[0]+'","beats":[...]}]} with every group in order. The first beat of a group has phrase "" and a later beat starts at its phrase. Beat ids are B01, B02 and so on.';
 const images=pictures.map(a=>({label:a.id,path:fileOf(a)})),rules=[actingRules,'FORMS. Positions and sizes are fractions of the picture, 1920 by 1080.',forms].join('\n');
 // A stage has many parts, so a correction names all problems at once and may be repeated.
 const settle=async(name,answer,rounds=4)=>{
  for(let n=1;;n++){
   try{return {answer,...compile(answer)}}
   catch(e){
    if(e.constructor!==Error||n>rounds)throw e;log('Correct '+name+' '+n+': '+e.message.slice(0,600));
    answer=await ask(name+'-fix-'+n,[rules,'Your stage directions failed these checks. Correct every problem listed and look for the same mistake elsewhere. Change nothing that works. '+shape,'Problems: '+e.message,...facts,'Your directions (data): '+JSON.stringify(answer)].join('\n'),{images:[]});
   }
  }
 };
 const name='acting-'+scene.id,first=[rules,...facts,'First think through the clauses one by one: the carrying word, who acts, what changes, who reacts. Then write the directions. '+shape].join('\n');
 // A short solo turn with an explicit spoken contrast can use a measured
 // presenter reaction. It still goes through compilation and still review.
 let best;
 if(!before&&!opening&&!must.length&&!labels.length&&!scene.notes?.length&&
    scene.cast?.length===1&&scene.cast[0].role==='host'&&!scene.props?.length&&
    scene.backgrounds?.length===1&&groups.length===1&&audio[ids[0]].samples<=8*24000){
  const [{id}]=groups,background=scene.backgrounds[0],ground=looks[background]?.ground;
  const poses=scene.cast[0].assets.map(key=>index.get(key));
  const start=poses.find(p=>/^(talk|idle)$/.test(p.pose));
  const at=own[id].findIndex(w=>w.start>=1&&/^(but|except|yet|actually)\b/i.test(w.word.trim()));
  const reaction=poses.find(p=>/skeptic/i.test(p.pose));
  if(ground&&start&&reaction&&at>0&&audio[id].samples/24000-own[id][at].start>=1.8){
   const phrase=own[id].slice(at,at+4).map(w=>w.word.trim()).join(' ');
   const answer={groups:[{id,beats:[{background,meaning:scene.staging,actors:[
    {role:'host',asset:start.id,x:.5,ground:Math.max(ground.y0,Math.min(.91,ground.y1)),height:.64}
   ],motion:{template:'stage',cutReason:'The presenter questions the preceding claim',actions:[
    {kind:'pose',role:'host',asset:reaction.id,phrase,reason:'React to the spoken contrast'},
    {kind:'reframe',closeup:'host',seconds:1.5,phrase,reason:'Bring the skeptical reaction into focus'}
   ]}}]}]};
   try{best={answer,...compile(answer)}}
   catch(e){if(e.constructor!==Error)throw e;log('Presenter template does not fit '+scene.id+': '+e.message)}
  }
 }
 if(before){
  const change=()=>[rules,...facts,'These are the directions so far (data): '+JSON.stringify({groups:before.groups}),'What must change (data): '+problem,'Change what is asked and whatever depends on it. Every other person, object, paper, tag and line stays, on the same word as before: taking one of them away to correct something else is a new mistake. '+shape].join('\n');
  best=await settle(name+'-change',problem?await ask(name+'-change',change(),{images}):{groups:before.groups});
 }else if(!best)try{best=await settle(name,await ask(name,first,{images}))}
 catch(e){
  if(e.constructor!==Error||limitReached(e))throw e;log('Direct '+scene.id+' again from the beginning: '+e.message.slice(0,300));
  best=await settle(name+'-again',await ask(name+'-again',first+'\nKeep it simple: one stage for each group, one or two people and at most two objects. An earlier attempt failed because of: '+e.message.slice(0,1500),{images}));
 }
 for(let round=1;stills&&round<=reviews;round++){
  keep(best.scene);
  const s=best.timeline.scenes[0],moments=keyMoments(s,own),shots=await stills(best.timeline,moments.map(m=>m.frame));
  const seen=shots.map((p,i)=>({label:'Still '+(i+1)+', beat '+moments[i].beat+' at '+moments[i].seconds+'s, while the narrator says: '+moments[i].words,path:p}));
  const review=await ask('review-'+scene.id+'-'+round,[rules,...facts,'These stills show what the viewer sees with your directions. Look at them as a strict director who sees the play for the first time. Check: Is it clear without sound? Does each thing happen on its word? Do people look at what matters and at each other? Does anything float, hide, collide or repeat? Are the people large, or is one half of the picture empty? Is there a stretch where nothing happens? Does the picture carry more than one short line of words? Do the close-ups show the right face at the right moment, and does the light fit the feeling? Does a pose contradict the words? Does somebody only stand beside something written that a person or a thing could act out?',
   'Return ONLY JSON {"problems":["what is wrong and in which still"],"groups":[...]}. problems lists at most eight real weaknesses, worst first. groups holds the complete improved directions in the same form as before. When nothing needs to change, return {"problems":[],"groups":[]}.',
   'Your directions (data): '+JSON.stringify(best.answer)].join('\n'),{images:seen});
  insist(Array.isArray(review?.problems),'Return a list of problems');
  for(const x of review.problems)log('Review '+scene.id+' '+round+': '+String(x).slice(0,400));
  if(!review.problems.length||!review.groups?.length)break;
  // An improvement that breaks the stage is dropped; the one before it works.
  try{best=await settle('review-'+scene.id+'-'+round,{groups:review.groups})}catch(e){if(limitReached(e))throw e;log('Kept the version before review '+round+' of '+scene.id+': '+e.message.slice(0,300));break}
 }
 return best;
}

// The scenes of one episode, directed at the same time. A finished scene is kept,
// so a job that stopped continues with the others. One that stopped during its
// review is reviewed again, and one whose plan or recording changed starts from
// its earlier directions.
export function director({plans,firstSceneId=plans[0]?.id,script,index,words,audio,looks,cacheDir,parallel=3,done=()=>{},...rest}){
 const {story}=script,byId=new Map(script.groups.map(g=>[g.id,g])),context=script.groups.map(({id,en})=>({id,en})),theories=story?.theories??[];
 const shown=story?[{...story.setup,quote:null},story.decision].map(({group,quote})=>({group,role:story.role,quote})):[];
 const jobs=new Map(plans.map(plan=>{
  const groups=plan.groups.map(id=>byId.get(id)),cast=castOf(plan),must=shown.filter(x=>plan.groups.includes(x.group));
  const key=fingerprint({version:1,rules:actingRules+forms,plan,opening:plan.id===firstSceneId,groups,theories,must,words:plan.groups.map(id=>words[id]),audio:plan.groups.map(id=>audio[id].samples),pictures:cast.map(id=>[index.get(id)?.sha256,looks[id]])});
  return [plan.id,{plan,groups,cast,must,key,opening:plan.id===firstSceneId,name:'acting-'+plan.id}];
 }));
 const act=async(job,more)=>{
  const {plan,groups,cast,must,key,opening,name}=job,save=(key,scene)=>remember(cacheDir,name,key,{scene,basis:{plan,groups}});
  const {scene}=await actScene({...rest,scene:plan,groups,cast,must,context,index,words,audio,looks,opening,theories,keep:scene=>save('unreviewed:'+key,scene),...more});
  save(key,scene);done(plan.id);return scene;
 };
 return {
  scenes:()=>bounded([...jobs.values()].map(job=>async()=>{
   const saved=hit(cacheDir,job.name,job.key,x=>x.scene?.id===job.plan.id);if(saved){done(job.plan.id);return saved.scene}
   const old=earlier(cacheDir,job.name),same=old&&JSON.stringify(old.basis)===JSON.stringify({plan:job.plan,groups:job.groups}),notes=job.plan.notes??[];
   if(!old||JSON.stringify(old.scene.groups.map(g=>g.id))!==JSON.stringify(job.plan.groups))return act(job);
   return act(job,{before:old.scene,problem:same?'':'The plan or the words of this scene changed since then; follow the ones above.'+(notes.length?' The producer looked at the scene and wishes: '+notes.at(-1):'')});
  }),parallel),
  // Only the listed scenes change; the picture check afterwards decides again.
  // `settled` are findings of the rounds before, already corrected in `s`.
  repair:(affected,problem,settled=[])=>bounded(affected.map(s=>()=>{
   const done=settled.filter(x=>x.scene===s.id).map(x=>x.message);
   return act(jobs.get(s.id),{before:s,problem:problem+(done.length?'\nAlready corrected in an earlier round, and it has to stay corrected: '+JSON.stringify(done):''),reviews:0});
  }),parallel)
 };
}
