/* ============ Joining checklist & training ============ */
const PROFILE_FIELDS=[['name','Full name'],['id','Employee ID'],['designation','Designation'],['section','Section'],['joining','Joining date'],['status','Status'],['resign','Resign date'],['dayOff','Weekly day off'],['emptype','Employment type'],['prevexp','Previous experience'],['mobile','Mobile'],['email','Email'],['dob','Date of birth'],['blood','Blood group'],['education','Education'],['father','Father\'s name'],['mother','Mother\'s name'],['marital','Marital status'],['emergency','Emergency contact'],['address','Present address'],['permaddr','Permanent address'],['nominee','Nominee name'],['nomrel','Nominee relation'],['nommobile','Nominee mobile']];
const REQUIRABLE=['photo','designation','section','joining','mobile','email','dob','blood','education','father','mother','emergency','address','permaddr','nominee'];
const DATE_FIELDS=['joining','resign','dob'];
const fieldLabel=k=>k==='photo'?'Photo':(PROFILE_FIELDS.find(f=>f[0]===k)||[k,k])[1];
const fieldText=(s,k)=>s[k]?(DATE_FIELDS.includes(k)?dLabelY(s[k]):String(s[k])):'';

function training(){return Object.assign({},window.DEFAULT_TRAINING,S.training||{})}
const trItems=()=>training().items;
const trItem=id=>trItems().find(x=>x.id===id);
const trAreas=()=>[...new Set(trItems().map(x=>x.area))];
const recOf=(emp,id)=>((S.progress[emp]||{}).items||{})[id];
const stateOf=(emp,id)=>(recOf(emp,id)||{}).s||'open';
const missingFields=st=>training().required.filter(k=>!st[k]);
function trStats(emp){
  const st=S.staff[emp]||{},items=trItems();let done=0,pending=0;
  items.forEach(i=>{const s=stateOf(emp,i.id);if(s==='approved')done++;else if(s==='pending')pending++});
  const missing=missingFields(st),p=missing.length||!items.length?0:Math.floor(done/items.length*100);
  const g=training().grades.slice().sort((a,b)=>b[1]-a[1]).find(x=>p>=x[1]);
  return {total:items.length,done,pending,left:items.length-done-pending,missing,pct:p,grade:g?g[0]:'–'};
}
const trStaff=()=>staffList().filter(isActiveNow);
const pendingList=()=>trStaff().flatMap(s=>trItems().filter(i=>stateOf(s.id,i.id)==='pending').map(i=>({s,i,r:recOf(s.id,i.id)}))).sort((a,b)=>(a.r.at||'').localeCompare(b.r.at||''));
const pendingCount=()=>S.progressLoaded?pendingList().length:0;
const pBand=p=>p>=80?'good':p>=40?'warn':'bad';
const trBar=(emp)=>{const x=trStats(emp);return html`<div class="row" style="flex-wrap:nowrap"><div class="bar sp"><i class="${pBand(x.pct)}" style="width:${x.pct}%"></i></div><b class="num small" style="min-width:38px;text-align:right">${x.pct}%</b><span class="pill acc">Grade ${x.grade}</span></div>`};
function trSummary(emp){
  const x=trStats(emp);
  return html`<div class="card"><div class="hd"><h3>Joining checklist progress</h3><span class="muted small">${x.done}/${x.total} completed · ${x.pending} waiting for approval · ${x.left} remaining</span></div>${trBar(emp)}
   ${x.missing.length?html`<div class="note warn" style="margin-top:10px"><b>Progress stays at 0% until joining details are complete.</b> Missing: ${x.missing.map(fieldLabel).join(', ')}</div>`:''}</div>`;
}
const ST_PILL={approved:['good','Completed'],pending:['warn','Waiting for approval'],rejected:['bad','Returned'],open:['mute','Remaining']};
const stPill=s=>html`<span class="pill ${ST_PILL[s][0]}">${ST_PILL[s][1]}</span>`;

/* what the employee answered, kept with the request so later question edits do not change it.
   Requests sent before answers were stored had passed with every answer correct. */
