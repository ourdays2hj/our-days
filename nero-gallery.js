// Threaded photo reference gallery, using the legacy gallery document schema.
const PREFIX='nero-gallery-thread:v1:';
const MAX_PHOTOS=12;
const idOK=v=>typeof v==='string'&&v.length>0&&v.length<=200&&!v.includes('/');
// File inputs replace their FileList on each pick; maintain our own ordered queue.
const sameFile=(a,b)=>a.name===b.name&&a.size===b.size&&a.lastModified===b.lastModified&&a.type===b.type;
export function collectGalleryFiles(current,incoming,limit=MAX_PHOTOS){
 const kept=[...current],added=[];let duplicate=0,oversize=0,unsupported=0,overflow=0;
 for(const file of incoming){
  if(file.type&&!file.type.startsWith('image/')){unsupported++;continue}
  if(file.size>15000000){oversize++;continue}
  if(kept.some(other=>sameFile(other,file))){duplicate++;continue}
  if(kept.length>=limit){overflow++;continue}
  kept.push(file);added.push(file);
 }
 return {added,duplicate,oversize,unsupported,overflow};
}
export function reorderGalleryFiles(items,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return [...items];
 const next=[...items];next.splice(to,0,next.splice(from,1)[0]);return next;
}
const validImage=v=>typeof v==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
export function encodeGalleryRecord(record){
 const result=PREFIX+JSON.stringify(record);
 if(result.length>2000)throw Error('내용이 너무 길어요. 조금 줄여 주세요.');
 return result;
}
export function decodeGalleryRecord(value){
 if(typeof value!=='string'||!value.startsWith(PREFIX))return null;
 try{
  const d=JSON.parse(value.slice(PREFIX.length));
  if(d?.kind==='thread'&&typeof d.title==='string'&&d.title.trim()&&d.title.length<=120)return {kind:'thread',title:d.title};
  if(d?.kind==='post'&&idOK(d.threadId)&&typeof d.caption==='string'&&d.caption.length<=1400)return {kind:'post',threadId:d.threadId,caption:d.caption,appendVersion:Number.isSafeInteger(d.appendVersion)&&d.appendVersion>=0?d.appendVersion:0};
  if(d?.kind==='photo'&&idOK(d.threadId)&&idOK(d.postId)&&Number.isInteger(d.index)&&d.index>=0&&d.index<MAX_PHOTOS)return {kind:'photo',threadId:d.threadId,postId:d.postId,index:d.index};
 }catch{}
 return null;
}
export function organizeGallery(rows){
 // Incoming rows are newest-first; only a matching thread owner may attach records.
 const threads=new Map(),posts=new Map(),legacy=[],orphans=[];
 const decoded=rows.map(row=>({row,data:decodeGalleryRecord(row.text)}));
 for(const {row,data} of decoded){
  if(data?.kind==='thread'&&row.image==='')threads.set(row.id,{row,title:data.title,posts:[]});
  else if(!data&&validImage(row.image))legacy.push(row);
 }
 for(const {row,data} of [...decoded].reverse()){
  if(data?.kind!=='post'||row.image!=='')continue;
  const thread=threads.get(data.threadId);
  if(!thread||thread.row.uid!==row.uid)continue;
  const post={row,caption:data.caption,threadId:data.threadId,photos:[]};
  posts.set(row.id,post);thread.posts.push(post);
 }
 for(const {row,data} of decoded){
  if(data?.kind!=='photo'||!validImage(row.image))continue;
  const post=posts.get(data.postId);
  if(!post||post.threadId!==data.threadId||post.row.uid!==row.uid){orphans.push(row);continue}
  post.photos.push({row,index:data.index});
 }
 for(const post of posts.values())post.photos.sort((a,b)=>a.index-b.index||a.row.id.localeCompare(b.row.id));
 return {threads,legacy,orphans};
}
const create=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node};
const click=(text,fn,className)=>{const b=create('button',className,text);b.type='button';b.onclick=fn;return b};
const time=row=>{try{return row.createdAt?.toDate().toLocaleDateString('ko-KR')||''}catch{return ''}};
export function mountGalleryThreads(api){
 const root=api.root,$=id=>root.querySelector('#'+id),feed=$('galleryFeed'),scroll=$('galleryScroll'),form=$('galleryForm'),postForm=$('galleryPostForm'),add=$('galleryAdd'),sort=$('gallerySort'),back=$('galleryBack'),total=$('galleryTotal');
 const titleInput=form.elements.namedItem('title'),captionInput=postForm.elements.namedItem('caption'),photoInput=postForm.elements.namedItem('photos');
 let data=organizeGallery([]),selected=null,busy=false,loaded=false,photoQueue=[],photoSerial=0,dragPhoto=null,appendTarget=null;
 const photoAdd=$('galleryPhotoAdd'),photoCount=$('galleryPhotoCount'),photoHint=$('galleryPhotoHint'),photoMessage=$('galleryPhotoMessage'),selection=$('gallerySelection');
 let listScroll=0,openAfterSave=null;
 const photoLimit=()=>MAX_PHOTOS-(appendTarget?.startIndex||0);
 const owned=row=>row.uid===api.uid();
 function error(e){api.error(e)}
 function clearSelection(){
  photoQueue.forEach(item=>URL.revokeObjectURL(item.url));photoQueue=[];dragPhoto=null;photoInput.value='';photoMessage.textContent='';renderSelection();
 }
 function movePhoto(id,to,focusRole){
  if(busy)return;
  const from=photoQueue.findIndex(item=>item.id===id);if(from<0||to<0||to>=photoQueue.length||from===to)return;
  photoQueue=reorderGalleryFiles(photoQueue,from,to);renderSelection(id,focusRole);
  photoMessage.textContent=(from+1)+'번 사진을 '+(to+1)+'번 자리로 옮겼어요.';
 }
 function renderSelection(focusId,focusRole){
  selection.replaceChildren();photoCount.textContent=appendTarget?'기존 '+appendTarget.startIndex+'장 + 선택 '+photoQueue.length+'장 / '+MAX_PHOTOS+'장':photoQueue.length+' / '+MAX_PHOTOS+'장';
  photoHint.hidden=photoQueue.length<2;photoAdd.disabled=busy||photoQueue.length>=photoLimit();
  photoInput.disabled=photoAdd.disabled;
  for(const [i,item] of photoQueue.entries()){
   const card=create('div','ng-queue-card');card.draggable=!busy&&photoQueue.length>1;card.dataset.photoId=String(item.id);
   const thumb=create('div','ng-queue-thumb'),image=create('img'),order=create('span','ng-queue-index',String(i+1));
   image.src=item.url;image.alt=(i+1)+'번 사진';image.draggable=false;thumb.append(image,order);
   const controls=create('div','ng-queue-controls'),prev=click('←',()=>movePhoto(item.id,i-1,'prev'),'ng-queue-move'),next=click('→',()=>movePhoto(item.id,i+1,'next'),'ng-queue-move'),remove=click('×',()=>{
    if(busy)return;URL.revokeObjectURL(item.url);photoQueue=photoQueue.filter(x=>x.id!==item.id);photoMessage.textContent='사진을 제거했어요.';renderSelection();
   },'ng-queue-remove');
   prev.disabled=busy||i===0;next.disabled=busy||i===photoQueue.length-1;remove.disabled=busy;
   prev.dataset.role='prev';next.dataset.role='next';remove.dataset.role='remove';
   prev.setAttribute('aria-label',(i+1)+'번 사진 왼쪽으로 이동');next.setAttribute('aria-label',(i+1)+'번 사진 오른쪽으로 이동');remove.setAttribute('aria-label',(i+1)+'번 사진 제거');
   controls.append(prev,next,remove);card.append(thumb,controls);selection.append(card);
   card.addEventListener('dragstart',e=>{if(busy){e.preventDefault();return}dragPhoto=item.id;card.classList.add('ng-dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(item.id))});
   card.addEventListener('dragover',e=>{if(dragPhoto!==null&&dragPhoto!==item.id){e.preventDefault();e.dataTransfer.dropEffect='move';card.classList.add('ng-drop-target')}});
   card.addEventListener('dragleave',e=>{if(!card.contains(e.relatedTarget))card.classList.remove('ng-drop-target')});
   card.addEventListener('drop',e=>{if(dragPhoto===null)return;e.preventDefault();const id=dragPhoto;dragPhoto=null;movePhoto(id,i);card.classList.remove('ng-drop-target')});
   card.addEventListener('dragend',()=>{dragPhoto=null;selection.querySelectorAll('.ng-dragging,.ng-drop-target').forEach(node=>node.classList.remove('ng-dragging','ng-drop-target'))});
   if(focusId===item.id&&focusRole){const target=focusRole==='prev'?prev:next;requestAnimationFrame(()=>{(target.disabled?(focusRole==='prev'?next:prev):target).focus()})}
  }
 }
 photoAdd.onclick=()=>{if(!busy&&photoQueue.length<photoLimit())photoInput.click()};
 function showTitle(open){form.hidden=!open;add.setAttribute('aria-expanded',String(open));if(open){hidePost();titleInput.focus()}else form.reset()}
 function setComposerMode(target){
  appendTarget=target;
  $('galleryAppendNotice').hidden=!target;
  $('galleryAppendNotice').textContent=target?'기존 게시물에 사진을 이어서 추가합니다.':'';
  $('galleryCaptionLabel').hidden=!!target;captionInput.disabled=!!target;
  $('galleryPostSubmit').textContent=target?'사진 추가 저장':'게시물 추가';
  renderSelection();
 }
 function hidePost(){postForm.hidden=true;postForm.reset();setComposerMode(null);clearSelection();add.setAttribute('aria-expanded','false');$('galleryPostStatus').textContent=''}
 function showPost(post=null){
  if(busy||!data.threads.get(selected)||!owned(data.threads.get(selected).row))return;
  let target=null;
  if(post){
   const startIndex=post.photos.length?Math.max(...post.photos.map(p=>p.index))+1:0;
   if(startIndex>=MAX_PHOTOS)return;
   target={id:post.row.id,text:post.row.text,startIndex};
  }
  if(!postForm.hidden&&(appendTarget?.id||null)!==(target?.id||null)&&(photoQueue.length||captionInput.value.trim())){
   if(!confirm('작성 중인 게시물의 사진과 메모를 비우고 이동할까요?'))return;
   postForm.reset();clearSelection();
  }
  if(postForm.hidden||(appendTarget?.id||null)!==(target?.id||null))setComposerMode(target);
  postForm.hidden=false;add.setAttribute('aria-expanded','true');
  requestAnimationFrame(()=>{postForm.scrollIntoView({block:'end',behavior:'smooth'});(appendTarget?photoAdd:captionInput).focus({preventScroll:true})});
 }
 function setBusy(value){
  busy=value;
  for(const control of [...form.elements,...postForm.elements,add,back,sort])control.disabled=value;
  root.querySelectorAll('.ng-owner button,.ng-thread-title').forEach(b=>b.disabled=value);captionInput.disabled=value||!!appendTarget;renderSelection();
 }
 function openThread(id){
  if(busy)return;
  if(selected===null)listScroll=scroll.scrollTop;
  selected=id;showTitle(false);hidePost();draw();scroll.scrollTop=0;
 }
 function list(){
  if(busy)return;selected=null;openAfterSave=null;showTitle(false);hidePost();draw();scroll.scrollTop=listScroll;
 }
 add.onclick=()=>{
  if(busy||!api.ready())return;
  if(selected===null)showTitle(form.hidden);
  else if(postForm.hidden||appendTarget)showPost();else hidePost();
 };
 back.onclick=list;
 $('galleryCancel').onclick=()=>{if(!busy)showTitle(false)};
 $('galleryPostCancel').onclick=()=>{if(!busy)hidePost()};
 sort.onchange=()=>{draw();scroll.scrollTop=0};
 function meta(row){
  const m=create('div','ng-meta'),av=create('span','ng-avatar');
  av.append(api.avatar(row.avatar));m.append(av,create('strong','ng-author',row.nickname||'네로'),create('time','ng-date',time(row)));return m;
 }
 async function removeRows(rows,question){
  if(busy||!api.ready()||!confirm(question))return;
  setBusy(true);
  try{await api.remove(rows)}catch(e){error(e)}finally{setBusy(false);draw()}
 }
 function ownerButtons(row,edit,remove){
  if(!owned(row))return null;
  const actions=create('div','ng-owner');
  if(edit)actions.append(click('수정',edit));
  actions.append(click('삭제',remove));return actions;
 }
 function editRecord(row,record,key,label){
  if(busy||!api.ready())return;
  const dialog=create('dialog','ng-edit-dialog'),editor=create('form'),heading=create('h2','',label);
  const input=create(key==='title'?'input':'textarea');input.value=record[key];input.maxLength=key==='title'?120:1400;input.required=key==='title';input.setAttribute('aria-label',label);
  const controls=create('div','ng-edit-controls'),cancel=click('취소',()=>dialog.close()),save=create('button','','저장');save.type='submit';
  controls.append(cancel,save);editor.append(heading,input,controls);dialog.append(editor);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  editor.onsubmit=async e=>{
   e.preventDefault();const value=input.value.trim();if(key==='title'&&!value)return;
   save.disabled=cancel.disabled=true;input.disabled=true;
   try{await api.edit(row,{...record,[key]:value});dialog.close()}catch(e){error(e);save.disabled=cancel.disabled=input.disabled=false}
  };
  dialog.showModal();input.focus();
 }
 function photoRail(photos){
  const wrap=create('div','ng-rail-wrap'),strip=create('div','ng-photo-rail'+(photos.length===1?' ng-single':''));
  strip.tabIndex=0;strip.setAttribute('aria-label','사진 '+photos.length+'장. 좌우로 스크롤할 수 있습니다.');
  photos.forEach((photo,index)=>{
   const button=click('',()=>showViewer(photos,index),'ng-photo'),image=create('img');
   image.src=photo.image;image.alt='참고사진 '+(index+1);image.loading='lazy';image.decoding='async';button.setAttribute('aria-label','사진 '+(index+1)+' 확대');
   button.append(image);strip.append(button);
  });
  wrap.append(strip);
  if(photos.length>2){
   const controls=create('div','ng-rail-controls'),prev=click('‹',()=>move(-1),'ng-rail-arrow'),next=click('›',()=>move(1),'ng-rail-arrow'),count=create('span','ng-rail-count',photos.length+'장');
   prev.setAttribute('aria-label','이전 사진');next.setAttribute('aria-label','다음 사진');
   function move(dir){const tile=strip.firstElementChild;strip.scrollBy({left:dir*(tile.getBoundingClientRect().width+(parseFloat(getComputedStyle(strip).columnGap)||0))*2,behavior:'smooth'})}
   function sync(){prev.disabled=strip.scrollLeft<2;next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2}
   controls.append(prev,count,next);wrap.append(controls);
   strip.addEventListener('scroll',sync,{passive:true});requestAnimationFrame(sync);
   if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(sync);observer.observe(strip);railObservers.push(observer)}
  }
  return wrap;
 }
 let railObservers=[];
 function showViewer(photos,index){
  const dialog=create('dialog','ng-viewer'),bar=create('div','ng-viewer-bar'),count=create('span'),close=click('×',()=>dialog.close(),'ng-viewer-close');
  close.setAttribute('aria-label','사진 닫기');bar.append(count,close);
  const stage=create('div','ng-viewer-stage'),image=create('img'),prev=click('‹',()=>move(-1),'ng-viewer-arrow'),next=click('›',()=>move(1),'ng-viewer-arrow');
  prev.setAttribute('aria-label','이전 사진');next.setAttribute('aria-label','다음 사진');stage.append(prev,image,next);dialog.append(bar,stage);
  function update(){image.src=photos[index].image;image.alt='참고사진 '+(index+1)+' / '+photos.length;count.textContent=(index+1)+' / '+photos.length;prev.disabled=index===0;next.disabled=index===photos.length-1;prev.hidden=next.hidden=photos.length===1}
  function move(dir){const n=index+dir;if(n<0||n>=photos.length)return;index=n;update()}
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(-1)}else if(e.key==='ArrowRight'){e.preventDefault();move(1)}});
  let startX=null,startY=null;
  stage.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX;startY=e.changedTouches[0].clientY},{passive:true});
  stage.addEventListener('touchend',e=>{if(startX===null)return;const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);startX=startY=null},{passive:true});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);update();dialog.showModal();close.focus();
 }
 function threadCard(thread){
  const node=create('article','ng-thread-card');
  const title=click(thread.title,()=>openThread(thread.row.id),'ng-thread-title');
  const counts=thread.posts.reduce((n,p)=>n+p.photos.length,0);
  node.append(title,create('div','ng-thread-count',thread.posts.length+'개 게시물 · 사진 '+counts+'장'));
  const first=thread.posts.find(p=>p.photos.length);
  if(first)node.append(photoRail(first.photos.map(p=>p.row)));
  return node;
 }
 function detail(thread){
  const heading=create('article','ng-thread-head');
  const h=create('h1','',thread.title);heading.append(meta(thread.row),h);
  const actions=ownerButtons(thread.row,()=>editRecord(thread.row,{kind:'thread',title:thread.title},'title','타래 제목 수정'),()=>removeRows([thread.row,...thread.posts.flatMap(p=>[p.row,...p.photos.map(x=>x.row)])],'이 타래와 안에 있는 게시물, 사진을 모두 삭제할까요?'));
  if(actions)heading.append(actions);
  const timeline=create('div','ng-timeline');feed.append(heading,timeline);
  for(const post of thread.posts){
   const article=create('article','ng-post'),details=create('div','ng-post-body');article.dataset.postId=post.row.id;
   const avatar=create('div','ng-post-avatar ng-avatar');avatar.append(api.avatar(post.row.avatar));
   const head=create('div','ng-post-meta');head.append(create('strong','',post.row.nickname||'네로'),create('time','ng-date',time(post.row)));
   const owner=ownerButtons(post.row,()=>editRecord(post.row,{kind:'post',threadId:thread.row.id,caption:post.caption},'caption','게시물 내용 수정'),()=>removeRows([post.row,...post.photos.map(p=>p.row)],'이 게시물과 사진을 삭제할까요?'));
   if(owner){if(api.appendPhotos&&post.photos.length<MAX_PHOTOS)owner.prepend(click('사진 추가',()=>showPost(post),'ng-post-append'));head.append(owner);}
   details.append(head);
   if(post.caption)details.append(create('p','ng-caption',post.caption));
   if(post.photos.length)details.append(photoRail(post.photos.map(p=>p.row)));
   article.append(avatar,details);timeline.append(article);
  }
  if(!thread.posts.length)timeline.append(create('p','ng-empty','아직 게시물이 없어요.'));
  if(owned(thread.row))feed.append(click('＋ 다른 게시물 추가',()=>showPost(),'ng-add-post'));
 }
 function legacyBlock(rows,heading){
  if(!rows.length)return null;
  const section=create('section','ng-legacy');section.append(create('h3','',heading));
  const grid=create('div','ng-legacy-grid');
  rows.forEach((row,index)=>{
   const cell=create('div','ng-legacy-cell'),button=click('',()=>showViewer(rows,index),'ng-legacy-photo'),im=create('img');im.src=row.image;im.alt='기존 참고사진';im.loading='lazy';button.append(im);cell.append(button);
   if(owned(row))cell.append(click('삭제',()=>removeRows([row],'이 사진을 삭제할까요?'),'ng-legacy-delete'));
   if(row.text&&!decodeGalleryRecord(row.text))cell.append(create('p','ng-legacy-caption',row.text));
   grid.append(cell);
  });section.append(grid);return section;
 }
 function draw(){
  railObservers.forEach(o=>o.disconnect());railObservers=[];
  const thread=data.threads.get(selected);
  const detailOpen=selected!==null;
  root.classList.toggle('ng-detail',detailOpen);
  back.hidden=!detailOpen;sort.hidden=detailOpen;
  add.textContent=detailOpen?'＋ 게시물 추가':'＋ 새 타래';
  add.hidden=detailOpen&&!!thread&&!owned(thread.row);
  total.textContent=detailOpen?(thread?thread.posts.length+'개 게시물':''):'타래 '+data.threads.size+'개';
  feed.replaceChildren();
  if(detailOpen){
   if(thread){detail(thread);return}
   if(!loaded||openAfterSave===selected){feed.append(create('p','ng-empty','타래를 불러오는 중…'));return}
   selected=null;hidePost();draw();return;
  }
  const threads=[...data.threads.values()];if(sort.value==='oldest')threads.reverse();
  threads.forEach(t=>feed.append(threadCard(t)));
  for(const block of [legacyBlock(data.legacy,'기존 참고사진'),legacyBlock(data.orphans,'연결되지 않은 사진')])if(block)feed.append(block);
  if(!threads.length&&!data.legacy.length&&!data.orphans.length)feed.append(create('p','ng-empty',loaded?'아직 타래가 없어요. 새 타래를 만들어 사진을 모아 보세요.':'사진을 불러오는 중…'));
 }
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||!api.ready())return;
  const title=titleInput.value.trim();if(!title)return;
  setBusy(true);$('galleryUploadStatus').textContent='저장 중…';
  try{const id=await api.createThread(title);openAfterSave=data.threads.has(id)?null:id;selected=id;showTitle(false);draw();scroll.scrollTop=0}
  catch(e){error(e)}finally{$('galleryUploadStatus').textContent='';setBusy(false)}
 };
 photoInput.onchange=()=>{
  const files=[...photoInput.files];photoInput.value='';
  if(busy||!files.length)return;
  const result=collectGalleryFiles(photoQueue.map(item=>item.file),files,photoLimit());
  for(const file of result.added)photoQueue.push({id:++photoSerial,file,url:URL.createObjectURL(file)});
  const messages=[];
  if(result.duplicate)messages.push('이미 선택한 사진 '+result.duplicate+'장은 제외했어요.');
  if(result.oversize)messages.push('15MB를 초과한 사진 '+result.oversize+'장은 제외했어요.');
  if(result.unsupported)messages.push('이미지가 아닌 파일 '+result.unsupported+'개는 제외했어요.');
  if(result.overflow)messages.push('한 게시물에는 최대 12장까지 추가할 수 있어요.');
  photoMessage.textContent=messages.join(' ');renderSelection();
 };
 postForm.onsubmit=async e=>{
  e.preventDefault();if(busy||!api.ready()||!selected)return;
  const threadId=selected,caption=captionInput.value.trim(),files=photoQueue.map(item=>item.file),target=appendTarget;
  if(!files.length){$('galleryPostStatus').textContent='사진을 선택해 주세요.';return}
  setBusy(true);
  try{
   const images=[];
   for(const file of files){$('galleryPostStatus').textContent='사진 준비 '+(images.length+1)+'/'+files.length;images.push(await api.compress(file))}
   $('galleryPostStatus').textContent='저장 중…';if(target)await api.appendPhotos(threadId,target,images);else await api.createPost(threadId,caption,images);
   hidePost();draw();requestAnimationFrame(()=>{if(target){const article=[...feed.querySelectorAll('.ng-post')].find(node=>node.dataset.postId===target.id);if(article){article.scrollIntoView({block:'nearest'});return}}scroll.scrollTop=scroll.scrollHeight});
  }catch(e){error(e);$('galleryPostStatus').textContent='다시 시도해 주세요.'}finally{setBusy(false)}
 };
 renderSelection();draw();
 return {rows(rows){loaded=true;data=organizeGallery(rows);if(openAfterSave&&data.threads.has(openAfterSave))openAfterSave=null;draw()}};
}
