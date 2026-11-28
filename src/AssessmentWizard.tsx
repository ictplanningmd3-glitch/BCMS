import {useState} from 'react';
import {ArrowRight, ChevronLeft, Compass, FileCheck2, Radar} from 'lucide-react';
import {allPatterns, domains, fmt, isActive, patternState, stages, type Pattern, type Workspace} from './workspace';
import {factKeys, factLabel, probes, type Fact, interviewResults, newWizard, readSignals, recommendation, type Interview, type InterviewResult, type WizardState} from './discovery';
import {VocabularyTable, recoveryTerms} from './recoveryVocabulary';
import prompts from './interview-prompts.json';
import {PatternRadar} from './PatternRadar';
import {resilience} from './resilience';
import './wizard.css';

const outcomes:Record<InterviewResult,string>={
  unknown:'هنوز نمی‌توانم از روی شواهد پاسخ بدهم.',
  absent:'پرونده را بررسی کردیم و مشخص شد کاری شروع نشده است.',
  planned:'تصمیم و برنامه ثبت شده و کار هنوز شروع نشده است.',
  working:'ردّ اجرای بخشی از کار را داریم و تحویل هنوز کامل نشده است.',
  delivered:'خدمت طبق رویه تحویل شد و رسید یا گزارش اجرا داریم.',
  verified:'نتیجه با معیار پذیرش سنجیده شد و شاهدِ موفقیت آن را داریم.',
};
const steps:Record<WizardState['phase'],string>={profile:'شناخت کسب‌وکار',preview:'رادار پیشنهادی',interview:'مصاحبه پترن‌ها',result:'نتیجه ارزیابی'};
const suggestions=[
  ['مشتریان برای پرداخت به شعبه و درگاه مراجعه می‌کنند.', 'برای بیماران پرونده تشکیل می‌دهیم و خدمات درمانی ارائه می‌کنیم.', 'قطعات را در کارگاه تولید می‌کنیم و سفارش مشتری را تحویل می‌دهیم.'],
  ['کار بین چند تیم و شیفت تقسیم می‌شود.', 'برای تحویل به پیمانکار و تجهیزات انبار وابسته‌ایم.', 'اپلیکیشن را تیم توسعه نگهداری می‌کند و انتشار نسخه داریم.', 'برای تصمیم‌گیری درباره پرونده واقعی مشتری از هوش مصنوعی استفاده می‌کنیم.'],
];
const blankInterview=():Interview=>({event:'',outcome:'',result:'unknown'});
const actionId=(id:string)=>'guided-interview:'+id;
const promptFor=(p:Pattern)=>(prompts as Record<string,typeof prompts['DBR-P-001']>)[p.id]||{
  owner:'مالک فعالیت',witness:'تحویل‌گیرنده خدمت',
  event:'آخرین بار که به این قابلیت نیاز داشتید، چه کاری انجام شد و چه کسی آن را تحویل گرفت؟',
  outcome:'از روی کدام مدرک می‌توان دید چه مقدار از خدمت و در چه زمانی برگشت؟',
  source:'رسید تحویل، گزارش اجرای کار یا آزمون',
};

