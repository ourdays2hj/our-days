import {mountGalleryThreads,encodeGalleryRecord,decodeGalleryRecord} from './nero-gallery.js?v=titlelist1';
import {mountDiary} from './diary.js?v=clean1';
import {mountMemo} from './memo.js?v=1';
import {mountIntro,INTRO_RECORD_ID} from './nero-intro.js?v=ready2';

import {requireAccount,logout} from './auth.js?v=rosecloud1';
import {avatarNode} from './icons.js?v=profile-order-1';
import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js?v=dream9';
import {getFirestore,collection,addDoc,onSnapshot,query,orderBy,limit,serverTimestamp,doc,setDoc,getDoc,getDocFromServer,getDocs,updateDoc,deleteDoc,writeBatch,where,runTransaction} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const $=id=>document.getElementById(id), el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};let db,user,profile;
function ready(){if(!user||!profile){alert('로그인 및 프로필 연결 상태를 확인해 주세요.');return false}return true}function base(){return {uid:user.uid,nickname:profile.nickname,avatar:profile.avatar,createdAt:serverTimestamp()}}async function action(fn){try{await fn()}catch(e){alert('저장 실패: '+e.message)}}
async function picture(f){if(!f)return '';if(f.size>15000000)throw Error('15MB 이하 사진을 선택하세요.');const im=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,1000/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();for(let q=.8;q>=.15;q-=.1){const s=c.toDataURL('image/jpeg',q);if(s.length<240000)return s}throw Error('사진이 너무 큽니다.');}
const replyImageOK=v=>typeof v==='string'&&/^data:image\/(webp|jpeg);base64,[a-z0-9+/=]+$/i.test(v);
function replyPhotos(x){return (Array.isArray(x.images)?x.images:[x.image]).filter(replyImageOK).slice(0,3)}
async function compressReplyPhoto(f){if(f.size>15000000)throw Error('15MB 이하 사진을 선택하세요.');const im=await createImageBitmap(f);try{const c=el('canvas');for(const size of [1000,800,600,400]){const r=Math.min(1,size/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);for(const q of [.82,.65,.45,.25]){let v=c.toDataURL('image/webp',q);if(!v.startsWith('data:image/webp'))v=c.toDataURL('image/jpeg',q);if(replyImageOK(v)&&v.length<=180000)return v}}throw Error('사진을 압축할 수 없어요.')}finally{im.close()}}
function photoViewer(src){const d=el('dialog');d.className='talk-photo-viewer';const h=el('h2','Photo Viewer.exe'),close=logButton('×',()=>d.close()),im=el('img'),body=el('div'),grip=el('div');body.className='photo-fit-body';grip.className='photo-resize-grip';close.setAttribute('aria-label','닫기');h.append(close);im.src=src;im.alt='첨부 사진';body.append(im);d.append(h,body,grip);document.body.append(d);const force=(node,styles)=>Object.entries(styles).forEach(([k,v])=>node.style.setProperty(k,v,'important'));force(d,{display:'flex','flex-direction':'column',position:'fixed',inset:'0',margin:'auto',width:'min(640px, calc(100vw - 24px))',height:'min(520px, 75dvh)','min-width':'0','min-height':'0','max-width':'calc(100vw - 24px)','max-height':'80dvh','box-sizing':'border-box',overflow:'hidden',resize:'none',padding:'4px',background:'#e3dfd5'});force(h,{display:'flex','align-items':'center','justify-content':'space-between',flex:'0 0 auto',width:'100%','box-sizing':'border-box',margin:'0',overflow:'hidden'});force(body,{position:'relative',flex:'1 1 0','min-width':'0','min-height':'0',width:'100%',overflow:'hidden'});force(im,{position:'absolute',inset:'0',display:'block',width:'100%',height:'100%','min-width':'0','min-height':'0','max-width':'100%','max-height':'100%','object-fit':'contain','object-position':'center',margin:'0',padding:'0'});grip.addEventListener('pointerdown',e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const r=d.getBoundingClientRect(),x=e.clientX,y=e.clientY;const move=m=>{force(d,{inset:'auto',left:Math.max(0,r.left)+'px',top:Math.max(0,r.top)+'px',margin:'0',width:Math.max(180,Math.min(innerWidth-r.left-8,r.width+m.clientX-x))+'px',height:Math.max(140,Math.min(innerHeight-r.top-8,r.height+m.clientY-y))+'px'})};const end=()=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end)};grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end)});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()}
function appendReplyPhotos(host,x){const photos=replyPhotos(x);if(!photos.length)return;const row=el('div');row.className='talk-photos';for(const src of photos){const b=logButton('',()=>photoViewer(src)),im=el('img');im.src=src;im.alt='첨부 사진 확대';im.loading='lazy';im.style.cssText='display:block!important;width:96px!important;height:76px!important;max-width:96px!important;max-height:76px!important;object-fit:contain!important;margin:0!important';b.style.cssText='display:inline-flex!important;width:auto!important;max-width:106px!important;padding:2px!important;margin:0!important';b.append(im);row.append(b)}host.append(row)}
function photoPicker(host){const wrap=el('div'),preview=el('div'),input=el('input'),pick=logButton('',()=>input.click()),icon=el('img');wrap.className='talk-photo-picker';preview.className='talk-photo-preview';input.type='file';input.accept='image/*';input.multiple=true;input.hidden=true;icon.src='camera.png';icon.alt='';icon.style.cssText='width:16px!important;height:16px!important;max-width:16px!important;max-height:16px!important;margin:0!important;object-fit:contain!important';pick.style.cssText='display:inline-flex!important;align-items:center!important;gap:4px!important;width:auto!important;height:30px!important;padding:3px 6px!important';if(host.classList.contains('nw-replies')){pick.classList.add('nw-photo-pick');pick.append(el('span','▧'),el('span','사진 첨부'))}else pick.append(icon,el('span','Photo'));pick.setAttribute('aria-label','사진 첨부');pick.title='사진 첨부 (최대 3장)';let photos=[],busy=false;function draw(){preview.replaceChildren();for(const [i,src] of photos.entries()){const cell=el('div'),im=el('img'),remove=logButton('×',()=>{photos.splice(i,1);draw()});im.src=src;im.alt='첨부 미리보기';im.style.cssText='width:60px!important;height:60px!important;max-width:60px!important;max-height:60px!important;object-fit:contain!important;margin:0!important';remove.setAttribute('aria-label','사진 삭제');cell.append(im,remove);preview.append(cell)}pick.disabled=busy||photos.length>=3}input.onchange=async()=>{const files=[...input.files];input.value='';if(busy)return;if(files.length+photos.length>3)return alert('사진은 최대 3장까지 첨부할 수 있어요.');busy=true;draw();try{for(const f of files)photos.push(await compressReplyPhoto(f))}catch(e){alert(e.message)}finally{busy=false;draw()}};wrap.append(pick,input,preview);host.append(wrap);return {get busy(){return busy},get photos(){return [...photos]},clear(){photos=[];draw()}}}
function controls(parent,kind,x,ref=doc(db,kind,x.id),title=false){if(x.uid!==user?.uid)return;const edit=el('button','수정'),del=el('button','삭제');if(kind==='library'&&!title){edit.className='nw-comment-edit';del.className='nw-comment-delete'}edit.onclick=()=>{if(kind==='library'&&title){location.href='library.html?edit='+encodeURIComponent(x.id);return}const d=el('dialog'),f=el('form'),t=el('input'),a=el('textarea'),save=el('button','저장'),cancel=el('button','취소');if(kind==='library'&&!title)d.classList.add('nw-comment-edit-dialog');t.value=x.title||'';t.maxLength=200;a.value=x.text;a.maxLength=title?400000:2000;cancel.type='button';cancel.onclick=()=>d.close();f.append(el('h2','수정'));if(title)f.append(t);f.append(a,save,cancel);d.append(f);document.body.append(d);d.addEventListener('close',()=>d.remove());f.onsubmit=e=>{e.preventDefault();action(async()=>{await updateDoc(ref,title?{title:t.value.trim(),text:a.value}:{text:a.value});d.close();if($('reader').open)$('reader').close()})};d.showModal()};del.onclick=()=>{if(confirm('삭제할까요?'))action(async()=>{await deleteDoc(ref);if(kind==='library'&&title)showLibraryList();if($('reader').open)$('reader').close()})};parent.append(edit,del)}
function author(x){const b=el('b');b.append(avatarNode(x.avatar),document.createTextNode(' '+x.nickname));return b}function detail(kind,x){if(kind==='today'){window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:'today'}));diaryUI.open(x);return}if(kind==='library'){showLibraryStory(x);return}openFile(kind==='gallery'?'참고사진':x.title||x.nickname,x.text,true);if(kind==='gallery'){$('reader').classList.add('gallery-reader');$('download').hidden=true;}const body=$('readerBody');body.replaceChildren(renderPost(kind,x,true));}
function clean(html){const t=document.createElement('template');t.innerHTML=html;const allowed=new Set('P DIV BR B STRONG I EM U S STRIKE FONT SPAN H1 H2 H3 BLOCKQUOTE HR UL OL LI TABLE TBODY THEAD TR TD TH A IMG'.split(' '));for(const e of [...t.content.querySelectorAll('*')]){if(!allowed.has(e.tagName)){e.remove();continue}for(const a of [...e.attributes]){if(!['style','color','face','size','href','src','alt','align'].includes(a.name)&&!(a.name==='class'&&e.tagName==='P'&&a.value==='nero-normalized'))e.removeAttribute(a.name)}if(e.hasAttribute('style')){const s=e.style,keep={};for(const k of ['color','backgroundColor','fontSize','fontFamily','fontWeight','fontStyle','textDecoration','textAlign','marginLeft'])if(s[k]&&!/url|expression/i.test(s[k]))keep[k]=s[k];if(e.tagName==='IMG'){if(/^(?:100|[1-9][0-9]?)%$/.test(s.width))keep.width=s.width;if(s.display==='block')keep.display='block';for(const k of ['marginLeft','marginRight'])if(['auto','0px'].includes(s[k]))keep[k]=s[k];keep.height='auto'}e.removeAttribute('style');Object.assign(e.style,keep)}if(e.tagName==='A'&&!/^https?:\/\//i.test(e.getAttribute('href')||''))e.removeAttribute('href');if(e.tagName==='IMG'&&!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(e.getAttribute('src')||''))e.remove()}return t.innerHTML}function appendTags(p,x){const tags=String(x.tags||'').split(/[,\n]+/).map(t=>t.trim().replace(/^#+/, '')).filter(Boolean);if(!tags.length)return;const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:10px 0';for(const tag of tags){const chip=el('span','#'+tag);chip.style.cssText='background:#eeedf4;color:#30396e;padding:3px 7px;font-size:12px;overflow-wrap:anywhere';row.append(chip)}p.append(row)}function stamp(x){return x.createdAt?.toDate().toLocaleString('ko-KR')||''}function renderPost(kind,x,full=false){const p=el('div');p.className='post';if(!full&&kind==='gallery'){p.className='gallery-cell';const b=el('button');b.className='gallery-tile';b.type='button';b.setAttribute('aria-label',x.text||'사진 확대');const im=el('img');im.src=x.image;im.alt=x.text||'참고사진';im.loading='lazy';b.append(im);b.onclick=()=>detail(kind,x);p.append(b);return p}if(!full&&kind==='library'){const b=el('button',x.title||'제목 없음');b.className='story-title';b.onclick=()=>detail(kind,x);if(x.series){const label=el('span',seriesTitle(x.series));label.className='nw-series-name';p.append(label)}p.append(b);if(x.subtitle){const sub=el('div',x.subtitle);sub.className='nw-subtitle';p.append(sub)}p.append(el('small',x.nickname+' · '+stamp(x)),el('p',String(x.text||'').slice(0,120)+(String(x.text||'').length>120?'…':'')));appendTags(p,x);const bar=el('div'),toggle=logButton('댓글',()=>detail(kind,x));toggle.classList.add('nw-reply-toggle');bar.className='talk-actions';bar.append(engagement(kind,x,toggle),toggle);const owner=el('div');owner.className='talk-owner-actions';controls(owner,kind,x,doc(db,kind,x.id),true);p.classList.add('community-post');p.append(bar,owner);return p}if(kind==='library'&&full){p.classList.add('nw-story-detail');if(x.series){const label=el('span',seriesTitle(x.series));label.className='nw-series-name';p.append(label)}}if(x.title||kind==='library')p.append(el('h3',x.title||'제목 없음'));if(kind==='library'&&x.subtitle){const sub=el('p',x.subtitle);sub.className='nw-subtitle';p.append(sub)}if(['today'].includes(kind)){p.classList.add('social-post');const head=el('div'),meta=el('div');head.className='social-head';meta.className='social-meta';meta.append(author(x),el('small',stamp(x)));head.append(meta);socialMenu(head,kind,x,doc(db,kind,x.id));p.append(head)}else p.append(author(x),el('small','　'+stamp(x)));if(kind==='library'&&x.html){const frame=el('iframe');frame.setAttribute('sandbox','allow-same-origin allow-scripts allow-presentation');frame.title='본문';frame.style.cssText='width:100%;height:240px;border:0;background:#fff';fitLibraryFrame(frame);frame.srcdoc=`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; frame-src https://www.youtube.com; img-src data:; style-src 'unsafe-inline'; font-src 'self'; form-action 'none'; base-uri 'none'"><style>html,body{margin:0}@font-face{font-family:Pretendard;src:url("nero-pretendard-variable.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}  .nero-prose{font-family:Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif;font-size:17px;line-height:1.86;font-weight:400;letter-spacing:0;word-spacing:0;color:#272a30;font-kerning:normal;font-variant-ligatures:none;text-align:left;white-space:pre-wrap;word-break:normal;overflow-wrap:break-word;tab-size:4} .nero-prose>p,.nero-prose>div{margin:0 0 1.06em;padding:0;min-height:1.86em} .nero-prose>p:last-child,.nero-prose>div:last-child{margin-bottom:0} .nero-prose img{max-width:100%;height:auto} .nero-prose table{max-width:100%;border-collapse:collapse} .nero-prose td,.nero-prose th{border:1px solid #d7dfe3;padding:8px} .nero-prose blockquote{border-left:3px solid #a1b8c9;margin-left:0;padding-left:18px;color:#626e77} .nero-prose pre{white-space:pre-wrap} .nero-prose>p.nero-normalized{margin:0 0 1.06em!important;padding:0!important;min-height:1.86em}.nero-prose>p.nero-normalized:last-child{margin-bottom:0!important} .nero-prose font[size="3"]{font-size:1em} @media(max-width:650px){.nero-prose{font-size:16px;line-height:1.75;color:#303236}.nero-prose>p,.nero-prose>div,.nero-prose>p.nero-normalized{min-height:1.75em;margin-bottom:1em!important}.nero-prose>p:last-child,.nero-prose>div:last-child,.nero-prose>p.nero-normalized:last-child{margin-bottom:0!important}} </style><body class="nero-prose">`+clean(x.html);p.append(frame)}else{const body=el(kind==='library'?'div':'p',kind==='library'?undefined:x.text||'');if(kind==='library'){body.className='nw-plain-body nero-prose';for(const line of String(x.text||'').split(/\r?\n/)){const para=el('p',line||undefined);if(!line)para.append(el('br'));body.append(para)}embedLibraryVideos(body)}p.append(body)}if(kind==='library')appendTags(p,x);if(['today'].includes(kind))appendReplyPhotos(p,x);else if(galleryImageOK(x.image)){const im=el('img');im.src=x.image;p.append(im)}const replies=el('div'),toggle=el('button',kind==='library'?'댓글':'답글 보기 / 쓰기');if(kind==='library'){replies.classList.add('nw-replies');toggle.classList.add('nw-reply-toggle')}let unsub;toggle.onclick=()=>{if(unsub){unsub();unsub=null;replies.replaceChildren();return}const list=el('div'),input=el('textarea'),send=el('button',kind==='library'?'등록':'Reply ♡');if(kind==='library')send.className='nw-send';input.maxLength=2000;input.placeholder=kind==='library'?'댓글을 남겨 주세요.':'답글을 남겨 주세요 ♡';replies.append(list,input);const picker=['today','library'].includes(kind)?photoPicker(replies):null;replies.append(send);send.onclick=()=>{if(picker?.busy||send.disabled)return;const text=input.value.trim(),images=picker?.photos||[];if(ready()&&(text||images.length)){send.disabled=true;action(async()=>{try{await sendReply(kind,x,text,images);input.value='';picker?.clear()}finally{send.disabled=false}})}};unsub=onSnapshot(query(collection(db,kind,x.id,'replies'),orderBy('createdAt'),limit(500)),s=>{list.replaceChildren(...s.docs.map(d=>{const a=d.data(),r=el('div');r.append(author(a),el('small','　'+stamp(a)));const replyText=el('div',a.text);replyText.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0';r.append(replyText);if(['today','library'].includes(kind))appendReplyPhotos(r,a);r.className='reply';if(['today'].includes(kind))socialMenu(r,kind,{id:d.id,...a},d.ref);else controls(r,kind,{id:d.id,...a},d.ref);return r}))},e=>list.textContent=e.message);watchEngagement(list,()=>{unsub?.();unsub=null})};if(['today','library'].includes(kind)){p.classList.add('community-post');const bar=el('div');bar.className='talk-actions';bar.append(engagement(kind,x,toggle),toggle);p.append(bar,replies);if(!['today'].includes(kind))controls(p,kind,x,doc(db,kind,x.id),kind==='library');const owner=el('div');owner.className='talk-owner-actions';for(const b of [...p.children].filter(n=>n.tagName==='BUTTON'))owner.append(b);if(owner.childElementCount)p.append(owner);replies.classList.add('talk-replies'); }else{p.append(engagement(kind,x,toggle),toggle,replies);controls(p,kind,x,doc(db,kind,x.id),kind==='library');}if(full&&kind!=='library'){$('reader').addEventListener('close',()=>{unsub?.()},{once:true});toggle.click()}return p}
let readerText='';function openFile(title,text,floating=false){$('reader').classList.remove('gallery-reader');$('download').hidden=false;$('readerActions').replaceChildren();$('readerTitle').textContent=title;$('readerBody').textContent=readerText=text;const r=$('reader');r.classList.toggle('floating-reader',floating);if(r.open){if(floating){window.readerWindowReset?.()}}else if(floating){r.show();window.readerWindowReset?.()}else r.showModal()}$('download').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([readerText],{type:'text/plain'}));a.download='story.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
function logButton(t,fn){const b=el('button',t);b.type='button';b.onclick=fn;return b}
function galleryImageOK(v){return typeof v==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)}
// Each new gallery record retains the existing permitted uid/text/image schema.
// One photo per record keeps the original Firestore image-size limit intact.
const galleryUI=mountGalleryThreads({
 root:$('gallery'),avatar:avatarNode,uid:()=>user?.uid,ready,compress:picture,
 async createThread(title){
  const ref=doc(collection(db,'gallery'));
  await setDoc(ref,{...base(),text:encodeGalleryRecord({kind:'thread',title}),image:''});
  return ref.id;
 },
 async createPost(threadId,caption,images){
  const root=doc(db,'gallery',threadId),post=doc(collection(db,'gallery'));
  const photoRefs=images.map(()=>doc(collection(db,'gallery')));
  await runTransaction(db,async tx=>{
   const snap=await tx.get(root);
   if(!snap.exists()||snap.data().uid!==user.uid||decodeGalleryRecord(snap.data().text)?.kind!=='thread')throw Error('타래가 삭제되었거나 접근할 수 없어요.');
   tx.set(post,{...base(),text:encodeGalleryRecord({kind:'post',threadId,caption}),image:''});
   for(let index=0;index<images.length;index++)tx.set(photoRefs[index],{...base(),text:encodeGalleryRecord({kind:'photo',threadId,postId:post.id,index}),image:images[index]});
  });
  return post.id;
 },
 async appendPhotos(threadId,target,images){
  const root=doc(db,'gallery',threadId),post=doc(db,'gallery',target.id);
  const refs=images.map(()=>doc(collection(db,'gallery')));
  if(target.startIndex+images.length>12)throw Error('한 게시물에 최대 12장까지 추가할 수 있어요.');
  await runTransaction(db,async tx=>{
   const rootSnap=await tx.get(root),snap=await tx.get(post);
   if(!rootSnap.exists()||rootSnap.data().uid!==user.uid||decodeGalleryRecord(rootSnap.data().text)?.kind!=='thread'||!snap.exists()||snap.data().uid!==user.uid)throw Error('게시물이 삭제되었거나 접근할 수 없어요.');
   const record=decodeGalleryRecord(snap.data().text);
   if(record?.kind!=='post'||record.threadId!==threadId||snap.data().text!==target.text)throw Error('다른 곳에서 게시물이 변경되었어요. 사진 추가 창을 다시 열고 시도해 주세요.');
   tx.update(post,{text:encodeGalleryRecord({...record,appendVersion:record.appendVersion+1})});
   for(let i=0;i<images.length;i++)tx.set(refs[i],{...base(),text:encodeGalleryRecord({kind:'photo',threadId,postId:target.id,index:target.startIndex+i}),image:images[i]});
  });
 },
 async edit(row,record){
  const ref=doc(db,'gallery',row.id);
  if(record.kind!=='post'){await updateDoc(ref,{text:encodeGalleryRecord(record)});return}
  await runTransaction(db,async tx=>{
   const snap=await tx.get(ref),live=snap.exists()?decodeGalleryRecord(snap.data().text):null;
   if(live?.kind!=='post'||snap.data().uid!==user.uid)throw Error('게시물이 삭제되었거나 접근할 수 없어요.');
   tx.update(ref,{text:encodeGalleryRecord({...live,caption:record.caption})});
  });
 },
 async remove(rows){
  if(rows.length>490)throw Error('사진이 많은 타래예요. 게시물을 몇 개 먼저 삭제해 주세요.');
  if(rows.some(row=>row.uid!==user.uid))throw Error('내가 등록한 게시물만 삭제할 수 있어요.');
  const batch=writeBatch(db);
  for(const row of rows)batch.delete(doc(db,'gallery',row.id));
  await batch.commit();
 },
 error(e){console.error('Gallery:',e);alert('저장 실패: '+e.message)}
});
const engagementWatch=new Map();
function watchEngagement(node,stop){engagementWatch.set(node,stop)}
new MutationObserver(()=>{for(const [node,stop] of engagementWatch)if(!node.isConnected){stop();engagementWatch.delete(node)}}).observe(document.body,{childList:true,subtree:true});


let libraryRows=[],libraryScroll=0,readingStoryId=null;
let librarySeries=[],selectedSeries=null;
// The series order is an account preference, separate from shared series and article documents.
let seriesOrder=[],seriesOrderReady=false,seriesOrderError=false,seriesOrderDraft=[],seriesOrderBusy=false,seriesDragId=null;
function cleanSeriesOrder(value){
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter(id=>typeof id==='string'&&id.length>0&&id.length<=512))].slice(0,200)
}
function orderedSeries(rows,order){
 const rank=new Map(cleanSeriesOrder(order).map((id,i)=>[id,i]));
 return [...rows].sort((a,b)=>{
  const ai=rank.get(a.id),bi=rank.get(b.id);
  if(ai!==undefined||bi!==undefined)return (ai??Number.MAX_SAFE_INTEGER)-(bi??Number.MAX_SAFE_INTEGER);
  return String(a.title||'').localeCompare(String(b.title||''),'ko')
 })
}
function moveSeriesId(ids,id,index){
 const from=ids.indexOf(id);if(from<0)return [...ids];
 const to=Math.max(0,Math.min(ids.length-1,index));
 const next=[...ids];next.splice(from,1);next.splice(to,0,id);return next
}
function seriesOrderControls(){
 const button=$('nw-order-open');button.disabled=!seriesOrderReady||seriesOrderBusy||allSeries().length<2;
 button.title=seriesOrderError?'Firebase 규칙을 게시한 뒤 다시 접속해 주세요.':'시리즈 순서 수정';
 if(seriesOrderError)$('nw-series-order-note').textContent='순서 설정 연결 실패 · Firebase 규칙 확인';
 else $('nw-series-order-note').textContent='';
}
function startSeriesOrder(){
 const ref=doc(db,'libraryOrder',user.uid);
 onSnapshot(ref,{includeMetadataChanges:true},s=>{
  if(s.metadata.hasPendingWrites)return;
  seriesOrder=cleanSeriesOrder(s.exists()?s.data().order:[]);
  seriesOrderReady=true;seriesOrderError=false;drawSeriesSidebar();
 },e=>{console.error('Series order:',e);seriesOrderReady=false;seriesOrderError=true;seriesOrderControls()});
}
function orderThumbnail(series){
 const box=el('span');box.className='nw-order-cover';
 if(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(series.cover||'')){
  const img=el('img');img.src=series.cover;img.alt='';box.append(img)
 }else box.textContent='▤';
 return box
}
function renderSeriesOrderDialog(focusId,direction){
 const host=$('nw-order-list'),entries=new Map(allSeries().map(s=>[s.id,s]));
 seriesOrderDraft=seriesOrderDraft.filter(id=>entries.has(id));
 for(const id of entries.keys())if(!seriesOrderDraft.includes(id))seriesOrderDraft.push(id);
 host.replaceChildren(...seriesOrderDraft.map((id,i)=>{
  const series=entries.get(id),row=el('div');row.className='nw-order-row';row.dataset.seriesId=id;row.draggable=!seriesOrderBusy;
  const grip=el('span','⠿');grip.className='nw-order-grip';grip.setAttribute('aria-hidden','true');grip.title='끌어서 위치 변경';
  const name=el('span',series.title);name.className='nw-order-name';
  const arrows=el('div');arrows.className='nw-order-arrows';
  const up=el('button','↑'),down=el('button','↓');up.type=down.type='button';
  up.setAttribute('aria-label',series.title+' 위로 이동');down.setAttribute('aria-label',series.title+' 아래로 이동');
  up.dataset.direction='up';down.dataset.direction='down';up.disabled=seriesOrderBusy||i===0;down.disabled=seriesOrderBusy||i===seriesOrderDraft.length-1;
  const move=(delta,dir)=>{seriesOrderDraft=moveSeriesId(seriesOrderDraft,id,i+delta);renderSeriesOrderDialog(id,dir)};
  up.onclick=()=>move(-1,'up');down.onclick=()=>move(1,'down');arrows.append(up,down);
  row.append(grip,orderThumbnail(series),name,arrows);
  row.addEventListener('dragstart',e=>{if(seriesOrderBusy)return;seriesDragId=id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);row.classList.add('dragging')});
  row.addEventListener('dragover',e=>{if(seriesDragId&&seriesDragId!==id){e.preventDefault();e.dataTransfer.dropEffect='move';row.classList.add('drop-target')}});
  row.addEventListener('dragleave',()=>row.classList.remove('drop-target'));
  row.addEventListener('drop',e=>{e.preventDefault();row.classList.remove('drop-target');if(seriesOrderBusy||!seriesDragId)return;seriesOrderDraft=moveSeriesId(seriesOrderDraft,seriesDragId,i);seriesDragId=null;renderSeriesOrderDialog()});
  row.addEventListener('dragend',()=>{seriesDragId=null;row.classList.remove('dragging');host.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'))});
  return row
 }));
 $('nw-order-save').disabled=seriesOrderBusy||seriesOrderDraft.length<2;
 $('nw-order-cancel').disabled=seriesOrderBusy;
 if(focusId){const row=[...host.children].find(x=>x.dataset.seriesId===focusId);const button=row?.querySelector('[data-direction="'+direction+'"]');if(button&&!button.disabled)button.focus();else row?.querySelector('button:not(:disabled)')?.focus()}
}
$('nw-order-open').onclick=()=>{
 if(!seriesOrderReady||seriesOrderBusy)return;
 seriesOrderDraft=allSeries().map(s=>s.id);$('nw-order-message').textContent='';renderSeriesOrderDialog();$('nw-order-dialog').showModal();
};
$('nw-order-cancel').onclick=()=>{if(!seriesOrderBusy)$('nw-order-dialog').close()};
$('nw-order-dialog').addEventListener('cancel',e=>{if(seriesOrderBusy)e.preventDefault()});
$('nw-order-save').onclick=async()=>{
 if(seriesOrderBusy||!seriesOrderReady)return;
 const live=allSeries().map(s=>s.id),order=cleanSeriesOrder([...seriesOrderDraft.filter(id=>live.includes(id)),...live]);
 if(order.length!==live.length){$('nw-order-message').textContent='시리즈가 너무 많아 순서를 저장할 수 없어요.';return}
 seriesOrderBusy=true;$('nw-order-message').textContent='저장 중…';renderSeriesOrderDialog();seriesOrderControls();
 try{
  await setDoc(doc(db,'libraryOrder',user.uid),{order,updatedAt:serverTimestamp()});
  seriesOrder=order;$('nw-order-dialog').close();drawSeriesSidebar()
 }catch(e){console.error(e);$('nw-order-message').textContent='저장하지 못했어요. Firebase 규칙과 인터넷 연결을 확인해 주세요.'}
 finally{seriesOrderBusy=false;renderSeriesOrderDialog();seriesOrderControls()}
};

function seriesTitle(value){return librarySeries.find(x=>x.id===value)?.title||value||''}
function allSeries(){
 const map=new Map(librarySeries.map(x=>[x.id,x]));
 for(const x of libraryRows){if(x.series&&!map.has(x.series))map.set(x.series,{id:x.series,title:x.series,cover:''})}
 return orderedSeries([...map.values()],seriesOrder);
}
function drawSeriesSidebar(){
 const list=$('nw-series-list'),counts=new Map();for(const x of libraryRows)if(x.series)counts.set(x.series,(counts.get(x.series)||0)+1);
 $('nw-series-all').setAttribute('aria-pressed',String(selectedSeries===null));
 list.replaceChildren(...allSeries().map(x=>{
  const b=el('button');b.type='button';b.className='nw-series-item';b.setAttribute('aria-pressed',String(selectedSeries===x.id));
  const cover=el('span');cover.className='nw-series-cover';
  if(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.cover||'')){const img=el('img');img.src=x.cover;img.alt='';cover.append(img)}else cover.textContent='▤';
  const label=el('span');label.className='nw-series-label';const name=el('span',x.title);name.className='nw-series-title';label.append(name,el('small',(counts.get(x.id)||0)+'편'));b.append(cover,label);
  b.onclick=()=>chooseSeries(x.id);return b
 }));
 seriesOrderControls();
}
function setSeriesExpanded(expanded){
 $('nw-series-toggle').setAttribute('aria-expanded',String(expanded));
 $('nw-series-sidebar').classList.toggle('nw-series-expanded',expanded);
}
$('nw-series-toggle').onclick=()=>setSeriesExpanded($('nw-series-toggle').getAttribute('aria-expanded')!=='true');
function chooseSeries(value){
 setSeriesExpanded(false);
 selectedSeries=value;showLibraryList();libraryScroll=0;$('libraryFeed').scrollTop=0;
 const link=document.querySelector('#library .nw-compose');link.href=value===null?'library.html':'library.html?series='+encodeURIComponent(value);
 drawLibrary()
}
$('nw-series-all').onclick=()=>chooseSeries(null);
window.addEventListener('nero-library-home',()=>chooseSeries(null));
function startLibrarySeries(){
 startSeriesOrder();
 onSnapshot(collection(db,'librarySeries'),s=>{librarySeries=s.docs.map(d=>({id:d.id,...d.data()}));$('nw-series-status').textContent='';drawLibrary()},e=>{$('nw-series-status').textContent='시리즈를 불러오지 못했어요. Firebase 규칙을 확인해 주세요.';console.error(e)});
}

