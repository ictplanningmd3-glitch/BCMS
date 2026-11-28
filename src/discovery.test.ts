import {expect,test} from 'vitest';
import {factKeys,readSignals,recommendation} from './discovery';
import {referencePatterns} from './workspace';
import prompts from './interview-prompts.json';
import terms from './recovery-terms.json';
test('all forty patterns have interview prompts, evidence, vocabulary and a reachable scope rule',()=>{
  const ids=referencePatterns.map(p=>p.id).sort();
  expect(Object.keys(prompts).sort()).toEqual(ids);
  expect(Object.keys(terms).sort()).toEqual(ids);
  expect(ids.every(id=>recommendation(id,factKeys))).toBe(true);
  for(const value of Object.values(terms))expect(Object.values(value).every(Boolean)).toBe(true);
});
test('operations narratives distinguish production from experimental or absent AI',()=>{
  expect(readSignals('برای مشتری از هوش مصنوعی استفاده می‌کنیم')).toContain('ai');
  expect(readSignals('از هوش مصنوعی استفاده نمی‌کنیم')).not.toContain('ai');
  expect(readSignals('مدل زبانی فقط آزمایشی است')).not.toContain('ai');
  expect(readSignals('پرداخت داریم و هوش مصنوعی نداریم')).toContain('funds');
  expect(readSignals('پرداخت داریم و هوش مصنوعی نداریم')).not.toContain('ai');
  expect(recommendation('DBR-P-039',readSignals('پرداخت مشتری را در شعبه ثبت می‌کنیم'))).toBeNull();
});
