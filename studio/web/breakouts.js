// Videos that far outran their own channel, one card each. The order and the
// period stay while the user moves between pages.
let order='times',days='30',wide=false,timer;
const FEW=9;
const whole=n=>Math.round(n).toLocaleString('vi-VN');
// 4.312 views an hour reads as 4.300.
const rough=n=>{const step=10**Math.max(0,Math.floor(Math.log10(Math.max(1,n)))-1);return whole(Math.round(n/step)*step)};
export const times=n=>'×'+n.toLocaleString('vi-VN',{maximumFractionDigits:n<10?1:0});
const date=t=>new Date(t).toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit'});
const orders=[['times','Vượt xa kênh nhất'],['perHour','Tăng nhanh nhất'],['views','Nhiều view nhất']];
// YouTube's own filter: this month, 4–20 minutes, most viewed first.
const finds=[['Lịch sử','animated history explained'],['Tiền bạc','economy explained'],['AI','AI bubble explained'],['Thế giới','geopolitics explained'],['Giả định','what if animation'],['Đời sống','stick figure story']];
const search=q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q)+'&sp=CAMSBggEEAEYAw%253D%253D';

export function mountBreakouts(root,{get,post,esc,ext,viFirst,original,create}){
 clearTimeout(timer);
 const option=(list,value)=>list.map(([v,l])=>'<option value="'+v+'"'+(v===value?' selected':'')+'>'+l+'</option>').join('');
 root.innerHTML='<div class="episode"><h2>Video bùng nổ</h2><button data-refresh>Cập nhật</button></div>'+
  '<p data-about class="muted"></p><p data-error role="alert" hidden></p>'+
  '<div class="breakout-tools"><label>Xếp theo<select data-order>'+option(orders,order)+'</select></label><label>Đăng trong<select data-days>'+option([['30','30 ngày qua'],['7','7 ngày qua']],days)+'</select></label></div>'+
  '<div class="breakout-grid"></div><button data-more hidden></button>'+
  '<details class="breakout-channels"><summary></summary><form class="toolbar"><input name="link" required maxlength="300" placeholder="Dán link kênh hoặc link một video của kênh đó" aria-label="Link kênh hoặc video"><button type="submit">Theo dõi</button></form><p role="status"></p><div data-list></div>'+
  '<p class="muted">Tìm kênh mới trên YouTube, video 4–20 phút nhiều view nhất tháng này: '+finds.map(([l,q])=>ext(search(q),l)).join(' · ')+'</p></details>';
 const $=s=>root.querySelector(s),refresh=$('[data-refresh]'),error=$('[data-error]'),more=$('[data-more]'),form=$('form'),status=$('[role=status]');
 const fail=message=>{error.textContent=message;error.hidden=!message},beside=message=>{status.textContent=message};
 let view=null,drawn='';
 const card=v=>{
  const url='https://www.youtube.com/watch?v='+encodeURIComponent(v.id);
  return '<article class="breakout"><div class="breakout-top"><a class="breakout-thumb" href="'+url+'" target="_blank" rel="noopener noreferrer" aria-label="Mở trên YouTube: '+esc(v.title)+'"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/mqdefault.jpg"></a>'+
   '<div class="breakout-facts"><div>'+ext('https://www.youtube.com/channel/'+v.channel.id,v.channel.name)+'<small>Đăng '+esc(date(v.publishedAt))+'</small></div>'+
   '<div><strong class="up">↗ '+rough(v.perHour)+'</strong><small>view mỗi giờ</small></div>'+
   '<div><strong>'+times(v.times)+'</strong><small>so với video thường của kênh</small></div></div></div>'+
   '<p class="breakout-views">'+whole(v.views)+' <span>view</span></p>'+
   '<h3>'+viFirst(v.title)+'</h3>'+original(v.title)+
   '<button class="primary" data-create="'+esc(v.id)+'">Tạo video →</button></article>';
 };
 function draw(){
  if(!view)return;
  const from=Date.now()-Number(days)*86400000,rows=view.videos.filter(v=>Date.parse(v.publishedAt)>=from).sort((a,b)=>b[order]-a[order]);
  const missing=view.channels.filter(c=>c.missing),count=view.channels.length;
  $('[data-about]').textContent='Video đăng trong '+days+' ngày qua ở '+count+' kênh đang theo dõi, từ '+whole(view.minViews)+' view và gấp ít nhất '+view.minTimes+' lần mức thường của chính kênh đó. '+
   (view.running?'Đang lấy số liệu, '+view.done+'/'+view.total+' kênh…':view.checkedAt?'Lấy số liệu lúc '+new Date(view.checkedAt).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})+'.':'Chưa có số liệu.')+
   (!view.running&&missing.length?' Còn '+missing.length+' kênh YouTube chưa trả lời, Studio tự thử lại sau 20 phút.':'');
  refresh.disabled=view.running;refresh.textContent=view.running?'Đang lấy số liệu…':'Cập nhật';
  // At first one video per channel, so a channel on a run does not fill the page.
  const first=rows.filter((v,i)=>rows.findIndex(x=>x.channel.id===v.channel.id)===i).slice(0,FEW),html=(wide?rows:first).map(card).join('');
  // Redraw only what changed, so a picture does not blink while figures come in.
  if(html!==drawn){
   drawn=html;$('.breakout-grid').innerHTML=html||'<p class="muted">'+(view.running?'Video sẽ hiện dần khi có số liệu.':'Chưa có video nào vượt mức này. Thử chọn 30 ngày, hoặc thêm kênh ở bên dưới.')+'</p>';
   for(const b of root.querySelectorAll('[data-create]'))b.onclick=()=>create(view.videos.find(v=>v.id===b.dataset.create));
  }
  more.hidden=rows.length===first.length;more.textContent=wide?'Thu gọn':'Xem tất cả '+rows.length+' video';more.setAttribute('aria-expanded',String(wide));
  $('summary').textContent='Kênh đang theo dõi · '+count;
  $('[data-list]').innerHTML=view.channels.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>'<span class="tag">'+ext('https://www.youtube.com/channel/'+c.id,c.name)+(c.missing?' · chưa có số mới':'')+'<button type="button" data-remove="'+esc(c.id)+'" aria-label="Bỏ theo dõi '+esc(c.name)+'">✕</button></span>').join('');
  for(const b of root.querySelectorAll('[data-remove]'))b.onclick=()=>act(b,async()=>{
   const {name}=view.channels.find(c=>c.id===b.dataset.remove);await post('/api/breakouts/unfollow',{id:b.dataset.remove});return 'Đã bỏ '+name+'.';
  },beside);
 }
 async function update(){
  clearTimeout(timer);
  const next=await get('/api/breakouts');
  if(!root.isConnected)return;
  view=next;draw();
  timer=setTimeout(()=>update().catch(e=>fail(e.message)),view.running?2000:60000);
 }
 async function act(button,run,say=fail){
  button.disabled=true;say('');
  try{const done=await run();await update();if(done)say(done)}catch(e){say(e.message)}finally{button.disabled=button===refresh&&Boolean(view?.running)}
 }
 $('[data-order]').onchange=e=>{order=e.target.value;draw()};
 $('[data-days]').onchange=e=>{days=e.target.value;draw()};
 more.onclick=()=>{wide=!wide;draw();if(!wide)root.scrollIntoView({block:'start'})};
 refresh.onclick=()=>act(refresh,async()=>{await post('/api/breakouts',{})});
 form.onsubmit=e=>{
  e.preventDefault();
  act(form.elements[1],async()=>{
   beside('Đang tìm kênh…');const {name}=await post('/api/breakouts/follow',{link:form.elements.link.value});
   form.reset();return 'Đã theo dõi '+name+'. Video bùng nổ của kênh sẽ hiện khi có số liệu.';
  },beside);
 };
 update().catch(e=>fail(e.message));
}
