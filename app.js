/* ===== 데이터 레이어 ===== */
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const pad=n=>String(n).padStart(2,'0'),today=()=>{const d=new Date();return `${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())}`};
const S=(t,g,r,n,w,l,gn)=>({title:t,genre:g,review:r,nick:n,when:w,likes:l,gn:gn||''});
const SEED=[S('위키드','뮤지컬','초록 마녀의 Defying Gravity를 객석에서 듣고 싶다','마리',  '2027년 상반기',14),S('세일즈맨의 죽음','연극','배우의 호흡이 곧 무대가 되는 작품','익명의 관객','',3),S('마술피리','오페라','밤의 여왕 아리아를 라이브로','소프라노덕후','여름',6),S('지젤','무용','2막 윌리들의 군무가 궁금해요','발레린','재연 존버',5),S('하데스타운','뮤지컬','철도 위의 이야기가 다시 열리길','익명의 관객','',9),S('고도를 기다리며','연극','기다림 그 자체를 한 번 겪어보고 싶다','석','',2),S('쿠자','직접입력','천장에서 사람이 떨어지는 걸 보고 싶다','곡예','',4,'서커스'),S('라 보엠','오페라','2막 눈 내리는 장면에서 울 준비 완료','겨울','12월',7),S('백조의 호수','무용','오데트와 오딜을 한 사람이 추는 걸 보고 싶음','익명의 관객','',2),S('레미제라블','뮤지컬','One Day More 때 소름 돋고 싶다','장발장','',11),S('햄릿','연극','사느냐 죽느냐를 소극장에서','독백','',1),S('호두까기 인형','무용','연말에 보면 반칙','눈송이','올해 겨울',8),S('위키드','뮤지컬','올라프 말고 엘파바 보러 갑니다','초록','',5),S('난타','직접입력','외국인 친구랑 같이 보고 싶다','익명의 관객','',0,'넌버벌')].map((o,i)=>({...o,id:'s'+i,no:i+1,date:`2026.11.${pad(10+i)}`}));
/* ===== Supabase 연결 설정 ===== */
const SUPABASE_URL = 'https://mzzhltoinyanorckcsqz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_hqsZ7PCpuYdF8sxC5w53iA_TCFoz-eO';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ===== 데이터 레이어 (모든 사용자가 공유) ===== */
const Store = {
  async list() {
    const { data, error } = await sb
      .from('tickets')
      .select('*')
      .order('no', { ascending: true });
    if (error) {
      console.error(error);
      return [];
    }
    return data || [];
  },
  async add(v) {
    const row = {
      id: 'u' + Date.now() + Math.random().toString(36).slice(2, 6),
      title: v.title,
      genre: v.genre,
      gn: v.gn || '',
      review: v.review,
      nick: v.nick || '익명의 관객',
      when: v.when || '',
      date: today(),
      likes: 0
    };
    const { data, error } = await sb
      .from('tickets')
      .insert(row)
      .select()
      .single();
    if (error) {
      console.error(error);
      throw error;
    }
    // 내가 쓴 티켓 id는 내 기기(localStorage)에만 기록해서 나만 수정/삭제 가능하게 유지
    wr('wt_mine', [...this.mine(), data.id]);
    return data;
  },
  async update(id, v) {
    const { error } = await sb
      .from('tickets')
      .update({
        title: v.title,
        genre: v.genre,
        gn: v.gn || '',
        review: v.review,
        nick: v.nick || '익명의 관객',
        when: v.when || ''
      })
      .eq('id', id);
    if (error) console.error(error);
  },
  async remove(id) {
    const { error } = await sb.from('tickets').delete().eq('id', id);
    if (error) console.error(error);
  },
  async like(id) {
    const t = T.find(x => x.id === id);
    const nextLikes = (t ? t.likes : 0) + 1;
    const { error } = await sb
      .from('tickets')
      .update({ likes: nextLikes })
      .eq('id', id);
    if (!error) wr('wt_liked', [...this.liked(), id]);
  },
  mine: () => rd('wt_mine', []),
  liked: () => rd('wt_liked', [])
};

/* ===== UI ===== */
const GC={'연극':'#FF5A52','뮤지컬':'#FFE96B','오페라':'#9BB3FF','무용':'#FFB3D9','직접입력':'#C8B6FF'};
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>{const x=Math.sin(n*9301+49297)*233280;return x-Math.floor(x)};
const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const BAD=['씨발','시발','병신','좆','개새끼','지랄','엿먹','fuck','shit','bitch'];
const bad=s=>{const n=s.toLowerCase().replace(/[\s.\-_*]/g,'');return BAD.some(w=>n.includes(w))};

