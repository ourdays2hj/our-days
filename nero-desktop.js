(()=>{
'use strict';
const preview=!!window.NERO_DESKTOP_PREVIEW;
function start(uid,sync=null,noteSync=null){
 if(document.getElementById('nd-desktop'))return;
 const root=document.createElement('div');root.id='nd-desktop';
 const folderItems=[['today','다이어리'],['library','글'],['gallery','참고사진'],['memo','메모장']];
 const allApps=[...folderItems,['neroIntro','자기소개']];
 const sidebarItems=[['photos','Photos'],['today','Diary'],['library','Writing'],['gallery','Gallery'],['memo','Memo']];
 const dockArt={
  folder:'<span class="nd-art-folder-back"></span><span class="nd-art-folder-front"></span>',
  diary:'<span class="nd-art-diary-pages"></span><span class="nd-art-diary-cover"><span class="nd-art-diary-heart">♥</span></span><span class="nd-art-diary-strap"></span>',
  writing:'<span class="nd-art-paper"><span class="nd-art-paper-lines"></span></span><span class="nd-art-pen"></span>',
  memo:'<span class="nd-art-memo-pad"><span class="nd-art-memo-lines"></span></span><span class="nd-art-memo-rings"></span>',
  camera:'<span class="nd-art-camera-body"></span><span class="nd-art-camera-shutter"></span><span class="nd-art-camera-flash"></span><span class="nd-art-camera-lens"></span>',
  gallery:'<span class="nd-art-photo-back"></span><span class="nd-art-photo-front"><span class="nd-art-photo-scene"></span></span>'
 };
 const tile=(id,label,art,color)=>'<button type="button" data-action="'+id+'" aria-label="'+label+'"><span class="nd-tile" style="--tile:'+color+'"><span class="nd-dock-art nd-dock-art-'+art+'" aria-hidden="true">'+dockArt[art]+'</span></span></button>';
 const header=title=>'<div class="nd-title"><span>'+title+'</span><span class="nd-controls"><button type="button" data-close aria-label="창 닫기">×</button></span></div>';
 const photo=(id,title,className,main=false)=>'<section class="nd-window '+className+'" data-window="'+id+'">'+header(title)+'<div class="nd-photoarea"><img alt="" hidden><button class="nd-upload" type="button" data-pick="'+id+'"><b>＋</b><span>사진 추가</span></button></div><div class="nd-photofoot"><button type="button" data-remove="'+id+'">삭제</button>'+(main?'<button class="nd-camera" type="button" data-pick="'+id+'" aria-label="사진 선택">▣</button>':'')+'<button type="button" data-pick="'+id+'">교체</button></div></section>';
 const mainPhoto=()=>'<section class="nd-window nd-mainphoto nd-main-fixed" data-window="main"><div class="nd-title"><span>Photo album</span></div><div class="nd-main-art">'+
 '<img class="nd-main-image" src="nero-main-drop.webp" width="1672" height="941" alt="Nero Drop collage" draggable="false">'+
 '<button type="button" class="nd-art-shortcut nd-art-camera" data-action="gallery" aria-label="참고사진 열기" title="참고사진"><svg class="nd-art-outline" viewBox="92 309 326 269" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M 104 415 Q 94 392 116 382 L 148 373 L 147 366 Q 147 360 154 358 L 206 344 Q 216 341 218 352 L 219 357 L 323 321 Q 346 313 356 336 L 405 479 Q 412 500 390 508 L 165 568 Q 145 573 138 553 L 115 475 Q 107 475 105 466 L 97 440 Q 94 434 105 431 Z" vector-effect="non-scaling-stroke"/></svg><span class="nd-art-cursor" aria-hidden="true"></span></button>'+
 '<button type="button" class="nd-art-shortcut nd-art-folder" data-action="library" aria-label="글 목록 열기" title="글"><svg class="nd-art-outline" viewBox="955 148 262 218" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M 969 286 L 999 189 Q 1004 177 1016 179 L 1021 169 Q 1026 156 1040 160 L 1090 174 Q 1106 179 1108 195 L 1191 222 Q 1209 229 1203 247 L 1169 340 Q 1162 360 1142 355 L 982 310 Q 960 305 969 286 Z" vector-effect="non-scaling-stroke"/></svg><span class="nd-art-cursor" aria-hidden="true"></span></button>'+
 '<button type="button" class="nd-art-shortcut nd-art-notepad" data-action="memo" aria-label="메모장 열기" title="메모장"><svg class="nd-art-outline" viewBox="1202 131 351 301" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M 1213 341 L 1267 160 Q 1272 141 1292 143 L 1526 209 Q 1543 214 1537 231 L 1484 406 Q 1480 423 1462 421 L 1228 366 Q 1206 360 1213 341 Z" vector-effect="non-scaling-stroke"/></svg><span class="nd-art-cursor" aria-hidden="true"></span></button>'+
 '<button type="button" class="nd-art-shortcut nd-art-intro-card" data-action="neroIntro" aria-label="Nero Drop 자기소개 열기"><span class="nd-art-cursor" aria-hidden="true"></span></button>'+
 '<div class="nd-art-player" aria-label="Mine · Bazzi 음악 플레이어">'+
 '<img class="nd-art-cover" src="nero-mine-cover.webp" alt="Mine 앨범 커버" draggable="false">'+
 '<div class="nd-art-track"><strong>Mine</strong><span>Bazzi</span></div>'+
 '<div class="nd-art-controls"><button type="button" data-player="previous" aria-label="이전 곡" title="이전 곡"><span class="nd-art-prev" aria-hidden="true"></span></button><button type="button" data-player="toggle" aria-label="재생" aria-pressed="false" title="재생"><span class="nd-art-play" aria-hidden="true"></span></button><button type="button" data-player="next" aria-label="다음 곡" title="다음 곡"><span class="nd-art-next" aria-hidden="true"></span></button></div>'+
 '<input class="nd-art-seek" aria-label="재생 위치" type="range" min="0" max="135" step="0.1" value="0" title="재생 위치">'+
 '</div><div class="nd-art-tape" aria-hidden="true"></div>'+
 '<div class="nd-art-wave nd-art-ecg" aria-hidden="true"><svg viewBox="73 615 339 154" preserveAspectRatio="none" focusable="false"><defs><clipPath id="nd-ecg-clip"><rect x="105" y="652" width="275" height="78" rx="15"/></clipPath><linearGradient id="nd-ecg-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2dafa"/><stop offset="1" stop-color="#cadaf5"/></linearGradient></defs><path d="M 122 654 L 347 626 Q 386 621 399 662 Q 409 707 370 724 L 134 755 Q 92 761 84 719 Q 73 673 122 654 Z" fill="url(#nd-ecg-fill)"/><g transform="rotate(-6 242 691)" clip-path="url(#nd-ecg-clip)"><path class="nd-ecg-trace nd-ecg-left" d="M 102 691 H 122 Q 128 682 134 691 H 143 L 148 700 L 155 661 L 162 720 L 169 691 H 178 Q 190 681 199 691 H 231" vector-effect="non-scaling-stroke"/><path class="nd-ecg-trace nd-ecg-right" d="M 253 691 H 275 Q 282 685 288 691 H 295 L 300 699 L 307 669 L 314 712 L 321 691 H 331 Q 340 683 350 691 H 382" vector-effect="non-scaling-stroke"/><path class="nd-ecg-heart" d="M242 711 C236 706 216 694 216 681 C216 665 234 661 242 675 C250 661 268 665 268 681 C268 694 248 706 242 711 Z" /></g></svg></div>'+
 '<audio id="nd-main-audio" preload="none" src="nero-mine.mp3"></audio>'+
 '</div></section>';
 root.innerHTML='<header class="nd-menubar"><span class="nd-brand">(ෆ˙ᵕ˙ෆ)♡</span><button data-action="apps">File</button><div class="nd-linkmenu nd-viewmenu"><button type="button" data-action="view" aria-expanded="false" aria-controls="nd-view-options">View</button><nav id="nd-view-options" class="nd-links nd-view-options" aria-label="화면 보기" hidden><button type="button" data-action="show-desktop">Show Desktop</button><button type="button" data-action="reset">Default Layout</button></nav></div><div class="nd-linkmenu"><button type="button" data-action="link" aria-expanded="false" aria-controls="nd-links">Link</button><nav id="nd-links" class="nd-links" aria-label="외부 링크" hidden><a href="https://x.com/neronothin_" target="_blank" rel="noopener noreferrer">X <span aria-hidden="true">↗</span></a><a href="https://www.postype.com/@remnantsadrift" target="_blank" rel="noopener noreferrer">Postype <span aria-hidden="true">↗</span></a><a href="https://spin-spin.com/nero_2hj?v=1798609280573" target="_blank" rel="noopener noreferrer">spin-spin <span aria-hidden="true">↗</span></a></nav></div><span class="nd-status"><span>◒</span><button type="button" id="nd-time" data-action="calendar-widget" title="달력 앞으로 가져오기" aria-label="달력 앞으로 가져오기"></button><button data-action="logout">'+(preview?'Preview':'로그아웃')+'</button></span></header>'+
 '<div class="nd-stage">'+
 '<section class="nd-window nd-files" data-window="files">'+header('remnants adrift / folders')+'<div class="nd-filebody"><div class="nd-sidebar"><b>폴더</b>'+sidebarItems.map(([id,label])=>'<button type="button" data-action="'+id+'"><span class="nd-sidebar-folder" aria-hidden="true"></span><span>'+label+'</span></button>').join('')+'</div><div class="nd-foldergrid">'+folderItems.map(([id,label])=>'<button data-action="'+id+'"><i class="nd-folder"></i>'+label+'</button>').join('')+'</div></div></section>'+
 mainPhoto()+photo('a','snapshot 01','nd-shot nd-shot-a')+photo('b','snapshot 02','nd-shot nd-shot-b')+photo('c','snapshot 03','nd-shot nd-shot-c')+
 '<section class="nd-window nd-note" data-window="note">'+header('Memo')+'<textarea maxlength="180000" aria-label="바탕화면 메모" placeholder="Leave a little note…"></textarea></section><section class="nd-window nd-smallcal" data-window="calendar-widget" tabindex="0" role="group" aria-label="달력 위젯" title="클릭하거나 끌어서 이동"><b id="nd-month"></b><div class="nd-calgrid"></div></section>'+
 '<img class="nd-sticker nd-stickerimg" style="left:46%;top:1%;transform:rotate(-10deg)" src="nero-stars.png" alt=""><img class="nd-sticker nd-stickerimg" style="left:16%;top:30%;transform:rotate(-12deg)" src="nero-camera.png" alt=""><img class="nd-sticker nd-stickerimg" style="left:90%;top:86%;transform:rotate(10deg)" src="nero-cat.png" alt=""><img class="nd-sticker nd-stickerimg" style="left:86%;top:1%;width:45px" src="nero-rainbow.png" alt="">'+
 '<span class="nd-sticker" style="left:64%;top:83%;color:#f4d3e9;transform:rotate(-13deg)">♡</span><span class="nd-sticker" style="left:65%;top:12%;color:#fff4b9">✦</span><span class="nd-sticker" style="left:3%;top:37%;color:#e0eafa">✧</span></div>'+
 '<div class="nd-launcher" hidden>'+allApps.map(([id,label])=>'<button data-action="'+id+'">'+label+'</button>').join('')+'</div>'+
 '<nav class="nd-dock" aria-label="앱 독">'+[
 tile('files','폴더','folder','linear-gradient(#ace7fa,#469cc9)'),tile('today','다이어리','diary','linear-gradient(#ffd7e3,#e38da7)'),tile('library','글','writing','linear-gradient(#fffdf8,#e4d9c3)'),tile('memo','메모장','memo','linear-gradient(#ffe7a3,#fff8df)'),tile('photos','사진창 (스냅샷)','camera','conic-gradient(#ec9eb1,#f1cd81,#9acb9d,#a0c9ed,#c0a6e0,#ec9eb1)'),tile('gallery','참고사진','gallery','linear-gradient(#a2d3fd,#6a9ac7)')
 ].join('')+'</nav><div class="nd-toast" role="status" hidden></div><input type="file" accept="image/*" hidden>';
 const stage=root.querySelector('.nd-stage'),input=root.querySelector('input[type=file]'),launcher=root.querySelector('.nd-launcher'),note=root.querySelector('textarea');
 document.body.append(root);document.documentElement.classList.add('nd-active');
 const windows=[...stage.querySelectorAll('.nd-window')],photos=['a','b','c'];let z=25,selected='',toastTimer,dbPromise;
 const getWindow=id=>windows.find(w=>w.dataset.window===id);
 // The desktop stage is a layout guide, not the movement limit on PC.
 const pc=()=>!matchMedia('(max-width:650px)').matches;
 const dragHeight=()=>pc()?Math.max(stage.clientHeight,Math.floor(innerHeight-stage.getBoundingClientRect().top-8)):stage.clientHeight;

 const tell=message=>{const t=root.querySelector('.nd-toast');t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2600)};
 function database(){return dbPromise||(dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('nero-desktop-private-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('content');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)}))}
 async function store(id,value){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('content','readwrite'),s=tx.objectStore('content');if(value===null)s.delete(uid+':'+id);else s.put(value,uid+':'+id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
 async function load(id){const db=await database();return new Promise((resolve,reject)=>{const req=db.transaction('content').objectStore('content').get(uid+':'+id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 const urls=new Map();
 // Cloud synchronization is account-scoped; the original local file is retained on its originating device.
 const syncRevision=new Map(),pendingWrites=new Map(),remoteSerial=new Map(),migrating=new Set(),localCache=new Map(),cloudCache=new Map();
 let syncErrorShown=false;
 const nextRevision=id=>{const n=(syncRevision.get(id)||0)+1;syncRevision.set(id,n);return n};
 function syncError(){if(!syncErrorShown){syncErrorShown=true;tell('사진 동기화 실패 · Firebase 규칙 또는 인터넷 연결을 확인해 주세요.');setTimeout(()=>syncErrorShown=false,7000)}}
 async function cloudImage(blob){
  const u=URL.createObjectURL(blob),im=new Image();
  try{
   im.src=u;await im.decode();let scale=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');
   for(let round=0;round<5;round++){
    canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
    for(const quality of [.9,.8,.7,.6,.5]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=700000)return data}
    scale*=.73
   }
   throw Error('사진 용량을 줄이지 못했어요.')
  }finally{URL.revokeObjectURL(u)}
 }
 function blobFromCloud(image){
  if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>700000)return null;
  const bytes=atob(image.slice(image.indexOf(',')+1)),out=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)out[i]=bytes.charCodeAt(i);
  return new Blob([out],{type:'image/jpeg'})
 }
 async function writeCloud(id,blob,rev){
  if(!sync)return;
  pendingWrites.set(id,rev);
  try{
   const image=blob?await cloudImage(blob):'';
   if(syncRevision.get(id)!==rev)return;
   // Keep pending payload across reloads, so a failed network write cannot silently discard the local edit.
   await store('sync-pending-'+id,image).catch(()=>{});
   if(syncRevision.get(id)!==rev)return;
   await sync.put(id,image);
   if(syncRevision.get(id)===rev){cloudCache.set(id,image);await store('sync-image-'+id,image).catch(()=>{});await store('sync-pending-'+id,null).catch(()=>{})}
  }catch(e){console.error(e);syncError()}finally{if(pendingWrites.get(id)===rev)pendingWrites.delete(id)}
 }
 async function localChange(id,blob){
  const rev=nextRevision(id);if(sync)pendingWrites.set(id,rev);localCache.set(id,blob);display(id,blob);
  // Local saving and remote saving are independent; cloud upload still works if IndexedDB is blocked.
  await store('photo-'+id,blob).catch(()=>{if(!sync)tell('이 브라우저에 사진을 저장하지 못했어요.')});
  if(syncRevision.get(id)!==rev)return;
  if(sync)writeCloud(id,blob,rev);
 }
 async function receiveCloud(id,data){
  const serial=(remoteSerial.get(id)||0)+1;remoteSerial.set(id,serial);
  if(pendingWrites.has(id))return;
  const rev=syncRevision.get(id)||0;
  const stillCurrent=()=>remoteSerial.get(id)===serial&&(syncRevision.get(id)||0)===rev&&!pendingWrites.has(id);
  if(data===null){
   // Only migrate after a server-confirmed missing document. A deleted slot has an empty-image tombstone.
   const blob=localCache.get(id);if(!blob||migrating.has(id))return;
   migrating.add(id);
   try{const image=await cloudImage(blob);if(!stillCurrent())return;
    cloudCache.set(id,image);const copied=await sync.migrate(id,image);
    if(copied&&(syncRevision.get(id)||0)===rev){cloudCache.set(id,image);await store('sync-image-'+id,image).catch(()=>{})}
   }catch(e){console.error(e);syncError()}finally{migrating.delete(id)}
   return;
  }
  const image=data.image;if(typeof image!=='string'||!stillCurrent())return;
  if(image===cloudCache.get(id)&&(image===''||localCache.get(id)))return;
  const blob=image===''?null:blobFromCloud(image);if(image!==''&&!blob)return;
  // A cloud document wins over stale local data, except for an explicitly queued local write.
  cloudCache.set(id,image);localCache.set(id,blob);display(id,blob);
  await store('photo-'+id,blob).catch(()=>{});
  if(stillCurrent())await store('sync-image-'+id,image).catch(()=>{});
 }
 async function initializePhoto(id){
  const rev=syncRevision.get(id)||0;
  const [blob,known,pending]=await Promise.all(['photo-','sync-image-','sync-pending-'].map(p=>load(p+id).catch(()=>undefined)));
  if((syncRevision.get(id)||0)===rev){
   if(typeof known==='string')cloudCache.set(id,known);
   if(blob instanceof Blob){localCache.set(id,blob);display(id,blob)}
   if(sync&&typeof pending==='string'){
    const pRev=nextRevision(id);pendingWrites.set(id,pRev);
    try{
     await sync.put(id,pending);
     if(syncRevision.get(id)===pRev){cloudCache.set(id,pending);await store('sync-image-'+id,pending).catch(()=>{});await store('sync-pending-'+id,null).catch(()=>{})}
    }catch(e){console.error(e);syncError()}finally{if(pendingWrites.get(id)===pRev)pendingWrites.delete(id)}
   }
  }
  if(sync)sync.listen(id,data=>receiveCloud(id,data).catch(e=>{console.error(e);syncError()}),syncError);
 }

 const manualFrames=new Map();
 function applyManualFrame(id,width,height){
  const w=getWindow(id),area=w.querySelector('.nd-photoarea'),img=area.querySelector('img');
  if(w.hidden)return;
  const cw=w.offsetWidth-area.clientWidth,ch=w.offsetHeight-area.clientHeight;
  const ratio=!img.hidden&&img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:width/Math.max(1,height);
  const maxW=Math.max(1,stage.clientWidth-cw-8),maxH=Math.max(1,stage.clientHeight-ch-8);
  const W=Math.max(1,Math.min(Math.max(65,width),maxW,maxH*ratio)),H=W/ratio;
  w.style.setProperty('--nd-fit-width',Math.round(W+cw)+'px');w.style.setProperty('--nd-fit-height',Math.round(H+ch)+'px');w.classList.add('nd-photo-fitted');
  if(w.offsetLeft+w.offsetWidth>stage.clientWidth)w.style.left=Math.max(0,stage.clientWidth-w.offsetWidth)+'px';
  if(w.offsetTop+w.offsetHeight>dragHeight())w.style.top=Math.max(0,dragHeight()-w.offsetHeight)+'px';
 }
 function enablePhotoResize(id){
  const w=getWindow(id),area=w.querySelector('.nd-photoarea'),grip=document.createElement('div');
  grip.className='nd-resize-handle';grip.tabIndex=0;grip.setAttribute('role','button');grip.setAttribute('aria-label','사진창 크기 조절');grip.title='끌어서 사진창 크기 조절';w.append(grip);
  function change(width,height){manualFrames.set(id,{width,height});applyManualFrame(id,width,height)}
  function persist(){const v=manualFrames.get(id);if(v)store('frame-'+id,v).catch(()=>{})}
  grip.addEventListener('pointerdown',e=>{
   e.preventDefault();e.stopPropagation();focus(w);grip.setPointerCapture(e.pointerId);
   const sx=e.clientX,sy=e.clientY,aw=area.clientWidth,ah=Math.max(1,area.clientHeight),ratio=aw/ah;
   const move=e=>{const delta=((e.clientX-sx)+(e.clientY-sy)/ratio)/(1+1/(ratio*ratio));const width=Math.max(65,aw+delta);change(width,width/ratio)};
   const end=()=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end);grip.removeEventListener('lostpointercapture',end);persist()};
   grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end);grip.addEventListener('lostpointercapture',end);
  });
  grip.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const ratio=area.clientWidth/Math.max(1,area.clientHeight),width=Math.max(65,area.clientWidth+(['ArrowRight','ArrowDown'].includes(e.key)?20:-20));change(width,width/ratio);persist()});
  load('frame-'+id).then(v=>{if(v&&Number.isFinite(v.width)&&Number.isFinite(v.height)&&v.width>0&&v.height>0&&!manualFrames.has(id)){manualFrames.set(id,v);fitPhoto(id)}}).catch(()=>{});
 }

 function fitPhoto(id){
  const w=getWindow(id),img=w.querySelector('img');
  if(w.hidden)return;const manual=manualFrames.get(id);if(manual){applyManualFrame(id,manual.width,manual.height);return}if(img.hidden||!img.naturalWidth||!img.naturalHeight)return;
  const area=w.querySelector('.nd-photoarea'),oldLeft=w.offsetLeft,oldTop=w.offsetTop;
  // Measure the original slot, not the last fitted size, to avoid cumulative shrinking.
  w.classList.remove('nd-photo-fitted');
  const baseW=area.clientWidth,baseH=area.clientHeight;
  const chromeW=w.offsetWidth-baseW,chromeH=w.offsetHeight-baseH;
  if(baseW<1||baseH<1||stage.clientWidth<1||stage.clientHeight<1)return;
  const maxW=Math.max(1,Math.min(stage.clientWidth-12-chromeW,id==='main'?stage.clientWidth*.85:baseW*1.15));
  const maxH=Math.max(1,Math.min(stage.clientHeight-12-chromeH,stage.clientHeight*(id==='main'?.86:.56)));
  // Preserve roughly the slot's visual area while matching the native image aspect ratio.
  const scale=Math.min(Math.sqrt(baseW*baseH/(img.naturalWidth*img.naturalHeight)),maxW/img.naturalWidth,maxH/img.naturalHeight);
  const width=Math.max(56,Math.round(img.naturalWidth*scale)),height=Math.max(1,Math.round(img.naturalHeight*scale));
  w.style.setProperty('--nd-fit-width',(width+chromeW)+'px');
  w.style.setProperty('--nd-fit-height',(height+chromeH)+'px');
  w.classList.add('nd-photo-fitted');
  // Preserve position unless the newly sized frame would leave the desktop.
  if(oldLeft+w.offsetWidth>stage.clientWidth||oldTop+w.offsetHeight>dragHeight()||oldLeft<0||oldTop<0){
   w.style.left=Math.max(0,Math.min(oldLeft,stage.clientWidth-w.offsetWidth))+'px';
   w.style.top=Math.max(0,Math.min(oldTop,dragHeight()-w.offsetHeight))+'px';
  }
 }
 function display(id,blob){const img=getWindow(id).querySelector('img');if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}if(blob){const url=URL.createObjectURL(blob);urls.set(id,url);img.onload=()=>fitPhoto(id);img.src=url;img.hidden=false;if(img.complete&&img.naturalWidth)fitPhoto(id)}else{img.onload=null;img.removeAttribute('src');img.hidden=true;const w=getWindow(id);manualFrames.delete(id);store('frame-'+id,null).catch(()=>{});w.classList.remove('nd-photo-fitted');w.style.removeProperty('--nd-fit-width');w.style.removeProperty('--nd-fit-height')}getWindow(id).querySelector('.nd-upload span').textContent=blob?'사진 교체':'사진 추가'}
 photos.forEach(enablePhotoResize);photos.forEach(id=>initializePhoto(id).catch(e=>{console.error(e);syncError()}));
 // Sticky memo: the old per-browser note is migrated only if the account has no cloud note.
 // A separate local state retains unsent edits even when the network is absent.
 const noteWindow=getWindow('note'),noteGrip=document.createElement('div');
 noteGrip.className='nd-resize-handle nd-note-grip';noteGrip.tabIndex=0;noteGrip.setAttribute('role','button');
 noteGrip.setAttribute('aria-label','바탕화면 메모창 크기 조절');noteGrip.title='끌어서 메모창 크기 조절';noteWindow.append(noteGrip);
 const noteSizeKey=()=> 'nero-desktop-note-size:'+uid+':'+(pc()?'pc':'mobile');
 let noteFrame=null,notePC=pc();
 function fitNoteFrame(){
  if(!noteFrame||noteWindow.hidden)return;
  const maxW=Math.max(1,stage.clientWidth-4),maxH=Math.max(1,dragHeight()-4);
  const width=Math.max(Math.min(pc()?160:95,maxW),Math.min(maxW,noteFrame.width));
  const height=Math.max(Math.min(pc()?105:75,maxH),Math.min(maxH,noteFrame.height));
  noteWindow.style.width=width+'px';noteWindow.style.height=height+'px';
  noteWindow.style.left=Math.max(0,Math.min(noteWindow.offsetLeft,stage.clientWidth-noteWindow.offsetWidth))+'px';
  noteWindow.style.top=Math.max(0,Math.min(noteWindow.offsetTop,dragHeight()-noteWindow.offsetHeight))+'px';
 }
 function restoreNoteFrame(){
  noteWindow.style.removeProperty('width');noteWindow.style.removeProperty('height');noteFrame=null;
  try{const v=JSON.parse(localStorage.getItem(noteSizeKey())||'null');if(v&&Number.isFinite(v.width)&&Number.isFinite(v.height)&&v.width>0&&v.height>0)noteFrame=v}catch{}
  fitNoteFrame();
 }
 function saveNoteFrame(){if(noteFrame)try{localStorage.setItem(noteSizeKey(),JSON.stringify(noteFrame))}catch{}}
 function resizeNote(width,height){noteFrame={width:Math.max(1,width),height:Math.max(1,height)};fitNoteFrame()}
 function resetNoteFrame(){noteFrame=null;try{localStorage.removeItem(noteSizeKey())}catch{}noteWindow.style.removeProperty('width');noteWindow.style.removeProperty('height')}
 noteGrip.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();focus(noteWindow);noteGrip.setPointerCapture(e.pointerId);
  const x=e.clientX,y=e.clientY,w=noteWindow.offsetWidth,h=noteWindow.offsetHeight;
  const move=e=>resizeNote(w+e.clientX-x,h+e.clientY-y);
  const end=()=>{noteGrip.removeEventListener('pointermove',move);noteGrip.removeEventListener('pointerup',end);noteGrip.removeEventListener('pointercancel',end);noteGrip.removeEventListener('lostpointercapture',end);noteFrame={width:noteWindow.offsetWidth,height:noteWindow.offsetHeight};saveNoteFrame()};
  noteGrip.addEventListener('pointermove',move);noteGrip.addEventListener('pointerup',end);noteGrip.addEventListener('pointercancel',end);noteGrip.addEventListener('lostpointercapture',end);
 });
 noteGrip.addEventListener('keydown',e=>{
  const arrows={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]};
  if(!arrows[e.key])return;e.preventDefault();const [dx,dy]=arrows[e.key];
  resizeNote(noteWindow.offsetWidth+dx,noteWindow.offsetHeight+dy);saveNoteFrame();
 });
 restoreNoteFrame();
 window.addEventListener('resize',()=>{if(notePC!==pc()){notePC=pc();noteWindow.style.removeProperty('left');noteWindow.style.removeProperty('top');restoreNoteFrame()}else fitNoteFrame()});

 let noteRevision=null,remoteNote=null,notePending=null,noteTimer,noteBusy=false,noteLocalReady=false,noteComposing=false,noteTyped=false,noteErrorShown=false,legacyNote='';
 const noteCache=()=>store('note-sync-state',{text:note.value,revision:noteRevision,pending:notePending}).catch(()=>tell('이 브라우저에 메모를 저장하지 못했어요.'));
 function noteSyncError(e){
  console.error('Desktop memo sync',e);
  if(!noteErrorShown){noteErrorShown=true;tell('메모는 이 브라우저에 저장했어요. 동기화 연결을 확인해 주세요.')}
 }
 function queueNote(delay=450){clearTimeout(noteTimer);if(noteSync&&notePending)noteTimer=setTimeout(()=>{noteTimer=null;flushNote()},delay)}
 function showRemoteNote(value){
  noteRevision=value.revision;if(note.value!==value.text)note.value=value.text;
  notePending=null;noteCache();
 }
 function applyRemoteNote(){
  if(!noteLocalReady||!remoteNote||noteBusy||noteComposing)return;
  if(notePending){queueNote();return}
  if(remoteNote.revision===0&&legacyNote){
   noteRevision=0;note.value=legacyNote;
   notePending={text:legacyNote,base:0,legacy:true};legacyNote='';noteCache();queueNote(0);return;
  }
  legacyNote='';showRemoteNote(remoteNote);
 }
 function receiveNote(value){
  if(!value||!Number.isInteger(value.revision)||typeof value.text!=='string')return;
  if(remoteNote&&value.revision<remoteNote.revision)return;
  remoteNote=value;noteErrorShown=false;applyRemoteNote();
 }
 async function flushNote(){
  if(!noteSync||!noteLocalReady||!remoteNote||!notePending||noteBusy||noteComposing)return;
  noteBusy=true;
  const sent=notePending;
  try{
   // A compare-and-set transaction prevents an old offline draft from silently overwriting a newer edit.
   let result=await noteSync.save(sent.text,sent.base??0);
   if(result.conflict&&sent.text!==result.text){
    if(!remoteNote||result.revision>=remoteNote.revision)remoteNote={text:result.text,revision:result.revision};
    if(notePending!==sent){notePending={...notePending,base:sent.base};noteCache();return}
    // During a first-time migration, never replace an already existing cloud memo.
    const keep= !sent.legacy && confirm('다른 브라우저에서 메모가 변경되었어요. 지금 작성한 메모를 저장할까요?\n확인: 이 메모 저장 / 취소: 서버의 최신 메모 불러오기');
    if(!keep){
     await store('note-conflict-backup',sent.text).catch(()=>{});
     if(notePending===sent)showRemoteNote(remoteNote);
     return;
    }
    notePending={text:sent.text,base:result.revision,legacy:false};noteCache();return;
   }
   noteRevision=result.revision;
   if(!remoteNote||result.revision>=remoteNote.revision)remoteNote={text:result.text,revision:result.revision};
   if(notePending===sent){notePending=null;showRemoteNote(remoteNote)}
   else{notePending={...notePending,base:result.revision};noteCache()}
   noteErrorShown=false;
  }catch(e){noteSyncError(e);if(navigator.onLine)queueNote(5000);return}
  finally{noteBusy=false;if(notePending&&!noteTimer)queueNote();else if(notePending&&noteErrorShown===false)queueNote();else if(!notePending)applyRemoteNote()}
 }
 function onNoteInput(){
  noteTyped=true;legacyNote='';
  if(!noteSync){store('note',note.value).catch(()=>tell('메모를 저장하지 못했어요.'));return}
  // Keep the original revision while typing, including IME composition and rapid edits.
  notePending={text:note.value,base:notePending?notePending.base:noteRevision,legacy:false};noteCache();
  if(!noteComposing)queueNote();
 }
 note.addEventListener('compositionstart',()=>{noteComposing=true});
 note.addEventListener('compositionend',()=>{noteComposing=false;onNoteInput()});
 note.addEventListener('input',onNoteInput);
 note.addEventListener('blur',()=>{if(!noteComposing&&notePending)queueNote(0)});
 window.addEventListener('online',()=>queueNote(0));
 window.addEventListener('pagehide',()=>{if(notePending)noteCache()});
 (async()=>{
  const [old,cached]=await Promise.all([load('note').catch(()=>''),load('note-sync-state').catch(()=>null)]);
  if(!noteTyped){
   if(noteSync&&cached&&typeof cached.text==='string'){
    note.value=cached.text;noteRevision=Number.isInteger(cached.revision)?cached.revision:null;
    if(cached.pending&&typeof cached.pending.text==='string')notePending=cached.pending;
   }else if(typeof old==='string'){
    note.value=old;
    if(noteSync)legacyNote=old;
   }
  }
  noteLocalReady=true;
  if(noteSync){noteSync.listen(receiveNote,noteSyncError);applyRemoteNote()}
 })();
 function focus(w){if(window.neroFocusWindow){window.neroFocusWindow(w);return}if(pc())z=Math.max(z,100);w.style.zIndex=++z}
 function show(id){const w=getWindow(id);if(!w)return;w.hidden=false;if(photos.includes(id))fitPhoto(id);if(id==='note')fitNoteFrame();focus(w)}
 function reset(){resetNoteFrame();manualFrames.clear();photos.forEach(id=>store('frame-'+id,null).catch(()=>{}));windows.forEach(w=>{w.hidden=false;w.style.removeProperty('left');w.style.removeProperty('top');w.style.removeProperty('z-index')});photos.forEach(fitPhoto);clearCalendarPosition();clampCalendar();z=25;launcher.hidden=true;if(!preview)window.dispatchEvent(new Event('nero-desktop-minimize'))}
 const linkMenu=root.querySelector('.nd-linkmenu:not(.nd-viewmenu)'),linkButton=linkMenu.querySelector('button'),links=linkMenu.querySelector('.nd-links');
 const viewMenu=root.querySelector('.nd-viewmenu'),viewButton=viewMenu.querySelector('button'),viewOptions=viewMenu.querySelector('nav');
 function setMenu(menu,button,open){menu.hidden=!open;button.setAttribute('aria-expanded',String(open));root.querySelector('.nd-menubar').classList.toggle('nd-links-open',!links.hidden||!viewOptions.hidden)}
 function setLinks(open){setMenu(links,linkButton,open)}
 function setView(open){setMenu(viewOptions,viewButton,open)}
 for(const [wrapper,button,menu,set] of [[linkMenu,linkButton,links,setLinks],[viewMenu,viewButton,viewOptions,setView]]){
  document.addEventListener('click',e=>{if(!wrapper.contains(e.target))set(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){set(false);button.focus()}});
  wrapper.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrapper.contains(e.relatedTarget))set(false)});
 }
 linkMenu.addEventListener('click',e=>{if(e.target.closest('a'))setLinks(false)});
 function showDesktop(){windows.forEach(w=>{if(w.dataset.window!=='main')w.hidden=true});launcher.hidden=true;if(!preview)window.dispatchEvent(new Event('nero-desktop-minimize'))}
 function action(id){if(id!=='apps')launcher.hidden=true;
 if(id==='link'){setView(false);setLinks(links.hidden);return}
 if(id==='view'){setLinks(false);setView(viewOptions.hidden);return}
 setLinks(false);setView(false);
 if(id==='show-desktop'){showDesktop();return}
 if(id==='files'||id==='note'||id==='calendar-widget'){show(id);return}
 if(id==='photos'){show('main');photos.forEach(show);return}
 if(id==='apps'){launcher.hidden=!launcher.hidden;return}
 if(id==='reset'){reset();return}
 if(id==='logout'){audio.pause();if(preview){tell('로그인 후 화면 미리보기');return}document.getElementById('logout')?.click();return}
 if(preview){tell((allApps.find(a=>a[0]===id)?.[1]||id)+' · 실제 사이트에서 열리는 앱');return}
 if(!allApps.some(a=>a[0]===id))return;
 if(id==='library')window.dispatchEvent(new Event('nero-library-home'));window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:id}));
 }
 // The supplied audio is a local static file, not an embedded website or external player.
 const audio=root.querySelector('#nd-main-audio'),seek=root.querySelector('.nd-art-seek');
 const player=root.querySelector('.nd-art-player'),art=root.querySelector('.nd-art-cover'),trackText=root.querySelector('.nd-art-track'),
       trackTitle=trackText.querySelector('strong'),trackArtist=trackText.querySelector('span');
 const playlist=[
  {title:'Mine',artist:'Bazzi',cover:'nero-mine-cover.webp',src:'nero-mine.mp3',duration:135},
  {title:'Love You Like A Love Song',artist:'QiYuan-singer (Cover)',cover:'nero-love-song-cover.webp',src:'nero-love-song.mp3',duration:186.192,original:'Selena Gomez'}
 ];
 const musicButtons=[...root.querySelectorAll('[data-player="toggle"]')];
 const ecg=root.querySelector('.nd-art-ecg');
 const ecgLeft=ecg.querySelector('.nd-ecg-left'),ecgRight=ecg.querySelector('.nd-ecg-right');
 // Change the geometry itself, rather than translating an identical waveform.
 // Each side has its own irregular pulse duration and amplitude.
 const range=(a,b)=>a+Math.random()*(b-a);
 const newBeat=(offset=0)=>({elapsed:offset,period:range(.43,1.05),height:range(17,36),depth:range(.68,1),shift:range(-8,8),width:range(.76,1.18),minor:range(3,10)});
 const beats=[newBeat(.16),newBeat(.39)];
 let ecgFrame=null,ecgLast=null,ecgRunning=false;
 const reducedECG=matchMedia('(prefers-reduced-motion: reduce)');
 function pulseShape(beat,from,to){
  const t=Math.min(1,beat.elapsed/beat.period);
  // A sharp systolic peak, a fast downward deflection and soft recovery.
  const envelope=Math.pow(Math.sin(Math.PI*t),1.4);
  const wave=beat.height*envelope;
  const minor=beat.minor*envelope;
  const cx=from+(to-from)*.46 + beat.shift*Math.sin(Math.PI*t);
  const w=beat.width;
  const n=x=>Number(x.toFixed(2));
  return ['M',from,691,'H',n(cx-34*w),'Q',n(cx-28*w),n(691-minor),n(cx-22*w),691,
    'H',n(cx-15*w),'L',n(cx-9*w),n(691+wave*.23),
    'L',n(cx-2*w),n(691-wave),'L',n(cx+7*w),n(691+wave*beat.depth),
    'L',n(cx+15*w),691,'H',n(cx+22*w),
    'Q',n(cx+31*w),n(691-minor*1.25),n(cx+40*w),691,'H',to].join(' ');
 }
 function advanceBeat(beat,dt){
  beat.elapsed+=dt;
  if(beat.elapsed>=beat.period){
   const rest=beat.elapsed-beat.period;Object.assign(beat,newBeat(rest));
  }
 }
 function ecgTick(now){
  ecgFrame=null;
  if(!ecgRunning||audio.paused||audio.ended){ecgLast=null;return}
  const dt=ecgLast===null?0:Math.min(.06,(now-ecgLast)/1000);
  ecgLast=now;
  const speed=reducedECG.matches ? .45 : 1;
  advanceBeat(beats[0],dt*speed);advanceBeat(beats[1],dt*speed);
  ecgLeft.setAttribute('d',pulseShape(beats[0],102,231));
  ecgRight.setAttribute('d',pulseShape(beats[1],253,382));
  ecgFrame=requestAnimationFrame(ecgTick);
 }
 function setECG(running){
  const active=!!running&&!audio.paused&&!audio.ended;
  ecg.classList.toggle('nd-ecg-running',active);
  if(active===ecgRunning)return;
  ecgRunning=active;ecgLast=null;
  if(active)ecgFrame=requestAnimationFrame(ecgTick);
  else if(ecgFrame!==null){cancelAnimationFrame(ecgFrame);ecgFrame=null}
 }
 let currentTrack=0,pendingSeek=null,metadataRequested=false,playGeneration=0;
 function paintPlayer(){
  const playing=!audio.paused&&!audio.ended;
  musicButtons.forEach(b=>{b.setAttribute('aria-pressed',String(playing));b.setAttribute('aria-label',playing?'일시정지':'재생');b.title=playing?'일시정지':'재생'});
  const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:playlist[currentTrack].duration;
  seek.max=String(duration);if(pendingSeek===null)seek.value=String(audio.currentTime||0);
  seek.style.setProperty('--nd-progress',Math.min(100,Number(seek.value)/duration*100)+'%');
 }
 function setTrackText(){
  const t=playlist[currentTrack];trackTitle.textContent=t.title;trackArtist.textContent=t.artist;
  trackText.classList.toggle('nd-art-long-title',t.title.length>18);
  trackText.title=t.original?t.title+' · '+t.artist+' · 원곡 '+t.original:t.title+' · '+t.artist;
  art.src=t.cover;art.alt=t.title+' 앨범 커버';
  player.setAttribute('aria-label',t.title+' · '+t.artist+' 음악 플레이어');
 }
 function playSong(){
  const generation=++playGeneration;
  audio.play().catch(err=>{if(generation===playGeneration&&err?.name!=='AbortError'){paintPlayer();tell('음원 재생에 실패했어요. 파일 업로드를 확인해 주세요.')}});
 }
 function selectTrack(index,autoplay){
  ++playGeneration;setECG(false);audio.pause();
  currentTrack=(index+playlist.length)%playlist.length;pendingSeek=null;metadataRequested=false;
  const t=playlist[currentTrack];audio.preload='none';audio.src=t.src;audio.load();
  seek.max=String(t.duration);seek.value='0';seek.style.setProperty('--nd-progress','0%');
  setTrackText();paintPlayer();if(autoplay)playSong();
 }
 function playerAction(command){
  if(command==='toggle'){if(audio.paused||audio.ended)playSong();else{++playGeneration;audio.pause();setECG(false)}}
  else if(command==='previous')selectTrack(currentTrack-1,true);
  else if(command==='next')selectTrack(currentTrack+1,true);
 }
 seek.addEventListener('input',()=>{
  const value=Number(seek.value);
  if(audio.readyState>0){pendingSeek=null;audio.currentTime=value}
  else{pendingSeek=value;if(!metadataRequested){metadataRequested=true;audio.preload='metadata';audio.load()}}
  seek.style.setProperty('--nd-progress',(Number(seek.value)/Number(seek.max)*100)+'%');
 });
 audio.addEventListener('loadedmetadata',()=>{if(pendingSeek!==null){audio.currentTime=Math.min(pendingSeek,audio.duration);pendingSeek=null}paintPlayer()});
 for(const ev of ['play','pause','timeupdate','durationchange','seeked'])audio.addEventListener(ev,paintPlayer);
 audio.addEventListener('playing',()=>setECG(true));
 for(const ev of ['pause','waiting','seeking','ended','emptied','error','abort'])audio.addEventListener(ev,()=>setECG(false));
 audio.addEventListener('seeked',()=>setECG(audio.readyState>=3));
 audio.addEventListener('ended',()=>selectTrack(currentTrack+1,true));
 audio.addEventListener('error',()=>{paintPlayer();tell('음원 파일을 불러오지 못했어요.')});
 window.addEventListener('pagehide',()=>{++playGeneration;setECG(false);audio.pause()});
 setTrackText();paintPlayer();
 root.addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;
 if(button.dataset.player){playerAction(button.dataset.player);return}
 if(button.hasAttribute('data-close')){button.closest('.nd-window').hidden=true;return}
 if(button.dataset.pick){selected=button.dataset.pick;input.value='';input.click();return}
 if(button.dataset.remove){const id=button.dataset.remove;if(!photos.includes(id)||!urls.has(id))return; if(confirm('이 사진을 삭제할까요?'))localChange(id,null).catch(()=>tell('사진 삭제에 실패했어요.'));return}
 if(button.dataset.action)action(button.dataset.action);
 });
 input.addEventListener('change',async()=>{const f=input.files?.[0],id=selected;if(!f||!photos.includes(id))return;if(!f.type.startsWith('image/')){tell('이미지 파일을 선택해 주세요.');return}if(f.size>25*1024*1024){tell('25MB 이하 이미지를 선택해 주세요.');return}
 const test=new Image(),url=URL.createObjectURL(f);test.src=url;try{await test.decode();await localChange(id,f)}catch{tell('사진을 열거나 브라우저에 저장하지 못했어요.')}finally{URL.revokeObjectURL(url)}
 });
 windows.forEach(w=>{const h=w.querySelector('.nd-title');if(!h)return;w.addEventListener('pointerdown',()=>focus(w));if(w.dataset.window==='main')return;h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();h.setPointerCapture(e.pointerId);const x=e.clientX,y=e.clientY,l=w.offsetLeft,t=w.offsetTop;
 const move=e=>{w.style.left=Math.max(0,Math.min(stage.clientWidth-w.offsetWidth,l+e.clientX-x))+'px';w.style.top=Math.max(0,Math.min(dragHeight()-w.offsetHeight,t+e.clientY-y))+'px'};
 const end=()=>{h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end)};h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end)
 });});
 window.addEventListener('resize',()=>{photos.forEach(fitPhoto);windows.forEach(w=>{if(!w.hidden&&w.style.left){w.style.left=Math.max(0,Math.min(stage.clientWidth-w.offsetWidth,w.offsetLeft))+'px';w.style.top=Math.max(0,Math.min(dragHeight()-w.offsetHeight,w.offsetTop))+'px'}})});
 const colors=['#ffe6a1','#f4bdd7','#b5f4e4','#cdeeff','#ffd3b7'];[[4,7],[17,3],[48,8],[60,4],[75,3],[97,5],[5,32],[94,44],[1,62],[95,75],[38,95],[58,91],[22,92],[70,90]].forEach(([x,y],i)=>{const s=document.createElement('span');s.className='nd-star';s.textContent=i%3?'★':'✦';s.style.cssText='left:'+x+'%;top:'+y+'%;--star:'+colors[i%5]+';--size:'+(13+i%4*4)+'px;--delay:'+(-i*.45)+'s';stage.prepend(s)});
 function clock(){const d=new Date();root.querySelector('#nd-time').textContent=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(d)}
 clock();setInterval(clock,15000);
 const calendar=getWindow('calendar-widget'),c=root.querySelector('.nd-calgrid');
 let calendarKey='',draggingCalendar=false;
 function renderCalendar(){
  const now=new Date(),y=now.getFullYear(),m=now.getMonth(),key=y+'-'+m+'-'+now.getDate();
  if(calendarKey===key)return;calendarKey=key;
  root.querySelector('#nd-month').textContent=now.toLocaleDateString('en-US',{month:'short',year:'numeric'});
  c.replaceChildren();
  'SMTWTFS'.split('').forEach(t=>c.append(Object.assign(document.createElement('span'),{textContent:t})));
  for(let i=0;i<new Date(y,m,1).getDay();i++)c.append(document.createElement('span'));
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++)c.append(Object.assign(document.createElement(i===now.getDate()?'b':'span'),{textContent:String(i)}));
  clampCalendar();
 }
 const posKey=()=> 'nero-calendar-position:'+uid+':'+(pc()?'pc':'mobile');
 function bounds(){return {x:Math.max(0,stage.clientWidth-calendar.offsetWidth),y:Math.max(0,dragHeight()-calendar.offsetHeight)}}
 function placeCalendar(x,y){const b=bounds();calendar.style.left=Math.max(0,Math.min(b.x,x))+'px';calendar.style.top=Math.max(0,Math.min(b.y,y))+'px'}
 function clampCalendar(){if(!calendar.hidden)placeCalendar(calendar.offsetLeft,calendar.offsetTop)}
 function saveCalendar(){try{localStorage.setItem(posKey(),JSON.stringify({x:calendar.offsetLeft,y:calendar.offsetTop}))}catch{}}
 function clearCalendarPosition(){try{localStorage.removeItem(posKey())}catch{}}
 function restoreCalendar(){
  calendar.style.removeProperty('left');calendar.style.removeProperty('top');
  try{const v=JSON.parse(localStorage.getItem(posKey())||'null');if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)){placeCalendar(v.x,v.y);return}}catch{}
  clampCalendar();
 }
 calendar.addEventListener('pointerdown',e=>{
  if(e.button!==0||draggingCalendar)return;
  focus(calendar);calendar.focus({preventScroll:true});e.preventDefault();draggingCalendar=true;calendar.setPointerCapture(e.pointerId);
  const startX=e.clientX,startY=e.clientY,left=calendar.offsetLeft,top=calendar.offsetTop;
  const move=ev=>placeCalendar(left+ev.clientX-startX,top+ev.clientY-startY);
  const end=()=>{draggingCalendar=false;calendar.removeEventListener('pointermove',move);calendar.removeEventListener('pointerup',end);calendar.removeEventListener('pointercancel',end);calendar.removeEventListener('lostpointercapture',end);saveCalendar()};
  calendar.addEventListener('pointermove',move);calendar.addEventListener('pointerup',end);calendar.addEventListener('pointercancel',end);calendar.addEventListener('lostpointercapture',end);
 });
 calendar.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
  if(delta){e.preventDefault();focus(calendar);placeCalendar(calendar.offsetLeft+delta[0],calendar.offsetTop+delta[1]);saveCalendar()}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();focus(calendar)}
 });
 let lastPC=pc();
 window.addEventListener('resize',()=>{if(lastPC!==pc()){lastPC=pc();restoreCalendar()}else clampCalendar()});
 renderCalendar();restoreCalendar();setInterval(renderCalendar,30000);

 if(!preview)window.dispatchEvent(new Event('nero-desktop-minimize'));
}
if(preview)start('preview');else window.addEventListener('ourdays-account-ready',e=>{if(e.detail?.uid)start(e.detail.uid,e.detail.photoSync||null,e.detail.noteSync||null)},{once:true});
})();
