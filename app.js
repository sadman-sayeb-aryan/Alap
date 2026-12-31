
// Paste your Supabase project URL and public anon key. Never use the service_role key here.
const SUPABASE_URL="https://yjvheupupqnjxohpzpdy.supabase.co", SUPABASE_ANON_KEY="sb_publishable_8ep-xEoMGm90mzNmAs4aIg_PQUn4ggo";
const db=SUPABASE_URL&&window.supabase?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
let bn=false,user=null,hasPhone=false,timer;
const t=(e,b)=>bn?b:e;
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
function say(m){$("#msg").textContent=m;clearTimeout(timer);timer=setTimeout(()=>$("#msg").textContent="",6000)}
const G=["O-","O+","A-","A+","B-","B+","AB-","AB+"];
const P="Adabor,23.772,90.358;Agargaon,23.778,90.380;Airport,23.851,90.408;Aftabnagar,23.768,90.443;Armanitola,23.716,90.404;Ashulia,23.891,90.321;Azimpur,23.728,90.385;Badda,23.780,90.426;Banani,23.794,90.404;Banasree,23.762,90.433;Bangshal,23.718,90.406;Baridhara,23.802,90.419;Bashabo,23.741,90.431;Bashundhara R/A,23.819,90.443;Cantonment,23.820,90.400;Chawkbazar,23.716,90.396;Dakshinkhan,23.854,90.430;Darus Salam,23.780,90.353;Demra,23.710,90.490;Dhamrai,23.912,90.208;Dhanmondi,23.746,90.376;Dholaikhal,23.710,90.416;Dohar,23.588,90.140;Elephant Road,23.739,90.387;Eskaton,23.747,90.402;Farmgate,23.758,90.390;Gabtoli,23.783,90.344;Gandaria,23.706,90.426;Gendaria Rail Gate,23.701,90.432;Goran,23.750,90.434;Green Road,23.750,90.386;Gulistan,23.723,90.413;Gulshan 1,23.781,90.417;Gulshan 2,23.795,90.414;Hazaribagh,23.734,90.366;Ibrahimpur,23.797,90.383;Islampur,23.710,90.404;Jatrabari,23.710,90.435;Jigatola,23.739,90.374;Jurain,23.688,90.447;Kafrul,23.791,90.385;Kakrail,23.737,90.405;Kalabagan,23.747,90.383;Kallyanpur,23.780,90.361;Kamalapur,23.732,90.426;Kamrangirchar,23.718,90.369;Kathalbagan,23.747,90.390;Kawran Bazar,23.751,90.393;Kazipara,23.797,90.373;Keraniganj,23.698,90.346;Khilgaon,23.751,90.425;Khilkhet,23.831,90.424;Kotwali,23.710,90.408;Kuril,23.819,90.421;Lalbagh,23.719,90.388;Lalmatia,23.755,90.369;Malibagh,23.749,90.413;Manikdi,23.827,90.397;Matuail,23.713,90.462;Merul Badda,23.773,90.425;Mirpur 1,23.796,90.353;Mirpur 2,23.805,90.362;Mirpur 6,23.812,90.362;Mirpur 10,23.807,90.369;Mirpur 11,23.817,90.366;Mirpur 12,23.827,90.364;Mirpur 14,23.801,90.386;Mirpur DOHS,23.837,90.367;Moghbazar,23.749,90.404;Mohakhali,23.778,90.405;Mohakhali DOHS,23.783,90.394;Mohammadpur,23.766,90.359;Motijheel,23.733,90.418;Mugda,23.731,90.430;Nadda,23.812,90.424;Nawabganj,23.657,90.165;New Market,23.733,90.384;Niketan,23.773,90.413;Nikunja,23.829,90.418;Nilkhet,23.732,90.386;Pallabi,23.825,90.364;Paltan,23.735,90.414;Panthapath,23.751,90.387;Postogola,23.692,90.429;Purana Paltan,23.733,90.411;Rajarbagh,23.740,90.418;Ramna,23.742,90.401;Rampura,23.761,90.421;Rayerbazar,23.745,90.362;Rupnagar,23.819,90.354;Sabujbagh,23.738,90.433;Sadarghat,23.705,90.410;Savar,23.858,90.267;Science Lab,23.739,90.383;Segunbagicha,23.733,90.406;Shahbag,23.738,90.396;Shahjadpur,23.792,90.426;Shahjahanpur,23.740,90.425;Shantinagar,23.739,90.413;Shewrapara,23.790,90.376;Shyamoli,23.775,90.366;Shyampur,23.690,90.440;Sutrapur,23.709,90.418;Tejgaon,23.764,90.393;Tejgaon Industrial Area,23.766,90.404;Tikatuli,23.718,90.422;Turag,23.892,90.380;Uttara Sector 1-6,23.864,90.400;Uttara Sector 7-10,23.875,90.392;Uttara Sector 11-14,23.874,90.384;Uttarkhan,23.879,90.437;Vatara,23.802,90.433;Wari,23.713,90.418".split(";").map(x=>{const [n,a,b]=x.split(",");return[n,"Dhaka",+a,+b]});
(window.EXTRA?.areas||[]).forEach(([n,a,b])=>P.push([n,EXTRA.name,a,b]));
const inArea=(a,b)=>[[23.5,24.1,90,90.7],...(window.EXTRA?[EXTRA.box]:[])].some(([s,n,w,e])=>a>=s&&a<=n&&b>=w&&b<=e);
all(".g").forEach(s=>s.innerHTML=G.map(g=>`<option>${g}</option>`).join(""));
all(".p").forEach(s=>s.innerHTML=P.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join(""));