const SLOTS=[[.14,.34],[.32,.12],[.50,.28],[.68,.10],[.86,.34]];

let T=[],q='';
const tk=t=>{
  const d=t.date?(t.date.endsWith('.')?t.date:t.date+'.'):'';
  const nk=t.nick||'익명의 관객';
  return `<div class="tk" style="--c:${GC[t.genre]||GC['직접입력']}"><div class="top"><b class="g">${esc(t.genre==='직접입력'?(t.gn||'직접입력'):t.genre)}</b><span class="ti">${esc(t.title)}</span><span class="nk">${esc(nk)}</span></div><div class="stub"><span class="dt">${d}</span><span class="no">NO. ${t.no}</span></div></div>`;
};

function tierSvg(f, F){
  const isTop = (f === F);
  const gid = `tg-${f}`;
  const nid = `tn-${f}`;

  // 각 층마다 미묘하게 다른 톤의 그라데이션 (위쪽은 밝은 민트, 아래쪽은 살짝 깊은 그린/틸)
  const defs = `<defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#dcffb1"/>
      <stop offset="55%" stop-color="#86D6AB"/>
      <stop offset="100%" stop-color="#2bc9aa"/>
    </linearGradient>
    <filter id="${nid}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" seed="${f * 7}" result="noise"/>
      <feColorMatrix type="matrix" values="
        0 0 0 0 1
        0 0 0 0 1
        0 0 0 0 1
        0 0 0 0.20 0" in="noise" result="softNoise"/>
      <feComposite operator="in" in="softNoise" in2="SourceGraphic" result="clipped"/>
      <feBlend mode="overlay" in="clipped" in2="SourceGraphic"/>
    </filter>
  </defs>`;

  if (isTop) {
    return `<svg class="tier" viewBox="0 0 900 380" preserveAspectRatio="none">
      ${defs}
      <path d="M 365 0 L 535 0 Q 545 215 845 250 L 845 380 L 55 380 L 55 250 Q 355 215 365 0 Z" fill="url(#${gid})" filter="url(#${nid})"/>
    </svg>`;
  }

  const spread = Math.min(24, (F - f) * 5);
  const lx = 55 - spread;
  const rx = 845 + spread;
  const topIn = 260 + Math.min(55, (f - 1) * 14);
  return `<svg class="tier" viewBox="0 0 900 310" preserveAspectRatio="none">
    ${defs}
    <path d="M ${topIn} 0 L ${900 - topIn} 0 Q ${900 - topIn + 40} 150 ${rx} 175 L ${rx} 310 L ${lx} 310 L ${lx} 175 Q ${topIn - 40} 150 ${topIn} 0 Z" fill="url(#${gid})" filter="url(#${nid})"/>
  </svg>`;
}

