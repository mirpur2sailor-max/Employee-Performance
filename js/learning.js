/* ============ Learning Center: courses, exams, certificates, notices ============ */
/* data: learn/{courseId} edited or added course ({deleted:true} hides one), learn/_cfg settings,
         exam/{empId} {attempts:[]}, notice/{id}, ack/{empId} {items:{noticeId:time}} */
Object.assign(S,{learn:{},exams:{},notices:[],acks:{},lcLoaded:{},
  lc:{tab:'courses',cat:'',q:'',course:null,exam:null,result:null,edit:null,emp:''}});

const L=(en,bn)=>lang()==='bn'?bn:en;
const lcCfg=()=>Object.assign({pass:60,num:10},S.learn._cfg||{});
function lcCourses(){
  const base=window.LEARN_COURSES.map(c=>S.learn[c.id]||Object.assign({},c,{questions:textToQ(c.qs)||[]}));
  const added=Object.keys(S.learn).filter(k=>k!=='_cfg'&&!window.LEARN_COURSES.some(c=>c.id===k)).sort().map(k=>S.learn[k]);
  return base.concat(added).filter(c=>!c.deleted);
}
const lcCourse=id=>lcCourses().find(c=>c.id===id);
const catName=k=>{const c=window.LEARN_CATS.find(x=>x[0]===k);return c?L(c[2],c[1]):k};
const GRADES=[['A+',90],['A',80],['B',70],['C',60]];
const lcGrade=p=>p<lcCfg().pass?'F':(GRADES.find(g=>p>=g[1])||['D'])[0];
const attemptsOf=emp=>(S.exams[emp]||{}).attempts||[];
function bestOf(emp,cid){let b=null;attemptsOf(emp).forEach(a=>{if(a.course===cid&&(!b||a.pct>b.pct))b=a});return b}
const passed=a=>!!a&&a.pct>=lcCfg().pass;
function skillOf(emp){
  const cs=lcCourses().filter(c=>c.questions.length),best=cs.map(c=>bestOf(emp,c.id)),certs=best.filter(passed).length;
  const score=cs.length?Math.round(best.reduce((s,a)=>s+(a?a.pct:0),0)/cs.length):0;
  const tried=best.filter(Boolean);
  return {total:cs.length,certs,score,avg:tried.length?Math.round(tried.reduce((s,a)=>s+a.pct,0)/tried.length):0,
    level:certs===0?L('Beginner','শিক্ষানবিস'):score>=80?L('Expert','এক্সপার্ট'):score>=55?L('Skilled','দক্ষ'):L('Learning','শিখছেন')};
}
const noticeFor=(n,emp)=>!n.archived&&(!n.section||(S.staff[emp]||{}).section===n.section);
const unread=emp=>S.notices.filter(n=>noticeFor(n,emp)&&!((S.acks[emp]||{}).items||{})[n.id]).length;
function learnBadge(){return S.role==='emp'&&S.lcLoaded.notice&&S.lcLoaded.ack?unread(S.empId):0}
const lcWhen=iso=>iso?new Date(iso).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';

/* ---- lesson text ---- */
function lessonHtml(text){
  const out=[];let list=null,table=null;
  const flush=()=>{if(list){out.push(html`<ul>${list.map(x=>html`<li>${linked(x)}</li>`)}</ul>`);list=null}
    if(table){out.push(html`<div class="tw"><table class="lc-tbl">${table.map((r,i)=>html`<tr>${r.map(c=>i?html`<td>${c}</td>`:html`<th>${c}</th>`)}</tr>`)}</table></div>`);table=null}};
  String(text||'').split('\n').forEach(line=>{const s=line.trim();
    if(s.startsWith('|')){if(list)flush();(table||(table=[])).push(s.replace(/^\||\|$/g,'').split('|').map(x=>x.trim()))}
    else if(s.startsWith('- ')){if(table)flush();(list||(list=[])).push(s.slice(2))}
    else{flush();if(!s)return;
      if(s.startsWith('## '))out.push(html`<h4>${s.slice(3)}</h4>`);
      else if(s.startsWith('!! '))out.push(html`<div class="note warn">${linked(s.slice(3))}</div>`);
      else out.push(html`<p>${linked(s)}</p>`)}});
  flush();return out;
}
const linked=s=>s.split(/(https?:\/\/[^\s]+)/).map((p,i)=>i%2?html`<a href="${p}" target="_blank" rel="noopener">${p}</a>`:p);
const lessonsToText=ls=>ls.map(l=>'=== '+l.t+'\n'+l.b).join('\n\n');
function textToLessons(t){return String(t).split(/^===/m).map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('\n');return i<0?{t:x,b:''}:{t:x.slice(0,i).trim(),b:x.slice(i+1).trim()}})}