export function proposedScope(store:Workspace,w:WizardState){
  const inferred=readSignals(w.service,w.operations);
  const signals=factKeys.filter(k=>w.clarifications?.[k]??inferred.includes(k));
  const rows=allPatterns(store).map(p=>({p,why:p.custom
    ?(isActive(store,p)?'پترن اختصاصی فعال سازمان':'')
    :recommendation(p.id,signals)}));
  const selected=rows.filter(r=>r.why);
  const scoped={...store,activePatterns:selected.map(r=>r.p.id),
    activeDomains:domains.filter(d=>selected.some(r=>r.p.domainId===d.id)).map(d=>d.id)};
  return {signals,rows,scoped};
}
export function recordInterview(store:Workspace,p:Pattern,answer:Interview):Workspace{
  const state=patternState(store,p.id),id=actionId(p.id);
  const previous=state.actions.find(a=>a.id===id);
  const actions=state.actions.filter(a=>a.id!==id);
  const level=interviewResults.indexOf(answer.result)-1;
  if(level>=0)actions.push({...previous,id,title:'ارزیابی استقرار · '+p.titleFa,
    owner:previous?.owner||'',intervalDays:previous?.intervalDays||0,lastDate:previous?.lastDate||'',
    stage:stages[level],notes:[answer.event,answer.outcome].filter(Boolean).join('\n')});
  return {...store,patterns:{...store.patterns,[p.id]:{...state,actions}}};
}
type Props={store:Workspace;onSave:(s:Workspace)=>Promise<boolean>;onExit:()=>void;onOpenPattern:(p:Pattern)=>void};
export function AssessmentWizard({store,onSave,onExit,onOpenPattern}:Props){
  const w=store.wizard||newWizard();
  const [service,setService]=useState(w.service),[operations,setOperations]=useState(w.operations);
  const [topic,setTopic]=useState<Fact>('ai');
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const active=allPatterns(store).filter(p=>isActive(store,p));
  const current=active.find(p=>p.id===w.cursor)||active[0];
  const index=active.findIndex(p=>p.id===current?.id);
  const {signals,rows,scoped}=proposedScope(store,w);
  async function commit(next:WizardState,nextStore=store){
    if(busy)return false;
    setBusy(true);setError('');
    try {
      const ok=await onSave({...nextStore,wizard:next});
      if(!ok)setError('ذخیره انجام نشد. پیام ذخیره‌سازی را بررسی کنید.');
      else window.scrollTo({top:0,behavior:'instant'});
      return ok;
    } finally {setBusy(false)}
  }
  const answered=active.filter(p=>w.interviews[p.id]);
  const resumeId=active.find(p=>!w.interviews[p.id])?.id
    ||active.find(p=>w.interviews[p.id]?.result==='unknown')?.id||active[0]?.id||'';
  const model=resilience(store);
  const phase=w.phase;
  return <section className="wizard" aria-label="راهنمای ارزیابی تداوم">
    <ol className="wizard-steps" aria-label="مراحل ارزیابی">{Object.entries(steps).map(([k,title],i)=><li key={k} aria-current={phase===k?'step':undefined}><span>{fmt(i+1)}</span>{title}</li>)}</ol>
    {phase==='profile'&&<form className="card padded wiz-panel" onSubmit={e=>{e.preventDefault();if(!service.trim()||!operations.trim())return;void commit({...w,clarifications:service.trim()===w.service&&operations.trim()===w.operations?w.clarifications:undefined,service:service.trim(),operations:operations.trim(),phase:'preview'})}}>
      <Compass className="wiz-icon"/><h2>یک روز کاری سازمان را تعریف کنید</h2>
      <p>دو پاسخ کوتاه بنویسید. راهنما از روی خدمت و وابستگی‌هایی که نام می‌برید، پترن‌های مرتبط را پیشنهاد می‌دهد.</p>
      {[{title:'۱. چه کسی برای چه کاری به شما مراجعه می‌کند و چه چیزی باید به او تحویل بدهید؟',value:service,set:setService},
        {title:'۲. یک تحویل واقعی را از ابتدا تا انتها تعریف کنید. به چه افراد، ابزارها، محل‌ها یا شرکت‌هایی وابسته بودید؟',value:operations,set:setOperations}
      ].map(({title,value,set},i)=><div className="wiz-field" key={title}><label htmlFor={'story-'+i}>{title}</label>
        <textarea id={'story-'+i} maxLength={4000} required value={value} onChange={e=>set(e.target.value)} placeholder={i?'مثلاً آخرین سفارش چگونه آماده و ارسال شد؟':'خدمت، گیرنده و تعهد اصلی را بنویسید.'}/>
        <details><summary>نمونه پاسخ برای شروع</summary><div className="wiz-examples">{suggestions[i].map(text=><button type="button" key={text} onClick={()=>set((value.trim()+' '+text).trim().slice(0,4000))}>{text}</button>)}</div></details>
      </div>)}
      <div className="wiz-buttons"><button className="primary" disabled={busy||!service.trim()||!operations.trim()}>نمایش رادار پیشنهادی <ChevronLeft size={17}/></button><button type="button" disabled={busy} onClick={async()=>{if(await commit({...w,service,operations,clarifications:service===w.service&&operations===w.operations?w.clarifications:undefined}))onExit()}}>ذخیره و خروج</button></div>
    </form>}
    {phase==='preview'&&<><section className="card padded wiz-panel"><Radar className="wiz-icon"/><h2>رادار پیشنهادی سازمان شما</h2>
      <p>{fmt(scoped.activePatterns.length)} پترن در {fmt(scoped.activeDomains.length)} دامنه پیشنهاد شده است. {signals.length?'این برداشت از دو روایت شماست.':'واژه مشخصی درباره وابستگی‌ها شناسایی نشد. پیشنهاد فعلی فقط قابلیت‌های عمومی هر خدمت را پوشش می‌دهد.'}</p>
      <div className="wiz-facts">{signals.map(k=><span key={k}>{factLabel(k)}</span>)}</div>
      <details className="wiz-reasons"><summary>برداشت راهنما با عملیات شما فرق دارد؟</summary>
        <label>موضوع فعالیت<select value={topic} onChange={e=>setTopic(e.target.value as Fact)}>{factKeys.map(k=><option key={k} value={k}>{factLabel(k)}</option>)}</select></label>
        <p>{probes[topic][0]}</p><div className="wiz-buttons">{[true,false].map((yes,i)=><button key={i} disabled={busy} aria-pressed={w.clarifications?.[topic]===yes} onClick={()=>void commit({...w,clarifications:{...w.clarifications,[topic]:yes}})}>{probes[topic][i+1]}</button>)}</div>
      </details>
      <details className="wiz-reasons"><summary>دلیل پیشنهادها و موارد خارج از پیشنهاد</summary>
        {domains.map(d=><div key={d.id}><h4>{d.titleFa}</h4><ul>{rows.filter(r=>r.p.domainId===d.id).map(r=><li key={r.p.id}><b>{r.p.titleFa}</b> — {r.why||'در شرح عملیات نشانه کافی پیدا نشد.'}</li>)}</ul></div>)}</details>
      <p>با شروع مصاحبه، این محدوده جایگزین انتخاب فعلی دامنه‌ها و پترن‌ها می‌شود. سوابق همه پترن‌ها نگهداری می‌شوند. اگر فعالیتی جا افتاده است، شرح کسب‌وکار را تکمیل کنید.</p>
      <div className="wiz-buttons"><button className="primary" disabled={busy} onClick={()=>void commit({...w,phase:'interview',cursor:scoped.activePatterns.find(id=>!w.interviews[id])||scoped.activePatterns[0]||''},scoped)}>تأیید محدوده و شروع مصاحبه</button><button disabled={busy} onClick={()=>void commit({...w,phase:'profile'})}>اصلاح شرح کسب‌وکار</button></div>
    </section><section className="card main-radar-card"><PatternRadar store={scoped}/></section></>}
    {phase==='interview'&&current&&<InterviewForm key={current.id} pattern={current} initial={w.interviews[current.id]} index={index} total={active.length} busy={busy}
      back={()=>void commit({...w,cursor:index>0?active[index-1].id:current.id,phase:index>0?'interview':'preview'})}
      submit={async(answer,destination)=>{
        const interviews={...w.interviews,[current.id]:answer};
        const next=active[index+1];
        const phase=destination==='result'||(!next&&destination==='next')?'result':'interview';
        const ok=await commit({...w,interviews,phase,cursor:destination==='next'&&next?next.id:current.id},recordInterview(store,current,answer));
        if(ok&&destination==='exit')onExit();
      }}/>}
    {phase==='interview'&&!current&&<section className="card padded"><p>در محدوده فعلی پترن فعالی وجود ندارد.</p><button onClick={()=>void commit({...w,phase:'profile'})}>بازبینی شرح کسب‌وکار</button></section>}
    {phase==='result'&&<><section className="card padded wiz-panel"><FileCheck2 className="wiz-icon"/><h2>نتیجه ارزیابی تداوم سازمان</h2>
      <div className="wiz-kpis"><div><span>شاخص استقرار تداوم</span><strong>{model.index===null?'نامشخص':fmt(model.index)+'٪'}</strong></div><div><span>پوشش امتیازدهی رادار</span><strong>{fmt(model.assessed)} از {fmt(model.active)}</strong></div><div><span>مصاحبه ثبت‌شده</span><strong>{fmt(answered.length)} از {fmt(active.length)}</strong></div></div>
      <p>هر مصاحبه مستند یک اقدام در پترن ثبت می‌کند. درصد از میانگین مراحل اقدامات پترن‌های فعال به دست می‌آید. پترن‌های بدون امتیاز در مخرج باقی می‌مانند. تحقق زمان بازیابی خدمت را می‌توانید جداگانه در آزمون BIA ثبت کنید.</p>
      <div className="wiz-buttons"><button className="primary" disabled={busy||!active.length} onClick={()=>void commit({...w,phase:'interview',cursor:resumeId})}>ادامه یا بازبینی مصاحبه‌ها</button><button onClick={onExit}>بازگشت به داشبورد</button><button disabled={busy} onClick={()=>void commit({...w,phase:'profile'})}>بازنگری شناخت کسب‌وکار</button></div>
      <details className="wiz-reasons"><summary>نتیجه و پاسخ هر پترن</summary>{model.patterns.filter(x=>x.active).map(x=><div className="wiz-result-row" key={x.pattern.id}><span>{x.pattern.titleFa}<small>{w.interviews[x.pattern.id]?outcomes[w.interviews[x.pattern.id].result]:'مصاحبه انجام نشده'}</small></span><b>{x.score===null?'نامشخص':fmt(x.score)+'٪'}</b><button disabled={busy} onClick={()=>void commit({...w,phase:'interview',cursor:x.pattern.id})}>مشاهده پاسخ</button><button onClick={()=>onOpenPattern(x.pattern)}>طرح و نمودار بازیابی</button></div>)}</details>
    </section><section className="card main-radar-card"><PatternRadar store={store}/></section><VocabularyTable/></>}
    {error&&<p role="alert">{error}</p>}
  </section>;
}
type Destination='next'|'exit'|'result';
function InterviewForm({pattern,initial,index,total,busy,back,submit}:{pattern:Pattern;initial?:Interview;index:number;total:number;busy:boolean;back:()=>void;submit:(answer:Interview,to:Destination)=>Promise<void>}){
  const [value,set]=useState(initial||blankInterview());
  const [result,setResult]=useState<InterviewResult|''>(initial?.result||'');
  const q=promptFor(pattern);
  const complete=result!==''&&(result==='unknown'||(value.event.trim()!==''&&value.outcome.trim()!==''));
  function save(to:Destination){if(complete&&result)void submit({event:value.event.trim(),outcome:value.outcome.trim(),result},to)}
  return <section className="card padded wiz-panel">
    <div className="wiz-counter"><b>مصاحبه {fmt(index+1)} از {fmt(total)}</b><span dir="ltr">{pattern.id}</span></div>
    <progress aria-label="جایگاه مصاحبه" value={index+1} max={total}/>
    <h2>{pattern.titleFa}</h2><p>از <strong>{q.owner}</strong> بپرسید. برای تأیید نتیجه به <strong>{q.witness}</strong> مراجعه کنید.</p>
    <details><summary>معنی شاخص‌های بازیابی در این پترن</summary><dl>{Object.entries(recoveryTerms(pattern.id)).slice(0,6).map(([k,v])=><div key={k}><dt><b>{k}</b></dt><dd>{k==='KDS'?'مثال: ':''}{v}</dd></div>)}</dl></details>
    <label className="wiz-field">{q.event}<textarea maxLength={4000} value={value.event} onChange={e=>set({...value,event:e.target.value})} placeholder="شرح اتفاق، خدمت و تعهدی که تحت تأثیر قرار گرفت"/></label>
    <label className="wiz-field">{q.outcome}<textarea maxLength={4000} value={value.outcome} onChange={e=>set({...value,outcome:e.target.value})} placeholder={'شاهد پیشنهادی: '+q.source}/></label>
    <label className="wiz-field">از این تجربه، چه چیزی را می‌توانید نشان دهید؟<select value={result} onChange={e=>setResult(e.target.value as InterviewResult)}><option value="" disabled>نزدیک‌ترین توصیف به شواهدتان را انتخاب کنید</option>{interviewResults.map(r=><option key={r} value={r}>{outcomes[r]}</option>)}</select></label>
    {result==='unknown'?<p>این پاسخ به‌عنوان نامشخص ذخیره می‌شود و از این مصاحبه امتیازی به پترن نمی‌دهد.</p>:<p>برای امتیازدهی، روایت و شاهد را در دو کادر بنویسید.</p>}
    <div className="wiz-buttons"><button className="primary" disabled={busy||!complete} onClick={()=>save('next')}>{index+1===total?'ثبت و نمایش نتیجه':'ثبت و پترن بعدی'}<ChevronLeft size={16}/></button><button disabled={busy||!complete} onClick={()=>save('result')}>ثبت و مشاهده نتیجه تا اینجا</button><button disabled={busy||!complete} onClick={()=>save('exit')}>ثبت و خروج</button><button disabled={busy} onClick={back}><ArrowRight size={16}/>بازگشت بدون ثبت</button></div>
  </section>;
}
