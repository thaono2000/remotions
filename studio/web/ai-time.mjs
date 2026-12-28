// Read by the page and by the jobs: when a used-up AI allowance returns, in the
// words of Claude and Codex, on the clock of this Mac.
const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export function returnsAt(said,failed){
 const m=/(?:resets?|try again)(?: at| on)? (?:([a-z]{3})[a-z]* (\d{1,2})(?:st|nd|rd|th)?,?(?: \d{4},?)?(?: at)? )?(\d{1,2})(?::(\d{2}))?\s?([ap])m/i.exec(said);
 if(!m||Number.isNaN(failed.getTime()))return null;
 const when=new Date(failed),month=m[1]?months.indexOf(m[1].toLowerCase()):0;
 if(month<0)return null;
 if(m[1])when.setMonth(month,Number(m[2]));
 when.setHours(Number(m[3])%12+(/p/i.test(m[5])?12:0),Number(m[4]??0),0,0);
 // An hour alone means the next time the clock shows it.
 if(when<failed){if(m[1])when.setFullYear(when.getFullYear()+1);else when.setDate(when.getDate()+1)}
 return when;
}
