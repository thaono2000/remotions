import {insist,safeId} from './core.mjs';
import {tokens} from './factory-core.mjs';
import {phraseFrame} from './v3-motion.mjs';

const full=['hook','conflict','setup','explanation','escalation','twist','payoff','outro'];
const pilot=['hook','explanation','payoff'];
export function storyInstructions(req){
 const phases=req.minutes===.75?pilot:full;
 const starts=phases.map((kind,i)=>({kind,group:'G0'+(i+1),title:'English chapter title'}));
 const example={role:'owner',goal:'concrete choice',phases:starts,
  setup:{group:starts[1].group,quote:'early joke'},
  decision:{group:starts.find(p=>p.kind==='payoff').group,quote:'actual choice'},
  payoff:{group:starts.at(-1).group,quote:'transformed callback'},
  cues:[{group:starts[1].group,quote:'unique spoken words',sound:'paper rustle'}]};
 return [
  'Required script.story alongside script.groups. Replace examples with original topic-specific values and actual group IDs: '+JSON.stringify(example),
  'Give each of these phases its own starting group in this exact order: '+phases.join(', ')+'. Start hook at the first group. Use short English YouTube chapter titles. Additional groups inherit the current phase. Allocate time by story need. Do not pad a pilot.',
  'Introduce one fictional affected character and concrete goal within the first 30 seconds. Reserve role host exclusively for news-host and always use it for the presenter. Use a different stable role for the affected character. Stage an obstacle, a choice and its consequence. Return to that character before the outro. Show them on screen in both setup and decision groups and change their pose at the consequence. Give the host a dry reaction.',
  'setup is an early joke or visual motif. decision is what the character actually chooses in the payoff phase. payoff is a later transformed callback in payoff or outro. Use exact, case-sensitive excerpts from the indicated English groups, 3–160 characters each. Setup must precede the payoff phase. Do not invent quotes for real people.',
  ({light:'Use a subtle, understated callback.',balanced:'Use one visual running joke with a changed meaning at the end.',high:'Escalate a running joke once in the middle, then subvert it at the end.'})[req.humor],
  'Plan up to six optional sound cues with unique short narration anchors, or use an empty array. Reserve a brief pause before the punchline in the Ryan direction. Never read sound cues aloud.'
 ].join('\n');
}

// How the script should sound. Facts, the signature and the story rules win over
// all of this; the opening lines that were considered are kept for the review.
export function writingRules(req){
 const short=req.minutes===.75;
 return {
  signature: 'The channel signature is fixed. The first group always starts with What—WHAT?!, then speaks the chosen opening line, then says exactly: Alright, let\'s cure that brain rot. Never drop, shorten, reword or move either part, whatever the rules below say.',
  opening: 'Opening: write 10 different candidates for the puzzle line between What—WHAT?! and Alright. Each has fewer than 12 words and uses a number, a question or a warning that the ledger fully supports. Score each from 1 to 10 for how much a viewer needs the answer, and speak the strongest one unchanged. Return all ten, best first, as script.story.openings:[{line,score,reason}] with the reason in Vietnamese. Never exaggerate to raise a score.',
  jobs: 'Give each part of the story one job. The hook only opens the question. The '+(short?'explanation':'middle')+' only shows the problem through what it costs or changes for the affected character. The payoff only answers it, with something the viewer can use or retell. Move any sentence that does a second job, or cut it.',
  ear: 'Write for the ear: short sentences, one idea in each, usually under 14 words. Use everyday words, contractions and active verbs. No essay phrases such as "in conclusion", "it is important to note" or "in today\'s world". Read every sentence aloud in your head and rewrite any that trips the tongue: stacked names, several numbers together, long noun chains or repeated sounds. Write the vi field the same way, as natural spoken Vietnamese. The direction field is one short note on delivery, such as "Brisk, conversational American English with dry understatement" or "Matter-of-fact, lightly wry on the last word". Ryan keeps his usual voice even for the signature: never ask for shouting, a startled or high voice, imitation, long pauses or slow reading.',
  pictures: 'Plan the pictures sentence by sentence: what is seen, close or wide or large text, and how long. '+(short?'Change the picture, framing or pose about every 3 seconds.':'Change the picture, framing or pose about every 3 to 5 seconds.')+' Existing artwork, cuts and pose changes count; the image limit does not change.',
  ending: short?'Ending: the last sentence completes the answer and leads straight back into the opening puzzle line, so a replay feels continuous. It must still be a complete sentence. No goodbye, no thanks for watching and no request to follow or subscribe.':'Ending: finish on the transformed callback to the opening question. No goodbye and no thanks for watching.'
 };
}
export const writingInstructions=req=>Object.values(writingRules(req)).join('\n');

