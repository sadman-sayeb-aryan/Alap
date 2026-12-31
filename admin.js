// Admin panel. Every read and action is checked again by the database (is_admin()),
// so nothing here is trusted for security. All user text goes in as text, never HTML.
(()=>{
const root=document.getElementById("root");
// Never run inside another site's frame
if(top!==self){root.textContent="";return}
const db=window.supabase?.createClient("https://yjvheupupqnjxohpzpdy.supabase.co","sb_publishable_8ep-xEoMGm90mzNmAs4aIg_PQUn4ggo");
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e};
const btn=(text,fn,cls="")=>el("button",{type:"button",textContent:text,className:cls,onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await fn(b)}catch(x){toast(x.message)}b.disabled=false}});
const tag=(text,cls="")=>el("span",{className:"tag "+cls,textContent:text});
const card=(...k)=>el("div",{className:"card"},...k),row=(...k)=>el("div",{className:"row"},...k),sub=t=>el("p",{className:"sub",textContent:t}),p=t=>el("p",{textContent:t});
const when=d=>d?new Date(d).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Dhaka"}):"";
const toastBox=el("div",{id:"toast",role:"status"});let timer;
const toast=m=>{toastBox.textContent=m;clearTimeout(timer);timer=setTimeout(()=>toastBox.textContent="",5000)};
const get=async q=>{const {data,error,count}=await q;if(error)throw new Error(error.message);return data??count};
const run=async(q,ok="Saved.")=>{await get(q);toast(ok)};
const sure=m=>confirm(m);

// Anyone who is not an admin sees an ordinary missing page
function notFound(){document.title="Page not found";root.replaceChildren(el("div",{className:"gone"},el("b",{textContent:"404"}),p("This page does not exist."),el("a",{href:"index.html",textContent:"Go to the home page"})))}

async function start(){
 if(!db)return notFound();
 const {data:{session}}=await db.auth.getSession();
 if(!session)return notFound();
 const {data:gate,error}=await db.rpc("admin_gate");
 if(error)return root.replaceChildren(el("div",{className:"gone"},p("Could not connect."),btn("Reload",()=>location.reload())));
 if(!gate?.member)return notFound();
 document.title="LifeLink BD admin";
 if(!gate.ok)return askCode();
 app()}

async function factor(){const d=await get(db.auth.mfa.listFactors());return d.totp.find(f=>f.status==="verified")}
function codeForm(label,done){const input=el("input",{inputMode:"numeric",autocomplete:"one-time-code",maxLength:6,pattern:"[0-9]{6}",required:true,ariaLabel:"6-digit code",placeholder:"000000"});
 return el("form",{onsubmit:async e=>{e.preventDefault();try{await done(input.value.trim())}catch(x){input.value="";toast(x.message)}}},input,el("button",{className:"main",textContent:label}))}
function askCode(){root.replaceChildren(el("div",{className:"lock"},el("h1",{textContent:"Two-step check"}),p("Enter the 6-digit code from your authenticator app."),
 codeForm("Unlock",async code=>{const f=await factor();await get(db.auth.mfa.challengeAndVerify({factorId:f.id,code}));start()}),
 row(btn("Sign out",signOut))),toastBox)}
async function signOut(){await db.auth.signOut({scope:"local"});location.reload()}

// Sign out after 15 minutes without a touch or key press
let idle;const awake=()=>{clearTimeout(idle);idle=setTimeout(signOut,9e5)};

let view,title,current="Overview",stats={},seq=0;
const BADGE={Reports:"reports",Donations:"donations",Support:"tickets",Organisations:"orgs"};
function app(){
 ["pointerdown","keydown","scroll"].forEach(n=>addEventListener(n,awake,{passive:true}));awake();
 title=el("h1");view=el("div");
 const nav=el("nav",{},Object.keys(tabs).map(k=>el("button",{type:"button",onclick:()=>open(k)},k)));
 root.replaceChildren(el("div",{className:"app"},el("aside",{},el("span",{className:"logo",textContent:"LifeLink admin"}),nav),
  el("main",{},el("div",{className:"head"},title,btn("Refresh",()=>open(current))),view)),toastBox);
 open(current)}
