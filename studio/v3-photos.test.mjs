import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {run} from './factory-providers.mjs';
import {allPhotos,archive,creditOf,findPhotos,fromOpenverse,fromWiki,keepPhoto,licence,photoCredits,photoLook,settlePhotos,shownPhotos,timesSaid,withPhotos} from './v3-photos.mjs';
import {publicDescription} from './v3-export.mjs';

const page=(more={},meta={})=>({title:'File:Port of Example.jpg',imageinfo:[{mime:'image/jpeg',width:3000,height:2000,url:'https://upload.wikimedia.org/a/b.jpg',thumburl:'https://upload.wikimedia.org/thumb/a/1280px-b.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Port.jpg',
 extmetadata:Object.fromEntries(Object.entries({LicenseShortName:'CC BY 4.0',LicenseUrl:'https://creativecommons.org/licenses/by/4.0/',Artist:'<a href="x">Ann <b>Other</b></a>',ImageDescription:'The port &amp; its cranes',...meta}).map(([k,value])=>[k,{value}])),...more}]});
const script={groups:[{id:'G00',en:'Welcome to the port of Example.',sourceIds:['S1']},{id:'G01',en:'The port of Example opened. Then the port closed.',sourceIds:['S1']},{id:'G02',en:'Perhaps the mayor of Example knew.',sourceIds:['S1']}],story:{theories:[{id:'T1',group:'G02'}]}};
const photo={id:'photo_g01_ab',group:'G01',quote:'port of Example',subject:'Port of Example',name:'Port of Example',title:'Port',author:'Ann Other',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',source:'https://commons.wikimedia.org/wiki/File:Port.jpg'};

test('Only terms without conditions on the video are accepted',()=>{
 for(const [name,want] of [['CC BY 2.0','CC BY 2.0'],['CC-BY-4.0','CC BY 4.0'],['CC BY 3.0 us','CC BY 3.0 US'],['CC0','CC0 1.0'],['Public domain','Public domain'],['PD-USGov','Public domain']])assert.equal(licence(name)?.license,want,name);
 for(const name of ['CC BY-SA 4.0','CC BY-NC 2.0','CC BY-ND 2.0','GFDL','No restrictions','Fair use','',undefined])assert.equal(licence(name),null,String(name));
 assert.equal(licence('CC BY 4.0','javascript:alert(1)').licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
});
test('A file from Wikipedia needs a free licence, an author and a usable size',()=>{
 const c=fromWiki(page());assert.equal(c.author,'Ann Other');assert.equal(c.about,'The port & its cranes');assert.equal(c.url,'https://upload.wikimedia.org/thumb/a/1280px-b.jpg');
 for(const [more,meta] of [[{width:500}],[{mime:'image/svg+xml'}],[{},{LicenseShortName:'CC BY-SA 4.0'}],[{},{Artist:''}],[{},{Categories:'AI-generated images'}],[{},{NonFree:'true'}],[{thumburl:'https://evil.example/a.jpg'}],[{thumburl:'http://upload.wikimedia.org/a.jpg'}]])assert.equal(fromWiki(page(more,meta)),null,JSON.stringify([more,meta]));
});
test('Openverse gives Flickr pictures with a known author, not its unchecked public domain mark',()=>{
 const r={license:'by',license_version:'2.0',license_url:'https://creativecommons.org/licenses/by/2.0/',width:1024,height:683,url:'https://live.staticflickr.com/1/2.jpg',title:'Port',creator:'Ann Other',foreign_landing_url:'https://www.flickr.com/photos/1/2'};
 assert.equal(fromOpenverse(r).license,'CC BY 2.0');
 for(const x of [{license:'pdm'},{license:'by-sa'},{creator:''},{mature:true},{url:'https://example.com/a.jpg'}])assert.equal(fromOpenverse({...r,...x}),null);
});
test('The main picture of an article comes first, also from its second page',async()=>{
 const own=title=>({...page(),title}),answers=[{query:{pages:[{pageimage:'Quay_at_dawn.jpg'}]}},{query:{pages:[own('File:Sea.jpg'),own('File:Port of Example.jpg')]},continue:{gimcontinue:'1|Q'}},{query:{pages:[own('File:Quay at dawn.jpg')]}}];
 const found=await archive({pause:0,fetcher:async()=>({ok:true,json:async()=>answers.shift()})}).article('Port of Example','Port of Example');
 assert.deepEqual(found.map(c=>c.title),['Quay at dawn','Port of Example','Sea']);
});
test('An archive that refuses is not asked again',async()=>{
 let n=0;const net=archive({pause:0,log(){},fetcher:async()=>{n++;return {ok:false,status:429}}});
 assert.deepEqual(await net.commons('port'),[]);assert.deepEqual(await net.commons('harbour'),[]);assert.equal(n,1);
 await assert.rejects(net.download('https://example.com/a.jpg','/nowhere'),/Unknown photo host/);
 // A photo server that asks for patience gets it; one that keeps refusing is left alone.
 const to=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'photos-')),'a'),url='https://upload.wikimedia.org/a.jpg',bytes=Buffer.concat([Buffer.from('ffd8ff','hex'),Buffer.alloc(20000)]);let left=1,asked=0;
 const slow=archive({pause:0,patience:1,log(){},fetcher:async()=>{asked++;return left-->0?{ok:false,status:429,headers:new Headers()}:{ok:true,status:200,headers:new Headers(),arrayBuffer:async()=>bytes}}});
 await slow.download(url,to);assert.equal(asked,2);assert.equal(fs.statSync(to).size,bytes.length);
 left=99;await assert.rejects(slow.download(url,to),/refuses more/);assert.equal(asked,5);await assert.rejects(slow.download(url,to),/busy/);assert.equal(asked,5);
});
test('Photos stay with their words, never stand beside a theory and can be taken out',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'photos-'));
 fs.writeFileSync(path.join(dir,'photos.json'),JSON.stringify({photos:[photo,{...photo,id:'p2',group:'G02',quote:'mayor of Example'},{...photo,id:'p3',quote:'the port'},{...photo,id:'p4',quote:'old words'},{...photo,id:'p5',group:'G00'}]}));
 assert.deepEqual(allPhotos(dir,script).map(p=>p.id),[photo.id]);
 keepPhoto(dir,photo.id,false);assert.deepEqual(shownPhotos(dir,script),[]);assert.equal(allPhotos(dir,script).length,1);
 keepPhoto(dir,photo.id,true);assert.equal(shownPhotos(dir,script).length,1);assert.throws(()=>keepPhoto(dir,'x',true));
 const plans=[{id:'SC01',groups:['G01'],props:['box']},{id:'SC02',groups:['G02'],props:[]}],next=withPhotos(plans,[photo]);
 assert.deepEqual(next[0].props,['box',photo.id]);assert.equal(next[1],plans[1],'other scenes keep their directions');
 assert.equal(timesSaid('The port, the port!','the port'),2);
});
test('The director shows a photo on its words, large enough, with nothing but its credit',()=>{
 const index=new Map([[photo.id,{credit:creditOf(photo)}]]),groups=(prop={},actions=[{kind:'prop-reveal',prop:'pic',phrase:'port of Example'}])=>[{id:'G01',beats:[{phrase:'',props:[{id:'pic',asset:photo.id,on:'wall',x:.5,y:.4,size:.3,hidden:true,text:{big:'WRONG'},...prop}],motion:{actions}}]}];
 const good=settlePhotos(groups(),[photo],index);assert.deepEqual(good.bad,[]);assert.deepEqual(good.groups[0].beats[0].props[0].text.lines,['Port of Example','Ann Other, CC BY 4.0']);
 assert.deepEqual(settlePhotos(good.groups,[photo],index),good,'settling twice changes nothing');
 for(const [prop,actions,why] of [[{size:.1},undefined,/at least/],[{heldBy:'maya'},undefined,/nobody holds/],[{},[{kind:'prop-reveal',prop:'pic',phrase:'closed'}],/on the words/],[{},[{kind:'prop-reveal',prop:'pic',phrase:'port of'},{kind:'tag',prop:'pic',text:'X'}],/not tag/]])assert.match(settlePhotos(groups(prop,actions),[photo],index).bad.join(),why);
 assert.match(settlePhotos([{id:'G01',beats:[{phrase:'',motion:{actions:[]}}]}],[photo],index).bad.join(),/Show the photo/);
 assert.equal(creditOf({...photo,author:'an unknown author',license:'CC0 1.0'}).lines[1],'CC0 1.0');assert.deepEqual(creditOf(photo).lines,['Port of Example','Ann Other, CC BY 4.0']);
 // Every line has to pass the check of the stage, also one printed by an earlier version.
 for(const [author,license,line] of [['A very long name of an archive','Public domain','Credit: see description'],['A very long name of an archive','CC BY 2.0','CC BY 2.0, see description'],['Daniel Torok','Public domain','Photo: Daniel Torok'],['Bernt Rostad','CC BY 2.0','Bernt Rostad, CC BY 2.0'],['an unknown author','CC0 1.0','CC0 1.0']]){
  assert.equal(creditOf({name:'X',author,license}).lines[1],line);assert(line.length<=26);
  const old=new Map([[photo.id,{license:license+' · '+author+' · https://example.org',credit:{lines:['X','Photo: '+author+', '+license],tone:'dark'}}]]);assert.equal(settlePhotos(groups(),[photo],old).groups[0].beats[0].props[0].text.lines[1],line);
 }
 assert.match(publicDescription({description:'Text',script:{}},[photo]),/Photos:\n- Port of Example: Port, by Ann Other, CC BY 4\.0/);assert.equal(publicDescription({description:'Text',script:{}}),'Text');
});
test('The search makes prints, credits them and lets the AI refuse every picture',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'photos-')),jpg=path.join(dir,'in.jpg');run('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc=s=1200x800','-frames:v','1',jpg]);
 const net={article:async()=>[fromWiki(page()),{...fromWiki(page()),source:'https://commons.wikimedia.org/wiki/File:Broken.jpg',url:'broken'}],commons:async()=>[],openverse:async()=>[],download:async(url,to)=>fs.writeFileSync(to,url==='broken'?'no picture':fs.readFileSync(jpg))};
 const go=async(name,pick,before)=>{
  const folder=path.join(dir,name),made=[];fs.mkdirSync(folder);let asked=[];
  const ask=async(step,prompt,{images=[]}={})=>{asked.push(step);if(images.length===0)return {photos:[{group:'G01',quote:'port of Example',subject:'Port of Example',name:'Port of Example',article:'Port of Example',query:'example port',vi:'Cảng thật trông thế này'}]};assert.ok(images.every(x=>fs.existsSync(x.path)));return {choices:[{subject:'Port of Example',id:pick?images[0].label.split(' ')[0]:null,clear:pick!=='unclear',shows:'A port with cranes'}]}};
  const photos=await findPhotos({folder,out:path.join(folder,'out'),relative:p=>path.relative(dir,p),script,sources:[],minutes:5,before,ask,work:path.join(folder,'work'),register:a=>made.push(a),net,log(){}});
  return {folder,photos,made,asked};
 };
 const {folder,photos,made:[a]}=await go('a',true);
 assert.equal(photos.length,1);assert.equal(photos[0].vi,'Cảng thật trông thế này');assert.equal(allPhotos(folder,script).length,1);
 assert.equal(a.category,'prop');assert.equal(a.alpha,true);const {box,area}=photoLook(a);assert.ok(box.left>0&&box.right<a.width&&area.y0>.6&&area.y1<1);
 const raw=run('ffmpeg',['-v','error','-i',path.join(dir,a.path),'-f','rawvideo','-pix_fmt','rgba','-'],{encoding:null});assert.equal(raw.length,a.width*a.height*4);assert.equal(raw[3],0);assert.equal(raw[(Math.round(a.height*.9)*a.width+Math.round(a.width/2))*4+3],255);
 const none=await go('b',false);assert.deepEqual(none.photos,[]);assert.deepEqual(none.made,[]);
 assert.deepEqual((await go('d','unclear')).photos,[],'a picture that needs an explanation is left out');
 const out=photos.map(p=>({...p,removed:true})),again=await go('c',true,out);assert.deepEqual(again.photos,[],'a refused picture does not come back');assert.deepEqual(again.asked,['photo-subjects']);assert.deepEqual(allPhotos(again.folder,script),out,'it can still be taken back');
 await assert.rejects(go('e',true,photos),/exact words that occur once in a listed group/,'the group of a photo in use is taken');
 await assert.rejects(go('f',true,[1,2,3,4].map(n=>({...photos[0],id:'p'+n}))),/all its photographs/);
});