const trAnswers=(i,r)=>r.answers||i.questions.map(q=>({q:q.q,given:q.o[q.a],right:q.o[q.a],ok:true}));
const allRight=r=>!r.answers||r.answers.every(a=>a.ok);
const answerList=(i,r)=>html`<div class="qa">${trAnswers(i,r).map((a,n)=>html`<div class="qar"><span class="mk ${a.ok?'ok':'no'}" role="img" aria-label="${a.ok?'Correct':'Wrong'}">${a.ok?'✓':'✗'}</span>
   <div class="trt"><b>${n+1}. ${a.q}</b><div><span class="muted">Answer:</span> ${a.given}</div>${a.ok?'':html`<div class="small"><span class="muted">Correct answer:</span> ${a.right}</div>`}</div></div>`)}</div>`;
const decideBtns=(emp,id,r)=>html`${allRight(r)?html`<button class="btn sm pri" data-act="trApprove" data-arg="${emp}|${id}">Approve</button> `:''}<button class="btn sm ${allRight(r)?'':'pri'}" data-act="trReject" data-arg="${emp}|${id}">Return</button>`;

/* one checklist table, used by the employee tab and by the admin's profile drawer */
function trChecklist(emp){
  const admin=isAdmin(),f=S.trFilter||'all';
  const action=(i)=>{const s=stateOf(emp,i.id);
    if(admin){
      if(s==='pending')return decideBtns(emp,i.id,recOf(emp,i.id));
      if(s==='approved')return html`<button class="btn sm" data-act="trUndo" data-arg="${emp}|${i.id}">Undo</button>`;
      return i.type==='admin'?html`<button class="btn sm pri" data-act="trMark" data-arg="${emp}|${i.id}">Mark done</button>`:html`<span class="muted small">${i.questions.length?'Employee test':'No questions yet'}</span>`}
    if(s==='approved'||s==='pending')return '';
    if(i.type==='admin')return html`<span class="muted small">Updated by admin</span>`;
    return i.questions.length?html`<button class="btn sm pri" data-act="trTake" data-arg="${i.id}">Take test</button>`:html`<span class="muted small">Questions coming soon</span>`};
  return html`<div class="card"><div class="hd"><h3>Checklist</h3><div class="pbar">${[['all','All'],['open','Remaining'],['pending','Waiting'],['approved','Completed']].map(([k,l])=>html`<button class="chip ${f===k?'on':''}" data-act="trFilter" data-arg="${k}">${l}</button>`)}</div></div>
   ${trAreas().map(a=>{const all=trItems().filter(i=>i.area===a);const list=all.filter(i=>{const s=stateOf(emp,i.id);return f==='all'||s===f||(f==='open'&&s==='rejected')});if(!list.length)return '';
    return html`<div style="margin-top:12px"><div class="row" style="margin-bottom:6px"><b>${a}</b><span class="muted small">Day ${list[0].day||'–'} · ${all.filter(i=>stateOf(emp,i.id)==='approved').length}/${all.length}</span></div>
     ${list.map(i=>{const r=recOf(emp,i.id);return html`<div class="trrow"><div class="trt">${i.title}${r&&r.s==='rejected'&&r.note?html`<div class="small" style="color:var(--crit)">${r.note}</div>`:''}${r&&r.s==='approved'&&r.decidedAt?html`<div class="small muted">${dLabelY(r.decidedAt.slice(0,10))}</div>`:''}</div>${stPill(stateOf(emp,i.id))}<div class="tra">${action(i)}</div></div>${admin&&r&&r.s==='pending'?answerList(i,r):''}`})}</div>`})}
  </div>`;
}
function viewTrainEmp(){
  const st=S.staff[S.empId];if(!st)return '';
  if(!S.progressLoaded)return html`<div class="card"><div class="empty">Loading…</div></div>`;
  return html`${trSummary(st.id)}${trChecklist(st.id)}`;
}
function trEmpNotice(){
  if(!S.progressLoaded)return '';const x=trStats(S.empId);const back=trItems().filter(i=>stateOf(S.empId,i.id)==='rejected').length;
  return html`${back?html`<div class="note warn"><b>${back} checklist item(s) were returned by the admin.</b> <button class="btn sm" data-act="empnav" data-arg="training">Open My Training</button></div>`:''}
   <div class="card"><div class="hd"><h3>Joining checklist progress</h3><button class="btn sm" data-act="empnav" data-arg="training">Open My Training</button></div>${trBar(S.empId)}
   <div class="small muted" style="margin-top:6px">${x.done}/${x.total} completed · ${x.pending} waiting for approval · ${x.left} remaining</div></div>`;
}

