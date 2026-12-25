import assert from 'node:assert/strict';
import test from 'node:test';
import {findNiches,rankNiches} from './niches.mjs';

const now = Date.parse('2026-03-10T00:00:00Z');
const observedAt = new Date(now).toISOString();
const input = {
  queries:'ancient history',source:'youtube',region:'US',language:'en',format:'medium',
  days:90,maxAge:180,maxSubs:50000,maxVideos:50,minViews:100000,minRatio:5,repeats:3
};
const video = (id,channelId,extra={}) => ({
  id,channelId,channel:channelId,title:'Roman soldier',views:100000,subs:20000,total:40,
  publishedAt:observedAt,created:'2026-01-01T00:00:00Z',...extra
});

test('three different hits from one eligible channel outrank one-off hits',()=>{
  const first = video('1','a');
  const groups = [
    {query:'duplicate',videos:[first,first,first,video('2','b')]},
    {query:'repeat',videos:[first,video('2','a'),video('3','a')]},
    {query:'excluded',videos:[video('4','b',{subs:null}),video('5','c',{subs:0}),
      video('6','d',{total:51}),video('7','e',{created:'2024-12-01'}),video('8','f',{subs:20001})]}
  ];
  const results = rankNiches(groups,input,now);
  assert.deepEqual(results.map(r=>[r.query,r.recurring,r.channels,r.rows.length]),
    [['repeat',1,1,3],['duplicate',0,2,2],['excluded',0,0,0]]);
  assert.deepEqual(results[0].related,[]);
  assert.deepEqual(results[1].related,[{term:'roman soldier',channels:2}]);
  assert.equal(results[0].rows[0].ratio,5);
});

test('saved feeds work offline and preserve the actual observation date',async()=>{
  const date = '2026-03-02T00:00:00Z';
  const feedVideo = {id:'01234567890',title:'Ancient Roman History',publishedAt:date,views:123456};
  const report = await findNiches({...input,source:'saved',queries:'history ancient, HISTORY ancient'},{
    now,channels:[{id:'a',name:'History'}],feeds:{a:{observedAt:date,items:[
      feedVideo,{...feedVideo,id:'11234567890',views:null},{...feedVideo,id:'21234567890',publishedAt:'2020-01-01'}
    ]}},request:()=>assert.fail('No network allowed')
  });
  assert.equal(report.results.length,1);
  assert.deepEqual(report.results[0].rows.map(v=>[v.id,v.observedAt,v.ratio]),[[feedVideo.id,date,null]]);
});

test('batch metadata and exclude the subject and short uploads from its baseline',async()=>{
  const ids = Array.from({length:6},(_,i)=>String(i).padStart(11,'0'));
  const request = async (url,options)=>{
    assert.equal(options.headers['X-Goog-Api-Key'],'fixture');
    assert(!url.href.includes('fixture'));
    const resource = url.pathname.split('/').pop();
    let items;
    if (resource==='search') {
      assert.equal(url.searchParams.get('videoDuration'),'medium');
      items = [{id:{videoId:ids[0]}},{id:{videoId:ids[0]}}];
    } else if (resource==='channels') {
      items = [{id:'a',snippet:{title:'Studio',publishedAt:'2026-01-01'},
        statistics:{subscriberCount:'15000',videoCount:'10'},contentDetails:{relatedPlaylists:{uploads:'u'}}}];
    } else if (resource==='playlistItems') {
      items = ids.map(videoId=>({contentDetails:{videoId}}));
    } else {
      assert.equal(resource,'videos');
      items = url.searchParams.get('id').split(',').map(id=>({
        id,snippet:{channelId:'a',publishedAt:observedAt,title:'Historical story'},
        contentDetails:{duration:id===ids[5]?'PT30S':'PT8M'},
        statistics:{viewCount:String([120000,10000,20000,40000,50000,900000][Number(id)])}
      }));
    }
    return {ok:true,json:async()=>({items})};
  };
  const report = await findNiches(input,{now,key:'fixture',request});
  const {rows} = report.results[0];
  assert.equal(rows.length,1);
  assert.equal(rows[0].peers,4);
  assert.equal(rows[0].outlier,4);
  assert(!JSON.stringify(report).includes('fixture'));
});

test('reject invalid requests and avoid surfacing upstream request details',async()=>{
  await assert.rejects(findNiches({...input,queries:'a,b,c,d,e,f'},{now}),/1–5/);
  await assert.rejects(findNiches({...input,maxAge:-1},{now}),/maxAge/);
  await assert.rejects(findNiches(input,{now}),/YOUTUBE_API_KEY/);
  await assert.rejects(findNiches(input,{now,key:'fixture',request:async()=>({
    ok:false,status:403,json:async()=>({error:{errors:[{reason:'quotaExceeded'}]}})
  })}),/hạn mức/);
});
