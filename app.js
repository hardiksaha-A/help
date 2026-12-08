const EXAMS=[
 {key:'jee',name:'JEE',sub:'Main & Advanced',c:'#2F6FED',tags:['jee']},
 {key:'neet',name:'NEET',sub:'Medical entrance',c:'#16A34A',tags:['neet','aiims']},
 {key:'upsc',name:'UPSC',sub:'Civil Services (CSE)',c:'#B45309',tags:['upsc','cse','ias']},
 {key:'ssc',name:'SSC',sub:'CGL, CHSL, MTS',c:'#DC2626',tags:['ssc','cgl','chsl','mts']},
 {key:'banking',name:'Banking',sub:'IBPS, SBI',c:'#0891B2',tags:['bank','ibps','sbi','rbi']},
 {key:'railways',name:'Railways',sub:'RRB NTPC, Group D',c:'#7C3AED',tags:['rail','rrb','ntpc','groupd']},
 {key:'defence',name:'Defence',sub:'NDA, CDS',c:'#4D7C0F',tags:['defence','defense','nda','cds','afcat']},
 {key:'teaching',name:'Teaching',sub:'CTET, State TETs',c:'#DB2777',tags:['teach','ctet','tet','kvs','dsssb']},
 {key:'statepsc',name:'State PSC',sub:'BPSC, UPPSC, MPSC & more',c:'#EA580C',tags:['statepsc','psc','bpsc','uppsc','mppsc','mpsc','rpsc','hpsc','tnpsc','kpsc','appsc','tspsc','wbpsc','ukpsc','jpsc']},
 {key:'other',name:'Other Govt Exams',sub:'General Studies & more',c:'#475569',tags:['other','gs','generalstudies','govt']}
];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let DATA={channel:'',videos:[]};

/* Security: never trust videos.json blindly. Keep only values in the expected shape. */
function sanitize(d){
  const ch=String(d&&d.channel||'');
  if(!/^[A-Za-z0-9_]{4,32}$/.test(ch))return{channel:'',videos:[]};
  const vids=(Array.isArray(d.videos)?d.videos:[]).filter(v=>v&&Number.isInteger(v.id)&&v.id>0).map(v=>({
    id:v.id,
    title:String(v.title||('Video '+v.id)).slice(0,140),
    tags:(Array.isArray(v.tags)?v.tags:[]).map(String).filter(t=>/^[\p{L}\p{M}\p{N}_]{1,40}$/u.test(t)),
    duration:/^[0-9:]{1,8}$/.test(v.duration||'')?v.duration:'',
    thumb:/^https:\/\//.test(v.thumb||'')?v.thumb:''
  }));
  return{channel:ch,videos:vids};
}
/* Hide broken thumbnails (replaces an inline onerror, which the CSP blocks) */
document.addEventListener('error',e=>{if(e.target&&e.target.tagName==='IMG')e.target.remove()},true);
/* Do not allow this site to be shown inside another site's frame */
try{if(window.top!==window.self)window.top.location=window.self.location}catch(_){document.documentElement.innerHTML=''}

const hit=(tag,list)=>{tag=tag.toLowerCase();return list.some(x=>tag===x||tag.startsWith(x))};
const examOf=v=>EXAMS.find(e=>v.tags.some(t=>hit(t,e.tags)))||EXAMS[EXAMS.length-1];
const subjects=v=>v.tags.filter(t=>!EXAMS.some(e=>hit(t,e.tags)));
const byExam=k=>DATA.videos.filter(v=>examOf(v).key===k);

function card(v){
  const subs=subjects(v).slice(0,3).map(s=>`<span class="chip">${esc(s)}</span>`).join('');
  return `<a class="vid" href="#/watch/${v.id}">
    <div class="th">${v.thumb?`<img loading="lazy" referrerpolicy="no-referrer" src="${esc(v.thumb)}" alt="">`:''}${v.duration?`<span class="dur">${esc(v.duration)}</span>`:''}</div>
    <div class="meta"><h3>${esc(v.title)}</h3><div class="chips"><span class="chip">${esc(examOf(v).name)}</span>${subs}</div></div></a>`;
}
const list=vs=>vs.length?`<div class="list">${vs.map(card).join('')}</div>`:`<p class="empty">No videos here yet. Check back soon.</p>`;