/* ---- admin tab ---- */
function viewTrainAdmin(){
  if(!S.progressLoaded)return html`<div class="card"><div class="empty">Loading…</div></div>`;
  const tab=S.trTab||'approve',P=pendingList(),noQ=trItems().filter(i=>i.type==='quiz'&&!i.questions.length).length;
  let body;
  if(tab==='approve'){const ready=P.filter(x=>allRight(x.r)).length;
    body=html`<div class="card"><div class="hd"><h3>Waiting for your approval (${P.length})</h3>${ready?html`<button class="btn sm" data-act="trApproveAll">Approve all correct (${ready})</button>`:''}</div>
    ${P.length?P.map(({s,i,r})=>{const a=trAnswers(i,r),n=a.filter(x=>x.ok).length;return html`<div class="trreq"><div class="trrow" style="border:0"><div style="min-width:180px">${personCell(s)}</div><div class="trt"><b>${i.title}</b><div class="small muted">${i.area} · ${new Date(r.at).toLocaleString('en-GB')}</div></div><span class="pill ${n===a.length?'good':'bad'}">${n}/${a.length} correct</span><div class="tra">${decideBtns(s.id,i.id,r)}</div></div>${answerList(i,r)}</div>`}):html`<div class="empty">Nothing is waiting.</div>`}</div>`}
  else if(tab==='staff'){const rows=trStaff().map(s=>({s,x:trStats(s.id)})).sort((a,b)=>b.x.pct-a.x.pct||b.x.done-a.x.done);
    body=html`<div class="card"><h3>Employee progress</h3><p class="small muted" style="margin:0 0 8px">Resigned staff are not listed. Click a name to update admin items.</p><div class="tw"><table><thead><tr><th>Employee</th><th>Section</th><th style="min-width:200px">Progress</th><th class="r">Completed</th><th class="r">Waiting</th><th>Joining details</th></tr></thead><tbody>
    ${rows.map(({s,x})=>html`<tr data-act="profile" data-arg="${s.id}" data-tab="train" tabindex="0"><td>${personCell(s)}</td><td>${s.section||''}</td><td>${trBar(s.id)}</td><td class="r num">${x.done}/${x.total}</td><td class="r num">${x.pending}</td><td>${x.missing.length?html`<span class="pill bad">${x.missing.length} missing</span>`:html`<span class="pill good">Complete</span>`}</td></tr>`)}</tbody></table></div></div>`}
  else{const t=training();body=html`<div class="card"><div class="hd"><h3>Checklist items and questions (${trItems().length})</h3><button class="btn sm pri" data-act="trEdit" data-arg="new">Add item</button></div>
    ${noQ?html`<div class="note warn" style="margin-bottom:8px"><b>${noQ} test item(s) have no questions yet.</b> Employees cannot complete them until you add questions.</div>`:''}
    ${trAreas().map(a=>html`<div style="margin-top:12px"><b>${a}</b>${trItems().filter(i=>i.area===a).map(i=>html`<div class="trrow"><div class="trt">${i.title}<div class="small muted">Day ${i.day||'–'}</div></div>${i.type==='admin'?html`<span class="pill mute">Admin update</span>`:i.questions.length?html`<span class="pill acc">Test · ${i.questions.length} Q</span>`:html`<span class="pill bad">No questions</span>`}<div class="tra"><button class="btn sm" data-act="trEdit" data-arg="${i.id}">Edit</button></div></div>`)}</div>`)}</div>
    <div class="grid g2"><div class="card"><h3>Grades</h3><p class="small muted" style="margin:0 0 8px">Lowest progress % needed for each grade.</p><div class="form">${t.grades.map(([g,v],k)=>html`<div class="f"><label for="gr-${k}">Grade ${g}</label><input class="gri" id="gr-${k}" data-g="${g}" type="number" min="0" max="100" value="${v}"></div>`)}</div><div style="margin-top:10px"><button class="btn pri" data-act="trSaveGrades">Save grades</button></div></div>
    <div class="card"><h3>Required joining details</h3><p class="small muted" style="margin:0 0 8px">Progress shows 0% until all ticked details are filled in the profile.</p><div class="row">${REQUIRABLE.map(k=>html`<label class="row small" style="width:170px"><input type="checkbox" class="rqf" value="${k}" ${t.required.includes(k)?'checked':''} style="width:auto;min-height:0"> ${fieldLabel(k)}</label>`)}</div><div style="margin-top:10px"><button class="btn pri" data-act="trSaveReq">Save</button></div></div></div>`}
  return html`<div class="sub">${[['approve',`Approvals (${P.length})`],['staff','Employee progress'],['items','Checklist & questions']].map(([k,l])=>html`<button class="${tab===k?'on':''}" data-act="trTab" data-arg="${k}">${l}</button>`)}</div>${body}`;
}

