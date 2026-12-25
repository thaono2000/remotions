import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {briefFor,validateBrief} from './daily-news.mjs';
import {answer,loadVi,pending,storyProblem,translate,viDesk,withStory} from './topic-vi.mjs';

const studio=fs.mkdtempSync(path.join(os.tmpdir(),'rs-topic-vi-test-'));
const save=(name,value)=>fs.writeFileSync(path.join(studio,name),JSON.stringify(value));
const article=(id,title,summary)=>({url:'https://www.bbc.com/news/'+id,publisher:'BBC News',domain:'bbc.com',title,summary,publishedAt:'2026-12-24T14:25:11.000Z'});
const event=(id,title,summary,more={})=>({id,title,category:'Thời sự',serious:false,angle:'Góc có sẵn.',character:'Host chờ.',hook:'What—WHAT?! Who makes the call?',historyQuery:title,origins:1,context:[],articles:[article(id,title,summary)],...more});
const settlement=event('court','South Korea divorce ends with $700m settlement','The case took six months. The couple held 18.4 million shares. A ruling is due in January.');
const glasses=event('glasses','Dutch court orders Meta to halt sales of smart glasses','Judges cited privacy.');
const good={serious:false,title:'Vụ ly hôn ở Hàn Quốc kết thúc với 700 triệu USD',story:'Tòa chốt khoản chia 700 triệu USD sau 6 tháng. Hai người nắm 18,4 triệu cổ phiếu. Phán quyết tiếp theo vào tháng 1, theo tin ngày 24/12.',
 angle:'Vì sao một vụ ly hôn lại khiến cả tập đoàn lo? Giả thuyết 1: tin nói hai người nắm 18,4 triệu cổ phiếu, có thể một người sẽ phải bán bớt. Giả thuyết 2: phải chăng điều đáng chờ là phán quyết tháng 1?',scene:'Host cưa đôi một tòa nhà đồ chơi.',question:'How does one divorce shake an entire company?',questionVi:'Làm sao một vụ ly hôn làm rung chuyển cả công ty?'};