function drawLibrary(){
 const host=$('libraryFeed'),q=$('nw-search').value.trim().toLocaleLowerCase();
 const rows=libraryRows.filter(x=>(selectedSeries===null||x.series===selectedSeries)&&[x.title,x.subtitle,x.nickname,x.tags,x.text,seriesTitle(x.series)].some(v=>String(v||'').toLocaleLowerCase().includes(q)));drawSeriesSidebar();
 if($('nw-sort').value==='oldest')rows.reverse();
 $('nw-count').textContent=(q?'검색 결과 ':selectedSeries===null?'전체 글 ':seriesTitle(selectedSeries)+' ')+rows.length;
 host.replaceChildren(...rows.map(x=>renderPost('library',x)));
 if(!rows.length){const p=el('p',q?'검색 결과가 없어요.':'아직 등록된 글이 없어요.');p.className='nw-empty';host.append(p)}
 refreshEpisodeNav();
}
// The Firestore library snapshot is newest-first. Reading order is always
// oldest-first within the exact series ID, independent of search/list sort.
function episodeNeighbors(rows,id){
 const current=rows.find(row=>row.id===id);
 if(!current?.series)return null;
 const ordered=rows.filter(row=>row.series===current.series).reverse();
 const index=ordered.findIndex(row=>row.id===id);
 return {prev:ordered[index-1]||null,next:ordered[index+1]||null};
}
function refreshEpisodeNav(){
 const top=$('nw-episode-top'),bottom=$('nw-episode-bottom');
 const pair=episodeNeighbors(libraryRows,readingStoryId);
 for(const [nav,compact] of [[top,true],[bottom,false]]){
  if(!nav)continue;
  nav.hidden=!pair;
  if(!pair){nav.replaceChildren();delete nav.dataset.pair;continue}
  const signature=JSON.stringify([readingStoryId,pair.prev?.id,pair.prev?.title,pair.next?.id,pair.next?.title]);
  if(nav.dataset.pair===signature)continue;
  nav.dataset.pair=signature;
  nav.replaceChildren(...['prev','next'].map(dir=>{
   const target=pair[dir],label=dir==='prev'?'← 이전 화':'다음 화 →';
   const button=el('button');button.type='button';button.className='nw-episode-button nw-episode-'+dir;
   button.disabled=!target;
   const title=target?(target.title||'제목 없음'):(dir==='prev'?'이전 화 없음':'다음 화 없음');
   button.title=title;button.setAttribute('aria-label',target?label+': '+title:title);
   button.append(el('span',label));
   if(!compact){const name=el('strong',title);name.className='nw-episode-title';button.append(name)}
   button.onclick=()=>{
    const live=episodeNeighbors(libraryRows,readingStoryId)?.[dir];
    if(!live)return;
    showLibraryStory(live);
    const heading=$('nw-reading').querySelector('.nw-story-detail>h3');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
   };
   return button;
  }));
 }
}
function showLibraryList(){
 readingStoryId=null;
 refreshEpisodeNav();
 resetMobileReader();$('library').classList.remove('nw-mobile-reading');
 $('nw-series-sidebar').hidden=false;$('nw-reading').replaceChildren();$('nw-reading').hidden=true;$('nw-reading-tools').hidden=true;
 $('nw-list-tools').hidden=false;$('libraryFeed').hidden=false;$('libraryFeed').scrollTop=libraryScroll;
}
function showLibraryStory(x){
 if(!$('libraryFeed').hidden)libraryScroll=$('libraryFeed').scrollTop;
 window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:'library'}));
 $('nw-series-sidebar').hidden=true;$('libraryFeed').hidden=true;$('nw-list-tools').hidden=true;
 $('nw-current').textContent=x.title||'제목 없음';$('nw-reading-tools').hidden=false;
 const host=$('nw-reading'),story=renderPost('library',x,true);
 const bottom=el('nav');bottom.id='nw-episode-bottom';bottom.className='nw-episode-nav nw-episode-bottom';
 bottom.setAttribute('aria-label','시리즈 회차 이동');bottom.hidden=true;
 const actions=story.querySelector('.talk-actions');
 story.insertBefore(bottom,actions||null);
 readingStoryId=x.id;host.hidden=false;host.replaceChildren(story);host.scrollTop=0;
 refreshEpisodeNav();
 $('library').classList.add('nw-mobile-reading');resetMobileReader();
}
// Mobile reader: overlay chrome without changing the scroll viewport.
const readerMobile=matchMedia('(max-width:650px)');
const readerHost=$('nw-reading'), readerWindow=$('library');
let readerIdle;
function resetMobileReader(){clearTimeout(readerIdle);readerWindow.classList.remove('nw-reader-scrolling');}
function mobileReaderScroll(){
 if(!readerMobile.matches||readerHost.hidden||readerWindow.hidden)return;
 readerWindow.classList.add('nw-reader-scrolling');clearTimeout(readerIdle);
 readerIdle=setTimeout(resetMobileReader,300);
}
readerHost.addEventListener('scroll',mobileReaderScroll,{passive:true});
readerMobile.addEventListener('change',resetMobileReader);
new MutationObserver(()=>{if(readerWindow.hidden)resetMobileReader();}).observe(readerWindow,{attributes:true,attributeFilter:['hidden']});
$('nw-back').onclick=showLibraryList;
$('nw-search').addEventListener('input',drawLibrary);
$('nw-sort').addEventListener('change',drawLibrary);
function youtubeVideoId(value){
 try{const u=new URL(value.trim());if(!['https:','http:'].includes(u.protocol))return null;const h=u.hostname.toLowerCase();let id=null;
 if(h==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(h)){id=u.pathname==='/watch'?u.searchParams.get('v'):/^\/(shorts|live|embed)\//.test(u.pathname)?u.pathname.split('/')[2]:null;}
 return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;}catch{return null;}
}
function embedLibraryVideos(body){
 const d=body.ownerDocument;
 function player(id){const wrap=d.createElement('div');wrap.style.cssText='margin:16px 0;white-space:normal;max-width:100%';const video=d.createElement('iframe');video.title='YouTube 동영상';video.src='https://www.youtube.com/embed/'+id;video.style.cssText='display:block;width:100%;aspect-ratio:16/9;border:0';video.allow='encrypted-media; picture-in-picture; fullscreen';video.allowFullscreen=true;video.referrerPolicy='strict-origin-when-cross-origin';video.loading='lazy';const link=d.createElement('a');link.href='https://www.youtube.com/watch?v='+id;link.textContent='YouTube에서 보기';link.style.cssText='font-size:12px;color:#717D85';wrap.append(video,link);return wrap;}
 for(const a of [...body.querySelectorAll('a')]){const id=youtubeVideoId(a.getAttribute('href')||'');if(id)a.replaceWith(player(id));}
 const walker=d.createTreeWalker(body,4);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes){if(n.parentElement.closest('a,iframe'))continue;const value=n.nodeValue;const re=/https?:\/\/[^\s<>"']+/g;let m,last=0;const frag=d.createDocumentFragment();while((m=re.exec(value))){const id=youtubeVideoId(m[0]);if(!id)continue;frag.append(d.createTextNode(value.slice(last,m.index)),player(id));last=m.index+m[0].length;}if(last){frag.append(d.createTextNode(value.slice(last)));n.replaceWith(frag);}}
}

function fitLibraryFrame(frame){
 let ro;
 frame.addEventListener('load',()=>{
  ro?.disconnect();try{
   const body=frame.contentDocument?.body;if(!body)return;
   embedLibraryVideos(body);
   const fit=()=>{if(!frame.isConnected){ro?.disconnect();return}const height=Math.max(32,Math.ceil(body.getBoundingClientRect().height)+2);if(Math.abs(parseFloat(frame.style.height)-height)>1)frame.style.height=height+'px'};
   // Never allow script execution or navigation initiated by untrusted HTML.
   for(const a of body.querySelectorAll('a'))a.addEventListener('click',e=>{e.preventDefault();if(/^https?:\/\//i.test(a.href))window.open(a.href,'_blank','noopener,noreferrer')});
   fit();ro=new ResizeObserver(fit);ro.observe(body);watchEngagement(frame,()=>ro?.disconnect());
  }catch{}
 });
}

function socialMenu(parent,kind,x,ref){const menu=el('details'),summary=el('summary','···'),items=el('div');menu.className='social-menu';summary.setAttribute('aria-label','게시글 메뉴');controls(items,kind,x,ref);if(!items.childElementCount)return;items.addEventListener('click',()=>menu.open=false);menu.append(summary,items);parent.append(menu);}
function desktopPhotoSync(accountUid){
 const ref=id=>doc(db,'desktopPhotos',accountUid,'slots',id);
 return {
  listen:(id,next,error)=>onSnapshot(ref(id),{includeMetadataChanges:true},snap=>{
   if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites)next(snap.exists()?snap.data():null)
  },error),
  put:(id,image)=>setDoc(ref(id),{image,updatedAt:serverTimestamp()}),
  migrate:(id,image)=>runTransaction(db,async tx=>{
   const r=ref(id),snap=await tx.get(r);
   if(snap.exists())return false;
   tx.set(r,{image,updatedAt:serverTimestamp()});return true
  })
 }
}

const diaryUI=mountDiary({
 uid:()=>user?.uid,ready,
 saveCats:cats=>setDoc(doc(db,'diaryCategories',user.uid),{data:JSON.stringify(cats)}),
 async save(old,patch){
  if(!ready())throw Error('로그인 상태를 확인해 주세요.');
  if(old&&old.uid!==user.uid)throw Error('본인 기록만 수정할 수 있어요.');
  // Keep previous attachments and document IDs: existing reactions remain valid.
  if(old&&new TextEncoder().encode(JSON.stringify({...old,...patch})).length>950000)throw Error('기존 사진과 새 편집 데이터를 합친 용량이 너무 커요. 사진을 줄여 주세요.');
  if(old){await updateDoc(doc(db,'today',old.id),patch);return {...old,...patch}}
  const data={...base(),...patch,image:'',images:[]};const ref=await addDoc(collection(db,'today'),data);
  return {...data,id:ref.id,createdAt:{toDate:()=>new Date()}};
 },
 remove:x=>deleteDoc(doc(db,'today',x.id)),
 reactions:x=>{const r=renderPost('today',{...x,text:'',image:'',images:[],title:''});r.querySelector('.social-head')?.remove();return r}
});diaryUI.init();
function startDiaryCategories(){
 onSnapshot(doc(db,'diaryCategories',user.uid),snap=>{try{diaryUI.categories(JSON.parse(snap.data()?.data||'[]'))}catch{diaryUI.categories([])}},e=>console.error('Diary categories',e));
}
const memoUI=mountMemo($('memoApp'));
const DESKTOP_NOTE_RECORD_ID='__nero_desktop_sticky_note_v1__';
function desktopNoteSync(uid){
 const ref=doc(db,'memoUsers',uid,'notes',DESKTOP_NOTE_RECORD_ID);
 const read=snap=>snap.exists()?{text:snap.data().text,revision:snap.data().revision}:{text:'',revision:0};
 return {
  listen:(next,error)=>onSnapshot(ref,{includeMetadataChanges:true},snap=>{
   if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites)next(read(snap));
  },error),
  save:(text,expected)=>runTransaction(db,async tx=>{
   const snap=await tx.get(ref),current=read(snap);
   if(current.text===text&&snap.exists())return {...current,conflict:false};
   if(current.revision!==expected)return {...current,conflict:true};
   const patch={title:'Desktop Memo',text,categoryId:'',revision:current.revision+1,updatedAt:serverTimestamp()};
   if(snap.exists())tx.update(ref,patch);else tx.set(ref,{...patch,createdAt:serverTimestamp()});
   return {text,revision:patch.revision,conflict:false};
  })
 };
}
function startMemo(uid){
 const records=collection(db,'memoUsers',uid,'notes');
 const categories=doc(db,'memoUsers',uid,'settings','categories');
 const conflict='다른 기기에서 변경된 내용이에요. 목록으로 돌아가 최신 내용을 확인해 주세요.';
 memoUI.connect({
  async save(old,patch){
   if(!old){
    const ref=doc(records);
    const value={...patch,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),revision:1};
    await setDoc(ref,value);
    return {id:ref.id,...patch,createdAt:new Date(),updatedAt:new Date(),revision:1}
   }
   const ref=doc(records,old.id);
   return runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(!snap.exists()||snap.data().revision!==old.revision)throw Error(conflict);
    const revision=old.revision+1;
    tx.update(ref,{...patch,updatedAt:serverTimestamp(),revision});
    return {id:old.id,...snap.data(),...patch,updatedAt:new Date(),revision}
   })
  },
  async remove(old){
   const ref=doc(records,old.id);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(!snap.exists()||snap.data().revision!==old.revision)throw Error(conflict);
    tx.delete(ref)
   })
  },
  async saveCats(cats,expected){
   const data=JSON.stringify(cats);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(categories);
    const current=snap.exists()?snap.data().revision:0;
    if(current!==expected)throw Error(conflict);
    tx.set(categories,{data,revision:expected+1,updatedAt:serverTimestamp()})
   })
  }
 });
 onSnapshot(query(records,orderBy('createdAt','desc')),s=>memoUI.rows(s.docs.filter(d=>d.id!==INTRO_RECORD_ID&&d.id!==DESKTOP_NOTE_RECORD_ID).map(d=>({id:d.id,...d.data()}))),e=>memoUI.error('notes',e));
 onSnapshot(categories,s=>{
  try{const v=s.exists()?s.data():{data:'[]',revision:0};const cats=JSON.parse(v.data);
   if(!Array.isArray(cats)||!Number.isInteger(v.revision))throw Error('카테고리 데이터 형식을 확인해 주세요.');
   memoUI.categories(cats,v.revision)
  }catch(e){memoUI.error('categories',e)}
 },e=>memoUI.error('categories',e));
}
// Account-private intro: reuse the existing permitted note schema without
// changing Firebase security rules or touching any regular memo documents.
function desktopIntroSync(uid){
 const ref=doc(db,'memoUsers',uid,'notes',INTRO_RECORD_ID);
 return {
  async read(){
   const snap=await getDocFromServer(ref);
   return snap.exists()?{value:JSON.parse(snap.data().text),revision:snap.data().revision}:{value:null,revision:0};
  },
  async save(value,expected){
   const text=JSON.stringify(value);
   if(text.length>190000||new TextEncoder().encode(text).length>195000)throw Error('자기소개 내용이나 사진의 용량이 너무 커요.');
   return runTransaction(db,async tx=>{
    const snap=await tx.get(ref),revision=snap.exists()?snap.data().revision:0;
    if(revision!==expected)throw Error('다른 기기에서 수정된 내용이 있어요. 지금 작성한 내용을 복사한 뒤 취소하고 다시 열어 주세요.');
    const patch={title:'Nero Drop 자기소개',text,categoryId:'',revision:revision+1,updatedAt:serverTimestamp()};
    if(snap.exists())tx.update(ref,patch);
    else tx.set(ref,{...patch,createdAt:serverTimestamp()});
    return revision+1;
   });
  }
 };
}

