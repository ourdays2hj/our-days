// Account-private memo UI. All persistence is supplied by the authenticated app.
export function mountMemo(host){
 const node=(tag,cls='',text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const button=(text,fn,cls='')=>{const e=node('button',cls,text);e.type='button';e.onclick=fn;return e};
 const field=(tag,props={})=>Object.assign(node(tag),props);
 const ALL='*',UNCAT='';let api=null,notes=[],cats=[],catRev=0,notesReady=false,catsReady=false,notesError='',catsError='',view='list',filter=ALL,search='',sort='latest',expanded=false,active=null,dirty=false,rowsHost=null;
 const validCats=v=>Array.isArray(v)?v.filter(c=>c&&typeof c.id==='string'&&c.id&&typeof c.name==='string').slice(0,50):[];
 const categoryId=id=>cats.some(c=>c.id===id)?id:UNCAT;
 const categoryName=id=>cats.find(c=>c.id===id)?.name||'미분류';
 const date=x=>{try{return x?.toDate?x.toDate():x instanceof Date?x:null}catch{return null}};
 const formatted=x=>date(x)?.toLocaleDateString('ko-KR')||'—';
 const top=(title,actions)=>{const bar=node('div','m-top');bar.append(node('strong','',title),...actions);return bar};
 function canWrite(){if(!api||!notesReady||!catsReady||notesError||catsError){alert('메모장 연결 상태를 확인해 주세요.');return false}return true}
 function matching(){
  const q=search.trim().toLocaleLowerCase();
  return notes.filter(x=>(filter===ALL||categoryId(x.categoryId)===filter)&&(!q||[x.title,x.text].some(t=>String(t||'').toLocaleLowerCase().includes(q))))
   .sort((a,b)=>{const diff=(date(b.createdAt)?.getTime()||0)-(date(a.createdAt)?.getTime()||0);return (sort==='oldest'?-diff:diff)||a.id.localeCompare(b.id)});
 }
 function drawRows(){
  if(!rowsHost||view!=='list')return;
  const items=matching();rowsHost.replaceChildren();
  const count=host.querySelector('.m-count');if(count)count.textContent=(filter===ALL?'전체 메모':categoryName(filter))+' '+items.length;
  if(notesError||catsError){rowsHost.append(node('p','m-empty','메모장 연결 실패: '+(notesError||catsError)));return}
  if(!notesReady||!catsReady){rowsHost.append(node('p','m-empty','불러오는 중…'));return}
  if(!items.length){rowsHost.append(node('p','m-empty',search?'검색 결과가 없어요.':'아직 작성한 메모가 없어요.'));return}
  for(const x of items){
   const b=button('',()=>read(x),'m-row');b.append(node('strong','m-row-title',x.title||'제목 없음'),node('span','m-row-cat',categoryName(x.categoryId)),node('time','m-row-date',formatted(x.createdAt)));rowsHost.append(b);
  }
 }
 function drawList(){
  view='list';active=null;dirty=false;
  if(filter!==ALL&&filter!==UNCAT&&!cats.some(c=>c.id===filter))filter=ALL;
  const content=node('div','m-content'),side=node('aside','m-sidebar'),head=node('div','m-side-head');
  const toggle=button('카테고리 '+(expanded?'▴':'▾'),()=>{expanded=!expanded;side.classList.toggle('m-expanded',expanded);toggle.textContent='카테고리 '+(expanded?'▴':'▾');toggle.setAttribute('aria-expanded',String(expanded))},'m-cat-toggle');
  toggle.setAttribute('aria-expanded',String(expanded));toggle.setAttribute('aria-controls','memoCategories');
  const manage=button('관리',manageCats,'m-manage');manage.disabled=!catsReady||!!catsError;
  head.append(node('span','m-side-label','카테고리'),toggle,manage);
  const catList=node('div','m-categories');catList.id='memoCategories';
  for(const [id,name] of [[ALL,'전체 메모'],...cats.map(c=>[c.id,c.name]),[UNCAT,'미분류']]){
   const n=id===ALL?notes.length:notes.filter(x=>categoryId(x.categoryId)===id).length;
   const b=button(name+' ('+n+')',()=>{filter=id;expanded=false;drawList()},'m-cat');b.setAttribute('aria-pressed',String(filter===id));catList.append(b);
  }
  side.append(head,catList);side.classList.toggle('m-expanded',expanded);
  const pane=node('div','m-pane'),tools=node('div','m-tools'),counter=node('strong','m-count'),q=field('input',{type:'search',placeholder:'제목 · 내용 검색',value:search}),order=field('select');
  q.setAttribute('aria-label','메모 검색');q.oninput=()=>{search=q.value;drawRows()};
  for(const [v,t] of [['latest','최신순'],['oldest','오래된 순']])order.append(new Option(t,v));
  order.value=sort;order.setAttribute('aria-label','메모 정렬');order.onchange=()=>{sort=order.value;drawRows()};
  tools.append(counter,q,order);rowsHost=node('div','m-rows');pane.append(tools,rowsHost);content.append(side,pane);
  const add=button('＋ 메모 쓰기',()=>{if(canWrite())edit(null)},'m-primary');add.disabled=!notesReady||!catsReady||!!notesError||!!catsError;
  host.replaceChildren(top('내 메모장',[add]),content);drawRows();
 }
 function manageCats(){
  if(!catsReady||catsError)return;
  const originalRevision=catRev;let draft=cats.map(c=>({...c})),busy=false;
  const d=node('dialog','m-manage-dialog'),list=node('div','m-manage-list'),status=node('p','m-message');status.setAttribute('role','status');
  const footer=node('div','m-manage-footer');
  function render(){
   list.replaceChildren();
   draft.forEach((c,i)=>{
    const row=node('div','m-manage-row'),name=field('input',{value:c.name,maxLength:30,placeholder:'카테고리 이름'});
    name.setAttribute('aria-label','카테고리 이름');name.oninput=()=>c.name=name.value;
    const move=delta=>{const j=i+delta;if(j<0||j>=draft.length)return;[draft[i],draft[j]]=[draft[j],draft[i]];render()};
    const up=button('↑',()=>move(-1)),down=button('↓',()=>move(1)),del=button('삭제',()=>{if(confirm('카테고리만 삭제할까요? 메모는 미분류로 남아요.')){draft.splice(i,1);render()}});
    up.disabled=i===0;down.disabled=i===draft.length-1;up.setAttribute('aria-label','위로 이동');down.setAttribute('aria-label','아래로 이동');row.append(name,up,down,del);list.append(row);
   });
  }
  const add=button('＋ 카테고리 추가',()=>{if(draft.length>=50)return alert('최대 50개까지 만들 수 있어요.');draft.push({id:crypto.randomUUID(),name:''});render();list.lastElementChild?.querySelector('input').focus()});
  const cancel=button('취소',()=>{if(!busy)d.close()});
  const save=button('저장',async()=>{
   if(busy)return;const next=draft.map(c=>({id:c.id,name:c.name.trim()}));
   if(next.some(c=>!c.name))return alert('카테고리 이름을 입력해 주세요.');
   if(new Set(next.map(c=>c.name)).size!==next.length)return alert('같은 이름의 카테고리가 있어요.');
   busy=true;d.inert=true;status.textContent='저장 중…';
   try{await api.saveCats(next,originalRevision);if(catRev<=originalRevision+1){cats=next;catRev=originalRevision+1}d.close();drawList()}catch(e){status.textContent='저장 실패: '+e.message}finally{busy=false;d.inert=false}
  },'m-primary');
  footer.append(add,cancel,save);d.append(node('h3','','카테고리 관리'),list,status,footer);
  d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});d.addEventListener('close',()=>d.remove());document.body.append(d);render();d.showModal();
 }
 function read(x){
  view='read';active=x;dirty=false;const editBtn=button('수정',()=>{if(canWrite())edit(x)}),del=button('삭제',async()=>{
   if(!canWrite()||!confirm('이 메모를 삭제할까요?'))return;del.disabled=true;editBtn.disabled=true;
   try{await api.remove(x);notes=notes.filter(n=>n.id!==x.id);drawList()}catch(e){alert('삭제 실패: '+e.message);del.disabled=false;editBtn.disabled=false}
  });
  const body=node('div','m-read');body.append(node('div','m-meta',categoryName(x.categoryId)+' · '+formatted(x.createdAt)),node('div','m-text',x.text||''));
  host.replaceChildren(top(x.title||'제목 없음',[button('← 목록',drawList),editBtn,del]),body);
 }
 function edit(x){
  view='edit';active=x;dirty=false;let busy=false;
  const form=node('form','m-editor'),meta=node('div','m-edit-fields'),title=field('input',{type:'text',value:x?.title||'',maxLength:150,placeholder:'제목',required:true}),cat=field('select'),text=field('textarea',{value:x?.text||'',maxLength:200000,placeholder:'메모를 작성해 주세요.'}),status=node('span','m-message');status.setAttribute('role','status');
  title.setAttribute('aria-label','메모 제목');cat.setAttribute('aria-label','카테고리');text.setAttribute('aria-label','메모 내용');
  for(const [id,name] of [[UNCAT,'미분류'],...cats.map(c=>[c.id,c.name])])cat.append(new Option(name,id));
  cat.value=x?categoryId(x.categoryId):filter===ALL?UNCAT:filter;
  if(cat.selectedIndex<0)cat.value=UNCAT;
  const back=button('← 목록',()=>{if(!busy&&(!dirty||confirm('저장하지 않은 변경 사항을 버릴까요?')))drawList()});
  const save=button('저장',()=>form.requestSubmit(),'m-primary');
  const bar=top(x?'메모 수정':'메모 쓰기',[back,save]);
  meta.append(title,cat);form.append(meta,text,status);host.replaceChildren(bar,form);
  form.oninput=()=>{dirty=true;status.textContent=''};form.onchange=()=>{dirty=true};
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!canWrite())return;const name=title.value.trim();if(!name){title.focus();return}
   busy=true;save.disabled=back.disabled=true;title.disabled=cat.disabled=text.disabled=true;status.textContent='저장 중…';
   try{
    const result=await api.save(x,{title:name,text:text.value,categoryId:cat.value});dirty=false;
    // Snapshot updates replace the authoritative copy when received.
    if(!notes.some(n=>n.id===result.id&&n.revision>=result.revision))notes=[...notes.filter(n=>n.id!==result.id),result];
    read(result);
   }catch(e){status.textContent='저장 실패: '+e.message}
   finally{busy=false;save.disabled=back.disabled=false;title.disabled=cat.disabled=text.disabled=false}
  };
  title.focus();
 }
 // Snapshot changes never replace an in-progress draft. A concurrent edit is
 // detected by the Firestore transaction before saving.
 function refresh(){if(view==='list'){const focused=host.querySelector('input[type=search]')===document.activeElement;const position=host.querySelector('.m-rows')?.scrollTop||0;drawList();if(focused)host.querySelector('input[type=search]')?.focus();if(rowsHost)rowsHost.scrollTop=position}
 else if(view==='read'&&active){const current=notes.find(n=>n.id===active.id);if(current&&current.revision>active.revision)read(current)}}
 drawList();
 return {connect(adapter){api=adapter},rows(value){notes=value;notesReady=true;notesError='';refresh()},categories(value,revision){cats=validCats(value);catRev=revision||0;catsReady=true;catsError='';refresh()},error(kind,error){if(kind==='notes')notesError=error?.message||'연결 오류';else catsError=error?.message||'연결 오류';if(view==='list')drawList()}};
}
