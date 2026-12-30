/* ============ Product requirement & booking, with the outlet stock list ============ */
/* data: req/{id} one booking, reqphoto/{id} its picture, reqcfg/main settings,
         stockmeta/main which stock upload is current, stockparts/{version_n} the compressed list */
const BK_OUTLETS=[
  ...['MIRPUR-SONY','JAMUNA FUTURE PARK','ADABOR','BASHUNDHARA CITY','DHANMONDI','KHILGAON','MIRPUR','UTTARA','WARI'].map(n=>({type:'ISD',name:n,phone:''})),
  ...["BARISHAL","BHOLA","CHATTOGRAM","COX'S BAZAR","CUMILLA","FENI","JASHORE","KHULNA","KUSHTIA","MYMENSINGH","NARAYANGANJ","NARSINGDI","RAJSHAHI","RANGPUR","SAVAR","SYLHET","FARIDPUR","PABNA","NOAKHALI","TANGAIL","E-COMMERCE","PMC"].map(n=>({type:'OSD',name:n,phone:''}))];
const BK_DEFAULT={own:'MIRPUR-SONY',brand:'SAILOR · Epyllion Holdings Ltd',address:'Sony Cinema Bhabon, P-1, S-2, Mirpur, Dhaka-1216',phone:'+88 01713999006',
  extra:'1st Floor: 01713999008 · Ground Floor: 01713656630',outlets:BK_OUTLETS,leadDays:4,pickupDays:3,startSl:225,target:10,basis:'all'};
Object.assign(S,{reqs:[],reqsLoaded:false,bkCfg:null,
  bk:{tab:'list',f:'open',q:'',mine:false,month:'',draft:null,note:'',date:'',source:'',invoice:'',sq:'',photo:{}},
  stk:{meta:null,v:null,idx:null,loading:false,err:''}});
const bkCfg=()=>Object.assign({},BK_DEFAULT,S.bkCfg||{});

const OWN='__own';
const BK_ST={
  requested:['warn','Requested','রিকোয়ারমেন্ট দেওয়া হয়েছে'],
  confirmed:['acc','Outlet confirmed','আউটলেট কনফার্ম করেছে'],
  unavailable:['crit','Not available there','ওই আউটলেটে নেই'],
  received:['warn','Received by us','আমরা রিসিভ করেছি'],
  informed:['acc','Customer informed','কাস্টমারকে জানানো হয়েছে'],
  collected:['good','Collected','কাস্টমার সংগ্রহ করেছে'],
  cancelled:['mute','Cancelled','বাতিল']};
const stName=k=>BK_ST[k]?L(BK_ST[k][1],BK_ST[k][2]):k;
const bkPill=k=>html`<span class="pill ${BK_ST[k][0]}">${stName(k)}</span>`;
const bkOpen=r=>r.status!=='collected'&&r.status!=='cancelled';
const srcName=s=>s===OWN?L('Our outlet (in stock)','আমাদের আউটলেট (স্টকে আছে)'):s;
/* what has to be done next, or '' when nothing is waiting */
function bkDue(r){
  const t=todayISO();
  if(r.status==='unavailable')return L('Choose another outlet','অন্য আউটলেট বাছুন');
  if(r.status==='received')return L('Call the customer','কাস্টমারকে কল দিন');
  if((r.status==='requested'||r.status==='confirmed')&&r.expected&&r.expected<t)return L('Arrival date passed','আসার তারিখ পার হয়েছে');
  if(r.status==='requested'&&r.date<t)return L('Waiting for confirmation','কনফার্মেশন বাকি');
  if(r.status==='informed'&&r.deadline&&r.deadline<t)return L('Pick-up time over, follow up','সংগ্রহের সময় শেষ, ফলোআপ দিন');
  if(r.status==='informed'&&r.deadline===t)return L('Last pick-up day','আজ সংগ্রহের শেষ দিন');
  return '';
}
function bookingBadge(){if(!S.reqsLoaded)return 0;return S.reqs.filter(r=>bkDue(r)&&(isAdmin()||r.empId===S.empId)).length}

const phoneNorm=v=>{let d=String(v||'').replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/\D/g,'');if(d.startsWith('880'))d=d.slice(2);if(d.length===10&&d[0]==='1')d='0'+d;return d};
const waLink=(phone,text)=>`https://wa.me/${phone?'88'+phoneNorm(phone):''}?text=${encodeURIComponent(text)}`;
const outletOf=name=>bkCfg().outlets.find(o=>o.name===name);
async function copyText(t,msg){
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}
  toast(msg);
}

