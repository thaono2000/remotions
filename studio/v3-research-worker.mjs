import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {agent,localConfig,stepConfig} from './factory-providers.mjs';
import {atomic} from './v3-cache.mjs';
import {validatePacket} from './v3-research.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[input,output,trace]=process.argv.slice(2);
const req=JSON.parse(fs.readFileSync(input,'utf8'));
// Collected packets may be corrected in form. The second pass may not: without a
// search, a corrected verdict would be a guess.
const check=req.task?value=>validatePacket(value,req.task):undefined;
const value=agent(req.prompt,stepConfig(localConfig(root),'research'),trace,{requireSearch:req.requireSearch!==false,check});
atomic(output,value);
console.log('Research packet saved: '+path.basename(output));
