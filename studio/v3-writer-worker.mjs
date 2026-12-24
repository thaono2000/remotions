import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {agent,localConfig,stepConfig} from './factory-providers.mjs';
import {atomic} from './v3-cache.mjs';
// One writing task. The parent checks the content and asks again if needed;
// only broken JSON is corrected here.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[input,output,trace]=process.argv.slice(2);
atomic(output,agent(JSON.parse(fs.readFileSync(input,'utf8')).prompt,stepConfig(localConfig(root),'script'),trace,{requireSearch:false}));
