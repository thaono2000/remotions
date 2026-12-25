import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {myChannel} from './my-channel.mjs';

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'my-channel-'));
const entry=(id,title,views)=>'<entry><yt:videoId>'+id+'</yt:videoId><title>'+title+'</title><published>2026-12-20T10:00:00+00:00</published><media:statistics views="'+views+'"/></entry>';
let xml='<feed></feed>',now=Date.parse('2026-12-24T05:00:00Z');
const channel=myChannel(dir,{feed:async()=>{if(!xml)throw Error('offline');return xml},clock:()=>now});
try{
 assert.deepEqual(channel.state(),{configured:false});await assert.rejects(channel.refresh(),/Chưa khai báo kênh/);
 const file=path.join(dir,'my-channel.local.json');
 fs.writeFileSync(file,JSON.stringify({id:'UC'+'a'.repeat(22),name:'Test'}));
 assert.deepEqual((await channel.refresh()).videos,[]);
 xml='<feed>'+entry('aaaaaaaaaaa','First',100)+'</feed>';
 assert.deepEqual((await channel.refresh()).videos.map(v=>[v.views,v.gained]),[[100,null]]);
 now+=86400000;xml='<feed>'+entry('bbbbbbbbbbb','Second',5)+entry('aaaaaaaaaaa','First',160)+'</feed>';
 assert.deepEqual((await channel.refresh()).videos.map(v=>v.gained),[null,60]);
 // A second look on the same day still compares with the day before.
 now+=60000;xml=xml.replace('160','170');
 assert.deepEqual((await channel.refresh()).videos.map(v=>v.gained),[null,70]);
 // A failed request keeps the figures.
 const kept=fs.readFileSync(file,'utf8');xml='';
 await assert.rejects(channel.refresh(),/offline/);assert.equal(fs.readFileSync(file,'utf8'),kept);
 fs.writeFileSync(file,'{"id":"../x"}');assert.throws(()=>channel.state(),/invalid channel ID/);
 console.log('PASS: own channel figures, day-to-day change and failure without data loss');
}finally{fs.rmSync(dir,{recursive:true})}
