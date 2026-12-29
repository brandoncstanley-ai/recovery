/* This site holds only a locked copy of the app. The code in the QR link opens it on the phone; the code is never sent anywhere. */
(()=>{
const SALT='483431db2c0ae2f27ad1374d991bb730',ROUNDS=600000,box=document.getElementById('app'),K='elevate-access';
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(/mac/i.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
// iPhone: without a manifest, the Home Screen icon keeps this exact link, code included.
if(ios){const m=document.querySelector('link[rel=manifest]');if(m)m.remove()}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),un=h=>new Uint8Array((h.match(/../g)||[]).map(x=>parseInt(x,16)));
const clean=c=>{let t=c||'';try{t=decodeURIComponent(t)}catch(e){}return t.toUpperCase().replace(/[^A-Z0-9]/g,'')};
const pretty=c=>c.slice(0,5)+'-'+c.slice(5);
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let file=null,open=false;
const get=async()=>{if(file)return file;const r=await fetch('app.enc');if(!r.ok)throw new Error('net');return file=new Uint8Array(await r.arrayBuffer())};
async function derive(code){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:un(SALT),iterations:ROUNDS},k,256))}
async function run(key,code){
  const f=await get(),k=await crypto.subtle.importKey('raw',un(key),'AES-GCM',false,['decrypt']);
  let t;try{t=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:f.slice(0,12)},k,f.slice(12)))}catch(e){return false}
  store(K,JSON.stringify({code,key}));
  // Keep the code in the address so "Add to Home Screen" and sharing with a caregiver both work.
  if(clean(location.hash.slice(1))!==code)history.replaceState(null,'','#'+pretty(code));
  open=true;const s=document.createElement('script');s.textContent=t;document.body.append(s);return true;
}
function form(msg){
  box.innerHTML=`<main style="padding:28px 22px;max-width:520px;margin:auto"><img src="logo.png" alt="Elevate Oral Surgery" style="width:190px;background:#fff;border-radius:8px;padding:6px"><h1>Recovery guide</h1><p>This guide is for patients of Elevate Oral Surgery. Scan the QR code on your handout, or type the code printed under it.</p><form><label for="code">Code from your handout</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX"><p id="msg" role="alert" style="font-weight:700"></p><button class="btn">Open my guide</button></form><p>Lost your handout? Call the office at <a href="tel:+14236025170">423-602-5170</a>. In an emergency, call 911.</p></main>`;
  document.getElementById('msg').textContent=msg||'';
  box.querySelector('form').onsubmit=e=>{e.preventDefault();const c=clean(document.getElementById('code').value);if(c.length!==10){document.getElementById('msg').textContent='The code has 10 letters and numbers.';return}attempt(c)};
}
async function attempt(code,quiet){
  const m=document.getElementById('msg'),b=box.querySelector('button');if(m){m.textContent='Checking…';b.disabled=true}
  try{if(await run(await derive(code),code))return true;if(!quiet)form('That code did not work. Check it and try again.')}
  catch(e){if(!quiet)form(window.crypto&&crypto.subtle?'We could not load the guide. Check your internet connection and try again.':'Please update your phone’s browser, or call us.')}
  return false;
}
async function start(){
  const link=clean(location.hash.slice(1));let s=null;try{s=JSON.parse(store(K))}catch(e){}
  if(s&&s.key&&(!link||link===s.code)){try{if(await run(s.key,s.code))return}catch(e){return form('We could not load the guide. Check your internet connection and try again.')}}
  if(link.length===10){if(await attempt(link,!!(s&&s.key)))return;if(s&&s.key&&link!==s.code)try{if(await run(s.key,s.code))return}catch(e){}return form('That link did not work. It may be old. Type the code from your handout.')}
  form(s&&s.key?'The code has changed. Please type the new code from our office.':'');
}
addEventListener('hashchange',()=>{if(!open)start()});
start();
})();
