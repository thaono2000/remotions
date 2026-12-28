import {returnsAt} from './ai-time.mjs';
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
 ['Kịch bản','Lời kể và phân cảnh',['WRITING','SCRIPT_REPAIR','REVISING','SCRIPT_READY']],
 ['Hình ảnh & giọng','Minh họa và giọng Ryan',['ASSETS_AND_VOICE','VOICE_REPAIR']],
 ['Khớp lời','Đo thời điểm phát âm',['ALIGNMENT']],
 ['Đạo diễn & QA','Kiểm tra storyboard',['DIRECTOR_QA','ALIGNMENT_REPAIR']],
 ['Dựng video 1080p','Dựng và soát bản nháp',['REVIEW_RENDER','RENDER_REPAIR']],
 ['Duyệt bản nháp','Kiểm tra toàn bộ tập',['REVIEW_READY']],
 ['Gói đăng','Đóng gói video đã duyệt',['PRODUCING','COMPLETED']]
];
// Which AI choice belongs to a step, or the fixed tool that does the work.
const stepModel=[null,'research','script','artwork',null,'director'];
const stepTool=['Không dùng AI',,,,'Whisper · trên máy',,'Remotion · trên máy','Bạn xem và duyệt','Dùng video đã duyệt'];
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
const aiNames={codex:'ChatGPT',claude:'Claude'};
// An older dashboard process knows nothing of a backup and sends none.
function backupRow({backup,limits=[]},locked){
 if(backup===undefined)return '';
 const said=limits.map(x=>aiNames[x.ai]+' hết hạn mức'+(x.back?', có lại lúc '+new Date(x.back).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'numeric'}):'')).join('. ');
 const now=!said?'':said+'. '+(limits.length>1||!backup?'Studio tự chạy tiếp khi có lại.'+(limits.some(x=>x.ai==='codex')?' Muốn chạy ngay, đổi sang tài khoản GPT khác.':''):aiNames[limits[0].ai==='codex'?'claude':'codex']+' đang làm thay.');
 return `<label class="check rb-hint"><input type="checkbox" data-backup ${backup?'checked':''} ${locked?'disabled':''}> Hết hạn mức thì để loại AI còn lại làm thay (GPT ↔ Claude, mức cao nhất là High). Riêng vẽ hình phải đợi hạn mức có lại hoặc đổi tài khoản GPT.</label>`+(now?'<p class="rb-hint" role="status">'+h(now)+'</p>':'');
}
// What is left of the ChatGPT allowance, and whether it lasts for this episode.
const share=x=>x<1?'dưới 1%':'~'+Math.round(x)+'%',backTime=ms=>ms?new Date(ms).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',...(new Date(ms).toDateString()===new Date().toDateString()?{}:{day:'numeric',month:'numeric'})}):'';
const stepName={research:'Nghiên cứu',script:'Kịch bản',artwork:'Hình ảnh',director:'Đạo diễn'};
const modelName=(models,x)=>{const m=models?.[x.step]?.options.find(o=>o.value.split(':')[1]===x.model);return (m?.label??x.model)+' mức '+effortName({value:'codex'},x.effort)};
export function usageRow(u,{models,active=false,fresh=false,backup=false,limits=[],gpt=null,link=false}={}){
 if(!u)return '';
 const l=u.limits,meter=(name,w)=>{const left=Math.max(0,Math.round(100-w.used));return `<div class="rb-meter ${left<=5?'low':left<=20?'near':''}"><span>${name}: còn <b>${left}%</b>${w.back?' · làm mới lúc '+h(backTime(w.back)):''}</span><progress max="100" value="${left}" aria-label="${name} còn lại"></progress></div>`};
 const dear=u.rows.filter(r=>r.five>=1).map(r=>stepName[r.step]+' '+share(r.five)),unknown=u.rows.filter(r=>!r.known).map(r=>stepName[r.step]);
 const rest=!u.rows.some(r=>r.work)?'Tập này không cần dùng thêm AI.':(fresh?'Cả tập':'Phần còn lại')+' cần khoảng <b>'+(u.five>=1?Math.round(u.five)+'%':'dưới 1%')+'</b> hạn mức 5 giờ'+(u.week>=1?' và '+Math.round(u.week)+'% hạn mức tuần':'')+(dear.length?' ('+dear.join(', ')+')':'')+'.'+(unknown.length?' Chưa tính được: '+unknown.join(', ')+'.':'')+(u.rough?' Đây là ước lượng thô.':'');
 const spent=u.spent.calls?'Đã dùng '+(u.spent.tokens>=1e6?(u.spent.tokens/1e6).toLocaleString('vi-VN',{maximumFractionDigits:1})+' triệu':Math.round(u.spent.tokens/1000).toLocaleString('vi-VN')+' nghìn')+' token. ':'';
 const v=u.verdict,low=l&&Math.max(l.five.used,l.week.used)>=80,windows=v&&Math.ceil((u.five-v.left.five)/100);
 const tips=[u.cheaper?'đổi '+stepName[u.cheaper.step]+' sang '+h(modelName(models,u.cheaper))+' (còn '+share(u.cheaper.five)+', có thể phải sửa nhiều hơn)':'','đổi tài khoản GPT'].filter(Boolean).join(', hoặc ');
 // With a backup a used-up allowance stops only the pictures, so do not say that everything waits.
 const out=l&&(l.week.used>=100?l.week:l.five.used>=100?l.five:null),helps=backup&&!limits.some(x=>x.ai==='claude'),mine=gpt?.accounts.find(a=>a.id===gpt.active);
 const drawing=u.rows.some(r=>r.step==='artwork'&&r.work&&r.five!==0)?' Riêng vẽ hình phải đợi'+(out?.back?' đến '+h(backTime(out.back)):' có lại')+', hoặc đổi tài khoản GPT.':'';
 const alert=!v||!u.rows.some(r=>r.five)?'':out&&helps?'Tài khoản GPT này đã hết hạn mức'+(out.back?', có lại lúc '+h(backTime(out.back)):'')+'. Claude làm thay các bước viết và đạo diễn, tập vẫn chạy.'+drawing:
  v.level==='short'&&helps?'Không đủ hạn mức 5 giờ: '+(v.stop?'dự kiến hết ở bước '+stepName[v.stop]:'')+'. Khi đó Claude làm thay.'+drawing+' Muốn giữ GPT, '+tips+'.':v.level==='week'?'Không đủ hạn mức tuần cho tập này. Nên '+tips+'.':
  v.level==='short'?'Không đủ hạn mức 5 giờ: '+(v.stop?'dự kiến hết ở bước '+stepName[v.stop]:'')+'. Studio sẽ đợi có lại rồi tự chạy tiếp'+(windows>1?', khoảng '+windows+' lần':'')+'. Muốn nhanh hơn, '+tips+'.':
  v.level==='tight'?'Hạn mức 5 giờ vừa sát, có thể hết giữa chừng.':low&&active?'Hạn mức sắp hết. Muốn chắc chắn, '+tips+'.':'';
 return `<div class="rb-usage" role="group" aria-label="Hạn mức GPT">${mine||link?`<div class="rb-line"><b>Hạn mức GPT${mine?' · '+h(mine.id==='main'?'Tài khoản chính trên máy':mine.name):''}</b>${link?'<button type="button" data-do="accounts">Xem các tài khoản</button>':''}</div>`:''}${l?'<div class="rb-meters">'+meter('Hạn mức 5 giờ',l.five)+meter('Hạn mức tuần',l.week)+'</div>':'<p>Chưa đọc được hạn mức GPT.</p>'}<p>${spent}${rest}</p>${alert?`<p class="rb-alert" role="alert">${alert}</p>`:''}</div>`;
}
// The user's own ChatGPT accounts. Only a click changes the one in use.
function accountRow(gpt,locked){
 if(!gpt)return '';
 const s=gpt.signIn,waiting=s?.status==='waiting';
 const note=waiting?'<p role="status">Đang chờ bạn đăng nhập “'+h(s.name)+'” trên trang của OpenAI. '+(s.url?'<a target="_blank" rel="noopener noreferrer" href="'+h(s.url)+'">Mở lại trang</a> <button type="button" data-do="account-copy">Chép đường dẫn</button> ':'')+'<button type="button" data-do="account-cancel">Hủy</button></p>'
  :s?.status==='failed'?'<p role="alert">Chưa thêm được “'+h(s.name)+'”: '+h(s.error)+'</p>':s?.status==='done'?'<p role="status">✓ Đã thêm “'+h(s.name)+'”</p>':'';
 return `<div class="rb-hint rb-accounts"><label>Tài khoản GPT <select data-account aria-label="Tài khoản GPT đang dùng" ${locked?'disabled title="Đang có tác vụ chạy. Đợi xong rồi đổi tài khoản."':''}>${gpt.accounts.map(a=>`<option value="${h(a.id)}" ${a.id===gpt.active?'selected':''}>${h(a.name)}</option>`).join('')}</select></label>${waiting?'':'<button type="button" data-do="account-add">Thêm tài khoản</button>'}${note}</div>`;
}
const modelHint=(locked,more={})=>'<p class="rb-hint">'+(locked&&!more.canStop?'Đang có tác vụ chạy. Đợi xong rồi đổi model.':locked?'Đang có tác vụ chạy. Muốn đổi model, mức hoặc tài khoản ngay, hãy bấm Dừng ở tập đang chạy, đổi xong thì bấm Chạy tiếp.':'Model và mức suy luận chọn ở đây dùng cho mọi tập mới và các bước chưa chạy. Phần đã làm xong được giữ nguyên.')+'</p>'+accountRow(more.gpt,locked)+backupRow(more,locked);
const statusText={waiting:'Chưa có video',rendering:'Đang xử lý',cache:'Dùng lại',built:'Đã dựng',preview:'Chờ xem',final:'Đã xuất',seen:'Đã xem',fix:'Cần sửa'};
const flags={done:'Đã xong',idle:'Chưa tới',run:'Đang chạy',hold:'Chờ duyệt',fail:'Bị chặn',stop:'Đã dừng'};
// A failed step reports a Node stack trace. Say what stopped it in one sentence;
// the full text stays in the log. Claude and Codex name the time at which a
// used-up allowance returns on the clock of this Mac.
export function stopReason(message,failedAt,now=Date.now()){
 const raw=String(message??'').replace(/\s+/g,' ').trim();
 const said=(/(?:^|\s)\w*Error(?: \[\w+\])?: (.+)$/.exec(raw)?.[1]??raw).split(/ at (?:async )?(?:new )?[\w.$<>[\] ]*\(?(?:file|node):| Node\.js v\d/)[0].trim();
 const [,who,detail]=/^(Claude|Codex|GPT image) failed or [^.]*(?:allowance|quota)[^.]*\.(?: No paid fallback\.)? ?(.*)$/.exec(said)??[];
 if(who&&/\blimit\b/i.test(detail)){
  const name=who==='Claude'?'Claude':'ChatGPT',kind=/week/i.test(detail)?' tuần':/session/i.test(detail)?' phiên':'';
  const when=returnsAt(detail,new Date(failedAt)),back=!!when&&when<=now;
  const today=when&&new Date(now).toDateString()===when.toDateString();
  const time=when&&when.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+(today?'':' ngày '+when.getDate()+'/'+(when.getMonth()+1));
  // Text work can move to the other provider at once. Every GPT picture uses the same allowance.
  const other=who==='Claude'?'GPT':who==='Codex'?'Claude':null;
  return {limited:true,back,other,said:name+' hết hạn mức'+kind+(!when?'.':back?', đã có lại từ '+time+'.':', '+time+' mới có lại.')};
 }
 const text=detail||said;
 return {limited:false,back:false,other:null,said:(said!==raw?'Bước này bị lỗi: ':'')+(text.length>280?text.slice(0,280).trimEnd()+'…':text)};
}
// A used-up allowance belongs to the account of that run, which may no longer be the one in use.
export function stopNote({error,updated,gpt},now=Date.now()){
 const why=stopReason(error,updated,now),account=gpt?.accounts.find(a=>a.id===gpt.active);
 if(/refresh token was|sign in again|Not logged in/i.test(why.said)&&/\b(Codex|GPT image) failed/.test(error))
  return 'OpenAI đã đăng xuất tài khoản GPT của lần chạy này. '+(account&&account.id!=='main'?'Bấm “Thêm tài khoản”, nhập đúng tên “'+account.name+'” rồi đăng nhập lại. Xong thì bấm Chạy tiếp.':'Đăng nhập lại trong Codex trên máy này, hoặc chọn tài khoản khác, rồi bấm Chạy tiếp.');
 if(!why.limited)return why.said;
 const at=new Date(updated),today=at.toDateString()===new Date(now).toDateString();
 const time=at.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+(today?'':' ngày '+at.getDate()+'/'+(at.getMonth()+1));
 const own=why.other!=='GPT'&&gpt?.accounts.length>1?account?.name:null;
 return 'Lần chạy lúc '+time+' dừng lại: '+why.said+(own&&!why.back?' Giờ Studio dùng tài khoản GPT “'+own+'”. Nếu bạn đã đổi tài khoản sau lúc đó, bấm Chạy tiếp để chạy ngay.':'');
}
// The same rule as the server: a review or an export has its own next step.
const resumable=d=>!d.active&&!d.queued&&!d.approved&&!d.review&&!d.final&&!['SCRIPT_READY','REVIEW_READY','COMPLETED'].includes(d.stage);
function stageIndex(d){
 if(d.error||d.stage==='BLOCKED'){
  const prior=d.stages?.findLast(x=>x.stage!=='BLOCKED');
  return steps.findIndex(s=>s[2].includes(prior?.stage));
 }
 if(d.stage==='RESEARCH'&&d.writing)return 2;
 return steps.findIndex(s=>s[2].includes(d.stage));
}

// The five steps shown for an episode in the list. A stopped one stands where its last run
// ended; without that record only a finished script is known.
export const listSteps=['Nghiên cứu','Kịch bản','Duyệt','Dựng video','Đăng'];
const listStages=[['CREATED','PREFLIGHT','RESEARCH'],['WRITING','SCRIPT_REPAIR'],['SCRIPT_READY'],['ASSETS_AND_VOICE','VOICE_REPAIR','ALIGNMENT','ALIGNMENT_REPAIR','DIRECTOR_QA','REVIEW_RENDER','RENDER_REPAIR','REVISING'],['REVIEW_READY','PRODUCING','COMPLETED']];
export function listStep(e,key){
 if(key==='posted')return {at:listSteps.length,sure:true,flag:'done'};
 const stage=e.status.stage==='BLOCKED'?e.lastStage:e.status.stage,found=listStages.findIndex(x=>x.includes(stage));
 return {at:found>=0?found:e.title?3:0,sure:found>=0,flag:key==='stopped'?'stop':['running','queued'].includes(key)?'run':'wait'};
}

// A title is often reworded for YouTube. Accept that only when nearly all its
// words agree and the video appeared after this episode was exported.
const plainTitle=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const small=new Set('a an the and or of to in on at for is are was vs why how who what when did does do can could s'.split(' '));
const titleWords=x=>new Set(plainTitle(x).split(' ').filter(w=>w&&!small.has(w)));
export function postedVideo(episode,videos=[]){
 if(!episode.title)return null;
 const exact=videos.find(v=>plainTitle(v.title)===plainTitle(episode.title));
 if(exact)return exact;
 const own=titleWords(episode.title),exported=Date.parse(episode.status?.updatedAt);
 const near=videos.filter(v=>Date.parse(v.publishedAt)>=exported).map(v=>{
  const title=titleWords(v.title),same=[...title].filter(w=>own.has(w)).length;
  return {v,same,share:same/Math.min(title.size,own.size)};
 }).filter(x=>x.same>=4&&x.share>=.8).sort((a,b)=>b.share-a.share||b.same-a.same);
 return near[0]?.v??null;
}

// The Studio's own confirm box. The safe answer holds the focus; Escape or a
// click outside means no. run() works while the box is open, so a refusal is
// read where the question was asked.
const signs={pause:'M8 5v14 M16 5v14',bin:'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5',pen:'M4 20l1-4L16 5l3 3L8 19z M13.5 7.5l3 3'};
export function askDialog({title,name='',image='',tag=null,rows=[],warning='',yes,no='Giữ lại',busy='Đang xử lý…',icon='bin',field=null,run}){
 const dialog=document.createElement('dialog');
 dialog.className='ask'+(icon==='bin'?'':' calm');
 dialog.setAttribute('aria-labelledby','ask-title');
 dialog.innerHTML=`<div class="ask-box"><div class="ask-head"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${signs[icon]}"/></svg></span><h2 id="ask-title">${h(title)}</h2></div>
  ${name?`<div class="ask-item">${image?`<div class="thumb"><img alt="" src="${h(image)}"></div>`:''}<div><h3>${h(name)}</h3>${tag?`<span class="tag ${h(tag.key)}">${h(tag.label)}</span>`:''}</div></div>`:''}
  <dl>${rows.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>
  ${field?`<label class="ask-field">${h(field.label)}<input type="text" maxlength="40" placeholder="${h(field.placeholder)}"></label>`:''}${warning?`<p class="ask-warning">${h(warning)}</p>`:''}<p class="ask-error" role="alert" hidden></p>
  <div class="ask-actions"><button type="button" class="ask-no" autofocus>${h(no)}</button><button type="button" class="ask-yes">${h(yes)}</button></div></div>`;
 document.body.append(dialog);
 const q=x=>dialog.querySelector(x),accept=q('.ask-yes'),keep=q('.ask-no'),error=q('.ask-error');
 let working=false,outside=false;
 const close=()=>{if(!working)dialog.close()};
 const wait=on=>{working=on;accept.disabled=keep.disabled=on;accept.textContent=on?busy:yes};
 keep.onclick=close;
 dialog.oncancel=e=>{if(working)e.preventDefault()};
 dialog.onpointerdown=e=>{outside=e.target===dialog};
 dialog.onclick=e=>{if(outside&&e.target===dialog)close()};
 dialog.onclose=()=>dialog.remove();
 accept.onclick=async()=>{
  error.hidden=true;wait(true);
  try{await run(q('.ask-field input')?.value);wait(false);dialog.close()}
  catch(e){wait(false);error.textContent=e.message;error.hidden=false;keep.focus()}
 };
 dialog.showModal();
}

// Which existing episodes an idea repeats. Advice only; the user decides.
const madeState={draft:'Bản nháp',done:'Đã làm xong',gone:'Đã làm, không còn trên máy',online:'Đã đăng trên kênh'};
export function overlapNote(list){
 if(!list?.length)return '';
 return `<div class="overlap" role="note"><b>${list.some(x=>x.level==='same')?'Trùng với video đã làm':'Đã kể một phần trong video cũ'}</b>${list.map(x=>`<p>${h(x.title)} <small>${madeState[x.state]??''}</small></p>`).join('')}<small>Nên đổi góc kể hoặc chọn chủ đề khác. Bạn vẫn dựng được nếu muốn.</small></div>`;
}

export function openBoard({episodes,id,load,media,jump,demo=false,topic=null,start=null,overlap=null,models=null,modelsLocked=false,saveModel=null,resume=null,unqueue=null,stop=null,estimate=null,backup,limits,gpt=null,accounts=null,accountPane=null}){
 const dialog=document.createElement('dialog');
 dialog.className='rb';
 dialog.setAttribute('aria-label','Phòng sản xuất V3');
 document.body.append(dialog);
 dialog.innerHTML=`<div class="rb-top"><b><i>▶</i> Phòng sản xuất</b>
 <select aria-label="Chọn tập">${episodes.map(e=>`<option value="${h(e.id)}">${h(e.title||e.request.keyword)}</option>`).join('')}</select>
 <span class="rb-badge">${demo?'Bản mẫu · dữ liệu giả lập':'Factory V3'}</span>
 <button data-do="close" aria-label="Đóng bảng">Đóng ×</button></div>
 <div class="rb-error" role="alert" hidden></div>
 <div class="rb-work"><div class="rb-left">
 <section class="rb-flow"><div class="rb-heading"></div><div class="rb-graph"></div></section>
 <section class="rb-scenes"><div class="rb-line"><h3>Phân cảnh</h3><span class="rb-total"></span>
 <select aria-label="Lọc cảnh"><option value="">Tất cả</option><option value="preview">Chờ xem</option><option value="seen">Đã xem</option><option value="fix">Cần sửa</option><option value="waiting">Chưa có video</option></select></div>
 <div class="rb-tiles"></div></section></div>
 <section class="rb-right"><div class="rb-tabs">${['Chi tiết','Kịch bản','Nhật ký',...(accountPane?['Tài khoản']:[])].map((s,i)=>`<button data-tab-rb="${i}">${s}</button>`).join('')}<button data-do="wide" aria-label="Đổi kích thước bảng">⤢</button></div>
 <div class="rb-inspect"></div><div class="rb-actions"></div></section></div>`;
 const q=sel=>dialog.querySelector(sel),error=q('.rb-error'),pick=q('.rb-top select'),filter=q('.rb-scenes select');
 const warn=m=>{error.hidden=!m;error.textContent=m};
 let data,sceneId='',step=null,tab=0,notes={},storageKey='',timer,revision=0,last='',temporary=false,follow=true,savedStep=null,resuming='',signInTimer,guessing=0,stepNotes=[];
 function prepare(){
  dialog.classList.add('preparing');
  const vi=topic.vi??{};
  pick.replaceChildren(new Option(vi.title||topic.title||'Tập mới từ Đề tài','new'));
  pick.disabled=true;
  q('.rb-heading').innerHTML='<div class="rb-line"><h3>Quy trình sản xuất</h3><span class="rb-state hold">Chưa bắt đầu</span></div><div class="rb-caption">Studio viết kịch bản rồi dừng để bạn duyệt bản tiếng Việt. Sau đó mới vẽ hình, đọc giọng và dựng video 1080p.</div>';
  q('.rb-graph').innerHTML='<div class="rb-new-usage"></div>'+steps.map(([name,desc],i)=>`<div class="rb-node idle"><button class="rb-open" disabled><span>${icon(i)} <b>${name}</b><small>${no(i)}</small></span><em>${desc}</em><strong>Chưa tới</strong></button>${modelRow(i,models,modelsLocked,savedStep)}</div>`).join('')+modelHint(modelsLocked,{backup,limits,gpt});watchSignIn();guess();
  if(q('.rb-launch'))return;
  const refs=(topic.articles||[]).filter(a=>/^https:\/\//i.test(a.url));
  const text=topic.title.slice(0,300);
  q('.rb-inspect').innerHTML=`<b class="rb-number">ĐỀ TÀI · TẬP MỚI</b><h2>${h(vi.title||text||'Chọn chủ đề')}</h2>${vi.title?`<small class="original">${h(text)}</small>`:''}
   <form class="rb-launch">
   ${text?'':'<label>Chủ đề<input type="text" name="keyword" required maxlength="300" placeholder="Nhập từ khóa"></label>'}
   ${topic.angle||topic.hook||topic.character?`<div class="rb-summary">${[['Tin nói gì',vi.story],['Câu hỏi và giả thuyết',topic.angle],['Câu mở đầu',topic.hook,vi.question],['Hình ảnh',topic.character]].filter(([,x])=>x).map(([label,x,meaning])=>`<h4>${label}</h4><p>${h(x)}${meaning?`<span class="vi">${h(meaning)}</span>`:''}</p>`).join('')}</div>`:''}
   <div class="rb-overlap">${overlapNote(topic.overlap)}</div>
   ${refs.length?`<details><summary>${refs.length} nguồn tham khảo</summary>${refs.map(a=>`<p><a target="_blank" rel="noopener noreferrer" href="${h(a.url)}">${h(a.publisher||a.title||a.url)}</a></p>`).join('')}</details>`:''}
   ${topic.topicId?'<small>'+(topic.leadCount?'Factory nhận tối đa 500 ký tự cho mỗi phần góc kể và hook, cùng '+topic.leadCount+' đường dẫn thuộc danh mục báo chí để kiểm chứng.':'Factory sẽ nghiên cứu lại từ tiêu đề. Các ghi chú và nguồn ngoài danh mục chỉ dùng để bạn tham khảo tại đây.')+'</small>':''}
   ${topic.domain?`<label class="check"><input type="checkbox" name="preferredPublisher" checked value="${h(topic.domain)}"> Ưu tiên kiểm tra ${h(topic.domain)}</label>`:''}
   <div class="rb-line"><label>Thời lượng<select name="minutes">${[.75,5,8,12,15,20].map(n=>`<option value="${n}" ${n===5?'selected':''}>${n===.75?'45 giây':n+' phút'}</option>`).join('')}</select></label>
   <label>Mức hài hước<select name="humor"><option value="balanced">Cân bằng</option><option value="light" ${topic.serious?'selected':''}>Nhẹ</option><option value="high">Cao</option></select></label></div>
   <small>Ryan · Tiếng Anh · 16:9 · Duyệt bằng tiếng Việt</small>
   <button class="rb-gold" type="submit">Bắt đầu viết kịch bản →</button>
   <small>Factory tìm nguồn, viết kịch bản rồi dừng để bạn đọc và duyệt. Bước này dùng hạn mức AI của bạn.</small></form>`;
  const form=q('.rb-launch'),button=form.querySelector('button');
  const compare=async title=>{
   const list=title&&overlap?await overlap(title).catch(()=>[]):[]; // An older dashboard has no comparison.
   if(form.isConnected&&(text||form.elements.keyword.value.trim()===title))form.querySelector('.rb-overlap').innerHTML=overlapNote(list);
  };
  if(!text)form.elements.keyword.onchange=()=>compare(form.elements.keyword.value.trim());
  else if(!topic.overlap)compare(text);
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
   }catch(err){button.disabled=false;button.textContent='Bắt đầu viết kịch bản →';warn(err.message)}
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
  // The two stops at which the user decides: the script and the finished video.
  const words=!d.error&&d.stage==='SCRIPT_READY',hold=words||current===7;
  const at=d.scenes.find(s=>s.media==='rendering');
  const running=d.active&&!d.error&&!done&&!hold;
  const percent=running&&d.progress?d.progress.percent:null;
  const seen=d.scenes.filter(x=>mark(x)==='seen').length;
  const total=d.scenes.length;
  const elapsed=d.started&&(d.active||d.finished)?Math.max(0,((d.active?Date.now():Date.parse(d.finished))-Date.parse(d.started))/1000):null;
  const blocked=d.stage==='BLOCKED',why=blocked?stopReason(d.error,d.updated):null;
  const stopped=blocked&&(current<0?'':'Dừng ở bước '+(current+1)+'/'+steps.length+' · '+steps[current][0]+'. ')+(!resume||!resumable(d)?'':
   d.modelsLocked?'Bấm Chạy tiếp. Nếu máy đang bận, tập này tự xếp hàng và chạy khi tới lượt.':
   why.limited&&!why.back?'Đợi có lại rồi bấm Chạy tiếp'+(why.other&&current>0?', hoặc đổi bước này sang model '+why.other+' để chạy ngay.':'.'):
   'Bấm Chạy tiếp để làm tiếp từ đây, phần đã xong được giữ nguyên.');
  const state=d.queued?'Đang chờ tới lượt':d.error?'Bị chặn':done?'Đã xuất':hold?'Chờ duyệt':d.active?'Đang chạy'+(percent!=null?' · '+percent+'%':''):'Đã dừng';
  q('.rb-heading').innerHTML=`<div class="rb-line"><h3>Tiến độ sản xuất</h3><span class="rb-state ${d.error?'fail':d.active?'run':done?'done':'hold'}">${state}</span>
  <small>${elapsed!=null?'Thời gian chạy '+clock(elapsed)+' · ':''}${h(d.updated?.slice(0,10))}</small></div>
  <div class="rb-caption">${h(d.queued?(d.queued.waiting||'Tự chạy khi việc đang chạy xong. Phần đã làm được giữ nguyên.'):stopped||d.error||[steps[current]?.[0]||d.stage,at?'Lệnh dựng gần nhất · '+at.id:current===7?'Kiểm tra các cảnh trước khi xuất bản chính thức':words?'Đọc bản tiếng Việt rồi duyệt. Chưa vẽ hình hay đọc giọng.':d.message].join(' · '))}</div>`;
  if(running){
   const step='Bước '+(current+1)+'/'+steps.length;
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress">${percent!=null?`<progress aria-label="Tiến độ của bước đang chạy" max="100" value="${percent}"></progress><b>${percent}%</b>`:''}<small>${h((current<0?'':step+' · ')+(d.progress?.label||'Đang xử lý · bước này không đếm được %'))}</small></div>`);
  }else if(total&&(current===7||done)){
   const count=done?total:seen;
   const label=done?'Đã xuất':'Đã xem';
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress"><progress aria-label="${label}" max="${total}" value="${count}"></progress><small>${label} ${count}/${total} cảnh</small></div>`);
  }
  q('.rb-heading').insertAdjacentHTML('beforeend',done?'':usageRow(d.usage,{models:d.models,active:d.active,backup:d.backup,limits:d.limits,gpt:d.gpt,link:!!accountPane}));
  stepNotes=[];
  q('.rb-graph').innerHTML=steps.map(([name,desc],i)=>{
   const flag=done||i<current?'done':i===current?d.error?'fail':hold?'hold':d.active?'run':'stop':'idle';
   const stamp=d.stages?.findLast(x=>steps[i][2].includes(x.stage));
   const since=stamp?new Date(stamp.at).toLocaleTimeString('vi-VN'):null;
   const meta=[null,d.sources.length?d.sources.length+' nguồn':null,d.scenes.length?d.scenes.length+' cảnh':null,null,null,d.qa?.shotCount?d.qa.shotCount+' góc máy':null,
    d.preview?'Có bản xem trước':null,d.approved?'Đã duyệt':null,d.final?'Có bản xuất':null][i];
   // What the pane beside the graph says about this step.
   const m=d.models?.[stepModel[i]],pick=m?.options.find(x=>x.value===m.value);
   stepNotes[i]=[['Trạng thái',(current<0&&!done?'Chưa xác định':flags[flag])+(flag==='run'&&percent!=null?' · '+percent+'%':'')],flag==='run'&&['Đang làm',d.progress?.label||'Đang xử lý'],flag==='fail'&&['Lý do dừng',why?.said??d.error],since&&[flag==='done'?'Bắt đầu lần gần nhất':'Bắt đầu lúc',since],
    ['Thực hiện bằng',m?(pick?.label??m.value)+(m.effort?' · '+effortName(pick,m.effort):'')+(flag==='run'&&i!==3&&/^codex/.test(m.value)&&d.backup&&d.limits?.some(x=>x.ai==='codex')&&!d.limits.some(x=>x.ai==='claude')?' (hết hạn mức, Claude đang làm thay)':''):stepTool[i]||'AI đang chọn'],flag==='run'&&steps[i+1]&&['Tiếp theo',steps[i+1][0]]].filter(Boolean);
   return `<div class="rb-node ${flag} ${step===i?'selected':''}"><button class="rb-open" data-step="${i}" aria-pressed="${step===i}">
    <span>${icon(i)} <b>${name}</b><small>${no(i)}</small></span><em>${meta||desc}</em><strong>${current<0&&!done?'Chưa xác định':flags[flag]}${flag==='run'&&percent!=null?' · '+percent+'%':''}${since?' · '+h(since):''}</strong></button>${modelRow(i,d.models,d.modelsLocked,savedStep)}</div>`;
  }).join('')+modelHint(d.modelsLocked,d);watchSignIn();
 }
 // For a new episode the forecast follows the chosen length, models and account.
 async function guess(){
  const box=q('.rb-new-usage');if(!box||!estimate)return;
  const seq=++guessing;
  try{const u=await estimate(q('.rb-launch [name=minutes]')?.value||5);if(seq===guessing&&box.isConnected)box.innerHTML=usageRow(u,{models,fresh:true,backup,limits,gpt})}catch{if(seq===guessing)box.innerHTML=''}
 }
 // Shows the accounts again without touching the rest of the board.
 function showAccounts(next){
  const {locked,...now}=next;
  // The episode that waited goes on with the new account; its old stop is no news.
  if(data?.queued&&now.active!==data.gpt?.active)resuming=data.updated;
  gpt=now;if(data){data.gpt=now;data.modelsLocked=locked}else modelsLocked=locked;
  const row=q('.rb-accounts');if(row)row.outerHTML=accountRow(now,locked);if(!data)guess();
  watchSignIn();
 }
 // The sign-in happens in another window, so the board asks how it went.
 function watchSignIn(){
  clearTimeout(signInTimer);
  if((data?.gpt??gpt)?.signIn?.status!=='waiting'||!accounts)return;
  signInTimer=setTimeout(async()=>{
   if(!dialog.open)return;
   try{const next=await accounts();if(!dialog.open)return;showAccounts(next);if(next.signIn?.status!=='waiting'&&data)update()}catch{watchSignIn()}
  },2000);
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
  const go=!!resume&&resumable(data);
  q('.rb-actions').innerHTML=(n&&canEdit?`<button data-do="revise">Soạn yêu cầu sửa (${n})</button>`:'')+
   `<button data-do="review" class="${go?'':'rb-gold'}">${data.final?'Mở gói đăng':data.review?'Xem toàn tập & duyệt':data.stage==='SCRIPT_READY'?'Đọc và duyệt kịch bản':'Mở chi tiết'}${go?'':' →'}</button>`+
   (go?'<button data-do="resume" class="rb-gold">Chạy tiếp →</button>':'')+(data.active&&data.canStop&&stop?'<button data-do="stop">Dừng</button>':'')+(data.queued&&unqueue?'<button data-do="unqueue">Bỏ khỏi hàng chờ</button>':'');
 }
 function lines(s){
  return s.groups.map(g=>`<div class="rb-script"><b>${h(g.id)} · Ryan</b><p>${h(g.vi)}</p><p lang="en">${h(g.en)}</p></div>`).join('');
 }
 function inspector(){
  const d=data,box=q('.rb-inspect'),i=d.scenes.findIndex(s=>s.id===sceneId),s=d.scenes[i];
  dialog.querySelectorAll('[data-tab-rb]').forEach((b,j)=>b.setAttribute('aria-pressed',String(tab===j)));
  const video=d.final||d.preview;
  if(tab===3){
   // This tab keeps itself up to date: the episode's own redraws leave it alone.
   if(box.querySelector('.rb-ai'))return;
   box.innerHTML='<div class="rb-ai"><p class="ask-error" role="alert" hidden></p><div></div></div>';
   const [alert,pane]=box.firstChild.children,say=m=>{alert.hidden=!m;alert.textContent=m};
   accountPane(pane,say,()=>{if(dialog.open)update()}).catch(e=>say(e.message));
   box.scrollTop=0;return;
  }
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
    <div class="rb-line"><small>${h(s.id)} · ${demo?'Hình mẫu':video?'1080p':'Kế hoạch'}</small><b class="rb-state ${mark(s)}">${statusText[mark(s)]}</b></div>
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
    'Xem toàn bộ bản nháp và xác nhận ở trang Sản xuất.',d.final?'Đã có video 1080p.':'Có ngay sau khi bạn duyệt: chính video đã duyệt được dùng để đăng.'];
   box.innerHTML=`<b class="rb-number">BƯỚC ${no(step)}</b><h2>${steps[step][0]}</h2><p>${steps[step][1]}</p>${stepNotes[step]?'<dl class="rb-now">'+stepNotes[step].map(([k,v])=>`<div><dt>${k}</dt><dd>${h(v)}</dd></div>`).join('')+'</dl>':''}<p>${h(info[step])}</p>`+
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
   // Until the restarted job reports, the old stop is all there is to load.
   if(resuming&&d.updated===resuming&&d.modelsLocked&&!d.queued){timer=setTimeout(update,1600);return}
   resuming='';
   if(d.queued)d.error=null; // The old stop is no longer what the episode waits for.
   if(!temporary)warn(d.queued?'':d.stage==='BLOCKED'?stopNote(d):d.error||'');
   const key='studio:scene-notes:'+d.id+':'+(d.review||d.draftHash||'pending');
   if(data?.id!==d.id||key!==storageKey){
    storageKey=key;
    try{notes=memory.get(key)||(!demo&&JSON.parse(localStorage.getItem(key)))||{}}catch{notes={}}
    if(demo&&!memory.has(key))notes=structuredClone(d.notes||{});
    if(!d.scenes.some(x=>x.id===sceneId))sceneId=(d.scenes.find(s=>s.issues.length)||d.scenes.find(s=>s.media==='rendering')||d.scenes.find(s=>s.media==='preview'&&!notes[s.id]?.flag)||d.scenes[0])?.id||'';
    step=sceneId?null:Math.max(0,stageIndex(d));last='';
   }
   if(follow&&!sceneId)step=Math.max(0,stageIndex(d));
   if(d.stage==='SCRIPT_READY'&&data?.stage!==d.stage&&tab!==3)tab=1; // Open on the script when it is the thing to read.
   const signature=JSON.stringify([d.stage,d.updated,d.active,d.writing,d.review,d.final,d.log,d.error,d.finished,d.progress,d.models,d.modelsLocked,d.queued,d.backup,d.limits,d.gpt,d.usage,d.scenes.map(s=>[s.id,s.media])]);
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
  if(a==='account-add'){
   askDialog({title:'Thêm tài khoản GPT',yes:'Mở trang đăng nhập',no:'Thôi',busy:'Đang mở…',icon:'pen',
    field:{label:'Tên để nhận ra tài khoản này',placeholder:'Ví dụ: GPT thứ hai'},
    rows:[['Đăng nhập','Trình duyệt mở trang của OpenAI. Bạn đăng nhập ở đó, Studio không thấy và không lưu mật khẩu.'],['Lưu ý','Nếu trang hiện sẵn tài khoản cũ, hãy đăng xuất trước, hoặc bấm “Chép đường dẫn” rồi dán vào cửa sổ ẩn danh.'],['Sau đó','Studio dùng luôn tài khoản mới nếu không có việc nào đang chạy. Tập đang chờ hạn mức sẽ chạy tiếp ngay.']],
    warning:'Chỉ thêm tài khoản của bạn hoặc tài khoản bạn được phép dùng.',
    run:async name=>showAccounts(await accounts({add:name}))});
   return;
  }
  if(a==='account-cancel'){b.disabled=true;accounts({cancel:true}).then(showAccounts,err=>{b.disabled=false;warn(err.message)});return}
  if(a==='account-copy'){navigator.clipboard.writeText((data?.gpt??gpt).signIn.url).then(()=>{b.textContent='✓ Đã chép'},()=>warn('Không chép được. Hãy bấm chuột phải vào “Mở lại trang” rồi chép liên kết.'));return}
  if(!data)return;
  if(a==='resume'){
   b.disabled=true;b.textContent='Đang chạy tiếp…';
   const id=data.id,stopped=data.updated;
   resume(id).then(()=>{if(dialog.open&&data?.id===id){resuming=stopped;follow=true;warn('');update()}},err=>{if(dialog.open){warn(err.message);actions()}});
   return;
  }
  if(a==='stop'){
   const id=data.id;
   askDialog({title:'Dừng tập này?',name:data.title,yes:'Dừng',no:'Để chạy tiếp',busy:'Đang dừng…',icon:'pause',
    rows:[['Giữ lại','Những phần đã xong. Phần đang làm dở sẽ làm lại khi chạy tiếp.'],['Sau đó','Bạn đổi model, mức hoặc tài khoản GPT, rồi bấm Chạy tiếp.'],['Hàng chờ','Nếu có tập đang chờ, tập đó sẽ chạy ngay sau khi dừng.']],
    run:async()=>{await stop(id);if(dialog.open&&data?.id===id)update()}});
   return;
  }
  if(a==='unqueue'){b.disabled=true;unqueue(data.queued.job).then(update,err=>{warn(err.message);actions()});return}
  const s=data.scenes.find(x=>x.id===sceneId);
  if(b.dataset.step!=null){follow=false;step=Number(b.dataset.step);sceneId='';tab=step===2?1:0;draw()}
  if((b.dataset.step!=null||['revise','review','accounts'].includes(a))&&matchMedia('(max-width: 920px)').matches)q('.rb-right').scrollIntoView();
  if(b.dataset.scene!=null)select(Number(b.dataset.scene));
  if(b.dataset.tabRb!=null||a==='accounts'){tab=a==='accounts'?3:Number(b.dataset.tabRb);inspector()}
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
  if(e.target.matches('.rb-launch [name=minutes]')){guess();return}
  if(e.target.matches('[data-account]')){
   const box=e.target,before=(data?.gpt??gpt).active;box.disabled=true;
   try{showAccounts(await accounts({use:box.value}));warn('');if(data)update()}catch(err){box.value=before;box.disabled=false;warn(err.message)}
   return;
  }
  if(e.target.matches('[data-backup]')){
   const box=e.target,on=box.checked;box.disabled=true;
   try{await saveModel({backup:on});backup=on;if(data)data.backup=on;warn('')}catch(err){box.checked=!on;warn(err.message)}
   box.disabled=false;return;
  }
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
 dialog.onclose=()=>{clearTimeout(timer);clearTimeout(signInTimer);revision++;dialog.remove()};
 pick.value=id;
 if(topic)prepare();
 dialog.showModal();
 if(!topic)update();
}
