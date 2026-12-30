/** Separate artificial quote-event illustration; no live data, trading or forecasting. */
import {writeFileSync} from 'node:fs';
import {DESIGN,runCase,lifReference} from './atlas.mjs';
const artificialQuotes=[{timeMs:0,ticks:100000},{timeMs:4,ticks:100010},{timeMs:8,ticks:100000}];
const quoteJump=artificialQuotes[1].ticks-artificialQuotes[0].ticks;
// Arbitrary educational gain selected to illustrate the previously declared LIF boundary.
// One pulse lasts from the synthetic jump until the return to the baseline quote.
const gain=0.455, amplitude=quoteJump*gain, dtMs=0.1;
const rows=[];
for(const phase of DESIGN.phases)for(const method of DESIGN.methods){
  const r=runCase('lif',amplitude,dtMs,phase,method);
  rows.push({phase,method,amplitude,alert:r.event!==null,deliveredStartOffsetMs:r.schedule.deliveredStart,
    intendedAlertLatencyMs:r.event?.intendedLatencyMs??null,deliveredAlertLatencyMs:r.event?.deliveredLatencyMs??null,status:r.status});
}
const result={purpose:'Artificial quote-event threshold detector; not a forecast, live price, strategy or trading performance evaluation.',artificialQuotes,gain,amplitude,dtMs,
  pulseDurationMs:4,referenceLatencyMs:lifReference(amplitude),summary:Object.fromEntries(DESIGN.methods.map(m=>[m,{alerts:rows.filter(r=>r.method===m&&r.alert).length,total:DESIGN.phases.length}])),rows};
writeFileSync('market-example.json',JSON.stringify(result,null,2)+'\n');
writeFileSync('market-example.csv',Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).map(x=>x??'').join(',')).join('\n')+'\n');
console.log(result.summary);
