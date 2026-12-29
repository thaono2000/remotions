import {insist,safeId} from './core.mjs';
import {requireVietnamese,tokens} from './factory-core.mjs';
import {phraseFrame} from './v3-motion.mjs';

const full=['hook','conflict','setup','explanation','escalation','twist','payoff','outro'];
const pilot=['hook','explanation','payoff'];
// An episode stays open: it offers theories drawn from the news, not a verdict.
export const theoryRange=minutes=>minutes===null?[1,4]:minutes<5?[1,2]:minutes<12?[2,3]:[2,4];
// Ryan's finished recordings run at 167 to 168 words a minute, pauses included.
export const PACE=167,wordsFor=minutes=>Math.round(minutes*PACE);
// The writer, the checks and the review page name a ledger claim by its place.
export const numbered=claims=>claims.map((c,i)=>({id:'CLAIM-'+(i+1),...c}));
export function storyInstructions(req){
 const phases=req.minutes===.75?pilot:full;
 const starts=phases.map((kind,i)=>({kind,group:'G0'+(i+1),title:'English chapter title'}));
 const told=starts.find(p=>p.kind==='explanation').group,[least,most]=theoryRange(req.minutes);
 const example={role:'owner',goal:'concrete choice',phases:starts,
  setup:{group:starts[1].group,quote:'early joke'},
  stakes:{group:starts[0].group,quote:'the spoken sentence that says what the character loses, and by when',vi:'its meaning in Vietnamese'},
  decision:{group:starts.find(p=>p.kind==='payoff').group,quote:'actual choice'},
  price:{group:starts.find(p=>p.kind==='payoff').group,quote:'the spoken sentence that shows what the choice costs or saves',vi:'its meaning in Vietnamese'},
  answer:{group:starts.at(-1).group,quote:'the spoken sentence that says which explanation fits best',vi:'its meaning in Vietnamese'},
  payoff:{group:starts.at(-1).group,quote:'transformed callback'},
  ...(req.minutes>=5?{turns:[{group:starts[2].group,quote:'the spoken sentence in which something new goes wrong for the character',vi:'its meaning in Vietnamese'}]}:{}),
  theories:[{id:'T1',from:'C1',group:told,quote:'the spoken sentence that presents the theory',clues:[{claim:'CLAIM-3',group:told},{claim:'CLAIM-8',group:told}],
   doubt:{group:told,quote:'the spoken words that say what does not fit',vi:'its meaning in Vietnamese'}}],
  openings:[{line:'a possible opening line',vi:'its meaning in Vietnamese',score:9,reason:'why, in Vietnamese'}],
  cues:[{group:starts[1].group,quote:'unique spoken words',sound:'paper rustle'}]};
 return [
  'Required script.story alongside script.groups. Replace examples with original topic-specific values and actual group IDs: '+JSON.stringify(example),
  'Give each of these phases its own starting group in this exact order: '+phases.join(', ')+'. Start hook at the first group. Use short English YouTube chapter titles. Additional groups inherit the current phase. Allocate time by story need. Do not pad a pilot.',
  'Introduce one fictional affected character and concrete goal within the first 30 seconds. Reserve role host exclusively for news-host and always use it for the presenter. Use a different stable role for the affected character. Stage an obstacle, a choice and its consequence. Return to that character before the outro. Show them on screen in both setup and decision groups and change their pose at the consequence. Give the host a dry reaction.',
  'setup is an early joke or visual motif. decision is what the character actually chooses in the payoff phase. payoff is a later transformed callback in payoff or outro. Use exact, case-sensitive excerpts from the indicated English groups, 3–160 characters each. Setup must precede the payoff phase. Do not invent quotes for real people.',
  'stakes, price and answer are exact spoken English excerpts of 3 to 200 characters with their meaning in natural Vietnamese in vi. stakes stands in '+(req.minutes===.75?'the hook or the explanation':'the hook or the conflict')+'; price stands in the payoff phase or later, and so does answer, before the last question. answer contains a word that marks it as a judgement: fits best, my bet, I lean, probably, might, theory.',
  ...(req.minutes>=5?['turns lists the new troubles of the character in spoken order, each an exact spoken English excerpt of 3 to 200 characters in a group of its own, with its meaning in natural Vietnamese in vi. From the first group to the choice in the payoff there are never more than about '+Math.round(TURN_GAP/PACE*10)/10+' minutes, '+TURN_GAP+' planned words, without one. The first stands no later than the setup phase and the last before the payoff phase.']:[]),
  'theories lists the '+least+' to '+most+' theories of the episode in spoken order, T1 first. from names the settled theory that it tells. quote is the exact spoken sentence that presents the theory, 200 characters at most, with a word that marks it as one: theory, maybe, perhaps, might, could, what if. clues names 2 to 4 of its ledger claims by their CLAIM number, at least one of kind fact or context; the group of a clue speaks it and cites one of its sources. doubt quotes the exact spoken words that say what does not fit or is unproven, in the same group or a later one, with their meaning in natural Vietnamese in vi.',
  'Also at the top level return thumbnail: {"text":"the two to four English words on the thumbnail","vi":"their meaning in Vietnamese","sceneVi":"one Vietnamese sentence: who is seen, what is happening to them"}. thumbnailConcept describes the same picture in English.',
  'Beside title, at the top level of the answer, return titleVi: the meaning of the English title in one line of natural Vietnamese. The producer approves the script from the Vietnamese, so titleVi and every vi and reason must be clear without the English.',
  ({light:'Use a subtle, understated callback.',balanced:'Use one visual running joke with a changed meaning at the end.',high:'Escalate a running joke once in the middle, then subvert it at the end.'})[req.humor],
  'Plan up to six optional sound cues with unique short narration anchors, or use an empty array. Reserve a brief pause before the punchline in the Ryan direction. Never read sound cues aloud.'
 ].join('\n');
}

