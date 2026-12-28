// The research tabs of "Đề tài". What the user chose stays while they move between pages.
const DAY=86400000,PAGE=24;
const blank=()=>({text:'',without:'',times:'3',views:'0',days:'90',niche:'',sort:'times',one:false,channel:'',like:''});
let filter=blank(),part='video',shown=PAGE,found=null,typed='',lang='en',range=365,hotGeo='',hot=null,asking=false,finished=null;
const whole=n=>n===null||n===undefined?'—':Math.round(n).toLocaleString('vi-VN');
const short=n=>n===null||n===undefined?'—':n>=1e6?(n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tr':n>=1e4?Math.round(n/1e3).toLocaleString('vi-VN')+' N':whole(n);
const times=n=>n===null||n===undefined?'—':'×'+n.toLocaleString('vi-VN',{maximumFractionDigits:n<10?1:0});
const change=n=>n===null||n===undefined?'—':(n>0?'+':'')+n.toLocaleString('vi-VN')+'%';
const day=t=>new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC'}),here=t=>new Date(t).toLocaleDateString('en-GB');
const plain=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase();
const common=new Set('the and for with from that this what when how why who was were are you your into than then them they his her its not but all out about after every most explained'.split(' '));
const telling=t=>new Set((plain(t).match(/[\p{L}\d]{3,}/gu)??[]).filter(w=>!common.has(w)));
export function alike(video,all){
 const own=telling(video.title);
 return all.filter(v=>v.id!==video.id).map(v=>({v,score:[...telling(v.title)].filter(w=>own.has(w)).length*2+v.niches.filter(n=>video.niches.includes(n)).length})).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score||(b.v.times??0)-(a.v.times??0)).slice(0,PAGE).map(x=>x.v);
}
export function chosen(data,f,vi=()=>'',now=Date.now()){
 const hidden=new Set(data.hidden),visible=data.videos.filter(v=>!hidden.has(v.id));
 if(f.like){const v=data.videos.find(x=>x.id===f.like);return v?alike(v,visible):[]}
 const list=s=>plain(s).split(',').map(x=>x.trim()).filter(Boolean),want=list(f.text),avoid=list(f.without);
 const rows=visible.filter(v=>{
  const text=plain(v.title+' '+vi(v.title)+' '+v.channel);
  return (!want.length||want.some(w=>text.includes(w)))&&!avoid.some(w=>text.includes(w))&&(+f.times===0||v.times>=+f.times)&&v.views>=+f.views&&(+f.days===0||now-Date.parse(v.publishedAt)<=+f.days*DAY)&&(!f.niche||v.niches.includes(f.niche))&&(!f.channel||v.channelId===f.channel);
 }).sort((a,b)=>f.sort==='new'?b.publishedAt.localeCompare(a.publishedAt):(b[f.sort]??-1)-(a[f.sort]??-1));
 return f.one?rows.filter((v,i)=>rows.findIndex(x=>x.channelId===v.channelId)===i):rows;
}
// Views of a video, the reward and the time to the 2027 conditions, all from the
// user's own assumptions. Only watch hours of the last 365 days count: those already
// there, taken as spread evenly over the year, run out while new ones come in.
export function estimate(views,m,rule){
 if(!views)return null;
 const each=views*m.share/100,month=each*m.perMonth,income=month*m.rpm/1000,hours=month*m.minutes/60,subs=month*m.subsPer1000/1000;
 const followed=m.subs>=rule.subs?0:subs>0?(rule.subs-m.subs)/subs:Infinity,gain=hours-m.watched/12,at=t=>t<12?m.watched+gain*t:hours*12;
 const months=at(followed)>=rule.hours?followed:followed<12&&hours*12>=rule.hours?(rule.hours-m.watched)/gain:Infinity;
 return {each,income,perHour:income/(m.perMonth*m.hours),hours,months};
}
// A cell that starts like a formula is written as text, so a spreadsheet does not run it.
export const csv=rows=>'\ufeff'+rows.map(r=>r.map(x=>{const s=String(x??''),t=typeof x!=='number'&&/^[=+\-@\t\r]/.test(s)?"'"+s:s;return /[",\n;]/.test(t)?'"'+t.replaceAll('"','""')+'"':t}).join(',')).join('\r\n');
function download(name,rows){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

export async function mountFinder(root,{tab,get,post,esc,ext,viFirst,original,vietnamese,create,open,channel}){
 root.innerHTML='<p class="muted">Đang mở…</p>';
 let data;try{data=await get('/api/finder')}catch(e){throw Error(/not found/i.test(e.message)?'Khởi động lại dashboard để bật tab này.':e.message)}
 if(!root.isConnected)return;
 const $=s=>root.querySelector(s),say=(message,bad=false)=>{const x=$('[data-say]');if(x){x.textContent=message;x.classList.toggle('bad',bad)}};
 const nicheName=id=>data.niches.find(n=>n.id===id)?.name??id,video=id=>data.videos.find(v=>v.id===id);
 const youtube=id=>'https://www.youtube.com/watch?v='+encodeURIComponent(id),options=(list,value)=>list.map(([v,l])=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(l)+'</option>').join('');
 const button=(act,id,label,more='')=>'<button type="button" data-act="'+act+'" data-id="'+esc(id)+'"'+more+'>'+esc(label)+'</button>';
 const table=(head,rows,caption)=>'<div class="fd-scroll" tabindex="0" role="region" aria-label="'+esc(caption)+'"><table><thead><tr>'+head.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,i)=>i?'<td>'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const stat=(value,label)=>'<div class="fd-stat"><strong>'+esc(value)+'</strong><small>'+esc(label)+'</small></div>';
 const status='<p data-say class="fd-say" role="status"></p>';
 const saved=id=>data.ideas.some(i=>i.id===id);
 const card=v=>'<article class="fd-card"><a class="breakout-thumb" href="'+youtube(v.id)+'" target="_blank" rel="noopener noreferrer" aria-label="Mở trên YouTube: '+esc(v.title)+'"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/mqdefault.jpg"></a>'+
  '<h3>'+viFirst(v.title)+'</h3>'+original(v.title)+'<small>'+ext('https://www.youtube.com/channel/'+v.channelId,v.channel)+' · '+day(v.publishedAt)+'</small>'+
  '<div class="fd-facts"><span><strong>'+times(v.times)+'</strong><small>so với kênh</small></span><span><strong>'+short(v.views)+'</strong><small>view</small></span><span><strong>'+short(v.perDay)+'</strong><small>view/ngày</small></span><span><strong>'+v.rank+'/'+v.of+'</strong><small>hạng trong kênh</small></span></div>'+
  '<div class="actions"><button type="button" class="primary" data-act="create" data-id="'+esc(v.id)+'">Tạo video →</button>'+button('idea',v.id,saved(v.id)?'✓ Đã lưu':'Lưu ý tưởng',saved(v.id)?' disabled':'')+button('like',v.id,'Video giống')+button('channels',v.id,'Kênh giống')+button('hide',v.id,'Ẩn')+'</div></article>';

 // ---- Video nổi bật
 const parts=[['video','Video'],['channel','Kênh'],['niche','Ngách'],['shape','Công thức tiêu đề']];
 const field=(name,label,list)=>'<label>'+label+'<select name="'+name+'">'+options(list,filter[name])+'</select></label>';
 function videosPage(){
  const recent=data.videos.filter(v=>Date.now()-Date.parse(v.publishedAt)<=30*DAY),out=data.videos.filter(v=>v.times>=data.standsOut);
  root.innerHTML='<div class="fd-stats">'+stat(whole(data.videos.length),'video trong kho')+stat(whole(data.channels.length),'kênh đang theo dõi')+stat(whole(recent.length),'video đăng 30 ngày qua')+stat(whole(out.length),'video gấp từ '+data.standsOut+' lần kênh của nó')+'</div>'+
   '<div class="fd-parts" role="group" aria-label="Cách xem">'+parts.map(([id,l])=>'<button type="button" data-act="part" data-id="'+id+'" aria-pressed="'+(part===id)+'">'+l+'</button>').join('')+'</div>'+status+'<div data-body></div>'+
   '<p class="muted">Chỉ tính khoảng 15 video mới nhất của mỗi kênh bạn theo dõi. “So với kênh” là view chia cho mức thường của các video cùng kênh.</p>';
  ({video:videoPart,channel:channelPart,niche:nichePart,shape:shapePart})[part]();
 }
 function videoPart(){
  $('[data-body]').innerHTML='<form class="fd-filters"><label>Có từ<input name="text" value="'+esc(filter.text)+'" placeholder="war, chiến tranh"></label><label>Bỏ từ<input name="without" value="'+esc(filter.without)+'"></label>'+
   field('times','So với kênh',[['0','Tất cả'],['2','Từ ×2'],['3','Từ ×3'],['5','Từ ×5'],['10','Từ ×10']])+field('views','View',[['0','Tất cả'],['10000','Từ 10 N'],['100000','Từ 100 N'],['1000000','Từ 1 tr']])+field('days','Đăng trong',[['7','7 ngày'],['30','30 ngày'],['90','90 ngày'],['365','1 năm'],['0','Mọi lúc']])+
   field('niche','Ngách',[['','Tất cả'],...data.niches.map(n=>[n.id,n.name])])+field('sort','Xếp theo',[['times','Vượt xa kênh nhất'],['views','Nhiều view nhất'],['perDay','View/ngày nhiều nhất'],['new','Mới nhất']])+'<label class="fd-check"><input type="checkbox" name="one"'+(filter.one?' checked':'')+'> Mỗi kênh một video</label></form><div data-list></div>';
  const f=$('form');f.onsubmit=e=>e.preventDefault();
  f.oninput=()=>{for(const k of ['text','without','times','views','days','niche','sort'])filter[k]=f.elements[k].value;filter.one=f.elements.one.checked;filter.like='';shown=PAGE;videoList()};
  videoList();
 }
 function videoList(){
  const rows=chosen(data,filter,vietnamese),like=filter.like&&video(filter.like),only=filter.channel&&data.channels.find(c=>c.id===filter.channel);
  $('[data-list]').innerHTML='<div class="episode"><p><strong>'+rows.length+'</strong> video'+(like?' giống “'+esc(vietnamese(like.title)||like.title)+'”':only?' của '+esc(only.name):'')+'</p><div class="actions">'+(like||only?button('clear','','Bỏ lọc này'):'')+(data.hidden.length?button('unhide','','Hiện lại '+data.hidden.length+' video đã ẩn'):'')+(rows.length?button('csv-videos','','Xuất CSV'):'')+'</div></div>'+
   '<div class="fd-grid">'+(rows.slice(0,shown).map(card).join('')||'<p class="muted">Không có video nào khớp. Nới bộ lọc, hoặc theo dõi thêm kênh ở tab Đã lưu.</p>')+'</div>'+(rows.length>shown?button('more','','Xem thêm '+Math.min(PAGE,rows.length-shown)+' video'):'');
 }
 const top=ids=>ids.map(video).filter(Boolean).map(v=>'<a href="'+youtube(v.id)+'" target="_blank" rel="noopener noreferrer">'+viFirst(v.title)+'</a> <small>'+times(v.times)+'</small>').join('<br>')||'—';
 function channelPart(){
  const rows=data.channels.slice().sort((a,b)=>(b.perDay??0)-(a.perDay??0));
  $('[data-body]').innerHTML=table(['Kênh','View thường','View/ngày','Đăng 30 ngày','Video vượt ×'+data.standsOut,'Ngách','Video vượt xa nhất',''],rows.map(c=>[ext('https://www.youtube.com/channel/'+c.id,c.name),short(c.views),short(c.perDay),c.month??'—',c.measured?c.out+'/'+c.measured:'—',esc(c.niches.map(nicheName).join(', '))||'—',top(c.best),button('of',c.id,'Xem video')]),'Các kênh đang theo dõi');
 }
 function nichePart(){
  const rows=data.niches.slice().sort((a,b)=>(b.perDay??0)-(a.perDay??0));
  $('[data-body]').innerHTML='<p class="muted">Ngách được nhận theo từ trong tiêu đề, nên một video có thể thuộc nhiều ngách hoặc không thuộc ngách nào.</p>'+table(['Ngách','Video','Kênh làm','Đăng 90 ngày','View thường','View/ngày','Video vượt ×'+data.standsOut,'Ví dụ tốt nhất',''],rows.map(n=>[esc(n.name),n.videos,n.channels,n.recent,short(n.views),short(n.perDay),n.out+'/'+n.measured,top(n.best.slice(0,2)),button('niche',n.id,'Xem video')]),'So sánh các ngách');
 }
 function shapePart(){
  $('[data-body]').innerHTML='<p class="muted">Kiểu tiêu đề nào hay giúp video vượt mức thường của chính kênh đó. Đây là gợi ý từ số video ít, không phải bảo đảm.</p>'+table(['Kiểu tiêu đề','Thường đạt','Video vượt ×'+data.standsOut,'Kênh dùng','Ví dụ tốt nhất'],data.shapes.map(s=>[esc(s.name),times(s.times),s.out+'/'+s.measured,s.channels,top(s.best)]),'Các kiểu tiêu đề');
 }

 // ---- Từ khóa
 function wordsPage(){
  hotGeo||=data.hot;
  root.innerHTML='<section class="panel"><h2>Phân tích từ khóa</h2><p class="muted">1–5 từ khóa, cách nhau bằng dấu phẩy. Mức quan tâm là số người đọc bài Wikipedia gần nhất với từ khóa, không phải lượt tìm trên YouTube.</p><form class="toolbar"><input name="words" required maxlength="600" value="'+esc(typed)+'" placeholder="stoicism, medieval life" aria-label="Từ khóa"><select name="lang" aria-label="Ngôn ngữ">'+options(data.editions,lang)+'</select><button class="primary" type="submit"'+(asking?' disabled':'')+'>Phân tích</button></form>'+status+'</section><div data-found></div>'+
   '<section class="panel"><div class="episode"><h2>Đang được tìm nhiều hôm nay</h2><label class="fd-geo">Nước<select data-geo>'+options(data.countries,hotGeo)+'</select></label></div><p class="muted">Google Trends, lượt tìm trên Google trong ngày.</p><div data-hot></div></section>';
  $('form').onsubmit=e=>{e.preventDefault();typed=e.target.elements.words.value;lang=e.target.elements.lang.value;analyse()};
  $('[data-geo]').onchange=e=>{hotGeo=e.target.value;hot=null;hotList()};
  finished=async bad=>{
   if(!root.isConnected||!$('[data-found]'))return;
   $('form button').disabled=false;say(bad,!!bad);if(bad)return;
   data=await get('/api/finder').catch(()=>data);if(root.isConnected){drawFound();$('[data-found]').scrollIntoView({block:'start'})}
  };
  if(asking)say(waiting);
  drawFound();hotList();
 }
 const waiting='Đang lấy số liệu 5 năm…',later='Đang lấy số liệu của lần trước. Đợi xong rồi bấm lại.';
 async function hotList(){
  const geo=hotGeo,box=$('[data-hot]');if(hot?.geo!==geo||Date.now()-hot.time>30*60000){box.innerHTML='<p class="muted">Đang lấy danh sách…</p>';try{const x=await get('/api/finder/hot?geo='+geo);if(geo===hotGeo)hot=x}catch(e){if(box.isConnected&&geo===hotGeo)box.innerHTML='<p class="fd-say bad">'+esc(e.message)+'</p>';return}}
  if(!box.isConnected||geo!==hotGeo||hot?.geo!==geo)return;
  box.innerHTML='<p class="muted">Lấy lúc '+new Date(hot.time).toLocaleTimeString('vi-VN',{timeStyle:'short'})+'.</p><div class="fd-hot">'+(hot.items.map(x=>'<div><div><strong>'+viFirst(x.word)+'</strong>'+original(x.word)+'<small>'+esc(x.traffic)+' lượt tìm</small>'+(x.news?'<p>'+viFirst(x.news)+(x.press?' <small>'+esc(x.press)+'</small>':'')+'</p>':'')+'</div>'+button('word',x.word,'Phân tích')+'</div>').join('')||'<p class="muted">Chưa có từ nào.</p>')+'</div>';
 }
 async function analyse(){
  if(asking)return say(later);
  asking=true;$('form button').disabled=true;say(waiting);let bad='';
  try{found=await post('/api/finder/keywords',{words:typed,lang})}catch(e){bad=e.message}
  // The user may have left and come back meanwhile: the page on screen takes the answer.
  asking=false;await finished(bad);
 }
 const hue=i=>'<i class="fd-key s'+(i+1)+'"></i>';
 function drawFound(){
  const box=$('[data-found]');if(!box||!found)return;const list=found.words,seen=list.filter(w=>w.interest);
  const meter=(label,value,note)=>'<div class="fd-meter"><span>'+label+' <strong>'+(value??'—')+(value===null||value===undefined?'':'/100')+'</strong></span>'+(value===null||value===undefined?'':'<meter min="0" max="100" value="'+value+'"></meter>')+'<small>'+esc(note)+'</small></div>';
  const rival=w=>w.desk.recent===null?'Chưa biết':w.desk.recent?w.desk.recent+' video của '+w.desk.recentChannels+' kênh':'Chưa kênh nào làm';
  box.innerHTML='<section class="panel"><div class="episode"><h2>Mức quan tâm theo thời gian</h2><div class="actions fd-range">'+[[30,'30 ngày'],[90,'90 ngày'],[365,'12 tháng'],[1825,'5 năm']].map(([d,l])=>'<button type="button" data-act="range" data-id="'+d+'" aria-pressed="'+(range===d)+'">'+l+'</button>').join('')+button('csv-words','','Xuất CSV')+'</div></div>'+
    (seen.length?'<div class="fd-legend">'+list.map((w,i)=>w.interest?'<span>'+hue(i)+esc(w.word)+'</span>':'').join('')+'</div><div class="fd-chart"></div>':'')+list.filter(w=>!w.interest).map(w=>'<p class="muted">“'+esc(w.word)+'”: không có số liệu'+(w.page?' cho bài “'+esc(w.page)+'”':' vì Wikipedia chưa có bài nào gần')+'. Thử từ khác hoặc đổi ngôn ngữ.</p>').join('')+'</section>'+
   '<div class="fd-words">'+list.map((w,i)=>w.interest?'<section class="panel"><h2>'+hue(i)+esc(w.word)+'</h2><small>Theo bài '+ext('https://'+w.lang+'.wikipedia.org/wiki/'+encodeURIComponent(w.page.replaceAll(' ','_')),w.page)+'</small>'+
     meter('Điểm cơ hội',w.score,w.desk.recent===null?'Gợi ý: 75% nhu cầu, 25% đang tăng. Chưa tính cạnh tranh.':'Gợi ý: 60% nhu cầu, 20% đang tăng, 20% còn ít kênh làm.')+meter('Nhu cầu',w.demand,whole(w.interest.now)+' người đọc mỗi ngày.')+'<p>Cạnh tranh trong 90 ngày: <strong>'+esc(rival(w))+'</strong> <small>('+(w.desk.recent===null?'tiêu đề trong kho là tiếng Anh, nên chỉ so được từ khóa tiếng Anh':'chỉ tính kênh đang theo dõi')+')</small></p>'+
     '<div class="actions"><button type="button" class="primary" data-act="create-word" data-id="'+esc(w.word)+'">Tạo video →</button>'+button('note',w.word,saved(w.word)||data.ideas.some(x=>x.title===w.word)?'✓ Đã lưu':'Lưu ý tưởng',data.ideas.some(x=>x.title===w.word)?' disabled':'')+ext('https://trends.google.com/trends/explore?q='+encodeURIComponent(w.word),'Google Trends')+ext('https://www.youtube.com/results?search_query='+encodeURIComponent(w.word),'YouTube')+'</div></section>':'').join('')+'</div>'+
   (seen.length?'<section class="panel"><h2>Thông số chi tiết</h2>'+table(['Từ khóa','Đọc/ngày, 30 ngày','Đọc/ngày, 1 năm','So tuần trước','So tháng trước','So cùng kỳ năm trước','Tuần cao nhất','Video đã làm','Kênh dẫn đầu chiếm'],seen.map(w=>[esc(w.word),whole(w.interest.now),whole(w.interest.year),change(w.interest.week),change(w.interest.month),change(w.interest.lastYear),w.interest.peak?whole(w.interest.peak.views)+' <small>'+day(w.interest.peak.from)+'</small>':'—',w.desk.videos??'—',w.desk.top===null?'—':w.desk.top+'% view']),'Thông số từng từ khóa')+'</section>':'')+
   list.map((w,i)=>w.interest?'<section class="panel"><h2>'+hue(i)+'Quanh “'+esc(w.word)+'”</h2>'+
     (w.related.length?'<h3>Đề tài liên quan</h3>'+table(['Đề tài','Đọc/ngày','So tuần trước','Video 90 ngày',''],w.related.filter(r=>r.perDay!==null).sort((a,b)=>b.perDay-a.perDay).slice(0,8).map(r=>[esc(r.word),whole(r.perDay),change(r.week),r.recent??'—',button('word',r.word,'Phân tích')]),'Đề tài liên quan'):'')+
     (w.interest.season?'<h3>Mùa trong năm</h3><p class="muted">100 là mức trung bình của cả năm, tính từ các năm đã có số liệu.</p>'+season(w.interest.season):'')+
     (w.desk.ids.length?'<h3>Video đã làm về từ này</h3><p>'+top(w.desk.ids)+'</p>':'')+'</section>':'').join('');
  if(seen.length)chart($('.fd-chart'),list);
 }
 function season(values){
  const most=Math.max(...values,100),H=110;
  return '<svg class="fd-season" viewBox="0 0 600 '+(H+46)+'" role="img" aria-label="Mức quan tâm theo tháng: '+values.map((v,i)=>'tháng '+(i+1)+' '+v).join(', ')+'">'+values.map((v,i)=>{const h=Math.max(2,v/most*H),x=i*50+9;return '<g><title>Tháng '+(i+1)+': '+v+'</title><rect class="fd-hit" x="'+i*50+'" y="0" width="50" height="'+(H+46)+'"/><path class="fd-bar" d="M'+x+' '+(H+20)+'v'+-(h-Math.min(4,h/2))+'q0 -4 4 -4h24q4 0 4 4v'+(h-Math.min(4,h/2))+'z"/><text x="'+(x+16)+'" y="'+(H+12-h)+'">'+v+'</text><text x="'+(x+16)+'" y="'+(H+38)+'">T'+(i+1)+'</text></g>'}).join('')+'</svg>';
 }
 function chart(box,list){
  // A year and more is drawn as weekly means, so the line stays readable.
  const step=range>=365?7:1,ends=list.filter(w=>w.interest).map(w=>Date.parse(w.start)+(w.daily.length-1)*DAY),end=Math.max(...ends),from=end-(range-1)*DAY,count=Math.floor(range/step);
  const value=(w,k)=>{const a=Math.round((end-(count-1-k)*step*DAY-Date.parse(w.start))/DAY),part=w.daily.slice(Math.max(0,a-step+1),Math.max(0,a+1));return part.length===step?part.reduce((x,y)=>x+y,0)/step:null};
  const lines=list.map((w,i)=>({w,i,points:w.interest?Array.from({length:count},(_,k)=>value(w,k)):null})).filter(l=>l.points);
  const W=Math.max(300,Math.min(1100,box.clientWidth||900)),H=W<600?220:280,L=54,R=12,T=12,B=28,peak=Math.max(1,...lines.flatMap(l=>l.points.filter(v=>v!==null))),raw=peak/4,p=10**Math.floor(Math.log10(raw)),unit=[1,2,2.5,5,10].map(x=>x*p).filter(Number.isInteger).find(x=>x>=raw)??1,most=unit*Math.ceil(peak/unit);
  const x=k=>L+k/Math.max(1,count-1)*(W-L-R),y=v=>T+(1-v/most)*(H-T-B),when=k=>end-(count-1-k)*step*DAY,label=t=>range>=365?new Date(t).toLocaleDateString('en-GB',{month:'2-digit',year:'numeric',timeZone:'UTC'}):new Date(t).toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',timeZone:'UTC'});
  const path=points=>{let d='',pen=false;points.forEach((v,k)=>{if(v===null){pen=false;return}d+=(pen?'L':'M')+x(k).toFixed(1)+' '+y(v).toFixed(1);pen=true});return d};
  const ticks=Array.from({length:Math.round(most/unit)+1},(_,n)=>n*unit),marks=(W<600?[0,2,4]:[0,1,2,3,4]).map(n=>Math.round(n*(count-1)/4));
  box.innerHTML='<div class="fd-plot"><svg viewBox="0 0 '+W+' '+H+'" role="img" tabindex="0" aria-label="Số người đọc mỗi ngày từ '+day(from)+' đến '+day(end)+'. Dùng phím mũi tên để xem từng mốc.">'+ticks.map(t=>'<line class="fd-line" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(t)+'" y2="'+y(t)+'"/><text class="fd-y" x="'+(L-8)+'" y="'+(y(t)+4)+'">'+short(t)+'</text>').join('')+marks.map((k,n)=>'<text class="fd-x'+(n===0?' first':n===marks.length-1?' last':'')+'" x="'+x(k)+'" y="'+(H-6)+'">'+label(when(k))+'</text>').join('')+lines.map(l=>'<path class="fd-path s'+(l.i+1)+'" d="'+path(l.points)+'"/>').join('')+'<line class="fd-cross" y1="'+T+'" y2="'+(H-B)+'" visibility="hidden"/>'+lines.map(l=>'<circle class="fd-dot s'+(l.i+1)+'" r="4.5" visibility="hidden"/>').join('')+'</svg><div class="fd-tip" role="status" hidden></div></div>'+
   '<details><summary>Xem dạng bảng</summary>'+table(['Ngày',...lines.map(l=>l.w.word)],Array.from({length:count},(_,k)=>count-1-k).filter((_,n)=>count<=60||n%Math.ceil(count/60)===0).map(k=>[day(when(k)),...lines.map(l=>whole(l.points[k]))]),'Số người đọc mỗi ngày')+'</details>';
  const svg=box.querySelector('svg'),tip=box.querySelector('.fd-tip'),cross=box.querySelector('.fd-cross'),dots=[...box.querySelectorAll('.fd-dot')];let at=count-1;
  const off=()=>{tip.hidden=true;for(const e of [cross,...dots])e.setAttribute('visibility','hidden')};
  const show=k=>{at=Math.max(0,Math.min(count-1,k));cross.setAttribute('x1',x(at));cross.setAttribute('x2',x(at));cross.setAttribute('visibility','visible');
   lines.forEach((l,n)=>{const v=l.points[at];dots[n].setAttribute('visibility',v===null?'hidden':'visible');if(v!==null){dots[n].setAttribute('cx',x(at));dots[n].setAttribute('cy',y(v))}});
   tip.innerHTML='<small>'+(step>1?'Tuần đến ':'')+day(when(at))+'</small>'+lines.map(l=>'<div>'+hue(l.i)+'<strong>'+whole(l.points[at])+'</strong> '+esc(l.w.word)+'</div>').join('');tip.hidden=false;
   const left=x(at)/W*svg.clientWidth;tip.style.left=Math.max(0,left>svg.clientWidth/2?left-tip.offsetWidth-12:left+12)+'px'};
  svg.onpointermove=e=>{const r=svg.getBoundingClientRect();show(Math.round(((e.clientX-r.left)/r.width*W-L)/(W-L-R)*(count-1)))};svg.onpointerleave=off;svg.onblur=off;svg.onfocus=()=>show(at);
  svg.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();show(at+d)}};
 }

 // ---- Kiếm tiền
 const inputs=[['rpm','RPM: $ mỗi 1.000 view','.1'],['perMonth','Video mỗi tháng','1'],['hours','Giờ làm mỗi video','.5'],['minutes','Phút xem trung bình mỗi view','.1'],['share','% view so với kênh đang theo dõi','.01'],['subsPer1000','Đăng ký mới mỗi 1.000 view','.1'],['subs','Người đăng ký hiện có','1'],['watched','Giờ xem trong 365 ngày qua','1']];
 const dollars=n=>(n<10?n.toLocaleString('vi-VN',{maximumFractionDigits:2}):whole(n))+' $',months=n=>n===0?'Đã đủ':!Number.isFinite(n)?'Chưa tới với nhịp này':n>120?'Hơn 10 năm':'Khoảng '+Math.ceil(n)+' tháng';
 function moneyPage(){
  const rule=data.rule;
  root.innerHTML='<section class="panel"><h2>Điều kiện bật kiếm tiền từ '+day(rule.from)+'</h2><p>Kênh mới cần <strong>'+whole(rule.subs)+' người đăng ký</strong>, cùng với <strong>'+whole(rule.hours)+' giờ xem</strong> video dài trong 365 ngày hoặc <strong>'+short(rule.shorts)+' view Shorts</strong> trong 90 ngày. '+ext(rule.source,'Xem trên YouTube')+'</p></section>'+
   '<section class="panel"><h2>Giả định của bạn</h2><p class="muted">'+(data.ownMoney?'Các số bạn đã nhập.':'Đây là số điền sẵn để thử, không phải số liệu của kênh bạn. Hãy sửa lại.')+' YouTube không công khai RPM của từng ngách. Giờ xem đã có được coi là rải đều trong năm và hết hạn dần.</p><form class="fd-money">'+inputs.map(([k,l,s])=>'<label>'+l+'<input name="'+k+'" type="number" step="'+s+'" min="0" required value="'+data.money[k]+'"></label>').join('')+'<button class="primary" type="submit">Tính lại</button></form>'+status+'</section><div data-money></div>';
  $('form').noValidate=true;
  $('form').onsubmit=async e=>{e.preventDefault();const b=$('form button');b.disabled=true;try{const v=Object.fromEntries(inputs.map(([k])=>[k,e.target.elements[k].value===''?NaN:Number(e.target.elements[k].value)]));data.money=(await post('/api/finder/money',v)).money;data.ownMoney=true;moneyPage();say('Đã lưu và tính lại.')}catch(x){say(x.message,true)}finally{b.disabled=false}};
  moneyTable();
 }
 function moneyTable(){
  const m=data.money,rule=data.rule,rows=data.niches.map(n=>({n,e:estimate(n.views,m,rule)})).filter(x=>x.e).sort((a,b)=>b.e.income-a.e.income),own=channel?.videos??[];
  const line=(label,have,goal)=>'<div class="fd-meter"><span>'+label+' <strong>'+whole(have)+' / '+whole(goal)+'</strong></span><meter min="0" max="'+goal+'" value="'+Math.min(have,goal)+'"></meter></div>';
  $('[data-money]').innerHTML='<section class="panel"><h2>Chọn ngách</h2><p class="muted">Ước tính từ giả định ở trên và view thường của các kênh đang theo dõi. Cùng một RPM cho mọi ngách, nên thứ hạng ở đây là theo view. Đây không phải thu nhập thật, và chỉ có tiền sau khi kênh đủ điều kiện ở trên.</p>'+table(['Ngách','$ mỗi tháng','$ mỗi giờ làm','View mỗi video','Đủ điều kiện sau','Kênh làm','Video vượt ×'+data.standsOut],rows.map(({n,e})=>[esc(n.name),dollars(e.income),dollars(e.perHour),short(e.each),months(e.months),n.channels,n.out+'/'+n.measured]),'Ước tính theo ngách')+'</section>'+
   '<section class="panel"><h2>Kênh của tôi</h2>'+line('Người đăng ký',m.subs,rule.subs)+line('Giờ xem 365 ngày',m.watched,rule.hours)+'<p class="muted">Hai số này do bạn nhập, lấy trong YouTube Studio, mục Kiếm tiền.</p>'+(own.length?table(['Video','View','Tăng'],own.map(v=>[ext(youtube(v.id),v.title),whole(v.views),Number.isFinite(v.gained)?(v.gained>0?'+':'')+whole(v.gained):'—']),'Video trên kênh'):'<p>Chưa đọc được video nào của kênh.</p>')+'</section>';
 }

 // ---- Đã lưu
 function savedPage(){
  root.innerHTML='<section class="panel"><h2>Sổ ý tưởng · '+data.ideas.length+'</h2><form class="toolbar" data-note><input name="title" required maxlength="160" placeholder="Ghi nhanh một ý tưởng video" aria-label="Ý tưởng"><button type="submit">Lưu</button></form>'+status+(data.ideas.length?data.ideas.map(i=>'<div class="episode fd-row"><div>'+(i.kind==='video'?'<a href="'+youtube(i.id)+'" target="_blank" rel="noopener noreferrer">'+viFirst(i.title)+'</a>'+original(i.title)+'<small>'+esc(i.channel)+' · '+short(i.views)+' view · '+times(i.times)+' so với kênh</small>':'<strong>'+esc(i.title)+'</strong><small>Lưu ngày '+here(i.at)+'</small>')+'</div><div class="actions"><button type="button" class="primary" data-act="create-idea" data-id="'+esc(i.id)+'">Tạo video →</button>'+button('drop',i.id,'Xóa')+'</div></div>').join(''):'<p class="muted">Chưa có ý tưởng nào. Bấm “Lưu ý tưởng” ở một video hoặc từ khóa.</p>')+'</section>'+
   '<section class="panel"><h2>Đối thủ · '+data.channels.length+' kênh</h2><form class="toolbar" data-follow><input name="link" required maxlength="300" placeholder="Dán link kênh hoặc link một video của kênh đó" aria-label="Link kênh hoặc video"><button type="submit">Theo dõi</button></form><p class="fd-say" data-beside role="status"></p>'+table(['Kênh','View thường','Đăng 30 ngày','Video vượt ×'+data.standsOut,''],data.channels.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>[ext('https://www.youtube.com/channel/'+c.id,c.name),short(c.views),c.month??'—',c.measured?c.out+'/'+c.measured:'—',button('of',c.id,'Xem video')+' '+button('unfollow',c.id,'Bỏ theo dõi')]),'Đối thủ')+'</section>'+
   '<section class="panel"><h2>Từ khóa đã phân tích · '+data.library.length+'</h2>'+(data.library.length?table(['Từ khóa','Ngôn ngữ','Đọc/ngày','Ngày xem',''],data.library.map(w=>[esc(w.word),esc(data.editions.find(([l])=>l===w.lang)?.[1]??w.lang),whole(w.now),here(w.at),button('again',w.lang+':'+w.word,'Mở lại')]),'Từ khóa đã phân tích'):'<p class="muted">Chưa phân tích từ nào.</p>')+'</section>';
  $('[data-note]').onsubmit=async e=>{e.preventDefault();try{data.ideas=(await post('/api/finder/idea',{title:e.target.elements.title.value})).ideas;savedPage();say('Đã lưu.')}catch(x){say(x.message,true)}};
  $('[data-follow]').onsubmit=async e=>{e.preventDefault();const f=e.target,note=t=>{const b=$('[data-beside]');if(b)b.textContent=t};f.elements[1].disabled=true;note('Đang tìm kênh…');try{const {name}=await post('/api/breakouts/follow',{link:f.elements.link.value});data=await get('/api/finder');if(root.isConnected){savedPage();$('[data-beside]').textContent='Đã theo dõi '+name+'. Số liệu sẽ có sau ít phút.'}}catch(x){note(x.message);f.elements[1].disabled=false}};
 }

 const go=(next,change)=>{change();return open(next)};
 const acts={
  part:id=>{part=id;videosPage()},more:()=>{shown+=PAGE;videoList()},clear:()=>{filter.like='';filter.channel='';shown=PAGE;videoList()},
  like:id=>{filter.like=id;shown=PAGE;videoList();$('[data-list]').scrollIntoView({block:'start'})},
  channels:id=>{const v=video(id),near=data.channels.filter(c=>c.id!==v.channelId).map(c=>({c,score:c.niches.filter(n=>v.niches.includes(n)).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score||(b.c.perDay??0)-(a.c.perDay??0)).slice(0,6).map(x=>ext('https://www.youtube.com/channel/'+x.c.id,x.c.name));
   const box=root.querySelector('[data-act="channels"][data-id="'+CSS.escape(id)+'"]').closest('.fd-card');box.querySelector('.fd-near')?.remove();box.insertAdjacentHTML('beforeend','<p class="fd-near" role="status">'+(near.length?'Kênh cùng ngách: '+near.join(' · '):'Chưa thấy kênh nào cùng ngách trong danh sách theo dõi.')+'</p>')},
  of:id=>go('videos',()=>{part='video';filter={...blank(),times:'0',days:'0',channel:id};shown=PAGE}),niche:id=>{part='video';filter={...blank(),times:'0',days:'0',niche:id};shown=PAGE;videosPage()},
  hide:async id=>{data.hidden=(await post('/api/finder/hide',{id})).hidden;videoList()},unhide:async()=>{for(const id of [...data.hidden])data.hidden=(await post('/api/finder/hide',{id,hide:false})).hidden;videoList()},
  idea:async(id,b)=>{data.ideas=(await post('/api/finder/idea',{video:id})).ideas;b.textContent='✓ Đã lưu';b.disabled=true},note:async(id,b)=>{data.ideas=(await post('/api/finder/idea',{title:id})).ideas;b.textContent='✓ Đã lưu';b.disabled=true},
  drop:async id=>{data.ideas=(await post('/api/finder/idea',{remove:id})).ideas;savedPage();say('Đã xóa.')},
  create:id=>create(video(id)),'create-word':id=>create({title:id}),'create-idea':id=>{const i=data.ideas.find(x=>x.id===id);create(i.kind==='video'?{id:i.id,title:i.title,channel:i.channel}:{title:i.title})},
  range:id=>{range=+id;for(const b of root.querySelectorAll('[data-act=range]'))b.setAttribute('aria-pressed',String(b.dataset.id===id));chart($('.fd-chart'),found.words)},
  // A comma parts two keywords, so it leaves a name such as “Washington, D.C.”.
  word:(id,b)=>{if(asking){say(later);return $('[data-say]').scrollIntoView({block:'center'})}const f=$('form');typed=id.replaceAll(',',' ');if(b.closest('[data-hot]'))lang=hotGeo==='VN'?'vi':lang==='vi'?'en':lang;f.elements.words.value=typed;f.elements.lang.value=lang;return analyse()},
  again:id=>asking?say(later):go('words',()=>{const i=id.indexOf(':');lang=id.slice(0,i);typed=id.slice(i+1);found=null}).then(()=>document.querySelector('#finder form')?.requestSubmit()),
  unfollow:async id=>{const name=data.channels.find(c=>c.id===id).name;await post('/api/breakouts/unfollow',{id});data=await get('/api/finder');savedPage();$('[data-beside]').textContent='Đã bỏ '+name+'.'},
  'csv-videos':()=>download('video-noi-bat.csv',[['Tiêu đề','Tiếng Việt','Kênh','Ngày đăng','View','View/ngày','So với kênh','Hạng trong kênh','Link'],...chosen(data,filter,vietnamese).map(v=>[v.title,vietnamese(v.title),v.channel,v.publishedAt.slice(0,10),v.views,v.perDay,v.times,v.rank+' / '+v.of,youtube(v.id)])]),
  'csv-words':()=>download('tu-khoa.csv',[['Từ khóa','Ngày','Người đọc Wikipedia'],...found.words.flatMap(w=>w.daily.map((v,i)=>[w.word,new Date(Date.parse(w.start)+i*DAY).toISOString().slice(0,10),v]))])
 };
 root.onclick=async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const {act,id}=b.dataset;try{await acts[act](id,b);
  // A redrawn page keeps the keyboard where it was.
  if(root.isConnected&&document.activeElement===document.body)(root.querySelector('[data-act="'+act+'"][data-id="'+CSS.escape(id)+'"]:not(:disabled)')??root.querySelector('[data-list] [data-act]')??root.querySelector('[data-act]'))?.focus({preventScroll:true})}catch(x){say(x.message,true);$('[data-say]')?.scrollIntoView({block:'nearest'})}};
 ({videos:videosPage,words:wordsPage,money:moneyPage,saved:savedPage})[tab]();
}
