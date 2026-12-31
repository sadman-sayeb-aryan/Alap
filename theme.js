(()=>{const root=document.documentElement;let saved;try{saved=localStorage.theme}catch{}
const set=m=>{root.dataset.theme=m;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",m==="dark"?"#160f11":"#FDE8EA");
 const b=document.getElementById("theme");if(b){const d=m==="dark";b.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");
  b.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.500 17.500L5 19"/>':'<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>'}</svg>`}};
set(saved||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
addEventListener("DOMContentLoaded",()=>{const lang=document.getElementById("lang");if(!lang)return;const b=document.createElement("button");b.type="button";b.id="theme";lang.before(b);
 b.onclick=()=>{const m=root.dataset.theme==="dark"?"light":"dark";try{localStorage.theme=m}catch{}set(m)};set(root.dataset.theme)})})();
// Skeleton handoff: the page you leave fades into a skeleton, and the next page opens on the same one
(()=>{const root=document.documentElement,calm=matchMedia("(prefers-reduced-motion:reduce)");let safety,started=Date.now();
const store=(k,v)=>{try{if(v===undefined)return sessionStorage[k];v===null?sessionStorage.removeItem(k):sessionStorage[k]=v}catch{}};
const clear=()=>{clearTimeout(safety);root.classList.remove("sk","sk-out")};
function leave(){const h=document.querySelector("body>header");if(h){const y=Math.max(0,Math.round(h.getBoundingClientRect().bottom));root.style.setProperty("--sk-top",y+"px");store("sk-top",y)}
 root.classList.remove("sk-out");root.classList.add("sk");store("sk",Date.now());clearTimeout(safety);safety=setTimeout(clear,6000)}
// Arriving: show the skeleton before the first paint, then hand over to the real page
if(Date.now()-store("sk")<8000&&!calm.matches){root.style.setProperty("--sk-top",(store("sk-top")||0)+"px");root.classList.add("sk");safety=setTimeout(clear,4000);
 addEventListener("DOMContentLoaded",()=>setTimeout(()=>{root.classList.add("sk-out");setTimeout(clear,320)},Math.max(0,220-(Date.now()-started))))}
store("sk",null);
addEventListener("click",e=>{const a=e.target.closest?.("a[href]");if(!a||calm.matches||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute("download"))return;
 const u=new URL(a.href,location.href);if(u.origin!==location.origin||!/(\.html|\/)$/.test(u.pathname)||(u.pathname===location.pathname&&u.search===location.search))return;
 // The bottom toolbar holds its own click for a moment so its pill can glide first
 if(a.closest("nav.tabs"))setTimeout(leave,150);else if(!e.defaultPrevented)leave()});
addEventListener("pageshow",e=>{if(e.persisted){clear();store("sk",null)}})})();