/* ---- modals: test and item editor ---- */
const qToText=qs=>qs.map(q=>'Q: '+q.q+'\n'+q.o.map((o,i)=>(i===q.a?'* ':'- ')+o).join('\n')).join('\n\n');
function textToQ(text){
  const out=[];let cur=null;
  for(const line of text.split('\n').map(s=>s.trim()).filter(Boolean)){
    if(/^q\s*[:.]/i.test(line)){cur={q:line.replace(/^q\s*[:.]\s*/i,''),o:[],a:-1};out.push(cur)}
    else if(cur&&/^[*-]/.test(line)){if(line[0]==='*'){if(cur.a>=0)return null;cur.a=cur.o.length}cur.o.push(line.slice(1).trim())}
    else return null}
  return out.every(q=>q.q&&q.o.length>=2&&q.a>=0&&q.o.every(Boolean))?out:null;
}
function trModal(){
  const M=S.modal;
  if(M.kind==='trQuiz'){const i=trItem(M.id);if(!i)return '';
    return html`<div class="ov ovc"><div class="modal" id="modal"><h3>${i.title}</h3>${i.note?html`<div class="note" style="white-space:pre-wrap">${i.note}</div>`:''}
    ${M.msg?html`<div class="note bad">${M.msg}</div>`:''}
    ${i.questions.map((q,n)=>html`<div class="card"><b>${n+1}. ${q.q}</b>${q.o.map((o,k)=>html`<label class="row small" style="flex-wrap:nowrap;margin-top:8px"><input type="radio" class="trq" name="trq${n}" data-q="${n}" value="${k}" ${M.ans[n]===k?'checked':''} style="width:auto;min-height:0"> <span>${o}</span></label>`)}</div>`)}
    <div class="row"><button class="btn pri" data-act="trSubmit">Submit answers</button><button class="btn" data-act="closeModal">Cancel</button></div></div></div>`}
  if(M.kind==='trEdit'){const d=M.draft;
    const f=(k,l)=>html`<div class="f"><label for="te-${k}">${l}</label><input id="te-${k}" class="tei" data-k="${k}" value="${d[k]}"></div>`;
    return html`<div class="ov ovc"><div class="modal" id="modal" style="width:min(720px,calc(100% - 24px))"><h3>${M.id==='new'?'Add checklist item':'Edit checklist item'}</h3>
    <div class="f"><label for="te-title">Title</label><input id="te-title" class="tei" data-k="title" value="${d.title}"></div>
    <div class="form">${f('area','Area')}${f('day','Day')}<div class="f"><label for="te-type">Updated by</label><select id="te-type" class="tei" data-k="type"><option value="quiz" ${d.type==='quiz'?'selected':''}>Employee test + admin approval</option><option value="admin" ${d.type==='admin'?'selected':''}>Admin only</option></select></div></div>
    <div class="f"><label for="te-note">Study note shown before the test (optional)</label><textarea id="te-note" class="tei" data-k="note">${d.note}</textarea></div>
    <div class="f"><label for="te-qs">Questions</label><textarea id="te-qs" class="tei" data-k="qs" style="min-height:200px">${d.qs}</textarea><span class="small muted">Start each question with "Q:". Put each option on its own line with "-", and mark the correct one with "*".</span></div>
    <div class="row"><button class="btn pri" data-act="trSaveItem">Save</button><button class="btn" data-act="closeModal">Cancel</button><span class="sp"></span>${M.id==='new'?'':html`<button class="btn danger" data-act="trDelItem">Delete item</button>`}</div></div></div>`}
  return '';
}

