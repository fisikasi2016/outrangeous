import {db,auth,ADMIN} from './firebase-config.js';
import {signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {ref,onValue,runTransaction,update,remove,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';
const $=id=>document.getElementById(id);let pin=null,off=null;const colors=['#64748b','#ef4444','#22c55e','#3b82f6','#eab308','#a855f7'];let index=0;
const guard=fn=>async e=>{e?.preventDefault();$('error').textContent='';try{await fn()}catch(err){$('error').textContent=err.message}};
$('login').onsubmit=guard(async()=>{await signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('password').value=''});
onAuthStateChanged(auth,u=>{const ok=u?.uid===ADMIN;$('login').hidden=ok;$('panel').hidden=!ok;if(!ok){off?.();off=null;pin=null;$('room').hidden=true;if(u) $('error').textContent='Ez duzu irakasle baimenik.'}});
$('create').onclick=guard(async()=>{if(pin)return;for(let i=0;i<10;i++){const p=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);const result=await runTransaction(ref(db,'rooms/'+p),old=>old===null?{state:{status:'lobby',color:colors[0],createdAt:serverTimestamp()}}:undefined);if(result.committed){pin=p;break}}if(!pin)throw Error('Ezin izan da PINa sortu.');$('pin').textContent=pin;$('room').hidden=false;$('create').disabled=true;off=onValue(ref(db,'rooms/'+pin),s=>{const r=s.val();if(!r)return;const players=Object.values(r.players||{});$('count').textContent=players.length+' jokalari';$('players').replaceChildren(...players.map(p=>{const li=document.createElement('li');li.textContent=p.nick;return li}));$('swatch').style.background=r.state.color},err=>$('error').textContent=err.message)});
$('change').onclick=guard(async()=>{if(pin){index=(index+1)%colors.length;await update(ref(db,'rooms/'+pin+'/state'),{color:colors[index],changedAt:serverTimestamp()})}});
async function close(){if(pin){await remove(ref(db,'rooms/'+pin));off?.();off=null;pin=null;$('room').hidden=true;$('create').disabled=false}}
$('close').onclick=guard(close);$('logout').onclick=guard(async()=>{await close();await signOut(auth)});
