import {writeFileSync} from 'node:fs';
import {DESIGN,reference,runCase,classify} from './atlas.mjs';
const refs=new Map(),rows=[];
function getRef(model,amp,pre){const key=`${model}|${amp}|${pre.toFixed(9)}`;if(!refs.has(key))refs.set(key,{model,amplitude:amp,preludeMs:pre,...reference(model,amp,pre)});return refs.get(key);}
for(const model of DESIGN.models)for(const amplitude of DESIGN.amplitudes[model])for(const dtMs of DESIGN.dts)for(const phase of DESIGN.phases)for(const method of DESIGN.methods){
  const attempt=runCase(model,amplitude,dtMs,phase,method);
  const prelude=attempt.schedule.deliveredStart-attempt.schedule.gridStart;
  const ref=getRef(model,amplitude,prelude),state=classify(attempt,ref);
  const latency=attempt.event?.deliveredLatencyMs??null, intended=attempt.event?.intendedLatencyMs??null;
  rows.push({model,amplitude,dtMs,phase,method,deliveredStartMs:attempt.schedule.deliveredStart,deliveredDurationMs:attempt.schedule.duration,
    outcome:state,event:attempt.status==='ok'?attempt.event!==null:null,referenceState:ref.status,referenceEvent:ref.status==='resolved'?ref.latencyMs!==null:null,
    intendedLatencyMs:intended,deliveredLatencyMs:latency,referenceLatencyMs:ref.latencyMs,
    deliveredLatencyErrorMs:state==='both-spike'?latency-ref.latencyMs:null,intendedLatencyErrorMs:state==='both-spike'?intended-ref.latencyMs:null,error:attempt.error??ref.reason??null});
}
function stats(group){
  const counts={};for(const r of group)counts[r.outcome]=(counts[r.outcome]??0)+1;
  const errors=group.filter(r=>r.outcome==='both-spike');
  const values=k=>errors.map(r=>Math.abs(r[k]));
  const summarize=k=>{const a=values(k);return a.length?{n:a.length,meanAbs:a.reduce((x,y)=>x+y,0)/a.length,maxAbs:Math.max(...a)}:null;};
  return {total:group.length,counts,deliveredError:summarize('deliveredLatencyErrorMs'),intendedError:summarize('intendedLatencyErrorMs')};
}
const summaries=[];for(const model of DESIGN.models)for(const dtMs of DESIGN.dts)for(const method of DESIGN.methods){
  const group=rows.filter(r=>r.model===model&&r.dtMs===dtMs&&r.method===method);
  let phaseFlipGroups=0,completePhaseGroups=0,referencePhaseFlipGroups=0;const flipAmplitudes=[];
  for(const amp of DESIGN.amplitudes[model]){
    const a=group.filter(r=>r.amplitude===amp);
    if(a.every(r=>r.referenceState==='resolved')&&new Set(a.map(r=>r.referenceEvent)).size>1)referencePhaseFlipGroups++;
    if(a.every(r=>r.event!==null&&r.referenceState==='resolved')){completePhaseGroups++;if(new Set(a.map(r=>r.event)).size>1){phaseFlipGroups++;flipAmplitudes.push(amp);}}
  }
  const phaseSpread=[];for(const amp of DESIGN.amplitudes[model]){const a=group.filter(r=>r.amplitude===amp);if(a.every(r=>r.outcome==='both-spike')){const delays=a.map(r=>r.deliveredLatencyMs);phaseSpread.push(Math.max(...delays)-Math.min(...delays));}}
  summaries.push({model,dtMs,method,...stats(group),phaseFlipGroups,completePhaseGroups,referencePhaseFlipGroups,flipAmplitudes,maxResolvedAllSpikePhaseSpreadMs:phaseSpread.length?Math.max(...phaseSpread):null});
}
const pairs=[];for(const model of DESIGN.models)for(const dtMs of DESIGN.dts){
  const paired=rows.filter(r=>r.model===model&&r.dtMs===dtMs&&r.method==='naive-grid');
  for(const opponent of ['edge-grid','edge-event']){
    let pairedResolved=0,improved=0,worsened=0,tied=0,referenceChanged=0;
    for(const a of paired){const b=rows.find(r=>r.model===model&&r.dtMs===dtMs&&r.amplitude===a.amplitude&&r.phase===a.phase&&r.method===opponent);
      if(a.referenceState!=='resolved'||b.referenceState!=='resolved'||a.event===null||b.event===null)continue;
      if(a.referenceEvent!==b.referenceEvent){referenceChanged++;continue;}pairedResolved++;
      const errA=Number(a.event!==a.referenceEvent),errB=Number(b.event!==b.referenceEvent);
      if(errB<errA)improved++;else if(errB>errA)worsened++;else tied++;
    }pairs.push({model,dtMs,comparison:`naive-grid vs ${opponent}`,pairedResolved,improved,worsened,tied,referenceChanged});
  }
}
const csv=items=>{const header=Object.keys(items[0]);const esc=x=>x===null||x===undefined?'':`"${String(x).replaceAll('"','""')}"`;return header.join(',')+'\n'+items.map(r=>header.map(k=>esc(r[k])).join(',')).join('\n')+'\n';};
writeFileSync('measurements.csv',csv(rows));writeFileSync('references.csv',csv([...refs.values()].map(r=>({model:r.model,amplitude:r.amplitude,preludeMs:r.preludeMs,status:r.status,latencyMs:r.latencyMs,coarseLatencyMs:r.coarseLatencyMs,fineLatencyMs:r.fineLatencyMs,reason:r.reason??null}))));
const results={design:DESIGN,totalCases:rows.length,referenceCases:refs.size,referenceUnresolved:[...refs.values()].filter(r=>r.status!=='resolved').length,referenceMaxFineDifferenceMs:Math.max(...[...refs.values()].filter(r=>r.coarseLatencyMs!==null&&r.fineLatencyMs!==null).map(r=>Math.abs(r.coarseLatencyMs-r.fineLatencyMs))),summaries,pairs};
writeFileSync('summary.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({totalCases:results.totalCases,referenceCases:results.referenceCases,referenceUnresolved:results.referenceUnresolved,summaries:summaries.map(s=>({model:s.model,dt:s.dtMs,method:s.method,counts:s.counts,flips:s.phaseFlipGroups,flipAmplitudes:s.flipAmplitudes,maxLatency:s.deliveredError?.maxAbs,maxIntended:s.intendedError?.maxAbs})),pairs},null,2));