const trunkSvg = `<div class="trunk-wrap" data-f="0">
  <div class="bg-band bg-stage"></div>
  <div class="bg-stage-floor"></div>
  <svg viewBox="0 0 900 150" preserveAspectRatio="none">
    <defs>
      <linearGradient id="trunk-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8A514B"/>
        <stop offset="55%" stop-color="#703F3A"/>
        <stop offset="100%" stop-color="#4A2622"/>
      </linearGradient>
      <filter id="trunk-noise" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" seed="99" result="noise"/>
        <feColorMatrix type="matrix" values="
          0 0 0 0 1
          0 0 0 0 1
          0 0 0 0 1
          0 0 0 0.20 0" in="noise" result="softNoise"/>
        <feComposite operator="in" in="softNoise" in2="SourceGraphic" result="clipped"/>
        <feBlend mode="overlay" in="clipped" in2="SourceGraphic"/>
      </filter>
    </defs>
    <path d="M 412 0 L 488 0 Q 508 100 660 112 L 660 150 L 240 150 L 240 112 Q 392 100 412 0 Z" fill="url(#trunk-grad)" filter="url(#trunk-noise)"/>
  </svg>
</div>`;
function floorBg(f){
  if(f<=3)return `<div class="bg-band bg-stage"></div>`;
  if(f===4)return `<div class="bg-band bg-sky"></div><div class="stage-ceiling"></div>`;
  if(f>=10&&f<=14){
    const idx=f-10;
    if(idx===0)return `<div class="bg-band bg-sky"><svg class="mountain-svg" viewBox="0 0 1200 310" preserveAspectRatio="none"><polygon points="0,310 180,140 340,220 560,90 790,210 980,115 1200,240 1200,310" fill="#13223e"/><polygon points="180,140 220,175 160,172" fill="#dce6f5"/><polygon points="560,90 615,135 510,130" fill="#dce6f5"/><polygon points="980,115 1030,155 935,152" fill="#dce6f5"/></svg></div>`;
    if(idx===1)return `<div class="bg-band bg-sky"><svg class="mountain-svg" viewBox="0 0 1200 310" preserveAspectRatio="none"><polygon points="0,310 240,120 470,260 720,100 960,250 1200,135 1200,310" fill="#1c3156"/><polygon points="240,120 295,165 188,162" fill="#eef3fc"/><polygon points="720,100 785,152 655,148" fill="#eef3fc"/></svg></div>`;
    return `<div class="bg-band bg-sky"><svg class="mountain-svg" viewBox="0 0 1200 310" preserveAspectRatio="none"><polygon points="0,310 150,210 380,280 620,185 880,270 1090,195 1200,260 1200,310" fill="#233b66"/><polygon points="620,185 670,215 570,212" fill="#e6edf9"/></svg></div>`;
  }
  if(f===15){
    return `<div class="bg-band bg-sky"><div class="santa-track"><svg class="santa-sleigh" viewBox="0 0 280 95" fill="none"><path d="M22 72 Q12 72 10 62 L8 55" stroke="#D99B26" stroke-width="4" stroke-linecap="round"/><path d="M18 72 L96 72 Q108 72 114 60" stroke="#D99B26" stroke-width="4" stroke-linecap="round"/><path d="M26 72 L30 56 M82 72 L78 56" stroke="#D99B26" stroke-width="3"/><path d="M20 42 L86 42 L94 60 L26 60 Z" fill="#E0433E"/><circle cx="38" cy="36" r="14" fill="#86D6AB"/><rect x="44" y="24" width="14" height="14" rx="2" fill="#FFE96B"/><circle cx="72" cy="24" r="9" fill="#FFD9C2"/><path d="M62 21 Q72 4 82 20 Z" fill="#E0433E"/><circle cx="62" cy="18" r="3.5" fill="#F2EFE9"/><path d="M64 26 Q72 34 80 26" fill="#F2EFE9"/><rect x="60" y="32" width="22" height="12" rx="4" fill="#E0433E"/><path d="M92 50 Q128 56 168 46" stroke="#D99B26" stroke-width="2" fill="none"/><path d="M92 52 Q150 64 222 44" stroke="#D99B26" stroke-width="1.5" fill="none"/><g transform="translate(152,24)"><ellipse cx="22" cy="26" rx="18" ry="9" fill="#8D5A44"/><path d="M34 22 L42 8" stroke="#8D5A44" stroke-width="7" stroke-linecap="round"/><ellipse cx="44" cy="8" rx="8" ry="5.5" fill="#8D5A44"/><circle cx="51" cy="8" r="2.2" fill="#111315"/><path d="M40 3 L38 -7 M39 -2 L44 -5" stroke="#D7C3B0" stroke-width="2" stroke-linecap="round"/><path d="M12 33 L8 46 M28 33 L32 46" stroke="#6E4230" stroke-width="3.5" stroke-linecap="round"/></g><g transform="translate(212,18)"><ellipse cx="22" cy="26" rx="18" ry="9" fill="#A0674E"/><path d="M34 22 L42 8" stroke="#A0674E" stroke-width="7" stroke-linecap="round"/><ellipse cx="44" cy="8" rx="8" ry="5.5" fill="#A0674E"/><circle cx="52" cy="8" r="3.6" fill="#FF5A52"/><path d="M40 3 L38 -7 M39 -2 L44 -5" stroke="#D7C3B0" stroke-width="2" stroke-linecap="round"/><path d="M12 33 L6 46 M28 33 L34 46" stroke="#6E4230" stroke-width="3.5" stroke-linecap="round"/></g></svg></div></div>`;
  }
  return `<div class="bg-band bg-sky"></div>`;
}

function buildStars(){
  const pts=[[12,18,6],[24,38,5],[20,56,4.5],[28,72,5],[35,28,5],[42,48,4],[14,82,5],[31,88,4.5],[68,24,5],[76,44,4.5],[82,16,5.5],[88,36,4.5],[62,62,4],[74,78,5],[85,68,4.5],[92,54,4],[6,44,5],[94,26,5],[30,12,4],[79,90,4.5],[22,26,4],[65,42,4]];
  return `<div class="sky-area">${pts.map(([l,t,s],i)=>`<i class="star-dot" style="left:${l}%;top:${t}%;width:${s}px;height:${s}px;opacity:${(.75+rnd(i+5)*.25).toFixed(2)}"></i>`).join('')}</div>`;
}

