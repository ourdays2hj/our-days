export const INTRO_RECORD_ID='__nero_intro_v1';
export const INTRO_DEFAULTS=Object.freeze({
 blog:'nero world',category:'All aBout ••• ME',title:'그리고 우리는 폭우 속을 달렸다',
 name:'아마도 네로',date:'2026-12-30',body:'',photo:''
});
const limits={blog:60,category:80,title:150,name:50,body:20000};
const photoOK=s=>typeof s==='string'&&s.length<=110000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
function validDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return false;
 const d=new Date(s+'T00:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;
}
export function normalizeIntro(raw){
 const out={...INTRO_DEFAULTS};
 if(!raw||typeof raw!=='object')return out;
 for(const [k,max] of Object.entries(limits)){
  if(typeof raw[k]==='string'&&(k==='body'||k==='category'||raw[k].trim()))out[k]=raw[k].slice(0,max);
 }
 if(validDate(raw.date))out.date=raw.date;
 if(photoOK(raw.photo))out.photo=raw.photo;
 return out;
}
export function displayDate(s){return validDate(s)?s.replaceAll('-','. ')+'.':''}
async function preparePhoto(file){
 if(!file)return '';
 if(file.size>15000000)throw Error('15MB 이하의 사진을 선택해 주세요.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('사진을 읽을 수 없어요. JPG 또는 PNG 파일을 선택해 주세요.'));img.src=url});
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  const size=Math.min(img.naturalWidth,img.naturalHeight);
  if(!size||!ctx)throw Error('사진을 읽을 수 없어요.');
  for(const edge of [360,280,220,160]){
   c.width=c.height=edge;ctx.fillStyle='#fff';ctx.fillRect(0,0,edge,edge);
   ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,edge,edge);
   for(const quality of [.86,.68,.48,.28]){
    const src=c.toDataURL('image/jpeg',quality);
    if(photoOK(src))return src;
   }
  }
  throw Error('사진 용량을 줄이지 못했어요.');
 }finally{URL.revokeObjectURL(url)}
}
export function mountIntro(root,sync){
 const $=id=>root.querySelector('#'+id),form=$('ni-form'),view=$('ni-view'),edit=$('ni-edit'),save=$('ni-save'),cancel=$('ni-cancel'),status=$('ni-status'),file=$('ni-file'),reset=$('ni-reset-photo');
 const fields=['blog','category','title','name','date','body'];
 let current={...INTRO_DEFAULTS},revision=0,loaded=false,loading=false,editing=false,saving=false,photoBusy=false,draftPhoto='';
 const field=k=>form.elements.namedItem(k);
 function message(text=''){status.textContent=text;status.hidden=!text}
 function setPhoto(node,photo){
  node.style.backgroundImage=photoOK(photo)?'url("'+photo+'")':'';
  node.classList.toggle('ni-custom-photo',photoOK(photo));
 }
 function render(){
  for(const k of ['blog','category','title','name'])$('ni-'+k).textContent=current[k];
  $('ni-category').hidden=!current.category.trim();
  $('ni-date').dateTime=current.date;$('ni-date').textContent=displayDate(current.date);
  $('ni-body').textContent=current.body||'편집을 눌러 자기소개를 작성해 주세요.';
  $('ni-body').classList.toggle('ni-empty',!current.body);
  setPhoto($('ni-avatar'),current.photo);
 }
 function controls(){
  edit.disabled=!loaded||loading||editing;
  save.disabled=saving||photoBusy;cancel.disabled=saving||photoBusy;file.disabled=saving||photoBusy;reset.disabled=saving||photoBusy;
  fields.forEach(k=>field(k).disabled=saving);
 }
 function draft(){
  const value={photo:draftPhoto};
  fields.forEach(k=>value[k]=(k==='body'||k==='category')?field(k).value:field(k).value.trim());
  return value;
 }
 function endEdit(){editing=false;form.hidden=true;view.hidden=false;file.value='';controls();render();root.querySelector('.ni-scroll').scrollTop=0;}
 async function refresh(){
  if(editing||loading||saving)return;
  loading=true;loaded=false;root.setAttribute('data-intro-pending','');view.hidden=true;form.hidden=true;controls();message('자기소개 불러오는 중…');
  try{
   const data=await sync.read();
   current=normalizeIntro(data.value);revision=data.revision;loaded=true;render();view.hidden=false;root.removeAttribute('data-intro-pending');message();
  }catch(e){message('불러오지 못했어요. 메인으로 돌아갔다 다시 열어 주세요. '+(e?.message||''))}
  finally{loading=false;controls()}
 }
 edit.onclick=()=>{
  if(!loaded||loading)return;
  editing=true;fields.forEach(k=>field(k).value=current[k]);draftPhoto=current.photo;setPhoto($('ni-preview'),draftPhoto);
  view.hidden=true;form.hidden=false;message();controls();root.querySelector('.ni-scroll').scrollTop=0;field('blog').focus();
 };
 cancel.onclick=()=>{if(saving||photoBusy)return;if(JSON.stringify(normalizeIntro(draft()))!==JSON.stringify(current)&&!confirm('저장하지 않은 편집 내용을 취소할까요?'))return;endEdit();message();};
 reset.onclick=()=>{draftPhoto='';setPhoto($('ni-preview'),'');file.value='';message()};
 file.onchange=async()=>{
  if(!file.files?.[0]||!editing)return;
  photoBusy=true;controls();message('프로필 사진 준비 중…');
  try{draftPhoto=await preparePhoto(file.files[0]);setPhoto($('ni-preview'),draftPhoto);message()}
  catch(e){message(e.message)}
  finally{photoBusy=false;file.value='';controls()}
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(!editing||saving||photoBusy)return;
  const value=draft();
  if(!value.blog||!value.title||!value.name||!validDate(value.date)){message('블로그 이름, 글 제목, 작성자 이름, 날짜를 확인해 주세요.');return}
  saving=true;controls();message('저장 중…');
  try{revision=await sync.save(value,revision);current=normalizeIntro(value);endEdit();message('저장했어요.')}
  catch(e){message('저장하지 못했어요. '+(e?.message||''))}
  finally{saving=false;controls()}
 };
 $('ni-back').onclick=()=>{window.dispatchEvent(new Event('nero-desktop-minimize'))};
 window.addEventListener('nero-desktop-open',e=>{if(e.detail===root.id)refresh()});
 window.addEventListener('beforeunload',e=>{if(editing&&(saving||photoBusy||JSON.stringify(normalizeIntro(draft()))!==JSON.stringify(current))){e.preventDefault();e.returnValue=''}});
 view.hidden=true;form.hidden=true;controls();
 return {refresh};
}
