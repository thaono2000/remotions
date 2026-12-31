// Fast cut from approved stills + voice, without a model or a finished timeline.
// Put 16:9 PNG/JPEGs in studio/projects/PROJECT/assets and mono 24kHz PCM
// WAVs in studio/projects/PROJECT/audio. Pipe one JSON group per line:
// {"approved":true,"shots":[{"id":"SC01","image":"hall.png","wav":"line.wav","zoom":1.08,"focus":[0.55,0.4]}]}
// node studio/v3-flat.mjs PROJECT SC01,SC02 < ready.ndjson
// Append --remotion to use the Studio V3 browser renderer instead of Canvas.
// Canvas needs @napi-rs/canvas (0.1.100). Both paths need ffmpeg + ffprobe.
// For full V3 beats with actors/visemes/overlays, use v3-ready.mjs directly.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {once} from 'node:events';
import {poseAnchor} from './v3-motion.mjs';
import {actorBox, cameraState, pictureState} from '../packages/example/src/studio-v3/motion.mjs';
import {safeId, insist} from './core.mjs';
import {safeMediaPath} from './public-media.mjs';
import {run, digest} from './factory-providers.mjs';
import {renderReady} from './v3-ready.mjs';
import {saveScene} from './v3-render.mjs';

const self = fileURLToPath(import.meta.url);
const root = fs.realpathSync(path.resolve(path.dirname(self), '..'));
const resolve = file => path.join(root, file);
function source(project, dir, name) {
  const file = safeMediaPath('studio/projects/' + project + '/' + dir + '/' + name);
  insist(fs.realpathSync(resolve(file)) === resolve(file), 'Expected a project file without symlinks');
  const sha256 = digest(resolve(file));
  const {streams} = JSON.parse(run('ffprobe', ['-v','error','-of','json','-show_streams',resolve(file)]));
  insist(streams.length === 1, 'Expected exactly one stream in ' + file);
  return [{path:file, sha256}, streams[0]];
}

