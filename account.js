// Account page: sign in, profile, donor settings. Replaces me.js and auth.js.
(()=>{const root=document.getElementById("acc");if(!root||!db)return;
const back=location.href.split(/[?#]/)[0];
// true only when arriving from a Google or email sign-in link (read before Supabase clears the address)
const fromLink=/access_token=|[?&]code=/.test(location.hash+location.search)&&!/type=recovery/.test(location.hash);
let view="in",recovery=false,D=null,photo="",seq=0,sent=null,formError="",googleOn=false,busy=false,wait=0,clock;
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
// The page that sent the person here. Saved only if they turn out to be signed out.
let cameFrom=null;
try{const r=new URL(document.referrer),page=r.pathname.split("/").pop();
 if(r.origin===location.origin&&/^(request|donor|search|activity|notifications|card)\.html$/.test(page))cameFrom=page}catch{}
function nextPage(){try{const n=JSON.parse(store.get("ll_return"));return n&&Date.now()-n.at<36e5?n.page:null}catch{return null}}
// Supabase error wording, in plain language
const ERRORS=[[/invalid login credentials/i,"Wrong email or password.","ইমেইল বা পাসওয়ার্ড ভুল।"],[/email not confirmed/i,"Confirm your email first. Check your inbox.","আগে ইমেইল নিশ্চিত করুন। ইনবক্স দেখুন।"],[/already registered|already exists/i,"This email already has an account. Sign in instead.","এই ইমেইলে অ্যাকাউন্ট আছে। লগইন করুন।"],[/rate limit|too many|security purposes/i,"Too many tries. Wait a few minutes and try again.","অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে করুন।"],[/password should|weak password|at least/i,"Choose a stronger password.","আরও শক্ত পাসওয়ার্ড দিন।"],[/not authorized|error sending/i,"We couldn't send the email. Please contact support.","ইমেইল পাঠানো যায়নি। সহায়তায় যোগাযোগ করুন।"],[/fetch|network/i,"No connection. Check your internet and try again.","ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"]];
const plain=m=>{const e=ERRORS.find(x=>x[0].test(m));return e?t(e[1],e[2]):m};
const TYPOS={"gmial.com":"gmail.com","gamil.com":"gmail.com","gmai.com":"gmail.com","gmail.con":"gmail.com","gmail.co":"gmail.com","yaho.com":"yahoo.com","yahooo.com":"yahoo.com","hotmial.com":"hotmail.com","outlok.com":"outlook.com"};
const get=async q=>{const {data,error}=await q;if(error)throw error;return data};
const password=(label,auto)=>`<label>${label}<input name="pw" type="password" minlength="8" autocomplete="${auto}" required></label><label class="show"><input type="checkbox" data-show>${t("Show password","পাসওয়ার্ড দেখুন")}</label>`;

const emailField=()=>`<label>${t("Email","ইমেইল")}<input name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${esc(store.get("ll_email")||"")}" required></label><button type="button" class="link" data-a="typo" hidden></button>`;
const brand=(title,sub)=>`<div class="brand"><img src="logo.svg" alt=""><h1>${title}</h1><p class="sub">${sub}</p></div>`;
const alerts=()=>`<p class="alert" id="offline" ${navigator.onLine?"hidden":""}>${t("You're offline. Connect to the internet to sign in.","আপনি অফলাইনে। লগইন করতে ইন্টারনেট চালু করুন।")}</p>${typeof inApp!=="undefined"&&inApp?`<p class="alert">${t("Open this page in Chrome or Safari. Sign-in may not work inside Facebook or Messenger.","Chrome বা Safari-তে খুলুন। Facebook বা Messenger-এর ভেতরে লগইন নাও হতে পারে।")}</p>`:""}`;
const errorBox=()=>`<p class="alert" role="alert" data-error ${formError?"":"hidden"}>${esc(formError)}</p>`;

function guest(){
 if(view==="sent")return `<div class="box center">${brand(t("Check your email","ইমেইল দেখুন"),esc(sent.email))}<p>${sent.kind==="signup"?t("Open the link we sent to confirm your account.","অ্যাকাউন্ট নিশ্চিত করতে পাঠানো লিংক খুলুন।"):sent.kind==="reset"?t("Open the link we sent to set a new password.","নতুন পাসওয়ার্ড দিতে পাঠানো লিংক খুলুন।"):t("Open the link we sent to sign in. No password needed.","লগইন করতে পাঠানো লিংক খুলুন। পাসওয়ার্ড লাগবে না।")}</p><p class="sub">${t("Nothing there? Check your spam folder.","না পেলে স্প্যাম ফোল্ডার দেখুন।")}</p>${errorBox()}<button type="button" data-a="resend" ${wait?"disabled":""}>${resendLabel()}</button><button type="button" class="alt" data-a="in">${t("Change email","ইমেইল বদলান")}</button></div>`;
 if(view==="forgot")return brand(t("Reset your password","পাসওয়ার্ড রিসেট"),t("We'll email you a link.","আমরা ইমেইলে লিংক পাঠাব।"))+alerts()+`<form data-f="forgot">${emailField()}${errorBox()}<button>${t("Send reset link","রিসেট লিংক পাঠান")}</button><button type="button" class="link" data-a="in">${t("Back to sign in","লগইনে ফিরুন")}</button></form>`;
 const up=view==="up";
 return brand(up?t("Join LifeLink BD","LifeLink BD-তে যোগ দিন"):t("Welcome back","আবার স্বাগতম"),nextPage()?t("Sign in to continue where you left off.","যেখানে ছিলেন সেখানে ফিরতে লগইন করুন।"):t("Request blood or become a donor.","রক্তের অনুরোধ করুন বা রক্তদাতা হোন।"))+alerts()+
 `<div class="seg" role="tablist"><button type="button" role="tab" data-a="in" aria-selected="${!up}">${t("Sign in","লগইন")}</button><button type="button" role="tab" data-a="up" aria-selected="${up}">${t("Create account","অ্যাকাউন্ট খুলুন")}</button></div>
 ${googleOn?`<button type="button" class="google" data-a="google"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" height="20"> ${t("Continue with Google","Google দিয়ে চালিয়ে যান")}</button><p class="or">${t("or use email","অথবা ইমেইল")}</p>`:""}
 <form data-f="auth">${emailField()}${password(t("Password (8+ characters)","পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"),up?"new-password":"current-password")}<p class="sub" data-caps hidden>${t("Caps Lock is on.","Caps Lock চালু আছে।")}</p>${up?`<meter min="0" max="4" low="2" high="3" optimum="4" value="0" data-meter></meter><p class="sub" data-strength></p>`:""}${errorBox()}
 <button>${up?t("Create my account","অ্যাকাউন্ট তৈরি করুন"):t("Sign in","লগইন")}</button><button type="button" class="alt" data-a="magic">${t("Email me a sign-in link","ইমেইলে লগইন লিংক পাঠান")}</button>
 ${up?`<p class="sub center">${t("By creating an account you agree to the","অ্যাকাউন্ট খুললে আপনি মেনে নিচ্ছেন")} <a href="terms.html">${t("Terms","শর্তাবলি")}</a> ${t("and","ও")} <a href="privacy.html">${t("Privacy Policy","গোপনীয়তা নীতি")}</a>.</p>`:`<button type="button" class="link" data-a="forgot">${t("Forgot password?","পাসওয়ার্ড ভুলে গেছেন?")}</button>`}</form>`}

const resendLabel=()=>wait?t(`Resend in ${wait}s`,`${wait} সেকেন্ড পরে আবার পাঠান`):t("Resend email","আবার পাঠান");
function cooldown(){clearInterval(clock);wait=60;clock=setInterval(()=>{wait--;if(!wait)clearInterval(clock);const b=root.querySelector("[data-a=resend]");if(b){b.textContent=resendLabel();b.disabled=!!wait}},1000)}
async function send(kind,email){
 await get(kind==="signup"?db.auth.resend({type:"signup",email,options:{emailRedirectTo:back}}):kind==="reset"?db.auth.resetPasswordForEmail(email,{redirectTo:back}):db.auth.signInWithOtp({email,options:{emailRedirectTo:back}}))}
function showSent(kind,email){sent={kind,email};view="sent";formError="";cooldown();draw()}
function fail(x){formError=plain(x.message);const el=root.querySelector("[data-error]");if(el){el.textContent=formError;el.hidden=false}else say(formError)}
// One action at a time, with visible progress
async function run(b,fn){if(busy)return;busy=true;formError="";const label=b.innerHTML;b.disabled=true;b.textContent=t("Please wait…","অপেক্ষা করুন…");const el=root.querySelector("[data-error]");if(el)el.hidden=true;
 try{await fn()}catch(x){fail(x)}finally{busy=false;if(b.isConnected){b.disabled=false;b.innerHTML=label}}}

const newPassword=()=>`<h1>${t("Set a new password","নতুন পাসওয়ার্ড দিন")}</h1><form data-f="pw">${password(t("New password (8+ characters)","নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"),"new-password")}<button>${t("Save password","পাসওয়ার্ড সংরক্ষণ")}</button></form>`;

function member(){const {profile:p,donor:d,contact:c,donations}=D,n=(donations||[]).length;
 const name=p?.full_name||d?.display_name||user.email;
 const badge=n>=10?t("Gold donor","গোল্ড দাতা"):n>=5?t("Silver donor","সিলভার দাতা"):n?t("Life saver","জীবন রক্ষাকারী"):"";
 const todo=[!c?.phone&&t("Add your mobile number to send requests.","অনুরোধ পাঠাতে মোবাইল নম্বর দিন।"),!photo&&t("Add a profile photo. Donors need one.","প্রোফাইল ছবি দিন। দাতাদের জন্য আবশ্যক।")].filter(Boolean);
 const tomorrow=new Date(Date.now()+864e5).toLocaleDateString("en-CA");
 const field=(label,name,value,extra)=>`<label>${label}<input name="${name}" value="${esc(value||"")}" ${extra}></label>`;
 const phone='type="tel" inputmode="numeric" maxlength="11" pattern="01[3-9][0-9]{8}" placeholder="01XXXXXXXXX"';
 return `<div class="box profile"><label class="photo">${photo?`<img src="${photo}" alt="">`:`<span class="none">+</span>`}<span>${t("Change photo","ছবি বদলান")}</span><input type="file" accept="image/*" data-photo></label>
 <h2>${esc(name)}</h2><p class="sub">${esc(user.email)}</p><div class="chips">${d?`<b>${esc(d.abo+d.rh)}</b><b>${n} ${t("donations","রক্তদান")}</b>`:""}${badge?`<b>${badge}</b>`:""}</div></div>
 ${todo.length?`<div class="box todo">${todo.map(x=>`<p>${x}</p>`).join("")}</div>`:""}
 <form data-f="me"><h2>${t("Personal details","ব্যক্তিগত তথ্য")}</h2>${field(t("Full name","পুরো নাম"),"full_name",p?.full_name,'maxlength="80" autocomplete="name"')}${field(t("Area you live in","আপনার এলাকা"),"area",p?.area,'maxlength="80"')}${field(t("Your mobile number","আপনার মোবাইল নম্বর"),"phone",c?.phone,phone+(c?.phone?" required":""))}${field(t("Emergency contact number","জরুরি যোগাযোগ নম্বর"),"emergency_contact",p?.emergency_contact,phone)}<button>${t("Save","সংরক্ষণ")}</button></form>
 ${d?`<form data-f="pause"><h2>${t("Donor settings","দাতা সেটিংস")}</h2><p><b>${d.available&&!d.resume_on?t("You are available to donate.","আপনি রক্ত দিতে প্রস্তুত।"):d.resume_on?t("Alerts paused until ","বার্তা বন্ধ থাকবে ")+esc(d.resume_on):t("You are not available.","আপনি এখন প্রস্তুত নন।")}</b></p>${d.last_donation?`<p class="sub">${t("Last donation","সর্বশেষ রক্তদান")}: ${esc(d.last_donation)}</p>`:""}
  ${d.available&&!d.resume_on?"":`<button type="button" data-a="resume">${t("I am available now","আমি এখন প্রস্তুত")}</button>`}<label>${t("Pause alerts until","কবে পর্যন্ত বন্ধ রাখবেন")}<input type="date" name="until" min="${tomorrow}" required></label><button class="alt">${t("Pause","বন্ধ রাখুন")}</button></form>`
 :`<div class="box"><h2>${t("Become a donor","রক্তদাতা হোন")}</h2><p class="sub">${t("Get requests from people near you.","কাছের মানুষের অনুরোধ পান।")}</p><a class="btn" href="donor.html">${t("Create donor profile","দাতা প্রোফাইল তৈরি করুন")}</a></div>`}
 <div class="box"><button type="button" class="nsw" role="switch" aria-checked="${pushOn}" data-a="push"><span>${t("Notifications","নোটিফিকেশন")}</span><span class="sw-track" aria-hidden="true"></span></button><p class="sub" role="status">${t("Get alerts on this phone, even when the app is closed.","অ্যাপ বন্ধ থাকলেও এই ফোনে বার্তা পান।")}</p></div>
 <nav class="box menu">${[["activity",t("My activity","আমার কার্যক্রম")],["notifications",t("Notifications","নোটিফিকেশন")],d&&["card",t("My donor ID","আমার দাতা আইডি")],d&&["donor",t("Edit donor profile","দাতা প্রোফাইল সম্পাদনা")],["contact",t("Help and support","সহায়তা")],["privacy",t("Privacy","গোপনীয়তা")]].filter(Boolean).map(([h,l])=>`<a href="${h}.html">${l}</a>`).join("")}</nav>
 <button type="button" class="alt" data-a="export">${t("Download my data","আমার তথ্য ডাউনলোড")}</button><button type="button" class="alt" id="out" data-a="out">${t("Log out","লগআউট")}</button>
 <p>&nbsp;</p><details><summary>${t("Delete my account","আমার অ্যাকাউন্ট মুছুন")}</summary><div><p>${t("This permanently deletes your account and data. Type DELETE to confirm.","অ্যাকাউন্ট ও তথ্য স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে DELETE লিখুন।")}</p><label>DELETE<input data-confirm autocomplete="off" autocapitalize="characters"></label><button type="button" class="hold" data-hold disabled>${t("Hold to delete permanently","মুছতে চেপে ধরে রাখুন")}</button></div></details>`}

let pushOn=false;
const readPush=async()=>{try{pushOn=!!(await Push.get())}catch{pushOn=false}root.querySelector(".nsw")?.setAttribute("aria-checked",pushOn)};
async function switchPush(el){el.disabled=true;const want=!pushOn,flip=on=>{el.setAttribute("aria-checked",on);el.classList.remove("squash");el.offsetWidth;el.classList.add("squash")};
 flip(want);
 try{if(want)await enablePush();else{await Push.disable();say(t("Notifications are off.","নোটিফিকেশন বন্ধ হয়েছে।"))}}catch(x){say(x.message)}
 await readPush();if(pushOn!==want)flip(pushOn);el.disabled=false}
function draw(){
 // keep what the person has typed when the language changes
 const typed=[...root.querySelectorAll("form input[name]")].filter(i=>i.value!==i.defaultValue).map(i=>[i.closest("form").dataset.f,i.name,i.value]);
 document.title=(user?t("My profile","আমার প্রোফাইল"):t("Sign in","লগইন"))+" | LifeLink BD";
 root.innerHTML=recovery?newPassword():!user?guest():D?member():'<div class="skel"></div><div class="skel"></div>';
 if(root.querySelector(".nsw"))readPush();
 typed.forEach(([f,n,v])=>{const i=root.querySelector(`form[data-f="${f}"] [name="${n}"]`);if(i)i.value=v})}

async function load(){const n=++seq,uid=user?.id;if(!uid){D=null;photo="";return draw()}
 draw();
 try{const [data,file]=await Promise.all([get(db.rpc("my_data")),db.storage.from("avatars").download(uid)]);if(n!==seq)return;
  if(photo)URL.revokeObjectURL(photo);photo=file.data?URL.createObjectURL(file.data):"";D=data;draw()}
 catch(x){if(n!==seq)return;say(x.message);root.innerHTML=`<div class="box">${t("Could not load. Check your connection.","লোড হয়নি। ইন্টারনেট দেখুন।")}<button type="button" data-a="retry">${t("Try again","আবার চেষ্টা")}</button></div>`}}

async function upload(file){if(!file)return;
 try{const im=await createImageBitmap(file),s=Math.min(im.width,im.height),c=Object.assign(document.createElement("canvas"),{width:400,height:400});
  c.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,400,400);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.85));
  const {error}=await db.storage.from("avatars").upload(user.id,blob,{upsert:true,contentType:"image/jpeg"});
  if(error)return say(error.message);say(t("Photo saved.","ছবি সংরক্ষিত।"));load()}
 catch{say(t("Choose a JPG or PNG photo.","JPG বা PNG ছবি দিন।"))}}

root.addEventListener("change",e=>{const el=e.target;
 if(el.matches("[data-show]"))el.closest("form").querySelector("[name=pw]").type=el.checked?"text":"password";
 if(el.matches("[data-photo]"))upload(el.files[0])});
root.addEventListener("keyup",e=>{const c=root.querySelector("[data-caps]");if(c&&e.target.name==="pw"&&e.getModifierState)c.hidden=!e.getModifierState("CapsLock")});
root.addEventListener("focusout",e=>{if(e.target.name!=="email")return;const [name,domain]=e.target.value.split("@"),fix=TYPOS[domain?.toLowerCase()],b=root.querySelector("[data-a=typo]");if(!b)return;
 b.hidden=!fix;if(fix){b.dataset.v=name+"@"+fix;b.textContent=t("Did you mean ","আপনি কি বোঝাতে চেয়েছেন ")+b.dataset.v+"?"}});
root.addEventListener("input",e=>{const m=root.querySelector("[data-meter]");if(m&&e.target.name==="pw"){const v=e.target.value,n=v.length<8?0:1+[v.length>=12,/[a-z]/.test(v)&&/[A-Z]/.test(v),/\d/.test(v),/[^A-Za-z0-9]/.test(v)].filter(Boolean).length;m.value=Math.min(n,4);
  root.querySelector("[data-strength]").textContent=!v?"":n<2?t("Weak password","দুর্বল পাসওয়ার্ড"):n<4?t("Fair password","মোটামুটি পাসওয়ার্ড"):t("Strong password","শক্ত পাসওয়ার্ড")}if(e.target.matches("[data-confirm]"))root.querySelector("[data-hold]").disabled=e.target.value.trim().toUpperCase()!=="DELETE"});

root.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),b=f.querySelector("button:not([type=button])");
 if(f.dataset.f==="auth")return run(b,async()=>{const up=view==="up",c={email:v.email,password:v.pw};store.set("ll_email",v.email);
  const data=await get(up?db.auth.signUp({...c,options:{emailRedirectTo:back}}):db.auth.signInWithPassword(c));
  if(up&&!data.session){if(data.user?.identities?.length===0)throw new Error("User already registered");showSent("signup",v.email)}});
 if(f.dataset.f==="forgot")return run(b,async()=>{store.set("ll_email",v.email);await send("reset",v.email);showSent("reset",v.email)});
 b.disabled=true;
 try{
  if(f.dataset.f==="pw"){await get(db.auth.updateUser({password:v.pw}));recovery=false;say(t("Password changed.","পাসওয়ার্ড বদলেছে।"));load()}
  if(f.dataset.f==="me"){const {phone,...rest}=v;await get(db.from("profiles").upsert({user_id:user.id,...rest}));
   if(phone)await get(db.from("contacts").upsert({user_id:user.id,phone}));
   say(t("Saved.","সংরক্ষিত।"));f.querySelectorAll("input").forEach(i=>i.defaultValue=i.value);load()}
  if(f.dataset.f==="pause"){await get(db.rpc("pause_until",{d:v.until}));say(t("Alerts paused.","বার্তা বন্ধ রাখা হয়েছে।"));f.reset();load()}
 }catch(x){say(x.message)}finally{b.disabled=false}});

root.addEventListener("click",async e=>{const el=e.target.closest("[data-a]");if(!el)return;const a=el.dataset.a;
 if(a==="push")return switchPush(el);
 if(a==="in"||a==="up"||a==="forgot"){const email=root.querySelector("[name=email]")?.value;if(email)store.set("ll_email",email);view=a;formError="";return draw()}
 if(a==="typo"){root.querySelector("[name=email]").value=el.dataset.v;el.hidden=true;return}
 if(a==="google")return run(el,async()=>{await get(db.auth.signInWithOAuth({provider:"google",options:{redirectTo:back,queryParams:{prompt:"select_account"}}}))});
 if(a==="magic"){const input=root.querySelector("[name=email]");if(!input.checkValidity()||!input.value)return input.reportValidity();
  return run(el,async()=>{store.set("ll_email",input.value);await send("magic",input.value);showSent("magic",input.value)})}
 if(a==="resend")return run(el,async()=>{await send(sent.kind,sent.email);cooldown();say(t("Sent again.","আবার পাঠানো হয়েছে।"))}).then(()=>{const r=root.querySelector("[data-a=resend]");if(r){r.disabled=!!wait;r.textContent=resendLabel()}});
 try{
  if(a==="retry")return load();
  if(a==="resume"){el.disabled=true;await get(db.rpc("pause_until",{d:null}));say(t("You are available.","আপনি প্রস্তুত।"));return load()}
  if(a==="export"){const data=await get(db.rpc("my_data"));const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));l.download="my-lifelink-data.json";return l.click()}
  if(a==="out"){await db.auth.signOut({scope:"local"});return location.reload()}
 }catch(x){el.disabled=false;say(x.message)}});

// Delete needs a 2 second hold. Letting go early cancels.
let holdTimer,held=null;
function release(){clearTimeout(holdTimer);if(!held)return;held.classList.remove("holding");held.textContent=t("Hold to delete permanently","মুছতে চেপে ধরে রাখুন");held=null}
function hold(el){if(held||el.disabled)return;held=el;el.classList.add("holding");el.textContent=t("Keep holding…","ধরে রাখুন…");
  holdTimer=setTimeout(async()=>{held=null;if(!el.isConnected)return;el.disabled=true;el.textContent=t("Deleting…","মোছা হচ্ছে…");
    try{const uid=user.id;await get(db.rpc("delete_my_account"));await db.storage.from("avatars").remove([uid]);await db.auth.signOut({scope:"local"});location.href="index.html"}
    catch(x){el.disabled=false;el.classList.remove("holding");el.textContent=t("Hold to delete permanently","মুছতে চেপে ধরে রাখুন");say(x.message)}},2000)}
root.addEventListener("pointerdown",e=>{const el=e.target.closest("[data-hold]");if(el&&e.button===0)hold(el)});
for(const n of["pointerup","pointercancel","blur"])addEventListener(n,release);
// a finger or mouse that slides off the button also cancels
addEventListener("pointermove",e=>{if(held&&e.buttons&&!held.contains(document.elementFromPoint(e.clientX,e.clientY)))release()});
root.addEventListener("keydown",e=>{if(e.target.matches("[data-hold]")&&(e.key===" "||e.key==="Enter")){e.preventDefault();if(!e.repeat)hold(e.target)}});
root.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")release()});
root.addEventListener("focusout",e=>{if(e.target===held)release()});
root.addEventListener("contextmenu",e=>{if(e.target.closest("[data-hold]"))e.preventDefault()});

document.getElementById("lang").addEventListener("click",()=>setTimeout(draw));
draw();
let last;
db.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{user=s?.user||null;if(ev==="PASSWORD_RECOVERY"){recovery=true;last=user?.id;return draw()}
 const id=user?.id||null;if(id===last)return;const first=last===undefined;last=id;
 // Already signed in when the page opened: the person came to see their profile, so stay here
 if(first&&id&&!fromLink)store.set("ll_return",null);
 if(first&&!id&&cameFrom){store.set("ll_return",JSON.stringify({page:cameFrom,at:Date.now()}));draw()}
 const next=id&&nextPage();if(next){store.set("ll_return",null);return location.replace(next)}
 load()},0));
for(const n of["online","offline"])addEventListener(n,()=>{const o=document.getElementById("offline");if(o)o.hidden=navigator.onLine});
// Show the Google button only when Google sign-in is switched on in Supabase
fetch(SUPABASE_URL+"/auth/v1/settings",{headers:{apikey:SUPABASE_ANON_KEY}}).then(r=>r.json()).then(x=>{googleOn=!!x.external?.google;if(googleOn&&!user)draw()}).catch(()=>{});
})();