function viewHome(){
  const tiles=EXAMS.map(e=>{const n=byExam(e.key).length;
    return `<a class="tile" style="--c:${e.c}" href="#/exam/${e.key}"><b>${esc(e.name)}</b><span>${esc(e.sub)}</span><em>${n} video${n===1?'':'s'}</em></a>`}).join('');
  $('#app').innerHTML=`
    <section class="hero"><h1>Pick your exam and start watching</h1>
    <p>Free video lectures for government exams, JEE and NEET.</p>
    <input id="q" type="search" placeholder="Search lectures, e.g. percentage" aria-label="Search videos"></section>
    <div id="home"><h2>Exams</h2><div class="tiles">${tiles}</div>
    <h2>Latest videos</h2>${DATA.videos.length?list(DATA.videos.slice(0,12)):
      `<p class="empty">No videos yet. Post a video in your Telegram channel with a caption like <b>#SSC #Maths | Percentage Lecture 1</b>, then run the Sync workflow.</p>`}</div>
    <div id="results" hidden></div>`;
  $('#q').addEventListener('input',e=>{
    const q=e.target.value.trim().toLowerCase();
    $('#home').hidden=!!q;$('#results').hidden=!q;
    if(!q)return;
    const r=DATA.videos.filter(v=>(v.title+' '+v.tags.join(' ')+' '+examOf(v).name).toLowerCase().includes(q));
    $('#results').innerHTML=`<h2>${r.length} result${r.length===1?'':'s'}</h2>`+list(r);
  });
}

function viewExam(key){
  const e=EXAMS.find(x=>x.key===key);
  if(!e)return viewHome();
  const all=byExam(key);
  const subs=[...new Set(all.flatMap(subjects))];
  let active=null;
  const draw=()=>{
    $('#app').innerHTML=`<a class="back" href="#/">Back to all exams</a>
      <h1 class="title" style="border-left:6px solid ${e.c};padding-left:12px">${esc(e.name)}</h1>
      <p class="sub">${esc(e.sub)}. ${all.length} video${all.length===1?'':'s'}</p>
      ${subs.length?`<div class="chips" style="margin:0 0 14px">${subs.map(s=>`<button class="chip" data-s="${esc(s)}" aria-pressed="${s===active}">${esc(s)}</button>`).join('')}</div>`:''}
      ${list(active?all.filter(v=>v.tags.includes(active)):all)}`;
    document.querySelectorAll('button.chip').forEach(b=>b.onclick=()=>{active=active===b.dataset.s?null:b.dataset.s;draw()});
  };
  draw();
}

function viewWatch(id){
  const v=DATA.videos.find(x=>String(x.id)===id);
  if(!v){$('#app').innerHTML=`<a class="back" href="#/">Back to home</a><p class="empty">This video is not available.</p>`;return}
  const e=examOf(v), ch=encodeURIComponent(DATA.channel);
  const more=byExam(e.key).filter(x=>x.id!==v.id).slice(0,6);
  $('#app').innerHTML=`<a class="back" href="#/exam/${e.key}">Back to ${esc(e.name)}</a>
    <div class="player"><iframe id="tg" title="${esc(v.title)}" allowfullscreen allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
      src="https://t.me/${ch}/${v.id}?embed=1&mode=tme&userpic=false"></iframe></div>
    <h1 class="wt">${esc(v.title)}</h1>
    <div class="chips"><span class="chip">${esc(e.name)}</span>${subjects(v).map(s=>`<span class="chip">${esc(s)}</span>`).join('')}</div>
    <p class="note">Video not loading? <a href="https://t.me/${ch}/${v.id}" target="_blank" rel="noopener">Open it in Telegram</a></p>
    ${more.length?`<h2>More ${esc(e.name)} videos</h2>${list(more)}`:''}`;
}

addEventListener('message',ev=>{
  if(ev.origin!=='https://t.me')return;
  try{const d=JSON.parse(ev.data);
    if(d.event==='resize'&&d.height){const f=$('#tg');if(f)f.style.height=Math.max(220,d.height)+'px'}}catch(_){}
});

function route(){
  const [p,arg]=location.hash.replace(/^#\/?/,'').split('/');
  window.scrollTo(0,0);
  if(p==='exam')viewExam(arg);else if(p==='watch')viewWatch(arg);else viewHome();
}
addEventListener('hashchange',route);

fetch('videos.json?t='+Date.now())
  .then(r=>r.json())
  .then(d=>{DATA=sanitize(d);route()})
  .catch(()=>{$('#app').innerHTML='<p class="empty">Could not load videos. Please refresh the page.</p>'});
