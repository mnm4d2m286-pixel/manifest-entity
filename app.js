// Load the fictional specimen archive, then initialize all interactions.
async function init(){
 try {
 const response=await fetch('research-data.json');
 if(!response.ok) throw new Error('HTTP '+response.status);
 const data=await response.json();
 if(!Array.isArray(data.specimens)||data.specimens.length!==7||data.growthImages?.length!==7||data.growthLabels?.length!==7)throw new Error('Invalid archive');
 window.researchSpecimens=data.specimens;
 const growthImages=data.growthImages,growthLabels=data.growthLabels,growthDetails=data.growthDetails;


// Touch mode prevents iOS sticky hover from swallowing the first tap.
const root=document.documentElement;
const touchQuery=window.matchMedia('(hover: none), (pointer: coarse)');
root.classList.toggle('touch-input',touchQuery.matches);
document.addEventListener('pointerdown',e=>{root.classList.toggle('touch-input',e.pointerType==='touch'||e.pointerType==='pen');},true);
// Handle a deliberate single-finger button tap directly. Let scrolling/pinching remain native.
let buttonTap=null;
document.addEventListener('touchstart',e=>{
 root.classList.add('touch-input');
 if(e.touches.length!==1){buttonTap=null;return;}
 const b=e.target.closest('button');const t=e.changedTouches[0];
 buttonTap=b&&!b.disabled?{b,id:t.identifier,x:t.clientX,y:t.clientY}:null;
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!buttonTap)return;
 const t=Array.from(e.touches).find(t=>t.identifier===buttonTap.id);
 if(e.touches.length!==1||!t||Math.hypot(t.clientX-buttonTap.x,t.clientY-buttonTap.y)>10)buttonTap=null;
},{passive:true});
document.addEventListener('touchcancel',()=>{buttonTap=null;},{passive:true});
document.addEventListener('touchend',e=>{
 const g=buttonTap;buttonTap=null;if(!g||g.b.disabled||e.touches.length)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);
 if(!t||Math.hypot(t.clientX-g.x,t.clientY-g.y)>10)return;
 const hit=document.elementFromPoint(t.clientX,t.clientY);
 if(!hit||!g.b.contains(hit))return;
 if(e.cancelable){e.preventDefault();g.b.click();}
},{passive:false});

