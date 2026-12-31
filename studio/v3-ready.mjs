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
import {Worker, workerData, isMainThread} from 'node:worker_threads';
import {insist, safeId, unique} from './core.mjs';
import {run, localConfig, digest} from './factory-providers.mjs';
import {hostHistory, speaking} from './v3-talk.mjs';
import {safeMediaPath, withPublicMedia} from './public-media.mjs';
import {sceneCache, sceneKey, visualEngine, validFile} from './v3-cache.mjs';
import {renderThreads} from './v3-performance.mjs';
import {renderScenes, validateMotionMedia, silentSubset} from './v3-render.mjs';

const self = fileURLToPath(import.meta.url);
const root = path.dirname(path.dirname(self));

// Stage a private copy per batch. Reuse V3's existing painter, encoder and
// cache. The worker keeps synchronous staging and ffmpeg off the producer.
function paintGroup({plan, pending, cache}) {
  const example = path.join(root, 'packages/example');
  const subset = silentSubset(plan, pending.map(({scene}) => scene));
  withPublicMedia(root, subset, [], ({publicDir, props}) => {
    const job = path.join(path.dirname(props), 'ready.json');
    fs.writeFileSync(job, JSON.stringify({
      entry: path.join(example, 'src/studio-v3/index.tsx'),
      publicDir, props, cache, threads: renderThreads(localConfig(root)),
      scenes: pending.map(({scene, key}) => ({id: scene.id, key})),
    }));
    run(process.execPath, [path.join(root, 'studio/v3-paint.mjs'), job],
      {cwd: example, timeout: 4 * 3600000, stdio: ['ignore', 'inherit', 'pipe']});
  });
}

function paintAsync(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {workerData: {paint: data}});
    worker.once('error', reject);
    worker.once('exit', code => code ? reject(Error('V3 painter exit ' + code)) : resolve());
  });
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
export async function renderReady({project, order, groups, painter}) {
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
  fs.writeFileSync(lock, String(process.pid), {flag:'wx'});
  try {
    for await (const group of groups) {
      insist(group.approved === true, 'Only approved groups can enter the render queue');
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
      const cut = {...plan, scenes:batch, assets:[...assets.values()]};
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
        await (painter?.paint ?? paintAsync)({plan:cut, pending, cache});
        for (const {key, scene} of pending)
          insist(cached(cache, key, scene.duration), 'Missing clip ' + scene.id);
      }
    }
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
  } finally { fs.unlinkSync(lock); }
}

async function* readGroups() {
  const lines = createInterface({input:process.stdin, crlfDelay:Infinity});
  for await (const line of lines) if (line.trim()) yield JSON.parse(line);
}

if (!isMainThread && workerData?.paint) paintGroup(workerData.paint);
else if (process.argv[1] && path.resolve(process.argv[1]) === self) {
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
