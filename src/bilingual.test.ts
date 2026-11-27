import {it,expect} from 'vitest';
import content from './pattern-content.json';
import domains from './domain-english.json';
it('provides complete English companion text for every reference simple definition, risk and opportunity section',()=>{expect(Object.keys(content)).toHaveLength(40);expect(Object.keys(domains)).toHaveLength(12);for(const p of Object.values(content)){for(const index of [2,6,7]){const section=p.sections.find(s=>s.index===index)! as {html:string;htmlEn?:string};expect(section.htmlEn).toBeTruthy();expect(section.htmlEn).not.toMatch(/[\u0600-\u06ff]/);if(index!==2)expect(section.htmlEn?.match(/<li>/g)?.length).toBe(section.html.match(/<li>/g)?.length)}}});
