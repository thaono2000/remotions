import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {agent,localConfig,stepConfig} from './factory-providers.mjs';
import {atomic} from './v3-cache.mjs';
// One writing or directing task, with pictures if it needs them. The parent checks the content and asks again if needed;
// only broken JSON is corrected here.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[input,output,trace]=process.argv.slice(2);
const {prompt,step='script',effort,images=[]}=JSON.parse(fs.readFileSync(input,'utf8')),config=localConfig(root);
// An effort chosen in the dashboard goes before the usual one of the caller.
atomic(output,agent(prompt,stepConfig(effort?{...config,stepEfforts:{[step]:effort,...config.stepEfforts}}:config,step),trace,{requireSearch:false,images}));