/* ---- screens ---- */
function viewLearn(){
  if(!S.lcLoaded.learn||!S.lcLoaded.exam)return html`<div class="card"><div class="empty">${L('Loading…','লোড হচ্ছে…')}</div></div>`;
  const C=S.lc,admin=isAdmin();
  if(!admin&&C.exam)return examView();
  const badge=learnBadge();
  const tabs=[['courses',L('Courses','কোর্স')],['notices',L('Instructions','নির্দেশনা')+(badge?` (${badge})`:'')],['results',L('Results & certificates','রেজাল্ট ও সার্টিফিকেট')],...(admin?[['manage',L('Manage content','কনটেন্ট ম্যানেজ')]]:[])];
  const body=C.tab==='notices'?noticeView():C.tab==='results'?(admin?resultsAdmin():resultsFor(S.empId)):C.tab==='manage'&&admin?manageView():C.course&&lcCourse(C.course)?courseView(lcCourse(C.course)):courseList();
  return html`<div class="sub">${tabs.map(([k,l])=>html`<button class="${C.tab===k?'on':''}" data-act="lcTab" data-arg="${k}">${l}</button>`)}</div>${body}`;
}
function skillCard(emp){
  const k=skillOf(emp);
  return html`<div class="card"><div class="hd"><h3>${L('My skill score','আমার দক্ষতা স্কোর')}</h3><span class="pill ${k.certs?'good':'mute'}">${k.level}</span></div>
   <div class="row" style="flex-wrap:nowrap"><div class="bar sp"><i class="${pBand(k.score)}" style="width:${k.score}%"></i></div><b class="num">${k.score}%</b></div>
   <div class="small muted" style="margin-top:6px">${L('Certificates','সার্টিফিকেট')}: ${k.certs}/${k.total} · ${L('Average of exams taken','দেওয়া পরীক্ষার গড়')}: ${k.avg}% · ${L('The skill score averages your best result in every course; a course not yet examined counts as 0.','প্রতিটি কোর্সের সেরা ফলের গড়; পরীক্ষা না দেওয়া কোর্স ০ ধরা হয়।')}</div></div>`;
}
function statusPill(emp,c){const b=bestOf(emp,c.id);return !b?html`<span class="pill mute">${L('Not taken','পরীক্ষা বাকি')}</span>`:passed(b)?html`<span class="pill good">${lcGrade(b.pct)} · ${b.pct}%</span>`:html`<span class="pill bad">${L('Retake','আবার দিন')} · ${b.pct}%</span>`}
function courseList(){
  const C=S.lc,all=lcCourses(),q=C.q.trim().toLowerCase();
  const list=all.filter(c=>(!C.cat||c.cat===C.cat)&&(!q||(c.title+' '+c.lessons.map(l=>l.t+' '+l.b).join(' ')).toLowerCase().includes(q)));
  const cats=window.LEARN_CATS.filter(([k])=>all.some(c=>c.cat===k));
  return html`${isAdmin()?'':skillCard(S.empId)}
   <div class="card"><div class="f"><label for="lc-q">${L('Search lessons','পাঠ খুঁজুন')}</label><input id="lc-q" type="search" value="${C.q}" placeholder="${L('e.g. size, exchange, fire','যেমন: সাইজ, এক্সচেঞ্জ, আগুন')}"></div>
   <div class="row" style="margin-top:8px">${[['',L('All','সব')],...cats.map(([k])=>[k,catName(k)])].map(([k,l])=>html`<button class="chip ${C.cat===k?'on':''}" data-act="lcCat" data-arg="${k}">${l}</button>`)}</div></div>
   <div class="grid lc-grid">${list.map(c=>html`<button class="card lc-course" data-act="lcOpen" data-arg="${c.id}"><span class="small muted">${catName(c.cat)}</span><b>${c.title}</b>
     <span class="row small muted">${c.lessons.length} ${L('lessons','পাঠ')} · ${c.questions.length} ${L('questions','প্রশ্ন')}</span>${isAdmin()?'':statusPill(S.empId,c)}</button>`)}</div>
   ${list.length?'':html`<div class="card"><div class="empty">${L('Nothing matches.','কিছু পাওয়া যায়নি।')}</div></div>`}`;
}
function courseView(c){
  const emp=S.empId,admin=isAdmin(),n=Math.min(lcCfg().num,c.questions.length);
  return html`<div class="row"><button class="btn sm" data-act="lcBack">← ${L('All courses','সব কোর্স')}</button><span class="sp"></span>${admin?html`<button class="btn sm" data-act="lcEdit" data-arg="${c.id}">${L('Edit this course','এই কোর্স এডিট')}</button>`:statusPill(emp,c)}</div>
   <div class="card"><span class="small muted">${catName(c.cat)}</span><h3>${c.title}</h3></div>
   ${c.lessons.map((l,i)=>html`<div class="card lc-lesson"><h3>${i+1}. ${l.t}</h3>${lessonHtml(l.b)}</div>`)}
   ${admin?'':c.questions.length?html`<div class="card"><h3>${L('Course exam','কোর্স পরীক্ষা')}</h3><p class="small muted" style="margin:0 0 8px">${n} ${L('questions','টি প্রশ্ন')} · ${L('pass mark','পাস মার্ক')} ${lcCfg().pass}% · ${L('a certificate is made when you pass; you may take it again','পাস করলে সার্টিফিকেট তৈরি হবে; আবার দেওয়া যাবে')}</p><button class="btn pri" data-act="lcStart" data-arg="${c.id}">${bestOf(emp,c.id)?L('Take the exam again','আবার পরীক্ষা দিন'):L('Start exam','পরীক্ষা শুরু করুন')}</button></div>`:''}`;
}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function examView(){
  const X=S.lc.exam;
  if(X.done){const a=X.done,ok=passed(a);
    return html`<div class="card" style="text-align:center"><h3>${X.title}</h3><div class="lc-score ${ok?'good':'bad'}">${a.pct}%</div><p><b>${L('Grade','গ্রেড')} ${lcGrade(a.pct)}</b> · ${a.right}/${a.total} ${L('correct','সঠিক')}</p>
      <p>${ok?L('Passed. Your certificate is ready.','পাস করেছেন। আপনার সার্টিফিকেট তৈরি হয়েছে।'):L('Not passed yet. Read the lessons again and retake the exam.','এবার পাস হয়নি। পাঠগুলো আবার পড়ে পুনরায় পরীক্ষা দিন।')}</p>
      <div class="row" style="justify-content:center">${ok?html`<button class="btn pri" data-act="lcCert" data-arg="${S.empId}|${a.course}">${L('Download certificate (PDF)','সার্টিফিকেট ডাউনলোড (PDF)')}</button>`:''}<button class="btn" data-act="lcStart" data-arg="${a.course}">${L('Retake','আবার পরীক্ষা')}</button><button class="btn" data-act="lcQuit">${L('Back to course','কোর্সে ফিরুন')}</button></div></div>
      <div class="card"><h3>${L('Your answers','আপনার উত্তর')}</h3>${X.qs.map((q,n)=>{const g=X.ans[n],r=g===q.a;return html`<div class="qar"><span class="mk ${r?'ok':'no'}">${r?'✓':'✗'}</span><div class="trt"><b>${n+1}. ${q.q}</b><div>${q.o[g]}</div>${r||!ok?'':html`<div class="small muted">${L('Correct answer','সঠিক উত্তর')}: ${q.o[q.a]}</div>`}</div></div>`})}</div>`}
  return html`<div class="card"><div class="hd"><h3>${X.title}</h3><span class="muted small">${Object.keys(X.ans).length}/${X.qs.length}</span></div></div>
   ${X.qs.map((q,n)=>html`<div class="card"><b>${n+1}. ${q.q}</b>${q.o.map((o,k)=>html`<label class="lc-opt"><input type="radio" class="lcq" name="lcq${n}" data-q="${n}" value="${k}" ${X.ans[n]===k?'checked':''}><span>${o}</span></label>`)}</div>`)}
   ${X.msg?html`<div class="note bad">${X.msg}</div>`:''}
   <div class="row"><button class="btn pri" data-act="lcSubmit" ${X.busy?'disabled':''}>${L('Submit answers','উত্তর জমা দিন')}</button><button class="btn" data-act="lcQuit">${L('Cancel','বাতিল')}</button></div>`;
}
function resultsFor(emp){
  const rows=lcCourses().map(c=>({c,b:bestOf(emp,c.id),n:attemptsOf(emp).filter(a=>a.course===c.id).length}));
  const hist=attemptsOf(emp).slice().reverse();
  return html`${skillCard(emp)}<div class="card"><h3>${L('Course results','কোর্সভিত্তিক রেজাল্ট')}</h3><div class="tw"><table><thead><tr><th>${L('Course','কোর্স')}</th><th>${L('Best result','সেরা ফল')}</th><th class="r">${L('Attempts','চেষ্টা')}</th><th>${L('Certificate','সার্টিফিকেট')}</th></tr></thead><tbody>
   ${rows.map(({c,b,n})=>html`<tr><td>${c.title}</td><td>${statusPill(emp,c)}</td><td class="r num">${n}</td><td>${passed(b)?html`<button class="btn sm" data-act="lcCert" data-arg="${emp}|${c.id}">PDF</button>`:'–'}</td></tr>`)}</tbody></table></div></div>
   ${hist.length?html`<div class="card"><h3>${L('Exam history','পরীক্ষার ইতিহাস')}</h3><div class="tw"><table><tbody>${hist.map(a=>html`<tr><td>${lcWhen(a.at)}</td><td>${a.title}</td><td class="r num">${a.pct}%</td><td>${lcGrade(a.pct)}</td></tr>`)}</tbody></table></div></div>`:''}`;
}
function resultsAdmin(){
  if(S.lc.emp&&S.staff[S.lc.emp])return html`<div class="row"><button class="btn sm" data-act="lcEmp" data-arg="">← ${L('All employees','সব কর্মী')}</button><b>${S.staff[S.lc.emp].name}</b></div>${resultsFor(S.lc.emp)}`;
  const rows=trStaff().map(s=>({s,k:skillOf(s.id)})).sort((a,b)=>b.k.score-a.k.score||b.k.certs-a.k.certs);
  const gone=staffList().filter(s=>!isActiveNow(s)&&attemptsOf(s.id).length).map(s=>({s,k:skillOf(s.id)}));
  const tr=({s,k})=>html`<tr data-act="lcEmp" data-arg="${s.id}" tabindex="0"><td>${personCell(s)}</td><td><b class="num">${k.score}%</b></td><td>${k.level}</td><td class="r num">${k.certs}/${k.total}</td><td class="r num">${k.avg}%</td></tr>`;
  return html`<div class="card"><div class="hd"><h3>${L('Employee skill results','কর্মীদের দক্ষতার রেজাল্ট')}</h3><button class="btn sm" data-act="lcXlsx">Excel</button></div><div class="tw"><table><thead><tr><th>${L('Employee','কর্মী')}</th><th>${L('Skill score','দক্ষতা স্কোর')}</th><th>${L('Level','স্তর')}</th><th class="r">${L('Certificates','সার্টিফিকেট')}</th><th class="r">${L('Average','গড়')}</th></tr></thead><tbody>
   ${rows.map(tr)}${gone.length?html`${foldRow('learn',gone.length,5)}${foldOpen('learn')?gone.map(tr):''}`:''}</tbody></table></div></div>`;
}
function noticeView(){
  const admin=isAdmin(),emp=S.empId,seen=((S.acks[emp]||{}).items)||{};
  const list=S.notices.filter(n=>admin||(noticeFor(n,emp)||seen[n.id])).sort((a,b)=>b.at.localeCompare(a.at));
  const secs=[...new Set(staffList().map(s=>s.section).filter(Boolean))];
  const form=admin?html`<div class="card"><h3>${L('New instruction','নতুন নির্দেশনা')}</h3><div class="f"><label for="nt-title">${L('Subject','বিষয়')}</label><input id="nt-title" class="nti" value="${S.lc.ntTitle||''}"></div>
     <div class="f"><label for="nt-body">${L('Instruction','নির্দেশনা')}</label><textarea id="nt-body" class="nti" style="min-height:110px">${S.lc.ntBody||''}</textarea></div>
     <div class="f"><label for="nt-sec">${L('For','কার জন্য')}</label><select id="nt-sec" class="nti"><option value="">${L('All staff','সব কর্মী')}</option>${secs.map(x=>html`<option value="${x}" ${S.lc.ntSec===x?'selected':''}>${x}</option>`)}</select></div>
     <button class="btn pri" data-act="ntSend">${L('Publish instruction','নির্দেশনা প্রকাশ করুন')}</button></div>`:'';
  return html`${form}<div class="card"><div class="hd"><h3>${L('Instruction record','নির্দেশনার রেকর্ড')} (${list.length})</h3>${admin&&list.length?html`<button class="btn sm" data-act="ntXlsx">Excel</button>`:''}</div>
   ${list.length?list.map(n=>{
     const target=admin?trStaff().filter(s=>!n.section||s.section===n.section):[],done=target.filter(s=>((S.acks[s.id]||{}).items||{})[n.id]);
     return html`<div class="lc-notice"><div class="row"><b>${n.title}</b><span class="sp"></span>${n.archived?html`<span class="pill mute">${L('Closed','বন্ধ')}</span>`:''}</div>
       <div class="small muted">${lcWhen(n.at)} · ${n.section||L('All staff','সব কর্মী')}</div><div style="white-space:pre-wrap;margin:6px 0">${n.body}</div>
       ${admin?html`<details><summary class="small">${L('Read by','পড়ে নিশ্চিত করেছেন')} ${done.length}/${target.length}</summary><div class="small">${target.map(s=>{const t=((S.acks[s.id]||{}).items||{})[n.id];return html`<div>${t?'✓':'✗'} ${s.name}${t?' · '+lcWhen(t):''}</div>`})}</div></details>
           <div class="row" style="margin-top:6px"><button class="btn sm" data-act="ntArchive" data-arg="${n.id}">${n.archived?L('Reopen','পুনরায় চালু'):L('Close','বন্ধ করুন')}</button></div>`
         :seen[n.id]?html`<div class="small" style="color:var(--muted)">✓ ${L('You confirmed','আপনি নিশ্চিত করেছেন')} · ${lcWhen(seen[n.id])}</div>`:html`<button class="btn sm pri" data-act="ntAck" data-arg="${n.id}">${L('I have read and understood','পড়েছি ও বুঝেছি')}</button>`}</div>`})
     :html`<div class="empty">${L('No instructions yet.','এখনো কোনো নির্দেশনা নেই।')}</div>`}</div>`;
}
function manageView(){
  const E=S.lc.edit;
  if(E){const f=(k,l,extra)=>html`<div class="f"><label for="le-${k}">${l}</label><textarea id="le-${k}" class="lei" data-k="${k}" style="min-height:${extra}px">${E[k]}</textarea></div>`;
    return html`<div class="card"><h3>${E.id?L('Edit course','কোর্স এডিট'):L('New course','নতুন কোর্স')}</h3>
     <div class="f"><label for="le-title">${L('Course title','কোর্সের নাম')}</label><input id="le-title" class="lei" data-k="title" value="${E.title}"></div>
     <div class="f"><label for="le-cat">${L('Segment','বিভাগ')}</label><select id="le-cat" class="lei" data-k="cat">${window.LEARN_CATS.map(([k])=>html`<option value="${k}" ${E.cat===k?'selected':''}>${catName(k)}</option>`)}</select></div>
     ${f('lessons',L('Lessons','পাঠ'),320)}<p class="small muted">${L('Start each lesson with "=== Title". "## " is a sub-heading, "- " a bullet, "| a | b |" a table row, "!! " an important note. Links become clickable (videos, Drive files).','প্রতিটি পাঠ "=== শিরোনাম" দিয়ে শুরু করুন। "## " উপশিরোনাম, "- " বুলেট, "| ক | খ |" টেবিল, "!! " জরুরি নোট। লিংক (ভিডিও, ড্রাইভ ফাইল) ক্লিক করা যাবে।')}</p>
     ${f('qs',L('Exam questions','পরীক্ষার প্রশ্ন'),240)}<p class="small muted">${L('Each question starts with "Q:", options with "-", the correct one with "*".','প্রতিটি প্রশ্ন "Q:" দিয়ে, অপশন "-" দিয়ে, সঠিক উত্তর "*" দিয়ে।')}</p>
     <div class="row"><button class="btn pri" data-act="lcSaveCourse">${L('Save course','কোর্স সেভ')}</button><button class="btn" data-act="lcCancelEdit">${L('Cancel','বাতিল')}</button><span class="sp"></span>
       ${E.id&&S.learn[E.id]&&window.LEARN_COURSES.some(c=>c.id===E.id)?html`<button class="btn sm" data-act="lcRestore">${L('Restore original','মূল কনটেন্টে ফিরুন')}</button>`:''}${E.id?html`<button class="btn sm danger" data-act="lcDelCourse">${L('Delete course','কোর্স মুছুন')}</button>`:''}</div></div>`}
  const c=lcCfg();
  return html`<div class="card"><h3>${L('Exam settings','পরীক্ষার সেটিং')}</h3><div class="form"><div class="f"><label for="lc-pass">${L('Pass mark %','পাস মার্ক %')}</label><input id="lc-pass" type="number" value="${c.pass}"></div><div class="f"><label for="lc-num">${L('Questions per exam','প্রতি পরীক্ষায় প্রশ্ন')}</label><input id="lc-num" type="number" value="${c.num}"></div></div><button class="btn sm" data-act="lcSaveCfg">${L('Save','সেভ')}</button></div>
   <div class="card"><div class="hd"><h3>${L('Courses','কোর্স')} (${lcCourses().length})</h3><button class="btn sm pri" data-act="lcEdit" data-arg="">${L('Add course','নতুন কোর্স')}</button></div>
   ${lcCourses().map(c=>html`<div class="trrow"><div class="trt">${c.title}<div class="small muted">${catName(c.cat)} · ${c.lessons.length} ${L('lessons','পাঠ')} · ${c.questions.length} ${L('questions','প্রশ্ন')}</div></div><button class="btn sm" data-act="lcEdit" data-arg="${c.id}">${L('Edit','এডিট')}</button></div>`)}</div>`;
}

