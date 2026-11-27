// @ts-nocheck
// Verbatim domain services from user-uploaded Didban v20; CommonJS export stubs omitted.

// SOURCE: jalali.js
/* Calendar conversion uses the browser's Persian calendar, including leap years. */
var V8DateD = (() => {
 const latin=s=>String(s??'').replace(/[۰-۹٠-٩]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.includes(c)?'۰۱۲۳۴۵۶۷۸۹'.indexOf(c):'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
 const fmt=new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'});
 const parts=date=>{const p=Object.fromEntries(fmt.formatToParts(date).map(x=>[x.type,x.value]));return [+p.year,+p.month,+p.day];};
 const isoDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const d=new Date(s+'T12:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;};
 const format=(s,persian=true)=>{if(!s)return '';const raw=String(s).slice(0,10);if(!isoDate(raw))return String(s);const p=parts(new Date(raw+'T12:00:00Z'));const result=p[0]+'/'+String(p[1]).padStart(2,'0')+'/'+String(p[2]).padStart(2,'0');return persian?result.replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]):result;};
 const cache=new Map();
 function parse(value){const s=latin(value).trim().replace(/[.\-]/g,'/');if(!s)return '';const p=s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);if(!p)throw Error('تاریخ را به صورت ۱۴۰۵/۰۸/۰۱ وارد کنید.');const y=+p[1],m=+p[2],d=+p[3];
  if(y>=1800){const out=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');if(isoDate(out))return out;throw Error('تاریخ معتبر نیست.');}
  if(y<1000||y>1799||m<1||m>12||d<1||d>31)throw Error('تاریخ شمسی معتبر نیست.');const key=y*10000+m*100+d;if(cache.has(key))return cache.get(key);
  let lo=Math.floor(Date.UTC(y+620,0,1)/86400000),hi=Math.floor(Date.UTC(y+623,0,1)/86400000);
  while(lo<=hi){const mid=Math.floor((lo+hi)/2),q=parts(new Date(mid*86400000+43200000)),n=q[0]*10000+q[1]*100+q[2];if(n===key){const out=new Date(mid*86400000).toISOString().slice(0,10);cache.set(key,out);return out;}if(n<key)lo=mid+1;else hi=mid-1;}throw Error('این روز در تقویم شمسی وجود ندارد.');
 }
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const days=(a,b)=>(Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000;
 const print=value=>String(value??'').replace(/\b(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::[\d.]+)?Z?)?\b/g,(all,date)=>isoDate(date)?format(date):all);
 return {latin,parts,isoDate,format,parse,today,days,print};
})();

