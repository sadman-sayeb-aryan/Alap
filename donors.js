(()=>{const box=document.getElementById("dl");if(!box||!db)return;
const T=(e,b)=>bn?b:e,$g=id=>document.getElementById(id);
const E={PHONE_NUMBER_REQUIRED:["Save your mobile number in Account first.","আগে অ্যাকাউন্টে মোবাইল নম্বর দিন।"],DAILY_LIMIT:["You can send 5 requests a day.","দিনে ৫টি অনুরোধ পাঠানো যায়।"],ALREADY_ASKED:["You already asked this donor. Try again later.","এই দাতাকে আগেই অনুরোধ করেছেন।"],DONOR_UNAVAILABLE:["This donor is not available now.","এই দাতা এখন প্রস্তুত নন।"],NO_DONOR_PROFILE:["Create your donor profile first.","আগে দাতা প্রোফাইল তৈরি করুন।"]};
let list=[],me=null,open="",signed=false,hasNum=true;
async function call(n,a){const {data,error}=await db.rpc(n,a);if(error){say(E[error.message]?T(...E[error.message]):error.message);throw error}return data}
const btn=(a,id,en,b,cls="")=>`<button type="button" class="${cls}" data-a="${a}" data-id="${id}">${T(en,b)}</button>`;
const drop=g=>`<span class="drop">${esc(g)}</span>`;
function phone(s){return s.phone?`<a class="num" href="tel:${esc(s.phone)}">${esc(s.phone)}</a>${s.last?`<small>${T("Last donation","সর্বশেষ রক্তদান")}: ${esc(s.last)}</small>`:""}`:`<span class="num hide" aria-label="${T("Number hidden","নম্বর গোপন")}">+880 1••• ••••••</span>`}
const S={pending:["Waiting for the donor","দাতার উত্তরের অপেক্ষা"],accepted:["Accepted. You can call now.","রাজি হয়েছেন। কল করুন।"],declined:["The donor can’t help this time","দাতা এবার পারছেন না"],expired:["Number access ended after 7 days","৭ দিন পর নম্বর দেখা বন্ধ"]};
function draw(){
 if(!signed){box.innerHTML=`<p class="empty">${T("Sign in to see the donor list.","দাতা তালিকা দেখতে লগইন করুন।")} <a href="account.html">${T("Sign in","লগইন")}</a></p>`;$g("mine").innerHTML="";return}
 if(!me)return;
 if(!hasNum){box.innerHTML=`<p class="empty">${T("Save your mobile number to see donors.","দাতা দেখতে মোবাইল নম্বর দিন।")} <a href="account.html">${T("Add number","নম্বর দিন")}</a></p>`;$g("mine").innerHTML="";return}
 const inc=me.incoming.map(r=>`<article class="dr"><div><b>${r.status==="pending"?T("Someone needs your number","কেউ আপনার নম্বর চাইছেন"):T("You shared your number","আপনি নম্বর দিয়েছেন")}</b><p>${esc(r.note)}</p></div><div class="act">${r.status==="pending"?btn("yes",r.id,"Accept","রাজি")+btn("no",r.id,"Decline","না","alt"):btn("no",r.id,"Stop sharing","বন্ধ করুন","alt")}</div></article>`).join("");
 const sent=me.sent.map(s=>`<article class="dr ${s.status}">${drop(s.grp)}<div><b>${esc(s.name)}</b><small>${esc(s.area)}</small>${phone(s)}<small>${T(...S[s.status])}</small></div><div class="act">${s.status==="pending"?btn("no",s.id,"Cancel","বাতিল","alt"):""}</div></article>`).join("");
 $g("mine").innerHTML=(inc?`<h2>${T("Requests for you","আপনার কাছে অনুরোধ")}</h2>${inc}`:"")+(sent?`<h2>${T("Your requests","আপনার অনুরোধ")}</h2>${sent}`:"")+
  (me.listed===null?"":`<label class="check"><input type="checkbox" id="lst" ${me.listed?"checked":""}> <span>${T("Show my name and area in the donor list","দাতা তালিকায় আমার নাম ও এলাকা দেখান")}</span></label>`);
 const g=$g("fg").value,q=$g("fq").value.trim().toLowerCase(),near=$g("fs").value,at=P[near];
 const pos=a=>P.find(p=>p[0]===a),far=a=>{const p=pos(a);return p?Math.hypot(p[2]-at[2],(p[3]-at[3])*.92):99};
 const rows=list.filter(d=>(!g||d.grp===g)&&(d.name+" "+d.area).toLowerCase().includes(q)).sort((a,b)=>(at?far(a.area)-far(b.area):0)||a.area.localeCompare(b.area)||b.ready-a.ready||a.name.localeCompare(b.name));
 let last="";
 box.innerHTML=rows.map(d=>{const s=me.sent.find(x=>x.donor===d.id),head=d.area===last?"":`<h3>${esc(last=d.area)}</h3>`;
  return head+`<article class="dr">${drop(d.grp)}<div><b>${esc(d.name)}${d.verified?" ✓":""}</b><small>${esc(d.area)}</small>${phone({})}</div><div class="act">${s&&(s.status==="pending"||s.status==="accepted")?`<em>${s.status==="pending"?T("Requested","অনুরোধ করা হয়েছে"):T("Accepted, see above","রাজি, উপরে দেখুন")}</em>`:d.ready?btn("open",d.id,"Request","অনুরোধ"):`<em>${T("Not available now","এখন প্রস্তুত নন")}</em>`}</div>${open===d.id?`<form data-id="${d.id}"><input name="note" minlength="5" maxlength="200" required placeholder="${T("Hospital and when you need blood","কোন হাসপাতাল, কখন রক্ত লাগবে")}"><button>${T("Send request","অনুরোধ পাঠান")}</button></form>`:""}</article>`}).join("")||`<p class="empty">${T("No donors match. Try another blood group or area, or send a blood request.","মিল পাওয়া যায়নি। অন্য গ্রুপ বা এলাকা দেখুন।")}</p>`}
async function reload(){if(signed){let c;[list,me,c]=await Promise.all([call("donor_directory"),call("my_contacts"),db.from("contacts").select("user_id").limit(1)]);hasNum=!!c.error||!!c.data.length}draw()}
document.querySelector("main").addEventListener("click",async e=>{const b=e.target.closest("[data-a]");if(!b)return;const {a,id}=b.dataset;
 if(a==="open"){open=open===id?"":id;draw();return box.querySelector("form input")?.focus()}
 b.disabled=true;try{await call("answer_contact",{p_id:+id,ok:a==="yes"});await reload()}finally{b.disabled=false}});
box.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,b=f.querySelector("button");b.disabled=true;
 try{await call("ask_donor",{p_donor:f.dataset.id,p_note:f.note.value});open="";say(T("Request sent. You’ll be notified if the donor accepts.","অনুরোধ পাঠানো হয়েছে।"));await reload()}finally{b.disabled=false}});
document.querySelector("main").addEventListener("change",async e=>{if(e.target.id==="lst"){try{await call("set_listed",{on_:e.target.checked})}finally{reload()}}});
$g("fg").innerHTML+=G.map(g=>`<option>${g}</option>`).join("");
$g("fs").innerHTML+=P.map((p,i)=>`<option value="${i}">${esc(p[0])}</option>`).join("");
const q=new URLSearchParams(location.search);if(G.includes(q.get("g")))$g("fg").value=q.get("g");if(P[q.get("a")])$g("fs").value=q.get("a");
["fg","fq","fs"].forEach(i=>$g(i).addEventListener("input",draw));
$g("lang").addEventListener("click",()=>setTimeout(draw));
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{signed=!!s;reload()},0))})();
