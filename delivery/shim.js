/* SM Foods web shim: Claude artifact 'claude.use(...)' APIs → Google Apps Script backend */
(function(){
var CFG=window.WEB_CFG||{},API=CFG.api,APP=CFG.app,KEY='web_ses_'+APP;
var ls=function(k){try{return localStorage.getItem(k)}catch(e){return null}},lss=function(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
var SES=null;try{SES=JSON.parse(ls(KEY)||'null')}catch(e){}
if(SES&&SES.exp<Date.now())SES=null;
/* auto logout when idle: admin 20 min, everyone else 5 min */
var ACT='web_act_'+APP,lastT=0;
function touch(force){var n=Date.now();if(force||n-lastT>4000){lastT=n;lss(ACT,String(n))}}
function idleMs(){return (SES&&SES.role==='admin'?20:5)*60000}
function idleCheck(){if(!SES)return false;var a=+ls(ACT)||0;if(!a){touch(true);return false}
  if(Date.now()-a>idleMs()){lss(KEY,null);lss('web_c2_'+APP+'_'+SES.uid,null);lss(ACT,null);location.reload();return true}return false}
if(SES)idleCheck();
['pointerdown','keydown','touchstart','scroll','click'].forEach(function(t){addEventListener(t,function(){if(SES)touch()},{passive:true,capture:true})});
setInterval(idleCheck,10000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)idleCheck()});
window.__idleCheck=idleCheck;
var clone=function(o){return o==null?o:JSON.parse(JSON.stringify(o))};
function diag(t){var tt=(/<title>([^<]*)/i.exec(t)||[])[1]||'',low=String(t).toLowerCase(),
  plain=String(t).replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,140);
  var m;
  if(/accounts\.google\.com|servicelogin|sign in|signin/.test(low))m='Apps Script ने Google साइन-इन मागितलं. Apps Script मध्ये Deploy → Manage deployments → ✏️ → Who has access = Anyone करा, New version द्या.';
  else if(/unable to open|does not exist|cannot be found|not found|404/.test(low))m='ॲपची Apps Script लिंक (config.js) चुकीची आहे. Deploy → Manage deployments मधली Web app URL config.js मध्ये टाका.';
  else if(/quota|too many times|exceeded|rate limit|limit exceeded/.test(low))m='Google ची मर्यादा संपली (खूप विनंत्या). उघडे जास्तीचे टॅब बंद करा आणि थोड्या वेळाने प्रयत्न करा.';
  else m='Apps Script ने ॲपऐवजी वेब पान दिलं.';
  return m+' ['+(tt||plain)+']'}
async function raw(body){
  var r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});
  var tx=await r.text(),j;try{j=JSON.parse(tx)}catch(_){throw new Error(diag(tx))}
  if(!j.ok){var e=new Error(j.error||'error');e.code=j.code||'error';if(e.code==='auth'&&SES){lss(KEY,null);location.reload()}throw e}
  return j;
}
var api=function(op,b){return raw(Object.assign({op:op,tok:SES&&SES.tok},b||{}))};