async function open(name){
 const n=++seq;current=name;title.textContent=name;view.replaceChildren(sub("Loading…"));
 try{
  stats=await get(db.rpc("admin_stats"));
  const nodes=await tabs[name]();if(n!==seq)return;view.replaceChildren(...[nodes].flat());
  root.querySelectorAll("aside nav button").forEach(b=>{const k=b.firstChild.textContent,c=stats[BADGE[k]];b.replaceChildren(k,...(c?[el("i",{textContent:c})]:[]));k===current?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");if(k===current)b.scrollIntoView({block:"nearest",inline:"nearest"})})
 }catch(x){if(n!==seq)return;if(x.message==="NOT_ALLOWED")return start();view.replaceChildren(card(p("Could not load: "+x.message)))}}
const reload=()=>open(current);
const none=t=>card(sub(t));
// A search box or filter that only redraws the list, so typing is not interrupted
function listing(control,load){const list=el("div");let n=0;const draw=async()=>{const m=++n;try{const items=await load();if(m===n)list.replaceChildren(...items)}catch(x){toast(x.message)}};draw();return {nodes:[control,list],draw}}

function donorCard(d,redraw){
 const face=el("div");
 return card(el("div",{className:"top"},el("div",{},el("b",{textContent:`${d.name} · ${d.blood}`}),sub(`${d.area} · joined ${when(d.joined)} · ${d.donations} confirmed donation(s)`)),
   el("div",{},d.blocked?tag("Blocked"):null,tag(d.verified?"Verified":"Not verified",d.verified?"ok":"warn"),tag(d.available?"Available":"Paused",d.available?"ok":""))),
  p([d.email,d.phone].filter(Boolean).join(" · ")),face,
  row(d.phone?el("a",{href:"tel:"+d.phone,textContent:"Call"}):null,
   btn("Photo",async()=>{const {data}=await db.storage.from("avatars").download(d.id);if(!data)return toast("No photo.");face.replaceChildren(el("img",{className:"face",alt:"Donor photo",src:URL.createObjectURL(data)}))}),
   btn(d.verified?"Remove verification":"Verify",async()=>{if(!d.verified&&!sure(`Mark ${d.name} as verified? Only do this after checking their identity and phone.`))return;await run(db.rpc("admin_set_verified",{who:d.id,v:!d.verified}));await redraw()},d.verified?"":"main"),
   d.blocked?btn("Unblock",async()=>{await run(db.rpc("admin_act",{act:"unblock",target:d.id}));await redraw()})
    :btn("Block",async()=>{if(!sure(`Block ${d.name}? Their requests will be cancelled.`))return;await run(db.rpc("admin_act",{act:"block",target:d.id}),"Blocked.");await redraw()},"danger")))}

function bankForm(b={name:"",area:"",address:"",phone:"",hours:"",source_url:"",checked_on:null,visible:true}){
 const fields={name:"Name",area:"Area",phone:"Phone",address:"Address",hours:"Opening hours",source_url:"Source web address"};
 const inputs=Object.fromEntries(Object.keys(fields).map(k=>[k,el("input",{value:b[k]||""})]));
 const show=el("input",{type:"checkbox",checked:b.visible});
 const save=async extra=>{const r={visible:show.checked,...extra};for(const k in inputs)r[k]=inputs[k].value.trim()||null;
  if(!r.name||!r.area||!r.phone)return toast("Name, area and phone are required.");
  await run(b.id?db.from("blood_banks").update(r).eq("id",b.id):db.from("blood_banks").insert(r));await reload()};
 const today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"});
 return el("details",{className:"card"},el("summary",{},b.id?el("b",{textContent:b.name+" "}):el("b",{textContent:"Add a blood bank "}),b.id?tag(b.checked_on?"Checked "+b.checked_on:"Not checked",b.checked_on?"ok":"warn"):null,b.id&&!b.visible?tag("Hidden"):null),
  el("div",{className:"grid"},Object.entries(fields).map(([k,l])=>el("label",{className:"f"},l,inputs[k]))),
  el("label",{className:"c"},show,"Show on the site"),
  row(btn("Save",()=>save(),"main"),b.id?btn("I called it: mark checked today",()=>save({checked_on:today})):null,b.id?el("a",{href:"tel:"+b.phone,textContent:"Call"}):null,
   b.id?btn("Delete",async()=>{if(sure("Delete "+b.name+"?")){await run(db.from("blood_banks").delete().eq("id",b.id),"Deleted.");await reload()}},"danger"):null))}

function kbForm(k={title:"",body:"",url:"",published:true}){const t=el("input",{value:k.title,placeholder:"Title"}),b=el("textarea",{value:k.body,rows:3,placeholder:"Answer"}),u=el("input",{value:k.url||"",placeholder:"page.html"}),pub=el("input",{type:"checkbox",checked:k.published});
 return card(t,b,u,el("label",{className:"c"},pub,"Published"),row(btn("Save",async()=>{const r={title:t.value,body:b.value,url:u.value,published:pub.checked};await run(k.id?db.from("ai_kb").update(r).eq("id",k.id):db.from("ai_kb").insert(r));await reload()},"main"),
  k.id?btn("Delete",async()=>{if(sure("Delete this answer?")){await run(db.from("ai_kb").delete().eq("id",k.id),"Deleted.");await reload()}},"danger"):null))}
const rows=t=>get(db.from(t).select("*").order("id",{ascending:false}).limit(100));

const tabs={
async Overview(){
 const s=stats,max=Math.max(1,...(s.week||[]).map(d=>d.n));
 const stat=(label,n,to,alert)=>el("button",{type:"button",className:"stat"+(alert&&n?" alert":""),onclick:()=>to&&open(to)},el("b",{textContent:n}),el("span",{textContent:label}));
 return [el("h2",{textContent:"Needs attention"}),el("div",{className:"stats"},stat("Open reports",s.reports,"Reports",1),stat("Donations to review",s.donations,"Donations",1),stat("Open support tickets",s.tickets,"Support",1),stat("Donors not verified",s.unverified,"Donors",1),stat("Blood banks not checked",s.banks_unchecked,"Blood banks",1),stat("Organisations waiting",s.orgs,"Organisations",1)),
  el("h2",{textContent:"Community"}),el("div",{className:"stats"},stat("Accounts",s.users),stat("Donors",s.donors,"Donors"),stat("Available now",s.available),stat("Active requests",s.active,"Requests"),stat("Fulfilled requests",s.fulfilled),stat("People with alerts on",s.push),stat("Blocked",s.blocked,"Blocked")),
  el("h2",{textContent:"Requests in the last 7 days"}),card(el("div",{className:"chart"},(s.week||[]).map(d=>el("div",{},el("span",{textContent:d.n}),el("i",{style:`height:${Math.round(d.n/max*100)}px`}),el("span",{textContent:new Date(d.day+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short"})})))))]},
async Donors(){const q=el("input",{type:"search",placeholder:"Search name, blood group, area, email or phone",ariaLabel:"Search donors"});let wait;
 const l=listing(q,async()=>{const data=await get(db.rpc("admin_donors",{q:q.value}));return data.length?data.map(d=>donorCard(d,l.draw)):[none("No donors match.")]});
 q.oninput=()=>{clearTimeout(wait);wait=setTimeout(l.draw,300)};return l.nodes},
async Requests(){const f=el("select",{ariaLabel:"Filter"},["active","fulfilled","expired","cancelled","all"].map(v=>new Option(v[0].toUpperCase()+v.slice(1),v)));
 const l=listing(f,async()=>{const data=await get(db.rpc("admin_requests",{f:f.value}));return data.length?data.map(r=>card(el("div",{className:"top"},el("b",{textContent:`${r.blood} · ${r.units} bag(s) · ${r.hospital}`}),el("div",{},tag(r.state,r.state==="fulfilled"?"ok":r.state==="active"?"warn":""),r.priority!=="normal"?tag(r.priority):null)),
   sub(`${r.area} · ${r.component} · needed ${when(r.needed_by)} · posted ${when(r.created_at)}`),p(`${r.email}${r.phone?" · "+r.phone:""}\n${r.alerted} donor(s) alerted, ${r.accepted} accepted`),
   r.state==="active"?row(btn("Cancel request",async()=>{if(!sure("Cancel this request? Alerted donors will be told."))return;await run(db.rpc("admin_cancel_request",{rid:r.id}),"Cancelled.");await l.draw()},"danger")):null)):[none("No requests here.")]});
 f.onchange=l.draw;return l.nodes},
async Reports(){const data=await get(db.rpc("admin_reports"));
 const act=(a,id,label,cls)=>btn(label,async()=>{if(a!=="dismiss"&&!sure("Block this user? Their requests will be cancelled."))return;await run(db.rpc("admin_act",{act:a,target:id}));await reload()},cls);
 return data.length?data.map(r=>card(el("b",{textContent:`${r.reports} report(s) · ${r.hospital}`}),sub(`${r.status} · ${r.email} ${r.phone||""}`),p(r.reasons),row(act("block_requester",r.request_id,"Block requester","danger"),act("dismiss",r.request_id,"Dismiss")))):none("No open reports.")},
async Donations(){const data=await get(db.rpc("pending_donations"));
 const review=(id,ok)=>btn(ok?"Approve":"Reject",async()=>{if(!sure(ok?"Approve this donation?":"Reject this donation?"))return;await run(db.rpc("review_donation",{rec:id,ok}));await reload()},ok?"main":"danger");
 return data.length?data.map(d=>card(el("b",{textContent:d.name}),sub(`${d.donated_on} · ${d.place}`),row(review(d.id,true),review(d.id,false)))):none("No donations waiting.")},
async Organisations(){const data=(await get(db.rpc("admin_list"))).filter(x=>x.kind==="org");
 return data.length?data.map(o=>card(el("b",{textContent:o.label}),row(btn("Approve",async()=>{if(!sure(`Approve ${o.label}? They can post up to 20 requests a day.`))return;await run(db.rpc("admin_act",{act:"approve",target:o.id}));await reload()},"main")))):none("No organisations waiting.")},
async Blocked(){const data=(await get(db.rpc("admin_list"))).filter(x=>x.kind==="blocked");
 const q=el("input",{placeholder:"Email or 01XXXXXXXXX",ariaLabel:"Email or phone to block"});
 return [card(q,row(btn("Block",async()=>{const v=q.value.trim();if(!v||!sure("Block "+v+"?"))return;const n=await get(db.rpc("admin_block",{q:v}));toast(n?"Blocked.":"No matching account.");if(n)await reload()},"danger"))),
  ...data.map(x=>card(el("div",{className:"top"},el("b",{textContent:x.label}),btn("Unblock",async()=>{await run(db.rpc("admin_act",{act:"unblock",target:x.id}));await reload()}))))]},
async "Blood banks"(){const data=await get(db.from("blood_banks").select("*").order("checked_on",{nullsFirst:true}).order("name"));return [bankForm(),...data.map(bankForm)]},
async Support(){const data=await get(db.rpc("admin_tickets"));
 return data.length?data.map(x=>card(el("div",{className:"top"},el("b",{textContent:x.category}),tag(x.status,x.status==="open"?"warn":"ok")),sub(`${x.email||"Deleted account"} · ${when(x.at)}`),p(x.message),
  row(x.email?el("a",{href:`mailto:${encodeURIComponent(x.email).replace("%40","@")}?subject=${encodeURIComponent("LifeLink BD: "+x.category)}`,textContent:"Reply by email"}):null,
   btn(x.status==="open"?"Close":"Reopen",async()=>{await run(db.from("ai_tickets").update({status:x.status==="open"?"closed":"open"}).eq("id",x.id));await reload()})))):none("No support requests.")},
async Assistant(){const [s,kb,log,fb]=await Promise.all([get(db.from("ai_settings").select("*").single()),rows("ai_kb"),rows("ai_log"),rows("ai_feedback")]);
 const on=el("input",{type:"checkbox",checked:s.enabled}),lim=el("input",{type:"number",value:s.daily_limit,min:0}),bl=el("textarea",{value:s.blocked||"",rows:2}),failed=log.filter(x=>x.status!=="ok");
 return [card(el("label",{className:"c"},on,"Assistant switched on"),el("label",{className:"f"},"Daily message limit",lim),el("label",{className:"f"},"Prohibited topics",bl),row(btn("Save",()=>run(db.from("ai_settings").update({enabled:on.checked,daily_limit:+lim.value,blocked:bl.value}).eq("id",1)),"main"))),
  el("h2",{textContent:"Saved answers"}),kbForm(),...kb.map(kbForm),
  el("h2",{textContent:"Ratings"}),...(fb.length?fb.map(f=>card(tag(f.helpful?"Helpful":"Unhelpful",f.helpful?"ok":"warn"),p("Q: "+f.question),p("A: "+f.answer))):[none("No ratings yet.")]),
  el("h2",{textContent:`Failed messages (${failed.length} of the last ${log.length})`}),...failed.slice(0,30).map(x=>card(sub(`${when(x.at)} · ${x.status}`)))]},
async Activity(){const data=await get(db.rpc("admin_audit"));
 return data.length?data.map(a=>card(el("b",{textContent:a.action}),sub(`${when(a.at)} · by ${a.actor||"system"}${a.target?" · on "+a.target:""}`))):none("No admin actions recorded yet.")},
async Security(){
 const f=await factor(),box=el("div");
 const everywhere=card(el("b",{textContent:"Signed in somewhere else?"}),sub("Ends every session of your account, on all devices."),row(btn("Sign out everywhere",async()=>{if(sure("Sign out on all devices, including this one?")){await get(db.auth.signOut({scope:"global"}));location.reload()}},"danger")));
 if(f)return [card(el("b",{textContent:"Two-step sign-in "}),tag("On","ok"),sub("The admin panel needs a code from your authenticator app as well as your password."),row(btn("Turn off",async()=>{if(!sure("Turn off two-step sign-in? Your password alone will open the admin panel."))return;await get(db.auth.mfa.unenroll({factorId:f.id}));await db.auth.refreshSession();await reload()},"danger"))),everywhere,card(row(btn("Sign out",signOut)))];
 box.append(btn("Set up two-step sign-in",async b=>{
  const all=await get(db.auth.mfa.listFactors());
  for(const old of all.all.filter(x=>x.status!=="verified"))await get(db.auth.mfa.unenroll({factorId:old.id}));
  const d=await get(db.auth.mfa.enroll({factorType:"totp",friendlyName:"LifeLink admin "+Date.now()}));
  box.replaceChildren(p("1. In Google Authenticator or Microsoft Authenticator, scan this code."),el("img",{className:"qr",alt:"QR code for your authenticator app",src:d.totp.qr_code}),
   p("Or type this key into the app:"),el("code",{textContent:d.totp.secret}),p("2. Enter the 6-digit code the app shows."),
   codeForm("Turn on",async code=>{await get(db.auth.mfa.challengeAndVerify({factorId:d.id,code}));toast("Two-step sign-in is on.");await reload()}))},"main"));
 return [card(el("b",{textContent:"Two-step sign-in "}),tag("Off","warn"),sub("Recommended. A stolen password would no longer be enough to open this panel."),box),everywhere,card(row(btn("Sign out",signOut)))]}
};
start();
})();
