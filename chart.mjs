import {readFileSync,writeFileSync} from 'node:fs';
const r=JSON.parse(readFileSync('summary.json','utf8'));
const W=1440,H=840; const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">Measured synthetic spike-boundary reliability atlas</title><desc id="desc">LIF edge-aligned grid event detection misses threshold crossings, exact event localization removes misses. HH has no observed classification disagreement on this grid, but localization reduces latency error.</desc><rect width="100%" height="100%" fill="#0d1522"/>`];
const colors={'naive-grid':'#7dd3fc','edge-grid':'#ffb454','edge-event':'#89e0b1'};
function t(x,y,s,size=17,color='#cdd8e7',weight='normal',anchor='start'){out.push(`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="Arial,sans-serif" font-weight="${weight}" text-anchor="${anchor}">${String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`);}
function rect(x,y,w,h,c){out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="2"/>`);}
function line(x1,y1,x2,y2,c='#354358'){out.push(`<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" fill="none"/>`);}
t(54,56,'Spike Boundary Reliability Atlas',35,'#f3f6fa','bold');t(54,92,'3,024 deterministic synthetic cases  •  714 matched reference configurations  •  first event only',19);
for(const [i,m] of r.design.methods.entries()){rect(54+i*237,115,18,12,colors[m]);t(80+i*237,127,m,16);}
const dts=r.design.dts, methods=r.design.methods;
function panel(x,y,w,h,title,sub){rect(x,y,w,h,'#121e2d');t(x+24,y+35,title,23,'#f3f6fa','bold');t(x+24,y+64,sub,15);}
panel(48,155,655,460,'A  |  LIF missed-spike decisions','Count out of 136 cases per method and timestep');
const a={left:115,top:259,base:546,w:530,h:275};for(const n of [0,4,8,12,16,20]){const y=a.base-a.h*n/20;line(a.left,y,a.left+a.w,y);t(a.left-14,y+5,n,14,'#a6b4c4','normal','end');}
for(const [i,dt] of dts.entries()){const center=a.left+88+i*176;t(center,a.base+30,`${dt} ms`,17,'#cdd8e7','normal','middle');for(const [j,m] of methods.entries()){const s=r.summaries.find(q=>q.model==='lif'&&q.dtMs===dt&&q.method===m);const n=s.counts['missed-spike']??0;const x=center+(j-1)*37-15;rect(x,a.base-Math.max(2,a.h*n/20),30,Math.max(2,a.h*n/20),colors[m]);t(x+15,a.base-Math.max(2,a.h*n/20)-9,n,15,colors[m],'bold','middle');}}
panel(721,155,671,460,'B  |  HH delivered-onset latency error','Maximum absolute error, conditional on candidate and reference spiking (ms)');
const b={left:790,base:546,w:540,h:275};for(const v of [0,.025,.05,.075,.1]){let y=b.base-b.h*v/.1;line(b.left,y,b.left+b.w,y);t(b.left-12,y+5,v.toFixed(3),14,'#a6b4c4','normal','end');}
for(const [i,dt] of dts.entries()){const center=b.left+90+i*180;t(center,b.base+30,`${dt} ms`,17,'#cdd8e7','normal','middle');for(const [j,m] of methods.entries()){const s=r.summaries.find(q=>q.model==='hh'&&q.dtMs===dt&&q.method===m),v=s.deliveredError.maxAbs,x=center+(j-1)*37-15;rect(x,b.base-Math.max(2,b.h*v/.1),30,Math.max(2,b.h*v/.1),colors[m]);t(x+15,b.base-Math.max(2,b.h*v/.1)-9,v.toFixed(3),13,colors[m],'bold','middle');}}
t(54,662,'Measured result: edge alignment alone introduced LIF misses at near-pulse-end thresholds.',20,'#f3f6fa','bold');
t(54,696,'Exact event localization removed all 33 misses. HH classification was unchanged on this finite grid;',18);
t(54,723,'localization improved conditional timing accuracy, not biological realism or a universal numerical guarantee.',18);
t(54,782,'All method × dt results and phase-specific reference outcomes are available in measurements.csv and summary.json.',15,'#a6b4c4');out.push('</svg>');writeFileSync('reliability-atlas.svg',out.join('\n')+'\n');