function render(){
  const W=$('#world'),PER_FLOOR=5,F=Math.max(1,Math.ceil(T.length/PER_FLOOR));
  let h=trunkSvg;
  for(let f=1;f<=F;f++){
    const isTop=(f===F);
    const items=T.slice((f-1)*PER_FLOOR,f*PER_FLOOR);
    const deco=items.length>=PER_FLOOR ? xmasDeco(f,isTop) : '';
    let tickets='';
    items.forEach((t,i)=>{
      const [x,y]=SLOTS[i],s=1+Math.min(t.likes,30)*0.008,hot=t.likes>=6?' hot':'';
      const dy=(rnd(hash(t.id)+3)-0.5)*0.04,topPct=Math.max(0.06,y+dy+(isTop?0.14:0))*100;
      tickets+=`<button class="hang${hot}" data-id="${t.id}" data-f="${f}" data-no="${t.no}" style="left:${x*100}%;top:${topPct.toFixed(2)}%;--s:${s.toFixed(3)}" aria-label="${esc(t.title)} 티켓">${tk(t)}</button>`;
    });
    h+=`<section class="fl${isTop?' top-fl':''}" data-f="${f}">${floorBg(f)}${tierSvg(f,F)}${deco}${tickets}</section>`;
  }
  h+=buildStars()+'<footer>Produced by undetermined company</footer>';
  W.innerHTML=h;
  $('#dl').innerHTML=[...new Set(T.map(t=>t.title))].map(x=>`<option value="${esc(x)}">`).join('');
  $('#rul').querySelectorAll('i').forEach(e=>e.remove());
  for(let f=1;f<=F;f++)$('#rul').insertAdjacentHTML('beforeend',`<i style="top:${(1-(f-.5)/F)*92}%">${f}F</i>`);
  applySearch(false);mm();
}
/* 5개가 다 채워진 층에 들어갈 크리스마스 소품 SVG (줄전구 · 오너먼트 · 양말) */
function xmasDeco(f, isTop){
  const vh = isTop ? 380 : 310;
  const yBase = isTop ? 250 : 175;
  const sway = (f % 2 === 0) ? 1 : -1;

  // 줄전구 전선 + 반짝이는 전구들
  const bulbs = [
    [150, yBase + 48, '#FFE96B'],
    [275, yBase + 66, '#FF5A52'],
    [400, yBase + 76, '#FFF4D6'],
    [525, yBase + 72, '#9BB3FF'],
    [650, yBase + 58, '#FFE96B'],
    [760, yBase + 42, '#FF5A52']
  ].map(([cx, cy, col]) =>
    `<circle class="xmas-bulb" cx="${cx}" cy="${cy + 5}" r="7.5" fill="${col}"/>`
  ).join('');

  const garland = `<path d="M 70 ${yBase + 26} Q 450 ${yBase + 108} 830 ${yBase + 22}" fill="none" stroke="#898b8a" stroke-width="4" stroke-linecap="round"/>${bulbs}`;

  // 플랫한 원형 오너먼트 2개
  const ornY = isTop ? 155 : 92;
  const ornaments = `
    <g>
      <line x1="230" y1="${ornY - 25}" x2="230" y2="${ornY}" stroke="#F2EFE9" stroke-width="2"/>
      <rect x="223" y="${ornY - 3}" width="14" height="6" rx="1" fill="#FFE96B"/>
      <circle cx="230" cy="${ornY + 18}" r="18" fill="${f % 2 ? '#FF5A52' : '#9BB3FF'}"/>
      <circle cx="224" cy="${ornY + 12}" r="4.5" fill="#FFFFFF" opacity=".35"/>
    </g>
    <g>
      <line x1="685" y1="${ornY - 15}" x2="685" y2="${ornY + 14}" stroke="#F2EFE9" stroke-width="2"/>
      <rect x="678" y="${ornY + 11}" width="14" height="6" rx="1" fill="#FFE96B"/>
      <circle cx="685" cy="${ornY + 32}" r="17" fill="${f % 2 ? '#FFE96B' : '#FFB3D9'}"/>
      <circle cx="679" cy="${ornY + 26}" r="4" fill="#FFFFFF" opacity=".4"/>
    </g>`;

  // 크리스마스 양말 (홀수/짝수 층마다 좌우 번갈아 배치)
  const sx = sway > 0 ? 742 : 120;
  const sy = isTop ? 205 : 138;
  const sock = `
    <g transform="translate(${sx},${sy}) rotate(${sway * 8})">
      <rect x="0" y="0" width="26" height="10" rx="2" fill="#F2EFE9"/>
      <path d="M 3 10 L 23 10 L 23 30 Q 23 42 35 42 Q 44 42 44 50 Q 44 57 35 57 L 10 57 Q 3 57 3 48 Z" fill="#E0433E"/>
      <circle cx="36" cy="50" r="5" fill="#F2EFE9"/>
      <path d="M 3 48 Q 3 57 10 57 L 16 57 L 16 44 L 3 44 Z" fill="#F2EFE9" opacity=".9"/>
    </g>`;

  return `<svg class="xmas-deco" viewBox="0 0 900 ${vh}" preserveAspectRatio="none">${garland}${ornaments}${sock}</svg>`;
}

