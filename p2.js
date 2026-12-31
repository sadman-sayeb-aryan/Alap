(()=>{if(!db)return;const T=(e,b)=>bn?b:e;
const PR={critical:["Critical","অতি জরুরি"],urgent:["Urgent","জরুরি"],normal:["Normal","সাধারণ"]},RANK={critical:0,urgent:1,normal:2};
const opts=v=>Object.keys(PR).map(k=>`<option value="${k}" ${k===v?"selected":""}>${T(...PR[k])}</option>`).join("");
// Extra fields on the request form
const map=document.getElementById("map")?.parentElement;
if(map)map.insertAdjacentHTML("beforebegin",`<label>${T("Priority","অগ্রাধিকার")}<select id="xp">${opts("urgent")}</select></label><label>${T("Patient name (optional)","রোগীর নাম (ঐচ্ছিক)")}<input id="xn" maxlength="80"></label><label>${T("Note for donors (optional)","দাতাদের জন্য নোট")}<input id="xo" maxlength="300"></label>`);
const rpc=db.rpc.bind(db);db.rpc=(n,a)=>{const q=rpc(n,a);if(n!=="create_request"&&n!=="org_post")return q;
 return q.then(async r=>{const v=i=>document.getElementById(i)?.value;if(!r.error&&v("xp")){const {error}=await rpc("update_request",{rid:r.data,p_priority:v("xp"),p_patient:v("xn"),p_note:v("xo")});if(error)say("Request sent, but details were not saved: "+error.message)}return r})};
// Priority, details and editing on Activity cards
const list=document.getElementById("list");
async function decorate(){const cards=[...list.querySelectorAll(".item:not([data-x])")].filter(c=>c.querySelector("[data-a][data-id]"));if(!cards.length)return;
 cards.forEach(c=>c.dataset.x=1);const id=c=>c.querySelector("[data-a][data-id]").dataset.id;
 const {data,error}=await rpc("request_extras",{ids:cards.map(id)});if(error)return;
 cards.sort((a,b)=>RANK[data.find(x=>x.id===id(b))?.priority]-RANK[data.find(x=>x.id===id(a))?.priority]).forEach(c=>{const x=data.find(y=>y.id===id(c));if(!x)return;
  c.insertAdjacentHTML("afterbegin",`<span class="tag ${x.priority}">${x.fulfilled?T("Fulfilled","পূরণ হয়েছে"):T(...PR[x.priority])}</span>${x.patient?`<div>${T("Patient","রোগী")}: ${esc(x.patient)}</div>`:""}${x.note?`<div>${esc(x.note)}</div>`:""}<small>${new Date(x.created).toLocaleString()}${x.updated?" · "+T("updated","হালনাগাদ")+" "+new Date(x.updated).toLocaleString():""}</small>`);
  if(c.parentElement===list&&x.active){const first=list.querySelector(".item");if(first!==c)list.insertBefore(c,first)}
  if(x.mine&&x.active){const d=document.createElement("details");d.innerHTML=`<summary>${T("Edit request","সম্পাদনা")}</summary><label>${T("Priority","অগ্রাধিকার")}<select>${opts(x.priority)}</select></label><label>${T("Units","ব্যাগ")}<input type="number" min="1" max="10" value="${x.units}"></label><label>${T("New needed-by time (optional)","নতুন সময়")}<input type="datetime-local"></label><button type="button">${T("Save","সংরক্ষণ")}</button> <button type="button" class="alt">${T("Mark fulfilled","পূরণ হয়েছে")}</button>`;
   const [save,full]=d.querySelectorAll("button"),[units,when]=d.querySelectorAll("input");
   const send=async args=>{const {error}=await rpc("update_request",{rid:x.id,...args});if(error)return say(error.message);say(T("Saved.","সংরক্ষিত।"));document.getElementById("refresh").click()};
   save.onclick=()=>send({p_priority:d.querySelector("select").value,p_units:+units.value,p_needed_by:when.value?new Date(when.value).toISOString():null});
   full.onclick=()=>confirm(T("Close this request as fulfilled?","অনুরোধটি পূরণ হয়েছে?"))&&send({p_fulfilled:true});c.append(d)}})}
if(list)new MutationObserver(decorate).observe(list,{childList:true});
// Bell and notification centre
const bell=document.createElement("a");bell.href="notifications.html";bell.id="bell";bell.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/></svg><b></b>';bell.setAttribute("aria-label","Notifications");
document.getElementById("lang")?.before(bell);
const K={confirm_donation:["Confirm your donation","রক্তদান নিশ্চিত করুন"],blood_needed:["Compatible blood request","রক্তের অনুরোধ"],donor_accepted:["A donor accepted","দাতা রাজি"],donor_withdrew:["A donor withdrew","দাতা সরে গেছেন"],request_cancelled:["Request cancelled","অনুরোধ বাতিল"],request_updated:["Request updated","অনুরোধ হালনাগাদ"],request_fulfilled:["Request fulfilled","অনুরোধ পূরণ"],donor_on_way:["Donor on the way","দাতা আসছেন"],donor_arrived:["Donor arrived","দাতা পৌঁছেছেন"],contact_request:["Someone asked for your number","কেউ আপনার নম্বর চাইছেন"],contact_accepted:["A donor shared their number","দাতা নম্বর দিয়েছেন"],can_donate_again:["Availability reminder","রক্তদানের রিমাইন্ডার"]};
const box=document.getElementById("notes");
const ring=()=>{bell.classList.remove("ring");bell.offsetWidth;bell.classList.add("ring")};
setTimeout(ring,600);bell.addEventListener("animationend",()=>bell.classList.remove("ring"));
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data==="push"){ring();refresh()}});
async function refresh(){const {count}=await db.from("notifications").select("id",{count:"exact",head:true}).is("read_at",null);bell.querySelector("b").textContent=count>99?"99+":count||"";bell.classList.toggle("unread",!!count);
 if(count!=null){document.title=(count?`(${count}) `:"")+document.title.replace(/^\(\d+\) /,"");(count?navigator.setAppBadge?.(count):navigator.clearAppBadge?.())?.catch(()=>{})}
 if(!box)return;const {data,error}=await db.from("notifications").select("*").order("created_at",{ascending:false}).limit(50);
 if(error){box.textContent=error.message;return}
 box.innerHTML=data.length?data.map(n=>`<button type="button" class="note ${n.read_at?"":"new"}" data-n="${n.id}">${T(...(K[n.kind]||[n.kind,n.kind]))}<small>${new Date(n.created_at).toLocaleString()}</small></button>`).join(""):`<p>${T("No notifications yet.","কোনো নোটিফিকেশন নেই।")}</p>`}
if(box){box.onclick=async e=>{const n=e.target.closest("[data-n]");if(!n)return;await rpc("mark_read",{p_id:+n.dataset.n});location.href=e.target.closest("[data-n]").textContent.match(/number|নম্বর/)?"donors.html":"activity.html"};
 document.getElementById("all").onclick=async()=>{const {error}=await rpc("mark_read",{});if(error)say(error.message);refresh()}}
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{if(s)refresh();else if(box)box.textContent=T("Sign in to see notifications.","লগইন করুন।")},0));
setInterval(async()=>{const {data}=await db.auth.getSession();if(data.session&&!document.hidden)refresh()},20000)})();
