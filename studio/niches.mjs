import {insist} from './core.mjs';

const day = 86400000;
const idOK = id => typeof id === 'string' && /^[\w-]{11}$/.test(id);
const count = n => /^\d+$/.test(n) && Number.isSafeInteger(Number(n)) ? Number(n) : null;

function duration(iso) {
  const m = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  return m ? (+m[1] || 0)*86400 + (+m[2] || 0)*3600 + (+m[3] || 0)*60 + (+m[4] || 0) : 0;
}

function median(views) {
  if (views.length < 4) return null;
  views.sort((a,b) => a-b);
  return (views[Math.floor((views.length-1)/2)] + views[Math.floor(views.length/2)]) / 2;
}

const normalize = s => s.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();

// A repeated phrase is a lead for the next search, not proof of demand.
function relatedPhrases(query, rows) {
  const phrases = new Map();
  const filler = /^(?:a|an|and|are|at|by|for|from|how|in|is|it|of|on|or|the|this|to|what|why|with|you|và|của|có|là|các|những|một|cho|khi|với|tại|shorts?|youtube|video|official|full|hd|part|ep|episode|\d+)$/u;
  for (const row of rows) {
    const words = normalize(row.title).match(/[\p{L}\p{M}\d]+/gu) || [];
    for (let start=0; start<words.length-1; start++) {
      if (filler.test(words[start])) continue;
      for (const size of [2,3]) {
        const end = start+size-1;
        if (end >= words.length || filler.test(words[end])) continue;
        const term = words.slice(start,end+1).join(' ');
        if (query.includes(term) || term.length > 100) continue;
        if (!phrases.has(term)) phrases.set(term,new Set());
        phrases.get(term).add(row.channelId);
      }
    }
  }
  const leads = [];
  for (const [term,owners] of [...phrases].sort((a,b) => b[1].size-a[1].size || b[0].length-a[0].length)) {
    if (owners.size < 2 || leads.length === 5) break;
    if (!leads.some(l => l.term.includes(term) || term.includes(l.term))) leads.push({term,channels:owners.size});
  }
  return leads;
}

// Count distinct channels, not just hits from a single prolific publisher.
export function rankNiches(groups, filters, now) {
  const {maxSubs, maxAge, maxVideos, minViews, minRatio, repeats} = filters;
  const results = groups.map(({query, videos}) => {
    const matches = new Map();
    for (const v of videos) {
      if (matches.has(v.id) || v.views < minViews) continue;
      if (maxSubs && (v.subs === null || v.subs > maxSubs)) continue;
      if (maxAge && !(Date.parse(v.created) <= now && Date.parse(v.created) >= now - maxAge * day)) continue;
      if (maxVideos && (v.total === null || v.total > maxVideos)) continue;
      const ratio = v.subs > 0 ? v.views / v.subs : null;
      if (minRatio && (ratio === null || ratio < minRatio)) continue;
      matches.set(v.id, {...v, ratio});
    }
    const rows = [...matches.values()].sort((a,b) => b.views-a.views);
    const byChannel = new Map();
    for (const v of rows) byChannel.set(v.channelId, (byChannel.get(v.channelId) || 0)+1);
    for (const v of rows) v.hits = byChannel.get(v.channelId);
    return {query, sampled:videos.length, rows, related:relatedPhrases(query,rows), channels:byChannel.size,
      recurring:[...byChannel.values()].filter(n => n >= repeats).length};
  });
  return results.sort((a,b) => b.recurring-a.recurring || b.channels-a.channels || b.rows.length-a.rows.length);
}

