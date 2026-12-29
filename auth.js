import {EmailAuthProvider,signInWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence,updatePassword,reauthenticateWithCredential} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
const emailFor=async n=>{const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n.trim().normalize('NFKC').toLowerCase()));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')+'@our-days.invalid'};
export async function requireAccount(auth,db){
 await auth.authStateReady();
 const unlock=u=>{document.documentElement.classList.remove('auth-locked');return u};
 if(auth.currentUser&&!auth.currentUser.isAnonymous)return unlock(auth.currentUser);
 return new Promise(resolve=>{
 if(!document.querySelector('link[href*="crt-login.css"]')){const link=document.createElement('link');link.rel='stylesheet';link.href='crt-login.css?v=neroworld3';document.head.append(link);}
 const d=document.createElement('dialog');d.className='login-window crt-login';d.setAttribute('aria-label','Nero World 로그인');
 d.innerHTML=`<div class="crt-stage">
  <div class="od-sky-stars" aria-hidden="true"><i style="--x:10%;--y:8%;--size:24px;--color:#c1f0ff;--delay:-0.00s"></i><i style="--x:15%;--y:21%;--size:27px;--color:#e1f7ab;--delay:-0.67s"></i><i style="--x:27%;--y:13%;--size:29px;--color:#ffb5db;--delay:-1.34s"></i><i style="--x:43%;--y:17%;--size:36px;--color:#ffb69a;--delay:-2.01s"></i><i style="--x:61%;--y:11%;--size:22px;--color:#ffc6ab;--delay:-2.68s"></i><i style="--x:83%;--y:9%;--size:35px;--color:#fff6b7;--delay:-3.35s"></i><i style="--x:75%;--y:25%;--size:29px;--color:#9de2df;--delay:-4.02s"></i><i style="--x:8%;--y:43%;--size:32px;--color:#ffd2b0;--delay:-4.69s"></i><i style="--x:91%;--y:40%;--size:30px;--color:#ffb88b;--delay:-5.36s"></i><i style="--x:5%;--y:61%;--size:22px;--color:#f8b8e5;--delay:-6.03s"></i><i style="--x:95%;--y:57%;--size:26px;--color:#b9eaff;--delay:-6.70s"></i><i style="--x:85%;--y:79%;--size:25px;--color:#f6b4db;--delay:-7.37s"></i><i style="--x:16%;--y:78%;--size:19px;--color:#b7f5ee;--delay:-8.04s"></i><i style="--x:94%;--y:86%;--size:22px;--color:#e7f5ac;--delay:-8.71s"></i><i style="--x:65%;--y:72%;--size:19px;--color:#bcdcf9;--delay:-9.38s"></i><i style="--x:52%;--y:6%;--size:14px;--color:#e9ffff;--delay:-10.05s"></i></div>
  <section class="od-popup" aria-labelledby="od-title">
    <div class="od-titlebar">
      <span class="od-titlebar-name"><span class="od-cat" aria-hidden="true"><i class="cat-ear left"></i><i class="cat-ear right"></i><i class="cat-eye left"></i><i class="cat-eye right"></i><i class="cat-nose"></i><i class="cat-whisker left"></i><i class="cat-whisker right"></i></span><span>Nero World</span></span>
      <span class="od-window-controls" aria-hidden="true"><i>−</i><i>□</i><i>×</i></span>
    </div>
    <div class="od-content">
      <div class="od-brand">
        <h1 id="od-title" class="od-brand-art"><span class="od-visually-hidden">Nero World</span></h1>
        <span class="od-rainbow od-art" aria-hidden="true"></span>
        <p>remnants adrift</p>
      </div>
      <form class="od-form">
        <label class="od-field"><span class="od-field-label"><span class="od-cat" aria-hidden="true"><i class="cat-ear left"></i><i class="cat-ear right"></i><i class="cat-eye left"></i><i class="cat-eye right"></i><i class="cat-nose"></i><i class="cat-whisker left"></i><i class="cat-whisker right"></i></span><span>ID</span></span><input name="nickname" required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" aria-label="ID"></label>
        <label class="od-field"><span class="od-field-label"><span class="od-lock" aria-hidden="true"></span><span>PASSWORD</span></span><input name="password" type="password" required minlength="6" autocomplete="current-password" aria-label="PASSWORD"></label>
        <label class="od-remember"><input name="remember" type="checkbox" checked> 로그인 상태 유지</label>
        <p role="alert" id="authError"></p>
        <button class="od-submit" type="submit">LOGIN</button>
        <div class="nero-loading od-loading" role="status" aria-live="polite">
          <div class="od-hearts" aria-hidden="true"><span>♥</span><span>♥</span><span>♥</span><span>♥</span><span>♥</span></div>
          <progress max="100" value="0" aria-label="Login progress"></progress>
          <span class="od-loading-status"></span>
        </div>
      </form>
    </div>
    <div class="od-sticker od-camera od-art" aria-hidden="true"></div>
    <div class="od-sticker od-double-star od-art" aria-hidden="true"></div>
    <div class="od-sticker od-cat-sticker" aria-hidden="true"><span class="od-cat" aria-hidden="true"><i class="cat-ear left"></i><i class="cat-ear right"></i><i class="cat-eye left"></i><i class="cat-eye right"></i><i class="cat-nose"></i><i class="cat-whisker left"></i><i class="cat-whisker right"></i></span></div>
    <div class="od-sticker od-baseball od-art" aria-hidden="true"></div>
    <div class="od-sticker od-flag od-art" aria-hidden="true"></div>
    <div class="od-sticker od-ticket od-art" aria-hidden="true"></div>
  </section>
</div>`;
 document.body.append(d);const f=d.querySelector('form'),err=d.querySelector('#authError'),button=f.querySelector('button');
 d.addEventListener('cancel',e=>e.preventDefault());d.showModal();
 const loading=f.querySelector('.nero-loading'),bar=loading.querySelector('progress'),status=loading.querySelector('.od-loading-status'),hearts=[...loading.querySelectorAll('.od-hearts span')];
 const paint=(v,label='Loading...')=>{bar.value=v;status.textContent=v?label+' '+v+'%':'';hearts.forEach((h,i)=>h.classList.toggle('filled',v>i*20));};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 f.onsubmit=async e=>{
  e.preventDefault();
  const n=f.elements.nickname.value.trim(),pw=f.elements.password.value;
  if(!n){err.textContent='ID를 입력하세요.';return;}
  if(button.disabled)return;
  button.disabled=true;f.setAttribute('aria-busy','true');button.textContent='CONNECTING…';err.textContent='';
  paint(0);status.textContent='Connecting…';
  const started=performance.now();const timer=setInterval(()=>paint(Math.min(92,Math.floor((performance.now()-started)/32))),80);
  try{
   await setPersistence(auth,f.elements.remember.checked?browserLocalPersistence:browserSessionPersistence);
   const email=await emailFor(n);const u=(await signInWithEmailAndPassword(auth,email,pw)).user;
   await wait(Math.max(0,3000-(performance.now()-started)));clearInterval(timer);paint(100,'Connected!');button.textContent='WELCOME!';
   await wait(650);d.close();d.remove();resolve(unlock(u));
  }catch(e){
   clearInterval(timer);paint(0);err.textContent=e.code==='auth/invalid-credential'?'닉네임 또는 비밀번호를 확인하세요.':e.message;
  }finally{clearInterval(timer);button.disabled=false;button.textContent='LOGIN';f.removeAttribute('aria-busy');}
 };
 });
}
export async function changePassword(auth){const u=auth.currentUser;if(!u?.email)return;const d=document.createElement('dialog');d.innerHTML='<h2>비밀번호 변경</h2><form><label>현재 비밀번호<input type="password" required name="old" autocomplete="current-password"></label><label>새 비밀번호<input type="password" required minlength="6" name="next" autocomplete="new-password"></label><button>변경</button> <button type="button">취소</button><p role="alert"></p></form>';document.body.append(d);const f=d.querySelector('form');f.querySelector('[type=button]').onclick=()=>d.close();d.onclose=()=>d.remove();f.onsubmit=async e=>{e.preventDefault();try{await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,f.elements.old.value));await updatePassword(u,f.elements.next.value);d.close();alert('비밀번호 변경 완료')}catch(e){f.querySelector('p').textContent=e.message}};d.showModal()}
export async function logout(auth){await signOut(auth);location.href='index.html'}
