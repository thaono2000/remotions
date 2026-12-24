import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {request} from './factory-core.mjs';
import {localConfig,agentReady,stepConfig} from './factory-providers.mjs';
import {researchV3} from './v3-research.mjs';
import {findStock,researchRequest,stockDir} from './v3-research-store.mjs';
import {fingerprint} from './v3-cache.mjs';

// Research one topic before anyone asks for a video. Same prompts, same second
// pass and same checks as an episode; only the waiting moves earlier.
export async function prefetch(root,input,{config=localConfig(root),research=researchV3,ready=agentReady,now=Date.now}={}){
 const req=researchRequest(request({...input,minutes:.75}));
 if(findStock(root,req,now())?.use==='direct')return {keyword:req.keyword,skipped:true};
 ready(stepConfig(config,'research'));
 const work=path.join(stockDir(root),'work',fingerprint({req,at:now()}).slice(0,24));fs.mkdirSync(work,{recursive:true});
 const evidence=await research(root,req,config,work);
 return {keyword:req.keyword,skipped:false,sources:evidence.sources.length,claims:evidence.claims.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 try{
  const arg=process.argv[2]??'',done=await prefetch(root,arg.trim().startsWith('{')?JSON.parse(arg):{keyword:arg});
  console.log(done.skipped?'Already researched within the hour: '+done.keyword:'Research ready: '+done.keyword+' · '+done.sources+' sources, '+done.claims+' claims');
 }catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1}
}
