import {insist} from './core.mjs';
import {actorBox,actorState,cameraState,handPoint,propState,titleState} from '../packages/example/src/studio-v3/motion.mjs';

// A stage is one long beat: one place, its people and its objects stay, and what
// is said is shown by what they do. This file turns the objects a director names
// into measured drawings and checks that nothing floats, hides or covers a face.
export const stageKinds=['prop-look','tag','prop-move','prop-hide','title'];
// The light of a stage. "day" is the picture as it was painted.
export const MOODS=['day','warm','cold','dark','alarm'];
export const TONES=['dark','red','green','amber'];
const round=v=>Math.round(v*100)/100,rounded=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,round(v)]));
const line=(v,max,name)=>{insist(typeof v==='string'&&v.trim()&&v.length<=max,name+' needs 1 to '+max+' characters');return v.trim()};
const tone=v=>{insist(v===undefined||TONES.includes(v),'tone must be one of '+TONES.join(', '));return v??'dark'};

function writing(t,name){
 if(!t)return null;
 const result={tone:tone(t.tone)};
 if(t.heading!==undefined)result.heading=line(t.heading,24,'Heading on '+name);
 if(t.big!==undefined)result.big=line(t.big,14,'Big word on '+name);
 if(t.lines!==undefined){
  insist(Array.isArray(t.lines)&&t.lines.length<=5,'At most five lines on '+name);
  result.lines=t.lines.map(l=>{const {text,mark}=typeof l==='string'?{text:l}:l;insist(mark===undefined||['check','cross','open'].includes(mark),'mark must be check, cross or open');return {text:line(text,26,'Line on '+name),...(mark?{mark}:{})}});
 }
 insist(result.heading||result.big||result.lines?.length,'Empty text on '+name);
 return result;
}
// Widths of Arial Bold as a fraction of its size. Lines break between words, so a
// narrow paper keeps large letters. The rows are fixed here, not in the browser.
const WIDTHS=new Map([[.278,'ijlI.,/ '],[.333,"ft-!:;()'"],[.389,'r'],[.5,'z'],[.556,'aceksvxyJ0123456789$_'],[.611,'bdghnopquFTLZ?+=’'],[.667,'EPSVXY'],[.722,'ABCDHKNRU&'],[.778,'wGOQ'],[.889,'m%'],[.944,'WM—']].flatMap(([w,list])=>[...list].map(c=>[c,w])));
export const wide=s=>[...s].reduce((n,c)=>n+(WIDTHS.get(c)??.72),0);
function rowsOf(text,room){
 const rows=[];
 for(const word of text.split(' ')){
  if(wide(word)>room)return null;
  const last=rows.at(-1);
  if(last&&wide(last+' '+word)<=room)rows[rows.length-1]=last+' '+word;else rows.push(word);
 }
 return rows;
}
// The heights are those of the compositor, as fractions of the size of letters.
// Lines under a big word are a little larger, see WritingView.
function layOut(t,area,size){
 const more=t.big?1.2:1,room=area.width/size*.985,heading=t.heading?rowsOf(t.heading,room):[],big=t.big?rowsOf(t.big,room/1.7):[],lines=(t.lines??[]).map(l=>({...l,rows:rowsOf(l.text,room/more-(l.mark?1.3:0))}));
 if(!heading||!big||lines.some(l=>!l.rows))return null;
 const height=heading.length*1.14+(heading.length?.5:0)+big.length*1.8+lines.reduce((n,l)=>n+(l.rows.length*1.14+.24)*more,0);
 return height*size<=area.height?{...t,...(t.heading?{headingRows:heading}:{}),...(t.big?{bigRows:big}:{}),...(t.lines?{lines}:{}),size,height:round(height*size)}:null;
}
// Where a text can stand. Big words belong in the middle of the paper.
const roomsFor=(t,{area,middle})=>t.big&&middle?[middle,area]:[area,...(middle?[middle]:[])];
// Letters should have 30 pixels. Where the place is tight, 27 will do.
const LETTERS={most:64,good:30,least:27};
// The strip at the top that belongs to the title, in pixels.
const TITLE=122,underTitle=(left,right)=>right>300&&left<1620;
const between=(v,lo,hi)=>lo>hi?(lo+hi)/2:Math.min(hi,Math.max(lo,v)),floor2=v=>Math.floor(v*100+1e-6)/100,ceil2=v=>Math.ceil(v*100-1e-6)/100;
// A sheet pinned to a small board may hang over its edges, but not over a screen.
const pinned=s=>{const w=s.x1-s.x0,h=s.y1-s.y0;return /screen|monitor|display|window/i.test(s.name)?s:{...s,x0:s.x0-w*.12,x1:s.x1+w*.12,y0:s.y0-.05,y1:s.y1+h*.6}};
const spots=setting=>[...(setting.surfaces??[]).map(s=>({...s,kind:'top'})),...(setting.walls??[]).map(s=>({...pinned(s),kind:'wall'})),{name:'floor',kind:'floor',x0:0,x1:1,y:setting.ground.y1}];
// The widest an object of this shape may be at one place without leaving it or
// reaching the title.
function widest(s,ratio,titled){
 const lid=titled&&underTitle(s.x0*1920,s.x1*1920)?TITLE:8;
 return s.kind==='wall'?Math.min(s.x1-s.x0,(s.y1*1080-Math.max(s.y0*1080,lid))*ratio/1920):Math.min(s.kind==='floor'?1:(s.x1-s.x0)/.7,(s.y*1080-lid)*ratio/1920);
}
const shape=({box:b})=>(b.right-b.left)/(b.bottom-b.top);
// What the director is told, so that sizes are right the first time.
export const largest=(setting,eye)=>Object.fromEntries(spots(setting).map(s=>[s.name,floor2(Math.min(.5,widest(s,shape(eye),true)))]));

