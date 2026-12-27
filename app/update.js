/* التحديث التلقائي: يبحث، ينزّل في الخلفية، ويعمل من التشغيل التالي */
(()=>{const N=window.HeroNative,C=window.HERO_CLOUD||{},U=window.HeroUpd={text:'',ready:0};if(!N||!N.upd)return;
let n=9e8,I=null,busy=false;const m=new Map(),old=window.__heroJob;window.__heroJob=(id,s,d)=>{const f=m.get(id);if(!f)return old?.(id,s,d);m.delete(id);s==='error'?f[1](Error(d)):f[0](d)};
const call=(w,a='')=>new Promise((y,x)=>{m.set(++n,[y,x]);N.upd(n,w,a)}),nm=v=>(v/10).toFixed(1);
const say=t=>{U.text=t;U.ready=I?.ready||0;U.draw?.()};
/* مكانان للنشر: GitHub ثم Supabase. نأخذ الأحدث، ويكفي أن يعمل أحدهما */
const best=async()=>{const r=(await Promise.all([C.updates,C.url&&C.url+'/storage/v1/object/public/updates/'].filter(Boolean).map(async b=>{try{const r=await fetch(b+'latest.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});return r.ok?{...await r.json(),b}:r.status===400||r.status===404?{v:0,b}:null}catch{return null}}))).filter(Boolean);if(!r.length)throw 0;return r.sort((x,y)=>y.v-x.v)[0]};
U.name=()=>I?nm(I.live):'';
U.apply=()=>call('apply');
U.check=async()=>{if(busy)return;busy=true;try{I=await call('info');if(I.ready)return say('نزل التحديث '+nm(I.ready)+'، وسيعمل وحده بعد قليل.');
 say('أبحث عن تحديث...');const L=await best(),b=L.b;
 if(!Number.isInteger(L.v)||!/^[\w.-]+$/.test(L.file||'')||L.v<=I.live||L.v<=I.bad)return say('عندك أحدث نسخة.');
 if(L.shell>I.shell)return say('النسخة '+nm(L.v)+' تحتاج تثبيتًا جديدًا. اطلبها من إدارة البرنامج.');
 say('أنزّل التحديث '+nm(L.v)+'...');await call('get',b+L.file);I=await call('info');say('نزل التحديث '+nm(I.ready)+'، وسيعمل وحده بعد قليل.')
 }catch(e){say(navigator.onLine===false?'لا يوجد اتصال. سأبحث عند عودة الإنترنت.':'تعذّر البحث عن تحديث الآن. سأحاول لاحقًا.')}finally{busy=false}};
addEventListener('load',()=>setTimeout(async()=>{if(!window.__heroReady)return;await call('ok').catch(()=>{});I=await call('info').catch(()=>null);U.draw?.();setTimeout(U.check,4000)},1500));
/* يبحث كل نصف ساعة وعند الرجوع للتطبيق، ويشغّل التحديث وحده بعد 45 ثانية بلا لمس */
let last=Date.now(),gone=0;for(const e of['pointerdown','keydown','input'])addEventListener(e,()=>{last=Date.now()},true);
const go=()=>{if(U.ready&&!U.hold?.()){U.ready=0;U.apply().catch(()=>{})}};
setInterval(()=>{if(!document.hidden&&Date.now()-last>45e3)go()},5000);
setInterval(U.check,18e5);addEventListener('online',()=>setTimeout(U.check,5000));
document.addEventListener('visibilitychange',()=>{if(document.hidden){gone=Date.now();return}if(!gone)return;const t=Date.now()-gone;gone=0;if(t>6e4)go();if(t>3e5)U.check()});
})();
