/** A portable app copy, with no rendered organization data and an independent local database. */
export function makeBlankSite(source:string,workspaceId=crypto.randomUUID()){
 const doc=new DOMParser().parseFromString(source,'text/html');
 const root=doc.getElementById('root');if(!root)throw Error('قالب برنامه مستقل معتبر نیست');
 root.replaceChildren();doc.querySelectorAll('script[data-dbr-workspace]').forEach(el=>el.remove());
 const marker=doc.createElement('script');marker.dataset.dbrWorkspace='true';marker.textContent='window.__DBR_WORKSPACE_ID__='+JSON.stringify(workspaceId).replace(/</g,'\\u003c')+';';doc.head.append(marker);doc.title='DBR — سازمان جدید';
 if(doc.querySelector('script[src],link[rel="stylesheet"]'))throw Error('قالب برنامه باید تک‌فایلی و مستقل باشد');
 return '<!doctype html>\n'+doc.documentElement.outerHTML;
}
export async function prepareBlankSite(){let source:string;if(import.meta.env.MODE==='portable')source='<!doctype html>'+document.documentElement.outerHTML;else{const response=await fetch(new URL(import.meta.env.BASE_URL+'DBR-Standalone.html',location.origin));if(!response.ok)throw Error('قالب مستقل در دسترس نیست؛ از نسخه ZIP آفلاین استفاده کنید.');source=await response.text()}return makeBlankSite(source)}