/* ---------- login ---------- */
function el(t,a,c){var e=document.createElement(t);for(var k in(a||{}))k==='style'?e.style.cssText=a[k]:(k.slice(0,2)==='on'?e[k]=a[k]:e.setAttribute(k,a[k]));[].concat(c||[]).forEach(function(x){e.append(x)});return e}
function showLogin(done){
  var isD=false;
  var err=el('div',{style:'color:#b3261e;font-size:13px;min-height:18px;margin:6px 0'});
  var f1=el('input',{id:'wl_a',name:'username',type:'text',autocomplete:'username',autocapitalize:'off',autocorrect:'off',spellcheck:'false',inputmode:'text',placeholder:isD?'टीम कोड / Team code':'मोबाइल नंबर / Mobile (ॲडमिन: admin)',style:inp()});
  var f2=isD?null:el('input',{id:'wl_b',name:'password',type:'password',autocomplete:'current-password',placeholder:'PIN / पासवर्ड',style:inp()});
  var btn=el('button',{id:'wl_go',type:'submit',style:'width:100%;padding:13px;border:0;border-radius:10px;background:#0b6e4f;color:#fff;font-size:16px;font-weight:700;margin-top:6px',onclick:function(ev){ev.preventDefault();go()}},'आत जा / Enter');
  function inp(){return 'width:100%;box-sizing:border-box;padding:12px;margin-top:8px;border:1px solid #bbb;border-radius:10px;font-size:16px'}
  async function go(){btn.disabled=true;err.textContent='';
    try{var j=await raw(isD?{op:'login',key:f1.value.trim()}:{op:'login',phone:f1.value.trim(),pin:f2.value});
      SES={tok:j.tok,uid:j.uid,role:j.role,name:j.name,exp:Date.now()+29*864e5};lss(KEY,JSON.stringify(SES));touch(true);
      try{if(window.PasswordCredential&&navigator.credentials&&navigator.credentials.store&&f2){var pr=navigator.credentials.store(new PasswordCredential({id:f1.value.trim(),password:f2.value,name:j.name||f1.value.trim()}));if(pr&&pr.catch)pr.catch(function(){})}}catch(_){}
      ov.remove();done()}
    catch(e){err.textContent=e.message||'Error';btn.disabled=false}}
  var ov=el('div',{style:'position:fixed;inset:0;z-index:99999;background:#f4f7f5;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif'},
    el('div',{style:'background:#fff;border-radius:16px;padding:22px;width:100%;max-width:360px;box-shadow:0 6px 24px rgba(0,0,0,.12)'},
      [el('h2',{style:'margin:0 0 4px;color:#0b6e4f'},'SM Foods'),el('div',{style:'color:#555;font-size:14px'},APP==='delivery'?'डिलिव्हरी ॲप – लॉगिन / Login':'हजेरी ॲप – लॉगिन / Login'),el('form',{id:'wl_form',autocomplete:'on',onsubmit:function(ev){ev.preventDefault();go()}},[f1,f2||'',err,btn])]));
  (document.body?Promise.resolve():new Promise(function(r){addEventListener('DOMContentLoaded',r)})).then(function(){document.body.append(ov);f1.focus()});
  ov.addEventListener('keydown',function(e){if(e.key==='Enter')go()});
}
var ready=new Promise(function(res){SES?res():showLogin(res)}).then(function(){restore();window.__me={uid:SES.uid,role:SES.role,name:SES.name};window.__logout=function(){lss(KEY,null);lss(CK(),null);location.reload()}});

/* ---------- db ---------- */
var cols={},docSubs={},parent=function(p){return p.split('/').slice(0,-1).join('/')};
function colOf(p){return cols[p]||(cols[p]={docs:{},since:0,subs:[],loaded:false,err:null})}
function snapOf(c,filters){
  var arr=Object.keys(c.docs).filter(function(id){var d=c.docs[id].data;if(!d)return false;
    return filters.every(function(f){var x=d[f[0]],v=f[2];return f[1]==='>='?x>=v:f[1]==='>'?x>v:f[1]==='<='?x<=v:f[1]==='<'?x<v:x===v})})
   .map(function(id){var d=c.docs[id].data;return{id:id,exists:true,data:function(){return clone(d)}}});
  return{docs:arr,size:arr.length,empty:!arr.length};
}
function fire(path){var c=cols[path];if(!c||!c.loaded)return;c.subs.slice().forEach(function(s){s.next(snapOf(c,s.filters))})}
function mergeList(path,res){
  var c=colOf(path);
  var changed=false;
  res.docs.forEach(function(d){var cur=c.docs[d.id];if(cur&&(cur.pending||cur.upd>d.upd))return;
    if(!cur||JSON.stringify(cur.data)!==JSON.stringify(d.data))changed=true;c.docs[d.id]={data:d.data,upd:d.upd}});
  c.since=Math.max(c.since,res.now||0);
  var first=!c.loaded;c.loaded=true;saveSoon();
  if(first)c.subs.forEach(function(s){s.next(snapOf(c,s.filters))});else if(changed)fire(path);
}

/* ---------- झटपट उघडण्यासाठी: मागचा डेटा फोनवर साठवा, आधी तोच दाखवा, मग नवीन आणा ---------- */
var CK=function(){return 'web_c2_'+APP+'_'+(SES&&SES.uid)},docCache={},saveT=null;
function restore(){try{if(!SES)return;var o=JSON.parse(ls(CK())||'null');if(!o)return;
  Object.keys(o.c||{}).forEach(function(p){var c=colOf(p);c.docs=o.c[p].docs;c.since=o.c[p].since;c.loaded=true});docCache=o.d||{}}catch(e){}}
