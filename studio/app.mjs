import http from 'node:http';
import {findNiches} from './niches.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {safeId,validateScript,insist} from './core.mjs';
import {factoryList,factoryDetail,factoryFile,currentReview,factoryWorkers,choosePhoto,photoFile} from './factory.mjs';
import {pickTheories} from './v3-theories.mjs';
import {request as factoryRequest,approveReview} from './factory-core.mjs';
import {localConfig} from './factory-providers.mjs';
import {boardSnapshot,recordStages,topicKeyword,topicLeads,trendingBrief} from './render-board.mjs';
import {addProgress} from './board-progress.mjs';
import {addSceneWork,sceneShot} from './scene-work.mjs';
import {readTimings} from './v3-timing.mjs';
import {memoryNeed,memoryProblem,memoryState,heavyJobs} from './v3-memory.mjs';
import {jobQueue} from './job-queue.mjs';
import {stopTree} from './stop-job.mjs';
import {activeLimits,backAt,clearLimits,limitReached} from './ai-limits.mjs';
import {modelSettings,saveModelSettings} from './model-settings.mjs';
import {accountSignIn,gptAccounts,selectAccount} from './gpt-accounts.mjs';
import {accountDesk} from './account-limits.mjs';
import {alarm,cheaper,choices,episodeWork,forecast,history,learn,limitDesk,newWork,verdict} from './ai-forecast.mjs';
import {readLedger} from './ai-usage.mjs';
import {dailyDesk,briefFor} from './daily-news.mjs';
import {loadVi,viDesk,withStory} from './topic-vi.mjs';
import {episodeIndex,findOverlap,rememberEpisode} from './topic-overlap.mjs';
import {publishers} from './news.mjs';
import {listStock,stockDir} from './v3-research-store.mjs';
import {myChannel} from './my-channel.mjs';
import {breakoutDesk} from './breakouts.mjs';
import {finderDesk} from './finder.mjs';
import {storage,cleanLeftovers,deleteEpisode} from './storage.mjs';
import {channels,normalizeTopic,normalizeEvidence,normalizeStudy,score,viewsPerDay,makeBrief,refreshFeed,synthesize,patternLibrary} from './research.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const STUDIO=path.join(ROOT,'studio'), PROJECTS=path.join(STUDIO,'projects');
const WEB=path.join(STUDIO,'web');
const allowedStages=['vi','en','voice','storyboard','stills','beats','preview','final'];
const allowedActions=['voice','assets','brief-assets','plan','stills','beats','preview','final','status','verify'];
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const token=crypto.randomBytes(24).toString('hex');
const config=read(path.join(STUDIO,'ryan.config.json'));
const daily=dailyDesk(STUDIO);
// Vietnamese for the topics page, written after its lists change.
const vi=viDesk(STUDIO),viTick=now=>{if(process.env.STUDIO_DAILY_NEWS!=='0')vi.tick(now)};
const dailyEvents=()=>{const store=loadVi(STUDIO);return daily.state().events.map(e=>withStory(e,store))};
const ownChannel=myChannel(STUDIO);
const breakouts=breakoutDesk(STUDIO,{changed:()=>viTick(true)});
const finder=finderDesk(STUDIO,{changed:()=>viTick(true)});
let findingNiches=false;
const researchFile=path.join(STUDIO,'research-local.json');
function loadResearch(){return read(fs.existsSync(researchFile)?researchFile:path.join(STUDIO,'templates/research-seed.json'))}
function saveResearch(data){atomicJson(researchFile,data)}
// Say which existing episodes an idea repeats. Advice only: nothing is blocked.
const MADE=path.join(STUDIO,'made-episodes.local.json');
const madeEpisodes=()=>{let videos=[];try{videos=ownChannel.state().videos??[]}catch{/* The channel file is optional. */}return episodeIndex(PROJECTS,videos,MADE)};
function dailyState(made=madeEpisodes()){
 const view=daily.state();
 return {...view,vi:vi.state(),events:dailyEvents().map(e=>({...e,overlap:findOverlap({titles:e.articles.slice(0,Math.max(1,e.origins)).map(a=>a.title),links:e.articles.map(a=>a.url)},made)}))};
}
function researchState(){
 const r=loadResearch(),made=madeEpisodes();return {...r,youtubeSearchReady:Boolean(process.env.YOUTUBE_API_KEY?.trim()),daily:dailyState(made),vi:loadVi(STUDIO).titles,ahead,stock:listStock(ROOT).map(e=>({keyword:e.request.keyword,collectedAt:e.collectedAt,checkedAt:e.checkedAt,sources:e.verified.sources.length})),channels,topics:r.topics.map(t=>({...t,score:score(t),leadCount:topicLeads(t).length,overlap:findOverlap({titles:[t.title],links:t.evidence.map(e=>e.url)},made)})),studies:r.studies.map(s=>({...s,viewsPerDay:viewsPerDay(s)})),lessons:synthesize(r.studies),patterns:patternLibrary(r.studies)};
}
// Research ahead runs beside the Factory: it needs the network, not the memory
// that voice and rendering use. One topic at a time.
let ahead={running:null,lastError:null,finished:null},aheadChild=null;
function researchAhead(input){
 insist(!aheadChild,'Đang nghiên cứu trước một đề tài khác');
 factoryRequest({...input,minutes:.75});
 let log='';ahead={running:input.keyword,lastError:null,finished:null};
 const child=aheadChild=spawn(process.execPath,[path.join(STUDIO,'v3-prefetch.mjs'),JSON.stringify(input)],{cwd:ROOT,env:process.env,stdio:['ignore','pipe','pipe']});
 const end=error=>{if(aheadChild!==child)return;aheadChild=null;ahead={running:null,lastError:error,finished:input.keyword}};
 for(const s of [child.stdout,child.stderr])s.on('data',x=>{log=(log+x).slice(-4000)});
 child.on('error',e=>end(e.message));
 child.on('close',code=>end(code===0?null:log.trim().split('\n').at(-1)||'Exit code '+code));
}
process.once('exit',()=>{aheadChild?.kill();vi.stop()});
// A signal ends Node without the exit event, which would leave research running.
for(const [name,code] of [['SIGHUP',129],['SIGINT',130],['SIGTERM',143]])process.once(name,()=>process.exit(code));
const dailyInput=event=>({keyword:event.title.slice(0,300),preferredPublisher:event.articles[0].domain,dailyBrief:briefFor(event)});
// With prefetchTopics above 0, research the best daily leads once a day.
function aheadTick(){
 const count=localConfig(ROOT).prefetchTopics;if(!Number.isInteger(count)||count<1||aheadChild||anyRunning())return;
 const view=daily.state();if(view.stale||view.running)return;
 const file=path.join(stockDir(ROOT),'auto.json'),edition=view.observedAt.slice(0,10);
 let done=[];try{const x=read(file);if(x.edition===edition)done=x.tried}catch{/* First edition. */}
 if(done.length>=Math.min(count,3))return;
 const event=dailyEvents().find(e=>!done.includes(e.id));if(!event)return;
 fs.mkdirSync(stockDir(ROOT),{recursive:true});atomicJson(file,{edition,tried:[...done,event.id]});researchAhead(dailyInput(event));
}
let jobs=[];
function contained(base,p){
  const realBase=fs.realpathSync(base),real=fs.realpathSync(p),r=path.relative(realBase,real);
  insist(r&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r),'Path outside allowed directory');
  return real;
}
function episodeDir(id){safeId(id);return contained(PROJECTS,path.join(PROJECTS,id))}
function listEpisodes(){
  if(!fs.existsSync(PROJECTS))return [];
  return fs.readdirSync(PROJECTS,{withFileTypes:true}).filter(e=>e.isDirectory()&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(e.name)).flatMap(e=>{
    try{const dir=episodeDir(e.name),p=read(path.join(dir,'project.json'));return [{...p,locked:fs.existsSync(path.join(dir,'LOCK.json'))}]}catch{return []}
  });
}
export function normalizeConfig(body){
  safeId(body.id);
  const topic=typeof body.topic==='string'?body.topic.trim():'',period=typeof body.period==='string'?body.period.trim():'';
  insist(topic&&topic.length<=240&&period&&period.length<=120,'Topic and historical period are required');
  insist(['5–8','12–15','15–20'].includes(body.duration),'Select a target duration');
  insist(['light','balanced','high'].includes(body.humor),'Select humor level');
  insist(body.format==='16:9','V1 only supports YouTube 16:9');
  const content=body.content??'';insist(typeof content==='string'&&content.length<=30000,'Content must be text up to 30,000 characters');
  return {id:body.id,topic,period,targetMinutes:body.duration,humor:body.humor,format:'16:9',language:'English',reviewLanguage:'Vietnamese',narrator:'Ryan',characterStyle:'WWI Canonical',content:content.trim()};
}
function atomicJson(p,value){const t=p+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';fs.writeFileSync(t,JSON.stringify(value,null,2)+'\n',{flag:'wx'});fs.renameSync(t,p)}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
function sendFile(res,file,type){
  const stat=fs.statSync(file);insist(stat.isFile(),'Not a file');
  res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size,'Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
}
function sendFactoryMedia(req,res,file,type){
 const size=fs.statSync(file).size,r=req.headers.range;
 if(!r)return sendFile(res,file,type);
 const m=/^bytes=(\d+)-(\d*)$/.exec(r);
 const start=m?Number(m[1]):-1,end=m&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||end>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
 res.writeHead(206,{'Content-Type':type,'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store'});fs.createReadStream(file,{start,end}).pipe(res);
}
// Research helpers read the settings while they run, so nothing may change then.
const modelsLocked=()=>!!aheadChild||anyRunning();
// The worker of one episode, also when it was started from the command line.
const workerOf=(id,list=factoryWorkers())=>list.find(w=>w.id===id)??{running:false};
// What the episode list shows besides the stage. A file may be missing or half
// written while an episode is being made; the list then shows less.
function episodeCard(id){
 const dir=path.join(PROJECTS,id,'factory'),has=n=>fs.existsSync(path.join(dir,n)),load=n=>{try{return read(path.join(dir,n))}catch{return null}};
 const review=load('review.json');
 return {title:load('draft.json')?.title??null,seconds:review?.seconds??null,thumbnail:review?.media?.find(m=>m.path.endsWith('/factory-publish/THUMBNAIL.png'))?.path??null,approved:has('approval.json'),lastStage:readTimings(dir).at(-1)?.stages?.at(-1)?.name??null};
}
function factoryOverview(){
 const c=localConfig(ROOT),workers=factoryWorkers();
 return {episodes:factoryList().map(e=>({...e,...episodeCard(e.id)})),worker:workers[0]??{running:false},workers,models:modelSettings(c),modelsLocked:modelsLocked(),limits:limitNote(),backup:backupOn(),gpt:accountNote(),configuration:{includedCodexQuota:c.includedCodexQuota===true,localArtworkConfigured:c.localImageWorkflowAudited===true&&!!c.cutoutWorkflow&&!!c.backgroundWorkflow,localAlignmentConfigured:!!c.whisperModelPath,rightsRecorded:!!c.modelLicenseEvidence&&!!c.existingArtworkLicenseEvidence,gptArtworkRightsRecorded:!!c.gptImageLicenseEvidence},note:'Configuration flags only, actual runtime checked by preparation. No API-key billing fallback.'};
}
function mime(file){return {'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.wav':'audio/wav','.json':'application/json','.srt':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'}[path.extname(file).toLowerCase()]||'application/octet-stream'}
async function body(req){
  insist(req.headers['content-type']?.split(';')[0]==='application/json','Expected JSON');
  let data='';for await(const chunk of req){data+=chunk.toString();insist(Buffer.byteLength(data)<=2*1024*1024,'Request too large')}
  return JSON.parse(data);
}
// Until its script is approved an episode is only searched and written, which needs no free memory.
const write=d=>d.request.scriptApproval===true&&!d.scriptReview?.approved?'write-':'';
// Which AI is used up now and when it is back, for the page.
const limitNote=()=>Object.entries(activeLimits()).map(([ai,x])=>({ai,back:x.back}));
const backupOn=()=>localConfig(ROOT).aiBackup!==false;
// Switching is always the user's own click: Studio never changes accounts by itself.
const useAccount=id=>{const now=selectAccount(ROOT,id);clearLimits();queue.hurry();return now};
const signIn=accountSignIn({root:ROOT,added:id=>{if(!modelsLocked())useAccount(id)}});
process.once('exit',()=>signIn.stop());
const accountNote=()=>({...gptAccounts(localConfig(ROOT)),signIn:signIn.view()});
const everyAccount=accountDesk({config:()=>localConfig(ROOT)});
const accountsPage=()=>({gpt:accountNote(),limits:everyAccount.state(),locked:modelsLocked(),backup:backupOn(),models:modelSettings(localConfig(ROOT))});
// How much of the ChatGPT allowance is left and what the rest of an episode needs.
const allowance=limitDesk({config:()=>localConfig(ROOT)});
let lessons=null,lessonsAt=0;
const learned=()=>{if(!lessons||Date.now()-lessonsAt>15000){lessons=learn(history(PROJECTS));lessonsAt=Date.now()}return lessons};
function usageNote(work,entries=[]){
  const c=localConfig(ROOT),picked=choices(c),account=c.codexHome?path.basename(c.codexHome):'main',known=learned(),f=forecast(work,picked,known,account);
  const limits=allowance.state(),said=verdict(f,limits),less=said&&said.level!=='ok'?cheaper(work,picked,known,account):null;
  return {limits:limits&&{five:limits.five,week:limits.week},spent:{calls:entries.length,tokens:entries.reduce((n,x)=>n+x.input+x.output,0)},...f,verdict:said,cheaper:less};
}
const episodeUsage=id=>{const dir=path.join(PROJECTS,id);return usageNote(episodeWork(dir).work,readLedger(path.join(dir,'factory/ai-usage.jsonl')))};
const usesGpt=()=>Object.values(choices(localConfig(ROOT))).some(x=>x.provider==='codex');
// A message of macOS, because the page may be hidden while a long job runs.
const tell=(title,text)=>{if(process.platform==='darwin'&&process.env.STUDIO_NOTIFY!=='0')spawn('osascript',['-e','on run a','-e','display notification (item 2 of a) with title (item 1 of a) sound name "Submarine"','-e','end run',title,text],{stdio:'ignore'}).on('error',()=>{})};
const ring=alarm(),warned=new Set(),clockTime=ms=>ms?new Date(ms).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'numeric'}):'chưa rõ';
async function watchAllowance(){
  const running=factoryWorkers();if(!running.length||!usesGpt())return;
  const limits=await allowance.refresh(true),hit=ring(limits);
  if(hit)tell('Hạn mức GPT còn '+Math.max(0,Math.round(100-hit.used))+'%',(hit.name==='week'?'Hạn mức tuần':'Hạn mức 5 giờ')+' sắp hết, có lại lúc '+clockTime(hit.back)+'. Mở Studio để đổi model hoặc tài khoản.');
  for(const w of running){
    if(warned.has(w.id+w.startedAt)||!fs.existsSync(path.join(PROJECTS,w.id,'factory')))continue;
    const u=episodeUsage(w.id);if(!['short','week'].includes(u.verdict?.level))continue;
    warned.add(w.id+w.startedAt);tell('Có thể không đủ hạn mức GPT','Phần còn lại của tập cần khoảng '+Math.round(u.five)+'%, hạn mức 5 giờ chỉ còn '+Math.round(u.verdict.left.five)+'%.');
  }
}
const queuedNote=id=>{const job=queue.waiting().find(j=>j.episode===id);return job?{job:job.id,waiting:job.waiting??null}:null};
// Arguments and callbacks stay here; the jobs themselves are sent to the page.
const work=new Map();
const queue=jobQueue({launch,occupied:lane=>factoryWorkers().some(w=>w.lane===lane),problem:job=>{
  const {args}=work.get(job.id),need=memoryNeed(args,localConfig(ROOT));return need===null?null:memoryProblem(need,memoryState(),heavyJobs());
}});
const anyRunning=()=>queue.running()||factoryWorkers().length>0;
function startJob(label,args,{onSuccess=null,wait=false,keyword,after,waiting}={}){
  const job={id:crypto.randomBytes(8).toString('hex'),label,lane:args[1].startsWith('write-')?'writing':'making',status:'queued',log:'',...(keyword?{keyword}:{}),...(after?{after,waiting}:{})};
  if(args[0]===path.join(STUDIO,'factory.mjs'))job.episode=args[2];
  work.set(job.id,{args,onSuccess});
  try{queue.add(job,{wait})}catch(e){work.delete(job.id);throw e}
  const recent=[job,...jobs];jobs=recent.filter((j,i)=>i<20||j.status==='queued'||j.status==='running');
  return job;
}
// A Factory job that finds its lane taken waits in line.
const factoryJob=(id,label,command,rest,more={})=>startJob(id+' · '+label,[path.join(STUDIO,'factory.mjs'),command,id,...rest],{wait:true,...more});
// When no allowance is left the episode pauses. The user hears of it, changes the
// account or the model and presses Continue; nothing starts again by itself.
const paused=new Map();
function pauseForUser(job,args){
  if(job.status!=='failed'||!job.episode||!fs.existsSync(path.join(PROJECTS,job.episode,'factory','status.json')))return;
  const d=factoryDetail(job.episode),s=d.status;
  if(s.stage!=='BLOCKED'||!limitReached(s.message)||d.request.engineVersion!==3)return;
  const command=args[1].replace(/^write-/,''),back=backAt(s.message,Date.parse(s.updatedAt)),name=/Claude failed/.test(s.message)?'Claude':'GPT';
  // What the user asked for is asked again as long as the draft is the same.
  if(['revise','theories'].includes(command))paused.set(d.id,{command:args[1],rest:args.slice(3),draftHash:d.draftHash});
  tell('Hết hạn mức '+name+', tập đã tạm dừng',(back>Date.now()?'Có lại lúc '+clockTime(back)+'. ':'')+'Mở Studio, đổi tài khoản hoặc model rồi bấm Chạy tiếp.');
}
function launch(job){
  const {args,onSuccess}=work.get(job.id);
  job.status='running';job.started=new Date().toISOString();
  const child=spawn(process.execPath,args,{cwd:ROOT,env:process.env,stdio:['ignore','pipe','pipe']});
  const append=x=>{job.log=(job.log+x.toString()).slice(-60000)};
  if(job.episode){
    job.stages=[];
    let pending='';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data',chunk=>{pending=recordStages(job.stages,pending+chunk)});
  }
  child.stdout.on('data',append);child.stderr.on('data',append);
  const ended=()=>{job.finished=new Date().toISOString();work.delete(job.id);queue.ended(job);try{pauseForUser(job,args)}catch(e){append('\n'+e.message)}queue.next()};
  child.on('error',e=>{append(e.message);job.status='failed';ended()});
  child.on('close',code=>{if(job.status==='failed')return;if(job.stopping&&code!==0){append('\nĐã dừng theo yêu cầu của bạn. Phần đã xong được giữ nguyên.');job.status='stopped';return ended()}try{if(code!==0)throw Error('Exit code '+code);if(onSuccess)onSuccess();job.status='completed'}catch(e){append('\n'+e.message);job.status='failed'}finally{ended()}});
}
function episodeDetail(id){
  const dir=episodeDir(id),get=name=>read(contained(dir,path.join(dir,name)));
  const outputs=[];
  for(const [folder,files] of [['audio',null],['renders/stills',null],['renders/beats',null],['renders/preview',null],['renders/final',null]]){
    const p=path.join(dir,folder);if(!fs.existsSync(p))continue;
    for(const e of fs.readdirSync(p,{withFileTypes:true}))if(e.isFile()&&/\.(wav|mp4|png)$/i.test(e.name)){outputs.push({name:folder+'/'+e.name,url:'/api/output/'+encodeURIComponent(id)+'/'+folder+'/'+encodeURIComponent(e.name)})}
  }
  const project=get('project.json');
  return {project,script:get('script.json'),storyboard:get('storyboard.json'),approvals:get('approvals.json'),research:fs.readFileSync(contained(dir,path.join(dir,'research.md')),'utf8'),locked:fs.existsSync(path.join(dir,'LOCK.json')),outputs};
}
function requireEditable(id){
  insist(!anyRunning(),'Wait until the current local job finishes');
  const dir=episodeDir(id);insist(!id.startsWith('AUTO-'),'Factory-managed episode; use consolidated Factory review');insist(!fs.existsSync(path.join(dir,'LOCK.json')),'Episode is LOCKED');return dir;
}
function smokeFiles(){
  const dir=path.join(STUDIO,'smoke-output');
  return ['frame_0.png','frame_30.png','frame_60.png','frame_89.png','STUDIO-SMOKE_540p.mp4','qa.json'].filter(n=>fs.existsSync(path.join(dir,n))).map(n=>({name:n,url:'/api/smoke/'+n}));
}
const server=http.createServer(async(req,res)=>{
  try{
    const port=server.address().port;
    insist(req.headers.host==='127.0.0.1:'+port||req.headers.host==='localhost:'+port,'Localhost only');
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https://i.ytimg.com; media-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    const url=new URL(req.url,'http://127.0.0.1:'+port),p=url.pathname;
    if(req.method==='GET'){
      if(p==='/')return sendFile(res,path.join(WEB,'index.html'),'text/html; charset=utf-8');
      if(p==='/board.js')return sendFile(res,path.join(WEB,'board.js'),'text/javascript; charset=utf-8');
      if(p==='/ai-time.mjs')return sendFile(res,path.join(WEB,'ai-time.mjs'),'text/javascript; charset=utf-8');
      if(p==='/board.css')return sendFile(res,path.join(WEB,'board.css'),'text/css; charset=utf-8');
      if(p.startsWith('/api/factory/board/')){
        const id=decodeURIComponent(p.slice('/api/factory/board/'.length));
        safeId(id);
        const job=jobs.find(j=>j.episode===id);
        // A start request returns before the CLI has created the episode folder.
        if(job?.keyword&&!fs.existsSync(path.join(PROJECTS,id,'factory','status.json'))){
          const running=job.status==='running',waits=job.status==='queued';
          const status={stage:running||waits?'CREATED':'BLOCKED',updatedAt:job.finished||job.started,
            message:waits?'Đang chờ tới lượt viết kịch bản':running?'Đang khởi tạo tập…':'Không thể khởi tạo tập. Xem Nhật ký để biết nguyên nhân.'};
          return json(res,200,{...boardSnapshot({id,status,request:{keyword:job.keyword}},{id,running,startedAt:job.started},job,null),queued:queuedNote(id),models:modelSettings(localConfig(ROOT)),modelsLocked:modelsLocked(),limits:limitNote(),backup:backupOn(),gpt:accountNote(),canStop:true});
        }
        const d=factoryDetail(id);
        insist(d.request.engineVersion===3,'Chỉ hỗ trợ tập Factory V3');
        let plan=null;
        const dir=episodeDir(id),timeline=path.join(dir,'timeline.json');
        const worker=workerOf(id);
        // While a draft is drawn again, its earlier review names the old timeline.
        const drawing=worker.running&&worker.id===id&&['REVIEW_RENDER','RENDER_REPAIR'].includes(d.status.stage);
        const record=!drawing&&d.review?.inputs.find(x=>x.path==='studio/projects/'+id+'/timeline.json');
        if(record||(drawing||!d.review)&&['REVIEW_RENDER','RENDER_REPAIR'].includes(d.status.stage)&&fs.existsSync(timeline)){
          const bytes=fs.readFileSync(contained(dir,timeline));
          if(record)insist(crypto.createHash('sha256').update(bytes).digest('hex')===record.sha256,'Timeline đã thay đổi. Hãy kiểm tra lại bản duyệt.');
          plan=JSON.parse(bytes);
          insist(plan.episode===id&&plan.fps===30,'Timeline khác tập hoặc sai tốc độ khung hình');
        }
        const view=boardSnapshot(d,worker,job,plan);
        // A run from the command line has no dashboard job; its stage times are on disk.
        if(!view.stages.length)view.stages=(readTimings(path.join(dir,'factory')).at(-1)?.stages??[]).map(s=>({stage:s.name,at:s.at}));
        addSceneWork(addProgress(view,dir,d,plan,ROOT),dir);
        if(d.status.stage==='RESEARCH'&&!d.draft){
          const evidence=path.join(dir,'factory','evidence.json');
          view.writing=fs.existsSync(evidence)&&fs.statSync(contained(dir,evidence)).mtimeMs>=Date.parse(d.status.updatedAt);
        }
        view.models=modelSettings(localConfig(ROOT));view.modelsLocked=modelsLocked();view.limits=limitNote();view.backup=backupOn();view.gpt=accountNote();view.canStop=true;view.usage=episodeUsage(id);if(usesGpt())allowance.refresh();view.queued=queuedNote(id);
        return json(res,200,view);
      }
      if(p==='/accounts.js')return sendFile(res,path.join(WEB,'accounts.js'),'text/javascript; charset=utf-8');
      if(p==='/niches.js')return sendFile(res,path.join(WEB,'niches.js'),'text/javascript; charset=utf-8');
      if(p==='/finder.js')return sendFile(res,path.join(WEB,'finder.js'),'text/javascript; charset=utf-8');
      if(p==='/finder.css')return sendFile(res,path.join(WEB,'finder.css'),'text/css; charset=utf-8');
      if(p==='/breakouts.js')return sendFile(res,path.join(WEB,'breakouts.js'),'text/javascript; charset=utf-8');
      if(p==='/app.js')return sendFile(res,path.join(WEB,'app.js'),'text/javascript; charset=utf-8');
      if(p==='/style.css')return sendFile(res,path.join(WEB,'style.css'),'text/css; charset=utf-8');
      if(p==='/api/factory')return json(res,200,factoryOverview());
      if(p.startsWith('/api/factory/media/')){
        const id=decodeURIComponent(p.slice('/api/factory/media/'.length)),name=url.searchParams.get('path');
        const file=factoryFile(id,name);insist(/\.(png|jpg|jpeg|webp|mp4|wav|srt|txt|md|json)$/i.test(file),'Unsupported factory media');
        return sendFactoryMedia(req,res,file,mime(file));
      }
      if(p.startsWith('/api/factory/shot/')){
        const id=decodeURIComponent(p.slice('/api/factory/shot/'.length)),scene=url.searchParams.get('scene');safeId(id);insist(/^SC\d+$/.test(scene??''),'Unknown scene');
        const dir=episodeDir(id),file=sceneShot(dir,scene);insist(file,'Cảnh này chưa có hình');return sendFile(res,contained(dir,file),'image/jpeg');
      }
      if(p.startsWith('/api/factory/photo/')){const file=photoFile(decodeURIComponent(p.slice('/api/factory/photo/'.length)),url.searchParams.get('photo'));return sendFile(res,file,mime(file))}
      if(p.startsWith('/api/factory/episode/'))return json(res,200,factoryDetail(decodeURIComponent(p.slice('/api/factory/episode/'.length))));
      if(p==='/api/research/news-sources.json')return json(res,200,publishers);
      if(p==='/api/research/daily')return json(res,200,dailyState());
      if(p==='/api/research/vi')return json(res,200,{...vi.state(),titles:loadVi(STUDIO).titles});
      if(p==='/api/research/overlap')return json(res,200,findOverlap({titles:[(url.searchParams.get('title')??'').slice(0,300)]},madeEpisodes()));
      if(p==='/api/factory/forecast'){
        const minutes=Number(url.searchParams.get('minutes'));insist(minutes>0&&minutes<=30,'Thời lượng không hợp lệ');
        if(usesGpt())await allowance.refresh();
        return json(res,200,usageNote(newWork(minutes)));
      }
      if(p==='/api/factory/accounts')return json(res,200,{...accountNote(),locked:modelsLocked()});
      if(p==='/api/accounts')return json(res,200,accountsPage());
      if(p==='/api/channel')return json(res,200,ownChannel.state());
      if(p==='/api/finder')return json(res,200,finder.state());
      if(p==='/api/finder/hot')return json(res,200,await finder.hot(url.searchParams.get('geo')));
      if(p==='/api/breakouts')return json(res,200,breakouts.state());
      if(p==='/api/storage')return json(res,200,storage(ROOT));
      if(p==='/api/research')return json(res,200,researchState());
      if(p==='/api/state')return json(res,200,{token,config,episodes:listEpisodes(),jobs,smoke:smokeFiles(),runtime:'Local MLX inference not verified by dashboard; run an approved voice job.'});
      if(p.startsWith('/api/episode/'))return json(res,200,episodeDetail(decodeURIComponent(p.slice('/api/episode/'.length))));
      if(p.startsWith('/api/smoke/')){
        const item=smokeFiles().find(f=>f.url===p);insist(item,'Unknown smoke output');
        const dir=path.join(STUDIO,'smoke-output');const file=contained(dir,path.join(dir,item.name));return sendFile(res,file,mime(file));
      }
      if(p.startsWith('/api/output/')){
        const parts=p.slice('/api/output/'.length).split('/').map(decodeURIComponent),id=parts.shift(),name=parts.join('/');
        const item=episodeDetail(id).outputs.find(f=>f.name===name);insist(item,'Unknown episode output');
        const dir=episodeDir(id),file=contained(dir,path.join(dir,name));return sendFile(res,file,mime(file));
      }
      return json(res,404,{error:'Not found'});
    }
    insist(req.method==='POST'&&req.headers['x-studio-token']===token,'Invalid local action token');
    insist(req.headers.origin==='http://127.0.0.1:'+port||req.headers.origin==='http://localhost:'+port,'Same-origin action required');
    const b=await body(req);
    if(p==='/api/factory/start'){
      insist(!('dailyBrief' in b),'Select an existing daily idea');
      insist([b.dailyId,b.topicId,b.feed].filter(Boolean).length<=1,'Chỉ chọn một chủ đề');
      if(b.topicId||b.feed)b.dailyBrief=trendingBrief(b,loadResearch());
      if(b.dailyId){
       const event=dailyEvents().find(item=>item.id===b.dailyId);
       insist(event&&event.title.slice(0,300)===b.keyword,'Đề tài đã thay đổi. Mở lại trang Đề tài để chọn tin.');
       b.dailyBrief=briefFor(event);
      }
      const input=factoryRequest(b),id='AUTO-V3-'+crypto.randomBytes(8).toString('hex');
      return json(res,202,{id,job:factoryJob(id,'Research & Generate','write-start',[JSON.stringify(input)],{keyword:input.keyword})});
    }
    if(p==='/api/factory/stop'){
      safeId(b.id);const worker=workerOf(b.id);insist(worker.running&&Number.isInteger(worker.pid),'Tập này không còn chạy.');
      insist(fs.existsSync(path.join(PROJECTS,b.id,'factory','status.json')),'Tập đang được khởi tạo. Đợi vài giây rồi dừng.');
      const job=jobs.find(j=>j.episode===b.id&&j.status==='running');if(job)job.stopping=true;
      await stopTree(worker.pid,command=>command.includes('studio/factory.mjs')&&command.includes(b.id));
      return json(res,200,{stopped:true});
    }
    if(p==='/api/factory/unqueue'){
      const job=queue.remove(b.job);work.delete(job.id);jobs=jobs.filter(j=>j!==job);return json(res,200,{removed:true});
    }
    if(p==='/api/factory/delete'||p==='/api/storage/clean'){
      insist(!anyRunning(),'Đang có tác vụ chạy. Đợi xong rồi thử lại.');
      insist(b.confirmed===true,'Cần xác nhận trước khi xóa');
      if(p==='/api/storage/clean')return json(res,200,cleanLeftovers(ROOT));
      safeId(b.id);insist(!queue.busy(b.id),'Tập này đang trong hàng chờ. Bỏ khỏi hàng chờ rồi xóa.');
      // Best effort: a full disk must not stop the user from freeing it.
      try{rememberEpisode(PROJECTS,b.id,MADE)}catch{/* Only the comparison with later ideas is lost. */}
      const done=deleteEpisode(ROOT,b.id);jobs=jobs.filter(j=>j.episode!==b.id);return json(res,200,done);
    }
    if(p==='/api/factory/models'){
      insist(!modelsLocked(),'Đang có tác vụ chạy. Đợi xong rồi đổi model.');
      const saved=saveModelSettings(ROOT,b);clearLimits();return json(res,200,saved);
    }
    if(p==='/api/factory/resume'){
      const d=factoryDetail(b.id);
      insist(d.request.engineVersion===3&&!d.approved&&!d.review&&!d.output,'Review exists; use Approve & Produce');
      clearLimits(); // The user may have more allowance than Studio last saw.
      const held=paused.get(b.id),again=held&&held.draftHash===d.draftHash?held:null;
      const job=again?factoryJob(b.id,'Resume',again.command,again.rest):factoryJob(b.id,'Resume',write(d)+'resume',[]);
      paused.delete(b.id);return json(res,202,{id:b.id,job});
    }
    if(p==='/api/factory/revise'){
      const d=factoryDetail(b.id);
      insist(d.request.engineVersion===3&&!d.approved&&d.draftHash===b.draftHash,'Draft changed, approved or legacy; refresh');insist(typeof b.feedback==='string'&&b.feedback.trim()&&b.feedback.length<=3000,'Specific feedback required');
      return json(res,202,{id:b.id,job:factoryJob(b.id,'Targeted revision',write(d)+'revise',[JSON.stringify({feedback:b.feedback,draftHash:b.draftHash})])});
    }
    if(p==='/api/factory/approve-script'){
      const d=factoryDetail(b.id),s=d.scriptReview;
      insist(s&&d.request.engineVersion===3&&!s.approved&&!d.approved&&!d.review&&!d.output,'Tập này không có kịch bản đang chờ duyệt. Mở lại trang để xem trạng thái mới.');
      insist(s.key===b.key,'Kịch bản đã thay đổi. Mở lại trang, đọc bản mới rồi duyệt.');insist(b.confirmed===true,'Cần xác nhận đã đọc kịch bản');
      return json(res,202,{id:b.id,job:factoryJob(b.id,'Approve script','approve-script',[s.key])});
    }
    // Real photographs: one is taken out or back in, or the archives are searched again.
    if(p==='/api/factory/photo'){
      safeId(b.id);insist(!workerOf(b.id).running&&!queue.busy(b.id),'Tập này đang chạy hoặc chờ tới lượt. Đợi xong rồi đổi ảnh.');
      choosePhoto(b.id,b.photo,b.keep===true);return json(res,200,{saved:true});
    }
    if(p==='/api/factory/photos'){
      const d=factoryDetail(b.id);insist(d.request.engineVersion===3&&d.draft?.plans&&!d.approved&&!d.review&&!d.output,'Tập này đã dựng xong hoặc chưa có kịch bản, chưa tìm ảnh được.');
      insist(d.photos.list.filter(x=>!x.removed).length<d.photos.most,'Tập này đã đủ ảnh. Bỏ một ảnh trước, rồi tìm ảnh khác.');
      return json(res,202,{id:b.id,job:factoryJob(b.id,'Real photographs',write(d)+'photos',[])});
    }
    // Other ideas from the same facts, or the script again around the chosen ones.
    // Asks every account what is left. It costs no allowance and changes nothing.
    if(p==='/api/accounts'){await everyAccount.refresh(b.force===true);return json(res,200,accountsPage())}
    if(p==='/api/factory/accounts'){
      if(b.add!==undefined)signIn.start(b.add);
      else if(b.cancel===true)signIn.stop();
      else{insist(!modelsLocked(),'Đang có tác vụ chạy. Đợi xong rồi đổi tài khoản.');useAccount(b.use)}
      return json(res,200,{...accountNote(),locked:modelsLocked()});
    }
    if(p==='/api/factory/theories'||p==='/api/factory/rewrite'){
      const d=factoryDetail(b.id),again=p.endsWith('/rewrite');
      insist(d.request.engineVersion===3&&d.scriptReview&&!d.scriptReview.approved&&!d.approved&&!d.review&&!d.output&&d.draftHash===b.draftHash,'Kịch bản đã thay đổi hoặc đã được duyệt. Mở lại trang để xem bản mới.');
      if(again)pickTheories(d.theories??{found:[],earlier:[]},b.picks,d.request.minutes);
      return json(res,202,{id:b.id,job:factoryJob(b.id,again?'Rewrite around chosen theories':'Other theories',again?'write-rewrite':'write-theories',[JSON.stringify({draftHash:b.draftHash,...(again&&{picks:b.picks})})])});
    }
    if(p==='/api/factory/produce'){
      const d=factoryDetail(b.id);insist(d.request.engineVersion===3&&!d.output,'Use V3 review package');const r=currentReview(b.id);
      approveReview(r.fingerprint,b.fingerprint,b.confirmed);
      return json(res,202,{id:b.id,job:factoryJob(b.id,'Approve & Produce','produce',[r.fingerprint])});
    }
    if(p==='/api/research/niches'){
      insist(!findingNiches,'Studio đang tìm ngách. Vui lòng thử lại sau.');
      findingNiches=true;
      try{
        const report=await findNiches(b,{key:process.env.YOUTUBE_API_KEY?.trim(),
          ...breakouts.saved()});
        return json(res,200,report);
      }finally{findingNiches=false}
    }
    if(p==='/api/research/topic'){
      const value=normalizeTopic(b),r=loadResearch();const id=b.id??crypto.randomBytes(8).toString('hex');safeId(id);
      const existing=r.topics.findIndex(t=>t.id===id);if(b.id)insist(existing>=0,'Unknown topic');
      const entry={...value,id};if(existing>=0)r.topics[existing]=entry;else r.topics.push(entry);saveResearch(r);return json(res,200,{id});
    }
    if(p==='/api/research/evidence'){
      const r=loadResearch(),t=r.topics.find(t=>t.id===b.id);insist(t,'Unknown topic');insist(t.evidence.length<30,'Evidence limit');
      t.evidence.push(normalizeEvidence(b.evidence));saveResearch(r);return json(res,200,{saved:true});
    }
    if(p==='/api/research/study'){
      const value=normalizeStudy(b),r=loadResearch();const id=crypto.randomBytes(8).toString('hex');r.studies.push({...value,id});saveResearch(r);return json(res,200,{id});
    }
    if(p==='/api/research/import'){
      insist(Array.isArray(b.topics??[])&&Array.isArray(b.studies??[])&&(b.topics??[]).length<=50&&(b.studies??[]).length<=100,'Invalid import');
      const topics=(b.topics??[]).map(t=>({...normalizeTopic(t),id:crypto.randomBytes(8).toString('hex')}));
      const studies=(b.studies??[]).map(t=>({...normalizeStudy(t),id:crypto.randomBytes(8).toString('hex')}));
      const r=loadResearch();r.topics.push(...topics);r.studies.push(...studies);saveResearch(r);viTick(true);return json(res,200,{topics:topics.length,studies:studies.length});
    }
    if(p==='/api/research/daily'){
      await daily.refresh();viTick(true);
      return json(res,200,daily.state());
    }
    if(p==='/api/research/ahead'){
      let input;
      if(b.dailyId){const event=dailyEvents().find(x=>x.id===b.dailyId);insist(event,'Đề tài đã thay đổi. Mở lại trang Đề tài để chọn tin.');input=dailyInput(event)}
      else{const t=loadResearch().topics.find(x=>x.id===b.topicId);insist(t,'Unknown topic');const keyword=topicKeyword(t),dailyBrief=trendingBrief({topicId:t.id,keyword},{topics:[t]});input={keyword,...(dailyBrief?{dailyBrief}:{})}}
      researchAhead(input);return json(res,202,ahead);
    }
    if(p==='/api/channel')return json(res,200,await ownChannel.refresh());
    if(p==='/api/breakouts'){breakouts.refresh().catch(()=>{});return json(res,202,breakouts.state())}
    if(p==='/api/finder/keywords')return json(res,200,await finder.keywords(b));
    if(p==='/api/finder/idea')return json(res,200,finder.idea(b));
    if(p==='/api/finder/hide')return json(res,200,finder.hide(b));
    if(p==='/api/finder/money')return json(res,200,finder.money(b));
    if(p==='/api/breakouts/follow')return json(res,200,await breakouts.follow(b.link));
    if(p==='/api/breakouts/unfollow'){breakouts.unfollow(b.id);return json(res,200,{removed:true})}
    if(p==='/api/research/refresh'){
      const key=b.kind==='channel'?b.id:b.kind;
      const value=await refreshFeed(b.kind,b.id);const r=loadResearch();r.feeds[key]=value;saveResearch(r);viTick(true);return json(res,200,value);
    }
    if(p==='/api/new'){
      const c=normalizeConfig(b);insist(!fs.existsSync(path.join(PROJECTS,c.id)),'Episode already exists');
      let brief=null;
      if(b.researchTopicId){const r=loadResearch(),t=r.topics.find(t=>t.id===b.researchTopicId);insist(t,'Research topic not found');brief=makeBrief(t,r.studies.filter(s=>(b.studyIds??[]).includes(s.id)));}
      const job=startJob('Create '+c.id,[path.join(STUDIO,'cli.mjs'),'new',c.id,c.topic,c.period],{onSuccess:()=>{
        const dir=episodeDir(c.id),file=path.join(dir,'project.json'),project=read(file);
        atomicJson(file,{...project,productionBrief:{...c,...(brief?{research:brief.research,hook:brief.hook,thumbnail:brief.thumbnail}:{})}});
        const notes=path.join(dir,'research.md');
        if(c.content||brief)fs.appendFileSync(notes,'\n## Draft content / ý tưởng\n\n'+c.content+'\n'+(brief?'\n## Research evidence and reference lessons\n\n'+JSON.stringify(brief.research,null,2)+'\n':''));
        if(brief)atomicJson(path.join(dir,'research-brief.json'),{...brief,topic:c.topic,period:c.period,content:c.content});
      }});return json(res,202,job);
    }
    if(p==='/api/save'){
      const dir=requireEditable(b.id);
      if(b.kind==='script'){validateScript(b.value,false);atomicJson(contained(dir,path.join(dir,'script.json')),b.value)}
      else if(b.kind==='storyboard'){insist(Array.isArray(b.value?.scenes),'Storyboard requires scenes array');atomicJson(contained(dir,path.join(dir,'storyboard.json')),b.value)}
      else if(b.kind==='research'){insist(typeof b.value==='string','Research must be text');fs.writeFileSync(contained(dir,path.join(dir,'research.md')),b.value)}
      else throw Error('Unsupported edit');
      return json(res,200,{saved:true});
    }
    if(p==='/api/smoke-check')return json(res,202,startJob('Visual smoke test',[path.join(STUDIO,'smoke.mjs'),'check']));
    if(p==='/api/action'){
      safeId(b.id);episodeDir(b.id);insist(!b.id.startsWith('AUTO-'),'Use Factory for automated episodes');
      insist(allowedActions.includes(b.action),'Unsupported action');
      return json(res,202,startJob(b.id+' · '+b.action,[path.join(STUDIO,'cli.mjs'),b.action,b.id]));
    }
    if(p==='/api/approve'){
      requireEditable(b.id);insist(allowedStages.includes(b.stage),'Unknown approval stage');
      insist(b.confirmed===true&&typeof b.evidence==='string'&&b.evidence.trim().length>=8&&b.evidence.length<=2000,'Explicit review confirmation and evidence required');
      return json(res,202,startJob(b.id+' · approve '+b.stage,[path.join(STUDIO,'cli.mjs'),'approve',b.id,b.stage,b.evidence]));
    }
    return json(res,404,{error:'Not found'});
  }catch(e){if(!res.headersSent)json(res,400,{error:e.message});else res.destroy()}
});
const port=Number(process.env.STUDIO_PORT||4317);
insist(Number.isInteger(port)&&port>=1024&&port<=65535,'Invalid STUDIO_PORT');
server.listen(port,'127.0.0.1',()=>{
 setInterval(()=>queue.next(),60000).unref();
 setInterval(()=>watchAllowance().catch(()=>{}),60000).unref();
 if(process.env.STUDIO_DAILY_NEWS!=='0'){
  daily.tick();
  viTick();
  breakouts.tick();
  setInterval(()=>{daily.tick();viTick();breakouts.tick();try{aheadTick()}catch(e){ahead={...ahead,lastError:e.message}}},60000).unref();
 }
 console.log('Remotion Simplified Studio: http://127.0.0.1:'+port+'\nSeparate dashboard; leave this terminal open. Ctrl+C to stop.');
});
