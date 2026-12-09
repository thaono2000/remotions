const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,section='Dashboard',selected='',search='',onlyApproved=true,category='all',detail=null,polling=false;
const tabs=['Dashboard','Characters','Assets','Voices','Scripts','Episodes','Render'];
const labels={Dashboard:'Dashboard',Characters:'Character Library',Assets:'Asset Library',Voices:'Voice Engine',Scripts:'Bilingual Scripts',Episodes:'Episodes',Render:'Render & QA',New:'New Video Configuration'};
const icons={Dashboard:'▦',Characters:'♙',Assets:'▧',Voices:'♫',Scripts:'▤',Episodes:'▣',Render:'▶'};
function notice(msg){$('notice').textContent=msg;$('notice').hidden=!msg}
async function get(url){const r=await fetch(url),v=await r.json();if(!r.ok)throw Error(v.error||r.statusText);return v}
async function post(url,value){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token},body:JSON.stringify(value)});
  const v=await r.json();if(!r.ok)throw Error(v.error||r.statusText);return v;
}
function bind(id,fn){const e=$(id);if(e)e.addEventListener('click',async event=>{try{await fn(event)}catch(err){notice(err.message)}})}
function form(id,fn){$(id).addEventListener('submit',async e=>{e.preventDefault();try{await fn(e)}catch(err){notice(err.message)}})}
const isRunning=()=>state?.jobs.some(j=>j.status==='running');
function buttonsDisabled(){return isRunning()?'disabled':''}
function nav(){ $('nav').innerHTML=tabs.map(t=>'<button data-tab="'+t+'" class="'+(section===t?'active':'')+'">'+icons[t]+' &nbsp;'+t+'</button>').join('');$('nav').querySelectorAll('button').forEach(b=>b.onclick=()=>navigate(b.dataset.tab));}
async function navigate(t){section=t;notice('');nav();$('heading').textContent=labels[t];if(['Scripts','Render'].includes(t)&&selected){try{detail=await get('/api/episode/'+encodeURIComponent(selected))}catch(e){notice(e.message);detail=null}}render()}
function title(t,d){return '<h2>'+esc(t)+'</h2><p class="muted">'+esc(d)+'</p>'}
function fixedRows(){return '<div class="fixed">Character style <strong>WWI Canonical</strong></div><div class="fixed">Voice <strong>Ryan · Local MLX</strong></div><div class="fixed">Final language <strong>English</strong></div><div class="fixed">Review language <strong>Tiếng Việt</strong></div>'}
function episodeRows(){return state.episodes.length?state.episodes.map(p=>'<div class="episode"><div><strong>'+esc(p.topic)+'</strong><br><small>'+esc(p.id)+' · '+esc(p.period)+' · '+esc(p.productionBrief?.targetMinutes||'Adaptive')+' min · '+(p.locked?'LOCKED':'DRAFT')+'</small></div><button data-episode="'+esc(p.id)+'">Mở episode</button></div>').join(''):'<div class="empty">Chưa có episode. Nhấn “Video mới” để bắt đầu.</div>'}
function bindEpisodeRows(){document.querySelectorAll('[data-episode]').forEach(b=>b.onclick=()=>{selected=b.dataset.episode;navigate('Scripts')})}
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
  $('content').innerHTML='<div class="panel">'+title('New Video Configuration','Tạo project thật trên máy Mac. Nội dung, thời lượng và hài hước được lưu vào production brief.')+'<form id="new-form" class="form"><div class="row"><div><label for="episode-id">Episode ID</label><input id="episode-id" name="id" required pattern="[A-Za-z0-9][A-Za-z0-9_-]{0,79}" value="'+nextId()+'"></div><div><label for="period">Thời kỳ / bối cảnh</label><input id="period" name="period" required placeholder="Ví dụ: Late antiquity"></div></div><div><label for="topic">Chủ đề video</label><input id="topic" name="topic" required placeholder="Ví dụ: The Fall of the Roman Empire"></div><div class="row"><div><label for="duration">Thời lượng mục tiêu</label><select name="duration" id="duration"><option>5–8</option><option selected>12–15</option><option>15–20</option></select><small>Phút · thời lượng thực dựa vào audio</small></div><div><label for="humor">Mức độ hài hước</label><select name="humor" id="humor"><option value="light">Nhẹ</option><option selected value="balanced">Cân bằng</option><option value="high">Cao</option></select></div></div><div><label>Định dạng</label><select name="format"><option value="16:9">YouTube 16:9 — 1080p / 30fps</option><option disabled>Shorts 9:16 — chưa hỗ trợ</option></select></div>'+fixedRows()+'<button class="primary" type="submit" '+buttonsDisabled()+'>Tạo episode và lưu cấu hình</button><small>Kịch bản và artwork mới cần được cung cấp hoặc tạo riêng. Không tự động sinh video khi chỉ nhập chủ đề.</small></form></div>';
  form('new-form',async e=>{const values=Object.fromEntries(new FormData(e.currentTarget));const job=await post('/api/new',values);selected=values.id;notice('Đã bắt đầu tạo episode '+selected);await refresh();watchJob(job.id,'Scripts')});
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
  bind('smoke',async()=>{const job=await post('/api/smoke-check',{});await refresh();watchJob(job.id,'Render')});
  document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action).catch(e=>notice(e.message)));bindApproval();
}
function render(){if(!state)return;({Dashboard:dashboard,Characters:gallery,Assets:gallery,Voices:voices,Scripts:scripts,Episodes:episodes,Render:renderPage,New:newVideo}[section])();bindSelect();showJobs()}
function showJobs(){const j=state?.jobs[0];$('job-panel').hidden=!j;if(!j)return;$('job-panel').innerHTML='<div class="panel"><h2>'+esc(j.label)+'</h2><span class="tag">'+esc(j.status)+'</span><pre>'+esc(j.log||'Đang khởi động...')+'</pre><small>Completed = process exited successfully; not creative approval.</small></div>'}
async function refresh(){state=await get('/api/state');showJobs()}
async function watchJob(id,returnTo){
  if(polling)return;polling=true;
  try{for(;;){await new Promise(r=>setTimeout(r,1200));await refresh();const job=state.jobs.find(x=>x.id===id);if(!job||job.status!=='running'){notice(job?.status==='completed'?'Tác vụ đã kết thúc. Kiểm tra output thực tế.':'Tác vụ bị lỗi; xem log bên dưới.');if(job?.status==='completed'&&section===returnTo&&returnTo!=='New')await navigate(returnTo);else if(job?.status==='completed'&&section==='New')await navigate('Scripts');else if(section==='Render')render();break}}}catch(e){notice(e.message)}finally{polling=false}
}
bind('new-top',()=>navigate('New'));
try{await refresh();nav();render();const running=state.jobs.find(j=>j.status==='running');if(running)watchJob(running.id,section)}catch(e){notice('Không kết nối được local workspace: '+e.message)}
