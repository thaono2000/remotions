// Stream approved, compiled Studio V3 scenes, no AI motion or direction calls.
// node studio/v3-ready.mjs PROJECT SC01,SC02 < approved.ndjson
// One line per completed group: {approved:true, plan:{motionVersion:3,
// assets,scenes}, audio:{groupId:{path,sha256,samples}}}. Times within
// scenes are relative. Groups can arrive out of order. EOF seals the cut.
// The producer must finish timing, art review and any cross-scene decisions
// before sending a group. A changed group requires a new run (cache is kept).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import os from 'node:os';
import {fork} from 'node:child_process';
import {openPainter,paintBatch} from './v3-paint.mjs';
import {insist, safeId, unique} from './core.mjs';
import {localConfig, digest} from './factory-providers.mjs';
import {hostHistory, speaking} from './v3-talk.mjs';
import {collectMedia, safeMediaPath, withPublicMedia} from './public-media.mjs';
import {sceneCache, sceneKey, visualEngine, validFile} from './v3-cache.mjs';
import {renderThreads} from './v3-performance.mjs';
import {renderScenes, validateMotionMedia, silentSubset} from './v3-render.mjs';

const self = fileURLToPath(import.meta.url);
const root = path.dirname(path.dirname(self));

// Remotion can change cwd during bundling. Keep that and synchronous FFmpeg
// checks in one child, with a private bundle and a single browser per cut.
function startPainter() {
  const child = fork(self, ['--paint'], {cwd:path.join(root,'packages/example'),execArgv:[]});
  let pending, failure, queue = Promise.resolve();
  const closed = new Promise(resolve => {
    child.on('error', error => {
      failure = error;
      pending?.reject(error);
      if (!child.pid) resolve();
    });
    child.once('exit', code => {
      failure ??= Error('V3 painter stopped (' + code + ')');
      pending?.reject(failure);
      resolve();
    });
  });
  child.on('message', ({error}) => {
    if (!pending) return;
    if (error) pending.reject(Error(error));
    else pending.resolve();
    pending = null;
  });
  return {
    paint(data) {
      queue = queue.then(() => new Promise((resolve,reject) => {
        if (failure) return reject(failure);
        const timer = setTimeout(() => {
          failure = Error('V3 painter timeout');
          child.kill('SIGKILL');
          reject(failure);
        }, data.stills ? 15*60000 : 4*3600000);
        pending = {
          resolve:() => { clearTimeout(timer); resolve(); },
          reject:e => { clearTimeout(timer); reject(e); }
        };
        child.send(data,e=>{if(e)pending?.reject(e)});
      }));
      return queue;
    },
    async close() {
      if (child.connected) child.disconnect();
      await closed;
    }
  };
}

async function servePainter() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(),'studio-ready-'));
  const bundle = path.join(work,'bundle'), media = path.join(work,'public');
  let session, active;
  const staged=new Map();
  async function draw({plan,scenes,cache,threads,stills}) {
    // Repeated shots normally share most of their artwork. Stage each
    // verified path once, including the stills used for direction.
    const records=collectMedia(plan);
    for (const a of records)
      insist(!staged.has(a.path) || staged.get(a.path) === a.sha256, 'Changed staged picture '+a.path);
    const fresh=records.filter(a=>!staged.has(a.path));
    if(fresh.length) withPublicMedia(root,{assets:fresh,scenes:[]},[],({publicDir,records}) => {
      for (const {path:name,sha256} of records) {
        const dest = path.join(session ? path.join(bundle,'public') : media,name);
        fs.mkdirSync(path.dirname(dest),{recursive:true});
        fs.linkSync(path.join(publicDir,name),dest);
        staged.set(name,sha256);
      }
    });
    session ??= await openPainter(path.join(root,'packages/example/src/studio-v3/index.tsx'),media,bundle);
    await paintBatch(session,{timeline:plan},{scenes,cache,threads,stills});
  }
  try {
    await new Promise(resolve => {
      process.once('disconnect',resolve);
      process.on('message', data => {
        active = draw(data).then(
          () => { if(process.connected) process.send({done:true}); },
          e => { if(process.connected) process.send({error:e.stack || String(e)}); }
        );
      });
    });
    await active;
  } finally {
    try { await session?.browser.close({silent:true}); }
    finally { fs.rmSync(work,{recursive:true,force:true}); }
  }
}

