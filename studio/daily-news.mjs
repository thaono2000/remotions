import fs from 'node:fs';
import path from 'node:path';
import {articlePublisher,publisherFor,reportingOrigin} from './news.mjs';
import {refreshFeed} from './research.mjs';
import {atomic,fingerprint} from './v3-cache.mjs';
import {insist} from './core.mjs';

const day=86400000;
const headlineText=title=>title.replace(/\b(?:ai|Ai)\b/g,' '); // Vietnamese pronoun, distinct from AI
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
const actions=new Set('restrict export launch recover strengthen resign raise cut sentence pass'.split(' '));
const ignored=new Set('the and for from over how what why who when will with amid after before new says say said has have that this its their they into about two first live latest news update updates world watch video today more out are was his her she than could would under reuters associated press afp cua cac mot nhung voi sau khi tren tai cho trong den tu duoc noi van dang theo nay thuc day tuyen phan ung'.split(' '));

export function terms(title){
 const text=fold(headlineText(title).replace(/(?<!\p{L})Mỹ(?!\p{L})/gu,'USA')).replace(/\bu\.s\.?\b/g,'usa').replace(/\b(?:federal reserve|cuc du tru lien bang)\b/g,'fed')
  .replace(/\b(?:lai suat|interest rates?)\b/g,'rates').replace(/\b(?:cuts?|cutting|slashe[sd]|giam)\b/g,'cut')
  .replace(/\btang cuong\b/g,'strengthen')
  .replace(/\b(?:rais(?:e|es|ed)|hikes?|tang)\b/g,'raise').replace(/\b(?:tariffs?|thue quan)\b/g,'tariff')
  .replace(/\b(?:inflation|lam phat)\b/g,'inflation').replace(/\b(?:china|trung quoc)\b/g,'china')
  .replace(/\b(?:lawmakers|congress|(?:usa|us)\W+house|quoc hoi)\b/g,'legislature')
  .replace(/\b(?:u\.k\.?|british|united kingdom)\b/g,'uk').replace(/\b(?:sentenced|sentences|sentence)\b/g,'sentence')
  .replace(/\b(?:raping|raped)\b/g,'rape')
  .replace(/\b(?:passed|passes|passage|approves?|votes? to|thong qua|nhat tri)\b/g,'pass')
  .replace(/\b(?:controls?|restrictions?|tighten(?:ing|s)?|siet|han che|kiem soat)\b/g,'restrict')
  .replace(/\b(?:exports?|xuat khau)\b/g,'export').replace(/\b(?:chips?|semiconductors?)\b/g,'chip')
  .replace(/\b(?:bill|luat)\b/g,'bill').replace(/\b(?:european union|european)\b/g,'eu')
  .replace(/\b(?:explosions?|blasts?)\b/g,'blast').replace(/\b(?:investigators?|investigate)\b/g,'probe')
  .replace(/\b(?:north korea|trieu tien)\b/g,'northkorea').replace(/\b(?:hat nhan|nuclear)\b/g,'nuclear')
  .replace(/\b(?:strengthen|bolster)\b/g,'strengthen').replace(/\b(?:luc luong|forces|arsenal)\b/g,'forces')
  .replace(/\bsom\b/g,'early')
  .replace(/\b(?:extend(?:s|ed|ing)?|extensions?|renew(?:s|ed|al)?|gia han)\b/g,'extend')
  .replace(/\b(?:truces?|dinh chien)\b/g,'truce').replace(/\bthuong mai\b/g,'trade')
  .replace(/\b(?:resigns?|tu chuc)\b/g,'resign').replace(/\b(?:nghi si|congresswoman)\b/g,'legislature')
  .replace(/\b(?:thu hoi|catch|recover)\b/g,'recover').replace(/\b(?:ten lua|rocket)\b/g,'rocket')
  .replace(/\b(?:phong|launch(?:es|ed)?)\s+(?=(?:ten lua )?starship)/g,'launch ')
  .replace(/\b(?:united states|us)\b/g,'usa').replace(/\b(?:oil|dau mo)\b/g,'oil');
 return new Set((text.match(/[\p{L}\d]+/gu)??[]).filter(t=>(t.length>=3||['ai','eu','uk','un'].includes(t))&&!ignored.has(t)));
}