// One drawing at the size it has on screen, measured from the middle of the
// lower edge of what is seen. `eye` holds what was measured in the picture.
function drawing(asset,eye,width,{ghost,text}){
 const {left,top,right,bottom}=eye.box,k=width*1920/(right-left),seen={width:(right-left)*k,height:(bottom-top)*k};
 const image={x:-seen.width/2-left*k,y:-seen.height-top*k,width:asset.width*k,height:asset.height*k};
 const part=a=>rounded({x:image.x+a.x0*image.width,y:image.y+a.y0*image.height,width:(a.x1-a.x0)*image.width,height:(a.y1-a.y0)*image.height});
 return {path:asset.path,image:rounded(image),seen:rounded(seen),...(eye.area?{area:part(eye.area)}:{}),...(eye.middle?{middle:part(eye.middle)}:{}),...(ghost?{ghost:true}:{}),...(text?{text}:{})};
}
// A stamp of two words or more may take two rows, whatever gives larger letters.
function stamp(t,look,name){
 if(!t?.text)return null;
 const text=line(t.text,18,'Tag on '+name).toUpperCase(),{seen,area}=look,words=text.split(' ');
 const ways=[[text],...words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')])];
 const fit=rows=>Math.min(58,seen.height*.46/(rows.length*1.05),seen.width*1.12/(Math.max(...rows.map(r=>wide(r)+r.length*.03))+.9)),rows=ways.sort((a,b)=>fit(b)-fit(a)||a.length-b.length)[0];
 const at=area&&!look.text?{x:area.x+area.width/2,y:area.y+area.height/2}:{x:seen.width*.12,y:-seen.height*.62};
 return {text,rows,tone:tone(t.tone),size:round(Math.max(28,fit(rows))),...rounded(at)};
}

// `actions` are those of the beat in the order in which they happen. What is only
// a little off is put right here: an object moves onto its table, shrinks to fit
// its wall or grows until its words can be read. The rest is collected in `wrong`.
export function openStage({out,beat,actions,find,look,pose=()=>null,actors}){
 const setting=look(beat.background),names=new Map(),name=i=>out.props[i].id,wrong=[],bad=new Set(),titled=!!out.title||actions.some(a=>a.kind==='title');
 const fault=(id,message)=>{bad.add(id);if(!wrong.includes(message))wrong.push(message)};
 insist(setting.ground,'No standing room was measured in '+beat.background);
 const {y0,y1}=setting.ground,all=spots(setting);
 for(const a of out.actors)a.ground=between(a.ground,y0,y1);
 const spotOf=(p,label)=>{
  if(p.role!==undefined||p.heldBy!==undefined)return null;
  const s=all.find(s=>s.name===(p.on??'floor'));
  if(!s)fault(label,'No surface named '+p.on+' in '+beat.background+'. Use '+all.map(s=>s.name).join(', '));
  return !s||s.kind==='floor'?{...all.at(-1),y:between(p.y??Math.max(...out.actors.map(a=>a.ground),y0),y0,y1)}:s;
 };
 const place=(p,seen,label)=>{
  const s=spotOf(p,label);
  if(!s){
   const role=p.role??p.heldBy;insist(actors.has(role),'Unknown holder of '+label+': '+role);
   insist(p.hand===undefined||['left','right'].includes(p.hand),'hand must be left or right, as seen on screen');
   return {role,...(p.hand?{hand:p.hand}:{})};
  }
  if(!Number.isFinite(p.x))fault(label,label+' needs x, the middle of the object');
  const half=seen.width/3840,tall=seen.height/2160,x=Number.isFinite(p.x)?p.x:(s.x0+s.x1)/2;
  if(s.kind==='floor')return {x:between(x,half+.004,.996-half),floor:s.y,on:'floor'};
  if(s.kind==='top')return {x:between(x,s.x0+half*.7,s.x1-half*.7),floor:s.y,on:s.name};
  // x and y are the middle of what hangs there.
  const lid=titled&&underTitle(s.x0*1920,s.x1*1920)?TITLE/1080:0;
  return {x:between(x,s.x0+half,s.x1-half),floor:between(p.y??(s.y0+s.y1)/2,Math.max(s.y0,lid)+tall,s.y1-tall)+tall,on:s.name,hangs:true};
 };
 // An object that a drawn pose takes or puts down has the size it has in that
 // drawing, so it does not shrink or grow on the way into the hands.
 const inHands=id=>{
  const poses=beat.motion.actions.filter(a=>a.kind==='pose'),taking=poses.find(a=>a.takes===id),giving=poses.find(a=>a.puts?.prop===id);
  const role=(taking??giving)?.role,actor=out.actors.find(a=>a.role===role),source=taking?.asset??(beat.actors??[]).find(a=>a.role===role)?.asset;
  const eye=source&&pose(source);if(!actor||!eye)return null;
  const held=[...(eye.held??[])].sort((a,b)=>b.width*b.height-a.width*a.height)[0];
  return held?held.width*actor.height*1080/(eye.box.bottom-eye.box.top)/1920:null;
 };
 // One factor for all that an object shows and does in this beat: large enough
 // for its words, small enough for every place where it stands.
 const fit=(p,id,start)=>{
  let now={asset:p.asset,width:start,text:p.text,spot:spotOf(p,id)},least=0,good=0,room={n:.5/start,name:'the picture'},tight=null;
  const see=()=>{
   const eye=look(now.asset),n=now.spot?widest(now.spot,shape(eye),titled)/now.width:1.6;
   if(n<room.n)room={n,name:now.spot?.name??'a hand'};
   if(!now.text||!eye.area)return;
   const t=writing(now.text,id),place=drawing(find(now.asset),eye,now.width,{}),{area}=place,fits=(k,size)=>roomsFor(t,place).some(r=>layOut(t,{width:r.width*k,height:r.height*k},size));
   let k=.3;while(k<8&&!fits(k,LETTERS.least))k+=.02;
   if(k>least){least=k;tight={eye,width:now.width,area}}
   while(k<8&&!fits(k,LETTERS.good))k+=.02;good=Math.max(good,k);
  };
  see();
  for(const a of actions){
   if(a.kind==='prop-look'&&a.prop===id){const asset=a.asset??now.asset,same=asset===now.asset;now={...now,asset,width:a.size??(same?now.width:now.width*shape(look(asset))/shape(look(now.asset))),text:a.text===undefined?(same?now.text:null):a.text}}
   else if(a.kind==='prop-move'&&a.prop===id)now={...now,spot:spotOf(a.to??{},id)};
   else if(a.puts?.prop===id)now={...now,spot:spotOf(a.puts,id)};
   else continue;
   see();
  }
  if(least<=room.n){
   const k=Math.min(room.n,Math.max(good,1));
   if(start*k<.04)fault(id,room.name+' has no room for '+id+'. Put it on something larger');
   return k;
  }
  const need=tight.width*least,others=all.filter(s=>s.name!==room.name&&widest(s,shape(tight.eye),titled)>=need).map(s=>s.name),rows=Math.floor(tight.area.height*room.n/LETTERS.least/1.38),letters=Math.floor(tight.area.width*room.n/LETTERS.least/.6);
  fault(id,'The words on '+id+' need a width of '+ceil2(need)+' to be readable, but '+room.name+' has room for '+floor2(tight.width*room.n)+(rows>0&&letters>2?', which holds '+rows+(rows>1?' rows':' row')+' of about '+letters+' letters':'')+'. '+(others.length?'They would fit on '+others.join(' or on ')+'. Move it there, or use':'Use')+' fewer and shorter lines');
  return room.n;
 };
 // `size` is the width of what is seen, as a fraction of the picture width.
 const state=[];
 out.props=out.props.map((_,i)=>{
  const p=beat.props[i],id=p.id;insist(typeof id==='string'&&/^[a-z][a-z0-9_-]{0,30}$/.test(id)&&!names.has(id),'Every object on a stage needs its own short id');
  insist(Number.isFinite(p.size)&&p.size>=.04&&p.size<=.5,'size of '+id+' must be 0.04 to 0.5');
  const drawn=inHands(id),wished=drawn&&drawn>p.size*.45&&drawn<p.size*2.2?drawn:p.size,k=fit(p,id,wished),width=wished*k;
  const asset=find(p.asset),eye=look(p.asset),text=writing(p.text,id);
  insist(!text||eye.area,'No empty area for text was measured on '+p.asset);
  names.set(id,i);
  const first=drawing(asset,eye,width,{ghost:p.ghost,text}),where=place(p,first.seen,id);
  state.push({asset:p.asset,k,width,look:first,text,place:where,shown:!p.hidden,looks:[first]});
  return {id,path:asset.path,look:first,place:where,hold:eye.hold??{x:.5,y:.5},...(p.hidden?{hidden:true}:{}),tag:stamp(p.tag,first,id),atFrame:0};
 });
 // An arm is short: what a person takes or puts down is right beside the body.
 const reach=(i,where,person)=>{
  if(!person||where.role||bad.has(name(i)))return;
  const b=bodyBox(person),half=state[i].look.seen.width/2,arm=.08*1920,x=where.x*1920,off=Math.max(b.left-(x+half),x-half-b.right);
  if(off>arm*1.4)fault(name(i),person.role+' at x '+round(person.x)+' cannot reach '+name(i)+' at x '+round(where.x)+'. It must be between x '+round((b.left-arm-half)/1920)+' and '+round((b.right+arm+half)/1920)+', or '+person.role+' stands closer');
 };
 const index=v=>{const i=names.get(v);insist(i!==undefined,'Unknown object: '+v+'. Objects here: '+[...names.keys()].join(', '));return i};
 const visible=(i,what)=>insist(state[i].shown,what+' before '+name(i)+' is visible');
 return {
  wrong,bad,
  // Returns what the compositor needs for one action.
  act(a,person){
   if(a.kind==='title')return {text:line(a.text,40,'Title')};
   const i=index(a.prop),s=state[i],id=name(i);
   if(a.kind==='prop-reveal'){insist(!s.shown,id+' is already visible. Give it "hidden":true in props to reveal it later');s.shown=true;return {prop:i}}
   if(a.kind==='prop-hide'){visible(i,'Hide');s.shown=false;return {prop:i}}
   if(a.kind==='tag'){visible(i,'Tag');return {prop:i,tag:stamp(a,s.look,id)}}
   if(a.kind==='prop-look'){
    visible(i,'Change');
    const asset=a.asset??s.asset,eye=look(asset),width=a.size?a.size*s.k:asset===s.asset?s.width:s.width*shape(eye)*s.look.seen.height/s.look.seen.width;
    const text=a.text===undefined?(asset===s.asset?s.text:null):writing(a.text,id);
    insist(!text||eye.area,'No empty area for text was measured on '+asset);
    const from=s.look,to=drawing(find(asset),eye,width,{ghost:a.ghost,text});
    insist(JSON.stringify(from)!==JSON.stringify(to),'This changes nothing on '+id);
    Object.assign(s,{asset,width,look:to,text});s.looks.push(to);return {prop:i,from,to};
   }
   if(a.kind==='prop-move'){
    visible(i,'Move');const from=s.place,to=place(a.to??{},s.look.seen,id);
    insist(from.role||to.role||Math.hypot(to.x-from.x,to.floor-from.floor)>.02,id+' does not move');
    if(!from.role&&!to.role&&from.on!==to.on&&!bad.has(id))fault(id,id+' would fly from '+from.on+' to '+to.on+'. Slide it along one of them, or let a person take it ("takes") and put it down ("puts")');
    if(to.role)reach(i,from,person(to.role));else if(from.role)reach(i,to,person(from.role));
    s.place=to;return {prop:i,from,to};
   }
   throw Error('Unknown stage action: '+a.kind);
  },
  // A drawn pose that already holds the object replaces it, and gives it back.
  takes(id,person){const i=index(id);visible(i,'Take');reach(i,state[i].place,person);state[i].shown=false;return {prop:i}},
  puts(p,person){const i=index(p.prop);insist(!state[i].shown,p.prop+' is still visible; only an object that was taken can be put down');const to=place(p,state[i].look.seen,p.prop);reach(i,to,person);Object.assign(state[i],{shown:true,place:to});return {prop:i,to}},
  // One size of letters and one place for the lists of a paper, and one for its
  // big words, so nothing jumps while words are added.
  settle(){
   state.forEach((s,i)=>{
    const texts=s.looks.filter(l=>l.text),kinds=new Map();
    for(const l of texts){const kind=l.path+(l.text.big?' big':'');kinds.set(kind,[...(kinds.get(kind)??[]),l])}
    for(const own of kinds.values()){
     let best={size:0};
     for(const [n] of roomsFor(own[0].text,own[0]).entries()){
      const room=l=>roomsFor(l.text,l)[n],rows=size=>own.map(l=>layOut(l.text,room(l),size)).reduce((k,t)=>t?k+(t.lines??[]).reduce((k,l)=>k+l.rows.length,0):Infinity,0);
      let size=LETTERS.most;while(size>=LETTERS.least&&rows(size)===Infinity)size--;
      // With letters of the same size the place with fewer broken lines is better.
      if(size>=LETTERS.least&&(size>best.size||size===best.size&&rows(size)<best.rows))best={size,room,rows:rows(size)};
     }
     // Too long for its place: `fit` has said so.
     if(best.room)for(const l of own){l.area=best.room(l);l.text=layOut(l.text,l.area,best.size)}else if(!bad.has(name(i)))fault(name(i),'The words on '+name(i)+' would be too small to read. Use fewer or shorter lines');
    }
    for(const l of s.looks)delete l.middle;
   });
  }
 };
}

const across=b=>'x '+(b.left/1920).toFixed(2)+' to '+(b.right/1920).toFixed(2);
const area=r=>Math.max(0,r.right-r.left)*Math.max(0,r.bottom-r.top);
const shared=(a,b)=>area({left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)});
export const propBox=s=>({left:s.x-s.seen.width/2,right:s.x+s.seen.width/2,top:s.y-s.seen.height,bottom:s.y});
// The stamp as StagePropView draws it, tilted by seven degrees.
export function tagBox(s){
 const t=s.tag,a=s.angle*Math.PI/180,turn=Math.abs(s.angle-7)*Math.PI/180,x=s.x+t.x*Math.cos(a)-t.y*Math.sin(a),y=s.y+t.x*Math.sin(a)+t.y*Math.cos(a);
 const w=t.size*(Math.max(...t.rows.map(r=>wide(r)+r.length*.03))+.9),h=t.size*(t.rows.length*1.05+.44),half=(w*Math.cos(turn)+h*Math.sin(turn))/2,tall=(w*Math.sin(turn)+h*Math.cos(turn))/2;
 return {left:x-half,right:x+half,top:y-tall,bottom:y+tall};
}
// Where the letters of a drawing stand, as WritingView sets them, measured like
// the stamp from the middle of the lower edge.
function lettersBox({text:t,area:a}){
 if(!t||!a)return null;
 const long=(rows,size)=>Math.max(0,...(rows??[]).map(r=>wide(r)*size)),more=t.bigRows?1.2:1;
 const width=Math.min(a.width,Math.max(long(t.headingRows,t.size),long(t.bigRows,t.size*1.7),...(t.lines??[]).map(l=>long(l.rows,t.size*more)+(l.mark?1.3*t.size*more:0))));
 const left=t.bigRows?a.x+(a.width-width)/2:a.x,top=t.bigRows?a.y+(a.height-t.height)/2:a.y;
 return {left,right:left+width,top,bottom:top+t.height};
}
// A stamp belongs beside the words of its object, not on them. Words may also be
// written after it was put on, so everything it meets until it goes counts. It
// moves to the free part of the object, a little smaller where that is tight.
export function clearStamps(out,actions){
 out.props.forEach((p,i)=>{
  const mine=actions.filter(a=>a.prop===i&&['tag','prop-look'].includes(a.kind)),stamps=mine.filter(a=>a.kind==='tag');
  for(const [holder,at] of [[p,0],...stamps.map(a=>[a,a.at])]){
   if(!holder.tag)continue;
   const end=stamps.find(a=>a!==holder&&a.at>=at&&(holder===p||mine.indexOf(a)>mine.indexOf(holder)))?.at??out.duration;
   const looks=mine.filter(a=>a.kind==='prop-look').reduce((list,a)=>a.at<=at?[a.to]:a.at<end?[...list,a.to]:list,[p.look]),words=looks.map(lettersBox).filter(Boolean);
   if(!words.length)continue;
   const boxOf=tag=>tagBox({tag,x:0,y:0,angle:0}),covered=tag=>Math.max(...words.map(w=>shared(boxOf(tag),w)/area(w))),first=holder.tag;
   if(covered(first)<.03)continue;
   const broad=Math.min(...looks.map(l=>l.seen.width)),tall=Math.min(...looks.map(l=>l.seen.height)),under=Math.max(...words.map(w=>w.bottom)),over=Math.min(...words.map(w=>w.top)),tries=[first];
   for(const k of [1,.85,.7]){
    const size=round(Math.max(28,first.size*k)),half=(boxOf({...first,size,x:0,y:0}).bottom);
    for(const y of [Math.max(under+half,Math.min(-half*.6,under/2)),-half*.6,(over-tall)/2,Math.min(over-half,-tall+half*.6),-tall+half*.2])for(const x of [0,broad*.12,-broad*.12])tries.push({...first,size,...rounded({x,y})});
   }
   const fits=tag=>{holder.tag=tag;return !stageProblems(out,actions).some(x=>x.includes('the tag on '+p.id+' '))},had=fits(first);
   const best=tries.map((tag,n)=>({tag,n,cost:covered(tag)})).sort((a,b)=>(a.cost<.03?0:a.cost)-(b.cost<.03?0:b.cost)||a.n-b.n);
   holder.tag=best.find(x=>x.tag===first||!had||fits(x.tag)).tag;
  }
 });
}
const bodyBox=s=>{const b=actorBox(s);return {left:b.visibleLeft,right:b.visibleRight,top:b.visibleTop,bottom:b.visibleBottom}};
// The heads of this style are large: about the upper third of the figure.
const faceBox=b=>({left:b.left+(b.right-b.left)*.15,right:b.right-(b.right-b.left)*.15,top:b.top,bottom:b.top+(b.bottom-b.top)*.34});

