import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {codexCommand,codexEnv,gptImageConfig,stepConfig} from './factory-providers.mjs';
import {readLedger} from './ai-usage.mjs';

// One unit is a thousand new input tokens; a repeated input token counts a tenth
// and an output token five times, which is how the allowance was seen to shrink.
export const units=u=>(Math.max(0,u.input-u.cached)+.1*u.cached+5*u.output)/1000;
// Measured on the first episodes, December 2026: percent of the five-hour
// allowance of a Plus account for one unit. The scale of an account is learned.
const rates={'gpt-6.3-astra':.08,'gpt-6-luna':.0045},weekShare=.155;
// Units for one piece of work, used until this computer has figures of its own:
// research of an episode, a minute of script, a picture, a directed scene.
const norms={research:{'gpt-6-luna max':1150},script:{'gpt-6.3-astra high':38},artwork:{'gpt-6-luna max':47},
 director:{'gpt-6.3-astra high':150,'gpt-6-luna high':300,'gpt-6-luna max':1100}};
const depth={low:.4,medium:.6,high:1,xhigh:1.8,max:3,ultra:4};
export const steps=['research','script','artwork','director'];
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
const who=c=>c.agentProvider==='claude'?{provider:'claude',model:c.claudeModel??null}:{provider:'codex',model:c.codexModel??null};
export function choices(c){
 return Object.fromEntries(steps.map(step=>{
  try{
   if(step==='artwork')return [step,c.imageProvider==='gpt'?{provider:'codex',model:gptImageConfig(c).codexModel??null,effort:gptImageConfig(c).effort??null}:{provider:'local'}];
   const x=stepConfig(c,step);return [step,{...who(x),effort:x.effort??null}];
  }catch{return [step,{provider:'unknown'}]}
 }));
}
// `past` is a list of {minutes,scenes,done:{step:true},entries}, one for each episode.
export function learn(past){
 const seen={},accounts=new Map();
 for(const p of past){
  for(const step of steps){
   const all=p.entries.filter(x=>x.step===step&&x.provider==='codex'&&x.model),kinds=new Set(all.map(x=>x.model+' '+x.effort));
   for(const kind of kinds){
    const mine=all.filter(x=>x.model+' '+x.effort===kind),sum=mine.reduce((n,x)=>n+units(x),0);
    // A step that two models shared says nothing about either, except scene by scene.
    const work=step==='director'?new Set(mine.map(x=>x.scene).filter(Boolean)).size:!p.done[step]||kinds.size>1?0:step==='research'?1:step==='script'?p.minutes:mine.length;
    if(work>=(step==='director'?4:1))((seen[step]??={})[kind]??=[]).push(sum/work);
   }
  }
  for(const x of p.entries)if(x.provider==='codex'&&x.five!=null&&rates[x.model]&&x.resets){const key=x.account+' '+Math.round(x.resets/600);if(!accounts.has(key))accounts.set(key,[]);accounts.get(key).push(x)}
 }
 const sums={};
 for(const list of accounts.values()){
  list.sort((a,b)=>a.at.localeCompare(b.at));
  const spent=list.at(-1).five-list[0].five,expected=list.slice(1).reduce((n,x)=>n+units(x)*rates[x.model],0);
  if(spent>=5&&expected>=5){const s=sums[list[0].account]??=[0,0];s[0]+=spent;s[1]+=expected}
 }
 return {norms:Object.fromEntries(Object.entries(seen).map(([s,k])=>[s,Object.fromEntries(Object.entries(k).map(([n,v])=>[n,median(v)]))])),
  scale:Object.fromEntries(Object.entries(sums).map(([a,[spent,expected]])=>[a,Math.min(3,Math.max(.1,spent/expected))]))};
}
function perPiece(step,model,effort,learned){
 const kind=model+' '+effort,own=learned.norms[step]?.[kind]??norms[step]?.[kind];
 if(own)return {value:own,rough:false};
 // Another level of the same model, or else another model: only a rough idea.
 const list=Object.entries({...norms[step],...learned.norms[step]}).map(([k,v])=>[...k.split(' '),v]),near=list.find(x=>x[0]===model)??list[0];
 return {value:near[2]*(depth[effort]??1)/(depth[near[1]]??1),rough:true};
}
// `work` counts what is still to do: {research,script (minutes),artwork (pictures),director (scenes)}.
export function forecast(work,picked,learned,account='main'){
 const scale=learned.scale[account]??1,rows=steps.map(step=>{
  const p=picked[step],amount=work[step]??0;
  if(!amount||p.provider==='local')return {step,work:amount,five:0,week:0,known:true,rough:false};
  if(p.provider!=='codex'||!rates[p.model])return {step,work:amount,five:null,week:null,known:false,rough:true};
  const {value,rough}=perPiece(step,p.model,p.effort,learned),five=amount*value*rates[p.model]*scale;
  return {step,work:amount,five,week:five*weekShare,known:true,rough:rough||learned.scale[account]===undefined};
 });
 const sum=k=>rows.reduce((n,r)=>n+(r[k]??0),0);
 return {rows,five:sum('five'),week:sum('week'),complete:rows.every(r=>r.known),rough:rows.some(r=>r.rough)};
}
// A forecast can miss by a quarter, so a close result is not called enough.
export function verdict(f,limits){
 if(!limits)return null;
 const left={five:100-limits.five.used,week:100-limits.week.used};
 let sum=0,stop=null;for(const r of f.rows){sum+=r.five??0;if(!stop&&sum>left.five)stop=r.step}
 return {left,level:f.week>left.week?'week':f.five>left.five?'short':f.five*1.25>left.five?'tight':'ok',stop};
}
// What another choice for the dearest step would cost.
export function cheaper(work,picked,learned,account){
 const now=forecast(work,picked,learned,account),dear=[...now.rows].sort((a,b)=>(b.five??0)-(a.five??0))[0];if(!dear?.five)return null;
 const options=Object.keys({...norms[dear.step],...learned.norms[dear.step]}).map(k=>{const [model,effort]=k.split(' ');return {step:dear.step,model,effort,five:forecast(work,{...picked,[dear.step]:{provider:'codex',model,effort}},learned,account).five}});
 const best=options.sort((a,b)=>a.five-b.five)[0];return best&&best.five<now.five*.7?best:null;
}
const has=(dir,...p)=>fs.existsSync(path.join(dir,...p)),load=p=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return null}};
const expected=minutes=>({scenes:Math.max(2,Math.round(minutes*1.7)),pictures:Math.max(2,Math.round(minutes*.75))});
export const newWork=minutes=>({research:1,script:minutes,artwork:expected(minutes).pictures,director:expected(minutes).scenes});
export function episodeWork(dir){
 const f=path.join(dir,'factory'),minutes=load(path.join(f,'request.json'))?.minutes??0,draft=load(path.join(f,'draft.json')),later=expected(minutes);
 const voiced=has(f,'alignment.json'),over=has(f,'review.json')||has(f,'approval.json');
 const directed=has(f,'checkpoints')?fs.readdirSync(path.join(f,'checkpoints')).filter(n=>/^acting-SC\d+\.json$/.test(n)).length:0;
 return {minutes,work:over?{research:0,script:0,artwork:0,director:0}:{research:has(f,'evidence.json')||draft?0:1,script:draft?0:minutes,
  artwork:draft?voiced?0:(draft.assets??[]).length:later.pictures,director:Math.max(0,(draft?draft.scenes.length:later.scenes)-directed)},
  done:{research:has(f,'evidence.json'),script:!!draft,artwork:voiced}};
}
export function history(projects){
 if(!fs.existsSync(projects))return [];
 return fs.readdirSync(projects).filter(n=>n.startsWith('AUTO-')).flatMap(n=>{const dir=path.join(projects,n),entries=readLedger(path.join(dir,'factory/ai-usage.jsonl'));return entries.length?[{...episodeWork(dir),entries}]:[]});
}
// Codex answers how much is left without spending any of it.
export function askLimits(c,{patience=15000}={}){
 return new Promise((done,fail)=>{
  const child=spawn(codexCommand(c),['app-server'],{env:codexEnv(c),stdio:['pipe','pipe','ignore']});let text='';
  const end=(error,value)=>{clearTimeout(timer);child.kill();error?fail(error):done(value)},timer=setTimeout(()=>end(Error('Codex did not answer in time')),patience);
  const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
  child.once('error',end);child.once('close',()=>end(Error('Codex closed before it answered')));child.stdin.on('error',()=>{});
  child.stdout.on('data',x=>{
   text+=x;const lines=text.split('\n');text=lines.pop();
   for(const line of lines){
    let j;try{j=JSON.parse(line)}catch{continue}
    if(j.id!==2)continue;
    const r=j.result?.rateLimitsByLimitId?.codex??j.result?.rateLimits,window=w=>w&&{used:w.usedPercent,back:w.resetsAt?w.resetsAt*1000:null};
    const all=[r?.primary,r?.secondary].filter(Boolean),five=window(all.find(w=>w.windowDurationMins<=600)),week=window(all.find(w=>w.windowDurationMins>600));
    return five||week?end(null,{five:five??{used:0,back:null},week:week??{used:0,back:null}}):end(Error(j.error?.message??'Codex gave no figures'));
   }
  });
  send({id:1,method:'initialize',params:{clientInfo:{name:'simplified-studio',version:'1'}}});send({method:'initialized'});send({id:2,method:'account/rateLimits/read'});
 });
}
// Keeps the last answer for a minute, for the account that was asked.
export function limitDesk({config,ask=askLimits,now=Date.now,every=60000}){
 let state=null,busy=null,tried=0,triedFor=null;
 const account=()=>config().codexHome??'main';
 return {
  state:()=>state?.account===account()?state:null,
  refresh(force=false){
   const c=config(),mine=account();
   if(busy)return busy;
   if(!force&&triedFor===mine&&now()-tried<every)return Promise.resolve(this.state());
   tried=now();triedFor=mine;
   return busy=ask(c).then(x=>{state={...x,at:now(),account:mine};return state},e=>{if(state?.account!==mine)state=null;return state&&{...state,error:e.message}}).finally(()=>{busy=null});
  }
 };
}
// Says each thing once in a window: at 80 and at 95 percent.
export function alarm(){
 const told=new Set();
 return limits=>{
  if(!limits)return null;
  for(const [name,w] of [['week',limits.week],['five',limits.five]])for(const level of [95,80])if(w.used>=level){
   const key=[limits.account,name,Math.round((w.back??0)/600000)].join(' ');
   if(told.has(key+level))break;
   told.add(key+80);told.add(key+level);return {name,level,used:w.used,back:w.back};
  }
  return null;
 };
}