let picked="";
function canGive(d,r){const a=d.slice(0,-1),b=r.slice(0,-1);return(a==="O"||a===b||b==="AB")&&(r.endsWith("+")||d.endsWith("-"))}
function paint(){all("#groups button").forEach(x=>{x.className=(picked&&canGive(x.textContent,picked)?"give":"")+(x.textContent===picked?" me":"");x.setAttribute("aria-pressed",x.textContent===picked)});
 if($("#who"))$("#who").textContent=picked?t("Can give to "+picked+": ","দিতে পারবেন: ")+G.filter(g=>canGive(g,picked)).join(", "):""}
if($("#groups"))$("#groups").innerHTML=G.map(g=>`<button type="button">${g}</button>`).join("");
if($("#groups"))$("#groups").onclick=e=>{if(e.target.tagName==="BUTTON"){picked=e.target.textContent;paint()}};

$("#lang").onclick=()=>{bn=!bn;document.documentElement.lang=bn?"bn":"en";
 all("[data-bn]").forEach(e=>{e.dataset.en??=e.textContent;e.textContent=bn?e.dataset.bn:e.dataset.en});
 $("#lang").textContent=bn?"English":"বাংলা";paint();load()};

const group=g=>({abo:g.slice(0,-1),rh:g.slice(-1)});
async function run(q){const {data,error}=await q;if(error){say(error.message);throw error}return data}
function form(id,fn,needUser=true){if($(id))$(id).onsubmit=async e=>{e.preventDefault();
 if(!db)return say(t("Not connected yet. Nothing was sent. Add your Supabase keys.","এখনও সংযুক্ত নয়। কিছু পাঠানো হয়নি।"));
 if(needUser&&!user){say(t("Sign in first.","আগে লগইন করুন।"));return setTimeout(()=>location.href="account.html",1500)}
 if(needUser&&id!=="#fPhone"&&!hasPhone){say(t("Save your mobile number first.","আগে মোবাইল নম্বর সংরক্ষণ করুন।"));return setTimeout(()=>location.href="account.html",1500)}
 const b=e.submitter||e.target.querySelector("button:not([type=button])");b.disabled=true;
 try{await fn(Object.fromEntries(new FormData(e.target)),e.target)}catch(x){say(x.message)}finally{b.disabled=false}}}

