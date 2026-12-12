import {EmailAuthProvider,signInWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence,updatePassword,reauthenticateWithCredential} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
const emailFor=async n=>{const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n.trim().normalize('NFKC').toLowerCase()));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')+'@our-days.invalid'};
export async function requireAccount(auth,db){
 await auth.authStateReady();
 const unlock=u=>{document.documentElement.classList.remove('auth-locked');return u};
 if(auth.currentUser&&!auth.currentUser.isAnonymous)return unlock(auth.currentUser);
 return new Promise(resolve=>{
 const d=document.createElement('dialog');d.className='login-window';
 d.innerHTML=`<h2>♡ Our Days · Login.exe</h2><form><div class="center"><div class="heart">♥</div><h1><b>O</b>ur <b>D</b>ays</h1><p>Oner and Doran</p></div><p>닉네임과 비밀번호를 입력하세요.</p><label>Nickname<input name="nickname" required maxlength="20" autocomplete="username"></label><label>Password<input name="password" type="password" required minlength="6" autocomplete="current-password"></label><label class="remember"><input name="remember" type="checkbox" checked> 로그인 상태 유지</label><p role="alert" id="authError"></p><button type="submit">Login ♡</button></form>`;
 document.body.append(d);const f=d.querySelector('form'),err=d.querySelector('#authError'),button=f.querySelector('button');
 d.addEventListener('cancel',e=>e.preventDefault());d.showModal();
 f.onsubmit=async e=>{e.preventDefault();const n=f.elements.nickname.value.trim(),pw=f.elements.password.value;if(!n)return;button.disabled=true;err.textContent='';try{await setPersistence(auth,f.elements.remember.checked?browserLocalPersistence:browserSessionPersistence);const email=await emailFor(n);const u=(await signInWithEmailAndPassword(auth,email,pw)).user;d.close();d.remove();resolve(unlock(u));}catch(e){err.textContent=e.code==='auth/invalid-credential'?'닉네임 또는 비밀번호를 확인하세요.':e.message}finally{button.disabled=false}};
 });
}
export async function changePassword(auth){const u=auth.currentUser;if(!u?.email)return;const d=document.createElement('dialog');d.innerHTML='<h2>비밀번호 변경</h2><form><label>현재 비밀번호<input type="password" required name="old" autocomplete="current-password"></label><label>새 비밀번호<input type="password" required minlength="6" name="next" autocomplete="new-password"></label><button>변경</button> <button type="button">취소</button><p role="alert"></p></form>';document.body.append(d);const f=d.querySelector('form');f.querySelector('[type=button]').onclick=()=>d.close();d.onclose=()=>d.remove();f.onsubmit=async e=>{e.preventDefault();try{await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,f.elements.old.value));await updatePassword(u,f.elements.next.value);d.close();alert('비밀번호 변경 완료')}catch(e){f.querySelector('p').textContent=e.message}};d.showModal()}
export async function logout(auth){await signOut(auth);location.href='index.html'}
