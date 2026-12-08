/* Grace Harbor demo — all client-side. Data lives in localStorage under "gh_*". Nothing is sent anywhere. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const page=document.body.dataset.page;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const store={
  get(k,d){try{const v=JSON.parse(localStorage.getItem('gh_'+k));return v==null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem('gh_'+k,JSON.stringify(v))}catch(e){}},
  push(k,o){const a=store.get(k,[]);const r=Object.assign({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:new Date().toISOString()},o);a.unshift(r);store.set(k,a);return r}
};
const money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(+n)?0:2,maximumFractionDigits:2});
const fd=(d,o)=>new Date(d).toLocaleDateString('en-US',o||{weekday:'short',month:'short',day:'numeric'});
const code=(n=4)=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<n;i++)s+=A[Math.floor(Math.random()*A.length)];return s};
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const isoDay=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};

/* ---------- toast ---------- */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3600)}

/* ---------- modal ---------- */
let lastFocus=null,onClose=null;
function modal(html,opts={}){
  lastFocus=document.activeElement;
  $('#modalBody').innerHTML=html;
  $('#modal').classList.toggle('wide',!!opts.wide);
  $('#modalBack').classList.add('open');document.body.style.overflow='hidden';
  onClose=opts.onClose||null;
  setTimeout(()=>{const f=$('#modal [autofocus]')||$('#modal input,#modal select,#modal textarea,#modal button.btn')||$('#modalX');f&&f.focus()},30);
}
function closeModal(){
  if(!$('#modalBack').classList.contains('open'))return;
  $('#modalBack').classList.remove('open');document.body.style.overflow='';
  $('#modalBody').innerHTML='';if(onClose){onClose();onClose=null}
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
$('#modalX').addEventListener('click',closeModal);
$('#modalBack').addEventListener('mousedown',e=>{if(e.target.id==='modalBack')closeModal()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeModal();closeMenus()}
  if(e.key==='Tab'&&$('#modalBack').classList.contains('open')){
    const f=$$('#modal button,#modal input,#modal select,#modal textarea,#modal a[href]').filter(x=>!x.disabled&&x.offsetParent!==null);
    if(!f.length)return;const a=f[0],b=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
  }
});

/* ---------- navigation ---------- */
function closeMenus(){$('#moreMenu').classList.remove('open');$('#moreBtn').setAttribute('aria-expanded','false');$('#mainnav').classList.remove('open');$('#scrim').classList.remove('on');$('#burger').setAttribute('aria-expanded','false')}
$('#moreBtn').addEventListener('click',e=>{e.stopPropagation();const o=$('#moreMenu').classList.toggle('open');$('#moreBtn').setAttribute('aria-expanded',o)});
document.addEventListener('click',e=>{if(!e.target.closest('.menu-wrap'))$('#moreMenu').classList.remove('open'),$('#moreBtn').setAttribute('aria-expanded','false')});
$('#burger').addEventListener('click',()=>{$('#mainnav').classList.add('open');$('#scrim').classList.add('on');$('#burger').setAttribute('aria-expanded','true')});
$('#navClose').addEventListener('click',closeMenus);$('#scrim').addEventListener('click',closeMenus);
$('#langBtn').addEventListener('click',()=>{const n=GH_i18n.get()==='es'?'en':'es';GH_i18n.setLang(n);toast(n==='es'?'Idioma: español (la mayor parte del sitio de demostración)':'Language: English')});
if(GH_i18n.get()==='es')GH_i18n.setLang('es');
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.08});$$('.rv').forEach(el=>io.observe(el))}else $$('.rv').forEach(el=>el.classList.add('in'));

/* ---------- livestream status / countdown ---------- */
function nextService(){
  const now=new Date();const d=new Date(now);d.setHours(10,30,0,0);d.setDate(d.getDate()+((7-d.getDay())%7));
  const start=new Date(d);const end=new Date(d.getTime()+85*60000);
  if(now>end){start.setDate(start.getDate()+7)}
  return {start,live:now>=d&&now<=end&&now.getDay()===0,end};
}
function tickLive(){
  const s=nextService();const dot=$('#liveDot'),txt=$('#liveText');
  if(s.live){dot.classList.add('live');txt.innerHTML='<b>Live now:</b> Sunday Celebration';}
  else{dot.classList.remove('live');txt.textContent='Next livestream: '+fd(s.start,{weekday:'long',month:'short',day:'numeric'})+' · 10:30 AM PT'}
  const c=$('#countdown');
  if(c){
    if(s.live){c.innerHTML='<div style="background:#c0392b"><b>LIVE</b><small>now</small></div>'}
    else{let ms=Math.max(0,s.start-new Date());const dd=Math.floor(ms/864e5);ms%=864e5;const h=Math.floor(ms/36e5);ms%=36e5;const m=Math.floor(ms/6e4);const sec=Math.floor(ms%6e4/1e3);
      c.innerHTML=[[dd,'days'],[h,'hrs'],[m,'min'],[sec,'sec']].map(x=>`<div><b>${String(x[0]).padStart(2,'0')}</b><small>${x[1]}</small></div>`).join('')}
  }
}
tickLive();setInterval(tickLive,1000);

