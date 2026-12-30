/* Local, opt-in proofreading for the Nero rich-text editor.
   Highlights are paint-only; they never enter saved/exported manuscript HTML. */
(function(){
'use strict';
const editor=document.getElementById('body'), panel=document.getElementById('nero-spell-panel');
const toggle=document.getElementById('nero-spell-toggle'), scroller=editor.closest('.editor-scroll');
const el=id=>document.getElementById('nero-spell-'+id);
const block=new Set(['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','UL','OL','LI','TABLE','TR','TD','TH','THEAD','TBODY','SECTION','ARTICLE','PRE']);
const cuts=new Set(['BR','HR','IMG','VIDEO','IFRAME','SCRIPT','STYLE']);
let active=false,errors=[],index=0,groups=[],history=[],future=[],frame=0;
const nativeHighlights=!!(window.CSS&&CSS.highlights&&window.Highlight);
const layer=el('overlay');
function gather(){
 const result=[];let nodes=[];
 const flush=()=>{if(nodes.length){result.push({nodes,text:nodes.map(n=>n.data).join('')});nodes=[]}};
 const visit=node=>{
  if(node.nodeType===Node.TEXT_NODE){if(node.data)nodes.push(node);return}
  if(node.nodeType!==Node.ELEMENT_NODE)return;
  if(cuts.has(node.tagName)||node.getAttribute('contenteditable')==='false'){flush();return}
  const boundary=block.has(node.tagName);if(boundary)flush();for(const child of node.childNodes)visit(child);if(boundary)flush();
 };
 for(const child of editor.childNodes)visit(child);flush();return result;
}
function getRange(e){
 const r=document.createRange();let p=0,start=false;
 for(const n of e.group.nodes){
  if(!editor.contains(n))return null;
  const a=p,b=p+n.length;
  if(!start&&e.start<b){r.setStart(n,e.start-a);start=true}
  if(start&&e.end<=b){r.setEnd(n,e.end-a);return r}
  p=b;
 }
 return null;
}
function pending(){return errors.filter(e=>e.state==='pending')}
function current(){return errors[index]?.state==='pending'?errors[index]:null}
function clearPaint(){if(nativeHighlights){CSS.highlights.delete('nero-spelling');CSS.highlights.delete('nero-spelling-current')}layer.replaceChildren()}
function draw(){
 clearPaint();if(!active)return;
 const all=pending(),cur=current();
 if(nativeHighlights){
  const ranges=all.filter(e=>e!==cur).map(getRange).filter(Boolean);
  CSS.highlights.set('nero-spelling',new Highlight(...ranges));
  const r=cur&&getRange(cur);if(r)CSS.highlights.set('nero-spelling-current',new Highlight(r));
 }else{
  const box=scroller.getBoundingClientRect(),frag=document.createDocumentFragment();
  for(const e of all){const r=getRange(e);if(!r)continue;for(const rect of r.getClientRects()){
   const left=Math.max(box.left,rect.left),top=Math.max(box.top,rect.top),right=Math.min(box.right,rect.right),bottom=Math.min(box.bottom,rect.bottom);
   if(right<=left||bottom<=top)continue;
   const mark=document.createElement('span');mark.className=e===cur?'current':'';
   Object.assign(mark.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});frag.append(mark);
  }}
  layer.append(frag);
 }
}
function schedule(){if(!nativeHighlights&&active&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
function scrollCurrent(){
 const e=current(),r=e&&getRange(e);if(!r)return;
 const target=r.getBoundingClientRect(),view=scroller.getBoundingClientRect();
 if(target.top<view.top+20||target.bottom>view.bottom-20)scroller.scrollTop+=target.top-view.top-(view.height-target.height)/2;
 schedule();
}
function appendPreview(node,e,replacement){
 const text=e.group.text;
 // Find a nearby sentence boundary without splitting long novels into enormous previews.
 let a=e.start,b=e.end;
 while(a>0&&e.start-a<85&&!/[.!?。！？\n]/.test(text[a-1]))a--;
 while(b<text.length&&b-e.end<85){if(/[.!?。！？\n]/.test(text[b++]))break;}
 const mark=document.createElement('strong');mark.className=replacement?'after':'before';mark.textContent=replacement?e.after:e.before;
 node.replaceChildren(document.createTextNode((a>0&&!/[.!?。！？\n]/.test(text[a-1])?'…':'')+text.slice(a,e.start)),mark,document.createTextNode(text.slice(e.end,b)+(b<text.length&&!/[.!?。！？\n]/.test(text[b-1])?'…':'')));
}
function render(scroll=true){
 const e=current(),left=pending().length,fixed=errors.filter(x=>x.state==='fixed').length,skipped=errors.filter(x=>x.state==='skipped').length;
 el('progress').textContent=e?(index+1)+' / '+errors.length:errors.length+' / '+errors.length;
 el('bar').style.width=(errors.length?(fixed+skipped)/errors.length*100:100)+'%';
 el('counts').textContent='교정 '+fixed+'개 · 건너뜀 '+skipped+'개 · 남은 '+left+'개';
 el('detail').hidden=!e;el('controls').hidden=!e;el('empty').hidden=!!e;
 if(e){
  el('before').textContent=e.before;el('after').textContent=e.after;el('reason').textContent=e.reason;
  appendPreview(el('original'),e,false);appendPreview(el('suggested'),e,true);
  el('prev').disabled=!errors.slice(0,index).some(x=>x.state==='pending');
  el('next').disabled=!errors.slice(index+1).some(x=>x.state==='pending');
 }else el('empty-text').textContent=errors.length?'모든 교정 제안을 확인했어요.':'등록된 규칙에서 발견된 교정 제안이 없어요.';
 panel.querySelector('.spell-content').scrollTop=0;draw();if(scroll&&e)requestAnimationFrame(scrollCurrent);
}
function close(){
 if(!active)return;active=false;observer.disconnect();clearPaint();
 if(frame){cancelAnimationFrame(frame);frame=0}
 panel.hidden=true;toggle.setAttribute('aria-pressed','false');toggle.textContent='맞춤법 검사';
 groups=[];errors=[];index=0;
}
function start(){
 if(editor.hidden)return;
 if(active)close();
 if(!window.NeroSpellRules){alert('검사 규칙을 불러오지 못했어요. 페이지를 새로고침해 주세요.');return}
 groups=gather();errors=[];
 for(const group of groups)for(const e of NeroSpellRules.scan(group.text))errors.push({...e,group,state:'pending'});
 active=true;index=0;panel.hidden=false;toggle.setAttribute('aria-pressed','true');toggle.textContent='검사 종료';
 observer.observe(editor,{characterData:true,childList:true,subtree:true});render();
}
function move(direction){
 for(let n=index+direction;n>=0&&n<errors.length;n+=direction)if(errors[n].state==='pending'){index=n;render();return}
}
function advance(){
 const next=errors.findIndex((e,i)=>i>index&&e.state==='pending');
 index=next>=0?next:errors.findIndex(e=>e.state==='pending');
 render();
}
// Distribute the correction over existing text nodes using an LCS edit alignment.
// Unchanged letters stay in their original nodes (including bold, links and color).
function replace(e){
 const a=e.before,b=e.after,owners=[];let pos=0;
 for(const node of e.group.nodes){for(let j=0;j<node.length;j++,pos++)if(pos>=e.start&&pos<e.end)owners.push({node,offset:j});}
 if(owners.length!==a.length||e.group.nodes.map(n=>n.data).join('')!==e.group.text||e.group.text.slice(e.start,e.end)!==a)return false;
 const dp=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 const chunks=new Map();for(const x of owners)if(!chunks.has(x.node))chunks.set(x.node,{start:x.offset,end:x.offset+1,value:''});else chunks.get(x.node).end=x.offset+1;
 let i=0,j=0;
 while(i<a.length||j<b.length){
  if(i<a.length&&j<b.length&&a[i]===b[j]){chunks.get(owners[i].node).value+=b[j];i++;j++;}
  else if(i<a.length&&j<b.length&&dp[i+1][j]===dp[i][j+1]){chunks.get(owners[i].node).value+=b[j];i++;j++;}
  else if(j<b.length&&(i===a.length||dp[i][j+1]>=dp[i+1][j])){chunks.get(owners[Math.max(0,Math.min(i-1,a.length-1))].node).value+=b[j++];}
  else i++;
 }
 for(const [node,c] of chunks)node.replaceData(c.start,c.end-c.start,c.value);
 const delta=b.length-a.length;
 e.group.text=e.group.text.slice(0,e.start)+b+e.group.text.slice(e.end);
 for(const other of errors)if(other!==e&&other.group===e.group&&other.start>=e.end){other.start+=delta;other.end+=delta}
 return true;
}
function apply(){
 const e=current();if(!e)return;
 const before=editor.innerHTML;
 if(!replace(e)){close();el('notice').textContent='본문이 변경되었어요. 다시 검사해 주세요.';return;}
 observer.takeRecords();history.push({before,after:editor.innerHTML});while(history.length>1&&(history.length>100||history.reduce((n,h)=>n+h.before.length+h.after.length,0)>4000000))history.shift();future=[];
 // Notify existing dirty-state, count and autosave through its normal input listener.
 editor.dispatchEvent(new Event('input',{bubbles:true}));e.state='fixed';advance();
}
function undo(direction){
 const source=direction==='undo'?history:future,dest=direction==='undo'?future:history,h=source[source.length-1];
 if(!h||editor.innerHTML!==(direction==='undo'?h.after:h.before))return false;
 close();editor.innerHTML=direction==='undo'?h.before:h.after;source.pop();dest.push(h);
 editor.dispatchEvent(new Event('input',{bubbles:true}));return true;
}
const observer=new MutationObserver(()=>{if(active){close();el('notice').textContent='본문이 변경되어 검사를 종료했어요. 다시 검사해 주세요.'}});
toggle.addEventListener('click',()=>{el('notice').textContent='';if(active)close();else start()});
el('close').addEventListener('click',close);el('finish').addEventListener('click',close);el('again').addEventListener('click',start);
el('apply').addEventListener('click',apply);el('skip').addEventListener('click',()=>{const e=current();if(e){e.state='skipped';advance()}});
el('prev').addEventListener('click',()=>move(-1));el('next').addEventListener('click',()=>move(1));
// A click on an existing red underline opens that specific suggestion.
editor.addEventListener('click',event=>{
 if(!active||event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||event.detail>1)return;
 const selection=window.getSelection?.();if(selection&&!selection.isCollapsed)return;
 for(let i=0;i<errors.length;i++){
  const e=errors[i];if(e.state!=='pending')continue;
  const r=getRange(e);if(!r)continue;
  if(Array.from(r.getClientRects()).some(b=>event.clientX>=b.left&&event.clientX<=b.right&&event.clientY>=b.top&&event.clientY<=b.bottom)){
   index=i;render(false);return;
  }
 }
});
scroller.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){close();e.preventDefault();toggle.focus()}});
window.NeroSpellcheck={close,undo,reset(){close();history=[];future=[];el('notice').textContent=''}};
})();