// An unlayered still cannot tell us where a mouth is. Only composite
// a presenter when the producer has asked for one on a clean plate.
const pack = new Map();
function flatHost(project, options, assets) {
  insist(options === true || (options && typeof options === 'object' && !Array.isArray(options)), 'Invalid host');
  const {x=.24, ground=.92, height=.66, flip=false, pose} = options;
  insist([x,ground,height].every(Number.isFinite) && x>0 && x<1 && height>=.15 &&
    height<=.9 && ground>=height && ground<=.98 && typeof flip==='boolean', 'Invalid host framing');
  const catalog = JSON.parse(fs.readFileSync(resolve('asset-library/channel-characters/registry.json'),'utf8'));
  const choices = (pose===undefined ? ['idle','talk','explain-open-hand'] : [pose]).map(name => {
    const a = catalog.assets.find(p => p.pose===name && p.identity==='news-host' &&
      p.category==='character-cutout' && p.alpha && ['approved','locked'].includes(p.status));
    insist(a && /^asset-library\/channel-characters\/news-host\/[a-z_]+\.png$/.test(a.path) &&
      /^[a-f0-9]{64}$/.test(a.sha256), 'Missing approved host pose '+name);
    const file = safeMediaPath('studio/projects/'+project+'/assets/host-'+a.sha256+'.png');
    const src = resolve(a.path), dest = resolve(file);
    if (!pack.has(dest)) {
      insist(fs.realpathSync(src)===src && digest(src)===a.sha256, 'Host artwork changed: '+name);
      insist(fs.realpathSync(path.dirname(dest))===path.dirname(dest), 'Invalid asset directory');
      if (!fs.existsSync(dest)) fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL);
      insist(fs.realpathSync(dest)===dest && digest(dest)===a.sha256, 'Invalid local host copy');
      const raw = run('ffmpeg',['-v','error','-i',dest,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-'],{encoding:null});
      const {width,height,identity,styleFamily,pose,sha256} = a;
      pack.set(dest,{path:file,width,height,identity,styleFamily,pose,sha256,...poseAnchor(raw,a)});
    }
    const art = pack.get(dest);
    const box = actorBox({x,ground,height,flip,art});
    insist(box.visibleLeft>=0 && box.visibleRight<=1920 && box.visibleTop>=0, 'Host outside frame');
    assets.set(file,{path:file,sha256:a.sha256});
    return art;
  });
  const [art] = choices;
  return {role:'host',x,ground,height,flip,path:art.path,width:art.width,heightPx:art.height,art,
    ...(pose===undefined?{autoPoses:choices}:{poseLocked:true})};
}

// Make at most three sprites per pose per batch. Geometry comes from the
// same hash-bound mouth calibration used by the Remotion renderer.
function mouthSprite(canvas, img, art, level) {
  const m = art.mouth;
  if (!m || level===undefined || level===m.own) return img;
  const sprite = canvas.createCanvas(art.width,art.height), g = sprite.getContext('2d');
  g.drawImage(img,0,0);
  const {cover,x,y} = m, [a,b,c,d] = cover;
  g.fillStyle=m.skin;
  g.beginPath();
  if (cover.length>4) {
    g.moveTo(a,b);
    for (let i=2;i<cover.length;i+=2) g.lineTo(cover[i],cover[i+1]);
    g.closePath();
    g.lineJoin='round'; g.strokeStyle=m.skin; g.lineWidth=6; g.stroke();
  } else g.roundRect(a,b,c-a,d-b,Math.min(c-a,d-b)*.45);
  g.fill();
  g.strokeStyle='#0b0b0d'; g.lineWidth=8; g.lineCap='round'; g.lineJoin='round';
  g.beginPath();
  if (!level) {
    g.moveTo(x-m.w*.42,y+14); g.quadraticCurveTo(x,y+42,x+m.w*.42,y+12); g.stroke();
    return sprite;
  }
  const w=m.w*(level===2?1:.8)*(m.round ? .55 : 1), h=m.w*(level===2 ? .6 : .3)*(m.round?1.15:1);
  const l=x-w/2, r=x+w/2, shape=new canvas.Path2D();
  if (m.round) {
    shape.moveTo(x,y); shape.bezierCurveTo(r,y,r,y+h,x,y+h); shape.bezierCurveTo(l,y+h,l,y,x,y);
  } else {
    shape.moveTo(l,y); shape.quadraticCurveTo(x,y+h*.16,r,y);
    shape.bezierCurveTo(r-w*.02,y+h*.75,x+w*.22,y+h,x,y+h);
    shape.bezierCurveTo(x-w*.28,y+h,l+w*.02,y+h*.7,l,y);
  }
  shape.closePath(); g.fillStyle='#3f1a1d'; g.fill(shape);
  g.save(); g.clip(shape); g.fillStyle='#e98a80';
  g.beginPath(); g.ellipse(x-w*.06,y+h*1.02,w*.34,h*.48,0,0,Math.PI*2); g.fill();
  g.restore(); g.stroke(shape);
  return sprite;
}

export function flatGroup(project, {approved, shots}) {
  safeId(project);
  insist(approved === true && Array.isArray(shots) && shots.length, 'Expected approved shots');
  const assets = new Map(), audio = Object.create(null);
  const scenes = shots.map(({id, image, wav, zoom=1.08, focus=[0.5,0.5], pullBack=false, host=false}) => {
    safeId(id);
    insist(Number.isFinite(zoom) && zoom >= 1 && zoom <= 2 &&
      Array.isArray(focus) && focus.length === 2 && focus.every(x => Number.isFinite(x) && x>=0 && x<=1),
      'Invalid framing in ' + id);
    const [art, v] = source(project, 'assets', image);
    insist(['png','mjpeg'].includes(v.codec_name) && v.width*9 === v.height*16,
      'Expected a 16:9 PNG or JPEG in ' + id);
    const [voice, a] = source(project, 'audio', wav);
    const samples = Number(a.duration_ts);
    insist(a.codec_name === 'pcm_s16le' && a.channels === 1 && a.time_base === '1/24000' &&
      Number.isSafeInteger(samples) && samples > 0, 'Expected mono PCM 16-bit WAV at 24kHz in ' + id);
    const duration = Math.ceil(samples/800);
    const wide = {scale:1, x:0, y:0};
    const close = {scale:zoom, x:(0.5-focus[0])*1920*(zoom-1), y:(0.5-focus[1])*1080*(zoom-1)};
    const [from,to] = pullBack ? [close,wide] : [wide,close];
    const motion = {template:'stage', actions:[{kind:'reframe', at:0, frames:Math.max(1,duration-1), from,to}]};
    const beat = {id:id+'-B01',from:0,duration,background:art.path,camera:from,
      actors:host===false?[]:[flatHost(project,host,assets)],props:[],overlays:[],title:'',motion};
    assets.set(art.path, art);
    audio[id] = {...voice,samples,sampleRate:24000};
    return {id,from:0,duration,beats:[beat],audio:[{id,path:voice.path,from:0,duration}]};
  });
  return {approved,plan:{motionVersion:3,assets:[...assets.values()],scenes},audio};
}

async function paint({cache, pending, plan}) {
  const api = createRequire(import.meta.url)('@napi-rs/canvas');
  const {createCanvas,loadImage} = api, sprites = new Map();
  const canvas = createCanvas(1920,1080), ctx = canvas.getContext('2d');
  for (const {scene,key} of pending) {
    const beat = scene.beats[0], file = resolve(beat.background);
    const bytes = fs.readFileSync(file);
    insist(createHash('sha256').update(bytes).digest('hex') === plan.assets.find(a=>a.path===beat.background).sha256,
      'Art changed before rendering ' + scene.id);
    const img = await loadImage(bytes);
    for (const {art} of [...beat.actors,...beat.motion.actions.filter(a=>a.kind==='pose')]) {
      if (sprites.has(art.path)) continue;
      const file = resolve(art.path);
      insist(fs.realpathSync(file)===file && digest(file)===art.sha256 && art.mouth,
        'Missing or unmeasured host art '+art.pose);
      const png = await loadImage(file);
      sprites.set(art.path,[0,1,2].map(level=>mouthSprite(api,png,art,level)));
    }
    async function* frames() {
      for (let f=0; f<scene.duration; f++) {
        const {x,y,scale} = cameraState(beat.camera,beat.motion.actions,f);
        ctx.fillStyle='#20252b';
        ctx.fillRect(0,0,1920,1080);
        ctx.drawImage(img,960*(1-scale)+x,540*(1-scale)+y,1920*scale,1080*scale);
        if (beat.actors.length) {
          const actor = pictureState(beat,f).actors[0], box = actorBox(actor);
          const ax=actor.x*1920, ay=actor.ground*1080;
          ctx.save();
          ctx.translate(960*(1-scale)+x,540*(1-scale)+y);
          ctx.scale(scale,scale);
          ctx.translate(ax,ay);
          ctx.fillStyle='rgba(12,14,18,.24)';
          ctx.beginPath(); ctx.ellipse(0,0,45,6,0,0,Math.PI*2); ctx.fill();
          ctx.rotate(actor.leanDegrees*Math.PI/180);
          ctx.translate(box.left-ax,box.top-ay);
          if (actor.flip) { ctx.translate(box.width,0); ctx.scale(-1,1); }
          ctx.drawImage(sprites.get(actor.art.path)[actor.mouth],0,0,box.width,box.height);
          ctx.restore();
        }
        yield Buffer.from(canvas.data());
      }
    }
    const part = path.join(cache,key+'.part.mp4');
    const encoder = spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba',
      '-s','1920x1080','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16',
      '-pix_fmt','yuv420p','-video_track_timescale','90000','-an',part],{stdio:['pipe','ignore','inherit']});
    const closed = once(encoder,'close');
    try {
      const [[code]] = await Promise.all([closed,pipeline(frames(),encoder.stdin)]);
      insist(code === 0, 'Encoder failed for '+scene.id);
      saveScene(cache,key,part,scene.duration);
    } finally {
      encoder.kill();
      fs.rmSync(part,{force:true});
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  const [, , project, ids, mode] = process.argv;
  insist(project && ids && (!mode || mode==='--remotion'),
    'Usage: node studio/v3-flat.mjs PROJECT SC01,SC02 [--remotion] < ready.ndjson');
  async function* groups() {
    for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity}))
      if (line.trim()) yield flatGroup(project, JSON.parse(line));
  }
  const painter = mode ? undefined : {paint,version:digest(self)};
  console.log(await renderReady({project,order:ids.split(','),groups:groups(),painter}));
}
