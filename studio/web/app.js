import {mountNiches} from './niches.js';
import {mountBreakouts} from './breakouts.js';
import {askDialog,effortName,openBoard,overlapNote,postedVideo,stopReason,usageRow} from './board.js';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let factoryState=null,factorySelected='',factoryEpisode=null;
let state=null,section='Factory',polling=false;
let deskTab='today',research=null,trendQuery='',channel=null,publishing='',disk=null;
const tabs=['Factory','Trending','Channel'];
const labels={Factory:'Sản xuất',Trending:'Đề tài',Channel:'Kênh'};
const icons={Factory:'✦',Trending:'↗',Channel:'▶'};
const stageNames={CREATED:'Chuẩn bị',PREFLIGHT:'Kiểm tra máy',RESEARCH:'Tìm và kiểm chứng nguồn',WRITING:'Viết kịch bản',SCRIPT_REPAIR:'Sửa kịch bản',SCRIPT_READY:'Chờ duyệt kịch bản',ASSETS_AND_VOICE:'Vẽ hình và đọc giọng',VOICE_REPAIR:'Đọc lại câu cuối',ALIGNMENT:'Khớp lời',ALIGNMENT_REPAIR:'Sửa cảnh',DIRECTOR_QA:'Soát nội dung',REVIEW_RENDER:'Dựng video 1080p',RENDER_REPAIR:'Sửa và dựng lại',REVIEW_READY:'Chờ duyệt',REVISING:'Lên phương án sửa',PRODUCING:'Đóng gói video',COMPLETED:'Đã xuất 1080p',BLOCKED:'Bị dừng'};
const localTime=t=>new Date(t).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'});
const clock=s=>Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0');
const duration=s=>s<60?s+' giây':Math.floor(s/60)+' phút '+(s%60)+' giây';
function notice(msg){$('notice').textContent=msg;$('notice').hidden=!msg}
async function get(url){const r=await fetch(url),v=await r.json();if(!r.ok)throw Error(v.error||r.statusText);return v}
// The dashboard makes a new token each time it starts. A page that was open
// before gets the new one and asks once more; the refused request did nothing.
async function post(url,value,again=true){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token},body:JSON.stringify(value)});
  const v=await r.json();if(r.ok)return v;
  if(again&&v.error==='Invalid local action token'){state=await get('/api/state');return post(url,value,false)}
  throw Error(v.error||r.statusText);
}
function bind(id,fn,refused=notice){const e=$(id);if(e)e.addEventListener('click',async event=>{try{await fn(event)}catch(err){refused(err.message)}})}
function form(id,fn,refused=notice){$(id).addEventListener('submit',async e=>{e.preventDefault();try{await fn(e)}catch(err){refused(err.message)}})}
const isRunning=()=>state?.jobs.some(j=>j.status==='running')||factoryState?.worker?.running===true;
function buttonsDisabled(){return isRunning()?'disabled':''}
// Another episode does not stop this one: its job waits in line.
const jobOf=id=>state?.jobs.find(j=>j.episode===id&&['running','queued'].includes(j.status));
const workers=()=>factoryState?.workers??[factoryState?.worker].filter(w=>w?.running);
const isBusy=id=>!!jobOf(id)||workers().some(w=>w.id===id);
const queued=()=>state?.jobs.filter(j=>j.status==='queued').reverse()??[];
function nav(){
 const waiting=(factoryState?.episodes??[]).filter(e=>urgent(episodeState(e))).length;
 $('nav').innerHTML=tabs.map(t=>'<button data-tab="'+t+'" class="'+(section===t?'active':'')+'"'+(section===t?' aria-current="page"':'')+'><span>'+icons[t]+'</span>'+labels[t]+(t==='Factory'&&waiting?'<b class="badge" aria-label="'+waiting+' việc đang chờ bạn">'+waiting+'</b>':'')+'</button>').join('');
 $('nav').querySelectorAll('button').forEach(b=>b.onclick=async()=>{await navigate(b.dataset.tab);scrollTo(0,0)});
 const busy=(factoryState?.episodes??[]).filter(e=>episodeState(e).key==='running');
 $('machine').textContent=busy.length?busy.length>1?'Đang chạy '+busy.length+' tập':'Đang dựng · '+(stageNames[busy[0].status.stage]??busy[0].status.stage):isRunning()?'Đang chạy một tác vụ':'Máy đang rảnh';
 $('machine-dot').classList.toggle('busy',isRunning());
}
async function navigate(t){
 section=t;notice('');nav();$('heading').textContent=labels[t];
 try{
  if(t==='Factory'||t==='Channel'){
   // An older dashboard process has no channel figures; the rest still works.
   [factoryState,channel,disk]=await Promise.all([get('/api/factory'),get('/api/channel').catch(()=>null),get('/api/storage').catch(()=>null)]);
  }
  if(t==='Factory')factoryEpisode=factorySelected?await get('/api/factory/episode/'+encodeURIComponent(factorySelected)):null;
  if(t==='Channel'){
   if(!factoryState.episodes.some(e=>e.id===publishing))publishing=(factoryState.episodes.find(e=>episodeState(e).key==='publish')??factoryState.episodes[0])?.id??'';
   kit=publishing?await loadKit(publishing):null;
  }
  if(t==='Trending'){research=await get('/api/research');directory??=await get('/api/research/news-sources.json')}
 }catch(e){notice(e.message);if(t!=='Factory')return}
 if(section!==t)return;
 nav();render();
}
// One line per episode: where it stands and the one thing to do next.
const posted=e=>postedVideo(e,channel?.videos);
// Ask YouTube's public feed again before saying that a video is not online. If
// it does not answer, the old figures stay and keep the time of the last look.
let channelTried=0;
async function checkChannel(maxAge){
 const now=Date.now();
 if(!channel?.configured||now-Date.parse(channel.observedAt)<maxAge||now-channelTried<60000)return;
 channelTried=now;
 try{channel=await post('/api/channel',{});relabel()}catch{/* The last look still stands. */}
}
function episodeState(e){
 const stage=e.status.stage,busy=isBusy(e.id);
 if(jobOf(e.id)?.status==='queued')return {key:'queued',label:'Đang chờ tới lượt',action:'Theo dõi'};
 if(busy)return {key:'running',label:'Đang dựng · '+(stageNames[stage]??stage),action:'Theo dõi'};
 if(stage==='COMPLETED')return posted(e)?{key:'posted',label:'Đã đăng',action:'Xem gói đăng'}:{key:'publish',label:'Đã xuất 1080p · chờ đăng',action:'Chuẩn bị đăng'};
 if(stage==='SCRIPT_READY')return {key:'script',label:'Chờ bạn duyệt kịch bản',action:'Đọc và duyệt'};
 if(stage==='REVIEW_READY'&&!e.approved)return {key:'review',label:'Chờ bạn duyệt',action:'Xem và duyệt'};
 return {key:'stopped',label:stage==='BLOCKED'?'Bị dừng':'Dừng giữa chừng ở bước '+(stageNames[stage]??stage),action:e.approved?'Xem lỗi':'Xem và chạy tiếp'};
}
function openEpisode(id){
 const e=factoryState.episodes.find(x=>x.id===id),key=episodeState(e).key;
 if(key==='publish'||key==='posted'){publishing=id;return navigate('Channel').then(()=>scrollTo(0,0))}
 return key==='script'||key==='stopped'&&e.approved||e.request.engineVersion!==3?showDetail(id):productionBoard(id);
}
async function showDetail(id){factorySelected=id;await navigate('Factory');$('factory-detail').scrollIntoView({block:'start'})}
const space=b=>b>=1e9?(b/1e9).toLocaleString('vi-VN',{maximumFractionDigits:1})+'\u00a0GB':Math.max(1,Math.round(b/1e6))+'\u00a0MB';
async function removeEpisode(id){
 const e=factoryState.episodes.find(x=>x.id===id),d=disk?.episodes[id];
 if(episodeState(e).key==='publish')await Promise.race([checkChannel(300000),new Promise(r=>setTimeout(r,3000))]);
 const s=episodeState(e),up=posted(e);
 askDialog({title:'Xóa tập này?',name:e.title||e.request.keyword,image:e.thumbnail?factoryUrl(e.id,{path:e.thumbnail}):'',tag:s,
  rows:[['Vào Thùng rác','Kịch bản, hình, giọng và video trên máy'+(d?' · '+space(d.bytes):'')],
   ...(up?[['Vẫn giữ nguyên','Video trên YouTube “'+up.title+'”']]:[]),
   ['Lấy lại','Được, cho đến khi bạn đổ Thùng rác']],
  warning:s.key!=='publish'?'':channel?.configured?'Video đã xuất 1080p nhưng chưa thấy trên kênh'+(channel.observedAt?' (xem lúc '+localTime(channel.observedAt)+')':'')+'. Nếu chưa đăng, bạn nên giữ lại.':'Video đã xuất 1080p. Studio chưa xem được kênh của bạn, nên hãy chắc là video đã được đăng.',
  yes:'Chuyển vào Thùng rác',busy:'Đang chuyển…',
  run:async()=>{
   await post('/api/factory/delete',{id,confirmed:true});
   if(factorySelected===id)factorySelected='';
   state=await get('/api/state');await navigate('Factory');notice('Đã chuyển tập vào Thùng rác. Ổ đĩa chỉ trống thêm sau khi bạn đổ Thùng rác.');
  }});
}
async function cleanDisk(){
 const total=space(Object.values(disk.episodes).reduce((n,d)=>n+d.leftover,0));
 askDialog({title:'Dọn cảnh cũ?',
  rows:[['Xóa hẳn',total+' cảnh của các bản dựng trước'],['Vẫn giữ nguyên','Bản nháp và video hiện tại'],['Lấy lại','Không. Khi cần cảnh cũ, Studio dựng lại cảnh đó']],
  yes:'Xóa '+total,no:'Để sau',busy:'Đang dọn…',
  run:async()=>{const r=await post('/api/storage/clean',{confirmed:true});await navigate('Factory');notice('Đã dọn '+space(r.bytes)+'.')}});
}
const urgent=s=>['script','review','publish','stopped'].includes(s.key);
function waitingText(){
 const keys=factoryState.episodes.map(e=>episodeState(e).key);
 return [['running','tập đang chạy'],['queued','tập đang chờ tới lượt'],['stopped','tập bị dừng'],['script','tập chờ bạn duyệt kịch bản'],['review','tập chờ bạn duyệt'],['publish','tập chờ đăng']].map(([k,l])=>[keys.filter(x=>x===k).length,l]).filter(([n])=>n).map(([n,l])=>n+' '+l).join(' · ')||'Không có việc nào đang chờ. Chọn đề tài để làm tập mới.';
}
// What waits in line, also a new episode that has no folder yet.
function queueList(){
 const list=queued();if(!list.length)return '';
 const name=j=>{const e=factoryState.episodes.find(e=>e.id===j.episode);return e?.title||e?.request.keyword||j.keyword||j.label};
 return '<h3>Hàng chờ</h3><p class="muted">Tự chạy lần lượt khi máy rảnh. Tắt Studio thì hàng chờ mất, tập vẫn còn nguyên.</p>'+list.map(j=>'<div class="fixed"><span>'+esc(name(j))+' <small>· '+(j.lane==='writing'?'viết kịch bản':'dựng video')+(j.waiting?' · '+esc(j.waiting):'')+'</small></span><button data-unqueue="'+esc(j.id)+'">Bỏ khỏi hàng chờ</button></div>').join('');
}
async function stopEpisode(id){await post('/api/factory/stop',{id});await refresh();if(section==='Factory'&&!typing())await navigate('Factory')}
async function unqueue(job){await post('/api/factory/unqueue',{job});await refresh();if(section==='Factory')await navigate('Factory')}
function bindQueue(){document.querySelectorAll('[data-unqueue]').forEach(b=>b.onclick=()=>unqueue(b.dataset.unqueue).catch(e=>notice(e.message)))}
function episodeList(){
 const sizes=Object.values(disk?.episodes??{}),bytes=sizes.reduce((n,d)=>n+d.bytes,0),old=sizes.reduce((n,d)=>n+d.leftover,0);
 const order=['running','queued','stopped','script','review','publish','posted'],rows=factoryState.episodes.map(e=>({e,s:episodeState(e)})).sort((a,b)=>order.indexOf(a.s.key)-order.indexOf(b.s.key));
 return '<section class="panel" id="todo"><div class="episode"><div><h2>Việc cần làm</h2><p class="muted" id="factory-live">'+esc(waitingText())+'</p></div><button id="open-board">Phòng sản xuất</button></div><div id="queue">'+queueList()+'</div>'+
  rows.map(({e,s})=>'<article class="episode-card"><div class="thumb">'+(e.thumbnail?'<img loading="lazy" alt="" src="'+esc(factoryUrl(e.id,{path:e.thumbnail}))+'">':'<span>'+icons.Factory+'</span>')+(e.seconds?'<small>'+clock(e.seconds)+'</small>':'')+'</div>'+
   '<div class="about"><h3>'+esc(e.title||e.request.keyword)+'</h3><span class="tag '+s.key+'" data-state="'+esc(e.id)+'">'+esc(s.label)+'</span> <small>'+esc(localTime(e.status.updatedAt))+(disk?.episodes[e.id]?' · '+space(disk.episodes[e.id].bytes):'')+'</small>'+(s.key==='stopped'?'<p class="why">'+esc(e.status.stage==='BLOCKED'?stopReason(e.status.message,e.status.updatedAt).said:e.status.message)+'</p>':'')+'</div>'+
   '<div class="actions"><button class="'+(urgent(s)?'primary':'')+'" data-open="'+esc(e.id)+'">'+s.action+'</button><button data-factory-id="'+esc(e.id)+'">Chi tiết</button>'+(disk?'<button class="danger" data-delete="'+esc(e.id)+'" aria-label="Xóa tập '+esc(e.title||e.request.keyword)+'" '+buttonsDisabled()+'>Xóa</button>':'')+'</div></article>').join('')+
  (bytes?'<div class="disk"><small>'+factoryState.episodes.length+' tập chiếm '+space(bytes)+(old?' · '+space(old)+' là cảnh của các bản dựng trước':'')+'</small>'+(old?'<button id="clean-disk" '+buttonsDisabled()+'>Dọn cảnh cũ</button>':'')+'</div>':'')+'</section>';
}
function title(t,d){return '<h2>'+esc(t)+'</h2><p class="muted">'+esc(d)+'</p>'}