function cached(cache, key, frames) {
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(cache, key + '.json'), 'utf8'));
    return meta.key === key && meta.frames === frames &&
      validFile(path.join(cache, key + '.mp4'), meta.sha256);
  } catch { return false; }
}

function checkTrack(track, frames) {
  let cursor = 0;
  for (const item of track) {
    insist(item.from === cursor && Number.isSafeInteger(item.duration) && item.duration > 0,
      'Gap, overlap or invalid duration in scene');
    cursor += item.duration;
  }
  insist(cursor === frames && frames > 0, 'Incomplete scene');
}

// Custom painters must save validated, silent clips via saveScene() and
// identify all inputs affecting pixels in their engine key or scene data.
export function renderReady(options) {
  return renderGroups(options, false);
}

// The dashboard may warm the silent cache after script approval. It cannot
// publish a cut or record any review/approval through this entry point.
export function sceneSession(narrating) {
  let child;
  const paint = data => {
    child ??= startPainter();
    const limit = renderThreads(localConfig(root));
    return child.paint({...data,threads:narrating() ? Math.min(2,limit) : limit});
  };
  return {
    warm:options => renderGroups({...options,paint},true),
    async stills(plan,frames,out) {
      const [scene]=plan.scenes;
      validateMotionMedia(plan);
      safeId(scene.id);
      insist(frames.every(f => Number.isInteger(f) && f>=0 && f<scene.duration),'Still outside scene');
      fs.mkdirSync(out,{recursive:true});
      for (const f of frames) fs.rmSync(path.join(out,f+'.jpg'),{force:true});
      await paint({plan:silentSubset(plan,[scene]),stills:{scene:scene.id,frames,out,scale:1/3}});
      return frames.map(f => {
        const file=path.join(out,f+'.jpg');
        insist(fs.existsSync(file),'Missing still '+f);
        return file;
      });
    },
    close:() => child?.close()
  };
}

