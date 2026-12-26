// Keep the latest search in this tab across Studio navigation. No credentials or metrics in localStorage.
let last = null;

export function mountNiches(root,{ready,post,esc,ext,edit}) {
  let pending = false;
  const defaults = {source:ready?'youtube':'saved',queries:ready?'animated history, life as a soldier, ancient survival':'history, war, economy',
    region:'US',language:'en',format:'medium',days:90,maxSubs:50000,maxAge:180,maxVideos:50,
    minViews:ready?100000:0,minRatio:5,repeats:3};
  if (last && Date.now()-Date.parse(last.report.observedAt)>3600000) last = null;
  const values = {...defaults,...last?.input};
  const fields = [
    ['days','Số ngày gần đây',1,365],['minViews','Lượt xem tối thiểu',0,100000000000],
    ['repeats','Số video để ưu tiên kênh',2,10],['maxSubs','Đăng ký tối đa',0,1000000000],
    ['maxAge','Tuổi kênh tối đa (ngày)',0,36500],['maxVideos','Video công khai tối đa',0,1000000],
    ['minRatio','Lượt xem / đăng ký tối thiểu',0,10000]
  ];
  root.innerHTML = '<h2>Tìm ngách YouTube</h2>'+
    '<p class="muted">So sánh tối đa 5 cụm từ. Ưu tiên ngách có nhiều kênh đạt ngưỡng qua nhiều video.</p>'+
    '<form><div class="row"><label>Nguồn<select name="source"><option value="youtube">Tìm trên YouTube</option><option value="saved">Kênh đang theo dõi</option></select></label>'+
    '<label>Cụm từ, cách nhau bằng dấu phẩy<input name="queries" required maxlength="700" placeholder="animated history, ancient survival"></label></div>'+
    '<p data-help class="muted"></p><div class="grid">'+
    '<label>Mã quốc gia<input name="region" required pattern="[a-zA-Z]{2}" maxlength="2"></label>'+
    '<label>Mã ngôn ngữ<input name="language" required pattern="[a-zA-Z]{2}" maxlength="2"></label>'+
    '<label>Thời lượng<select name="format"><option value="short">Dưới 4 phút</option><option value="medium">4–20 phút</option><option value="long">Trên 20 phút</option></select></label>'+
    fields.map(([name,label,min,max])=>'<label>'+label+'<input required type="number" name="'+name+'" min="'+min+'" max="'+max+'"></label>').join('')+
    '</div><div class="actions"><button class="primary" type="submit">Tìm ngách</button>'+
    '<button type="button" data-relax>Nới bộ lọc</button><small>Đặt 0 để bỏ giới hạn tương ứng.</small></div></form>'+
    '<p role="status"></p><div data-results></div>';
  const form = root.querySelector('form'), controls = form.elements;
  const status = root.querySelector('[role=status]'), results = root.querySelector('[data-results]');
  for (const [name,value] of Object.entries(values)) controls.namedItem(name).value = value;
  const submit = form.querySelector('[type=submit]');
  function mode() {
    const online = controls.source.value === 'youtube';
    for (const name of ['region','language','format','maxSubs','maxAge','maxVideos','minRatio']) {
      controls.namedItem(name).closest('label').hidden = !online;
      controls.namedItem(name).disabled = !online;
    }
    root.querySelector('[data-help]').textContent = !online
      ? 'Tìm theo từ trong tiêu đề. Bấm Cập nhật ở phần Video bùng nổ để lấy video mới.'
      : ready ? 'Mỗi cụm dùng một lượt tìm kiếm API, tối đa 50 video. Quốc gia và ngôn ngữ định hướng kết quả, không xác định nơi ở của khán giả.'
      : 'Đặt YOUTUBE_API_KEY trong môi trường chạy Studio rồi khởi động lại. Có thể dùng Kênh đang theo dõi khi chưa có khóa.';
    submit.disabled = pending || (online && !ready);
  }
  controls.source.onchange = () => {
    controls.minViews.value = controls.source.value === 'saved' ? 0 : 100000;
    mode();
  };
  form.querySelector('[data-relax]').onclick = () => {
    for (const name of ['minViews','maxAge','maxVideos','minRatio','maxSubs']) controls.namedItem(name).value = 0;
    controls.repeats.value = 2;
  };
  const fmt = n => n.toLocaleString('vi-VN',{maximumFractionDigits:1});
  function display({report,input}) {
    const online = report.source === 'youtube';
    const when = new Date(report.observedAt).toLocaleString('vi-VN');
    const criteria = online ? [input.format==='medium'?'4–20 phút':input.format==='short'?'Dưới 4 phút':'Trên 20 phút',
      Number(input.maxSubs)?'≤ '+fmt(Number(input.maxSubs))+' đăng ký':'',
      Number(input.maxAge)?'Tuổi kênh ≤ '+fmt(Number(input.maxAge))+' ngày':'',
      Number(input.maxVideos)?'≤ '+fmt(Number(input.maxVideos))+' video':'',
      Number(input.minRatio)?'Lượt xem ≥ '+fmt(Number(input.minRatio))+'× số đăng ký':''].filter(Boolean).join(' · ') : '';
    results.innerHTML = '<hr><h3>Kết quả · '+(online?'YouTube '+esc(input.region)+' / '+esc(input.language):'Kênh đang theo dõi')+' · '+esc(when)+'</h3>'+
      '<p class="muted">'+esc(input.days)+' ngày · Từ '+fmt(Number(input.minViews))+' lượt xem · Xếp theo số kênh có ít nhất '+esc(input.repeats)+' video đạt, rồi theo tổng số kênh và video đạt trong mẫu.</p>'+
      (online?'<p class="muted">'+esc(criteria)+'</p>':'')+
      report.warnings.map(w=>'<p>'+esc(w)+'</p>').join('')+
      (online?'<p class="muted">Hệ số vượt trội so với trung vị của ít nhất 4 video khác cùng kênh, cùng khoảng thời lượng, đăng cách tối đa 30 ngày. Xét 25 video mới nhất ở tối đa 12 kênh. Số đăng ký có thể được làm tròn. Đây là mẫu tìm kiếm, không phải dự báo lượt xem.</p>':'')+
      report.results.map((g,i)=>{
        const link = 'https://www.youtube.com/results?search_query='+encodeURIComponent(g.query);
        const trends = 'https://trends.google.com/trends/explore?gprop=youtube&geo='+(online?encodeURIComponent(input.region):'')+'&q='+encodeURIComponent(g.query);
        return '<details '+(i===0?'open':'')+'><summary>'+(i+1)+'. '+esc(g.query)+' · '+g.recurring+' kênh có ≥ '+esc(input.repeats)+' video đạt · '+g.channels+' kênh · '+g.rows.length+'/'+g.sampled+' video đạt</summary>'+
          '<div class="actions">'+ext(link,'Mở YouTube')+' · '+ext(trends,'Google Trends')+
          (g.rows.length?'<button data-draft="'+i+'">Soạn đề tài từ ngách này</button>':'')+'</div>'+
          (g.related.length?'<div class="actions"><small>Cụm từ lặp lại trong tiêu đề</small>'+
            g.related.map(l=>'<button type="button" data-next="'+esc(l.term)+'">'+esc(l.term)+' · '+l.channels+' kênh</button>').join('')+'</div>':'')+
          (g.rows.length?'<div class="press-list">'+g.rows.map(v=>{
            const video = 'https://www.youtube.com/watch?v='+encodeURIComponent(v.id);
            const channel = 'https://www.youtube.com/channel/'+encodeURIComponent(v.channelId);
            return '<div class="episode"><div>'+ext(video,v.title)+'<br>'+ext(channel,v.channel)+
              (v.hits >= Number(input.repeats)?' <span class="tag">'+v.hits+' video đạt</span>':'')+
              '<small> · '+esc(v.publishedAt.slice(0,10))+(online?' · '+(v.subs===null?'Ẩn đăng ký':fmt(v.subs)+' đăng ký')+
              (v.total===null?'':' · '+fmt(v.total)+' video')+(v.created?' · Tạo '+esc(v.created.slice(0,10)):''):
              ' · Ghi nhận '+esc(v.observedAt.slice(0,10)))+'</small></div><div><strong>'+fmt(v.views)+' lượt xem</strong>'+
              (v.ratio===null?'':'<br><small>'+fmt(v.ratio)+'× số đăng ký</small>')+
              (v.outlier!=null?'<br><span class="tag">'+fmt(v.outlier)+'× trung vị '+fmt(v.baseline)+' ('+v.peers+' video)</span>':'')+'</div></div>';
          }).join('')+'</div>':'<p>Chưa có video đạt ngưỡng. Thử nới bộ lọc hoặc đổi cụm từ.</p>')+'</details>';
      }).join('');
    results.querySelectorAll('[data-next]').forEach(button=>button.onclick=()=>{
      controls.queries.value = button.dataset.next;
      controls.queries.focus();
      controls.queries.scrollIntoView({block:'center'});
      status.textContent = 'Đã điền cụm từ gợi ý. Bấm Tìm ngách để khảo sát tiếp.';
    });
    results.querySelectorAll('[data-draft]').forEach(button=>button.onclick=()=>{
      const group = report.results[Number(button.dataset.draft)];
      const seen = new Set(), evidence = [];
      for (const v of group.rows) {
        if (seen.has(v.channelId)) continue;
        seen.add(v.channelId);
        evidence.push({platform:'YouTube',url:'https://www.youtube.com/watch?v='+v.id,
          title:v.title.slice(0,300),eventDate:v.publishedAt.slice(0,10),observedAt:v.observedAt,
          note:'Tham khảo cách chọn góc kể của '+v.channel+'. Cần kiểm chứng nội dung độc lập.'});
        if (evidence.length === 5) break;
      }
      edit({title:group.query,period:'',kind:'YouTube / '+group.query.slice(0,65),content:'',ratings:{},evidence});
    });
  }
  mode();
  if (last) display(last);
  form.onsubmit = async e => {
    e.preventDefault();
    if (pending) return;
    const input = Object.fromEntries(new FormData(form));
    input.region = controls.region.value.toUpperCase();
    input.language = controls.language.value.toLowerCase();
    for (const [name] of fields) if (!(name in input)) input[name] = controls.namedItem(name).value;
    pending = true;
    for (const el of form.elements) el.disabled = true;
    last = null;
    results.replaceChildren();
    status.textContent = 'Đang tìm video và đối chiếu các kênh…';
    try {
      const report = await post('/api/research/niches',input);
      last = {report,input};
      status.textContent = '';
      display(last);
    } catch (err) {
      status.textContent = err.message;
    } finally {
      pending = false;
      for (const el of form.elements) el.disabled = false;
      mode();
    }
  };
}
