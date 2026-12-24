import test from 'node:test';
import assert from 'node:assert/strict';
import {estimatedSpeech,standIns,rehearse} from './v3-rehearsal.mjs';
import {phraseFrame} from './v3-motion.mjs';

const sha='a'.repeat(64),project={schemaVersion:1,id:'T',fps:30,size:[1920,1080]};
const cutout=(id,identity,pose)=>({id,category:'character-cutout',identity,pose,styleFamily:'M-meme-cutout',width:1024,height:1536,alpha:true,path:id+'.png',sha256:sha,status:'approved'});
const place=id=>({id,category:'background',styleFamily:'P-painterly-environment',width:1672,height:941,alpha:false,path:id+'.png',sha256:sha,status:'approved'});
const index=new Map([cutout('host_idle','news-host','idle'),cutout('host_talk','news-host','talk'),cutout('host_surprised','news-host','surprised'),place('bg_a'),place('bg_b')].map(a=>[a.id,a]));
const measured=[],measure=ids=>{measured.push(...ids);return Object.fromEntries([...ids].map(id=>[id,{left:200,right:824,top:60,bottom:1500,anchorX:512,anchorY:1500,visibleHeight:1440,grip:{x:300,y:700},sha256:index.get(id).sha256}]))};
const beat=(id,phrase,background,actions,asset='host_idle')=>({id,phrase,meaning:'fixture',background,actors:[{role:'host',asset,x:.27,ground:.92,height:.62}],props:[],overlays:[],title:'TITLE',motion:{template:'explain',cutReason:'New place for the new idea',actions}});
const pose=(asset,phrase)=>({kind:'pose',role:'host',asset,phrase,reason:'reaction to the words'}),push=(phrase,scale=1.1)=>({kind:'reframe',scale,phrase,seconds:1.5,reason:'toward the named thing'});
const text='The first office opens its door early. Nobody inside expects a visitor today. Then the second office answers the phone. Somebody finally writes the number down.';
const good=()=>[beat('B01','','bg_a',[push('opens its door'),pose('host_talk','Nobody inside')]),beat('B02','Then the second','bg_b',[push('answers the phone'),pose('host_talk','Somebody finally')])];
const draft=(beats,id='SC01')=>({sources:[{id:'S1'}],assets:[],script:{groups:[{id:'G01',en:text,vi:'Tiếng Việt',direction:'Calm',sourceIds:['S1']}]},scenes:[{id,groups:[{id:'G01',beats}]}]});
const run=(beats,extra={})=>rehearse({draft:{...draft(beats),...extra},index,project,measure,opening:false});

test('the two Whats of the signature are spoken one after the other',()=>{
 const {words,audio}=estimatedSpeech([{id:'G01',en:"What—WHAT?! Alright, let's go."}]);
 assert.deepEqual(words.G01.slice(0,2).map(w=>w.word),[' What—',' WHAT?!']);
 assert(phraseFrame('What What',words.G01,0,audio.G01.samples/800,1)>0);
 const slow=estimatedSpeech([{id:'G01',en:text}],1.2).audio.G01.samples,normal=estimatedSpeech([{id:'G01',en:text}]).audio.G01.samples;
 assert(Math.abs(slow/normal-1.2)<.01);
 const pace=text.split(' ').length/(normal/24000);assert(pace>1.8&&pace<2.8,'about 2.2 words a second, not '+pace);
});
test('good scenes pass, and a problem names its scene before any voice exists',()=>{
 assert.deepEqual(run(good()),[]);
 const still=good();still[1].motion.actions=[push('answers the phone')];
 const [found,...rest]=run(still);assert.equal(rest.length,0);assert.equal(found.scene,'SC01');assert.match(found.message,/G01-B02/);
 const lost=good();lost[1].phrase='words nobody says';assert.match(run(lost)[0].message,/Anchor not found/);
});
test('a scene that only holds at the normal pace is reported',()=>{
 // Under six seconds without a change at the normal pace, over six when slower.
 const tight=good();tight[1].motion.actions=[pose('host_talk','second office')];
 const long=draft([]).script;long.groups[0].en=text.replace('number down','whole number down today');
 const message=run(tight,{script:long}).map(x=>x.message).join(' ');
 assert.match(message,/reads slower/);
 const quick=estimatedSpeech(long.groups).audio.G01.samples;assert(quick/24000<text.split(' ').length/2.2,'the estimate includes the faster tempo');
});
test('pictures that are not drawn yet stand in without a hand position',()=>{
 const wanted=[{id:'maya_idle',category:'character-cutout',identity:'maya',pose:'idle',styleFamily:'M-meme-cutout',referenceId:'host_idle',prompt:'Maya'},{id:'maya_sad',category:'character-cutout',identity:'maya',pose:'sad',styleFamily:'M-meme-cutout',referenceId:'maya_idle',prompt:'Maya'},{id:'bg_new',category:'background',referenceId:'bg_a',prompt:'Office'},{id:'prop_ship',category:'prop',referenceId:'bg_a',prompt:'A steam ship'}];
 const {index:all,like}=standIns(wanted,index);
 assert.equal(like.get('maya_sad'),'host_idle');assert.equal(all.get('maya_sad').identity,'maya');assert.equal(all.get('bg_new').category,'background');
 assert(all.get('prop_ship').width/all.get('prop_ship').height>2.5);assert.equal(new Set([...all.values()].map(a=>a.path)).size,all.size);
 measured.length=0;const beats=good();for(const b of beats){b.actors.push({role:'maya',asset:'maya_idle',x:.7,ground:.92,height:.6});b.background=b.background==='bg_b'?'bg_new':b.background}
 assert.deepEqual(run(beats,{assets:wanted}),[]);assert(!measured.includes('maya_idle'));
});
