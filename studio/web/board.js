const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=s=>s==null?'—':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const no=i=>String(i+1).padStart(2,'0');
const icons=[
 'M4 5h16v14H4z M8 9h8 M8 13h4','M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h4','M3 10v4 M7 6v12 M11 3v18 M15 8v8 M19 5v14',
 'M4 5v14 M20 5v14 M8 12h8 M10 9l-3 3 3 3 M14 9l3 3-3 3',
 'M12 2l8 4v6q0 6-8 10-8-4-8-10V6z M8 12l3 3 5-6',
 'M3 4h18v16H3z M10 8l6 4-6 4z','M3 12Q12-2 21 12 12 26 3 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 'M4 15v5h16v-5 M12 3v12 M7 10l5 5 5-5'
];
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';
const steps=[
 ['Khởi tạo','Kiểm tra môi trường',['CREATED','PREFLIGHT']],
 ['Nghiên cứu','Tìm và đối chiếu nguồn',['RESEARCH']],
 ['Kịch bản','Lời kể và phân cảnh',['WRITING','SCRIPT_REPAIR','REVISING']],
 ['Hình ảnh & giọng','Minh họa và giọng Ryan',['ASSETS_AND_VOICE','VOICE_REPAIR']],
 ['Khớp lời','Đo thời điểm phát âm',['ALIGNMENT']],
 ['Đạo diễn & QA','Kiểm tra storyboard',['DIRECTOR_QA','ALIGNMENT_REPAIR']],
 ['Render 540p','Dựng và soát bản nháp',['REVIEW_RENDER','RENDER_REPAIR']],
 ['Duyệt bản nháp','Kiểm tra toàn bộ tập',['REVIEW_READY']],
 ['Xuất 1080p','Ghép hình và âm thanh',['PRODUCING','COMPLETED']]
];
// Which AI choice belongs to a step, or the fixed tool that does the work.
const stepModel=[null,'research','script','artwork',null,'director'];
const stepTool=['Không dùng AI',,,,'Whisper · trên máy',,'Remotion · trên máy','Bạn xem và duyệt','Remotion · trên máy'];
// GPT levels carry the names Codex shows in its own menu. Claude keeps its CLI names.
const gptEffort={low:'Light',medium:'Medium',high:'High',xhigh:'Extra High',max:'Max',ultra:'Ultra'};
export const effortName=(option,effort)=>/^(codex|gpt)(:|$)/.test(option?.value??'')?gptEffort[effort]??effort:effort;
function modelRow(i,models,locked,saved){
 const step=stepModel[i],m=models?.[step];
 if(!m)return '<div class="rb-model"><small>'+(step?'Khởi động lại dashboard để chọn model':stepTool[i])+'</small></div>';
 const off=locked?'disabled title="Đang có tác vụ chạy. Đợi xong rồi đổi model."':'',now=m.options.find(x=>x.value===m.value);
 const option=x=>`<option value="${h(x.value)}" ${x.value===m.value?'selected':''} ${x.blocked?'disabled':''}>${h(x.label+(x.blocked?' — '+x.blocked:''))}</option>`;
 const unknown='<option value="?" selected disabled>Chưa rõ, hãy chọn</option>';
 const groups=[...new Set(m.options.map(x=>x.group))].map(g=>`<optgroup label="${h(g)}">${m.options.filter(x=>x.group===g).map(option).join('')}</optgroup>`).join('');
 const efforts=now?.efforts??[],effort=efforts.length?`<label>Mức <select data-effort="${step}" aria-label="Mức suy luận cho bước ${steps[i][0]}" ${off}>${m.effort&&!efforts.includes(m.effort)?unknown:''}<option value="" ${m.effort?'':'selected'}>Mặc định${now.usual?' ('+h(effortName(now,now.usual))+')':''}</option>${efforts.map(x=>`<option value="${x}" ${x===m.effort?'selected':''}>${h(effortName(now,x))}</option>`).join('')}</select></label>`:'';
 return `<div class="rb-model"><select data-model="${step}" aria-label="Model cho bước ${steps[i][0]}" ${off}>${now?'':unknown}${groups}</select>${effort}${saved===step?'<small role="status">✓ Đã lưu</small>':''}</div>`;
}
const modelHint=locked=>'<p class="rb-hint">'+(locked?'Đang có tác vụ chạy. Đợi xong rồi đổi model.':'Model và mức suy luận chọn ở đây dùng cho mọi tập mới và các bước chưa chạy. Phần đã làm xong được giữ nguyên.')+'</p>';
const statusText={waiting:'Chưa có video',rendering:'Đang xử lý',cache:'Dùng lại',built:'Đã dựng',preview:'Chờ xem',final:'Đã xuất',seen:'Đã xem',fix:'Cần sửa'};
const flags={done:'Đã xong',idle:'Chưa tới',run:'Đang chạy',hold:'Chờ duyệt',fail:'Bị chặn',stop:'Đã dừng'};
function stageIndex(d){
 if(d.error||d.stage==='BLOCKED'){
  const prior=d.stages?.findLast(x=>x.stage!=='BLOCKED');
  return steps.findIndex(s=>s[2].includes(prior?.stage));
 }
 if(d.stage==='RESEARCH'&&d.writing)return 2;
 return steps.findIndex(s=>s[2].includes(d.stage));
}

