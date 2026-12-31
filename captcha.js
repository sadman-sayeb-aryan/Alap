// Cloudflare Turnstile on sign-in, sign-up, email links and blood requests.
// Paste the SITE key below (public). Empty = CAPTCHA off.
const TURNSTILE_SITE_KEY="0x4AAAAAAHJGtsBnuiB_ALDN";
(()=>{
let ready;
const load=()=>ready||=new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.onload=ok;s.onerror=()=>{ready=null;s.remove();no()};document.head.append(s)});
const fail=message=>({data:{user:null,session:null},error:{message}});
const css=`.cf{box-sizing:border-box;width:min(360px,calc(100vw - 20px));padding:24px 18px 14px;border:0;border-radius:24px;background:#fff;color:#2a1217;text-align:center;box-shadow:0 24px 60px #3a061140;font-family:inherit}
.cf:focus{outline:none}.cf[open]{animation:cf-in .32s cubic-bezier(.34,1.56,.64,1)}.cf::backdrop{background:#2a0a1280;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.cf-icon{width:60px;height:60px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:#fde8ea;color:#c3142d}
.cf h2{margin:0 0 4px;font-size:20px;color:inherit}.cf p{margin:0 0 16px;font-size:14px;line-height:1.5;color:#6f585d}
.cf-slot{min-height:65px;display:grid;justify-items:center;align-items:center;position:relative}
.cf-slot.wait:before{content:"";position:absolute;width:28px;height:28px;border-radius:50%;border:3px solid #f1dedf;border-top-color:#c3142d;animation:cf-spin .8s linear infinite}
.cf-slot>div{width:100%;display:flex;justify-content:center}
.cf button{margin:10px 0 0;width:100%;min-height:44px;background:none;border:0;box-shadow:none;color:#6f585d;font:inherit;font-weight:700;cursor:pointer}
.cf small{display:block;margin-top:4px;font-size:11px;color:#9a8589}
html[data-theme=dark] .cf{background:#22181b;color:#fbf3f4}html[data-theme=dark] .cf p,html[data-theme=dark] .cf button{color:#c9b8bb}html[data-theme=dark] .cf-icon{background:#38181f;color:#ff6b7d}
@keyframes cf-in{from{opacity:0;transform:translateY(24px) scale(.94)}}@keyframes cf-spin{to{rotate:360deg}}
@media(prefers-reduced-motion:reduce){.cf[open]{animation:none}}`;
// Resolves with a one-time token, or null if closed or unavailable
function token(){return new Promise(done=>{
 const T=(e,b)=>typeof bn!=="undefined"&&bn?b:e;
 if(!document.getElementById("cf-css")){const st=document.createElement("style");st.id="cf-css";st.textContent=css;document.head.append(st)}
 const d=document.createElement("dialog");d.className="cf";d.setAttribute("aria-label",T("Security check","নিরাপত্তা যাচাই"));
 d.innerHTML=`<div class="cf-icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.500 2.500 4.500-5"/></svg></div><h2>${T("Security check","নিরাপত্তা যাচাই")}</h2><p>${T("A quick check that you are a person. It keeps donors safe from spam.","আপনি মানুষ কি না তার দ্রুত যাচাই। এতে দাতারা স্প্যাম থেকে নিরাপদ থাকেন।")}</p><div class="cf-slot wait"><div></div></div><button type="button">${T("Cancel","বাতিল")}</button><small>${T("Protected by Cloudflare","Cloudflare দ্বারা সুরক্ষিত")}</small>`;
 d.tabIndex=-1;document.body.append(d);d.showModal();d.focus();
 let id,open=true;const end=v=>{if(!open)return;open=false;if(id!==undefined)turnstile.remove(id);d.remove();done(v)};
 d.querySelector("button").onclick=()=>end(null);d.oncancel=e=>{e.preventDefault();end(null)};
 load().then(()=>{if(!open)return;const slot=d.querySelector(".cf-slot");
  id=turnstile.render(slot.firstElementChild,{sitekey:TURNSTILE_SITE_KEY,theme:document.documentElement.dataset.theme==="dark"?"dark":"light",size:innerWidth<360?"compact":"flexible",callback:end});
  slot.classList.remove("wait")},()=>end(null))})}
const NO="Security check not completed. Try again.";
window.guard=db=>{if(!db||!TURNSTILE_SITE_KEY)return;
 const a=db.auth;
 for(const n of ["signUp","signInWithPassword","signInWithOtp","resend"]){const f=a[n].bind(a);
  a[n]=async c=>{const captchaToken=await token();return captchaToken?f({...c,options:{...c.options,captchaToken}}):fail(NO)}}
 const reset=a.resetPasswordForEmail.bind(a);
 a.resetPasswordForEmail=async(email,o)=>{const captchaToken=await token();return captchaToken?reset(email,{...o,captchaToken}):fail(NO)};
 const rpc=db.rpc.bind(db);
 db.rpc=(n,args)=>n!=="create_request"&&n!=="org_post"?rpc(n,args):(async()=>{const t=await token();if(!t)return fail(NO);
  const {data,error}=await rpc("pass_captcha",{token:t});if(error||!data)return fail(error?.message||NO);return rpc(n,args)})();
};
if(typeof db!=="undefined")guard(db);
})();
