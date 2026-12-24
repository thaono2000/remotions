import {openBoard} from './board.js';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let factoryState=null,factorySelected='',factoryEpisode=null;
let state=null,section='Factory',selected='',search='',onlyApproved=true,category='all',detail=null,polling=false;
let research=null,draftTopic=null,chosenStudies=[],trendQuery='';
const tabs=['Factory','Dashboard','Trending','Channels','Characters','Assets','Voices','Scripts','Episodes','Render'];
const labels={Factory:'AI Video Factory V3',Trending:'Trending Research',Channels:'Channel Research',Dashboard:'Dashboard',Characters:'Character Library',Assets:'Asset Library',Voices:'Voice Engine',Scripts:'Bilingual Scripts',Episodes:'Episodes',Render:'Render & QA',New:'New Video Configuration'};
const icons={Factory:'✦',Trending:'↗',Channels:'▤',Dashboard:'▦',Characters:'♙',Assets:'▧',Voices:'♫',Scripts:'▤',Episodes:'▣',Render:'▶'};
function notice(msg){$('notice').textContent=msg;$('notice').hidden=!msg}
async function get(url){const r=await fetch(url),v=await r.json();if(!r.ok)throw Error(v.error||r.statusText);return v}
async function post(url,value){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token},body:JSON.stringify(value)});
  const v=await r.json();if(!r.ok)throw Error(v.error||r.statusText);return v;
}
function bind(id,fn){const e=$(id);if(e)e.addEventListener('click',async event=>{try{await fn(event)}catch(err){notice(err.message)}})}
function form(id,fn){$(id).addEventListener('submit',async e=>{e.preventDefault();try{await fn(e)}catch(err){notice(err.message)}})}
const isRunning=()=>state?.jobs.some(j=>j.status==='running')||factoryState?.worker?.running===true;
function buttonsDisabled(){return isRunning()?'disabled':''}
function nav(){ $('nav').innerHTML=tabs.map(t=>'<button data-tab="'+t+'" class="'+(section===t?'active':'')+'">'+icons[t]+' &nbsp;'+t+'</button>').join('');$('nav').querySelectorAll('button').forEach(b=>b.onclick=()=>navigate(b.dataset.tab));}
async function navigate(t){section=t;notice('');nav();$('heading').textContent=labels[t];if(t==='Factory'){try{factoryState=await get('/api/factory');factorySelected=factorySelected||factoryState.episodes[0]?.id||'';factoryEpisode=factorySelected?await get('/api/factory/episode/'+encodeURIComponent(factorySelected)):null}catch(e){notice(e.message)}}if(['Trending','Channels'].includes(t)){try{research=await get('/api/research');if(t==='Trending')directory??=await get('/api/research/news-sources.json')}catch(e){notice(e.message);return}}if(['Scripts','Render'].includes(t)&&selected){try{detail=await get('/api/episode/'+encodeURIComponent(selected))}catch(e){notice(e.message);detail=null}}render()}
function title(t,d){return '<h2>'+esc(t)+'</h2><p class="muted">'+esc(d)+'</p>'}
function fixedRows(){return '<div class="fixed">Character style <strong>WWI Canonical</strong></div><div class="fixed">Voice <strong>Ryan · Local MLX</strong></div><div class="fixed">Final language <strong>English</strong></div><div class="fixed">Review language <strong>Tiếng Việt</strong></div>'}
function episodeRows(){return state.episodes.length?state.episodes.map(p=>'<div class="episode"><div><strong>'+esc(p.topic)+'</strong><br><small>'+esc(p.id)+' · '+esc(p.period)+' · '+esc(p.productionBrief?.targetMinutes||'Adaptive')+' min · '+(p.locked?'LOCKED':'DRAFT')+'</small></div><button data-episode="'+esc(p.id)+'">Mở episode</button></div>').join(''):'<div class="empty">Chưa có episode. Nhấn “Video mới” để bắt đầu.</div>'}
function bindEpisodeRows(){document.querySelectorAll('[data-episode]').forEach(b=>b.onclick=()=>{selected=b.dataset.episode;if(selected.startsWith('AUTO-')){factorySelected=selected;navigate('Factory')}else navigate('Scripts')})}
function dashboard(){
  const approved=state.gallery.filter(a=>a.approved),chars=approved.filter(a=>a.category==='character-cutout');
  $('content').innerHTML='<div class="panel hero"><div><span class="eyebrow">NARRATION-FIRST PRODUCTION</span><h2>Giữ nguyên phong cách. Kể câu chuyện mới.</h2><p class="muted">Dùng artwork gốc, giọng Ryan và timeline theo lời thoại thực tế. Quản lý từ kịch bản đến render trên máy Mac.</p></div><button class="primary" id="new-video">+ Tạo video mới</button></div><div class="grid stats">'+[[state.episodes.length,'Episodes'],[approved.length,'Asset được phép dùng'],[new Set(chars.map(a=>a.identity)).size,'Character identities'],['Ryan','Selected narrator']].map(([v,l])=>'<div class="stat"><small>'+esc(l)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><div class="panel">'+title('Character Library','Artwork thật từ asset registry của WWI.')+'<div class="grid" id="dash-gallery"></div><div class="actions"><button id="all-characters">Xem thư viện nhân vật</button></div></div><div class="panel">'+title('Episodes','Các project độc lập trên workspace local.')+episodeRows()+'</div>';
  const ids=['british_wwi_officer_meme_character','germany_idle','french_talk','austria-hungary_idle'];
  $('dash-gallery').innerHTML=ids.map(id=>approved.find(a=>a.id===id)).filter(Boolean).map(assetCard).join('');
  bindCards();bind('new-video',()=>navigate('New'));bind('all-characters',()=>navigate('Characters'));bindEpisodeRows();
}
function assetCard(a){
  return '<article class="gallery-card"><img loading="lazy" src="'+esc(a.image)+'" alt="'+esc(a.identity||a.id)+'"><div class="info"><h3>'+esc(a.identity||a.id)+'</h3><small>'+esc(a.pose||a.category)+' · '+esc(a.styleFamily||'')+'</small><div class="actions"><span class="tag '+(a.approved?'good':'')+'">'+esc(a.status)+'</span><button data-copy="'+esc(a.id)+'">Copy ID</button></div></div></article>';
}
function bindCards(){
  document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);notice('Đã sao chép asset ID: '+b.dataset.copy)}catch{notice('Asset ID: '+b.dataset.copy)}});
  document.querySelectorAll('.gallery-card img').forEach(img=>img.onerror=()=>{img.alt='Không tải được asset — kiểm tra file/hash';notice('Có ảnh lỗi. Kiểm tra asset gốc, không dùng placeholder.')});
}
function gallery(){
  const chars=section==='Characters',items=state.gallery.filter(a=>!chars||a.category==='character-cutout');
  const cats=[...new Set(items.map(a=>a.category))].sort();
  $('content').innerHTML='<div class="panel">'+title(chars?'Canonical WWI artwork':'Asset registry','Xem ảnh gốc thật. Asset chưa duyệt chỉ dùng để review, không được tự động đưa vào production.')+'<div class="toolbar"><input id="search" placeholder="Tìm identity, pose, asset ID..." value="'+esc(search)+'">'+(!chars?'<select id="category"><option value="all">Tất cả loại asset</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</select>':'')+'<label class="check"><input type="checkbox" id="approved-only" '+(onlyApproved?'checked':'')+'> Chỉ asset đã duyệt</label></div><p class="muted" id="count"></p><div class="grid" id="gallery"></div></div>';
  function filter(){const q=search.toLowerCase(),visible=items.filter(a=>(!onlyApproved||a.approved)&&(chars||category==='all'||a.category===category)&&[a.id,a.identity,a.pose,a.styleFamily].join(' ').toLowerCase().includes(q));$('count').textContent=visible.length+' artwork';$('gallery').innerHTML=visible.length?visible.map(assetCard).join(''):'<div class="empty">Không có asset phù hợp.</div>';bindCards()}
  $('search').oninput=e=>{search=e.target.value;filter()};$('approved-only').onchange=e=>{onlyApproved=e.target.checked;filter()};
  if($('category')){$('category').value=category;$('category').onchange=e=>{category=e.target.value;filter()}}filter();
}
function nextId(){let n=2;while(state.episodes.some(p=>p.id==='EP'+String(n).padStart(3,'0')))n++;return 'EP'+String(n).padStart(3,'0')}
function newVideo(){
  const d=draftTopic;
  $('content').innerHTML='<div class="panel">'+title('New Video Configuration','Tạo project thật trên máy Mac. Nội dung, thời lượng và hài hước được lưu vào production brief.')+'<form id="new-form" class="form"><div class="row"><div><label for="episode-id">Episode ID</label><input id="episode-id" name="id" required pattern="[A-Za-z0-9][A-Za-z0-9_-]{0,79}" value="'+nextId()+'"></div><div><label for="period">Thời kỳ / bối cảnh</label><input id="period" name="period" required value="'+esc(d?.period||'')+'" placeholder="Ví dụ: Late antiquity"></div></div><div><label for="topic">Chủ đề video</label><input id="topic" name="topic" required value="'+esc(d?.title||'')+'" placeholder="Ví dụ: The Fall of the Roman Empire"></div><div><label for="content-idea">Nội dung / ý tưởng kịch bản</label><textarea id="content-idea" name="content" maxlength="30000" rows="9" placeholder="Nhập nội dung bạn muốn kể, outline, ý tưởng hoặc kịch bản tiếng Việt...">'+esc(d?.content||'')+'</textarea><small>Lưu vào brief và research.md; không tự động coi là kịch bản đã duyệt.</small></div>'+(d?'<p class="muted">Kèm dẫn chứng, hook và '+chosenStudies.length+' phân tích video đã chọn từ Research.</p>':'')+'<div class="row"><div><label for="duration">Thời lượng mục tiêu</label><select name="duration" id="duration"><option>5–8</option><option selected>12–15</option><option>15–20</option></select><small>Phút · thời lượng thực dựa vào audio</small></div><div><label for="humor">Mức độ hài hước</label><select name="humor" id="humor"><option value="light">Nhẹ</option><option selected value="balanced">Cân bằng</option><option value="high">Cao</option></select></div></div><div><label>Định dạng</label><select name="format"><option value="16:9">YouTube 16:9 — 1080p / 30fps</option><option disabled>Shorts 9:16 — chưa hỗ trợ</option></select></div>'+fixedRows()+'<button class="primary" type="submit" '+buttonsDisabled()+'>Tạo episode và lưu cấu hình</button><small>Kịch bản và artwork mới cần được cung cấp hoặc tạo riêng. Không tự động sinh video khi chỉ nhập chủ đề.</small></form></div>';
  form('new-form',async e=>{const values=Object.fromEntries(new FormData(e.currentTarget));if(d){values.researchTopicId=d.id;values.studyIds=chosenStudies}const job=await post('/api/new',values);draftTopic=null;chosenStudies=[];selected=values.id;notice('Đã bắt đầu tạo episode '+selected);await refresh();watchJob(job.id,'Scripts')});
}
function voices(){
  const c=state.config;
  $('content').innerHTML='<div class="panel">'+title('Ryan','Giọng nhận diện kênh đã được chọn.')+'<div class="fixed">Model <strong>'+esc(c.engine)+'</strong></div><div class="fixed">Speaker <strong>'+esc(c.speaker)+'</strong></div><div class="fixed">Backend <strong>'+esc(c.backend)+'</strong></div><div class="fixed">API cost <strong>0đ (local)</strong></div><div class="fixed">Checkpoint <strong>'+esc(c.revision.slice(0,12))+'…</strong></div><p class="muted">'+esc(c.style)+'</p><p>'+esc(state.runtime)+'</p><small>Nghe WAV thực tế trong Render & QA sau khi duyệt script. Không dùng giọng thay thế.</small></div><div class="panel">'+title('Generate narration','Chọn episode có kịch bản tiếng Anh đã duyệt. CLI sẽ kiểm tra approval và môi trường local trước khi tổng hợp.')+episodeSelect()+'<button id="voice-start" class="primary" '+buttonsDisabled()+'>Tạo WAV Ryan</button></div>';
  bind('voice-start',()=>action('voice'));
}
function episodeSelect(){return '<div class="toolbar"><label for="episode-select">Episode</label><select id="episode-select"><option value="">Chọn episode</option>'+state.episodes.map(p=>'<option value="'+esc(p.id)+'" '+(selected===p.id?'selected':'')+'>'+esc(p.id+' — '+p.topic)+'</option>').join('')+'</select></div>'}
function bindSelect(){if($('episode-select'))$('episode-select').onchange=e=>{selected=e.target.value;detail=null;navigate(section)}}
function episodes(){
 $('content').innerHTML='<div class="panel">'+title('Your episodes','Mỗi video có kịch bản, asset, audio và render riêng.')+episodeRows()+'<button id="new-ep" class="primary">+ Video mới</button></div>';bindEpisodeRows();bind('new-ep',()=>navigate('New'));
}
function scripts(){
  const d=detail;
  $('content').innerHTML='<div class="panel">'+title('Bilingual script & storyboard','Tiếng Việt để duyệt, English để xuất bản. Sửa nội dung sẽ làm mất hiệu lực approval cũ khi CLI kiểm tra.')+episodeSelect()+'</div>';
  if(!d){$('content').innerHTML+='<div class="empty">Chọn hoặc tạo một episode.</div>';return}
  $('content').innerHTML+='<div class="panel">'+title(d.project.topic,d.locked?'LOCKED — chỉ xem':'DRAFT / review')+'<form id="script-form"><div id="groups"></div><div class="actions"><button id="add-group" type="button" '+(d.locked?'disabled':'')+'>+ Narration group</button><button type="submit" class="primary" '+(d.locked?'disabled':'')+'>Lưu kịch bản</button></div></form></div><div class="panel"><h2>Research & nguồn tham khảo</h2><textarea id="research" '+(d.locked?'readonly':'')+'>'+esc(d.research)+'</textarea><button id="save-research" '+(d.locked?'disabled':'')+'>Lưu research</button></div><div class="panel"><h2>Storyboard JSON</h2><p class="muted">Điền beat và asset ID sau khi nghe WAV. V1 chưa tự động xác định speech anchors.</p><textarea id="storyboard" class="code" '+(d.locked?'readonly':'')+'>'+esc(JSON.stringify(d.storyboard,null,2))+'</textarea><button id="save-board" '+(d.locked?'disabled':'')+'>Lưu storyboard</button></div><div class="panel">'+approvalForm(['vi','en','storyboard'])+'</div>';
  const groups=$('groups');
  function add(g){const el=document.createElement('div');el.className='panel';el.innerHTML='<label>Group ID</label><input data-field="id" value="'+esc(g.id)+'" required><div class="row"><div><label>Tiếng Việt</label><textarea data-field="vi" required>'+esc(g.vi)+'</textarea></div><div><label>English</label><textarea data-field="en">'+esc(g.en)+'</textarea></div></div><label>Delivery direction</label><textarea data-field="direction">'+esc(g.direction)+'</textarea><button type="button" class="remove" '+(d.locked?'disabled':'')+'>Xóa group</button>';el.querySelector('.remove').onclick=()=>el.remove();if(d.locked)el.querySelectorAll('input,textarea').forEach(e=>e.readOnly=true);groups.append(el)}
  d.script.groups.forEach(add);
  bind('add-group',()=>{let n=1;const ids=[...groups.querySelectorAll('[data-field=id]')].map(e=>e.value);while(ids.includes('G'+String(n).padStart(2,'0')))n++;add({id:'G'+String(n).padStart(2,'0'),vi:'',en:'',direction:''})});
  form('script-form',async()=>{const value={groups:[...groups.children].map(g=>Object.fromEntries([...g.querySelectorAll('[data-field]')].map(e=>[e.dataset.field,e.value])))};await post('/api/save',{id:selected,kind:'script',value});notice('Đã lưu script.json. Approval được kiểm tra lại theo fingerprint.')});
  bind('save-research',async()=>{await post('/api/save',{id:selected,kind:'research',value:$('research').value});notice('Đã lưu research.md')});
  bind('save-board',async()=>{await post('/api/save',{id:selected,kind:'storyboard',value:JSON.parse($('storyboard').value)});notice('Đã lưu storyboard.json')});
  bindApproval();
}
function approvalForm(stages){return '<h2>Review gate</h2><p class="muted">Chỉ duyệt nội dung hoặc output bạn đã xem/nghe thực tế. CLI xác minh các điều kiện trước khi ghi approval.</p><form id="approval-form" class="form"><select name="stage">'+stages.map(s=>'<option>'+s+'</option>').join('')+'</select><textarea name="evidence" minlength="8" required placeholder="Ghi quyết định duyệt thực tế"></textarea><label class="check"><input name="confirmed" type="checkbox" required> Tôi đã kiểm tra và đồng ý duyệt bước này.</label><button type="submit" '+(detail?.locked||isRunning()?'disabled':'')+'>Ghi nhận approval</button></form>'}
function bindApproval(){if($('approval-form'))form('approval-form',async e=>{const f=new FormData(e.currentTarget);const job=await post('/api/approve',{id:selected,stage:f.get('stage'),evidence:f.get('evidence'),confirmed:f.has('confirmed')});await refresh();watchJob(job.id,section)})}
async function action(name){if($('episode-select'))selected=$('episode-select').value;if(!selected)throw Error('Chọn episode trước');const job=await post('/api/action',{id:selected,action:name});notice('Đã chạy '+name+' cho '+selected);await refresh();watchJob(job.id,section)}
function outputs(items){if(!items.length)return '<div class="empty">Chưa có output thực tế.</div>';return items.map(f=>'<div class="panel"><h3>'+esc(f.name)+'</h3>'+(/\.mp4$/.test(f.name)?'<video class="preview" controls preload="metadata" src="'+esc(f.url)+'"></video>':/\.wav$/.test(f.name)?'<audio controls preload="none" src="'+esc(f.url)+'"></audio>':/\.png$/.test(f.name)?'<img class="preview" loading="lazy" src="'+esc(f.url)+'" alt="'+esc(f.name)+'">':'<a href="'+esc(f.url)+'" target="_blank" rel="noopener">Mở báo cáo JSON</a>')+'</div>').join('')}
function renderPage(){
  $('content').innerHTML='<div class="panel">'+title('Visual smoke test','Kiểm tra ảnh gốc và pose swap, không cần Ryan hay duyệt kịch bản.')+'<button id="smoke" class="primary" '+buttonsDisabled()+'>Render smoke test 540p</button><p class="muted">Mở Remotion bằng node studio/smoke.mjs open nếu cần timeline. Dashboard này là giao diện quản lý riêng.</p></div>'+outputs(state.smoke)+'<div class="panel">'+title('Episode production','Chọn bước cần thực hiện. Các cổng duyệt có sẵn của CLI vẫn được giữ nguyên.')+episodeSelect()+'<div class="actions">'+['assets','brief-assets','voice','plan','stills','beats','preview','final','status','verify'].map(a=>'<button data-action="'+a+'" '+buttonsDisabled()+'>'+a+'</button>').join('')+'</div></div>'+(detail?'<div class="panel">'+approvalForm(['voice','storyboard','stills','beats','preview','final'])+'</div>'+outputs(detail.outputs):'');
  $('content').insertAdjacentHTML('afterbegin','<div class="panel"><h2>Factory V3</h2><button class="primary" id="open-board">Phòng sản xuất</button></div>');
 bind('open-board',()=>productionBoard());
 bind('smoke',async()=>{const job=await post('/api/smoke-check',{});await refresh();watchJob(job.id,'Render')});
  document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action).catch(e=>notice(e.message)));bindApproval();
}
function ext(url,label){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'}
function nowLocal(){return new Date().toISOString().slice(0,10)}
function rating(k,label,value=3){return '<div><label>'+esc(label)+' (1–5)</label><select name="'+k+'">'+[1,2,3,4,5].map(n=>'<option '+(n===value?'selected':'')+'>'+n+'</option>').join('')+'</select></div>'}
function topicEditor(t=null){
 const v=t||{ratings:{}};return '<form id="topic-form" class="form"><div class="row"><div><label>English title / chủ đề</label><input name="title" required value="'+esc(v.title)+'"></div><div><label>Thời kỳ / bối cảnh</label><input name="period" required value="'+esc(v.period)+'"></div></div><label>Loại nội dung<input name="kind" required value="'+esc(v.kind||'History / world affairs')+'"></label><label>Nội dung, góc tiếp cận<textarea name="content" required rows="6">'+esc(v.content)+'</textarea></label><label>Hook tiếng Anh<textarea name="hook">'+esc(v.hook)+'</textarea></label><label>Thumbnail concept<input name="thumbnail" value="'+esc(v.thumbnail)+'"></label><div class="grid">'+rating('demand','Nhu cầu',v.ratings.demand)+rating('fit','Hợp style',v.ratings.fit)+rating('longevity','Tuổi thọ',v.ratings.longevity)+rating('feasibility','Dễ sản xuất',v.ratings.feasibility)+rating('competition','Cạnh tranh (cao = khó)',v.ratings.competition)+'</div><small>Điểm do người nghiên cứu đánh giá, không phải số liệu trending hay dự báo view.</small><button type="submit" class="primary">Lưu topic</button></form>'
}
function bindTopic(t=null){form('topic-form',async e=>{const f=Object.fromEntries(new FormData(e.currentTarget)),ratings={};for(const k of ['demand','fit','longevity','feasibility','competition']){ratings[k]=Number(f[k]);delete f[k]}await post('/api/research/topic',{...f,ratings,evidence:t?.evidence||[],...(t?{id:t.id}:{})});await navigate('Trending')})}
function evidenceEditor(id){return '<form id="evidence-form" class="form"><h3>Thêm bằng chứng cho topic</h3><div class="row"><select name="platform">'+['YouTube','X','Truth Social','Google Trends','News','Primary source','Other'].map(p=>'<option>'+p+'</option>').join('')+'</select><input name="observedAt" type="date" required value="'+nowLocal()+'"></div><input name="url" type="url" required placeholder="https://… (link bài đăng/video/nguồn)"><input name="title" required placeholder="Tiêu đề"><div class="row"><input name="eventDate" placeholder="Ngày xảy ra sự kiện"><input name="metric" placeholder="Số liệu quan sát được (nếu có)"></div><textarea name="note" required placeholder="Vì sao nguồn này liên quan? Điều gì đã xác minh, chưa xác minh?"></textarea><button type="submit">Lưu dẫn chứng</button></form>'}
// Shows when a topic was last researched and offers to do it before a video is
// requested. Older research is checked again by the Factory, never trusted as is.
function aheadButton(kind,id,keyword){
 const plain=x=>x.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim(),a=research.ahead??{},busy=a.running!=null,mine=busy&&plain(a.running)===plain(keyword);
 const s=(research.stock??[]).find(x=>plain(x.keyword)===plain(keyword));
 return '<button data-ahead="'+kind+'" data-ahead-id="'+esc(id)+'" '+(busy?'disabled':'')+'>'+(mine?'Đang research…':s?'Kiểm tra lại nguồn':'Research trước')+'</button>'+
  (s?' <small>Đã có '+s.sources+' nguồn · kiểm tra '+esc(new Date(s.checkedAt).toLocaleString('vi-VN'))+'</small>':'')+
  (a.lastError&&a.finished&&plain(a.finished)===plain(keyword)?' <small>Lỗi: '+esc(a.lastError)+'</small>':'');
}
let aheadTimer;
// Reloading the page would erase a form that is being filled in.
async function showAhead(message){
 if($('research-editor')?.innerHTML.trim()){research=await get('/api/research');bindAhead();notice(message+' Danh sách sẽ cập nhật khi bạn mở lại trang Trending.')}
 else{await navigate('Trending');notice(message)}
}
function bindAhead(){
 document.querySelectorAll('[data-ahead]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;
  try{await post('/api/research/ahead',b.dataset.ahead==='daily'?{dailyId:b.dataset.aheadId}:{topicId:b.dataset.aheadId});await showAhead('Đang research trước. Bước này dùng hạn mức AI của bạn.')}
  catch(e){b.disabled=false;notice(e.message)}
 });
 clearTimeout(aheadTimer);
 if(research.ahead?.running)aheadTimer=setTimeout(async()=>{
  if(section!=='Trending')return;
  try{const v=await get('/api/research');if(v.ahead.running)return bindAhead();if(section==='Trending')await showAhead(v.ahead.lastError?'Research trước bị lỗi: '+v.ahead.lastError:'Đã research xong: '+v.ahead.finished+'.')}
  catch(e){notice(e.message)}
 },5000);
}
function timingPanel(runs){
 const names={PREFLIGHT:'Kiểm tra máy',RESEARCH:'Tìm và kiểm chứng nguồn',WRITING:'Viết kịch bản',SCRIPT_REPAIR:'Sửa kịch bản',ASSETS_AND_VOICE:'Vẽ hình và đọc giọng',VOICE_REPAIR:'Đọc lại câu cuối',ALIGNMENT:'Khớp lời',ALIGNMENT_REPAIR:'Sửa cảnh',DIRECTOR_QA:'Soát nội dung',REVIEW_RENDER:'Render 540p',RENDER_REPAIR:'Sửa và render lại',REVISING:'Lên phương án sửa',PRODUCING:'Render 1080p'};
 const time=s=>s<60?s+' giây':Math.floor(s/60)+' phút '+(s%60)+' giây';
 return '<div class="panel"><h2>Thời gian từng bước</h2>'+runs.slice().reverse().map((r,i)=>'<details '+(i?'':'open')+'><summary>'+esc(new Date(r.startedAt).toLocaleString('vi-VN'))+' · '+esc(r.command)+' · '+esc(r.result??'đang chạy')+' · '+esc(time(r.seconds))+'</summary>'+
  r.stages.map(s=>'<div class="fixed">'+esc(names[s.name]??s.name)+' <strong>'+esc(time(s.seconds))+' · '+s.share+'%</strong></div>').join('')+
  (r.tasks.length?'<small>Việc con, có thể chạy cùng lúc: '+r.tasks.map(t=>esc(t.name)+' '+esc(time(t.seconds))).join(' · ')+'</small>':'')+'</details>').join('')+'</div>';
}
// Must match topicKeyword in render-board.mjs, so research done ahead is found again.
const topicKeyword=t=>[t.title,t.period].filter(Boolean).join(' — ').slice(0,300);
function renderTopic(t){return '<article class="panel"><div class="episode"><div><span class="tag">'+esc(t.kind)+'</span><h2>'+esc(t.title)+'</h2><small>'+esc(t.period)+' · '+t.evidence.length+' nguồn</small></div><strong>'+t.score+'/100</strong></div><p>'+esc(t.content)+'</p><p><strong>Hook:</strong> '+esc(t.hook)+'</p><p><strong>Thumbnail:</strong> '+esc(t.thumbnail)+'</p>'+t.evidence.map(e=>'<p><span class="tag">'+esc(e.publisher||e.platform)+'</span> '+ext(e.url,e.title)+'<br><small>'+esc(e.observedAt.slice(0,10))+' · '+esc(e.metric)+' · '+esc(e.note)+'</small></p>').join('')+'<div class="actions"><button data-edit="'+esc(t.id)+'">Sửa / thêm nguồn</button><button data-manual="'+esc(t.id)+'">Tạo thủ công</button><button class="primary" data-use="'+esc(t.id)+'">Tạo video từ topic →</button>'+aheadButton('topic',t.id,topicKeyword(t))+'</div></article>'}
let directory;
const countryNames=new Intl.DisplayNames(['vi'],{type:'region'});
const languageNames=new Intl.DisplayNames(['vi'],{type:'language'});
const fold=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
function newsPanel(){
 const news=research.feeds?.news;
 const filters=[['region','Mọi khu vực'],['country','Mọi quốc gia'],['language','Mọi ngôn ngữ'],['category','Mọi nhóm báo']];
 return '<section class="panel"><h2>Tìm trên báo chí</h2><p class="muted">Tìm bài theo từ khóa ở trên hoặc chọn một báo để Factory ưu tiên kiểm tra. Một số bài yêu cầu đăng ký.</p>'+
  '<div class="press-filters"><input id="press-filter" placeholder="Tên báo, tên miền, quốc gia" aria-label="Lọc tên báo">'+
  filters.map(([key,label])=>'<select id="filter-'+key+'" aria-label="'+label+'"><option value="">'+label+'</option></select>').join('')+
  '<select id="press-mode" aria-label="Loại danh sách"><option value="">Tất cả nguồn</option><option value="priority">Gợi ý bắt đầu</option><option value="rss">Có RSS</option><option value="founded">Có năm thành lập</option></select></div>'+
  '<div class="actions"><strong id="press-count"></strong><a href="/api/research/news-sources.json" download="news-sources.json">Tải JSON</a></div><div class="press-list" id="press-list"></div></section>'+
  '<section class="panel"><div class="episode"><h2>Tin mới từ báo</h2><button id="news-refresh">Lấy tin RSS</button></div>'+
  '<p class="muted">Tối đa 25 bài mỗi báo trong 7 ngày, xếp theo thời gian. Mở bài để kiểm tra trước khi trích dẫn.</p>'+
  (news?'<small>Cập nhật '+esc(new Date(news.observedAt).toLocaleString('vi-VN'))+(news.missing.length?' · Chưa lấy được tin từ '+esc(news.missing.join(', ')):'')+'</small><div class="press-list">'+news.items.map((a,i)=>'<div class="episode"><div>'+ext(a.url,a.title)+'<br><small>'+esc(a.publisher)+' · '+esc(new Date(a.publishedAt).toLocaleString('vi-VN'))+'</small></div><div class="actions"><button data-keyword="'+esc(a.title)+'">Nghiên cứu</button><button class="primary" data-create-trend="news" data-index="'+i+'">Tạo video →</button></div></div>').join('')+'</div>':'')+'</section>';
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
 const {events,observedAt,sourceCount,articleCount,missing,running,lastError,stale}=research.daily;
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
   '<h3>'+esc(e.title)+'</h3><small>'+e.origins+' nguồn ước tính · '+e.articles.length+' bài'+(e.origins===1?' · Cần nguồn thứ hai':' · Nhiều nguồn cùng đưa tin')+'</small>'+
   '<p>'+esc(e.angle)+'</p><p class="daily-hook">'+esc(e.hook)+'</p><p>'+esc(e.character)+'</p>'+
   '<details><summary>Nguồn, bối cảnh và điểm</summary><p>'+Object.entries(e.components).map(([k,v])=>esc(labels[k])+' '+v).join(' · ')+'</p><ol>'+articles+'</ol>'+
   '<b>Đọc thêm để đối chiếu</b>'+e.context.map(c=>'<p>'+ext(c.url,c.title)+(c.date?' · '+esc(c.date.slice(0,10)):'')+'</p>').join('')+
   '<p>'+ext('https://www.google.com/search?q='+encodeURIComponent(e.historyQuery),'Tìm bài cũ về sự kiện này')+'</p></details>'+
   '<button class="primary" data-daily-id="'+esc(e.id)+'">Tạo video →</button> '+aheadButton('daily',e.id,e.title.slice(0,300))+'</article>';
 }).join('');
 $('daily-desk').innerHTML='<div class="episode"><h2>Đề tài trong ngày · '+events.length+'</h2><div class="actions"><button id="trend-board">Phòng sản xuất</button><button id="daily-refresh" '+(running?'disabled':'')+'>'+(running?'Đang lấy tin…':'Cập nhật đề tài')+'</button></div></div>'+
  (updated?'<p>'+esc(updated)+' giờ Việt Nam · '+sourceCount+' báo · '+articleCount+' bài'+(stale?' · Bản cũ':'')+'</p>':'')+
  (lastError?'<p role="alert">'+esc(lastError)+'</p>':'')+
  (missing?.length?'<small>Chưa lấy được tin từ '+esc(missing.join(', '))+'</small>':'')+
  '<p class="muted">Ưu tiên sự kiện trong 72 giờ có nhiều nguồn. Điểm biên tập chỉ giúp chọn ý tưởng. Cần đọc bài gốc để xác nhận thông tin và nguồn độc lập.</p>'+
  '<div class="daily-grid">'+rows+'</div>'+
  (events.length>4?'<button id="daily-more" aria-expanded="false">Xem thêm '+(events.length-4)+' đề tài</button>':'');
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
 dailyTimer=setTimeout(()=>updateDaily(true).catch(e=>notice(e.message)),running?2500:60000);
}
async function updateDaily(poll=false){
 if(section!=='Trending')return;
 const view=await get('/api/research/daily');
 if(section!=='Trending'||!$('daily-desk'))return;
 if(poll&&!view.running&&!research.daily.running&&['observedAt','lastError','stale'].every(k=>view[k]===research.daily[k])){
  dailyTimer=setTimeout(()=>updateDaily(true).catch(e=>notice(e.message)),60000);
  return;
 }
 research.daily=view;
 dailyPanel();
}
function trending(){
 const feed=research?.feeds?.trends;
 $('content').innerHTML='<section id="daily-desk" class="panel"></section><div class="panel">'+title('Trending Research','Google Trends là tín hiệu tìm kiếm, không phải YouTube trending. X và Truth Social được kiểm tra bằng tìm kiếm công khai và nguồn do bạn nhập.')+'<div class="toolbar"><input id="trend-query" placeholder="Từ khóa cần nghiên cứu" value="'+esc(trendQuery)+'"><button id="search-links">Tìm trên 3 nền tảng</button><button class="primary" id="trend-produce">Tạo video →</button><button id="trends-refresh">Lấy Google Trends US</button></div><div id="research-links"></div><div id="feed-result">'+(feed?'<p class="muted">Snapshot: '+esc(feed.observedAt)+'</p>'+feed.items.map((x,i)=>'<div class="episode"><div>'+esc(x.title)+'<br><small>'+esc(x.traffic)+' · '+esc(x.publishedAt)+'</small>'+(x.articles||[]).map(a=>'<br>'+ext(a.url,a.publisher+' · '+a.title)).join('')+'</div><div class="actions"><button data-keyword="'+esc(x.title)+'">Nghiên cứu</button><button class="primary" data-create-trend="trends" data-index="'+i+'">Tạo video →</button></div></div>').join(''):'<p class="muted">Chưa lấy feed. Không hiển thị số liệu giả.</p>')+'</div></div>'+newsPanel()+'<div class="panel">'+title('Content opportunities','Chấm điểm theo nhu cầu, phù hợp, tuổi thọ, khả thi và cạnh tranh. Các bài đăng không tự động được coi là sự thật.')+'<button id="new-topic">+ Thêm topic</button> <button id="import-research">Import research JSON</button></div><div id="research-editor"></div>'+research.topics.slice().sort((a,b)=>b.score-a.score).map(renderTopic).join('');
 dailyPanel();
 const updatePress=bindDirectory();
 function links(){updatePress();trendQuery=$('trend-query').value.trim();const q=encodeURIComponent(trendQuery);$('research-links').innerHTML='<div class="actions">'+ext('https://www.youtube.com/results?search_query='+q,'YouTube')+ext('https://x.com/search?q='+q+'&f=live','X — latest')+ext('https://www.google.com/search?q='+encodeURIComponent('site:truthsocial.com '+trendQuery),'Truth Social — public indexed search')+ext('https://trends.google.com/trending?geo=US','Google Trends US')+'</div>'}
 bind('search-links',links);links();
 bind('trends-refresh',async()=>{notice('Đang yêu cầu feed công khai…');await post('/api/research/refresh',{kind:'trends'});await navigate('Trending')});
 document.querySelectorAll('[data-keyword]').forEach(b=>b.onclick=()=>{$('trend-query').value=b.dataset.keyword;links();$('trend-query').scrollIntoView({block:'center'})});
 bind('new-topic',()=>{$('research-editor').innerHTML='<div class="panel">'+topicEditor()+'</div>';bindTopic();$('research-editor').scrollIntoView()});
 bind('import-research',()=>{$('research-editor').innerHTML='<div class="panel"><h2>Import từ research bên ngoài</h2><p>JSON theo schema studio/templates/research-seed.json và studio/research.test.mjs. Không tự tạo số liệu còn thiếu.</p><form id="import-form"><textarea name="json" class="code" required placeholder="{&quot;topics&quot;:[],&quot;studies&quot;:[]}"></textarea><button type="submit">Import</button></form></div>';form('import-form',async e=>{await post('/api/research/import',JSON.parse(new FormData(e.currentTarget).get('json')));await navigate('Trending')});$('research-editor').scrollIntoView()});
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const t=research.topics.find(x=>x.id===b.dataset.edit);$('research-editor').innerHTML='<div class="panel">'+topicEditor(t)+evidenceEditor(t.id)+'</div>';bindTopic(t);form('evidence-form',async e=>{await post('/api/research/evidence',{id:t.id,evidence:Object.fromEntries(new FormData(e.currentTarget))});await navigate('Trending')});$('research-editor').scrollIntoView()});
 bindAhead();
 document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{
  const t=research.topics.find(x=>x.id===b.dataset.use);
  startTopic({title:topicKeyword(t),topicId:t.id,leadCount:t.leadCount,angle:t.content,hook:t.hook,articles:t.evidence});
 });
 document.querySelectorAll('[data-create-trend]').forEach(b=>b.onclick=()=>{
  const item=research.feeds[b.dataset.createTrend].items[Number(b.dataset.index)];
  startTopic({title:item.title,domain:item.domain,articles:item.articles||(item.domain?[item]:[]),feed:b.dataset.createTrend,feedIndex:Number(b.dataset.index)});
 });
 bind('trend-produce',()=>{
  const title=$('trend-query').value.trim();
  if(!title){$('trend-query').focus();notice('Nhập chủ đề video trước khi mở Phòng sản xuất.');return}
  startTopic({title});
 });
 document.querySelectorAll('[data-manual]').forEach(b=>b.onclick=()=>{draftTopic=research.topics.find(t=>t.id===b.dataset.manual);chosenStudies=[];$('research-editor').innerHTML='<div class="panel"><h2>Chọn bài học áp dụng</h2><p class="muted">Chỉ chọn video đã phân tích phù hợp với nội dung mới. Các bài học và nhóm kỹ thuật được lưu vào research brief.</p>'+research.studies.map(s=>'<label class="check"><input type="checkbox" data-study="'+esc(s.id)+'">'+esc(s.title)+' — '+esc(s.lesson)+'</label>').join('')+'<button id="continue-new" class="primary">Mở cấu hình video</button></div>';bind('continue-new',()=>{chosenStudies=[...document.querySelectorAll('[data-study]:checked')].map(x=>x.dataset.study);navigate('New')});$('research-editor').scrollIntoView()});
}
function studyEditor(channel,video=null){
 const v=video||{};return '<div class="panel"><h2>Phân tích video — '+esc(channel.name)+'</h2><p class="muted">Xem video thật trước khi điền. Không suy ra retention hay CTR từ số lượt xem.</p><form id="study-form" class="form"><label>Video title<input name="title" required value="'+esc(v.title)+'"></label><label>Video URL<input type="url" name="videoUrl" required value="'+esc(v.url)+'"></label><div class="row"><label>Ngày phát hành<input type="date" name="publishedAt" value="'+esc((v.publishedAt||'').slice(0,10))+'"></label><label>Ngày quan sát<input type="date" name="observedAt" required value="'+nowLocal()+'"></label></div><label>Views (để trống nếu không biết)<input type="number" min="0" name="views" value="'+esc(v.views)+'"></label>'+[['hook','Hook 0–30 giây'],['packaging','Title & thumbnail'],['structure','Cấu trúc kể chuyện'],['pacing','Pacing và chuyển cảnh'],['humor','Hài hước / giọng kể'],['visuals','Visual storytelling'],['lesson','Bài học áp dụng cho kênh của mình'],['avoid','Điểm không nên sao chép']].map(([k,l])=>'<label>'+l+'<textarea name="'+k+'" '+(k==='lesson'?'required':'')+'></textarea></label>').join('')+'<button class="primary" type="submit">Lưu phân tích</button></form></div>'
}
function channelPage(){
 $('content').innerHTML='<div class="panel">'+title('Channel Research','Theo dõi video mới công khai; ghi nhận kỹ thuật kể chuyện và rút bài học riêng. Danh sách điểm mạnh là hướng nghiên cứu biên tập, không phải kết luận retention.')+'</div><div id="study-editor"></div>'+research.channels.map(c=>{const f=research.feeds[c.id];return '<div class="panel"><h2>'+esc(c.name)+'</h2><small>'+esc(c.focus)+'</small><p>'+esc(c.learn)+'</p><div class="actions">'+ext('https://www.youtube.com/channel/'+c.id,'Mở kênh')+'<button data-channel-refresh="'+c.id+'">Lấy video mới</button><button data-channel-study="'+c.id+'">Phân tích video</button></div>'+(f?'<small>Snapshot: '+esc(f.observedAt)+'</small>'+f.items.map(v=>'<div class="episode"><div>'+ext(v.url,v.title)+'<br><small>'+esc(v.publishedAt.slice(0,10))+' · '+(v.views===null?'Views chưa có':v.views.toLocaleString()+' views')+'</small></div><button data-video="'+esc(c.id)+'|'+esc(v.id)+'">Phân tích</button></div>').join(''):'<small>Chưa lấy public feed.</small>')+'</div>'}).join('')+'<div class="panel">'+title('Knowledge Library','Chắt lọc từ các video đã phân tích, có URL gốc.')+(research.studies.length?research.studies.map(s=>'<div class="episode"><div><h3>'+ext(s.videoUrl,s.title)+'</h3><small>'+esc(research.channels.find(c=>c.id===s.channelId)?.name)+' · '+(s.viewsPerDay===null?'Views/day chưa có':s.viewsPerDay.toLocaleString()+' views/day trung bình')+'</small><p><strong>Áp dụng:</strong> '+esc(s.lesson)+'</p><p><strong>Tránh:</strong> '+esc(s.avoid)+'</p></div></div>').join(''):'<p class="muted">Chưa có phân tích video thực tế. Chọn video và ghi nhận xét.</p>')+'</div>';
 if(research.patterns?.length){$('content').insertAdjacentHTML('beforeend','<div class="panel">'+title('Pattern Library','Nhóm các ghi nhận theo kỹ thuật để so sánh giữa các kênh; không tự suy luận hiệu quả.')+research.patterns.map(p=>'<div class="panel"><h3>'+esc(p.label)+' · '+p.observations.length+' ghi nhận</h3>'+p.observations.map(o=>'<p>'+ext(o.source,o.channel)+' — '+esc(o.note)+'</p>').join('')+'</div>').join('')+'</div>')}
 function edit(c,v){$('study-editor').innerHTML=studyEditor(c,v);form('study-form',async e=>{const data=Object.fromEntries(new FormData(e.currentTarget));await post('/api/research/study',{...data,channelId:c.id});await navigate('Channels')});$('study-editor').scrollIntoView()}
 document.querySelectorAll('[data-channel-refresh]').forEach(b=>b.onclick=async()=>{try{notice('Đang lấy YouTube Atom feed…');await post('/api/research/refresh',{kind:'channel',id:b.dataset.channelRefresh});await navigate('Channels')}catch(e){notice('Feed chưa khả dụng: '+e.message)}});
 document.querySelectorAll('[data-channel-study]').forEach(b=>b.onclick=()=>edit(research.channels.find(c=>c.id===b.dataset.channelStudy)));
 document.querySelectorAll('[data-video]').forEach(b=>b.onclick=()=>{const [id,v]=b.dataset.video.split('|');edit(research.channels.find(c=>c.id===id),research.feeds[id].items.find(x=>x.id===v))});
}

