import {D,fmt,math} from './game.js';
// Compute a symmetric viewport in linear or log coordinates. Use the tighter
// 80th percentile of correct answers as reference; wrong answers never expand it.
export function viewport(answer,mode,rows){
 const log=mode==='log', v=D(answer), tr=x=>log?D(x).log(10):D(x), center=tr(v);
 const distances=rows.filter(r=>r.correct).map(r=>Decimal.max(tr(r.lo).minus(center).abs(),tr(r.hi).minus(center).abs())).sort((a,b)=>a.cmp(b));
 const floor=log?D('0.05'):(v.isZero()?D(1):v.abs().times('0.005'));
 const fallback=log?D(1):(v.isZero()?D(10):v.abs().times('0.2'));
 const radius=Decimal.max(floor,distances.length?distances[Math.ceil((distances.length-1)*0.8)].times('1.5'):fallback);
 return {center,radius,log,tr,position:x=>tr(x).minus(center).div(radius).times(50).plus(50),tick:f=>log?D(10).pow(center.plus(radius.times(f))).toSignificantDigits(6):center.plus(radius.times(f)).toSignificantDigits(16)};
}
export function renderIntervals(el,result,rows,{compact=false}={}){
 if(!rows.length){let p=document.createElement('p');p.textContent='Ez dago erantzunik';el.append(p);return;}
 const view=viewport(result.answer,result.mode,rows);let note=document.createElement('p');note.className='chart-note';note.textContent=(view.log?'Eskala logaritmikoa':'Eskala lineala')+' · Leihoa erantzun zuzenaren inguruan · ← / →: tartetik kanpo';if(!compact)el.append(note);
 const axis=document.createElement('div');axis.className='chart-axis';for(const f of [-1,0,1]){let t=document.createElement('span');math(t,fmt(f===0?result.answer:(view.log?view.tick(f):view.tick(f).abs().lt('.01')?view.tick(f):view.tick(f).toDecimalPlaces(2)), f!==0&&view.log));axis.append(t)}el.append(axis);
 const legend=document.createElement('p');legend.className='chart-note';legend.textContent='Berdea: zuzena · Gorria: okerra · Horia: erantzun zuzena';if(!compact)el.append(legend);
 let outside=0;
 for(const r of rows.slice().sort((a,b)=>Number(b.correct)-Number(a.correct)||b.points-a.points)){
  const a=view.position(r.lo),b=view.position(r.hi);if(b.lt(0)||a.gt(100)){outside++;continue;}
  const row=document.createElement('div');row.className='interval-row';let p=document.createElement('p');p.textContent=r.name+' · '+(r.correct?'✓':'✗')+' · '+r.points+' puntu';let m;if(!compact){m=document.createElement('div');m.className='interval-value';math(m,`[${fmt(r.lo)},\\;${fmt(r.hi)}]`);}
  const track=document.createElement('div');track.className='track interval-track';const bar=document.createElement('div');bar.className='bar'+(r.correct?'':' wrong');const left=Decimal.max(0,a).toNumber(),right=Decimal.min(100,b).toNumber();bar.style.left=left+'%';bar.style.width=(right-left)+'%';if(right===left)bar.classList.add('point-bar');if(a.lt(0)){bar.classList.add('clipped-left');let arrow=document.createElement('span');arrow.className='clip-arrow left';arrow.textContent='←';track.append(arrow)}if(b.gt(100)){bar.classList.add('clipped-right');let arrow=document.createElement('span');arrow.className='clip-arrow right';arrow.textContent='→';track.append(arrow)}let mark=document.createElement('div');mark.className='mark';mark.style.left='50%';track.append(bar,mark);row.append(p);if(!compact)row.append(m);row.append(track);el.append(row);
 }
 if(outside&&!compact){let p=document.createElement('p');p.className='chart-note';p.textContent=outside+' tarte leihotik kanpo (ez dira grafikoan agertzen).';el.append(p)}
}