try{
 if(firebaseConfig.apiKey==='PASTE_API_KEY')throw Error('firebase-config.js 설정 필요');
 const app=initializeApp(firebaseConfig);db=getFirestore(app);const auth=getAuth(app);
 user=await requireAccount(auth,db);
 $('logout').onclick=()=>logout(auth);
 mountIntro($('neroIntro'),desktopIntroSync(user.uid));
 window.dispatchEvent(new CustomEvent("ourdays-account-ready",{detail:{uid:user.uid,photoSync:desktopPhotoSync(user.uid),noteSync:desktopNoteSync(user.uid)}}));
 startMemo(user.uid);
 const p=await getDoc(doc(db,'profiles',user.uid));if(p.exists())profile=p.data();
 if(!profile){const nickname=prompt('처음 사용하는 계정의 표시 이름을 입력해 주세요.')?.trim().slice(0,20);if(nickname){profile={nickname,avatar:'♡'};await setDoc(doc(db,'profiles',user.uid),profile)}}
 startLibrarySeries();startDiaryCategories();
 for(const kind of ['today','gallery','library'])onSnapshot(query(collection(db,kind),orderBy('createdAt','desc')),s=>{
  const rows=s.docs.map(d=>({id:d.id,...d.data()}));
  if(kind==='today')diaryUI.rows(rows);else if(kind==='library'){libraryRows=rows;drawLibrary()}else{galleryUI.rows(rows)}
 },e=>{console.error(kind,e);if(kind==='gallery')$('galleryTotal').textContent='사진 연결 실패';$('status').textContent=e.message});
 if(new URLSearchParams(location.search).get('open')==='library')window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:'library'}));
}catch(e){console.error(e);$('status').textContent=e.message;if(document.documentElement.classList.contains('nd-active'))alert('연결 실패: '+e.message)}
async function sendReply(kind,x,text,images=[]){
 const ref=doc(collection(db,kind,x.id,'replies'));
 const batch=writeBatch(db);batch.set(ref,{...base(),text,...(['today','library'].includes(kind)?{images}: {})});
 if(x.uid!==user.uid)batch.set(doc(db,'inboxes',x.uid,'items',ref.id),{sender:user.uid,nickname:profile.nickname,avatar:profile.avatar,kind,postId:x.id,replyId:ref.id,createdAt:serverTimestamp(),read:false});
 await batch.commit();
}
function engagement(kind,x,toggle){
 const row=el('div'),btn=el('button'),heart=el('span'),num=el('span'),comments=el('span');
 row.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0';
 btn.style.cssText='display:inline-flex;align-items:center;gap:5px;padding:3px 7px';btn.className='nw-like-button';btn.setAttribute('aria-pressed','false');heart.className='nw-heart';heart.setAttribute('aria-hidden','true');num.className='nw-like-count';btn.append(heart,num);row.append(btn);if(!toggle)row.append(comments);
 num.textContent='…';btn.disabled=true;let liked=false,busy=false,loaded=false;
 const likes=collection(db,kind,x.id,'likes'),mine=doc(likes,user.uid);
 const stop1=onSnapshot(likes,s=>{liked=s.docs.some(d=>d.id===user.uid);loaded=true;num.textContent=String(s.size);btn.setAttribute('aria-label',(liked?'좋아요 취소':'좋아요')+' '+s.size);btn.setAttribute('aria-pressed',String(liked));btn.title=liked?'좋아요 취소':'좋아요';btn.disabled=busy},()=>{btn.disabled=true;num.textContent='!'});
 const stop2=onSnapshot(collection(db,kind,x.id,'replies'),s=>{if(toggle){toggle.textContent=kind==='library'?'댓글 '+s.size:'답글 보기 / 쓰기 ('+s.size+')';if(['today'].includes(kind))toggle.dataset.shortLabel='💬 '+s.size;}else comments.textContent='댓글 '+s.size},()=>{comments.textContent='댓글 —'});
 btn.onclick=()=>{if(!ready()||busy||!loaded)return;busy=true;btn.disabled=true;action(async()=>{try{const current=await getDoc(mine);if(current.exists()){await deleteDoc(mine);return}const batch=writeBatch(db),notice=doc(collection(db,'inboxes',x.uid,'items'));batch.set(mine,{...base(),eventId:notice.id});if(x.uid!==user.uid)batch.set(notice,{type:'like',sender:user.uid,nickname:profile.nickname,avatar:profile.avatar,kind,postId:x.id,createdAt:serverTimestamp(),read:false});await batch.commit();}finally{busy=false;btn.disabled=!loaded}})};
 watchEngagement(row,()=>{stop1();stop2()});return row;
}
