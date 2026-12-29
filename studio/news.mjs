import {readFileSync} from 'node:fs';
import {insist} from './core.mjs';

export const publishers=JSON.parse(readFileSync(new URL('./news-sources.json',import.meta.url),'utf8'));
const hosts=new Map();
for(const row of publishers){
 for(const domain of [row.domain,...row.aliases??[]]){
  insist(!hosts.has(domain),'Duplicate publisher domain: '+domain);
  hosts.set(domain,row);
 }
}

// Resolve the longest matching domain on a DNS label boundary.
export function publisherFor(host){
 let key=host.toLowerCase().replace(/\.$/,'');
 while(key.includes('.')){
  if(hosts.has(key))return hosts.get(key);
  key=key.slice(key.indexOf('.')+1);
 }
}
export function articlePublisher(u){
 const press=publisherFor(u.hostname);
 insist(!/^(?:news\.)?google\.com$/.test(u.hostname.replace(/^www\./,'')),'Use the article URL instead of a search result');
 if(press){
  const feed=press.rss&&new URL(press.rss);
  insist(!u.port&&u.pathname!=='/'&&!/^\/(search|rss)(\/|$)/i.test(u.pathname)&&
   !(feed&&feed.origin===u.origin&&feed.pathname===u.pathname),'Expected a specific article URL');
 }
 return press;
}
export function preferredDomain(domain){
 if(!domain)return undefined;
 insist(hosts.get(domain)?.domain===domain,'Unknown preferred publisher');
 return domain;
}

const credits=new Map([['reuters','reuters.com'],['ap','apnews.com'],['associated press','apnews.com'],['the associated press','apnews.com'],['afp','afp.com'],['agence france-presse','afp.com']]);
export function originDomain(credit){
 if(credit==null||credit==='')return null;
 insist(typeof credit==='string','Invalid reporting credit');
 const key=credit.trim().toLowerCase();
 const host=credits.get(key)??key;
 insist(host.length<=253&&/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(host),'Use the reporting outlet domain or null');
 return publisherFor(host)?.domain??host.replace(/^www\./,'');
}
export function outlet(url){
 const host=new URL(url).hostname.replace(/\.$/,'');
 return publisherFor(host)?.domain??host.replace(/^www\./,'');
}
export function reportingOrigin(s){
 return originDomain(s.originDomain)??outlet(s.url);
}

// The producer trusts what the staff of these agencies and newsrooms report: one
// of them is enough for a fact. Every other outlet needs a second one.
const major=new Set(['reuters.com','apnews.com','afp.com','bbc.com','aljazeera.com','bloomberg.com','nytimes.com','wsj.com','washingtonpost.com','theguardian.com','ft.com','economist.com','cnn.com','npr.org','pbs.org','cbsnews.com','nbcnews.com','abcnews.go.com','cnbc.com','dw.com','france24.com','lemonde.fr','spiegel.de','dpa.com','efe.com','ansa.it','kyodonews.net','nhk.or.jp','yna.co.kr','thecanadianpress.com']);
export const majorOutlets=[...major];
export const trustedReport=s=>s.kind==='reporting'&&major.has(reportingOrigin(s));

// Keep the existing single news worker. Pass a compact directory, not the
// full JSON, so it can search local-language outlets for any market.
export function newsGuidance(preferred){
 const byCountry=new Map();
 for(const {country,domain} of publishers){
  if(!byCountry.has(country))byCountry.set(country,[]);
  byCountry.get(country).push(domain);
 }
 return [
  'Search relevant original reporting with site: queries. Start with Reuters (reuters.com), AP (apnews.com) or AFP (afp.com), then independently check local and specialist reporting and primary records. Use local languages when useful. The directory is a discovery aid, never proof or a mandatory allowlist.',
  preferred?'Specifically search site:'+preferredDomain(preferred)+' and record access or lack of relevant results in News coverage.':'',
  'Cite exact accessible article URLs, bylines and dates, never search pages or RSS. Do not rely on snippets, paywalled text you could not read, opinion or advertorials for facts. Identify wire reprints. Set originDomain to the credited original outlet domain (e.g. reuters.com) for syndicated reports, null otherwise. Keep publisher as the hosting outlet. Describe what you checked in the coverage note.',
  ...Array.from(byCountry,([cc,domains])=>cc+' '+domains.join(' '))
 ].filter(Boolean).join('\n');
}