function saveSoon(){if(saveT)return;saveT=setTimeout(function(){saveT=null;try{if(!SES)return;var c={};
  Object.keys(cols).forEach(function(p){var k=cols[p];if(!k.loaded)return;var d={};Object.keys(k.docs).forEach(function(i){if(k.docs[i].data&&!k.docs[i].pending)d[i]={data:k.docs[i].data,upd:k.docs[i].upd}});c[p]={docs:d,since:k.since}});
  var t=JSON.stringify({c:c,d:docCache});if(t.length<3500000)lss(CK(),t)}catch(e){}},1500)}
var ticking=false,again=false;
async function tick(){
  if(!SES)return;if(ticking){again=true;return}ticking=true;
  try{
    var items=[],meta=[];
    Object.keys(cols).forEach(function(p){if(cols[p].subs.length){items.push({op:'list',path:p,since:cols[p].since});meta.push({t:'c',p:p})}});
    Object.keys(docSubs).forEach(function(p){if(docSubs[p].length){items.push({op:'get',path:p});meta.push({t:'d',p:p})}});
    if(!items.length)return;
    var j=await api('multi',{items:items});
    j.res.forEach(function(r,i){var m=meta[i];
      if(m.t==='c'){var c=cols[m.p];if(!r.ok){if(!c.loaded)c.subs.slice().forEach(function(s){s.err&&s.err({code:r.code,message:r.error})});return}mergeList(m.p,r)}
      else{var L=docSubs[m.p]||[];if(!r.ok){L.forEach(function(s){if(!s.got)s.err&&s.err({code:r.code,message:r.error})});return}
        var sig=JSON.stringify(r.data);docCache[m.p]={exists:!!r.exists,data:r.data};saveSoon();L.forEach(function(s){if(s.got&&s.sig===sig)return;s.got=true;s.sig=sig;s.next({id:m.p.split('/').pop(),exists:!!r.exists,data:function(){return clone(r.data)}})})}
    });
  }catch(e){}finally{ticking=false;if(again){again=false;setTimeout(tick,0)}}
}
/* दर ८ सेकंदांनी: आधी फक्त "बदल झाला का?" हा हलका प्रश्न; बदल असेल तरच डेटा आणतो (म्हणून जलद आणि स्मूथ) */
var lastStamp=null,lastFull=0,pinging=false;
async function smartTick(){if(!SES||pinging||ticking)return;pinging=true;
  try{var j=await api('stamp');if(j.s!==lastStamp||Date.now()-lastFull>45000){lastStamp=j.s;lastFull=Date.now();await tick()}}catch(e){}finally{pinging=false}}
setInterval(function(){if(!document.hidden)smartTick()},6000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)smartTick()});
addEventListener('online',tick);
async function write(op,path,data){
  var pc=cols[parent(path)],id=path.split('/').pop(),prev=pc&&pc.docs[id];
  if(pc){var nv=op==='delete'?null:op==='set'?clone(data):Object.assign({},prev&&prev.data||{},clone(data));pc.docs[id]={data:nv,upd:Date.now(),pending:true};fire(parent(path))}
  try{var j=await api(op,{path:path,data:data});
    if(pc){pc.docs[id]={data:j.data,upd:j.upd};fire(parent(path))}docCache[path]={exists:!!j.data,data:j.data};saveSoon();
    (docSubs[path]||[]).forEach(function(s){s.sig=JSON.stringify(j.data);s.got=true;s.next({id:id,exists:!!j.data,data:function(){return clone(j.data)}})});
  }catch(e){if(pc){pc.docs[id]=prev||{data:null,upd:0};fire(parent(path))}throw e}
}
function docRef(path){var id=path.split('/').pop();return{id:id,path:path,
  get:async function(){var j=await api('get',{path:path});return{id:id,exists:!!j.exists,data:function(){return clone(j.data)}}},
  set:function(v){return write('set',path,v)},update:function(v){return write('update',path,v)},delete:function(){return write('delete',path)},
  onSnapshot:function(next,err){var s={next:next,err:err};(docSubs[path]=docSubs[path]||[]).push(s);var dc=docCache[path];if(dc){s.got=true;s.sig=JSON.stringify(dc.data);setTimeout(function(){next({id:id,exists:dc.exists,data:function(){return clone(dc.data)}})},0)}setTimeout(tick,0);return function(){docSubs[path]=docSubs[path].filter(function(x){return x!==s})}}}}
