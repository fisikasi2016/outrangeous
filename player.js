
import {renderIntervals} from './interval-chart.js';
import {db,auth} from './firebase-config.js';
import {signInAnonymously} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {ref,get,set,onValue,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';
import {$,guard,D,interval,fmt,math,question,podium,numericInput} from './game.js';

let pin,uid,state,off,memberOff,offset=0,round=-1,sent=false;

const now=()=>Date.now()+offset;

onValue(ref(db,'.info/serverTimeOffset'),s=>{
  offset=s.val()||0;
});

$('pin').value=new URLSearchParams(location.search).get('pin')||'';

$('join').onsubmit=guard(async()=>{
  pin=$('pin').value.trim();

  let nick=$('nick').value.trim(),
      team=$('team').value.trim();

  if(!/^\d{6}$/.test(pin)||!nick)
    throw Error('PINa edo ezizena ez da zuzena.');

  await auth.authStateReady();

  let u=auth.currentUser?.isAnonymous
    ?auth.currentUser
    :(await signInAnonymously(auth)).user;

  uid=u.uid;

  let s=(await get(ref(db,`rooms/${pin}/state`))).val();

  if(!s)
    throw Error('Partida ez dago erabilgarri.');

  let member=ref(db,`rooms/${pin}/players/${uid}`),
      existing=(await get(member)).val();

  if(s.status==='lobby'){
    if(s.mode==='team'&&!team)
      throw Error('Taldearen izena behar da.');

    await set(member,{
      nick,
      team:team||nick,
      joinedAt:serverTimestamp()
    });
  }else if(!existing){
    throw Error('Partida hasita dago.');
  }

  $('name').textContent=s.status==='lobby'
    ?nick
    :(existing?.nick||nick);

  $('join').hidden=true;
  $('game').hidden=false;

  off?.();
  memberOff?.();

  memberOff=onValue(member,m=>{
    if(!m.exists())
      exitRoom('Partidatik kanporatu zaituzte.');
  },e=>exitRoom(e.message));

  $('lobbyStats').hidden=s.status!=='lobby';
  $('lobbyPlayers').textContent=s.lobby?.players??0;
  $('lobbyTeamsBox').hidden=s.mode!=='team';
  $('lobbyTeams').textContent=s.lobby?.teams??0;

  $('scoreboard').hidden=s.status==='lobby';
  $('rankToggle').hidden=s.status==='lobby';

  $('totalPoints').textContent='0';
  $('roundPoints').textContent='—';
  $('result').replaceChildren();

  $('allPanel').hidden=true;
  $('allResults').hidden=true;
  $('rankPanel').hidden=true;

  off=onValue(ref(db,`rooms/${pin}/state`),async snap=>{
    try{
      const incoming=snap.val();
      state=incoming;

      $('progress').textContent=state
        ?state.round+' / '+state.limit+' galdera'
        :'';

      $('podium').hidden=state?.status!=='finished';

      if(state?.status==='finished')
        podium($('podium'),state.ranking,state.mode);

      $('position').hidden=
        !['result','finished'].includes(state?.status);

      renderRanking(state?.ranking);

      if(state?.status==='question'&&round!==state.round){
        let total=(await get(
          ref(db,`rooms/${pin}/personalScores/${uid}`)
        )).val();

        if(state!==incoming)return;

        $('totalPoints').textContent=total??0;
      }

      $('allResults').hidden=!(
        ['result','finished'].includes(state?.status)
        &&state.shareResults
      );

      if($('allResults').hidden){
        $('allPanel').hidden=true;
        $('allPanel').replaceChildren();
      }else if(!$('allPanel').hidden){
        renderAll();
      }

      if(!state){
        $('status').textContent='Partida amaitu da';
        $('answer').hidden=true;
        $('lobbyStats').hidden=true;
        return;
      }

      $('lobbyStats').hidden=state.status!=='lobby';
      $('scoreboard').hidden=state.status==='lobby';
      $('rankToggle').hidden=state.status==='lobby';

      if(state.status==='lobby'){
        $('status').textContent='Irakaslearen zain';
        $('answer').hidden=true;

        $('lobbyPlayers').textContent=
          state.lobby?.players??0;

        $('lobbyTeamsBox').hidden=state.mode!=='team';

        $('lobbyTeams').textContent=
          state.lobby?.teams??0;

        return;
      }

      question($('status'),state.question);

      if(round!==state.round){
        round=state.round;
        sent=false;

        $('lo').value='';
        $('hi').value='';
        $('preview').textContent='';
        $('result').replaceChildren();
        $('answer').hidden=true;
      }

      if(state.status==='question'&&!sent){
        let prev=await get(
          ref(db,`rooms/${pin}/answers/${round}/${uid}`)
        );

        if(state!==incoming)return;

        sent=prev.exists();

        if(sent)
          $('result').textContent='Erantzuna bidalita';
      }

      if(['result','finished'].includes(state.status)){
        sent=true;
        $('answer').hidden=true;

        let own=(await get(
          ref(db,`rooms/${pin}/privateResults/${uid}`)
        )).val();

        if(state!==incoming)return;

        showPersonal(state.result,own);

      }else{
        $('answer').hidden=sent||now()>=state.deadline;
      }

    }catch(e){
      if(state)
        $('error').textContent=e.message;
    }

  },e=>exitRoom(e.message));
});


function showPersonal(result,own){

  const r=own?.row,
        el=$('result');

  if(!result)return;

  $('totalPoints').textContent=own?.total??0;
  $('roundPoints').textContent=own?.points??0;

  el.replaceChildren();

  let card=document.createElement('section');
  card.className='personal-result';

  let heading=document.createElement('h2');

  heading.textContent=r
    ?(r.correct?'✓ Zuzena!':'✗ Okerra')
    :'Ez duzu erantzun';

  heading.className=r?.correct
    ?'correct-text'
    :'wrong-text';

  card.append(heading);

  function line(label,tex){
    let p=document.createElement('p');
    p.textContent=label;

    let m=document.createElement('div');
    math(m,tex);

    card.append(p,m);
  }

  line('Erantzun zuzena',fmt(result.answer));

  if(r){
    line('Zure tartea',
      `[${fmt(r.lo)},\\;${fmt(r.hi)}]`
    );

    let p=document.createElement('p');

    p.textContent=
      'Txanda honetako puntuak: +'+r.points;

    card.append(p);
  }

  let wait=document.createElement('p');

  wait.textContent=state.status==='finished'
    ?'Partida amaitu da!'
    :'Hurrengo galderaren zain…';

  card.append(wait);
  el.append(card);
}


function value(k){

  return numericInput(
    $(k).value,
    $('scientific').checked?$(k+'e').value:null
  );

}


function preview(){

  try{
    let [a,b]=interval(
      value('lo'),
      value('hi'),
      state?.question?.mode
    );

    math($('preview'),
      `[${fmt(a)},\\;${fmt(b)}]`
    );

  }catch{
    $('preview').textContent='';
  }

}


$('scientific').onchange=()=>{

  document.querySelectorAll('.exp').forEach(
    x=>x.hidden=!$('scientific').checked
  );

  preview();

};

$('answer').oninput=preview;


$('answer').onsubmit=guard(async()=>{

  if(sent||state?.status!=='question'||now()>=state.deadline)
    throw Error('Denbora amaitu da');

  let lo=value('lo'),
      hi=value('hi');

  interval(lo,hi,state.question.mode);

  $('send').disabled=true;

  try{

    await set(
      ref(db,`rooms/${pin}/answers/${round}/${uid}`),
      {
        lo,
        hi,
        at:serverTimestamp()
      }
    );

    sent=true;
    $('answer').hidden=true;

    if(state?.status==='question')
      $('result').textContent='Erantzuna bidalita';

  }finally{

    $('send').disabled=false;

  }

});


function exitRoom(message=''){

  off?.();
  memberOff?.();

  state=null;
  round=-1;
  sent=false;

  $('join').hidden=false;
  $('game').hidden=true;
  $('lobbyStats').hidden=true;
  $('error').textContent=message;

}

$('leave').onclick=()=>exitRoom();


setInterval(()=>{

  if(state?.status==='question'){

    let n=Math.max(
      0,
      Math.ceil((state.deadline-now())/1000)
    );

    $('clock').textContent=n+' s';

    if(!n)
      $('answer').hidden=true;

  }else{

    $('clock').textContent='';

  }

},200);


function renderRanking(r){

  let me=r?.individual?.find(x=>x.uid===uid);
  let pos=$('position');

  if(me){

    let delta=(me.previousRank??me.rank)-me.rank;

    pos.textContent=me.rank+'. postua · '+(
      delta>0?'↑ '+delta+' gora':
      delta<0?'↓ '+(-delta)+' behera':
      '= Aldaketarik ez'
    );

    if(state.round===1)
      pos.textContent=me.rank+'. postua · Lehen sailkapena';

  }else{

    pos.textContent='';

  }

  function fill(id,items){

    $(id).replaceChildren(
      ...(Array.isArray(items)
        ?items
        :Object.values(items||{})
      ).map(x=>{

        let li=document.createElement('li');

        li.value=x.rank||1;

        li.textContent=x.name+' · '+x.points+' puntu'+(
          ['result','finished'].includes(state?.status)
          &&id==='rankList'
          ?' (+'+(x.roundPoints??0)+' txanda honetan)'
          :''
        );

        return li;

      })
    );

  }

  fill('rankList',r?.individual);
  fill('teamRank',r?.teams);

  $('teamTitle').hidden=
    !r?.teams||!Object.keys(r.teams).length;

}


$('rankToggle').onclick=()=>{

  $('rankPanel').hidden=!$('rankPanel').hidden;

};


$('allResults').onclick=()=>{

  if(
    !state?.shareResults||
    !['result','finished'].includes(state.status)
  )return;

  $('allPanel').hidden=!$('allPanel').hidden;

  if(!$('allPanel').hidden)
    renderAll();

};


function renderAll(){

  let el=$('allPanel');

  el.replaceChildren();

  if(
    !state?.shareResults||
    !['result','finished'].includes(state.status)
  )return;

  let h=document.createElement('h2');
  h.textContent='Emaitza guztiak';

  el.append(h);

  renderIntervals(
    el,
    state.result,
    Object.values(state.sharedRows||{}),
    {compact:true}
  );

}