try{
 // The same figure in another unit, a month and a date are not inventions.
 assert.equal(storyProblem(good,settlement),null);
 assert.match(storyProblem({...good,story:'Tòa phạt 85 triệu USD.'},settlement),/figure 85/);
 assert.match(storyProblem({...good,story:'The court has decided.'},settlement),/story must be Vietnamese/);
 assert.match(storyProblem({...good,question:'What—WHAT?! How?'},settlement),/signature|WHAT/);
 assert.match(storyProblem({...good,question:'It shakes the company.'},settlement),/question/);
 assert.match(storyProblem({...good,angle:''},settlement),/angle/);
 assert.match(storyProblem({...good,story:'Ông *** đã ký.'},settlement),/office or role/);
 // The angle asks, then guesses. A label is not a figure, and "tài liệu" is not a guess.
 assert.match(storyProblem({...good,angle:'Vì sao vụ này có thể gây chú ý? Vì tài liệu của tòa cho thấy chủ tịch phải bán cổ phiếu.'},settlement),/instead of a conclusion/);
 assert.match(storyProblem({...good,angle:'Giả thuyết 1: có thể tập đoàn phải đổi chủ.'},settlement),/question mark/);
 assert.match(storyProblem({...good,angle:good.angle+' Có thể mất 85 ngày.'},settlement),/figure 85/);
 assert.equal(storyProblem({...good,angle:'Vì sao vụ này kéo dài 6 tháng? Bài báo chưa nói lý do.',serious:true},settlement),null);
 // Claude may call a story serious; it may not make a serious one light.
 assert.match(storyProblem({...good,serious:undefined},settlement),/serious/);assert.match(storyProblem(good,{...settlement,serious:true}),/serious/);
 assert.equal(storyProblem({...good,serious:true},settlement),null);
assert.match(storyProblem(null,settlement),/title/);

 // One weak story is dropped; the others stay.
 const asked=[],reply=v=>(prompt,check)=>{asked.push(prompt);try{check(v)}catch(e){assert.equal(e.advisory,true)}return v};
 const both=answer({stories:[settlement,glasses]},reply([{id:'court',...good},{id:'glasses',...good}]));
 assert.deepEqual(Object.keys(both.stories),['court']);assert.match(asked[0],/Judges cited privacy/);
 assert.throws(()=>answer({stories:[settlement]},(p,check)=>{check([{id:'other',...good}])}),/each supplied id/);
 assert.deepEqual(answer({titles:['Earthquake now']},reply([' Động đất bây giờ '])).titles,{'Earthquake now':'Động đất bây giờ'});
 assert.deepEqual(answer({titles:['A name']},reply(['Ông *** nói'])).titles,{'A name':''});
 assert.throws(()=>answer({titles:['a','b']},(p,check)=>check(['một'])),/exactly 2/);

 // Whatever the page shows is listed once; the rest is not sent anywhere.
 save('daily-news.local.json',{events:[settlement,glasses]});
 save('research-local.json',{topics:[{title:'Why Cats?',kind:'History',period:'1900',hook:'A cat.',thumbnail:'CATS',content:'Tiếng Việt'}],
  feeds:{UC1:{items:[{title:'Channel video'}]},trends:{items:[{title:'cats',articles:[{title:'Cat news'}]}]},news:{items:[{title:'Cat news'}]}}});
 save('topic-vi.local.json',{stories:{gone:{key:'x'}},titles:{'CATS':'MÈO','Left the page':'Đã rời trang'}});
 let todo=pending(studio);
 assert.deepEqual(todo.stories.map(e=>e.id),['court','glasses']);
 assert.deepEqual(todo.missing,['Why Cats?','History','1900','A cat.','Channel video','cats','Cat news']);

 // A failed batch costs only itself, and what left the page is forgotten.
 const run=async job=>{if(job.titles)throw Error('Hết hạn mức');return answer(job,reply([{id:'court',...good},{id:'glasses',...good}]))};
 await assert.rejects(translate(studio,{run}),/Hết hạn mức/);
 let store=loadVi(studio);assert.deepEqual(Object.keys(store.stories),['court']);assert.deepEqual(store.titles,{CATS:'MÈO'});
 await assert.rejects(translate(studio,{run:async job=>job.titles?answer(job,reply(job.titles.map(t=>'Bản dịch '+t))):Promise.reject(Error('x'))}),/x/);
 store=loadVi(studio);assert.equal(store.titles['Cat news'],'Bản dịch Cat news');assert.equal(store.titles.CATS,'MÈO');
 assert.deepEqual(pending(studio).stories.map(e=>e.id),['glasses']);

 // The card and the Factory get the same idea, and it fits the Factory's limits.
 const shown=withStory(settlement,store);
 assert.equal(shown.title,settlement.title);assert.equal(shown.vi.title,good.title);
 const brief=validateBrief(briefFor(shown));assert.equal(brief.angle,good.angle);assert.equal(brief.hook,'What—WHAT?! '+good.question);
 const longest=good.angle.padEnd(460,'.');assert.equal(storyProblem({...good,angle:longest},settlement),null);assert.equal(validateBrief(briefFor({...shown,angle:longest})).angle,longest);
 // A story whose articles changed is written again and stays readable meanwhile.
 save('daily-news.local.json',{events:[{...settlement,articles:[article('court','New headline','New teaser')]},glasses]});
 assert.deepEqual(pending(studio).stories.map(e=>e.id),['court','glasses']);
 save('daily-news.local.json',{events:[settlement,glasses]});
 assert.equal(shown.serious,false);assert.equal(withStory(settlement,{stories:{court:{...store.stories.court,serious:true}}}).serious,true);
 assert.equal(withStory(glasses,store),glasses);

 // The desk runs one worker at a time and waits an hour only for what failed.
 let now=0,started=[];
 const start=()=>{const c=Object.assign(new EventEmitter(),{stderr:new EventEmitter(),kill(){}});started.push(c);return c};
 const desk=viDesk(studio,{clock:()=>now,start});
 desk.tick();desk.tick(true);assert.equal(started.length,1);assert.equal(desk.state().running,true);
 started[0].stderr.emit('data','Hết hạn mức\n');started[0].emit('close',1);
 assert.deepEqual(desk.state(),{running:false,lastError:'Hết hạn mức'});
 desk.tick();assert.equal(started.length,1);desk.tick(true);assert.equal(started.length,2);
 save('daily-news.local.json',{events:[settlement,glasses,event('new','Libya reopens Tripoli airport','It was closed for 12 years.')]});
 started[1].emit('close',0);desk.tick();assert.equal(started.length,3,'A new topic does not wait for an old failure');
 started[2].emit('close',0);now+=3599999;desk.tick();assert.equal(started.length,3);now+=1;desk.tick();assert.equal(started.length,4);
 save('daily-news.local.json',{events:[settlement]});started[3].emit('close',0);desk.tick(true);assert.equal(started.length,4,'Nothing is missing');
}finally{fs.rmSync(studio,{recursive:true,force:true})}
console.log('Vietnamese for the topics page: checks, batches, memory and retries passed.');