function query(path,fl){return{
  where:function(f,op,v){return query(path,fl.concat([[f,op,v]]))},
  get:async function(){var j=await api('list',{path:path,since:0});var c={docs:{}};j.docs.forEach(function(d){c.docs[d.id]={data:d.data}});return snapOf(c,fl)},
  onSnapshot:function(next,err){var c=colOf(path),s={next:next,err:err,filters:fl};c.subs.push(s);if(c.loaded)setTimeout(function(){next(snapOf(c,fl))},0);else setTimeout(tick,0);return function(){c.subs=c.subs.filter(function(x){return x!==s})}}}}
var db={doc:docRef,collection:function(p){var q=query(p,[]);q.path=p;q.doc=function(id){return docRef(p+'/'+(id||(Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4))))};return q}};

var user={id:async function(){return SES.uid},isOwner:async function(){return SES.role==='admin'},canEdit:async function(){return SES.role==='admin'},can:async function(){return true}};
var downloads={save:async function(r){var b=r.data instanceof Blob?r.data:new Blob([r.data]);var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=r.filename;document.body.append(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);return{status:'saved'}}};
var assets={upload:function(blob){return new Promise(function(res,rej){var fr=new FileReader();fr.onload=async function(){try{var j=await api('upload',{b64:String(fr.result).split(',')[1],mime:blob.type||'image/jpeg'});res({id:j.id,url:window.__blob(j.id)})}catch(e){rej(e)}};fr.onerror=rej;fr.readAsDataURL(blob)})}};
window.claude={use:async function(n){await ready;return({db:db,user:user,downloads:downloads,assets:assets})[n]||null}};
window.__blob=function(id){return'https://lh3.googleusercontent.com/d/'+id};
window.__loc=function(){return new Promise(function(res){try{if(!navigator.geolocation)return res(null);var t=setTimeout(function(){res(null)},9000);navigator.geolocation.getCurrentPosition(function(p){clearTimeout(t);res({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy),at:Date.now()})},function(){clearTimeout(t);res(null)},{enableHighAccuracy:true,timeout:8000,maximumAge:0})}catch(e){res(null)}})};