/* ---------- generic forms ---------- */
function fieldOf(el){return el.closest('.field')}
function validate(scope){
  let first=null;
  $$('input[required],select[required],textarea[required]',scope).forEach(el=>{
    const f=fieldOf(el);if(!f)return;
    if(el.offsetParent===null&&el.type!=='hidden')return;
    let ok=el.type==='checkbox'?el.checked:el.checkValidity()&&String(el.value).trim()!=='';
    f.classList.toggle('invalid',!ok);if(!ok&&!first)first=el;
  });
  $$('input[type=email]:not([required])',scope).forEach(el=>{const f=fieldOf(el);if(!f)return;const ok=!el.value||el.checkValidity();f.classList.toggle('invalid',!ok);if(!ok&&!first)first=el});
  if(first){first.focus();first.setAttribute('aria-invalid','true')}
  return !first;
}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('.field.invalid');if(f){f.classList.remove('invalid');e.target.removeAttribute('aria-invalid')}});
function collect(form){
  const o={};
  $$('input,select,textarea',form).forEach(el=>{
    if(!el.name)return;
    if(el.type==='checkbox'){if(el.checked){if(el.value&&el.value!=='on'){(o[el.name]=o[el.name]||[]).push(el.value)}else o[el.name]=true}}
    else if(el.type==='radio'){if(el.checked)o[el.name]=el.value}
    else o[el.name]=el.value.trim();
  });
  return o;
}
const hooks={};
function showSuccess(form){
  const s=form.parentElement.querySelector(':scope > .success');
  form.hidden=true;if(s){s.classList.add('show');const h=s.querySelector('h3');h&&(h.setAttribute('tabindex','-1'),h.focus());s.scrollIntoView({block:'center',behavior:'smooth'})}
}
$$('form[data-form]').forEach(form=>{
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!validate(form))return;
    const key=form.dataset.form;const data=collect(form);
    if(hooks[key]){const r=hooks[key](data,form);if(r===false)return;if(r&&typeof r==='object')Object.assign(data,r)}
    store.push(key,data);
    showSuccess(form);
  });
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-again]');if(!b)return;
  const s=b.closest('.success');const form=s.parentElement.querySelector('form[data-form]');
  s.classList.remove('show');if(form){form.hidden=false;form.reset();$$('.panel',form).forEach((p,i)=>p.hidden=i>0);form.dispatchEvent(new Event('reset'));$$('.steps li',form.closest('.card')||document).forEach((li,i)=>li.classList.toggle('on',i===0));form.scrollIntoView({block:'center',behavior:'smooth'})}
});
function stepper(card,before){
  const panels=$$('.panel[data-p]',card).filter(p=>!p.classList.contains('success'));let cur=1;
  const go=n=>{cur=n;$$('.panel[data-p]',card).forEach(p=>p.hidden=+p.dataset.p!==n);$$('.steps li',card).forEach(li=>li.classList.toggle('on',+li.dataset.s<=n));const p=$('.panel[data-p="'+n+'"]',card);const f=p.querySelector('input:not([type=hidden]),select');};
  card.addEventListener('click',e=>{
    const nx=e.target.closest('[data-next]'),pv=e.target.closest('[data-prev]');
    if(nx){const p=nx.closest('.panel');if(!validate(p))return;if(before&&before(cur)===false)return;go(cur+1)}
    if(pv)go(cur-1);
  });
  return go;
}