const items=window.researchSpecimens,$=id=>document.getElementById(id),seen=new Set(), archiveSeen=new Set();let exitTimers=[];function updateCompletion(){const complete=seen.size===items.length&&archiveSeen.size===items.length;document.querySelectorAll(".completion-note").forEach(n=>n.hidden=!complete);}function animateExit(){const e=$("research-exit");const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;e.classList.remove("closed","reveal");e.getBoundingClientRect();exitTimers.push(setTimeout(()=>e.classList.add("closed"),reduced?0:80));exitTimers.push(setTimeout(()=>{e.classList.add("reveal");$("exit-heading").focus({preventScroll:true});},reduced?0:450));}let current=0,logIndex=0,zoomed=false;let level=0;const magnifications=[1,1.35,1.75];function go(id){exitTimers.forEach(clearTimeout);exitTimers=[];if(id!=='journal')stopGrowth();$('wayfinding').hidden=id==='entry'||id==='research-exit';document.querySelectorAll('#wayfinding nav button').forEach(b=>{if(b.dataset.go===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});document.querySelectorAll('.scene').forEach(el=>{el.hidden=el.id!==id;el.classList.remove('fade')});$(id).classList.add('fade');if(id==='entry'){$('entry').classList.remove('opening');$('enter').disabled=false}window.scrollTo(0,0);const target=id==='research-exit'?$('exit-heading'):$(id).querySelector('button');if(id==='research-exit')animateExit();else if(target)target.focus({preventScroll:true});if(id==='journal'){archiveSeen.add(logIndex);updateCompletion();}} // Quiet entry sound, triggered only by the visitor's entry gesture.
function playEntrySound(){
 try {
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  const ctx=new Audio();ctx.resume().then(()=>{
   const t=ctx.currentTime+.035;
   const master=ctx.createGain();master.gain.value=.50;master.connect(ctx.destination);
   const rate=ctx.sampleRate;
   function noise(at,duration,frequency,q,volume,decay){
    const buf=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=buf.getChannelData(0);
    for(let i=0;i<data.length;i++){const x=i/rate;data[i]=(Math.random()*2-1)*Math.min(1,x/.008)*Math.exp(-x/decay);}
    const source=ctx.createBufferSource();source.buffer=buf;const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;const gain=ctx.createGain();gain.gain.value=volume;source.connect(filter);filter.connect(gain);gain.connect(master);source.start(at);
   }
   noise(t,.48,460,.65,.095,.19);noise(t+.06,.38,1450,.7,.035,.13);
   [0.58,1.49,2.47,3.38].forEach((offset,i)=>{
    const a=t+offset,v=[.25,.23,.19,.15][i];
    // One consolidated leather shoe contact per step, without a separate toe click.
    noise(a,.19,240,.9,v*.95,.052);
    noise(a,.11,1120,.72,v*.52,.028);
    noise(a,.075,2100,.65,v*.22,.018);
    const echo=ctx.createOscillator(),g=ctx.createGain();
    echo.frequency.setValueAtTime(105,a);echo.frequency.exponentialRampToValueAtTime(65,a+.095);
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v*.12,a+.009);g.gain.exponentialRampToValueAtTime(.0001,a+.14);
    echo.connect(g);g.connect(master);echo.start(a);echo.stop(a+.15);
   });
   setTimeout(()=>ctx.close().catch(()=>{}),4200);
  }).catch(()=>ctx.close().catch(()=>{}));
 }catch(e){/* Audio is optional; entry remains available. */}
}
$('enter').onclick=()=>{playEntrySound();$('enter').disabled=true;$('entry').classList.add('opening');setTimeout(()=>go('premise'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:1350)};let premiseLeaving=false;document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(premiseLeaving)return;const dest=b.dataset.go;if(!$('premise').hidden&&dest!=='premise'){premiseLeaving=true;const page=$('premise');page.classList.remove('fade');page.getBoundingClientRect();page.classList.add('leaving');setTimeout(()=>{go(dest);page.classList.remove('leaving');premiseLeaving=false;},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1200);}else go(dest);});function openArchive(i){if($('record').open)$('record').close();logIndex=i;go('journal');log(i);$('logtitle').setAttribute('tabindex','-1');$('logtitle').focus({preventScroll:true});}function wrapArchive(button,i){const group=document.createElement('div');group.className='specimen-link-group';const link=document.createElement('button');link.type='button';link.className='archive-direct';link.textContent='연구 기록 ↗';link.setAttribute('aria-label',items[i].code+' 연구 기록 열람');link.onclick=()=>openArchive(i);group.append(button,link);return group;}function show(i){stopGrowth();current=(i+items.length)%items.length;const a=items[current];const specimenButton=$('dishes').children[current].firstElementChild;const cutout=getComputedStyle(specimenButton).getPropertyValue('--bench-cutout').trim();const opticalSource=cutout.match(/^url\(["']?(.*?)["']?\)$/);$('rimg').src=opticalSource?opticalSource[1]:a.image;const frame=getComputedStyle(specimenButton).backgroundImage;$('lens').style.backgroundImage=frame;$('rimg').alt=a.alt;$('rcode').textContent=a.code;$('rtitle').textContent=a.english;$('rname').textContent=a.name;$('rstage').textContent=a.day+' / '+a.stage+' / 발생 부위: '+a.site;$('rtext').textContent=a.record;$('rdetail').textContent=a.detail;$('counter').textContent=(current+1)+' / '+items.length;setZoom(false);seen.add(current);updateCompletion();$('progress').textContent='관찰 기록 '+seen.size+' / '+items.length;$('dishes').children[current].firstElementChild.classList.add('seen');$('specimen-index__grid').children[current].firstElementChild.classList.add('seen');if(!$('record').open)$('record').showModal();$('record').scrollTop=0}
const lensEl=$('lens');let px=0,py=0,gesture=null;
lensEl.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setZoom((level+1)%3);return;}const delta={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(delta&&level){e.preventDefault();panTo(px+delta[0],py+delta[1]);}});
window.addEventListener('resize',()=>{if($('record').open)panTo(px,py);});
function panTo(x,y){px=Math.max(-lensEl.clientWidth*(magnifications[level]-1),Math.min(0,x));py=Math.max(-lensEl.clientHeight*(magnifications[level]-1),Math.min(0,y));lensEl.style.setProperty('--pan-x',px+'px');lensEl.style.setProperty('--pan-y',py+'px');}
lensEl.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,px,py,wasZoomed:zoomed,moved:false};if(zoomed){lensEl.setPointerCapture(e.pointerId);lensEl.classList.add('dragging');}});
lensEl.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(gesture.wasZoomed&&gesture.moved)panTo(gesture.px+dx,gesture.py+dy);});
lensEl.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;lensEl.classList.remove('dragging');if(g.moved)return;const r=lensEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(level<2){setZoom(level+1,x,y);}else{panTo(px+r.width/2-x,py+r.height/2-y);}});
lensEl.addEventListener('pointercancel',()=>{gesture=null;lensEl.classList.remove('dragging');});
lensEl.addEventListener('pointerleave',()=>{if(gesture&&!gesture.wasZoomed)gesture=null;});


