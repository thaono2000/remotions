// node studio/v3-fast-demo.mjs [optional 36-second soundtrack]
// Needs ffmpeg, ffprobe and @napi-rs/canvas (0.1.100). No model or API key.
// Fictional substantive votes, https://main.un.org/securitycouncil/content/voting-system
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {cameraState, ease} from '../packages/example/src/studio-v3/motion.mjs';
import {run,digest} from './factory-providers.mjs';
import {saveScene} from './v3-render.mjs';
import {renderReady} from './v3-ready.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const canvas=createCanvas(1920,1080), c=canvas.getContext('2d');
const ink='#102334',paper='#fff4d6',white='#fffdf5',gold='#ffca4e',red='#ff594b',
  green='#54dcb2',navy='#123958',blue='#205579',teal='#107569',wood='#be6540';
const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const font='Inter, Arial, DejaVu Sans, sans-serif';
function layer(x,y,scale,angle,draw) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale); draw(); c.restore();
}
function finish(fill,w=0,edge=ink) {
  if(fill){c.fillStyle=fill;c.fill()}
  if(w){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function box(x,y,w,h,r,color,line=0,edge=ink) {
  c.beginPath();c.roundRect(x,y,w,h,r);finish(color,line,edge);
}
function dot(x,y,r,color,line=0,ry=r,edge=ink) {
  c.beginPath();c.ellipse(x,y,r,ry,0,0,2*pi);finish(color,line,edge);
}
function line(points,w,color=ink,fill=null) {
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill)c.closePath();finish(fill,w,color);
}
function txt(str,x,y,px,color=ink,align='center',max=1800,weight=900) {
  c.font=weight+' '+px+'px '+font;c.textAlign=align;c.textBaseline='middle';
  c.fillStyle=color;c.fillText(str,x,y,max);
}
const move=(s,a,d)=>ease((s-a)/d);
function pop(s,a,d=.42) {
  const t=Math.min(1,Math.max(0,(s-a)/d));
  return 1+2.4*(t-1)**3+1.4*(t-1)**2;
}
function star(x,y,r,color) {
  const p=[];
  for(let i=0;i<10;i++){
    const a=i*pi/5-pi/2, size=i%2?r*.46:r;
    p.push(x+cos(a)*size,y+sin(a)*size);
  }
  line(p,3,ink,color);
}
function mark(v,r) {
  if(v===1)line([-r*.51,0,-r*.15,r*.34,r*.53,-r*.39],r*.21);
  if(v===-1)for(const k of [-1,1])line([-r*.4,-r*.4*k,r*.4,r*.4*k],r*.21);
  if(!v)line([-r*.45,0,r*.45,0],r*.21);
}
function label(str,x,y,w,color,angle=0) {
  layer(x,y,1,angle,()=>{
    box(-w/2+5,-31,w,72,12,ink);
    box(-w/2,-37,w,72,12,color,5);
    txt(str,0,1,35,ink,'center',w-38);
  });
}
function rays(s,color) {
  layer(0,0,1,s*.11,()=>{
    for(let j=0;j<20;j++)layer(0,0,1,j*pi/10,()=>line([0,0,1550,-95,1550,95],0,ink,color));
  });
}
function globe(x,y,r,spin) {
  layer(x,y,1,0,()=>{
    dot(0,0,r,null,6,r,gold);
    c.save();c.clip();
    for(let j=-2;j<=2;j++) {
      const y=j*r/3;line([-r,y,r,y],3,gold);
    }
    for(let j=0;j<9;j++){
      const a=((j/9+spin)%1-.5)*pi;
      c.beginPath();
      for(let i=-40;i<=40;i++)c.lineTo(r*cos(i*pi/80)*sin(a),r*sin(i*pi/80));
      finish(null,3,gold);
    }
    c.restore();
  });
}
function room(s) {
  box(-200,-100,2400,1400,0,navy);
  for(let j=-1;j<18;j++) {
    box(j*120+8,0,108,890,0,j%2?'#19496a':'#1e5170');
    box(j*120+12,0,5,890,0,'#346784');
  }
  dot(960,400,337,'#123853',9,337,'#ce9043');
  globe(960,400,242,s*.021);
  for(const sign of [-1,1])for(let j=0;j<9;j++){
    const a=j*.2+.22;
    layer(960+sign*284*sin(a),400+284*cos(a),1,-sign*a,()=>dot(0,0,24,gold,0,9));
  }
  box(-80,870,2100,320,0,wood,9);
}
function delegate(x,y,k,s,i,vote,raise,face=0) {
  const suit=[navy,'#2b8480','#934764','#405a89','#75518b'][i%5];
  layer(x,y,k,0,()=>{
    box(-153,-57,306,350,66,'#532f35',9);
    box(-140,-45,280,338,60,'#9d5042',6);
    box(-123,52,246,257,64,suit,10);
    line([-66,58,0,188,66,58],7,ink,white);
    line([-17,84,0,71,17,84,9,103,24,139,0,176,-24,139,-9,103],6,ink,i%2?gold:red);
    for(const q of [-1,1])line([q*83,69,q*94,120,q*69,122,q*79,143,0,195],6);
    dot(79,152,13,gold,4);
    layer(0,-54+sin(3*s+i)*3,1,.038*sin(2.7*s+i)+face*.04,()=>{
      for(const q of [-1,1])dot(q*126,5,22,white,8,29);
      dot(0,0,132,white,10,126);
      const hair=['#242f42','#8c5741','#e5a547','#9aaabb','#583a4a'][i%5];
      if(i%3!==1){
        if(i%3===2)dot(-100,-99,52,hair,8);
        c.beginPath();c.moveTo(-124,-6);c.bezierCurveTo(-185,-145,-8,-198,95,-119);
        c.quadraticCurveTo(149,-108,125,-8);
        c.lineTo(92,-65);c.quadraticCurveTo(37,-40,-48,-62);
        c.lineTo(-88,-73);c.lineTo(-119,-6);c.closePath();finish(hair,9);
        line([-93,-100,-53,-116,-20,-113],6,'#ffffff4d');
      }else{
        for(const q of [-1,1])dot(q*106,-51,21,hair,6,38);
      }
      const blink=(s+.57+i*.43)%2.91<.109;
      for(const q of [-1,1]){
        if(i%2===0)dot(q*53,5,45,null,7,39);
        dot(q*49+6*sin(s*2),4,10,ink,0,blink?2:19);
        line([q*78,-41-face*10,q*48,-48,q*27,-43+face*10],8);
        dot(q*85,51,14,'#ffba9e',0,6);
      }
      if(i%2===0)line([-8,1,8,1],7);
      c.beginPath();c.moveTo(-30,65);c.quadraticCurveTo(0,65-face*24,30,65);finish(null,8);
    });
    // Rigid upper arm and forearm meet at a moving elbow.
    const a=raise;
    const ex=139+52*a,ey=202-88*a,wx=60+205*a,wy=215-280*a;
    for(const [width,color] of [[66,ink],[48,suit]])line([99,109,ex,ey,wx,wy],width,color);
    if(a>0)layer(wx,wy,a,-.14+.065*sin(4*s),()=>{
      box(-11,-160,22,185,8,paper,7);
      dot(0,-181,93,vote===1?green:vote===-1?red:gold,10);
      dot(0,-181,77,null,4,77,'#ffffff77');
      layer(0,-181,1,0,()=>mark(vote,93));
    });
    dot(wx,wy,35,white,8,32);
    line([wx-21,wy-6,wx-3,wy-8],5);
    dot(-84,217,35,white,8,30);
  });
}
function desk(x,y,k) {
  layer(x,y,k,0,()=>{
    box(-475,12,950,260,12,'#894433',9);
    box(-488,0,976,55,9,'#e7a35e',9);
    for(let i=0;i<8;i++)box(-455+i*122,63,7,160,0,'#613632');
    line([-187,0,-191,-62,-126,-117],11);
    layer(-118,-120,1,-.49,()=>box(-28,-13,57,26,13,ink));
    box(-220,-7,83,12,5,ink);
    box(-132,65,264,61,9,gold,6);
    star(0,95,22,ink);
  });
}
function headline(lines,x,y,t,size,color=paper){
  lines.forEach((s,i)=>{
    const f=move(t,.12+.26*i,.46);
    c.save();c.globalAlpha=f;
    txt(s,x-95*(1-f),y+size*i*1.12,size,i?gold:color,'left',805);
    c.restore();
  });
}
function tally(s) {
  box(927,173,827,716,48,ink);
  box(913,155,827,716,48,paper,9);
  const n=Math.min(14,Math.max(0,Math.floor((s-.35)*4)));
  txt(n+' / 15',1326,267,112,teal);
  for(let i=0;i<15;i++) {
    const x=1034+(i%5)*146,y=440+Math.floor(i/5)*151;
    dot(x,y,57,'#d8d7be',5);
    if(i===14)txt('?',x,y,76);
    const f=pop(s,.60+i*.25,.23);
    if(i<14&&f>0)layer(x,y,f,0,()=>{dot(0,0,57,green,6);mark(1,57)});
  }
  if(n>=9)label('ĐẠT NGƯỠNG 9',1328,871,417,green,-.025);
}
function card(x,v,s) {
  const ok=v===0, q=ok?green:red;
  const f=move(s,ok?.6:.08,.55);
  layer(x,490+980*(1-f),1,0,()=>{
    box(-363,-292,746,635,36,ink);
    box(-376,-308,746,635,36,paper,8);
    txt('14 phiếu thuận',0,-225,58);
    txt('+',-150,-75,85,teal);
    dot(0,-70,89,ok?gold:red,7);layer(0,-70,1,0,()=>mark(v,85));
    txt(ok?'1 phiếu trắng':'1 phiếu chống',0,88,62);
    const t=pop(s,ok?2.5:1.65);
    if(t>0)layer(0,226,t,ok?.035:-.035,()=>{
      box(-328,-66,656,132,12,q,7);
      txt(ok?'THÔNG QUA':'BỊ PHỦ QUYẾT',0,2,67);
    });
  });
}
function draw(i,f) {
  const s=f/30;
  c.resetTransform();c.lineJoin='round';c.lineCap='round';
  const start={scale:1,x:0,y:0},end={scale:1.078,x:i===2?-21:12,y:-10};
  const cam=cameraState(start,[{kind:'reframe',at:0,frames:178,from:start,to:end}],f);
  c.save();c.translate(960+cam.x,540+cam.y);c.scale(cam.scale,cam.scale);c.translate(-960,-540);
  if(i===0) {
    room(s);
    box(-200,-200,1210,1500,10,ink);
    line([956,-100,1070,1200],26,gold);
    label('HỘI ĐỒNG BẢO AN',463,221,563,gold,-.045);
    const n=Math.round(14*move(s,.06,1.02));
    txt(String(n),479,460,326,paper);
    txt('PHIẾU THUẬN',480,657,83,green);
    if(s>2.55)layer(472,843,pop(s,2.55),-.053,()=>{
      box(-337,-72,674,144,14,red,7);txt('VẪN TRƯỢT?',0,4,88,ink);
    });
    if(s>2.3){c.save();c.beginPath();c.rect(1030,0,900,1080);c.clip();layer(1440,449,1,0,()=>rays(s,'#ffcc4e28'));c.restore()}
    delegate(1352,592,1.39,s,0,-1,move(s,1.86,.75),s>2.3?1:-1);
    desk(1486,888,1.05);
  } else if(i===1) {
    room(s);
    box(372,120,1176,196,28,ink,5,gold);
    txt('15 THÀNH VIÊN',960,220,111,paper);
    for(let j=0;j<15;j++){
      const row=Math.floor(j/5),col=j%5;
      const u=move(s,j*.095,.43);
      const x=390+col*285+(row===1?40:0),y=461+row*188;
      layer(x,y+50*(1-u),u,0,()=>{
        delegate(0,0,.407,s,j,1,0,-1);
        box(-147,65,294,88,7,row===0&&s>2?gold:wood,5);
        if(!row&&s>2)layer(0,94,pop(s,2+col*.17),0,()=>star(0,0,27,ink));
      });
    }
    if(s>2.1)layer(960,931,move(s,2.1,.45),0,()=>{
      box(-518,-63,1036,126,18,gold,8);
      txt('5 thành viên thường trực',0,4,66);
    });
  } else if(i===2) {
    box(-150,-150,2300,1400,0,navy);
    layer(1350,525,1,0,()=>rays(s,'#1c4866'));
    label('VẤN ĐỀ THỰC CHẤT',467,235,585,gold,-.04);
    headline(['Cần ít nhất','9 phiếu','thuận.'],149,424,s,118);
    tally(s);
    if(s>4.1)txt('Nhưng còn một điều kiện…',160,866,46,white,'left',714,700);
  } else if(i===3 || i===4) {
    const veto=i===3;
    box(-100,-100,2200,1350,0,veto?'#652938':'#115752');
    layer(550,452,1,0,()=>rays(s,veto?'#883340':'#176863'));
    const up=move(s,.6,.7);
    delegate(468,601,1.48,s,0,veto?-1:0,up,veto?1:-1);
    desk(526,915,1.12);
    label('THÀNH VIÊN THƯỜNG TRỰC',1423,230,657,gold,-.028);
    headline(veto?['Bỏ phiếu','chống.']:['Nếu bỏ','phiếu trắng?'],1089,425,s,102);
    if(s>2.44)layer(1434,763,pop(s,2.44),veto?-.08:.045,()=>{
      box(-376,-95,752,195,15,ink);
      box(-387,-109,752,195,15,veto?red:green,9);
      txt(veto?'PHỦ QUYẾT':'THÔNG QUA',-10,-8,100,ink,'center',685);
    });
    if(!veto&&s>3.1)txt('Vẫn có 14 phiếu thuận.',1415,960,47,white,'center',730,700);
  } else {
    room(s);
    box(223,56,1474,155,22,ink);
    txt('LÁ PHIẾU CỦA THÀNH VIÊN THƯỜNG TRỰC',960,137,58,gold);
    card(532,-1,s);card(1388,0,s);
    box(95,902,1730,103,22,ink);
    txt('Cùng 14 phiếu thuận, hai kết quả khác nhau.',960,954,55,paper,'center',1610);
  }
  c.restore();
  // Paper wipe between shots. Keep first and last frames legible.
  if((i>0&&f<8)||(i<5&&f>=172)){
    const t=f<8?(8+f)/16:(f-172)/16;
    const x=-2590+ease(t)*4800;
    line([x,0,x+2370,0,x+2120,1080,x-250,1080],0,ink,gold);
    line([x+2270,0,x+2020,1080],45,ink);
  }
}

const self=fileURLToPath(import.meta.url),root=path.resolve(path.dirname(self),'..');
const project='V3-Vote-Demo',base='studio/projects/'+project;
const order=Array.from({length:6},(_,i)=>'SC0'+(i+1));
const music=process.argv[2] && path.resolve(process.argv[2]);
process.chdir(root);
for(const dir of ['assets','audio'])fs.mkdirSync(base+'/'+dir,{recursive:true});
const groups=async function*(){
  for(const i of [0,2,1,3,5,4]) {
    const id=order[i],bg=base+'/assets/'+id+'.png',wav=base+'/audio/'+id+'.wav';
    draw(i,46);fs.writeFileSync(bg,canvas.toBuffer('image/png'));
    const input=music?['-ss',String(i*6),'-i',music]:['-f','lavfi','-i','anullsrc=r=24000:cl=mono'];
    run('ffmpeg',['-v','error','-y',...input,'-t','6','-ar','24000','-ac','1','-af','volume=3dB',wav]);
    const beat={from:0,duration:180,background:bg,actors:[],props:[],overlays:[],motion:{actions:[]}};
    const scene={id,from:0,duration:180,beats:[beat],audio:[{id,path:wav,from:0,duration:180}]};
    yield {approved:true,plan:{motionVersion:3,assets:[{path:bg,sha256:digest(bg)}],scenes:[scene]},
      audio:{[id]:{path:wav,sha256:digest(wav),samples:144000}}};
  }
};
async function paint({pending,cache}){
  for(const {scene,key} of pending){
    const i=order.indexOf(scene.id),temp=path.join(cache,key+'.part.mp4');
    const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','30','-i','-',
      '-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-video_track_timescale','90000','-an',temp],
      {stdio:['pipe','ignore','inherit']});
    const exit=once(proc,'close');
    proc.stdin.on('error',()=>{});
    try {
      for(let f=0;f<scene.duration;f++){
        draw(i,f);
        if(!proc.stdin.write(Buffer.from(canvas.data())))await Promise.race([once(proc.stdin,'drain'),exit.then(()=>{throw Error('Encoder stopped')})]);
      }
      proc.stdin.end();
      if((await exit)[0])throw Error('Failed encoding '+scene.id);
      saveScene(cache,key,temp,scene.duration);
    } finally {proc.kill();fs.rmSync(temp,{force:true})}
  }
}
if(process.env.STUDIO_STILLS){
  for(let i=0;i<6;i++){
    draw(i,144);
    fs.writeFileSync(base+'/assets/review-'+i+'.png',canvas.toBuffer('image/png'));
  }
}else{
  const painter={version:digest(self),paint};
  console.log(await renderReady({project,order,groups:groups(),painter}));
}
