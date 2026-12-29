import test from 'node:test';
import assert from 'node:assert/strict';
import {accountDesk,readClaude} from './account-limits.mjs';
import {accountState,workingNow} from './web/accounts.js';
import {usageRow} from './web/board.js';

const now=new Date(2026,11,28,11,50).getTime(),at=(d,h,m=0)=>new Date(2026,11,d,h,m).getTime();
const w=(used,back=null)=>({used,back}),full={five:w(100,at(28,15,25)),week:w(17,at(32,10))},half={five:w(40,at(28,14,31)),week:w(18,at(32,9))};
test('The words of Claude become figures with a time on this clock',()=>{
 const said='You are using your subscription\n\nCurrent session: 46% used · resets Dec 28 at 2:20pm (Asia/Saigon)\nCurrent week (all models): 8% used · resets Jan 4, 2027 at 7am (Asia/Saigon)\n\n93% of your usage was at >150k context';
 assert.deepEqual(readClaude(said,now),{five:w(46,at(28,14,20)),week:w(8,at(35,7))});
 assert.deepEqual(readClaude('Current session: 0% used',now),{five:w(0),week:w(0)});
 assert.equal(readClaude('Not logged in · Please run /login',now),null);
});
test('Every account is asked through its own folder, and one that fails hides no other',async()=>{
 let clock=now,broken=false;const homes=[],c={includedCodexQuota:true,codexHome:'/b',codexAccounts:[{id:'b',name:'Hai',home:'/b'},{id:'c',name:'Ba',home:'/c'}]};
 const desk=accountDesk({config:()=>c,now:()=>clock,ready:x=>x.codexHome!=='/c',claude:async()=>half,
  ask:async x=>{homes.push(x.codexHome);if(x.codexHome==='/c'||broken)throw Error('secret detail of '+x.codexHome);return x.codexHome?half:full}});
 const s=await desk.refresh();assert.deepEqual(homes,[undefined,'/b','/c']);
 assert.equal(s.main.five.used,100);assert.equal(s.b.five.used,40);assert.equal(s.c.error,'signed-out');assert.equal(s.claude.week.used,18);assert.ok(!JSON.stringify(s).includes('secret'));
 // Within a minute nothing is asked again, unless the user wants it or an account was added.
 await desk.refresh();assert.equal(homes.length,3);c.codexAccounts.pop();assert.equal((await desk.refresh()).c,undefined);assert.equal(homes.length,5);
 broken=true;clock+=60000;const old=(await desk.refresh(true)).b;assert.equal(old.five.used,40);assert.equal(old.at,now);assert.match(old.error,/Chưa đọc được/);
 // Once the window has started again the old figure no longer counts.
 clock=at(28,16);assert.equal(desk.state().main.five.used,0);assert.equal(desk.state().main.week.used,17);
});
const models=(script='codex:gpt-6.3-astra',artwork='gpt:gpt-6-luna')=>({research:{value:'codex:gpt-6-luna'},script:{value:script},artwork:{value:artwork},director:{value:script}});
const page=(limits,more={})=>({gpt:{active:'main',accounts:[{id:'main',name:'Tài khoản đang dùng trên máy'},{id:'b',name:'Hai'}]},limits:{claude:{...half,error:null},...limits},backup:true,models:models(),...more});
test('The page says who works now and names an account that can take over',()=>{
 assert.deepEqual([accountState(full).label,accountState({...half,week:w(100)}).label,accountState({error:'signed-out'}).can,accountState(half).can,accountState({five:w(85),week:w(1)}).label,accountState(undefined).label],['Hết hạn mức 5 giờ','Hết hạn mức tuần',false,true,'Sắp hết','Đang đọc…']);
 let x=workingNow(page({main:full,b:half}),now);assert.match(x.text,/hết hạn mức 5 giờ, có lại lúc 15:25\. Claude đang làm thay các khâu viết\. Riêng vẽ hình/);assert.equal(x.other.id,'b');
 x=workingNow(page({main:full,b:full}),now);assert.equal(x.other,undefined);assert.equal(x.sooner,null);assert.equal(x.instead,true);
 x=workingNow(page({main:full,b:{...half,five:w(100,at(28,14,31))}}),now);assert.equal(x.sooner.a.id,'b');assert.equal(x.sooner.back,at(28,14,31));
 x=workingNow(page({main:full},{backup:false}),now);assert.equal(x.level,'bad');assert.match(x.text,/tạm dừng\. Đổi tài khoản hoặc model rồi bấm Chạy tiếp/);
 x=workingNow(page({main:half}),now);assert.equal(x.level,'ok');assert.equal(x.other,null);
 x=workingNow(page({main:full},{models:{...models('claude:claude-opus-5-6','comfyui'),research:{value:'claude:claude-opus-5-6'}}}),now);assert.match(x.text,/không dùng hạn mức GPT/);
});
test('The board does not say that an episode waits while the backup works',()=>{
 const u={limits:full,spent:{calls:0},rows:[{step:'script',work:15,five:26,known:true},{step:'artwork',work:9,five:1,known:true}],five:27,week:4,verdict:{level:'short',stop:'script',left:{five:0,week:83}}};
 const text=(more={})=>usageRow(u,{backup:true,gpt:{active:'b',accounts:[{id:'b',name:'Hai & ba'}]},link:true,...more}).replace(/<[^>]+>/g,' ');
 assert.match(text(),/Hai &amp; ba.*Claude làm thay các bước viết và đạo diễn.*Riêng vẽ hình phải đợi/);assert.doesNotMatch(text(),/tự chạy tiếp/);
 for(const more of [{backup:false},{limits:[{ai:'claude'}]}])assert.match(text(more),/tạm dừng.*và Studio báo cho bạn/);
});