/* ---- saving ---- */
async function setProgress(emp,fn){
  const ref=S.db.doc('progress/'+emp);const cur=await (ref.fresh?ref.fresh():ref.get());
  const d=cur.exists?cur.data():{items:{}};d.items=d.items||{};fn(d.items);await ref.set(d);S.progress[emp]=d;
}
async function saveTraining(patch,msg){
  const t=training();const doc=Object.assign({items:t.items,grades:t.grades,required:t.required},patch);
  return guard(async()=>{await S.db.doc('training/main').set(doc);S.training=doc;return true},msg);
}
async function decide(pairs,s,extra,msg){
  const by={};pairs.forEach(([e,i])=>(by[e]||(by[e]=[])).push(i));
  await guard(async()=>{for(const e in by)await setProgress(e,items=>by[e].forEach(i=>{if(s===null)delete items[i];else items[i]=Object.assign({},items[i],{s,decidedAt:new Date().toISOString()},extra)}))},msg);
  schedule();
}
let trBusy=false;
Object.assign(A,{
  trTab(a){S.trTab=a;schedule()},
  trFilter(a){S.trFilter=a;schedule()},
  trTake(a){S.modal={kind:'trQuiz',id:a,ans:{},msg:''};schedule()},
  async trSubmit(){
    const M=S.modal,i=M&&trItem(M.id);if(!i||trBusy||S.role!=='emp')return;
    if(i.questions.some((q,n)=>M.ans[n]==null)){M.msg='Answer every question first.';schedule();return}
    const answers=i.questions.map((q,n)=>({q:q.q,given:q.o[M.ans[n]],right:q.o[q.a],ok:M.ans[n]===q.a}));
    trBusy=true;
    await guard(async()=>{await setProgress(S.empId,items=>{if((items[i.id]||{}).s!=='approved')items[i.id]={s:'pending',answers,at:new Date().toISOString()}});S.modal=null},'Answers sent to the admin for checking.');
    trBusy=false;schedule()},
  async trApprove(a){const [e,i]=a.split('|'),r=recOf(e,i);if(!r||!allRight(r))return;await decide([[e,i]],'approved',{},'Approved.')},
  async trApproveAll(){const P=pendingList().filter(x=>allRight(x.r));if(!P.length||!confirm(`Approve all ${P.length} items with correct answers?`))return;await decide(P.map(x=>[x.s.id,x.i.id]),'approved',{},'Approved.')},
  async trReject(a){const [e,i]=a.split('|'),r=recOf(e,i);const note=prompt('Why is it returned? (the employee will see this)',r&&!allRight(r)?'কিছু উত্তর সঠিক হয়নি। বিষয়টি আবার পড়ে পরীক্ষা দিন।':'');if(note===null)return;await decide([a.split('|')],'rejected',{note},'Returned to the employee.')},
  async trMark(a){await decide([a.split('|')],'approved',{by:'admin'},'Updated.')},
  async trUndo(a){if(!confirm('Remove this completion?'))return;await decide([a.split('|')],null,{},'Removed.')},
  async trMarkAll(a){const list=trItems().filter(i=>i.type==='admin'&&stateOf(a,i.id)!=='approved');if(!list.length){toast('All admin items are already done.');return}
    if(!confirm(`Mark all ${list.length} remaining admin items as done for ${S.staff[a].name}?`))return;await decide(list.map(i=>[a,i.id]),'approved',{by:'admin'},'Updated.')},
  trEdit(a){const i=a==='new'?{area:trAreas()[0]||'Training',day:'',title:'',type:'quiz',note:'',questions:[]}:trItem(a);
    S.modal={kind:'trEdit',id:a,draft:{title:i.title,area:i.area,day:i.day||'',type:i.type,note:i.note||'',qs:qToText(i.questions)}};schedule()},
  async trSaveItem(){const M=S.modal,d=M.draft;const questions=textToQ(d.qs);
    if(!d.title.trim()||!d.area.trim()){toast('Enter a title and an area.',true);return}
    if(!questions){toast('Check the question format: each question needs "Q:", at least two options and exactly one "*".',true);return}
    const rec={id:M.id==='new'?'x'+uid():M.id,title:d.title.trim(),area:d.area.trim(),day:d.day.trim(),type:d.type,note:d.note.trim(),questions};
    const items=M.id==='new'?trItems().concat(rec):trItems().map(x=>x.id===M.id?rec:x);
    if(await saveTraining({items},'Saved.'))S.modal=null;schedule()},
  async trDelItem(){const M=S.modal;if(!confirm('Delete this checklist item for everyone?'))return;if(await saveTraining({items:trItems().filter(x=>x.id!==M.id)},'Deleted.'))S.modal=null;schedule()},
  async trSaveGrades(){const grades=$$('.gri').map(i=>[i.dataset.g,Math.max(0,Math.min(100,+i.value||0))]);await saveTraining({grades},'Saved.');schedule()},
  async trSaveReq(){await saveTraining({required:$$('.rqf:checked').map(i=>i.value)},'Saved.');schedule()}
});
/* answers and editor text are kept in state so a background refresh does not wipe them */
function trCapture(e){const t=e.target,M=S.modal;if(!M)return;
  if(M.kind==='trQuiz'&&t.classList.contains('trq'))M.ans[t.dataset.q]=+t.value;
  if(M.kind==='trEdit'&&t.classList.contains('tei'))M.draft[t.dataset.k]=t.value}
