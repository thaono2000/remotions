import assert from 'node:assert/strict';
import test from 'node:test';
import {checkHook,checkPackage,keys,outliers,parseRetention,quoted,readRetention,shorts} from './youtube.mjs';
const day=n=>new Date(Date.UTC(2026,0,31)-n*86400000).toISOString();
const video=(views,age,title='t')=>({title,views,publishedAt:day(age),url:'u'});
test('a video is compared with mature videos of its own channel',()=>{
 const feeds={trends:{items:[]},UCa:{observedAt:day(0),items:[video(100,20),video(100,30),video(100,40),video(300,50,'hit'),video(1,1),video(1,2)]},UCb:{observedAt:day(0),items:[video(9e6,1),video(1,2),video(1,20)]}};
 const r=outliers(feeds);
 assert.deepEqual(r.result.map(v=>[v.title,v.multiple]),[['hit',3]]);
 assert.deepEqual(r.skipped,[{id:'UCb',count:1}]);
});
test('title and thumbnail are read as one unit',()=>{
 assert.deepEqual([...keys("Britain's Battleships raced")],[...keys('Britain battleship races')]);
 assert.match(checkPackage('Why Germany Raced to Build Ships','MORE SHIPS').notes.join(),/ship/);
 assert.deepEqual(checkPackage('Why Germany Raced','NO TRUST').notes,[]);
 assert.match(checkPackage('Why A','NO TRUST',['Why B','Why C','How D']).notes.join(),/2\/3/);
 assert.equal(checkPackage('Why Britain and Germany Raced to Build Battleships').visible,'Why Britain and Germany Raced to Build');
 assert.deepEqual(quoted(`Text reads 'MORE SHIPS, LESS TRUST' beside Britain's fleet and “PASSED”`),['MORE SHIPS, LESS TRUST','PASSED']);
});
const say=(text,at,group='G1')=>text.split(' ').map((word,i)=>({word,start:at+i,end:at+i+.9,group}));
test('the hook check separates misheard words, the greeting and real pauses',()=>{
 const speech=[{word:'What?',start:0,end:.4,group:'G1'},{word:'What?',start:2,end:2,group:'G1'},...say("Chips blocked. Alright, let's cure that brain rot.",3),...say('Why Titan rules?',13)];
 const r=checkHook('Why Congress Tightened Chip Rules',speech,[{id:'G1',en:"What—WHAT?! Chips blocked. Alright, let's cure that brain rot. Why tighten rules?"}]);
 assert.deepEqual([r.early,r.unsure,r.missing],[['chip','rules'],['tightened'],['congress']]);
 assert.equal(r.question,15.9);assert.equal(r.signature.from,5);
 assert.deepEqual(r.gaps.map(g=>g.before),['Why']);
});
const plan={fps:30,duration:3000,scenes:[0,1].map(i=>({id:'SC0'+(i+1),from:i*1500,duration:1500,audio:[{id:'G'+(i+1),from:0,duration:1500}]}))};
test('retention exports in fractions, percentages and seconds agree and land on scenes',()=>{
 const curve=x=>x<60?100-x*.1:x<62?94-(x-60)*10:74-(x-62)*.1,rows=[...Array(101).keys()];
 const exports=['Video position (%),Absolute audience retention (%),Relative\n'+rows.map(x=>x+','+curve(x)+',1').join('\n'),
  '\uFEFFVideo position,Relative retention,Absolute retention\n'+rows.map(x=>x/100+',0.5,'+curve(x)/100).join('\n'),
  'Seconds,Audience retention\n'+rows.map(x=>x+','+curve(x)+'%').join('\n')];
 for(const text of exports){
  const r=readRetention(parseRetention(text,100),plan,say('here they leave',60,'G2'));
  assert.ok(Math.abs(r.opening-3)<.01);
  assert.deepEqual(r.cliffs.map(c=>[c.at,c.scene]),[[60,'SC02'],[61,'SC02']]);
  assert.match(r.cliffs[0].said,/here they/);
  assert.ok(r.scenes[1].lost>r.scenes[0].lost);
 }
 assert.throws(()=>parseRetention('Seconds,Retention\n'+rows.map(x=>x*3+',50').join('\n'),100),/longer/);
 assert.throws(()=>parseRetention('a,b\n1,2',100),/Fewer/);
});
test('shorts stay inside the length limit and do not overlap',()=>{
 const p={fps:1,scenes:[{from:0,audio:[0,1,2,3].map(i=>({id:'G'+i,from:i*30,duration:30}))}]};
 const r=shorts(p,{groups:['It failed.','Britain built more, but nobody felt safe.','Germany paid.','Who won?'].map((en,i)=>({id:'G'+i,en}))});
 assert.deepEqual(r.map(x=>x.groups.join()),['G1','G3','G2','G0']);
 assert.match(r.at(-1).doubts.join(),/đoạn trước/);
});