// SOURCE: minimal-domain.js
/* Minimal, deterministic domain services; no browser, storage, or UI dependencies. */
var V8D=(()=>{
 const num=v=>v===''||v===null||v===undefined||(typeof v==='string'&&!v.trim())||typeof v==='boolean'||!Number.isFinite(Number(V8DateD.latin(v).replace(/[,٬]/g,'').replace('٫','.').trim()))?null:Number(V8DateD.latin(v).replace(/[,٬]/g,'').replace('٫','.').trim());
 const clamp=v=>Math.max(0,Math.min(100,v)),mean=vals=>{const xs=vals.map(num).filter(x=>x!==null);return xs.length?xs.reduce((s,v)=>s+v,0)/xs.length:null;};
 const diff=(a,b)=>num(a)===null||num(b)===null?null:num(a)-num(b);
 const human=v=>num(v)===null?'ثبت نشده':num(v)===0?'۰ دقیقه':v<0?'−'+human(-v):v%1440===0?(v/1440)+' روز':v>=60?Math.floor(v/60)+' ساعت'+(v%60?' و '+(v%60)+' دقیقه':''):v+' دقیقه';
 const categories=[['operational','عملیاتی'],['financial','مالی'],['legal','قانونی و مقرراتی'],['customer','مشتری و اعتبار'],['hse','ایمنی، سلامت و محیط‌زیست']];
 const times=[60,240,480,1440,4320,10080];
 const defaults=type=>({version:2,revision:0,records:type==='rtp'?{projects:[],activities:[],payments:[]}:{assessments:[]},settings:type==='bcms'?{threshold:4}:{},audit:[]});
 const projectStatuses=[['none','اقدامی نشده'],['planned','برنامه‌ریزی شده'],['active','در حال اجرا'],['paused','متوقف شده'],['effective','تکمیل و اثربخشی تأیید شده']];
 const activityStatuses=[['none','اقدامی نشده'],['planned','برنامه‌ریزی شده'],['active','در حال اجرا'],['paused','متوقف شده'],['completed','تکمیل شده']];
 const strategies=[['avoid','اجتناب — Avoid'],['mitigate','کاهش — Mitigate'],['accept','پذیرش — Accept'],['transfer','انتقال — Transfer']];
 const effective=p=>num(p.progress)===100&&p.effectiveness==='effective'&&(!!p.evidence?.trim()||!!p.attachments?.length);
 const closureReady=p=>effective(p)&&!!p.residualRisk?.trim()&&p.ownerConfirmed===true&&!!p.owner?.trim()&&p.confirmedBy?.trim()===p.owner.trim();
 const closed=p=>p.closed===true&&closureReady(p);
 const delayed=(p,today)=>!!p.due&&V8DateD.days(p.due,today)<0&&num(p.progress)!==100;
 function rtpMetrics(state,today){const p=state.records.projects,a=state.records.activities,progress=mean(p.map(x=>x.progress));const schedule=mean(p.map(x=>{if(!x.start||!x.due||num(x.progress)===null)return null;const span=Math.max(1,V8DateD.days(x.due,x.start)),planned=clamp(V8DateD.days(today,x.start)/span*100);return planned===0?100:clamp(x.progress/planned*100);}));const completion=a.length?a.filter(x=>num(x.progress)===100).length/a.length*100:null,eff=p.length?p.filter(effective).length/p.length*100:null,closing=p.length?p.filter(closed).length/p.length*100:null;return {total:p.length,active:p.filter(x=>['planned','active'].includes(x.status)&&!closed(x)).length,delayed:p.filter(x=>delayed(x,today)).length,progress,closed:p.filter(closed).length,radar:[progress,schedule,completion,eff,closing],coverage:[progress,schedule,completion,eff,closing].filter(x=>x!==null).length/5*100};}
 function mtpd(impacts,threshold=4){for(const t of times)for(const [id,name]of categories){const v=num(impacts?.[id]?.[t]);if(v!==null&&v>=threshold)return {minutes:t,category:id,name,score:v};}return {minutes:null,category:null,name:''};}
 function mbco(normal,minimum){return num(normal)>0&&num(minimum)!==null?num(minimum)/num(normal)*100:null;}
 function evaluateExercise(b){const test=(v,t,min=false)=>num(v)===null||num(t)===null?'not-tested':(min?num(v)>=num(t):num(v)<=num(t))?'pass':'fail';
  if(b.bcp!=='yes'||!b.tested)return {rto:'not-tested',rpo:b.rpoNA?'na':'not-tested',mbco:'not-tested',overall:'not-tested'};
  const rto=test(b.actualRto,b.rto),rpo=b.rpoNA?'na':test(b.actualRpo,b.rpo),capacity=test(b.actualCapacity,mbco(b.normalCapacity,b.minimumCapacity),true),states=[rto,rpo,capacity].filter(x=>x!=='na');
  const overall=b.testResult==='fail'||states.includes('fail')?'fail':b.testResult==='partial'?'partial':!b.testDate||states.includes('not-tested')||b.testResult!=='pass'?'not-tested':'pass';return {rto,rpo,mbco:capacity,overall};
 }
 const review=(date,today)=>!date?'unknown':V8DateD.days(date,today)<0?'overdue':'current';
 function biaResult(b,today){const m=mtpd(b.impacts,b.threshold??4),capacity=mbco(b.normalCapacity,b.minimumCapacity),rtoGap=diff(b.currentRto,b.rto),rpoGap=b.rpoNA?null:diff(b.currentRpo,b.rpo),mbcoGap=diff(b.emergencyCapacity,capacity),exercise=evaluateExercise(b),critical=[],improve=[],missing=[];
  if(m.minutes!==null&&num(b.rto)!==null&&b.rto>=m.minutes)critical.push('RTO باید پیش از MTPD باشد.');if(rtoGap>0)critical.push('شکاف RTO: '+human(rtoGap));if(rpoGap>0)critical.push('شکاف RPO: '+human(rpoGap));if(mbcoGap!==null&&mbcoGap<0)critical.push('کمبود ظرفیت اضطراری: '+(-mbcoGap)+'٪');if(capacity>100)critical.push('حداقل ظرفیت از ظرفیت عادی بیشتر است.');if(b.bcp==='no')critical.push('برنامه BCP وجود ندارد.');if(exercise.overall==='fail')critical.push('آخرین آزمون ناموفق است.');
  if(b.bcp==='partial')improve.push('BCP ناقص است.');if(b.bcp==='yes'&&b.bcpStatus==='draft')improve.push('BCP هنوز پیش‌نویس است.');if(b.bcp==='yes'&&b.bcpStatus==='expired')improve.push('اعتبار BCP پایان یافته است.');if(review(b.nextReview,today)==='overdue')improve.push('بازنگری معوق است.');if(exercise.overall==='partial')improve.push('آخرین آزمون تاحدی موفق است.');
  const cells=categories.flatMap(([k])=>times.map(t=>num(b.impacts?.[k]?.[t])));
  if(!b.title?.trim()||!b.owner?.trim()||!b.department?.trim())missing.push('نام فعالیت، واحد و مالک را تکمیل کنید.');if(cells.some(x=>x===null))missing.push('ماتریس اثر کامل نشده است.');if(m.minutes===null)missing.push('MTPD در افق ارزیابی تعیین نشده است.');if(num(b.rto)===null||rtoGap===null)missing.push('هدف یا قابلیت بازیابی RTO ثبت نشده است.');if(!b.rpoNA&&(num(b.rpo)===null||rpoGap===null))missing.push('هدف یا قابلیت RPO ثبت نشده است.');if(capacity===null||mbcoGap===null)missing.push('ظرفیت‌های مورد نیاز و اضطراری را تکمیل کنید.');if(b.bcp!=='yes'||b.bcpStatus!=='approved')missing.push('BCP کامل و مصوب لازم است.');if(review(b.nextReview,today)==='unknown')missing.push('تاریخ بازنگری بعدی ثبت نشده است.');if(exercise.overall==='not-tested')missing.push(b.tested?'داده‌های واقعی آزمون کامل نیست.':'برنامه آزمون نشده است.');
  const status=critical.length?'critical':improve.length?'improve':missing.length?'not-tested':'ready';const result={status,reasons:critical.length?[...critical,...improve,...missing]:improve.length?[...improve,...missing]:missing.length?missing:['اهداف بازیابی محقق، BCP مصوب و آزمون موفق و بازنگری جاری است.'],mtpd:m.minutes,mtpdSource:m,mbco:capacity,rtoGap,rpoGap,mbcoGap,exercise};return typeof V10BCP==='undefined'?result:V10BCP.augmentResult(b,result);
 }
 function validateState(s,type){if(!s||s.version!==2||!Number.isInteger(s.revision)||s.revision<0||!s.records||!s.settings||!Array.isArray(s.audit))throw Error('پشتیبان با ساختار نسخهٔ مینیمال سازگار نیست.');
  const all=new Set();for(const table of Object.keys(defaults(type).records)){const rows=s.records[table];if(!Array.isArray(rows)||rows.length>5000)throw Error('تعداد یا ساختار ردیف‌ها نامعتبر است.');for(const row of rows){if(!row||typeof row.id!=='string'||!row.id||all.has(table+':'+row.id))throw Error('شناسه ردیف نامعتبر یا تکراری است.');all.add(table+':'+row.id);}}
  function walk(v,depth=0){if(depth>20)throw Error('داده بیش از حد تو در تو است.');if(v&&typeof v==='object')for(const [key,x]of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(key))throw Error('کلید نامعتبر');walk(x,depth+1);}if(typeof v==='number'&&!Number.isFinite(v))throw Error('عدد نامعتبر');if(typeof v==='string'&&v.length>3000000)throw Error('متن یا پیوست بسیار بزرگ است.');}walk(s);
  if(type==='rtp'){
   const codes=new Set();for(const p of s.records.projects){if(typeof p.title!=='string'||typeof p.code!=='string'||!p.code.trim()||codes.has(p.code.trim()))throw Error('شناسه پروژه باید یکتا باشد.');codes.add(p.code.trim());if(!projectStatuses.some(x=>x[0]===p.status)||!strategies.some(x=>x[0]===p.strategy))throw Error('وضعیت یا راهبرد پروژه نامعتبر است.');if(num(p.progress)===null||p.progress<0||p.progress>100)throw Error('پیشرفت باید بین صفر و صد باشد.');if(p.status==='effective'&&!effective(p))throw Error('تأیید اثربخشی نیازمند پیشرفت ۱۰۰٪، نتیجهٔ اثربخش و شواهد است؛ از «جزئیات / تکمیل» استفاده کنید.');if(p.closed&&!closureReady(p))throw Error('اختتام RTP نیازمند شواهد، اثربخشی، ریسک باقیمانده و تأیید مالک ریسک است.');if(p.start&&p.due&&V8DateD.days(p.due,p.start)<0)throw Error('موعد پایان پیش از تاریخ شروع است.');for(const k of ['budget','allocated'])if(p[k]!==''&&p[k]!==undefined&&(num(p[k])===null||p[k]<0))throw Error('مبلغ باید صفر یا بیشتر باشد.');}
   if(typeof V19RtpDomain!=='undefined')for(const p of s.records.projects)V19RtpDomain.validateProject(p);
   for(const a of s.records.activities){if(!s.records.projects.some(p=>p.id===a.project)||typeof a.title!=='string'||num(a.progress)===null||a.progress<0||a.progress>100||!activityStatuses.some(x=>x[0]===a.status))throw Error('اطلاعات فعالیت نامعتبر است.');}
   for(const pay of s.records.payments)if(!s.records.projects.some(p=>p.id===pay.project)||(pay.amount!==''&&(num(pay.amount)===null||pay.amount<0)))throw Error('پروژه یا مبلغ پرداخت نامعتبر است.');
  }else {if(!Number.isInteger(num(s.settings.threshold))||num(s.settings.threshold)<1||num(s.settings.threshold)>5)throw Error('آستانه باید بین ۱ و ۵ باشد.');for(const b of s.records.assessments){if(typeof V20BcmsExtras!=='undefined')V20BcmsExtras.validate(b);if(typeof V10BCP!=='undefined')V10BCP.validate(b);if(typeof b.title!=='string'||!b.impacts||num(b.threshold)<1||num(b.threshold)>5)throw Error('ساختار BIA نامعتبر است.');for(const k of ['normalCapacity','minimumCapacity','emergencyCapacity','rto','currentRto','rpo','currentRpo','actualRto','actualRpo','actualCapacity']){if(b.rpoNA&&/rpo$/i.test(k))continue;if(k.startsWith('actual')&&(b.bcp!=='yes'||!b.tested))continue;const v=b[k];if(v!==undefined&&v!==''&&(num(v)===null||num(v)<0))throw Error('ظرفیت و زمان باید صفر یا بیشتر باشد.');}for(const k of ['emergencyCapacity',...(b.bcp==='yes'&&b.tested?['actualCapacity']:[])])if(num(b[k])>100)throw Error('درصد ظرفیت باید حداکثر صد باشد.');if(!Number.isInteger(num(b.threshold)))throw Error('آستانه باید عدد صحیح باشد.');if(!['','yes','partial','no'].includes(b.bcp)||!['','approved','draft','expired'].includes(b.bcpStatus)||!['','pass','partial','fail'].includes(b.testResult)||typeof b.tested!=='boolean'||typeof b.rpoNA!=='boolean')throw Error('وضعیت ارزیابی معتبر نیست.');for(const [k]of categories)for(const t of times){const v=b.impacts[k]?.[t];if(v!==undefined&&v!==''&&(num(v)===null||v<0||v>5||!Number.isInteger(num(v))))throw Error('امتیاز اثر باید عدد صحیح صفر تا پنج باشد.');}}}
  for(const table of Object.values(s.records))for(const row of table)for(const k of ['start','due','allocationDate','assessedAt','lastReview','nextReview','bcpReview','testDate'])if(row[k]&&!V8DateD.isoDate(row[k]))throw Error('تاریخ معتبر نیست.');
  return s;
 }
 function parseTsv(text){const rows=[];let row=[],cell='',quoted=false;const s=String(text).replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==='')quoted=!quoted;else cell+=c;}else if(c==='\t'&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=c;}if(quoted)throw Error('علامت نقل‌قول در دادهٔ ورودی کامل نیست.');if(cell!==''||row.length){row.push(cell);rows.push(row);}while(rows.length&&rows.at(-1).every(c=>c===''))rows.pop();if(rows.length>2000||rows.some(r=>r.length>100))throw Error('حداکثر ۲۰۰۰ ردیف و ۱۰۰ ستون مجاز است.');return rows;}
 const toTsv=rows=>rows.map(r=>r.map(v=>/[\t\r\n"]/.test(String(v??''))?'"'+String(v??'').replace(/"/g,'""')+'"':String(v??'')).join('\t')).join('\r\n');
 return {num,clamp,mean,diff,human,categories,times,defaults,projectStatuses,activityStatuses,strategies,effective,closureReady,closed,delayed,rtpMetrics,mtpd,mbco,evaluateExercise,review,biaResult,validateState,parseTsv,toTsv};
})();
var V7D={...V8D,validState:V8D.validateState};

// SOURCE: bcms-recovery.js
/* Recovery planning/test data are independent; time values are elapsed minutes from T0. */
var V10BCP=(()=>{
 const n=v=>V8D.num(v),has=v=>n(v)!==null,active=b=>b.bcp==='yes'&&b.tested===true;
 const names={target:'هدف طرح / Plan Target',current:'قابلیت فعلی / Current Capability',actual:'نتیجهٔ واقعی آزمون / Test Result'};
 const stageKeys={target:'targetRecoverySteps',current:'currentRecoverySteps',actual:'recoverySteps'};
 function validate(b){
  if(b.scenario!==undefined&&typeof b.scenario!=='string')throw Error('شرح سناریوی KDS معتبر نیست.');
  const times=['wrt','currentWrt','rto','currentRto','rpo','currentRpo',...(!b.rpoNA?['lastBackupAge']:[]),...(active(b)?['actualWrt','actualRto','actualRpo']:[])];
  for(const k of times){if(b.rpoNA&&/rpo$/i.test(k))continue;if(b[k]!==undefined&&b[k]!==''&&(!has(b[k])||n(b[k])<0))throw Error('زمان بازیابی، RPO و زمان پشتیبان باید صفر یا بیشتر باشد.');}
  for(const k of ['disruptionCapacity','emergencyCapacity',...(active(b)?['actualCapacity']:[])])if(b[k]!==undefined&&b[k]!==''&&(!has(b[k])||n(b[k])<0||n(b[k])>100))throw Error('درصد ظرفیت باید بین صفر و صد باشد.');
  for(const k of ['normalCapacity','minimumCapacity'])if(b[k]!==undefined&&b[k]!==''&&(!has(b[k])||n(b[k])<0))throw Error('ظرفیت نباید منفی یا نامعتبر باشد.');
  if(n(b.normalCapacity)>0&&n(b.minimumCapacity)>n(b.normalCapacity))throw Error('حداقل ظرفیت نباید از ظرفیت عادی بیشتر باشد.');
  for(const key of ['targetRecoverySteps','currentRecoverySteps',...(active(b)?['recoverySteps']:[])]){
   const rows=b[key];if(rows===undefined)continue;if(!Array.isArray(rows)||rows.length>20)throw Error('حداکثر ۲۰ مرحله برای هر منبع بازیابی مجاز است.');
   const ids=new Set();let time=-1,capacity=-1;
   for(const row of rows){if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||typeof row.title!=='string')throw Error('شناسه یا عنوان مرحلهٔ بازیابی معتبر نیست.');ids.add(row.id);
    for(const k of ['minutes','capacity'])if(row[k]!==undefined&&row[k]!==''&&(!has(row[k])||n(row[k])<0))throw Error('زمان و ظرفیت مرحله باید صفر یا بیشتر باشد.');
    if(has(row.capacity)&&n(row.capacity)>100)throw Error('ظرفیت مرحله نباید از صد درصد بیشتر باشد.');
    if(has(row.minutes)&&has(row.capacity)){if(n(row.minutes)<=time)throw Error('زمان مراحل باید به‌ترتیب صعودی و بدون تکرار باشد.');if(n(row.capacity)<capacity)throw Error('ظرفیت مراحل باید ثابت یا افزایشی باشد.');time=n(row.minutes);capacity=n(row.capacity);}
   }
  }return b;
 }
 function evaluate(b,base){
  const tested=active(b),mtpd=n(base.mtpd),mbco=n(base.mbco),initial=n(b.disruptionCapacity),backupAge=b.rpoNA?null:n(b.lastBackupAge),critical=[],missing=[],warnings=[];
  const defs={target:{rto:n(b.rto),rpo:b.rpoNA?null:n(b.rpo),capacity:mbco,wrt:n(b.wrt)},current:{rto:n(b.currentRto),rpo:b.rpoNA?null:n(b.currentRpo),capacity:n(b.emergencyCapacity),wrt:n(b.currentWrt)},actual:{rto:tested?n(b.actualRto):null,rpo:tested&&!b.rpoNA?n(b.actualRpo):null,capacity:tested?n(b.actualCapacity):null,wrt:tested?n(b.actualWrt):null}};
  const profiles={};let incompleteSteps=false;
  for(const [key,d]of Object.entries(defs)){
   const raw=key==='actual'&&!tested?[]:b[stageKeys[key]]||[],steps=raw.filter(s=>has(s.minutes)&&has(s.capacity)).map(s=>({id:s.id,title:s.title,minutes:n(s.minutes),capacity:n(s.capacity),kind:'stage'}));
   if(raw.some(s=>!has(s.minutes)||!has(s.capacity))){incompleteSteps=true;missing.push(names[key]+': زمان یا ظرفیت بعضی مراحل ناقص است.');}
   const resumeCapacity=key==='target'&&initial!==null&&d.capacity!==null?Math.max(initial,d.capacity):d.capacity;
   const firstFull=steps.find(s=>s.capacity===100),atResumeFull=d.rto!==null&&resumeCapacity===100?d.rto:null,fullStepTime=firstFull?.minutes??atResumeFull;
   const sum=d.rto!==null&&d.wrt!==null?d.rto+d.wrt:null,full=fullStepTime??sum,derived=d.wrt===null&&fullStepTime!==null&&d.rto!==null&&fullStepTime>=d.rto?fullStepTime-d.rto:d.wrt;
   if(full!==null&&d.rto!==null&&full<d.rto)critical.push(names[key]+': بازگشت کامل پیش از زمان بازگشت حداقل خدمت ثبت شده است.');
   if(fullStepTime!==null&&sum!==null&&fullStepTime!==sum)critical.push(names[key]+': زمان ۱۰۰٪ با RTO + WRT همخوان نیست.');
   if(initial!==null&&resumeCapacity!==null&&d.rto!==null&&resumeCapacity<initial)critical.push(names[key]+': ظرفیت بازیابی از ظرفیت پس از رخداد کمتر است.');
   for(const s of steps){if(initial!==null&&s.capacity<initial)critical.push(names[key]+': ظرفیت مرحله از ظرفیت پس از رخداد کمتر است.');
    if(d.rto!==null&&resumeCapacity!==null){if(s.minutes===d.rto&&s.capacity!==resumeCapacity)critical.push(names[key]+': ظرفیت مرحله در RTO با ظرفیت بازگشت خدمت همخوان نیست.');if(s.minutes>d.rto&&s.capacity<resumeCapacity)critical.push(names[key]+': ظرفیت مرحله پس از RTO کمتر از ظرفیت بازگشت خدمت است.');}
    if(d.rto!==null&&mbco!==null&&initial!==null&&initial<mbco&&s.minutes<d.rto&&s.capacity>=mbco)critical.push(names[key]+': مرحله قبل از RTO به MBCO رسیده است؛ زمان بازگشت خدمت را بازبینی کنید.');
    if(sum!==null&&s.minutes>sum&&s.capacity<100)critical.push(names[key]+': پس از زمان بازگشت کامل هنوز ظرفیت صد درصد محقق نشده است.');
   }
   const points=[];
   if(initial!==null){points.push({minutes:0,capacity:initial,title:'Disaster (T0)',kind:'initial'});
    if(d.rto!==null&&resumeCapacity!==null)points.push({minutes:d.rto,capacity:resumeCapacity,title:'Business Resumption',kind:'resumption'});
    for(const s of steps){const same=points.find(p=>p.minutes===s.minutes);if(!same)points.push(s);else if(same.kind!=='resumption')Object.assign(same,s);}
    if(!firstFull&&full!==null&&d.rto!==null&&resumeCapacity!==null&&!steps.some(s=>s.minutes>full)&&!points.some(p=>p.minutes===full&&p.capacity===100))points.push({minutes:full,capacity:100,title:'100% Resumption / Normal Operations',kind:'full'});
    points.sort((a,z)=>a.minutes-z.minutes);
   }
   const margin=full!==null&&mtpd!==null?mtpd-full:null;
   profiles[key]={key,name:names[key],...d,wrt:derived,wrtSource:d.wrt===null&&derived!==null?'steps':'input',points,steps,full,fullSource:fullStepTime!==null?'steps':sum!==null?'wrt':null,margin,overTolerance:margin!==null&&margin<0};
   if(margin!==null&&margin<0)critical.push(names[key]+': بازگشت کامل '+V8D.human(-margin)+' پس از MTPD است.');
  }
  if(initial===null)missing.push('ظرفیت خدمت بلافاصله پس از Disaster (T0) ثبت نشده است.');
  if(!b.scenario?.trim())missing.push('سناریوی KDS ثبت نشده است.');
  if(!b.rpoNA&&backupAge===null)missing.push('زمان Last Consistent Backup پیش از رخداد ثبت نشده است.');
  if(!b.rpoNA&&backupAge!==null&&defs.target.rpo!==null&&backupAge>defs.target.rpo)critical.push('آخرین پشتیبان از پنجرهٔ مجاز RPO عقب‌تر است.');
  if(profiles.target.wrt===null||profiles.target.full===null)missing.push('بازگشت کامل هدف با WRT یا مرحلهٔ ۱۰۰٪ مشخص نشده است.');
  if(profiles.current.wrt===null||profiles.current.full===null)missing.push('بازگشت کامل قابلیت فعلی ثبت نشده است.');
  if(tested&&profiles.actual.full===null)missing.push('بازگشت کامل آزمون با WRT واقعی یا مرحلهٔ ۱۰۰٪ ثبت نشده است.');
  if(!tested)missing.push('نتیجهٔ واقعی آزمون BCP ثبت نشده است.');
  const targetWrt=profiles.target.wrt,currentWrt=profiles.current.wrt,actualWrt=profiles.actual.wrt,wrtGap=targetWrt!==null&&currentWrt!==null?currentWrt-targetWrt:null,actualWrtGap=tested&&targetWrt!==null&&actualWrt!==null?actualWrt-targetWrt:null;
  if(wrtGap>0)critical.push('WRT قابلیت فعلی بیش از هدف است: '+V8D.human(wrtGap));if(actualWrtGap>0)critical.push('WRT واقعی آزمون بیش از هدف است.');
  return {mtpd,mbco,initial,backupAge,steps:profiles.actual.steps,incompleteSteps,profiles,critical:[...new Set(critical)],missing:[...new Set(missing)],warnings,wrtGap,actualWrtGap};
 }
 function augmentResult(b,base){
  try{validate(b);}catch(err){const safe={...b,scenario:'',disruptionCapacity:'',lastBackupAge:'',wrt:'',currentWrt:'',actualWrt:'',rto:'',currentRto:'',actualRto:'',rpo:'',currentRpo:'',actualRpo:'',actualCapacity:'',emergencyCapacity:'',targetRecoverySteps:[],currentRecoverySteps:[],recoverySteps:[]},safeBase={...base,mtpd:has(base.mtpd)&&n(base.mtpd)>=0?n(base.mtpd):null,mbco:has(base.mbco)&&n(base.mbco)>=0&&n(base.mbco)<=100?n(base.mbco):null},recovery={...evaluate(safe,safeBase),invalid:true,error:err.message,critical:[err.message]};return {...base,status:'critical',reasons:[err.message,...(base.status==='ready'?[]:base.reasons)],recovery};}
  const recovery=evaluate(b,base),status=recovery.critical.length?'critical':base.status==='ready'&&recovery.missing.length?'not-tested':base.status,reasons=[...new Set([...recovery.critical,...(base.status==='ready'?[]:base.reasons),...recovery.missing,...recovery.warnings])];return {...base,status,reasons:reasons.length?reasons:base.reasons,recovery};
 }
 return {validate,evaluate,augmentResult};
})();

// SOURCE: bcms-extras-v20.js
/* Optional additive plan data. Existing v2 records and time units remain unchanged. */
var V20BcmsExtras=(()=>{
 const contacts=['name','contactMethod','contactNumber','role','authentication','responsibilities'];
 const resources=['name','type','quantity','location','owner','notes'];
 function validate(b){for(const [key,columns] of [['emergencyContacts',contacts],['planResources',resources]]){if(b[key]===undefined)continue;if(!Array.isArray(b[key])||b[key].length>100)throw Error('حداکثر ۱۰۰ ردیف برای اطلاعات تکمیلی طرح مجاز است.');const ids=new Set();for(const row of b[key]){if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||columns.some(k=>row[k]!==undefined&&typeof row[k]!=='string'))throw Error('ساختار اطلاعات تکمیلی طرح معتبر نیست.');ids.add(row.id);}}for(const key of ['planDocuments','operatingProcedure'])if(b[key]!==undefined&&typeof b[key]!=='string')throw Error('مستندات و روش کار طرح باید متنی باشند.');return b;}
 return {contacts,resources,validate};
})();


export {V8D,V8DateD,V10BCP,V20BcmsExtras};
