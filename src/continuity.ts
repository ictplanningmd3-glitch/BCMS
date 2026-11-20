/** Adapted from uploaded ISMS v19: minimal-domain.js and bcms-recovery.js.
 * All duration fields are minutes. Null means unknown, never a passing result.
 */
import {z} from 'zod';
export const IMPACT_CATEGORIES=[['operational','عملیاتی'],['financial','مالی'],['legal','حقوقی و مقرراتی'],['customer','مشتری و اعتبار'],['hse','ایمنی، سلامت و محیط‌زیست']] as const;
export const IMPACT_MINUTES=[60,240,480,1440,4320,10080] as const;
const time=z.number().finite().nonnegative().nullable();
const percent=time.refine(v=>v===null||v<=100,'ظرفیت باید بین صفر و صد باشد');
const date=z.string().refine(v=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v),'تاریخ معتبر نیست');
const steps=z.array(z.object({id:z.string().min(1),title:z.string(),minutes:time,capacity:percent})).max(20).superRefine((rows,ctx)=>{let last=-1,capacity=-1;const ids=new Set<string>();for(const r of rows){if(ids.has(r.id))ctx.addIssue({code:'custom',message:'شناسه مرحله تکراری است'});ids.add(r.id);if(r.minutes!==null&&r.capacity!==null){if(r.minutes<=last||r.capacity<capacity)ctx.addIssue({code:'custom',message:'زمان مراحل باید صعودی و ظرفیت ثابت یا افزایشی باشد'});last=r.minutes;capacity=r.capacity}}});
export const continuitySchema=z.object({
 department:z.string(),assessedAt:date,lastReview:date,nextReview:date,threshold:z.number().int().min(1).max(5),
 impacts:z.object({operational:z.array(z.number().int().min(0).max(5).nullable()).length(6),financial:z.array(z.number().int().min(0).max(5).nullable()).length(6),legal:z.array(z.number().int().min(0).max(5).nullable()).length(6),customer:z.array(z.number().int().min(0).max(5).nullable()).length(6),hse:z.array(z.number().int().min(0).max(5).nullable()).length(6)}),
 normalCapacity:time,minimumCapacity:time,capacityUnit:z.string(),emergencyCapacity:percent,
 rto:time,currentRto:time,rpo:time,currentRpo:time,rpoNA:z.boolean(),wrt:time,currentWrt:time,
 scenario:z.string(),disruptionCapacity:percent,lastBackupAge:time,
 bcp:z.enum(['','yes','partial','no']),bcpStatus:z.enum(['','draft','approved','expired']),bcpName:z.string(),bcpOwner:z.string(),bcpReview:date,
 tested:z.boolean(),testDate:date,testType:z.enum(['tabletop','technical','functional','integrated']),testResult:z.enum(['','pass','partial','fail']),actualRto:time,actualRpo:time,actualWrt:time,actualCapacity:percent,
 targetRecoverySteps:steps,currentRecoverySteps:steps,recoverySteps:steps
}).superRefine((c,ctx)=>{if(c.normalCapacity!==null&&c.minimumCapacity!==null&&c.minimumCapacity>c.normalCapacity)ctx.addIssue({code:'custom',message:'حداقل ظرفیت نباید از ظرفیت عادی بیشتر باشد'});});
export type Continuity=z.infer<typeof continuitySchema>;
export type RecoveryStep=Continuity['recoverySteps'][number];
export const blankContinuity=():Continuity=>({department:'',assessedAt:'',lastReview:'',nextReview:'',threshold:4,impacts:{operational:Array(6).fill(null),financial:Array(6).fill(null),legal:Array(6).fill(null),customer:Array(6).fill(null),hse:Array(6).fill(null)},normalCapacity:null,minimumCapacity:null,capacityUnit:'',emergencyCapacity:null,rto:null,currentRto:null,rpo:null,currentRpo:null,rpoNA:false,wrt:null,currentWrt:null,scenario:'',disruptionCapacity:null,lastBackupAge:null,bcp:'',bcpStatus:'',bcpName:'',bcpOwner:'',bcpReview:'',tested:false,testDate:'',testType:'tabletop',testResult:'',actualRto:null,actualRpo:null,actualWrt:null,actualCapacity:null,targetRecoverySteps:[],currentRecoverySteps:[],recoverySteps:[]});
export const READINESS={ready:'آماده',critical:'بحرانی',improve:'نیازمند بهبود','not-tested':'آزمون‌نشده / ناقص'} as const;
export type Readiness=keyof typeof READINESS;
export const duration=(v:number|null)=>v===null?'ثبت نشده':new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format(v/60)+' ساعت';
export function deriveMtpd(c:Continuity){for(let i=0;i<6;i++)for(const [key,name]of IMPACT_CATEGORIES){const score=c.impacts[key][i];if(score!==null&&score>=c.threshold)return {minutes:IMPACT_MINUTES[i] as number,category:key,name,score};}return {minutes:null as number|null,category:null,name:'',score:null};}
export const deriveMbco=(normal:number|null,minimum:number|null)=>normal!==null&&normal>0&&minimum!==null?minimum/normal*100:null;
const diff=(a:number|null,b:number|null)=>a!==null&&b!==null?a-b:null;
export type RecoveryProfile={key:string;rto:number|null;rpo:number|null;capacity:number|null;wrt:number|null;full:number|null;margin:number|null;fullSource:string|null;points:{minutes:number;capacity:number;title:string}[]};
function calculate(c:Continuity,metadata:{title:string;owner:string},today:string){
 const mtpdSource=deriveMtpd(c),mtpd=mtpdSource.minutes,mbco=deriveMbco(c.normalCapacity,c.minimumCapacity),tested=c.bcp==='yes'&&c.tested;
 const critical:string[]=[],improve:string[]=[],missing:string[]=[];
 const rtoGap=diff(c.currentRto,c.rto),rpoGap=c.rpoNA?null:diff(c.currentRpo,c.rpo),capacityGap=diff(c.emergencyCapacity,mbco);
 const criterion=(actual:number|null,target:number|null,minimum=false)=>actual===null||target===null?'not-tested':(minimum?actual>=target:actual<=target)?'pass':'fail';
 const exercise={rto:tested?criterion(c.actualRto,c.rto):'not-tested',rpo:c.rpoNA?'na':tested?criterion(c.actualRpo,c.rpo):'not-tested',mbco:tested?criterion(c.actualCapacity,mbco,true):'not-tested',overall:'not-tested'};
 const states=[exercise.rto,exercise.rpo,exercise.mbco].filter(s=>s!=='na');
 if(tested)exercise.overall=c.testResult==='fail'||states.includes('fail')?'fail':c.testResult==='partial'?'partial':!c.testDate||states.includes('not-tested')||c.testResult!=='pass'?'not-tested':'pass';
 if(mtpd!==null&&c.rto!==null&&c.rto>=mtpd)critical.push('RTO باید کوتاه‌تر از MTPD باشد؛ برابری نیز بحرانی است.');
 if(rtoGap!==null&&rtoGap>0)critical.push('شکاف RTO: '+duration(rtoGap));
 if(rpoGap!==null&&rpoGap>0)critical.push('شکاف RPO: '+duration(rpoGap));
 if(capacityGap!==null&&capacityGap<0)critical.push('ظرفیت اضطراری کمتر از MBCO است.');
 if(c.bcp==='no')critical.push('برنامه BCP وجود ندارد.');if(exercise.overall==='fail')critical.push('آزمون بازیابی ناموفق است.');
 if(c.bcp==='partial')improve.push('برنامه BCP ناقص است.');if(c.bcp==='yes'&&c.bcpStatus==='draft')improve.push('برنامه BCP هنوز پیش‌نویس است.');if(c.bcp==='yes'&&c.bcpStatus==='expired')improve.push('برنامه BCP منقضی شده است.');if(c.nextReview&&c.nextReview<today)improve.push('موعد بازنگری گذشته است.');if(exercise.overall==='partial')improve.push('آزمون تاحدی موفق است.');
 if(!metadata.title.trim()||!metadata.owner.trim()||!c.department.trim())missing.push('نام فعالیت، مسئول و واحد سازمانی را تکمیل کنید.');
 if(IMPACT_CATEGORIES.some(([k])=>c.impacts[k].some(v=>v===null)))missing.push('ماتریس پنج حوزه و شش بازه زمانی کامل نشده است.');
 if(mtpd===null)missing.push('MTPD در افق ارزیابی تعیین نشده است.');
 if(c.rto===null||rtoGap===null)missing.push('هدف یا قابلیت فعلی RTO ثبت نشده است.');
 if(!c.rpoNA&&(c.rpo===null||rpoGap===null))missing.push('هدف یا قابلیت فعلی RPO ثبت نشده است.');
 if(mbco===null||capacityGap===null||!c.capacityUnit.trim())missing.push('ظرفیت عادی، حداقل ظرفیت، واحد یکسان و ظرفیت اضطراری را تکمیل کنید.');
 if(c.bcp!=='yes'||c.bcpStatus!=='approved')missing.push('برنامه BCP کامل و مصوب لازم است.');if(!c.nextReview)missing.push('تاریخ بازنگری بعدی ثبت نشده است.');if(exercise.overall==='not-tested')missing.push('آزمون موفق با تاریخ و اندازه‌گیری‌های واقعی ثبت نشده است.');
 const profiles={} as Record<'target'|'current'|'actual',RecoveryProfile>;
 const definitions=[['target','هدف طرح',c.rto,c.rpoNA?null:c.rpo,mbco,c.wrt,c.targetRecoverySteps],['current','قابلیت فعلی',c.currentRto,c.rpoNA?null:c.currentRpo,c.emergencyCapacity,c.currentWrt,c.currentRecoverySteps],['actual','نتیجه آزمون',tested?c.actualRto:null,tested&&!c.rpoNA?c.actualRpo:null,tested?c.actualCapacity:null,tested?c.actualWrt:null,tested?c.recoverySteps:[]]] as const;
 for(const [key,name,rto,rpo,capacity,wrt,raw]of definitions){
  const steps=raw.filter((s):s is RecoveryStep&{minutes:number;capacity:number}=>s.minutes!==null&&s.capacity!==null);
  if(raw.some(s=>s.minutes===null||s.capacity===null))missing.push(name+': زمان یا ظرفیت بعضی مراحل ناقص است.');
  const resumeCapacity=key==='target'&&c.disruptionCapacity!==null&&capacity!==null?Math.max(c.disruptionCapacity,capacity):capacity;
  const fullStep=steps.find(s=>s.capacity===100)?.minutes??(rto!==null&&resumeCapacity===100?rto:null);
  const sum=rto!==null&&wrt!==null?rto+wrt:null,full=fullStep??sum,derivedWrt=wrt===null&&fullStep!==null&&rto!==null&&fullStep>=rto?fullStep-rto:wrt;
  if(full!==null&&rto!==null&&full<rto)critical.push(name+': زمان بازگشت کامل قبل از بازگشت حداقل خدمت ثبت شده است.');
  if(fullStep!==null&&sum!==null&&fullStep!==sum)critical.push(name+': مرحله ۱۰۰٪ با RTO + WRT همخوان نیست.');
  if(c.disruptionCapacity!==null&&resumeCapacity!==null&&rto!==null&&resumeCapacity<c.disruptionCapacity)critical.push(name+': ظرفیت بازیابی کمتر از ظرفیت پس از رخداد است.');
  for(const step of steps){
   if(c.disruptionCapacity!==null&&step.capacity<c.disruptionCapacity)critical.push(name+': ظرفیت مرحله کمتر از ظرفیت پس از رخداد است.');
   if(rto!==null&&resumeCapacity!==null&&((step.minutes===rto&&step.capacity!==resumeCapacity)||(step.minutes>rto&&step.capacity<resumeCapacity)))critical.push(name+': ظرفیت مرحله با ظرفیت بازگشت خدمت همخوان نیست.');
   if(rto!==null&&mbco!==null&&c.disruptionCapacity!==null&&c.disruptionCapacity<mbco&&step.minutes<rto&&step.capacity>=mbco)critical.push(name+': پیش از RTO به MBCO رسیده‌اید؛ زمان بازگشت خدمت را بازبینی کنید.');
   if(sum!==null&&step.minutes>sum&&step.capacity<100)critical.push(name+': پس از زمان بازگشت کامل، ظرفیت هنوز کمتر از ۱۰۰٪ است.');
  }
  const points:RecoveryProfile['points']=[];
  if(c.disruptionCapacity!==null){points.push({minutes:0,capacity:c.disruptionCapacity,title:'رخداد T0'});if(rto!==null&&resumeCapacity!==null)points.push({minutes:rto,capacity:resumeCapacity,title:'بازگشت حداقل خدمت'});for(const step of steps)if(!points.some(p=>p.minutes===step.minutes))points.push({minutes:step.minutes,capacity:step.capacity,title:step.title});if(fullStep===null&&full!==null&&rto!==null&&resumeCapacity!==null&&!steps.some(s=>s.minutes>full)&&!points.some(p=>p.minutes===full&&p.capacity===100))points.push({minutes:full,capacity:100,title:'بازگشت کامل'});points.sort((a,b)=>a.minutes-b.minutes);}
  const margin=diff(mtpd,full);if(margin!==null&&margin<0)critical.push(name+': بازگشت کامل '+duration(-margin)+' پس از MTPD است.');
  profiles[key]={key,rto,rpo,capacity,wrt:derivedWrt,full,margin,fullSource:fullStep!==null?'steps':sum!==null?'wrt':null,points};
 }
 if(c.disruptionCapacity===null)missing.push('ظرفیت بلافاصله پس از رخداد ثبت نشده است.');if(!c.scenario.trim())missing.push('سناریوی اختلال ثبت نشده است.');
 if(!c.rpoNA&&c.lastBackupAge===null)missing.push('فاصله آخرین پشتیبان سازگار تا رخداد ثبت نشده است.');
 if(!c.rpoNA&&c.lastBackupAge!==null&&c.rpo!==null&&c.lastBackupAge>c.rpo)critical.push('آخرین پشتیبان سازگار از پنجره مجاز RPO عقب‌تر است.');
 if(profiles.target.wrt===null||profiles.target.full===null)missing.push('بازگشت کامل هدف با WRT یا مرحله ۱۰۰٪ مشخص نشده است.');
 if(profiles.current.wrt===null||profiles.current.full===null)missing.push('بازگشت کامل قابلیت فعلی مشخص نشده است.');
 if(tested&&profiles.actual.full===null)missing.push('بازگشت کامل آزمون با WRT یا مرحله ۱۰۰٪ ثبت نشده است.');
 const wrtGap=diff(profiles.current.wrt,profiles.target.wrt),actualWrtGap=tested?diff(profiles.actual.wrt,profiles.target.wrt):null;
 if(wrtGap!==null&&wrtGap>0)critical.push('WRT قابلیت فعلی بیش از هدف است.');if(actualWrtGap!==null&&actualWrtGap>0)critical.push('WRT واقعی آزمون بیش از هدف است.');
 const status:Readiness=critical.length?'critical':improve.length?'improve':missing.length?'not-tested':'ready';
 return {status,mtpd,mtpdSource,mbco,rtoGap,rpoGap,capacityGap,wrtGap,actualWrtGap,exercise,profiles,invalid:false,reasons:[...new Set([...critical,...improve,...missing])],tested};
}
export function evaluateContinuity(c:Continuity,metadata:{title:string;owner:string},today=new Date().toISOString().slice(0,10)){
 const parsed=continuitySchema.safeParse(c);if(parsed.success)return calculate(parsed.data,metadata,today);
 const empty=calculate(blankContinuity(),metadata,today);return {...empty,status:'critical' as Readiness,invalid:true,reasons:parsed.error.issues.map(i=>i.message)};
}
