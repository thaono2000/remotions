import {insist,safeId,validateScript} from './core.mjs';
import {validateBrief} from './daily-news.mjs';
import {preferredDomain,outlet} from './news.mjs';
export const PLATFORMS=['Google','YouTube','X','TikTok','Truth Social','Reddit','News'];
export const APPROVAL_TEXT='I reviewed the complete script, actual artwork, Ryan audio, visual preview and rights, and approve production of this exact package.';
const text=(s,max)=>{insist(typeof s==='string'&&s.trim(),'Missing text');insist(s.length<=max,'Text has '+s.length+' of '+max+' characters: '+s.slice(0,60));return s.trim()};
export function request(b){
 const dailyBrief=b.dailyBrief?validateBrief(b.dailyBrief):null;
 insist(!dailyBrief||dailyBrief.title.trim()===b.keyword.trim(),'Daily brief keyword mismatch');
 return {engineVersion:3,...(dailyBrief?{dailyBrief}:{}),...(b.preferredPublisher?{preferredPublisher:preferredDomain(b.preferredPublisher)}:{}),keyword:text(b.keyword,300),minutes:[.75,5,8,12,15,20].includes(Number(b.minutes))?Number(b.minutes):5,humor:['light','balanced','high'].includes(b.humor)?b.humor:'balanced',language:'English',reviewLanguage:'Vietnamese',voice:'Ryan',format:'16:9',market:'US',platforms:PLATFORMS,scriptApproval:true};
}
// Shared by the whole draft and by the parts of one that is written in chapters.
export function knownAssets(requested,catalog){
 insist(Array.isArray(requested)&&requested.length<=35,'Invalid missing asset list');
 const known=new Map(catalog.map(a=>[a.id,a]));
 for(const a of requested){safeId(a.id);insist(!known.has(a.id),'Duplicate asset '+a.id);insist(['character-cutout','background','prop'].includes(a.category),'Unsupported generated asset type');text(a.prompt,3000);
 insist(known.has(a.referenceId),'Missing actual reference '+a.referenceId);
 if(a.category==='character-cutout'){safeId(a.identity);safeId(a.pose);insist(a.identity!=='news-host','Reuse approved Host; never regenerate it');insist(['M-meme-cutout','R-illustrated','M-large-head'].includes(a.styleFamily),'Wrong style');const ref=known.get(a.referenceId);insist(ref.category==='character-cutout'||ref.category==='scene-composite'||ref.category==='scene-derived','Wrong reference category');if(ref.identity===a.identity)insist(ref.styleFamily===a.styleFamily,'Identity family drift')}
 known.set(a.id,a);
 }
 return known;
}
// Claude may mask a personal name. Ryan would read the mask aloud, so ask for the role.
const unmasked=x=>insist(!JSON.stringify(x).includes('***'),'Call a person by office or role instead of writing a placeholder such as ***');
export function validateGroupText(g,citable){text(g.en,3500);text(g.vi,4500);unmasked([g.en,g.vi]);text(g.direction,5000);insist(Array.isArray(g.sourceIds)&&g.sourceIds.length&&g.sourceIds.every(x=>citable.has(x)),'Every group requires source references')}
export function validateSceneBeats(s,known){
 unmasked(s);
 for(const g of s.groups){insist(Array.isArray(g.beats)&&g.beats.length&&g.beats.length<=20&&g.beats[0].phrase==='','First beat starts at 0');for(const b of g.beats){text(b.meaning,5000);insist(typeof b.phrase==='string'&&b.phrase.length<=180,'Invalid speech anchor');insist(known.has(b.background),'Missing background');for(const a of b.actors??[]){insist(known.has(a.asset),'Missing actor');if(a.pose)insist(known.has(a.pose.asset),'Missing pose')}for(const p of [...(b.props??[]),...(b.overlays??[])])insist(known.has(p.asset),'Missing prop/overlay');insist(b.motion&&Array.isArray(b.motion.actions),'Missing V3 semantic motion actions');for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')insist(known.has(a.asset),'Missing motion pose');if(a.kind==='prop-look'&&a.asset!==undefined)insist(known.has(a.asset),'Missing picture '+a.asset);if(a.kind==='walk')insist(Array.isArray(a.assets)&&a.assets.every(id=>known.has(id))&&known.has(a.endAsset),'Missing walk artwork')}}}
}
export function reserveHost(s,known){
 for(const g of s.groups)for(const b of g.beats)for(const a of b.actors??[])insist((a.role==='host')===(known.get(a.asset).identity==='news-host'),'Reserve host role for the approved presenter in '+g.id);
}
export function validateDraft(d,catalog){
 insist(d&&typeof d==='object','Draft object required');
 text(d.title,240);text(d.period,120);text(d.summary,6000);text(d.description,6000);text(d.thumbnailConcept,5000);unmasked([d.title,d.description]);
 insist(Array.isArray(d.sources)&&d.sources.length>=2&&d.sources.length<=40,'Need at least two dated sources');
 const ids=new Set(),hosts=new Set(),citable=new Set();
 for(const s of d.sources){safeId(s.id);insist(!ids.has(s.id),'Duplicate source ID');ids.add(s.id);if(s.verification?.status!=='metadata-only')citable.add(s.id);
 const u=new URL(s.url);insist(u.protocol==='https:'&&!u.username&&!u.password,'Public HTTPS source required');hosts.add(outlet(s.url));
 text(s.title,500);text(s.note,20000);text(s.publisher,300);insist(Number.isFinite(Date.parse(s.observedAt)),'Missing observation date');text(s.eventDate,120);
 insist(PLATFORMS.includes(s.platform),'Unknown source platform');insist(['primary','reporting','social','reference'].includes(s.kind),'Invalid source kind');
 }
 insist(hosts.size>=2&&d.sources.some(s=>s.kind==='primary'||s.kind==='reporting'),'Independent corroboration and factual source needed');
 insist(Array.isArray(d.coverage)&&d.coverage.length===PLATFORMS.length&&PLATFORMS.every(p=>d.coverage.filter(x=>x.platform===p).length===1),'Record coverage for every platform');
 for(const c of d.coverage){insist(['indexed','direct','unavailable'].includes(c.status),'Invalid coverage');text(c.note,20000);if(c.status!=='unavailable')insist(d.sources.some(s=>s.platform===c.platform),'Coverage without source')}
 const groups=validateScript(d.script);insist(groups.length<=80,'Too many narration groups');
 insist(/^What[—–-]\s*WHAT\?!/i.test(groups[0].en)&&/let['’]s cure that brain rot\b/i.test(groups[0].en),'Missing signature');
 if(d.script.story)insist(/^What—WHAT\?!/.test(groups[0].en)&&/Alright, let['’]s cure that brain rot\./.test(groups[0].en),'Keep the exact What—WHAT?! and Alright signature');
 for(const g of groups)validateGroupText(g,citable);
 insist(Array.isArray(d.lessons)&&d.lessons.length<=20,'Channel lessons required (empty if unavailable)');
 for(const l of d.lessons){insist(ids.has(l.sourceId),'Channel lesson lacks source');text(l.lesson,20000);text(l.limit,20000)}
 const known=knownAssets(d.assets,catalog);
 insist(Array.isArray(d.scenes)&&d.scenes.length>0&&d.scenes.length<=80,'Missing scenes');
 const sequence=d.scenes.flatMap(s=>s.groups.map(g=>g.id));insist(JSON.stringify(sequence)===JSON.stringify(groups.map(g=>g.id)),'Scene group order must match narration');
 for(const s of d.scenes)validateSceneBeats(s,known);
 const first=d.scenes[0].groups[0].beats[0];insist((first.actors??[]).some(a=>catalog.some(x=>x.id===a.asset&&x.identity==='news-host')),'Signature must use actual approved Host');
 if(d.script.story){
  insist(first.motion.template==='signature'&&first.actors.some(a=>a.role==='host'&&known.get(a.asset).identity==='news-host'),'Start with canonical host in signature');
  for(const s of d.scenes)reserveHost(s,known);
  const bare=unlabelledTheories(d.scenes,d.script.story.theories);insist(!bare.length,bare.map(p=>p.scene+': '+p.message).join(' | '));
 }
 return d;
}
// Later repairs cannot add artwork, so a new draft must already contain enough
// places. Checked for new drafts only; saved drafts keep their own review.
export function minimumSettings(minutes){return Math.min(10,3+Math.max(0,Math.ceil((minutes*60-60)/45)))}
// A stage stays for a whole group, so it needs fewer places than cuts do.
export const stagePlaces=minutes=>Math.max(2,Math.min(8,Math.round(minutes/2)+1));
// Scenes as they are planned: who and what is there and what happens. In stage
// mode the beats are directed later, with the finished pictures and the voice.
export function validateScenePlans(plans,{ids,known,story,minutes,stage=false}){
 insist(Array.isArray(plans)&&plans.length>=(stage&&minutes<5?1:2),'Missing scenes');
 const sceneIds=plans.map(s=>s?.id);sceneIds.forEach(safeId);insist(new Set(sceneIds).size===sceneIds.length,'Duplicate scene ID');
 insist(plans.every(s=>Array.isArray(s.groups)&&s.groups.length)&&JSON.stringify(plans.flatMap(s=>s.groups))===JSON.stringify(ids),'Scenes must contain every group once, in order');
 const places=new Set(),poses=new Set();
 for(const s of plans){
  insist(s.groups.length<=3,'At most three groups in '+s.id);text(s.staging,3000);
  insist(Array.isArray(s.backgrounds)&&s.backgrounds.length&&s.backgrounds.every(id=>['background','map','scene-composite','scene-derived'].includes(known.get(id)?.category)),'backgrounds of '+s.id+' must list real background IDs');
  for(const id of s.backgrounds)places.add(id);
  insist(Array.isArray(s.props)&&s.props.every(id=>known.has(id)),'Unknown prop in '+s.id);
  insist(Array.isArray(s.cast),'Missing cast of '+s.id);
  for(const c of s.cast){safeId(c.role);insist(Array.isArray(c.assets)&&c.assets.length&&c.assets.every(id=>known.get(id)?.category==='character-cutout'),'Unknown character artwork in '+s.id);
   insist(c.assets.every(id=>(c.role==='host')===(known.get(id).identity==='news-host')),'Reserve host role for the approved presenter in '+s.id);
   if(c.role===story.role)for(const id of c.assets)poses.add(id)}
  if(stage)insist(s.props.every(id=>['prop','document','vehicle'].includes(known.get(id).category)),'props of '+s.id+' must be objects');
 }
 // One or two places fewer than asked for never stop an episode with a stage.
 const need=stage?stagePlaces(minutes):minimumSettings(minutes);insist(places.size>=(stage?Math.ceil(need*.75):need),'Plan at least '+need+' different backgrounds; the scenes name '+places.size);
 for(const k of ['setup','decision'])insist(plans.find(s=>s.groups.includes(story[k].group))?.cast.some(c=>c.role===story.role),'Show '+story.role+' in the scene of '+story[k].group);
 const host=plans[0].cast.find(c=>c.role==='host');insist(host,'The first scene needs the approved host');
 if(stage){
  const look=re=>host.assets.some(id=>re.test(known.get(id).pose??''));insist(look(/^idle$/)&&look(/surpris/i),'The first scene needs the idle and the surprised pose of the host in cast');
  insist(poses.size>=3,'Plan at least three different poses of '+story.role+'; the scenes use '+poses.size);
 }
 return plans;
}
// Every requested image is drawn locally, one by one, so a draft has a hard cap.
export function maximumNewAssets(minutes){return Math.min(20,8+3*Math.max(0,Math.ceil(minutes-1)))}
// What a background shows, read from its ID and drawing request. Shared pictures
// have no saved request, so the ones that already hold a ship are listed.
const shipPictures=new Set(['bg_london_dockyard','bg_u_boat_ocean','bg_naval_battlefield']);
const openWaterPictures=new Set(['bg_u_boat_ocean','bg_naval_battlefield']);
export function settingOf({id,prompt=''}){
 const text=(id.replaceAll('_',' ')+'. '+prompt).toLowerCase().replace(/\b(?:no|without|empty of)\b[^.;,]*/g,'');
 const ground=/\b(?:decks?|quays?|quayside|piers?|docks?|dockside|dockyard|harbou?r|shore|beach|coast|jetty|promenade|slipway|shipyard|cliffs?|interior|office|room|street|map)\b/.test(text);
 return {openWater:openWaterPictures.has(id)||(!ground&&/\b(?:seas?|ocean)\b/.test(text)),
  ship:shipPictures.has(id)||/\b(?:(?:battle|war|steam)?ships?|dreadnoughts?|cruisers?|destroyers?|submarines?|u-boats?)\b/.test(text)};
}
const isVessel=id=>/(?:^|_)(?:(?:battle|war|steam|flag)?ships?|dreadnought|u_boat|boat|cruiser|destroyer|submarine|yacht)(?:_|$)/.test(id)&&!/(?:^|_)(?:plans?|model|poster|paper|blueprint|map|document|toy|chart|photo)(?:_|$)/.test(id);
// Nobody can stand on open water, and a cutout ship floats in front of a street
// or of a ship that is already painted in the background.
export function stagingProblems(scenes,requested=[]){
 const prompts=new Map(requested.map(a=>[a.id,a.prompt])),problems=[];
 for(const s of scenes)for(const g of s.groups)g.beats.forEach((b,i)=>{
  const name='beat '+(i+1)+' of '+g.id,setting=settingOf({id:b.background,prompt:prompts.get(b.background)});
  if(setting.openWater&&b.actors?.length)problems.push('Characters in '+name+' would stand on open water in '+b.background+'; move them to a place with ground, or remove them and let a ship carry the shot');
  const vessel=(b.props??[]).find(p=>!p.insert&&isVessel(p.asset));
  if(vessel&&setting.ship)problems.push(vessel.asset+' in '+name+' would float in front of the ship already painted in '+b.background+'; remove the prop or use an empty open-water background');
  else if(vessel&&!setting.openWater)problems.push(vessel.asset+' in '+name+' needs an open-water background, not '+b.background);
 });
 return problems;
}
export function checkPanels(scenes){
 for(const s of scenes)for(const g of s.groups)g.beats.forEach((b,i)=>{
  const panels=(b.motion?.actions??[]).filter(a=>['card','data-bars','timeline-steps','flow-map'].includes(a.kind)).length,name='beat '+(i+1)+' of '+g.id;
  insist(panels<=1,'Only one card or data panel fits in a beat; split '+name);
  insist(!panels||b.motion.template!=='analogy','An analogy beat shows objects, not a panel; change the template or move the panel out of '+name);
 });
}
// An only theory carries no number, so nobody waits for a second one. Scenes
// directed before this rule are put right here.
export const theoryLabel=(theories,t)=>theories.length>1?String(t.id).replace('T','THEORY '):'THEORY';
export function unnumbered(scenes,theories){
 if(theories?.length!==1)return scenes;const plain=v=>typeof v==='string'?v.replace(/\bTHEORY 1\b/g,'THEORY'):v;
 return scenes.map(s=>({...s,groups:s.groups.map(g=>({...g,beats:g.beats.map(b=>({...b,title:plain(b.title),motion:{...b.motion,actions:b.motion.actions.map(a=>a.kind==='title'?{...a,text:plain(a.text)}:a)}}))}))}));
}
// A theory is labelled on screen as well as in the narration.
export function unlabelledTheories(scenes,theories){
 return (theories??[]).flatMap(t=>{
  const scene=scenes.find(s=>s.groups.some(g=>g.id===t.group)),beats=scene?.groups.find(g=>g.id===t.group).beats??[];
  return !scene||beats.some(b=>/\btheor(?:y|ies)\b/i.test([b.title,...(b.motion?.actions??[]).map(a=>a.text)].join(' ')))?[]:[{scene:scene.id,message:'Put the word THEORY in a beat title of '+t.group+', where the narration presents '+t.id}];
 });
}
export function requireVietnamese(lines){
 // Short lines may hold only common accents, so the special letters are looked
 // for in the whole text and any accented vowel is enough for one line.
 const all=lines.map(x=>String(x??'').normalize('NFC')),vietnamese=/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i,accented=/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ\u1ea0-\u1ef9]/i;
 insist(vietnamese.test(all.join(' '))&&all.every(x=>accented.test(x)),'summary and every vi field must be written in Vietnamese');
}
export function validatePlan(d,req,catalog=[]){
 requireVietnamese([d.summary,...d.script.groups.map(g=>g.vi)]);
 const requested=(d.assets??[]).length,limit=maximumNewAssets(req.minutes);
 insist(requested<=limit,'The draft requests '+requested+' new images; the limit is '+limit+'. Remove at least '+(requested-limit)+' from assets and update every scene that used them: reuse catalog artwork and existing Host poses, reuse one new background in several beats, and drop minor props, extra characters and extra poses');
 // Beats of a planned episode do not exist yet.
 if(d.plans){validateScenePlans(d.plans,{ids:d.script.groups.map(g=>g.id),known:new Map([...catalog,...(d.assets??[])].map(a=>[a.id,a])),story:d.script.story,minutes:req.minutes,stage:true});return d}
 const used=d.scenes.flatMap(s=>s.groups.flatMap(g=>g.beats.map(b=>b.background))),count=new Map();
 for(const id of used)count.set(id,(count.get(id)??0)+1);
 const need=minimumSettings(req.minutes),[top,most]=[...count].sort((a,b)=>b[1]-a[1])[0];
 insist(count.size>=need,'Use at least '+need+' different backgrounds; the scenes use '+count.size+'. Request new background assets and place them where the narration changes subject');
 insist(most<=Math.ceil(used.length/2),'Background '+top+' fills '+most+' of '+used.length+' beats; keep each background to half or less');
 checkPanels(d.scenes);
 const staging=stagingProblems(d.scenes,d.assets);insist(!staging.length,staging.join(' | '));
 const beats=d.scenes.flatMap(s=>s.groups.flatMap(g=>g.beats));
 if(beats.every(b=>b.motion)){
  const {share,missing}=draftPace(d,beats),problems=draftStills(d);
  if(missing>0)problems.push('The pictures would change in only about '+Math.round(share*100)+'% of the video; at least 22% is needed. Add about '+missing+' more motivated push-ins, pans or prop moves of 1 to 1.5 seconds, or split long beats with a cut to another background. Spread them over all scenes');
  if(problems.length)throw Object.assign(Error(problems.join(' | ')),{advisory:true});
 }
 return d;
}
// Rough share of third-of-a-second steps that visibly change, before the voice
// exists: 2.6 spoken words a second, a cut fills one step, a move every step.
export function draftPace(d,beats){
 const actions=beats.flatMap(b=>b.motion.actions??[]),count=kinds=>actions.filter(a=>kinds.includes(a.kind));
 const steps=3*d.script.groups.flatMap(g=>g.en.trim().split(/\s+/)).length/2.6;
 const moving=beats.flatMap(b=>(b.motion.actions??[]).filter(a=>['prop-transfer','walk'].includes(a.kind)||a.kind==='reframe'&&!(a.scale===1&&(b.camera?.scale??1)===1))).reduce((n,a)=>n+Math.min(3,Number(a.seconds)||.35),0);
 const changing=beats.length-1+3*moving+.5*count(['headline','card','data-bars','timeline-steps','flow-map']).length;
 return {share:changing/steps,missing:Math.ceil((.22*steps-changing)/3.6)};
}
// Long beats need a change after their first words. Word counts stand in for
// time here; the measured voice is checked again after recording.
export function draftStills(d){
 const texts=new Map(d.script.groups.map(g=>[g.id,tokens(g.en)])),problems=[];
 const find=(all,phrase,from,to)=>{const p=tokens(phrase??'');if(!p.length)return from;for(let i=from;i+p.length<=to;i++)if(p.every((t,j)=>all[i+j]===t))return i;return -1};
 for(const s of d.scenes)for(const g of s.groups){
  const all=texts.get(g.id)??[],starts=[];
  g.beats.forEach((b,i)=>starts.push(i?find(all,b.phrase,starts[i-1]+1,all.length):0));
  if(starts.includes(-1))continue;
  g.beats.forEach((b,i)=>{
   const from=starts[i],to=starts[i+1]??all.length,name='beat '+(i+1)+' of '+g.id;
   const at=(b.motion.actions??[]).filter(a=>a.kind!=='reframe').flatMap(a=>[a,...(a.items??[]).filter(i=>i.phrase).map(i=>({...a,...i,kind:a.kind}))]).map(a=>{const k=find(all,a.phrase,from,to);return k<0?k:k+(a.wordOffset??0)+(a.kind==='pose'?0:Math.max(1,Math.round((Number(a.seconds)||.35)*2.6)))}).filter(k=>k>from&&k<to).sort((x,y)=>x-y);
   if(to-from>=6&&!at.length)return problems.push(name+' ('+(to-from)+' words) has no pose change, reveal or panel after its opening words; anchor one to a later phrase or split it');
   const stops=[from,...at,to],gap=Math.max(...stops.slice(1).map((v,k)=>v-stops[k]));
   if(gap>11)problems.push(name+' stays still for '+gap+' words; split it or add a pose change or reveal inside, at most 11 words apart');
  });
 }
 return problems;
}
// The longest run of equal tokens in both lists: position in a, position in b.
function matching(a,b){
 const n=a.length,m=b.length,L=Array.from({length:n+1},()=>new Uint16Array(m+1)),match=new Map();
 for(let i=n-1;i>=0;i--)for(let k=m-1;k>=0;k--)L[i][k]=a[i].token===b[k].token?L[i+1][k+1]+1:Math.max(L[i+1][k],L[i][k+1]);
 for(let i=0,k=0;i<n&&k<m;){if(a[i].token===b[k].token)match.set(i++,k++);else if(L[i+1][k]>=L[i][k+1])i++;else k++}
 return match;
}
export function tokens(s){return s.toLowerCase().replace(/[’']/g,'').match(/[\p{L}\p{N}]+/gu)??[]}
// Whisper knows when a word was spoken, the script knows how it is written.
// "licence" heard as "license" or "fifteen" as "15" keeps the measured time and
// takes the script's spelling. Speech that is missing or clearly different stays
// as heard, so an anchor in it still fails.
export function scriptWords(en,words,limit=8){
 const raw=en.split(/\s+/).flatMap((word,i)=>tokens(word).map((token,k,all)=>({token,i,k,of:all.length,word}))),heard=words.flatMap((w,i)=>tokens(w.word).map(token=>({token,i})));
 const m=raw.length,match=matching(heard,raw);
 const spans=words.map(()=>[]);heard.forEach((h,a)=>spans[h.i].push(match.get(a)??-1));
 const kept=spans.map(s=>s.length>0&&s.every((b,k)=>b>=0&&(!k||b===s[k-1]+1)));
 const out=[];let from=0;
 for(let i=0;i<words.length;){
  if(kept[i]){out.push(words[i]);from=spans[i].at(-1)+1;i++;continue}
  let j=i;while(j<words.length&&!kept[j])j++;
  const run=words.slice(i,j),part=raw.slice(from,j<words.length?spans[j][0]:m),spoken=run.flatMap(w=>tokens(w.word)).length;
  if(!part.length||!spoken||part.length>limit||spoken>limit)out.push(...run);
  else{
   // Whole script words keep their punctuation for captions.
   const pieces=[];for(let k=0;k<part.length;k++){const p=part[k];if(p.k===0&&part[k+p.of-1]?.i===p.i){pieces.push({text:p.word,size:p.word.length});k+=p.of-1}else pieces.push({text:p.token,size:p.token.length})}
   const start=run[0].start,end=Math.max(start,run.at(-1).end??run.at(-1).start),total=pieces.reduce((x,p)=>x+p.size,0),probability=Math.min(...run.map(w=>w.probability??1));let done=0;
   for(const p of pieces){const at=start+(end-start)*done/total;done+=p.size;out.push({word:' '+p.text,start:at,end:start+(end-start)*done/total,probability})}
  }
  i=j;
 }
 return out;
}
// What a subtitle shows: the words of the script as they are written, each at the
// time at which it was heard. The recognizer writes "made -up" for "made-up".
export function captionWords(en,words){
 const written=en.trim().split(/\s+/),raw=written.flatMap((word,i)=>tokens(word).map(token=>({token,i}))),heard=words.flatMap(w=>tokens(w.word).map(token=>({token,w}))),match=matching(raw,heard);
 if(match.size<raw.length*.9)return words;
 const out=[];
 for(const [i,word] of written.entries()){
  const own=raw.flatMap((r,k)=>r.i===i&&match.has(k)?[heard[match.get(k)].w]:[]);
  // A dash, or a word nobody heard, is shown together with the one before it.
  if(own.length)out.push({word:' '+word,start:own[0].start,end:own.at(-1).end});else if(out.length)out.at(-1).word+=' '+word;else return words;
 }
 return out;
}
// Scenes repaired before scriptWords() quote what Whisper heard, "Titan" for
// "tighten". Such a phrase becomes the script words spoken at the same time.
export function respellAnchors(scenes,words,heard){
 const list=w=>w.flatMap(x=>tokens(x.word).map(token=>({token,at:x.start}))),find=(ts,needle)=>{const hits=[];for(let i=0;i<=ts.length-needle.length;i++)if(needle.every((t,j)=>ts[i+j].token===t))hits.push(i);return hits};
 return scenes.map(s=>({...s,groups:s.groups.map(g=>{
  const now=list(words[g.id]),old=list(heard[g.id]);
  const fix=x=>{
   const needle=typeof x.phrase==='string'?tokens(x.phrase):[];if(!needle.length||find(now,needle).length)return x;
   const hits=find(old,needle);if(hits.length!==1)return x;
   const from=old[hits[0]].at,to=old[hits[0]+needle.length-1].at,same=words[g.id].filter(w=>w.start>=from&&w.start<=to);
   return same.length?{...x,phrase:same.map(w=>w.word.trim()).join(' ')}:x;
  };
  return {...g,beats:g.beats.map(b=>({...fix(b),motion:{...b.motion,actions:b.motion.actions.map(a=>({...fix(a),...(a.items?{items:a.items.map(fix)}:{})}))}}))};
 })}));
}
export function speechAnchors(beats,words,duration){
 insist(Array.isArray(words)&&words.length&&duration>0,'Actual word timing required');
 const ts=words.flatMap(w=>{insist(Number.isFinite(w.start)&&w.start>=0&&w.start<duration+.15,'Invalid word time');return tokens(w.word).map(token=>({token,start:w.start}))});
 let cursor=0,last=0;
 return beats.map((b,i)=>{let at=0;if(i){const needle=tokens(b.phrase);insist(needle.length,'Missing anchor phrase');let found=-1;for(let k=cursor;k<=ts.length-needle.length;k++){if(needle.every((t,j)=>ts[k+j].token===t)&&Math.round(ts[k].start*30)>Math.round(last*30)){found=k;break}}
 insist(found>=0,'Anchor not found in actual narration: '+b.phrase);at=ts[found].start;cursor=found+needle.length;last=at;
 }insist(at<duration,'Anchor exceeds narration');const {phrase,...rest}=b;return {...rest,at};});
}
export function buildBoard(d,align,audio){
 const missing=[];
 const board={scenes:d.scenes.map(s=>({...s,groups:s.groups.map(g=>{
  let beats;try{beats=speechAnchors(g.beats,align[g.id],audio[g.id].samples/24000)}catch(e){missing.push({scene:s.id,text:s.id+' '+g.id+': '+e.message});return g}
  // The shared legacy planner checks a top-left rectangle. V3 resolves the
  // actual floor/hand positions after loading the measured pose anchors.
  return {...g,beats:beats.map(b=>b.motion?.template==='stage'?b:({...b,props:(b.props??[]).map(p=>{
   if(p.heldBy!==undefined)return {...p,x:0,y:0};
   if(p.floor!==undefined)return {...p,y:0};
   return p;
  })}))};
 })}))};
 if(missing.length)throw Object.assign(Error(missing.map(x=>x.text).join(' | ')),{scenes:[...new Set(missing.map(x=>x.scene))]});
 return board;
}
export function approveReview(expected,received,confirmed){insist(confirmed===true&&typeof expected==='string'&&/^[a-f0-9]{64}$/.test(expected)&&received===expected,'Review changed or explicit approval missing');return true}
