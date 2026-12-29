/* قراءة الأوراق والترجمة وتنزيل النطق بدون مفتاح */
(()=>{const N=window.HeroNative,D=window.HeroDict,jobs=new Map();let jn=0;
const job=(m,...a)=>new Promise((ok,no)=>{const id=++jn;jobs.set(id,[ok,no]);N[m](id,...a)});
window.__heroJob=(id,s,d)=>{const j=jobs.get(id);if(!j)return;jobs.delete(id);s==='ok'?j[0](d):s==='none'?j[0](null):j[1]({code:'native',msg:d})};
const b64=b=>new Promise((y,n)=>{const f=new FileReader();f.onload=()=>y(f.result.split(',')[1]);f.onerror=n;f.readAsDataURL(b)});
const blob=(d,t)=>new Blob([Uint8Array.from(atob(d),c=>c.charCodeAt(0))],{type:t});
/* ملفات الورق الأصلية */
const db=new Promise((ok,no)=>{const q=indexedDB.open('heroFiles',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});db.catch(()=>{});
const tx=(m,f)=>db.then(d=>new Promise((ok,no)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)}));
const files={put:(id,a)=>tx('readwrite',o=>o.put(a,id)),get:id=>tx('readonly',o=>o.get(id)),del:id=>tx('readwrite',o=>o.delete(id)),keys:()=>tx('readonly',o=>o.getAllKeys())};
/* PDF: النص المكتوب داخل الملف نفسه */
let pj;const pdfjs=()=>pj??=import('./pdf/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('pdf/pdf.worker.min.mjs',location.href).href;return m});
const openPdf=async b=>(await pdfjs()).getDocument({data:new Uint8Array(await b.arrayBuffer()),isEvalSupported:false}).promise;
async function pdfLines(b){const d=await openPdf(b),out=[];
 try{for(let i=1;i<=Math.min(20,d.numPages);i++){const c=await(await d.getPage(i)).getTextContent();let cur='',last=null;
  for(const t of c.items){if(t.str===undefined)continue;const y=t.transform[5],x=t.transform[4];if(last&&(Math.abs(y-last.y)>Math.max(3,t.height*.6)||x-last.e>Math.max(12,t.height*1.5))){out.push(cur);cur=''}
   cur+=t.str;if(t.str.trim())last={y,e:x+t.width};if(t.hasEOL){out.push(cur);cur='';last=null}}
  out.push(cur)}}finally{d.destroy()}
 return out.map(s=>s.trim()).filter(Boolean)}
const STOP={fr:'le la les un une des du de et ou où est sont a à au aux en dans sur sous avec pour par ce cet cette ces mon ma mes ton ta tes son sa ses je tu il elle on nous vous ils elles qui que quoi ne pas plus se me te ai as nom prénom date classe école fiche exercice exercices page niveau maternelle section lis lire écris écrire écoute écouter entoure entourer relie relier colorie colorier coche complète compléter dessine dessiner regarde répète répéter trouve trouver barre recopie observe découpe colle mot mots image images lettre lettres syllabe syllabes son sons phrase phrases consigne révision révisions chaque même puis correct correcte bon bonne kg kg1 kg2 français anglais semaine lundi mardi mercredi jeudi vendredi leçon enseignante maîtresse',
en:'the a an and or is are am be to of in on at it he she we they you i my your his her this that these those with for from by do does not name date class school grade worksheet page exercise week unit lesson read write listen look say circle match color colour trace draw tick cut paste copy complete fill find choose underline word words picture pictures letter letters sound sounds sentence sentences correct each same then kg kg1 kg2 english french teacher review'};
for(const l in STOP)STOP[l]=new Set(STOP[l].split(' '));
const NUM={fr:new Set(['un','une']),en:new Set()};
const strip=(w,l)=>l==='fr'?w.replace(/^(?:une?|les?|la|des|du|de la)\s+|^(?:l|d)['’]/i,''):w.replace(/^(?:an?|the)\s+/i,'');
/* الكلمات المطلوبة من سطور الورقة: نتجاهل التعليمات الطويلة وكلمات الورقة العامة */
function pickWords(lines,l){const seen=new Set(),known=[],rest=[],dic=D.w[l];
 const eat=(s,long)=>{s=s.normalize('NFC').replace(/[’`´]/g,"'");for(let t of s.match(/[\p{Script=Latin}]+(?:['-][\p{Script=Latin}]+)*/gu)||[]){t=t.toLowerCase();if(l==='fr')t=t.replace(/^(?:l|d|j|c|n|s|m|t|qu)'/,'');
   if(t.includes('-')){const j=t.replace(/-/g,'');if(dic[j]||!dic[t])t=j}
   if(t.length<2||t.length>18||seen.has(t))continue;const k=!!dic[t];if(STOP[l].has(t)&&!((NUM[l].has(t)||dic[t])&&strip(s.trim(),l).toLowerCase()===t))continue;if(long&&!k)continue;if(!k&&!/[aeiouyàâéèêëîïôöùûüœæ]/.test(t))continue;seen.add(t);(k?known:rest).push([t,seen.size])}};
 for(const s of lines)if(s.trim().split(/\s+/).length<=4)eat(s,false);
 if(known.length+rest.length<3)for(const s of lines)eat(s,true);
 return[...known,...rest].slice(0,24).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
/* سطور ورقة رياضيات: الفراغ الكبير داخل السطر يصبح علامة جدولة، حتى لا تختلط المسائل المتجاورة */
async function pdfRows(b){const d=await openPdf(b),out=[];try{for(let i=1;i<=Math.min(8,d.numPages);i++){const c=await(await d.getPage(i)).getTextContent(),R=[];for(const t of c.items){if(!t.str?.trim())continue;const y=t.transform[5],h=t.height||10,r=R.find(r=>Math.abs(r.y-y)<Math.max(3,h*.45)),o={x:t.transform[4],e:t.transform[4]+t.width,s:t.str.trim(),h};if(r)r.a.push(o);else R.push({y,a:[o]})}
 R.sort((a,b)=>b.y-a.y);for(const r of R){const rtl=r.a.filter(o=>/[\u0621-\u064a]/.test(o.s)).length>r.a.length/2;r.a.sort((a,b)=>rtl?b.x-a.x:a.x-b.x);let s='',e=null;for(const o of r.a){const g=e===null?0:rtl?e-o.e:o.x-e;s+=(e===null?'':g>Math.max(14,o.h*1.3)?'\t':g>o.h*.12?' ':'')+o.s;e=rtl?o.x:o.e}out.push(s)}}}finally{d.destroy()}return out}
/* جداول الجمع والطرح العمودية: رأس مرقّم، ثم صفوف، ثم answer. كل عمود مسألة */
async function colSums(b){const d=await openPdf(b),out=[];try{for(let n=1;n<=Math.min(200,d.numPages);n++){const pg=await d.getPage(n),c=await pg.getTextContent(),W=[];for(const t of c.items){if(!t.str?.trim())continue;const h=t.height||10,x0=t.transform[4],w=t.width/t.str.length,y=-t.transform[5]-h*.35;for(const m of t.str.matchAll(/\S+/g))W.push({s:m[0].replace(/[−–]/g,'-'),x:x0+m.index*w,e:x0+(m.index+m[0].length)*w,y,h})}
 W.sort((a,b)=>a.y-b.y||a.x-b.x);const J=[];for(const w of W){const q=J.findLast(z=>Math.abs(z.y-w.y)<3&&w.x-z.e>-1.5&&w.x-z.e<(z.s==='-'?6:1.2)&&/^-?\d*$/.test(z.s)&&/^\d+$/.test(w.s));if(q){q.s+=w.s;q.e=w.e}else J.push({...w})}
 for(const w of J){w.c=(w.x+w.e)/2;w.n=/^-?\d{1,5}$/.test(w.s)?+w.s:null}const A=J.filter(w=>/^answer/i.test(w.s)),Q=[];let pv=-1e9;
 for(const a of A){const Z=J.filter(w=>w.n!==null&&w.y>pv&&w.y<a.y-2),L=[];pv=a.y+8;for(const w of Z){const l=L.find(l=>Math.abs(l.y-w.y)<5);if(l)l.a.push(w);else L.push({y:w.y,a:[w]})}for(const l of L)l.a.sort((p,q)=>p.c-q.c);const hd=L.find(l=>l.a.length>=5&&l.a.every((w,i)=>!i||w.n===l.a[i-1].n+1));if(!hd)continue;const C=hd.a.map(w=>w.c),g=C[1]-C[0],D=C.map(()=>[]);let rows=0;for(const w of Z){if(w.y<=hd.y+4)continue;if(w.c<C[0]-g/2){rows++;continue}let i=0;C.forEach((x,j)=>{if(Math.abs(x-w.c)<Math.abs(C[i]-w.c))i=j});if(Math.abs(C[i]-w.c)<=g*.55)D[i].push(w)}
  if(rows<2)rows=Math.max(...D.map(x=>x.length));for(const x of D){const v=x.sort((p,q)=>p.y-q.y).slice(0,rows).map(w=>w.n);if(v.length===rows&&rows>1)Q.push({v})}}
 if(Q.length){const top=Math.min(...J.map(w=>w.y)),hy=A[0].y,t=J.filter(w=>w.y<hy&&w.y-top<115).map(w=>w.s).join(' ').replace(/[–−]/g,'-').match(/mix\s*\([^)]*\)[^0-9]*\d*|[+-]\s*\d\s*=\s*[+-]\s*\d+\s*[+-]\s*\d|\+\s*5\s*\/\s*-\s*5/i);out.push({q:Q,p:n,t:t?t[0].replace(/\s+/g,'').replace(/^mix.*$/i,'Mix +/− 10').replace(/=/,' = ').replace(/(\d)([+-])(\d)/,'$1 $2 $3').replace(/-/g,'−'):''})}
 pg.cleanup()}}finally{d.destroy()}return out}
/* ملف مصوّر من أكثر من صفحتين: تُقرأ كل صفحة وحدها. null إذا كان الملف نصيًا أو قصيرًا */
async function scanPages(f,step){if(!N)return null;let d;try{d=await openPdf(f)}catch{return null}let n=d.numPages,tx=0;try{for(let i=1;i<=Math.min(4,n);i++)tx+=(await(await d.getPage(i)).getTextContent()).items.reduce((s,t)=>s+(t.str?.match(/\d/g)||[]).length,0)}finally{d.destroy()}if(n<3||tx>=8)return null;const im=await pageImgs([f]),o=[];for(const[i,b]of im.entries()){step('أقرأ الصفحة '+(i+1)+' من '+im.length+'...');o.push(await job('ocr',await b64(b),false).catch(()=>[]))}return o}
/* صفحات الورقة صورًا، لقراءتها كما هي */
async function pageImgs(files,shrink){const o=[];for(const f of files){if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){let d;try{d=await openPdf(f)}catch(e){throw{code:e?.name==='PasswordException'?'locked':'native'}}try{for(let i=1;i<=d.numPages&&o.length<24;i++){const p=await d.getPage(i),v=p.getViewport({scale:1800/Math.max(p.getViewport({scale:1}).width,p.getViewport({scale:1}).height)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await p.render({canvasContext:x,viewport:v}).promise;o.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.85)))}}finally{d.destroy()}}else if(o.length<24)o.push(await shrink(f))}return o}
async function mathLines(files,shrink,step){const L=[];for(const[i,f]of files.entries()){step('أقرأ الملف '+(i+1)+' من '+files.length+'...');const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);let a=null;if(pdf){try{a=await pdfRows(f)}catch(e){if(e?.name==='PasswordException')throw{code:'locked'}}if(!a||(a.join('').match(/\d/g)||[]).length<4)a=null}
 if(!a){if(!N)throw{code:'scan'};step(pdf?'الملف مصوّر، أقرأ الصفحات على الجهاز...':'أقرأ الصورة على الجهاز...');a=await job('ocr',await b64(pdf?f:await shrink(f)),pdf);L.img=true}L.push(...a)}return L}
async function read(l,picked,shrink,step){const lines=[];
 for(const[i,f]of picked.entries()){step('أقرأ الملف '+(i+1)+' من '+picked.length+'...');const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);let a=[];
  if(pdf){try{a=await pdfLines(f)}catch(e){if(e?.name==='PasswordException')throw{code:'locked'}}if(a.join('').replace(/[^\p{Script=Latin}]/gu,'').length<6)a=null}
  if(!pdf||!a){if(!N)throw{code:'scan'};step(pdf?'الملف مصوّر، أقرأ الصفحات على الجهاز...':'أقرأ الصورة على الجهاز...');a=await job('ocr',await b64(pdf?f:await shrink(f)),pdf)}
  lines.push(...a)}
 return pickWords(lines,l)}
/* المعنى بلغة المستخدم */
const emoji=(w,l)=>D.w[l][w.toLowerCase()]?.[0]||'';
const quick=(w,l,u)=>{w=w.toLowerCase();if(u===l)return w;if(u==='ar'&&D.ar[l][w])return D.ar[l][w];const e=D.w[l][w];return e&&e[1]?(D.n[u]?.[e[0]]||''):''};
async function mean(ws,l,u){const o={},miss=[];for(const w of ws){const q=quick(w,l,u);if(q)o[w]=q;else miss.push(w)}
 if(miss.length&&N&&l!==u)try{const r=await job('translate',l,u==='fil'?'tl':u,JSON.stringify(miss));miss.forEach((w,i)=>{if(r[i])o[w]=r[i]})}catch{}
 return o}
/* النطق: تسجيل متحدث أصلي من ويكاموس، ثم صوت الجهاز */
/* أولًا: النطق الجاهز داخل التطبيق */
const pack=async(l,w)=>{try{const q=await fetch('voices/'+l+'_'+encodeURIComponent(w.replace(/[ -]/g,'_'))+'.wav');return q.ok?new Blob([await q.arrayBuffer()],{type:'audio/wav'}):null}catch{return null}};
const turn={};
async function voice(text,l,again,wav){const w=strip(text.trim(),l).toLowerCase(),k=l+':'+w;let net=false,i=again?(turn[k]??((await pack(l,w))?-1:0))+1:0;if(!again){const b=await pack(l,w);if(b){turn[k]=-1;return b}}
 if(N&&navigator.onLine&&!/\s/.test(w))for(let t=0;t<2;t++){try{const r=await job('pron',l,w,i);if(!r){if(i>0&&t===0){i=0;break}break}
   turn[k]=r.n;try{const b=await wav(blob(r.data,''));credit(k,r);return b}catch{i=r.n+1;continue}}catch{net=true;break}}
 if(N){const r=await job('deviceVoice',l,w).catch(()=>null);if(r)try{const b=await wav(blob(r.data,'audio/wav'));turn[k]=-1;credit(k,null);return b}catch{}}
 throw{code:navigator.onLine&&!net?'nopron':'offline'}}
const cr=()=>{try{return JSON.parse(localStorage.getItem('hero.credits'))||{}}catch{return{}}};
const credit=(k,r)=>{const c=cr();if(r)c[k]=[r.file,r.by,r.lic];else delete c[k];try{localStorage.setItem('hero.credits',JSON.stringify(c))}catch{}};
const hits=(ws,l)=>ws.filter(w=>D.w[l][w.toLowerCase()]).length;
window.HeroLocal={hits,colSums,read,mathLines,pageImgs,scanPages,mean,emoji,quick,voice,files,openPdf,credits:cr,b64,blob,
 UL:{ar:'العربية',en:'English',fr:'Français',ur:'اردو',hi:'हिन्दी',bn:'বাংলা',tr:'Türkçe',fa:'فارسی',id:'Bahasa Indonesia',es:'Español',de:'Deutsch',it:'Italiano',pt:'Português',ru:'Русский',fil:'Filipino',zh:'中文'},
 _pick:pickWords};
})();