const hang=id=>document.querySelector(`.hang[data-id="${id}"]`);
const goTo=(el,smooth=true)=>el&&el.scrollIntoView({block:'center',behavior:smooth?'smooth':'auto'});

/* minimap & snow */
function mm(){
 const max=document.documentElement.scrollHeight-innerHeight,f=max>0?scrollY/max:0;
 $('#th').style.top=(f*97)+'%';
 let best=null,bd=1e9;
 document.querySelectorAll('.hang').forEach(e=>{const r=e.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-innerHeight/2);if(d<bd){bd=d;best=e}});
 const curFloor=best?Number(best.dataset.f):1;
 $('#thl').textContent=best?`${best.dataset.f}층 · NO.${best.dataset.no}`:'';
 $('#snow').classList.toggle('on', curFloor >= 4);
}
let tick=0,mmTimer=0;
function showMM(){
  const el=$('.mm');
  if(!el)return;
  el.classList.add('show');
  clearTimeout(mmTimer);
  mmTimer=setTimeout(()=>el.classList.remove('show'),1600);
}
addEventListener('scroll',()=>{
  showMM();
  if(!tick)tick=requestAnimationFrame(()=>{tick=0;mm()});
},{passive:true});
addEventListener('resize',mm);
$('#up').onclick=()=>{const t=T.reduce((a,b)=>b.no>a.no?b:a,T[0]);goTo(t&&hang(t.id))};
$('#dn').onclick=()=>{const t=T.reduce((a,b)=>b.no<a.no?b:a,T[0]);goTo(t&&hang(t.id))};

/* snow canvas */
(function initSnow(){
  const c=$('#snow'),ctx=c.getContext('2d');let w,h,flakes=[];
  function resize(){w=c.width=innerWidth;h=c.height=innerHeight;flakes=Array.from({length:65},()=>({x:Math.random()*w,y:Math.random()*h,r:1.2+Math.random()*2.8,vy:0.6+Math.random()*1.4,vx:-0.3+Math.random()*0.6,o:0.35+Math.random()*0.55}))}
  resize();addEventListener('resize',resize);
  function draw(){ctx.clearRect(0,0,w,h);if(c.classList.contains('on')){for(const fl of flakes){fl.y+=fl.vy;fl.x+=fl.vx+Math.sin(fl.y*0.015)*0.25;if(fl.y>h+4){fl.y=-4;fl.x=Math.random()*w}if(fl.x>w+4)fl.x=-4;if(fl.x<-4)fl.x=w+4;ctx.beginPath();ctx.arc(fl.x,fl.y,fl.r,0,Math.PI*2);ctx.fillStyle=`rgba(236,239,244,${fl.o})`;ctx.fill()}}requestAnimationFrame(draw)}
  requestAnimationFrame(draw);
})();

/* ===== 캡쳐 기능 (전체 / 구간 선택) ===== */
let rangeMode=false,pickA=null,pickB=null;
function showToast(msg,ms=2200){
  const el=$('#toast');el.textContent=msg;el.classList.add('on');
  clearTimeout(showToast._t);
  if(ms>0)showToast._t=setTimeout(()=>el.classList.remove('on'),ms);
}
function closeCapMenu(){$('#capMenu').classList.remove('on')}
$('#cb').onclick=e=>{e.stopPropagation();$('#capMenu').classList.toggle('on')};
document.addEventListener('click',e=>{if(!e.target.closest('#capMenu')&&!e.target.closest('#cb'))closeCapMenu()});

