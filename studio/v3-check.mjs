import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const studio=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(studio);
const tests=['core.test.mjs','research.test.mjs','niches.test.mjs','breakouts.test.mjs','news.test.mjs','daily-news.test.mjs','topic-overlap.test.mjs','topic-vi.test.mjs','my-channel.test.mjs','storage.test.mjs','factory.test.mjs','v3-motion.test.mjs','v3-stage.test.mjs','v3-plans.test.mjs','v3-paint.test.mjs','v3-activity.test.mjs','v3-agent-repair.test.mjs','v3-asset-limit.test.mjs','v3-gpt-artwork.test.mjs','v3-resume-key.test.mjs','v3-speed.test.mjs','v3-memory.test.mjs','v3-anchors.test.mjs','v3-staging.test.mjs','v3-graphics.test.mjs','v3-qa.test.mjs','v3-limited.test.mjs','v3-director.test.mjs','v3-story.test.mjs','v3-theories.test.mjs','v3-script-review.test.mjs','v3-chapters.test.mjs','v3-rehearsal.test.mjs','v3-pipeline.test.mjs','v3-resume.test.mjs','public-media.test.mjs','render-board.test.mjs','model-settings.test.mjs','dashboard.test.mjs'];
if(process.argv.includes('--motion'))tests.push('v3-motion-smoke.mjs');
if(process.argv.includes('--doctor'))tests.push('factory-doctor.mjs');
let failed=0;
for(const name of tests){console.log('\n=== '+name+' ===');const r=spawnSync(process.execPath,[path.join(studio,name)],{cwd:root,stdio:'inherit'});if(r.status!==0||r.error){failed++;console.error('FAIL '+name,r.error?.message??r.status)}}
console.log('\n'+(tests.length-failed)+'/'+tests.length+' local commands succeeded. This is not creative or E2E approval.');if(failed)process.exitCode=1;