export function openBoard({episodes,id,load,media,jump,demo=false,topic=null,start=null,models=null,modelsLocked=false,saveModel=null}){
 const dialog=document.createElement('dialog');
 dialog.className='rb';
 dialog.setAttribute('aria-label','Phòng sản xuất V3');
 document.body.append(dialog);
 dialog.innerHTML=`<div class="rb-top"><b><i>▶</i> Phòng sản xuất</b>
 <select aria-label="Chọn tập">${episodes.map(e=>`<option value="${h(e.id)}">${h(e.request.keyword)}</option>`).join('')}</select>
 <span class="rb-badge">${demo?'Bản mẫu · dữ liệu giả lập':'Factory V3'}</span>
 <button data-do="close" aria-label="Đóng bảng">Đóng ×</button></div>
 <div class="rb-error" role="alert" hidden></div>
 <div class="rb-work"><div class="rb-left">
 <section class="rb-flow"><div class="rb-heading"></div><div class="rb-graph"></div></section>
 <section class="rb-scenes"><div class="rb-line"><h3>Phân cảnh</h3><span class="rb-total"></span>
 <select aria-label="Lọc cảnh"><option value="">Tất cả</option><option value="preview">Chờ xem</option><option value="seen">Đã xem</option><option value="fix">Cần sửa</option><option value="waiting">Chưa có video</option></select></div>
 <div class="rb-tiles"></div></section></div>
 <section class="rb-right"><div class="rb-tabs">${['Chi tiết','Kịch bản','Nhật ký'].map((s,i)=>`<button data-tab-rb="${i}">${s}</button>`).join('')}<button data-do="wide" aria-label="Đổi kích thước bảng">⤢</button></div>
 <div class="rb-inspect"></div><div class="rb-actions"></div></section></div>`;
 const q=sel=>dialog.querySelector(sel),error=q('.rb-error'),pick=q('.rb-top select'),filter=q('.rb-scenes select');
 const warn=m=>{error.hidden=!m;error.textContent=m};
 let data,sceneId='',step=null,tab=0,notes={},storageKey='',timer,revision=0,last='',temporary=false,follow=true,savedStep=null;
 function prepare(){
  dialog.classList.add('preparing');
  pick.replaceChildren(new Option(topic.title||'Tập mới từ Trending','new'));
  pick.disabled=true;
  q('.rb-heading').innerHTML='<div class="rb-line"><h3>Quy trình sản xuất</h3><span class="rb-state hold">Chưa bắt đầu</span></div><div class="rb-caption">Chọn cấu hình để tạo bản nháp. Bạn sẽ duyệt trước khi xuất 1080p.</div>';
  q('.rb-graph').innerHTML=steps.map(([name,desc],i)=>`<div class="rb-node idle"><button class="rb-open" disabled><span>${icon(i)} <b>${name}</b><small>${no(i)}</small></span><em>${desc}</em><strong>Chưa tới</strong></button>${modelRow(i,models,modelsLocked,savedStep)}</div>`).join('')+modelHint(modelsLocked);
  if(q('.rb-launch'))return;
  const refs=(topic.articles||[]).filter(a=>/^https:\/\//i.test(a.url));
  const text=topic.title.slice(0,300);
  q('.rb-inspect').innerHTML=`<b class="rb-number">TRENDING · TẬP MỚI</b><h2>${h(text||'Chọn chủ đề')}</h2>
   <form class="rb-launch">
   ${text?'':'<label>Chủ đề<input type="text" name="keyword" required maxlength="300" placeholder="Nhập từ khóa"></label>'}
   ${topic.angle||topic.hook||topic.character?`<div class="rb-summary"><p>${h(topic.angle)}</p><p>${h(topic.hook)}</p>${topic.character?`<p>${h(topic.character)}</p>`:""}</div>`:''}
   ${refs.length?`<details><summary>${refs.length} nguồn tham khảo</summary>${refs.map(a=>`<p><a target="_blank" rel="noopener noreferrer" href="${h(a.url)}">${h(a.publisher||a.title||a.url)}</a></p>`).join('')}</details>`:''}
   ${topic.topicId?'<small>'+(topic.leadCount?'Factory nhận tối đa 500 ký tự cho mỗi phần góc kể và hook, cùng '+topic.leadCount+' đường dẫn thuộc danh mục báo chí để kiểm chứng.':'Factory sẽ nghiên cứu lại từ tiêu đề. Các ghi chú và nguồn ngoài danh mục chỉ dùng để bạn tham khảo tại đây.')+'</small>':''}
   ${topic.domain?`<label class="check"><input type="checkbox" name="preferredPublisher" checked value="${h(topic.domain)}"> Ưu tiên kiểm tra ${h(topic.domain)}</label>`:''}
   <div class="rb-line"><label>Thời lượng<select name="minutes">${[.75,5,8,12,15,20].map(n=>`<option value="${n}" ${n===5?'selected':''}>${n===.75?'45 giây':n+' phút'}</option>`).join('')}</select></label>
   <label>Mức hài hước<select name="humor"><option value="balanced">Cân bằng</option><option value="light" ${topic.serious?'selected':''}>Nhẹ</option><option value="high">Cao</option></select></label></div>
   <small>Ryan · Tiếng Anh · 16:9 · Duyệt bằng tiếng Việt</small>
   <button class="rb-gold" type="submit">Bắt đầu dựng bản nháp →</button>
   <small>Factory sẽ kiểm tra nguồn, viết kịch bản và dựng bản 540p. Bước này dùng cấu hình AI của bạn.</small></form>`;
  const form=q('.rb-launch'),button=form.querySelector('button');
  form.onsubmit=async e=>{
   e.preventDefault();
   if(button.disabled)return;
   const payload=Object.fromEntries(new FormData(form));
   if(text)payload.keyword=text;
   for(const field of ['dailyId','topicId','feed','feedIndex'])if(topic[field]!=null)payload[field]=topic[field];
   button.disabled=true;button.textContent='Đang tạo tập…';warn('');
   try{
    const created=await start(payload);
    if(!dialog.open)return;
    pick.replaceChildren(new Option(created.request.keyword,created.id));
    pick.disabled=false;
    dialog.classList.remove('preparing');
    dialog.scrollTop=0;
    q('.rb-heading').textContent='Đang khởi tạo tập…';
    q('.rb-graph').replaceChildren();
    q('.rb-inspect').textContent='Đang kết nối Factory…';
    update();
   }catch(err){button.disabled=false;button.textContent='Bắt đầu dựng bản nháp →';warn(err.message)}
  };
 }
 const memory=new Map();
 const mark=s=>data.active||data.final?s.media:notes[s.id]?.flag||s.media;
 const clip=s=>s.start==null?'Chưa đo':clock(s.start)+' – '+clock(s.end);
 const feedback=()=>data.scenes.filter(s=>notes[s.id]?.flag==='fix').map(s=>s.id+' ('+s.groups.map(g=>g.id).join(', ')+') — '+(notes[s.id].text.trim()||'Xem lại cảnh này.')).join('\n');
 function save(s,flag){
  notes[s.id]={text:q('.rb-note')?.value??notes[s.id]?.text??'',flag};
  memory.set(storageKey,notes);
  if(!demo)try{localStorage.setItem(storageKey,JSON.stringify(notes))}catch{temporary=true;warn('Trình duyệt không lưu được ghi chú. Hãy sao chép trước khi đóng.')}
 }
 function pipeline(){
  const d=data,current=stageIndex(d),done=d.stage==='COMPLETED'&&d.final;
  const at=d.scenes.find(s=>s.media==='rendering');
  const running=d.active&&!d.error&&!done&&current!==7;
  const percent=running&&d.progress?d.progress.percent:null;
  const seen=d.scenes.filter(x=>mark(x)==='seen').length;
  const total=d.scenes.length;
  const elapsed=d.started&&(d.active||d.finished)?Math.max(0,((d.active?Date.now():Date.parse(d.finished))-Date.parse(d.started))/1000):null;
  const state=d.error?'Bị chặn':done?'Đã xuất':current===7?'Chờ duyệt':d.active?'Đang chạy'+(percent!=null?' · '+percent+'%':''):'Đã dừng';
  q('.rb-heading').innerHTML=`<div class="rb-line"><h3>Tiến độ sản xuất</h3><span class="rb-state ${d.error?'fail':d.active?'run':done?'done':'hold'}">${state}</span>
  <small>${elapsed!=null?'Thời gian chạy '+clock(elapsed)+' · ':''}${h(d.updated?.slice(0,10))}</small></div>
  <div class="rb-caption">${h(d.error||[steps[current]?.[0]||d.stage,at?'Lệnh dựng gần nhất · '+at.id:current===7?'Kiểm tra các cảnh trước khi xuất bản chính thức':d.message].join(' · '))}</div>`;
  if(running){
   const step='Bước '+(current+1)+'/'+steps.length;
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress">${percent!=null?`<progress aria-label="Tiến độ của bước đang chạy" max="100" value="${percent}"></progress><b>${percent}%</b>`:''}<small>${h((current<0?'':step+' · ')+(d.progress?.label||'Đang xử lý · bước này không đếm được %'))}</small></div>`);
  }else if(total&&(current===7||done)){
   const count=done?total:seen;
   const label=done?'Đã xuất':'Đã xem';
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress"><progress aria-label="${label}" max="${total}" value="${count}"></progress><small>${label} ${count}/${total} cảnh</small></div>`);
  }
  q('.rb-graph').innerHTML=steps.map(([name,desc],i)=>{
   const flag=done||i<current?'done':i===current?d.error?'fail':current===7?'hold':d.active?'run':'stop':'idle';
   const stamp=d.stages?.findLast(x=>steps[i][2].includes(x.stage));
   const since=stamp?new Date(stamp.at).toLocaleTimeString('vi-VN'):null;
   const meta=[null,d.sources.length?d.sources.length+' nguồn':null,d.scenes.length?d.scenes.length+' cảnh':null,null,null,d.qa?.shotCount?d.qa.shotCount+' góc máy':null,
    d.preview?'Có bản xem trước':null,d.approved?'Đã duyệt':null,d.final?'Có bản xuất':null][i];
   return `<div class="rb-node ${flag} ${step===i?'selected':''}"><button class="rb-open" data-step="${i}" aria-pressed="${step===i}">
    <span>${icon(i)} <b>${name}</b><small>${no(i)}</small></span><em>${meta||desc}</em><strong>${current<0&&!done?'Chưa xác định':flags[flag]}${flag==='run'&&percent!=null?' · '+percent+'%':''}${since?' · '+h(since):''}</strong></button>${modelRow(i,d.models,d.modelsLocked,savedStep)}</div>`;
  }).join('')+modelHint(d.modelsLocked);
 }
 function tiles(){
  const scenes=data.scenes;
  q('.rb-total').textContent=scenes.length+' cảnh · '+scenes.filter(s=>mark(s)==='seen').length+' đã xem · '+scenes.filter(s=>mark(s)==='fix').length+' cần sửa';
  q('.rb-tiles').innerHTML=scenes.map((s,i)=>{
   const flag=mark(s);
   if(filter.value&&flag!==filter.value)return '';
   return `<button data-scene="${i}" class="rb-tile ${flag} ${sceneId===s.id?'selected':''}" title="${h(s.title)}" aria-pressed="${sceneId===s.id}">
    ${s.still?`<img src="${h(media(data.id,s.still))}" alt="" loading="lazy">`:`<span>${h(s.id)}</span>`}
    <b>${no(i)}</b><small>${statusText[flag]}</small></button>`;
  }).join('')||'<p class="rb-empty">'+(scenes.length?'Không có cảnh khớp bộ lọc.':'Danh sách cảnh sẽ xuất hiện khi có kịch bản.')+'</p>';
 }
 function actions(){
  const n=data.scenes.filter(s=>mark(s)==='fix').length;
  const canEdit=!data.active&&!data.approved&&data.draftHash;
  q('.rb-actions').innerHTML=(n&&canEdit?`<button data-do="revise">Soạn yêu cầu sửa (${n})</button>`:'')+
   `<button data-do="review" class="rb-gold">${data.final?'Mở bản xuất 1080p':data.review?'Xem toàn tập & duyệt':'Mở Factory'} →</button>`;
 }
 function lines(s){
  return s.groups.map(g=>`<div class="rb-script"><b>${h(g.id)} · Ryan</b><p>${h(g.vi)}</p><p lang="en">${h(g.en)}</p></div>`).join('');
 }
 function inspector(){
  const d=data,box=q('.rb-inspect'),i=d.scenes.findIndex(s=>s.id===sceneId),s=d.scenes[i];
  dialog.querySelectorAll('[data-tab-rb]').forEach((b,j)=>b.setAttribute('aria-pressed',String(tab===j)));
  const video=d.final||d.preview;
  if(tab===2){
   box.innerHTML='<h3>Nhật ký của tập</h3><p>'+h(d.stage)+' · '+h(d.message)+'</p><pre>'+h(d.log||'Chưa có nhật ký của tập này trong phiên Studio.')+'</pre>';
  }else if(tab===1){
   box.innerHTML='<h3>'+h(d.title)+'</h3>'+d.scenes.map((x,j)=>`<button class="rb-goto" data-scene="${j}">Cảnh ${no(j)} · ${h(clip(x))} ↗</button>${lines(x)}`).join('')+'<p>'+(!d.scenes.length?'Đang chờ kịch bản.':'')+'</p>';
  }else if(s){
   const editable=!!d.review&&!d.active&&!d.final;
   box.innerHTML=`<div class="rb-line"><b class="rb-number">CẢNH ${no(i)} / ${d.scenes.length}</b><small>${clip(s)}</small>
    <button data-do="prev" aria-label="Cảnh trước" ${i===0?'disabled':''}>‹</button><button data-do="next" aria-label="Cảnh sau" ${i+1===d.scenes.length?'disabled':''}>›</button></div>
    <h2>${h(s.title)}</h2>
    ${video&&s.start!=null?`<video controls preload="metadata" playsinline ${s.still?'poster="'+h(media(d.id,s.still))+'"':''} src="${h(media(d.id,video))}#t=${s.start},${s.end}"></video>`:
      s.still?`<img class="rb-picture" src="${h(media(d.id,s.still))}" alt="Khung hình cảnh ${no(i)}">`:'<p class="rb-empty">Chưa có hình xem trước của cảnh này.</p>'}
    <div class="rb-line"><small>${h(s.id)} · ${demo?'Hình mẫu':video?d.final?'1080p':'540p':'Kế hoạch'}</small><b class="rb-state ${mark(s)}">${statusText[mark(s)]}</b></div>
    ${s.issues.map(issue=>'<p class="rb-alert">'+h(issue)+'</p>').join('')}
    ${lines(s)}
    ${s.beats.length?'<details><summary>Chỉ dẫn hình ảnh · '+s.beats.length+'</summary><ul>'+s.beats.map(b=>'<li>'+h(b)+'</li>').join('')+'</ul></details>':''}
    ${editable?`<label>Ghi chú cho cảnh ${no(i)}<textarea class="rb-note" maxlength="1800" placeholder="Ví dụ: Giữ biểu cảm thêm nửa giây.">${h(notes[s.id]?.text)}</textarea></label>
    <div class="rb-line rb-checks"><button data-do="seen">✓ Đã xem</button>${!d.approved?'<button data-do="fix">Cần sửa</button>':''}<button data-do="unset">Bỏ đánh dấu</button></div>
    <small>${demo?'Bản mẫu chỉ lưu trong phiên này.':'Ghi chú riêng trên trình duyệt theo bản duyệt.'} Đánh dấu không duyệt xuất video.</small>`:''}`;
  }else if(step!=null){
   const info=[d.request?.keyword||d.title,d.summary,d.summary,'Giọng Ryan · '+d.scenes.reduce((n,x)=>n+x.groups.length,0)+' đoạn lời kể theo kịch bản.',
    'Mốc thời gian lấy từ timeline sau khi đo lời đọc.',d.qa?.note||'Kết quả kiểm tra từng cảnh sẽ hiển thị khi có dữ liệu.',
    d.renderQA?.decoded?'Đã kiểm tra giải mã video.':'Xem nhật ký để theo dõi lần dựng gần nhất.',
    'Xem toàn bộ bản nháp và xác nhận trong Factory trước khi xuất.',d.final?'Đã có video 1080p.':'Chỉ bắt đầu sau khi bạn duyệt toàn tập.'];
   box.innerHTML=`<b class="rb-number">BƯỚC ${no(step)}</b><h2>${steps[step][0]}</h2><p>${steps[step][1]}</p><p>${h(info[step])}</p>`+
    (step===1?d.sources.map(a=>/^https:\/\//i.test(a.url)?`<p><a href="${h(a.url)}" target="_blank" rel="noopener noreferrer">${h(a.publisher)} · ${h(a.title)}</a></p>`:'').join(''):'')+
    (step===5?(d.qa?.issues??[]).map(x=>'<p class="rb-alert">'+h(x.scene)+' · '+h(x.message)+'</p>').join(''):'')+
    (step>=6&&video?`<video controls preload="metadata" src="${h(media(d.id,video))}"></video>`:'')+
    (step>=2?d.scenes.map((x,j)=>`<button data-scene="${j}" class="rb-goto">${no(j)} · ${h(x.title)} · ${clip(x)}</button>`).join(''):'');
  }else box.innerHTML='<h3>'+h(d.title)+'</h3><p>'+h(d.message)+'</p>';
  const player=box.querySelector('video');
  if(player&&s&&s.end!=null){
   player.onplay=()=>{if(player.currentTime<s.start||player.currentTime>=s.end)player.currentTime=s.start};
   player.ontimeupdate=()=>{if(player.currentTime>=s.end)player.pause()};
  }
  box.scrollTop=0;
 }
 function draw(){pipeline();tiles();inspector();actions()}
 function select(i){
  const s=data.scenes[i];if(!s)return;
  tab=0;sceneId=s.id;step=null;draw();
  if(matchMedia('(max-width: 920px)').matches)q('.rb-right').scrollIntoView();
 }
 async function update(){
  const seq=++revision;
  clearTimeout(timer);
  try{
   const d=await load(pick.value);
   if(!dialog.open||seq!==revision)return;
   if(!temporary)warn(d.error||'');
   const key='studio:scene-notes:'+d.id+':'+(d.review||d.draftHash||'pending');
   if(data?.id!==d.id||key!==storageKey){
    storageKey=key;
    try{notes=memory.get(key)||(!demo&&JSON.parse(localStorage.getItem(key)))||{}}catch{notes={}}
    if(demo&&!memory.has(key))notes=structuredClone(d.notes||{});
    if(!d.scenes.some(x=>x.id===sceneId))sceneId=(d.scenes.find(s=>s.issues.length)||d.scenes.find(s=>s.media==='rendering')||d.scenes.find(s=>s.media==='preview'&&!notes[s.id]?.flag)||d.scenes[0])?.id||'';
    step=sceneId?null:Math.max(0,stageIndex(d));last='';
   }
   if(follow&&!sceneId)step=Math.max(0,stageIndex(d));
   const signature=JSON.stringify([d.stage,d.updated,d.active,d.writing,d.review,d.final,d.log,d.error,d.finished,d.progress,d.models,d.modelsLocked,d.scenes.map(s=>[s.id,s.media])]);
   data=d;
   if(last!==signature){last=signature;draw()}
   else if(d.active)q('.rb-heading small').textContent='Thời gian chạy '+clock(Math.max(0,(Date.now()-Date.parse(d.started))/1000))+' · '+d.updated.slice(0,10);
  }catch(e){if(seq===revision)warn(e.message)}
  if(dialog.open&&seq===revision&&!demo&&!data?.final)timer=setTimeout(update,data?.active||!data?1600:5500);
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.do;
  if(a==='close'){dialog.close();return}
  if(a==='wide'){dialog.classList.toggle('wide');return}
  if(!data)return;
  const s=data.scenes.find(x=>x.id===sceneId);
  if(b.dataset.step!=null){follow=false;step=Number(b.dataset.step);sceneId='';tab=step===2?1:0;draw()}
  if((b.dataset.step!=null||a==='revise'||a==='review')&&matchMedia('(max-width: 920px)').matches)q('.rb-right').scrollIntoView();
  if(b.dataset.scene!=null)select(Number(b.dataset.scene));
  if(b.dataset.tabRb!=null){tab=Number(b.dataset.tabRb);inspector()}
  if(a==='prev'||a==='next')select(data.scenes.indexOf(s)+(a==='next'?1:-1));
  if(['seen','fix','unset'].includes(a)){
   save(s,a==='unset'?null:a);draw();
  }
  if(a==='revise'||a==='review'){
   const value=a==='revise'?feedback():'';
   if(value.length>3000){warn('Ghi chú vượt 3.000 ký tự. Hãy rút gọn trước khi chuyển sang Factory.');return}
   if(demo){tab=0;inspector();q('.rb-inspect').innerHTML='<h2>'+(value?'Yêu cầu sửa':'Xem toàn tập')+'</h2><pre>'+h(value||'Bản mẫu chỉ minh họa. Trong Studio, bước này mở phiếu duyệt toàn tập, chưa xuất video.')+'</pre>';return}
   dialog.close();jump(data,value);
  }
 };
 dialog.onchange=async e=>{
  const kind=e.target.dataset?.model?'model':'effort',step=e.target.dataset?.[kind];if(!step)return;
  e.target.disabled=true;
  const shown=data;
  try{
   const next=await saveModel({step,[kind==='model'?'value':'effort']:e.target.value});
   savedStep=step;warn('');
   if(shown)shown.models=next;else models=next;
  }catch(err){savedStep=null;warn(err.message)}
  if(!dialog.open)return;
  if(data)pipeline();else if(dialog.classList.contains('preparing'))prepare();
  q(`[data-${kind}="${step}"]`)?.focus();
 };
 dialog.oninput=e=>{if(e.target.matches('.rb-note'))save(data.scenes.find(s=>s.id===sceneId),notes[sceneId]?.flag)};
 pick.onchange=()=>{follow=true;data=null;sceneId='';step=null;tab=0;filter.value='';for(const el of dialog.querySelectorAll('.rb-heading,.rb-graph,.rb-tiles,.rb-total,.rb-inspect,.rb-actions'))el.replaceChildren();update()};
 filter.onchange=()=>{if(data)tiles()};
 dialog.onclose=()=>{clearTimeout(timer);revision++;dialog.remove()};
 pick.value=id;
 if(topic)prepare();
 dialog.showModal();
 if(!topic)update();
}