/* ---------- logout + employee accounts (admin) ---------- */
ready.then(function(){
  var bar=el('div',{id:'wbar',style:'position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:9000;display:flex;gap:6px;font:12px system-ui,sans-serif'});
  function pill(t,f,id){return el('button',{id:id||'',style:'padding:5px 9px;border:1px solid #0b6e4f55;border-radius:99px;background:#fffd;color:#0b6e4f;font-size:12px',onclick:f},t)}
  if(SES.role==='admin')bar.append(pill('👥 '+(APP==='delivery'?'खाती / Staff':'कर्मचारी / Staff'),openAccts,'w_staff'));
  window.__openAccts=openAccts;
  if(APP==='attendance')bar.append(pill('⎋ बाहेर / Logout',function(){lss(KEY,null);lss(CK(),null);location.reload()},'w_out'));
  (document.body?Promise.resolve():new Promise(function(r){addEventListener('DOMContentLoaded',r)})).then(function(){var host=APP==='attendance'?document.querySelector('.top'):(APP==='delivery'&&bar.children.length?document.querySelector('.top-in'):null);if(host){bar.style.cssText='display:flex;gap:6px;font:12px system-ui,sans-serif;flex-wrap:wrap';host.append(bar)}else document.body.append(bar)});
});
async function openAccts(){
  var ov=el('div',{style:'position:fixed;inset:0;z-index:99998;background:#0007;display:flex;align-items:flex-end;justify-content:center'});
  var box=el('div',{style:'background:#fff;color:#111;width:100%;max-width:480px;max-height:90vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px;font:14px system-ui,sans-serif'});
  ov.append(box);ov.onclick=function(e){if(e.target===ov)ov.remove()};document.body.append(ov);
  var list=[],unl=[],D=APP==='delivery',RL={main:'मुख्य ॲडमिन',sub:'सब ॲडमिन',delivery:'डिलिव्हरीवाला',sales:'सेल्समन',viewer:'फक्त पाहणारा'};
  async function load(){try{var r=await api('acct.list');list=r.list;unl=r.users||[]}catch(e){box.textContent=e.message;return}draw()}
  function draw(){
    box.replaceChildren(el('h3',{style:'margin:0 0 8px'},'कर्मचारी खाती / Staff accounts'));
    list.forEach(function(a){var pin=el('input',{placeholder:'नवा PIN',inputmode:'numeric',style:'width:90px;padding:6px;border:1px solid #bbb;border-radius:8px'});
      box.append(el('div',{style:'display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid #eee'},[
        el('div',{style:'flex:1;min-width:140px'},[el('b',{},a.name),el('div',{style:'color:#666;font-size:12px'},a.phone+(D?' · '+(RL[a.role]||a.role):'')+(a.active?'':' · बंद / off'))]),pin,
        el('button',{style:'padding:6px 9px',onclick:async function(){if(!pin.value)return;try{list=(await api('acct.save',{uid:a.uid,name:a.name,phone:a.phone,pin:pin.value,active:a.active,role:a.role})).list;draw()}catch(e){alert(e.message)}}},'PIN बदला'),
        el('button',{style:'padding:6px 9px',onclick:async function(){try{list=(await api('acct.save',{uid:a.uid,name:a.name,phone:a.phone,active:!a.active,role:a.role})).list;draw()}catch(e){alert(e.message)}}},a.active?'बंद करा':'चालू करा')]))});
    var n=el('input',{id:'ac_n',placeholder:'नाव / Name',style:'width:100%;box-sizing:border-box;padding:10px;margin-top:8px;border:1px solid #bbb;border-radius:8px'}),
        p=el('input',{id:'ac_p',placeholder:'मोबाइल नंबर / Mobile',inputmode:'tel',style:'width:100%;box-sizing:border-box;padding:10px;margin-top:8px;border:1px solid #bbb;border-radius:8px'}),
        k=el('input',{id:'ac_k',placeholder:'PIN (किमान ४ अंक)',inputmode:'numeric',style:'width:100%;box-sizing:border-box;padding:10px;margin-top:8px;border:1px solid #bbb;border-radius:8px'});
    var rs=D?el('select',{id:'ac_r',style:'width:100%;box-sizing:border-box;padding:10px;margin-top:8px;border:1px solid #bbb;border-radius:8px'},Object.keys(RL).map(function(x){var o=el('option',{value:x},RL[x]);if(x==='delivery')o.selected=true;return o})):null;
    var ln=(D&&unl.length)?el('select',{id:'ac_l',style:'width:100%;box-sizing:border-box;padding:10px;margin-top:8px;border:1px solid #bbb;border-radius:8px',onchange:function(){var u=unl.filter(function(x){return x.id===ln.value})[0];if(u){n.value=u.name;if(rs)rs.value=u.role}}},[el('option',{value:''},'— जुना वापरकर्ता जोडायचा? (नाही / new) —')].concat(unl.map(function(x){return el('option',{value:x.id},x.name+' ('+(RL[x.role]||x.role)+')')}))):null;
    box.append(el('h4',{style:'margin:14px 0 0'},D?'नवीन खातं / Add account':'नवीन कर्मचारी / Add employee'),ln||'',n,p,k,rs||'',
      el('button',{id:'ac_add',style:'width:100%;padding:12px;margin-top:10px;border:0;border-radius:10px;background:#0b6e4f;color:#fff;font-weight:700',onclick:async function(){try{list=(await api('acct.save',{name:n.value,phone:p.value,pin:k.value,role:rs?rs.value:undefined,link:ln&&ln.value?ln.value:undefined})).list;draw()}catch(e){alert(e.message)}}},'जोडा / Add'),
      el('button',{style:'width:100%;padding:10px;margin-top:8px;border:1px solid #ccc;border-radius:10px;background:#fff',onclick:function(){ov.remove()}},'बंद / Close'));
  }
  load();
}
})();