function similarity(a,b){
 const same=[...a].filter(t=>b.has(t)).length;
 if(same===a.size&&same===b.size&&same>=3)return 1;
 if(same<3||a.has('cut')&&b.has('raise')||a.has('raise')&&b.has('cut'))return 0;
 return 2*same/(a.size+b.size);
}

// The verification ledger already separates exclusions from accepted articles.
// Count one verdict per URL across repeated episodes, preferring the newest.
export function historyFromPackets(packets){
 const latest=new Map();
 for(const p of packets){
  const rows=[...p.sources,...p.excluded.map(({source,verdict})=>({...source,verification:verdict}))];
  for(const s of rows){
   const v=s.verification;
   if(!['primary','reporting'].includes(s.kind)||!['corroborated','unverified','conflicting'].includes(v?.status))continue;
   if(!URL.canParse(s.url)||!Number.isFinite(Date.parse(s.observedAt)))continue;
   try{reportingOrigin({...s,originDomain:v.originDomain??s.originDomain})}catch{continue}
   const u=new URL(s.url);
   u.hash='';
   for(const k of [...u.searchParams.keys()])if(/^utm_|^(gclid|fbclid)$/i.test(k))u.searchParams.delete(k);
   const key=u.href;
   if(!latest.has(key)||Date.parse(latest.get(key).observedAt)<Date.parse(s.observedAt))
    latest.set(key,{...s,url:key,originDomain:v.originDomain??s.originDomain});
  }
 }
 const counts=new Map();
 for(const s of latest.values()){
  const domain=reportingOrigin(s);
  const row=counts.get(domain)??{corroborated:0,unverified:0,conflicting:0};
  row[s.verification.status]++;
  counts.set(domain,row);
 }
 return {counts,latest};
}

async function localEvidence(dir){
 const packets=[];
 if(fs.existsSync(dir))for(const entry of await fs.promises.readdir(dir,{withFileTypes:true})){
  if(!entry.isDirectory()||!entry.name.startsWith('AUTO-'))continue;
  try{
   const file=path.join(dir,entry.name,'factory','evidence.json');
   const packet=JSON.parse(await fs.promises.readFile(file,'utf8'));
   if(Array.isArray(packet.sources)&&Array.isArray(packet.excluded))packets.push(packet);
  }catch{/* A draft can still be collecting its evidence. */}
 }
 return historyFromPackets(packets);
}

function assess(a,history,now){
 const verified=history.latest.get(a.url);
 const origin=reportingOrigin(verified?.originDomain?verified:a);
 const stats=history.counts.get(origin)??{corroborated:0,unverified:0,conflicting:0};
 const {corroborated,unverified,conflicting}=stats;
 const opinion=/\b(opinion|editorial|commentary|sponsored|advertorial|best .{1,30} (companies|deals|products)|quang cao|binh luan)\b/.test(fold(a.title));
 const unattributedWire=!a.originDomain&&!verified?.originDomain&&/\/wirestory\//i.test(a.url);
 const named=Boolean(a.byline||a.originDomain||verified?.originDomain);
 const past=Math.round(25*(corroborated+2)/(corroborated+unverified+2*conflicting+4));
 const status=verified?.verification.status??null;
 const reliability=Math.round(20+(named?15:0)+(opinion?0:20)+(now-Date.parse(a.publishedAt)<day?10:5)+past+(publisherFor(origin)?.priority?10:0));
 return {...a,origin,stats,status,opinion,unattributedWire,reliability:Math.min(100,reliability)};
}