// A push-in may not cut anything off or lift it into the title. It pans just
// enough, or stays a little wider. A close-up is meant to leave things out: it is
// set on the face or the object it names, wherever that is by then.
export function fitCamera(out,actions){
 const moves=actions.filter(a=>a.kind==='reframe'),problems=[];let from={...out.camera};
 for(const [i,a] of moves.entries()){
  if(a.closeup){
   const end=moves[i+1]?.at??out.duration,length=(end-a.at)/30,name=a.closeup.role??out.props[a.closeup.prop].id,boxes=[];
   for(let f=a.at;f<end;f+=3){
    const s=a.closeup.role!==undefined?actorState(out.actors.find(x=>x.role===a.closeup.role),actions,f):propState(out.props[a.closeup.prop],a.closeup.prop,actions,f,out.actors);
    if(s.opacity>.5)boxes.push(a.closeup.role!==undefined?faceBox(bodyBox(s)):propBox(s));
   }
   if(length<1||length>5)problems.push('the close-up of '+name+' at '+(a.at/30).toFixed(1)+'s lasts '+length.toFixed(1)+'s; 1 to 5 seconds are right. End it with the next reframe');
   if(!boxes.length){problems.push('the close-up of '+name+' at '+(a.at/30).toFixed(1)+'s shows nothing: '+name+' is not visible then');a.from=from;a.to=from;continue}
   const b={left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))};
   a.from=from;a.to=closeView(b,a.closeup.role!==undefined,a.tilt??0);from=a.to;continue;
  }
  const seen=[];
  for(let f=a.at;f<=(moves[i+1]?.at??out.duration-1);f+=3){
   const title=titleState(out.title,actions,f);
   for(const s of out.actors.map(x=>actorState(x,actions,f)))if(s.opacity>.5)seen.push({...bodyBox(s),edge:[14,1906,14,1066]});
   out.props.forEach((p,k)=>{const s=propState(p,k,actions,f,out.actors);if(s.opacity>.5)for(const [b,rim] of [[propBox(s),6],...(s.tag?[[tagBox(s),24]]:[])])seen.push({...b,edge:[rim,1920-rim,title.text&&title.opacity>.5&&underTitle(b.left,b.right)?TITLE:rim,1080-rim]})});
  }
  const range=(scale,mid,low,high,k)=>[Math.max(-(scale-1)*mid,...seen.map(b=>b.edge[k]-mid-(b[low]-mid)*scale)),Math.min((scale-1)*mid,...seen.map(b=>b.edge[k+1]-mid-(b[high]-mid)*scale))];
  let {scale}=a.to,x,y;
  for(;scale>1;scale-=.005){x=range(scale,960,'left','right',0);y=range(scale,540,'top','bottom',2);if(x[0]<=x[1]&&y[0]<=y[1])break}
  // At the plain picture nothing can be gained by moving the camera.
  a.from=from;a.to=scale>1?{scale:round(scale),x:round(between(a.to.x,...x)),y:round(between(a.to.y,...y))}:{scale:1,x:0,y:0};from=a.to;
 }
 return problems;
}
// The camera for one box, a little below the middle so that the title stays off
// it. A tilted picture still has to cover the corners of the screen.
function closeView(b,face,tilt){
 const w=b.right-b.left,h=b.bottom-b.top,scale=round(between(face?Math.min(500/h,900/w):Math.min(600/h,1100/w),face?1.5:1.3,2.1)),r=tilt*Math.PI/180,c=Math.cos(r),s=Math.sin(r),q=Math.abs(s);
 const hw=(960*c+540*q)/scale+1,hh=(540*c+960*q)/scale+1,x=between((b.left+b.right)/2,hw,1920-hw)-960,y=between((b.top+b.bottom)/2-24/scale,hh,1080-hh)-540;
 return {scale,x:round(-scale*(x*c-y*s)),y:round(-scale*(x*s+y*c)),...(tilt?{tilt}:{})};
}
// One short line at a time, wherever it stands. Every finding says when.
export function wordProblems(out,actions){
 const found=new Map(),say=(key,f,message)=>{const x=found.get(key);if(x)x.last=f;else found.set(key,{first:f,last:f,message})};
 for(let f=0;f<out.duration;f+=3){
  const carry=[];
  for(const [i,p] of out.props.entries()){
   const s=propState(p,i,actions,f,out.actors);if(s.opacity<=.5||!s.looks)continue;
   const t=[...s.looks].sort((a,b)=>b.opacity-a.opacity)[0].look.text,rows=[t?.headingRows,t?.bigRows,...(t?.lines??[]).map(l=>l.rows),s.tag&&s.tag.opacity>.5?s.tag.rows:null].filter(r=>r?.length).map(r=>r.join(' '));
   if(rows.length)carry.push(p.id);
   if(rows.length>1)say('rows '+p.id,f,p.id+' carries '+rows.length+' lines ('+rows.join(' / ')+'). Keep the one that matters, or show the rest with things');
   for(const r of rows)if(r.split(' ').length>4)say('long '+p.id+r,f,'"'+r+'" on '+p.id+' is too long; four words are the limit');
  }
  if(carry.length>1)say('two '+carry.join(),f,carry.join(' and ')+' carry words at the same time. Take the words off one of them ("text":null or an empty tag) before the other one speaks');
 }
 return [...found.values()].filter(x=>x.last-x.first>=12).map(x=>out.id+' from '+(x.first/30).toFixed(1)+'s: '+x.message);
}

