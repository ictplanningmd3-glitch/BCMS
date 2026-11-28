import {wizardSchema,type WizardState} from './discovery';
import Dexie from 'dexie';
import {z} from 'zod';
import atlas from '../public/atlas.json';
import {V8D,V8DateD} from './vendor/v20/engine';
export const domains=atlas.domains;
export type Pattern={id:string;domainId:string;titleFa:string;title:string;definition:string;custom?:boolean};
export const referencePatterns:Pattern[]=atlas.patterns;
export const stages=['هیچ اقدامی نشده','برنامه ریزی شده','در حال اجرا','اجرایی شده','اثربخشی تایید شده'] as const;
export type Assessment=Record<string,any> & {id:string;code:string;title:string;nextReview:string};
export type BcmsState={version:2;revision:number;records:{assessments:Assessment[]};settings:{threshold:number};audit:any[]};
export type Action={id:string;title:string;owner:string;stage:typeof stages[number];intervalDays:number;lastDate:string;notes:string};
export type Workspace={schemaVersion:'5.0.0';wizard?:WizardState;revision:number;organization:string;activeDomains:string[];activePatterns:string[];customPatterns:Pattern[];patterns:Record<string,{bcms:BcmsState;actions:Action[]}>};
export const blankWorkspace=():Workspace=>({schemaVersion:'5.0.0',revision:0,organization:'',activeDomains:[],activePatterns:[],customPatterns:[],patterns:{}});
export const allPatterns=(s:Workspace)=>[...referencePatterns,...s.customPatterns];
export const isActive=(s:Workspace,p:Pattern)=>s.activeDomains.includes(p.domainId)&&s.activePatterns.includes(p.id);
export const patternState=(s:Workspace,id:string)=>s.patterns[id]||{bcms:V8D.defaults('bcms') as BcmsState,actions:[]};
export const activePlans=(s:Workspace)=>allPatterns(s).filter(p=>isActive(s,p)).flatMap(p=>patternState(s,p.id).bcms.records.assessments.map(b=>({p,b,r:V8D.biaResult(b,V8DateD.today())})));
export const stats=(s:Workspace)=>{const rows=activePlans(s);return {rows,total:rows.length,ready:rows.filter(x=>x.r.status==='ready').length,critical:rows.filter(x=>x.r.status==='critical').length,overdue:rows.filter(x=>V8D.review(x.b.nextReview,V8DateD.today())==='overdue').length}};
export const domainScore=(s:Workspace,id:string)=>{const rows=activePlans(s).filter(x=>x.p.domainId===id);return rows.length?rows.filter(x=>x.r.status==='ready').length/rows.length*100:null};
export const fmt=(v:number|null|undefined)=>v==null?'—':new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1}).format(v);
export function reminders(s:Workspace){const today=V8DateD.today();return allPatterns(s).filter(p=>isActive(s,p)).flatMap(p=>{const state=patternState(s,p.id);return [...state.bcms.records.assessments.filter(b=>b.nextReview).map(b=>({id:b.id,pattern:p,title:b.title||b.code,kind:'بازنگری BIA / BCP',date:b.nextReview,remaining:V8DateD.days(b.nextReview,today)})),...state.actions.filter(a=>a.lastDate&&a.intervalDays>0).map(a=>{const date=new Date(Date.parse(a.lastDate+'T12:00:00Z')+a.intervalDays*86400000).toISOString().slice(0,10);return {id:a.id,pattern:p,title:a.title,kind:'بازنگری / آزمون اقدام',date,remaining:V8DateD.days(date,today)}})]}).sort((a,b)=>a.remaining-b.remaining)}
const date=z.string().refine(v=>!v||V8DateD.isoDate(v),'تاریخ نامعتبر است');
const patternSchema=z.object({id:z.string().min(1),domainId:z.string(),titleFa:z.string().trim().min(1),title:z.string(),definition:z.string(),custom:z.boolean().optional()});
const actionSchema=z.object({id:z.string().min(1),title:z.string().trim().min(1),owner:z.string(),stage:z.enum(stages),intervalDays:z.number().int().min(0).max(36500),lastDate:date,notes:z.string()});
const schema=z.object({schemaVersion:z.literal('5.0.0'),wizard:wizardSchema.optional(),revision:z.number().int().nonnegative(),organization:z.string(),activeDomains:z.array(z.string()),activePatterns:z.array(z.string()),customPatterns:z.array(patternSchema).max(1000),patterns:z.record(z.object({bcms:z.any(),actions:z.array(actionSchema).max(5000)}))});
export function validateWorkspace(raw:unknown):Workspace{const s=schema.parse(raw) as Workspace,ps=allPatterns(s),ids=new Set(ps.map(p=>p.id)),ds=new Set(domains.map(d=>d.id)),unique=(a:string[])=>new Set(a).size===a.length;if(!unique(ps.map(p=>p.id))||!unique(s.activeDomains)||!unique(s.activePatterns)||s.activeDomains.some(id=>!ds.has(id))||s.activePatterns.some(id=>!ids.has(id))||ps.some(p=>!ds.has(p.domainId))||Object.keys(s.patterns).some(id=>!ids.has(id)))throw Error('شناسه یا ارتباط دامنه و پترن معتبر نیست');for(const item of Object.values(s.patterns)){V8D.validateState(item.bcms,'bcms');if(!unique(item.actions.map(a=>a.id)))throw Error('شناسه اقدام تکراری است')}return s}
const workspaceId=typeof window!=='undefined'?(window as Window & {__DBR_WORKSPACE_ID__?:string}).__DBR_WORKSPACE_ID__:undefined;
const db=new Dexie(workspaceId?'dbr-pattern-workspace-'+workspaceId:'dbr-pattern-workspace');db.version(1).stores({state:'id'});const table=db.table('state');
export async function loadWorkspace(){const row=await table.get('main');return row?validateWorkspace(row.value):blankWorkspace()}
export async function saveWorkspace(s:Workspace){const valid=validateWorkspace(s);await db.transaction('rw',table,async()=>{const old=await table.get('main');if(old&&old.value.revision!==valid.revision-1)throw Error('اطلاعات در پنجره دیگری تغییر کرده است؛ صفحه را بازخوانی کنید.');await table.put({id:'main',value:valid})})}
export function download(data:BlobPart,name:string,type='application/json'){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
