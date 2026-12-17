if(globalThis.Decimal) Decimal.set({precision:80});
const normalizeNumeric=x=>String(x).trim().replace(/−/g,'-').replace(',','.');
export const D=x=>new Decimal(normalizeNumeric(x));
export function interval(a,b,mode){if(!String(a).trim()||!String(b).trim())throw Error('Bi mugak bete.');let l=D(a),h=D(b);if(!l.isFinite()||!h.isFinite()||l.gt(h)|| (mode==='log'&&l.lte(0)))throw Error('Tarte baliogabea.');return [l,h]}
export function score(a,b,q){const [l,h]=interval(bankNumber(a),bankNumber(b),q.mode),v=D(q.answer);return {correct:l.lte(v)&&h.gte(v),width:q.mode==='log'?h.div(l):h.minus(l)}}
// Raw decimal inputs: comma or dot, at most two fractional digits.
export function numericInput(raw, exponent=null){
 let s=normalizeNumeric(raw);
 if(!/^[+-]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(s)||s.length>32)throw Error('Gehienez bi hamartar erabili.');
 let d=D(s);if(!d.isFinite())throw Error('Zenbaki baliogabea.');
 // Preserve the actual entered coefficient rather than a normalized representation with extra decimals.
 let base=d.toFixed();
 if(exponent===null)return base;
 let e=normalizeNumeric(exponent);if(!/^[+-]?\d+$/.test(e)||Math.abs(Number(e))>300)throw Error('Berretzaile baliogabea (-300…300).');
 // Multiplication by 10^0 is the identity; ordinary limits are valid here.
 if(Number(e)===0)return base;
 if(!d.isZero()&&(d.abs().lt(1)||d.abs().gte(10)))throw Error('Notazio zientifikoa: koefizientea 1 eta 10 artekoa izan behar da (balio absolutuan).');
 let n=d.times(D(10).pow(Number(e)));if(!n.isZero()&&Math.abs(n.e)>300)throw Error('Magnitude handiegia.');
 return base+'e'+Number(e);
}
export function bankNumber(raw){let parts=String(raw).trim().split(/e/i);if(parts.length>2)throw Error('Erantzun baliogabea.');return numericInput(parts[0],parts.length===2?parts[1]:null)}
// Display only: keep precise stored answer and scoring untouched.
function scientificDisplay(d){
 return !d.isZero()&&(d.abs().gte('10000')||d.decimalPlaces()>2);
}
export function fmt(x,axis=false){
 const d=D(x);if(d.isZero())return '0';
 if(scientificDisplay(d)){
  const [m,e]=d.toExponential(2).split('e');
  return m.replace(/\.?0+$/,'').replace('.','{,}')+'\\times10^{'+Number(e)+'}';
 }
 return d.toFixed().replace('.', '{,}');
}
// A rounded reference may differ from the actual value used for scoring.
export function fmtReference(x){
 const d=D(x),rounded=scientificDisplay(d)&&!d.eq(D(d.toExponential(2)));
 return (rounded?'\\approx ':'')+fmt(d);
}
export function math(el,tex){if(window.katex)katex.render(tex,el,{throwOnError:false,trust:false});else el.textContent=tex}
export function question(el,q){el.textContent=q.text; if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false})}
export const $=id=>document.getElementById(id);
export const guard=fn=>async e=>{e?.preventDefault();$('error').textContent='';try{await fn()}catch(err){$('error').textContent=err.message}};

export function ranked(items){return items.map((x,i)=>({...x,rank:i&&items[i-1].points===x.points?items.findIndex(y=>y.points===x.points)+1:i+1}))}
export function podium(el,ranking,mode){el.replaceChildren();let h=document.createElement('h2');h.textContent='Azken podiuma';el.append(h);let items=ranked(mode==='team'?ranking?.teams||[]:ranking?.individual||[]).filter(x=>x.rank<=3);let grid=document.createElement('div');grid.className='podium-grid';for(const x of items){let card=document.createElement('div');card.className='podium-place place-'+x.rank;let medal=document.createElement('strong');medal.textContent=['','🥇','🥈','🥉'][x.rank];let name=document.createElement('b');name.textContent=x.name;let pts=document.createElement('span');pts.textContent=x.points+' puntu';card.append(medal,name,pts);grid.append(card)}if(!items.length)grid.textContent='Ez dago jokalaririk';el.append(grid);el.hidden=false}

// Mobile numeric keys do not depend on the symbols provided by the system keyboard.
export function numericKey(raw,key,start=raw.length,end=start){
 let value=String(raw),at=start??value.length,to=end??at;
 if(key==='sign'){
  if(value.startsWith('-')||value.startsWith('−'))return {value:value.slice(1),caret:Math.max(0,at-1)};
  if(value.startsWith('+'))return {value:'-'+value.slice(1),caret:Math.max(1,at)};
  return {value:'-'+value,caret:at+1};
 }
 if(key!==','&&key!=='.')return {value,caret:at};
 let existing=value.search(/[.,]/);
 if(existing!==-1&&(existing<at||existing>=to))return {value:value.slice(0,existing)+key+value.slice(existing+1),caret:existing+1};
 let before=value.slice(0,at),after=value.slice(to);
 if(at===0&&/^[+−-]/.test(after)){before=after[0];after=after.slice(1);}
 if(before===''||/^[+−-]$/.test(before))before+='0';
 return {value:before+key+after,caret:before.length+1};
}

// Keep the player entry limit separate from teacher bank parsing and scoring:
// the bank may contain exact reference answers with more than 4 digits.
export const playerPartial=raw=>/^[+−-]?\d{0,4}(?:[.,]\d{0,2})?$/.test(String(raw));
export function playerNumber(raw,exponent=null){
 if(!playerPartial(String(raw).trim()))throw Error('Gehienez 4 zifra koma aurretik eta 2 ondoren. Erabili notazio zientifikoa.');
 return numericInput(raw,exponent);
}

// Transaction helper: preserve existing records, skip duplicates and prevent
// accidental re-import of questions the teacher subsequently deletes.
export function mergeFermiBank(old,entries){
 if(old?.imports?.fermi156)return;
 const root=old||{version:1},items={...(root.items||{})},existing=Object.values(items);
 let added=0,skipped=0;
 for(const {id,q} of entries){
  if(Object.hasOwn(items,id)||existing.some(b=>{
   if(String(b.text||'').trim()!==q.text||b.category!==q.category||String(b.unit||'').trim()!==q.unit)return false;
   try{return D(b.answer).eq(D(q.answer))}catch{return false}
  })){skipped++;continue;}
  items[id]=q;existing.push(q);added++;
 }
 return {...root,items,imports:{...(root.imports||{}),fermi156:{added,skipped}}};
}
