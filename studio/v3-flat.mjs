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
import {cameraState} from '../packages/example/src/studio-v3/motion.mjs';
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

export function flatGroup(project, {approved, shots}) {
  safeId(project);
  insist(approved === true && Array.isArray(shots) && shots.length, 'Expected approved shots');
  const assets = new Map(), audio = Object.create(null);
  const scenes = shots.map(({id, image, wav, zoom=1.08, focus=[0.5,0.5], pullBack=false}) => {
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
      actors:[],props:[],overlays:[],title:'',motion};
    assets.set(art.path, art);
    audio[id] = {...voice,samples,sampleRate:24000};
    return {id,from:0,duration,beats:[beat],audio:[{id,path:voice.path,from:0,duration}]};
  });
  return {approved,plan:{motionVersion:3,assets:[...assets.values()],scenes},audio};
}

async function paint({cache, pending, plan}) {
  const {createCanvas,loadImage} = createRequire(import.meta.url)('@napi-rs/canvas');
  const canvas = createCanvas(1920,1080), ctx = canvas.getContext('2d');
  for (const {scene,key} of pending) {
    const beat = scene.beats[0], file = resolve(beat.background);
    const bytes = fs.readFileSync(file);
    insist(createHash('sha256').update(bytes).digest('hex') === plan.assets.find(a=>a.path===beat.background).sha256,
      'Art changed before rendering ' + scene.id);
    const img = await loadImage(bytes);
    async function* frames() {
      for (let f=0; f<scene.duration; f++) {
        const {x,y,scale} = cameraState(beat.camera,beat.motion.actions,f);
        ctx.fillStyle='#20252b';
        ctx.fillRect(0,0,1920,1080);
        ctx.drawImage(img,960*(1-scale)+x,540*(1-scale)+y,1920*scale,1080*scale);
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
