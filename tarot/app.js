const $ = (s,root=document)=>root.querySelector(s);
const view = $('#view'), modal = $('dialog');
const storageKey = 'dalbit.readings.v1';
const topics = [
 {name:'오늘의 타로',description:'오늘 나에게 필요한 조언은 무엇일까요?',roles:['오늘의 메시지'],type:'solo',guide:['마음에 둔 질문과 연결해 보세요.']},
 {name:'나의 미래',description:'과거와 현재, 앞으로의 방향',roles:['과거','현재','미래'],type:'row',guide:['지금의 고민이 시작된 배경이에요.','지금 가장 눈여겨볼 상황이에요.','앞으로 나아갈 방향을 생각해 보세요.']},
 {name:'우리의 궁합',description:'나와 상대, 두 사람의 관계',roles:['나','상대','우리의 관계'],type:'pair',guide:['내가 관계에서 보이는 모습이에요.','상대의 성향을 이해하는 단서예요.','두 사람의 성향이 만나는 지점이에요.']},
 {name:'양자택일',description:'두 선택이 가져올 결과',roles:['현재 상황','선택 A','선택 B','A의 결과','B의 결과'],type:'fork',guide:['결정하기 전에 살펴볼 점이에요.','첫 번째 길을 택했을 때의 흐름이에요.','두 번째 길을 택했을 때의 흐름이에요.','첫 번째 선택이 이어질 수 있는 모습이에요.','두 번째 선택이 이어질 수 있는 모습이에요.']},
 {name:'연애의 흐름',description:'두 사람의 과거, 현재, 미래',roles:['나','상대','과거','현재','미래'],type:'cross',guide:['내가 사랑을 대하는 태도예요.','상대의 성향을 이해하는 단서예요.','두 사람의 관계에 영향을 준 경험이에요.','지금 두 사람 사이에 흐르는 기운이에요.','함께 만들어 갈 관계의 방향이에요.']}
];
const art = [
 '',
 '<path d="M18 7h28v4H18zm0 46h28v4H18zm3-42c0 16 8 16 10 21-2 5-10 5-10 21m22-42c0 16-8 16-10 21 2 5 10 5 10 21M25 19h14l-7 10zm0 32 7-7 7 7zM32 35v5"/><path d="M14 17Q1 33 16 48m34-31q13 16-2 31" stroke-dasharray="1 4"/>',
 '<path d="M32 52C26 46 9 36 9 23 9 11 24 7 32 20 40 7 55 11 55 23 55 36 38 46 32 52Z"/><path d="M16 23c0-5 5-7 8-5M31 46q-8-9-8-15c0-6 6-8 10-3 4-5 10-3 10 3q0 6-12 15Z"/><path d="M18 8l-2-4m30 4 2-4M32 10V4"/>',
 '<path d="M32 11v40M12 21l20-5 20 5M6 39l8-18 8 18zm36 0 8-18 8 18zM5 39q9 14 18 0m18 0q9 14 18 0M21 55h22m-17-2q6-2 6-9 0 7 6 9"/><path d="M32 3l4 6-4 6-4-6z"/>',
 '<path d="M40 8a23 23 0 1 0 15 31A21 21 0 0 1 40 8Z"/><path d="M40 35S29 27 29 22c0-6 8-7 11-1 4-6 11-5 11 1q0 5-11 13ZM18 26q-4 11 7 20M51 5v7m-4-4h8"/>'
];
const icons = {
 sparkle:'<path d="M12 0C13 9 14 11 22 12 14 13 13 15 12 24 11 15 10 13 2 12 10 11 11 9 12 0Z" fill="currentColor" stroke="none"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 save:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 shuffle:'<path d="M4 6h2C12 6 12 18 18 18h3M4 18h2C12 18 12 6 18 6h3M18 3l3 3-3 3m0 6 3 3-3 3"/>',
 stack:'<rect width="12" height="16" x="8" y="5" rx="2"/><path d="m6 18-4-13 11-3 1 2"/>'
};
const icon = key=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[key]+'</svg>';
const spark=icon('sparkle');
const topicArt = i=>'<svg aria-hidden="true" class="art a'+i+'" viewBox="0 0 64 64">'+art[i]+'<path fill="currentColor" stroke="none" d="M7 8q1 6 5 7-4 1-5 7-1-6-5-7 4-1 5-7M55 42q1 7 5 8-4 1-5 8-1-7-5-8 4-1 5-8"/></svg>';
const escapeHTML = v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const dateText = (when,short=false)=>new Date(when).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',...(short?{}:{weekday:'long'})});
function cardImage(id,rev=0,full=false,lazy=false){
 return `<img src="${full?'cards':'thumb'}/${id}.webp" ${lazy?'loading="lazy"':''} class="face ${rev?'rev':''}" alt="${deck[id].name}${rev?' 역방향':''}" width="640" height="960">`;
}
function heading(text,sub=''){
 return `<h1>${text}</h1>${sub?'<p class="lead">'+sub+'</p>':''}`;
}
let noticeTimer;
function notify(msg){
 const el=$('#notice');
 el.textContent=msg;
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>el.textContent='',2700);
}
function home(){
 view.innerHTML=`<section class="hero">
  <div class="date">${dateText(Date.now())}</div>
  ${heading('오늘의 타로','오늘, 당신에게 찾아온 메시지는 무엇일까요?')}
  <a class="fan" href="#read/0" aria-label="한 장 타로 시작하기">
    ${cardImage(18)}${cardImage(19)}${cardImage(17)}
    <span class="glints" aria-hidden="true">${spark.repeat(8)}</span>
  </a>
  <a class="gold" href="#read/0">${spark}오늘의 카드 뽑기${spark}</a>
 </section>
 <section class="topics">
 <h2 class="ornament">${spark}주제별 타로${spark}</h2>
 <div class="options">${topics.map((t,i)=>i?`<a class="topic" href="#read/${i}">
  ${topicArt(i)}<h3>${t.name}</h3><p>${t.description}</p><span>${icon('stack')}${t.roles.length}장</span>
 </a>`:'').join('')}</div></section>
 <footer>타로는 마음을 돌아보고 선택을 돕는 참고용이에요.</footer>`;
}
function readHistory(){
 try{return JSON.parse(localStorage.getItem(storageKey)||'[]')}catch{return []}
}
function storeHistory(items){
 try{localStorage.setItem(storageKey,JSON.stringify(items));return true}
 catch{notify('이 브라우저에서는 기록을 저장할 수 없어요.');return false}
}
function randomOrder(){
 const n=deck.length;
 const numbers=crypto.getRandomValues(new Uint32Array(n*2));
 const order=deck.map(({id})=>({id,rev:numbers[id]%2}));
 for(let i=n-1;i>0;i--){
  const j=Math.floor(numbers[n+i]/4294967296*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 return order;
}
const back='<img class="back" src="back.svg" alt="카드 뒷면" draggable="false">';
const pile=`<div class="pile">${back.repeat(6)}</div>`;
let current, stageTimer;
function setup(i){
 const t=topics[i];
 view.innerHTML=`<section class="page setup">
 <div class="overline">${t.roles.length}장 리딩</div>
 ${heading(t.name,'한 가지 질문을 구체적으로 떠올려 보세요.')}
 <form>
 ${pile}
 <label>이름 <small>선택</small>
 <input name="nickname" autocomplete="off" maxlength="24" placeholder="이름이나 별명을 적어 주세요" enterkeyhint="next"></label>
 <label>나의 질문 <small>선택</small>
 <input name="question" autocomplete="off" maxlength="90" placeholder="${['오늘 나에게 필요한 조언은?','이 일을 계속하면 어떤 변화가 생길까?','우리 두 사람은 어떤 점이 잘 맞을까?','두 가지 중 어떤 선택이 내게 어울릴까?','앞으로 우리의 관계는 어떻게 달라질까?'][i]}"></label>
 ${i===3?'<div class="choices"><label>선택 A<input name="a" maxlength="24" placeholder="첫 번째 선택지"></label><label>선택 B<input name="b" maxlength="24" placeholder="두 번째 선택지"></label></div>':''}
 ${TarotLog.consentHTML()}
 <button class="gold" type="submit">${icon('shuffle')}카드 섞기</button>
 <p class="hint">평소 잘 쓰지 않는 손으로 눌러보세요.</p>
 </form><a class="plain" href="#home">처음으로</a></section>`;
 $('form').onsubmit=e=>{
  e.preventDefault();
  const form=new FormData(e.target);
  const read={i,nickname:form.get('nickname').trim(),question:form.get('question').trim(),a:form.get('a')?.trim(),b:form.get('b')?.trim(),cards:[]};
  if(form.has('allowLog'))TarotLog.allow(read);
  deal(read);
 };
}
let drawEvents;
function deal(read){
 drawEvents?.abort();
 drawEvents=new AbortController();
 const t=topics[read.i], order=randomOrder(), n=t.roles.length;
 const narrow=matchMedia('(max-width: 759px)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const chosen=new Set();
 let size=narrow.matches?6:13, group=0;
 view.innerHTML=`<section class="page draw">
  <div class="overline">${t.name}</div><h1 aria-live="polite">카드를 섞고 있어요</h1>
  <p class="lead">마음속 질문에 집중해 보세요.</p>
  <div class="slots" aria-label="뽑은 카드">${t.roles.map((role,j)=>'<span><b>'+(j+1)+'</b>'+role+'</span>').join('')}</div>
  <div class="mixing">${pile}</div>
  <div class="table" hidden>
   <div class="ribbon" role="group" aria-label="펼친 카드"></div>
   <div class="pages">
    <button class="previous" aria-label="이전 묶음">이전</button>
    <span aria-live="polite"></span>
    <button class="next" aria-label="다음 묶음">다음</button>
   </div>
   <button class="plain" id="again">${icon('shuffle')}다시 섞기</button>
  </div>
  <button class="gold" hidden>${spark}카드 공개하기${spark}</button>
 </section>`;
 window.scrollTo(0,0);
 const ribbon=$('.ribbon'), table=$('.table'), go=$('.gold'), again=$('#again');
 const slots=[...view.querySelectorAll('.slots b')];
 function prompt(){
  const k=chosen.size, finished=k===n;
  $('h1').textContent=finished?'모두 뽑았어요':(n===1?'카드 한 장을 골라주세요':['첫','두','세','네','다섯'][k]+' 번째 카드를 골라주세요');
  $('.lead').textContent=finished?'이제 카드의 앞면을 확인해 보세요.':
    '카드를 '+(narrow.matches?'옆으로 밀면':'옆으로 드래그하면')+' '+size+'장씩 넘길 수 있어요.';
  if(!finished)slots[k].classList.add('active');
  table.hidden=finished;
  again.hidden=k>0;
  go.hidden=!finished;
  if(finished)go.focus({preventScroll:true});
 }
 function showGroup(step=0){
  const count=order.length/size;
  group=(group+step+count)%count;
  const start=group*size;
  $('.pages span').textContent=(group+1)+' / '+count+' 묶음';
  ribbon.innerHTML=order.slice(start,start+size).map((_,j)=>{
   const index=start+j;
   const x=2*j/(size-1)-1;
   const used=chosen.has(index);
   return `<button class="choice" data-position="${index}"
    aria-label="${index+1}번째 카드${used?', 선택 완료':''}" ${used?'disabled':''}
    style="--x:${(x+1)/2};--tilt:${x*9}deg;--drop:${x*x}">
    ${used?'':back}</button>`;
  }).join('');
  if(reduced.matches)return;
  if(step){
   ribbon.animate([{transform:'translateX('+step*24+'%)',opacity:.15},{transform:'none',opacity:1}],
     {duration:280,easing:'ease-out'});
  }else{
   for(const b of ribbon.children){
    b.animate([{left:'50%',transform:'translateX(-50%)'} ,{}],
     {duration:480,easing:'cubic-bezier(.18,.75,.35,1)'});
   }
  }
 }
 function pick(button){
  const index=Number(button.dataset.position);
  if(chosen.has(index)||chosen.size>=n)return;
  const slot=slots[chosen.size];
  const source=button.getBoundingClientRect();
  const keyboard=button.matches(':focus-visible');
  chosen.add(index);
  read.cards.push(order[index]);
  button.disabled=true;
  button.replaceChildren();
  button.setAttribute('aria-label',(index+1)+'번째 카드, 선택 완료');
  slot.className='filled';
  slot.innerHTML=back;
  prompt();
  if(!reduced.matches){
   const target=slot.getBoundingClientRect();
   const dx=source.left-target.left+(source.width-target.width)/2;
   const dy=source.top-target.top+(source.height-target.height)/2;
   $('img',slot).animate([
    {transform:`translate(${dx}px,${dy}px) scale(${source.width/target.width})`},
    {transform:'none'}
   ],{duration:380,easing:'cubic-bezier(.2,.7,.3,1)'});
  }
  if(keyboard&&!table.hidden){
   const remaining=[...ribbon.querySelectorAll('button:enabled')];
   (remaining.find(b=>Number(b.dataset.position)>index)||remaining[0])?.focus({preventScroll:true});
  }
 }
 // Keep the shuffled order stable across page changes and screen rotation.
 narrow.addEventListener('change',()=>{
  if(table.hidden)return;
  const first=group*size;
  size=narrow.matches?6:13;
  group=Math.floor(first/size);
  prompt();showGroup();
 },{signal:drawEvents.signal});
 $('.previous').onclick=()=>showGroup(-1);
 $('.next').onclick=()=>showGroup(1);
 let drag=null, suppress=false, wheelUntil=0;
 ribbon.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  suppress=false;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 ribbon.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!suppress&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){
   suppress=true;
   ribbon.setPointerCapture(e.pointerId);
   ribbon.classList.add('dragging');
  }
  if(suppress)ribbon.style.transform='translateX('+Math.max(-100,Math.min(100,dx*.45))+'px)';
 };
 function release(e){
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  drag=null;
  ribbon.classList.remove('dragging');
  ribbon.style.transform='';
  if(suppress&&e.type==='pointerup'&&Math.abs(dx)>=32)showGroup(dx<0?1:-1);
 }
 ribbon.onpointerup=ribbon.onpointercancel=release;
 ribbon.onpointerleave=e=>{if(!suppress)release(e)};
 ribbon.onclick=e=>{
  const b=e.target.closest('.choice');
  if(b&&(!suppress||e.detail===0))pick(b);
 };
 ribbon.addEventListener('wheel',e=>{
  if(e.ctrlKey||drag)return;
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(!d)return;
  e.preventDefault();
  const now=performance.now();
  if(now>=wheelUntil)showGroup(Math.sign(d));
  wheelUntil=now+240;
 },{passive:false});
 ribbon.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key))return;
  e.preventDefault();
  const step=['ArrowRight','PageDown'].includes(e.key)?1:-1;
  showGroup(step);
  $('button:enabled',ribbon)?.focus({preventScroll:true});
 };
 go.onclick=()=>{
  if(chosen.size!==n||go.disabled)return;
  go.disabled=true;
  read.when=Date.now();
  current=read;
  location.hash='result/'+read.when;
 };
 again.onclick=()=>deal(read);
 stageTimer=setTimeout(()=>{
  $('.mixing').remove();
  size=narrow.matches?6:13;
  prompt();
  showGroup();
 },reduced.matches?0:1200);
}
function detail(id){
 const c=deck[id];
 modal.innerHTML=`<button aria-label="닫기" class="close">${icon('close')}</button>
 ${cardImage(id,0,true)}<h2 id="detailTitle">${c.name}</h2>
 ${[0,1].map(r=>`<div class="meaning"><strong>${r?'역방향':'정방향'}</strong> ${c.keys[r]}<p>${c.texts[r]}</p></div>`).join('')}`;
 $('.close',modal).onclick=()=>modal.close();
 modal.onclick=e=>{
 if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
 modal.showModal();
 modal.scrollTop=0;
}
function overviewHTML(reading){
 if(!reading)return '';
 const routes=reading.paths?.map(({label,body,forecast},index)=>`
  <div class="route"><h3><b>${index?'B':'A'}</b>${escapeHTML(label)}</h3>
  <p>${escapeHTML(body)}</p><span>예상 결과 · ${escapeHTML(forecast)}</span></div>`).join('')||'';
 return `<section class="overview">
  <h2>${spark}${reading.title}</h2>
  ${reading.overview.map(p=>'<p>'+escapeHTML(p)+'</p>').join('')}
  ${routes?'<div class="routes">'+routes+'</div><p>'+escapeHTML(reading.compare)+'</p>':''}
 </section>`;
}
function results(read){
 if(!read){location.replace('#history');return}
 const {i,cards,when,question}=read,t=topics[i];
 const reading=i?interpret(read):null;
 const isSaved=()=>readHistory().some(h=>h.when===when);
 const role=j=>{
  const label=i===3 && j>0 ? read[j%2?'a':'b'] : '';
  return t.roles[j]+(label?' · '+escapeHTML(label):'');
 };
 view.innerHTML=`<section class="page results">
 <div class="overline">${dateText(when,true)}</div>
 ${read.nickname?'<p class="reader">'+escapeHTML(read.nickname)+'님의 리딩</p>':''}
 ${heading(t.name,escapeHTML(question))}
 <div class="spread ${t.type}">${cards.map(({id,rev},j)=>`<button data-index="${j}">${cardImage(id,rev,i===0)}<span>${t.roles[j]}</span></button>`).join('')}</div>
 ${i?'<p class="hint">카드를 누르면 해당 풀이로 이동해요.</p>':''}
 ${overviewHTML(reading)}
 <div class="readings">${cards.map(({id,rev},j)=>{
  const c=deck[id];
  const part=reading?.parts[j];
  return `<article tabindex="-1">${i?'<div class="position">'+role(j)+'</div>':''}
   ${i?'<p class="context">'+t.guide[j]+'</p>':''}
   <div class="summary">${i?'<button data-card="'+id+'">'+cardImage(id,rev)+'</button>':''}
   <div><h2>${c.name} <span>${rev?'역방향':'정방향'}</span></h2>
   <div class="keys">${c.keys[rev]}</div></div></div>
   <p>${escapeHTML(part?.body||c.texts[rev])}</p>
   ${part?'<aside>'+escapeHTML(part.advice)+'</aside>':''}
   <button class="more" data-card="${id}">${part?'카드 기본 의미 보기':'카드 자세히 보기'}</button></article>`;
 }).join('')}</div>
 <button class="gold" id="save">${icon('save')}${isSaved()?'저장한 기록 보기':'리딩 저장하기'}</button>
 <p class="hint">직접 저장한 리딩은 이 브라우저에 삭제할 때까지 남아요.</p>
 <a href="#read/${i}" class="plain">다시 뽑기</a><a class="plain" href="#home">처음으로</a></section>`;
 TarotLog.onResult(read,t,deck,reading).catch(()=>{
  if($('.results') && location.hash==='#result/'+when)notify('서버 기록을 확인하지 못했어요. 풀이는 그대로 볼 수 있어요.');
 });
 $('.spread').onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  const article=view.querySelectorAll('article')[button.dataset.index];
  article.focus({preventScroll:true});
  article.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 $('#save').onclick=()=>{
  if(isSaved()){location.hash='history';return}
  if(storeHistory([read,...readHistory()])){
   $('#save').innerHTML=icon('save')+'저장한 기록 보기';
   notify('리딩 기록에 저장했어요.');
  }
 };
}
function library(){
 view.innerHTML=`<section class="page library">${heading('카드 도감','카드를 눌러 정방향과 역방향의 뜻을 살펴보세요.')}
 <div class="filters">${['전체',...suits].map((s,i)=>'<button data-group="'+(i-1)+'">'+s+'</button>').join('')}</div>
 <div class="collection"></div><a href="#home" class="plain">처음으로</a></section>`;
 function show(g){
  for(const b of view.querySelectorAll('.filters button'))b.setAttribute('aria-pressed',Number(b.dataset.group)===g);
  $('.collection').innerHTML=deck.filter(c=>g===-1||g===c.group).map(c=>`<button data-card="${c.id}">${cardImage(c.id,0,false,true)}<span>${c.name}</span></button>`).join('');
 }
 show(-1);
 $('.filters').onclick=e=>{if(e.target.matches('button'))show(Number(e.target.dataset.group))};
}
function historyPage(){
 const items=readHistory();
 view.innerHTML=`<section class="page history">${heading('리딩 기록','이 브라우저에 직접 저장한 리딩만 보여요.')}
 ${items.length?items.map(({when,i,cards,question})=>`<div class="entry">
 <a href="#result/${when}">${cardImage(cards[0].id,cards[0].rev)}<div>
 <small>${new Date(when).toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'})}</small>
 <h3>${topics[i].name}</h3><p>${escapeHTML(question)||cards.map(c=>deck[c.id].name).join(' · ')}</p></div></a>
 <button data-remove="${when}" aria-label="기록 삭제">삭제</button></div>`).join(''):'<div class="empty"><img src="moon.svg" width="64" alt=""><p>아직 저장한 리딩이 없어요.</p><a href="#read/0" class="gold">오늘의 카드 뽑기</a></div>'}
 <a class="plain" href="#home">처음으로</a></section>`;
 view.querySelectorAll('[data-remove]').forEach(button=>button.onclick=()=>{
  modal.innerHTML='<h2 id="detailTitle">기록을 삭제할까요?</h2><p>삭제한 리딩은 복구할 수 없어요.</p><button class="plain">취소</button><button class="plain remove">삭제하기</button>';
  $('.plain',modal).onclick=()=>modal.close();
  $('.remove',modal).onclick=()=>{
   if(storeHistory(items.filter(h=>h.when!==Number(button.dataset.remove)))){
    if(current?.when===Number(button.dataset.remove))current=undefined;
    modal.close();historyPage();notify('기록을 삭제했어요.');
   }
  };
  modal.showModal();
 });
}
function render(){
 drawEvents?.abort();
 clearTimeout(stageTimer);
 clearTimeout(noticeTimer);
 $('#notice').textContent='';
 if(modal.open)modal.close();
 const [path,key]=location.hash.slice(1).split('/');
 document.body.classList.toggle('home',!path||path==='home');
 if(path==='library')library();
 else if(path==='history')historyPage();
 else if(path==='read'&&topics[Number(key)])setup(Number(key));
 else if(path==='result')results(current?.when===Number(key)?current:readHistory().find(r=>r.when===Number(key)));
 else home();
 document.title=($('h1')?.textContent||'리딩')+' | '+$('.brand').textContent;
 window.scrollTo(0,0);view.focus({preventScroll:true});
}
view.addEventListener('click',e=>{
 const b=e.target.closest('[data-card]');
 if(b)detail(+b.dataset.card);
});
window.addEventListener('hashchange',render);
render();
