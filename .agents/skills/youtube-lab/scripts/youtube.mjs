#!/usr/bin/env node
// Channel checks for Studio V3 episodes. Reads Studio data and never writes to it.
// Facts only: no score is printed, because none of these signals predicts views.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const fail=m=>{throw Error(m)};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const stop=new Set('the a an of for to in on at by from and or but is are was were be been did does do didn has have had will would can could with without this that these those it its his her their our your you my we they i he she him them us as if so than then there here into about over why how what when who which where not no'.split(' '));
const words=t=>t.normalize('NFKC').toLowerCase().replace(/[’']s\b/g,'').match(/[\p{L}\p{N}]+/gu)??[];
// Compare word families, so "raced" and "race", or "chips" and "chip", count as one.
const stem=w=>w.length<5?w.replace(/s$/,''):w.replace(/(ing|ed|es|s)$/,'').replace(/e$/,'');
export const keys=t=>new Set(words(t).filter(w=>!stop.has(w)&&w.length>1).map(stem));

export function studioRoot(given){
 const own=path.resolve(here,'../../../..');
 const root=[given,process.env.STUDIO_ROOT,own].filter(Boolean).map(p=>path.resolve(p)).find(p=>fs.existsSync(path.join(p,'studio/app.mjs')));
 return root??fail('Studio not found. Pass --studio <folder that contains studio/app.mjs>');
}
export function episodes(root){
 const dir=path.join(root,'studio/projects');
 return fs.readdirSync(dir).filter(n=>n.startsWith('AUTO-')&&fs.existsSync(path.join(dir,n,'factory/draft.json')))
  .map(id=>({id,title:read(path.join(dir,id,'factory/draft.json')).title}));
}
// An episode may be named by any part of its ID.
export function loadEpisode(root,name){
 const all=episodes(root),found=all.filter(e=>name&&e.id.includes(name));
 if(found.length!==1)fail((found.length?'Several episodes match.':'No such episode with a draft.')+' Choose one:\n'+all.map(e=>'  '+e.id+'  '+e.title).join('\n'));
 const dir=path.join(root,'studio/projects',found[0].id),optional=p=>fs.existsSync(path.join(dir,p))?read(path.join(dir,p)):null;
 return {id:found[0].id,dir,draft:read(path.join(dir,'factory/draft.json')),plan:optional('timeline.json'),align:optional('factory/alignment.json'),titles:all};
}
export function spoken(plan,align){
 if(!plan||!align)fail('This episode has no measured speech yet. Run the check after the draft video exists.');
 return plan.scenes.flatMap(s=>s.audio.flatMap(a=>align[a.id].map(w=>({word:w.word.trim(),start:(s.from+a.from)/plan.fps+w.start,end:(s.from+a.from)/plan.fps+w.end,group:a.id,scene:s.id}))));
}

// ---- outliers: each video against the middle of its own channel
export function outliers(feeds,{min=1.5,youngDays=7}={}){
 const result=[],skipped=[];
 for(const [id,feed] of Object.entries(feeds)){
  if(!id.startsWith('UC'))continue;
  const observed=Date.parse(feed.observedAt);
  const items=feed.items.filter(v=>Number.isFinite(v.views)).map(v=>({...v,channel:id,age:(observed-Date.parse(v.publishedAt))/86400000}));
  const mature=items.filter(v=>v.age>=youngDays);
  // New uploads are still collecting views and would drag the middle down.
  if(mature.length<4){skipped.push({id,count:mature.length});continue}
  const middle=median(mature.map(v=>v.views));
  for(const v of items){
   const multiple=v.views/middle;
   if(multiple>=min)result.push({...v,middle,multiple,young:v.age<youngDays});
  }
 }
 return {result:result.sort((a,b)=>b.multiple-a.multiple),skipped};
}

// ---- package: title and thumbnail as one unit
const caps=t=>t.split(/\s+/).filter(w=>/^[A-Z]{3,}\W*$/.test(w)).length;
export const opening=t=>words(t).slice(0,1)[0]??'';
export function checkPackage(title,thumb,others=[]){
 const notes=[],length=[...title].length;
 if(length>100)notes.push('LỖI: tiêu đề '+length+' ký tự, YouTube chỉ nhận tối đa 100.');
 const visible=length>40?title.slice(0,40).replace(/\s+\S*$/,''):title;
 if(caps(title)>2)notes.push('Tiêu đề có hơn hai từ viết hoa toàn bộ.');
 if(thumb){
  const k=keys(title),shared=[...keys(thumb)].filter(w=>k.has(w));
  if(shared.length)notes.push('Chữ trên thumbnail lặp lại tiêu đề: '+shared.join(', ')+'. Thumbnail nên nói điều tiêu đề chưa nói.');
  if(words(thumb).length>4)notes.push('Thumbnail có '+words(thumb).length+' từ. Rút còn tối đa 4, tốt nhất là 3.');
 }else notes.push('Chưa có chữ thumbnail để đối chiếu. Dùng --thumb "…".');
 const same=others.filter(t=>opening(t)===opening(title));
 if(others.length>=3&&same.length/others.length>.6)notes.push(same.length+'/'+others.length+' tập khác cũng mở đầu bằng “'+opening(title)+'”. Cả kênh đang dùng một kiểu tiêu đề.');
 return {length,visible,notes};
}
// The concept is prose. Its on-image text is whatever it quotes.
export const quoted=t=>[...t.matchAll(/["“]([^"”]{2,60})["”]|(?<=\s)'([^']{2,60})'/g)].map(m=>m[1]??m[2]);

// ---- hook: what the viewer has actually heard, second by second
export function checkHook(title,speech,groups){
 const wanted=new Map(words(title).filter(w=>keys(w).size).map(w=>[stem(w),w])),heard=new Map();
 for(const w of speech)for(const k of keys(w.word))if(wanted.has(k)&&!heard.has(k))heard.set(k,w.start);
 const byGroup=new Map();for(const w of speech)byGroup.set(w.group,[...(byGroup.get(w.group)??[]),w]);
 // The signature is exact. Its measured words follow the order of the script.
 const first=groups[0],list=byGroup.get(first.id)??[],rot=list.findIndex(w=>/^rot\W*$/i.test(w.word)),alright=list.findIndex(w=>/^alright\W*$/i.test(w.word));
 const signature=rot>=0&&alright>=0?{from:list[alright].start,to:list[rot].end}:null;
 // A question that opens the video is the greeting "What—WHAT?!", not the puzzle.
 const question=speech.find((w,i)=>/\?/.test(w.word)&&!/^what\W*$/i.test(w.word))?.end??null;
 const gaps=[];
 // A word without length was placed by guesswork, so a pause beside it proves nothing.
 const sure=w=>w.end>w.start;
 for(let i=1;i<speech.length;i++){const gap=speech[i].start-speech[i-1].end;if(gap>=.8&&speech[i-1].end<30&&sure(speech[i])&&sure(speech[i-1]))gaps.push({at:speech[i-1].end,seconds:gap,before:speech[i].word})}
 const early=new Set([...heard].filter(([,at])=>at<=15).map(([k])=>k));
 // Speech recognition may mishear a word that the script does contain.
 const opened=new Set(speech.filter(w=>w.start<=15).map(w=>w.group)),written=new Set(groups.filter(g=>opened.has(g.id)).flatMap(g=>[...keys(g.en)]));
 const pick=f=>[...wanted].filter(([k])=>f(k)).map(([,w])=>w);
 return {signature,question,gaps,early:pick(k=>early.has(k)),unsure:pick(k=>!early.has(k)&&written.has(k)),missing:pick(k=>!early.has(k)&&!written.has(k))};
}

// ---- retention: a Studio export laid over the real scenes
function csv(text){
 return text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim()).map(line=>[...line.matchAll(/("(?:[^"]|"")*"|[^,;\t]*)(?:[,;\t]|$)/g)].map(m=>m[1].replace(/^"|"$/g,'').trim()).slice(0,-1));
}
export function parseRetention(text,duration){
 const rows=csv(text),num=v=>/^-?[\d.]+\s*%?$/.test(v??'')?Number(v.replace('%','')):NaN;
 const head=rows.find(r=>r.some(c=>/[a-z]/i.test(c)))??[];
 const named=re=>head.findIndex(c=>re.test(c)),pos=Math.max(0,named(/position|elapsed|time/i));
 let ret=named(/absolute/i);if(ret<0)ret=named(/retention|watching/i);if(ret<0||ret===pos)ret=pos+1;
 let points=rows.map(r=>[num(r[pos]),num(r[ret])]).filter(p=>p.every(Number.isFinite)).sort((a,b)=>a[0]-b[0]);
 if(points.length<8)fail('Fewer than 8 readable points. Export the audience retention chart of one video from YouTube Studio as CSV.');
 const last=points.at(-1)[0];
 // Position may be a fraction, a percentage or seconds; retention a fraction or a percentage.
 const unit=last<=1.01?duration:/%|percent/i.test(head[pos]??'')||(last<=100.5&&Math.abs(last-duration)>3)?duration/100:1;
 const scale=Math.max(...points.map(p=>p[1]))<=3?100:1;
 points=points.map(([x,y])=>({at:x*unit,watching:y*scale}));
 if(points.at(-1).at>duration*1.05)fail('The export is longer than this episode. Check that it belongs to the same video.');
 return points;
}
export function readRetention(points,plan,speech){
 const at=t=>{const i=points.findIndex(p=>p.at>=t);if(i<0)return points.at(-1).watching;if(!i)return points[0].watching;const a=points[i-1],b=points[i];return a.watching+(b.watching-a.watching)*(t-a.at)/(b.at-a.at||1)};
 const scenes=plan.scenes.map(s=>{const from=s.from/plan.fps,to=(s.from+s.duration)/plan.fps;return {id:s.id,from,to,lost:at(from)-at(to),rate:(at(from)-at(to))/(to-from)*10}});
 const steps=points.slice(1).map((p,i)=>({at:points[i].at,to:p.at,lost:points[i].watching-p.watching,rate:(points[i].watching-p.watching)/(p.at-points[i].at||1)}));
 const usual=median(steps.map(s=>Math.max(0,s.rate)));
 const cliffs=steps.filter(s=>s.lost>=1&&s.rate>=3*Math.max(usual,.01)).sort((a,b)=>b.lost-a.lost).slice(0,5)
  .map(s=>({...s,scene:scenes.find(x=>s.at>=x.from&&s.at<x.to)?.id,said:speech.filter(w=>w.end>=s.at-3&&w.start<=s.to+1).map(w=>w.word).join(' ')}));
 return {opening:at(0)-at(Math.min(30,points.at(-1).at)),end:points.at(-1).watching,scenes,cliffs,usual:usual*10};
}

// ---- shorts: runs of groups that can stand alone
export function shorts(plan,script,min=20,max=55){
 const clips=plan.scenes.flatMap(s=>s.audio.map(a=>({id:a.id,from:(s.from+a.from)/plan.fps,to:(s.from+a.from+a.duration)/plan.fps})));
 const text=new Map(script.groups.map(g=>[g.id,g.en])),found=[];
 for(let i=0;i<clips.length;i++)for(let j=i;j<clips.length;j++){
  const seconds=clips[j].to-clips[i].from;if(seconds>max)break;if(seconds<min)continue;
  const first=text.get(clips[i].id),whole=clips.slice(i,j+1).map(c=>text.get(c.id)).join(' '),doubts=[];
  if(/^(it|this|that|these|those|they|he|she|both|but|and|so|also|then|instead)\b/i.test(first))doubts.push('câu đầu dựa vào đoạn trước');
  if(!/\b(but|yet|except|instead|however|until|still|even)\b|\?/i.test(whole))doubts.push('chưa thấy cú xoay');
  if(!/[.!?]["”’]?$/.test(whole.trim()))doubts.push('chưa kết trọn câu');
  found.push({from:clips[i].from,to:clips[j].to,groups:clips.slice(i,j+1).map(c=>c.id),first,doubts});
 }
 // Offer different moments, not five versions of the same one.
 const near=x=>Math.abs(x.to-x.from-35),chosen=[];
 for(const x of found.sort((a,b)=>a.doubts.length-b.doubts.length||near(a)-near(b)))
  if(chosen.every(c=>Math.min(c.to,x.to)-Math.max(c.from,x.from)<.5*Math.min(c.to-c.from,x.to-x.from)))chosen.push(x);
 return chosen;
}

function main(argv){
 const flags={},args=[];
 for(let i=0;i<argv.length;i++)if(argv[i].startsWith('--'))flags[argv[i].slice(2)]=argv[++i]??fail('Missing value for '+argv[i-1]);else args.push(argv[i]);
 const [command,name,file]=args,print=console.log;
 if(!['outliers','package','hook','retention','shorts','episodes'].includes(command))return print('youtube.mjs episodes | outliers [--min 1.5] | package <tập> [--title …] [--thumb …] | hook <tập> | retention <tập> <file.csv> | shorts <tập>\nTùy chọn chung: --studio <thư mục>');
 const root=studioRoot(flags.studio);
 if(command==='episodes')return episodes(root).forEach(e=>print(e.id+'  '+e.title));
 if(command==='outliers'){
  const local=path.join(root,'studio/breakouts.local.json');if(!fs.existsSync(local))fail('No channel data yet. Open Studio → Đề tài → Video bùng nổ and press “Cập nhật”.');
  const {feeds,added=[]}=read(local),{result,skipped}=outliers(feeds,{min:Number(flags.min??1.5)});
  const names=new Map([...[...fs.readFileSync(path.join(root,'studio/breakouts.mjs'),'utf8').matchAll(/\['(UC[\w-]{22})','([^']+)'\]/g)].map(m=>[m[1],m[2]]),...added.map(c=>[c.id,c.name])]);
  for(const v of result.slice(0,30))print(v.multiple.toFixed(1)+'x  '+v.views.toLocaleString('vi-VN')+' lượt xem / mức giữa '+Math.round(v.middle).toLocaleString('vi-VN')+'  '+(names.get(v.channel)??v.channel)+' · '+Math.round(v.age)+' ngày'+(v.young?' · còn mới, đang tăng':'')+'\n      '+v.title+'\n      https://youtu.be/'+v.id);
  if(result.length>30)print('… và '+(result.length-30)+' video khác. Dùng --min để lọc cao hơn.');
  if(!result.length)print('Không có video nào vượt ngưỡng.');
  for(const s of skipped)print('Bỏ qua '+(names.get(s.id)??s.id)+': chỉ có '+s.count+' video đủ 7 ngày tuổi, chưa đủ 4 để lấy mức giữa.');
  const oldest=Math.min(...Object.entries(feeds).filter(([k])=>k.startsWith('UC')).map(([,f])=>Date.parse(f.observedAt)));
  if(Number.isFinite(oldest))print('Số liệu lấy lúc '+new Date(oldest).toLocaleString('vi-VN')+'.');
  return;
 }
 const e=loadEpisode(root,name);print(e.id+' · '+e.draft.title+'\n');
 if(command==='package'){
  const title=flags.title??e.draft.title,concept=quoted(e.draft.thumbnailConcept),thumb=flags.thumb??concept[0];
  const r=checkPackage(title,thumb,e.titles.filter(x=>x.id!==e.id).map(x=>x.title));
  print('Tiêu đề: '+title+' ('+r.length+' ký tự)\n40 ký tự đầu: '+r.visible+'\nChữ thumbnail'+(flags.thumb?'':' theo ý tưởng')+': '+(thumb??'—'));
  r.notes.forEach(n=>print('- '+n));
  const image=path.join(e.dir,'renders/factory-publish/THUMBNAIL.png');
  if(fs.existsSync(image)){
   const out=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'youtube-lab-')),'feed-size.png');
   // The same picture at a phone list size and at a home feed size, side by side.
   const made=spawnSync('ffmpeg',['-v','error','-y','-i',image,'-filter_complex','[0]split[a][b];[a]scale=168:94:flags=lanczos,pad=168:180:0:43:color=0x0f0f0f[s];[b]scale=320:180:flags=lanczos[m];[s][m]hstack',out]);
   print(made.status===0?'Ảnh ở cỡ thật trên YouTube (168 và 320 px), hãy mở ra xem: '+out:'Không tạo được ảnh thu nhỏ: '+(made.error?.message??made.stderr));
   print('Ảnh hiện tại là một khung hình cắt từ video, không phải ảnh vẽ theo ý tưởng thumbnail.');
  }
  return;
 }
 const speech=spoken(e.plan,e.align);
 if(command==='hook'){
  const r=checkHook(e.draft.title,speech,e.draft.script.groups),length=e.plan.duration/e.plan.fps;
  print('0–15 giây người xem nghe: '+speech.filter(w=>w.start<=15).map(w=>w.word).join(' '));
  print('Từ khóa tiêu đề đã nghe trong 15 giây: '+(r.early.join(', ')||'không có')+(r.unsure.length?' · có trong lời đoạn này, cần nghe lại: '+r.unsure.join(', '):'')+(r.missing.length?' · chưa có: '+r.missing.join(', '):''));
  if(r.signature)print('Câu cửa miệng: '+r.signature.from.toFixed(1)+'–'+r.signature.to.toFixed(1)+' giây ('+Math.round(100*(r.signature.to-r.signature.from)/length)+'% cả video)');
  print('Câu hỏi đầu tiên hỏi xong lúc: '+(r.question===null?'không có câu hỏi nào':r.question.toFixed(1)+' giây'));
  for(const g of r.gaps)print('- Im '+g.seconds.toFixed(1)+' giây lúc '+clock(g.at)+', trước “'+g.before+'”');
  print('Mốc lấy từ nhận dạng lời đọc. Nghe lại trước khi sửa.');
 }
 if(command==='retention'){
  if(!file)fail('Pass the CSV exported from YouTube Studio');
  const r=readRetention(parseRetention(fs.readFileSync(file,'utf8'),e.plan.duration/e.plan.fps),e.plan,speech);
  print('Mất trong 30 giây đầu: '+r.opening.toFixed(1)+' điểm % · còn lại cuối video: '+r.end.toFixed(1)+'%\nMức mất thường: '+r.usual.toFixed(1)+' điểm mỗi 10 giây\n');
  for(const s of r.scenes)print(s.id+'  '+clock(s.from)+'–'+clock(s.to)+'  mất '+s.lost.toFixed(1)+' điểm  ('+s.rate.toFixed(1)+' mỗi 10 giây)');
  print(r.cliffs.length?'\nChỗ rơi mạnh nhất:':'\nKhông có chỗ rơi đột ngột. Người xem rời đi đều đặn.');
  for(const c of r.cliffs)print('- '+clock(c.at)+' '+(c.scene??'')+' mất '+c.lost.toFixed(1)+' điểm: “'+c.said+'”');
 }
 if(command==='shorts'){
  const list=shorts(e.plan,e.draft.script);
  if(!list.length)print('Không có đoạn 20–55 giây nào khớp ranh giới lời đọc.');
  for(const s of list.slice(0,5))print(clock(s.from)+'–'+clock(s.to)+' ('+Math.round(s.to-s.from)+' giây) '+s.groups.join('+')+'\n  “'+s.first+'”'+(s.doubts.length?'\n  Cần xem: '+s.doubts.join('; '):''));
 }
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){try{main(process.argv.slice(2))}catch(e){console.error('LỖI: '+e.message);process.exitCode=1}}
