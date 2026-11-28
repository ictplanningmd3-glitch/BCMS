import {createContext} from 'react';
import terms from './recovery-terms.json';
import sheet from '../docs/DBR-Recovery-Terms-FA.xlsx?url';
import {referencePatterns} from './workspace';

export const RecoveryPattern=createContext('');
const general={
  RTO:'زمان تا ازسرگیری حداقل خدمت',RPO:'بازه قابل‌تحمل فقدان سوابق فعالیت',
  MBCO:'حداقل خروجی لازم نسبت به ظرفیت عادی',MTPD:'حد تحمل وقفه پیش از پیامد غیرقابل‌قبول',
  WRT:'زمان تثبیت از تحویل حداقل خدمت تا بازگشت به ظرفیت عادی',KDS:'وقفه در فعالیت اصلی',
  T0:'لحظه آغاز اختلال فعالیت',full:'زمان بازگشت کامل فعالیت از مبدأ وقفه',
  backup:'سن آخرین وضعیت سازگار سوابق پیش از وقفه',margin:'فاصله مرز تحمل تا بازگشت کامل',
};
export const metricLabels:Record<keyof typeof general,string>={RTO:'RTO',RPO:'RPO',MBCO:'MBCO',MTPD:'MTPD',WRT:'WRT',KDS:'نمونه سناریو (KDS)',T0:'مبدأ نمونه (T0)',full:'بازگشت کامل',backup:'آخرین ثبت سازگار',margin:'حاشیه تحمل'};
export function recoveryTerms(id?:string):typeof general{return (terms as Record<string,typeof general>)[id||'']||general}
export function VocabularyTable(){return <details className="card padded wiz-reasons"><summary>جدول تطبیق اصطلاحات بازیابی برای ۴۰ پترن</summary>
  <p>هر ردیف یک تعبیر پیشنهادی برای فعالیتی نمونه است. در پترن‌های مدیریتی، ابتدا مشخص کنید خود فعالیت مدیریتی را می‌سنجید یا خدمت مشتری را. زمان‌ها و ظرفیت‌ها را از پرونده همان فعالیت وارد کنید.</p>
  <p>اگر فعالیت سابقه‌ای برای بازسازی ندارد، دلیل نامرتبط بودن RPO را ثبت کنید. برای قابلیت فعلی و آزمون، پنجره فقدان داده را با نقطه سازگار قابل بازیابی بسنجید.</p>
  <a href={sheet} download="DBR-Recovery-Terms-FA.xlsx">دریافت جدول کامل Excel</a>
  <div className="table-wrap"><table className="terms-table"><thead><tr><th>پترن</th>{Object.values(metricLabels).map(l=><th key={l}>{l}</th>)}</tr></thead><tbody>{referencePatterns.map(p=><tr key={p.id}><th>{p.titleFa}<small dir="ltr">{p.id}</small></th>{(Object.keys(metricLabels) as (keyof typeof general)[]).map(k=><td key={k}>{recoveryTerms(p.id)[k]}</td>)}</tr>)}</tbody></table></div>
</details>}