/* ---- slip ---- */
function slipRows(r){
  return [['Serial Number',r.sl],['Date',dLabelY(r.date)],['Customer Name',r.name],['Mobile Number',r.phone],['Barcode',r.barcode||'-'],['Style',r.style||'-'],['Category',r.category||'-'],['Size',r.size||'-'],['Color',r.color||'-'],['Quantity',r.qty],['Price',r.price?'Tk '+fmt(r.price*r.qty):'-'],['Employee Name',r.empName],
    [r.source===OWN?'Please collect by':'Delivery Date',dLabelY(r.source===OWN?r.deadline:r.expected)],['Will Received From',r.source===OWN?bkCfg().own:r.source]];
}
function slipText(r){const c=bkCfg();return [`*${c.brand}*`,c.address,'*Customer goods requirement slip*',`Contact: ${c.phone}`,'',...slipRows(r).map(([k,v])=>`${k}: ${v}`),'',c.extra].join('\n')}
function outletText(r){return [`Product requirement from ${bkCfg().own} (Slip #${r.sl})`,'',`Barcode: ${r.barcode||'-'}`,`Style: ${r.style||'-'}`,`Category: ${r.category||'-'}`,`Color: ${r.color||'-'}`,`Size: ${r.size||'-'}`,`Quantity: ${r.qty}`,`Needed by: ${dLabelY(r.expected)}`,r.note?`Note: ${r.note}`:'','',`Please confirm. Requested by ${r.empName}. ${bkCfg().phone}`].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n')}
function slipCanvas(r){
  const c=bkCfg(),rows=slipRows(r),W=800,H=330+rows.length*52+170,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const font=(px,b)=>g.font=`${b?'700 ':''}${px}px 'Inter','Noto Sans Bengali',Arial,sans-serif`;
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.strokeStyle='#1f2b4d';g.lineWidth=4;g.strokeRect(14,14,W-28,H-28);g.textAlign='center';g.fillStyle='#1f2b4d';
  font(34,1);g.fillText(c.brand,W/2,80,W-80);font(20);g.fillStyle='#444';g.fillText(c.address,W/2,116,W-80);g.fillText('Contact: '+c.phone,W/2,148,W-80);
  g.fillStyle='#1f2b4d';g.fillRect(40,175,W-80,56);g.fillStyle='#fff';font(24,1);g.fillText('Customer goods requirement slip',W/2,212);
  let y=280;rows.forEach(([k,v])=>{g.textAlign='left';g.fillStyle='#555';font(21);g.fillText(k,48,y);g.fillStyle='#111';font(22,1);g.fillText(String(v),300,y,W-348);g.strokeStyle='#ddd';g.lineWidth=1;g.beginPath();g.moveTo(44,y+17);g.lineTo(W-44,y+17);g.stroke();y+=52});
  g.textAlign='center';g.fillStyle='#444';font(18);g.fillText(c.extra,W/2,H-100,W-80);g.textAlign='right';g.strokeStyle='#888';g.beginPath();g.moveTo(W-300,H-66);g.lineTo(W-48,H-66);g.stroke();g.fillText('Branch In-Charge Signature',W-48,H-40);
  return cv;
}

/* ---- stock list ---- */
const idb=()=>new Promise((res,rej)=>{const q=indexedDB.open('ph-stock',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function idbGet(){try{const d=await idb();return await new Promise(res=>{const q=d.transaction('s').objectStore('s').get('stock');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}catch(e){return null}}
async function idbPut(v){try{const d=await idb();d.transaction('s','readwrite').objectStore('s').put(v,'stock')}catch(e){}}
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const gzip=async str=>new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const gunzip=async u8=>await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
function stockIndex(groups){
  const codes=new Map(),styles=new Map();
  for(const [style,cat,gender,mrp,colours] of groups){let list=styles.get(style);if(!list)styles.set(style,list=[]);
    for(const [color,items] of colours)for(const [n,size,bal] of items){const bc=typeof n==='number'?'A'+String(n).padStart(6,'0'):n;const o={bc,style,cat,gender,mrp,color,size:String(size),bal};codes.set(bc,o);list.push(o)}}
  return {codes,styles};
}
async function ensureStock(){
  const K=S.stk,m=K.meta;if(!m||K.loading||K.v===m.v||K.failed===m.v)return;
  K.loading=true;K.err='';schedule();
  try{
    let c=await idbGet();
    if(!c||c.v!==m.v){let s='';for(let i=0;i<m.parts;i++){const p=await S.db.doc(`stockparts/${m.v}_${i}`).get();if(!p.exists)throw new Error('incomplete');s+=p.data().b}c={v:m.v,s};idbPut(c)}
    K.idx=stockIndex(JSON.parse(await gunzip(unb64(c.s))));K.v=m.v;
  }catch(e){console.error(e);K.failed=m.v;K.err=L('The stock list could not be loaded. Check the connection and try again.','স্টক লিস্ট লোড হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  K.loading=false;bkRender();
}
/* turns the outlet's stock report into the compact list; cost price is deliberately left out */
async function parseStock(file){
  await loadLib(LIB.xlsx);const wb=XLSX.read(await file.arrayBuffer(),{type:'array',dense:true,cellHTML:false,cellText:false,cellStyles:false});
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const norm=v=>String(v).trim().toUpperCase();
  const hi=rows.slice(0,10).findIndex(r=>r.some(v=>norm(v)==='BARCODE')&&r.some(v=>norm(v)==='BALANCE'));
  if(hi<0)throw new Error(L('This is not the stock report. It needs BARCODE and BALANCE columns.','এটি স্টক রিপোর্ট নয়। BARCODE ও BALANCE কলাম থাকতে হবে।'));
  const head=rows[hi].map(norm),col=n=>head.indexOf(n);
  const I={bc:col('BARCODE'),style:col('STYLE CODE'),cat:col('CATEGORY'),gender:col('GENDER'),mrp:col('MRP'),color:col('COLOUR'),size:col('SIZE'),bal:col('BALANCE')};
  const miss=Object.entries(I).filter(x=>x[1]<0).map(x=>x[0]);if(miss.length)throw new Error(L('Columns are missing: ','কলাম পাওয়া যায়নি: ')+miss.join(', '));
  const g=new Map();let n=0,inStock=0,qty=0;
  for(let i=hi+1;i<rows.length;i++){const r=rows[i],bc=norm(r[I.bc]);if(!/^[A-Z]{0,3}\d{4,}$/.test(bc))continue;
    const bal=+r[I.bal]||0,key=[r[I.style],r[I.cat],r[I.gender],+r[I.mrp]||0].join('\u0001');
    let e=g.get(key);if(!e)g.set(key,e=[String(r[I.style]),String(r[I.cat]),String(r[I.gender]),+r[I.mrp]||0,new Map()]);
    const colour=String(r[I.color]);let l=e[4].get(colour);if(!l)e[4].set(colour,l=[]);
    l.push([/^A\d{6}$/.test(bc)?+bc.slice(1):bc,String(r[I.size]),bal]);n++;if(bal>0){inStock++;qty+=bal}}
  if(!n)throw new Error(L('No product lines were found in this file.','ফাইলে কোনো পণ্যের লাইন পাওয়া যায়নি।'));
  const groups=[...g.values()].map(e=>[e[0],e[1],e[2],e[3],[...e[4]]]);
  return {groups,rows:n,inStock,qty,title:(rows.slice(0,hi).flat().map(String).filter(Boolean).join(' · '))};
}
async function uploadStock(file){
  if(!isAdmin()||!file)return;const K=S.stk;
  const step=t=>{S.busy=t;render()};
  try{
    step(L('Reading the file… large files take a minute.','ফাইল পড়া হচ্ছে… বড় ফাইলে কিছুটা সময় লাগে।'));await new Promise(r=>setTimeout(r,60));
    const p=await parseStock(file),own=bkCfg().own;
    if(p.title&&!p.title.toUpperCase().includes(own.toUpperCase())&&!confirm(L(`This report does not mention ${own}:\n${p.title}\n\nUpload it anyway?`,`রিপোর্টে ${own} লেখা নেই:\n${p.title}\n\nতবুও আপলোড করবেন?`))){S.busy=null;schedule();return}
    step(L('Uploading… keep this page open.','আপলোড হচ্ছে… পেজটি বন্ধ করবেন না।'));
    const s=b64(await gzip(JSON.stringify(p.groups))),v=uid(),N=200000,parts=Math.ceil(s.length/N);
    const old=(await S.db.doc('stockmeta/main').fresh()).data();
    for(let i=0;i<parts;i++){step(L(`Uploading ${i+1}/${parts}…`,`আপলোড ${i+1}/${parts}…`));await S.db.doc(`stockparts/${v}_${i}`).set({b:s.slice(i*N,(i+1)*N)})}
    const meta={v,parts,rows:p.rows,inStock:p.inStock,qty:p.qty,file:file.name,at:new Date().toISOString()};
    await S.db.doc('stockmeta/main').set(meta);
    await idbPut({v,s});K.meta=meta;K.idx=stockIndex(p.groups);K.v=v;
    if(old)for(let i=0;i<old.parts;i++)await S.db.doc(`stockparts/${old.v}_${i}`).delete().catch(()=>{});
    toast(L('Stock updated. Every phone now sees it.','স্টক আপডেট হয়েছে। সবার ফোনে দেখা যাবে।'));
  }catch(e){console.error(e);toast(e.message||dbErr(e),true)}
  S.busy=null;schedule();
}
function bkRender(){
  if(pressing){setTimeout(bkRender,60);return}
  const a=document.activeElement,id=a&&a.id,pos=a&&a.selectionStart;render();
  const el=id&&document.getElementById(id);if(el){el.focus();try{if(pos!=null)el.setSelectionRange(pos,pos)}catch(e){}}
}

/* ---- new booking ---- */
const bkNewDraft=()=>({name:'',phone:'',barcode:'',style:'',category:'',color:'',size:'',price:'',qty:'1',source:'',date:'',empId:S.role==='emp'?S.empId:'',note:'',photo:''});
const sizeOrder=s=>{const i=['XXS','XS','S','M','L','XL','XXL','2XL','XXXL','3XL'].indexOf(s);return i>=0?i:100+(parseFloat(s)||0)};
function bkPick(o){const d=S.bk.draft;Object.assign(d,{barcode:o.bc,style:o.style,category:o.cat,color:o.color,size:o.size,price:String(o.mrp||'')});if(o.bal>0&&!d.source)d.source=OWN;else if(o.bal<=0&&d.source===OWN)d.source=''}
function variantsBox(o){
  const same=(S.stk.idx.styles.get(o.style)||[]).filter(x=>x.color===o.color);
  const by={};same.forEach(x=>{const k=x.size;if(!by[k]||x.bal>by[k].bal)by[k]=x});
  const list=Object.values(by).sort((a,b)=>sizeOrder(a.size)-sizeOrder(b.size));
  return html`<div class="small muted" style="margin:6px 0 4px">${L('Tap the size the customer wants. The number is our stock.','কাস্টমার যে সাইজ চান সেটিতে চাপ দিন। পাশের সংখ্যা আমাদের স্টক।')}</div><div class="row">${list.map(x=>html`<button type="button" class="chip ${x.bc===o.bc?'on':''}" data-act="bkSize" data-arg="${x.bc}">${x.size} · ${x.bal>0?x.bal:L('out','নেই')}</button>`)}</div>`;
}
function bkForm(){
  const d=S.bk.draft||(S.bk.draft=bkNewDraft()),c=bkCfg(),K=S.stk,o=K.idx&&K.idx.codes.get(d.barcode);
  const inp=(k,label,extra='',full)=>html`<div class="f ${full?'full':''}"><label for="bk-${k}">${label}</label><input id="bk-${k}" class="bkf" data-k="${k}" value="${d[k]}" ${raw(extra)}></div>`;
  const outs=t=>c.outlets.filter(x=>x.type===t&&x.name!==c.own).map(x=>html`<option value="${x.name}" ${d.source===x.name?'selected':''}>${x.name}</option>`);
  const own=d.source===OWN;
  return html`<div class="card"><h3>${L('New requirement / booking','নতুন রিকোয়ারমেন্ট / বুকিং')}</h3>
   ${!K.meta?html`<div class="note warn">${L('No stock list yet. Product details have to be typed by hand.','স্টক লিস্ট আপলোড করা হয়নি। পণ্যের তথ্য হাতে লিখতে হবে।')}</div>`:K.loading?html`<div class="note">${L('Loading the stock list…','স্টক লিস্ট লোড হচ্ছে…')}</div>`:K.err?html`<div class="note bad">${K.err} <button class="btn sm" data-act="bkRetry">${L('Try again','আবার চেষ্টা')}</button></div>`:''}
   <div class="form">${inp('barcode',L('Barcode','বারকোড'),'autocomplete="off" autocapitalize="characters" placeholder="A225770"')}${inp('style',L('Style code','স্টাইল কোড'))}
   ${o?html`<div class="f full"><div class="note" style="margin:0"><b>${o.cat}</b> · ${o.color} · ${o.size} · ${taka(o.mrp)} · ${o.bal>0?html`<span class="pill good">${L('Our stock','আমাদের স্টক')}: ${o.bal}</span>`:html`<span class="pill crit">${L('Out of stock here','আমাদের এখানে নেই')}</span>`}${variantsBox(o)}</div></div>`:d.barcode&&K.idx?html`<div class="f full"><div class="note warn" style="margin:0">${L('This barcode is not in the stock list. Check it, or type the details.','বারকোডটি স্টক লিস্টে নেই। মিলিয়ে দেখুন, অথবা তথ্য হাতে লিখুন।')}</div></div>`:''}
   ${inp('category',L('Category','ক্যাটাগরি'))}${inp('color',L('Color','রং'))}${inp('size',L('Size','সাইজ'))}${inp('qty',L('Quantity','পরিমাণ'),'type="number" min="1"')}${inp('price',L('Price (each)','দাম (প্রতিটি)'),'type="number" min="0"')}
   <div class="f"><label for="bk-source">${L('Will come from','কোন আউটলেট থেকে আসবে')}</label><select id="bk-source" class="bkf" data-k="source"><option value="">${L('Choose','বাছুন')}</option><option value="${OWN}" ${own?'selected':''}>${srcName(OWN)}</option><optgroup label="ISD">${outs('ISD')}</optgroup><optgroup label="OSD">${outs('OSD')}</optgroup></select></div>
   <div class="f"><label for="bk-date">${own?L('Customer will collect by','কাস্টমার সংগ্রহ করবেন (শেষ তারিখ)'):L('Expected delivery date','সম্ভাব্য ডেলিভারি তারিখ')}</label><input id="bk-date" class="bkf" data-k="date" type="date" min="${todayISO()}" value="${d.date||addDays(todayISO(),own?c.pickupDays:c.leadDays)}"></div>
   ${inp('name',L('Customer name','কাস্টমারের নাম'),'autocomplete="off"')}${inp('phone',L('Mobile number','মোবাইল নম্বর'),'type="tel" inputmode="numeric" autocomplete="off" placeholder="01XXXXXXXXX"')}
   ${isAdmin()?html`<div class="f"><label for="bk-empId">${L('Taken by','কোন কর্মী নিচ্ছেন')}</label><select id="bk-empId" class="bkf" data-k="empId"><option value="">${L('Choose','বাছুন')}</option>${activeStaff().map(s=>html`<option value="${s.id}" ${d.empId===s.id?'selected':''}>${s.name}</option>`)}</select></div>`:''}
   ${inp('note',L('Note (optional)','নোট (ঐচ্ছিক)'),'',!isAdmin())}
   <div class="f full"><label for="bk-file">${L('Product photo (optional)','পণ্যের ছবি (ঐচ্ছিক)')}</label><input id="bk-file" type="file" accept="image/*">${d.photo?html`<div class="row" style="margin-top:6px"><img src="${d.photo}" alt="" class="bk-photo sm"><button class="btn sm" data-act="bkNoPhoto">${L('Remove','বাদ দিন')}</button></div>`:''}</div></div>
   <div class="row" style="margin-top:12px"><button class="btn pri" data-act="bkSave" ${S.busy?'disabled':''}>${L('Save and make slip','সেভ করে স্লিপ তৈরি করুন')}</button><button class="btn" data-act="bkReset">${L('Clear form','ফর্ম মুছুন')}</button></div></div>`;
}

/* ---- list ---- */
const BK_FILTERS=()=>[['due',L('Follow-up needed','ফলোআপ দরকার')],['open',L('All open','সব চলমান')],['requested',stName('requested')],['confirmed',stName('confirmed')],['unavailable',stName('unavailable')],['received',stName('received')],['informed',stName('informed')],['collected',stName('collected')],['cancelled',stName('cancelled')],['all',L('Everything','সব')]];
const bkMatch=(r,f)=>f==='all'||(f==='open'?bkOpen(r):f==='due'?!!bkDue(r):r.status===f);
function bkList(){
  const F=S.bk,q=F.q.trim().toLowerCase();
  let base=S.reqs.filter(r=>!F.mine||r.empId===S.empId);
  if(q)base=base.filter(r=>[r.sl,r.name,r.phone,r.barcode,r.style,r.empName,r.source].join(' ').toLowerCase().includes(q));
  const list=base.filter(r=>bkMatch(r,F.f)).sort((a,b)=>(bkDue(b)?1:0)-(bkDue(a)?1:0)||b.at.localeCompare(a.at));
  return html`<div class="card"><div class="pbar">${BK_FILTERS().map(([k,l])=>{const n=base.filter(r=>bkMatch(r,k)).length;return html`<button class="chip ${F.f===k?'on':''}" data-act="bkFilter" data-arg="${k}">${l} (${n})</button>`})}</div>
   <div class="row" style="margin-top:10px"><input id="bk-q" value="${F.q}" placeholder="${L('Search name, phone, barcode, slip no. (press Enter)','নাম, ফোন, বারকোড, স্লিপ নম্বর (Enter চাপুন)')}" style="flex:1;min-width:220px">${S.role==='emp'?html`<label class="row small"><input type="checkbox" id="bk-mine" ${F.mine?'checked':''} style="width:auto;min-height:0"> ${L('Only mine','শুধু আমার')}</label>`:''}</div></div>
   ${list.length?list.slice(0,100).map(r=>{const due=bkDue(r);return html`<div class="card bk-item ${due?'due':''}"><div class="hd"><div><b>#${r.sl} · ${r.name}</b> <span class="muted">${r.phone}</span></div>${bkPill(r.status)}</div>
     <div class="small">${[r.category,r.color,r.size&&L('Size ','সাইজ ')+r.size,L('Qty ','পরিমাণ ')+r.qty].filter(Boolean).join(' · ')}${r.barcode?` · ${r.barcode}`:''}</div>
     <div class="small muted">${L('From','আসবে')}: ${srcName(r.source)} · ${dLabelY(r.date)} · ${r.empName}${r.status==='informed'?` · ${L('collect by','সংগ্রহের শেষ দিন')} ${dLabelY(r.deadline)}`:bkOpen(r)&&r.source!==OWN?` · ${L('expected','আসার কথা')} ${dLabelY(r.expected)}`:''}</div>
     ${due?html`<div class="small" style="color:var(--crit);font-weight:600">${due}</div>`:''}
     <div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="bkView" data-arg="${r.id}">${L('Open / update','খুলুন / আপডেট')}</button><button class="btn sm" data-act="bkCopyPhone" data-arg="${r.id}">${L('Copy number','নম্বর কপি')}</button><a class="btn sm" href="tel:${r.phone}">${L('Call','কল')}</a></div></div>`})
    :html`<div class="card"><div class="empty">${L('Nothing here.','এখানে কিছু নেই।')}</div></div>`}
   ${list.length>100?html`<p class="small muted">${L('Showing 100. Search to find others.','১০০টি দেখানো হচ্ছে। বাকিগুলো সার্চ করুন।')}</p>`:''}`;
}

/* ---- one booking ---- */
function bkModal(){
  const M=S.modal,r=S.reqs.find(x=>x.id===M.id);if(!r)return '';
  const s=r.status,photo=S.bk.photo[r.id],o=outletOf(r.source),due=bkDue(r);
  const btn=(to,label,pri)=>html`<button class="btn sm ${pri?'pri':''}" data-act="bkStatus" data-arg="${to}">${label}</button>`;
  const acts=s==='requested'?[btn('confirmed',L('Outlet confirmed','আউটলেট কনফার্ম করেছে'),1),btn('received',L('We received it','আমরা রিসিভ করেছি')),btn('unavailable',L('Outlet does not have it','ওই আউটলেটে নেই'))]
    :s==='confirmed'?[btn('received',L('We received it','আমরা রিসিভ করেছি'),1),btn('unavailable',L('Outlet does not have it','ওই আউটলেটে নেই'))]
    :s==='received'?[btn('informed',L('Customer informed','কাস্টমারকে জানিয়েছি'),1),btn('collected',L('Customer collected','কাস্টমার সংগ্রহ করেছে'))]
    :s==='informed'?[btn('collected',L('Customer collected','কাস্টমার সংগ্রহ করেছে'),1),btn('extend',L('Customer asked for more time','সময় বাড়ান'))]
    :[];
  return html`<div class="ov ovc"><div class="modal" id="modal" style="width:min(640px,calc(100% - 24px))">
   <div class="hd"><h3>#${r.sl} · ${r.name}</h3><button class="btn sm" data-act="closeModal">${L('Close','বন্ধ')}</button></div>
   <div class="row">${bkPill(s)}${due?html`<span class="pill crit">${due}</span>`:''}</div>
   ${M.isNew?html`<div class="note" style="border-left-color:var(--good);background:var(--good-soft)"><b>${L('Saved. The slip is ready.','সেভ হয়েছে। স্লিপ তৈরি।')}</b></div>`:''}
   <div class="bk-slip">${slipRows(r).map(([k,v])=>html`<div><span>${k}</span><b>${v}</b></div>`)}</div>
   ${r.note?html`<div class="small muted">${r.note}</div>`:''}
   ${r.hasPhoto?photo?html`<img src="${photo}" alt="${L('Product','পণ্য')}" class="bk-photo">`:html`<button class="btn sm" data-act="bkPhoto" data-arg="${r.id}">${L('Show photo','ছবি দেখুন')}</button>`:''}
   <div class="card"><span class="lab">${L('Send to customer','কাস্টমারকে পাঠান')}</span><div class="row"><a class="btn sm pri" target="_blank" rel="noopener" href="${waLink(r.phone,slipText(r))}">${L('WhatsApp slip','হোয়াটসঅ্যাপে স্লিপ')}</a><button class="btn sm" data-act="bkCopySlip">${L('Copy slip','স্লিপ কপি')}</button><button class="btn sm" data-act="bkImage">${L('Slip as picture','স্লিপ ছবি')}</button><button class="btn sm" data-act="bkCopyPhone" data-arg="${r.id}">${L('Copy number','নম্বর কপি')}</button></div>
   ${r.source!==OWN?html`<span class="lab" style="margin-top:10px">${L('Send requirement to','রিকোয়ারমেন্ট পাঠান')} ${r.source}</span><div class="row"><a class="btn sm" target="_blank" rel="noopener" href="${waLink(o&&o.phone,outletText(r))}">${L('WhatsApp outlet','হোয়াটসঅ্যাপ')}</a><button class="btn sm" data-act="bkCopyReq">${L('Copy message','মেসেজ কপি')}</button></div>`:''}</div>
   <div class="card"><span class="lab">${L('Update','আপডেট দিন')}</span>
    <div class="f"><label for="bkm-note">${L('Note (who you talked to, what was said)','নোট (কার সাথে কথা হলো, কী বলল)')}</label><input id="bkm-note" class="bkm" data-k="note" value="${S.bk.note}"></div>
    ${s==='informed'?html`<div class="f"><label for="bkm-date">${L('New last day (when giving more time)','সময় বাড়ালে নতুন শেষ তারিখ')}</label><input id="bkm-date" class="bkm" data-k="date" type="date" min="${todayISO()}" value="${S.bk.date}"></div>`:''}
    ${s==='received'||s==='informed'?html`<div class="f"><label for="bkm-invoice">${L('Invoice no. when sold (optional)','বিক্রি হলে ইনভয়েস নম্বর (ঐচ্ছিক)')}</label><input id="bkm-invoice" class="bkm" data-k="invoice" value="${S.bk.invoice}"></div>`:''}
    ${s==='requested'||s==='unavailable'?html`<div class="f"><label for="bkm-source">${L('Change source outlet','আউটলেট বদলান')}</label><select id="bkm-source" class="bkm" data-k="source"><option value="">${L('Choose','বাছুন')}</option>${bkCfg().outlets.filter(x=>x.name!==bkCfg().own&&x.name!==r.source).map(x=>html`<option ${S.bk.source===x.name?'selected':''}>${x.name}</option>`)}</select></div>`:''}
    <div class="row">${acts}${s==='requested'||s==='unavailable'?btn('source',L('Send to the new outlet','নতুন আউটলেটে পাঠান'),s==='unavailable'):''}${bkOpen(r)?html`${btn('note',L('Save note only','শুধু নোট রাখুন'))}<button class="btn sm danger" data-act="bkStatus" data-arg="cancelled">${L('Cancel booking','বুকিং বাতিল')}</button>`:isAdmin()?btn('reopen',L('Open again','আবার চালু করুন')):''}</div></div>
   <div class="card"><span class="lab">${L('History','ইতিহাস')}</span>${r.history.slice().reverse().map(h=>html`<div style="border-top:1px solid var(--line);padding:6px 0"><div class="small muted">${lcWhen(h.at)} · ${h.by}</div><div class="small"><b>${h.st==='note'?L('Note','নোট'):h.st==='extend'?L('Time extended','সময় বাড়ানো হলো'):h.st==='source'?L('Outlet changed','আউটলেট বদল'):stName(h.st)}</b>${h.note?' · '+h.note:''}</div></div>`)}</div>
   ${isAdmin()?html`<button class="btn sm danger" data-act="bkDelete">${L('Delete this record','রেকর্ডটি মুছুন')}</button>`:''}</div></div>`;
}
const curReq=()=>S.modal&&S.reqs.find(x=>x.id===S.modal.id);

/* ---- report ---- */
const monthOf=()=>S.bk.month||todayISO().slice(0,7);
function bkMonthRows(){const m=monthOf();return S.reqs.filter(r=>r.date.slice(0,7)===m)}
function bkSummary(){
  const map={};bkMonthRows().forEach(r=>{const x=map[r.empId]||(map[r.empId]={id:r.empId,name:r.empName,n:0,collected:0,open:0,cancelled:0,value:0});x.n++;
    if(r.status==='collected'){x.collected++;x.value+=(+r.price||0)*r.qty}else if(r.status==='cancelled')x.cancelled++;else x.open++});
  return Object.values(map).filter(x=>isAdmin()||x.id===S.empId).sort((a,b)=>b.n-a.n);
}
function bkReport(){
  const rows=bkSummary(),all=rows.reduce((t,x)=>({n:t.n+x.n,collected:t.collected+x.collected,open:t.open+x.open,cancelled:t.cancelled+x.cancelled,value:t.value+x.value}),{n:0,collected:0,open:0,cancelled:0,value:0});
  return html`<div class="card"><div class="hd"><h3>${L('Requirements by employee','কর্মীভিত্তিক রিকোয়ারমেন্ট')}</h3><input type="month" id="bk-month" value="${monthOf()}" style="width:170px"></div>
   <div class="kpis"><div class="kpi"><div class="l">${L('Taken','মোট')}</div><div class="v">${all.n}</div></div><div class="kpi"><div class="l">${stName('collected')}</div><div class="v">${all.collected}</div><div class="s">${taka(all.value)}</div></div><div class="kpi"><div class="l">${L('Open','চলমান')}</div><div class="v">${all.open}</div></div><div class="kpi"><div class="l">${stName('cancelled')}</div><div class="v">${all.cancelled}</div></div></div>
   ${rows.length?html`<div class="tw"><table><thead><tr><th>${L('Employee','কর্মী')}</th><th class="r">${L('Taken','মোট')}</th><th class="r">${L('Collected','সংগ্রহ')}</th><th class="r">${L('Open','চলমান')}</th><th class="r">${L('Cancelled','বাতিল')}</th><th class="r">${L('Sold value','বিক্রয় মূল্য')}</th></tr></thead><tbody>${rows.map(x=>html`<tr><td>${x.name}</td><td class="r num">${x.n}</td><td class="r num">${x.collected}</td><td class="r num">${x.open}</td><td class="r num">${x.cancelled}</td><td class="r num">${taka(x.value)}</td></tr>`)}</tbody></table></div>`:html`<div class="empty">${L('No requirement in this month.','এই মাসে কোনো রিকোয়ারমেন্ট নেই।')}</div>`}
   <div class="row" style="margin-top:10px"><button class="btn pri" data-act="bkXlsx" ${rows.length&&!S.busy?'':'disabled'}>${L('Download Excel','Excel ডাউনলোড')}</button></div></div>`;
}

/* ---- stock tab ---- */
function stockSearch(){
  const K=S.stk,q=S.bk.sq.trim().toUpperCase();if(!q||!K.idx)return '';
  const one=K.idx.codes.get(q);let list=one?K.idx.styles.get(one.style).filter(x=>x.color===one.color):[];
  if(!one&&q.length>=4)for(const [style,l] of K.idx.styles){if(String(style).toUpperCase().includes(q))list=list.concat(l);if(list.length>400)break}
  list=list.filter(x=>x.bal>0||one).sort((a,b)=>String(a.style).localeCompare(b.style)||a.color.localeCompare(b.color)||sizeOrder(a.size)-sizeOrder(b.size));
  return list.length?html`<div class="tw"><table><thead><tr><th>${L('Barcode','বারকোড')}</th><th>${L('Style / Category','স্টাইল / ক্যাটাগরি')}</th><th>${L('Color','রং')}</th><th>${L('Size','সাইজ')}</th><th class="r">${L('Stock','স্টক')}</th><th class="r">MRP</th></tr></thead><tbody>${list.slice(0,200).map(x=>html`<tr><td>${x.bc===q?html`<b>${x.bc}</b>`:x.bc}</td><td>${x.style}<div class="small muted">${x.cat}</div></td><td>${x.color}</td><td>${x.size}</td><td class="r num">${x.bal}</td><td class="r num">${x.mrp}</td></tr>`)}</tbody></table></div>`
    :html`<div class="empty">${L('Nothing found. Type a full barcode, or part of a style code.','কিছু পাওয়া যায়নি। পুরো বারকোড বা স্টাইল কোডের অংশ লিখুন।')}</div>`;
}
function bkStock(){
  const K=S.stk,m=K.meta;
  return html`${isAdmin()?html`<div class="card"><h3>${L('Update stock','স্টক আপডেট')}</h3><p class="small muted" style="margin:0 0 8px">${L('Choose the stock report Excel file from your software. Cost price is not uploaded.','সফটওয়্যার থেকে নামানো স্টক রিপোর্ট এক্সেল ফাইলটি বাছুন। ক্রয়মূল্য আপলোড হয় না।')}</p><input id="bk-stockfile" type="file" accept=".xlsx,.xls,.csv" ${S.busy?'disabled':''}>${S.busy?html`<div class="note">${S.busy}</div>`:''}</div>`:''}
   <div class="card"><h3>${L('Our stock','আমাদের স্টক')}</h3>${m?html`<p class="small muted" style="margin:0 0 8px">${L('Updated','আপডেট')}: <b>${lcWhen(m.at)}</b> · ${fmt(m.inStock)} ${L('barcodes in stock','বারকোডে স্টক আছে')} · ${fmt(m.qty)} ${L('pieces','পিস')}</p>`:html`<div class="empty">${L('No stock has been uploaded yet.','এখনো স্টক আপলোড হয়নি।')}</div>`}
   ${K.loading?html`<div class="note">${L('Loading the stock list…','স্টক লিস্ট লোড হচ্ছে…')}</div>`:''}${K.err?html`<div class="note bad">${K.err} <button class="btn sm" data-act="bkRetry">${L('Try again','আবার চেষ্টা')}</button></div>`:''}
   ${m?html`<input id="bk-sq" value="${S.bk.sq}" placeholder="${L('Barcode or style code, then Enter','বারকোড বা স্টাইল কোড লিখে Enter')}" style="width:100%;margin-bottom:8px">${stockSearch()}`:''}</div>`;
}

/* ---- settings ---- */
function bkSettings(){
  const c=bkCfg(),f=(k,l,type='text')=>html`<div class="f"><label for="bs-${k}">${l}</label><input id="bs-${k}" class="bsf" data-k="${k}" type="${type}" value="${c[k]}"></div>`;
  return html`<div class="card"><h3>${L('Slip details','স্লিপের তথ্য')}</h3><div class="form">${f('brand',L('Name on slip','স্লিপে নাম'))}${f('own',L('Our outlet name','আমাদের আউটলেট'))}${f('address',L('Address','ঠিকানা'))}${f('phone',L('Contact number','যোগাযোগ নম্বর'))}${f('extra',L('Other numbers','অন্যান্য নম্বর'))}${f('startSl',L('First slip number','প্রথম স্লিপ নম্বর'),'number')}</div></div>
   <div class="card"><h3>${L('Rules','নিয়ম')}</h3><div class="form">${f('leadDays',L('Usual delivery days','সাধারণত কত দিনে আসে'),'number')}${f('pickupDays',L('Days the customer gets to collect','কাস্টমার সংগ্রহের সময় (দিন)'),'number')}${f('target',L('Monthly requirement target per employee (for 5 marks)','প্রতি কর্মীর মাসিক টার্গেট (৫ নম্বরের জন্য)'),'number')}
    <div class="f"><label for="bs-basis">${L('What counts for marks','নম্বরে কোনটি গোনা হবে')}</label><select id="bs-basis" class="bsf" data-k="basis"><option value="all" ${c.basis==='all'?'selected':''}>${L('Every requirement not cancelled','বাতিল ছাড়া সব রিকোয়ারমেন্ট')}</option><option value="collected" ${c.basis==='collected'?'selected':''}>${L('Only collected by the customer','শুধু কাস্টমার সংগ্রহ করলে')}</option></select></div></div></div>
   <div class="card"><h3>${L('Outlets','আউটলেট')}</h3><p class="small muted" style="margin:0 0 6px">${L('One outlet on a line: ISD or OSD | name | WhatsApp number (optional). Add a line for a new outlet.','প্রতি লাইনে একটি আউটলেট: ISD বা OSD | নাম | হোয়াটসঅ্যাপ নম্বর (ঐচ্ছিক)। নতুন আউটলেটের জন্য নতুন লাইন দিন।')}</p>
    <textarea id="bs-outlets" style="min-height:300px;width:100%">${c.outlets.map(o=>`${o.type} | ${o.name} | ${o.phone||''}`).join('\n')}</textarea>
    <div style="margin-top:10px"><button class="btn pri" data-act="bkSaveCfg">${L('Save settings','সেটিংস সেভ')}</button></div></div>`;
}
function viewBooking(){
  if(!S.reqsLoaded)return html`<div class="card"><div class="empty">${L('Loading…','লোড হচ্ছে…')}</div></div>`;
  const tabs=[['list',L('Bookings','বুকিং তালিকা')],['new',L('New','নতুন বুকিং')],['stock',L('Stock','স্টক')],['report',L('Report','রিপোর্ট')],...(isAdmin()?[['set',L('Settings','সেটিংস')]]:[])];
  const tab=tabs.some(t=>t[0]===S.bk.tab)?S.bk.tab:'list';
  if((tab==='new'||tab==='stock')&&S.stk.meta&&S.stk.v!==S.stk.meta.v)setTimeout(ensureStock,0);
  return html`<div class="sub">${tabs.map(([k,l])=>html`<button class="${tab===k?'on':''}" data-act="bkTab" data-arg="${k}">${l}</button>`)}</div>${({list:bkList,new:bkForm,stock:bkStock,report:bkReport,set:bkSettings})[tab]()}`;
}

/* ---- saving ---- */
async function bkWrite(){
  const d=S.bk.draft,c=bkCfg(),emp=S.role==='emp'?S.empId:d.empId,phone=phoneNorm(d.phone),bc=d.barcode.trim().toUpperCase(),qty=Math.round(+d.qty);
  const bad=(en,bn)=>{toast(L(en,bn),true)};
  if(!bc&&!d.style.trim()&&!d.category.trim())return bad('Enter the barcode, or the product details.','বারকোড বা পণ্যের তথ্য দিন।');
  if(!(qty>0))return bad('Enter the quantity.','পরিমাণ দিন।');
  if(!d.source)return bad('Choose where the product will come from.','পণ্য কোথা থেকে আসবে বাছুন।');
  if(!d.name.trim())return bad('Enter the customer name.','কাস্টমারের নাম দিন।');
  if(!/^01\d{9}$/.test(phone))return bad('Enter an 11-digit mobile number.','১১ সংখ্যার মোবাইল নম্বর দিন।');
  if(!emp)return bad('Choose the employee.','কর্মী বাছুন।');
  const own=d.source===OWN,date=d.date||addDays(todayISO(),own?c.pickupDays:c.leadDays),now=new Date().toISOString(),id=uid(),st=S.staff[emp]||{name:emp};
  S.busy='x';schedule();
  const ok=await guard(async()=>{
    const all=await S.db.collection('req').get();let sl=(+c.startSl||1)-1;all.docs.forEach(x=>{sl=Math.max(sl,+x.data().sl||0)});
    const rec={sl:sl+1,at:now,date:todayISO(),name:d.name.trim(),phone,barcode:bc,style:d.style.trim(),category:d.category.trim(),color:d.color.trim(),size:d.size.trim(),qty,price:+d.price||0,
      empId:emp,empName:st.name,source:d.source,expected:own?todayISO():date,deadline:own?date:'',note:d.note.trim(),hasPhoto:!!d.photo,status:own?'informed':'requested',
      history:[{at:now,st:own?'informed':'requested',by:actorName(),note:own?L('Booked from our stock','আমাদের স্টক থেকে বুকিং রাখা হলো'):d.source}]};
    if(d.photo){await S.db.doc('reqphoto/'+id).set({img:d.photo});S.bk.photo[id]=d.photo}
    await S.db.doc('req/'+id).set(rec);S.reqs=S.reqs.filter(x=>x.id!==id).concat(Object.assign({id},rec));return true});
  S.busy=null;
  if(ok){S.bk.draft=null;S.bk.tab='list';S.bk.f='open';S.bk.note=S.bk.date=S.bk.source=S.bk.invoice='';S.modal={kind:'bkView',id,isNew:true}}
  schedule();
}
async function bkChange(to){
  const r=curReq();if(!r)return;const F=S.bk,note=F.note.trim();
  if(to==='note'&&!note){toast(L('Write the note first.','আগে নোট লিখুন।'),true);return}
  if(to==='extend'&&!F.date){toast(L('Choose the new last day.','নতুন শেষ তারিখ দিন।'),true);return}
  if(to==='source'&&!F.source){toast(L('Choose the new outlet.','নতুন আউটলেট বাছুন।'),true);return}
  if(to==='cancelled'&&!confirm(L('Cancel this booking?','বুকিংটি বাতিল করবেন?')))return;
  await guard(async()=>{
    const ref=S.db.doc('req/'+r.id),cur=await ref.fresh();if(!cur.exists)throw new Error(L('This record no longer exists.','রেকর্ডটি আর নেই।'));
    const d=cur.data();if(d.status!==r.status){S.reqs=S.reqs.map(x=>x.id===r.id?Object.assign({id:r.id},d):x);throw new Error(L('Someone else just updated this. Please look again.','অন্য কেউ এইমাত্র আপডেট করেছেন। আবার দেখুন।'))}
    const h={at:new Date().toISOString(),st:to,by:actorName(),note};
    if(to==='extend'){d.deadline=F.date;h.note=dLabelY(F.date)+(note?' · '+note:'')}
    else if(to==='source'){d.source=F.source;d.status='requested';d.expected=addDays(todayISO(),bkCfg().leadDays);h.note=F.source+(note?' · '+note:'')}
    else if(to==='reopen'){d.status=d.source===OWN?'received':'requested';d.expected=addDays(todayISO(),bkCfg().leadDays);h.st=d.status}
    else if(to!=='note'){d.status=to;if(to==='informed'){d.deadline=addDays(todayISO(),bkCfg().pickupDays)}if(to==='collected'){d.collectedAt=h.at;if(F.invoice.trim()){d.invoice=F.invoice.trim();h.note=`Invoice ${d.invoice}`+(note?' · '+note:'')}}}
    d.history.push(h);await ref.set(d);S.reqs=S.reqs.map(x=>x.id===r.id?Object.assign({id:r.id},d):x);F.note=F.date=F.source=F.invoice='';
  },L('Updated.','আপডেট হয়েছে।'));
  schedule();
}
async function bkXlsxFile(){
  await loadLib(LIB.excel);const wb=new ExcelJS.Workbook();wb.creator=cfg().outlet;
  const sheet=(name,cols,rows)=>{const ws=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]});ws.columns=cols.map(c=>({width:c[1]}));ws.getRow(1).values=cols.map(c=>c[0]);ws.getRow(1).eachCell(headFill);rows.forEach((r,i)=>ws.getRow(i+2).values=r)};
  const list=bkMonthRows().filter(r=>isAdmin()||r.empId===S.empId).sort((a,b)=>a.sl-b.sl);
  sheet('Requirements',[['SL NO',7],['DATE',12],['BARCODE',11],['CATEGORY',28],['STYLE CODE',24],['COLOR',14],['SIZE',7],['QTY',6],['PRICE',8],['CUSTOMER NAME',20],['MOBILE NUMBER',15],['EMPLOYEE NAME',22],['RECEIVED FROM',22],['DELIVERY DATE',13],['STATUS',24],['COLLECT BY',12],['INVOICE',14],['HISTORY',70]],
    list.map(r=>[r.sl,dLabelY(r.date),r.barcode,r.category,r.style,r.color,r.size,r.qty,r.price,r.name,r.phone,r.empName,r.source===OWN?bkCfg().own:r.source,r.expected?dLabelY(r.expected):'',BK_ST[r.status][1],r.deadline?dLabelY(r.deadline):'',r.invoice||'',r.history.map(h=>`${lcWhen(h.at)} ${h.st} ${h.by} ${h.note||''}`).join(' | ')]));
  sheet('Employee summary',[['EMPLOYEE',26],['ID',10],['TAKEN',8],['COLLECTED',11],['OPEN',8],['CANCELLED',11],['SOLD VALUE',12]],bkSummary().map(x=>[x.name,x.id,x.n,x.collected,x.open,x.cancelled,x.value]));
  return wb.xlsx.writeBuffer();
}
Object.assign(A,{
  bkTab(a){S.bk.tab=a;schedule()},
  bkFilter(a){S.bk.f=a;schedule()},
  bkSize(a){const o=S.stk.idx&&S.stk.idx.codes.get(a);if(o)bkPick(o);schedule()},
  bkRetry(){S.stk.failed=null;S.stk.err='';ensureStock()},
  bkReset(){S.bk.draft=null;schedule()},
  bkNoPhoto(){S.bk.draft.photo='';schedule()},
  bkSave(){if(!S.busy)return bkWrite()},
  bkView(a){S.bk.note=S.bk.date=S.bk.source=S.bk.invoice='';S.modal={kind:'bkView',id:a};schedule()},
  bkStatus(a){return bkChange(a)},
  async bkPhoto(a){await guard(async()=>{const p=await S.db.doc('reqphoto/'+a).get();const img=p.exists?p.data().img:'';if(!/^data:image\//.test(img))throw new Error(L('Photo not found.','ছবি পাওয়া যায়নি।'));S.bk.photo[a]=img});schedule()},
  bkCopyPhone(a){const r=S.reqs.find(x=>x.id===a);if(r)copyText(r.phone,L('Number copied.','নম্বর কপি হয়েছে।'))},
  bkCopySlip(){const r=curReq();if(r)copyText(slipText(r),L('Slip copied.','স্লিপ কপি হয়েছে।'))},
  bkCopyReq(){const r=curReq();if(r)copyText(outletText(r),L('Message copied.','মেসেজ কপি হয়েছে।'))},
  async bkImage(){const r=curReq();if(!r)return;const blob=await new Promise(res=>slipCanvas(r).toBlob(res,'image/png')),name=`Slip_${r.sl}.png`;
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e.name==='AbortError')return}}
    await saveFile(name,blob)},
  async bkDelete(){const r=curReq();if(!r||!isAdmin()||!confirm(L('Delete this record permanently?','রেকর্ডটি স্থায়ীভাবে মুছবেন?')))return;
    await guard(async()=>{await S.db.doc('req/'+r.id).delete();if(r.hasPhoto)await S.db.doc('reqphoto/'+r.id).delete();S.reqs=S.reqs.filter(x=>x.id!==r.id);S.modal=null},L('Deleted.','মোছা হয়েছে।'));schedule()},
  async bkXlsx(){S.busy='x';schedule();await guard(async()=>saveFile(`Requirements_${monthOf()}.xlsx`,await bkXlsxFile()));S.busy=null;schedule()},
  async bkSaveCfg(){const v={};$$('.bsf').forEach(i=>v[i.dataset.k]=i.type==='number'?Math.max(i.dataset.k==='pickupDays'||i.dataset.k==='leadDays'?0:1,Math.round(+i.value||0)):i.value.trim());
    const seen={};v.outlets=$('#bs-outlets').value.split('\n').map(l=>{const p=l.split('|').map(x=>x.trim());return p.length>1&&p[1]?{type:p[0].toUpperCase()==='ISD'?'ISD':'OSD',name:p[1].toUpperCase(),phone:p[2]||''}:null}).filter(o=>o&&!seen[o.name]&&(seen[o.name]=1));
    if(!v.outlets.length){toast(L('Keep at least one outlet, written as ISD | NAME','অন্তত একটি আউটলেট রাখুন: ISD | NAME'),true);return}
    if(await guard(async()=>{await S.db.doc('reqcfg/main').set(v);return true},L('Saved.','সেভ হয়েছে।')))S.bkCfg=v;schedule()}
});
/* typed values live in state, so a background refresh cannot wipe them */
function bkCapture(e){
  const t=e.target;if(!t.classList)return;
  if(t.classList.contains('bkm'))S.bk[t.dataset.k]=t.value;
  if(t.classList.contains('bkf')&&S.bk.draft){const d=S.bk.draft,k=t.dataset.k;
    if(k==='barcode'){const v=t.value.trim().toUpperCase();if(v===d.barcode)return;d.barcode=v;const o=S.stk.idx&&S.stk.idx.codes.get(v);
      if(o){bkPick(o);setTimeout(bkRender,0)}else if(e.type==='change')setTimeout(bkRender,0)}
    else{d[k]=t.value;if(k==='source'&&e.type==='change'){d.date='';setTimeout(bkRender,0)}}}
}
document.addEventListener('input',bkCapture);document.addEventListener('change',bkCapture);
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='bk-q'){S.bk.q=t.value;t.blur();schedule()}
  else if(t.id==='bk-sq'){S.bk.sq=t.value;t.blur();schedule()}
  else if(t.id==='bk-mine'){S.bk.mine=t.checked;schedule()}
  else if(t.id==='bk-month'&&t.value){S.bk.month=t.value;t.blur();schedule()}
  else if(t.id==='bk-stockfile'){const f=t.files[0];t.value='';uploadStock(f)}
  else if(t.id==='bk-file'){const f=t.files[0];if(!f||!S.bk.draft)return;
    try{const img=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const k=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.7))};im.onerror=rej;im.src=u});
      S.bk.draft.photo=img;bkRender()}catch(x){toast(L('That picture could not be read.','ছবিটি পড়া যায়নি।'),true)}}
});

function subscribeBooking(){
  const fail=e=>{console.error(e)};
  S.db.doc('reqcfg/main').onSnapshot(s=>{S.bkCfg=s.exists?s.data():null;schedule()},fail);
  S.db.doc('stockmeta/main').onSnapshot(s=>{S.stk.meta=s.exists?s.data():null;schedule()},fail);
  S.db.collection('req').onSnapshot(q=>{S.reqs=q.docs.map(d=>Object.assign({id:d.id},d.data()));S.reqsLoaded=true;schedule()},fail);
}
