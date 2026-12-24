(()=>{
const subs=[];let tk="",all={},timer=0;
try{tk=sessionStorage.getItem("tk")||""}catch(e){}
const keep=v=>{tk=v;try{sessionStorage.setItem("tk",v)}catch(e){}};
async function rpc(fn,args){
 const k=SUPABASE_KEY,h={apikey:k,"Content-Type":"application/json"};
 if(k.startsWith("eyJ"))h.Authorization="Bearer "+k;
 const r=await fetch(SUPABASE_URL+"/rest/v1/rpc/"+fn,{method:"POST",headers:h,body:JSON.stringify(args)});
 const t=await r.text();
 if(!r.ok){let m=t;try{m=JSON.parse(t).message}catch(e){}throw new Error(m)}
 return t?JSON.parse(t):null}
const snap=c=>({docs:(all[c]||[]).map(x=>{const{id,...d}=x;return{id,data:()=>d}})});
async function refresh(){
 const d=tk?await rpc("api_list",{t:tk}):null;
 if(tk&&!d)keep("");
 all=d||{};subs.forEach(([c,f])=>f(snap(c)))}
const write=async(c,i,op,d)=>{try{await rpc("api_write",{t:tk,c,i,op,d})}catch(e){alert("Không lưu được: "+e.message);throw e}await refresh()};
const doc=p=>{const[c,i]=p.split("/");return{
 set:d=>write(c,i,"set",d),update:d=>write(c,i,"update",d),delete:()=>write(c,i,"delete",{}),
 get:async()=>{await refresh();const x=snap(c).docs.find(z=>z.id===i);return{exists:!!x,data:()=>x&&x.data()}}}};
const collection=c=>({
 onSnapshot:(f,err)=>{subs.push([c,f]);clearTimeout(timer);timer=setTimeout(()=>refresh().catch(err||console.error),0)},
 get:async()=>{await refresh();return snap(c)},
 add:async d=>{const id=crypto.randomUUID();await write(c,id,"set",d);return{id}}});
const downloads={save:async({filename,data})=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}};
window.claude={use:async n=>n==="db"?{doc,collection}:n==="downloads"?downloads:null};
window.SB={
 salt:u=>rpc("api_salt",{u}),
 login:async(u,h)=>{keep(h?await rpc("api_login",{u,h})||"":"");await refresh()},
 logout:()=>{if(tk)rpc("api_logout",{t:tk}).catch(()=>{});keep("");refresh()},
 register:(n,e,h)=>rpc("api_register",{n,e,h})};
setInterval(()=>{if(tk)refresh().catch(()=>{})},20000);
})();