document.addEventListener('input',trCapture);document.addEventListener('change',trCapture);
document.addEventListener('change',e=>{const t=e.target;if(t.id==='pr-sec'){S.pr.section=t.value;schedule()}else if(t.id==='pr-left'){S.pr.left=t.checked;schedule()}});

function subscribeTraining(){
  let before=null;const fail=e=>{console.error(e);toast(dbErr(e),true)};
  S.db.doc('training/main').onSnapshot(s=>{S.training=s.exists?s.data():null;schedule()},fail);
  S.db.collection('progress').onSnapshot(q=>{S.progress={};q.docs.forEach(d=>S.progress[d.id]=d.data());S.progressLoaded=true;
    /* the staff list may still be loading, so count raw records for the new-request alert */
    const n=Object.values(S.progress).reduce((a,d)=>a+Object.values(d.items||{}).filter(r=>r.s==='pending').length,0);
    if(isAdmin()&&before!==null&&n>before)toast('New training approval request received.');before=n;schedule()},fail);
}

/* ============ employee profile report (for HR) ============ */
const prStaff=()=>staffList().filter(s=>(S.pr.left||isActiveNow(s))&&(!S.pr.section||s.section===S.pr.section)).sort((a,b)=>(a.section||'').localeCompare(b.section||'')||a.name.localeCompare(b.name));
function profileReportCard(){
  const secs=[...new Set(staffList().map(s=>s.section).filter(Boolean))],n=prStaff().length;
  return html`<div class="card"><div class="hd"><h3>Employee profile report (HR)</h3><div class="row"><button class="btn" data-act="prPreview">${S.pr.preview?'Hide preview':'Preview'}</button><button class="btn pri" data-act="prXlsx" ${S.busy?'disabled':''}>Download Excel</button><button class="btn pri" data-act="prPdf" ${S.busy?'disabled':''}>Download PDF</button></div></div>
   <p class="small muted" style="margin:0 0 10px">Photo, all professional and personal details, training progress and grade.</p>
   <div class="form"><div class="f"><label for="pr-sec">Section</label><select id="pr-sec"><option value="">All sections</option>${secs.map(x=>html`<option ${S.pr.section===x?'selected':''}>${x}</option>`)}</select></div>
   <div class="f"><span class="lab">Resigned staff</span><label class="row small" style="min-height:36px"><input type="checkbox" id="pr-left" ${S.pr.left?'checked':''} style="width:auto;min-height:0"> With resigned staff</label></div></div>
   <p class="small muted" style="margin:8px 0 0">${n} employee(s) will be included.</p>${S.pr.preview?profilePreview():''}</div>`;
}
/* the PDF's built-in font has no Bengali letters, so such cells are drawn by the browser and placed as pictures.
   Columns that may hold Bengali need a fixed cellWidth. */
