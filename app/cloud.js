/* الاتصال بالحسابات: دخول، دوال، جداول، ملفات */
(()=>{const C=window.HERO_CLOUD||{},K='hero.cloud';let s=null;try{s=JSON.parse(localStorage.getItem(K))}catch{}
const save=x=>{s=x;try{x?localStorage.setItem(K,JSON.stringify(x)):localStorage.removeItem(K)}catch{}};
const net=async(path,o={},tok)=>{const h={apikey:C.key,...(o.headers||{})};if(tok)h.Authorization='Bearer '+tok;if(o.json!==undefined){h['Content-Type']='application/json';o.body=JSON.stringify(o.json)}
 let r;try{r=await fetch(C.url+path,{method:o.method||(o.body!==undefined?'POST':'GET'),headers:h,body:o.body})}catch{throw{code:'offline'}}
 if(o.blob&&r.ok)return r.blob();const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
 if(!r.ok)throw{code:j?.error_code||j?.code||j?.error||'http',msg:j?.msg||j?.message||j?.error_description||'',status:r.status};return j};
const keep=j=>{save({at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,uid:j.user.id,email:j.user.email||''});return s};
let rf=null;const fresh=async()=>{if(!s)throw{code:'nosession'};if(Date.now()<s.exp-60000)return s.at;
 rf??=(async()=>{const me=s;try{keep(await net('/auth/v1/token?grant_type=refresh_token',{json:{refresh_token:me.rt}}))}catch(e){if(e.status===400||e.status===401||e.status===403){save(null);throw{code:'nosession'}}throw e}})().finally(()=>{rf=null});await rf;return s.at};
const api=async(p,o)=>{const t=await fresh();try{return await net(p,{...o},t)}catch(e){if(e.status!==401||!s)throw e;s.exp=0;return net(p,{...o},await fresh())}};
window.HeroCloud={on:!!(C.url&&C.key),get s(){return s},
 signUp:async(email,password)=>{const j=await net('/auth/v1/signup',{json:{email,password}});if(!j?.access_token){const u=j?.user||j;throw{code:Array.isArray(u?.identities)&&!u.identities.length?'user_already_exists':'confirm'}}return keep(j)},
 resend:email=>net('/auth/v1/resend',{json:{type:'signup',email}}),
 signIn:async(email,password)=>keep(await net('/auth/v1/token?grant_type=password',{json:{email,password}})),
 anon:async()=>keep(await net('/auth/v1/signup',{json:{data:{}}})),
 out:async()=>{const t=s?.at;save(null);if(t)await net('/auth/v1/logout?scope=local',{method:'POST'},t).catch(()=>{})},
 rpc:(f,a={})=>api('/rest/v1/rpc/'+f,{json:a}),rows:t=>api('/rest/v1/'+t+(t.includes('?')?'&':'?')+'select=*'),
 upsert:(t,row,on)=>api('/rest/v1/'+t+'?on_conflict='+on,{json:row,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}}),
 del:(t,q)=>api('/rest/v1/'+t+'?'+q,{method:'DELETE'}),
 put:(p,b,type)=>api('/storage/v1/object/sheets/'+p,{body:b,headers:{'Content-Type':type}}),
 wipe:a=>api('/storage/v1/object/sheets',{method:'DELETE',json:{prefixes:a}}),
 file:p=>api('/storage/v1/object/authenticated/sheets/'+p,{blob:true})}})();
