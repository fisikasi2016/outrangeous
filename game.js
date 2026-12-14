export const D=x=>new Decimal(String(x).trim().replace(',','.'));
export function interval(a,b,mode){if(!String(a).trim()||!String(b).trim())throw Error('Bi mugak bete.');let l=D(a),h=D(b);if(!l.isFinite()||!h.isFinite()||l.gt(h)|| (mode==='log'&&l.lte(0)))throw Error('Tarte baliogabea.');return [l,h]}
export function score(a,b,q){const [l,h]=interval(a,b,q.mode),v=D(q.answer);return {correct:l.lte(v)&&h.gte(v),width:q.mode==='log'?h.div(l):h.minus(l)}}
export function fmt(x){let d=D(x);if(d.isZero())return '0';if(d.abs().gte('1e6')||d.abs().lt('.001')){let [m,e]=d.toExponential().split('e');return m.replace('.',',')+'\\times10^{'+Number(e)+'}'}return d.toString().replace('.',',')}
export function math(el,tex){if(window.katex)katex.render(tex,el,{throwOnError:false,trust:false});else el.textContent=tex}
export function question(el,q){el.textContent=q.text; if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false})}
export const $=id=>document.getElementById(id);
export const guard=fn=>async e=>{e?.preventDefault();$('error').textContent='';try{await fn()}catch(err){$('error').textContent=err.message}};