let finger=null;
lensEl.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){finger=null;lensEl.classList.remove('dragging');return;}
 const t=e.changedTouches[0];finger={id:t.identifier,x:t.clientX,y:t.clientY,px,py,wasZoomed:zoomed,moved:false};
 if(zoomed)lensEl.classList.add('dragging');
},{passive:true});
lensEl.addEventListener('touchmove',e=>{
 if(!finger)return;
 const t=Array.from(e.touches).find(t=>t.identifier===finger.id);
 if(e.touches.length!==1||!t){finger=null;lensEl.classList.remove('dragging');return;}
 const dx=t.clientX-finger.x,dy=t.clientY-finger.y;
 if(Math.hypot(dx,dy)>5)finger.moved=true;
 if(finger.wasZoomed&&finger.moved){if(e.cancelable)e.preventDefault();panTo(finger.px+dx,finger.py+dy);}
},{passive:false});
lensEl.addEventListener('touchend',e=>{
 const g=finger;finger=null;lensEl.classList.remove('dragging');
 if(!g||g.moved||e.touches.length)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
 if(e.cancelable)e.preventDefault();
 const r=lensEl.getBoundingClientRect(),x=t.clientX-r.left,y=t.clientY-r.top;
 if(level<2)setZoom(level+1,x,y);else panTo(px+r.width/2-x,py+r.height/2-y);
},{passive:false});
lensEl.addEventListener('touchcancel',()=>{finger=null;lensEl.classList.remove('dragging');},{passive:true});

