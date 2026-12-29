import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {compileDraft,estimatedSpeech,markChapters} from './v3-rehearsal.mjs';
import {visibleBox,onHand,emptyArea,middleArea,closeHoles,lookAt} from './v3-look.mjs';
import {largest,tagBox,wordProblems} from './v3-stage.mjs';
import {actScene,director,keyMoments} from './v3-acting.mjs';
import {visualPaths} from './v3-cache.mjs';
import {validateMotionMedia} from './v3-render.mjs';
import {run as command} from './factory-providers.mjs';
import {settleCutout} from './factory.mjs';
import {pictureState,pictureRuns,actorState,handAt} from '../packages/example/src/studio-v3/motion.mjs';

const sha='a'.repeat(64),project={schemaVersion:1,id:'T',fps:30,size:[1920,1080]};
const cutout=(id,pose,identity='nora')=>({id,category:'character-cutout',identity,pose,styleFamily:'M-meme-cutout',width:1000,height:1500,alpha:true,path:'assets/'+id+'.png',sha256:sha,status:'approved'});
const thing=id=>({id,category:'prop',width:400,height:400,alpha:true,path:'assets/'+id+'.png',sha256:sha,status:'approved'});
const index=new Map([cutout('idle','idle'),cutout('worried','worried'),cutout('carry','carry'),cutout('officer','idle','officer'),cutout('host','idle','news-host'),cutout('startled','surprised','news-host'),thing('box'),thing('form'),{id:'office',category:'background',width:1672,height:941,alpha:false,path:'assets/office.png',sha256:sha,status:'approved'}].map(a=>[a.id,a]));
const foot={left:300,right:700,top:20,bottom:1480,anchorX:500,anchorY:1480,visibleHeight:1460,sha256:sha};
const hands={idle:[{side:'left',state:'open',x:310,y:800}],worried:[{side:'left',state:'open',x:330,y:1000}],carry:[],host:[],startled:[],officer:[{side:'left',state:'fist',x:320,y:820}]};
const measure=ids=>Object.fromEntries([...ids].map(id=>[id,{...foot,hands:hands[id]}]));
const object={sha256:sha,kind:'object',box:{left:100,top:100,right:300,bottom:300}};
const looks={box:object,form:{...object,area:{x0:.3,y0:.3,x1:.7,y1:.7},hold:{x:.5,y:.9}},office:{sha256:sha,kind:'place',ground:{y0:.8,y1:.96},surfaces:[{name:'table',x0:.4,x1:.7,y:.6}],walls:[{name:'board',x0:.4,x1:.7,y0:.15,y1:.5}]}};
const en='Nora puts the box on the table. The officer looks at it and says no. Now Nora writes the name down, and the box can finally leave.';
const group={id:'G01',en,vi:'Tiếng Việt',direction:'Calm',sourceIds:['S1']},speech=estimatedSpeech([group]);
const people=()=>[{role:'nora',asset:'idle',x:.25,ground:.93,height:.6},{role:'officer',asset:'officer',x:.85,ground:.93,height:.6}];
const base=(actions,extra={})=>({id:'B01',phrase:'',meaning:'fixture',background:'office',actors:people(),props:[{id:'box',asset:'box',on:'table',x:.5,size:.12}],overlays:[],title:'ONE BOX',motion:{template:'stage',cutReason:'fixture',actions},...extra});
const lively=[{kind:'tag',prop:'box',text:'hold',tone:'red',phrase:'looks at it',seconds:.25},{kind:'pose',role:'nora',asset:'worried',phrase:'says no'},{kind:'title',text:'NEXT TRY',phrase:'Now Nora',seconds:.3},{kind:'pose',role:'nora',asset:'idle',phrase:'the name'},{kind:'tag',prop:'box',text:'',phrase:'can finally',seconds:.2}];
const compile=(beat,more={})=>compileDraft({draft:{scenes:[{id:'SC01',groups:[{id:'G01',beats:[beat]}]}],script:{groups:[group]},sources:[{id:'S1'}]},...speech,index,project,measure,looks,opening:false,activity:false,...more});
const only=c=>c.timeline.scenes[0].beats[0],shows=(b,f)=>pictureState(b,f);

