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
 ['Hình và giọng','Vẽ hình, đọc giọng Ryan',['ASSETS_AND_VOICE','VOICE_REPAIR']],
 ['Khớp lời','Đo thời điểm phát âm',['ALIGNMENT']],
 ['Đạo diễn','Dàn dựng và soát từng cảnh',['DIRECTOR_QA','ALIGNMENT_REPAIR']],
 ['Dựng 1080p','Dựng và soát bản nháp',['REVIEW_RENDER','RENDER_REPAIR']],
 ['Duyệt video','Bạn xem và duyệt cả tập',['REVIEW_READY']],
 ['Gói đăng','Đóng gói video đã duyệt',['PRODUCING','COMPLETED']]
];
// Which AI choice belongs to a step, or the fixed tool that does the work.
const stepModel=[null,'research','script','artwork',null,'director'];
const stepTool=['Không dùng AI',,,,'Whisper · trên máy',,'Remotion · trên máy','Bạn xem và duyệt','Dùng video đã duyệt'];
// Who works on an episode: four AI roles, then this Mac.
const roles=[['research',1,'Nghiên cứu'],['script',2,'Kịch bản'],['artwork',3,'Hình ảnh'],['director',5,'Đạo diễn']];
const roleAt=[null,'research','script','artwork','mac','director','mac',null,'mac'];
const roleSigns={research:icons[1],script:icons[2],artwork:'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M9 9h.01',director:'M4 9h16v11H4z M4 9l1-4 15 2 M9.5 5.5L8 9 M15 6.5L13.5 9',mac:'M4 5h16v11H4z M9 20h6 M12 16v4'};
export const roleOf=stage=>roleAt[steps.findIndex(s=>s[2].includes(stage))]??null;
export const roleSign=key=>`<i class="role ${key}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${roleSigns[key]}"/></svg></i>`;
// The same rows on the front page and beside an episode. `says` gives each its present work.
export const roleList=(says,below=()=>'')=>[...roles,['mac',null,'Máy của bạn']].map(([key,i,name])=>{const {text,on=false}=says(key);return `<div class="agent ${on?'on':''}">${roleSign(key)}<div><b>${name}</b><small>${h(text)}</small>${i==null?'':below(i,key)}</div></div>`}).join('');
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
// What happens when an allowance is used up: the episode pauses and the user decides.
function limitRow({limits=[]}){
 const said=limits.map(x=>aiNames[x.ai]+' hết hạn mức'+(x.back?', có lại lúc '+new Date(x.back).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'numeric'}):'')).join('. ');
 const now=!said?'':said+'. Đổi '+(limits.some(x=>x.ai==='codex')?'tài khoản GPT hoặc ':'')+'model, rồi bấm Chạy tiếp ở tập đang dừng.';
 return '<p class="rb-hint">Hết hạn mức thì tập tạm dừng và Studio báo cho bạn. Bạn đổi tài khoản hoặc model rồi bấm Chạy tiếp.</p>'+(now?'<p class="rb-hint" role="status">'+h(now)+'</p>':'');
}
// What is left of the ChatGPT allowance, and whether it lasts for this episode.
const share=x=>x<1?'dưới 1%':'~'+Math.round(x)+'%',backTime=ms=>ms?new Date(ms).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',...(new Date(ms).toDateString()===new Date().toDateString()?{}:{day:'numeric',month:'numeric'})}):'';
const stepName={research:'Nghiên cứu',script:'Kịch bản',artwork:'Hình ảnh',director:'Đạo diễn'};
const modelName=(models,x)=>{const m=models?.[x.step]?.options.find(o=>o.value.split(':')[1]===x.model);return (m?.label??x.model)+' mức '+effortName({value:'codex'},x.effort)};
const meter=(name,w)=>{const left=Math.max(0,Math.round(100-w.used));return `<div class="rb-meter ${left<=5?'low':left<=20?'near':''}"><span>${name}: còn <b>${left}%</b>${w.back?' · làm mới lúc '+h(backTime(w.back)):''}</span><progress max="100" value="${left}" aria-label="${name} còn lại"></progress></div>`};
export const meters=l=>l?'<div class="rb-meters">'+meter('Hạn mức 5 giờ',l.five)+meter('Hạn mức tuần',l.week)+'</div>':'<p>Chưa đọc được hạn mức GPT.</p>';
export function usageRow(u,{models,active=false,fresh=false,backup=false,limits=[],gpt=null,link=false}={}){
 if(!u)return '';
 const l=u.limits;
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
  v.level==='short'?'Không đủ hạn mức 5 giờ: '+(v.stop?'dự kiến hết ở bước '+stepName[v.stop]:'')+'. Khi đó tập tạm dừng'+(windows>1?', khoảng '+windows+' lần':'')+' và Studio báo cho bạn. Để tránh, '+tips+'.':
  v.level==='tight'?'Hạn mức 5 giờ vừa sát, có thể hết giữa chừng.':low&&active?'Hạn mức sắp hết. Muốn chắc chắn, '+tips+'.':'';
 return `<div class="rb-usage" role="group" aria-label="Hạn mức GPT">${mine||link?`<div class="rb-line"><b>Hạn mức GPT${mine?' · '+h(mine.id==='main'?'Tài khoản chính trên máy':mine.name):''}</b>${link?'<button type="button" data-do="accounts">Xem các tài khoản</button>':''}</div>`:''}${meters(l)}<p>${spent}${rest}</p>${alert?`<p class="rb-alert" role="alert">${alert}</p>`:''}</div>`;
}
// The user's own ChatGPT accounts. Only a click changes the one in use.
function accountRow(gpt,locked){
 if(!gpt)return '';
 const s=gpt.signIn,waiting=s?.status==='waiting';
 const note=waiting?'<p role="status">Đang chờ bạn đăng nhập “'+h(s.name)+'” trên trang của OpenAI. '+(s.url?'<a target="_blank" rel="noopener noreferrer" href="'+h(s.url)+'">Mở lại trang</a> <button type="button" data-do="account-copy">Chép đường dẫn</button> ':'')+'<button type="button" data-do="account-cancel">Hủy</button></p>'
  :s?.status==='failed'?'<p role="alert">Chưa thêm được “'+h(s.name)+'”: '+h(s.error)+'</p>':s?.status==='done'?'<p role="status">✓ Đã thêm “'+h(s.name)+'”</p>':'';
 return `<div class="rb-hint rb-accounts"><label>Tài khoản GPT <select data-account aria-label="Tài khoản GPT đang dùng" ${locked?'disabled title="Đang có tác vụ chạy. Đợi xong rồi đổi tài khoản."':''}>${gpt.accounts.map(a=>`<option value="${h(a.id)}" ${a.id===gpt.active?'selected':''}>${h(a.name)}</option>`).join('')}</select></label>${waiting?'':'<button type="button" data-do="account-add">Thêm tài khoản</button>'}${note}</div>`;
}
const modelHint=(locked,more={})=>'<p class="rb-hint">'+(locked&&!more.canStop?'Đang có tác vụ chạy. Đợi xong rồi đổi model.':locked?'Đang có tác vụ chạy. Muốn đổi model, mức hoặc tài khoản ngay, hãy bấm Dừng ở tập đang chạy, đổi xong thì bấm Chạy tiếp.':'Model và mức suy luận chọn ở đây dùng cho mọi tập mới và các bước chưa chạy. Phần đã làm xong được giữ nguyên.')+'</p>'+accountRow(more.gpt,locked)+limitRow(more);
const statusText={waiting:'Chưa có video',rendering:'Đang xử lý',cache:'Dùng lại',built:'Đã dựng',preview:'Chờ xem',final:'Đã xuất',seen:'Đã xem',fix:'Cần sửa'};
const flags={done:'Đã xong',idle:'Chưa tới',run:'Đang chạy',hold:'Chờ duyệt',fail:'Dừng ở đây',stop:'Đã dừng'};
// A failed step reports a Node stack trace. Say what stopped it in one sentence;
// the full text stays in the log. Claude and Codex name the time at which a
// used-up allowance returns on the clock of this Mac.
export function stopReason(message,failedAt,now=Date.now()){
 const raw=String(message??'').replace(/\s+/g,' ').trim();
 const said=(/(?:^|\s)\w*Error(?: \[\w+\])?: (.+)$/.exec(raw)?.[1]??raw).split(/ at (?:async )?(?:new )?[\w.$<>[\] ]*\(?(?:file|node):| Node\.js v\d/)[0].trim();
 const [,who,detail]=/^(Claude|Codex|GPT image) failed or [^.]*(?:allowance|quota)[^.]*\.(?: No paid fallback\.)? ?(.*)$/.exec(said)??[];
 if(who&&/\blimit\b|out of credits/i.test(detail)){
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
// The same rule as the server: a review or an export has its own next step. A
// finished episode whose review no longer holds is directed again.
const resumable=d=>!d.active&&!d.queued&&!d.approved&&!d.review&&!d.final&&!['SCRIPT_READY','COMPLETED'].includes(d.stage);
function stageIndex(d){
 if(d.error||d.stage==='BLOCKED'){
  const prior=d.stages?.findLast(x=>x.stage!=='BLOCKED');
  return steps.findIndex(s=>s[2].includes(prior?.stage));
 }
 if(d.stage==='RESEARCH'&&d.writing)return 2;
 return steps.findIndex(s=>s[2].includes(d.stage));
}

// Where a scene stands. Your own marks count only once there is a video to look at.
const lanes=[['todo','Chờ làm'],['doing','Đang làm'],['made','Đã đạo diễn'],['you','Cần bạn xem'],['done','Xong']];
// While you review, the scenes stand in three columns and you move them yourself.
const piles=[['preview','Chưa xem','unset','Không còn cảnh nào chưa xem.'],['fix','Cần sửa','fix','Kéo cảnh chưa ổn vào đây.'],['seen','Đã xem','seen','Kéo cảnh đã ổn vào đây.']];
// What the board says the episode is doing, in plain words.
const doing=['Đang khởi tạo','Đang tìm và đối chiếu nguồn','Đang viết kịch bản','Đang vẽ hình và đọc giọng','Đang khớp lời đọc với hình','Đang đạo diễn từng cảnh','Đang dựng video 1080p','Đang chờ bạn duyệt video','Đang đóng gói để đăng'];
// The nine stages of the Factory under the five steps of the list.
const partsOf=[[0,1],[2],[2],[3,4,5,6],[7,8]];
const stepNames=['Nghiên cứu','Kịch bản','Duyệt kịch bản','Dựng video','Duyệt và đăng'];
const groupAt=(i,words,redo)=>i<0?-1:i<2?0:i===2?words?2:1:i<7||redo?3:4;
const sides=[[0,'Cảnh'],[1,'Kịch bản'],[4,'AI làm phim'],[3,'Tài khoản'],[2,'Nhật ký']];
const laneOf=(flag,s,drawing)=>flag==='fix'||flag==='preview'?'you':flag==='seen'||flag==='final'?'done':flag==='rendering'?'doing':flag==='cache'||flag==='built'?'made':drawing?'todo':{directing:'doing',checking:'doing',made:'made'}[s.work]??'todo';
const workText=s=>s.fix?'Đang sửa lần '+s.fix:{directing:'Đang đạo diễn',checking:'Đang soát hình',made:'Đã đạo diễn',tried:'Làm dở, sẽ làm lại'}[s.work]??'Chưa tới lượt';

// The five steps shown for an episode in the list. A stopped one stands where its last run
// ended; without that record only a finished script is known.
export const listSteps=['Nghiên cứu','Kịch bản','Duyệt','Dựng video','Đăng'];
const listStages=[['CREATED','PREFLIGHT','RESEARCH'],['WRITING','SCRIPT_REPAIR'],['SCRIPT_READY'],['ASSETS_AND_VOICE','VOICE_REPAIR','ALIGNMENT','ALIGNMENT_REPAIR','DIRECTOR_QA','REVIEW_RENDER','RENDER_REPAIR','REVISING'],['REVIEW_READY','PRODUCING','COMPLETED']];
export function listStep(e,key){
 if(key==='posted')return {at:listSteps.length,sure:true,flag:'done'};
 // A finished episode that has lost its review is drawn again.
 const stage=e.status.stage==='BLOCKED'?e.lastStage:key==='stopped'&&e.status.stage==='REVIEW_READY'?'DIRECTOR_QA':e.status.stage,found=listStages.findIndex(x=>x.includes(stage));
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

const sideIcons=['<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 14l4.5-4 4 4 3-2.5 5.5 4.5"/>','<path d="M6 3.5h9l3 3v14H6zM9 10h6M9 14h6"/>','<path d="M4 7h16M4 12h16M4 17h9"/>','<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.6-5.5 7-5.5s6.2 1.5 7 5.5"/>','<rect x="4.5" y="8" width="15" height="11" rx="2.5"/><path d="M12 8V4.5M9 13h.01M15 13h.01M9.5 16h5"/>'];
export function openBoard({episodes,id,load,media,jump,demo=false,topic=null,start=null,overlap=null,models=null,modelsLocked=false,saveModel=null,resume=null,unqueue=null,stop=null,estimate=null,backup,limits,gpt=null,accounts=null,accountPane=null,shot=null,flipTheme=null,open=''}){
 const dialog=document.createElement('dialog');
 dialog.className='rb';
 dialog.setAttribute('aria-label','Phòng sản xuất V3');
 document.body.append(dialog);
 dialog.innerHTML=`<div class="rb-top"><button data-do="close" class="rb-back" aria-label="Về danh sách tập"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
 <select aria-label="Chọn tập">${episodes.map(e=>`<option value="${h(e.id)}">${h(e.title||e.request.keyword)}</option>`).join('')}</select>
 ${flipTheme?'<button data-do="theme" class="theme-button" aria-label="Đổi nền sáng hoặc tối" title="Đổi nền sáng hoặc tối"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>':''}<div class="rb-actions"></div></div>
 <div class="rb-error" role="alert" hidden></div>
 <div class="rb-graph" role="group" aria-label="Các bước"></div>
 <div class="rb-work"><section class="rb-mid"><div class="rb-heading"></div><div class="rb-line rb-sum"><h3>Các cảnh</h3><span class="rb-total"></span><div class="rb-filter" role="group" aria-label="Lọc cảnh"></div></div><div class="rb-lanes"></div></section>
 <section class="rb-side"><div class="rb-side-head"><h3></h3><button data-do="fold" aria-label="Thu gọn bảng bên phải" title="Thu gọn">×</button></div>
 <div class="rb-inspect"></div><div class="rb-crew"><div class="rb-new-usage"></div><div class="rb-team"></div></div></section>
 <nav class="rb-tabs" aria-label="Bảng bên phải">${sides.filter(([i])=>i!==3||accountPane).map(([i,s])=>`<button data-tab-rb="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${sideIcons[i]}</svg>${s}</button>`).join('')}</nav></div>`;
 const q=sel=>dialog.querySelector(sel),error=q('.rb-error'),pick=q('.rb-top select');
 const warn=m=>{error.hidden=!m;error.textContent=m};
 let data,sceneId='',step=null,tab=open==='accounts'&&accountPane?3:0,notes={},storageKey='',timer,revision=0,last='',temporary=false,follow=true,savedStep=null,resuming='',signInTimer,guessing=0,stepNotes=[],shown='',reading=false,filter='all',dragged='';
 // The right-hand panel stays folded until something is opened in it, so the scenes have the room.
 const fold=v=>dialog.classList.toggle('folded',v),folded=()=>dialog.classList.contains('folded');
 fold(!topic&&tab!==3);
 function prepare(){
  dialog.classList.add('preparing');
  const vi=topic.vi??{};
  pick.replaceChildren(new Option(vi.title||topic.title||'Tập mới từ Đề tài','new'));
  pick.disabled=true;
  q('.rb-graph').innerHTML=stepNames.map((name,i)=>`<div class="rb-step idle"><span class="rb-open"><i>${i+1}</i><b>${name}</b></span></div>`).join('');
  team(models,modelsLocked,{backup,limits,gpt},()=>({text:'Chưa bắt đầu'}));guess();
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
   ${topic.domain?`<label class="check"><input type="checkbox" name="preferredPublisher" checked value="${h(topic.domain)}"> Tìm thêm trên ${h(topic.domain)} (nơi đăng tin này)</label>`:''}
   <div class="rb-line"><label>Thời lượng<select name="minutes">${[.75,5,8,12,15,20].map(n=>`<option value="${n}" ${n===5?'selected':''}>${n===.75?'45 giây':n+' phút'}</option>`).join('')}</select></label>
   <label>Mức hài hước<select name="humor"><option value="balanced">Cân bằng</option><option value="light" ${topic.serious?'selected':''}>Nhẹ</option><option value="high">Cao</option></select></label></div>
   <small>Ryan · Tiếng Anh · 16:9 · Duyệt bằng tiếng Việt</small>
   <button class="rb-gold" type="submit">Bắt đầu viết kịch bản</button>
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
    q('.rb-graph').replaceChildren();q('.rb-team').replaceChildren();q('.rb-new-usage').replaceChildren();
    q('.rb-inspect').textContent='Đang kết nối Factory…';
    update();
   }catch(err){button.disabled=false;button.textContent='Bắt đầu viết kịch bản';warn(err.message)}
  };
 }
 const memory=new Map();
 const mark=s=>data.active||data.final?s.media:notes[s.id]?.flag||s.media;
 const clip=s=>s.start==null?'Chưa đo':clock(s.start)+' – '+clock(s.end);
 const feedback=()=>data.scenes.filter(s=>notes[s.id]?.flag==='fix').map(s=>s.id+' ('+s.groups.map(g=>g.id).join(', ')+') — '+(notes[s.id].text.trim()||'Xem lại cảnh này.')).join('\n');
 function save(s,flag){
  notes[s.id]={text:(s.id===sceneId?q('.rb-note')?.value:null)??notes[s.id]?.text??'',flag};
  memory.set(storageKey,notes);
  if(!demo)try{localStorage.setItem(storageKey,JSON.stringify(notes))}catch{temporary=true;warn('Trình duyệt không lưu được ghi chú. Hãy sao chép trước khi đóng.')}
 }
 function team(models,locked,more,says){
  q('.rb-team').innerHTML=roleList(says,i=>modelRow(i,models,locked,savedStep))+modelHint(locked,more);watchSignIn();
 }
 function pipeline(){
  const d=data,current=stageIndex(d),done=d.stage==='COMPLETED'&&d.final;
  // The two stops at which the user decides: the script and the finished video.
  const words=!d.error&&d.stage==='SCRIPT_READY',hold=words||current===7&&!!d.review,redo=current===7&&!d.review;
  const at=d.scenes.find(s=>s.media==='rendering');
  const running=d.active&&!d.error&&!done&&!hold,note=redo&&!d.active&&!d.error?'Bản duyệt cũ không còn dùng được. Bấm Chạy tiếp để dựng lại hình, kịch bản và giọng đọc giữ nguyên.':'';
  const percent=running&&d.progress?d.progress.percent:null;
  const seen=d.scenes.filter(x=>mark(x)==='seen').length;
  const total=d.scenes.length;
  const elapsed=d.started&&(d.active||d.finished)?Math.max(0,((d.active?Date.now():Date.parse(d.finished))-Date.parse(d.started))/1000):null;
  const blocked=d.stage==='BLOCKED',why=blocked?stopReason(d.error,d.updated):null;
  const how=!blocked||!resume||!resumable(d)?'':
   why.limited&&!why.back?(d.modelsLocked?'Đang có tập khác chạy nên chưa đổi được. Đợi tập đó xong hoặc bấm Dừng ở tập đó, rồi đổi ':'Đổi ')+(why.other==='GPT'?'khâu này sang model GPT':'tài khoản GPT'+(why.other&&current>0?' hoặc đổi khâu này sang '+why.other:''))+', rồi bấm Chạy tiếp.':
   d.modelsLocked?'Bấm Chạy tiếp. Nếu máy đang bận, tập này tự xếp hàng và chạy khi tới lượt.':
   'Bấm Chạy tiếp để làm tiếp từ đây, phần đã xong được giữ nguyên.';
  const head=d.queued?'Đang chờ tới lượt':d.error?'Tập đang dừng':done?'Video đã xong':words?'Chờ bạn duyệt kịch bản':redo&&!d.active?'Cần dựng lại hình':hold?'Chờ bạn xem và duyệt video':d.active?doing[current]??'Đang bắt đầu':'Tập đang tạm nghỉ';
  const say=d.queued?(d.queued.waiting||'Tự chạy khi việc đang chạy xong. Phần đã làm được giữ nguyên.'):how||note||(blocked?'':d.error)||(at?'Đang dựng cảnh '+at.id+'.':words?'Đọc bản tiếng Việt rồi duyệt. Studio chưa vẽ hình hay đọc giọng.':hold?'Kéo từng cảnh sang “Đã xem” hoặc “Cần sửa”, hoặc bấm vào cảnh để xem.':done?'Mở gói đăng để lấy video, tiêu đề và mô tả.':running?'':'Bấm Chạy tiếp để làm tiếp từ đây.');
  const five=d.usage?.limits?.five,left=five&&Math.max(0,Math.round(100-five.used)),need=d.usage?.rows?.some(r=>r.work)?d.usage.five:0;
  q('.rb-heading').innerHTML=`<div class="rb-line"><h2 class="${d.queued?'':d.error?'bad':hold||redo&&!d.active?'wait':d.active?'on':''}">${h(head)}</h2>${elapsed!=null?`<small>Đã chạy ${clock(elapsed)}</small>`:''}</div>
  <div class="rb-caption">${blocked&&!d.queued?`<p class="rb-why" role="alert">${h(stopNote(d))}</p>`:''}${say?`<p>${h(say)}</p>`:''}</div>
  ${blocked&&!d.queued&&why.limited?`<div class="rb-line rb-help">${accountPane&&why.other!=='GPT'?'<button data-tab-rb="3">Đổi tài khoản GPT</button>':''}<button data-tab-rb="4">Đổi AI</button></div>`:!done&&need>=1&&left!=null&&left<need?`<button class="rb-low" data-tab-rb="4">Hạn mức GPT có thể không đủ: còn ${left}%, phần còn lại cần khoảng ${Math.round(need)}%</button>`:''}`;
  if(running){
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress">${percent!=null?`<progress aria-label="Tiến độ của bước đang chạy" max="100" value="${percent}"></progress><b>${percent}%</b>`:''}<small>${h(d.progress?.label.replace(/SC0*(\d+)/g,'$1')||'Bước này không đếm được %')}</small></div>`);
  }else if(total&&(current===7||done)){
   const count=done?total:seen;
   const label=done?'Đã xuất':'Đã xem';
   q('.rb-heading').insertAdjacentHTML('beforeend',`<div class="rb-progress"><progress aria-label="${label}" max="${total}" value="${count}"></progress><small>${label} ${count}/${total} cảnh</small></div>`);
  }
  q('.rb-new-usage').innerHTML=done?'':usageRow(d.usage,{models:d.models,active:d.active,backup:d.backup,limits:d.limits,gpt:d.gpt,link:!!accountPane});
  stepNotes=[];
  const parts=steps.map(([name],i)=>{
   const flag=done||i<current?'done':i===current?d.error?'fail':hold?'hold':d.active?'run':'stop':'idle';
   const stamp=d.stages?.findLast(x=>steps[i][2].includes(x.stage));
   const since=stamp?new Date(stamp.at).toLocaleTimeString('vi-VN'):null;
   const meta=[null,d.sources.length?d.sources.length+' nguồn':null,d.scenes.length?d.scenes.length+' cảnh':null,null,null,d.qa?.shotCount?d.qa.shotCount+' góc máy':null,
    d.preview?'Có bản xem trước':null,d.approved?'Đã duyệt':null,d.final?'Có bản xuất':null][i];
   // What the pane beside the graph says about this step.
   const m=d.models?.[stepModel[i]],pick=m?.options.find(x=>x.value===m.value);
   stepNotes[i]=[['Trạng thái',(current<0&&!done?'Chưa xác định':flags[flag])+(flag==='run'&&percent!=null?' · '+percent+'%':'')],flag==='run'&&['Đang làm',d.progress?.label||'Đang xử lý'],flag==='fail'&&['Lý do dừng',why?.said??d.error],since&&[flag==='done'?'Bắt đầu lần gần nhất':'Bắt đầu lúc',since],
    ['Thực hiện bằng',m?(pick?.label??m.value)+(m.effort?' · '+effortName(pick,m.effort):'')+(flag==='run'&&i!==3&&/^codex/.test(m.value)&&d.backup&&d.limits?.some(x=>x.ai==='codex')&&!d.limits.some(x=>x.ai==='claude')?' (hết hạn mức, Claude đang làm thay)':''):stepTool[i]||'AI đang chọn'],flag==='run'&&steps[i+1]&&['Tiếp theo',steps[i+1][0]]].filter(Boolean);
   return {i,name,flag,mark:flag==='done'?'✓':flag==='fail'||flag==='stop'?'!':'',meta:flag==='done'?meta||'':flag==='idle'?'':flag==='run'&&percent!=null?percent+'%':''};
  });
  const group=done?5:groupAt(current,words,redo),big=stepNames.map((name,g)=>{
   const inner=partsOf[g].map(i=>parts[i]),here=inner.find(p=>!['done','idle'].includes(p.flag))??inner.at(-1);
   const flag=g<group?'done':g>group?'idle':d.error?'fail':hold||redo&&!d.active?'hold':d.active?'run':'stop';
   return `<div class="rb-step ${flag}"><button class="rb-open" data-step="${flag==='done'&&g===3?6:here.i}"><i>${flag==='done'?'✓':flag==='fail'?'!':g+1}</i><b>${name}</b>${flag==='fail'?'<small>Dừng ở đây</small>':''}</button></div>`;
  }).join('');
  // Making the video has parts of its own; the other steps speak for themselves.
  q('.rb-graph').innerHTML=big+(group===3?`<div class="rb-parts">${partsOf[3].map(i=>`<button class="${parts[i].flag}" data-step="${i}">${parts[i].mark?'<i>'+parts[i].mark+'</i>':''}${parts[i].name}${i===5&&d.progress&&current===5?' '+(/\d+\/\d+/.exec(d.progress.label)?.[0]??''):''}</button>`).join('')}</div>`:'');
  const mine=running?roleAt[current]:null;
  team(d.models,d.modelsLocked,d,key=>{
   const i=roles.find(x=>x[0]===key)?.[1];
   if(mine===key)return {on:true,text:key==='director'&&d.progress?.label.replace(/SC0*(\d+)/g,'$1')||key==='artwork'&&d.progress?.label||(key==='mac'?steps[current][0]:steps[current][1])};
   if(d.error&&current>=0&&roleAt[current]===key)return {text:'Dừng ở đây'};
   return {text:key==='mac'?'Đọc giọng, khớp lời, dựng video':done||i<current?'Đã xong phần này':'Chưa tới lượt'};
  });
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
  const scenes=data.scenes,drawing=scenes.some(s=>['rendering','cache','built'].includes(s.media));
  q('.rb-total').textContent=scenes.length?String(scenes.length):'';
  const box=q('.rb-lanes'),bar=q('.rb-filter');
  if(!scenes.length){bar.innerHTML='';box.className='rb-lanes none';box.innerHTML='<p class="rb-empty">Danh sách cảnh sẽ hiện khi có kịch bản.</p>';return}
  const all=scenes.map((s,i)=>{const flag=mark(s);return {s,i,flag,lane:laneOf(flag,s,drawing)}}),sorting=!!data.review&&!data.active&&!data.final&&!data.approved;
  const drawn=scenes.some(s=>s.still||s.shot);
  const card=({s,i,flag,lane})=>{
   const picture=s.still?media(data.id,s.still):s.shot&&shot?shot(data.id,s.id,s.shot):'',text=s.groups[0]?.vi||s.title,open=sceneId===s.id&&!folded()&&tab===0;
   return `<button data-scene="${i}" ${sorting?'draggable="true"':''} class="rb-card ${lane} ${flag} ${open?'selected':''}" title="${h(text)}" aria-pressed="${open}">${picture?`<img src="${h(picture)}" alt="" loading="lazy" draggable="false">`:drawn?'<i class="rb-blank">Chưa có hình</i>':''}<span><b>${i+1}</b>${h(text)}</span><small>${s.issues.length&&flag==='preview'?s.issues.length+' chỗ cần xem':flag==='waiting'?drawing?'Chờ dựng':h(workText(s)):statusText[flag]}</small></button>`;
  };
  if(sorting){
   bar.innerHTML='';box.className='rb-lanes sort';
   box.innerHTML=piles.map(([key,name,,empty])=>{const list=all.filter(x=>key==='preview'?!['fix','seen'].includes(x.flag):x.flag===key);return `<div class="rb-pile ${key}" data-pile="${key}"><h4>${name}<span>${list.length}</span></h4><div>${list.map(card).join('')||`<p>${empty}</p>`}</div></div>`}).join('');
   return;
  }
  const kinds=lanes.map(([key,name])=>[key,key==='made'&&drawing?'Đã dựng':name,all.filter(x=>x.lane===key).length]).filter(x=>x[2]);
  if(!kinds.some(x=>x[0]===filter))filter='all';
  bar.innerHTML=kinds.length<2?'':[['all','Tất cả',all.length],...kinds].map(([key,name,n])=>`<button data-filter="${key}" class="${key}" aria-pressed="${filter===key}">${name} <span>${n}</span></button>`).join('');
  box.className='rb-lanes grid';box.innerHTML=all.filter(x=>filter==='all'||x.lane===filter).map(card).join('');
 }
 function actions(){
  const n=data.scenes.filter(s=>mark(s)==='fix').length;
  const canEdit=!data.active&&!data.approved&&data.draftHash;
  const go=!!resume&&resumable(data);
  q('.rb-actions').innerHTML=(n&&canEdit?`<button data-do="revise">Gửi yêu cầu sửa (${n})</button>`:'')+
   `<button data-do="review" class="${data.final||data.review||data.stage==='SCRIPT_READY'?'rb-gold':''}">${data.final?'Mở gói đăng':data.review?'Xem toàn tập & duyệt':data.stage==='SCRIPT_READY'?'Đọc và duyệt kịch bản':'Xem trang của tập'}</button>`+
   (go?'<button data-do="resume" class="rb-gold">Chạy tiếp</button>':'')+(data.active&&data.canStop&&stop?'<button data-do="stop">Dừng</button>':'')+(data.queued&&unqueue?'<button data-do="unqueue">Bỏ khỏi hàng chờ</button>':'');
 }
 function lines(s){
  return s.groups.map(g=>`<div class="rb-script"><b>${h(g.id)} · Ryan</b><p>${h(g.vi)}</p><p lang="en">${h(g.en)}</p></div>`).join('');
 }
 // One scene in short: the first lines of the narration, the rest and the English on request.
 function brief(s){
  return `<details class="rb-read" ${reading?'open':''}><summary>${s.groups.map(g=>`<p>${h(g.vi)}</p>`).join('')}<small></small></summary>${s.groups.map(g=>`<p lang="en">${h(g.en)}</p>`).join('')}</details>`;
 }
 function inspector(){
  const d=data,box=q('.rb-inspect'),i=d.scenes.findIndex(s=>s.id===sceneId),s=d.scenes[i];
  dialog.querySelectorAll('[data-tab-rb]').forEach((b,j)=>b.setAttribute('aria-pressed',String(tab===j&&!folded())));
  dialog.dataset.side=tab;q('.rb-side-head h3').textContent=tab===0?s?'Cảnh '+(i+1)+' / '+d.scenes.length:'Chi tiết bước':sides.find(x=>x[0]===tab)[1];
  if(tab===4)return;
  const view=[d.id,tab,sceneId,step].join(),moved=view!==shown;shown=view;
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
   box.innerHTML='<p>'+h(d.stage)+' · '+h(d.message)+'</p><pre>'+h(d.log||'Chưa có nhật ký của tập này trong phiên Studio.')+'</pre>';
  }else if(tab===1){
   box.innerHTML='<h3>'+h(d.title)+'</h3>'+d.scenes.map((x,j)=>`<button class="rb-goto" data-scene="${j}">Cảnh ${no(j)} · ${h(clip(x))} ↗</button>${lines(x)}`).join('')+'<p>'+(!d.scenes.length?'Đang chờ kịch bản.':'')+'</p>';
  }else if(s){
   const editable=!!d.review&&!d.active&&!d.final;
   box.innerHTML=`<div class="rb-line"><b class="rb-state ${mark(s)}">${mark(s)==='waiting'?h(workText(s)):statusText[mark(s)]}</b><small>${s.start!=null?clip(s):''}</small>
    <button data-do="prev" aria-label="Cảnh trước" ${i===0?'disabled':''}>‹</button><button data-do="next" aria-label="Cảnh sau" ${i+1===d.scenes.length?'disabled':''}>›</button></div>
    ${video&&s.start!=null?`<video controls preload="metadata" playsinline ${s.still?'poster="'+h(media(d.id,s.still))+'"':''} src="${h(media(d.id,video))}#t=${s.start},${s.end}"></video>`:
      s.still||s.shot&&shot?`<img class="rb-picture" src="${h(s.still?media(d.id,s.still):shot(d.id,s.id,s.shot))}" alt="Khung hình cảnh ${no(i)}">`:'<small class="rb-nopic">Chưa có hình xem trước.</small>'}
    ${s.issues.map(issue=>'<p class="rb-alert">'+h(issue)+'</p>').join('')}
    ${brief(s)}
    ${s.beats.length?'<details><summary>Chỉ dẫn hình ảnh · '+s.beats.length+'</summary><p>'+h(s.title)+'</p><ul>'+s.beats.map(b=>'<li>'+h(b)+'</li>').join('')+'</ul></details>':''}
    ${editable?`<label>Ghi chú cho cảnh ${no(i)}<textarea class="rb-note" maxlength="1800" placeholder="Ví dụ: Giữ biểu cảm thêm nửa giây.">${h(notes[s.id]?.text)}</textarea></label>
    <div class="rb-line rb-checks"><button data-do="seen">✓ Đã xem</button>${!d.approved?'<button data-do="fix">Cần sửa</button>':''}<button data-do="unset">Bỏ đánh dấu</button></div>
    <small>${demo?'Bản mẫu chỉ lưu trong phiên này.':'Ghi chú riêng trên trình duyệt theo bản duyệt.'} Đánh dấu không duyệt xuất video.</small>`:''}`;
  }else if(step!=null){
   const info=[d.request?.keyword||d.title,d.summary,d.summary,'Giọng Ryan · '+d.scenes.reduce((n,x)=>n+x.groups.length,0)+' đoạn lời kể theo kịch bản.',
    'Mốc thời gian lấy từ timeline sau khi đo lời đọc.',d.qa?.note||'Kết quả kiểm tra từng cảnh sẽ hiển thị khi có dữ liệu.',
    d.renderQA?.decoded?'Đã kiểm tra giải mã video.':'Xem nhật ký để theo dõi lần dựng gần nhất.',
    'Xem toàn bộ bản nháp và xác nhận ở trang Sản xuất.',d.final?'Đã có video 1080p.':'Có ngay sau khi bạn duyệt: chính video đã duyệt được dùng để đăng.'];
   box.innerHTML=`<h2>${steps[step][0]}</h2><p>${steps[step][1]}</p>${stepNotes[step]?'<dl class="rb-now">'+stepNotes[step].map(([k,v])=>`<div><dt>${k}</dt><dd>${h(v)}</dd></div>`).join('')+'</dl>':''}<p>${h(info[step])}</p>`+
    (step===1?d.sources.map(a=>/^https:\/\//i.test(a.url)?`<p><a href="${h(a.url)}" target="_blank" rel="noopener noreferrer">${h(a.publisher)} · ${h(a.title)}</a></p>`:'').join(''):'')+
    (step===5?(d.qa?.issues??[]).map(x=>'<p class="rb-alert">'+h(x.scene)+' · '+h(x.message)+'</p>').join(''):'')+
    (step>=6&&video?`<video controls preload="metadata" src="${h(media(d.id,video))}"></video>`:'')+
    (step>=2?d.scenes.map((x,j)=>`<button data-scene="${j}" class="rb-goto">${no(j)} · ${h(x.title)} · ${clip(x)}</button>`).join(''):'');
  }else box.innerHTML='<h3>'+h(d.title)+'</h3><p>'+h(d.message)+'</p>';
  const read=box.querySelector('.rb-read');if(read)read.ontoggle=()=>{reading=read.open};
  const player=box.querySelector('video');
  if(player&&s&&s.end!=null){
   player.onplay=()=>{if(player.currentTime<s.start||player.currentTime>=s.end)player.currentTime=s.start};
   player.ontimeupdate=()=>{if(player.currentTime>=s.end)player.pause()};
  }
  if(moved)box.scrollTop=0;
 }
 function draw(){pipeline();tiles();inspector();actions()}
 function select(i){
  const s=data.scenes[i];if(!s)return;
  tab=0;sceneId=s.id;step=null;fold(false);draw();
  if(matchMedia('(max-width: 1023px)').matches)q('.rb-side').scrollIntoView();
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
   if(!temporary)warn(d.queued||d.stage==='BLOCKED'?'':d.error||'');
   const key='studio:scene-notes:'+d.id+':'+(d.review||d.draftHash||'pending');
   if(data?.id!==d.id||key!==storageKey){
    storageKey=key;
    try{notes=memory.get(key)||(!demo&&JSON.parse(localStorage.getItem(key)))||{}}catch{notes={}}
    if(demo&&!memory.has(key))notes=structuredClone(d.notes||{});
    if(!d.scenes.some(x=>x.id===sceneId))sceneId=(d.scenes.find(s=>s.issues.length)||d.scenes.find(s=>s.media==='rendering'||['directing','checking'].includes(s.work))||d.scenes.find(s=>s.media==='preview'&&!notes[s.id]?.flag)||d.scenes[0])?.id||'';
    step=sceneId?null:Math.max(0,stageIndex(d));last='';
   }
   if(follow&&!sceneId)step=Math.max(0,stageIndex(d));
   if(d.stage==='SCRIPT_READY'&&data?.stage!==d.stage&&tab!==3){tab=1;fold(false)} // Open on the script when it is the thing to read.
   const signature=JSON.stringify([d.stage,d.updated,d.active,d.writing,d.review,d.final,d.log,d.error,d.finished,d.progress,d.models,d.modelsLocked,d.queued,d.backup,d.limits,d.gpt,d.usage,d.scenes.map(s=>[s.id,s.media,s.work,s.fix,s.shot])]);
   data=d;
   if(last!==signature&&!dragged){last=signature;draw()}
   else if(d.active&&q('.rb-heading small'))q('.rb-heading small').textContent='Đã chạy '+clock(Math.max(0,(Date.now()-Date.parse(d.started))/1000));
  }catch(e){if(seq===revision)warn(e.message)}
  if(dialog.open&&seq===revision&&!demo&&!data?.final)timer=setTimeout(update,data?.active||!data?1600:5500);
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.do;
  if(a==='close'){dialog.close();return}
  if(a==='theme'){flipTheme();return}
  if(a==='fold'){fold(true);if(data){tiles();inspector()}q('.rb-tabs [data-tab-rb="'+tab+'"]')?.focus();return}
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
  if(b.dataset.step!=null){follow=false;step=Number(b.dataset.step);sceneId='';tab=step===2?1:0;fold(false);draw()}
  if((b.dataset.step!=null||['revise','review','accounts'].includes(a))&&matchMedia('(max-width: 1023px)').matches)q('.rb-side').scrollIntoView();
  if(b.dataset.scene!=null){
   // A second click on the open scene folds the panel again.
   if(b.closest('.rb-lanes')&&!folded()&&tab===0&&data.scenes[b.dataset.scene]?.id===sceneId){fold(true);tiles();inspector();return}
   select(Number(b.dataset.scene));
  }
  if(b.dataset.filter){filter=b.dataset.filter;tiles()}
  if(b.dataset.tabRb!=null||a==='accounts'){const next=a==='accounts'?3:Number(b.dataset.tabRb);
   // A second press on the open tab folds the panel.
   fold(!!b.closest('.rb-tabs')&&!folded()&&tab===next);tab=next;tiles();inspector();
   if(!folded()&&matchMedia('(max-width: 1023px)').matches)q('.rb-side').scrollIntoView();}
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
 // During the review a scene is dragged to the column that says what you think of it.
 const over=e=>dragged?e.target.closest?.('[data-pile]'):null,light=pile=>dialog.querySelectorAll('[data-pile]').forEach(x=>x.classList.toggle('over',x===pile));
 dialog.ondragstart=e=>{const c=e.target.closest?.('.rb-card[draggable]');if(!c)return;dragged=data.scenes[c.dataset.scene].id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragged);c.classList.add('lifted')};
 dialog.ondragover=e=>{const pile=over(e);light(pile);if(pile){e.preventDefault();e.dataTransfer.dropEffect='move'}};
 dialog.ondragend=()=>{dragged='';draw()};
 dialog.ondrop=e=>{
  const pile=over(e);if(!pile)return;e.preventDefault();
  const s=data.scenes.find(x=>x.id===dragged),flag=pile.dataset.pile;dragged='';if(!s||mark(s)===flag)return;
  save(s,flag==='preview'?null:flag);
  if(flag==='fix'){select(data.scenes.indexOf(s));q('.rb-note')?.focus()}else draw();
 };
 dialog.oninput=e=>{if(e.target.matches('.rb-note'))save(data.scenes.find(s=>s.id===sceneId),notes[sceneId]?.flag)};
 pick.onchange=()=>{follow=true;data=null;sceneId='';step=null;tab=0;for(const el of dialog.querySelectorAll('.rb-heading,.rb-graph,.rb-team,.rb-new-usage,.rb-lanes,.rb-filter,.rb-total,.rb-inspect,.rb-actions'))el.replaceChildren();update()};
 dialog.onclose=()=>{clearTimeout(timer);clearTimeout(signInTimer);revision++;dialog.remove()};
 pick.value=id;
 if(topic)prepare();
 dialog.showModal();
 if(!topic)update();
}