async function captureRegion(topY, bottomY, filename){
  if(!window.html2canvas){showToast('캡쳐 라이브러리를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.');return}
  showToast('이미지를 생성하는 중...',0);
  const world=$('#world'),oldPad=world.style.paddingRight;
  world.style.paddingRight='0';
  const prevScroll=scrollY;
  const fullW=world.scrollWidth;
  const cropH=Math.max(100,Math.round(bottomY-topY));
  const scale=Math.min(2,window.devicePixelRatio||2);
  try{
    const canvas=await html2canvas(world,{
      backgroundColor:'#030816',
      scale,
      useCORS:true,
      x:0,
      y:Math.max(0,Math.round(topY)),
      width:fullW,
      height:cropH,
      scrollX:0,
      scrollY:-prevScroll,
      ignoreElements:el=>el.matches('header,.mm,.fab,.cap-menu,.cap-bar,.toast,.banner,.ov')
    });
    const a=document.createElement('a');
    a.download=filename;
    a.href=canvas.toDataURL('image/png');
    a.click();
    showToast('이미지가 저장되었습니다!');
  }catch(err){
    console.error(err);
    showToast('캡쳐 중 오류가 발생했습니다.');
  }finally{
    world.style.paddingRight=oldPad;
  }
}

$('#capFull').onclick=async()=>{
  closeCapMenu();
  const world=$('#world');
  await captureRegion(0,world.scrollHeight,`wish-tree-full-${today().replace(/\./g,'')}.png`);
};

function updateRangeUI(){
  const els=[...document.querySelectorAll('#world .fl, #world .trunk-wrap')];
  els.forEach(e=>e.classList.remove('in-range','edge-start','edge-end'));
  if(pickA===null){
    $('#capMsg').textContent='시작할 층을 선택하세요';
    $('#capSave').disabled=true;
    return;
  }
  const lo=pickB===null?pickA:Math.min(pickA,pickB);
  const hi=pickB===null?pickA:Math.max(pickA,pickB);
  els.forEach(e=>{
    const f=Number(e.dataset.f);
    if(f>=lo&&f<=hi)e.classList.add('in-range');
    if(f===hi)e.classList.add('edge-start');
    if(f===lo)e.classList.add('edge-end');
  });
  const label=n=>n===0?'나무 기둥':`${n}층`;
  $('#capMsg').textContent=pickB===null?`${label(pickA)} 선택됨 · 끝 지점을 눌러주세요`:`${label(hi)} ~ ${label(lo)} 선택됨`;
  $('#capSave').disabled=false;
}

function enterRangeMode(){
  closeCapMenu();
  rangeMode=true;pickA=null;pickB=null;
  document.body.classList.add('capturing-range');
  updateRangeUI();
}
function exitRangeMode(){
  rangeMode=false;pickA=null;pickB=null;
  document.body.classList.remove('capturing-range');
  document.querySelectorAll('#world .fl,#world .trunk-wrap').forEach(e=>e.classList.remove('in-range','edge-start','edge-end'));
}
$('#capRange').onclick=enterRangeMode;
$('#capCancel').onclick=exitRangeMode;
$('#capSave').onclick=async()=>{
  if(pickA===null)return;
  const lo=pickB===null?pickA:Math.min(pickA,pickB);
  const hi=pickB===null?pickA:Math.max(pickA,pickB);
  const world=$('#world');
  const wRect=world.getBoundingClientRect();
  const topEl=document.querySelector(`#world [data-f="${hi}"]`);
  const botEl=document.querySelector(`#world [data-f="${lo}"]`);
  if(!topEl||!botEl)return;
  const topY=topEl.getBoundingClientRect().top-wRect.top;
  const botY=botEl.getBoundingClientRect().bottom-wRect.top;
  exitRangeMode();
  await captureRegion(topY,botY,`wish-tree-${hi}F-to-${lo}F.png`);
};

/* search */
function applySearch(scroll){
 document.body.classList.toggle('searching',!!q);
 const k=q.trim().toLowerCase().replace(/\s/g,''),hits=[];
 document.querySelectorAll('.hang').forEach(e=>{const t=T.find(x=>x.id===e.dataset.id),ok=k&&t.title.toLowerCase().replace(/\s/g,'').includes(k);e.classList.toggle('hit',!!ok);if(ok)hits.push(e)});
 $('#banner').textContent=`총 ${hits.length}개의 티켓이 걸려있습니다`;
 if(!k)document.body.classList.remove('searching');
 if(scroll&&hits[0])goTo(hits[0]);
}
let st;$('#sq').oninput=e=>{q=e.target.value;applySearch(false);clearTimeout(st);st=setTimeout(()=>applySearch(true),350)};
$('#sq').onkeydown=e=>{if(e.key==='Escape')closeSearch();if(e.key==='Enter')applySearch(true)};
function closeSearch(){q='';$('#sq').value='';document.body.classList.remove('sopen');applySearch(false)}
$('#sb').onclick=()=>{closeCapMenu();const o=document.body.classList.toggle('sopen');if(o)setTimeout(()=>$('#sq').focus(),50);else closeSearch()};

