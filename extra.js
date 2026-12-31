const VAPID_PUBLIC="BPTm1HJAWFMAIycHZ6ng3iXaf2aydR9yf0XFBlFDgOgP29AyEp_zl7F5yyyW65AD-6Nuu6ejwgrAXHvk8WviMcY"; // public key
const SITE=new URL("./",location.href).href;
const ERR={ACCOUNT_BLOCKED:["This account is blocked. Contact support to delete it.","অ্যাকাউন্টটি ব্লক করা। মুছতে সাপোর্টে যোগাযোগ করুন।"],DAILY_LIMIT:["You can send 3 requests in 24 hours. Please try later.","২৪ ঘণ্টায় ৩টি অনুরোধ করা যায়।"],DUPLICATE_REQUEST:["You already have this request open.","এই অনুরোধটি আগে থেকেই আছে।"],PHONE_NUMBER_REQUIRED:["Save your mobile number first.","আগে মোবাইল নম্বর দিন।"],INVALID_DATE:["Choose a future time within 30 days.","৩০ দিনের মধ্যে ভবিষ্যতের সময় দিন।"],NOT_ALLOWED_YET:["Wait 15 minutes before notifying more donors.","১৫ মিনিট পরে আবার চেষ্টা করুন।"],REQUEST_UNAVAILABLE:["This request is no longer available.","অনুরোধটি আর নেই।"],DONATION_ALREADY_RECORDED:["A recent donation is already recorded.","সাম্প্রতিক রক্তদান আগেই সংরক্ষিত।"],NOT_ALLOWED:["This action is not allowed.","এটি করা যাবে না।"]};
const baseSay=say;say=m=>baseSay(ERR[m]?t(...ERR[m]):m);
function share(r){const text=`${r.abo+r.rh} blood needed at ${r.hospital}, ${r.area}, by ${new Date(r.needed_by).toLocaleString("en-BD")}. Can you help? / রক্ত প্রয়োজন`;
 return `<br><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text+" "+SITE)}">WhatsApp</a> <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE)}">Facebook</a> <button class="alt" data-copy="${esc(text+" "+SITE)}">${t("Copy","কপি")}</button>`}
document.addEventListener("click",async e=>{const c=e.target.dataset?.copy;if(c){try{await navigator.clipboard.writeText(c);say(t("Copied.","কপি হয়েছে।"))}catch{say(c)}}
 if(e.target.id==="out"&&"serviceWorker" in navigator)Push.forget(),navigator.serviceWorker.getRegistration().then(r=>r?.pushManager?.getSubscription()).then(s=>s?.unsubscribe())},true);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