const formats=[
 [/\b(trade|tariffs?|thuong mai)\b.*\b(truce|pause|dinh chien)\b|\b(truce|pause|dinh chien)\b.*\b(trade|tariffs?|thuong mai)\b/,'Thương mại','Đọc tờ thỏa thuận như một hợp đồng: hai bên tạm dừng việc gì, tới ngày nào, và còn bỏ ngỏ điều gì?', 'What exactly did both sides agree to stop doing, and until when?', 'Hai đối thủ cùng giữ một nút tạm dừng. Host đọc phần chữ nhỏ.',
  'Từ GATT tới WTO · WTO','https://www.wto.org/english/thewto_e/history_e/history_e.htm'],
 [/\b(fed|rates?|inflation|mortgage|central bank|ngan hang trung uong|lai suat|lam phat|gia ca)\b/,'Tiền tệ','Ai quyết định chi phí vay và lúc nào hóa đơn mới đổi?', 'Who actually changes the number on your next bill?', 'Chủ tiệm bánh đòi dùng mã giảm giá cho khoản vay. Host lật hợp đồng.',
  'Lạm phát Mỹ 1965–1982 · Fed History','https://www.federalreservehistory.org/essays/great-inflation'],
 [/\b(trade|tariff|imports?|exports?|customs|thuong mai|xuat khau)\b/,'Thương mại','Theo một kiện hàng qua biên giới. Ai trả phí trước và ai chịu chi phí sau cùng?', 'Who gets the bill when a box crosses the border?', 'Kiện hàng chuyền hóa đơn giữa nhà nhập khẩu và người mua.',
  'Từ GATT tới WTO · WTO','https://www.wto.org/english/thewto_e/history_e/history_e.htm'],
 [/\b(oil|gas|energy|opec|fuel|petrol|xang|nang luong)\b/,'Năng lượng','Lần theo một lít nhiên liệu từ cảng tới cây xăng.', 'What happens between the oil tanker and your gas pump?', 'Tài xế đuổi theo bảng giá. Host giữ lại hóa đơn cũ.',
  'An ninh dầu mỏ và sự hình thành IEA','https://www.iea.org/about/mission/history-of-the-iea'],
 [/\b(ai|robots?|artificial intelligence|tri tue nhan tao|chatgpt)\b/,'Công nghệ','Đặt lời quảng cáo cạnh một công việc cụ thể và kiểm tra ai chịu trách nhiệm.', 'Who checks the machine that checks your work?', 'Nhân viên giao việc cho robot rồi nhận lại phiếu yêu cầu kiểm tra.',
  'Các mốc xây dựng khung quản lý rủi ro AI · NIST','https://www.nist.gov/itl/ai-risk-management-framework'],
 [/\b(climate|emissions?|carbon|khi hau)\b/,'Khí hậu','Đối chiếu cam kết và cách đo kết quả thực tế.', 'Who keeps score when countries make a climate promise?', 'Host so hai thước đo có đơn vị khác nhau.',
  'Thỏa thuận Paris · UNFCCC','https://unfccc.int/process-and-meetings/the-paris-agreement']
];
const fallback=['Thời sự','Đặt tiêu đề cạnh tài liệu gốc và tìm người chịu tác động đầu tiên.', 'Who makes the call, and who feels it first?', 'Host tách lời tuyên bố và bằng chứng thành hai tờ giấy.'];
const sensitive=/\b(kill\w*|dead\w*|deaths?|died|dies|blast\w*|explosion\w*|war|toxic spill|assault|crash\w*|victims?|shooting|missiles?|earthquake|flood\w*|attacks?|rap(?:e|ed|ing)|strike[s]?|suicide|hostages?|casualties|bomb\w*|qua doi|thiet mang|tu vong|chien tranh|tan cong|nan nhan|thien tai|dong dat|tai nan|lu lut|sat hai|hiep dam|con tin|no sung|danh bom|bi thuong|chay rung|murder|genocide|human trafficking|buon nguoi|abuse|xam hai|sexual\w*|gioi tinh|tinh duc|torture|nuclear|hat nhan)\b/;

