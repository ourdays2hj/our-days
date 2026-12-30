(()=>{
'use strict';
const space=document.querySelector('.workspace');
const windows=[...space.querySelectorAll(':scope > .window')];
const mobile=()=>matchMedia('(max-width:650px)').matches;
let z=100;
function focus(w){w.style.setProperty('--mz',++z);w.style.zIndex=z}
window.neroFocusWindow=focus;
function clamp(w){
 if(w.hidden||mobile()||w.classList.contains('maximized'))return;
 const bound=(n,max)=>Math.max(0,Math.min(n,Math.max(0,max)));
 w.style.left=bound(parseFloat(w.style.left)||0,space.clientWidth-w.offsetWidth)+'px';
 w.style.top=bound(parseFloat(w.style.top)||0,space.clientHeight-w.offsetHeight)+'px';
}
function open(w){
 if(!w)return;
 const first=!w.dataset.opened;
 w.hidden=false;
 if(first&&!mobile()){w.style.left=Math.max(0,(space.clientWidth-w.offsetWidth)/2)+'px';w.style.top=Math.max(0,(space.clientHeight-w.offsetHeight)/2)+'px'}
 w.dataset.opened='1';clamp(w);focus(w);
}
function close(w){w.hidden=true;w.classList.remove('maximized');delete w.dataset.opened}
function toggle(w){if(mobile())return;w.classList.toggle('maximized');clamp(w);focus(w)}
function drag(h,onStart,onMove){
 h.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('button,a,input')||mobile())return;
  const state=onStart();if(!state)return;
  e.preventDefault();h.setPointerCapture(e.pointerId);
  const x=e.clientX,y=e.clientY;
  function move(ev){onMove(state,ev.clientX-x,ev.clientY-y)}
  function end(){h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);h.removeEventListener('lostpointercapture',end)}
  h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);h.addEventListener('lostpointercapture',end);
 });
}
for(const w of windows){
 const h=w.querySelector('h2');h.querySelector('button')?.remove();
 const controls=document.createElement('span');controls.className='window-controls';
 for(const [label,title,fn] of [['_','최소화',()=>w.hidden=true],['□','최대화 / 복원',()=>toggle(w)],['×','닫기',()=>close(w)]]){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;controls.append(b);
 }
 h.append(controls);w.addEventListener('pointerdown',()=>focus(w));
 h.addEventListener('dblclick',e=>{if(!e.target.closest('button'))toggle(w)});
 drag(h,()=>w.classList.contains('maximized')?null:{x:w.offsetLeft,y:w.offsetTop},(s,x,y)=>{w.style.left=s.x+x+'px';w.style.top=s.y+y+'px';clamp(w)});
}
window.addEventListener('nero-desktop-open',e=>open(windows.find(w=>w.id===e.detail)));
window.addEventListener('nero-desktop-minimize',()=>{windows.forEach(w=>w.hidden=true);if(reader.open)reader.close()});
window.addEventListener('resize',()=>windows.forEach(clamp));

// Mobile title bars sit underneath the desktop menu bar. Provide an explicit
// return-to-desktop action alongside each app's list-level create button.
// Minimize in place: no navigation, reload or destruction of unsaved DOM.
function addMobileBack(bar,primary){
 if(!bar||!primary||bar.querySelector('.nd-mobile-back'))return;
 const b=document.createElement('button');
 b.type='button';b.className='nd-mobile-back';b.textContent='← 뒤로';
 b.title='메인 화면으로 돌아가기';b.setAttribute('aria-label','메인 화면으로 돌아가기');
 b.onclick=()=>window.dispatchEvent(new Event('nero-desktop-minimize'));
 bar.insertBefore(b,primary);
}
const memoHost=document.getElementById('memoApp'),diaryRoot=document.getElementById('today');
let observedDiaryHost=null;
function syncMobileBack(){
 const library=space.querySelector('#library .nw-top');
 addMobileBack(library,library?.querySelector('.nw-compose'));
 const gallery=space.querySelector('#gallery .gallery-top');
 addMobileBack(gallery,gallery?.querySelector('#galleryAdd'));
 const memo=memoHost?.querySelector('.m-top');
 // Do not add a second back button to memo read/edit screens (which have
 // their own list button and unsaved-change confirmation).
 if(memo?.querySelector('strong')?.textContent==='내 메모장')addMobileBack(memo,memo.querySelector('.m-primary'));
 const diaryHost=diaryRoot?.querySelector('.d-app');
 if(diaryHost&&diaryHost!==observedDiaryHost){
  if(observedDiaryHost)diaryObserver.disconnect();
  observedDiaryHost=diaryHost;diaryObserver.observe(diaryHost,{childList:true});
 }
 const diary=diaryHost?.querySelector('.d-top');
 if(diary?.querySelector('strong')?.textContent==='내 다이어리')addMobileBack(diary,diary.querySelector('.d-primary'));
}
const diaryObserver=new MutationObserver(syncMobileBack);
const mobileBackObserver=new MutationObserver(syncMobileBack);
if(memoHost)mobileBackObserver.observe(memoHost,{childList:true});
if(diaryRoot)mobileBackObserver.observe(diaryRoot,{childList:true});
syncMobileBack();

const reader=document.getElementById('reader'),heading=document.getElementById('readerHeading');
window.readerWindowReset=()=>{
 reader.classList.remove('reader-max');reader.style.removeProperty('left');reader.style.removeProperty('top');reader.style.removeProperty('margin');
 focus(reader);
};
reader.addEventListener('pointerdown',()=>focus(reader));
document.getElementById('readerMax').onclick=()=>{reader.classList.toggle('reader-max');focus(reader)};
document.getElementById('readerClose').onclick=()=>reader.close();
reader.addEventListener('close',()=>{document.getElementById('readerBody').replaceChildren();document.getElementById('readerActions').replaceChildren()});
drag(heading,()=>reader.classList.contains('reader-max')?null:reader.getBoundingClientRect(),(s,x,y)=>{
 reader.style.margin='0';reader.style.left=Math.max(0,Math.min(innerWidth-reader.offsetWidth,s.left+x))+'px';reader.style.top=Math.max(0,Math.min(innerHeight-reader.offsetHeight,s.top+y))+'px'
});
})();