// How the script should sound. Facts, the signature and the story rules win over
// all of this; the opening lines that were considered are kept for the review.
export function writingRules(req,stage=false){
 const short=req.minutes===.75,[least,most]=theoryRange(req.minutes);
 return {
  signature: 'The channel signature is fixed. The first group always starts with What—WHAT?!, then speaks the chosen opening line, then says exactly: Alright, let\'s cure that brain rot. Never drop, shorten, reword or move either part, whatever the rules below say.',
  theories: 'This episode stays open. It never hands down a verdict as if it were proven, though its narrator says at the end which theory fits best: it lays out verified facts as clues and offers '+(short?'one theory, or two if each fits in one sentence,':least+' to '+most+' theories')+' that a sharp viewer could draw from them. A theory is a bold, specific explanation inferred from at least two ledger claims: odd timing, who gains, a rule that does less or more than it says, something nobody has explained. Start from the facts and ask what they could mean together; never pick a theory first and look for support. The clues come first and the theory is what they add up to. Tell each one in this rhythm: the odd detail, the clues that go with it, each with what it changes, the theory in one daring sentence, then what does not fit. The viewer follows a piece of reasoning, never a list of facts. The sentence right before a theory must not already say it, and no single clue may either. Make the viewer want to argue with it. '+(short?'In this short format the first clue is heard within the first 35 words, by about second 12, the affected character gets three or four short sentences in all, and the theory stands in the middle of the script, not at the end. ':'In this long format the first group already shows the odd detail behind the best theory, as a question that stays open, and the first theory is told within the first quarter of the episode. Each theory goes further than the one before or turns it around. ')+'Say aloud in the same sentence that it is a theory'+(stage?'':', and show it: one beat title in that group is THEORY, or THEORY 1 and so on when there are several, with at most five more words')+'. A fact and a theory never share a sentence. State a fact exactly as firmly as its source does, and a theory only as a possibility. Never invent a clue, document, witness or leak.',
  limits: 'Limits of a theory: it explains how a decision, rule, product, market or timing works. Never say or hint that a named or identifiable person, company, office or group committed a crime, took a bribe, lied or runs a secret plot; such an accusation appears only when a cited source reports it, as that report, with who says it and the reply. Never explain events by anyone\'s religion, ethnicity, nationality, sex or another such trait. No theories about medicine or vaccines, about a rigged vote, or that a death, attack, disaster or abuse was staged or planned. When the topic itself is war, death, disaster, abuse or the safety of children, use only explanations that a cited source raises, soberly and without jokes. No slogans such as "the truth they hide" or "wake up". The title, description and thumbnail state only what the ledger supports, or ask; they never state a theory as a fact.',
  opening: 'Opening: write 10 different versions of the puzzle line between What—WHAT?! and Alright. Each has fewer than 12 words and uses a number, a question or a warning that the ledger fully supports. Each points at the odd detail behind the best theory and never tells the theory itself. The verified facts raise the puzzle and do not settle it; never promise proof or a verdict. Score each from 1 to 10 for how much a viewer needs to know more, and speak the strongest one unchanged. Return all ten, best first, as openings in the story: [{line,vi,score,reason}], where vi is the meaning of the line and reason says why it holds a viewer, both in Vietnamese. Never exaggerate to raise a score.',
  stakes: 'Stakes: the story is about a person the viewer could be, not about an institution. '+(short?'The first two sentences after the signature say':'The first group after the signature says')+' what this changes in ordinary life: a bill, a pay cheque, a job, a home, food, medicine, a trip, a phone, a family plan. Take that link from the ledger; if the ledger has none, let the fictional character carry it and never present it as news. The character can lose something that hurts and cannot be put right next week, such as the savings behind a shop, a job, a home, a promised operation, a last season. A delay, an awkward talk, a wrong form or a hard choice between two boxes is no stake. Say the loss in plain words with a deadline, all of it clearly fictional. '+(short?'':'Trouble: every one to two minutes something new goes wrong for the character, and each time it is worse or of another kind: money is gone, a helper leaves, a door closes, a promise breaks, the easy way out disappears. It happens in the scene, to the person or to a thing, because of what they just did or because of a verified fact, and it changes what they can still do. A new fact, a new question or a worried look alone is no trouble. Between two troubles the character tries something. ')+'At the end the choice costs something visible, even when it was right. On tragedy the real people are the stakes: invent no loss beside theirs.',
  firm: 'Firm voice: say a corroborated fact plainly, without its source, also when one major news agency alone reports it; every source is listed in the description. Name a source aloud only when the claim is somebody\'s own statement, when sources disagree, or when the report itself is the news, and then once for everything that follows from it. Never drop who said it when it is an accusation, a motive or a number that nobody else confirms. Say what is not known once, where it matters, as a turn of the story, not as an excuse after every fact; the doubt of a theory is its only disclaimer. At most '+brakeLimit(wordsFor(req.minutes))+' sentences of the whole narration name a source or say that something is unknown or unproven. Never add "this is not advice" or "this proves nothing".',
  packaging: 'Title and thumbnail: somebody who knows nothing about the topic understands in one second what happened to whom. The thumbnail shows one large face or figure in the middle of an event, with one thing that is going wrong or changing, and two to four words that name the thing or the consequence. It never only asks, as in WHO SAYS NO?, never shows only an object beside a presenter, and never repeats the title: the picture raises a feeling and the title says what it is about. Use no abbreviation, name of a law or trade term that a passer-by would not use. Promise nothing that the episode does not show.',
  jobs: 'Give each part of the story one job. '+(short?'hook: the strangest verified fact, the question it raises and what it costs the affected character. explanation: the clues, the theory they add up to and what does not fit. payoff: which explanation fits best and why, what the character does and what it costs.':'hook: the strangest verified fact and the question it raises. conflict: the official explanation, told fairly, and the detail it leaves open. setup: the affected character starts to collect clues, because not knowing costs them something. explanation: the first theory. escalation: a bolder theory. twist: a verified fact that upsets the favourite theory. payoff: what the character does, and what it costs or saves. outro: the callback, the answer to the opening puzzle as far as the clues carry it, and the question the viewer takes away.')+' Move any sentence that does a second job, or cut it.',
  ear: 'Write for the ear: short sentences, one idea in each, usually under 14 words. Use everyday words, contractions and active verbs. No essay phrases such as "in conclusion", "it is important to note" or "in today\'s world". Read every sentence aloud in your head and rewrite any that trips the tongue: stacked names, several numbers together, long noun chains or repeated sounds. Write the vi field the same way, as natural spoken Vietnamese. The direction field is one short note on delivery, such as "Brisk, conversational American English with dry understatement" or "Matter-of-fact, lightly wry on the last word". Ryan keeps his usual voice even for the signature: never ask for shouting, a startled or high voice, imitation, long pauses or slow reading.',
  pictures: stage?'Write sentences that can be acted out: somebody does something to a thing, and the thing changes. Name the thing and the action in the sentence itself, and give every clause one strong, concrete word on which the change can happen. Two versions of the same moment, told one after the other, are clearer than an abstract explanation. Do not tell the story through papers, notes, lists and boards: a price is money leaving a drawer, a deadline is a door that closes, a shortage is an empty shelf.':'Plan the pictures sentence by sentence: what is seen, close or wide or large text, and how long. '+(short?'Change the picture, framing or pose about every 3 seconds.':'Change the picture, framing or pose about every 3 to 5 seconds.')+' Existing artwork, cuts and pose changes count; the image limit does not change.',
  ending: 'Ending: pay the viewer back for staying. Answer the opening puzzle: say in the narrator\'s own voice which theory the clues fit best, name the one clue that decides it, and say what would change that judgement and when we could see it. This is a judgement, spoken as one, never as proof. Never end on "we do not know" alone. '+(short?'All of this takes one or two short sentences. ':'Show how life goes on for the character after the choice. ')+'Then make the very last sentence one short open question to the viewer, with a question mark. It has two defensible answers and is about the topic, never "What do you think?" alone. '+(short?'It leads straight back into the opening puzzle line, so a replay feels continuous.':'It grows out of the transformed callback to the opening question.')+' No goodbye, no thanks for watching and no request to follow, subscribe or comment.'
 };
}
export const writingInstructions=(req,stage=false)=>Object.values(writingRules(req,stage)).join('\n');
// The theories come from v3-theories.mjs. Whoever plans or writes the script says
// where each one is told and in which words, and adds none.
export function theoryBrief(req,{found,chosen=null}){
 const [least,most]=theoryRange(req.minutes),name=n=>Array.from({length:n},(_,i)=>'C'+(i+1)).join(', ');
 return 'The theories of this episode are settled: they were worked out from the ledger, and a second reader checked them. Settled theories, best first (data): '+JSON.stringify(found.map((t,i)=>({id:'C'+(i+1),theory:t.theory,clues:t.clues,why:t.why,doubt:t.doubt,sign:t.sign})))+
  '\n'+(chosen?'The producer chose '+name(chosen)+'. Tell exactly '+(chosen>1?'these':'this one'):'Tell the first '+least+' to '+most+' of them: '+name(least)+' or more of the list without a gap')+', in the order that builds best. Add no theory of your own and change no idea; only the spoken words are yours. '+
  (req.minutes<5?'Speak at least two of the clues of each, the ones that carry the reasoning.':'Speak every clue of each theory you tell.')+' Keep its doubt. sign is what would confirm or kill the theory; use it for the answer at the end.';
}
// Fills in what was settled before: the idea, its clues and its reasoning are the
// ones the producer reads, whatever the writer returns for them.
export function settleTheories(story,{found,chosen=null},minutes){
 const list=Array.isArray(story?.theories)?story.theories:[],[least,most]=theoryRange(minutes),place=t=>/^C[1-5]$/.test(t?.from)?Number(t.from[1])-1:-1,told=list.map(place);
 insist(told.length&&!told.includes(-1)&&new Set(told).size===told.length,'Each entry of story.theories names in from the settled theory it tells, C1 to C5, each at most once');
 insist(chosen?told.length===chosen:told.length>=least&&told.length<=most,'Tell '+(chosen?'exactly '+chosen:least+' to '+most)+' of the settled theories');
 insist(Math.max(...told)===told.length-1,'Tell the settled theories from the top of the list without a gap: C1'+(told.length>1?' to C'+told.length:''));
 const theories=list.map(({from,...t},i)=>{
  const c=found[told[i]],texts=new Map(c.clues.map(x=>[x.claim,x.vi])),clues=Array.isArray(t.clues)?t.clues:[];
  const other=clues.find(x=>!texts.has(x?.claim));insist(!other,'T'+(i+1)+' may use only the clues of '+from+': '+[...texts.keys()].join(', '));
  insist(minutes<5||clues.length===texts.size,'T'+(i+1)+' must speak every clue of '+from+': '+[...texts.keys()].join(', '));
  return {...t,theory:c.theory,vi:c.vi,clues:clues.map(x=>({claim:x.claim,group:x.group,vi:texts.get(x.claim)}))};
 });
 return {...story,theories,candidates:found.map((t,i)=>({...t,claims:t.clues.map(x=>x.claim),used:told.includes(i)?list[told.indexOf(i)].id:null}))};
}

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