/* ---------- sermon thumbs & player ---------- */
function thumb(h){return `<svg class="bg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="hsl(${h},48%,26%)"/><circle cx="240" cy="54" r="70" fill="hsl(${(h+40)%360},90%,70%)" opacity=".22"/><circle cx="240" cy="54" r="26" fill="hsl(${(h+40)%360},95%,80%)" opacity=".5"/><path d="M0 120c50-18 100-18 160 0s110 18 160-4v64H0z" fill="hsl(${h},50%,18%)" opacity=".6"/><path d="M0 146c60-14 110-14 170 0s100 14 150-2v36H0z" fill="hsl(${h},55%,14%)" opacity=".7"/></svg>`}
function seriesOf(id){return GH.series.find(s=>s.id===id)||GH.series[0]}
function openSermon(s,live){
  const ser=live?null:seriesOf(s.series);const h=live?200:ser.hue;let timer=null,p=0,playing=false;
  modal(`<div class="vplayer" aria-label="Demo video player">${thumb(h)}<span class="play" style="position:relative" id="vpBig">${ic('play')}</span>
  <div class="vctrl"><button type="button" id="vpBtn" aria-label="Play">${ic('play')}</button><div class="vbar" role="progressbar" aria-label="Playback progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="vpFill"></i></div><span id="vpTime">0:00 / ${live?'LIVE':s.dur}</span></div></div>
  <h2 style="margin-top:20px">${live?'Sunday Celebration (livestream)':esc(s.title)}</h2>
  ${live?'<p>Sundays at 10:30 AM PT. This demo player simulates how the livestream looks.</p>':`<div class="meta"><span>${ic('users')}${esc(s.speaker)}</span><span>${ic('book')}${esc(s.passage)}</span><span>${ic('cal')}${fd(s.date,{month:'short',day:'numeric',year:'numeric'})}</span><span class="tag">${esc(ser.name)}</span></div><p>${esc(s.desc)}</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" type="button" data-toast="Demo: sermon notes PDF would download here">${ic('download')} Notes</button><button class="btn btn-ghost btn-sm" type="button" data-toast="Demo: audio podcast would play here">${ic('music')} Audio only</button><button class="btn btn-ghost btn-sm" type="button" data-toast="Demo: share link copied">Share</button></div>`}
  <p class="help" style="margin-top:14px">Demo player — a real site embeds YouTube/Vimeo here.</p>`,{wide:true,onClose:()=>clearInterval(timer)});
  const total=live?3600:(()=>{const a=s.dur.split(':');return +a[0]*60+ +a[1]})();
  const upd=()=>{const sec=Math.floor(total*p/100);$('#vpFill').style.width=p+'%';$('#vpTime').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' / '+(live?'LIVE':s.dur);$('.vbar').setAttribute('aria-valuenow',Math.round(p))};
  const toggle=()=>{playing=!playing;$('#vpBtn').innerHTML=ic(playing?'x':'play');$('#vpBtn').setAttribute('aria-label',playing?'Pause':'Play');$('#vpBig').style.display=playing?'none':'';
    clearInterval(timer);if(playing)timer=setInterval(()=>{p=Math.min(100,p+.6);upd();if(p>=100)toggle()},200)};
  $('#vpBtn').onclick=toggle;$('#vpBig').onclick=toggle;
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-toast]');if(t)toast(t.dataset.toast)});

/* ---------- events data ---------- */
function allEvents(){
  const custom=store.get('customEvents',[]).map(e=>Object.assign({},e,{date:new Date(e.date)}));
  const rs=store.get('rsvp',[]);
  return GH.events.concat(custom).map(e=>{const n=rs.filter(r=>r.eventId===e.id).reduce((a,r)=>a+(+r.guests||1),0);return Object.assign({},e,{reg:e.reg+n})})
    .filter(e=>!(store.get('hiddenEvents',[])).includes(e.id)).sort((a,b)=>a.date-b.date);
}
const catName={worship:'Worship',family:'Family',service:'Serve',connect:'Connect',youth:'Youth'};
const catTag={worship:'coral',family:'gold',service:'green',connect:'',youth:'coral'};
function dateBadge(d){return `<div class="date-badge" aria-hidden="true"><small>${d.toLocaleDateString('en-US',{month:'short'})}</small><b>${d.getDate()}</b></div>`}
function rsvpModal(ev){
  const left=ev.cap-ev.reg;
  modal(`<span class="tag ${catTag[ev.cat]||''}">${catName[ev.cat]||'Event'}</span><h2 style="margin-top:8px">${esc(ev.title)}</h2>
  <div class="meta"><span>${ic('cal')}${fd(ev.date,{weekday:'long',month:'long',day:'numeric'})}</span><span>${ic('clock')}${esc(ev.time)}</span><span>${ic('pin')}${esc(ev.loc)}</span></div><p>${esc(ev.desc)}</p>
  <div class="progress" aria-hidden="true"><i style="width:${Math.min(100,ev.reg/ev.cap*100)}%"></i></div><p class="help">${left>0?left+' spots left':'This event is full — join the waitlist'}</p>
  <form id="rsvpForm" novalidate><div class="demo-note">${ic('info')}<span>Demo — your RSVP is saved only in this browser.</span></div>
  <div class="row"><div class="field"><label for="r_name">Name <span class="req">*</span></label><input id="r_name" name="name" required autocomplete="name"><div class="err">Please enter your name.</div></div>
  <div class="field"><label for="r_email">Email <span class="req">*</span></label><input id="r_email" name="email" type="email" required autocomplete="email"><div class="err">Enter a valid email.</div></div></div>
  <div class="field"><label for="r_guests">Number attending</label><input id="r_guests" name="guests" type="number" min="1" max="10" value="1"></div>
  <button class="btn btn-primary" type="submit">${left>0?'Reserve my spot':'Join waitlist'}</button></form>
  <div class="success" role="status"><div class="big">${ic('check')}</div><h3>You're on the list!</h3><p id="rsvpMsg"></p><button class="btn btn-ghost btn-sm" type="button" id="rsvpClose">Close</button></div>`);
  const f=$('#rsvpForm');f.addEventListener('submit',e=>{e.preventDefault();if(!validate(f))return;const d=collect(f);
    store.push('rsvp',{eventId:ev.id,eventTitle:ev.title,eventDate:ev.date,waitlist:left<=0,guests:+d.guests||1,name:d.name,email:d.email});
    $('#rsvpMsg').textContent=`Thanks, ${d.name.split(' ')[0]}! ${left>0?'We saved '+(d.guests||1)+' spot(s) for '+ev.title+'.':'We added you to the waitlist.'} (Demo: no email is sent.)`;
    f.hidden=true;const s=$('.success',$('#modal'));s.classList.add('show');$('h3',s).setAttribute('tabindex','-1');$('h3',s).focus();
    $('#rsvpClose').onclick=closeModal;if(page==='events')renderEvents();if(page==='index')renderHome()});
}

/* ---------- HOME ---------- */
function renderHome(){
  const box=$('#homeEvents');if(!box)return;
  const up=allEvents().filter(e=>e.date>=GH.TODAY).slice(0,3);
  box.innerHTML=up.map(e=>`<article class="card hover rv in"><div class="ev">${dateBadge(e.date)}<div><span class="tag ${catTag[e.cat]||''}">${catName[e.cat]||'Event'}</span><h3 style="margin-top:6px">${esc(e.title)}</h3><div class="meta"><span>${ic('clock')}${esc(e.time)}</span><span>${ic('pin')}${esc(e.loc)}</span></div></div></div><button class="btn btn-ghost btn-sm" data-rsvp="${e.id}" type="button">RSVP</button></article>`).join('');
}
if(page==='index'){
  renderHome();
  const s=GH.sermons[0];$('#latestTitle').textContent=s.title;$('#latestMeta').textContent=s.speaker+' · '+s.passage+' · '+fd(s.date,{month:'short',day:'numeric'});
  $('#homePlayer').addEventListener('click',()=>openSermon(s));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rsvp]');if(b){const ev=allEvents().find(x=>x.id===b.dataset.rsvp);if(ev)rsvpModal(ev)}});

/* ---------- ABOUT ---------- */
if(page==='about'){
  $('#staffGrid').innerHTML=GH.staff.map(p=>`<article class="card staff rv in"><div class="avatar" style="background:hsl(${p.hue},45%,36%)" aria-hidden="true">${p.name.replace('Pastor ','').split(' ').map(x=>x[0]).join('')}</div><h3>${esc(p.name)}</h3><p class="tag">${esc(p.role)}</p><p style="margin-top:12px">${esc(p.bio)}</p></article>`).join('');
}

/* ---------- SERMONS ---------- */
if(page==='sermons'){
  let ser='';
  const row=$('#seriesRow');
  row.innerHTML=`<button class="series-pill" aria-pressed="true" data-s=""><b>All messages</b><small>${GH.sermons.length} sermons</small></button>`+GH.series.map(s=>`<button class="series-pill" aria-pressed="false" data-s="${s.id}"><b>${esc(s.name)}</b><small>${GH.sermons.filter(x=>x.series===s.id).length} messages</small></button>`).join('');
  $('#spk').insertAdjacentHTML('beforeend',[...new Set(GH.sermons.map(s=>s.speaker))].map(n=>`<option>${esc(n)}</option>`).join(''));
  const draw=()=>{
    const q=$('#q').value.toLowerCase().trim(),sp=$('#spk').value,so=$('#sort').value;
    let list=GH.sermons.filter(s=>(!ser||s.series===ser)&&(!sp||s.speaker===sp)&&(!q||(s.title+' '+s.desc+' '+s.passage+' '+s.speaker+' '+s.tags.join(' ')+' '+seriesOf(s.series).name).toLowerCase().includes(q)));
    list.sort((a,b)=>so==='new'?b.date-a.date:a.date-b.date);
    $('#sermonGrid').innerHTML=list.map(s=>{const se=seriesOf(s.series);return `<article class="card sermon hover"><button class="thumb" type="button" data-play="${s.id}" aria-label="Play: ${esc(s.title)}">${thumb(se.hue)}<span class="play">${ic('play')}</span><span class="dur">${s.dur}</span></button><div class="body"><span class="tag">${esc(se.name)}</span><h3>${esc(s.title)}</h3><div class="meta"><span>${esc(s.speaker)}</span><span>${esc(s.passage)}</span><span>${fd(s.date,{month:'short',day:'numeric'})}</span></div></div></article>`}).join('');
    $('#count').textContent=list.length+' message'+(list.length===1?'':'s')+(ser?' in '+seriesOf(ser).name:'');
    $('#empty').hidden=list.length>0;
  };
  row.addEventListener('click',e=>{const b=e.target.closest('.series-pill');if(!b)return;ser=b.dataset.s;$$('.series-pill',row).forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
  ['q','spk','sort'].forEach(id=>$('#'+id).addEventListener('input',draw));
  $('#clear').addEventListener('click',()=>{$('#q').value='';$('#spk').value='';ser='';$$('.series-pill',row).forEach((x,i)=>x.setAttribute('aria-pressed',i===0));draw()});
  $('#sermonGrid').addEventListener('click',e=>{const b=e.target.closest('[data-play]');if(b)openSermon(GH.sermons.find(s=>s.id==b.dataset.play))});
  $('#livePlayer').addEventListener('click',()=>openSermon(null,true));
  draw();
}

/* ---------- EVENTS ---------- */
let evCat='all',evView='list',calMonth=new Date(GH.TODAY.getFullYear(),GH.TODAY.getMonth(),1);
function renderEvents(){
  const evs=allEvents();
  const list=evs.filter(e=>e.date>=GH.TODAY&&(evCat==='all'||e.cat===evCat));
  $('#evList').innerHTML=list.length?list.map(e=>{const left=e.cap-e.reg,pct=Math.min(100,e.reg/e.cap*100);return `<article class="card hover" id="ev-${e.id}"><div class="ev">${dateBadge(e.date)}<div style="flex:1"><span class="tag ${catTag[e.cat]||''}">${catName[e.cat]||'Event'}</span><h3 style="margin-top:6px">${esc(e.title)}</h3><div class="meta"><span>${ic('clock')}${esc(e.time)}</span><span>${ic('pin')}${esc(e.loc)}</span></div><p>${esc(e.desc)}</p><div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="help" style="margin:6px 0 12px">${left>0?`${e.reg} of ${e.cap} registered · ${left} spots left`:'Full · waitlist open'}</p><button class="btn ${left>0?'btn-primary':'btn-dark'} btn-sm" type="button" data-rsvp="${e.id}">${ic('ticket')} ${left>0?'RSVP / Register':'Join waitlist'}</button></div></div></article>`}).join(''):'<p class="lead">No upcoming events in this category.</p>';
  // calendar
  const y=calMonth.getFullYear(),m=calMonth.getMonth(),first=new Date(y,m,1),days=new Date(y,m+1,0).getDate();
  let cells='';['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d=>cells+=`<div class="cal-dow" aria-hidden="true">${d}</div>`);
  for(let i=0;i<first.getDay();i++)cells+='<div class="cal-day off"></div>';
  for(let d=1;d<=days;d++){
    const dt=new Date(y,m,d);const todays=evs.filter(e=>isoDay(e.date)===isoDay(dt)&&(evCat==='all'||e.cat===evCat));
    const sun=dt.getDay()===0?`<button class="cal-ev c-worship" type="button" data-svc="1" aria-label="Sunday services 8:30, 10:30 and 12:30">Services</button>`:'';
    cells+=`<div class="cal-day ${isoDay(dt)===isoDay(GH.TODAY)?'today':''}"><span class="n">${d}</span>${sun}${todays.map(e=>`<button class="cal-ev c-${e.cat}" type="button" data-rsvp="${e.id}" title="${esc(e.title)}">${esc(e.title)}</button>`).join('')}</div>`;
  }
  $('#evCal').innerHTML=`<div class="cal"><div class="cal-head"><button class="btn btn-ghost btn-sm" type="button" id="mPrev" aria-label="Previous month">←</button><h3 aria-live="polite">${calMonth.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h3><button class="btn btn-ghost btn-sm" type="button" id="mNext" aria-label="Next month">→</button></div><div class="cal-grid">${cells}</div></div>`;
  $('#mPrev').onclick=()=>{calMonth=new Date(y,m-1,1);renderEvents()};$('#mNext').onclick=()=>{calMonth=new Date(y,m+1,1);renderEvents()};
  $$('[data-svc]').forEach(b=>b.onclick=()=>toast('Sunday services: 8:30 AM Chapel · 10:30 AM Main · 12:30 PM Español'));
}
if(page==='events'){
  const cats=[['all','All'],['worship','Worship'],['family','Family'],['service','Serve'],['connect','Connect'],['youth','Youth']];
  $('#catSeg').innerHTML=cats.map(c=>`<button type="button" data-c="${c[0]}" aria-pressed="${c[0]==='all'}">${c[1]}</button>`).join('');
  $('#catSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;evCat=b.dataset.c;$$('#catSeg button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderEvents()});
  const setView=v=>{evView=v;$('#evList').hidden=v!=='list';$('#evCal').hidden=v!=='cal';$('#vList').setAttribute('aria-pressed',v==='list');$('#vCal').setAttribute('aria-pressed',v==='cal')};
  $('#vList').onclick=()=>setView('list');$('#vCal').onclick=()=>setView('cal');
  renderEvents();
  const q=new URLSearchParams(location.search).get('rsvp');if(q){const ev=allEvents().find(e=>e.id===q);ev&&rsvpModal(ev)}
  hooks.eventreq=d=>{d.title=d.title||'Event request'};
}

/* ---------- GIVE ---------- */
if(page==='give'){
  const st={freq:'One-time',amt:50,fund:GH.funds[0],fees:false,method:'Card'};
  $('#fund').innerHTML=GH.funds.map(f=>`<option>${esc(f)}</option>`).join('');
  const nextSun=GH.nextDow(0,1);$('#start').value=isoDay(nextSun);
  const total=()=>st.amt*(st.fees?1.03:1);
  const sum=()=>{$('#sA').textContent=money(st.amt);$('#sF').textContent=st.freq;$('#sFund').textContent=st.fund;$('#sFee').textContent=st.fees?'+'+money((st.amt*.03).toFixed(2)):'—';$('#sT').textContent=money(total().toFixed(2));$('#payBtn').textContent='Give '+money(total().toFixed(2))+(st.freq!=='One-time'?' '+st.freq.toLowerCase():'')};
  const pick=(box,cb)=>box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',box).forEach(x=>x.setAttribute('aria-pressed',x===b));cb(b)});
  pick($('#freq'),b=>{st.freq=b.dataset.v;$('#startWrap').hidden=st.freq==='One-time';sum()});
  pick($('#amts'),b=>{st.amt=+b.dataset.a;$('#custom').value='';$('#amtErr').style.display='none';sum()});
  $('#custom').addEventListener('input',e=>{const v=parseFloat(e.target.value);if(v>0){st.amt=v;$$('#amts button').forEach(x=>x.setAttribute('aria-pressed','false'));$('#amtErr').style.display='none'}sum()});
  $('#fund').onchange=e=>{st.fund=e.target.value;sum()};$('#fees').onchange=e=>{st.fees=e.target.checked;sum()};
  pick($('#method'),b=>{st.method=b.dataset.v;$('#cardFields').hidden=st.method!=='Card';$('#altPay').hidden=st.method==='Card'});
  $('#cc').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim()});
  $('#exp').addEventListener('input',e=>{let v=e.target.value.replace(/\D/g,'').slice(0,4);if(v.length>2)v=v.slice(0,2)+'/'+v.slice(2);e.target.value=v});
  const card=$('.card.rv');
  const go=stepper(card,n=>{if(n===1&&!(st.amt>=1)){$('#amtErr').style.display='block';return false}});
  sum();
  $('#giveForm').addEventListener('submit',e=>{
    e.preventDefault();
    if(st.method==='Card'){const cc=$('#cc');const f=fieldOf(cc);const ok=cc.value.replace(/\s/g,'').length>=15;f.classList.toggle('invalid',!ok);if(!ok){cc.focus();return}}
    const btn=$('#payBtn');btn.disabled=true;btn.textContent='Processing (demo)…';
    setTimeout(()=>{
      const anon=$('#g_anon').checked;const t=+total().toFixed(2);const ref='GH-'+code(6);
      store.push('gifts',{donor:anon?'Anonymous':$('#g_name').value,email:$('#g_email').value,amount:st.amt,total:t,fund:st.fund,freq:st.freq,method:st.method,memo:$('#g_memo').value,ref});
      $('#receipt').innerHTML=`<b>${money(t.toFixed(2))}</b> ${st.freq!=='One-time'?st.freq.toLowerCase()+' ':''}to <b>${esc(st.fund)}</b>.<br>Receipt <b>${ref}</b> (demo — no email sent).`;
      $$('.panel[data-p]',card).forEach(p=>p.hidden=p.dataset.p!=='4');$('#giveDone').classList.add('show');$$('.steps li',card).forEach(li=>li.classList.add('on'));
      $('h3',$('#giveDone')).setAttribute('tabindex','-1');$('h3',$('#giveDone')).focus();btn.disabled=false;sum();
    },900);
  });
  $('#giveAgain').onclick=()=>{$('#giveDone').classList.remove('show');$('#giveForm').reset();$('#custom').value='';st.amt=50;st.fees=false;$$('#amts button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.a==='50'));go(1);sum()};
}

/* ---------- VISIT + MEMBERSHIP ---------- */
if(page==='visit'){
  const tabs=[['tab-visit','pan-visit'],['tab-member','pan-member']];
  const sw=id=>tabs.forEach(([t,p])=>{$('#'+t).setAttribute('aria-selected',t===id);$('#'+p).hidden=t!==id});
  tabs.forEach(([t])=>$('#'+t).addEventListener('click',()=>sw(t)));
  if(location.hash==='#member')sw('tab-member');
  const sundays=[];for(let i=0;i<6;i++){const d=GH.nextDow(0,i===0?0:0);d.setDate(d.getDate()+7*i);sundays.push(d)}
  $('#v_date').innerHTML=sundays.map(d=>`<option value="${isoDay(d)}">${fd(d,{weekday:'long',month:'long',day:'numeric'})}</option>`).join('');
  hooks.visit=d=>{const first=d.name.split(' ')[0];const c='HB-'+code(4);$('#vTitle').textContent=`See you Sunday, ${first}!`;$('#vMsg').innerHTML=`We saved your seat for <b>${fd(d.date+'T12:00',{weekday:'long',month:'long',day:'numeric'})}</b> at <b>${esc(d.service)}</b> for ${esc(d.party)}. Show code <b>${c}</b> at the Welcome Desk for a free coffee.`;return {code:c}};
  const cl=GH.nextDow(0,2,12,15);$('#classes').innerHTML=[0,1,2].map(i=>{const d=new Date(cl.getTime()+i*14*GH.DAY);return `<label class="check card" style="padding:12px 14px;margin-bottom:8px"><input type="radio" name="class" value="${isoDay(d)}" ${i===0?'checked':''}><span><b>Next Steps starting ${fd(d,{weekday:'long',month:'long',day:'numeric'})}</b><br><span class="help">12:15 PM · Garden Room · lunch & childcare included</span></span></label>`}).join('');
  const go=stepper($('#pan-member .card'));
  hooks.member=(d,f)=>{if(!d.agree){toast('Please confirm you want to join the church family.');return false}$('#mMsg').textContent=`Welcome, ${d.name.split(' ')[0]}! You're signed up for Next Steps. A pastor will email you the details. (Demo: nothing sent.)`;return {status:'Membership class'}};
}

/* ---------- APPOINTMENTS ---------- */
if(page==='appointments'){
  const pastors=GH.staff.filter(s=>s.name.startsWith('Pastor'));
  $('#a_pastor').innerHTML='<option>Any available pastor</option>'+pastors.map(p=>`<option>${esc(p.name)}</option>`).join('');
  const SLOTS=['9:00 AM','10:00 AM','11:00 AM','1:00 PM','2:00 PM','3:00 PM','4:00 PM'];
  let mode='In person',sel=null;
  let ws=new Date(GH.TODAY);ws.setDate(ws.getDate()-((ws.getDay()+6)%7)); // Monday
  const wk0=new Date(ws);
  const booked=()=>store.get('appt',[]).map(a=>a.pastor+'|'+a.date+'|'+a.time);
  const draw=()=>{
    const p=$('#a_pastor').value,b=booked();
    const end=new Date(ws);end.setDate(end.getDate()+6);
    $('#wLabel').textContent=fd(ws,{month:'short',day:'numeric'})+' – '+fd(end,{month:'short',day:'numeric'});
    $('#wPrev').disabled=ws<=wk0;
    let h='';
    for(let i=0;i<7;i++){const d=new Date(ws);d.setDate(d.getDate()+i);const iso=isoDay(d),dow=d.getDay();
      const closed=dow===0||dow===1||dow===6||d<GH.TODAY||(isoDay(d)===isoDay(GH.TODAY));
      h+=`<div class="day-col ${closed?'closed':''}"><h4>${d.toLocaleDateString('en-US',{weekday:'short'})}</h4><div class="dn">${d.getDate()}</div>`;
      if(closed)h+=`<small>${d<=GH.TODAY?'—':'Closed'}</small>`;
      else SLOTS.forEach(t=>{const taken=hash(p+iso+t)%100<32||b.includes(p+'|'+iso+'|'+t);const on=sel&&sel.date===iso&&sel.time===t;h+=`<button class="slot" type="button" data-d="${iso}" data-t="${t}" aria-pressed="${!!on}" ${taken?'disabled aria-label="'+t+' booked"':''}>${t}</button>`});
      h+='</div>';}
    $('#week').innerHTML=h;
  };
  $('#wPrev').onclick=()=>{ws.setDate(ws.getDate()-7);draw()};$('#wNext').onclick=()=>{ws.setDate(ws.getDate()+7);draw()};
  $('#a_pastor').onchange=()=>{sel=null;side();draw()};
  $('#a_mode').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mode=b.dataset.v;$$('#a_mode button').forEach(x=>x.setAttribute('aria-pressed',x===b));side()});
  $('#week').addEventListener('click',e=>{const b=e.target.closest('.slot');if(!b||b.disabled)return;sel={date:b.dataset.d,time:b.dataset.t};draw();side();if(window.innerWidth<900)$('#apptSide').scrollIntoView({behavior:'smooth'})});
  const side=()=>{const f=$('#apptForm');f.hidden=!sel;$('#apptSel').innerHTML=sel?`<b>${fd(sel.date+'T12:00',{weekday:'long',month:'long',day:'numeric'})} · ${sel.time}</b><br>${esc($('#a_pastor').value)} · ${mode}<br>${$('#a_type').selectedOptions[0].textContent}`:'Select a time from the calendar to continue.'};
  $('#a_type').onchange=side;
  hooks.appt=d=>{if(!sel)return false;const r={pastor:$('#a_pastor').value,date:sel.date,time:sel.time,mode,topic:$('#a_type').selectedOptions[0].textContent};$('#apptMsg').innerHTML=`<b>${fd(sel.date+'T12:00',{weekday:'long',month:'long',day:'numeric'})} at ${sel.time}</b> with ${esc(r.pastor)} (${mode}). We saved it as a request — demo only, no email sent.`;sel=null;setTimeout(()=>{draw()},0);return r};
  $('#apptForm').addEventListener('reset',()=>setTimeout(side,0));
  draw();side();
}

/* ---------- GROUPS ---------- */
if(page==='groups'){
  let type='';
  const typeName={bible:'Bible study',community:'Community',support:'Care & support'};
  const joined=()=>store.get('groups',[]);
  const draw=()=>{
    const q=$('#gq').value.toLowerCase(),day=$('#gDay').value,mode=$('#gMode').value,stage=$('#gStage').value,j=joined();
    const list=GH.groups.filter(g=>(!type||g.type===type)&&(!day||g.day===day)&&(!mode||g.mode===mode)&&(!stage||g.stage===stage||g.stage==='all')&&(!q||(g.name+g.desc+g.leader+g.where).toLowerCase().includes(q)));
    $('#groupGrid').innerHTML=list.map(g=>{const n=g.joined+j.filter(x=>x.groupId===g.id).length,left=g.size-n;return `<article class="card hover"><span class="tag ${g.type==='bible'?'':g.type==='support'?'gold':'coral'}">${typeName[g.type]}</span><h3 style="margin-top:8px">${esc(g.name)}</h3><div class="meta"><span>${ic('cal')}${g.day}s · ${g.time}</span><span>${ic('pin')}${esc(g.where)}</span><span>${ic('users')}${esc(g.leader)}</span></div><p>${esc(g.desc)}</p><div class="progress" aria-hidden="true"><i style="width:${Math.min(100,n/g.size*100)}%"></i></div><p class="help" style="margin:6px 0 12px">${left>0?left+' spots open':'Full · waitlist'}</p><button class="btn btn-primary btn-sm" data-g="${g.id}" type="button">${left>0?'Sign up':'Join waitlist'}</button></article>`}).join('');
    $('#gEmpty').hidden=list.length>0;$('#gCount').textContent=list.length+' group'+(list.length===1?'':'s');
  };
  ['gq','gDay','gMode','gStage'].forEach(id=>$('#'+id).addEventListener('input',draw));
  $('#gType').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;type=b.dataset.v;$$('#gType button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
  $('#groupGrid').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=GH.groups.find(x=>x.id===b.dataset.g);
    modal(`<h2>${esc(g.name)}</h2><div class="meta"><span>${ic('cal')}${g.day}s · ${g.time}</span><span>${ic('pin')}${esc(g.where)}</span><span>${ic('users')}${esc(g.leader)}</span></div>
    <form id="gForm" novalidate><div class="demo-note">${ic('info')}<span>Demo — saved only in your browser.</span></div>
    <div class="row"><div class="field"><label for="gs_name">Name <span class="req">*</span></label><input id="gs_name" name="name" required autocomplete="name"><div class="err">Please enter your name.</div></div><div class="field"><label for="gs_email">Email <span class="req">*</span></label><input id="gs_email" name="email" type="email" required autocomplete="email"><div class="err">Enter a valid email.</div></div></div>
    <div class="field"><label for="gs_n">People joining</label><input id="gs_n" name="n" type="number" min="1" max="6" value="1"></div>
    <label class="check"><input type="checkbox" name="kids"> I need childcare</label>
    <button class="btn btn-primary" type="submit">Sign up</button></form>
    <div class="success" role="status"><div class="big">${ic('check')}</div><h3>You're in!</h3><p id="gMsg"></p><button class="btn btn-ghost btn-sm" id="gClose" type="button">Close</button></div>`);
    const f=$('#gForm');f.addEventListener('submit',ev=>{ev.preventDefault();if(!validate(f))return;const d=collect(f);store.push('groups',{groupId:g.id,group:g.name,name:d.name,email:d.email,n:+d.n||1,childcare:!!d.kids});
      $('#gMsg').textContent=`Thanks, ${d.name.split(' ')[0]}! ${g.leader} will email you before the next meeting. (Demo: nothing sent.)`;f.hidden=true;const s=$('.success',$('#modal'));s.classList.add('show');$('h3',s).setAttribute('tabindex','-1');$('h3',s).focus();$('#gClose').onclick=closeModal;draw()});
  });
  draw();
}

/* ---------- KIDS ---------- */
if(page==='kids'){
  const rows=$('#kidRows');let n=0;
  const room=a=>({'Nursery (0–2)':'Nursery','Little Harbor (3–5)':'Little Harbor · Room 2','Explorers (K–5th)':'Explorers · Room 4','Tide Youth (6th–12th)':'Tide Youth · Upper Room'}[a]||'');
  const add=()=>{n++;const i=n;rows.insertAdjacentHTML('beforeend',`<div class="card" style="padding:16px;margin-bottom:12px;background:var(--sand)" data-kid="${i}"><div class="row"><div class="field"><label for="kn${i}">Child's first name &amp; last initial <span class="req">*</span></label><input id="kn${i}" class="kn" required placeholder="e.g. Emma R."><div class="err">Please enter a name.</div></div><div class="field"><label for="kg${i}">Program</label><select id="kg${i}" class="kg"><option>Nursery (0–2)</option><option>Little Harbor (3–5)</option><option selected>Explorers (K–5th)</option><option>Tide Youth (6th–12th)</option></select></div></div><div class="field" style="margin:0"><label for="ka${i}">Allergies / special needs</label><input id="ka${i}" class="ka" placeholder="None"></div>${i>1?`<button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" data-rm="${i}">Remove</button>`:''}</div>`)};
  add();$('#addKid').onclick=()=>{if($$('[data-kid]').length>=6)return toast('Demo supports up to 6 children');add()};
  rows.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b)b.closest('[data-kid]').remove()});
  hooks.children=(d,f)=>{
    const cons=$('[name=consent]',f);$('#consentErr').style.display=cons.checked?'none':'block';if(!cons.checked){cons.focus();return false}
    const kids=$$('[data-kid]',f).map(k=>({name:$('.kn',k).value.trim(),program:$('.kg',k).value,notes:$('.ka',k).value.trim()}));
    const bad=kids.findIndex(k=>!k.name);if(bad>-1){$$('[data-kid]',f)[bad].querySelector('.field').classList.add('invalid');$$('.kn',f)[bad].focus();return false}
    const c=code(4);$('#famCode').textContent=c;
    $('#labels').innerHTML=kids.map((k,i)=>`<div style="border:2px dashed var(--navy);border-radius:14px;padding:14px;background:#fff;text-align:left"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font:600 1.4rem var(--serif)">${esc(k.name.toUpperCase())}</b>${k.notes&&!/^none$/i.test(k.notes)?`<span class="tag coral">${esc(k.notes)}</span>`:''}</div><div style="color:var(--muted)">${room(k.program)} · Sunday</div><div style="font:700 1.5rem var(--sans);letter-spacing:.2em">${c}-${i+1}</div></div>`).join('');
    return {code:c,kids,count:kids.length};
  };
}

/* ---------- PRAYER ---------- */
if(page==='prayer'){
  const seed=[
   {id:'s1',t:'Please pray for my mom as she starts treatment next week. We trust God is near.',c:'Health & healing',n:14},
   {id:'s2',t:'Thankful! I found a job after six months of searching. Praise God.',c:'Praise & thanks',n:31},
   {id:'s3',t:'Praying for wisdom as our family decides about a move across the state.',c:'Family',n:9},
   {id:'s4',t:'For peace in a hard season of grief — it\'s the first holiday without Dad.',c:'Grief & loss',n:22},
   {id:'s5',t:'Our youth group retreat — safety, joy and open hearts.',c:'Faith & guidance',n:7}];
  const prayed=()=>store.get('prayed',{});
  const draw=()=>{
    const mine=store.get('prayer',[]).filter(p=>p.privacy==='wall').map(p=>({id:p.id,t:p.request,c:p.category,n:0,mine:true}));
    const pr=prayed();
    $('#wall').innerHTML=mine.concat(seed).map(p=>{const on=pr[p.id];return `<article class="card" style="padding:18px"><span class="tag">${esc(p.c)}</span>${p.mine?' <span class="tag green">Yours</span>':''}<p style="margin:10px 0 12px">“${esc(p.t)}”</p><button class="btn ${on?'btn-dark':'btn-ghost'} btn-sm" type="button" data-pray="${p.id}" aria-pressed="${!!on}">${ic('pray')} ${on?'You prayed':'I prayed'} · ${p.n+(on?1:0)}</button></article>`}).join('');
  };
  $('#wall').addEventListener('click',e=>{const b=e.target.closest('[data-pray]');if(!b)return;const pr=prayed();pr[b.dataset.pray]=!pr[b.dataset.pray];store.set('prayed',pr);draw();if(pr[b.dataset.pray])toast('Thank you for praying 🙏')});
  hooks.prayer=d=>{setTimeout(draw,0)};
  draw();
}

/* ---------- VOLUNTEER ---------- */
if(page==='volunteer'){
  const picked=new Set();
  $('#teamGrid').innerHTML=GH.volunteer.map(t=>`<article class="card hover"><div class="ico warm">${ic(t.icon)}</div><h3>${esc(t.name)}</h3><p class="tag">${esc(t.time)}</p><p style="margin:10px 0 14px">${esc(t.desc)}</p><button class="btn btn-ghost btn-sm" type="button" data-team="${t.id}" aria-pressed="false">${ic('plus')} Select team</button></article>`).join('');
  $('#teamGrid').addEventListener('click',e=>{const b=e.target.closest('[data-team]');if(!b)return;const id=b.dataset.team;const on=!picked.has(id);on?picked.add(id):picked.delete(id);b.setAttribute('aria-pressed',on);b.className='btn btn-sm '+(on?'btn-dark':'btn-ghost');b.innerHTML=on?ic('check')+' Selected':ic('plus')+' Select team';
    $('#vsel').textContent=picked.size?'Selected: '+[...picked].map(i=>GH.volunteer.find(t=>t.id===i).name).join(', '):'Pick one or more teams above.'});
  hooks.volunteer=d=>{if(!picked.size){toast('Please select at least one team above.');$('#teamGrid').scrollIntoView({behavior:'smooth'});return false}
    const teams=[...picked].map(i=>GH.volunteer.find(t=>t.id===i).name);$('#volMsg').textContent=`Thanks, ${d.name.split(' ')[0]}! A team lead from ${teams.join(' and ')} will reach out. (Demo: nothing sent.)`;return {teams}};
}

/* ---------- ADMIN ---------- */
if(page==='admin'){
  const tabs=$$('#adminTabs [data-t]');
  const show=t=>{tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));['overview','events','giving','members','requests'].forEach(x=>$('#t-'+x).hidden=x!==t);if(location.hash!=='#'+t)history.replaceState(null,'','#'+t)};
  tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.t)));
  const gifts=()=>store.get('gifts',[]);
  const members=()=>{
    const out=GH.members.slice();
    store.get('visit',[]).forEach(v=>out.unshift({n:v.name,e:v.email,since:isoDay(v.at),status:'New visitor',grp:'—'}));
    store.get('member',[]).forEach(v=>out.unshift({n:v.name,e:v.email,since:isoDay(v.at),status:'Membership class',grp:'—'}));
    return out;
  };
  const reqs=()=>{
    const r=[];const add=(type,from,detail,at)=>r.push({type,from,detail,at});
    store.get('prayer',[]).forEach(p=>add('Prayer',p.name||'Anonymous',`${p.category} — ${p.request.slice(0,110)} (${p.privacy})`,p.at));
    store.get('appt',[]).forEach(p=>add('Appointment',p.name,`${p.pastor} · ${fd(p.date+'T12:00')} ${p.time} · ${p.mode} · ${p.topic}`,p.at));
    store.get('eventreq',[]).forEach(p=>add('Event plan',p.name,`${p.title} on ${p.date} · ${p.guests} guests · ${p.room}`,p.at));
    store.get('volunteer',[]).forEach(p=>add('Volunteer',p.name,(p.teams||[]).join(', '),p.at));
    store.get('contact',[]).forEach(p=>add('Contact',p.name,`${p.topic}: ${p.message.slice(0,90)}`,p.at));
    store.get('children',[]).forEach(p=>add('Child check-in',p.guardian,`${p.count} child(ren) · code ${p.code}`,p.at));
    store.get('rsvp',[]).forEach(p=>add('RSVP',p.name,`${p.eventTitle} · ${p.guests} guest(s)${p.waitlist?' · waitlist':''}`,p.at));
    store.get('groups',[]).forEach(p=>add('Group signup',p.name,p.group,p.at));
    return r.sort((a,b)=>new Date(b.at)-new Date(a.at));
  };
  const render=()=>{
    const g=gifts(),m=members(),r=reqs(),evs=allEvents().filter(e=>e.date>=GH.TODAY);
    const mo=GH.giving[GH.giving.length-1].v+g.reduce((a,x)=>a+x.amount,0);
    $('#kpis').innerHTML=[['Giving this month',money(mo),'▲ 8% vs last Dec'],['People',m.length+'','▲ '+(2+store.get('visit',[]).length+store.get('member',[]).length)+' new'],['Upcoming events',evs.length+'','next: '+(evs[0]?evs[0].title.slice(0,18)+'…':'—')],['Open requests',r.length+'','your demo submissions']].map(k=>`<div class="kpi"><small>${k[0]}</small><b>${k[1]}</b><i>${k[2]}</i></div>`).join('');
    const bars=GH.giving.slice(0,-1).concat([{m:GH.giving[5].m,v:mo}]);const mx=Math.max(...bars.map(b=>b.v));
    $('#bars').innerHTML=bars.map(b=>`<div style="height:${Math.round(b.v/mx*100)}%"><span>${(b.v/1000).toFixed(1)}k</span><em>${b.m}</em></div>`).join('');
    $('#attn').innerHTML=[`${ic('check')}<span>${evs.filter(e=>e.reg/e.cap>.9).length} event(s) near capacity</span>`,`${ic('check')}<span>${m.filter(x=>x.status==='New visitor').length} new visitors to follow up with</span>`,`${ic('check')}<span>${r.length} incoming request(s) from the demo pages</span>`,`${ic('check')}<span>${GH.volunteer.length} volunteer teams recruiting</span>`].map(x=>`<li>${x}</li>`).join('');
    // events
    const custom=store.get('customEvents',[]).map(e=>e.id);
    $('#evRows').innerHTML=allEvents().map(e=>`<tr><td><b>${esc(e.title)}</b><br><span class="help">${esc(e.loc)}</span></td><td>${fd(e.date,{month:'short',day:'numeric',year:'numeric'})}<br><span class="help">${esc(e.time)}</span></td><td>${e.reg} / ${e.cap}<div class="progress" style="margin-top:6px"><i style="width:${Math.min(100,e.reg/e.cap*100)}%"></i></div></td><td><span class="tag ${e.date<GH.TODAY?'':e.reg>=e.cap?'gold':'green'}">${e.date<GH.TODAY?'Past':e.reg>=e.cap?'Full':'Open'}</span>${custom.includes(e.id)?' <span class="tag coral">New</span>':''}</td><td><button class="btn btn-ghost btn-sm" type="button" data-del="${e.id}" aria-label="Remove ${esc(e.title)}">Remove</button></td></tr>`).join('');
    // giving
    const tot={};GH.fundTotals.forEach(f=>tot[f[0]]=f[1]);g.forEach(x=>tot[x.fund]=(tot[x.fund]||0)+x.amount);const mxf=Math.max(...Object.values(tot));
    $('#funds').innerHTML=Object.entries(tot).map(([k,v])=>`<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between"><span>${esc(k)}</span><b>${money(v)}</b></div><div class="progress"><i style="width:${v/mxf*100}%"></i></div></div>`).join('');
    $('#giftRows').innerHTML=g.length?g.slice(0,12).map(x=>`<tr><td>${esc(x.donor)}</td><td>${esc(x.fund)}</td><td>${money(x.total)}</td><td>${esc(x.freq)}</td></tr>`).join(''):'<tr><td colspan="4" class="help">No demo gifts yet — make one on the <a href="give.html">Give page</a>.</td></tr>';
    drawMembers();
    $('#reqRows').innerHTML=r.map(x=>`<tr><td><span class="tag">${x.type}</span></td><td>${esc(x.from)}</td><td>${esc(x.detail)}</td><td>${fd(x.at,{month:'short',day:'numeric'})} ${new Date(x.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</td></tr>`).join('');
    $('#reqEmpty').hidden=r.length>0;
  };
  const drawMembers=()=>{const q=$('#mq').value.toLowerCase(),s=$('#ms').value;$('#memRows').innerHTML=members().filter(x=>(!s||x.status===s)&&(!q||(x.n+x.e).toLowerCase().includes(q))).map(x=>`<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.e)}</td><td>${fd(x.since,{month:'short',day:'numeric',year:'numeric'})}</td><td><span class="tag ${x.status==='Member'?'green':x.status==='New visitor'?'coral':'gold'}">${esc(x.status)}</span></td><td>${esc(x.grp)}</td></tr>`).join('')};
  $('#mq').addEventListener('input',drawMembers);$('#ms').addEventListener('input',drawMembers);
  $('#evForm').addEventListener('submit',e=>{e.preventDefault();if(!validate($('#evForm')))return;
    const c=store.get('customEvents',[]);c.push({id:'c'+Date.now().toString(36),title:$('#e_t').value.trim(),cat:$('#e_c').value,date:$('#e_d').value+'T'+'12:00',time:$('#e_time').value,loc:$('#e_l').value,cap:+$('#e_cap').value||100,reg:0,desc:'Added from the demo admin dashboard.'});store.set('customEvents',c);e.target.reset();toast('Event published — see it on the Events page');render()});
  $('#evRows').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;const id=b.dataset.del;const c=store.get('customEvents',[]);if(c.some(x=>x.id===id))store.set('customEvents',c.filter(x=>x.id!==id));else store.set('hiddenEvents',store.get('hiddenEvents',[]).concat(id));toast('Removed (demo)');render()});
  $('#csv').onclick=()=>{const rows=[['Donor','Fund','Amount','Frequency','Reference']].concat(gifts().map(x=>[x.donor,x.fund,x.total,x.freq,x.ref]));const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='giving-report-demo.csv';a.click();toast('Exported giving-report-demo.csv (demo data)')};
  $('#reset').onclick=()=>{if(!confirm('Clear all demo data saved in this browser?'))return;Object.keys(localStorage).filter(k=>k.startsWith('gh_')&&k!=='gh_lang').forEach(k=>localStorage.removeItem(k));render();toast('Demo data cleared')};
  render();const h=location.hash.slice(1);if(['overview','events','giving','members','requests'].includes(h))show(h);
}
})();