// A newsletter can lead with one story and list ten others in its title.
const digest=/\b(morning|evening|daily|weekly) (risk report|report|briefing|bid)\b|\bnewsletter\b|\bstories you may have missed\b/i;
// What a headline is about, without the side story after "amid" or "despite".
function mainPoint(title){
 const text=fold(headlineText(title)).replace(/\b(?:trad(?:e|es|ed|ing)) (?=(?:blame|accusations?|fire|barbs|blows|insults|threats|strikes|attacks)\b)/g,''),[head]=text.split(/\b(?:amid|despite|ahead of|bat chap|giua luc)\b/);
 return head.trim().split(/\s+/).length>=4?head:text;
}

export function rankEvents(items,archive=[],history=historyFromPackets([]),now=Date.now()){
 const groups=[],seen=new Set();
 const counts=new Map();
 for(const a of items)for(const term of terms(a.title))counts.set(term,(counts.get(term)??0)+1);
 for(const a of [...items].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.url.localeCompare(b.url))){
  const age=now-Date.parse(a.publishedAt);
  if(!(age>=-300000&&age<=3*day)||seen.has(a.url))continue;
  seen.add(a.url);
  const keys=terms(a.title);
  if(keys.size<3)continue;
  let best=null,score=0;
  for(const group of groups){
   // A pair of uncommon words plus a third anchor can survive very different headlines.
   const match=Math.max(...group.samples.map(sample=>{
    const value=similarity(sample,keys);
    if(!value)return 0;
    const shared=[...keys].filter(t=>sample.has(t));
    const rare=shared.filter(t=>counts.get(t)<=3&&t.length>=5).length;
    if(value>=.32&&rare>=2)return Math.max(.5,value);
    if(value>=.25&&shared.some(t=>actions.has(t))&&
     (shared.length>=4||rare>=1&&shared.every(t=>t.length>=5)))return Math.max(.5,value);
    return value;
   }));
   if(match>score&&match>=.5){best=group;score=match}
  }
  if(!best){best={keys,samples:[],articles:[]};groups.push(best)}
  if(best.samples.length<10)best.samples.push(keys);
  best.articles.push(assess(a,history,now));
 }
 const previous=[...archive,...[...history.latest.values()].filter(s=>s.verification.status==='corroborated')
  .map(s=>({url:s.url,title:s.title,publisher:s.publisher,publishedAt:s.publicationDate}))].flatMap(a=>{
   if(!(Date.parse(a.publishedAt)<now-3*day)||!a.title||seen.has(a.url))return [];
   if(['conflicting','unverified'].includes(history.latest.get(a.url)?.verification.status))return [];
   try{const u=new URL(a.url);if(!articlePublisher(u)||u.username||u.password||u.protocol!=='https:'||a.url.length>2000)return []}catch{return []}
   return [{...a,keys:terms(a.title)}];
  });
 const ranked=[];
 for(const {keys,articles} of groups){
  const leads=articles.filter(a=>!a.unattributedWire&&!a.opinion&&!['conflicting','unverified'].includes(a.status));
  if(!leads.length)continue;

  const distinct=[],origins=new Set(),hosts=new Set();
  // Keep syndication credits even if that host also published its own story.
  const knownCopies=[];
  const credited=a=>Number(Boolean(a.originDomain||a.origin!==a.domain));
  for(const a of [...leads].sort((a,b)=>credited(b)-credited(a))){
   const termsA=terms(a.title);
   const copy=knownCopies.some(other=>similarity(other,termsA)>=.9);
   knownCopies.push(termsA);
   if(copy||hosts.has(a.domain)||origins.has(a.origin))continue;
   distinct.push({a,keys:termsA});origins.add(a.origin);hosts.add(a.domain);
  }
  distinct.sort((x,y)=>Number(digest.test(x.a.title))-Number(digest.test(y.a.title))||y.a.publishedAt.localeCompare(x.a.publishedAt));
  const primary=distinct[0].a,title=primary.title;
  const writing=fold(leads.map(a=>headlineText(a.title)).join(' '));
  const serious=sensitive.test(writing);
  // The idea must fit the title that becomes the video. One article mentioning a
  // chip is not enough; without a match there, most headlines have to agree.
  const points=distinct.map(x=>mainPoint(x.a.title));
  const about=pattern=>pattern.test(points[0])||points.filter(t=>pattern.test(t)).length*2>points.length;
  const format=formats.find(([pattern])=>pattern.test(points[0]))??formats.find(([pattern])=>about(pattern));
  let [category,angle,question,character,label,url]=format?format.slice(1):fallback;
  if(about(/\b(chips?|semiconductors?)\b/)){
   category='Công nghệ';
   if(about(/\b(exports?|xuat khau|access|curbs?|restrict\w*|controls?|crackdown|bans?|bill|customs)\b/)){
    angle='Theo hành trình của một con chip từ nhà thiết kế tới nhà máy rồi qua hải quan. Ai có quyền chặn lô hàng?';
    question='How many borders does one tiny chip have to cross?';
    character='Một con chip kéo theo cả vali giấy tờ. Host kiểm tra từng con dấu.';
   }else if(about(/\b(origins?|made in|xuat xu|labels?)\b/)){
    angle='Tách nơi thiết kế, nơi sản xuất và nơi đóng gói để giải thích xuất xứ của chip.';
    question='Which factory gets to put its country on a chip?';
    character='Host thử dán ba nhãn xuất xứ lên một con chip nhỏ hơn cả nhãn.';
   }else{
    angle='Đi từ một thiết bị quen thuộc vào con chip bên trong: nó làm gì, và ai đang phụ thuộc vào nó?';
    question='Why does everyone suddenly care about something smaller than a fingernail?';
    character='Host cầm kính lúp tìm con chip rồi lỡ tay hắt hơi.';
   }
  }
  if(about(/\b(movies?|cinema|film|screenings?|phim)\b/)){
   category='Văn hóa';
   angle='Lần theo đường đi từ bản phim hoàn chỉnh tới lịch chiếu tại từng thị trường.';
   question='Who gets the final say on whether a movie reaches your theater?';
   character='Chủ rạp có bắp rang, có vé, nhưng thiếu một chữ ký để mở màn.';
  }
  if(about(/\b(sanctions?|trung phat)\b/)){
   category='Chính sách';
   angle='So sánh mục tiêu của một biện pháp trừng phạt với cách đo tác động thực tế.';
   question='How do you tell whether a sanction worked?';
   character='Host đặt chồng giấy tờ lên cân rồi nhận ra mình vừa đo sai thứ.';
  }
  if(about(/\b(election|resigns?|resignation|tu chuc|bau cu)\b/)){
   category='Chính trị';
   angle='Theo dõi quyền quyết định trước và sau khi vị trí đổi người.';
   question='When a seat changes hands, what actually changes with it?';
   character='Host đổi bảng tên trên ghế rồi lật lại quyển nội quy.';
  }
  if(about(/\b(nasa|satellites?|telescopes?|space station|spacewalk|astronauts?)\b/)){
   category='Khoa học';
   angle='Đi từ một chi tiết trong tin tới cách người ta kiểm tra nó ngoài không gian.';
   question='What does it take to get one clear answer from space?';
   character='Host gọi lên vũ trụ rồi bị bảo giữ máy.';
  }
  if(about(/\b(rockets?|starship|ten lua)\b/)){
   category='Khoa học';
   angle='Phân biệt các mốc phóng, thu hồi và tái sử dụng bằng một mô hình giấy.';
   question='Getting into space is hard. How do you get the hardware back?';
   character='Host ngắm mô hình tên lửa rồi mở hóa đơn linh kiện.';
  }
  if(serious){
   angle='Dựng dòng thời gian, tách số liệu xác nhận khỏi thông tin đang chờ kiểm chứng.';
   question='What is confirmed so far, and what is still unclear?';
   if(about(/\b(nuclear|hat nhan)\b/)){
    question='How do we tell a public announcement from a measurable change?';
    angle='So sánh tuyên bố công khai với những gì quan sát viên độc lập có thể xác nhận.';
   }else if(about(/\b(dies|died|qua doi)\b/)){
    question='Which moment in this life changed what came next?';
    angle='Chọn một cột mốc có tư liệu gốc để kể về di sản của nhân vật.';
   }else if(about(/\b(court|sentence|sentenced|toa an)\b/)){
    question='What did the court actually decide?';
    angle='Đối chiếu phán quyết với tiêu đề báo, tránh mô tả gây tổn thương cho nạn nhân.';
   }
   character='Giọng nghiêm túc. Dùng bản đồ hoặc mốc thời gian, tránh đùa về nạn nhân.';
  }
  let best=null,bestMatch=.42;
  for(const candidate of previous){
   const match=similarity(keys,candidate.keys);
   if(match>bestMatch||match===bestMatch&&(!best||Date.parse(candidate.publishedAt)>Date.parse(best.publishedAt))){
    best=candidate;bestMatch=match;
   }
  }
  const context=best?[{title:best.title,url:best.url,date:best.publishedAt}]:[];
  if(url)context.push({title:label,url,date:null});
  const termsForSearch=primary.title.replace(/[^\p{L}\d ]/gu,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,12).join(' ');
  const before=new Date(now-3*day).toISOString().slice(0,10);
  const historyQuery=termsForSearch.slice(0,280)+' background timeline before:'+before;
  // Capital letters also start sentences and fill title-case headlines, so a
  // name needs a second headline, or a place inside a normal sentence.
  const capitals=title.split(/\s+/).filter(w=>/^\p{L}/u.test(w)),titleCase=capitals.filter(w=>/^\p{Lu}/u.test(w)).length>capitals.length*.6;
  const subject=title.match(/^['‘“]([^'’”]{3,42})['’”]/)?.[1]??[...title.matchAll(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g)]
   .find(m=>distinct.slice(1).some(x=>x.a.title.includes(m[0]))||m.index>0&&!titleCase)?.[0];
  if(subject&&!serious&&category==='Thời sự'&&!/\b(?:With|After|Over|From|The|Hit|For|And|Will|How|Why|Who|What)\b/.test(subject)){
   question='Why is '+subject+' in the headlines, and what changed?';
  }
  if(!serious&&about(/\b(inflation|lam phat)\b/)&&!about(/\b(fed|interest rates?|lai suat)\b/)){
   question=/\b(forecast\w*|du bao)\b/.test(writing)
    ?'Does a new inflation forecast change the price of your groceries today?'
    :'How can inflation slow down while your grocery bill stays high?';
   angle='So sánh tốc độ tăng giá với giá của cùng một giỏ hàng qua hai kỳ.';
   character='Chủ tiệm bánh đợi giá bột mì giảm khi mũi tên lạm phát đi xuống.';
  }
  const components={
   coverage:Math.min(30,distinct.length*10),
   freshness:now-Date.parse(primary.publishedAt)<12*3600000?20:now-Date.parse(primary.publishedAt)<day?15:5,
   reliability:Math.round(distinct.reduce((n,x)=>n+x.a.reliability,0)/distinct.length/5),
   visual:category==='Thời sự'?5:12,
   humor:serious?0:category==='Thời sự'?3:8,
   context:context.length?10:0
  };
  ranked.push({id:fingerprint(primary.url).slice(0,20),title,category,serious,angle,character,
   hook:'What—WHAT?! '+question,context,historyQuery,components,
   score:Object.values(components).reduce((n,x)=>n+x,0),origins:distinct.length,
   articles:[...distinct.map(x=>x.a),...articles.filter(a=>!distinct.some(x=>x.a===a))]});
 }
 ranked.sort((a,b)=>Number(b.origins>1)-Number(a.origins>1)||b.score-a.score||b.origins-a.origins||
  b.articles[0].publishedAt.localeCompare(a.articles[0].publishedAt)||a.id.localeCompare(b.id));
 // Give a comedy channel a varied slate. Fall back only when the day is sparse.
 const choices=[],reserve=[],hooks=new Map();
 let sober=0;
 for(const idea of ranked){
  const count=hooks.get(idea.hook)??0;
  if(count>=2||idea.serious&&sober>=4){reserve.push(idea);continue}
  choices.push(idea);
  if(idea.serious)sober++;
  hooks.set(idea.hook,count+1);
 }
 return choices.concat(reserve.slice(0,Math.max(0,10-choices.length))).slice(0,20);
}