// Phone notifications, shared by the profile switch, My activity and the dashboard
const Push=(()=>{
 const supported=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
 const get=async()=>supported()&&Notification.permission==="granted"?(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription():null;
 const flag=v=>{try{if(v===undefined)return localStorage.push;v?localStorage.push="1":localStorage.removeItem("push")}catch{}};
 async function subscribe(){
  await navigator.serviceWorker.register("sw.js");const reg=await navigator.serviceWorker.ready;
  const key=Uint8Array.from(atob(VAPID_PUBLIC.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})}
 async function save(s){const j=s.toJSON();
  return (await db.rpc("save_sub",{p_endpoint:j.endpoint,p_key:j.keys.p256dh,p_auth:j.keys.auth,p_lang:localStorage.lang==="bn"||bn?"bn":"en"})).error}
 async function enable(){
  if(!supported())throw new Error(t("This browser can't show notifications. Open the site in Chrome. On iPhone, add it to the Home Screen first.","এই ব্রাউজারে নোটিফিকেশন চলে না। Chrome-এ খুলুন। আইফোনে আগে Home Screen-এ যোগ করুন।"));
  if(await Notification.requestPermission()!=="granted")throw new Error(t("Notifications are blocked. Allow them for this site in your browser settings.","নোটিফিকেশন বন্ধ করা আছে। ব্রাউজার সেটিংসে অনুমতি দিন।"));
  const s=await subscribe(),error=await save(s);
  if(error){await s.unsubscribe();throw new Error(error.message)}flag(true)}
 async function disable(){const s=await get();if(s&&!await s.unsubscribe())throw new Error(t("Could not turn off. Try again.","বন্ধ করা যায়নি। আবার চেষ্টা করুন।"));flag(false)}
 // On every visit: re-save this phone, and re-subscribe if the browser dropped a switched-on subscription
 async function sync(){try{if(!db||!supported()||Notification.permission!=="granted")return;
  if(!(await db.auth.getSession()).data.session)return;
  let s=await get();if(!s&&flag())s=await subscribe();if(s&&!await save(s))flag(true)}catch{}}
 return {get,enable,disable,sync,forget:()=>flag(false)}})();
async function enablePush(){await Push.enable();say(t("Notifications are on.","নোটিফিকেশন চালু হয়েছে।"))}
setTimeout(Push.sync,1500);
function certificate(name,h){const c=document.createElement("canvas");c.width=1200;c.height=850;const x=c.getContext("2d");
 x.fillStyle="#FAFAF8";x.fillRect(0,0,1200,850);x.strokeStyle="#C62828";x.lineWidth=18;x.strokeRect(30,30,1140,790);x.textAlign="center";
 [["Certificate of Appreciation",56,190,"#7F1D1D"],["LifeLink BD thanks",30,300,"#202124"],[name,64,400,"#C62828"],["for donating blood",30,480,"#202124"],[h.hospital,34,545,"#202124"],[new Date(h.created_at).toLocaleDateString("en-GB"),28,610,"#202124"],["Confirmed by the requester. Not a medical document.",22,750,"#666"]].forEach(([s,z,y,col])=>{x.font=`600 ${z}px sans-serif`;x.fillStyle=col;x.fillText(s,600,y,1050)});
 const a=document.createElement("a");a.href=c.toDataURL();a.download="lifelink-certificate.png";a.click()}
async function dash(u){if(!$("#mine")||!$("#list"))return;let d=$("#dash");if(!d){d=document.createElement("div");d.id="dash";$("#list").before(d)}
 if(!u){d.innerHTML="";return}
 const {data:p}=await db.from("donor_profiles").select("*").eq("user_id",u.id).maybeSingle();
 const {data:hist}=await db.rpc("my_history");
 d.innerHTML=`<div class="item">${p?`<b>${esc(p.display_name)} · ${esc(p.abo+p.rh)}</b><br><label class="check"><input type="checkbox" id="avail" ${p.available?"checked":""}> ${t("I am available to donate","আমি রক্ত দিতে প্রস্তুত")}</label>${p.last_donation?t("Last donation: ","সর্বশেষ রক্তদান: ")+esc(p.last_donation):""}`:`<a href="donor.html">${t("Create your donor profile","দাতা প্রোফাইল তৈরি করুন")}</a>`}<br><button id="push">${t("Turn on notifications","নোটিফিকেশন চালু করুন")}</button></div>`+
  (hist?.length?`<h2>${t("Donation history","রক্তদানের ইতিহাস")} (${hist.length})</h2>`+hist.map((h,i)=>`<div class="item">${esc(h.hospital)} · ${new Date(h.created_at).toLocaleDateString()}<br><button class="alt" data-cert="${i}">${t("Download certificate","সার্টিফিকেট ডাউনলোড")}</button></div>`).join(""):"");
 $("#push").onclick=()=>enablePush().catch(e=>say(e.message));
 if(p){$("#avail").onchange=async e=>{const {error}=await db.from("donor_profiles").update({available:e.target.checked}).eq("user_id",u.id);say(error?error.message:t("Saved.","সংরক্ষিত।"))};
  d.querySelectorAll("[data-cert]").forEach(b=>b.onclick=()=>certificate(p.display_name,hist[b.dataset.cert]))}}
if(db)db.auth.onAuthStateChange((_,s)=>setTimeout(()=>dash(s?.user),0));
