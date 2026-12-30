import {readFileSync,writeFileSync} from 'node:fs';
const summary=JSON.parse(readFileSync('summary.json','utf8'));
function render(s){
const E=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const o=[`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="690" viewBox="0 0 1200 690" role="img" aria-labelledby="title desc"><title id="title">Spike boundary reliability atlas</title><desc id="desc">Left: LIF edge-grid missed-spike cases, 7, 10, and 16 of 136 by timestep; naive-grid and edge-event have zero. Right: HH maximum absolute delivered-onset latency error for cases in which candidate and reference both spiked; no HH classification disagreements occurred.</desc><rect width="1200" height="690" fill="#f6f5f1"/>`];
const T=(x,y,v,size=16,color="#23303b",anchor="start",weight="normal")=>o.push(`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${E(v)}</text>`);
const L=(x1,y1,x2,y2,color="#a6afb5",w=1)=>o.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${color}" stroke-width="${w}" fill="none"/>`);
const C=(x,y,r,fill)=>o.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`);
T(52,62,"Spike Boundary Reliability Atlas",32,"#182631","start","bold");T(52,92,"Measured first-event outcomes • 3,024 synthetic cases • 714 reference configurations",16);
T(52,146,"A  LIF classification",23,"#182631","start","bold");T(628,146,"B  HH event timing",23,"#182631","start","bold");
T(52,174,"Missed spikes per method and nominal step; 136 cases each",14);T(628,174,"Maximum absolute latency error (ms), delivered onset",14);
T(628,195,"Only cases where candidate and reference both spiked",13,"#536675");
const dt=s.design.dts, methods=s.design.methods, col={"naive-grid":"#306c9b","edge-grid":"#bc5d35","edge-event":"#24816d"};
for(const v of [0,4,8,12,16]){const y=495-v*15;L(105,y,530,y);T(92,y+5,v,13,"#536675","end");}
T(52,231,"missed cases",13,"#536675");
for(let i=0;i<dt.length;i++){const x=160+i*165;T(x,536,`${dt[i]} ms`,15,"#23303b","middle");for(let j=0;j<methods.length;j++){let m=methods[j],q=s.summaries.find(z=>z.model==="lif"&&z.dtMs===dt[i]&&z.method===m),v=q.counts["missed-spike"]??0,xx=x+(j-1)*31-11,y=495-v*15;o.push(`<rect x="${xx}" y="${y}" width="22" height="${Math.max(2,v*15)}" fill="${col[m]}"/>`);T(xx+11,y-8,v,12,col[m],"middle","bold");}}
for(const v of [0,.025,.05,.075,.1]){const y=495-v*2400;L(687,y,1110,y);T(674,y+5,v.toFixed(3),13,"#536675","end");}
T(628,231,"error (ms)",13,"#536675");
for(let j=0;j<methods.length;j++){let m=methods[j],points=dt.map((d,i)=>{const q=s.summaries.find(z=>z.model==="hh"&&z.dtMs===d&&z.method===m);return [745+i*155,495-q.deliveredError.maxAbs*2400,q.deliveredError.maxAbs]});o.push(`<path d="${points.map((p,i)=>(i?"L":"M")+p[0]+" "+p[1]).join(" ")}" stroke="${col[m]}" stroke-width="3" fill="none"/>`);for(const p of points)C(p[0],p[1],5,col[m]);}
for(let i=0;i<dt.length;i++)T(745+i*155,536,`${dt[i]} ms`,15,"#23303b","middle");
for(let j=0;j<methods.length;j++){let m=methods[j],x=80+j*185;C(x,598,6,col[m]);T(x+12,603,m,14);}
T(52,647,"LIF edge-grid misses: 7, 10, 16. HH classifications: 0 disagreements across tested grid.",16,"#182631","start","bold");
T(52,670,"Source: summary.json; exact case and reference records: measurements.csv, references.csv.",13,"#536675");
o.push("</svg>");return o.join("\n")+"\n"}
writeFileSync('docs/presentation/reliability-atlas.svg',render(summary));