export function briefFor(event){
 return {title:event.title.slice(0,300),angle:event.angle,hook:event.hook,character:event.character,
  historyQuery:event.historyQuery,links:event.articles.slice(0,event.origins).slice(0,5).map(a=>a.url),
  archive:event.context.map(c=>c.url)};
}

export function validateBrief(b){
 const result={};
 for(const k of ['title','angle','hook','character','historyQuery']){
  insist(typeof b[k]==='string'&&b[k].trim()&&b[k].length<=500,'Invalid daily brief '+k);
  result[k]=b[k];
 }
 for(const [key,limit] of [['links',5],['archive',2]]){
  insist(Array.isArray(b[key])&&b[key].length<=limit&&(key==='archive'||b[key].length),'Invalid lead list');
  result[key]=b[key].map(link=>{
   const u=new URL(link);
   insist(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2000&&
    (articlePublisher(u)||key==='archive'&&formats.some(f=>f.at(-1)===u.href)),'Invalid lead URL');
   return u.href;
  });
 }
 return result;
}

// Daily edition rolls over at 07:00 in Vietnam (00:00 UTC).
const edition=ms=>new Date(ms).toISOString().slice(0,10);
export function dailyDesk(studio,{fetchNews=()=>refreshFeed('news'),clock=Date.now}={}){
 const file=path.join(studio,'daily-news.local.json');
 let data={archive:[],events:[]};
 let running=null,lastError=null,lastTry=0;
 if(fs.existsSync(file)){
  try{
   const saved=JSON.parse(fs.readFileSync(file,'utf8'));
   insist(Array.isArray(saved.archive)&&Array.isArray(saved.events)&&Number.isFinite(Date.parse(saved.observedAt)),'Invalid daily edition');
   data=saved;
  }catch{lastError='Không đọc được bản tin đã lưu. Cần lấy lại tin.'}
 }
 function state(){
  const {archive,...view}=data;
  return {...view,running:Boolean(running),lastError,stale:!data.observedAt||edition(Date.parse(data.observedAt))!==edition(clock())};
 }
 function refresh(){
  if(running)return running;
  lastTry=clock();
  running=Promise.all([fetchNews(),localEvidence(path.join(studio,'projects'))]).then(([feed,history])=>{
   const now=clock();
   const combined=new Map(data.archive.map(a=>[a.url,a]));
   // The archive only compares titles; teasers stay with today's topics.
   for(const {summary,...a} of feed.items)combined.set(a.url,a);
   const archive=[...combined.values()].filter(a=>now-Date.parse(a.publishedAt)<=90*day)
    .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,6000);
   const events=rankEvents(feed.items,archive,history,now);
   insist(events.length,'Chưa có đề tài phù hợp trong 72 giờ qua. Giữ kết quả cũ.');
   const next={observedAt:feed.observedAt,missing:feed.missing,articleCount:feed.items.length,
    sourceCount:new Set(feed.items.map(a=>a.domain)).size,archive,events};
   atomic(file,next);
   data=next;lastError=null;
  }).catch(e=>{lastError=e.message;throw e}).finally(()=>{running=null});
  return running;
 }
 function tick(){
  const now=clock();
  if(!running&&(!lastError||now-lastTry>=3600000)&&(!data.observedAt||edition(now)!==edition(Date.parse(data.observedAt))))
   return refresh().catch(()=>{});
 }
 return {refresh,state,tick};
}