const nonLatin=s=>/[^\x00-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022]/.test(s);
function cellPicture(text,wmm,pt,bold){
  const k=10,lh=pt*0.3528*1.45,cv=document.createElement('canvas'),c=cv.getContext('2d'),font=`${bold?'bold ':''}${pt*0.3528*k}px 'Noto Sans Bengali','Hind Siliguri',Vrinda,sans-serif`;
  c.font=font;const lines=[];
  for(const para of text.split('\n')){let line='';for(const word of para.split(' ')){const t=line?line+' '+word:word;if(c.measureText(t).width>wmm*k&&line){lines.push(line);line=word}else line=t}lines.push(line)}
  cv.width=Math.ceil(wmm*k);cv.height=Math.ceil(lines.length*lh*k);c.font=font;c.fillStyle='#1e1e1e';c.textBaseline='middle';
  lines.forEach((l,i)=>c.fillText(l,0,(i+0.5)*lh*k,wmm*k));return {url:cv.toDataURL('image/png'),h:lines.length*lh};
}
function pdfTable(doc,opt){
  const st=opt.styles||{},pt=st.fontSize||9,pad=st.cellPadding||1.8,cols=opt.columnStyles||{};
  doc.autoTable(Object.assign({},opt,{
    didParseCell(d){const raw=d.cell.raw==null?'':String(d.cell.raw),w=(cols[d.column.index]||{}).cellWidth;
      if(d.section!=='body'||!w||!nonLatin(raw))return;const p=cellPicture(raw,w-2*pad,pt,false);d.cell.pic=p;d.cell.text=[''];d.cell.styles.minCellHeight=p.h+2*pad},
    didDrawCell(d){const p=d.cell.pic;if(p)doc.addImage(p.url,'PNG',d.cell.x+pad,d.cell.y+pad,d.cell.width-2*pad,p.h)}}));
}
function profilePreview(){
  const list=prStaff(),cols=PROFILE_FIELDS.filter(([k])=>!['name','id'].includes(k));
  if(!list.length)return html`<div class="empty">No employee matches.</div>`;
  const blank=list.reduce((n,s)=>n+(missingFields(s).length?1:0),0);
  return html`${blank?html`<div class="note warn" style="margin-top:10px">${blank} employee(s) have missing joining details. Empty cells show "–". Click a name to complete the profile.</div>`:''}
   <div class="tw prprev" id="pr-prev" style="margin-top:10px"><table><thead><tr><th>Photo</th><th>Employee</th>${cols.map(c=>html`<th>${c[1]}</th>`)}<th>Training %</th><th>Grade</th></tr></thead><tbody>
   ${list.map(s=>{const x=trStats(s.id);return html`<tr><td>${avatar(s,'lg')}</td><td><button class="linkbtn" data-act="profile" data-arg="${s.id}" data-tab="details"><b>${s.name}</b></button><div class="small muted">${s.id}</div></td>${cols.map(([k])=>html`<td>${fieldText(s,k)||'–'}</td>`)}<td class="num">${x.pct}%</td><td>${x.grade}</td></tr>`})}</tbody></table></div>`;
}
const headFill=c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF0C3B5E'}};c.alignment={vertical:'middle',horizontal:'center',wrapText:true}};
async function buildProfileXlsx(){
  await loadLib(LIB.excel);const wb=new ExcelJS.Workbook();wb.creator=cfg().outlet;const list=prStaff();
  const ws=wb.addWorksheet('Profiles',{views:[{state:'frozen',xSplit:3,ySplit:1}]});
  const heads=['Photo',...PROFILE_FIELDS.map(f=>f[1]),'Training %','Grade','Completed','Missing details'];
  ws.columns=heads.map((h,i)=>({width:i===0?11:/address|name|Education|experience|Missing|Emergency/i.test(h)?28:15}));
  ws.getRow(1).values=heads;ws.getRow(1).height=28;ws.getRow(1).eachCell(headFill);
  list.forEach((s,n)=>{const x=trStats(s.id),r=n+2,row=ws.getRow(r);
    /* IDs, phone numbers and dates stay as text so Excel does not change them */
    row.values=['',...PROFILE_FIELDS.map(([k])=>fieldText(s,k)),x.pct/100,x.grade,`${x.done}/${x.total}`,x.missing.map(fieldLabel).join(', ')];
    row.height=58;row.alignment={vertical:'middle',wrapText:true};row.getCell(PROFILE_FIELDS.length+2).numFmt='0%';
    if(s.photo){try{ws.addImage(wb.addImage({base64:s.photo,extension:'jpeg'}),{tl:{col:0.1,row:r-1+0.05},ext:{width:68,height:68}})}catch(e){}}});
  const tw=wb.addWorksheet('Training status',{views:[{state:'frozen',xSplit:3,ySplit:1}]});
  const act=list.filter(isActiveNow),word={approved:'Done',pending:'Waiting',rejected:'Returned',open:'Remaining'};
  tw.columns=[{width:22},{width:64},{width:10}].concat(act.map(()=>({width:16})));
  tw.getRow(1).values=['Area','Particulars','Day',...act.map(s=>`${s.name} (${s.id})`)];tw.getRow(1).height=45;tw.getRow(1).eachCell(headFill);
  trItems().forEach((i,n)=>{tw.getRow(n+2).values=[i.area,i.title,i.day,...act.map(s=>word[stateOf(s.id,i.id)])]});
  return wb.xlsx.writeBuffer();
}
async function buildProfilePdf(){
  await loadLib(LIB.pdf);await loadLib(LIB.pdft);const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const list=prStaff();
  list.forEach((s,n)=>{if(n)doc.addPage();const x=trStats(s.id);
    doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(12,59,94);doc.text(`Employee Profile · ${cfg().outlet}`,14,16);
    doc.setFontSize(12);doc.setTextColor(20);doc.text(s.name||'',14,28);doc.setFont('helvetica','normal');doc.setFontSize(10);
    doc.text(`ID: ${s.id}   |   ${s.designation||''}   |   ${s.section||''}`,14,34);doc.text(`Training progress: ${x.pct}%   |   Grade: ${x.grade}   |   Completed: ${x.done}/${x.total}`,14,40);
    doc.setDrawColor(200);doc.rect(164,22,32,38);if(s.photo){try{const p=doc.getImageProperties(s.photo),k=Math.min(31/p.width,37/p.height);doc.addImage(s.photo,'JPEG',164.5+(31-p.width*k)/2,22.5+(37-p.height*k)/2,p.width*k,p.height*k)}catch(e){}}
    pdfTable(doc,{startY:65,theme:'grid',styles:{fontSize:9,cellPadding:1.8},columnStyles:{0:{cellWidth:52,fontStyle:'bold',fillColor:[238,242,246]},1:{cellWidth:130}},margin:{left:14,right:14},body:PROFILE_FIELDS.map(([k,l])=>[l,fieldText(s,k)||'-'])})});
  return doc.output('arraybuffer');
}
/* the outlet's printed checklist, filled in for one employee */
async function buildChecklistPdf(emp){
  await loadLib(LIB.pdf);await loadLib(LIB.pdft);const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const s=S.staff[emp],x=trStats(emp);
  doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(`${cfg().outlet} - Employee Joining Checklist`,12,14);doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text(`Employee: ${s.name} (${s.id})   Joining date: ${s.joining?dLabelY(s.joining):'-'}   Progress: ${x.pct}%   Grade: ${x.grade}`,12,21);
  const word={approved:'Done',pending:'Waiting',rejected:'Returned',open:''};
  doc.autoTable({startY:25,theme:'grid',styles:{fontSize:8,cellPadding:1.3},headStyles:{fillColor:[12,59,94]},margin:{left:12,right:12},head:[['Area','Day','SR','Particulars','Status','Date','Signature']],
    body:trAreas().flatMap(a=>trItems().filter(i=>i.area===a).map((i,n)=>{const r=recOf(emp,i.id);return [n?'':a,n?'':i.day,n+1,i.title,word[stateOf(emp,i.id)],r&&r.s==='approved'&&r.decidedAt?dLabelY(r.decidedAt.slice(0,10)):'','']})),
    columnStyles:{0:{cellWidth:28},1:{cellWidth:12},2:{cellWidth:8},4:{cellWidth:18},5:{cellWidth:20},6:{cellWidth:22}}});
  const y=Math.min(285,doc.lastAutoTable.finalY+18);doc.text('Employee Sign',12,y);doc.text('BIC Sign',170,y);
  return doc.output('arraybuffer');
}
Object.assign(A,{
  prPreview(){S.pr.preview=!S.pr.preview;schedule()},
  async prXlsx(){S.busy='x';schedule();await guard(async()=>saveFile(`Employee_profile_report_${todayISO()}.xlsx`,await buildProfileXlsx()));S.busy=null;schedule()},
  async prPdf(){S.busy='x';schedule();await guard(async()=>saveFile(`Employee_profile_report_${todayISO()}.pdf`,await buildProfilePdf()));S.busy=null;schedule()},
  async trPrint(a){await guard(async()=>saveFile(`Joining_checklist_${a}.pdf`,await buildChecklistPdf(a)))}
});
