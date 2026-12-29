import {askDialog,effortName} from './board.js';

// The accounts tab beside the production steps: what every AI account has left, which one works now, and the
// buttons to sign in or change over. Only a click changes the account in use.
const steps=[['research','Nghiên cứu'],['script','Kịch bản'],['artwork','Hình ảnh'],['director','Đạo diễn & QA']];
const nameOf=a=>a.id==='main'?'Tài khoản chính trên máy':a.name;
const left=w=>w?Math.max(0,Math.round(100-w.used)):null;
export const clockOf=(ms,now=Date.now())=>ms?new Date(ms).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',...(new Date(ms).toDateString()===new Date(now).toDateString()?{}:{day:'numeric',month:'numeric'})}):'';
export function accountState(x){
 if(x?.error==='signed-out')return {key:'stopped',label:'Đã đăng xuất',can:false};
 if(!x?.five||!x.week)return {key:'',label:x?.error?'Chưa đọc được':'Đang đọc…',can:true};
 const five=left(x.five),week=left(x.week);
 if(!week)return {key:'stopped',label:'Hết hạn mức tuần',can:false,back:x.week.back};
 if(!five)return {key:'stopped',label:'Hết hạn mức 5 giờ',can:false,back:x.five.back};
 return Math.min(five,week)<=20?{key:'review',label:'Sắp hết',can:true}:{key:'posted',label:'Còn dùng được',can:true};
}
// One sentence that says who works now. A used-up allowance is no failure when a backup answers.
export function workingNow(d,now=Date.now()){
 const active=d.gpt.accounts.find(a=>a.id===d.gpt.active)??d.gpt.accounts[0],gpt=accountState(d.limits[active.id]),claude=accountState(d.limits.claude);
 const other=d.gpt.accounts.find(a=>a.id!==active.id&&d.limits[a.id]?.five&&accountState(d.limits[a.id]).can);
 const picks=Object.entries(d.models).filter(([,m])=>/^(codex|gpt)/.test(m.value)).map(([k])=>k),pictures=d.models.artwork?.value.startsWith('gpt');
 if(!picks.length)return {level:claude.can?'ok':'bad',text:claude.can?'Mọi khâu đang chọn AI khác, không dùng hạn mức GPT.':'Claude: '+claude.label.toLowerCase()+(claude.back?', có lại lúc '+clockOf(claude.back,now):'')+'.',other:null};
 if(gpt.can)return {level:gpt.key==='review'?'near':'ok',text:'Studio đang dùng “'+nameOf(active)+'”. '+(gpt.key==='review'?'Hạn mức sắp hết.':'Hạn mức còn dùng được.'),other:gpt.key==='review'?other:null};
 const why='“'+nameOf(active)+'”: '+gpt.label.toLowerCase()+(gpt.back?', có lại lúc '+clockOf(gpt.back,now):'')+'. ';
 const help=d.backup&&claude.can?'Claude đang làm thay các khâu viết.'+(pictures?' Riêng vẽ hình phải đợi hoặc đổi tài khoản GPT.':''):gpt.back?'Tập đang làm sẽ tạm dừng. Đổi tài khoản hoặc model rồi bấm Chạy tiếp.':'Hãy đăng nhập lại hoặc chọn tài khoản khác.';
 // With every account used up, one of them may still return before the one in use.
 const sooner=other||!gpt.back?null:d.gpt.accounts.filter(a=>a.id!==active.id).map(a=>({a,back:accountState(d.limits[a.id]).back})).filter(x=>x.back&&x.back<gpt.back).sort((x,y)=>x.back-y.back)[0]??null;
 return {level:d.backup&&claude.can?'near':'bad',text:why+help,other,sooner,instead:!!(d.backup&&claude.can)};
}
export function mountAccounts(root,{get,post,esc,notice,changed=()=>{}}){
 let d=null,timer,shown='',busy=false;
 const meter=(name,w)=>{
  if(!w)return `<div class="allow"><span>${name}<b>—</b></span><progress max="100" value="0" aria-label="${name}: chưa có số"></progress></div>`;
  const n=left(w);
  return `<div class="allow ${n<=5?'low':n<=20?'near':''}"><span>${name}<b>còn ${n}%</b></span><progress max="100" value="${n}" aria-label="${name} còn lại"></progress><small>${w.back?'Làm mới lúc '+esc(clockOf(w.back)):n===100?'Chưa dùng':''}</small></div>`;
 };
 const card=({id,name,kind,x,active,action,note})=>{
  const s=accountState(x),said=x?.error&&x.error!=='signed-out'?x.error+(x.at?' Số bên trên đọc lúc '+clockOf(x.at)+'.':''):'';
  return `<article class="account ${active?'active':''}" data-account-card="${esc(id)}"><div class="account-head"><div><small>${kind}</small><h3>${esc(name)}</h3></div>${active?'<span class="tag running">Đang dùng</span>':''}</div>
   <p><span class="tag ${s.key}">${s.label}</span></p>${meter('5 giờ',x?.five)}${meter('Tuần',x?.week)}${said?'<p class="muted">'+esc(said)+'</p>':''}${note?'<p class="muted">'+note+'</p>':''}<div class="actions">${action}</div></article>`;
 };
 function draw(force=false){
  const sign=JSON.stringify([d,busy]);if(!force&&sign===shown)return;shown=sign;
  const focus=document.activeElement?.closest?.('[data-act]'),keep=focus&&root.contains(focus)?[focus.dataset.act,focus.dataset.id]:null;
  const now=workingNow(d),s=d.gpt.signIn,waiting=s?.status==='waiting',locked=d.locked;
  const why=locked?'disabled title="Đang có tác vụ chạy. Đợi xong hoặc bấm Dừng ở tập đang chạy rồi đổi."':'';
  const gpt=d.gpt.accounts.map(a=>{
   const x=d.limits[a.id],out=x?.error==='signed-out',active=a.id===d.gpt.active;
   const action=out?(a.id==='main'?'':`<button data-act="again" data-id="${esc(a.id)}" ${waiting?'disabled':''}>Đăng nhập lại</button>`):active?'<button disabled title="Studio đang dùng tài khoản này. Muốn đổi, bấm nút ở thẻ tài khoản khác.">✓ Đang dùng tài khoản này</button>':`<button data-act="use" data-id="${esc(a.id)}" class="${now.other?.id===a.id?'primary':''}" ${why}>Dùng tài khoản này</button>`;
   return card({id:a.id,name:nameOf(a),kind:'ChatGPT',x,active,action,note:out&&a.id==='main'?'Mở Codex trên máy này và đăng nhập lại.':''});
  }).join('');
  const onClaude=steps.filter(([k])=>d.models[k]?.value.startsWith('claude')).map(([,n])=>n);
  const claude=card({id:'claude',name:'Tài khoản trên máy',kind:'Claude',x:d.limits.claude,active:onClaude.length>0,action:'',note:onClaude.length?'Dùng cho: '+onClaude.join(', ')+'.':d.backup?'Dự phòng: làm thay khi GPT hết hạn mức.':'Đang không dùng. Muốn dùng, chọn model Claude cho một khâu ở quy trình.'});
  const rows=steps.map(([k,n])=>{
   const m=d.models[k],o=m?.options.find(o=>o.value===m.value),group=!m?'':m.value.startsWith('claude')?'Claude':/^(codex|gpt)/.test(m.value)?'ChatGPT · '+nameOf(d.gpt.accounts.find(a=>a.id===d.gpt.active)??d.gpt.accounts[0]):'Trên máy';
   return `<div class="fixed"><strong>${n}</strong><span>${esc((o?.label??'Chưa rõ')+(m?.effort?' · '+effortName(o,m.effort):''))}</span><span>${esc(group)}${now.instead&&k!=='artwork'&&/^codex/.test(m?.value??'')?'<br><small>Claude đang làm thay</small>':''}</span></div>`;
  }).join('');
  const sign_in=waiting?`<div class="overlap" role="status"><b>Đang chờ bạn đăng nhập “${esc(s.name)}” trên trang của OpenAI</b><p>Đăng nhập xong, tài khoản tự hiện ở đây.</p><div class="actions">${s.url?`<a target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">Mở lại trang đăng nhập</a><button data-act="copy">Chép đường dẫn</button>`:''}<button data-act="cancel">Hủy</button></div></div>`:
   s?.status==='failed'?`<p class="ask-error" role="alert">Chưa đăng nhập được “${esc(s.name)}”: ${esc(s.error)}</p>`:s?.status==='done'?`<p class="state" role="status">✓ Đã đăng nhập “${esc(s.name)}”.</p>`:'';
  const at=Math.max(0,...Object.values(d.limits).map(x=>x.at??0));
  root.innerHTML=`<section class="panel"><div class="accounts-head"><div><h2>Hạn mức AI</h2><p class="now ${now.level}" role="status">${esc(now.text)}</p>${now.other?`<p>“${esc(nameOf(now.other))}” còn ${left(d.limits[now.other.id].five)}% hạn mức 5 giờ, có thể đổi sang.</p>`:now.sooner?`<p>“${esc(nameOf(now.sooner.a))}” có lại sớm hơn, lúc ${esc(clockOf(now.sooner.back))}.</p>`:''}</div>
    <div class="actions"><button data-act="refresh" ${busy?'disabled':''}>${busy?'Đang đọc…':'Cập nhật'}</button><button data-act="add" ${waiting?'disabled':''}>Thêm tài khoản GPT</button></div></div>${sign_in}
   ${locked?'<p class="muted">Đang có tác vụ chạy nên chưa đổi được tài khoản. Đợi xong, hoặc bấm Dừng ở tập đang chạy.</p>':''}
   <div class="accounts">${gpt}${claude}</div><small>${at?'Đọc lúc '+esc(clockOf(at))+'. ':''}Xem hạn mức không tốn lượt nào. Studio không thấy và không lưu mật khẩu của bạn.</small></section>
   <section class="panel"><h2>Khâu nào dùng tài khoản nào</h2><div class="account-steps">${rows}</div><small>Đổi model ở từng bước của quy trình. Lựa chọn áp dụng cho mọi tập.</small></section>`;
  if(keep)[...root.querySelectorAll('[data-act="'+keep[0]+'"]')].find(b=>b.dataset.id===keep[1])?.focus();
 }
 const later=()=>{clearTimeout(timer);timer=setTimeout(async()=>{if(!root.isConnected)return;try{await load()}catch{/* The last figures stay; the next look follows. */}later()},d?.gpt.signIn?.status==='waiting'?2000:30000)};
 async function load(){const next=await get('/api/accounts');if(!root.isConnected)return;d=next;draw()}
 // Shows what is known at once and asks for new figures behind it.
 async function look(force){
  busy=true;if(d)draw();
  try{const next=await post('/api/accounts',{force});if(root.isConnected)d=next}finally{busy=false;if(d&&root.isConnected)draw()}
 }
 const act=async value=>{await post('/api/factory/accounts',value);await load();later();changed();if(value.use)look(true).catch(()=>{})};
 const signIn=name=>act({add:name});
 root.onclick=e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const {act:what,id}=b.dataset,fail=err=>notice(err.message);notice('');
  if(what==='refresh')return look(true).catch(fail);
  if(what==='cancel')return act({cancel:true}).catch(fail);
  if(what==='use'){b.disabled=true;return act({use:id}).catch(err=>{b.disabled=false;fail(err)})}
  if(what==='again')return signIn(d.gpt.accounts.find(a=>a.id===id).name).catch(fail);
  if(what==='copy')return navigator.clipboard.writeText(d.gpt.signIn.url).then(()=>{b.textContent='✓ Đã chép'},()=>notice('Không chép được. Hãy bấm chuột phải vào “Mở lại trang đăng nhập” rồi chép liên kết.'));
  if(what==='add')askDialog({title:'Thêm tài khoản GPT',yes:'Mở trang đăng nhập',no:'Thôi',busy:'Đang mở…',icon:'pen',
   field:{label:'Tên để nhận ra tài khoản này',placeholder:'Ví dụ: GPT thứ hai'},
   rows:[['Đăng nhập','Trình duyệt mở trang của OpenAI. Bạn đăng nhập ở đó, Studio không thấy và không lưu mật khẩu.'],['Lưu ý','Nếu trang hiện sẵn tài khoản cũ, hãy đăng xuất trước, hoặc bấm “Chép đường dẫn” rồi dán vào cửa sổ ẩn danh.']],
   warning:'Chỉ thêm tài khoản của bạn hoặc tài khoản bạn được phép dùng.',run:signIn});
 };
 root.innerHTML='<section class="panel"><h2>Hạn mức AI</h2><p class="muted" role="status">Đang đọc hạn mức của từng tài khoản…</p></section>';
 return load().then(()=>{later();look(false).catch(err=>notice(err.message))});
}