// Looks at the finished stage as the viewer sees it. Every problem says when it
// happens and what would solve it.
export function stageProblems(out,actions,skip=new Set()){
 const found=new Map(),n=out.duration,say=(key,f,message)=>{const x=found.get(key);if(x)x.last=f;else found.set(key,{first:f,last:f,message})};
 for(let f=0;f<n;f+=3){
  const people=out.actors.map(a=>actorState(a,actions,f)).filter(s=>s.opacity>.9).map(s=>({role:s.role,ground:s.ground,box:bodyBox(s),pose:s.art})),c=cameraState(out.camera,actions,f);
  const title=titleState(out.title,actions,f),things=out.props.map((p,i)=>({id:p.id,s:propState(p,i,actions,f,out.actors)})).filter(x=>x.s.opacity>.5&&!skip.has(x.id)).map(x=>({...x,box:propBox(x.s)}));
  // A close-up may cut off what is not its subject.
  const near=c.scale>1.2;
  const screen=b=>({left:(b.left-960)*c.scale+960+c.x,right:(b.right-960)*c.scale+960+c.x,top:(b.top-540)*c.scale+540+c.y,bottom:(b.bottom-540)*c.scale+540+c.y});
  for(const t of things){
   const r=screen(t.box);
   if(!near&&(r.left<4||r.right>1916||r.top<4||r.bottom>1076))say('frame '+t.id,f,t.id+' leaves the picture. Move it in, make it smaller, or pan less');
   if(!near&&title.text&&title.opacity>.5&&r.top<TITLE-4&&underTitle(r.left,r.right))say('title '+t.id,f,t.id+' touches the title at the top. Lower it or make it smaller');
   if(t.s.tag){
    const b=tagBox(t.s),e=screen(b);
    if(!near&&(e.left<4||e.right>1916||e.top<4||e.bottom>1076))say('stamp '+t.id,f,'the tag on '+t.id+' is cut off at the edge. Move '+t.id+' towards the middle or use a shorter tag');
    for(const p of people)if(t.s.holder===p.role||t.s.depth>=p.ground){if(shared(b,faceBox(p.box))>.12*area(faceBox(p.box)))say('stamp '+t.id+p.role,f,'the tag on '+t.id+' covers the face of '+p.role+'. Move them apart or use a shorter tag')}
     else if(shared(b,p.box)>.3*area(b))say('stamp '+t.id+p.role,f,'the tag on '+t.id+' ('+across(b)+') is hidden behind '+p.role+', who covers '+across(p.box)+'. Move one of them');
   }
   for(const p of people){
    if(t.s.holder===p.role){if(shared(t.box,faceBox(p.box))>.18*area(faceBox(p.box)))say('face '+t.id+p.role,f,t.id+' covers the face of '+p.role+'. Use another hand, pose or a smaller size');continue}
    const front=t.s.depth>=p.ground;
    if(front&&shared(t.box,faceBox(p.box))>.12*area(faceBox(p.box)))say('face '+t.id+p.role,f,t.id+' covers the face of '+p.role+'. Place them side by side');
    if(!front&&shared(t.box,p.box)>.45*area(t.box))say('hidden '+t.id+p.role,f,t.id+' ('+across(t.box)+') is hidden behind '+p.role+', who covers '+across(p.box)+'. Move one of them');
   }
   for(const o of things)if(o.id>t.id&&!o.s.holder&&!t.s.holder&&shared(o.box,t.box)>.3*Math.min(area(o.box),area(t.box)))say('stack '+t.id+o.id,f,t.id+' ('+across(t.box)+') and '+o.id+' ('+across(o.box)+') cover each other. Give them more room');
  }
  for(const [i,p] of people.entries())for(const q of people.slice(i+1))if(shared(p.box,q.box)>.14*Math.min(area(p.box),area(q.box)))say('crowd '+p.role+q.role,f,p.role+' ('+across(p.box)+') and '+q.role+' ('+across(q.box)+') stand in front of each other. Move them apart');
 }
 // A short crossing during a move is fine.
 return [...found.values()].filter(x=>x.last-x.first>=12).map(x=>'from '+(x.first/30).toFixed(1)+'s: '+x.message);
}
// A hand that holds something must be measured in every pose worn meanwhile.
export function holdProblems(out,actions){
 const missing=new Set();
 for(const [i,p] of out.props.entries()){
  let place=p.place,shown=!p.hidden;const poses=new Map(out.actors.map(a=>[a.role,a.art])),check=()=>{if(shown&&place.role&&!handPoint(poses.get(place.role),place.hand))missing.add(p.id+': '+(poses.get(place.role).pose??'this pose')+' of '+place.role+' has no free '+(place.hand?place.hand+' ':'')+'hand')};
  check();
  for(const a of actions){
   if(a.kind==='pose')poses.set(a.role,a.art);
   if(a.prop===i){if(a.kind==='prop-move')place=a.to;if(a.kind==='prop-hide')shown=false;if(a.kind==='prop-reveal'){shown=true;if(a.to)place=a.to}}
   if(a.prop===i||a.kind==='pose'&&a.role===place.role)check();
  }
 }
 return [...missing];
}
