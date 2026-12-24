
const SEED={
rooms:["B3001","B2004","B2005"],
teachers:["T. Tuấn","C. Ngân","C. Trâm"],
bk:[["B3001","2026-10-21","Tối","18h00-20h15","T. Tuấn"],["B3001","2026-10-29","Tối","18h00-20h15","C. Ngân"],["B2004","2026-11-12","Tối","18h00-20h15","C. Ngân"],["B2004","2026-11-22","Chiều","14h-16h15","C. Ngân"],["B2005","2026-11-23","Tối","18h-20h15","C. Trâm"],
["B2005","2026-12-08","Tối","17h-20h","C. Trâm"],["B2005","2026-12-09","Tối","17h-20h","C. Trâm"],["B2005","2026-12-14","Tối","17h-20h","C. Trâm"],["B2005","2026-12-17","Tối","17h-20h","C. Trâm"],
["B2004","2026-12-13","Tối","18h-20h15","C. Ngân"],["B2004","2026-12-14","Tối","18h-20h15","C. Ngân"],["B2004","2026-12-16","Tối","18h-20h15","C. Ngân"],["B2004","2026-12-21","Tối","18h-20h15","C. Ngân"],["B2004","2026-12-28","Tối","18h-20h15","C. Ngân"],["B2004","2026-12-30","Tối","18h-20h15","C. Ngân"]]};
const BUOI=["Sáng","Chiều","Tối"],TIME={"Sáng":"7h-11h","Chiều":"13h-17h","Tối":"18h-21h"};
let db=null,S={allow:[],cfg:[],bkmeta:[],rooms:[],teachers:[],bks:[],me:null,tab:"lich",msg:"",fr:"",mine:false,dirty:false,ready:0};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=s=>document.querySelector(s);
async function hash(n,p){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(n.trim().toLowerCase()+":"+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const fd=d=>new Date(d+"T00:00").toLocaleDateString("vi-VN",{weekday:"short",day:"2-digit",month:"2-digit",year:"numeric"});
const bid=(r,d,b)=>[r,d,b].map(s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").replace(/[^A-Za-z0-9]+/g,"-").toLowerCase()).join("_");
const isAdmin=()=>S.me&&S.me.role==="admin";
const mail=t=>t.email||(t.name.includes("@")?t.name.toLowerCase():"");
const slug=m=>m.replace(/[^a-z0-9]+/g,"-");
const isRoot=()=>S.me&&mail(S.me)==="dovannho@agvc.edu.vn";
const isMod=()=>S.me&&S.me.role==="mod",canRoom=()=>isAdmin()||isMod();
function save(){try{sessionStorage.setItem("me",S.me?S.me.id:"")}catch(e){}}
function note(m){S.msg=m;render(true)}

async function init(){
 const c=await claude.use("db");
 if(!c){$("#app").innerHTML='<div class="card login"><h2>Không kết nối được dữ liệu</h2><p class="mut">Hãy mở trang này bằng tài khoản claude.ai để dùng dữ liệu chung.</p></div>';return}
 db=c;
 const err=e=>note("Lỗi dữ liệu: "+(e&&e.message||e));
 const sub=(name,key)=>db.collection(name).onSnapshot(q=>{S[key]=q.docs.map(d=>({id:d.id,...d.data()}));S.ready|=key.length;
  if(S.me&&!S.teachers.find(t=>t.id===S.me.id)&&key==="teachers")S.me=null;
  if(S.me)S.me=S.teachers.find(t=>t.id===S.me.id)||S.me;render()},err);
 sub("allow","allow");sub("cfg","cfg");sub("bkmeta","bkmeta");sub("rooms","rooms");sub("teachers","teachers");sub("bookings","bks");
 try{const x=localStorage.getItem("rm");if(x)S.rm=JSON.parse(x)}catch(e){}
 try{const id=sessionStorage.getItem("me");if(id)S.me={id}}catch(e){}
 setTimeout(()=>{if(!S.ready)render()},3000);
}
function render(force){
 const a=document.activeElement;
 if(!force&&a&&/INPUT|SELECT/.test(a.tagName)&&$("#app").contains(a)){S.dirty=true;return}
 S.dirty=false;
 if(S.me&&!S.me.name){const t=S.teachers.find(t=>t.id===S.me.id);if(t)S.me=t;else if(S.teachers.length)S.me=null}
 $("#app").innerHTML=(S.me&&S.me.name?main():loginView())+'<footer class="mut" style="text-align:center;margin:24px 0 8px">Phát triển bởi: Đổ Văn Nhớ · Email: <a href="mailto:dovannho@agvc.edu.vn" style="color:inherit">dovannho@agvc.edu.vn</a><br>Khoa Công Nghệ Thông Tin, Trường Cao Đẳng Nghề An Giang</footer>'+popup();
}
document.addEventListener("focusout",()=>setTimeout(()=>{if(S.dirty)render()},150));

function regView(){const g=S.rg||{},i=(k,l,t)=>`<label>${l}<input data-r="${k}" type="${t||"text"}" value="${esc(g[k])}"></label>`;
 return `<div class="card login"><h2>Đăng ký tài khoản Giảng Viên</h2>${S.msg?`<div class="msg">${esc(S.msg)}</div>`:""}${i("n","Họ và tên")}${i("e","Email @agvc.edu.vn","email")}${i("p","Mật khẩu (từ 6 ký tự)","password")}${i("q","Nhập lại mật khẩu","password")}<button class="p" data-a="doreg">Đăng ký</button> <button data-a="regx">Quay lại đăng nhập</button></div>`}
function loginView(){
 const first=!S.teachers.length;
 if(S.reg&&!first)return regView();
 return `<div class="card login"><h1>AGVC-PMCENTER V1.0</h1><p class="mut">${first?"Chưa có tài khoản nào. Hãy tạo tài khoản quản trị đầu tiên.":"Đăng nhập bằng email và mật khẩu."}</p>
 ${S.msg?`<div class="msg">${esc(S.msg)}</div>`:""}
 <label>Email<input id="ln" autocomplete="username" value="${esc(S.ln||(S.rm?S.rm.n:""))}"></label>
 <label>Mật khẩu<input id="lp" type="password" autocomplete="current-password" ${S.rm?'placeholder="Đã ghi nhớ"':""}></label>
 <label style="flex-direction:row;align-items:center;gap:6px;color:var(--tx);font-size:14px"><input id="lr" type="checkbox" style="min-width:0;width:auto" ${S.rm?"checked":""}>Ghi nhớ tài khoản và mật khẩu</label>
 <button class="p" data-a="${first?"setup":"login"}">${first?"Tạo quản trị viên":"Đăng nhập"}</button>${first?"":' <button data-a="reg">Đăng ký tài khoản</button>'}</div>`;
}
const fdv=d=>d.split("-").reverse().join("/");
function wk(){const f=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");const e=new Date(),a=f(new Date(e.getTime()-6*864e5)),z=f(e);return {a,z,L:S.bks.filter(b=>b.date>=a&&b.date<=z).sort((x,y)=>(x.date+x.buoi).localeCompare(y.date+y.buoi))}}
async function xl(L,fn){const dl=await claude.use("downloads");if(!dl||!window.XLSX){note("Không thể tạo tập tin Excel ở chế độ này.");return false}
 const W=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"];
 const rows=[["STT","Ngày dạy","Thứ","Buổi","Thời gian","Phòng","Giảng viên","Trạng thái","Đăng ký lúc","Thời gian ký","Ghi chú"],...L.map((b,i)=>{const d=new Date(b.date+"T00:00");return [i+1,d.toLocaleDateString("vi-VN"),W[d.getDay()],b.buoi,b.time,b.room,b.teacher,dstat(b),b.dkAt?ft(b.dkAt):"",b.signedAt&&b.status==="Đã ký"?ft(b.signedAt):"",lateNote(b).join("; ")]})];
 if(!isAdmin())rows.forEach(r=>r.pop());
 const ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=[6,12,10,8,14,10,28,12,18,18,70].map(w=>({wch:w}));
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Trang tính1");
 await dl.save({filename:fn,data:XLSX.write(wb,{bookType:"xlsx",type:"array"})});return true}
function popup(){
 if(!S.me||!S.me.name||S.me.mustChange||isAdmin()||S.popFor===S.me.id)return "";
 const L=S.bks.filter(b=>b.tid===S.me.id&&dstat(b)==="Chưa ký").sort((a,b)=>a.date.localeCompare(b.date));
 if(!L.length)return "";
 return `<div role="dialog" aria-modal="true" style="position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px"><div class="card" style="max-width:440px;width:100%;max-height:85%;overflow:auto;margin:0"><h2>⚠ Bạn có ${L.length} buổi chưa ký sổ</h2><ul>${L.map(b=>`<li>${fd(b.date)} · ${esc(b.buoi)} ${esc(b.time)} · ${esc(b.room)}</li>`).join("")}</ul><p>Vui lòng <b>Ký bổ sung</b>. Thầy/Cô vẫn được ký, hệ thống ghi nhận số ngày trễ và số lần vi phạm.</p><div class="row"><button class="p" data-a="popgo">Ký bổ sung ngay</button><button data-a="popx">Để sau</button></div></div></div>`}
function notifHtml(){
 const od=[],op=[];
 for(const b of S.bks){if(b.status!=="Đã đăng ký")continue;if(!isAdmin()&&b.tid!==S.me.id)continue;if(dstat(b)==="Chưa ký")od.push(b);else if(canSign(b))op.push(b)}
 if(!od.length&&!op.length)return "";
 const line=b=>`<li>${fd(b.date)} · ${esc(b.buoi)} ${esc(b.time)} · ${esc(b.room)}${isAdmin()?" · "+esc(b.teacher):""}</li>`;
 const cap=a=>a.slice(0,5).map(line).join("")+(a.length>5?`<li>… và ${a.length-5} buổi khác</li>`:"");
 let h="";
 if(od.length)h+=`<div class="nt red"><b>⚠ ${isAdmin()?`Có ${od.length} buổi quá hạn chưa Ký số`:`Bạn có ${od.length} buổi quá hạn chưa Ký số`}</b><ul>${cap(od)}</ul><p>Vẫn được ký bổ sung, có ghi nhận vi phạm.</p><button class="s" data-a="nview">Xem danh sách Chưa ký</button></div>`;
 if(op.length)h+=`<div class="nt amb"><b>🔔 ${isAdmin()?`${op.length} buổi đang trong thời gian Ký số, chưa ký`:`Đến giờ Ký số: ${op.length} buổi của bạn chưa ký (hạn đến hết 23h59 cùng ngày)`}</b><ul>${cap(op)}</ul></div>`;
 return h}
const tdy=()=>{const n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")};
function adjCard(){const b=S.bks.find(x=>x.id===S.adj);if(!b||!S.ad)return "";
 return `<div class="card"><h2>Điều chỉnh đăng ký: ${esc(b.room)} – ${esc(b.teacher)}</h2><div class="row"><label>Ngày dạy<input id="ad" type="date" value="${esc(S.ad.date)}" ${isAdmin()?"":`min="${tdy()}"`}></label><label>Buổi<select id="ab">${BUOI.map(x=>`<option ${x===S.ad.buoi?"selected":""}>${x}</option>`).join("")}</select></label><label>Thời gian<input id="at" value="${esc(S.ad.time)}"></label><button class="p" data-a="adjsave">Lưu điều chỉnh</button><button data-a="adjx">Hủy</button></div><p class="mut">Chỉ điều chỉnh được khi chưa Ký số. Đổi ngày hoặc buổi sẽ kiểm tra trùng phòng; sau khi điều chỉnh, trạng thái trở về Đã đăng ký.</p></div>`}
const ft=i=>new Date(i).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
function win(b){let s=0,e=1440;const m=/(\d{1,2})h(\d{2})?\s*-\s*(\d{1,2})h(\d{2})?/.exec(b.time||"");if(m){s=+m[1]*60+(+m[2]||0)}const t=new Date(b.date+"T00:00").getTime();return [t+s*6e4,t+e*6e4]}
function locked(b){return !isAdmin()&&dstat(b)==="Chưa ký"}
function dstat(b){return b.status==="Đã đăng ký"&&Date.now()>win(b)[1]?"Chưa ký":b.status}
function canSign(b){const [s,e]=win(b),n=Date.now();return n>=s&&(n<=e||b.status==="Đã đăng ký")}
function isLate(b){return b.status==="Đã ký"&&!!b.signedAt&&Date.parse(b.signedAt)>win(b)[1]}
function lateNote(b){if(!isLate(b))return [];const s=new Date(b.signedAt),d=new Date(s);d.setHours(0,0,0,0);
 const days=Math.round((d-new Date(b.date+"T00:00"))/864e5),no=S.bks.filter(x=>x.tid===b.tid&&isLate(x)&&(x.signedAt<b.signedAt||(x.signedAt===b.signedAt&&x.id<=b.id))).length;
 return ["Ký bổ sung: trễ "+days+" ngày","Ngày ký bổ sung: "+s.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}),"Vi phạm lần "+no]}
function badge(s){const c=s==="Đã ký"?"ky":s==="Chưa ký"?"chua":s==="Báo vắng"?"vang":"dk";return `<span class="b ${c}">${s==="Chưa ký"?"⚠ ":""}${esc(s)}</span>`}
function main(){
 if(S.me.mustChange)return chpw(true);
 const T=[["lich","Lịch phòng"],["dk","Đăng ký ngày dạy"]];if(canRoom())T.push(["phong","Phòng máy"]);if(isAdmin())T.push(["gv","Giảng viên"]);if(isQt())T.push(["qt","Quản trị"]);
 let h=`<header><h1>AGVC-PMCENTER V1.0</h1><div><span class="mut">${esc(S.me.name)}${isAdmin()?" (quản trị)":isMod()?" (Admin)":""}</span> <button class="s" data-a="pw">Đổi mật khẩu</button> <button class="s" data-a="out">Đăng xuất</button></div></header>
 <div class="tabs">${T.map(([k,v])=>`<button class="${S.tab===k?"on":""}" data-a="tab" data-k="${k}">${v}</button>`).join("")}</div>
 ${S.msg?`<div class="msg">${esc(S.msg)}</div>`:""}`;
 h+=notifHtml();const V={lich,dk,phong:canRoom()?phong:lich,gv:isAdmin()?gv:lich,qt:isQt()?qt:lich,pw:()=>chpw(false)};return h+(V[S.tab]||lich)();
}
function chpw(forced){
 return `<div class="card login"><h2>Đổi mật khẩu</h2>${forced?'<p class="mut">Đây là lần đăng nhập đầu tiên. Bạn cần đặt mật khẩu mới để tiếp tục.</p>':''}${forced&&S.msg?`<div class="msg">${esc(S.msg)}</div>`:""}
 <label>Mật khẩu hiện tại<input id="p0" type="password" autocomplete="current-password"></label>
 <label>Mật khẩu mới (từ 6 ký tự)<input id="p1" type="password" autocomplete="new-password"></label>
 <label>Nhập lại mật khẩu mới<input id="p2" type="password" autocomplete="new-password"></label>
 <button class="p" data-a="savepw">Lưu mật khẩu</button> ${forced?'<button data-a="out">Đăng xuất</button>':''}</div>`;
}
function lich(){
 let L=[...S.bks].sort((a,b)=>(a.date+a.buoi).localeCompare(b.date+b.buoi));
 if(S.fr)L=L.filter(b=>b.room===S.fr);if(S.mine)L=L.filter(b=>b.tid===S.me.id);
 const C={};L.forEach(b=>{const k=dstat(b);C[k]=(C[k]||0)+1});const tot=L.length;if(S.fs)L=L.filter(b=>dstat(b)===S.fs);
 const SC=[["","Tất cả",tot],["Đã đăng ký","Đã đăng ký",C["Đã đăng ký"]||0],["Đã ký","Đã ký",C["Đã ký"]||0],["Báo vắng","Báo vắng",C["Báo vắng"]||0],["Chưa ký","⚠ Chưa ký",C["Chưa ký"]||0]];
 const stats=`<div class="stats">${SC.map(([k,n,c])=>`<button class="stat ${k==="Chưa ký"?"r":""} ${(S.fs||"")===k?"on":""}" data-a="fs" data-v="${k}"><b>${c}</b><span>${n}</span></button>`).join("")}</div>`;
 const rows=L.map((b,i)=>{const own=(b.tid===S.me.id||isAdmin())&&!(b.status==="Đã ký"&&!isAdmin());
  return `<tr><td>${i+1}</td><td>${fd(b.date)}</td><td>${esc(b.buoi)} · ${esc(b.time)}</td><td>${esc(b.room)}</td><td>${esc(b.teacher)}</td><td>${badge(dstat(b))}${b.status==="Đã ký"&&b.signedAt?`<div class="mut">${ft(b.signedAt)}</div>`:""}</td><td>${own?`${b.status==="Đã ký"?"":isAdmin()||canSign(b)?`<button class="s ok" data-a="st" data-i="${esc(b.id)}" data-v="Đã ký">${dstat(b)==="Chưa ký"?"Ký bổ sung":"Ký số"}</button>`:`<button class="s ok" disabled title="Chỉ ký số được từ giờ giảng dạy đã đăng ký">Ký số</button>`}${locked(b)?"":` <button class="s no" data-a="st" data-i="${esc(b.id)}" data-v="Báo vắng">Báo vắng</button> ${b.status!=="Đã ký"?`<button class="s" data-a="adj" data-i="${esc(b.id)}">Điều chỉnh</button> `:""}<button class="s del" data-a="delb" data-i="${esc(b.id)}">${S.cf==="delb"+b.id?"Bấm lại để xóa":"Xóa"}</button>`}`:(b.status==="Đã ký"&&b.tid===S.me.id?'<span class="mut">Đã khóa</span>':"")}</td>${isAdmin()?`<td>${lateNote(b).join("<br>")}</td>`:""}</tr>`}).join("");
 return stats+adjCard()+`<div class="card"><div class="row"><label>Phòng<select data-f="fr"><option value="">Tất cả</option>${S.rooms.map(r=>`<option ${S.fr===r.name?"selected":""}>${esc(r.name)}</option>`).join("")}</select></label>
 <label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" style="min-width:0" data-f="mine" ${S.mine?"checked":""}>Chỉ buổi của tôi</label><label>Từ ngày<input type="date" data-f="xf" value="${esc(S.xf||"")}"></label><label>Đến ngày<input type="date" data-f="xt" value="${esc(S.xt||"")}"></label><button class="p" data-a="xrange">Xuất Excel</button></div><p class="mut">Bỏ trống Từ ngày và Đến ngày để xuất toàn bộ lịch. Ngày tính theo ngày giảng dạy.</p></div>
 <div class="card tw"><table><tr><th>STT</th><th>Ngày dạy</th><th>Buổi / thời gian</th><th>Phòng</th><th>Giảng viên</th><th>Trạng thái</th><th></th>${isAdmin()?"<th>Ghi chú</th>":""}</tr>${rows||'<tr><td colspan="'+(isAdmin()?8:7)+'" class="mut">Chưa có lịch đăng ký.</td></tr>'}</table></div>`;
}
function dk(){
 const d0=new Date(),today=d0.getFullYear()+"-"+String(d0.getMonth()+1).padStart(2,"0")+"-"+String(d0.getDate()).padStart(2,"0");
 return `<div class="card"><h2>Đăng ký phòng theo ngày dạy</h2><div class="row">
 <label>Phòng<select id="br">${S.rooms.map(r=>`<option>${esc(r.name)}</option>`).join("")}</select></label>
 <label>Ngày dạy<input id="bd" type="date" value="${today}" ${isAdmin()?"":`min="${today}"`}></label>
 <label>Buổi<select id="bb" data-a="buoi">${BUOI.map(b=>`<option ${b==="Tối"?"selected":""}>${b}</option>`).join("")}</select></label>
 <label>Thời gian<input id="bt" value="${TIME["Tối"]}"></label>
 ${isAdmin()?`<label>Giảng viên<select id="bg">${S.teachers.map(t=>`<option value="${esc(t.id)}" ${t.id===S.me.id?"selected":""}>${esc(t.name)}</option>`).join("")}</select></label>`:""}
 <button class="p" data-a="addb">Đăng ký</button></div>
 <p class="mut">Mỗi phòng chỉ có một giảng viên cho mỗi buổi trong ngày. Nếu buổi đó đã Báo vắng thì phòng được mở lại cho người khác.</p></div>`;
}
function phong(){
 return `<div class="card"><h2>Danh sách phòng máy</h2><div class="row"><label>Tên phòng<input id="rn" placeholder="VD: B2005"></label><button class="p" data-a="addr">Thêm phòng</button></div></div>
 <div class="card tw"><table><tr><th>Phòng</th><th>Số buổi đã đăng ký</th><th></th></tr>${S.rooms.map(r=>`<tr><td>${esc(r.name)}</td><td>${S.bks.filter(b=>b.room===r.name).length}</td><td><button class="s del" data-a="delr" data-i="${esc(r.id)}">${S.cf==="delr"+r.id?"Bấm lại để xóa":"Xóa"}</button></td></tr>`).join("")||'<tr><td colspan="3" class="mut">Chưa có phòng.</td></tr>'}</table></div>`;
}
function allowCard(){const L=[...S.allow].sort((a,b)=>a.email.localeCompare(b.email));
 return `<div class="card"><h2>Email được phép đăng ký (${L.length})</h2><div class="row"><label>Thêm email<input id="am" type="email"></label><button class="p" data-a="adda">Thêm email</button><label>Hoặc nhập từ file Excel<input type="file" id="af" accept=".xlsx,.xls,.csv"></label></div><div class="tw" style="max-height:260px;overflow:auto"><table>${L.map(x=>`<tr><td>${esc(x.email)}</td><td><button class="s del" data-a="dela" data-i="${esc(x.id)}">${S.cf==="dela"+x.id?"Bấm lại để xóa":"Xóa"}</button></td></tr>`).join("")}</table></div></div>`}
async function addAllow(text){const L=[...new Set((text.toLowerCase().match(/[a-z0-9._%+-]+@agvc\.edu\.vn/g))||[])];for(const email of L)await db.doc("allow/"+slug(email)).set({email});return L.length}
document.addEventListener("change",async e=>{const t=e.target;if(t.id!=="af"||!isAdmin()||!t.files[0])return;
 try{const wb=XLSX.read(await t.files[0].arrayBuffer(),{type:"array"});const n=await addAllow(wb.SheetNames.map(s=>XLSX.utils.sheet_to_csv(wb.Sheets[s])).join(" "));note("Đã nạp "+n+" email từ file.")}catch(err){note("Lỗi: "+(err&&err.message||err))}});
const isRootAcc=t=>mail(t)==="dovannho@agvc.edu.vn";
const canReset=t=>t.role!=="admin"&&t.id!==S.me.id&&!isRootAcc(t);
function editCard(){const t=S.teachers.find(x=>x.id===S.edit);if(!t)return "";
 return `<div class="card"><h2>Chỉnh sửa tài khoản</h2><div class="row"><label>Tên Giảng viên<input id="en" value="${esc(t.name)}"></label><label>Địa chỉ email<input id="ee" type="email" value="${esc(mail(t))}"></label><label>Vai trò<select id="ro" ${t.id===S.me.id||isRootAcc(t)?"disabled":""}><option value="gv">Giảng viên</option><option value="mod" ${t.role==="mod"?"selected":""}>Admin</option>${t.role==="admin"?'<option value="admin" selected>Quản trị</option>':""}</select></label><label>Mật khẩu mới (bỏ trống nếu giữ nguyên)<input id="ep" type="text"></label><button class="p" data-a="savg">Lưu</button><button data-a="cang">Hủy</button></div><p class="mut">Mật khẩu hiện tại được mã hóa nên không xem được. Nhập mật khẩu mới thì giảng viên phải đổi lại ở lần đăng nhập sau.</p></div>`}
function gv(){
 return allowCard()+editCard()+`<div class="card" style="${S.teachers.some(x=>x.id===S.edit)?"display:none":""}"><h2>Tài khoản giảng viên</h2><div class="row"><label>Tên Giảng viên<input id="gn"></label><label>Mật khẩu<input id="gp" type="text"></label>
 <label>Vai trò<select id="gr"><option value="gv">Giảng viên</option><option value="mod">Admin</option></select></label><button class="p" data-a="addg">Lưu tài khoản</button></div>
 <p class="mut">Nhập tên đã có để đặt lại mật khẩu. Giảng viên sẽ phải đổi mật khẩu khi đăng nhập lần sau.</p></div>
 <div class="card tw"><button class="del" data-a="delpw" data-i="all">${S.cf==="delpwall"?"Bấm lại để đặt lại "+S.teachers.filter(canReset).length+" tài khoản":"Reset Mật khẩu (123456)"}</button><table><tr><th>STT</th><th>Tên Giảng viên</th><th>Địa chỉ email</th><th>Vai trò</th><th></th></tr>${S.teachers.map((t,i)=>`<tr><td>${i+1}</td><td>${isRootAcc(t)&&t.id!==S.me.id?esc(t.name):`<button class="s" data-a="editg" data-i="${esc(t.id)}" title="Chỉnh sửa">${esc(t.name)} ✎</button>`}</td><td>${esc(mail(t)||"Chưa có")}</td><td>${t.role==="admin"?"Quản trị":t.role==="mod"?"Admin":"Giảng viên"}</td><td>${t.id===S.me.id||isRootAcc(t)?"":`<button class="s del" data-a="delg" data-i="${esc(t.id)}">${S.cf==="delg"+t.id?"Bấm lại để xóa":"Xóa"}</button>`}</td></tr>`).join("")}</table></div>`;
}
function ask(el){const k=el.dataset.a+el.dataset.i;if(S.cf===k){S.cf="";return true}S.cf=k;render(true);return false}
async function putTeacher(name,pw,role){
 const k=name.trim().toLowerCase(),ex=S.teachers.find(t=>t.name.toLowerCase()===k||mail(t)===k),nm=ex?ex.name:name.trim();
 const data={name:nm,hash:await hash(nm,pw),role,mustChange:role!=="admin"};
 if(ex){await db.doc("teachers/"+ex.id).set({...(ex.email?{email:ex.email}:{}),...data});return ex.id}
 return (await db.collection("teachers").add(data)).id;
}
document.addEventListener("change",e=>{
 const t=e.target;
 if(t.dataset.f==="fr"){S.fr=t.value;render(true)}
 if(t.dataset.f==="mine"){S.mine=t.checked;render(true)}
 if(t.dataset.f==="xf"||t.dataset.f==="xt")S[t.dataset.f]=t.value;
 if(t.dataset.a==="buoi"){$("#bt").value=TIME[t.value]}
 if(t.id==="ab"&&S.ad){S.ad.buoi=t.value;S.ad.time=TIME[t.value];$("#at").value=TIME[t.value]}
});
document.addEventListener("input",e=>{const t=e.target;if(S.ad&&(t.id==="ad"||t.id==="at"))S.ad[t.id==="ad"?"date":"time"]=t.value});
document.addEventListener("click",async e=>{
 const el=e.target.closest("[data-a]");if(!el||el.tagName==="SELECT")return;
 const a=el.dataset.a,v=id=>($(id)||{}).value||"";S.msg="";if(!/^(del|bkre)/.test(a))S.cf="";
 try{
 if(a==="tab"){S.tab=el.dataset.k;render(true)}
 else if(a==="bknow"){if(!isQt())return;el.disabled=true;await saveBk("Thủ công","man-"+Date.now());note("Đã sao lưu dữ liệu.")}
 else if(a==="bkgd"){if(!isQt())return;el.disabled=true;await driveUp();note("Đã gửi bản sao lưu lên Google Drive.")}
 else if(a==="bkdl"){if(!isQt())return;const dl=await claude.use("downloads");if(!dl)return note("Không thể tải file ở chế độ này.");await dl.save({filename:"SaoLuu_SoGiaoCa_"+tdy()+".json",data:JSON.stringify(await snapData())})}
 else if(a==="bkre"){if(isQt()&&ask(el)){note("Đang phục hồi…");await restore(await loadBk(el.dataset.i));note("Đã phục hồi dữ liệu.")}}
 else if(a==="bkfile"){if(isQt()&&S.rfile){el.disabled=true;await restore(S.rfile);S.rfile=null;note("Đã phục hồi dữ liệu từ file.")}}
 else if(a==="pw"){S.tab="pw";render(true)}
 else if(a==="fs"){S.fs=el.dataset.v;render(true)}
 else if(a==="nview"){S.tab="lich";S.fs="Chưa ký";S.mine=!isAdmin();render(true)}
 else if(a==="adj"){const b=S.bks.find(x=>x.id===el.dataset.i);if(!b)return;
  if(locked(b))return note("Buổi quá hạn chỉ được Ký bổ sung.");
  if(b.status==="Đã ký")return note("Buổi đã ký số không thể điều chỉnh.");
  if(!isAdmin()&&b.tid!==S.me.id)return;
  S.adj=b.id;S.ad={date:b.date,buoi:b.buoi,time:b.time};render(true)}
 else if(a==="adjx"){S.adj="";S.ad=null;render(true)}
 else if(a==="xrange"){const f=S.xf||"",t2=S.xt||"";
  if(f&&t2&&f>t2)return note("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
  const L=S.bks.filter(b=>(!f||b.date>=f)&&(!t2||b.date<=t2)).sort((x,y)=>(x.date+x.buoi).localeCompare(y.date+y.buoi));
  if(!L.length)return note("Không có buổi nào trong khoảng ngày đã chọn.");
  const fn=f||t2?"DangKyPhongTrungTam_"+(f||"dau")+"_"+(t2||"cuoi")+".xlsx":"DangKyPhongTrungTam.xlsx";
  if(await xl(L,fn))note("Đã xuất "+L.length+" lượt đăng ký"+(f||t2?" ("+(f?fdv(f):"đầu")+" - "+(t2?fdv(t2):"cuối")+")":"")+" ra "+fn+".")}
 else if(a==="mail"){if(!isAdmin())return;const w=wk(),C={};w.L.forEach(b=>{const k=dstat(b);C[k]=(C[k]||0)+1});
  let body=`BÁO CÁO LỊCH PHÒNG MÁY - AGVC-PMCENTER\nTừ ${fdv(w.a)} đến ${fdv(w.z)}\n\nTổng: ${w.L.length} | Đã đăng ký: ${C["Đã đăng ký"]||0} | Đã ký: ${C["Đã ký"]||0} | Báo vắng: ${C["Báo vắng"]||0} | Chưa ký: ${C["Chưa ký"]||0}\n\nChi tiết:\n`;
  if(!w.L.length)body+="Không có buổi nào trong tuần.\n";
  let n=0;for(const b of w.L){const ln=`${++n}. ${fdv(b.date)} | ${b.buoi} ${b.time} | ${b.room} | ${b.teacher} | ${dstat(b)}${b.status==="Đã ký"&&b.signedAt?" ("+ft(b.signedAt)+")":""}\n`;
   if(encodeURIComponent(body+ln).length>1500){body+=`... còn ${w.L.length-n+1} buổi, xem file Excel đính kèm.\n`;break}body+=ln}
  const url="mailto:dovannho@agvc.edu.vn?subject="+encodeURIComponent(`Báo cáo lịch phòng máy ${fdv(w.a)} - ${fdv(w.z)}`)+"&body="+encodeURIComponent(body);
  const A=document.createElement("a");A.href=url;document.body.appendChild(A);A.click();A.remove();
  note('Đã mở thư nháp gửi dovannho@agvc.edu.vn. Nếu ứng dụng thư không mở, bấm "Tải Excel báo cáo tuần" rồi gửi thủ công.')}
 else if(a==="xlweek"){if(!isAdmin())return;const w=wk();if(await xl(w.L,"BaoCaoTuan_"+w.z+".xlsx"))note("Đã xuất báo cáo tuần "+fdv(w.a)+" - "+fdv(w.z)+" ("+w.L.length+" buổi).")}
 else if(a==="adjsave"){const b=S.bks.find(x=>x.id===S.adj);if(!b||!S.ad)return;
  if(locked(b))return note("Buổi quá hạn chỉ được Ký bổ sung.");
  if(b.status==="Đã ký")return note("Buổi đã ký số không thể điều chỉnh.");
  if(!isAdmin()&&b.tid!==S.me.id)return;
  const {date,buoi}=S.ad,tm=(S.ad.time||"").trim();
  if(!date||!tm)return note("Vui lòng nhập đủ ngày và thời gian.");
  if(!isAdmin()&&date<tdy())return note("Chỉ điều chỉnh sang ngày từ hôm nay trở về sau.");
  const nid=bid(b.room,date,buoi);
  if(nid!==b.id){const ex=S.bks.find(x=>x.id===nid);if(ex&&ex.status!=="Báo vắng")return note(`Phòng ${b.room} đã có ${ex.teacher} đăng ký ${buoi.toLowerCase()} ngày ${fd(date)}.`)}
  const nb={room:b.room,date,buoi,time:tm,teacher:b.teacher,tid:b.tid,status:"Đã đăng ký",signedAt:null,dkAt:b.dkAt||null,adjAt:new Date().toISOString()};
  if(nid===b.id)await db.doc("bookings/"+b.id).update(nb);
  else{await db.doc("bookings/"+nid).set(nb);await db.doc("bookings/"+b.id).delete()}
  S.adj="";S.ad=null;note("Đã điều chỉnh đăng ký.")}
 else if(a==="editg"){if(isRoot()){S.edit=el.dataset.i;render(true)}}
 else if(a==="cang"){S.edit="";render(true)}
 else if(a==="savg"){if(!isRoot())return;
  const t=S.teachers.find(x=>x.id===S.edit);if(!t)return;
  if(isRootAcc(t)&&t.id!==S.me.id)return note("Chỉ chủ tài khoản này mới được chỉnh sửa.");
  const role=isRootAcc(t)||t.id===S.me.id?t.role:v("#ro")||t.role;
  const n=v("#en").trim(),p=v("#ep"),m=v("#ee").trim().toLowerCase(),om=mail(t);
  if(!n)return note("Tên người dùng không được để trống.");
  if(n===t.name&&!p&&m===om&&role===t.role)return note("Chưa có thay đổi nào.");
  if(isRootAcc(t)&&m!==om)return note("Không đổi được email của tài khoản quản trị chính.");
  if(S.teachers.some(x=>x.id!==t.id&&x.name.toLowerCase()===n.toLowerCase()))return note("Tên người dùng đã tồn tại.");
  if(m!==om&&!/^[a-z0-9._%+-]+@agvc\.edu\.vn$/.test(m))return note("Email phải có đuôi @agvc.edu.vn.");
  if(m&&S.teachers.some(x=>x.id!==t.id&&(mail(x)===m||x.name.toLowerCase()===m)))return note("Email đã có tài khoản khác sử dụng.");
  if(p&&p.length<4)return note("Mật khẩu mới cần từ 4 ký tự.");
  const d={name:n,email:m,role};if(p){d.hash=await hash(n,p);d.salt="";d.mustChange=true}else d.salt=t.salt||t.name;
  await db.doc("teachers/"+t.id).update(d);if(t.id===S.me.id)S.me={...S.me,...d};
  if(n!==t.name)for(const b of S.bks.filter(b=>b.tid===t.id))await db.doc("bookings/"+b.id).update({teacher:n});
  S.edit="";note("Đã cập nhật tài khoản "+n+".")}
 else if(a==="savepw"){const o=v("#p0"),p=v("#p1");
  if(S.me.hash!==await hash(S.me.salt||S.me.name,o))return note("Mật khẩu hiện tại không đúng.");
  if(p.length<6)return note("Mật khẩu mới cần từ 6 ký tự.");
  if(p!==v("#p2"))return note("Mật khẩu nhập lại không khớp.");
  if(p===o)return note("Mật khẩu mới phải khác mật khẩu cũ.");
  const nh=await hash(S.me.salt||S.me.name,p);await db.doc("teachers/"+S.me.id).update({hash:nh,mustChange:false});if(S.rm&&S.rm.n===(mail(S.me)||S.me.name)){S.rm.h=nh;try{localStorage.setItem("rm",JSON.stringify(S.rm))}catch(e){}}S.tab="lich";note("Đã đổi mật khẩu.")}
 else if(a==="popx"){S.popFor=S.me.id;render(true)}
 else if(a==="popgo"){S.popFor=S.me.id;S.tab="lich";S.fs="Chưa ký";S.mine=true;S.fr="";render(true)}
 else if(a==="out"){S.popFor="";S.me=null;save();render(true)}
 else if(a==="setup"){const n=v("#ln").trim(),p=v("#lp");if(!n||p.length<4)return note("Nhập tên và mật khẩu từ 4 ký tự.");
  const id=await putTeacher(n,p,"admin");S.me={id};save()}
 else if(a==="login"){const n=v("#ln"),p=v("#lp");S.ln=n;const t=S.teachers.find(t=>(mail(t)||t.name.toLowerCase())===n.trim().toLowerCase());
  const h=p?(t?await hash(t.salt||t.name,p):""):(S.rm&&S.rm.n.toLowerCase()===n.trim().toLowerCase()?S.rm.h:"");
  if(!t||!h||t.hash!==h){if(S.rm&&!p){try{localStorage.removeItem("rm")}catch(e){}S.rm=null}return note("Sai tên hoặc mật khẩu.")}
  const keep=($("#lr")||{}).checked;
  try{if(keep)localStorage.setItem("rm",JSON.stringify({n:mail(t)||t.name,h:t.hash}));else localStorage.removeItem("rm")}catch(e){}
  S.rm=keep?{n:mail(t)||t.name,h:t.hash}:null;S.ln="";S.me=t;save();render(true)}
 else if(a==="st"){const b=S.bks.find(x=>x.id===el.dataset.i);if(!b)return;
  if(el.dataset.v!=="Đã ký"&&locked(b))return note("Buổi quá hạn chỉ được Ký bổ sung.");
  if(!isAdmin()&&b.tid!==S.me.id)return note("Bạn chỉ đổi được buổi của mình.");
  if(!isAdmin()&&b.status==="Đã ký")return note("Buổi đã ký không thể đổi trạng thái.");
  if(el.dataset.v==="Đã ký"&&b.status==="Đã ký")return;
  if(el.dataset.v==="Đã ký"&&!isAdmin()&&!canSign(b))return note("Chỉ ký số được từ giờ giảng dạy đã đăng ký ("+b.time+") ngày "+fd(b.date)+".");
  await db.doc("bookings/"+el.dataset.i).update(el.dataset.v==="Đã ký"?{status:"Đã ký",signedAt:new Date().toISOString()}:{status:el.dataset.v,signedAt:null})}
 else if(a==="delb"){const b=S.bks.find(x=>x.id===el.dataset.i);if(b&&locked(b))return note("Buổi quá hạn chỉ được Ký bổ sung.");if(b&&b.status==="Đã ký"&&!isAdmin())return note("Buổi đã ký không thể xóa.");if(ask(el))await db.doc("bookings/"+el.dataset.i).delete()}
 else if(a==="addb"){
  const room=v("#br"),date=v("#bd"),buoi=v("#bb"),time=v("#bt").trim();
  const t=isAdmin()?S.teachers.find(t=>t.id===v("#bg")):S.me;
  if(!room||!date||!time||!t)return note("Vui lòng nhập đủ phòng, ngày, buổi và thời gian.");
  const n0=new Date(),today0=n0.getFullYear()+"-"+String(n0.getMonth()+1).padStart(2,"0")+"-"+String(n0.getDate()).padStart(2,"0");
  if(!isAdmin()&&date<today0)return note("Chỉ đăng ký được từ ngày hiện tại trở về sau, không đăng ký lùi ngày.");
  const id=bid(room,date,buoi),ex=S.bks.find(b=>b.id===id);
  if(ex&&ex.status!=="Báo vắng")return note(`Phòng ${room} đã có ${ex.teacher} đăng ký ${buoi.toLowerCase()} ngày ${fd(date)}.`);
  await db.doc("bookings/"+id).set({room,date,buoi,time,teacher:t.name,tid:t.id,status:"Đã đăng ký",dkAt:new Date().toISOString()});
  S.tab="lich";note("Đăng ký thành công.")}
 else if(a==="addr"){const n=v("#rn").trim();if(!n)return;if(S.rooms.some(r=>r.name===n))return note("Phòng đã tồn tại.");await db.collection("rooms").add({name:n});}
 else if(a==="delr"){if(ask(el))await db.doc("rooms/"+el.dataset.i).delete()}
 else if(a==="reg"){S.reg=true;render(true)}
 else if(a==="regx"){S.reg=false;S.rg=null;render(true)}
 else if(a==="doreg"){const g=S.rg||{},n=(g.n||"").trim(),m=(g.e||"").trim().toLowerCase(),p=g.p||"";
  if(!n)return note("Vui lòng nhập họ và tên.");
  if(!/^[a-z0-9._%+-]+@agvc\.edu\.vn$/.test(m))return note("Chỉ chấp nhận email có đuôi @agvc.edu.vn.");
  if(p.length<6)return note("Mật khẩu cần từ 6 ký tự.");
  if(p!==g.q)return note("Mật khẩu nhập lại không khớp.");
  const id=slug(m);
  if(S.teachers.some(t=>t.id===id||mail(t)===m||t.name.toLowerCase()===m))return note("Email này đã có tài khoản.");
  if(S.teachers.some(t=>t.name.toLowerCase()===n.toLowerCase()))return note("Họ tên này đã có tài khoản. Liên hệ quản trị hoặc thêm ký hiệu phân biệt.");
  if(!S.allow.some(x=>x.email===m))return note("Email này không có trong danh sách được đăng ký. Vui lòng liên hệ quản trị.");
  const d={name:n,email:m,hash:await hash(n,p),role:"gv",mustChange:false};
  await db.doc("teachers/"+id).set(d);S.me={id,...d};S.reg=false;S.rg=null;S.tab="lich";save();note("Đăng ký tài khoản thành công.")}
 else if(a==="adda"){if(!isAdmin())return;if(!await addAllow(v("#am")))return note("Nhập email có đuôi @agvc.edu.vn.");note("Đã thêm email.")}
 else if(a==="dela"){if(isAdmin()&&ask(el))await db.doc("allow/"+el.dataset.i).delete()}
 else if(a==="delpw"){if(isAdmin()&&ask(el)){const L=S.teachers.filter(canReset);note("Đang đặt lại mật khẩu…");
  for(const t of L)await db.doc("teachers/"+t.id).update({hash:await hash(t.name,"123456"),salt:"",mustChange:true});note("Đã đặt lại mật khẩu 123456 cho "+L.length+" tài khoản.")}}
 else if(a==="addg"){if(S.teachers.some(t=>t.role==="admin"&&t.name.toLowerCase()===v("#gn").trim().toLowerCase()))return note("Không thể sửa tài khoản quản trị tại đây.");const n=v("#gn").trim(),p=v("#gp");if(!n||p.length<4)return note("Nhập tên và mật khẩu từ 4 ký tự.");await putTeacher(n,p,v("#gr"));note("Đã lưu tài khoản "+n+".")}
 else if(a==="delg"){if(ask(el))await db.doc("teachers/"+el.dataset.i).delete()}
 else if(a==="xuat"){
  const dl=await claude.use("downloads");if(!dl||!window.XLSX)return note("Không thể tạo tập tin Excel ở chế độ này.");
  const W=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"];
  const L=[...S.bks].sort((a,b)=>(a.date+a.buoi).localeCompare(b.date+b.buoi));
  const rows=[["STT","Ngày dạy","Thứ","Buổi","Thời gian","Phòng","Giảng viên","Trạng thái","Đăng ký lúc","Thời gian ký"],...L.map((b,i)=>{const d=new Date(b.date+"T00:00");return [i+1,d.toLocaleDateString("vi-VN"),W[d.getDay()],b.buoi,b.time,b.room,b.teacher,dstat(b),b.dkAt?ft(b.dkAt):"",b.signedAt&&b.status==="Đã ký"?ft(b.signedAt):""]})];
  const ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=[6,12,10,8,14,10,28,12,18,18].map(w=>({wch:w}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Trang tính1");
  await dl.save({filename:"DangKyPhongTrungTam.xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})});
  note("Đã xuất "+L.length+" lượt đăng ký ra DangKyPhongTrungTam.xlsx.")}
 }catch(err){note("Lỗi: "+(err&&err.message||err))}
});
const p2=n=>String(n).padStart(2,"0");
const isQt=()=>isAdmin()&&isRoot();
const BK=["rooms","teachers","bookings","allow"],FQ={day:"Hằng ngày lúc 18:00",week:"Hàng tuần",month:"Hàng tháng"};
const bkCfg=()=>S.cfg.find(x=>x.id==="bk")||{};
async function snapData(){const data={};for(const c of BK)data[c]=(await db.collection(c).get()).docs.map(d=>({id:d.id,...d.data()}));const bk=(await db.collection("cfg").get()).docs.find(d=>d.id==="bk");return {app:"AGVC-PMCENTER",at:new Date().toISOString(),data,auto:bk?bk.data().freq:""}}
async function saveBk(kind,id){const o=await snapData(),s=JSON.stringify(o),n=Math.ceil(s.length/20000);
 for(let i=0;i<n;i++)await db.doc("bkparts/"+id+"_"+i).set({s:s.slice(i*20000,(i+1)*20000)});
 await db.doc("bkmeta/"+id).set({at:o.at,n,kind});
 const old=(await db.collection("bkmeta").get()).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.at.localeCompare(a.at)).slice(8);
 for(const b of old){for(let i=0;i<b.n;i++)await db.doc("bkparts/"+b.id+"_"+i).delete();await db.doc("bkmeta/"+b.id).delete()}}
async function loadBk(id){const m=S.bkmeta.find(x=>x.id===id);let s="";for(let i=0;i<m.n;i++){const d=await db.doc("bkparts/"+id+"_"+i).get();if(!d.exists)throw new Error("Bản sao lưu bị thiếu dữ liệu.");s+=d.data().s}return JSON.parse(s)}
async function restore(o){if(!o||o.app!=="AGVC-PMCENTER"||!BK.every(c=>o.data&&(c==="allow"&&!o.data[c]||Array.isArray(o.data[c])&&o.data[c].every(x=>x&&x.id))))throw new Error("Tập tin sao lưu không hợp lệ.");
 await saveBk("Trước phục hồi","pre-"+Date.now());
 if(o.auto!==undefined&&(o.auto===""||Object.keys(FQ).includes(o.auto)))await db.doc("cfg/bk").set({freq:o.auto,last:new Date().toISOString()});
 for(const c of BK){if(!o.data[c])continue;const keep=new Set(o.data[c].map(x=>x.id)),cur=(await db.collection(c).get()).docs;
  for(const {id,...d} of o.data[c])await db.doc(c+"/"+id).set(d);
  for(const d of cur)if(!keep.has(d.id)&&!(c==="teachers"&&d.id===S.me.id))await db.doc(c+"/"+d.id).delete()}}
async function autoBk(){const c=bkCfg();if(S.abk||!S.me||!S.me.name||!c.freq)return;let due=new Date(c.last||0);if(c.freq==="day"){due=new Date();due.setHours(18,0,0,0);if(Date.now()<due)due.setDate(due.getDate()-1);if(c.last&&new Date(c.last)>=due)return}
 else{if(c.freq==="week")due.setDate(due.getDate()+7);else due.setMonth(due.getMonth()+1);if(c.last&&Date.now()<due)return}S.abk=true;try{await saveBk("Tự động","auto-"+tdy());await db.doc("cfg/bk").set({freq:c.freq,last:new Date().toISOString()})}catch(e){console.error(e)}}
async function driveUp(){const mcp=await claude.use("mcp");if(!mcp)throw new Error("Không dùng được Google Drive ở chế độ này.");
 const d=new Date();await mcp.callTool("Google Drive","create_file",{parentId:"10VMk6R6hvLc-4P1ZIsg0FOJBa5j0lpXP",title:"SaoLuu_PMCenter_"+tdy()+"_"+p2(d.getHours())+p2(d.getMinutes())+".json",textContent:JSON.stringify(await snapData()),contentMimeType:"application/json",disableConversionToGoogleType:true});
 await db.doc("cfg/drive").set({last:new Date().toISOString()})}
const drLast=()=>(S.cfg.find(x=>x.id==="drive")||{}).last;
function isDue(freq,last){if(!last)return true;let d=new Date(last);if(freq==="day"){const m=new Date();m.setHours(18,0,0,0);if(Date.now()<m)m.setDate(m.getDate()-1);return d<m}
 if(freq==="week")d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);return Date.now()>=d}
async function autoDrive(){const f=bkCfg().freq;if(S.dbusy||!isQt()||!f||!isDue(f,drLast()))return;S.dbusy=true;
 try{await driveUp();S.dbusy=false;note("Đã tự động gửi bản sao lưu lên Google Drive.")}catch(e){note("Chưa gửi được lên Google Drive: "+(e&&e.message||e))}}
setInterval(autoBk,15000);setInterval(autoDrive,20000);
function qt(){const c=bkCfg(),L=[...S.bkmeta].sort((a,b)=>b.at.localeCompare(a.at));
 return `<div class="card"><h2>Sao lưu và phục hồi</h2><div class="row"><button class="p" data-a="bknow">Sao lưu ngay</button><button data-a="bkgd">Gửi lên Google Drive</button><button data-a="bkdl">Tải file sao lưu về máy</button><label>Phục hồi từ file<input type="file" id="rf" accept=".json"></label>${S.rfile?'<button class="del" data-a="bkfile">Phục hồi file đã chọn</button>':""}<label>Sao lưu tự động<select data-bk="1"><option value="">Tắt</option>${Object.entries(FQ).map(([k,v])=>`<option value="${k}" ${c.freq===k?"selected":""}>${v}</option>`).join("")}</select></label></div>
 <p class="mut">Sao lưu tự động chạy khi có người đăng nhập và đã đến hạn. Lưu tối đa 8 bản trong website. File tải về chứa dữ liệu tài khoản, cần cất giữ cẩn thận. Google Drive (thư mục agvc-pmcenter): chỉ gửi khi quản trị viên đang mở trang. Lần gửi gần nhất: ${drLast()?ft(drLast()):"chưa có"}.</p></div>
 <div class="card tw"><table><tr><th>Thời gian</th><th>Loại</th><th></th></tr>${L.map(b=>`<tr><td>${ft(b.at)}</td><td>${esc(b.kind)}</td><td><button class="s" data-a="bkre" data-i="${esc(b.id)}">${S.cf==="bkre"+b.id?"Bấm lại để phục hồi":"Phục hồi"}</button></td></tr>`).join("")||'<tr><td colspan="3" class="mut">Chưa có bản sao lưu.</td></tr>'}</table></div>`}
document.addEventListener("change",async e=>{const t=e.target;if(!isQt())return;
 try{if(t.dataset.bk){const freq=t.value;t.blur();await db.doc("cfg/bk").set({freq,last:bkCfg().last||""});note("Đã lưu tùy chọn sao lưu tự động.")}
  else if(t.id==="rf"&&t.files[0]){S.rfile=JSON.parse(await t.files[0].text());t.blur();S.msg="";S.cf="";S.msg="Đã đọc file. Bấm “Phục hồi file đã chọn” để ghi đè dữ liệu hiện tại.";render(true)}}
 catch(err){note("Lỗi: "+(err&&err.message||err))}});
document.addEventListener("input",e=>{const k=e.target.dataset.r;if(k){S.rg=S.rg||{};S.rg[k]=e.target.value}});
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"||e.isComposing)return;
 const t=e.target;if(t&&/^e[np]$/.test(t.id)){e.preventDefault();const s=document.querySelector('[data-a="savg"]');if(s)s.click();return}
 if(t&&/^p[012]$/.test(t.id)){e.preventDefault();const s=document.querySelector('[data-a="savepw"]');if(s)s.click();return}
 if(!t||(t.id!=="ln"&&t.id!=="lp"))return;
 e.preventDefault();
 if(t.id==="ln"&&!$("#lp").value){$("#lp").focus();return}
 const b=document.querySelector(".login button[data-a]");if(b)b.click();
});
init();setInterval(()=>render(),60000);