test('an object stands on the surface that was measured in the picture',()=>{
 const b=only(compile(base(lively))),[box]=shows(b,0).props;
 assert.equal(Math.round(box.y),Math.round(.6*1080));assert.equal(box.x,960);
 // Its size counts what is seen, not the empty border of the file.
 assert.equal(Math.round(box.seen.width),Math.round(.12*1920));assert.equal(Math.round(box.looks[0].look.image.width),Math.round(.12*1920*2));
 assert.throws(()=>compile(base(lively,{props:[{id:'box',asset:'box',on:'shelf',x:.5,size:.12}]})),/No surface named shelf.*Use table, board, floor/);
});
test('what is only a little off is put right without asking the director',()=>{
 // A box beyond the edge moves onto its table, feet stand on the floor.
 const b=only(compile(base(lively,{props:[{id:'box',asset:'box',on:'table',x:.72,size:.12}],actors:[{...people()[0],ground:.7},people()[1]]})));
 assert.ok(Math.abs(shows(b,0).props[0].x/1920-(.7-.06*.7))<1e-6);assert.equal(b.actors[0].ground,.8);
 // A push-in pans so that nothing is cut off and nothing reaches the title.
 const wall={props:[{id:'form',asset:'form',on:'board',x:.55,y:.25,size:.12}]},calm=[...lively.filter(a=>a.kind!=='tag'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}];
 const near=only(compile(base([...calm,{kind:'reframe',scale:1.16,x:0,y:-80,phrase:'Now Nora',seconds:1.5}],wall))),{camera,props:[form]}=shows(near,near.duration-1);
 assert.ok(camera.scale>1.02);assert.ok((form.y-form.seen.height-540)*camera.scale+540+camera.y>=118);
 for(const a of near.actors){const left=(a.x*1920-200*.6*1080/1460-960)*camera.scale+960+camera.x;assert.ok(left>=12,a.role)}
});
test('everything that is wrong with a stage is named at once',()=>{
 const broken=[...lively.slice(1),{kind:'tag',prop:'crate',text:'x',phrase:'looks at it',seconds:.2},{kind:'title',text:'NEW',phrase:'never said',seconds:.2}];
 assert.throws(()=>compile(base(broken,{actors:[{...people()[0],x:.5},people()[1]]})),e=>[/Unknown object: crate/,/exactly once inside its beat: never said \(it is not spoken there\)/,/box .*is hidden behind nora/].every(r=>r.test(e.message)));
});
test('a person turns around with a new pose, and the measured hand turns too',()=>{
 const turn=[...lively.filter(a=>a.kind!=='pose'),{kind:'pose',role:'nora',asset:'worried',flip:true,phrase:'says no'},{kind:'pose',role:'nora',asset:'worried',flip:false,phrase:'the name'}];
 const b=only(compile(base(turn))),[there,back]=b.motion.actions.filter(a=>a.kind==='pose'),nora=f=>actorState(b.actors[0],b.motion.actions,f);
 assert.deepEqual([nora(0).flip,nora(there.at+20).flip,nora(back.at+20).flip],[false,true,false]);assert.ok(handAt(nora(there.at+20),'right').x>nora(0).x*1920);
 assert.throws(()=>compile(base([...turn,{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}])),/No-op pose/);
});
test('a tag and a new title appear on their word and stay',()=>{
 const b=only(compile(base(lively))),tag=b.motion.actions.find(a=>a.kind==='tag'),title=b.motion.actions.find(a=>a.kind==='title');
 assert.equal(shows(b,tag.at-1).props[0].tag,null);assert.deepEqual([shows(b,tag.at+30).props[0].tag.text,shows(b,tag.at+30).props[0].tag.opacity],['HOLD',1]);
 assert.equal(shows(b,title.at-1).title.text,'ONE BOX');assert.deepEqual(shows(b,title.at+30).title,{text:'NEXT TRY',opacity:1});
 assert.equal(shows(b,b.duration-1).props[0].tag,null);
});
test('a held paper follows the measured hand, also while the body leans',()=>{
 const b=only(compile(base(lively.filter(a=>a.kind!=='tag'),{props:[{id:'form',asset:'form',heldBy:'nora',hand:'left',size:.1}]})));
 const pose=b.motion.actions.find(a=>a.kind==='pose'),f=pose.at+8,[form]=shows(b,f).props,nora=actorState(b.actors[0],b.motion.actions,f),hand=handAt(nora,'left');
 assert.ok(Math.abs(nora.leanDegrees)>1);assert.equal(form.holder,'nora');assert.equal(form.angle,nora.leanDegrees);
 // The hold point of the paper lies exactly in the hand.
 const r=form.angle*Math.PI/180,dx=0,dy=-.1*form.seen.height,x=form.x+dx*Math.cos(r)-dy*Math.sin(r),y=form.y+dx*Math.sin(r)+dy*Math.cos(r);
 assert.ok(Math.hypot(x-hand.x,y-hand.y)<.01);
 assert.throws(()=>compile(base(lively.filter(a=>a.kind!=='tag'),{props:[{id:'form',asset:'form',heldBy:'nora',hand:'right',size:.1}]})),/idle of nora has no free right hand/);
 const carry=[...lively.filter(a=>a.kind!=='tag'&&a.phrase!=='the name'),{kind:'pose',role:'nora',asset:'carry',phrase:'the name'}];
 assert.throws(()=>compile(base(carry,{props:[{id:'form',asset:'form',heldBy:'nora',hand:'left',size:.1}]})),/carry of nora has no free left hand/);
});
test('a person may take a pose without that hand once the object is hidden',()=>{
 const rest=lively.filter(a=>a.kind!=='tag'&&a.phrase!=='the name'),end={kind:'pose',role:'nora',asset:'carry',phrase:'the name'},held={props:[{id:'form',asset:'form',heldBy:'nora',hand:'left',size:.1}]};
 const pose=rest.find(a=>a.kind==='pose'),b=only(compile(base([{kind:'prop-hide',prop:'form',phrase:pose.phrase,seconds:.3},...rest,end],held)));
 for(let f=0;f<b.duration;f++)assert.ok(shows(b,f).props.every(p=>!p||Number.isFinite(p.x)&&Number.isFinite(p.y)));
 assert.throws(()=>compile(base([...rest,end],held)),/carry of nora has no free left hand/);
});
test('a mirrored figure has its left hand on the other side',()=>{
 const flipped=hand=>base(lively.filter(a=>a.kind!=='tag'),{actors:[{...people()[0],flip:true},people()[1]],props:[{id:'form',asset:'form',heldBy:'nora',hand,size:.1}]});
 const [form]=shows(only(compile(flipped('right'))),0).props;assert.ok(form.x>.25*1920);
 assert.throws(()=>compile(flipped('left')),/no free left hand/);
});
test('a drawn pose takes the object and gives it back without a double or a gap',()=>{
 const actions=[...lively.filter(a=>!['tag'].includes(a.kind)&&a.phrase!=='the name'&&a.phrase!=='says no'),{kind:'pose',role:'nora',asset:'carry',takes:'box',phrase:'looks at it'},{kind:'pose',role:'nora',asset:'idle',puts:{prop:'box',on:'table',x:.46},phrase:'writes the name'},{kind:'tag',prop:'box',text:'ok',tone:'green',phrase:'can finally',seconds:.2}];
 const close={actors:[{...people()[0],x:.32},people()[1]],props:[{id:'box',asset:'box',on:'table',x:.45,size:.12}]};
 const b=only(compile(base(actions,close))),poses=b.motion.actions.filter(a=>a.kind==='pose'),[take,put]=poses;
 const carried=f=>actorState(b.actors[0],b.motion.actions,f).art.path==='assets/carry.png',loose=f=>(shows(b,f).props[0]?.opacity??0);
 for(let f=0;f<b.duration;f++)assert.equal(loose(f),carried(f)?0:1,'frame '+f);
 assert.ok(take.at>0&&put.at>take.at);assert.equal(Math.round(shows(b,b.duration-1).props[0].x),Math.round(.46*1920));
 // Nobody reaches across the room, and nothing flies.
 assert.throws(()=>compile(base(actions,{...close,actors:[{...people()[0],x:.16},people()[1]]})),/nora at x 0\.16 cannot reach box at x 0\.4\d\. It must be between x/);
 assert.throws(()=>compile(base([...lively,{kind:'prop-move',prop:'box',to:{on:'floor',x:.5},phrase:'finally leave',seconds:.4}])),/box would fly from table to floor/);
 assert.throws(()=>compile(base([...lively,{kind:'prop-reveal',prop:'box',phrase:'puts the',seconds:.3}])),/already visible/);
});
const paper=text=>({kind:'prop-look',prop:'form',text,seconds:.3});
test('text is written on the empty paper, keeps its size and never turns transparent',()=>{
 const form={props:[{id:'form',asset:'form',on:'table',x:.55,size:.2,text:{heading:'FORM'}}]};
 const actions=[{...paper({heading:'FORM',lines:[{text:'The box',mark:'open'}]}),phrase:'the box on'},{...paper({heading:'FORM',lines:[{text:'The box',mark:'cross'}]}),phrase:'says no'},{...paper({heading:'FORM',lines:[{text:'The box',mark:'check'},{text:'A name',mark:'check'}]}),phrase:'the name'},{kind:'pose',role:'nora',asset:'worried',phrase:'looks at it'},{kind:'pose',role:'nora',asset:'idle',phrase:'can finally'}];
 const b=only(compile(base(actions,form))),sizes=new Set();
 for(let f=0;f<b.duration;f++){const {looks}=shows(b,f).props[0];assert.ok(looks.some(l=>l.opacity===1),'frame '+f);for(const l of looks)sizes.add(l.look.text.size)}
 assert.equal(sizes.size,1);assert.ok([...sizes][0]>=26);
 const last=shows(b,b.duration-1).props[0].looks[0].look;assert.equal(last.text.lines.length,2);
 // The area is placed relative to the object, inside what is seen.
 assert.ok(last.area.x>=-last.seen.width/2&&last.area.y>=-last.seen.height&&last.area.y+last.area.height<=0);
 // A sheet that is too small for its words grows; one that has no room says where there is some.
 const small=shows(only(compile(base(actions,{props:[{...form.props[0],size:.05}]}))),0).props[0];assert.ok(small.seen.width/1920>.06&&small.looks[0].look.text.size>=26);
 const tight={...looks,office:{...looks.office,walls:[{name:'screen',x0:.4,x1:.7,y0:.2,y1:.28}]}};
 assert.throws(()=>compile(base(actions,{props:[{...form.props[0],on:'screen'}]}),{looks:tight}),/words on form need a width of 0\.\d+ to be readable, but screen has room for 0\.0\d.*They would fit on table or on floor/);
 assert.throws(()=>compile(base([{...paper({big:'NO'}),prop:'box',phrase:'says no'},...lively])),/No empty area for text was measured on box/);
});
test('long lines and stamps break into rows instead of getting smaller',()=>{
 const form=(text,size=.24)=>({props:[{id:'form',asset:'form',on:'table',x:.55,size,text}]}),others=[...lively.filter(a=>a.kind!=='tag'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}];
 const look=text=>shows(only(compile(base(others,form(text)))),0).props[0].looks[0].look.text;
 const short=look({lines:[{text:'A name'}]}),long=look({lines:[{text:'A name beside every stamp'}]});
 assert.equal(short.lines[0].rows.length,1);assert.ok(long.lines[0].rows.length>1);assert.equal(long.lines[0].rows.join(' '),'A name beside every stamp');assert.ok(long.size>=26);
 const [box]=shows(only(compile(base(others,{props:[{id:'box',asset:'box',on:'table',x:.5,size:.12,tag:{text:'no fixed date',tone:'amber'}}]}))),0).props;
 assert.equal(box.tag.rows.length,2);assert.equal(box.tag.rows.join(' '),'NO FIXED DATE');assert.ok(box.tag.size>=28);
});
test('old words are gone before new ones come, and what stays does not blink',()=>{
 const form={props:[{id:'form',asset:'form',on:'table',x:.55,size:.2,text:{heading:'FORM',lines:[{text:'The box',mark:'open'}]}}]},step=(text,phrase)=>({...paper(text),phrase});
 const actions=[step({heading:'FORM',lines:[{text:'The box',mark:'check'},'A name']},'the box on'),step({heading:'DONE',lines:[{text:'The box',mark:'check'},'A name']},'looks at it'),step({big:'WAIT'},'says no'),step({big:'WAIT',lines:['a year']},'Now Nora'),step({big:'GO',lines:['a year']},'the name'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}];
 const b=only(compile(base(actions,form))),turns=b.motion.actions.filter(a=>a.kind==='prop-look'),parts=w=>[w.heading,w.big,...w.lines,...w.marks];
 const during=a=>Array.from({length:a.frames-1},(_,i)=>shows(b,a.at+i+1).props[0].looks);
 for(const a of turns)for(const [from,to] of during(a)){
  // The drawing itself does not flicker, and words never lie on top of each other.
  assert.deepEqual([from.opacity,to.opacity],[0,1]);
  if(parts(from.words).some(o=>o>0))assert.ok(parts(to.words).every(o=>o===0||o===1),'frame '+a.at);
 }
 const [more,other,big,below,go]=turns.map(during);
 // The heading and the line stay; only the tick and the new line appear.
 for(const [from,to] of more){assert.deepEqual([to.words.heading,to.words.lines[0],from.words.heading,from.words.lines[0]],[1,1,0,0])}
 assert.ok(more[0][1].words.lines[1]<.3&&more[0][1].words.marks[0]<.3);assert.equal(more.at(-1)[1].words.lines[1],1);
 // Under another heading the same line comes anew, like everything else.
 assert.ok(other[0][0].words.heading>.5&&other[0][1].words.heading===0&&other[0][1].words.lines[0]===0);assert.ok(big[0][0].words.lines[0]>.5&&big[0][1].words.big===0);
 // A big word glides up while a line appears under it.
 const shifts=below.map(([,to])=>[to.words.big,to.words.shift]);assert.ok(shifts.every(([o])=>o===1)&&shifts[0][1]>shifts.at(-1)[1]&&shifts.at(-1)[1]>=0);
 assert.equal(go[0][1].words.big,0);assert.deepEqual(shows(b,b.duration-1).props[0].looks[0].words,{shift:0,heading:1,big:1,lines:[1],marks:[1]});
});
test('a big word stands in the middle of the paper, a list where its letters are largest',()=>{
 // A curled corner: the largest empty part is tall and lies on the left.
 const curled={...looks,form:{...looks.form,area:{x0:.27,y0:.27,x1:.6,y1:.73},middle:{x0:.27,y0:.27,x1:.73,y1:.58}}},others=[...lively.filter(a=>a.kind!=='tag'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}];
 const look=text=>shows(only(compile(base(others,{props:[{id:'form',asset:'form',on:'table',x:.55,size:.24,text}]}),{looks:curled})),0).props[0].looks[0].look,centre=l=>Math.round(l.area.x+l.area.width/2);
 const word=look({big:'WAIT',lines:['a year']}),list=look({heading:'FORM',lines:['one','two','three','four','five']}),wide=look({lines:['Nora signs here']});
 assert.equal(centre(word),0);assert.ok(centre(list)<-20);assert.equal(centre(wide),0);
 for(const l of [word,list,wide]){assert.equal(l.middle,undefined);assert.ok(l.text.height<=l.area.height&&l.text.size>=27)}
});
test('a wide stamp stays in the picture and in sight',()=>{
 const beat=(text,x,more=[],box={on:'floor',size:.2},nora=.25)=>base([...lively.filter(a=>a.kind!=='tag'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'},...more],{actors:[{...people()[0],x:nora}],props:[{id:'box',asset:'box',x,...box,tag:{text,tone:'red'}}]});
 // The camera moves in and pans just enough for the whole stamp.
 const near=only(compile(beat('up to five years',.8,[{kind:'reframe',scale:1.15,x:0,y:0,phrase:'Now Nora',seconds:1.5}]))),{camera,props:[box]}=shows(near,near.duration-1),b=tagBox(box);
 assert.ok(camera.scale>1.02&&b.right>box.x+box.seen.width/2);assert.ok((b.right-960)*camera.scale+960+camera.x<=1897);
 assert.throws(()=>compile(beat('up to five years',.9)),/the tag on box is cut off at the edge/);
 // The box itself is seen well enough here, its stamp is not.
 const small={on:'table',size:.08};assert.throws(()=>compile(beat('up to five years',.5,[],small,.56)),/the tag on box \(x .*\) is hidden behind nora/);assert.doesNotThrow(()=>compile(beat('hold',.5,[],small,.6)));
});
test('a paper hangs on a measured wall and nowhere else',()=>{
 const others=[...lively.filter(a=>a.kind!=='tag'),{kind:'pose',role:'nora',asset:'worried',phrase:'can finally'}],hung=(x,y,size=.12)=>base(others,{props:[{id:'form',asset:'form',on:'board',x,y,size}]});
 const [form]=shows(only(compile(hung(.55,.32))),0).props;
 assert.equal(Math.round(form.y-form.seen.height/2),Math.round(.32*1080));assert.deepEqual([form.hanging,form.resting],[true,false]);
 // Too far out it moves in; too large it shrinks. A sheet may hang a little over the edge of a board.
 for(const [x,size] of [[.79,.12],[.55,.45]]){const [f]=shows(only(compile(hung(x,.32,size))),0).props;assert.ok(f.x+f.seen.width/2<=.736*1920+1&&f.y-f.seen.height>=122-1&&f.y<=.71*1080+1)}
 assert.deepEqual(largest(looks.office,looks.form),{table:.27,board:.33,floor:.47});
 assert.equal(largest({...looks.office,walls:[{...looks.office.walls[0],name:'screen'}]},looks.form).screen,.19);
});
test('an object has the size that it has in the hands which take it',()=>{
 const actions=[...lively.filter(a=>a.kind!=='tag'&&a.phrase!=='the name'&&a.phrase!=='says no'),{kind:'pose',role:'nora',asset:'carry',takes:'box',phrase:'looks at it'},{kind:'pose',role:'nora',asset:'idle',puts:{prop:'box',on:'table',x:.46},phrase:'writes the name'}],close={actors:[{...people()[0],x:.32},people()[1]],props:[{id:'box',asset:'box',on:'table',x:.45,size:.12}]};
 const drawn={...looks,carry:{sha256:sha,kind:'person',box:{left:300,top:20,right:700,bottom:1480},hands:[],held:[{what:'box',width:500,height:400}]}};
 const [box]=shows(only(compile(base(actions,close),{looks:drawn})),0).props;assert.equal(Math.round(box.seen.width),Math.round(500*.6*1080/1460));
 // A measurement that cannot be right is not used.
 drawn.carry.held[0].width=1900;assert.equal(Math.round(shows(only(compile(base(actions,close),{looks:drawn})),0).props[0].seen.width),Math.round(.12*1920));
});
test('a wish is a ghost first, and a changed picture is registered for the render',()=>{
 const actions=[...lively,{kind:'prop-look',prop:'box',asset:'form',phrase:'writes the',seconds:.4}];
 const c=compile(base(actions,{props:[{id:'box',asset:'box',on:'table',x:.5,size:.12,ghost:true}]})),b=only(c);
 assert.equal(shows(b,0).props[0].looks[0].look.ghost,true);assert.equal(shows(b,b.duration-1).props[0].looks[0].look.ghost,undefined);
 assert.ok(visualPaths(c.timeline.scenes[0]).has('assets/form.png'));assert.ok(c.timeline.assets.some(a=>a.id==='form'));assert.doesNotThrow(()=>validateMotionMedia(c.timeline));
});
test('objects slide on a surface and move on every frame; nothing else is drawn twice',()=>{
 const actions=[...lively,{kind:'prop-move',prop:'box',to:{on:'table',x:.62},phrase:'finally leave',seconds:.5}],c=compile(base(actions)),b=only(c),move=b.motion.actions.find(a=>a.kind==='prop-move');
 const drawn=new Set(pictureRuns(c.timeline.scenes[0]).map(r=>r.frame));for(let f=move.at+2;f<move.at+move.frames-1;f++)assert.ok(drawn.has(f),'frame '+f);
 assert.ok(drawn.size<b.duration*.6);assert.equal(shows(b,move.at+3).props[0].y,shows(b,0).props[0].y);
});
test('what is hidden, covers a face or crowds is named with its time',()=>{
 const wrong=(extra,message)=>assert.throws(()=>compile(base(lively,extra)),message);
 wrong({actors:[{...people()[0],x:.5},people()[1]]},/from 0\.0s: box \(x 0\.44 to 0\.56\) is hidden behind nora, who covers x/);
 wrong({actors:[people()[0],{...people()[1],x:.29}]},/nora \(.*\) and officer \(.*\) stand in front of each other/);
 wrong({props:[{id:'box',asset:'box',on:'floor',y:.95,x:.25,size:.45}]},/box covers the face of nora/);
 wrong({props:[{id:'box',asset:'box',on:'table',x:.5,size:.12},{id:'form',asset:'form',on:'table',x:.52,size:.12}]},/cover each other/);
});
test('a stamp keeps off the words of its object, also off those written later',()=>{
 const sheet=(text,actions)=>only(compile(base(actions,{props:[{id:'form',asset:'form',on:'table',x:.5,size:.24,text}]})));
 const inked=(b,f)=>{const [p]=shows(b,f).props,{text:t,area:a}=p.looks.at(-1).look,top=p.y+a.y;return {top,bottom:top+t.height}};
 const stamped=lively.map(a=>a.kind==='tag'?{...a,prop:'form'}:a),grown=stamped.map(a=>a.kind==='title'?{kind:'prop-look',prop:'form',text:{heading:'BOX',lines:['Nora']},phrase:'Now Nora',seconds:.3}:a);
 for(const b of [sheet({heading:'BOX'},stamped),sheet({heading:'BOX'},grown)]){
  const tag=b.motion.actions.find(a=>a.tag),last=b.motion.actions.find(a=>a.kind==='tag'&&!a.tag),f=last.at-1,at=tagBox(shows(b,f).props[0]),ink=inked(b,f);
  assert.ok(tag&&(at.top>=ink.bottom-2||at.bottom<=ink.top+2),JSON.stringify({at,ink}));
 }
 // Without words it stays where it always was.
 assert.deepEqual(only(compile(base(lively))).motion.actions.filter(a=>a.tag).length,1);
});
test('four seconds without a change are too long on a stage, and panels stay outside',()=>{
 assert.throws(()=>compile(base(lively.slice(0,1))),/Static gap over 4s/);
 assert.throws(()=>compile(base([...lively,{kind:'card',text:'x',sourceId:'S1',phrase:'Now Nora',seconds:.4}])),/card does not belong on a stage/);
});

// ---- looking at pictures ----
const canvas=(w,h,fill)=>{const raw=Buffer.alloc(w*h*4);for(let i=0;i<w*h;i++)raw.set(fill,i*4);return raw},box=(raw,w,[x0,y0,x1,y1],c)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)raw.set(c,(y*w+x)*4)};
test('pixels correct a rough position: the point moves onto the white hand, the area ends at the print',()=>{
 const raw=canvas(200,200,[0,0,0,0]);box(raw,200,[40,20,160,190],[30,60,120,255]);box(raw,200,[60,100,80,120],[252,252,250,255]);
 assert.deepEqual(visibleBox(raw,200,200),{left:40,top:20,right:160,bottom:190});
 const p=onHand(raw,200,200,.28,.55);assert.ok(p.x>=62&&p.x<78&&p.y>=102&&p.y<118);assert.equal(onHand(raw,200,200,.7,.3),null);
 const paper=canvas(200,200,[0,0,0,0]);box(paper,200,[20,20,180,180],[240,235,220,255]);box(paper,200,[20,20,180,40],[20,20,20,255]);
 const a=emptyArea(paper,200,200,{x0:.05,y0:.1,x1:.95,y1:.95});assert.ok(a.x0>=.1&&a.x1<=.9&&a.y0>=.2&&a.y1<=.9&&a.x1-a.x0>.7);
});
test('a curled corner does not push big words off the middle of the paper',()=>{
 const raw=canvas(200,200,[0,0,0,0]),cream=[250,248,233,255];box(raw,200,[20,20,180,180],cream);box(raw,200,[130,130,180,180],[90,90,90,255]);
 const seen=visibleBox(raw,200,200),area=emptyArea(raw,200,200,{x0:.1,y0:.1,x1:.65,y1:.9}),middle=middleArea(raw,200,200,area,seen);
 assert.ok(area.x1<=.65&&area.y1>.85);assert.ok(Math.abs(middle.x0+middle.x1-1)<=.01&&middle.x1>.85&&middle.y1<=.65);
 // Another even patch of the same drawing is not this paper.
 const two=canvas(200,200,[90,90,90,255]);box(two,200,[20,20,70,70],cream);box(two,200,[60,120,140,180],cream);
 assert.equal(middleArea(two,200,200,emptyArea(two,200,200,{x0:.1,y0:.1,x1:.35,y1:.35}),visibleBox(two,200,200)),null);
});
test('the white of a paper comes back; real openings and shadows stay open',()=>{
 const grey=[208,208,210,0],raw=canvas(300,200,grey),ink=[20,30,90,255],middle=(x,y)=>raw[(y*300+x)*4+3];
 for(const [x0,x1,y0,y1,inside] of [[20,140,20,180,[250,248,233,0]],[170,280,20,90,[206,209,209,0]],[170,280,110,180,[172,172,175,0]]]){box(raw,300,[x0,y0,x1,y1],ink);box(raw,300,[x0+3,y0+3,x1-3,y1-3],inside)}
 // The soft inner edge becomes solid with the paper, the soft outer edge stays.
 raw[(100*300+22)*4+3]=190;raw[(100*300+20)*4+3]=190;
 assert.equal(closeHoles(raw,300,200),1);assert.deepEqual([middle(80,100),middle(225,55),middle(225,145),middle(5,5)],[255,0,0,0]);assert.deepEqual([middle(22,100),middle(20,100)],[255,190]);
 assert.equal(closeHoles(raw,300,200),0);
});
test('a shoe that closes at the edge gets a margin; a leg that is cut there is refused',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'edge-test-'));
 try{
  const draw=(name,parts)=>{const raw=canvas(300,400,[0,0,0,0]);for(const [rect,c] of parts)box(raw,300,rect,c);const p=path.join(dir,name+'.png');command('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','300x400','-i','-','-frames:v','1',p],{input:raw});return p};
  const blue=[30,60,160,255],body=[[100,40,200,380],blue],height=p=>fs.readFileSync(p).readUInt32BE(20);
  const shoe=draw('shoe',[body,[[90,380,210,397],[10,10,10,255]],[[130,397,170,400],[10,10,10,255]]]),leg=draw('leg',[body,[[100,380,200,400],blue]]),clear=draw('clear',[body]);
  assert.equal(settleCutout(shoe,'shoe'),true);assert.equal(height(shoe),416);assert.equal(settleCutout(shoe,'shoe'),false);
  assert.throws(()=>settleCutout(leg,'leg'),/leg is cut off at the bottom edge/);assert.equal(height(leg),400);assert.equal(settleCutout(clear,'clear'),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('every picture is looked at once; the answer is checked and kept for that file',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'look-test-'));
 try{
  const file=id=>path.join(dir,id+'.png');
  for(const id of ['idle','box'])command('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=white:s=400x600','-frames:v','1','-pix_fmt','rgba',file(id)]);
  command('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=gray:s=800x450','-frames:v','1',file('office')]);
  const list=[{...cutout('idle','idle'),width:400,height:600},{...thing('box'),width:400,height:600},{...index.get('office'),width:800,height:450}],calls=[];
  const good=[{id:'idle',shows:'stands',facing:'left',hands:[{side:'left',state:'open',x:.3,y:.5},{side:'right',state:'holds',x:.7,y:.5,holds:'phone',box:{x0:.6,y0:.4,x1:.8,y1:.6}}]},{id:'box',shows:'a box',area:{x0:.2,y0:.2,x1:.8,y1:.8},hold:{x:.5,y:.75}},{id:'office',shows:'an office',ground:{y0:.8,y1:.99},surfaces:[{name:'table',x0:.2,x1:.5,y:.6}]}];
  const ask=async(name,prompt,{images})=>{calls.push([name,images.map(i=>i.label)]);assert.ok(images.every(i=>fs.statSync(i.path).size>1000));return {pictures:/repair/.test(name)?good:good.slice(0,2)}};
  const look=(items,answer=ask)=>lookAt(items,{fileOf:a=>file(a.id),cacheDir:path.join(dir,'cache'),ask:answer}),seen=await look(list);
  assert.deepEqual(seen.idle.hands.map(h=>[h.side,h.state]),[['left','open']]);assert.deepEqual(seen.idle.held,[{what:'phone',width:80,height:120}]);assert.equal(seen.office.ground.y1,.97);assert.deepEqual(seen.office.walls,[]);assert.deepEqual(seen.box.hold,{x:.5,y:.75});
  assert.deepEqual(await look(list),seen);assert.deepEqual(calls,[['look-1',['idle','box','office']],['look-1-repair-1',['idle','box','office']]]);
  await look([{...list[1],sha256:'b'.repeat(64)}],async()=>({pictures:[good[1]]}));
  // Only a picture that was drawn just now is compared with its request.
  const order={requests:{box:{prompt:'A closed box',after:'open_box'}},references:[{id:'case',shows:'a closed case'}],fileOf:a=>file(a.id),cacheDir:path.join(dir,'cache')},fault={what:'The lid is open',vi:'Nắp đang mở',request:'The lid lies flat on the box, a closed brown box with steel edges',reference:'case'};let told='';
  const judged=await lookAt(list.slice(0,2),{...order,ask:async(name,prompt)=>{told=prompt;return {pictures:[{...good[1],fault}]}}});
  assert.deepEqual(judged.box.fault,fault);assert.equal(judged.idle.fault,undefined);assert.match(told,/"request":"A closed box","drawnAfter":"open_box"/);assert.match(told,/a closed case/);
  assert.deepEqual(await lookAt(list.slice(0,2),{...order,ask:()=>assert.fail()}),judged);
  await assert.rejects(lookAt([{...list[1],sha256:'d'.repeat(64)}],{...order,ask:async()=>({pictures:[{...good[1],fault:{...fault,reference:'open_box'}}]})}),/choose the new reference from the list/);
  await assert.rejects(look([{...list[1],sha256:'c'.repeat(64)}],async()=>({pictures:[]})),/Return exactly the pictures box/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('a close-up cuts to the face, stays inside the painted picture and cuts back',()=>{
 const near={kind:'reframe',closeup:'nora',cut:true,tilt:3,phrase:'says no'},back={kind:'reframe',scale:1,x:0,y:0,cut:true,phrase:'the name'};
 const b=only(compile(base([...lively,near,back]))),[a,z]=b.motion.actions.filter(x=>x.kind==='reframe'),view=f=>shows(b,f).camera;
 assert.deepEqual(view(a.at-1),{scale:1,x:0,y:0});assert.ok(view(a.at).scale>=1.5&&view(a.at).tilt===3);assert.deepEqual(view(z.at),{scale:1,x:0,y:0});
 // The corners of the screen, taken back into the picture, still lie on it.
 const {scale,x,y,tilt}=view(a.at),r=-tilt*Math.PI/180;
 for(const u of [-960,960])for(const v of [-540,540]){const p=(u-x)/scale,q=(v-y)/scale,px=p*Math.cos(r)-q*Math.sin(r),py=p*Math.sin(r)+q*Math.cos(r);assert.ok(Math.abs(px)<=960&&Math.abs(py)<=540,[u,v,px,py].join())}
 // The head is on the screen and below the title.
 const face={x:.25*1920,y:.93*1080-.6*1080*.85},q=(face.x-960),w=(face.y-540),t=tilt*Math.PI/180;
 const sx=scale*(q*Math.cos(t)-w*Math.sin(t))+x+960,sy=scale*(q*Math.sin(t)+w*Math.cos(t))+y+540;assert.ok(sx>300&&sx<1620&&sy>200&&sy<900,sx+' '+sy);
 assert.ok(only(compile(base([...lively,{...near,closeup:'box',tilt:0},back]))).motion.actions.some(x=>x.closeup?.prop===0));
 assert.throws(()=>compile(base([...lively,near,{...back,phrase:'Now Nora'}])),/lasts 0\.\ds; 1 to 5 seconds/);
 assert.throws(()=>compile(base([...lively,{...near,closeup:'stranger'},back])),/unknown person or object: stranger/);
});
test('the light turns on its word and is still in between',()=>{
 const b=only(compile(base([...lively,{kind:'light',mood:'cold',phrase:'says no',seconds:.5},{kind:'light',mood:'day',phrase:'the name',seconds:.5}]))),[a,z]=b.motion.actions.filter(x=>x.kind==='light');
 assert.equal(shows(b,a.at-1).light,undefined);assert.deepEqual(shows(b,a.at+a.frames).light,[{mood:'cold',opacity:1}]);assert.equal(shows(b,z.at+z.frames).light,undefined);
 assert.throws(()=>compile(base([...lively,{kind:'light',mood:'pink',phrase:'says no'}])),/mood must be one of/);
});
test('the picture carries one short line of words at a time',()=>{
 const found=(props,actions=lively)=>{const b=only(compile(base(actions,{props})));return wordProblems(b,b.motion.actions).join(' | ')},box={id:'box',asset:'box',on:'table',x:.5,size:.12},form={id:'form',asset:'form',on:'floor',x:.5,y:.95,size:.14};
 assert.equal(found([box]),'');assert.match(found([box,{...form,text:{big:'NO'}}]),/box and form carry words at the same time/);
 assert.match(found([box,{...form,text:{heading:'RULES',lines:[{text:'One'}]}}]),/form carries 2 lines \(RULES \/ One\)/);
 assert.match(found([box,{...form,text:{lines:[{text:'A b c d e'}]}}]),/four words are the limit/);
 // Words that are gone before the next ones come are fine.
 assert.equal(found([box,{...form,text:{big:'NO'}}],[{kind:'prop-look',prop:'form',text:null,phrase:'on the table',seconds:.2},...lively]),'');
});
test('the chapter marker moves only where a chapter begins',()=>{
 const groups=['G01','G02','G03','G04'].map(id=>({id})),phases=[{group:'G01'},{group:'G02'},{group:'G04'}],timeline={scenes:[{audio:groups.map(g=>({id:g.id})),beats:groups.map(g=>({id:g.id+'-B01'}))}]};
 markChapters(timeline,{groups,story:{phases}});assert.deepEqual(timeline.scenes[0].beats.map(b=>b.marker.index),[1,2,2,3]);
 const plain={scenes:[{audio:[{id:'G01'}],beats:[{id:'G01-B01'}]}]};markChapters(plain,{groups});assert.equal(plain.scenes[0].beats[0].marker,undefined);
});

// ---- the director's loop ----
const person=id=>({sha256:sha,kind:'person',shows:'stands',box:{left:300,top:20,right:700,bottom:1480},facing:'left',held:[],hands:hands[id]});
const studied={...Object.fromEntries(['idle','worried','officer','host','startled'].map(id=>[id,person(id)])),box:{...looks.box,shows:'a box',hold:{x:.5,y:.5}},office:{...looks.office,shows:'an office'}};
const plan={id:'SC01',groups:['G01'],backgrounds:['office'],cast:[{role:'nora',assets:['idle','worried']},{role:'officer',assets:['officer']}],props:['box'],staging:'A desk'};
const push={kind:'reframe',scale:1.1,x:-40,y:0,phrase:'Now Nora',seconds:2.5},busy=[...lively,push];
const common={index,words:speech.words,audio:speech.audio,project,sources:[{id:'S1'}],measure,looks:studied,fileOf:a=>a.path,log:()=>{}},answer=beat=>({groups:[{id:'G01',beats:[beat]}]});
test('the director corrects what fails, then improves what it sees, and never keeps a broken version',async()=>{
 const asked=[],better=base([...busy,{kind:'prop-move',prop:'box',to:{on:'table',x:.62},phrase:'finally leave',seconds:.4}]),broken=base(busy,{actors:[{...people()[0],x:.5},people()[1]]});
 const replies={'acting-SC01':answer(base(lively.slice(0,1))),'acting-SC01-fix-1':answer(base(busy)),'review-SC01-1':{problems:['The box never leaves'],...answer(better)},'review-SC01-2':{problems:['Try the middle'],...answer(broken)}};
 const result=await actScene({...common,scene:plan,groups:[group],cast:['idle','worried','officer','box','office'],context:[{id:'G01',en}],reviews:2,
  ask:async(name,prompt,{images})=>{asked.push([name,images.length,prompt]);if(!replies[name]&&/fix/.test(name))return answer(broken);assert.ok(replies[name],name);return replies[name]},stills:(timeline,frames)=>frames.map(f=>f+'.jpg')});
 assert.deepEqual(asked.map(a=>a[0]).slice(0,4),['acting-SC01','acting-SC01-fix-1','review-SC01-1','review-SC01-2']);
 assert.match(asked[1][2],/Static gap over 4s/);assert.ok(asked[2][1]>=5);assert.match(asked[0][2],/box@0\.\d/);
 assert.ok(result.timeline.scenes[0].beats[0].motion.actions.some(a=>a.kind==='prop-move'),'the first improvement is kept');
 const moments=keyMoments(result.timeline.scenes[0],speech.words);assert.ok(moments.length>=5&&moments.every((m,i)=>!i||m.frame>moments[i-1].frame));
 assert.ok(keyMoments(result.timeline.scenes[0],speech.words,3).length===3);
});
test('a finished scene is kept; a wish starts from the directions so far; a repair is remembered',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'act-test-')),asked=[];let reply=answer(base(busy));
 // Every episode opens with the presenter; that beat is not left to the model.
 const start={id:'G00',en:'What—WHAT?! A box needs a name before it may leave the country at all. Alright, let\'s cure that brain rot.',vi:'Tiếng Việt',direction:'Calm',sourceIds:['S1']},both=estimatedSpeech([start,group]);
 const opening={id:'SC00',groups:['G00'],backgrounds:['office'],cast:[{role:'host',assets:['host','startled']}],props:['box'],staging:'The presenter is startled'};
 const intro={groups:[{id:'G00',beats:[base([{kind:'tag',prop:'box',text:'NAME',tone:'red',phrase:'a name',seconds:.3},{kind:'pose',role:'host',asset:'startled',phrase:'leave the'},{kind:'pose',role:'host',asset:'host',phrase:'Alright'},{kind:'tag',prop:'box',text:'',phrase:'cure that',seconds:.3},{...push,phrase:'before it'}],{phrase:'wrong on purpose',actors:[{role:'host',asset:'host',x:.25,ground:.93,height:.6}]})]}]};
 const run=(second,{story,...more}={})=>director({...common,words:both.words,audio:both.audio,plans:[opening,second],script:{groups:[start,group],...(story?{story}:{})},cacheDir:dir,ask:async(name,prompt)=>{asked.push([name,prompt]);return /SC00/.test(name)?intro:reply},...more});
 try{
  const [first,scene]=await run(plan).scenes();assert.deepEqual(asked.map(a=>a[0]).sort(),['acting-SC00','acting-SC01']);
  const [b01,b02]=first.groups[0].beats;assert.deepEqual([b01.motion.template,b01.motion.actions[0].asset,b02.id,b02.phrase],['signature','startled','B02','a box needs a']);
  await run(plan).scenes();assert.equal(asked.length,2);
  // New pictures with the same plan are only checked again, without a question.
  const again=await run(plan,{looks:{...studied,box:{...studied.box,hold:{x:.4,y:.5}}},ask:()=>assert.fail('asked')}).scenes();assert.deepEqual(again,[first,scene]);
  const wish={...plan,notes:['Let the box leave at the end']};reply=answer(base([...busy,{kind:'prop-move',prop:'box',to:{on:'table',x:.62},phrase:'finally leave',seconds:.4}]));
  await run(wish).scenes();assert.equal(asked.at(-1)[0],'acting-SC01-change');assert.match(asked.at(-1)[1],/wishes: Let the box leave/);
  const [fixed]=await run(wish).repair([scene],'The stamp comes too late',[{scene:'SC01',message:'The paper was missing'},{scene:'SC07',message:'Not here'}]);assert.match(asked.at(-1)[1],/The stamp comes too late\nAlready corrected in an earlier round, and it has to stay corrected: \["The paper was missing"\]/);
  const count=asked.length,kept=await run(wish).scenes();assert.equal(asked.length,count);assert.deepEqual(kept[1],fixed);
  // The allowance runs out while a review is being corrected. The scene is not taken for finished: the next run reviews it again.
  const failed='Worker node failed: Error: Codex failed or quota exhausted. No paid fallback. ',stills=(timeline,frames)=>frames.map(f=>f+'.jpg'),later={...plan,staging:'Another desk'};
  const act=(second,better,reason)=>run(second,{stills,ask:async name=>{
   asked.push([name]);if(/fix/.test(name))throw Error(failed+reason);
   return /review/.test(name)?{problems:['The box never leaves'],...(better?reply:answer(base(busy,{actors:[{...people()[0],x:.5},people()[1]]})))}:answer(base(busy));
  }}).scenes();
  await assert.rejects(act(later,false,'You’ve hit your usage limit. Try again at 2:30 AM.'),/usage limit/);
  const from=asked.length,[,ended]=await act(later,true);assert.deepEqual(asked.slice(from).map(a=>a[0]),['review-SC01-1']);
  assert.ok(ended.groups[0].beats[0].motion.actions.some(a=>a.kind==='prop-move'),'the improvement was not lost');
  // Any other failure only costs the improvement.
  const [,plain]=await act({...plan,staging:'A third desk'},false,'Connection closed');assert.ok(plain.groups[0].beats[0].motion.actions.every(a=>a.kind!=='prop-move'));
  // The main character has to be there when the story needs it.
  reply=answer(base(busy,{actors:[people()[1]]}));
  await assert.rejects(run({...plan,notes:['x']},{story:{role:'nora',setup:{group:'G01',quote:'x'},decision:{group:'G01',quote:'says no'}}}).scenes(),/Show nora in G01/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
