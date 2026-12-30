/** Original first-event numerical reliability benchmark. No physiological/market claims. */
import {settleRest,stepHH,hhRates,voltageSlope} from './hh.mjs';
export const LIF=Object.freeze({restMv:-65,thresholdMv:-50,capacitance:1,leak:0.1});
export const METHODS=Object.freeze(['naive-grid','edge-grid','edge-event']);
// Declared design before execution. Time is relative to intended pulse onset.
export const DESIGN=Object.freeze({
  models:['lif','hh'], pulseMs:4, observationMs:18, dts:[0.025,0.05,0.1],
  phases:[0,0.125,0.25,0.375,0.5,0.625,0.75,0.875], methods:METHODS,
  amplitudes:{lif:[0,1,4.3,4.35,4.4,4.45,4.5,4.55,4.56,4.57,4.6,4.65,4.7,4.75,4.8,10,15],
    hh:[0,1,2,2.25,2.5,2.75,3,3.25,3.5,3.75,4,4.25,4.5,4.75,5,5.25,5.5,5.75,6,6.25,6.5,6.75,7,10,15]},
  referenceDts:[0.003125,0.0015625], referenceIntegrator:"RK4 three-eighths rule", referenceLatencyToleranceMs:0.01,
});
const EPS=1e-9;
export function lifStep(v,current,dt){
  const steady=LIF.restMv+current/LIF.leak;
  return v+(steady-v)*(-Math.expm1(-dt*LIF.leak/LIF.capacitance));
}
/** Exact first threshold time for pulse from resting state, null if no crossing by pulse end. */
export function lifReference(amplitude,pulse=DESIGN.pulseMs){
  const steady=LIF.restMv+amplitude/LIF.leak;
  if(steady<=LIF.thresholdMv) return null;
  const t=-(LIF.capacitance/LIF.leak)*Math.log((steady-LIF.thresholdMv)/(steady-LIF.restMv));
  return t<=pulse+EPS?t:null;
}
function exactCross(v,current,dt){
  if(v>=LIF.thresholdMv) return 0;
  const steady=LIF.restMv+current/LIF.leak;
  if(steady<=LIF.thresholdMv) return null;
  const t=-(LIF.capacitance/LIF.leak)*Math.log((steady-LIF.thresholdMv)/(steady-v));
  return t>=-EPS&&t<=dt+EPS?Math.max(0,t):null;
}
const settled=settleRest({dtMs:0.025,durationMs:50});
export function deliverySchedule(dt,phase,method,pulse=DESIGN.pulseMs){
  if(!METHODS.includes(method)||!DESIGN.dts.includes(dt)||!DESIGN.phases.includes(phase)) throw new RangeError('Outside declared grid');
  const start=method==='naive-grid'&&phase!==0?(1-phase)*dt:0;
  return {gridStart:-phase*dt,deliveredStart:start,deliveredEnd:start+pulse,duration:pulse};
}
// Independent fine-reference integrator: fourth-order three-eighths RK rule,
// sharing only the classical HH model rates/slope, not the candidate RK4 stepping code.
function referenceHHStep(s,current,h){
  const keys=['v','m','h','n'];
  const f=y=>{const r=hhRates(y.v); return {v:voltageSlope(y,current),
    m:r.alphaM*(1-y.m)-r.betaM*y.m,h:r.alphaH*(1-y.h)-r.betaH*y.h,
    n:r.alphaN*(1-y.n)-r.betaN*y.n};};
  const stage=(...terms)=>Object.fromEntries(keys.map(k=>[k,s[k]+h*terms.reduce((sum,[c,z])=>sum+c*z[k],0)]));
  const a=f(s),b=f(stage([1/3,a])),c=f(stage([-1/3,a],[1,b])),d=f(stage([1,a],[-1,b],[1,c]));
  const y=stage([1/8,a],[3/8,b],[3/8,c],[1/8,d]);
  voltageSlope(y,current); // validates finite voltage and probability-gate bounds
  return y;
}
function advance(model,state,current,dt,referenceMode){return model==='lif'?lifStep(state,current,dt):referenceMode?referenceHHStep(state,current,dt):stepHH(state,current,dt);}
function voltage(model,state){return model==='lif'?state:state.v;}
function threshold(model){return model==='lif'?LIF.thresholdMv:0;}
// First-event only: no post-event reset or spike train claim; HH state integrated until first detection.
function runSchedule(model,amplitude,dt,{gridStart,deliveredStart,deliveredEnd},method,referenceMode=false){
  let state=model==='lif'?LIF.restMv:{...settled};
  let lastGridV=voltage(model,state), event=null;
  const horizon=deliveredStart+DESIGN.observationMs;
  const coarseSteps=Math.ceil((horizon-gridStart)/dt-EPS);
  // The pulse duration is a multiple of all coarse and reference steps. Naive grid
  // delivers the same duration but may translate both edges by a fraction of dt.
  for(let i=0;i<coarseSteps;i++){
    const a=gridStart+i*dt,b=gridStart+(i+1)*dt;
    const edges=method==='naive-grid'?[]:[deliveredStart,deliveredEnd].filter(x=>x>a+EPS&&x<b-EPS);
    const points=[a,...edges,b];
    for(let j=0;j<points.length-1;j++){
      const left=points[j],right=points[j+1];
      // Avoid representing a full nominal interval as dt plus roundoff.
      const rawSpan=right-left,span=Math.abs(rawSpan-dt)<1e-10?dt:rawSpan;
      const input=left>=deliveredStart-EPS&&left<deliveredEnd-EPS?amplitude:0;
      const v0=voltage(model,state);
      state=advance(model,state,input,span,referenceMode);
      const v1=voltage(model,state),th=threshold(model);
      if(method==='edge-event'&&v0<th&&v1>=th){
        const local=model==='lif'?exactCross(v0,input,span):span*(th-v0)/(v1-v0);
        if(local===null) throw new Error('Unresolved LIF crossing');
        event=left+local;
        break;
      }
    }
    if(event!==null) break;
    const v=voltage(model,state);
    if(method!=='edge-event'&&lastGridV<threshold(model)&&v>=threshold(model)) {event=b;break;}
    lastGridV=v;
  }
  // Report first event only in matched observation window relative to delivered onset.
  if(event!==null&&(event<deliveredStart-EPS||event>horizon+EPS))event=null;
  return event===null?null:{intendedLatencyMs:event,deliveredLatencyMs:event-deliveredStart};
}
export function runCase(model,amplitude,dt,phase,method){
  const schedule=deliverySchedule(dt,phase,method);
  try {
    const event=runSchedule(model,amplitude,dt,schedule,method);
    return {status:'ok',schedule,event,error:null};
  }catch(error){return {status:'failed',schedule,event:null,error:error.message};}
}
// HH reference uses an independent fine aligned grid, anchored at the actual
// coarse-grid prelude start, with exact edges and linearly localized crossing.
// Binary dyadic phase grids align with reference steps; nonconvergence is retained.
export function reference(model,amplitude,prelude){
  if(model==='lif') return {status:'resolved',latencyMs:lifReference(amplitude),coarseLatencyMs:null,fineLatencyMs:null};
  const estimates=[];
  for(const dt of DESIGN.referenceDts){
    try { const r=runSchedule('hh',amplitude,dt,{gridStart:-prelude,deliveredStart:0,deliveredEnd:DESIGN.pulseMs},'edge-event',true);
      estimates.push(r?.deliveredLatencyMs??null); }
    catch(error){return {status:'unresolved',latencyMs:null,reason:error.message,coarseLatencyMs:estimates[0]??null,fineLatencyMs:null};}
  }
  const [coarse,fine]=estimates;
  if((coarse===null)!==(fine===null)||(coarse!==null&&Math.abs(coarse-fine)>DESIGN.referenceLatencyToleranceMs)){
    return {status:'unresolved',latencyMs:null,reason:'fine-step classification/latency disagreement',coarseLatencyMs:coarse,fineLatencyMs:fine};
  }
  return {status:'resolved',latencyMs:fine,coarseLatencyMs:coarse,fineLatencyMs:fine};
}
export function classify(caseResult,ref){
  if(caseResult.status!=='ok')return 'integration-failed';
  if(ref.status!=='resolved')return 'reference-unresolved';
  const observed=caseResult.event!==null, expected=ref.latencyMs!==null;
  return observed?(expected?'both-spike':'false-spike'):(expected?'missed-spike':'both-quiet');
}
