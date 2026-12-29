import {mountDiary} from './diary.js?v=2';

// Private account preferences, separate from public profile data.
import {defaultTheme,normalizeTheme,applyTheme,themeUI} from './window-theme.js?v=pet-1';
async function initAccountSettings(db,user){
 const ref=doc(db,'userSettings',user.uid),wall=$('wall'),neon=$('settingsNeon'),pets=$('petsEnabled'),ui=themeUI();
 const defaults={wall:'#8baacb',neon:true,pets:true,windowTheme:defaultTheme};
 let saved={...defaults},loaded=false,busy=false;
 const button=$('settingsSave'),themeButton=$('windowThemeSave');
 function resetDesktop(){window.dispatchEvent(new CustomEvent('ourdays-apply-wall',{detail:saved.wall}));neon.checked=saved.neon;pets.checked=saved.pets;}
 function reset(){resetDesktop();ui.set(saved.windowTheme);}
 function applyDesktop(){document.body.style.backgroundColor=saved.wall;document.body.classList.toggle('os-neon-off',!saved.neon);localStorage.setItem('wall',saved.wall);localStorage.setItem('ourdays.neon',saved.neon?'on':'off');window.dispatchEvent(new CustomEvent('ourdays-apply-pets',{detail:saved.pets}));}
 function disabled(){button.disabled=themeButton.disabled=!loaded||busy;}
 disabled();applyTheme(defaultTheme);
 try{const snap=await getDoc(ref);const d=snap.exists()?snap.data():defaults;saved={wall:/^#[0-9a-f]{6}$/i.test(d.wall)?d.wall:defaults.wall,neon:d.neon!==false,pets:d.pets!==false,windowTheme:normalizeTheme(d.windowTheme)};reset();applyDesktop();applyTheme(saved.windowTheme);if(!snap.exists())await setDoc(ref,{wall:saved.wall,neon:saved.neon,pets:saved.pets});loaded=true;}catch(e){console.error(e);alert('개인 설정을 불러오지 못했어요.');}disabled();
 async function save(kind){if(!loaded||busy)return;busy=true;disabled();const patch=kind==='desktop'?{wall:wall.value,neon:neon.checked,pets:pets.checked}:{windowTheme:ui.get()};try{await setDoc(ref,patch,{merge:true});saved={...saved,...patch};if(kind==='desktop'){resetDesktop();applyDesktop();}else{ui.set(saved.windowTheme);applyTheme(saved.windowTheme);}}catch(e){console.error(e);alert('개인 설정을 저장하지 못했어요. 다시 시도해 주세요.');}finally{busy=false;disabled();}}
 pets.addEventListener('change',async()=>{if(!loaded||busy){pets.checked=saved.pets;return}busy=true;disabled();const value=pets.checked;try{await setDoc(ref,{pets:value},{merge:true});saved.pets=value;window.dispatchEvent(new CustomEvent('ourdays-apply-pets',{detail:value}));}catch(e){pets.checked=saved.pets;alert('캐릭터 설정을 저장하지 못했어요.');}finally{busy=false;disabled();}});button.onclick=()=>save('desktop');themeButton.onclick=()=>save('window');$('settingsCancel').onclick=resetDesktop;$('windowThemeCancel').onclick=()=>ui.set(saved.windowTheme);window.addEventListener('ourdays-settings-cancel',reset);
}
import {specialDays} from './special-days.js?v=pixel-marks-6';
import {requireAccount,changePassword,logout} from './auth.js?v=neroworld3';
import {picker,avatarNode} from './icons.js?v=profile-order-1';
import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js?v=dream9';
import {getFirestore,collection,addDoc,onSnapshot,query,orderBy,limit,serverTimestamp,doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,writeBatch,where,runTransaction} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const $=id=>document.getElementById(id), el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};let db,user,profile,cache={talk:[],manual:[]};
const names={today:'💬 Diary',talk:'🖥 2HJ Talk',archive:'📁 Archive',library:'📚 Library',gallery:'🖼 Gallery',profile:'🐈 My Profile',settings:'⚙ Settings',playlist:'♫ Playlist',calendar:'▦ Calendar',paint:'🎨 Paint.exe',favorites:'♥ Favorites',pet:'♥ Pet.exe'};for(const [id,name] of Object.entries(names)){const b=el('button'),s=name.indexOf(' ');const im=document.createElement('img');im.src=({today:'letter',talk:'computer',archive:'folder-retro',library:'books-retro',gallery:'camera',profile:'profile-lcd',settings:'disk',playlist:'cd',calendar:'calendar-retro',paint:'paint-retro',favorites:'cassette-basic',pet:'pet-icon'}[id])+'.png';im.alt='';b.append(im,el('span',name.slice(s+1)));b.onclick=()=>{$(id).hidden=false;$(id).scrollIntoView({behavior:'smooth',block:'nearest'})};$('icons').append(b)}document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).hidden=true);$('start').onclick=()=>$('icons').scrollIntoView();$('wall').onchange=()=>{document.body.style.backgroundColor=$('wall').value;localStorage.setItem('wall', $('wall').value)};document.body.style.backgroundColor=localStorage.getItem('wall')||'#8baacb';setInterval(()=>$('clock').textContent=new Date().toLocaleTimeString('ko-KR'),1000);
function ready(){if(!user||!profile){alert('연결 상태를 확인하고 My Profile에서 닉네임을 저장하세요.');return false}return true}function base(){return {uid:user.uid,nickname:profile.nickname,avatar:profile.avatar,createdAt:serverTimestamp()}}async function action(fn){try{await fn()}catch(e){alert('저장 실패: '+e.message)}}
async function picture(f){if(!f)return '';if(f.size>15000000)throw Error('15MB 이하 사진을 선택하세요.');const im=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,1000/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();for(let q=.8;q>=.15;q-=.1){const s=c.toDataURL('image/jpeg',q);if(s.length<240000)return s}throw Error('사진이 너무 큽니다.');}
const talkImageOK=v=>typeof v==='string'&&/^data:image\/(webp|jpeg);base64,[a-z0-9+/=]+$/i.test(v);
function talkPhotos(x){return (Array.isArray(x.images)?x.images:[x.image]).filter(talkImageOK).slice(0,3)}
async function compressTalk(f){if(f.size>15000000)throw Error('15MB 이하 사진을 선택하세요.');const im=await createImageBitmap(f);try{const c=el('canvas');for(const size of [1000,800,600,400]){const r=Math.min(1,size/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);for(const q of [.82,.65,.45,.25]){let v=c.toDataURL('image/webp',q);if(!v.startsWith('data:image/webp'))v=c.toDataURL('image/jpeg',q);if(talkImageOK(v)&&v.length<=180000)return v}}throw Error('사진을 압축할 수 없어요.')}finally{im.close()}}
function photoViewer(src){const d=el('dialog');d.className='talk-photo-viewer';const h=el('h2','Photo Viewer.exe'),close=logButton('×',()=>d.close()),im=el('img'),body=el('div'),grip=el('div');body.className='photo-fit-body';grip.className='photo-resize-grip';close.setAttribute('aria-label','닫기');h.append(close);im.src=src;im.alt='첨부 사진';body.append(im);d.append(h,body,grip);document.body.append(d);const force=(node,styles)=>Object.entries(styles).forEach(([k,v])=>node.style.setProperty(k,v,'important'));force(d,{display:'flex','flex-direction':'column',position:'fixed',inset:'0',margin:'auto',width:'min(640px, calc(100vw - 24px))',height:'min(520px, 75dvh)','min-width':'0','min-height':'0','max-width':'calc(100vw - 24px)','max-height':'80dvh','box-sizing':'border-box',overflow:'hidden',resize:'none',padding:'4px',background:'#e3dfd5'});force(h,{display:'flex','align-items':'center','justify-content':'space-between',flex:'0 0 auto',width:'100%','box-sizing':'border-box',margin:'0',overflow:'hidden'});force(body,{position:'relative',flex:'1 1 0','min-width':'0','min-height':'0',width:'100%',overflow:'hidden'});force(im,{position:'absolute',inset:'0',display:'block',width:'100%',height:'100%','min-width':'0','min-height':'0','max-width':'100%','max-height':'100%','object-fit':'contain','object-position':'center',margin:'0',padding:'0'});grip.addEventListener('pointerdown',e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const r=d.getBoundingClientRect(),x=e.clientX,y=e.clientY;const move=m=>{force(d,{inset:'auto',left:Math.max(0,r.left)+'px',top:Math.max(0,r.top)+'px',margin:'0',width:Math.max(180,Math.min(innerWidth-r.left-8,r.width+m.clientX-x))+'px',height:Math.max(140,Math.min(innerHeight-r.top-8,r.height+m.clientY-y))+'px'})};const end=()=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end)};grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end)});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()}
function appendTalkPhotos(host,x){const photos=talkPhotos(x);if(!photos.length)return;const row=el('div');row.className='talk-photos';for(const src of photos){const b=logButton('',()=>photoViewer(src)),im=el('img');im.src=src;im.alt='첨부 사진 확대';im.loading='lazy';im.style.cssText='display:block!important;width:96px!important;height:76px!important;max-width:96px!important;max-height:76px!important;object-fit:contain!important;margin:0!important';b.style.cssText='display:inline-flex!important;width:auto!important;max-width:106px!important;padding:2px!important;margin:0!important';b.append(im);row.append(b)}host.append(row)}
function photoPicker(host){const wrap=el('div'),preview=el('div'),input=el('input'),pick=logButton('',()=>input.click()),icon=el('img');wrap.className='talk-photo-picker';preview.className='talk-photo-preview';input.type='file';input.accept='image/*';input.multiple=true;input.hidden=true;icon.src='camera.png';icon.alt='';icon.style.cssText='width:16px!important;height:16px!important;max-width:16px!important;max-height:16px!important;margin:0!important;object-fit:contain!important';pick.style.cssText='display:inline-flex!important;align-items:center!important;gap:4px!important;width:auto!important;height:30px!important;padding:3px 6px!important';if(host.classList.contains('nw-replies')){pick.classList.add('nw-photo-pick');pick.append(el('span','▧'),el('span','사진 첨부'))}else pick.append(icon,el('span','Photo'));pick.setAttribute('aria-label','사진 첨부');pick.title='사진 첨부 (최대 3장)';let photos=[],busy=false;function draw(){preview.replaceChildren();for(const [i,src] of photos.entries()){const cell=el('div'),im=el('img'),remove=logButton('×',()=>{photos.splice(i,1);draw()});im.src=src;im.alt='첨부 미리보기';im.style.cssText='width:60px!important;height:60px!important;max-width:60px!important;max-height:60px!important;object-fit:contain!important;margin:0!important';remove.setAttribute('aria-label','사진 삭제');cell.append(im,remove);preview.append(cell)}pick.disabled=busy||photos.length>=3}input.onchange=async()=>{const files=[...input.files];input.value='';if(busy)return;if(files.length+photos.length>3)return alert('사진은 최대 3장까지 첨부할 수 있어요.');busy=true;draw();try{for(const f of files)photos.push(await compressTalk(f))}catch(e){alert(e.message)}finally{busy=false;draw()}};wrap.append(pick,input,preview);host.append(wrap);if(host.matches('form[data-post="talk"],form[data-post="today"]')){host.style.setProperty('display','grid','important');host.style.gridTemplateColumns='max-content max-content minmax(0,1fr)';host.querySelector('textarea').style.gridColumn='1/-1';wrap.style.setProperty('display','contents','important');pick.style.gridColumn='2';pick.style.gridRow='2';preview.style.gridColumn='1/-1';preview.style.gridRow='3';}return {get busy(){return busy},get photos(){return [...photos]},clear(){photos=[];draw()}}}
const todayForm=document.querySelector('[data-post="today"]');todayForm.querySelector('input[type=file]').remove();const todayPicker=photoPicker(todayForm);todayForm.querySelector('textarea').required=false;
const talkForm=document.querySelector('[data-post="talk"]'),talkPicker=photoPicker(talkForm);talkForm.querySelector('textarea').required=false;
$('profileForm').onsubmit=e=>{e.preventDefault();if(!user)return alert('Firebase 연결 필요');action(async()=>{const p={nickname:$('nick').value.trim(),avatar:$('avatar').value};if(!p.nickname)return;await setDoc(doc(db,'profiles',user.uid),p);profile=p;drawComposerProfiles();alert('닉네임 저장 완료')})};
for(const f of document.querySelectorAll('[data-post]'))f.onsubmit=e=>{e.preventDefault();if(!ready())return;const b=f.querySelector('button');const picker=f===talkForm?talkPicker:f===todayForm?todayPicker:null;if(picker?.busy)return;b.disabled=true;action(async()=>{try{const text=f.querySelector('textarea').value.trim();if(picker){const images=picker.photos;if(!text&&!images.length)return;await addDoc(collection(db,f.dataset.post),{...base(),text,image:'',images});f.reset();picker.clear();return}const image=await picture(f.querySelector('input')?.files[0]);if(!text&&!image)return;await addDoc(collection(db,f.dataset.post),{...base(),text,image});f.reset()}finally{b.disabled=false}})};
function controls(parent,kind,x,ref=doc(db,kind,x.id),title=false){if(x.uid!==user?.uid)return;const edit=el('button','수정'),del=el('button','삭제');if(kind==='library'&&!title){edit.className='nw-comment-edit';del.className='nw-comment-delete'}edit.onclick=()=>{if(kind==='library'&&title){location.href='library.html?edit='+encodeURIComponent(x.id);return}const d=el('dialog'),f=el('form'),t=el('input'),a=el('textarea'),save=el('button','저장'),cancel=el('button','취소');if(kind==='library'&&!title)d.classList.add('nw-comment-edit-dialog');t.value=x.title||'';t.maxLength=200;a.value=x.text;a.maxLength=title?400000:2000;cancel.type='button';cancel.onclick=()=>d.close();f.append(el('h2','수정'));if(title)f.append(t);f.append(a,save,cancel);d.append(f);document.body.append(d);d.addEventListener('close',()=>d.remove());f.onsubmit=e=>{e.preventDefault();action(async()=>{await updateDoc(ref,title?{title:t.value.trim(),text:a.value}:{text:a.value});d.close();if($('reader').open)$('reader').close()})};d.showModal()};del.onclick=()=>{if(confirm('삭제할까요?'))action(async()=>{await deleteDoc(ref);if(kind==='library'&&title)showLibraryList();if($('reader').open)$('reader').close()})};parent.append(edit,del)}
function author(x){const b=el('b');b.append(avatarNode(x.avatar),document.createTextNode(' '+x.nickname));return b}function detail(kind,x){if(kind==='today'){window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:'today'}));diaryUI.open(x);return}if(kind==='library'){showLibraryStory(x);return}openFile(kind==='gallery'?'Photo Viewer.exe':x.title||x.nickname,x.text,kind==='library'||kind==='gallery');if(kind==='gallery'){$('reader').classList.add('gallery-reader');$('download').hidden=true;}const body=$('readerBody');body.replaceChildren(renderPost(kind,x,true));}
function clean(html){const t=document.createElement('template');t.innerHTML=html;const allowed=new Set('P DIV BR B STRONG I EM U S STRIKE FONT SPAN H1 H2 H3 BLOCKQUOTE HR UL OL LI TABLE TBODY THEAD TR TD TH A IMG'.split(' '));for(const e of [...t.content.querySelectorAll('*')]){if(!allowed.has(e.tagName)){e.remove();continue}for(const a of [...e.attributes]){if(!['style','color','face','size','href','src','alt','align'].includes(a.name)&&!(a.name==='class'&&e.tagName==='P'&&a.value==='nero-normalized'))e.removeAttribute(a.name)}if(e.hasAttribute('style')){const s=e.style,keep={};for(const k of ['color','backgroundColor','fontSize','fontFamily','fontWeight','fontStyle','textDecoration','textAlign','marginLeft'])if(s[k]&&!/url|expression/i.test(s[k]))keep[k]=s[k];if(e.tagName==='IMG'){if(/^(?:100|[1-9][0-9]?)%$/.test(s.width))keep.width=s.width;if(s.display==='block')keep.display='block';for(const k of ['marginLeft','marginRight'])if(['auto','0px'].includes(s[k]))keep[k]=s[k];keep.height='auto'}e.removeAttribute('style');Object.assign(e.style,keep)}if(e.tagName==='A'&&!/^https?:\/\//i.test(e.getAttribute('href')||''))e.removeAttribute('href');if(e.tagName==='IMG'&&!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(e.getAttribute('src')||''))e.remove()}return t.innerHTML}function appendTags(p,x){const tags=String(x.tags||'').split(/[,\n]+/).map(t=>t.trim().replace(/^#+/, '')).filter(Boolean);if(!tags.length)return;const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:10px 0';for(const tag of tags){const chip=el('span','#'+tag);chip.style.cssText='background:#eeedf4;color:#30396e;padding:3px 7px;font-size:12px;overflow-wrap:anywhere';row.append(chip)}p.append(row)}function stamp(x){return x.createdAt?.toDate().toLocaleString('ko-KR')||''}function renderPost(kind,x,full=false){const p=el('div');p.className='post';if(!full&&kind==='gallery'){const b=el('button');b.className='gallery-tile';const im=el('img');if(/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(x.image||''))im.src=x.image;im.alt=x.text||'사진';b.append(im);b.onclick=()=>detail(kind,x);p.append(b);const meta=el('div');meta.className='gallery-meta';const filename=el('div','IMG_'+x.id.slice(0,6).toUpperCase()+'.JPG');filename.className='gallery-filename';const who=el('div');who.className='gallery-who';who.append(author(x));const date=el('small',x.createdAt?.toDate().toLocaleDateString('ko-KR')||'');meta.append(filename,who,date);p.append(meta,engagement(kind,x));return p}if(!full&&kind==='library'){const b=el('button',x.title||'제목 없음');b.className='story-title';b.onclick=()=>detail(kind,x);if(x.series){const label=el('span',seriesTitle(x.series));label.className='nw-series-name';p.append(label)}p.append(b);if(x.subtitle){const sub=el('div',x.subtitle);sub.className='nw-subtitle';p.append(sub)}p.append(el('small',x.nickname+' · '+stamp(x)),el('p',String(x.text||'').slice(0,120)+(String(x.text||'').length>120?'…':'')));appendTags(p,x);const bar=el('div'),toggle=logButton('댓글',()=>detail(kind,x));toggle.classList.add('nw-reply-toggle');bar.className='talk-actions';bar.append(engagement(kind,x,toggle),toggle);const owner=el('div');owner.className='talk-owner-actions';controls(owner,kind,x,doc(db,kind,x.id),true);p.classList.add('community-post');p.append(bar,owner);return p}if(kind==='library'&&full){p.classList.add('nw-story-detail');if(x.series){const label=el('span',seriesTitle(x.series));label.className='nw-series-name';p.append(label)}}if(x.title||kind==='library')p.append(el('h3',x.title||'제목 없음'));if(kind==='library'&&x.subtitle){const sub=el('p',x.subtitle);sub.className='nw-subtitle';p.append(sub)}if(['today','talk'].includes(kind)){p.classList.add('social-post');const head=el('div'),meta=el('div');head.className='social-head';meta.className='social-meta';meta.append(author(x),el('small',stamp(x)));head.append(meta);socialMenu(head,kind,x,doc(db,kind,x.id));p.append(head)}else p.append(author(x),el('small','　'+stamp(x)));if(kind==='library'&&x.html){const frame=el('iframe');frame.setAttribute('sandbox','allow-same-origin allow-scripts allow-presentation');frame.title='본문';frame.style.cssText='width:100%;height:240px;border:0;background:#fff';fitLibraryFrame(frame);frame.srcdoc=`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; frame-src https://www.youtube.com; img-src data:; style-src 'unsafe-inline'; font-src 'self'; form-action 'none'; base-uri 'none'"><style>html,body{margin:0}@font-face{font-family:Pretendard;src:url("nero-pretendard-variable.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}  .nero-prose{font-family:Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif;font-size:17px;line-height:1.86;font-weight:400;letter-spacing:0;word-spacing:0;color:#272a30;font-kerning:normal;font-variant-ligatures:none;text-align:left;white-space:pre-wrap;word-break:normal;overflow-wrap:break-word;tab-size:4} .nero-prose>p,.nero-prose>div{margin:0 0 1.06em;padding:0;min-height:1.86em} .nero-prose>p:last-child,.nero-prose>div:last-child{margin-bottom:0} .nero-prose img{max-width:100%;height:auto} .nero-prose table{max-width:100%;border-collapse:collapse} .nero-prose td,.nero-prose th{border:1px solid #d7dfe3;padding:8px} .nero-prose blockquote{border-left:3px solid #a1b8c9;margin-left:0;padding-left:18px;color:#626e77} .nero-prose pre{white-space:pre-wrap} .nero-prose>p.nero-normalized{margin:0 0 1.06em!important;padding:0!important;min-height:1.86em}.nero-prose>p.nero-normalized:last-child{margin-bottom:0!important} .nero-prose font[size="3"]{font-size:1em} @media(max-width:650px){.nero-prose{font-size:16px;line-height:1.75;color:#303236}.nero-prose>p,.nero-prose>div,.nero-prose>p.nero-normalized{min-height:1.75em;margin-bottom:1em!important}.nero-prose>p:last-child,.nero-prose>div:last-child,.nero-prose>p.nero-normalized:last-child{margin-bottom:0!important}} </style><body class="nero-prose">`+clean(x.html);p.append(frame)}else{const body=el(kind==='library'?'div':'p',kind==='library'?undefined:x.text||'');if(kind==='library'){body.className='nw-plain-body nero-prose';for(const line of String(x.text||'').split(/\r?\n/)){const para=el('p',line||undefined);if(!line)para.append(el('br'));body.append(para)}embedLibraryVideos(body)}p.append(body)}if(kind==='library')appendTags(p,x);if(['talk','today'].includes(kind))appendTalkPhotos(p,x);else if(/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(x.image||'')){const im=el('img');im.src=x.image;p.append(im)}const replies=el('div'),toggle=el('button',kind==='library'?'댓글':'답글 보기 / 쓰기');if(kind==='library'){replies.classList.add('nw-replies');toggle.classList.add('nw-reply-toggle')}let unsub;toggle.onclick=()=>{if(unsub){unsub();unsub=null;replies.replaceChildren();return}const list=el('div'),input=el('textarea'),send=el('button',kind==='library'?'등록':'Reply ♡');if(kind==='library')send.className='nw-send';input.maxLength=2000;input.placeholder=kind==='library'?'댓글을 남겨 주세요.':'답글을 남겨 주세요 ♡';replies.append(list,input);const picker=['talk','today','library'].includes(kind)?photoPicker(replies):null;replies.append(send);send.onclick=()=>{if(picker?.busy||send.disabled)return;const text=input.value.trim(),images=picker?.photos||[];if(ready()&&(text||images.length)){send.disabled=true;action(async()=>{try{await sendReply(kind,x,text,images);input.value='';picker?.clear()}finally{send.disabled=false}})}};unsub=onSnapshot(query(collection(db,kind,x.id,'replies'),orderBy('createdAt'),limit(500)),s=>{list.replaceChildren(...s.docs.map(d=>{const a=d.data(),r=el('div');r.append(author(a),el('small','　'+stamp(a)));const replyText=el('div',a.text);replyText.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0';r.append(replyText);if(['talk','today','library'].includes(kind))appendTalkPhotos(r,a);r.className='reply';if(['today','talk'].includes(kind))socialMenu(r,kind,{id:d.id,...a},d.ref);else controls(r,kind,{id:d.id,...a},d.ref);return r}))},e=>list.textContent=e.message);watchEngagement(list,()=>{unsub?.();unsub=null})};if(['talk','today','library'].includes(kind)){p.classList.add('community-post');const bar=el('div');bar.className='talk-actions';bar.append(engagement(kind,x,toggle),toggle);p.append(bar,replies);if(!['today','talk'].includes(kind))controls(p,kind,x,doc(db,kind,x.id),kind==='library');const owner=el('div');owner.className='talk-owner-actions';for(const b of [...p.children].filter(n=>n.tagName==='BUTTON'))owner.append(b);if(owner.childElementCount)p.append(owner);replies.classList.add('talk-replies'); }else{p.append(engagement(kind,x,toggle),toggle,replies);controls(p,kind,x,doc(db,kind,x.id),kind==='library');}if(full&&kind!=='library'){$('reader').addEventListener('close',()=>{unsub?.()},{once:true});toggle.click()}return p}
let readerText='';function openFile(title,text,floating=false){$('reader').classList.remove('gallery-reader');$('download').hidden=false;$('readerActions').replaceChildren();$('readerTitle').textContent=title;$('readerBody').textContent=readerText=text;const r=$('reader');r.classList.toggle('floating-reader',floating);if(r.open){if(floating){window.readerWindowReset?.()}}else if(floating){r.show();window.readerWindowReset?.()}else r.showModal()}$('download').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([readerText],{type:'text/plain'}));a.download='story.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
const logColors=['#F4DCE5','#DCE8F5','#F7EDCC','#DCEBDD','#E8DFF3','#F5E0D2'];
const colorNames=['Pink','Blue','Butter','Mint','Lavender','Peach'];
function logColor(v,f=0){return logColors.includes(v)?v:logColors[f]}
function logButton(t,fn){const b=el('button',t);b.type='button';b.onclick=fn;return b}
function palette(v,fn){const r=el('div');r.className='log-palette';for(let i=0;i<logColors.length;i++){const c=logColors[i],b=logButton(' ',()=>{for(const k of r.children)k.classList.toggle('chosen',k===b);fn(c)});b.style.background=c;b.title=colorNames[i];b.setAttribute('aria-label',colorNames[i]);b.classList.toggle('chosen',c===v);r.append(b)}return r}
function archive(){const q=$('search').value.toLowerCase();$('archiveFeed').replaceChildren();for(const x of [...cache.talk.map(x=>({...x,title:x.text.slice(0,60)||'Photo ♡',source:'talk'})),...cache.manual]){if(!(x.title+' '+x.text).toLowerCase().includes(q))continue;const b=el('button');b.className='log-card';b.style.background=logColor(x.logColor,x.source==='talk'?1:0);b.append(el('strong',x.source==='talk'?'💬':'📄'),el('span',x.title),el('small',x.source==='talk'?'Talk Log':'Twitter Log'));b.onclick=()=>readLog(x);const wrap=el('div');wrap.className='archive-like-card';wrap.append(b,engagement(x.source==='talk'?'talk':'manual',x,null,true));$('archiveFeed').append(wrap)}}
function logMessages(x){if(Array.isArray(x.messages)&&Array.isArray(x.people))return x.messages.map(m=>({...x.people[m.who],text:m.text,time:m.time,side:m.who}));return [{...x,side:0}]}
function drawLog(host,messages,chat,names=true){host.replaceChildren();host.classList.toggle('log-chat',chat);if(!chat){host.textContent=messages.map(m=>(names&&m.nickname?m.nickname+': ':'')+m.text).join('\n\n');return}for(const m of messages){const row=el('div');row.className='log-message'+(m.side===1?' right':'');const av=avatarNode(m.avatar),body=el('div'),name=el('small',m.nickname||''),bubble=el('div',m.text);bubble.className='log-bubble';bubble.style.background=logColor(m.color,m.side===1?1:0);appendTalkPhotos(bubble,m);body.append(name,bubble);if(m.time)body.append(el('small',m.time));row.append(av,body);host.append(row)}}
function editorPicker(initial=[],onSelect=null){const box=el('div'),search=el('input'),list=el('div'),chosen=el('div');let ids=[...initial],profiles=[];search.placeholder='닉네임 검색';search.maxLength=40;box.className='log-person';box.append(el('strong','공동 편집자 (선택 사항)'),search,chosen,list);function personButton(p,fn,selected=false){const b=logButton('',fn);b.style.display='inline-flex';b.style.alignItems='center';b.style.gap='6px';if(p){b.append(avatarNode(p.avatar),document.createTextNode(p.nickname+(selected?' ×':'')))}else{b.textContent='공동 편집자 ×'}return b}function render(){chosen.replaceChildren(...ids.map(id=>personButton(profiles.find(p=>p.id===id),()=>{ids=ids.filter(v=>v!==id);render()},true)));list.replaceChildren(...profiles.filter(p=>p.id!==user.uid&&!ids.includes(p.id)&&p.nickname.toLowerCase().includes(search.value.toLowerCase())).slice(0,30).map(p=>personButton(p,()=>{if(ids.length>=1)return alert('공동 편집자는 한 명만 선택할 수 있습니다.');ids.push(p.id);onSelect?.(p);render()})))}search.oninput=render;getDocs(collection(db,'profiles')).then(s=>{profiles=s.docs.map(d=>({id:d.id,...d.data()}));render()}).catch(e=>list.textContent='사용자 목록을 불러올 수 없습니다: '+e.message);render();return {box,ids:()=>ids.slice()}}
function manageEditors(x){const d=el('dialog'),pick=editorPicker(x.editorUids||[]),save=logButton('Save',()=>action(async()=>{await runTransaction(db,async tx=>{const ref=doc(db,'manual',x.id),snap=await tx.get(ref);if(!snap.exists()||snap.data().uid!==user.uid)throw Error('권한이 없습니다.');tx.update(ref,{editorUids:pick.ids()})});d.close()}));d.append(el('h2','Manage editors'),pick.box,save,logButton('Cancel',()=>d.close()));document.body.append(d);d.onclose=()=>d.remove();d.showModal()}
function readLog(x){const talk=x.source==='talk';openFile(x.title,x.text,true);const host=$('readerBody'),actions=$('readerActions'),tabs=el('div');tabs.className='log-tabs';let messages=logMessages(x),chat=true,names=false;const nameToggle=logButton('Show names',()=>{names=!names;nameToggle.textContent=names?'Hide names':'Show names';refresh()});const chatBtn=logButton('Chat View',()=>{chat=true;refresh()}),textBtn=logButton('Text View',()=>{chat=false;refresh()});function refresh(){drawLog(host,messages,chat,names);readerText=messages.map(m=>(names&&m.nickname?m.nickname+': ':'')+m.text).join('\n\n');chatBtn.classList.toggle('chosen',chat);textBtn.classList.toggle('chosen',!chat);nameToggle.hidden=chat;fontSelect.hidden=!chat}const fonts={galmuri:'갈무리11',malgun:'맑은 고딕',nanum:'나눔고딕',myeongjo:'나눔명조',pretendard:'프리텐다드'};const fontSelect=el('select');fontSelect.className='log-font-select';fontSelect.setAttribute('aria-label','Chat View 글씨체');for(const [key,label] of Object.entries(fonts)){const opt=el('option','Font · '+label);opt.value=key;fontSelect.append(opt)}let savedFont='galmuri';try{savedFont=localStorage.getItem('ourdays.logFont')||'galmuri'}catch{}fontSelect.value=Object.hasOwn(fonts,savedFont)?savedFont:'galmuri';function applyFont(){host.dataset.logFont=fontSelect.value}fontSelect.onchange=()=>{applyFont();try{localStorage.setItem('ourdays.logFont',fontSelect.value)}catch{}};applyFont();tabs.append(chatBtn,textBtn,nameToggle,fontSelect);if(!talk&&(x.uid===user?.uid||(x.editorUids||[]).includes(user?.uid)))tabs.append(logButton('Edit',()=>{$('reader').close();editLog(x)}));if(!talk&&x.uid===user?.uid)tabs.append(logButton('Manage editors',()=>manageEditors(x)));if(x.editedAt)actions.append(el('small','Last edited · '+(x.editedByName||'')+' · '+(x.editedAt.toDate?.().toLocaleString('ko-KR')||'')));host.before(tabs);const meta=el('div',(talk?'Talk Log':'Twitter Log')+' · '+(x.logDate||stamp(x)));meta.className='log-meta';tabs.before(meta);actions.append(logButton('Copy all',async()=>{try{await navigator.clipboard.writeText(readerText)}catch{alert('복사할 수 없습니다. Save as TXT를 이용하세요.')}}));if(x.uid===user?.uid){actions.append(palette(logColor(x.logColor,talk?1:0),c=>action(()=>updateDoc(doc(db,talk?'talk':'manual',x.id),{logColor:c}))));if(!talk){actions.append(logButton('Delete',()=>{if(confirm('삭제할까요?'))action(async()=>{await deleteDoc(doc(db,'manual',x.id));$('reader').close()})}))}else controls(actions,'talk',x)}refresh();let stop;if(talk)stop=onSnapshot(query(collection(db,'talk',x.id,'replies'),orderBy('createdAt'),limit(500)),snap=>{messages=[x,...snap.docs.map(d=>d.data())].map(m=>({...m,side:m.uid===x.uid?0:1,time:stamp(m)}));refresh()},e=>alert(e.message));$('reader').addEventListener('close',()=>{stop?.();tabs.remove();meta.remove();host.classList.remove('log-chat');delete host.dataset.logFont},{once:true})}
function editLog(x=null){if(!ready())return;const d=$('fileDialog'),f=$('fileForm');f.replaceChildren(el('h2',x?'Edit Log':'New Log · Twitter Log'));const title=el('input');title.required=true;title.maxLength=150;title.placeholder='Title';title.value=x?.title||'';const date=el('input');date.type='date';date.value=x?.logDate||'';let color=logColor(x?.logColor),people=x?.people?.map(p=>({...p}))||[{nickname:profile.nickname,avatar:profile.avatar,color:logColors[0]},{nickname:'',avatar:'star',color:logColors[1]}],messages=x?.messages?.map(m=>({...m}))||[{who:0,text:x?.text||'',time:''}];f.append(title,date,el('small','File color'),palette(color,c=>color=c));let fillSecond=null;const editors=!x?editorPicker([],p=>fillSecond?.(p)):null;if(editors)f.append(editors.box);for(let i=0;i<2;i++){const person=people[i],box=el('div');box.className='log-person';const n=el('input');n.placeholder='Nickname '+(i+1);n.maxLength=40;n.value=person.nickname;n.oninput=()=>{person.nickname=n.value;preview()};const sel=el('select'),pick=el('div');picker(sel,pick);sel.value=person.avatar;sel.dispatchEvent(new Event('change'));sel.onchange=()=>{person.avatar=sel.value;preview()};if(i===1)fillSecond=p=>{person.nickname=p.nickname;n.value=p.nickname;sel.value=p.avatar;if(sel.value!==p.avatar)sel.value='star';sel.dispatchEvent(new Event('change'));preview()};const details=el('details');details.append(el('summary','Pixel icon'),sel,pick);box.append(n,details,palette(logColor(person.color,i),c=>{person.color=c;preview()}));f.append(box)}const rows=el('div'),view=el('div');view.className='log-preview';function preview(){drawLog(view,messages.filter(m=>m.text.trim()).map(m=>({...people[m.who],...m,side:m.who})),true)}function render(){rows.replaceChildren();messages.forEach((m,i)=>{const row=el('div');row.className='log-edit-row';const who=el('select');who.add(new Option('Left','0'));who.add(new Option('Right','1'));who.value=m.who;who.onchange=()=>{m.who=Number(who.value);preview()};const t=el('textarea');t.value=m.text;t.placeholder='Message';t.oninput=()=>{m.text=t.value;t.style.height='auto';t.style.height=t.scrollHeight+4+'px';preview()};const time=el('input');time.type='time';time.value=m.time||'';time.oninput=()=>{m.time=time.value;preview()};const move=j=>{if(j<0||j>=messages.length)return;[messages[i],messages[j]]=[messages[j],messages[i]];render()};row.append(who,time,logButton('↑',()=>move(i-1)),logButton('↓',()=>move(i+1)),logButton('×',()=>{messages.splice(i,1);render()}),t);rows.append(row)});preview()}const save=el('button','Save file');f.append(rows,logButton('+ Left',()=>{messages.push({who:0,text:'',time:''});render()}),logButton('+ Right',()=>{messages.push({who:1,text:'',time:''});render()}),el('h3','Preview'),view,save,logButton('Cancel',()=>d.close()));render();f.onsubmit=e=>{e.preventDefault();if(!ready()||save.disabled)return;const ms=messages.filter(m=>m.text.trim()),text=ms.map(m=>m.text).join('\n\n');if(!title.value.trim()||!text.trim())return alert('제목과 내용을 입력하세요.');const data={title:title.value.trim(),text,logDate:date.value,logColor:color,people,messages:ms};if(new Blob([JSON.stringify(data)]).size>850000||new Blob([text]).size>400000)return alert('글이 너무 깁니다. 나누어 저장하세요.');save.disabled=true;action(async()=>{try{if(x)await runTransaction(db,async tx=>{const ref=doc(db,'manual',x.id),snap=await tx.get(ref),old=snap.data();if(!old||!(old.uid===user.uid||(old.editorUids||[]).includes(user.uid)))throw Error('편집 권한이 없습니다.');if((old.revision||0)!==(x.revision||0))throw Error('다른 사람이 먼저 수정했습니다. 창을 다시 열어 최신 내용을 확인하세요.');tx.update(ref,{...data,revision:(old.revision||0)+1,editedAt:serverTimestamp(),editedBy:user.uid,editedByName:profile.nickname})});else await addDoc(collection(db,'manual'),{...base(),...data,editorUids:editors.ids(),revision:0});d.close()}finally{save.disabled=false}})};d.showModal()}
$('search').oninput=archive;$('addFile').onclick=()=>editLog();

const galleryFeed=$('galleryFeed'),galleryForm=document.querySelector('[data-post="gallery"]');
const galleryHeader=el('div');galleryHeader.className='gallery-header';
const galleryMenu=el('div','File　 Edit　 View　 Favorites');galleryMenu.className='gallery-menu';
const galleryBrand=el('div');galleryBrand.className='gallery-brand';const camera=el('img');camera.src='gallery-digicam.png';camera.alt='';const cameraWrap=el('button');cameraWrap.type='button';cameraWrap.className='gallery-camera';cameraWrap.setAttribute('aria-label','카메라 플래시');const flash=el('span'),star=el('span','✦'),star2=el('span','✧');flash.className='camera-flash';star.className='camera-star';star2.className='camera-star second';cameraWrap.append(camera,flash,star,star2);cameraWrap.onclick=()=>{cameraWrap.classList.remove('snapping');void cameraWrap.offsetWidth;cameraWrap.classList.add('snapping')};const brandText=el('div');brandText.append(el('strong','Our little memories'),el('small','Every moment with 2HJ ♡'));galleryBrand.append(cameraWrap,brandText);
const address=el('div','📁  C:\\Our Days\\Gallery\\');address.className='gallery-address';galleryHeader.append(galleryMenu,galleryBrand,address);galleryForm.before(galleryHeader);galleryForm.classList.add('gallery-upload');galleryForm.querySelector('button').textContent='Upload photo ♡';
const galleryFooter=el('div');galleryFooter.className='gallery-footer';const total=el('span','0 object(s)');total.id='galleryTotal';galleryFooter.append(total,el('span','OUR DAYS · PHOTO ALBUM'),el('span','♥'));galleryFeed.after(galleryFooter);

const engagementWatch=new Map();
function watchEngagement(node,stop){engagementWatch.set(node,stop)}
new MutationObserver(()=>{for(const [node,stop] of engagementWatch)if(!node.isConnected){stop();engagementWatch.delete(node)}}).observe(document.body,{childList:true,subtree:true});


let libraryRows=[],libraryScroll=0;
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
}
function showLibraryList(){
 resetMobileReader();$('library').classList.remove('nw-mobile-reading');
 $('nw-series-sidebar').hidden=false;$('nw-reading').replaceChildren();$('nw-reading').hidden=true;$('nw-reading-tools').hidden=true;
 $('nw-list-tools').hidden=false;$('libraryFeed').hidden=false;$('libraryFeed').scrollTop=libraryScroll;
}
function showLibraryStory(x){
 if(!$('libraryFeed').hidden)libraryScroll=$('libraryFeed').scrollTop;
 window.dispatchEvent(new CustomEvent('nero-desktop-open',{detail:'library'}));
 $('nw-series-sidebar').hidden=true;$('libraryFeed').hidden=true;$('nw-list-tools').hidden=true;
 $('nw-current').textContent=x.title||'제목 없음';$('nw-reading-tools').hidden=false;
 const host=$('nw-reading');host.hidden=false;host.replaceChildren(renderPost('library',x,true));host.scrollTop=0;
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

const socialKinds=['today','talk'], socialRows={today:[],talk:[]}, socialTabs={today:'all',talk:'all'};
function drawComposerProfiles(){for(const kind of socialKinds){const node=$(kind+'ComposerProfile');node.replaceChildren();if(profile)node.append(avatarNode(profile.avatar),document.createTextNode(' '+profile.nickname));}}
function drawSocial(kind){if(kind==='today'){diaryUI.rows(socialRows.today);return}const host=$(kind+'Feed'),rows=socialRows[kind].filter(x=>socialTabs[kind]==='all'||x.uid===user?.uid);host.replaceChildren(...rows.map(x=>renderPost(kind,x)));if(!rows.length)host.append(el('p',socialTabs[kind]==='mine'?'아직 작성한 글이 없어요. ♡':'아직 게시글이 없어요. ♡'));}
for(const kind of socialKinds){const tabs=$(kind+'Tabs');for(const b of tabs.querySelectorAll('button'))b.onclick=()=>{socialTabs[kind]=b.dataset.filter;for(const t of tabs.querySelectorAll('button'))t.setAttribute('aria-pressed',String(t===b));drawSocial(kind);};}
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
try{if(firebaseConfig.apiKey==='PASTE_API_KEY')throw Error('firebase-config.js 설정 필요');const app=initializeApp(firebaseConfig);db=getFirestore(app);const auth=getAuth(app);user=await requireAccount(auth,db);await initAccountSettings(db,user);window.dispatchEvent(new CustomEvent("ourdays-account-ready",{detail:{uid:user.uid,photoSync:desktopPhotoSync(user.uid)}}));const p=await getDoc(doc(db,'profiles',user.uid));if(p.exists()){profile=p.data();$('nick').value=profile.nickname;$('avatar').value=profile.avatar}drawComposerProfiles();picker($('avatar'),$('pixelHost'));if(profile){$('avatar').value=profile.avatar;$('avatar').dispatchEvent(new Event('change'));}$('passwordChange').onclick=()=>changePassword(auth);$('logout').onclick=()=>logout(auth);$('startLogout').onclick=()=>logout(auth);$('status').textContent='Connected ♡';startNotifications();startRequests();startLibrarySeries();startDiaryCategories();specialDays({db,user,profile,ready,base,collection,onSnapshot,addDoc,doc,updateDoc,deleteDoc,avatarNode});for(const kind of ['today','talk','gallery','manual','library'])onSnapshot(['library','today'].includes(kind)?query(collection(db,kind),orderBy('createdAt','desc')):query(collection(db,kind),orderBy('createdAt','desc'),limit(100)),s=>{const a=s.docs.map(d=>({id:d.id,...d.data()}));if(kind==='talk'||kind==='manual'){cache[kind]=a;archive()}if(kind==='manual')return;if(kind==='gallery')$('galleryTotal').textContent=a.length+' object(s)';if(socialKinds.includes(kind)){socialRows[kind]=a;drawSocial(kind)}else if(kind==='library'){libraryRows=a;drawLibrary()}else $(kind+'Feed').replaceChildren(...a.map(x=>renderPost(kind,x)))},e=>$('status').textContent=e.message)}catch(e){$('status').textContent=e.message}

if(new URLSearchParams(location.search).get('open')==='library'){[...$('icons').querySelectorAll('button')].find(b=>b.querySelector('span')?.textContent==='Library')?.click();}

async function sendReply(kind,x,text,images=[]){
 const ref=doc(collection(db,kind,x.id,'replies'));
 const batch=writeBatch(db);batch.set(ref,{...base(),text,...(['talk','today','library'].includes(kind)?{images}: {})});
 if(x.uid!==user.uid)batch.set(doc(db,'inboxes',x.uid,'items',ref.id),{sender:user.uid,nickname:profile.nickname,avatar:profile.avatar,kind,postId:x.id,replyId:ref.id,createdAt:serverTimestamp(),read:false});
 await batch.commit();
}
function startNotifications(){
 const bar=document.querySelector('.taskbar'),button=el('button'),img=el('img'),badge=el('span');
 button.id='notificationButton';button.title='알림함';img.src='letter.png';img.alt='알림함';button.append(img,badge);bar.append(button);
 const panel=el('section');panel.id='notificationPanel';panel.hidden=true;
 const head=el('h2','Notifications.exe'),close=el('button','×');close.onclick=()=>panel.hidden=true;head.append(close);
 const info=el('div','알림 불러오는 중…'),all=el('button','모두 읽음'),list=el('div');list.className='notification-list';const clear=el('button','모두 삭제');clear.style.marginLeft='5px';panel.append(head,info,all,clear,list);document.body.append(panel);
 button.onclick=()=>panel.hidden=!panel.hidden;
 const items=collection(db,'inboxes',user.uid,'items');let unread=[];
 clear.onclick=()=>{if(!confirm('받은 알림을 모두 삭제할까요?'))return;clear.disabled=true;action(async()=>{try{const snapshot=await getDocs(items);for(let i=0;i<snapshot.docs.length;i+=400){const b=writeBatch(db);for(const d of snapshot.docs.slice(i,i+400))b.delete(d.ref);await b.commit()}}finally{clear.disabled=false}})};
 all.onclick=()=>action(async()=>{for(let i=0;i<unread.length;i+=400){const b=writeBatch(db);for(const d of unread.slice(i,i+400))b.update(d.ref,{read:true});await b.commit()}});
 onSnapshot(query(items,where('read','==',false)),s=>{unread=s.docs;badge.textContent=s.size?String(s.size):'';info.textContent=s.size?'새 알림이 '+s.size+'개 있어요! ♡':'새 알림이 없어요 ♡';all.disabled=!s.size},e=>{info.textContent='알림 연결 실패: '+e.message});
 onSnapshot(query(items,orderBy('createdAt','desc'),limit(100)),s=>{list.replaceChildren();if(s.empty)list.append(el('p','아직 받은 알림이 없어요.'));for(const d of s.docs){const n=d.data(),row=el('button');row.className='notification-row'+(n.read?'':' unread');const text=el('div');text.append(el('strong',n.nickname+(n.type==='like'?'님이 좋아요를 눌렀어요.':'님이 댓글을 남겼어요.')),el('small',({today:'Diary',talk:'2HJ Talk',gallery:'Gallery',library:'Library'}[n.kind]||'')+' · '+stamp(n)));row.append(avatarNode(n.avatar),text);row.onclick=()=>action(async()=>{if(!n.read)await updateDoc(d.ref,{read:true});const post=await getDoc(doc(db,n.kind,n.postId));if(!post.exists()){alert('삭제된 게시글입니다.');return}panel.hidden=true;if($('reader').open)$('reader').close();detail(n.kind,{id:post.id,...post.data()})});const wrap=el('div'),remove=el('button','×');wrap.className='notification-entry';remove.className='notification-delete';remove.title='알림 삭제';remove.setAttribute('aria-label','알림 삭제');remove.onclick=()=>{remove.disabled=true;action(async()=>{try{await deleteDoc(d.ref)}finally{remove.disabled=false}})};wrap.append(row,remove);list.append(wrap)}},e=>{list.textContent='알림을 불러오지 못했어요: '+e.message});
}

function engagement(kind,x,toggle,archiveOnly=false){
 const row=el('div'),btn=el('button'),heart=el(kind==='library'?'span':'img'),num=el('span'),comments=el('span');
 row.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0';
 btn.style.cssText='display:inline-flex;align-items:center;gap:5px;padding:3px 7px';if(kind==='library'){btn.className='nw-like-button';btn.setAttribute('aria-pressed','false');heart.className='nw-heart';heart.setAttribute('aria-hidden','true');num.className='nw-like-count'}else{heart.src='pet-heart.png';heart.alt='';heart.style.cssText='width:16px;height:16px;object-fit:contain;image-rendering:pixelated';}btn.append(heart,num);row.append(btn);if(!toggle&&!archiveOnly)row.append(comments);
 num.textContent='…';btn.disabled=true;let liked=false,busy=false,loaded=false;
 const likes=collection(db,kind,x.id,'likes'),mine=doc(likes,user.uid);
 const stop1=onSnapshot(likes,s=>{liked=s.docs.some(d=>d.id===user.uid);loaded=true;num.textContent=String(s.size);if(kind==='library'){btn.style.backgroundColor='';btn.setAttribute('aria-label',(liked?'좋아요 취소':'좋아요')+' '+s.size)}else{heart.style.opacity=liked?'1':'.45';btn.style.backgroundColor=liked?'#ead2df':'';}btn.setAttribute('aria-pressed',String(liked));btn.title=liked?'좋아요 취소':'좋아요';btn.disabled=busy},()=>{btn.disabled=true;num.textContent='!'});
 const stop2=archiveOnly?()=>{}:onSnapshot(collection(db,kind,x.id,'replies'),s=>{if(toggle){toggle.textContent=kind==='library'?'댓글 '+s.size:'답글 보기 / 쓰기 ('+s.size+')';if(['talk','today'].includes(kind))toggle.dataset.shortLabel='💬 '+s.size;}else comments.textContent='댓글 '+s.size},()=>{comments.textContent='댓글 —'});
 btn.onclick=()=>{if(!ready()||busy||!loaded)return;busy=true;btn.disabled=true;action(async()=>{try{const current=await getDoc(mine);if(current.exists()){await deleteDoc(mine);refreshVisibleFavorites();return}const batch=writeBatch(db),notice=doc(collection(db,'inboxes',x.uid,'items'));batch.set(mine,{...base(),eventId:notice.id});if(kind!=='manual'&&x.uid!==user.uid)batch.set(notice,{type:'like',sender:user.uid,nickname:profile.nickname,avatar:profile.avatar,kind,postId:x.id,createdAt:serverTimestamp(),read:false});await batch.commit();refreshVisibleFavorites()}finally{busy=false;btn.disabled=!loaded}})};
 watchEngagement(row,()=>{stop1();stop2()});return row;
}

function startRequests(){
 const form=$('requestForm'),list=$('requestList'),song=$('requestSong'),artist=$('requestArtist'),send=$('requestSend'),cancel=$('requestCancel');let editing=null;
 function reset(){editing=null;form.reset();send.textContent='♫ Send with love';cancel.hidden=true;}
 function from(){const node=$('requestFrom');node.replaceChildren(document.createTextNode('From. '));if(profile)node.append(avatarNode(profile.avatar),document.createTextNode(' '+profile.nickname));}
 $('openRequests').addEventListener('click',from);from();cancel.onclick=reset;
 form.onsubmit=e=>{e.preventDefault();if(!ready())return;const title=song.value.trim(),name=artist.value.trim();if(!title||!name)return;send.disabled=true;action(async()=>{try{if(editing)await updateDoc(doc(db,'songRequests',editing),{song:title,artist:name});else await addDoc(collection(db,'songRequests'),{...base(),song:title,artist:name});reset();}finally{send.disabled=false}})};
 onSnapshot(query(collection(db,'songRequests'),orderBy('createdAt','desc'),limit(100)),s=>{list.replaceChildren();$('requestCount').textContent=s.size+' requests';if(s.empty)list.append(el('small','아직 신청곡이 없어요. ♡'));s.docs.forEach((d,i)=>{const x=d.data(),ticket=el('div');ticket.className='request-ticket';ticket.style.background=['#f6e9cf','#f4dce5','#dcebdd','#dce8f5'][i%4];ticket.append(el('small','TICKET · '+stamp(x)),el('strong','♫ '+x.song),el('div',x.artist));const who=el('small','From. ');who.append(avatarNode(x.avatar),document.createTextNode(' '+x.nickname));ticket.append(who);if(x.uid===user.uid){const edit=el('button','Edit'),del=el('button','Delete');edit.onclick=()=>{editing=d.id;song.value=x.song;artist.value=x.artist;send.textContent='Save changes';cancel.hidden=false;song.focus()};del.onclick=()=>{if(confirm('신청곡을 삭제할까요?'))action(async()=>{await deleteDoc(d.ref);if(editing===d.id)reset()})};ticket.append(edit,del)}list.append(ticket)})},e=>{list.textContent='신청곡 연결 실패: '+e.message});
}

window.savePaintToGallery=async image=>{if(!ready())throw Error("프로필을 확인하세요.");await addDoc(collection(db,"gallery"),{...base(),text:"Made with Paint.exe ♡",image});};

const favoriteKinds={today:'Diary',talk:'2HJ Talk',library:'Library',gallery:'Gallery',manual:'Archive'};let favoriteRows=[],favoriteFilter='all',favoriteRun=0;function drawFavorites(){const host=$('favoriteFeed');host.replaceChildren();$('favoriteCount').textContent='('+favoriteRows.length+')';const rows=favoriteRows.filter(r=>favoriteFilter==='all'||r.kind===favoriteFilter||(favoriteFilter==='manual'&&r.kind==='talk'));if(!rows.length)host.append(el('p','아직 하트를 누른 게시물이 없어요. ♡'));for(const {kind,x} of rows){const row=el('div');row.className='favorite-row';const b=el('button');b.append(el('small',(favoriteFilter==='manual'?'Archive':favoriteKinds[kind])+' · '+x.nickname),el('div',x.title||x.text?.slice(0,100)||'Photo ♡'));b.onclick=()=>{if($('reader').open)$('reader').close();if(kind==='manual'||(kind==='talk'&&favoriteFilter==='manual'))readLog({...x,source:kind==='talk'?'talk':'manual',title:x.title||x.text?.slice(0,60)||'Photo ♡'});else detail(kind,x)};const remove=el('button','♥');remove.title='좋아요 취소';remove.onclick=()=>action(async()=>{await deleteDoc(doc(db,kind,x.id,'likes',user.uid));favoriteRows=favoriteRows.filter(r=>r.kind!==kind||r.x.id!==x.id);drawFavorites()});row.append(b,remove);host.append(row)}}
async function loadFavorites(){if(!user||!db){$('favoriteFeed').textContent='로그인 후 이용해 주세요.';return}const run=++favoriteRun;$('favoriteFeed').textContent='Loading favorites... ♡';try{const rows=[];for(const kind of Object.keys(favoriteKinds)){const posts=await getDocs(collection(db,kind));for(let i=0;i<posts.docs.length;i+=20){const batch=posts.docs.slice(i,i+20);const matches=await Promise.all(batch.map(async p=>{const like=await getDoc(doc(db,kind,p.id,'likes',user.uid));return like.exists()?{kind,x:{id:p.id,...p.data()},time:like.data().createdAt?.toMillis()||0}:null}));rows.push(...matches.filter(Boolean));if(run!==favoriteRun)return}}if(run!==favoriteRun)return;favoriteRows=rows.sort((a,b)=>b.time-a.time);drawFavorites()}catch(e){if(run===favoriteRun)$('favoriteFeed').textContent='불러오기 실패: '+e.message}}
for(const [key,label] of Object.entries({all:'All',...favoriteKinds})){const b=el('button',label);b.setAttribute('aria-pressed',String(key==='all'));b.onclick=()=>{favoriteFilter=key;for(const x of $('favoriteFilters').children)x.setAttribute('aria-pressed',String(x===b));drawFavorites()};$('favoriteFilters').append(b)}function refreshVisibleFavorites(){if(!$('favorites').hidden)loadFavorites()}$('favoriteRefresh').onclick=loadFavorites;window.addEventListener('favorites-refresh',loadFavorites);