/* overlays */
const open=id=>$(id).classList.add('on'),shut=()=>document.querySelectorAll('.ov').forEach(o=>o.classList.remove('on'));
document.querySelectorAll('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o||e.target.hasAttribute('data-close'))shut()}));
addEventListener('keydown',e=>{if(e.key==='Escape'){shut();closeCapMenu();if(rangeMode)exitRangeMode()}});

/* form */
let G='연극',editing=null;
$('#chips').innerHTML=Object.keys(GC).map(g=>`<button type="button" data-g="${g}" style="--c:${GC[g]}">${g}</button>`).join('');
$('#chips').onclick=e=>{const g=e.target.dataset.g;if(g){G=g;pv()}};
['gn','ti','rv','nk','wn'].forEach(i=>$('#'+i).addEventListener('input',pv));
function pv(){
 document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===G));
 $('#gn').hidden=G!=='직접입력';
 $('#pv').innerHTML=tk({
   genre:G,
   gn:$('#gn').value,
   title:$('#ti').value||'작품 제목',
   nick:$('#nk').value.trim()||'익명의 관객',
   no:editing?T.find(t=>t.id===editing).no:Math.max(0,...T.map(t=>t.no),rd('wt_seq',0))+1,
   date:editing?T.find(t=>t.id===editing).date:today()
 });
}
function openForm(t){
 editing=t?t.id:null;G=t?t.genre:'연극';
 $('#gn').value=t?.gn||'';$('#ti').value=t?.title||'';$('#rv').value=t?.review||'';$('#nk').value=t&&t.nick!=='익명의 관객'?t.nick:'';$('#wn').value=t?.when||'';$('#err').textContent='';
 pv();shut();open('#ovF');
}
$('#fab').onclick=()=>openForm();
$('#go').onclick=async()=>{
 const v={genre:G,gn:G==='직접입력'?$('#gn').value.trim():'',title:$('#ti').value.trim(),review:$('#rv').value.trim(),nick:$('#nk').value.trim()||'익명의 관객',when:$('#wn').value.trim()},E=$('#err');
 if(G==='직접입력'&&!v.gn)return E.textContent='장르명을 입력해 주세요.';
 if(!v.title)return E.textContent='작품 제목을 입력해 주세요.';
 if(!v.review)return E.textContent='한 줄 기대평을 입력해 주세요.';
 if([v.gn,v.title,v.review,v.nick,v.when].some(bad))return E.textContent='부적절한 표현이 포함되어 있어요. 다른 말로 바꿔 주세요.';
 if(editing){await Store.update(editing,v);T=await Store.list();shut();render();return}
 const t=await Store.add(v);T=await Store.list();shut();closeSearch();render();arrive(t.id);
};
function arrive(id){
 const e=hang(id);if(!e)return;e.style.visibility='hidden';goTo(e);
 setTimeout(()=>{e.style.visibility='';e.classList.add('arrive');
  for(let i=0;i<10;i++){const s=document.createElement('i'),a=i/10*6.28;s.className='burst';s.style.cssText=`--x:${Math.cos(a)*(60+rnd(i)*40)}px;--y:${Math.sin(a)*(60+rnd(i+4)*40)}px;animation-delay:${rnd(i+9)*.4}s`;e.appendChild(s)}
  setTimeout(()=>e.classList.remove('arrive'),2000);
 },750);
}

/* world click: 구간 선택 모드 vs 일반 티켓 상세 */
$('#world').onclick=e=>{
  if(rangeMode){
    const sec=e.target.closest('.fl, .trunk-wrap');
    if(!sec)return;
    const f=Number(sec.dataset.f);
    if(pickA===null){pickA=f;pickB=null}
    else if(pickB===null){pickB=f}
    else{pickA=f;pickB=null}
    updateRangeUI();
    return;
  }
  const b=e.target.closest('.hang');
  if(b)detail(b.dataset.id);
};

function detail(id){
 const t=T.find(x=>x.id===id);if(!t)return;
 const lk=Store.liked().includes(id),mine=Store.mine().includes(id);
 $('#dt').innerHTML=`<div class="big">${tk(t)}</div><q>“${esc(t.review)}”</q><div class="meta"><b>${esc(t.nick)}</b>${t.when?` · 관람 희망 ${esc(t.when)}`:''}<br>${t.date} 작성 · ${esc(t.genre==='직접입력'?(t.gn||'직접입력'):t.genre)}</div><button class="like" id="lk" ${lk?'disabled':''}>[나도 보고 싶어요 +1] <span>♥ ${t.likes}</span></button>${mine?'<div class="own"><button id="ed">수정</button><button id="rm">삭제</button></div>':''}`;
 open('#ovD');
 $('#lk').onclick=async()=>{await Store.like(id);T=await Store.list();render();detail(id)};
 if(mine){$('#ed').onclick=()=>openForm(t);$('#rm').onclick=async()=>{if(confirm('이 티켓을 나무에서 내릴까요?')){await Store.remove(id);T=await Store.list();shut();render()}}}
}