// Spoken words that hold a story back: naming a source, or saying again that
// something is unknown. One sentence counts once.
const sourced=/\b(?:according to|reportedly|allegedly|(?:says?|said|told|reports?|reported|writes?|wrote|claims?|claimed) (?:that|it|he|she|they|the|its|his|her)\b|(?:Reuters|CBS|CNN|BBC|AFP|AP|CNBC|Bloomberg|NPR|Axios|Times|Post|Journal|Guardian)(?: News)?(?: and [A-Z]\w+)? (?:says?|said|reports?|reported))/i;
const disclaimed=/\b(?:does(?:n['’]t| not) prove|not (?:a )?proof|(?:we|nobody|no one) (?:still )?(?:do(?:es)?n['’]t|do(?:es)? not) (?:yet )?know|nobody knows|not (?:yet )?(?:known|confirmed|verified)|(?:has|have)(?:n['’]t| not) (?:been )?(?:verified|confirmed)|unverified|unconfirmed|unclear|is(?:n['’]t| not) advice|no evidence|remains? (?:an )?open|(?:could|can)(?:n['’]t|not| not) (?:verify|confirm|tell|say for sure))/i;
export const brakeLimit=words=>Math.max(2,Math.round(words/200));
export function brakes(groups){
 return groups.flatMap(g=>(g.en.match(/[^.!?]+[.!?]+["'”’)\]]*|[^.!?]+$/g)??[]).map(s=>s.trim()).filter(s=>sourced.test(s)||disclaimed.test(s)).map(sentence=>({group:g.id,sentence})));
}

// A theory is an inference the narration labels as one. It rests on ledger claims
// that its groups speak and cite, and the script says what speaks against it.
const marked=/\b(?:theor(?:y|ies)|maybe|perhaps|might|could|possibl[ey]|probably|what if|suppose|suspect\w*|speculat\w*|hunch|guess\w*)\b|\?/i;
export function validateTheories(script,{claims=null,minutes=null,ending=true}={}){
 const {groups,story}=script,list=story?.theories,[least,most]=theoryRange(minutes),ledger=claims&&new Map(numbered(claims).map(c=>[c.id,c]));
 const at=id=>groups.findIndex(g=>g.id===id),line=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\r\n]/.test(s);
 const spoken=(x,name)=>insist(groups[at(x?.group)]&&line(x.quote,200)&&groups[at(x.group)].en.includes(x.quote),name+' must quote the English narration of '+x?.group+' word for word');
 insist(Array.isArray(list)&&list.length>=least&&list.length<=most,'story.theories needs '+least+' to '+most+' theories');
 let last=0;
 list.forEach((t,i)=>{
  const name='Theory T'+(i+1);
  insist(t?.id==='T'+(i+1)&&line(t.theory,400)&&line(t.vi,500),name+' needs its ID, one English sentence and the Vietnamese meaning');
  spoken(t,name);insist(at(t.group)>=last,'List the theories in spoken order');last=at(t.group);
  insist(marked.test(t.quote),name+' must sound like a theory: say theory, maybe, perhaps, might, could or what if in its quote');
  insist(Array.isArray(t.clues)&&t.clues.length>=2&&t.clues.length<=4&&new Set(t.clues.map(c=>c?.claim)).size===t.clues.length,name+' needs 2 to 4 different clues');
  for(const c of t.clues){
   const told=groups[at(c.group)],claim=ledger?.get(c.claim);
   insist(told&&/^CLAIM-\d+$/.test(c.claim)&&line(c.vi,500),'Each clue of '+name+' needs a CLAIM number, its group and the Vietnamese meaning');
   if(ledger)insist(claim,name+' names a claim that is not in the ledger: '+c.claim);
   if(ledger)insist(claim.sourceIds.some(id=>told.sourceIds?.includes(id)),c.group+' speaks '+c.claim+' and must cite one of its sources: '+claim.sourceIds.join(', '));
  }
  if(ledger)insist(t.clues.some(c=>['fact','context'].includes(ledger.get(c.claim).kind)),name+' needs at least one clue of kind fact or context');
  spoken(t.doubt,'The doubt of '+name);
  insist(at(t.doubt.group)>=at(t.group)&&t.doubt.quote!==t.quote&&line(t.doubt.vi,500),'The doubt of '+name+' follows the theory and needs the Vietnamese meaning');
 });
 requireVietnamese(list.flatMap(t=>[t.vi,t.doubt.vi,...t.clues.map(c=>c.vi)]));
 if(ending)insist(/\?["'”’)\]]*$/.test(groups.at(-1).en.trim()),'End the last group with one open question to the viewer');
}

// Something new goes wrong every one to two minutes. The words of the groups tell
// the time; a little more than two minutes is allowed, since groups are long.
export const TURN_GAP=370;
export function validateTurns({groups,story},minutes,words=g=>tokens(g.en).length){
 if(!(minutes>=5))return;
 const at=id=>groups.findIndex(g=>g.id===id),line=(s,max)=>typeof s==='string'&&s.trim().length>=3&&s.length<=max&&!/[\r\n]/.test(s),start=kind=>at(story.phases.find(p=>p.kind===kind)?.group);
 insist(Array.isArray(story.turns)&&story.turns.length,'Add story.turns: the new troubles of the character');
 const begin=groups.reduce((all,g)=>[...all,all.at(-1)+words(g)],[0]);let last=-1,from=0;
 for(const t of story.turns){
  const i=at(t?.group);insist(i>=0&&line(t.quote,200)&&groups[i].en.includes(t.quote)&&line(t.vi,400),'Each of story.turns must quote the English narration of '+t?.group+' word for word and give its Vietnamese meaning');
  insist(i>last&&i<start('payoff'),'List story.turns in spoken order, one in a group, all before the payoff phase');
  insist(begin[i]-from<=TURN_GAP,'Nothing goes wrong for '+(begin[i]-from)+' words before '+t.group+'; add a trouble so that there are at most '+TURN_GAP);last=i;from=begin[i];
 }
 insist(at(story.turns[0].group)<=start('setup'),'The first of story.turns stands no later than the setup phase');
 const end=begin[start('payoff')];insist(end-from<=TURN_GAP,'Nothing goes wrong for '+(end-from)+' words before the payoff phase; add a trouble so that there are at most '+TURN_GAP);
 insist(new Set(story.turns.map(t=>t.quote)).size===story.turns.length,'Every one of story.turns is another sentence');
 requireVietnamese(story.turns.map(t=>t.vi));
}

// What keeps a viewer: a loss that hurts, a choice that costs, an answer at the end.
// Asked of a new script only; earlier drafts have none of the three.
export function validateReward({groups,story}){
 const at=id=>groups.findIndex(g=>g.id===id),line=(s,max)=>typeof s==='string'&&s.trim().length>=3&&s.length<=max&&!/[\r\n]/.test(s),start=kind=>at(story.phases.find(p=>p.kind===kind)?.group);
 for(const name of ['stakes','price','answer']){
  const x=story[name];insist(groups[at(x?.group)]&&line(x.quote,200)&&groups[at(x.group)].en.includes(x.quote)&&line(x.vi,400),'story.'+name+' must quote the English narration of '+x?.group+' word for word and give its Vietnamese meaning');
 }
 const early=story.phases.length===pilot.length?start('payoff'):start('setup');
 insist(at(story.stakes.group)<early,'Say what the character can lose early: story.stakes belongs before '+groups[early].id);
 for(const name of ['price','answer'])insist(at(story[name].group)>=start('payoff'),'story.'+name+' belongs in the payoff phase or later');
 insist(new Set(['stakes','price','answer','decision'].map(k=>story[k].quote)).size===4,'stakes, decision, price and answer are four different sentences');
 insist(!story.answer.quote.trim().endsWith('?')&&(marked.test(story.answer.quote)||/\b(?:fits? best|best fit|bet|lean)\b/i.test(story.answer.quote)),'story.answer says which explanation fits best, as a judgement: fits best, my bet, I lean, probably or might');
 requireVietnamese(['stakes','price','answer'].map(k=>story[k].vi));
}
export function validateThumbnail({title,thumbnail:t}={}){
 const line=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\r\n]/.test(s);
 insist(line(t?.text,40)&&line(t.vi,200)&&line(t.sceneVi,500),'Add thumbnail beside title: text, its Vietnamese meaning in vi and the picture in sceneVi');
 const own=tokens(t.text),said=new Set(tokens(title));
 insist(own.length>=2&&own.length<=4,'The thumbnail text has '+own.length+' words; use 2 to 4');
 insist(own.some(w=>!said.has(w)),'The thumbnail text only repeats the title');
 insist(!/^(?:who|what|why|how|when|where|which)\b/i.test(t.text.trim()),'The thumbnail text must name what happens, not only ask');
 requireVietnamese([t.vi,t.sceneVi]);
}

// Asked of a new script only. The producer reads these beside it before anything
// is drawn, so each one needs its Vietnamese.
export function validateNewStory({titleVi,story}={}){
 const line=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\r\n]/.test(s),{openings}=story??{};
 insist(line(titleVi,300),'Add titleVi beside title: the meaning of the English title in one Vietnamese line');
 insist(Array.isArray(openings)&&openings.length===10,'story.openings needs exactly ten lines');
 openings.forEach((x,i)=>insist(line(x?.line,200)&&line(x.vi,300)&&line(x.reason,1000)&&Number.isFinite(x.score),'Opening '+(i+1)+' needs line (200 characters at most), its meaning in vi, a number in score and a reason'));
 try{requireVietnamese([titleVi,...openings.flatMap(x=>[x.vi,x.reason])])}
 catch{throw Error('Write titleVi and every vi and reason of story.openings in Vietnamese with full diacritics')}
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