function ext(url,label){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'}
function nowLocal(){return new Date().toISOString().slice(0,10)}
function rating(k,label,value=3){return '<div><label>'+esc(label)+' (1–5)</label><select name="'+k+'">'+[1,2,3,4,5].map(n=>'<option '+(n===value?'selected':'')+'>'+n+'</option>').join('')+'</select></div>'}
function topicEditor(t=null){
 const v=t||{ratings:{}};return '<form id="topic-form" class="form"><div class="row"><div><label>Tiêu đề tiếng Anh</label><input name="title" required value="'+esc(v.title)+'"></div><div><label>Thời kỳ / bối cảnh</label><input name="period" required value="'+esc(v.period)+'"></div></div><label>Loại nội dung<input name="kind" required value="'+esc(v.kind||'History / world affairs')+'"></label><label>Nội dung, góc tiếp cận<textarea name="content" required rows="6">'+esc(v.content)+'</textarea></label><label>Hook tiếng Anh<textarea name="hook">'+esc(v.hook)+'</textarea></label><label>Thumbnail concept<input name="thumbnail" value="'+esc(v.thumbnail)+'"></label><div class="grid">'+rating('demand','Nhu cầu',v.ratings.demand)+rating('fit','Hợp style',v.ratings.fit)+rating('longevity','Tuổi thọ',v.ratings.longevity)+rating('feasibility','Dễ sản xuất',v.ratings.feasibility)+rating('competition','Cạnh tranh (cao = khó)',v.ratings.competition)+'</div><small>Điểm do người nghiên cứu đánh giá, không phải số liệu trending hay dự báo view.</small><button type="submit" class="primary">Lưu đề tài</button></form>'
}
function bindTopic(t=null){form('topic-form',async e=>{const f=Object.fromEntries(new FormData(e.currentTarget)),ratings={};for(const k of ['demand','fit','longevity','feasibility','competition']){ratings[k]=Number(f[k]);delete f[k]}await post('/api/research/topic',{...f,ratings,evidence:t?.evidence||[],...(t?.id?{id:t.id}:{})});await navigate('Trending')})}
function evidenceEditor(id){return '<form id="evidence-form" class="form"><h3>Thêm nguồn cho đề tài</h3><div class="row"><select name="platform">'+['YouTube','X','Truth Social','Google Trends','News','Primary source','Other'].map(p=>'<option>'+p+'</option>').join('')+'</select><input name="observedAt" type="date" required value="'+nowLocal()+'"></div><input name="url" type="url" required placeholder="https://… (link bài đăng/video/nguồn)"><input name="title" required placeholder="Tiêu đề"><div class="row"><input name="eventDate" placeholder="Ngày xảy ra sự kiện"><input name="metric" placeholder="Số liệu quan sát được (nếu có)"></div><textarea name="note" required placeholder="Vì sao nguồn này liên quan? Điều gì đã xác minh, chưa xác minh?"></textarea><button type="submit">Lưu dẫn chứng</button></form>'}
// Shows when a topic was last researched and offers to do it before a video is
// requested. Older research is checked again by the Factory, never trusted as is.
// The user reads Vietnamese, the outlets write other languages. A line without
// Vietnamese yet stays in the original and is filled in when it arrives.
const inVietnamese=t=>{const v=research.vi?.[t];return v&&v!==t?v:''};
const viLine=t=>'<span class="vi" data-vi="'+esc(t)+'">'+esc(inVietnamese(t))+'</span>';
const viFirst=t=>'<span data-vi-first="'+esc(t)+'">'+esc(inVietnamese(t)||t)+'</span>';
const original=t=>'<small class="original" data-original="'+esc(t)+'">'+esc(inVietnamese(t)?t:'')+'</small>';
function fillVi(){
 for(const x of document.querySelectorAll('[data-vi]'))x.textContent=inVietnamese(x.dataset.vi);
 for(const x of document.querySelectorAll('[data-vi-first]'))x.textContent=inVietnamese(x.dataset.viFirst)||x.dataset.viFirst;
 for(const x of document.querySelectorAll('[data-original]'))x.textContent=inVietnamese(x.dataset.original)?x.dataset.original:'';
}
function aheadButton(kind,id,keyword){
 const plain=x=>x.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim(),a=research.ahead??{},busy=a.running!=null,mine=busy&&plain(a.running)===plain(keyword);
 const s=(research.stock??[]).find(x=>plain(x.keyword)===plain(keyword));
 return '<button data-ahead="'+kind+'" data-ahead-id="'+esc(id)+'" '+(busy?'disabled':'')+'>'+(mine?'Đang nghiên cứu…':s?'Kiểm tra lại nguồn':'Nghiên cứu trước')+'</button>'+
  (s?' <small>Đã có '+s.sources+' nguồn · kiểm tra '+esc(new Date(s.checkedAt).toLocaleString('vi-VN'))+'</small>':'')+
  (a.lastError&&a.finished&&plain(a.finished)===plain(keyword)?' <small>Lỗi: '+esc(a.lastError)+'</small>':'');
}
let aheadTimer;
// Reloading the page would erase a form that is being filled in.
async function showAhead(message){
 if($('research-editor')?.innerHTML.trim()){research=await get('/api/research');bindAhead();notice(message+' Danh sách sẽ cập nhật khi bạn mở lại trang Đề tài.')}
 else{await navigate('Trending');notice(message)}
}
function bindAhead(){
 document.querySelectorAll('[data-ahead]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;
  try{await post('/api/research/ahead',b.dataset.ahead==='daily'?{dailyId:b.dataset.aheadId}:{topicId:b.dataset.aheadId});await showAhead('Đang nghiên cứu trước. Bước này dùng hạn mức AI của bạn.')}
  catch(e){b.disabled=false;notice(e.message)}
 });
 clearTimeout(aheadTimer);
 if(research.ahead?.running)aheadTimer=setTimeout(async()=>{
  if(section!=='Trending')return;
  try{const v=await get('/api/research');if(v.ahead.running)return bindAhead();if(section==='Trending')await showAhead(v.ahead.lastError?'Nghiên cứu trước bị lỗi: '+v.ahead.lastError:'Đã research xong: '+v.ahead.finished+'.')}
  catch(e){notice(e.message)}
 },5000);
}
function timingPanel(runs){
 return '<div class="panel"><h2>Thời gian từng bước</h2>'+runs.slice().reverse().map((r,i)=>'<details '+(i?'':'open')+'><summary>'+esc(new Date(r.startedAt).toLocaleString('vi-VN'))+' · '+esc(r.command)+' · '+esc(r.result?stageNames[r.result]??r.result:'Đang chạy')+' · '+esc(duration(r.seconds))+'</summary>'+
  r.stages.map(s=>'<div class="fixed">'+esc(stageNames[s.name]??s.name)+' <strong>'+esc(duration(s.seconds))+' · '+s.share+'%</strong></div>').join('')+
  (r.tasks.length?'<small>Việc con, có thể chạy cùng lúc: '+r.tasks.map(t=>esc(t.name)+' '+esc(duration(t.seconds))).join(' · ')+'</small>':'')+'</details>').join('')+'</div>';
}
// Must match topicKeyword in render-board.mjs, so research done ahead is found again.
const topicKeyword=t=>[t.title,t.period].filter(Boolean).join(' — ').slice(0,300);
function renderTopic(t){return '<article class="panel"><div class="episode"><div><span class="tag">'+viFirst(t.kind)+'</span><h2>'+viFirst(t.title)+'</h2>'+original(t.title)+'<small>'+viFirst(t.period)+' · '+t.evidence.length+' nguồn</small></div><strong>'+t.score+'/100</strong></div>'+overlapNote(t.overlap)+'<p>'+esc(t.content)+'</p><p><strong>Câu mở đầu:</strong> '+esc(t.hook)+viLine(t.hook)+'</p><p><strong>Thumbnail:</strong> '+esc(t.thumbnail)+viLine(t.thumbnail)+'</p>'+t.evidence.map(e=>'<p><span class="tag">'+esc(e.publisher||(e.platform==='Other'?'Nguồn khác':e.platform))+'</span> '+ext(e.url,e.title)+'<br><small>'+[e.observedAt.slice(0,10),e.metric,e.note].filter(Boolean).map(esc).join(' · ')+'</small></p>').join('')+'<div class="actions"><button data-edit="'+esc(t.id)+'">Sửa / thêm nguồn</button><button class="primary" data-use="'+esc(t.id)+'">Tạo video →</button>'+aheadButton('topic',t.id,topicKeyword(t))+'</div></article>'}
let directory;
const countryNames=new Intl.DisplayNames(['vi'],{type:'region'});
const languageNames=new Intl.DisplayNames(['vi'],{type:'language'});
const fold=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
function newsPanel(){
 const news=research.feeds?.news;
 const filters=[['region','Mọi khu vực'],['country','Mọi quốc gia'],['language','Mọi ngôn ngữ'],['category','Mọi nhóm báo']];
 return '<section class="panel" id="press"><h2>Tìm trên báo chí</h2><p class="muted">Tìm bài theo từ khóa ở trên hoặc chọn một báo để Factory ưu tiên kiểm tra. Một số bài yêu cầu đăng ký.</p>'+
  '<div class="press-filters"><input id="press-filter" placeholder="Tên báo, tên miền, quốc gia" aria-label="Lọc tên báo">'+
  filters.map(([key,label])=>'<select id="filter-'+key+'" aria-label="'+label+'"><option value="">'+label+'</option></select>').join('')+
  '<select id="press-mode" aria-label="Loại danh sách"><option value="">Tất cả nguồn</option><option value="priority">Gợi ý bắt đầu</option><option value="rss">Có RSS</option><option value="founded">Có năm thành lập</option></select></div>'+
  '<div class="actions"><strong id="press-count"></strong><a href="/api/research/news-sources.json" download="news-sources.json">Tải JSON</a></div><div class="press-list" id="press-list"></div></section>'+
  '<section class="panel"><div class="episode"><h2>Tin mới từ báo</h2><button id="news-refresh">Lấy tin RSS</button></div>'+
  '<p class="muted">Tối đa 25 bài mỗi báo trong 7 ngày, xếp theo thời gian. Mở bài để kiểm tra trước khi trích dẫn.</p>'+
  (news?'<small>Cập nhật '+esc(new Date(news.observedAt).toLocaleString('vi-VN'))+(news.missing.length?' · Chưa lấy được tin từ '+esc(news.missing.join(', ')):'')+'</small><div class="press-list">'+news.items.map((a,i)=>'<div class="episode"><div>'+viLine(a.title)+ext(a.url,a.title)+'<br><small>'+esc(a.publisher)+' · '+esc(new Date(a.publishedAt).toLocaleString('vi-VN'))+'</small></div><div class="actions"><button data-keyword="'+esc(a.title)+'">Nghiên cứu</button><button class="primary" data-create-trend="news" data-index="'+i+'">Tạo video →</button></div></div>').join('')+'</div>':'')+'</section>';
}
function bindDirectory(){
 const label=(k,v)=>k==='country'?countryNames.of(v):k==='language'?languageNames.of(v):v;
 const keys=['region','country','language','category'];
 for(const k of keys){
  const values=[...new Set(directory.map(p=>p[k]))].sort((a,b)=>label(k,a).localeCompare(label(k,b),'vi'));
  for(const v of values)$('filter-'+k).add(new Option(label(k,v),v));
  $('filter-'+k).onchange=show;
 }
 $('press-filter').oninput=show;
 $('press-mode').onchange=show;
 $('trend-query').oninput=show;
 function show(){
  trendQuery=$('trend-query').value.trim();
  const q=fold($('press-filter').value.trim()),mode=$('press-mode').value;
  const rows=directory.filter(p=>(!mode||p[mode])&&keys.every(k=>!$('filter-'+k).value||$('filter-'+k).value===p[k])&&
   fold([p.name,p.domain,...p.aliases??[],p.country,countryNames.of(p.country)].join(' ')).includes(q));
  $('press-count').textContent=rows.length+' / '+directory.length+' nguồn';
  $('press-list').innerHTML=rows.map(p=>{
   const url='https://www.google.com/search?tbm=nws&q='+encodeURIComponent('site:'+p.domain+' '+trendQuery);
   return '<div class="episode"><div><strong>'+esc(p.name)+'</strong>'+(p.founded?' · '+ext(p.historyUrl,String(p.founded)):'')+
    '<br><small>'+esc([countryNames.of(p.country),languageNames.of(p.language),p.category,p.domain,...(p.rss?['RSS']:[])].join(' · '))+'</small></div>'+
    '<div class="actions">'+ext(url,'Tìm bài')+'<button data-press="'+esc(p.domain)+'">Tạo video với nguồn này</button></div></div>';
  }).join('')||'<p>Không có báo phù hợp. Hãy thử bỏ bớt bộ lọc.</p>';
 }
 $('press-list').onclick=e=>{
  const domain=e.target.closest('[data-press]')?.dataset.press;
  if(!domain)return;
  startTopic({domain,title:$('trend-query').value.trim()});
 };
 $('news-refresh').textContent='Lấy tin từ '+directory.filter(p=>p.rss).length+' RSS';
 bind('news-refresh',async e=>{
  const button=e.currentTarget;button.disabled=true;
  try{
   await post('/api/research/refresh',{kind:'news'});
   if(section==='Trending'){await navigate('Trending');$('news-refresh')?.scrollIntoView({block:'center'})}
  }finally{button.disabled=false}
 });
 show();
 return show;
}
let dailyTimer;
function dailyPanel(){
 const {events,observedAt,sourceCount,articleCount,missing,running,lastError,stale,vi={}}=research.daily;
 const part=(label,text)=>text?'<h4>'+label+'</h4><p>'+esc(text)+'</p>':'';
 const waiting=vi.running?'Đang viết phần tiếng Việt…':'Chưa có phần tiếng Việt. Studio sẽ thử lại.'+(vi.lastError?' Lý do: '+vi.lastError:'');
 // Redrawing must not close what the user is reading.
 const wide=document.querySelector('.daily-grid')?.classList.contains('expanded'),open=new Set([...document.querySelectorAll('.daily-item details[open]')].map(d=>d.dataset.sources));
 const updated=observedAt?new Date(observedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'';
 const labels={coverage:'Độ phủ',freshness:'Độ mới',reliability:'Nguồn',visual:'Minh họa',humor:'Hài hước',context:'Bối cảnh'};
 const rows=events.map((e,i)=>{
  const articles=e.articles.map((a,j)=>{
   const stats=a.stats,n=stats.corroborated+stats.unverified+stats.conflicting;
   const prior=n?stats.corroborated+' đối chiếu được · '+stats.unverified+' chưa xác minh · '+stats.conflicting+' mâu thuẫn':'Chưa có lịch sử kiểm tra';
   return '<li>'+ext(a.url,a.publisher+' · '+a.title)+'<br><small>'+esc(new Date(a.publishedAt).toLocaleString('vi-VN'))+
    ' · '+esc(a.origin)+(a.byline?' · '+esc(a.byline):'')+' · '+a.reliability+'/100 · '+esc(prior)+
    (a.unattributedWire?' · Chưa rõ hãng tin gốc':j>=e.origins?' · Không tính thêm nguồn':'')+(a.status?' · '+esc(a.status):'')+'</small></li>';
  }).join('');
  return '<article class="daily-item"><div class="daily-top"><span>'+String(i+1).padStart(2,'0')+' · '+esc(e.category)+'</span><strong>'+e.score+'/100</strong></div>'+
   '<h3>'+esc(e.vi?.title??e.title)+'</h3>'+(e.vi&&!/[ăđơưạảấầậếềệốồộớờợứừự]/i.test(e.title)?'<small class="original">'+esc(e.title)+'</small>':'')+'<small>'+e.origins+' nguồn ước tính · '+e.articles.length+' bài'+(e.origins===1?' · Cần nguồn thứ hai':' · Nhiều nguồn cùng đưa tin')+'</small>'+
   overlapNote(e.overlap)+(e.vi?part('Tin nói gì',e.vi.story):'<p class="muted">'+esc(waiting)+'</p>')+part('Câu hỏi và giả thuyết',e.angle)+
   '<h4>Câu mở đầu</h4><p class="daily-hook">'+esc(e.hook)+(e.vi?'<span class="vi">'+esc(e.vi.question)+'</span>':'')+'</p>'+part('Hình ảnh',e.character)+
   '<details data-sources="'+esc(e.id)+'"'+(open.has(e.id)?' open':'')+'><summary>Nguồn, bối cảnh và điểm</summary><p>'+Object.entries(e.components).map(([k,v])=>esc(labels[k])+' '+v).join(' · ')+'</p><ol>'+articles+'</ol>'+
   '<b>Đọc thêm để đối chiếu</b>'+e.context.map(c=>'<p>'+ext(c.url,c.title)+(c.date?' · '+esc(c.date.slice(0,10)):'')+'</p>').join('')+
   '<p>'+ext('https://www.google.com/search?q='+encodeURIComponent(e.historyQuery),'Tìm bài cũ về sự kiện này')+'</p></details>'+
   '<button class="primary" data-daily-id="'+esc(e.id)+'">Tạo video →</button> '+aheadButton('daily',e.id,e.title.slice(0,300))+'</article>';
 }).join('');
 $('daily-desk').innerHTML='<div class="episode"><h2>Đề tài trong ngày · '+events.length+'</h2><div class="actions"><button id="trend-board">Phòng sản xuất</button><button id="daily-refresh" '+(running?'disabled':'')+'>'+(running?'Đang lấy tin…':'Cập nhật đề tài')+'</button></div></div>'+
  (updated?'<p>'+esc(updated)+' giờ Việt Nam · '+sourceCount+' báo · '+articleCount+' bài'+(stale?' · Bản cũ':'')+(vi.running?' · Đang viết phần tiếng Việt…':'')+'</p>':'')+
  (lastError?'<p role="alert">'+esc(lastError)+'</p>':'')+
  (missing?.length?'<small>Chưa lấy được tin từ '+esc(missing.join(', '))+'</small>':'')+
  '<p class="muted">Ưu tiên sự kiện trong 72 giờ có nhiều nguồn. Điểm biên tập chỉ giúp chọn ý tưởng. Phần tiếng Việt do Claude tóm tắt từ tiêu đề và mô tả của các báo, chỉ để bạn chọn đề tài. Khi dựng video, Studio kiểm chứng lại nguồn.</p>'+
  '<div class="daily-grid'+(wide?' expanded':'')+'">'+rows+'</div>'+
  (events.length>4?'<button id="daily-more" aria-expanded="'+Boolean(wide)+'">'+(wide?'Thu gọn':'Xem thêm '+(events.length-4)+' đề tài')+'</button>':'');
 if($('daily-more'))bind('daily-more',e=>{
  const expanded=document.querySelector('.daily-grid').classList.toggle('expanded');
  e.currentTarget.setAttribute('aria-expanded',String(expanded));
  e.currentTarget.textContent=expanded?'Thu gọn':'Xem thêm '+(events.length-4)+' đề tài';
 });
 bind('trend-board',()=>productionBoard());
 bind('daily-refresh',async e=>{
  e.currentTarget.disabled=true;
  e.currentTarget.textContent='Đang lấy tin…';
  try{await post('/api/research/daily',{})}finally{await updateDaily()}
 });
 document.querySelectorAll('[data-daily-id]').forEach(button=>button.onclick=()=>{
  const event=events.find(x=>x.id===button.dataset.dailyId);
  startTopic({...event,dailyId:event.id,domain:event.articles[0].domain});
 });
 bindAhead();
 clearTimeout(dailyTimer);
 dailyTimer=setTimeout(()=>updateDaily(true).catch(e=>notice(e.message)),running?2500:vi.running?4000:60000);
}
const dailyStamp=v=>JSON.stringify([v.observedAt,v.lastError,v.stale,v.vi,v.events.map(e=>e.vi)]);
async function updateDaily(poll=false){
 if(section!=='Trending')return;
 const view=await get('/api/research/daily');
 if(section!=='Trending'||!$('daily-desk'))return;
 const same=poll&&!view.running&&!research.daily.running&&dailyStamp(view)===dailyStamp(research.daily);
 if(view.vi&&(!same||view.vi.running)){const v=await get('/api/research/vi');if(section!=='Trending')return;research.vi=v.titles;fillVi()}
 if(same){
  dailyTimer=setTimeout(()=>updateDaily(true).catch(e=>notice(e.message)),view.vi?.running?4000:60000);
  return;
 }
 research.daily=view;
 dailyPanel();
}
// An older dashboard process does not serve the research tabs: the rest still works.
const deskTabs=[['today','Trong ngày'],['videos','Video nổi bật'],['words','Từ khóa'],['money','Kiếm tiền'],['saved','Đã lưu']];
const deskBar=()=>'<div class="fd-tabs" role="group" aria-label="Phần của trang Đề tài">'+deskTabs.map(([id,l])=>'<button type="button" data-desk="'+id+'" aria-pressed="'+(deskTab===id)+'">'+l+'</button>').join('')+'</div>';
const bindDesk=()=>document.querySelectorAll('[data-desk]').forEach(b=>{b.onclick=()=>openDesk(b.dataset.desk);if(b.dataset.desk===deskTab)b.scrollIntoView({block:'nearest',inline:'center'})});
async function openDesk(tab){
 deskTab=tab;notice('');const drawn=tab==='today'?trending():deskPage();
 document.querySelector('[data-desk="'+tab+'"]')?.focus({preventScroll:true});await drawn;
}
// Vietnamese lines arrive while a tab is open; “Trong ngày” has its own check.
async function deskVi(box){
 const v=await get('/api/research/vi').catch(()=>null);if(!box.isConnected)return;
 if(v){research.vi=v.titles;fillVi()}
 setTimeout(()=>deskVi(box),v?.running?4000:60000);
}
async function deskPage(){
 $('content').innerHTML=deskBar()+'<div id="finder"></div>';bindDesk();const box=$('finder');
 try{
  const view=await import('./finder.js').catch(()=>{throw Error('Khởi động lại dashboard để bật tab này.')}),own=deskTab==='money'?await get('/api/channel').catch(()=>null):null;
  if(!box.isConnected)return;
  await view.mountFinder(box,{tab:deskTab,get,post,esc,ext,viFirst,original,vietnamese:inVietnamese,channel:own,open:openDesk,create:v=>startTopic({title:v.title,
   articles:v.id?[{publisher:v.channel+' · '+v.title,url:'https://www.youtube.com/watch?v='+v.id}]:[],vi:{title:inVietnamese(v.title)}})});
  if(box.isConnected)deskVi(box);
 }catch(e){if(box.isConnected)box.innerHTML='<p class="panel" role="alert">'+esc(e.message)+'</p>'}
}
function trending(){
 if(deskTab!=='today'){deskPage();return}
 const feed=research?.feeds?.trends;
 $('content').innerHTML=deskBar()+'<div class="jump">'+[['daily-desk','Trong ngày'],['breakouts','Video bùng nổ'],['niches','Tìm ngách'],['search','Từ khóa'],['press','Báo chí'],['saved','Đã lưu · '+research.topics.length]].map(([id,l])=>'<button data-jump="'+id+'">'+l+'</button>').join('')+'</div><section id="daily-desk" class="panel"></section><section class="panel" id="breakouts"></section><section class="panel" id="niches"></section><div class="panel" id="search">'+title('Tìm theo từ khóa','Google Trends cho biết người ta đang tìm gì, không phải video đang thịnh hành trên YouTube.')+'<div class="toolbar"><input id="trend-query" placeholder="Từ khóa hoặc chủ đề video" value="'+esc(trendQuery)+'"><button id="search-links">Tìm trên 3 nền tảng</button><button class="primary" id="trend-produce">Tạo video →</button><button id="trends-refresh">Lấy Google Trends US</button></div><div id="research-links"></div><div id="feed-result">'+(feed?'<p class="muted">Google Trends US · '+esc(localTime(feed.observedAt))+'</p>'+feed.items.map((x,i)=>'<div class="episode"><div>'+viLine(x.title)+esc(x.title)+'<br><small>'+esc(x.traffic)+' · '+esc(localTime(x.publishedAt))+'</small>'+(x.articles||[]).map(a=>'<br>'+viLine(a.title)+ext(a.url,a.publisher+' · '+a.title)).join('')+'</div><div class="actions"><button data-keyword="'+esc(x.title)+'">Nghiên cứu</button><button class="primary" data-create-trend="trends" data-index="'+i+'">Tạo video →</button></div></div>').join(''):'<p class="muted">Chưa có số liệu. Bấm “Lấy Google Trends US”.</p>')+'</div></div>'+newsPanel()+'<div class="panel" id="saved">'+title('Đề tài đã lưu','Chấm điểm theo nhu cầu, độ hợp kênh, tuổi thọ, độ dễ làm và cạnh tranh.')+'<button id="new-topic">+ Thêm đề tài</button> <button id="import-research">Nhập từ JSON</button></div><div id="research-editor"></div>'+research.topics.slice().sort((a,b)=>b.score-a.score).map(renderTopic).join('');
 bindDesk();
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>$(b.dataset.jump).scrollIntoView({block:'start'}));
 dailyPanel();
 mountBreakouts($('breakouts'),{get,post,esc,ext,viFirst,original,create:v=>startTopic({title:v.title,
  articles:[{publisher:v.channel.name+' · '+v.title,url:'https://www.youtube.com/watch?v='+v.id}],vi:{title:inVietnamese(v.title)}})});
 mountNiches($('niches'),{ready:research.youtubeSearchReady,post,esc,ext,edit:draft=>{
  const editor=$('research-editor'),show=()=>{
   editor.innerHTML='<div class="panel"><h2>Đề tài từ ngách YouTube</h2><p>Đặt tên riêng cho tập, điền bối cảnh và góc kể. Sẽ lưu kèm '+draft.evidence.length+' nguồn tham khảo.</p>'+topicEditor(draft)+'</div>';
   bindTopic(draft);editor.scrollIntoView({block:'start'});$('topic-form').elements.title.select();
  };
  if(!editor.innerHTML.trim())return show();
  // An open dialog holds the focus, so the form comes once it is closed.
  askDialog({title:'Thay bản đang soạn?',rows:[['Đề tài mới',draft.title],['Sẽ mất','Những gì đang soạn mà chưa lưu']],
   yes:'Thay bằng đề tài mới',no:'Giữ bản đang soạn',run:()=>{setTimeout(show)}});
 }});
 const updatePress=bindDirectory();
 function links(){updatePress();trendQuery=$('trend-query').value.trim();const q=encodeURIComponent(trendQuery);$('research-links').innerHTML='<div class="actions">'+ext('https://www.youtube.com/results?search_query='+q,'YouTube')+ext('https://x.com/search?q='+q+'&f=live','X')+ext('https://www.google.com/search?q='+encodeURIComponent('site:truthsocial.com '+trendQuery),'Truth Social')+ext('https://trends.google.com/trending?geo=US','Google Trends US')+'</div>'}
 bind('search-links',links);links();
 bind('trends-refresh',async()=>{notice('Đang lấy số liệu công khai…');await post('/api/research/refresh',{kind:'trends'});await navigate('Trending')});
 document.querySelectorAll('[data-keyword]').forEach(b=>b.onclick=()=>{$('trend-query').value=b.dataset.keyword;links();$('trend-query').scrollIntoView({block:'center'})});
 bind('new-topic',()=>{$('research-editor').innerHTML='<div class="panel">'+topicEditor()+'</div>';bindTopic();$('research-editor').scrollIntoView()});
 bind('import-research',()=>{$('research-editor').innerHTML='<div class="panel"><h2>Nhập đề tài từ JSON</h2><p>JSON theo schema studio/templates/research-seed.json và studio/research.test.mjs. Không tự tạo số liệu còn thiếu.</p><form id="import-form"><textarea name="json" class="code" required placeholder="{&quot;topics&quot;:[],&quot;studies&quot;:[]}"></textarea><button type="submit">Nhập</button></form></div>';form('import-form',async e=>{await post('/api/research/import',JSON.parse(new FormData(e.currentTarget).get('json')));await navigate('Trending')});$('research-editor').scrollIntoView()});
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const t=research.topics.find(x=>x.id===b.dataset.edit);$('research-editor').innerHTML='<div class="panel">'+topicEditor(t)+evidenceEditor(t.id)+'</div>';bindTopic(t);form('evidence-form',async e=>{await post('/api/research/evidence',{id:t.id,evidence:Object.fromEntries(new FormData(e.currentTarget))});await navigate('Trending')});$('research-editor').scrollIntoView()});
 bindAhead();
 document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{
  const t=research.topics.find(x=>x.id===b.dataset.use);
  startTopic({title:topicKeyword(t),topicId:t.id,leadCount:t.leadCount,angle:t.content,hook:t.hook,articles:t.evidence,overlap:t.overlap,vi:{title:inVietnamese(t.title),question:inVietnamese(t.hook)}});
 });
 document.querySelectorAll('[data-create-trend]').forEach(b=>b.onclick=()=>{
  const item=research.feeds[b.dataset.createTrend].items[Number(b.dataset.index)];
  startTopic({title:item.title,domain:item.domain,articles:item.articles||(item.domain?[item]:[]),feed:b.dataset.createTrend,feedIndex:Number(b.dataset.index),vi:{title:inVietnamese(item.title)}});
 });
 bind('trend-produce',()=>{
  const title=$('trend-query').value.trim();
  if(!title){$('trend-query').focus();notice('Nhập chủ đề video trước khi mở Phòng sản xuất.');return}
  startTopic({title});
 });
}
function factoryUrl(id,r){return '/api/factory/media/'+encodeURIComponent(id)+'?path='+encodeURIComponent(r.path)}
function factoryMedia(id,r){const u=esc(factoryUrl(id,r)),label=esc(r.label),file=String(r.path);const view=/\.mp4$/i.test(file)?'<video controls class="preview" preload="metadata" src="'+u+'"></video>':/\.wav$/i.test(file)?'<audio controls preload="none" src="'+u+'"></audio>':/\.(png|jpe?g|webp)$/i.test(file)?'<img loading="lazy" class="preview" src="'+u+'" alt="'+label+'">':'<p class="muted">Tệp văn bản</p>';return '<article class="panel factory-media"><h3>'+label+'</h3>'+view+'<small>'+esc(r.candidate?'Hình mới, chờ duyệt':r.category||'Tệp đã dựng')+'</small><p><a href="'+u+'" download="'+esc(file.split('/').pop())+'">Tải xuống</a></p></article>'}
// An older dashboard process or a mistyped setting leaves a model unknown.
// Say so, and keep every requirement visible, instead of guessing.
function backendPanel(c,m){
 const chosen=step=>{const o=m?.[step]?.options.find(x=>x.value===m[step].value);return o?o.label+(m[step].effort?' · '+effortName(o,m[step].effort):''):'Chưa rõ — khởi động lại dashboard'},value=step=>String(m?.[step]?.value??'').split(':')[0];
 const gpt=!m||value('artwork')==='gpt',codex=gpt||['research','script','director'].some(x=>value(x)==='codex'),comfy=!m||!gpt;
 const row=(l,v)=>'<div class="fixed">'+esc(l)+' <strong>'+esc(v)+'</strong></div>',ready=[...(codex?[['Xác nhận hạn mức Codex / ChatGPT',c.includedCodexQuota]]:[]),...(comfy?[['Workflow ComfyUI vẽ theo ảnh mẫu',c.localArtworkConfigured]]:[]),['Khớp lời đọc trên máy (Whisper)',c.localAlignmentConfigured],['Bằng chứng quyền sử dụng',c.rightsRecorded],...(gpt?[['Cơ sở quyền dùng ảnh GPT',c.gptArtworkRightsRecorded]]:[])];
 const missing=ready.filter(([,v])=>!v).map(([l])=>l);
 return '<details class="panel" id="readiness"><summary>Cấu hình máy · '+(missing.length?'Cần thiết lập: '+esc(missing.join(', ')):'Đã thiết lập đủ')+'</summary><p class="muted">Thiết lập một lần. Các trạng thái dưới đây chỉ là cấu hình, không khẳng định công cụ đã chạy thành công.</p>'+row('Nghiên cứu',chosen('research'))+row('Kịch bản',chosen('script'))+row('Vẽ hình mới',chosen('artwork'))+row('Đạo diễn & QA',chosen('director'))+ready.map(([l,v])=>row(l,v?'Đã cấu hình':'Cần thiết lập')).join('')+
  (gpt?'<p class="muted">Vẽ bằng GPT dùng hạn mức ChatGPT/Codex và gửi ảnh mẫu tới OpenAI.</p>':'')+'<p class="muted">Ảnh mới mỗi bản nháp: tối đa 8 cho video đến 1 phút, thêm 3 cho mỗi phút tiếp theo (tính cả phút lẻ), không quá 20.</p><p class="muted">Đổi model và mức suy luận của từng khâu trong Phòng sản xuất. Không dùng API trả phí. Studio không kiểm tra được hạn mức còn lại hay cài đặt thanh toán của tài khoản. X, TikTok và Truth Social có thể chỉ truy cập được qua kết quả công khai lập chỉ mục.</p><button id="factory-refresh">Tải lại trạng thái</button></details>';
}
const compareTopic=title=>get('/api/research/overlap?title='+encodeURIComponent(title));
function startTopic(topic){
 productionBoard(null,topic).catch(e=>notice(e.message));
}
async function startProduction(input){
 const x=await post('/api/factory/start',input);
 factorySelected=x.id;
 watchJob(x.job);
 return {id:x.id,request:{keyword:input.keyword,engineVersion:3}};
}
async function productionBoard(preferred,topic=null,created=null){
 const current=created?null:await get('/api/factory');
 const episodes=created?[created]:topic?[]:current.episodes.filter(e=>e.request.engineVersion===3);
 const pending=current&&!topic&&state.jobs.find(j=>['running','queued'].includes(j.status)&&j.episode&&j.keyword);
 if(pending&&!episodes.some(e=>e.id===pending.episode))episodes.unshift({id:pending.episode,request:{keyword:pending.keyword}});
 if(!episodes.length&&!topic){notice('Chưa có tập nào. Chọn một đề tài để bắt đầu.');return}
 const id=created?.id||[preferred,current?.worker.running&&current.worker.id,pending?.episode,factorySelected].find(x=>episodes.some(e=>e.id===x))||episodes[0]?.id;
 openBoard({episodes,id,topic,start:startProduction,overlap:compareTopic,models:current?.models,modelsLocked:current?.modelsLocked,backup:current?.backup,limits:current?.limits,gpt:current?.gpt,accounts:choice=>choice?post('/api/factory/accounts',choice):get('/api/factory/accounts'),accountPane,
  saveModel:choice=>post('/api/factory/models',choice),resume:async id=>{const x=await post('/api/factory/resume',{id});watchJob(x.job)},unqueue,stop:stopEpisode,estimate:minutes=>get('/api/factory/forecast?minutes='+encodeURIComponent(minutes)),load:value=>get('/api/factory/board/'+encodeURIComponent(value)),
  media:(id,path)=>factoryUrl(id,{path}),
  jump:async(d,feedback)=>{
   try{
    factorySelected=d.id;
    await navigate('Factory');
    if(factoryEpisode?.id!==d.id||factoryEpisode.review?.fingerprint!==d.review||factoryEpisode.draftHash!==d.draftHash){
     notice('Bản nháp đã thay đổi. Mở lại bảng để kiểm tra.');return;
    }
    const form=$(feedback?'factory-revision':'factory-approval');
    if(feedback&&form){form.elements.feedback.value=feedback;form.elements.feedback.focus()}
    const target=feedback?form:d.final?$('factory-detail').lastElementChild:form?.closest('.panel');
    (target||$('factory-detail'))?.scrollIntoView({block:'start'});
   }catch(e){notice(e.message)}
  }
 });
}
const hasTheories=draft=>Array.isArray(draft?.script?.story?.theories)&&draft.script.story.theories.length>0;
// Inferred from the news, not reported by it. Each theory therefore stands next
// to the checked claims it rests on, their sources and the fact against it.
const said=x=>typeof x==='string'?x.trim():'',listed=x=>Array.isArray(x)?x.filter(y=>y&&typeof y==='object'):[];
// The readers of a theory may name a claim by its number, which says nothing here.
const remark=(head,text)=>'<p class="overlap"><b>'+head+'</b><br>'+esc(String(text??'').replace(/CLAIM-\d+/g,'một nguồn'))+'</p>';
const repeated=(repeats,id)=>{const r=repeats?.find(x=>x.id===id);return r?remark(r.of==='before'?'Câu ngay trước đã nói ý này':'Một nguồn đã nói sẵn ý này',r.vi):''};
const scores=t=>Number.isFinite(t.surprise)?'<small>Bất ngờ '+esc(t.surprise)+'/10 · Manh mối '+esc(t.strength)+'/10</small>':'';
// The idea first, then the chain that leads to it: the clues with their sources,
// the reasoning, what speaks against it and what would show it.
function theoryCard(t,ledger,head,notes=''){
 const sources=new Map(listed(ledger?.sources).map(s=>[s.id,s]));
 const link=s=>{
  const name=said(s.publisher)||said(s.title)||said(s.id),url=said(s.url),day=/^(\d{4})-(\d\d)-(\d\d)$/.exec(said(s.publicationDate));
  return (/^https:\/\//i.test(url)?ext(url,name):esc(name))+(day?' '+Number(day[3])+'/'+Number(day[2])+'/'+day[1]:'');
 };
 const clue=c=>{
  // CLAIM-3 is the third claim of the ledger.
  const claim=ledger?.claims?.[/^CLAIM-(\d+)$/.exec(said(c.claim))?.[1]-1],from=(Array.isArray(claim?.sourceIds)?claim.sourceIds:[]).map(id=>sources.get(id)).filter(Boolean).map(link).join(' · ');
  return '<li>'+esc(said(c.vi)||said(claim?.text)||'—')+(claim?.kind==='attributed-claim'?' <span class="tag">phát biểu của một bên</span>':'')+'<br><small>'+(from?'Nguồn: '+from:ledger?'Chưa tìm thấy nguồn':'Nguồn sẽ hiện ở bản chờ duyệt')+'</small></li>';
 };
 const idea=said(t.vi)||said(t.theory)||'Chưa có phần tiếng Việt',part=(label,text)=>text?'<h4>'+label+'</h4><p>'+esc(text)+'</p>':'';
 return '<article class="idea"><div class="idea-head">'+head+scores(t)+'</div>'+(said(t.name)?'<h3>'+esc(t.name)+'</h3><p class="claim">'+esc(idea)+'</p>':'<h3 class="claim">'+esc(idea)+'</h3>')+notes+
  '<div class="chain"><div><h4>Suy ra từ</h4>'+(listed(t.clues).length?'<ol>'+listed(t.clues).map(clue).join('')+'</ol>':'<p>Chưa nêu dấu hiệu nào.</p>')+'</div>'+
  '<div>'+part('Suy luận',said(t.why)||said(t.reason))+part('Điều chưa khớp',said(t.doubt)||said(t.doubt?.vi)||'Chưa nêu.')+part('Nếu đúng sẽ thấy',said(t.sign))+'</div></div></article>';
}
// What a script tells, with the reasoning that is kept beside its candidates.
const toldTheories=story=>listed(story?.theories).map(t=>({...listed(story.candidates).find(c=>c.used===t.id),...t}));
function spokenAt(groups,t,seconds){
 const at=listed(groups).findIndex(g=>g.id===t.group);if(at<0||!seconds)return '';
 const count=x=>x.split(/\s+/).filter(Boolean).length,sum=list=>list.reduce((n,g)=>n+count(g.en),0);
 return ', khoảng phút '+clock(seconds*(sum(groups.slice(0,at))+count(groups[at].en.slice(0,Math.max(0,groups[at].en.indexOf(t.quote)))))/sum(groups));
}
const toldNote=(t,repeats)=>(said(t.quote)?'<small class="original" lang="en">“'+esc(said(t.quote))+'”</small>':'')+repeated(repeats,t.id);
const toldCards=(draft,ledger,repeats,seconds)=>toldTheories(draft?.script?.story).map(t=>theoryCard(t,ledger,'<span class="tag theory">Đang kể'+esc(spokenAt(draft.script.groups,t,seconds))+'</span>',toldNote(t,repeats))).join('');
// Beside a finished video, or while the script is still being written.
function theoryPanel(draft,ledger,found){
 const cards=toldCards(draft,ledger,undefined,0)||(!draft&&found?found.found.map((t,i)=>theoryCard(t,ledger,'<span class="tag">Ý '+(i+1)+'</span>')).join(''):'');
 return cards?'<div class="panel" id="factory-theories">'+title(draft?'Giả thuyết trong video':'Giả thuyết Studio vừa suy ra',draft?'Đây là giả thuyết suy ra từ tin thật, không phải kết luận. Kiểm tra từng giả thuyết trước khi duyệt.':'Studio đang viết kịch bản quanh các ý đầu danh sách. Viết xong, bạn vẫn đổi được.')+cards+'</div>':'';
}
const openingList=list=>(Array.isArray(list)?list:[]).map(o=>'<li><b>'+esc(o?.score)+'/10</b> · '+esc(o?.vi||o?.line)+(o?.vi?'<small class="original">'+esc(o.line)+'</small>':'<br>')+'<small>'+esc(o?.reason)+'</small></li>').join('');
// The stop between writing and making: the whole episode in Vietnamese, then one
// decision. The English beside it is what Ryan will say.
const waitsForScript=d=>d.status.stage==='SCRIPT_READY'&&d.scriptReview?.approved===false;
const partNames={hook:'Mở đầu',conflict:'Nút thắt',setup:'Bối cảnh',explanation:'Giải thích',escalation:'Đẩy cao',twist:'Đảo chiều',payoff:'Kết quả',outro:'Câu kết'};
function scriptPage(d){
 const {draft,scriptReview:w}=d,{groups,story}=draft.script,off=isBusy(d.id)?'disabled':'',marks=new Map();
 const mark=(id,label,key='')=>{const own=marks.get(id)??new Map();marks.set(id,own.set(label,key))};
 for(const t of story?.theories??[]){mark(t.group,'Giả thuyết','theory');for(const c of t.clues??[])mark(c.group,'Manh mối');mark(t.doubt?.group,'Điều chưa khớp')}
 for(const id of d.lastRevision?.changed?.groups??[])mark(id,'Vừa sửa','new');
 const parts=new Map((story?.phases??[]).map(p=>[p.group,partNames[p.kind]]));
 const lines=groups.map(g=>(parts.get(g.id)?'<h3>'+parts.get(g.id)+'</h3>':'')+'<article><div><small>'+esc(g.id)+'</small>'+[...marks.get(g.id)??[]].map(([label,key])=>'<span class="tag '+key+'">'+label+'</span>').join('')+'</div><p>'+esc(g.vi)+'</p><p lang="en">'+esc(g.en)+'</p></article>').join('');
 const openings=openingList(story?.openings),told=toldTheories(story);
 return '<section class="panel"><span class="tag script">Chờ bạn duyệt kịch bản</span><h2 class="script-title">'+esc(draft.titleVi||draft.title)+'</h2>'+(draft.titleVi?'<small class="original">'+esc(draft.title)+'</small>':'')+
  '<p>Khoảng '+esc(duration(w.seconds))+' · '+esc(w.words)+' từ tiếng Anh · '+(w.pictures?esc(w.pictures)+' hình mới cần vẽ':'không cần vẽ hình mới')+'</p><p class="muted">Chưa vẽ hình, đọc giọng hay dựng video. Bạn xem các giả thuyết là đủ để quyết định, phần chữ đầy đủ gập ở dưới.</p><button type="button" id="script-down">Tới phần duyệt</button></section>'+
  theoryChoice(d,off)+photoPanel(d,off)+
  '<details class="panel script"><summary>Đọc toàn bộ kịch bản · '+groups.length+' đoạn</summary><p class="muted">Dòng tiếng Anh chữ nhỏ là câu Ryan sẽ đọc.</p>'+lines+(openings?'<h3>Các câu mở đầu đã cân nhắc</h3><ol>'+openings+'</ol>':'')+'</details>'+
  '<section class="panel" id="script-decision">'+title('Duyệt kịch bản','Duyệt xong, Studio '+(w.pictures?'vẽ '+w.pictures+' hình mới, ':'')+'đọc giọng Ryan và dựng video 1080p. Video xong vẫn chờ bạn xem lại.')+
  (told.length?'<p>Kịch bản này kể '+told.length+' giả thuyết:</p><ol>'+told.map(t=>'<li>'+esc(said(t.name)||said(t.vi)||said(t.theory))+'</li>').join('')+'</ol>'+(w.repeats===null?'<p class="overlap">Studio chưa so được '+told.length+' giả thuyết này với nguồn. Bạn xem kỹ trước khi duyệt.</p>':''):'')+
  '<button type="button" class="primary" id="script-approve" '+off+'>Duyệt kịch bản, bắt đầu vẽ hình và đọc giọng</button>'+(off?' <small>Tập này đang có việc chạy hoặc chờ tới lượt.</small>':isRunning()?' <small>Máy đang bận. Duyệt xong, tập này tự chạy khi tới lượt.</small>':'')+'<p class="ask-error" id="script-error" role="alert" hidden></p>'+
  '<h3 class="script-rewrite">Muốn sửa câu chữ?</h3><p class="muted">Studio chỉ viết lại phần bạn nêu rồi dừng cho bạn đọc lại. Bước này chưa vẽ hình hay đọc giọng.</p>'+(d.lastRevision?'<p>Lần sửa gần nhất: '+esc(d.lastRevision.explanation)+'</p>':'')+
  '<form id="factory-revision" class="form"><label>Yêu cầu viết lại<textarea name="feedback" maxlength="3000" required placeholder="Ví dụ: Câu mở đầu mạnh hơn, bớt một câu đùa ở G03, giữ nguyên các đoạn khác."></textarea></label><button type="submit" '+off+'>Viết lại theo yêu cầu</button></form></section>';
}
// Real pictures the film shows for a moment, each with whoever took it. They stand
// only beside facts, never beside a theory.
function photoPanel(d,off){
 if(!d.photos||d.review||d.approved||d.output)return '';
 const {list,searched}=d.photos,used=list.filter(p=>!p.removed).length;
 const card=p=>'<article class="photo'+(p.removed?' out':'')+'"><img loading="lazy" alt="'+esc(p.subject)+'" src="/api/factory/photo/'+encodeURIComponent(d.id)+'?photo='+encodeURIComponent(p.id)+'"><div><h3>'+esc(p.subject)+'</h3><p>'+esc(p.vi)+'</p><p class="muted">Hiện ở '+esc(p.group)+' khi Ryan nói “<span lang="en">'+esc(p.quote)+'</span>”</p><p class="muted">Ảnh: '+esc(p.author)+' · '+esc(p.license)+' · <a href="'+esc(p.source)+'" target="_blank" rel="noreferrer">Trang gốc</a></p><button type="button" data-photo="'+esc(p.id)+'" data-keep="'+!!p.removed+'" '+off+'>'+(p.removed?'Dùng lại ảnh này':'Bỏ ảnh này')+'</button></div></article>';
 return '<section class="panel" id="factory-photos">'+title('Ảnh thật trong video',list.length?'Đang dùng '+used+' ảnh. Mỗi ảnh hiện vài giây khi Ryan nhắc tới. Giấy phép của các ảnh này cho dùng cả trong video kiếm tiền, miễn là ghi tên người chụp; Studio tự ghi tên vào phần mô tả.':searched?'Studio đã tìm nhưng chưa có ảnh nào vừa đúng nội dung vừa được phép dùng. Tập này vẫn làm bình thường với hình vẽ.':'Tập này chưa có ảnh thật. Studio có thể tìm vài ảnh được phép dùng miễn phí cho những người, nơi chốn được nhắc tới.')+
  (list.length?'<div class="photos">'+list.map(card).join('')+'</div>':'')+'<div class="actions"><button type="button" id="photo-search" '+(used>=d.photos.most?'disabled':off)+'>'+(list.length?'Tìm thêm ảnh':searched?'Tìm lại':'Tìm ảnh thật')+'</button><small>'+(list.length?used>=d.photos.most?'Đã đủ ảnh cho tập này. Muốn đổi thì bỏ một ảnh trước, rồi tìm ảnh khác.':'Còn chỗ cho '+(d.photos.most-used)+' ảnh. Các ảnh đang dùng được giữ lại.':'Mất vài phút, dùng rất ít hạn mức AI.')+'</small></div><p class="ask-error" id="photo-error" role="alert" hidden></p></section>';
}
function bindPhotos(d){
 const wrong=m=>{const box=$('photo-error');box.textContent=m;box.hidden=!m};
 document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=async()=>{
  wrong('');b.disabled=true;
  try{await post('/api/factory/photo',{id:d.id,photo:b.dataset.photo,keep:b.dataset.keep==='true'});const y=scrollY;await showDetail(d.id);scrollTo(0,y)}
  catch(e){b.disabled=false;wrong(e.message)}
 });
 bind('photo-search',async e=>{
  const button=e.currentTarget;wrong('');button.disabled=true;
  try{const x=await post('/api/factory/photos',{id:d.id});watchJob(x.job)}catch(err){button.disabled=false;throw err}
  await productionBoard(d.id);
 },wrong);
}
// The theories decide whether an episode is worth making, so they come first. The
// boxes count through the five, then through those of earlier searches.
function theoryChoice(d,off){
 const {draft,scriptReview:w,theories:list,evidence}=d,told=toldTheories(draft.script.story),own=new Map(told.map(t=>[t.theory,t]));
 const now=toldCards(draft,evidence,w.repeats,w.seconds);
 // An older dashboard process knows neither the list nor the two commands.
 const more=list===undefined?'':'<button type="button" id="theory-more" '+off+'>'+(list?'Tìm 5 giả thuyết khác':'Tìm 5 giả thuyết sâu hơn')+'</button>';
 const tail='<p class="ask-error" id="theory-error" role="alert" hidden></p>';
 const head=(n,text)=>'<section class="panel ideas" id="factory-theories">'+title(n+' giả thuyết và nơi suy ra',text);
 if(!list)return now||more?head(told.length,'Mỗi ý ghép từ các tin có nguồn, chưa ai chứng minh. Bấm tên nguồn để kiểm tra.')+now+(more?'<div class="actions">'+more+'<small>Studio suy luận lại từ các nguồn đã có. Kịch bản giữ nguyên cho tới khi bạn chọn.</small></div>'+tail:'')+'</section>':'';
 const card=(t,i)=>{
  const mine=own.get(t.theory),name=said(t.name)||said(t.vi);
  return theoryCard(t,evidence,'<div><label class="check"><input type="checkbox" data-pick="'+i+'" data-name="'+esc(name)+'" aria-label="Chọn để kể: '+esc(name)+'" '+(mine?'checked':'')+' '+off+'>Chọn để kể</label>'+(mine?'<span class="tag theory">Đang kể'+esc(spokenAt(draft.script.groups,mine,w.seconds))+'</span>':'')+'</div>',(mine?toldNote(mine,w.repeats):'')+(t.fault?remark('Chỗ yếu của ý này',t.fault):''));
 };
 const all=[...list.found,...list.earlier],known=new Set(all.map(t=>t.theory)),others=told.filter(t=>!known.has(t.theory)),[least,most]=list.choose,five=list.found.length;
 return head(five,'Mỗi ý ghép từ các tin có nguồn, chưa ai chứng minh. Chọn '+least+' đến '+most+' ý cho tập này; bấm tên nguồn để kiểm tra.')+
  (list.checked===false?'<p class="overlap">Studio chưa soát lại được danh sách này. Bạn xem kỹ phần suy luận.</p>':'')+
  list.found.map(card).join('')+
  '<div class="actions"><button type="button" class="primary" id="theory-rewrite" disabled>Viết lại kịch bản</button>'+more+'</div><p class="muted" id="theory-hint" aria-live="polite"></p>'+tail+
  (list.earlier.length?'<details><summary>'+list.earlier.length+' giả thuyết khác đã tìm ra</summary>'+list.earlier.map((t,i)=>card(t,five+i)).join('')+'</details>':'')+
  (others.length?'<details><summary>Kịch bản hiện tại đang kể '+others.length+' giả thuyết khác</summary>'+toldCards({script:{groups:draft.script.groups,story:{theories:draft.script.story.theories.filter(t=>!known.has(t.theory)),candidates:draft.script.story.candidates}}},evidence,w.repeats,w.seconds)+'</details>':'')+'</section>';
}
function bindScript(d){
 const tell=id=>m=>{const box=$(id);box.textContent=m;box.hidden=!m},refused=tell('script-error'),wrong=tell('theory-error');
 const start=async(url,value)=>{const x=await post(url,{id:d.id,...value});watchJob(x.job)};
 bind('script-down',()=>$('script-decision').scrollIntoView({block:'start'}));
 bind('script-approve',async e=>{
  const button=e.currentTarget;refused('');button.disabled=true;
  try{await start('/api/factory/approve-script',{key:d.scriptReview.key,confirmed:true})}
  catch(err){button.disabled=false;throw err}
  await productionBoard(d.id);
 },refused);
 bind('theory-more',async e=>{
  const button=e.currentTarget;wrong('');button.disabled=true;
  try{await start('/api/factory/theories',{draftHash:d.draftHash})}
  catch(err){button.disabled=false;throw err}
  await productionBoard(d.id);
 },wrong);
 const again=$('theory-rewrite'),boxes=[...document.querySelectorAll('[data-pick]')];
 if(!again)return refused;
 const [least,most]=d.theories.choose,chosen=()=>boxes.filter(b=>b.checked);
 const update=()=>{
  const n=chosen().length,same=n>0&&boxes.every(b=>b.checked===b.defaultChecked);
  again.disabled=isBusy(d.id)||same||n<least||n>most;
  again.textContent=n?'Viết lại kịch bản với '+n+' giả thuyết đã chọn':'Viết lại kịch bản';
  $('theory-hint').textContent=isBusy(d.id)?'Tập này đang có việc chạy hoặc chờ tới lượt.':same?'Kịch bản đang kể đúng các ý này. Đổi lựa chọn nếu muốn viết lại.':!n?'Kịch bản hiện tại kể các ý khác. Chọn '+least+' đến '+most+' ý ở trên để Studio viết lại.':n<least?'Chọn thêm '+(least-n)+' ý nữa.':n>most?'Bỏ bớt '+(n-most)+' ý; tập này kể nhiều nhất '+most+'.':'Studio viết lại từ các nguồn đã có rồi dừng cho bạn duyệt. Chưa vẽ hình hay đọc giọng.';
 };
 boxes.forEach(b=>b.onchange=update);update();
 bind('theory-rewrite',()=>askDialog({title:'Viết lại kịch bản?',name:d.draft.titleVi||d.draft.title,
  rows:[['Sẽ kể',chosen().map(b=>b.dataset.name).join(' · ')],['Bản hiện tại','Bị thay bằng bản mới'],['Sau đó','Dừng lại cho bạn duyệt']],
  yes:'Viết lại',no:'Giữ bản này',busy:'Đang bắt đầu…',icon:'pen',
  run:async()=>{await start('/api/factory/rewrite',{draftHash:d.draftHash,picks:chosen().map(b=>Number(b.dataset.pick))});await productionBoard(d.id)}}),wrong);
 return refused;
}
function factoryPage(){
 factoryState??={episodes:[],configuration:{}};const stateF=factoryState,d=factoryEpisode,r=d?.review,c=stateF.configuration;
 $('content').innerHTML=episodeList()+'<section class="panel factory-hero"><h2>Tạo video mới</h2><p class="muted">Nhập một chủ đề. Studio tìm nguồn, viết kịch bản rồi dừng để bạn đọc và duyệt bản tiếng Việt. Bạn duyệt xong, Studio mới vẽ hình, đọc giọng Ryan và dựng video 1080p để bạn xem lần cuối.</p><form id="factory-form"><label>Chủ đề<input name="keyword" required maxlength="300" placeholder="Ví dụ: Why did Britain and Germany race to build battleships?"></label><div id="factory-overlap"></div><div class="quick"><label>Thời lượng<select name="minutes"><option value="0.75">Bản thử 45 giây</option><option value="5" selected>5 phút</option><option value="8">8 phút</option><option value="12">12 phút</option><option value="15">15 phút</option><option value="20">20 phút</option></select></label><label>Mức độ hài hước<select name="humor"><option value="balanced">Cân bằng</option><option value="light">Nhẹ</option><option value="high">Cao</option></select></label><button class="primary" type="submit">Viết kịch bản</button></div><div id="factory-forecast"></div><small>Giọng Ryan · tiếng Anh · 16:9 · dùng hạn mức AI của bạn</small></form></section>'+
 backendPanel(c,stateF.models)+'<div id="factory-detail"></div>';
 // What an episode of the chosen length is expected to need.
 const forecast=async()=>{
  const minutes=$('factory-form')?.elements.minutes.value;if(!minutes)return;
  const u=await get('/api/factory/forecast?minutes='+encodeURIComponent(minutes)).catch(()=>null);
  if($('factory-form')?.elements.minutes.value===minutes)$('factory-forecast').innerHTML=u?usageRow(u,{models:factoryState?.models,fresh:true,backup:factoryState?.backup,limits:factoryState?.limits,gpt:factoryState?.gpt}):'';
 };
 $('factory-form').elements.minutes.onchange=forecast;forecast();
 $('factory-form').elements.keyword.onchange=async e=>{
  const title=e.target.value.trim(),list=title?await compareTopic(title).catch(()=>[]):[];
  if(e.target.isConnected&&e.target.value.trim()===title)$('factory-overlap').innerHTML=overlapNote(list);
 };
 form('factory-form',async e=>{
  const f=e.currentTarget,button=f.querySelector('button[type=submit]');
  if(button.disabled)return;
  button.disabled=true;
  try{
   const created=await startProduction(Object.fromEntries(new FormData(f)));
   await productionBoard(created.id,null,created);
  }catch(err){button.disabled=false;throw err}
 });
 bind('open-board',()=>productionBoard());
 bind('factory-refresh',()=>navigate('Factory'));
 document.querySelectorAll('[data-factory-id]').forEach(b=>b.onclick=()=>showDetail(b.dataset.factoryId).catch(e=>notice(e.message)));
 document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>removeEpisode(b.dataset.delete).catch(e=>notice(e.message)));
 bind('clean-disk',cleanDisk);bindQueue();
 if(stateF.episodes.some(e=>episodeState(e).key==='publish'))checkChannel(3600000);
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>Promise.resolve(openEpisode(b.dataset.open)).catch(e=>notice(e.message)));
 if(!d)return;
 const area=$('factory-detail'),s=d.status,waiting=waitsForScript(d),why=s.stage==='BLOCKED'?stopReason(s.message,s.updatedAt):null;
 area.innerHTML=waiting?scriptPage(d):'<div class="panel"><h2>'+esc(d.draft?.title||d.request.keyword)+'</h2><span class="tag">'+esc(stageNames[s.stage]??s.stage)+'</span><p>'+esc(why?.said??s.message)+'</p>'+(why&&why.said!==s.message?'<details><summary>Nội dung lỗi đầy đủ</summary><pre>'+esc(s.message)+'</pre></details>':'')+'<small>'+esc(localTime(s.updatedAt))+'</small>'+(!isBusy(d.id)&&d.request.engineVersion===3&&!d.approved&&!r&&!d.output?'<p><button id="factory-resume">Chạy tiếp</button></p>':'')+(d.reviewError?'<p>'+esc(d.reviewError)+'</p>':'')+'</div>';
 if(d.request.engineVersion===3){
  area.firstElementChild.insertAdjacentHTML('beforeend','<button id="episode-board">Theo dõi tập này</button>');
  bind('episode-board',()=>productionBoard(d.id));
 }
 if(!waiting)area.insertAdjacentHTML('beforeend',photoPanel(d,isBusy(d.id)?'disabled':''));
 bindPhotos(d);
 const refused=waiting?bindScript(d):notice;
 bind('factory-resume',async()=>{const x=await post('/api/factory/resume',{id:d.id});watchJob(x.job);await productionBoard(d.id)});
 if(d.timings?.length&&!waiting)area.insertAdjacentHTML('beforeend',timingPanel(d.timings));
 const draft=r||d.draft;
 const qa=r?.directorQA??d.directorQA;
 const story=draft?.script?.story;
 // The ledger is part of a review; a draft without one carries it beside itself.
 if(!waiting)area.insertAdjacentHTML('beforeend',theoryPanel(draft,r?.evidence??d.evidence,d.theories));
 if(!waiting&&story&&Array.isArray(story.phases)){
  const time=t=>t==null?'—':String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
  const report=qa?.story;
  const phases=(report?.phases??story.phases).map(p=>'<li><b>'+esc(p.from==null?p.group:time(p.from/30))+'</b> · '+esc(p.title)+' <small>'+esc(p.kind)+'</small></li>').join('');
  const arc=[['Gài tình huống',story.setup],['Quyết định',story.decision],['Nhắc lại câu đùa',story.payoff]]
   .map(([label,item])=>'<p><strong>'+label+' · '+esc(item?.group)+'</strong><br>'+esc(item?.quote)+'</p>').join('');
  const cues=(report?.cues??story.cues??[]).map(c=>'<li>'+esc(c.group)+' · '+esc(c.at==null?'Chưa đo':c.at+'s')+' · '+esc(c.sound)+' — '+esc(c.quote)+'</li>').join('');
  const openings=openingList(story.openings);
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Mạch chuyện và diễn xuất</h2><p><strong>'+esc(story.role)+'</strong> · '+esc(story.goal)+'</p><ol>'+phases+'</ol>'+arc+
   (openings?'<details><summary>Các câu mở đầu đã cân nhắc</summary><ol>'+openings+'</ol></details>':'')+
   (cues?'<details><summary>Gợi ý âm thanh chưa phối</summary><ul>'+cues+'</ul></details>':'')+'</div>');
 }
 if(qa?.story?.warnings?.length){
  area.insertAdjacentHTML('beforeend','<div class="panel"><h3>Gợi ý trước khi duyệt</h3><ul>'+qa.story.warnings.map(w=>'<li>'+esc(w.at)+'s · '+esc(w.message)+'</li>').join('')+'</ul></div>');
 }
 if(qa&&!(waiting&&!qa.blocking)){
  const findings=(qa.issues??[]).map(x=>'<li><strong>'+esc(x.scene)+' · '+esc(x.beat)+' · '+esc(x.at)+'s</strong> — '+esc(x.message)+'</li>').join('');
  const label=qa.blocking?'Cần sửa trước khi render':qa.stage==='storyboard'?'Đã kiểm tra '+qa.shotCount+' cảnh nhỏ':'Đang kiểm tra';
  const excerpts=[['Mở bài',qa.hook],[hasTheories(draft)?'Điều đã rõ, điều còn mở':'Câu trả lời',qa.answer]].filter(([,v])=>v).map(([name,v])=>'<p><b>'+name+' · '+esc(v.group)+'</b><br>'+esc(v.quote)+'</p>').join('');
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Kiểm tra trước khi render</h2><strong>'+esc(label)+'</strong>'+excerpts+
   (qa.priorFindings?.length?'<details><summary>Phát hiện ở các lần kiểm tra trước ('+qa.priorFindings.length+')</summary>'+qa.priorFindings.map(x=>'<p>'+esc(x.scene)+' · '+esc(x.at)+'s — '+esc(x.message)+'</p>').join('')+'</details>':'')+
   (qa.note?'<p>'+esc(qa.note)+'</p>':'')+(findings?'<ul>'+findings+'</ul>':'')+
   (qa.ending?.message||qa.ending?.warning?'<p>'+esc(qa.ending.id)+' · '+esc(qa.ending.message||qa.ending.warning)+'</p>':'')+
   '<small>Đánh giá dựa trên kịch bản, thời điểm lời đọc và bố cục dự kiến. Hãy kiểm tra lại bản xem trước.</small></div>');
 }
 if(d.request.engineVersion!==3)area.insertAdjacentHTML('beforeend','<div class="panel">Tập này làm bằng bản V2. Mở nhánh V2 để làm tiếp; V3 không ghi đè lên nó.</div>');
 if(draft){area.insertAdjacentHTML('beforeend',(waiting?'<details class="panel script"><summary>Nghiên cứu và '+draft.sources.length+' nguồn</summary>':'<div class="panel"><h2>Nghiên cứu và nguồn</h2>')+'<p>'+esc(draft.summary)+'</p>'+draft.coverage.map(c=>'<div class="fixed">'+esc(c.platform)+'<strong>'+esc(c.status)+'</strong></div><small>'+esc(c.note)+'</small>').join('')+'<h3>Nguồn đã dùng</h3>'+draft.sources.map(s=>'<p>'+ext(s.url,s.title)+'<br><small>'+esc(s.id)+' · '+esc(s.publisher)+(s.originDomain&&s.originDomain!==s.publisherDomain?' · Tin gốc '+esc(s.originDomain):'')+' · Đăng '+esc(s.publicationDate||'—')+' · Sự kiện '+esc(s.eventDate)+' · '+esc(s.verification?.status)+' · '+esc(s.note)+'</small></p>').join('')+'<h3>Bài học từ kênh khác</h3>'+draft.lessons.map(l=>'<p>'+esc(l.lesson)+'<br><small>'+esc(l.limit)+'</small></p>').join('')+(waiting?'</details>':'</div>')+'<div class="panel">'+(waiting?'':'<h2>Kịch bản Việt – Anh</h2>'+draft.script.groups.map(g=>'<details><summary>'+esc(g.id)+' — '+esc(g.en.slice(0,90))+'</summary><div class="row"><p>'+esc(g.vi)+'</p><p>'+esc(g.en)+'</p></div><small>'+esc(g.direction)+' · Nguồn: '+g.sourceIds.map(id=>{const a=draft.sources.find(s=>s.id===id);return a?ext(a.url,id+' · '+a.publisher):esc(id)}).join(', ')+'</small></details>').join(''))+'<h3>Tiêu đề, mô tả, ý tưởng thumbnail</h3><p>'+esc(draft.title)+(d.draft?.titleVi?'<span class="vi">'+esc(d.draft.titleVi)+'</span>':'')+'</p><p>'+esc(draft.description)+'</p><p>'+esc(draft.thumbnailConcept)+'</p></div>')}
 if(r){
  const motion=r.motionReport; if(motion)area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Kiểm tra chuyển động</h2><div class="fixed">Hành động có ý nghĩa <strong>'+esc(motion.semanticActions)+'</strong></div><div class="fixed">Số nhịp hình <strong>'+esc(motion.beatCount)+'</strong></div><div class="fixed">Đứng yên lâu nhất <strong>'+esc((motion.maxStaticFrames/30).toFixed(2))+'s</strong></div><p class="muted">Số liệu theo kế hoạch dựng và kiểm tra giải mã. Hãy xem video để đánh giá phần nghệ thuật.</p><details><summary>Số liệu lời đọc và hình đã render</summary><pre>'+esc(JSON.stringify({speech:r.speechQA,render:r.renderQA},null,2))+'</pre></details></div>');
  const warnings=(motion?.beats??[]).flatMap(b=>(b.layoutWarnings??[]).map(message=>b.scene+' / '+b.beat+' — '+message));
  if(warnings.length)area.insertAdjacentHTML('beforeend','<div class="panel"><h3>Cảnh cần xem kỹ ('+warnings.length+')</h3><ul>'+warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>');
  const preview=r.media.filter(x=>/\.mp4$/i.test(x.path)),art=r.media.filter(x=>/\.(png|jpe?g|webp)$/i.test(x.path)),audio=r.media.filter(x=>/\.wav$/i.test(x.path));
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Duyệt toàn tập</h2><p>'+esc(r.qa)+'</p><p>Thời lượng thật: '+Math.round(r.seconds)+' giây</p>'+preview.map(x=>factoryMedia(d.id,x)).join('')+'<h3>Gói đăng</h3><div class="grid">'+r.media.filter(x=>/\/factory-publish\//.test(x.path)).map(x=>factoryMedia(d.id,x)).join('')+'</div><h3>Nhân vật, hình vẽ và ảnh cảnh</h3><div class="grid">'+art.map(x=>factoryMedia(d.id,x)).join('')+'</div><details><summary>Giọng Ryan — '+audio.length+' đoạn</summary>'+audio.map(x=>factoryMedia(d.id,x)).join('')+'</details><details><summary>Bằng chứng quyền sử dụng</summary><pre>'+esc(JSON.stringify(r.rights,null,2))+'</pre></details>'+(hasTheories(draft)?'<p>Video này có '+draft.script.story.theories.length+' giả thuyết. Hãy đọc phần đó trước khi duyệt. <button type="button" id="see-theories">Xem giả thuyết</button></p>':'')+'<form id="factory-approval"><label class="check"><input name="confirmed" type="checkbox" required> Tôi đã xem nội dung, nguồn, hình vẽ, giọng Ryan, bản nháp và quyền sử dụng; đồng ý dùng chính video này để đăng.</label><button class="primary" type="submit" '+(isRunning()||d.output||d.request.engineVersion!==3?'disabled':'')+'>Duyệt video này</button></form></div>');
  bind('see-theories',()=>$('factory-theories')?.scrollIntoView({block:'start'}));
  form('factory-approval',async e=>{const x=await post('/api/factory/produce',{id:d.id,fingerprint:r.fingerprint,confirmed:new FormData(e.currentTarget).has('confirmed')});watchJob(x.job);await productionBoard(d.id)});
 }
 if(!waiting&&d.draft&&d.request.engineVersion===3&&!d.approved)area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Yêu cầu sửa có chọn lọc</h2><p class="muted">Chỉ thay đổi nội dung bạn yêu cầu; giữ lại hình, giọng và cảnh không đổi.</p>'+(d.lastRevision?'<p>Đã sửa: '+esc(d.lastRevision.explanation)+'</p>':'')+'<form id="factory-revision" class="form"><label>Yêu cầu<textarea name="feedback" maxlength="3000" required placeholder="Ví dụ: Ryan nhấn mạnh câu mở đầu hơn, Host phản ứng đúng lúc, giữ nguyên các đoạn khác."></textarea></label><button type="submit" '+buttonsDisabled()+'>Sửa theo yêu cầu</button></form></div>');
 if($('factory-revision'))form('factory-revision',async e=>{const feedback=new FormData(e.currentTarget).get('feedback');const x=await post('/api/factory/revise',{id:d.id,draftHash:d.draftHash,feedback});watchJob(x.job);await productionBoard(d.id)},refused);
 if(d.output){area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Video hoàn chỉnh</h2><p>'+esc(d.output.technical)+'</p><p class="muted">'+esc(d.output.creative)+'</p>'+d.output.files.map(x=>factoryMedia(d.id,x)).join('')+'</div>')}
}

let kit=null;
// Everything to paste into YouTube Studio. The description promises sources
// under every video, so the cited ones are listed; YouTube allows no < or >.
async function loadKit(id){
 const d=await get('/api/factory/episode/'+encodeURIComponent(id)),draft=d.review||d.draft;if(!draft)return {d};
 const files=d.output?.files??d.review?.media.filter(m=>/\/factory-publish\//.test(m.path))??[],find=name=>files.find(f=>f.path.endsWith('/'+name));
 let chapters='';
 if(find('CHAPTERS.txt')){const r=await fetch(factoryUrl(id,find('CHAPTERS.txt')));if(r.ok)chapters=(await r.text()).trim()}
 if(!/^\d+:\d\d /.test(chapters))chapters='';
 const cited=new Set(draft.script.groups.flatMap(g=>g.sourceIds)),head=[draft.description.trim(),hasTheories(draft)&&'The facts in this video come from published sources. The theories are labelled as theories, not established facts.',chapters&&'Chapters:\n'+chapters].filter(Boolean).join('\n\n').replace(/[<>]/g,'');
 let description=head,dropped=0;
 for(const s of draft.sources.filter(s=>cited.has(s.id))){
  // Research can return a title with a name masked as ***. The publisher and the link say enough then.
  const name=s.title.includes('***')?s.publisher:s.publisher+': '+s.title;
  const line=(description===head?'\n\nSources:':'')+'\n• '+name.replace(/[<>]/g,'')+'\n  '+s.url;
  if(description.length+line.length>4900)dropped++;else description+=line;
 }
 return {d,title:draft.title.replace(/[<>]/g,''),description,dropped,chapters,find,video:find('episode_1080p.mp4')};
}
function publishPanel(){
 const list=factoryState.episodes;
 if(!list.length)return '<section class="panel"><h2>Chuẩn bị đăng</h2><p class="muted">Chưa có tập nào.</p></section>';
 const e=list.find(x=>x.id===publishing),up=posted(e),head='<section class="panel" id="publish"><div class="episode"><h2>Chuẩn bị đăng</h2><select id="publish-episode" aria-label="Chọn tập">'+list.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===publishing?'selected':'')+'>'+esc((x.title||x.request.keyword).slice(0,90))+'</option>').join('')+'</select></div>';
 if(!kit?.title)return head+'<p class="muted">Tập này chưa có kịch bản.</p></section>';
 const {d,find}=kit,file=(name,label)=>{const f=find(name);return '<li class="'+(f?'ok':'')+'"><span>'+label+'</span>'+(f?'<a href="'+esc(factoryUrl(d.id,f))+'" download="'+esc(name)+'">Tải xuống</a>':'<small>Chưa có</small>')+'</li>'};
 return head+
  (up?'<p class="state">Đã đăng · '+ext(up.url,'Mở video')+(Number.isFinite(up.views)?' · '+up.views.toLocaleString('vi-VN')+' lượt xem':'')+'</p>':kit.video?'<p class="state">Đủ tệp để đăng.</p>':'<p class="state wait">Chưa đăng được: tập này chưa có video 1080p. <button id="publish-review">Mở để duyệt</button></p>')+
  '<div class="publish"><div>'+(find('THUMBNAIL.png')?'<img class="preview" alt="Thumbnail của tập" src="'+esc(factoryUrl(d.id,find('THUMBNAIL.png')))+'"><small>Khung hình cắt từ video. Xem thử ở cỡ nhỏ trước khi dùng.</small>':'')+
  '<ul class="files">'+file('episode_1080p.mp4','Video 1080p')+file('THUMBNAIL.png','Thumbnail')+file('SUBTITLES_EN.srt','Phụ đề tiếng Anh')+file('SOURCES.md','Danh sách nguồn')+'</ul></div>'+
  '<div><label for="publish-title">Tiêu đề · '+[...kit.title].length+'/100 ký tự</label><div class="copy"><input id="publish-title" readonly value="'+esc(kit.title)+'"><button data-copy-from="publish-title">Chép</button></div>'+
  '<label for="publish-description">Mô tả · '+kit.description.length.toLocaleString('vi-VN')+'/5.000 ký tự'+(kit.chapters?' · có chương':' · không có chương')+'</label><textarea id="publish-description" readonly rows="14">'+esc(kit.description)+'</textarea><div class="actions"><button data-copy-from="publish-description">Chép mô tả</button>'+ext('https://studio.youtube.com','Mở YouTube Studio')+'</div>'+
  (kit.dropped?'<p class="muted">'+kit.dropped+' nguồn không đủ chỗ trong mô tả. Xem đủ trong Danh sách nguồn.</p>':'')+
  '<p class="muted">Studio không tự đăng. Bạn tải lên ở chế độ riêng tư, xem lại rồi mới công khai.</p></div></div></section>';
}
function ownChannelPanel(){
 if(!channel)return '<section class="panel"><h2>Kênh của bạn</h2><p class="muted">Khởi động lại dashboard để bật phần theo dõi kênh.</p></section>';
 if(!channel.configured)return '<section class="panel"><h2>Kênh của bạn</h2><p class="muted">Chưa khai báo kênh. Tạo tệp studio/my-channel.local.json với id và name của kênh.</p></section>';
 const v=channel.videos,known=v.filter(x=>Number.isFinite(x.views)),gained=v.filter(x=>x.gained!==null),sum=(l,k)=>l.reduce((n,x)=>n+x[k],0).toLocaleString('vi-VN');
 const tile=(n,l)=>'<div class="tile"><strong>'+n+'</strong><small>'+l+'</small></div>';
 return '<section class="panel" id="my-channel"><div class="episode"><h2>'+esc(channel.name||'Kênh của bạn')+'</h2><div class="actions">'+ext('https://www.youtube.com/channel/'+channel.id,'Mở kênh')+'<button id="channel-refresh">Cập nhật</button></div></div>'+
  (v.length?'<div class="tiles">'+tile(v.length,'video công khai gần nhất')+tile(known.length?sum(known,'views'):'—','lượt xem')+tile(gained.length?'+'+sum(gained,'gained'):'—',channel.comparedWith?'so với '+esc(localTime(channel.comparedWith)):'chưa có lần đo trước')+'</div>'+
   v.map(x=>'<div class="episode"><div>'+ext(x.url,x.title)+'<br><small>'+esc(localTime(x.publishedAt))+'</small></div><strong>'+(Number.isFinite(x.views)?x.views.toLocaleString('vi-VN')+' lượt xem':'Chưa có số')+(x.gained?' <small>'+(x.gained>0?'+':'')+x.gained.toLocaleString('vi-VN')+'</small>':'')+'</strong></div>').join(''):
   '<p>'+(channel.observedAt?'Kênh chưa có video công khai. Lượt xem sẽ hiện ở đây sau khi bạn đăng tập đầu tiên.':'Chưa có số liệu.')+'</p>')+
  '<small>'+(channel.observedAt?'Cập nhật '+esc(localTime(channel.observedAt))+' · ':'')+'Số liệu công khai của YouTube, tối đa 15 video gần nhất. Thời gian xem và tỷ lệ bấm chỉ có trong YouTube Studio.</small></section>';
}
function channelPage(){
 $('content').innerHTML=publishPanel()+ownChannelPanel();
 if($('publish-episode'))$('publish-episode').onchange=e=>{publishing=e.target.value;navigate('Channel')};
 bind('publish-review',()=>productionBoard(publishing));
 document.querySelectorAll('[data-copy-from]').forEach(b=>b.onclick=async()=>{
  const field=$(b.dataset.copyFrom),label=b.textContent;
  try{await navigator.clipboard.writeText(field.value);b.textContent='Đã chép';setTimeout(()=>{b.textContent=label},1500)}
  catch{field.select();notice('Trình duyệt chặn sao chép. Nội dung đã được chọn, bấm Cmd+C.')}
 });
 const update=async()=>{channel=await post('/api/channel',{});if(section==='Channel')channelPage()};
 bind('channel-refresh',async e=>{e.currentTarget.disabled=true;try{await update()}finally{if($('channel-refresh'))$('channel-refresh').disabled=false}});
 // Look again on opening the page when the figures are over an hour old.
 if(channel?.configured&&!channelAsked&&!(Date.now()-Date.parse(channel.observedAt)<3600000)){channelAsked=true;update().catch(e=>notice('Chưa lấy được số liệu kênh: '+e.message))}
}
let channelAsked=false;
// Loaded on first use, because a dashboard process from before does not serve it.
async function accountPane(box,say,changed){
 let view;try{view=await import('./accounts.js')}catch{throw new Error('Khởi động lại dashboard để bật tab này.')}
 if(box.isConnected)await view.mountAccounts(box,{get,post,esc,notice:say,changed});
}
function render(){if(!state)return;({Factory:factoryPage,Trending:trending,Channel:channelPage})[section]();showJobs()}
function showJobs(){const j=state?.jobs[0];$('job-panel').hidden=!j;if(!j)return;$('job-panel').innerHTML='<div class="panel"><h2>'+esc(j.label)+'</h2><span class="tag">'+esc(j.status)+'</span><pre>'+esc(j.log||'Đang khởi động...')+'</pre><small>Hoàn tất nghĩa là chương trình chạy xong, chưa phải nội dung đã được duyệt.</small></div>'}
async function refresh(){
 state=await get('/api/state');showJobs();if(section!=='Factory')return;
 factoryState=await get('/api/factory');relabel();
}
// Only the labels change here; redrawing would erase a form being filled in.
function relabel(){
 nav();
 for(const e of factoryState.episodes){
  const s=episodeState(e),find=k=>document.querySelector('['+k+'="'+CSS.escape(e.id)+'"]'),tag=find('data-state'),open=find('data-open');
  if(tag){tag.textContent=s.label;tag.className='tag '+s.key}
  if(open){open.textContent=s.action;open.className=urgent(s)?'primary':''}
 }
 if($('factory-live'))$('factory-live').textContent=waitingText();
 const box=$('queue'),html=queueList();if(box&&box.dataset.shown!==html){box.innerHTML=html;box.dataset.shown=html;bindQueue()}
}
// One watch for every job: with two lanes and a line, several may be under way.
const live=()=>state?.jobs.filter(j=>['running','queued'].includes(j.status))??[];
// Drawing the page again would erase words that are being typed.
const typing=()=>[...document.querySelectorAll('#content textarea,#content input:not([type=checkbox])')].some(x=>x.value!==x.defaultValue);
async function watchJob(started){
  if(started){
   state.jobs=[started,...state.jobs.filter(j=>j.id!==started.id)];
   if(started.status==='queued')notice('Đã xếp hàng. Tập này tự chạy khi tới lượt.');
  }
  if(polling)return;polling=true;
  try{
   while(live().length){
    const before=live().map(j=>j.id);await new Promise(r=>setTimeout(r,1200));await refresh();
    const ended=state.jobs.filter(j=>before.includes(j.id)&&['completed','failed','stopped'].includes(j.status));if(!ended.length)continue;
    if(section==='Factory'&&!typing())await navigate('Factory');
    notice(ended.some(j=>j.status==='failed')?'Tác vụ bị lỗi; xem log bên dưới.':ended.every(j=>j.status==='stopped')?'Đã dừng. Phần đã xong được giữ nguyên.':'Tác vụ đã xong. Hãy xem lại kết quả.');
   }
  }catch(e){notice(e.message)}finally{polling=false}
}
bind('new-top',async()=>{await navigate('Factory');$('factory-form').elements.keyword.focus()});
try{await refresh();await navigate('Factory');if(live().length)watchJob();else if(factoryState?.worker?.running){const timer=setInterval(async()=>{try{await refresh();if(!factoryState.worker.running){clearInterval(timer);if(section==='Factory')await navigate('Factory')}}catch(e){notice(e.message);clearInterval(timer)}},1800)}}catch(e){notice('Không kết nối được Studio: '+e.message)}
