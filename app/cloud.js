/* الاتصال بالحسابات: دخول، دوال، جداول، ملفات */
(()=>{const C=window.HERO_CLOUD||{},K='hero.cloud';let s=null;try{s=JSON.parse(localStorage.getItem(K))}catch{}
const save=x=>{s=x;try{x?localStorage.setItem(K,JSON.stringify(x)):localStorage.removeItem(K)}catch{}};
/* صفحة الرجوع بعد فتح لينك التأكيد: من غيرها يرجع لأصل الدومين (404) */
const BACK='?redirect_to='+encodeURIComponent('https://mahmoudkhalaf.github.io/little-hero-updates/');
const net=async(path,o={},tok)=>{const h={apikey:C.key,...(o.headers||{})};if(tok)h.Authorization='Bearer '+tok;if(o.json!==undefined){h['Content-Type']='application/json';o.body=JSON.stringify(o.json)}
 let r;try{r=await fetch(C.url+path,{method:o.method||(o.body!==undefined?'POST':'GET'),headers:h,body:o.body})}catch{throw{code:'offline'}}
 if(o.blob&&r.ok)return r.blob();const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
 if(!r.ok)throw{code:j?.error_code||j?.code||j?.error||'http',msg:j?.msg||j?.message||j?.error_description||'',status:r.status};return j};
const sess=j=>({at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,uid:j.user.id,email:j.user.email||''}),keep=j=>{save(sess(j));return s};
/* كل طفل إضافي على جهاز الأطفال له جلسة مستقلة، وكل طلب يعرف جلسته من بدايته */
const K2='hero.cloud2';let ex={};try{ex=JSON.parse(localStorage.getItem(K2))||{}}catch{}const saveX=()=>{try{localStorage.setItem(K2,JSON.stringify(ex))}catch{}};
const main={get s(){return s},set s(x){save(x)},rf:null},cx={},extra=id=>cx[id]??={get s(){return ex[id]||null},set s(x){if(x)ex[id]=x;else delete ex[id];saveX()},rf:null};
const fresh=async c=>{if(!c.s)throw{code:'nosession'};if(Date.now()<c.s.exp-60000)return c.s.at;
 c.rf??=(async()=>{const me=c.s;try{c.s=sess(await net('/auth/v1/token?grant_type=refresh_token',{json:{refresh_token:me.rt}}))}catch(e){if(e.status===400||e.status===401||e.status===403){c.s=null;throw{code:'nosession'}}throw e}})().finally(()=>{c.rf=null});await c.rf;return c.s.at};
const api=async(p,o,c=main)=>{const t=await fresh(c);try{return await net(p,{...o},t)}catch(e){if(e.status!==401||!c.s)throw e;c.s={...c.s,exp:0};return net(p,{...o},await fresh(c))}},of=c=>({rpc:(f,a={})=>api('/rest/v1/rpc/'+f,{json:a},c),rows:t=>api('/rest/v1/'+t+(t.includes('?')?'&':'?')+'select=*',{},c)});
/* جلسة إضافية: طفل آخر مربوط على الجهاز نفسه بكوده الخاص */
const pack=j=>({at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,uid:j.user.id,email:''});
const mini=(me,keep2)=>{let rf=null;const tok=async()=>{if(Date.now()<me.exp-60000)return me.at;rf??=(async()=>{try{Object.assign(me,pack(await net('/auth/v1/token?grant_type=refresh_token',{json:{refresh_token:me.rt}})));keep2?.()}catch(e){if([400,401,403].includes(e.status))throw{code:'nosession'};throw e}})().finally(()=>{rf=null});await rf;return me.at};
 const go=async(p,o)=>{try{return await net(p,{...o},await tok())}catch(e){if(e.status!==401)throw e;me.exp=0;return net(p,{...o},await tok())}};return{rpc:(f,a={})=>go('/rest/v1/rpc/'+f,{json:a}),rows:t=>go('/rest/v1/'+t+'?select=*')}};
window.HeroCloud={on:!!(C.url&&C.key),get s(){return s},mini,anon2:async()=>pack(await net('/auth/v1/signup',{json:{data:{}}})),adopt:x=>save(x),
 extras:()=>Object.keys(ex),as:id=>of(extra(id)),addExtra:(id,x)=>{extra(id).s=x},dropExtra:async id=>{const t=ex[id]?.at;extra(id).s=null;if(t)await net('/auth/v1/logout?scope=local',{method:'POST'},t).catch(()=>{})},promote:id=>{const x=ex[id];if(!x)return false;extra(id).s=null;save(x);return true},
 newAnon:async()=>{const c={s:sess(await net('/auth/v1/signup',{json:{data:{}}})),rf:null};return{...of(c),get s(){return c.s}}},
 signUp:async(email,password)=>{const j=await net('/auth/v1/signup'+BACK,{json:{email,password}});if(!j?.access_token){const u=j?.user||j;throw{code:Array.isArray(u?.identities)&&!u.identities.length?'user_already_exists':'confirm'}}return keep(j)},
 resend:email=>net('/auth/v1/resend'+BACK,{json:{type:'signup',email}}),
 setPw:p=>api('/auth/v1/user',{method:'PUT',json:{password:p}}),
 /* تأكد من كلمة السر بدون تغيير الجلسة المفتوحة */
 check:async(email,password)=>{const j=await net('/auth/v1/token?grant_type=password',{json:{email,password}});net('/auth/v1/logout?scope=local',{method:'POST'},j.access_token).catch(()=>{});return j.user.id},
 signIn:async(email,password)=>keep(await net('/auth/v1/token?grant_type=password',{json:{email,password}})),
 anon:async()=>keep(await net('/auth/v1/signup',{json:{data:{}}})),
 out:async()=>{const t=s?.at;save(null);if(t)await net('/auth/v1/logout?scope=local',{method:'POST'},t).catch(()=>{})},
 rpc:(f,a={})=>api('/rest/v1/rpc/'+f,{json:a}),rows:t=>api('/rest/v1/'+t+(t.includes('?')?'&':'?')+'select=*'),
 upsert:(t,row,on)=>api('/rest/v1/'+t+'?on_conflict='+on,{json:row,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}}),
 del:(t,q)=>api('/rest/v1/'+t+'?'+q,{method:'DELETE'}),
 put:(p,b,type)=>api('/storage/v1/object/sheets/'+p,{body:b,headers:{'Content-Type':type}}),
 pub:(n,j)=>api('/storage/v1/object/updates/'+n,{json:j,headers:{'x-upsert':'true','cache-control':'max-age=60'}}),
 pubGet:async n=>{const r=await fetch(C.url+'/storage/v1/object/public/updates/'+n+'?t='+Date.now(),{cache:'no-store'});return r.ok?r.json():null},
 wipe:a=>api('/storage/v1/object/sheets',{method:'DELETE',json:{prefixes:a}}),
 dl:p=>api('/storage/v1/object/authenticated/deliver/'+p,{blob:true}),
 file:p=>api('/storage/v1/object/authenticated/sheets/'+p,{blob:true})}})();