function setZoom(v,x=lensEl.clientWidth/2,y=lensEl.clientHeight/2){const old=magnifications[level],next=Number(v);level=next;const scale=magnifications[level];const nx=x-(x-px)*scale/old,ny=y-(y-py)*scale/old;zoomed=level>0;lensEl.style.setProperty('--magnification',scale);lensEl.classList.toggle('zoom',zoomed);panTo(level?nx:0,level?ny:0);$('zoom').setAttribute('aria-pressed',String(zoomed));$('zoom').textContent='배율 × '+String(scale)+' / '+['1단계 확대','2단계 확대','전체 보기'][level];$('rdetail').hidden=!zoomed}function log(i){stopGrowth();logIndex=i;$("journal-exit").hidden=i!==items.length-1;if(!$("journal").hidden){archiveSeen.add(i);updateCompletion();}renderGrowth(0);const a=items[i];$('logday').textContent=a.code+' / FIELD OBSERVATION';$('logtitle').textContent=a.journalTitle;$('logsite').textContent='발생 부위: '+a.site+' · 독립 개체';$('loghypothesis').textContent=a.hypothesis;[...$('tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));$('journal-prev').disabled=i===0;$('journal-next').disabled=i===items.length-1;$('journal-prev').textContent=i>0?'← '+items[i-1].code+' 이전 개체':'← 이전 개체';$('journal-next').textContent=i<items.length-1?items[i+1].code+' 다음 개체 →':'다음 개체 →'}items.forEach((a,i)=>{const b=document.createElement('button');b.className='dish';b.setAttribute('aria-label',a.code+' '+a.name+' 관찰');const g=document.createElement('span');g.className='glass';const im=new Image();im.src=a.image;im.alt=a.alt;g.append(im);const l=document.createElement('span');l.className='label';l.textContent=a.code;b.append(g,l);b.onclick=()=>show(i);$('dishes').append(wrapArchive(b,i));const q=document.createElement('button');q.className='specimen-index__item';q.setAttribute('aria-label',a.code+' '+a.name+' 바로 관찰');const qi=new Image();qi.src=a.image;qi.alt=a.alt;const ql=document.createElement('span');ql.textContent=a.code+' · '+a.name;const qg=document.createElement('span');qg.className='specimen-index__glass';qg.append(qi);q.append(qg,ql);q.onclick=()=>show(i);$('specimen-index__grid').append(wrapArchive(q,i));const t=document.createElement('button');t.textContent=a.code;t.onclick=()=>log(i);$('tabs').append(t)});let growthTimer=null,growthStep=0;
function renderGrowth(step){growthStep=(step+3)%3;$('growth-photo').closest('figure').dataset.stage=String(growthStep);const photoFigure=$('growth-photo').closest('figure');const corners=[['br','bl','tr'],['bl','tr','br'],['tr','br','bl'],['br','tl','bl'],['tl','br','tr'],['bl','br','tl'],['tr','bl','br']];photoFigure.dataset.detailPosition=corners[logIndex][growthStep];photoFigure.style.setProperty('--detail-angle',(['bl','tr'].includes(photoFigure.dataset.detailPosition)?1:-1)*(3+(logIndex+growthStep)%3)+'deg');$('growth-photo').closest('figure').dataset.layout=['left','right','wide','left','wide','right','wide'][logIndex];const a=items[logIndex],entry=a.journalEntries[growthStep];$('growth-photo').src=growthImages[logIndex][growthStep];$('growth-photo').alt=a.code+' '+growthLabels[logIndex][growthStep];$('growth-caption').textContent=a.code+' / '+growthLabels[logIndex][growthStep];const detailArea=$('growth-details'),detailList=growthDetails[logIndex][growthStep];detailArea.replaceChildren();detailArea.hidden=!detailList.length;detailList.slice(0,1).forEach((item,i)=>{const panel=document.createElement('div');panel.className='growth__detail';const img=document.createElement('img');img.src=item.image;img.alt=a.code+' '+item.label+' 확대 기록';const label=document.createElement('span');label.textContent='DETAIL 0'+(i+1)+' / '+item.label;panel.append(img,label);detailArea.append(panel);});$('growth-date').textContent=entry[0];$('growth-description').textContent=entry[1].replace(/([.!?。])\s+/g,'$1\n');updateGrowthStatus();}
function updateGrowthStatus(){$('growth-status').textContent='0'+(growthStep+1)+' / 03 · '+(growthTimer===null?'정지':'재생 중');$('growth-play').disabled=growthTimer!==null;$('growth-pause').disabled=growthTimer===null;}
function stopGrowth(){if(growthTimer!==null){clearInterval(growthTimer);growthTimer=null;}updateGrowthStatus();}
function startGrowth(){if(growthTimer!==null)return;growthTimer=setInterval(()=>renderGrowth(growthStep+1),2000);updateGrowthStatus();}
$('growth-play').onclick=()=>{startGrowth();$('growth-pause').focus()};$('growth-pause').onclick=()=>{stopGrowth();$('growth-play').focus()};$('growth-prev').onclick=()=>{stopGrowth();renderGrowth(growthStep-1)};$('growth-next').onclick=()=>{stopGrowth();renderGrowth(growthStep+1)};document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGrowth()});
$('journal-prev').onclick=()=>{if(logIndex>0){log(logIndex-1);if($('journal-prev').disabled)$('journal-next').focus()}};$('journal-next').onclick=()=>{if(logIndex<items.length-1){log(logIndex+1);if($('journal-next').disabled)$('journal-prev').focus()}};log(0);$('logopen').onclick=()=>show(logIndex);$('record-journal').onclick=()=>openArchive(current);$('close').onclick=()=>$('record').close();$('zoom').onclick=()=>setZoom((level+1)%3);$('prev').onclick=()=>show(current-1);$('next').onclick=()=>show(current+1);

 }catch(error){document.getElementById('data-error').textContent='연구 데이터를 불러오지 못했습니다. 웹 서버에서 실행하고 research-data.json 파일을 확인해 주세요.';document.getElementById('enter').disabled=true;console.error(error);}
}
init();
