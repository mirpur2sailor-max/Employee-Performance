/* ============ Task tracker, attendance and performance scorecard ============ */
const PERF_DEFAULT={w:{att:10,task:20,sales:65,req:5},late:0.5,absent:1,leave:0.5,perReturn:10,latePen:0,assigners:{}};
const perfCfg=()=>{const c=Object.assign({},PERF_DEFAULT,S.perfCfg||{});
  /* marking rules saved before requirements counted: 5 marks move from sales to requirements */
  if(c.w.req==null)c.w=Object.assign({},c.w,{sales:Math.max(0,c.w.sales-5),req:5});return c};
const myPerm=()=>S.role==='emp'?perfCfg().assigners[S.empId]:null;
const canAssign=()=>isAdmin()||!!myPerm();
const canReview=t=>isAdmin()||!!(myPerm()&&myPerm().review&&t.by===S.empId&&t.empId!==S.empId);
const actorName=()=>isAdmin()?'Admin':((S.staff[S.empId]||{}).name||S.empId);
const activeStaff=()=>staffList().filter(isActiveNow).sort((a,b)=>a.name.localeCompare(b.name));
const assignable=()=>activeStaff().filter(s=>isAdmin()||s.id!==S.empId);

const localDate=iso=>{const d=new Date(iso);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const hm=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}`;
const when=iso=>iso?new Date(iso).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'–';
const overdue=t=>(t.status==='open'||t.status==='returned')&&Date.now()>Date.parse(t.due);
const lastSubmit=t=>(t.history||[]).filter(h=>h.a==='submit').pop();
const sentLate=t=>{const s=lastSubmit(t);return !!s&&Date.parse(s.at)>Date.parse(t.due)};
const suggestedMark=t=>Math.max(0,100-perfCfg().perReturn*(t.returns||0)-(sentLate(t)?perfCfg().latePen:0));
const gradeOf=m=>{if(m==null)return '–';const g=training().grades.slice().sort((a,b)=>b[1]-a[1]).find(x=>m>=x[1]);return g?g[0]:'–'};
const tasksFor=emp=>S.tasks.filter(t=>t.empId===emp).sort((a,b)=>b.assignedAt.localeCompare(a.assignedAt));
const myOpenCount=()=>S.role==='emp'?S.tasks.filter(t=>t.empId===S.empId&&(t.status==='open'||t.status==='returned')).length:0;
const toReview=()=>S.tasks.filter(t=>t.status==='submitted'&&canReview(t));
const taskBadge=()=>!S.tasksLoaded?0:isAdmin()?toReview().length:myOpenCount()+toReview().length;

const TK_PILL={open:['mute','Assigned'],returned:['bad','Returned for correction'],submitted:['warn','Waiting for review'],done:['good','Completed']};
const taskPill=t=>html`${overdue(t)?html`<span class="pill crit">Overdue</span> `:''}${t.status!=='done'&&t.status!=='open'&&sentLate(t)?html`<span class="pill bad">Late</span> `:''}<span class="pill ${TK_PILL[t.status][0]}">${TK_PILL[t.status][1]}</span>`;
function taskRow(t,who){
  const s=S.staff[t.empId]||{name:t.empId,id:t.empId};const mine=S.role==='emp'&&t.empId===S.empId;
  return html`<div class="trrow">${who?html`<div style="min-width:180px">${personCell(s)}</div>`:''}
   <div class="trt"><b>${t.title}</b><div class="small muted">Given ${when(t.assignedAt)} by ${t.byName} · Deliver by ${when(t.due)}</div>
   ${t.status==='returned'?html`<div class="small" style="color:var(--crit)">Correction: ${((t.history||[]).filter(h=>h.a==='return').pop()||{}).note||''}</div>`:''}</div>
   ${t.status==='done'?html`<span class="pill acc">${t.mark}% · ${gradeOf(t.mark)}</span>`:''}<div>${taskPill(t)}</div>
   <div class="tra">${mine&&(t.status==='open'||t.status==='returned')?html`<button class="btn sm pri" data-act="tkOpen" data-arg="${t.id}">Submit work</button>`:!mine&&canReview(t)&&t.status==='submitted'?html`<button class="btn sm pri" data-act="tkOpen" data-arg="${t.id}">Review</button>`:html`<button class="btn sm" data-act="tkOpen" data-arg="${t.id}">View</button>`}</div></div>`;
}
const taskList=(list,who,empty)=>list.length?list.map(t=>taskRow(t,who)):html`<div class="empty">${empty}</div>`;

/* ---- assigning ---- */
function newDraft(){const n=new Date();return {title:'',detail:'',date:todayISO(),time:hm(n),amount:'1',unit:'days',sel:{}}}
const draftStart=d=>new Date(`${d.date}T${d.time}`);
const draftDue=d=>{const s=draftStart(d),n=+d.amount;if(isNaN(s)||!(n>0))return null;return new Date(s.getTime()+n*({minutes:6e4,hours:36e5,days:864e5}[d.unit]))};
function assignForm(){
  const d=S.tk.draft||(S.tk.draft=newDraft()),list=assignable(),n=list.filter(s=>d.sel[s.id]).length,due=draftDue(d);
  const inp=(k,l,type,extra='')=>html`<div class="f"><label for="tk-${k}">${l}</label><input id="tk-${k}" class="tkf" data-k="${k}" type="${type}" value="${d[k]}" ${raw(extra)}></div>`;
  return html`<div class="card"><h3>Give a task</h3><div class="form">
    <div class="f full"><label for="tk-title">Task</label><input id="tk-title" class="tkf" data-k="title" value="${d.title}"></div>
    <div class="f full"><label for="tk-detail">Instructions</label><textarea id="tk-detail" class="tkf" data-k="detail">${d.detail}</textarea></div>
    ${inp('date','Start date','date')}${inp('time','Start time','time')}${inp('amount','Deliver within','number','min="1"')}
    <div class="f"><label for="tk-unit">Unit</label><select id="tk-unit" class="tkf" data-k="unit">${[['minutes','Minutes'],['hours','Hours'],['days','Days']].map(([v,l])=>html`<option value="${v}" ${d.unit===v?'selected':''}>${l}</option>`)}</select></div></div>
   <p class="small" style="margin:8px 0">Deadline: <b id="tk-due">${due?when(due):'–'}</b></p>
   <div class="row" style="margin-bottom:6px"><span class="lab">Give to (<span id="tk-n">${n}</span> selected)</span><button class="btn sm" data-act="tkAll">Select all</button><button class="btn sm" data-act="tkNone">Clear</button></div>
   <div class="picks">${list.map(s=>html`<label class="row small pick"><input type="checkbox" class="tks" value="${s.id}" ${d.sel[s.id]?'checked':''} style="width:auto;min-height:0"> <span>${s.name} <span class="muted">${s.designation||''} · ${s.section||''}</span></span></label>`)}</div>
   <div style="margin-top:12px"><button class="btn pri" data-act="tkAssign" ${S.busy?'disabled':''}>Send task</button></div></div>`;
}
function accessCard(){
  const a=perfCfg().assigners;
  return html`<div class="card"><h3>Who else can give tasks</h3><p class="small muted" style="margin:0 0 10px">Tick an employee to let them give tasks from their own login. Untick and save to remove the access.</p>
   <div class="tw"><table><thead><tr><th>Employee</th><th>Designation</th><th>Can give tasks</th><th>Can also review and mark their own tasks</th></tr></thead><tbody>
   ${activeStaff().map(s=>html`<tr><td>${personCell(s)}</td><td>${s.designation||''}</td><td><input type="checkbox" class="acg" value="${s.id}" ${a[s.id]?'checked':''} style="width:auto;min-height:0" aria-label="Can give tasks"></td><td><input type="checkbox" class="acr" value="${s.id}" ${a[s.id]&&a[s.id].review?'checked':''} style="width:auto;min-height:0" aria-label="Can review"></td></tr>`)}</tbody></table></div>
   <div style="margin-top:10px"><button class="btn pri" data-act="tkSaveAccess">Save access</button></div></div>`;
}
function ruleCard(){
  const c=perfCfg();const f=(k,l,v,step=1)=>html`<div class="f"><label for="pf-${k}">${l}</label><input id="pf-${k}" class="pfi" data-k="${k}" type="number" min="0" step="${step}" value="${v}"></div>`;
  return html`<div class="card"><h3>Marking rules</h3><div class="form">
   ${f('perReturn','Marks taken off per correction (%)',c.perReturn)}${f('latePen','Marks taken off for late delivery (%)',c.latePen)}
   ${f('late','Each late day counts as (days lost)',c.late,0.25)}${f('absent','Each absent day counts as (days lost)',c.absent,0.25)}${f('leave','Each leave day counts as (days lost)',c.leave,0.25)}
   ${f('w_att','Attendance marks',c.w.att)}${f('w_task','Task marks',c.w.task)}${f('w_sales','Sales marks',c.w.sales)}${f('w_req','Requirement marks',c.w.req)}</div>
   <div style="margin-top:10px"><button class="btn pri" data-act="tkSaveRules">Save rules</button></div></div>`;
}
function viewTasks(){
  if(!S.tasksLoaded)return html`<div class="card"><div class="empty">Loading…</div></div>`;
  const admin=isAdmin(),perm=myPerm();
  const tabs=admin?[['review',`To review (${toReview().length})`],['all','All tasks'],['new','Give a task'],['access','Access'],['rules','Marking rules']]
    :[['mine',`My tasks (${myOpenCount()})`],...(perm?[['new','Give a task'],['sent','Tasks I gave']]:[])];
  const tab=tabs.some(t=>t[0]===S.tk.tab)?S.tk.tab:tabs[0][0];
  let body;
  if(tab==='new')body=assignForm();
  else if(tab==='access')body=accessCard();
  else if(tab==='rules')body=ruleCard();
  else if(tab==='review')body=html`<div class="card"><h3>Submitted work waiting for review</h3>${taskList(toReview().sort((a,b)=>lastSubmit(a).at.localeCompare(lastSubmit(b).at)),true,'Nothing is waiting.')}</div>`;
  else if(tab==='mine'){const all=tasksFor(S.empId),todo=all.filter(t=>t.status!=='done'),done=all.filter(t=>t.status==='done');
    body=html`<div class="card"><h3>To do</h3>${taskList(todo,false,'No task is waiting for you.')}</div><div class="card"><h3>Completed</h3>${taskList(done.slice(0,50),false,'Nothing completed yet.')}</div>`}
  else{const F=S.tk.f,list=filteredTasks(),p=taskPeriod();
    body=html`<div class="card"><div class="pbar">${TK_PERIODS.map(([x,l])=>html`<button class="chip ${F.k===x?'on':''}" data-act="tkPeriod" data-arg="${x}">${l}</button>`)}
     ${F.k==='custom'?html`<span class="row"><input type="date" id="tk-from" value="${p.a}" style="width:150px"><span class="muted">to</span><input type="date" id="tk-to" value="${p.b}" style="width:150px"></span>`:''}
     <span class="sp"></span><span class="muted small">${p.label} · by the date the task was given</span></div></div>
    <div class="card"><div class="row" style="justify-content:flex-end;margin-bottom:10px"><button class="btn pri" data-act="tkXlsx" ${S.busy||!list.length?'disabled':''}>Download Excel</button><button class="btn pri" data-act="tkPdf" ${S.busy||!list.length?'disabled':''}>Download PDF</button></div><div class="hd"><h3>${admin?'All tasks':'Tasks I gave'} (${list.length})</h3><div class="row"><select id="tk-femp" style="width:200px"><option value="">All employees</option>${activeStaff().map(s=>html`<option value="${s.id}" ${F.emp===s.id?'selected':''}>${s.name}</option>`)}</select>
     <select id="tk-fst" style="width:180px">${[['','Any status'],['open','Assigned'],['overdue','Overdue'],['submitted','Waiting for review'],['returned','Returned for correction'],['done','Completed']].map(([v,l])=>html`<option value="${v}" ${F.st===v?'selected':''}>${l}</option>`)}</select></div></div>
     ${taskList(list.slice(0,100),true,'No task found.')}${list.length>100?html`<p class="small muted">Showing the latest 100. Use the filters to find older tasks.</p>`:''}</div>`}
  return html`<div class="sub">${tabs.map(([k,l])=>html`<button class="${tab===k?'on':''}" data-act="tkTab" data-arg="${k}">${l}</button>`)}</div>${body}`;
}
function tkModal(){
  const M=S.modal,t=S.tasks.find(x=>x.id===M.id);if(!t)return '';
  const s=S.staff[t.empId]||{name:t.empId,id:t.empId},mine=S.role==='emp'&&t.empId===S.empId,doer=mine&&(t.status==='open'||t.status==='returned'),rev=!mine&&canReview(t);
  const word={submit:'Submitted',return:'Returned for correction',done:'Completed'};
  return html`<div class="ov ovc"><div class="modal" id="modal" style="width:min(640px,calc(100% - 24px))"><h3>${t.title}</h3>
   <div class="small muted">${s.name} · Given ${when(t.assignedAt)} by ${t.byName} · Deliver by ${when(t.due)}</div><div>${taskPill(t)} ${t.status==='done'?html`<span class="pill acc">${t.mark}% · ${gradeOf(t.mark)}</span>`:''}</div>
   ${t.detail?html`<div class="note" style="white-space:pre-wrap">${t.detail}</div>`:''}
   ${(t.history||[]).length?html`<div class="card"><span class="lab">History</span>${t.history.map(h=>html`<div style="border-top:1px solid var(--line);padding:8px 0"><div class="small muted">${word[h.a]} · ${h.by} · ${when(h.at)}</div><div style="white-space:pre-wrap">${h.note||''}</div></div>`)}</div>`:''}
   ${doer?html`<div class="f"><label for="tk-note">What did you do?</label><textarea id="tk-note" class="tkm" data-k="note">${M.note}</textarea></div><div class="row"><button class="btn pri" data-act="tkSubmit">Submit for approval</button><button class="btn" data-act="closeModal">Cancel</button></div>`
   :rev?html`${t.status!=='done'&&t.status!=='submitted'?html`<div class="note warn">The work has not been submitted. You can still close it with a mark.</div>`:''}
     <div class="f"><label for="tk-mark">Mark (%)</label><input id="tk-mark" class="tkm" data-k="mark" type="number" min="0" max="100" value="${M.mark}"><span class="small muted">Suggested ${suggestedMark(t)}% after ${t.returns||0} correction(s). You can change it.</span></div>
     <div class="f"><label for="tk-note">Comment or correction needed</label><textarea id="tk-note" class="tkm" data-k="note">${M.note}</textarea></div>
     <div class="row"><button class="btn pri" data-act="tkDone">${t.status==='done'?'Update mark':'Approve with this mark'}</button>${t.status==='submitted'?html`<button class="btn" data-act="tkReturn">Return for correction</button>`:''}<button class="btn" data-act="closeModal">Close</button><span class="sp"></span><button class="btn danger" data-act="tkDelete">Delete task</button></div>`
   :html`<div class="row"><button class="btn" data-act="closeModal">Close</button></div>`}</div></div>`;
}
function tkEmpNotice(){
  if(!S.tasksLoaded)return '';const n=myOpenCount(),r=toReview().length;
  return html`${n?html`<div class="note warn"><b>You have ${n} task(s) to complete.</b> <button class="btn sm pri" data-act="empnav" data-arg="tasks">Open My Tasks</button></div>`:''}${r?html`<div class="note"><b>${r} submitted task(s) are waiting for your review.</b> <button class="btn sm" data-act="empnav" data-arg="tasks">Open My Tasks</button></div>`:''}`;
}
/* always work on the latest saved copy so two people do not overwrite each other */
async function editTask(id,fn,msg){
  return guard(async()=>{const ref=S.db.doc('tasks/'+id);const cur=await (ref.fresh?ref.fresh():ref.get());if(!cur.exists)throw new Error('This task no longer exists.');
    const d=cur.data();if(fn(d)===false)throw new Error('This task was already updated. Please look again.');await ref.set(d);const x=Object.assign({id},d);S.tasks=S.tasks.map(t=>t.id===id?x:t);return true},msg);
}

/* ---- task list period and management report ---- */
const TK_PERIODS=[['all','All time'],['today','Today'],['week','Week'],['month','Month'],['lastmonth','Last month'],['year','Year (FY)'],['custom','Custom']];
function taskPeriod(){
  const F=S.tk.f,t=todayISO(),k=F.k;let a,b;
  if(k==='all')return {a:'0000-00-00',b:'9999-99-99',label:'All time'};
  if(k==='today')a=b=t;else if(k==='week'){a=weekStart(t);b=addDays(a,6)}else if(k==='lastmonth'){const m=prevMonth(mk(t));a=m+'-01';b=monthEnd(m)}
  else if(k==='year'){a=fyStart(t);b=`${+a.slice(0,4)+1}-06-30`}else if(k==='custom'){a=F.from||mk(t)+'-01';b=F.to||t}else{a=mk(t)+'-01';b=monthEnd(mk(t))}
  return {a,b,label:a===b?dLabelY(a):`${dLabelY(a)} – ${dLabelY(b)}`};
}
function filteredTasks(){
  const F=S.tk.f,p=taskPeriod();
  return S.tasks.filter(t=>{const d=localDate(t.assignedAt);return (isAdmin()||t.by===S.empId)&&d>=p.a&&d<=p.b&&(!F.emp||t.empId===F.emp)&&(!F.st||(F.st==='overdue'?overdue(t):t.status===F.st))}).sort((a,b)=>b.assignedAt.localeCompare(a.assignedAt));
}
function taskReportData(){
  const list=filteredTasks(),who=id=>S.staff[id]||{name:id,id};
  const by={};list.forEach(t=>(by[t.empId]||(by[t.empId]=[])).push(t));
  const summary=Object.keys(by).map(id=>{const s=who(id),l=by[id],done=l.filter(t=>t.status==='done'),avg=done.length?done.reduce((a,t)=>a+t.mark,0)/done.length:null;
    return [s.name,id,s.designation||'',l.length,done.length,l.filter(t=>t.status==='submitted').length,l.filter(t=>t.status!=='done'&&t.status!=='submitted').length,l.filter(overdue).length,avg==null?'-':+avg.toFixed(1),gradeOf(avg==null?null:Math.round(avg))]}).sort((a,b)=>a[0].localeCompare(b[0]));
  const detail=list.map(t=>{const s=who(t.empId),last=(t.history||[]).filter(h=>h.a!=='submit').pop(),sub=lastSubmit(t);
    return [s.name,t.empId,t.title,t.detail||'',t.byName,when(t.assignedAt),when(t.due),sub?when(sub.at):'-',sentLate(t)?'Yes':'-',t.returns||0,overdue(t)?'Overdue':TK_PILL[t.status][1],t.status==='done'?t.mark:'-',t.status==='done'?gradeOf(t.mark):'-',sub&&sub.note||'',last&&last.note||'']});
  return {summary,detail,totals:{all:list.length,done:list.filter(t=>t.status==='done').length,waiting:list.filter(t=>t.status==='submitted').length,overdue:list.filter(overdue).length}};
}
const TK_SUM=['Employee','ID','Designation','Given','Completed','Waiting review','Pending','Overdue','Average mark %','Grade'];
const TK_DET=['Employee','ID','Task','Instructions','Given by','Given on','Deadline','Submitted','Late','Corrections','Status','Mark %','Grade','Employee note','Reviewer comment'];
async function buildTaskXlsx(){
  await loadLib(LIB.excel);const {summary,detail}=taskReportData(),p=taskPeriod(),wb=new ExcelJS.Workbook();wb.creator=cfg().outlet;
  const sheet=(name,head,rows,widths)=>{const ws=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:3}],pageSetup:{orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0}});ws.columns=widths.map(width=>({width}));
    ws.getCell(1,1).value=`${name} · ${cfg().outlet}`;ws.getCell(1,1).font={bold:true,size:14,color:{argb:'FF0C3B5E'}};ws.getCell(2,1).value=`Period: ${p.label}`;
    ws.getRow(3).values=head;ws.getRow(3).eachCell(headFill);ws.getRow(3).height=28;rows.forEach((r,i)=>{ws.getRow(i+4).values=r;ws.getRow(i+4).alignment={vertical:'top',wrapText:true}});
    ws.autoFilter={from:{row:3,column:1},to:{row:3+rows.length,column:head.length}}};
  sheet('Task summary',TK_SUM,summary,[26,10,13,8,11,11,9,9,12,7]);
  sheet('Task details',TK_DET,detail,[22,9,30,32,16,18,18,18,6,11,20,8,7,30,30]);
  return wb.xlsx.writeBuffer();
}
async function buildTaskPdf(){
  await loadLib(LIB.pdf);await loadLib(LIB.pdft);const {jsPDF}=window.jspdf,{summary,detail,totals}=taskReportData(),p=taskPeriod(),doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(12,59,94);doc.text(`Task Report · ${cfg().outlet}`,10,13);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(90);doc.text(`Period (date given): ${p.label}   |   Tasks: ${totals.all}   Completed: ${totals.done}   Waiting review: ${totals.waiting}   Overdue: ${totals.overdue}`,10,19);
  const base={theme:'grid',styles:{fontSize:7.5,cellPadding:1.4},headStyles:{fillColor:[12,59,94]},margin:{left:10,right:10}};
  pdfTable(doc,Object.assign({},base,{startY:23,head:[TK_SUM],body:summary}));
  /* details: instructions and notes are left to the Excel file so the page stays readable */
  const pick=[0,2,4,5,6,7,9,10,11,12,14],widths=[30,52,18,22,22,22,14,22,13,11,51];
  pdfTable(doc,Object.assign({},base,{startY:doc.lastAutoTable.finalY+7,head:[pick.map(i=>i===9?'Corr.':TK_DET[i])],body:detail.map(r=>pick.map(i=>r[i])),columnStyles:Object.fromEntries(widths.map((w,i)=>[i,{cellWidth:w}]))}));
  return doc.output('arraybuffer');
}

/* ---- attendance ---- */
const ATT=[['present','Present'],['late','Late'],['absent','Absent'],['leave','Leave']];
const attOf=(emp,d)=>(((S.attendance[emp]||{}).days||{})[d]||'present');
async function setAttendance(changes){ /* {emp:{date:status}} */
  for(const emp in changes){const ref=S.db.doc('attendance/'+emp);const cur=await (ref.fresh?ref.fresh():ref.get());const d=cur.exists?cur.data():{days:{}};d.days=d.days||{};
    for(const day in changes[emp]){const v=changes[emp][day];if(v==='present')delete d.days[day];else d.days[day]=v}
    await ref.set(d);S.attendance[emp]=d}
}
function attendanceStats(st,a,b){
  const today=todayISO();let from=st.joining&&st.joining>a?st.joining:a,to=b<today?b:today;if(st.resign&&st.resign<to)to=st.resign;
  const o={work:0,late:0,absent:0,leave:0};if(from>to)return Object.assign(o,{ratio:null});
  for(const d of rangeDays(from,to)){const s=attOf(st.id,d);if(st.dayOff===WD[dowOf(d)]&&s==='present')continue;o.work++;if(s!=='present')o[s]++}
  const c=perfCfg();o.ratio=o.work?Math.max(0,(o.work-o.late*c.late-o.absent*c.absent-o.leave*c.leave)/o.work):null;return o;
}
/* tasks count in the period their deadline falls in; a missed deadline with nothing submitted counts as 0 */
function taskStats(emp,a,b){
  const list=S.tasks.filter(t=>t.empId===emp&&localDate(t.due)>=a&&localDate(t.due)<=b);
  const marks=[];let done=0,missed=0;list.forEach(t=>{if(t.status==='done'){done++;marks.push(t.mark)}else if(overdue(t)){missed++;marks.push(0)}});
  return {given:list.length,done,missed,avg:marks.length?marks.reduce((x,y)=>x+y,0)/marks.length:null,list};
}
/* customer requirements taken against the monthly target, shared out over the days of the period that have passed */
function reqStats(st,a,b){
  const o={n:0,need:0,ratio:null};if(!S.reqsLoaded)return o;
  const c=bkCfg(),t=todayISO(),inP=r=>r.date>=a&&r.date<=b;
  if(!S.reqs.some(inP))return o; /* not in use in this period */
  o.n=S.reqs.filter(r=>r.empId===st.id&&inP(r)&&(c.basis==='collected'?r.status==='collected':r.status!=='cancelled')).length;
  let from=st.joining&&st.joining>a?st.joining:a,to=b<t?b:t;if(st.resign&&st.resign<to)to=st.resign;if(from>to)return o;
  o.need=Math.max(1,Math.round(c.target*rangeDays(from,to).length/30.4));o.ratio=Math.min(1,o.n/o.need);return o;
}
/* a part with nothing to measure (no task, no target) is left out and the rest is scaled to 100 */
function scoreOf(st,a,b){
  const c=perfCfg(),att=attendanceStats(st,a,b),tk=taskStats(st.id,a,b),sm=empMetrics(st.id,a,b);
  const part=(r,w)=>r==null?null:r*w,rq=reqStats(st,a,b),full=c.w.att+c.w.task+c.w.sales+c.w.req;
  /* requirement marks are part of selling: only staff who are marked on sales are marked on them */
  if(sm.pct==null)rq.ratio=null;
  const o={st,att,tk,sm,rq,r:part(rq.ratio,c.w.req),a:part(att.ratio,c.w.att),t:part(tk.avg==null?null:tk.avg/100,c.w.task),s:part(sm.pct==null?null:Math.min(100,sm.pct)/100,c.w.sales)};
  const got=[[o.a,c.w.att],[o.t,c.w.task],[o.s,c.w.sales],[o.r,c.w.req]].filter(x=>x[0]!=null),max=got.reduce((x,y)=>x+y[1],0);
  o.max=max;o.total=max?got.reduce((x,y)=>x+y[0],0)/max*full:null;
  o.pct=o.total==null?null:o.total/full*100;return o;
}
function scorePeriod(){
  const p=S.sp,t=todayISO(),k=p.k;let a,b;
  if(k==='week'){a=weekStart(t);b=addDays(a,6)}else if(k==='lastmonth'){const m=prevMonth(mk(t));a=m+'-01';b=monthEnd(m)}
  else if(k==='year'){a=fyStart(t);b=`${+a.slice(0,4)+1}-06-30`}else if(k==='custom'){a=p.from||mk(t)+'-01';b=p.to||t}else{a=mk(t)+'-01';b=monthEnd(mk(t))}
  return {a,b,days:rangeDays(a,b).length,label:`${dLabelY(a)} – ${dLabelY(b)}`};
}
function scoreBar(){
  const k=S.sp.k,p=scorePeriod();
  return html`<div class="card"><div class="pbar">${[['week','Week'],['month','Month'],['lastmonth','Last month'],['year','Year (FY)'],['custom','Custom']].map(([x,l])=>html`<button class="chip ${k===x?'on':''}" data-act="scPeriod" data-arg="${x}">${l}</button>`)}
   ${k==='custom'?html`<span class="row"><input type="date" id="sc-from" value="${p.a}" style="width:150px"><span class="muted">to</span><input type="date" id="sc-to" value="${p.b}" style="width:150px"></span>`:''}
   <span class="sp"></span><span class="muted small">${p.label} · ${p.days} days · sales data up to ${dLabelY(S.asOf)}</span></div></div>`;
}
const num1=v=>v==null?'–':v.toFixed(1);
/* people who have left, for the days of the period they were still here */
const goneScores=()=>{const p=scorePeriod();return staffList().filter(s=>!isActiveNow(s)&&s.resign&&s.resign>=p.a&&(!s.joining||s.joining<=p.b)).map(s=>scoreOf(s,p.a,p.b)).sort((x,y)=>(y.total??-1)-(x.total??-1))};
function goneCard(){const g=goneScores();return g.length?html`<div class="card">${foldBtn('score',g.length)}${foldOpen('score')?html`<div style="margin-top:10px">${scoreTable(g,false)}</div>`:''}</div>`:''}
const ranking=()=>{const p=scorePeriod();return activeStaff().map(s=>scoreOf(s,p.a,p.b)).sort((x,y)=>(y.total??-1)-(x.total??-1))};
function scoreTable(rows,rank){
  const w=perfCfg().w;
  return html`<div class="tw rep"><table><thead><tr>${rank?html`<th>Rank</th>`:''}<th>Employee</th><th class="r">Working days</th><th class="r">Late</th><th class="r">Absent</th><th class="r">Leave</th><th class="r">Attendance /${w.att}</th><th class="r">Tasks</th><th class="r">Done</th><th class="r">Missed</th><th class="r">Task /${w.task}</th><th class="r">Sales Ach %</th><th class="r">Sales /${w.sales}</th><th class="r">Requirements</th><th class="r">Req. /${w.req}</th><th class="r">Total /${w.att+w.task+w.sales+w.req}</th><th>Grade</th></tr></thead><tbody>
  ${rows.map((x,i)=>html`<tr>${rank?html`<td class="num"><b>${x.total==null?'–':i+1}</b></td>`:''}<td>${personCell(x.st)}</td><td class="r num">${x.att.work}</td><td class="r num">${x.att.late}</td><td class="r num">${x.att.absent}</td><td class="r num">${x.att.leave}</td><td class="r num">${num1(x.a)}</td><td class="r num">${x.tk.given}</td><td class="r num">${x.tk.done}</td><td class="r num">${x.tk.missed}</td><td class="r num">${num1(x.t)}</td><td class="r num">${pct(x.sm.pct)}</td><td class="r num">${num1(x.s)}</td><td class="r num">${x.rq.n}</td><td class="r num">${num1(x.r)}</td><td class="r num"><b>${num1(x.total)}</b></td><td>${gradeOf(x.pct)}</td></tr>`)}</tbody></table></div>`;
}
const scoreNote=()=>html`<p class="small muted" style="margin:8px 0 0">A part with nothing to measure (no marked task, no sales target or no requirement in use) shows "–" and the other parts are scaled to 100. Days with no attendance entry count as present.</p>`;
const dlBtns=()=>html`<div class="row"><button class="btn pri" data-act="scXlsx" ${S.busy?'disabled':''}>Download Excel</button><button class="btn pri" data-act="scPdf" ${S.busy?'disabled':''}>Download PDF</button></div>`;
function viewScoreAdmin(){
  if(!S.tasksLoaded||!S.attLoaded)return html`<div class="card"><div class="empty">Loading…</div></div>`;
  const tab=S.scTab||'rank';let body;
  if(tab==='rank'){const rows=ranking(),best=rows[0];
    body=html`${scoreBar()}${best&&best.total!=null?html`<div class="note" style="border-left-color:var(--good);background:var(--good-soft)"><b>Best employee for this period: ${best.st.name}</b> · ${num1(best.total)} marks · Grade ${gradeOf(best.pct)}</div>`:''}
    <div class="card"><div class="hd"><h3>Performance ranking</h3>${dlBtns()}</div>${scoreTable(rows,true)}${scoreNote()}</div>${goneCard()}`}
  else{const d=S.attDate||todayISO(),list=activeStaff().filter(s=>!s.joining||s.joining<=d),R=S.attRange;
    const opts=v=>ATT.map(([k,l])=>html`<option value="${k}" ${v===k?'selected':''}>${l}</option>`);
    body=html`<div class="card"><div class="hd"><h3>Attendance for one day</h3><input type="date" id="at-date" value="${d}" max="${todayISO()}" style="width:170px"></div>
     <div class="tw"><table><thead><tr><th>Employee</th><th>Day off</th><th style="min-width:140px">Attendance</th></tr></thead><tbody>${list.map(s=>html`<tr><td>${personCell(s)}</td><td class="small">${s.dayOff===WD[dowOf(d)]?html`<span class="pill mute">Day off</span>`:''}</td><td><select class="ats" data-emp="${s.id}" data-was="${attOf(s.id,d)}">${opts(S.attDraft[s.id]||attOf(s.id,d))}</select></td></tr>`)}</tbody></table></div>
     <div style="margin-top:10px"><button class="btn pri" data-act="atSaveDay">Save attendance</button></div></div>
    <div class="card"><h3>Several days for one employee</h3><div class="form"><div class="f"><label for="ar-emp">Employee</label><select id="ar-emp" class="arf" data-k="emp"><option value="">Choose</option>${activeStaff().map(s=>html`<option value="${s.id}" ${R.emp===s.id?'selected':''}>${s.name}</option>`)}</select></div>
     <div class="f"><label for="ar-from">From</label><input id="ar-from" class="arf" data-k="from" type="date" value="${R.from}"></div><div class="f"><label for="ar-to">To</label><input id="ar-to" class="arf" data-k="to" type="date" value="${R.to}"></div>
     <div class="f"><label for="ar-s">Attendance</label><select id="ar-s" class="arf" data-k="s">${opts(R.s)}</select></div></div><div style="margin-top:10px"><button class="btn pri" data-act="atSaveRange">Apply</button> <span class="small muted">The weekly day off is skipped. Choose Present to clear entries.</span></div></div>`}
  return html`<div class="sub">${[['rank','Ranking'],['att','Attendance entry']].map(([k,l])=>html`<button class="${tab===k?'on':''}" data-act="scTab" data-arg="${k}">${l}</button>`)}</div>${body}`;
}
function viewScoreEmp(){
  const st=S.staff[S.empId];if(!st)return '';if(!S.tasksLoaded||!S.attLoaded)return html`<div class="card"><div class="empty">Loading…</div></div>`;
  const p=scorePeriod(),x=scoreOf(st,p.a,p.b),w=perfCfg().w;
  const kpi=(l,v,m,s)=>html`<div class="kpi"><div class="l">${l}</div><div class="v">${num1(v)} <span class="muted small">/ ${m}</span></div><div class="s">${s}</div></div>`;
  const dates=Object.entries((S.attendance[st.id]||{}).days||{}).filter(([d])=>d>=p.a&&d<=p.b).sort();
  return html`${scoreBar()}<div class="kpis"><div class="kpi"><div class="l">Total score</div><div class="v">${num1(x.total)} <span class="muted small">/ ${w.att+w.task+w.sales+w.req}</span></div><div class="s">Grade ${gradeOf(x.pct)}</div></div>
    ${kpi('Attendance',x.a,w.att,`${x.att.work} working days · ${x.att.late} late · ${x.att.absent} absent · ${x.att.leave} leave`)}${kpi('Tasks',x.t,w.task,`${x.tk.given} given · ${x.tk.done} done · average ${x.tk.avg==null?'–':Math.round(x.tk.avg)+'%'}`)}${kpi('Sales',x.s,w.sales,`${pct(x.sm.pct,1)} of target`)}${kpi('Requirements',x.r,w.req,`${x.rq.n} taken · target ${x.rq.need||bkCfg().target}`)}</div>
   <div class="card"><div class="hd"><h3>My performance report</h3>${dlBtns()}</div>${scoreTable([x],false)}${scoreNote()}</div>
   <div class="card"><h3>Tasks in this period</h3>${taskList(x.tk.list,false,'No task in this period.')}</div>
   <div class="card"><h3>Late, absent and leave days</h3>${dates.length?html`<div class="row">${dates.map(([d,s])=>html`<span class="pill ${s==='absent'?'crit':'warn'}">${dLabelY(d)} · ${ATT.find(a=>a[0]===s)[1]}</span>`)}</div>`:html`<div class="empty">None recorded.</div>`}</div>`;
}

/* ---- score reports ---- */
function scoreData(){
  const rows=isAdmin()?ranking():[(p=>scoreOf(S.staff[S.empId],p.a,p.b))(scorePeriod())],w=perfCfg().w,r1=v=>v==null?'-':+v.toFixed(1);
  const head=['Rank','Employee','ID','Designation','Working days','Late','Absent','Leave',`Attendance /${w.att}`,'Tasks','Done','Missed',`Task /${w.task}`,'Sales Ach %',`Sales /${w.sales}`,'Requirements',`Req. /${w.req}`,`Total /${w.att+w.task+w.sales+w.req}`,'Grade'];
  const body=rows.map((x,i)=>[isAdmin()?i+1:'-',x.st.name,x.st.id,x.st.designation||'',x.att.work,x.att.late,x.att.absent,x.att.leave,r1(x.a),x.tk.given,x.tk.done,x.tk.missed,r1(x.t),x.sm.pct==null?'-':r1(x.sm.pct),r1(x.s),x.rq.n,r1(x.r),r1(x.total),gradeOf(x.pct)]);
  return {rows,head,body};
}
async function buildScoreXlsx(){
  await loadLib(LIB.excel);const {rows,head,body}=scoreData(),p=scorePeriod(),wb=new ExcelJS.Workbook();wb.creator=cfg().outlet;
  const sheet=(name,h,data,widths)=>{const ws=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:3}]});ws.columns=widths.map(width=>({width}));
    ws.getCell(1,1).value=`${name} · ${cfg().outlet}`;ws.getCell(1,1).font={bold:true,size:14,color:{argb:'FF0C3B5E'}};ws.getCell(2,1).value=`Period: ${p.label} (${p.days} days)`;
    ws.getRow(3).values=h;ws.getRow(3).eachCell(headFill);ws.getRow(3).height=28;data.forEach((r,i)=>{ws.getRow(i+4).values=r;ws.getRow(i+4).alignment={vertical:'top',wrapText:true}})};
  sheet('Performance score',head,body,[6,26,10,13,9,7,8,7,12,7,7,8,10,11,10,13,9,11,7]);
  sheet('Task record',['Employee','ID','Task','Given by','Given on','Deadline','Submitted','Corrections','Status','Mark %','Grade'],
    rows.flatMap(x=>x.tk.list.map(t=>[x.st.name,x.st.id,t.title,t.byName,when(t.assignedAt),when(t.due),lastSubmit(t)?when(lastSubmit(t).at):'-',t.returns||0,overdue(t)?'Overdue':TK_PILL[t.status][1],t.status==='done'?t.mark:'-',t.status==='done'?gradeOf(t.mark):'-'])),[24,10,40,18,19,19,19,11,22,8,7]);
  const names={late:'Late',absent:'Absent',leave:'Leave'};
  sheet('Attendance record',['Employee','ID','Date','Attendance'],rows.flatMap(x=>Object.entries((S.attendance[x.st.id]||{}).days||{}).filter(([d])=>d>=p.a&&d<=p.b).sort().map(([d,s])=>[x.st.name,x.st.id,dLabelY(d),names[s]])),[26,10,14,12]);
  return wb.xlsx.writeBuffer();
}
async function buildScorePdf(){
  await loadLib(LIB.pdf);await loadLib(LIB.pdft);const {jsPDF}=window.jspdf,{head,body}=scoreData(),p=scorePeriod(),doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(12,59,94);doc.text(`Employee Performance Score · ${cfg().outlet}`,10,13);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(90);doc.text(`Period: ${p.label} (${p.days} days)`,10,19);
  doc.autoTable({head:[head],body,startY:23,theme:'grid',styles:{fontSize:7.5,cellPadding:1.5},headStyles:{fillColor:[12,59,94],halign:'center'},columnStyles:{1:{cellWidth:38}},margin:{left:10,right:10}});
  return doc.output('arraybuffer');
}

/* ---- actions ---- */
Object.assign(A,{
  tkTab(a){S.tk.tab=a;schedule()},
  tkPeriod(a){const p=taskPeriod();if(a==='custom'&&S.tk.f.k!=='all'){S.tk.f.from=p.a;S.tk.f.to=p.b}S.tk.f.k=a;schedule()},
  async tkXlsx(){S.busy='x';schedule();await guard(async()=>saveFile(`Task_report_${todayISO()}.xlsx`,await buildTaskXlsx()));S.busy=null;schedule()},
  async tkPdf(){S.busy='x';schedule();await guard(async()=>saveFile(`Task_report_${todayISO()}.pdf`,await buildTaskPdf()));S.busy=null;schedule()},
  tkAll(){const d=S.tk.draft;assignable().forEach(s=>d.sel[s.id]=true);schedule()},
  tkNone(){S.tk.draft.sel={};schedule()},
  async tkAssign(){
    if(!canAssign()||S.busy)return;const d=S.tk.draft,due=draftDue(d),to=assignable().filter(s=>d.sel[s.id]);
    if(!d.title.trim()){toast('Write the task first.',true);return}
    if(!due){toast('Enter the start date, time and delivery time.',true);return}
    if(!to.length){toast('Select at least one employee.',true);return}
    if(due<Date.now()&&!confirm('The deadline is already past. Send anyway?'))return;
    S.busy='x';schedule();
    await guard(async()=>{const batch=uid();for(const s of to){const id=batch+'-'+s.id;
      const t={empId:s.id,title:d.title.trim(),detail:d.detail.trim(),assignedAt:draftStart(d).toISOString(),due:due.toISOString(),by:isAdmin()?'admin':S.empId,byName:actorName(),status:'open',returns:0,history:[],batch};
      await S.db.doc('tasks/'+id).set(t);S.tasks=S.tasks.filter(x=>x.id!==id).concat(Object.assign({id},t));delete d.sel[s.id]}
      S.tk.draft=null;S.tk.tab=isAdmin()?'all':'sent'},`Task sent to ${to.length} employee(s).`);
    S.busy=null;schedule()},
  tkOpen(a){const t=S.tasks.find(x=>x.id===a);if(!t)return;S.modal={kind:'tkTask',id:a,note:'',mark:t.status==='done'?t.mark:suggestedMark(t)};schedule()},
  async tkSubmit(){const M=S.modal,note=M.note.trim();if(!note){toast('Write what you did.',true);return}
    if(await editTask(M.id,t=>{if(t.empId!==S.empId||(t.status!=='open'&&t.status!=='returned'))return false;t.status='submitted';t.history.push({a:'submit',at:new Date().toISOString(),by:actorName(),note})},'Submitted for approval.'))S.modal=null;schedule()},
  async tkReturn(){const M=S.modal,note=M.note.trim(),t0=S.tasks.find(x=>x.id===M.id);if(!t0||!canReview(t0))return;if(!note){toast('Write the correction needed.',true);return}
    if(await editTask(M.id,t=>{if(t.status!=='submitted')return false;t.status='returned';t.returns=(t.returns||0)+1;t.history.push({a:'return',at:new Date().toISOString(),by:actorName(),note})},'Returned for correction.'))S.modal=null;schedule()},
  async tkDone(){const M=S.modal,t0=S.tasks.find(x=>x.id===M.id);if(!t0||!canReview(t0))return;const mark=Number(M.mark);
    if(M.mark===''||!(mark>=0&&mark<=100)){toast('Enter a mark from 0 to 100.',true);return}
    if(await editTask(M.id,t=>{if(t.status!==t0.status)return false;t.status='done';t.mark=Math.round(mark);t.doneAt=new Date().toISOString();t.history.push({a:'done',at:t.doneAt,by:actorName(),note:`${t.mark}%${M.note.trim()?' · '+M.note.trim():''}`})},'Mark saved.'))S.modal=null;schedule()},
  async tkDelete(){const M=S.modal,t=S.tasks.find(x=>x.id===M.id);if(!t||!canReview(t)||!confirm('Delete this task permanently? It will also leave the performance record.'))return;
    await guard(async()=>{await S.db.doc('tasks/'+M.id).delete();S.tasks=S.tasks.filter(x=>x.id!==M.id);S.modal=null},'Deleted.');schedule()},
  async tkSaveAccess(){const assigners={};$$('.acg:checked').forEach(i=>assigners[i.value]={review:false});$$('.acr:checked').forEach(i=>assigners[i.value]={review:true});await savePerf({assigners},'Access saved.')},
  async tkSaveRules(){const v={},w={};$$('.pfi').forEach(i=>{const n=Math.max(0,+i.value||0),k=i.dataset.k;if(k.startsWith('w_'))w[k.slice(2)]=n;else v[k]=n});await savePerf(Object.assign(v,{w}),'Rules saved.')},
  scTab(a){S.scTab=a;schedule()},
  scPeriod(a){const p=scorePeriod();S.sp={k:a,from:p.a,to:p.b};schedule()},
  async atSaveDay(){const d=S.attDate||todayISO(),ch={};$$('.ats').forEach(i=>{if(i.value!==i.dataset.was)ch[i.dataset.emp]={[d]:i.value}});
    await guard(async()=>{await setAttendance(ch);S.attDraft={}},'Attendance saved.');schedule()},
  async atSaveRange(){const R=S.attRange,st=S.staff[R.emp];if(!st||!R.from||!R.to||R.from>R.to){toast('Choose the employee and a valid date range.',true);return}
    if(R.to>todayISO()&&R.s!=='leave'&&R.s!=='present'){toast('Only leave can be entered for future dates.',true);return}
    const days={};rangeDays(R.from,R.to).forEach(d=>{if(R.s==='present'||st.dayOff!==WD[dowOf(d)])days[d]=R.s});
    await guard(()=>setAttendance({[R.emp]:days}),'Attendance saved.');schedule()},
  async scXlsx(){S.busy='x';schedule();await guard(async()=>saveFile(`Performance_score_${scorePeriod().a}_to_${scorePeriod().b}.xlsx`,await buildScoreXlsx()));S.busy=null;schedule()},
  async scPdf(){S.busy='x';schedule();await guard(async()=>saveFile(`Performance_score_${scorePeriod().a}_to_${scorePeriod().b}.pdf`,await buildScorePdf()));S.busy=null;schedule()}
});
async function savePerf(patch,msg){
  const doc=Object.assign({},perfCfg(),patch);await guard(async()=>{await S.db.doc('perfcfg/main').set(doc);S.perfCfg=doc},msg);schedule();
}
/* typed values are kept in state so a background refresh does not wipe them */
function tkCapture(e){const t=e.target,c=t.classList;
  if(c.contains('tkf')&&S.tk.draft){S.tk.draft[t.dataset.k]=t.value;const due=draftDue(S.tk.draft),el=$('#tk-due');if(el)el.textContent=due?when(due):'–'}
  else if(c.contains('tks')&&S.tk.draft){S.tk.draft.sel[t.value]=t.checked;const el=$('#tk-n');if(el)el.textContent=assignable().filter(s=>S.tk.draft.sel[s.id]).length}
  else if(c.contains('tkm')&&S.modal)S.modal[t.dataset.k]=t.value;
  else if(c.contains('ats'))S.attDraft[t.dataset.emp]=t.value;
  else if(c.contains('arf'))S.attRange[t.dataset.k]=t.value}
document.addEventListener('input',tkCapture);document.addEventListener('change',tkCapture);
document.addEventListener('change',e=>{const t=e.target,id=t.id;
  if(id==='tk-femp'){S.tk.f.emp=t.value;schedule()}else if(id==='tk-fst'){S.tk.f.st=t.value;schedule()}
  else if((id==='tk-from'||id==='tk-to')&&t.value){S.tk.f[id==='tk-from'?'from':'to']=t.value;if(!(S.tk.f.from>S.tk.f.to)){t.blur();schedule()}}
  else if(id==='at-date'&&t.value){S.attDate=t.value;S.attDraft={};t.blur();schedule()}
  else if((id==='sc-from'||id==='sc-to')&&t.value){S.sp[id==='sc-from'?'from':'to']=t.value;if(S.sp.from<=S.sp.to){t.blur();schedule()}}});

function subscribeTasks(){
  let before=null;const fail=e=>{console.error(e);toast(dbErr(e),true)};
  S.db.doc('perfcfg/main').onSnapshot(s=>{S.perfCfg=s.exists?s.data():null;schedule()},fail);
  S.db.collection('attendance').onSnapshot(q=>{S.attendance={};q.docs.forEach(d=>S.attendance[d.id]=d.data());S.attLoaded=true;schedule()},fail);
  S.db.collection('tasks').onSnapshot(q=>{S.tasks=q.docs.map(d=>Object.assign({id:d.id},d.data()));S.tasksLoaded=true;
    const n={todo:S.role==='emp'?myOpenCount():0,rev:S.role?toReview().length:0,who:S.role+':'+S.empId};
    if(before&&before.who===n.who){if(n.todo>before.todo)toast('You have a new task.');else if(n.rev>before.rev)toast('A task was submitted for review.')}
    before=n;schedule()},fail);
}