async function renderGroups({project, order, groups, painter, paint, onCached}, cacheOnly) {
  safeId(project);
  insist(order.length > 0, 'Empty cut');
  const expected = unique(order, 'scene');
  const scenes = new Map(), assets = new Map(), audio = Object.create(null);
  const history = hostHistory(), waiting = new Set(), canonical = fs.realpathSync(root);
  let cursor = 0;
  const engine = visualEngine(root);
  if (painter) {
    insist(typeof painter.version === 'string' && painter.version, 'Missing painter version');
    engine.push(painter.version);
  }
  const renders = path.join(root, 'studio/projects', project, 'renders');
  // Keep temporary output separate from the factory's approved review file.
  const cache = path.join(renders, sceneCache);
  fs.mkdirSync(cache, {recursive:true});
  const lock = path.join(renders, 'ready.lock');
  // A stopped job must not block the next resume forever.
  if (fs.existsSync(lock)) {
    const pid = Number(fs.readFileSync(lock,'utf8'));
    insist(Number.isSafeInteger(pid) && pid > 0, 'Invalid render lock');
    try { process.kill(pid,0); }
    catch (e) {
      if (e.code !== 'ESRCH') throw e;
      if (fs.existsSync(lock) && fs.readFileSync(lock,'utf8') === String(pid)) fs.unlinkSync(lock);
    }
  }
  fs.writeFileSync(lock, String(process.pid), {flag:'wx'});
  let session;
  try {
    for await (const group of groups) {
      if (!cacheOnly) insist(group.approved === true, 'Only approved groups can enter the render queue');
      const plan = structuredClone(group.plan);
      insist(plan.motionVersion === 3 && plan.scenes.length > 0, 'Expected V3 scenes');
      validateMotionMedia(plan);
      for (const a of plan.assets) {
        const old = assets.get(a.path);
        insist(!old || JSON.stringify(old) === JSON.stringify(a), 'Conflicting asset ' + a.path);
        assets.set(a.path, a);
      }
      const batch = [];
      for (const scene of plan.scenes) {
        insist(expected.has(scene.id) && !scenes.has(scene.id), 'Unexpected or repeated scene ' + scene.id);
        checkTrack(scene.beats, scene.duration);
        checkTrack(scene.audio, scene.duration);
        for (const a of scene.audio) {
          const src = group.audio[a.id];
          insist(src && src.path === a.path && !Object.hasOwn(audio, a.id), 'Missing or repeated audio ' + a.id);
          audio[a.id] = {...src};
        }
        scenes.set(scene.id, scene);
        if (scene.beats.some(b => b.actors.some(a => a.role === 'host'))) waiting.add(scene.id);
        else batch.push(scene);
      }
      // Unrelated plates can paint immediately. Only presenter shots need
      // previous gestures in edit order, including scenes served from cache.
      while (cursor < order.length && scenes.has(order[cursor])) {
        const id = order[cursor++];
        if (waiting.delete(id)) batch.push(scenes.get(id));
      }
      if (!batch.length) continue;
      const cut = {...plan, scenes:batch, duration:batch.reduce((n,s)=>n+s.duration,0), assets:[...assets.values()]};
      const voices = new Map();
      for (const scene of batch) for (const track of scene.audio) {
        const src = audio[track.id];
        insist(!voices.has(src.path) || voices.get(src.path) === src.sha256, 'Conflicting narration records');
        voices.set(src.path, src.sha256);
      }
      speaking(cut, media => {
        const relative = safeMediaPath(media);
        const file = path.join(canonical, relative);
        insist(/\.wav$/i.test(relative) && fs.realpathSync(file) === file &&
          validFile(file, voices.get(relative)), 'Changed or unsafe narration: ' + relative);
        return file;
      }, history);
      validateMotionMedia(cut);
      const pending = [];
      for (const scene of batch) {
        const key = sceneKey(scene, cut, engine);
        if (!cached(cache, key, scene.duration)) pending.push({scene, key});
        else console.log('Reuse', scene.id);
      }
      if (pending.length) {
        console.log('Render ready group', pending.map(x => x.scene.id).join(', '));
        if (painter) await painter.paint({plan:cut, pending, cache});
        else {
          if (!paint) {
            session ??= startPainter();
            paint = data => session.paint({...data,threads:renderThreads(localConfig(root))});
          }
          await paint({
            plan:silentSubset(cut,pending.map(x => x.scene)), cache,
            scenes:pending.map(({scene,key}) => ({id:scene.id,key})),
          });
        }
        for (const {key, scene} of pending)
          insist(cached(cache, key, scene.duration), 'Missing clip ' + scene.id);
      }
      onCached?.(batch.map(s => s.id),pending.map(x => x.scene.id));
    }
    if (cacheOnly) return;
    insist(scenes.size === order.length, 'Incomplete cut: ' + order.filter(id => !scenes.has(id)).join(', '));
    let duration = 0;
    const sorted = order.map(id => {
      const scene = {...scenes.get(id), from:duration};
      duration += scene.duration;
      return scene;
    });
    const plan = {motionVersion:3, scenes:sorted, assets:[...assets.values()], duration};
    // Revalidate all source hashes and cached videos, concatenate without
    // transcoding, then mux and decode-check the complete review master.
    const [result] = renderScenes(root, plan, audio, path.join(renders, 'ready-preview'),
      file => ({file, sha256:digest(file)}), engine);
    return {...result, duration};
  } finally {
    try { await session?.close(); }
    finally { fs.unlinkSync(lock); }
  }
}

async function* readGroups() {
  const lines = createInterface({input:process.stdin, crlfDelay:Infinity});
  for await (const line of lines) if (line.trim()) yield JSON.parse(line);
}

if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  if (process.argv[2] === '--paint' && process.send) {
    await servePainter();
    process.exit(0);
  }
  const [, , project, ids] = process.argv;
  insist(project && ids, 'Usage: node studio/v3-ready.mjs PROJECT SC01,SC02 < approved.ndjson');
  // Explicitly reuse an approved local cut. No artwork, acting or AI jobs.
  if (ids === '--approved-timeline') {
    const dir = path.join(root, 'studio/projects', safeId(project));
    const load = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    const plan = load('timeline.json'), audio = load('factory/audio.json');
    const order = plan.scenes.map(scene => scene.id);
    console.log(await renderReady({project, order, groups:[{approved:true, plan, audio}]}));
  } else {
    console.log(await renderReady({project, order:ids.split(','), groups:readGroups()}));
  }
}
