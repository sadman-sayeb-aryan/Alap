(()=>{if(!db)return;const T=(e,b)=>bn?b:e,$i=i=>document.getElementById(i);
const L=(e,b)=>`<span data-en="${e}" data-bn="${b}">${T(e,b)}</span>`;
const EV={created:"Request created",accepted:"Donor accepted",declined:"Donor declined",withdrawn:"Donor withdrew",on_way:"Donor on the way",arrived:"Donor arrived",donation_confirmed:"Donation confirmed",request_updated:"Request updated",request_fulfilled:"Request fulfilled",cancelled:"Cancelled",coordination_failed:"Coordination failed"};
const map=$i("map")?.parentElement;
if(map){map.insertAdjacentHTML("beforebegin",`<label>${T("Hospital address (optional)","হাসপাতালের ঠিকানা")}<input id="xa" maxlength="200"></label>`);
 const prev=db.rpc.bind(db);db.rpc=(n,a)=>{const q=prev(n,a);return n!=="create_request"&&n!=="org_post"?q:q.then(async r=>{if(!r.error&&$i("xa").value)await prev("set_address",{rid:r.data,a:$i("xa").value});return r})}}
const list=$i("list");
if(list)new MutationObserver(()=>list.querySelectorAll(".item:not([data-h])").forEach(async c=>{const b=c.querySelector("[data-a][data-id]");if(!b)return;c.dataset.h=1;
 const {data:x}=await db.rpc("request_detail",{rid:b.dataset.id});if(!x)return;const d=document.createElement("details");
 d.innerHTML=`<summary>${T("Details","বিবরণ")}</summary>${x.address?`<p>${esc(x.address)}</p>`:""}`;
 (x.accepted||[]).forEach(p=>{const f=document.createElement("button");f.type="button";f.className="alt";f.textContent=T("Did not work out with ","যোগাযোগ ব্যর্থ: ")+p.name;
  f.onclick=async()=>{if(!confirm(f.textContent+"?"))return;const {error}=await db.rpc("fail_coordination",{rid:b.dataset.id,p_donor:p.id});if(error)return say(error.message);$i("refresh").click()};d.append(f)});
 c.append(d)})).observe(list,{childList:true});
// Preferences and donor dashboard extras (notification page)
async function settings(uid){const box=$i("prefs");if(!box)return;
 const [{data:p},{data:d},{data:c},{data:mine},{data:s}]=await Promise.all([db.from("prefs").select("*").maybeSingle(),db.from("donor_profiles").select("*").eq("user_id",uid).maybeSingle(),db.from("contacts").select("phone").maybeSingle(),db.from("blood_requests").select("status,needed_by,fulfilled_at").eq("requester",uid),db.rpc("admin_suspicious")]);
 const done=Math.round([c,d,d?.last_donation,d?.consent_alerts].filter(Boolean).length*25);
 const next=d?.last_donation?new Date(Date.parse(d.last_donation)+120*864e5).toLocaleDateString():null;
 const active=(mine||[]).filter(r=>r.status!=="cancelled"&&Date.parse(r.needed_by)>Date.now()).length;
 box.innerHTML=`<div class="item"><b>${T("Profile","প্রোফাইল")} ${done}%</b><progress max="100" value="${done}"></progress>${next?`<div>${T("Next alert-eligible date","পরবর্তী তারিখ")}: ${next}. ${T("The blood centre decides eligibility.","যোগ্যতা রক্তকেন্দ্র ঠিক করবে।")}</div>`:""}<div>${T("My requests","আমার অনুরোধ")}: ${active} ${T("active","চলমান")}, ${(mine||[]).filter(r=>r.fulfilled_at).length} ${T("fulfilled","পূরণ")}, ${(mine||[]).length} ${T("total","মোট")}</div><a href="donor.html">${T("Edit donor profile and distance","প্রোফাইল ও দূরত্ব সম্পাদনা")}</a></div>
 <h2>${L("Push preferences","নোটিফিকেশন পছন্দ")}</h2><form id="pf">${[["blood_needed","Mute blood requests","রক্তের অনুরোধ বন্ধ রাখুন"],["request_updated","Mute request updates","অনুরোধের আপডেট বন্ধ রাখুন"],["can_donate_again","Mute availability reminders","রক্তদানের রিমাইন্ডার বন্ধ রাখুন"]].map(([k,l,b])=>`<label class="check"><input type="checkbox" value="${k}" ${p?.muted.includes(k)?"checked":""}>${L(l,b)}</label>`).join("")}<label>${L("Quiet from","নীরব সময় শুরু")}<input type="time" id="qf" value="${p?.quiet_from?.slice(0,5)||""}"></label><label>${L("Quiet until","নীরব সময় শেষ")}<input type="time" id="qt" value="${p?.quiet_to?.slice(0,5)||""}"></label><button>${L("Save","সংরক্ষণ")}</button></form>`+
 (s?.length?`<h2>Suspicious activity (admin)</h2>`+s.map(x=>`<div class="item">${esc(x.requester)}: ${x.requests} requests, ${x.reports} reports</div>`).join(""):"");
 $i("pf").onsubmit=async e=>{e.preventDefault();const {error}=await db.from("prefs").upsert({user_id:uid,muted:[...e.target.querySelectorAll(":checked")].map(i=>i.value),quiet_from:$i("qf").value||null,quiet_to:$i("qt").value||null});say(error?error.message:T("Saved.","সংরক্ষিত।"))}}
// Donor search
const sf=$i("sf");
if(sf){$i("sg").innerHTML=G.map(g=>`<option>${g}</option>`).join("");const areas=P.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join("");$i("sa").innerHTML=areas;
 sf.onsubmit=async e=>{e.preventDefault();const out=$i("sr"),p=P[$i("sa").value];if(!(await db.auth.getSession()).data.session){out.innerHTML=`<p><a href="account.html">${L("Sign in to search donors.","দাতা খুঁজতে লগইন করুন।")}</a></p>`;return}
  out.textContent=T("Searching…","খোঁজা হচ্ছে…");
  const {data,error}=await db.rpc("search_donors",{p_group:$i("sg").value,p_lat:p[2],p_lng:p[3],p_km:+$i("sk").value,p_area:$i("so").checked?p[0]:null,p_verified:$i("sv").checked,p_recent:$i("sc").checked});
  out.innerHTML=error?esc(error.message):data.length?data.map(d=>`<div class="item">${esc(d.area)} · ~${d.km} km${d.verified?" · "+L("Verified","যাচাইকৃত"):""}${d.recent?" · "+L("Recently active","সম্প্রতি সক্রিয়"):""}</div>`).join(""):`<p>${L("No matching available donors. Sign in and save your number to search.","কোনো দাতা পাওয়া যায়নি। লগইন করে নম্বর দিন।")}</p>`}}
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{if(s){db.rpc("touch_active").then(()=>{});settings(s.user.id)}},0))})();