/* init */
(async()=>{T=await Store.list();render();goTo(hang(T[T.length-1]?.id),false);mm()})();
/* ===== 티켓북 (도감) ===== */
let bookSort = 'no';

function renderBook(){
  const body = $('#bookBody');
  const countEl = $('#bookCount');
  countEl.textContent = `총 ${T.length}장`;

  document.querySelectorAll('#bookTabs button').forEach(b=>{
    b.setAttribute('aria-pressed', b.dataset.sort === bookSort);
  });

  if(!T.length){
    body.innerHTML = '<div class="book-empty">아직 모인 티켓이 없습니다.</div>';
    return;
  }

  const card = t => `<button type="button" class="book-item" data-id="${t.id}" aria-label="${esc(t.title)} 티켓 보기">${tk(t)}</button>`;

  if(bookSort === 'genre'){
    const order = ['연극','뮤지컬','오페라','무용','직접입력'];
    const groups = new Map();
    order.forEach(g => groups.set(g, []));
    T.forEach(t => {
      const key = order.includes(t.genre) ? t.genre : '직접입력';
      groups.get(key).push(t);
    });
    let html = '';
    groups.forEach((items, g) => {
      if(!items.length) return;
      const sorted = [...items].sort((a,b) => a.no - b.no);
      html += `<section class="book-group">
        <h3 class="book-group-title" style="--gc:${GC[g]||GC['직접입력']}"><i></i>${g}<small>${sorted.length}장</small></h3>
        <div class="book-grid">${sorted.map(card).join('')}</div>
      </section>`;
    });
    body.innerHTML = html;
    return;
  }

  const sorted = [...T].sort((a,b) => bookSort === 'new' ? b.no - a.no : a.no - b.no);
  body.innerHTML = `<div class="book-grid">${sorted.map(card).join('')}</div>`;
}

$('#tbBtn').onclick = () => {
  closeCapMenu();
  renderBook();
  shut();
  open('#ovB');
};

$('#bookTabs').onclick = e => {
  const s = e.target.dataset.sort;
  if(!s) return;
  bookSort = s;
  renderBook();
};

$('#bookBody').onclick = e => {
  const b = e.target.closest('.book-item');
  if(!b) return;
  shut();
  detail(b.dataset.id);
};
/* ===== 슬라이드 튜토리얼 ===== */
const TUT_KEY = 'wt_tut_seen';
let tutIdx = 0;
const TUT_LEN = 4;

function updateTut(){
  const track = $('#tutTrack');
  if(!track) return;
  track.style.transform = `translateX(-${tutIdx * 100}%)`;
  document.querySelectorAll('#tutDots button').forEach((d, i) => {
    d.setAttribute('aria-current', i === tutIdx ? 'true' : 'false');
  });
  $('#tutPrev').textContent = tutIdx === 0 ? '건너뛰기' : '이전';
  $('#tutNext').textContent = tutIdx === TUT_LEN - 1 ? '시작하기' : '다음';
}

function openTut(){
  tutIdx = 0;
  updateTut();
  shut();
  open('#ovT');
}

function closeTut(){
  wr(TUT_KEY, 1);
  shut();
}

$('#hb').onclick = () => { closeCapMenu(); openTut(); };
$('#tutSkipX').onclick = closeTut;
$('#tutPrev').onclick = () => {
  if(tutIdx === 0) closeTut();
  else { tutIdx--; updateTut(); }
};
$('#tutNext').onclick = () => {
  if(tutIdx === TUT_LEN - 1) closeTut();
  else { tutIdx++; updateTut(); }
};
$('#tutDots').onclick = e => {
  const b = e.target.closest('button[data-i]');
  if(!b) return;
  tutIdx = Number(b.dataset.i);
  updateTut();
};

// 모바일 좌우 스와이프 지원
(function initTutSwipe(){
  const el = $('#tutTrack');
  if(!el) return;
  let sx = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx;
    if(Math.abs(dx) < 40) return;
    if(dx < 0 && tutIdx < TUT_LEN - 1){ tutIdx++; updateTut(); }
    else if(dx > 0 && tutIdx > 0){ tutIdx--; updateTut(); }
  }, { passive: true });
})();

// 맨 처음 접속 시 1회 자동 실행
if(!rd(TUT_KEY, 0)){
  setTimeout(openTut, 250);
}
