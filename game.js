if(globalThis.Decimal) Decimal.set({precision:80});
export const D=x=>new Decimal(String(x).trim().replace(',','.'));
export function interval(a,b,mode){if(!String(a).trim()||!String(b).trim())throw Error('Bi mugak bete.');let l=D(a),h=D(b);if(!l.isFinite()||!h.isFinite()||l.gt(h)|| (mode==='log'&&l.lte(0)))throw Error('Tarte baliogabea.');return [l,h]}
export function score(a,b,q){const [l,h]=interval(bankNumber(a),bankNumber(b),q.mode),v=D(q.answer);return {correct:l.lte(v)&&h.gte(v),width:q.mode==='log'?h.div(l):h.minus(l)}}
// Raw decimal inputs: comma or dot, at most two fractional digits.
export function numericInput(raw, exponent=null){
 let s=String(raw).trim().replace(',','.');
 if(!/^[+-]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(s)||s.length>32)throw Error('Gehienez bi hamartar erabili.');
 let d=D(s);if(!d.isFinite())throw Error('Zenbaki baliogabea.');
 // Preserve the actual entered coefficient rather than a normalized representation with extra decimals.
 let base=d.toFixed();
 if(exponent===null)return base;
 let e=String(exponent).trim();if(!/^[+-]?\d+$/.test(e)||Math.abs(Number(e))>300)throw Error('Berretzaile baliogabea (-300…300).');
 if(!d.isZero()&&(d.abs().lt(1)||d.abs().gte(10)))throw Error('Notazio zientifikoa: koefizientea 1 eta 10 artekoa izan behar da (balio absolutuan).');
 let n=d.times(D(10).pow(Number(e)));if(!n.isZero()&&Math.abs(n.e)>300)throw Error('Magnitude handiegia.');
 return base+'e'+Number(e);
}
export function bankNumber(raw){let parts=String(raw).trim().split(/e/i);if(parts.length>2)throw Error('Erantzun baliogabea.');return numericInput(parts[0],parts.length===2?parts[1]:null)}
export function fmt(x,axis=false){let d=D(x);if(d.isZero())return '0';
 let scientific=d.abs().gte('1e6')||d.abs().lt('.01')||d.decimalPlaces()>2;
 if(scientific&&(axis||d.sd()<=3||d.decimalPlaces()>2)){
  let [m,e]=d.toExponential(2).split('e');return m.replace(/\.?0+$/,'').replace('.','{,}')+'\\times10^{'+Number(e)+'}';
 }
 return d.toDecimalPlaces(2).toFixed().replace('.', '{,}');
}
export function math(el,tex){if(window.katex)katex.render(tex,el,{throwOnError:false,trust:false});else el.textContent=tex}
export function question(el,q){el.textContent=q.text; if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false})}
export const $=id=>document.getElementById(id);
export const guard=fn=>async e=>{e?.preventDefault();$('error').textContent='';try{await fn()}catch(err){$('error').textContent=err.message}};

export function ranked(items){return items.map((x,i)=>({...x,rank:i&&items[i-1].points===x.points?items.findIndex(y=>y.points===x.points)+1:i+1}))}
export function podium(el,ranking,mode){el.replaceChildren();let h=document.createElement('h2');h.textContent='Azken podiuma';el.append(h);let items=ranked(mode==='team'?ranking?.teams||[]:ranking?.individual||[]).filter(x=>x.rank<=3);let grid=document.createElement('div');grid.className='podium-grid';for(const x of items){let card=document.createElement('div');card.className='podium-place place-'+x.rank;let medal=document.createElement('strong');medal.textContent=['','🥇','🥈','🥉'][x.rank];let name=document.createElement('b');name.textContent=x.name;let pts=document.createElement('span');pts.textContent=x.points+' puntu';card.append(medal,name,pts);grid.append(card)}if(!items.length)grid.textContent='Ez dago jokalaririk';el.append(grid);el.hidden=false}