export function validateStory(script,minutes=null){
 const {groups,story}=script;
 if(story===undefined&&minutes===null)return; // Saved drafts predating story direction.
 insist(story&&Array.isArray(story.phases),'Missing script.story and phases');
 const isPilot=minutes===null?story.phases.length===pilot.length:minutes===.75;
 const expected=isPilot?pilot:full;
 const position=id=>groups.findIndex(g=>g.id===id);
 const short=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\r\n]/.test(s);
 safeId(story.role);
 insist(story.role!=='host'&&short(story.goal,200),'Expected an affected character and goal');
 insist(story.phases.length===expected.length,'Expected phases '+expected.join(', '));
 let last=-1;
 for(const [i,p] of story.phases.entries()){
  const at=position(p?.group);
  insist(p?.kind===expected[i]&&at>last&&(i||at===0)&&short(p.title,70),'Invalid phase start or title for '+expected[i]);
  last=at;
 }
 insist(Array.isArray(story.cues)&&story.cues.length<=6&&story.cues.every(c=>short(c?.sound,80)),'Invalid story sound cues');
 for(const item of [story.setup,story.decision,story.payoff,...story.cues]){
  const g=groups[position(item?.group)];
  insist(g&&short(item.quote,160)&&item.quote.trim().length>=3&&g.en.includes(item.quote),'Story excerpt must quote the narration in '+item?.group);
 }
 const start=position(story.phases.find(p=>p.kind==='payoff').group);
 const outro=story.phases.find(p=>p.kind==='outro');
 insist(position(story.setup.group)<start&&position(story.decision.group)>=start&&
  (!outro||position(story.decision.group)<position(outro.group))&&position(story.payoff.group)>=start&&
  story.setup.quote!==story.payoff.quote&&story.decision.quote!==story.payoff.quote,'Set up the callback early, decide in payoff and bring back the motif in payoff or outro');
}

export function phaseStarts(plan,story){
 const clips=plan.scenes.flatMap(s=>s.audio.map(a=>({...a,from:s.from+a.from})));
 return story.phases.map(p=>{
  const clip=clips.find(c=>c.id===p.group);
  insist(clip,'Missing phase audio '+p.group);
  return {...p,from:clip.from};
 });
}

export function storyReport(plan,script,words,shots){
 const {story}=script;
 const warnings=[],issues=[];
 let panelStart=null,composition='',repeats=0;
 for(const shot of shots){
  const start=shot.intervals[0].at;
  if(shot.panels.length&&!shot.acting){
   panelStart??=start;
   if(shot.end-panelStart>=15){
    warnings.push({at:panelStart,message:'Bảng nối tiếp ít nhất 15 giây. Thử cắt sang hành động của nhân vật.'});
    panelStart=null;
   }
  }else panelStart=null;
  const next=JSON.stringify([shot.setting,shot.framing]);
  repeats=composition===next?repeats+1:1;
  composition=next;
  if(repeats===4&&shot.framing.length)warnings.push({at:start,message:'Bốn cảnh liên tiếp cùng bố cục. Cân nhắc góc nhìn của người nghe hoặc cận cảnh đạo cụ.'});
 }
 if(!story)return {warnings,issues};
 const phases=phaseStarts(plan,story);
 const open=shots[0];
 const spoken=words[open.group];
 const double=spoken.flatMap(w=>tokens(w.word).map(token=>({token,at:w.start}))).slice(0,2);
 if(double.length!==2||double.some(w=>w.token!=='what')){
  warnings.push({at:0,message:'Nghe lại hai tiếng What đầu tiên. Bản nhận dạng chưa ghi đủ cả hai.'});
 }else{
  const hit=open.intervals.find(t=>t.cast.some(([role,pose])=>role==='host'&&/surpris/i.test(pose)));
  if(!hit||Math.abs(hit.at-double[1].at)>.2)issues.push({group:open.group,scene:open.scene,beat:open.beat,at:0,
   kind:'reaction',message:'Time the surprised Host pose to the second What using wordOffset 1. Start in a different pose.'});
 }
 const visible=t=>t.cast.some(([role])=>role===story.role);
 const first=shots.flatMap(s=>s.intervals).find(visible);
 if(first?.at>30)warnings.push({at:first.at,message:'Nhân vật chính xuất hiện sau 30 giây. Đưa mục tiêu của họ vào phần mở đầu.'});
 for(const group of [story.setup.group,story.decision.group]){
  const related=shots.filter(s=>s.group===group);
  const shot=related[0];
  if(!related.some(s=>s.intervals.some(visible)))issues.push({group,scene:shot.scene,beat:shot.beat,at:shot.intervals[0].at,
   kind:'reaction',message:'Show the affected character '+story.role+' in '+group+' using the existing identity.'});
  else if(group===story.decision.group&&!related.some(s=>s.reactions.includes(story.role)))
   warnings.push({at:shot.intervals[0].at,message:'Kiểm tra phản ứng của '+story.role+' khi đưa ra quyết định. Chưa có đổi pose trong nhóm này.'});
 }
 const cues=story.cues.map(c=>{
  const scene=plan.scenes.find(s=>s.audio.some(a=>a.id===c.group));
  const clip=scene.audio.find(a=>a.id===c.group);
  let at=null;
  try{at=(scene.from+clip.from+phraseFrame(c.quote,words[c.group],0,clip.duration))/30}
  catch{warnings.push({at:(scene.from+clip.from)/30,message:'Chưa định vị được âm thanh “'+c.sound+'”. Kiểm tra lời đọc '+c.group+'.'})}
  return {...c,at:at===null?null:Number(at.toFixed(2))};
 });
 return {phases,cues,warnings,issues};
}
