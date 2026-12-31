(()=>{const T=(e,b)=>bn?b:e,list=document.getElementById("banks"),q=document.getElementById("bq");let rows=[],me=null,map=null,marks=[],pick="all";
const K={all:["All","সব","#444"],rc:["Red Crescent","রেড ক্রিসেন্ট","#C62828"],hos:["Hospital","হাসপাতাল","#1565C0"],vol:["Volunteer","স্বেচ্ছাসেবী","#00796B"],pvt:["Other","অন্যান্য","#6A3FB5"]};
const kind=r=>/Red Crescent/i.test(r.name)?"rc":/Hospital|Police/i.test(r.name)?"hos":/Quantum|Badhan|Sandhani/i.test(r.name)?"vol":"pvt";
const el=(t,p)=>Object.assign(document.createElement(t),p);
const near=el("button",{type:"button"}),maps=el("a",{className:"call",target:"_blank",rel:"noopener"}),box=el("div",{hidden:true});box.style.cssText="height:280px;border-radius:14px;overflow:hidden;margin:12px 0";const chips=el("div",{id:"chips"});q.before(near,maps,box);q.after(chips);
// saved exact point if an admin added one, otherwise the centre of the area
const at=r=>{if(r.lat!=null)return[r.lat,r.lng,true];const p=P.find(x=>x[0]===r.area);return p?[p[2],p[3],false]:null};
const km=a=>111*Math.hypot(a[0]-me[0],(a[1]-me[1])*.92);
function draw(){const s=q.value.trim().toLowerCase();q.placeholder=T("Search by area or name","এলাকা বা নাম দিয়ে খুঁজুন");near.textContent=T("📍 Find nearest to me","📍 আমার কাছেরগুলো");
 maps.textContent=T("Search more blood banks on Google Maps","গুগল ম্যাপে আরও ব্লাড ব্যাংক");maps.href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(me?`blood bank near ${me[0]},${me[1]}`:"blood bank in Dhaka");
 chips.replaceChildren(...Object.entries(K).map(([k,v])=>{const b=el("button",{type:"button",textContent:T(v[0],v[1]),onclick:()=>{pick=k;draw()}});b.style.setProperty("--c",v[2]);b.setAttribute("aria-pressed",pick===k);return b}));
 const found=rows.filter(r=>(pick==="all"||kind(r)===pick)&&(r.name+" "+r.area).toLowerCase().includes(s)).map(r=>({r,p:at(r)}));if(me)found.sort((a,b)=>(a.p?km(a.p):999)-(b.p?km(b.p):999));
 list.replaceChildren(...found.map(({r,p})=>{const k=kind(r),c=el("div",{className:"bank "+k}),call=el("a",{className:"call",href:"tel:"+r.phone.replace(/[^+\d]/g,""),textContent:`${T("Call","কল করুন")} ${r.phone}`}),
  dir=el("a",{target:"_blank",rel:"noopener",textContent:T("Directions","যাওয়ার পথ"),href:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(r.lat!=null?`${r.lat},${r.lng}`:`${r.name}, ${r.address||r.area}, Dhaka, Bangladesh`)}),
  rep=el("button",{type:"button",className:"alt",textContent:T("Wrong number?","নম্বর ভুল?")});
  rep.onclick=async()=>{const {error}=await db.from("blood_bank_reports").insert({bank_id:r.id});say(!error||error.code==="23505"?T("Thank you. We will check it.","ধন্যবাদ। আমরা যাচাই করব।"):T("Sign in to report a number.","জানাতে লগইন করুন।"))};
  const status=r.checked_on?el("small",{textContent:`${T("Last checked","শেষ যাচাই")}: ${r.checked_on}`}):"";
  const head=el("header",{}),acts=el("div",{className:"row"});head.append(el("b",{textContent:r.name}),el("span",{textContent:`${T(K[k][0],K[k][1])}, ${r.area}${me&&p?` (${p[2]?"":"≈"}${km(p).toFixed(1)} km)`:""}`}));acts.append(dir,rep);
  c.append(head,el("p",{textContent:[r.address||r.area,r.hours].filter(Boolean).join(", ")}),call,acts,status);return c}));
 if(!found.length)list.textContent=T("No blood bank listed here. Try Google Maps or the hospital blood bank. Emergency: 999.","তালিকায় নেই। গুগল ম্যাপ বা হাসপাতালে খোঁজ নিন। জরুরি: ৯৯৯।");
 if(map){marks.forEach(m=>m.remove());marks=found.filter(x=>x.p).map(({r,p})=>new maplibregl.Marker({color:"#C62828"}).setLngLat([p[1],p[0]]).setPopup(new maplibregl.Popup().setText(r.name+(p[2]?"":T(" (area only)"," (শুধু এলাকা)")))).addTo(map));
  if(me)marks.push(new maplibregl.Marker({color:"#1565C0"}).setLngLat([me[1],me[0]]).addTo(map))}}
function showMap(){if(!window.maplibregl)return;box.hidden=false;if(!map)map=new maplibregl.Map({container:box,style:"https://tiles.openfreemap.org/styles/liberty",center:[90.40,23.76],zoom:11,maxPitch:0,dragRotate:false,pitchWithRotate:false,touchPitch:false});if(me)map.jumpTo({center:[me[1],me[0]],zoom:12.5});draw()}
near.onclick=()=>{if(!navigator.geolocation)return say(T("Location is not available.","অবস্থান পাওয়া যাচ্ছে না।"));
 navigator.geolocation.getCurrentPosition(g=>{me=[g.coords.latitude,g.coords.longitude];draw();showMap()},()=>say(T("Location not allowed. Search by area instead.","অনুমতি নেই। এলাকা দিয়ে খুঁজুন।")),{enableHighAccuracy:true,timeout:10000})};
q.oninput=draw;document.getElementById("lang")?.addEventListener("click",()=>setTimeout(draw));
document.head.append(el("link",{rel:"stylesheet",href:"https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css"}),el("script",{src:"https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js",onload:()=>document.head.append(el("script",{src:"map3d.js?v=4",onload:()=>{showMap();map?.addControl(new maplibregl.FullscreenControl(),"top-right")}}))}));
draw();if(db)db.from("blood_banks").select("*").eq("visible",true).order("area").then(({data,error})=>{if(error)list.textContent=error.message;else{rows=data;draw()}})})();