const inApp=/FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/.test(navigator.userAgent);
if($("#inapp"))$("#inapp").hidden=!inApp;
if($("#google"))$("#google").onclick=async e=>{if(!db)return say("Not connected.");if(inApp)return say(t("Open this page in Chrome or Safari to sign in.","Chrome বা Safari-তে খুলে লগইন করুন।"));const b=e.currentTarget;b.disabled=true;
 const {error}=await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:new URL("account.html",location.href).href.split(/[?#]/)[0],queryParams:{prompt:"select_account"}}});if(error){b.disabled=false;say(error.message)}};
if($("#out"))$("#out").onclick=async()=>{await db.auth.signOut({scope:"local"});location.reload()};
const oe=new URLSearchParams(location.hash.slice(1)||location.search).get("error_description");if(oe)say(oe);
addEventListener("pageshow",()=>{if($("#google"))$("#google").disabled=false});
form("#fPhone",async f=>{await run(db.from("contacts").upsert({user_id:user.id,phone:f.phone}));hasPhone=true;say(t("Number saved.","নম্বর সংরক্ষিত।"))});

form("#fReq",async f=>{const p=P[f.place],g=group(f.group),other=f.hospital==="other",hospital=other?f.other.trim():f.hospital,at=window.pin||[p[2],p[3]];
 if(other&&!window.pinned)return say(t("Tap the map to mark the hospital.","ম্যাপে হাসপাতাল চিহ্নিত করুন।"));
 await run(db.rpc(window.orgRpc||"create_request",{p_abo:g.abo,p_rh:g.rh,p_component:f.component,p_units:+f.units,p_hospital:hospital,p_area:p[0],p_district:p[1],p_lat:at[0],p_lng:at[1],p_needed_by:new Date(f.when).toISOString()}));
 say(t("Request saved. Check My activity for responses.","অনুরোধ সংরক্ষিত হয়েছে।"));load()});

form("#fDonor",async f=>{const p=P[f.place];
 const row={display_name:f.name,...group(f.group),area:p[0],district:p[1],lat:p[2],lng:p[3],radius_km:+f.radius,last_donation:f.last||null,available:!!f.available,consent_alerts:!!f.consent};
 const old=await run(db.from("donor_profiles").select("user_id").eq("user_id",user.id));
 await run(old.length?db.from("donor_profiles").update(row).eq("user_id",user.id):db.from("donor_profiles").insert({...row,user_id:user.id}));
 if(row.available)await run(db.rpc("pause_until",{d:null}));
 say(t("Profile saved.","প্রোফাইল সংরক্ষিত।"))});

const btn=(a,id,label)=>`<button data-a="${a}" data-id="${id}">${label}</button>`;
async function load(){if(!user||!$("#list"))return;try{
 const inc=await run(db.rpc("incoming_requests"));
 const own=await run(db.from("blood_requests").select("*").order("created_at",{ascending:false}).limit(5));
 const mine=await run(db.rpc("my_donations"));
 let h=mine?`<p><b>${t("Your confirmed donations","আপনার নিশ্চিত রক্তদান")}: ${mine}</b></p>`:"";
 for(const r of inc){let q=encodeURIComponent(r.hospital+", "+r.area+", Bangladesh");
  if(typeof H!=="undefined"&&!H.some(x=>x[0]===r.hospital)){const {data}=await db.rpc("request_pin",{rid:r.request_id});if(data)q=data.lat+","+data.lng}
  h+=`<div class="item"><b>${esc(r.abo+r.rh)} · ${esc(r.hospital)}, ${esc(r.area)}</b><br>${r.units} ${t("units","ব্যাগ")}, ${new Date(r.needed_by).toLocaleString(bn?"bn-BD":"en-BD")}, ${r.distance_km} km<br>`+
  (r.my_response==="declined"?t("You declined.","আপনি না বলেছেন।"):(r.my_response==="accepted"?t("You accepted. ","আপনি রাজি হয়েছেন। "):btn("yes",r.request_id,t("I’m available (shares my name and phone)","আমি রাজি (নাম ও ফোন শেয়ার হবে)")))+btn("no",r.request_id,t("Not available","পারব না")))+btn("report",r.request_id,t("Report","রিপোর্ট"))+`<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${t("Get directions","দিকনির্দেশনা")}</a></div>`};
 for(const r of own){const s=await run(db.rpc("request_status",{rid:r.id}));
  h+=`<div class="item"><b>${esc(r.abo+r.rh)} · ${esc(r.hospital)}</b> (${esc(s.status)})<br>ID ${r.id.slice(0,8)}. ${t("Notified","জানানো হয়েছে")}: ${s.notified}, ${t("responses","সাড়া")}: ${s.responses}<br>`+
  s.accepted.map(d=>`${esc(d.name)}: <a href="tel:${esc(d.phone)}">${esc(d.phone)}</a> (${d.distance_km} km) · ${t("Confirmed donations","নিশ্চিত রক্তদান")}: ${d.count}<br>`+(d.donated?t("Donation received ✓","রক্ত পাওয়া গেছে ✓")+"<br>":d.waiting?t("Waiting for the donor to confirm.","দাতার নিশ্চিতকরণের অপেক্ষায়।")+"<br>":`<button data-a="done" data-id="${r.id}" data-d="${esc(d.id)}">${t("Donation received","রক্ত পেয়েছি")}</button><br>`)).join("")+
  (s.accepted.length?t("Blood will be tested at the hospital.","হাসপাতালে রক্ত পরীক্ষা করা হবে।")+"<br>":"")+
  (["open","accepted"].includes(s.status)?btn("more",r.id,t("Notify more donors","আরও দাতাকে জানান"))+btn("cancel",r.id,t("Cancel request","বাতিল করুন")):"")+btn("report",r.id,t("Report a problem","সমস্যা জানান"))+(["open","accepted"].includes(s.status)?share(r):"")+`</div>`}
 $("#list").innerHTML=h||`<p>${t("No requests or alerts yet.","এখনও কোনো অনুরোধ নেই।")}</p>`}catch(x){say(x.message);$("#list").textContent="Could not load: "+x.message}}

if($("#list"))$("#list").onclick=async e=>{const {a,id}=e.target.dataset;if(!a)return;
 if(a==="done"){if(!confirm(t("Confirm that this donor gave blood?","এই দাতা রক্ত দিয়েছেন?")))return;const {error}=await db.rpc("confirm_donation",{rid:id,p_donor:e.target.dataset.d});if(error)return say(error.message);say(t("Sent. It counts once the donor confirms.","পাঠানো হয়েছে। দাতা নিশ্চিত করলে গণনা হবে।"));return load()}
 if(a==="report"){const why=prompt(t("What is wrong? (at least 5 characters)","কী সমস্যা? (কমপক্ষে ৫ অক্ষর)"));if(!why)return;const {error}=await db.rpc("report_request",{rid:id,why});return say(error?error.message:t("Report sent.","রিপোর্ট পাঠানো হয়েছে।"))}
 try{if(a==="yes"||a==="no")await run(db.rpc("respond_to_request",{rid:id,accept:a==="yes"}));
 else{const n=await run(db.rpc(a==="more"?"notify_more":"cancel_request",{rid:id}));if(a==="more")say(n+t(" more donors notified in the app."," জন দাতাকে জানানো হয়েছে।"))}
 load()}catch(x){}};
if($("#refresh"))$("#refresh").onclick=()=>user?load():say(t("Sign in first.","আগে লগইন করুন।"));

if(db){let ch;db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{user=s?.user||null;document.body.classList.toggle("signed",!!user);if($("#who2"))$("#who2").textContent=user?user.email:"";hasPhone=false;$("#fPhone")?.reset();
 if(user)db.from("contacts").select("phone").maybeSingle().then(({data})=>{if(data){hasPhone=true;if($("#fPhone"))$("#fPhone").phone.value=data.phone}});
 if(ch){db.removeChannel(ch);ch=null}
 if(user){db.realtime.setAuth(s.access_token);load();ch=db.channel("n").on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"user_id=eq."+user.id},()=>{say(t("New update in My activity.","নতুন আপডেট এসেছে।"));load()}).subscribe()}
 else if($("#list"))$("#list").textContent=t("Sign in to see your requests and alerts.","অনুরোধ দেখতে লগইন করুন।")},0))}

try{if(localStorage.lang==="bn")$("#lang").click();$("#lang").addEventListener("click",()=>localStorage.lang=bn?"bn":"en")}catch(e){}

if($("#del"))$("#del").onclick=async()=>{if(!user)return say(t("Sign in first.","আগে লগইন করুন।"));if(!confirm(t("Permanently delete your account and data?","অ্যাকাউন্ট স্থায়ীভাবে মুছবেন?")))return;const {error}=await db.rpc("delete_my_account");if(error)return say(error.message);await db.auth.signOut({scope:"local"});location.href="index.html"};
if("IntersectionObserver" in window){const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");o.unobserve(e.target)}}));all("main section,.steps li,details").forEach(e=>{e.classList.add("reveal");o.observe(e)})}