export async function findNiches(body, {key, feeds, channels, now=Date.now(), request=fetch}) {
  const {source, region, language, format} = body;
  insist(source === 'youtube' || source === 'saved', 'Nguồn không hợp lệ.');
  insist(typeof body.queries === 'string' && body.queries.length <= 700, 'Kiểm tra từ khóa.');
  const queries = [...new Set(body.queries.split(/[\n,]/).map(normalize).filter(Boolean))];
  insist(queries.length && queries.length <= 5 && queries.every(q => q.length <= 100), 'Nhập 1–5 cụm từ, mỗi cụm tối đa 100 ký tự.');
  const filters = {};
  for (const [name,min,max] of [
    ['days',1,365], ['maxSubs',0,1000000000], ['maxAge',0,36500],
    ['maxVideos',0,1000000], ['minViews',0,100000000000], ['minRatio',0,10000], ['repeats',2,10]
  ]) {
    const value = /^\d+$/.test(String(body[name])) ? Number(body[name]) : NaN;
    insist(Number.isSafeInteger(value) && value >= min && value <= max, 'Kiểm tra bộ lọc '+name+'.');
    filters[name] = value;
  }
  const after = now - filters.days * day;
  const warnings = [];
  const observedAt = new Date(now).toISOString();
  const finish = groups => ({source,observedAt,warnings,results:rankNiches(groups,filters,now)});

  if (source === 'saved') {
    Object.assign(filters,{maxSubs:0,maxAge:0,maxVideos:0,minRatio:0});
    const pool = [];
    for (const c of channels) {
      const feed = feeds?.[c.id];
      if (!feed?.observedAt) continue;
      for (const v of feed.items || []) {
        const time = Date.parse(v.publishedAt);
        if (!v.title || !(time >= after && time <= now) || !idOK(v.id) || !Number.isSafeInteger(v.views)) continue;
        pool.push({id:v.id,title:v.title,channelId:c.id,channel:c.name,views:v.views,
          publishedAt:v.publishedAt,observedAt:feed.observedAt,subs:null,total:null,created:null});
      }
    }
    warnings.push('Chỉ tìm trong tiêu đề video đã lưu của các kênh đang theo dõi. Nguồn này thiếu dữ liệu kênh và thời lượng. Xem ngày ghi nhận ở từng video.');
    if (!pool.length) warnings.push('Bấm Cập nhật ở phần Video bùng nổ hoặc tăng khoảng thời gian.');
    return finish(queries.map(query => ({query,videos:pool.filter(v => query.split(' ').every(w => normalize(v.title).includes(w)))})));
  }

  insist(key, 'Cần đặt YOUTUBE_API_KEY rồi khởi động lại Studio, hoặc chọn Kênh đang theo dõi.');
  insist(/^[A-Z]{2}$/.test(region) && /^[a-z]{2}$/.test(language), 'Kiểm tra quốc gia và ngôn ngữ.');
  insist(['short','medium','long'].includes(format), 'Chọn khoảng thời lượng.');
  const signal = AbortSignal.timeout(60000);
  async function list(resource, params) {
    const url = new URL('https://www.googleapis.com/youtube/v3/'+resource);
    url.search = new URLSearchParams(params);
    try {
      const response = await request(url,{headers:{'X-Goog-Api-Key':key},redirect:'error',
        signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.items)) {
        if (response.status === 429 || /quota|limit/i.test(data.error?.errors?.[0]?.reason || '')) {
          return {error:'Đã chạm hạn mức YouTube. Thử lại sau hoặc dùng Kênh đang theo dõi.'};
        }
        return {error:'YouTube từ chối yêu cầu ('+response.status+'). Kiểm tra khóa, YouTube Data API v3 và bộ lọc.'};
      }
      return {items:data.items};
    } catch {
      return {error:'Không đọc được dữ liệu YouTube. Kiểm tra mạng và thử lại.'};
    }
  }
  async function get(resource,params) {
    const result = await list(resource,params);
    insist(!result.error,result.error);
    return result.items;
  }
  async function batches(resource,ids,part) {
    const items = [];
    for (let i=0;i<ids.length;i+=50) {
      items.push(...await get(resource,{part,id:ids.slice(i,i+50).join(',')}));
    }
    return items;
  }
  const searches = [];
  for (const query of queries) {
    const hits = await get('search',{part:'snippet',type:'video',q:query,order:'relevance',
      regionCode:region,relevanceLanguage:language,videoDuration:format,maxResults:50,
      publishedAfter:new Date(after).toISOString()});
    searches.push({query,ids:[...new Set(hits.map(h => h.id?.videoId).filter(idOK))]});
  }
  const ids = [...new Set(searches.flatMap(g => g.ids))];
  const metadata = 'snippet,contentDetails,statistics';
  const fits = v => {
    if (!v.snippet?.channelId || !v.snippet.title) return false;
    const seconds = duration(v.contentDetails?.duration);
    return seconds > 0 && (format === 'short' ? seconds < 240 : format === 'medium' ? seconds >= 240 && seconds <= 1200 : seconds > 1200)
      && v.snippet?.liveBroadcastContent !== 'live' && v.snippet?.liveBroadcastContent !== 'upcoming'
      && count(v.statistics?.viewCount) !== null;
  };
  const videos = (await batches('videos',ids,metadata)).filter(v => fits(v) &&
    Date.parse(v.snippet.publishedAt) >= after && Date.parse(v.snippet.publishedAt) <= now);
  const channelIds = [...new Set(videos.map(v => v.snippet.channelId))];
  const owners = new Map((await batches('channels',channelIds,metadata)).map(c => [c.id,c]));
  const pool = new Map();
  for (const v of videos) {
    const c = owners.get(v.snippet.channelId);
    if (!c?.snippet?.title) continue;
    const stats = c.statistics || {};
    pool.set(v.id,{id:v.id,title:v.snippet.title,channelId:c.id,channel:c.snippet.title,
      views:count(v.statistics.viewCount),publishedAt:v.snippet.publishedAt,observedAt,
      subs:stats.hiddenSubscriberCount ? null : count(stats.subscriberCount),
      created:c.snippet.publishedAt,total:count(stats.videoCount)});
  }
  const report = finish(searches.map(s => ({query:s.query,videos:s.ids.map(id => pool.get(id)).filter(Boolean)})));
  if (videos.length < ids.length || pool.size < videos.length) warnings.push('Đã bỏ video thiếu dữ liệu, ngoài bộ lọc thời gian hoặc đang phát trực tiếp.');

  // Bound quota. Sample one channel per query each round rather than exhausting the first query.
  const queues = report.results.map(g => [...new Set(g.rows.map(v => v.channelId))]);
  const selected = new Set();
  while (queues.some(q => q.length) && selected.size < 12) {
    for (const q of queues) if (q.length && selected.size < 12) selected.add(q.shift());
  }
  try {
    const uploadIds = new Set();
    for (const id of selected) {
      const playlistId = owners.get(id).contentDetails?.relatedPlaylists?.uploads;
      if (!playlistId) continue;
      const result = await list('playlistItems',{part:'contentDetails',playlistId,maxResults:25});
      if (result.error) {warnings.push(result.error);break}
      for (const item of result.items) if (idOK(item.contentDetails?.videoId)) uploadIds.add(item.contentDetails.videoId);
    }
    const existing = new Set(videos.map(v => v.id));
    const missing = [...uploadIds].filter(id => !existing.has(id));
    const recent = [...videos.filter(v => uploadIds.has(v.id)),...(await batches('videos',missing,metadata)).filter(fits)];
    for (const group of report.results) {
      for (const v of group.rows) {
        const peers = recent.filter(p => p.id !== v.id && p.snippet.channelId === v.channelId &&
          Math.abs(Date.parse(p.snippet.publishedAt)-Date.parse(v.publishedAt)) <= 30*day);
        const base = median(peers.map(p => Number(p.statistics.viewCount)));
        if (base > 0) {
          v.baseline = base;
          v.peers = peers.length;
          v.outlier = v.views / base;
        }
      }
    }
  } catch (err) {
    warnings.push('Chưa so sánh được với các video khác trên kênh. '+err.message);
  }
  return report;
}