function factoryUrl(id,r){return '/api/factory/media/'+encodeURIComponent(id)+'?path='+encodeURIComponent(r.path)}
function factoryMedia(id,r){const u=esc(factoryUrl(id,r)),label=esc(r.label),file=String(r.path);const view=/\.mp4$/i.test(file)?'<video controls class="preview" preload="metadata" src="'+u+'"></video>':/\.wav$/i.test(file)?'<audio controls preload="none" src="'+u+'"></audio>':/\.(png|jpe?g|webp)$/i.test(file)?'<img loading="lazy" class="preview" src="'+u+'" alt="'+label+'">':'<p class="muted">Publication / report file</p>';return '<article class="panel factory-media"><h3>'+label+'</h3>'+view+'<small>'+esc(r.candidate?'New review candidate':r.category||'Actual output')+'</small><p><a href="'+u+'" download="'+esc(file.split('/').pop())+'">Download</a></p></article>'}
// An older dashboard process or a mistyped image provider leaves a provider
// unknown. Say so, and keep every requirement visible, instead of guessing.
function modelPanel(m){
 const intro='<div class="panel" id="model-panel">'+title('Model sản xuất video','Áp dụng cho video tạo mới và các bước chưa chạy. Phần đã làm xong được giữ nguyên.');
 if(!m)return intro+'<p class="muted">Khởi động lại dashboard để chọn model tại đây.</p></div>';
 const pick=(name,label,list,value)=>'<label>'+label+'<select name="'+name+'">'+(list.some(x=>x.value===value)?'':'<option value="" selected disabled>Chưa rõ — hãy chọn</option>')+
  list.map(x=>'<option value="'+esc(x.value)+'" '+(x.value===value?'selected':'')+' '+(x.blocked?'disabled':'')+'>'+esc(x.label+(x.blocked?' — '+x.blocked:''))+'</option>').join('')+'</select></label>';
 return intro+'<form id="model-form" class="form"><div class="row">'+pick('writer','Tìm nguồn, viết kịch bản, phân cảnh, soát nội dung',m.writers,m.writer)+pick('artist','Vẽ hình mới',m.artists,m.artist)+'</div>'+
  '<div class="fixed">Giọng đọc <strong>Ryan · trên máy</strong></div><button type="submit" class="primary" '+buttonsDisabled()+'>Lưu model</button> <small id="model-status" role="status">'+(isRunning()?'Đang có tác vụ chạy. Đợi xong rồi đổi model.':'')+'</small></form></div>';
}
function backendPanel(c){
 const unknown='Chưa rõ — kiểm tra cấu hình hoặc khởi động lại dashboard',codex=c.agentProvider!=='claude'||c.imageProvider==='gpt',comfy=c.imageProvider!=='gpt';
 const writer={claude:'Claude · '+c.claudeModel,codex:'Codex (đăng nhập ChatGPT)'}[c.agentProvider]??unknown,artist={gpt:'GPT · công cụ ảnh của Codex',comfyui:'ComfyUI trên máy'}[c.imageProvider]??unknown;
 const row=(l,v)=>'<div class="fixed">'+esc(l)+' <strong>'+esc(v)+'</strong></div>',ready=[...(codex?[['Xác nhận hạn mức Codex / ChatGPT',c.includedCodexQuota]]:[]),...(comfy?[['Workflow ComfyUI vẽ theo ảnh mẫu',c.localArtworkConfigured]]:[]),['Khớp lời đọc trên máy (Whisper)',c.localAlignmentConfigured],['Bằng chứng quyền sử dụng',c.rightsRecorded],...(c.imageProvider==='gpt'?[['Cơ sở quyền dùng ảnh GPT',c.gptArtworkRightsRecorded]]:[])];
 return '<div class="panel"><h2>Backend readiness</h2><p class="muted">Thiết lập một lần. Các trạng thái dưới đây chỉ là cấu hình, không khẳng định backend đã chạy thành công.</p>'+row('Nghiên cứu, viết kịch bản, đạo diễn, QA',writer)+row('Vẽ hình mới',artist)+ready.map(([l,v])=>row(l,v?'Đã cấu hình':'Cần thiết lập')).join('')+
  (c.imageProvider==='gpt'?'<p class="muted">Vẽ bằng GPT dùng hạn mức ChatGPT/Codex và gửi ảnh mẫu tới OpenAI.</p>':'')+'<p class="muted">Ảnh mới mỗi bản nháp: tối đa 8 cho video đến 1 phút, thêm 3 cho mỗi phút tiếp theo (tính cả phút lẻ), không quá 20.</p><p class="muted">Không dùng API key hay paid API fallback. Studio không kiểm tra được hạn mức còn lại hay cài đặt thanh toán của tài khoản. X, TikTok và Truth Social có thể chỉ truy cập được qua kết quả công khai lập chỉ mục.</p><button id="factory-refresh">Refresh status</button></div>';
}
function startTopic(topic){
 productionBoard(null,topic).catch(e=>notice(e.message));
}
async function startProduction(input){
 const x=await post('/api/factory/start',input);
 factorySelected=x.id;
 state.jobs=[x.job,...state.jobs.filter(j=>j.id!==x.job.id)].slice(0,20);
 watchJob(x.job.id,'Factory');
 return {id:x.id,request:{keyword:input.keyword,engineVersion:3}};
}
async function productionBoard(preferred,topic=null,created=null){
 const current=topic||created?null:await get('/api/factory');
 const episodes=created?[created]:topic?[]:current.episodes.filter(e=>e.request.engineVersion===3);
 const pending=current&&state.jobs.find(j=>j.status==='running'&&j.episode&&j.keyword);
 if(pending&&!episodes.some(e=>e.id===pending.episode))episodes.unshift({id:pending.episode,request:{keyword:pending.keyword}});
 if(!episodes.length&&!topic){notice('Chưa có tập Factory V3. Chọn đề tài trong Trending để bắt đầu.');return}
 const id=created?.id||[preferred,current?.worker.running&&current.worker.id,pending?.episode,factorySelected].find(x=>episodes.some(e=>e.id===x))||episodes[0]?.id;
 openBoard({episodes,id,topic,start:startProduction,load:value=>get('/api/factory/board/'+encodeURIComponent(value)),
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
function factoryPage(){
 const stateF=factoryState||{episodes:[],configuration:{}},d=factoryEpisode,r=d?.review,c=stateF.configuration;
 $('content').innerHTML='<div class="panel factory-hero"><div class="eyebrow">FACTORY V3 · KEYWORD → REVIEW → VIDEO</div><p id="factory-live" class="muted"></p><button id="open-board" class="primary">Phòng sản xuất</button><h2>Tạo video tự động</h2><p class="muted">Nhập một từ khóa. Studio tìm nguồn, viết nội dung, tái sử dụng Host, tạo artwork còn thiếu, gọi Ryan và dựng bản nháp. Bạn duyệt một lần trước khi xuất 1080p.</p><form id="factory-form" class="form"><label>Từ khóa / nội dung cần làm<input name="keyword" required maxlength="300" placeholder="Ví dụ: Trump latest political controversy"></label><div class="row"><label>Thời lượng mục tiêu<select name="minutes"><option value="0.75">Pilot 45 giây</option><option value="5" selected>5 phút</option><option value="8">8 phút</option><option value="12">12 phút</option><option value="15">15 phút</option><option value="20">20 phút</option></select></label><label>Mức độ hài hước<select name="humor"><option value="balanced">Cân bằng</option><option value="light">Nhẹ</option><option value="high">Cao</option></select></label></div><div class="actions">'+['Google','YouTube','X','TikTok','Truth Social','Reddit','News'].map(x=>'<span class="tag">'+esc(x)+'</span>').join('')+'</div>'+fixedRows()+'<button class="primary" type="submit" '+buttonsDisabled()+'>Research &amp; Generate</button></form></div>'+
 modelPanel(stateF.models)+backendPanel(c)+
 '<div class="panel"><h2>Production jobs</h2>'+stateF.episodes.map(e=>'<div class="episode"><div><strong>'+esc(e.request.keyword)+'</strong><br><small>'+esc(e.id)+' · '+esc(e.status.stage)+'</small></div><button data-factory-id="'+esc(e.id)+'">Mở</button></div>').join('')+(stateF.episodes.length?'':'<p class="muted">Chưa có job.</p>')+'</div><div id="factory-detail"></div>';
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
 if($('model-form'))form('model-form',async e=>{
  await post('/api/factory/models',Object.fromEntries(new FormData(e.currentTarget)));
  await navigate('Factory');
  $('model-status').textContent='Đã lưu.';
 });
 document.querySelectorAll('[data-factory-id]').forEach(b=>b.onclick=()=>{factorySelected=b.dataset.factoryId;navigate('Factory')});
 if(!d)return;
 const area=$('factory-detail'),s=d.status;
 area.innerHTML='<div class="panel"><h2>'+esc(d.draft?.title||d.request.keyword)+'</h2><span class="tag">'+esc(s.stage)+'</span><p>'+esc(s.message)+'</p><small>'+esc(s.updatedAt)+'</small>'+(!isRunning()&&d.request.engineVersion===3&&!d.approved&&!r&&!d.output?'<p><button id="factory-resume" '+buttonsDisabled()+'>Tiếp tục từ checkpoint</button></p>':'')+(d.reviewError?'<p>'+esc(d.reviewError)+'</p>':'')+'</div>';
 if(d.request.engineVersion===3){
  area.firstElementChild.insertAdjacentHTML('beforeend','<button id="episode-board">Theo dõi tập này</button>');
  bind('episode-board',()=>productionBoard(d.id));
 }
 bind('factory-resume',async()=>{const x=await post('/api/factory/resume',{id:d.id});watchJob(x.job.id,'Factory');await productionBoard(d.id)});
 if(d.timings?.length)area.insertAdjacentHTML('beforeend',timingPanel(d.timings));
 const draft=r||d.draft;
 const qa=r?.directorQA??d.directorQA;
 const story=draft?.script?.story;
 if(story&&Array.isArray(story.phases)){
  const time=t=>t==null?'—':String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
  const report=qa?.story;
  const phases=(report?.phases??story.phases).map(p=>'<li><b>'+esc(p.from==null?p.group:time(p.from/30))+'</b> · '+esc(p.title)+' <small>'+esc(p.kind)+'</small></li>').join('');
  const arc=[['Gài tình huống',story.setup],['Quyết định',story.decision],['Nhắc lại câu đùa',story.payoff]]
   .map(([label,item])=>'<p><strong>'+label+' · '+esc(item?.group)+'</strong><br>'+esc(item?.quote)+'</p>').join('');
  const cues=(report?.cues??story.cues??[]).map(c=>'<li>'+esc(c.group)+' · '+esc(c.at==null?'Chưa đo':c.at+'s')+' · '+esc(c.sound)+' — '+esc(c.quote)+'</li>').join('');
  const openings=(Array.isArray(story.openings)?story.openings:[]).map(o=>'<li><b>'+esc(o?.score)+'/10</b> · '+esc(o?.line)+'<br><small>'+esc(o?.reason)+'</small></li>').join('');
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Mạch chuyện và diễn xuất</h2><p><strong>'+esc(story.role)+'</strong> · '+esc(story.goal)+'</p><ol>'+phases+'</ol>'+arc+
   (openings?'<details><summary>Các câu mở đầu đã cân nhắc</summary><ol>'+openings+'</ol></details>':'')+
   (cues?'<details><summary>Gợi ý âm thanh chưa phối</summary><ul>'+cues+'</ul></details>':'')+'</div>');
 }
 if(qa?.story?.warnings?.length){
  area.insertAdjacentHTML('beforeend','<div class="panel"><h3>Gợi ý nhịp dựng</h3><ul>'+qa.story.warnings.map(w=>'<li>'+esc(w.at)+'s · '+esc(w.message)+'</li>').join('')+'</ul></div>');
 }
 if(qa){
  const findings=(qa.issues??[]).map(x=>'<li><strong>'+esc(x.scene)+' · '+esc(x.beat)+' · '+esc(x.at)+'s</strong> — '+esc(x.message)+'</li>').join('');
  const label=qa.blocking?'Cần sửa trước khi render':qa.stage==='storyboard'?'Đã kiểm tra '+qa.shotCount+' cảnh nhỏ':'Đang kiểm tra';
  const excerpts=[['Mở bài',qa.hook],['Câu trả lời',qa.answer]].filter(([,v])=>v).map(([name,v])=>'<p><b>'+name+' · '+esc(v.group)+'</b><br>'+esc(v.quote)+'</p>').join('');
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Kiểm tra trước khi render</h2><strong>'+esc(label)+'</strong>'+excerpts+
   (qa.priorFindings?.length?'<details><summary>Phát hiện ở các lần kiểm tra trước ('+qa.priorFindings.length+')</summary>'+qa.priorFindings.map(x=>'<p>'+esc(x.scene)+' · '+esc(x.at)+'s — '+esc(x.message)+'</p>').join('')+'</details>':'')+
   (qa.note?'<p>'+esc(qa.note)+'</p>':'')+(findings?'<ul>'+findings+'</ul>':'')+
   (qa.ending?.message||qa.ending?.warning?'<p>'+esc(qa.ending.id)+' · '+esc(qa.ending.message||qa.ending.warning)+'</p>':'')+
   '<small>Đánh giá dựa trên kịch bản, thời điểm lời đọc và bố cục dự kiến. Hãy kiểm tra lại bản xem trước.</small></div>');
 }
 if(d.request.engineVersion!==3)area.insertAdjacentHTML('beforeend','<div class="panel">V2 legacy episode — use the original V2 branch to continue; V3 will not overwrite it.</div>');
 if(draft){area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Research &amp; sources</h2><p>'+esc(draft.summary)+'</p>'+draft.coverage.map(c=>'<div class="fixed">'+esc(c.platform)+'<strong>'+esc(c.status)+'</strong></div><small>'+esc(c.note)+'</small>').join('')+'<h3>Evidence</h3>'+draft.sources.map(s=>'<p>'+ext(s.url,s.title)+'<br><small>'+esc(s.id)+' · '+esc(s.publisher)+(s.originDomain&&s.originDomain!==s.publisherDomain?' · Tin gốc '+esc(s.originDomain):'')+' · Đăng '+esc(s.publicationDate||'—')+' · Sự kiện '+esc(s.eventDate)+' · '+esc(s.verification?.status)+' · '+esc(s.note)+'</small></p>').join('')+'<h3>Channel lessons</h3>'+draft.lessons.map(l=>'<p>'+esc(l.lesson)+'<br><small>'+esc(l.limit)+'</small></p>').join('')+'</div><div class="panel"><h2>Kịch bản Việt – Anh</h2>'+draft.script.groups.map(g=>'<details><summary>'+esc(g.id)+' — '+esc(g.en.slice(0,90))+'</summary><div class="row"><p>'+esc(g.vi)+'</p><p>'+esc(g.en)+'</p></div><small>'+esc(g.direction)+' · Sources: '+g.sourceIds.map(id=>{const a=draft.sources.find(s=>s.id===id);return a?ext(a.url,id+' · '+a.publisher):esc(id)}).join(', ')+'</small></details>').join('')+'<h3>Title, description, thumbnail concept</h3><p>'+esc(draft.title)+'</p><p>'+esc(draft.description)+'</p><p>'+esc(draft.thumbnailConcept)+'</p></div>')}
 if(r){
  const motion=r.motionReport; if(motion)area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Motion QA</h2><div class="fixed">Semantic actions <strong>'+esc(motion.semanticActions)+'</strong></div><div class="fixed">Beats <strong>'+esc(motion.beatCount)+'</strong></div><div class="fixed">Max planned static hold <strong>'+esc((motion.maxStaticFrames/30).toFixed(2))+'s</strong></div><p class="muted">Planned motion and actual decode checks; watch the video to judge artistry.</p><details><summary>Speech and rendered QA</summary><pre>'+esc(JSON.stringify({speech:r.speechQA,render:r.renderQA},null,2))+'</pre></details></div>');
  const warnings=(motion?.beats??[]).flatMap(b=>(b.layoutWarnings??[]).map(message=>b.scene+' / '+b.beat+' — '+message));
  if(warnings.length)area.insertAdjacentHTML('beforeend','<div class="panel"><h3>Cảnh cần xem kỹ ('+warnings.length+')</h3><ul>'+warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>');
  const preview=r.media.filter(x=>/\.mp4$/i.test(x.path)),art=r.media.filter(x=>/\.(png|jpe?g|webp)$/i.test(x.path)),audio=r.media.filter(x=>/\.wav$/i.test(x.path));
  area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Consolidated review</h2><p>'+esc(r.qa)+'</p><p>Thời lượng thật: '+Math.round(r.seconds)+' giây</p>'+preview.map(x=>factoryMedia(d.id,x)).join('')+'<h3>Publication package</h3><div class="grid">'+r.media.filter(x=>/\/factory-publish\//.test(x.path)).map(x=>factoryMedia(d.id,x)).join('')+'</div><h3>Actual characters, artwork &amp; stills</h3><div class="grid">'+art.map(x=>factoryMedia(d.id,x)).join('')+'</div><details><summary>Ryan WAV — '+audio.length+' groups</summary>'+audio.map(x=>factoryMedia(d.id,x)).join('')+'</details><details><summary>Rights evidence</summary><pre>'+esc(JSON.stringify(r.rights,null,2))+'</pre></details><form id="factory-approval"><label class="check"><input name="confirmed" type="checkbox" required> Tôi đã review nội dung, nguồn, artwork, Ryan, bản preview và quyền sử dụng; đồng ý xuất video từ chính bộ dữ liệu này.</label><button class="primary" type="submit" '+(isRunning()||d.output||d.request.engineVersion!==3?'disabled':'')+'>Approve &amp; Produce 1080p</button></form></div>');
  form('factory-approval',async e=>{const x=await post('/api/factory/produce',{id:d.id,fingerprint:r.fingerprint,confirmed:new FormData(e.currentTarget).has('confirmed')});watchJob(x.job.id,'Factory');await productionBoard(d.id)});
 }
 if(d.draft&&d.request.engineVersion===3&&!d.approved){area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Yêu cầu sửa có chọn lọc</h2><p class="muted">Chỉ thay đổi nội dung bạn yêu cầu; giữ lại các asset, audio và cảnh không đổi.</p>'+(d.lastRevision?'<p>Đã sửa: '+esc(d.lastRevision.explanation)+'</p>':'')+'<form id="factory-revision" class="form"><label>Yêu cầu<textarea name="feedback" maxlength="3000" required placeholder="Ví dụ: Ryan nhấn mạnh câu mở đầu hơn, Host phản ứng đúng lúc, giữ nguyên các đoạn khác."></textarea></label><button type="submit" '+buttonsDisabled()+'>Apply targeted revision</button></form></div>');form('factory-revision',async e=>{const feedback=new FormData(e.currentTarget).get('feedback');const x=await post('/api/factory/revise',{id:d.id,draftHash:d.draftHash,feedback});watchJob(x.job.id,'Factory');await productionBoard(d.id)});}
 if(d.output){area.insertAdjacentHTML('beforeend','<div class="panel"><h2>Video hoàn chỉnh</h2><p>'+esc(d.output.technical)+'</p><p class="muted">'+esc(d.output.creative)+'</p>'+d.output.files.map(x=>factoryMedia(d.id,x)).join('')+'</div>')}
}

function render(){if(!state)return;({Factory:factoryPage,Trending:trending,Channels:channelPage,Dashboard:dashboard,Characters:gallery,Assets:gallery,Voices:voices,Scripts:scripts,Episodes:episodes,Render:renderPage,New:newVideo}[section])();bindSelect();showJobs()}
function showJobs(){const j=state?.jobs[0];$('job-panel').hidden=!j;if(!j)return;$('job-panel').innerHTML='<div class="panel"><h2>'+esc(j.label)+'</h2><span class="tag">'+esc(j.status)+'</span><pre>'+esc(j.log||'Đang khởi động...')+'</pre><small>Completed = process exited successfully; not creative approval.</small></div>'}
async function refresh(){state=await get('/api/state');showJobs();if(section==='Factory'){const v=await get('/api/factory');factoryState=v;const live=$('factory-live'),e=v.episodes.find(x=>x.id===factorySelected);if(live)live.textContent=e?e.status.stage+' · '+e.status.message:v.worker.running?'Factory worker running':'Ready for a new keyword';}}
async function watchJob(id,returnTo){
  if(polling)return;polling=true;
  try{for(;;){await new Promise(r=>setTimeout(r,1200));await refresh();const job=state.jobs.find(x=>x.id===id);if(!job||job.status!=='running'){notice(job?.status==='completed'?'Tác vụ đã kết thúc. Kiểm tra output thực tế.':'Tác vụ bị lỗi; xem log bên dưới.');if(job?.status==='completed'&&section===returnTo&&returnTo!=='New')await navigate(returnTo);else if(job?.status==='completed'&&section==='New')await navigate('Scripts');else if(section==='Factory')await navigate('Factory');else if(section==='Render')render();break}}}catch(e){notice(e.message)}finally{polling=false}
}
bind('new-top',()=>navigate('Factory'));
try{await refresh();await navigate('Factory');const running=state.jobs.find(j=>j.status==='running');if(running)watchJob(running.id,section);else if(factoryState?.worker?.running){const timer=setInterval(async()=>{try{await refresh();if(!factoryState.worker.running){clearInterval(timer);if(section==='Factory')await navigate('Factory')}}catch(e){notice(e.message);clearInterval(timer)}},1800)}}catch(e){notice('Không kết nối được local workspace: '+e.message)}