/* ---- certificate (drawn by the browser so Bengali is shaped correctly) ---- */
function certCanvas(s,a){
  const W=1684,H=1190,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  c.fillStyle='#ffffff';c.fillRect(0,0,W,H);
  c.strokeStyle='#1f2b4d';c.lineWidth=18;c.strokeRect(30,30,W-60,H-60);c.strokeStyle='#d4202a';c.lineWidth=3;c.strokeRect(58,58,W-116,H-116);
  const t=(text,y,px,color,bold,font)=>{c.fillStyle=color||'#1c1c1c';c.textAlign='center';c.font=`${bold?'700 ':''}${px}px ${font||"'Inter','Noto Sans Bengali','Hind Siliguri',Vrinda,sans-serif"}`;c.fillText(text,W/2,y,W-220)};
  t('SAILOR by Epyllion',165,44,'#1f2b4d',true);t(cfg().outlet,212,28,'#666');
  t('CERTIFICATE OF ACHIEVEMENT',320,62,'#d4202a',true,"'Bricolage Grotesque','Inter',serif");
  t('This is to certify that',405,30,'#555');t(s.name,495,68,'#1f2b4d',true);
  t(`Employee ID ${s.id}${s.designation?' · '+s.designation:''}`,548,28,'#555');
  t('has successfully passed the examination on',640,30,'#555');t(a.title,715,46,'#1c1c1c',true);
  t(`Score ${a.pct}%   ·   Grade ${lcGrade(a.pct)}`,800,36,'#1f2b4d',true);
  t(`Date: ${new Date(a.at).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}   ·   Certificate No: ${a.no}`,865,26,'#666');
  c.strokeStyle='#999';c.lineWidth=2;[[190,620],[W-620,W-190]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,1020);c.lineTo(y,1020);c.stroke()});
  c.fillStyle='#555';c.font="26px 'Inter',sans-serif";c.fillText('Branch In-Charge',405,1060);c.fillText('Authorised Signature',W-405,1060);
  return cv;
}
async function buildCertPdf(emp,cid){
  const s=S.staff[emp],a=bestOf(emp,cid);await loadLib(LIB.pdf);if(document.fonts)await document.fonts.ready;
  const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
  doc.addImage(certCanvas(s,a).toDataURL('image/jpeg',0.92),'JPEG',0,0,297,210);return doc.output('blob');
}
async function xlsxBlob(name,cols,rows){
  await loadLib(LIB.excel);const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet(name);
  ws.columns=cols.map(([h,w])=>({header:h,width:w}));rows.forEach(r=>ws.addRow(r));ws.getRow(1).font={bold:true};ws.eachRow(r=>r.alignment={wrapText:true,vertical:'top'});
  return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* ---- actions ---- */
/* reads the newest copy from the server before changing it, so two devices do not overwrite each other */
async function lcMerge(path,fn){const ref=S.db.doc(path),cur=await ref.fresh();const d=cur.exists?cur.data():{};fn(d);await ref.set(d);return d}
const lcTop=()=>setTimeout(()=>window.scrollTo(0,0),60);
Object.assign(A,{
  lcTab(a){Object.assign(S.lc,{tab:a,course:null,edit:null,emp:''});schedule()},
  lcCat(a){S.lc.cat=a;schedule()},
  lcOpen(a){S.lc.course=a;schedule();lcTop()},
  lcBack(){S.lc.course=null;schedule();lcTop()},
  lcEmp(a){S.lc.emp=a;schedule()},
  lcStart(a){const c=lcCourse(a);if(!c||!c.questions.length)return;
    const qs=shuffle(c.questions).slice(0,Math.max(1,lcCfg().num)).map(q=>{const o=shuffle(q.o.map((t,i)=>[t,i===q.a]));return {q:q.q,o:o.map(x=>x[0]),a:o.findIndex(x=>x[1])}});
    S.lc.exam={course:a,title:c.title,qs,ans:{},msg:'',busy:false,done:null};S.lc.course=a;schedule();lcTop()},
  lcQuit(){const X=S.lc.exam;if(X&&!X.done&&Object.keys(X.ans).length&&!confirm(L('Leave the exam? Your answers will be lost.','পরীক্ষা ছেড়ে দেবেন? উত্তরগুলো মুছে যাবে।')))return;S.lc.exam=null;schedule()},
  async lcSubmit(){const X=S.lc.exam;if(!X||X.busy||X.done||S.role!=='emp')return;
    if(Object.keys(X.ans).length<X.qs.length){X.msg=L('Answer every question first.','আগে সব প্রশ্নের উত্তর দিন।');schedule();return}
    X.busy=true;const right=X.qs.filter((q,n)=>X.ans[n]===q.a).length,at=new Date().toISOString(),emp=S.empId;
    const a={course:X.course,title:X.title,right,total:X.qs.length,pct:Math.round(right/X.qs.length*100),at,no:`SL-${emp}-${todayISO().replace(/-/g,'')}-${uid().slice(-4).toUpperCase()}`};
    await guard(async()=>{S.exams[emp]=await lcMerge('exam/'+emp,d=>{d.attempts=(d.attempts||[]).concat(a)});X.done=a;X.msg=''});
    X.busy=false;if(!X.done)X.msg=L('The result was not saved. Press submit again.','ফলাফল সেভ হয়নি। আবার জমা দিন।');schedule();lcTop()},
  async lcCert(a){const [e,c]=a.split('|');if(S.role==='emp'&&e!==S.empId)return;await guard(async()=>saveFile(`Certificate_${e}_${c}.pdf`,await buildCertPdf(e,c)))},
  async lcXlsx(){await guard(async()=>{const cs=lcCourses().filter(c=>c.questions.length);
    const rows=trStaff().map(s=>{const k=skillOf(s.id);return [s.id,s.name,s.designation||'',k.score,k.level,k.certs,k.avg,...cs.map(c=>{const b=bestOf(s.id,c.id);return b?b.pct:''})]});
    await saveFile(`Learning_results_${todayISO()}.xlsx`,await xlsxBlob('Results',[['ID',10],['Name',26],['Designation',14],['Skill score %',14],['Level',12],['Certificates',12],['Average %',11],...cs.map(c=>[c.title,18])],rows))})},
  async ntSend(){const title=(S.lc.ntTitle||'').trim(),body=(S.lc.ntBody||'').trim();if(!isAdmin())return;if(!title||!body){toast(L('Write a subject and the instruction.','বিষয় ও নির্দেশনা লিখুন।'),true);return}
    const n={title,body,section:S.lc.ntSec||'',at:new Date().toISOString(),by:'admin',archived:false},id='n'+uid();
    const ok=await guard(async()=>{await S.db.doc('notice/'+id).set(n);return true},L('Instruction published.','নির্দেশনা প্রকাশ হয়েছে।'));
    if(ok){S.notices.push(Object.assign({id},n));Object.assign(S.lc,{ntTitle:'',ntBody:'',ntSec:''})}schedule()},
  async ntArchive(a){const n=S.notices.find(x=>x.id===a);if(!n||!isAdmin())return;const d=Object.assign({},n,{archived:!n.archived});delete d.id;await guard(async()=>{await S.db.doc('notice/'+a).set(d);n.archived=d.archived});schedule()},
  async ntAck(a){const emp=S.empId;if(!emp)return;await guard(async()=>{S.acks[emp]=await lcMerge('ack/'+emp,d=>{d.items=d.items||{};d.items[a]=d.items[a]||new Date().toISOString()})},L('Confirmed.','নিশ্চিত করা হলো।'));schedule()},
  async ntXlsx(){await guard(async()=>{const rows=[];S.notices.slice().sort((a,b)=>b.at.localeCompare(a.at)).forEach(n=>trStaff().filter(s=>!n.section||s.section===n.section).forEach(s=>rows.push([lcWhen(n.at),n.title,n.body,n.section||'All',s.id,s.name,lcWhen(((S.acks[s.id]||{}).items||{})[n.id])||'Not confirmed'])));
    await saveFile(`Instruction_record_${todayISO()}.xlsx`,await xlsxBlob('Instructions',[['Issued',20],['Subject',28],['Instruction',50],['For',12],['ID',10],['Name',26],['Confirmed at',20]],rows))})},
  lcEdit(a){if(!isAdmin())return;const c=a?lcCourse(a):null;S.lc.tab='manage';
    S.lc.edit=c?{id:c.id,title:c.title,cat:c.cat,lessons:lessonsToText(c.lessons),qs:qToText(c.questions)}:{id:'',title:'',cat:'about',lessons:'=== \n',qs:''};schedule();lcTop()},
  lcCancelEdit(){S.lc.edit=null;schedule()},
  async lcSaveCourse(){const E=S.lc.edit;if(!E||!isAdmin())return;const lessons=textToLessons(E.lessons).filter(l=>l.t&&l.b),questions=E.qs.trim()?textToQ(E.qs):[];
    if(!E.title.trim()||!lessons.length){toast(L('Enter a title and at least one lesson with text.','কোর্সের নাম ও অন্তত একটি পাঠ লিখুন।'),true);return}
    if(!questions){toast(L('Check the question format: "Q:", at least two options and exactly one "*".','প্রশ্নের ফরম্যাট দেখুন: "Q:", অন্তত দুটি অপশন ও ঠিক একটি "*"।'),true);return}
    const id=E.id||'c'+uid(),rec={id,cat:E.cat,title:E.title.trim(),lessons,questions};
    if(await guard(async()=>{await S.db.doc('learn/'+id).set(rec);return true},L('Course saved.','কোর্স সেভ হয়েছে।'))){S.learn[id]=rec;S.lc.edit=null}schedule()},
  async lcRestore(){const id=S.lc.edit.id;if(!confirm(L('Drop your changes and use the original text?','আপনার পরিবর্তন বাদ দিয়ে মূল লেখা ফিরিয়ে আনবেন?')))return;if(await guard(async()=>{await S.db.doc('learn/'+id).delete();return true})){delete S.learn[id];S.lc.edit=null}schedule()},
  async lcDelCourse(){const id=S.lc.edit.id;if(!confirm(L('Delete this course for everyone? Past results are kept.','সবার জন্য কোর্সটি মুছবেন? আগের ফলাফল থাকবে।')))return;
    if(await guard(async()=>{await S.db.doc('learn/'+id).set({id,deleted:true});return true},L('Deleted.','মোছা হয়েছে।'))){S.learn[id]={id,deleted:true};S.lc.edit=null}schedule()},
  async lcSaveCfg(){const rec={pass:Math.max(1,Math.min(100,+val$('lc-pass')||60)),num:Math.max(1,Math.min(50,+val$('lc-num')||10))};if(await guard(async()=>{await S.db.doc('learn/_cfg').set(rec);return true},L('Saved.','সেভ হয়েছে।')))S.learn._cfg=rec;schedule()}
});
/* typed text and chosen answers stay in state, so a background refresh cannot wipe them */
function lcCapture(e){const t=e.target;if(!t.classList)return;
  if(t.classList.contains('lcq')&&S.lc.exam){S.lc.exam.ans[t.dataset.q]=+t.value;S.lc.exam.msg='';if(e.type==='change')schedule()}
  if(t.classList.contains('lei')&&S.lc.edit)S.lc.edit[t.dataset.k]=t.value;
  if(t.id==='nt-title')S.lc.ntTitle=t.value;if(t.id==='nt-body')S.lc.ntBody=t.value;if(t.id==='nt-sec')S.lc.ntSec=t.value}
document.addEventListener('input',lcCapture);document.addEventListener('change',lcCapture);
document.addEventListener('change',e=>{if(e.target.id==='lc-q'){S.lc.q=e.target.value;S.lc.course=null;schedule()}});

function subscribeLearning(){
  const fail=e=>{console.error(e)};
  const sub=(col,fn)=>S.db.collection(col).onSnapshot(q=>{fn(q);S.lcLoaded[col]=true;schedule()},fail);
  sub('learn',q=>{S.learn={};q.docs.forEach(d=>S.learn[d.id]=d.data())});
  sub('exam',q=>{S.exams={};q.docs.forEach(d=>S.exams[d.id]=d.data())});
  sub('notice',q=>{S.notices=q.docs.map(d=>Object.assign({id:d.id},d.data()))});
  sub('ack',q=>{S.acks={};q.docs.forEach(d=>S.acks[d.id]=d.data())});
}
