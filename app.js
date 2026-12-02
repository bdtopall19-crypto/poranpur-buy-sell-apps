const $=id=>document.getElementById(id), money=n=>'৳'+(Number(n)||0).toLocaleString('en-BD',{maximumFractionDigits:2}), today=()=>new Date().toISOString().slice(0,10);
let db={products:[],customers:[],tx:[],payments:[]};
const KEY='paranpur_business_v1';
function load(){try{db={...db,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{} render()}
function save(){localStorage.setItem(KEY,JSON.stringify(db));render()}
function showPage(id){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===id));}
window.showPage=showPage;
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>showPage(b.dataset.page));
function product(id){return db.products.find(x=>x.id===id)}
function customer(id){return db.customers.find(x=>x.id===id)}
function dueFor(id){return db.tx.filter(t=>t.type==='sell'&&t.customerId===id).reduce((s,t)=>s+t.total-t.paid,0)-db.payments.filter(p=>p.customerId===id).reduce((s,p)=>s+p.amount,0)}
function render(){
$('countProducts').textContent=db.products.length;
$('todaySales').textContent=money(db.tx.filter(t=>t.type==='sell'&&t.date===today()).reduce((s,t)=>s+t.total,0));
$('totalDue').textContent=money(db.customers.reduce((s,c)=>s+Math.max(0,dueFor(c.id)),0));
const rev=db.tx.filter(t=>t.type==='sell').reduce((s,t)=>s+t.total,0), cost=db.tx.filter(t=>t.type==='sell').reduce((s,t)=>s+t.cost,0);$('profit').textContent=money(rev-cost);
$('productList').innerHTML=db.products.map(p=>`<div class="item"><div><b>${esc(p.name)}</b><small>স্টক: ${p.stock} · ক্রয় ${money(p.cost)} · বিক্রয় ${money(p.price)}</small></div><button onclick="deleteProduct('${p.id}')">মুছুন</button></div>`).join('')||'কোনো পণ্য নেই';
const opts=db.products.map(p=>`<option value="${p.id}">${esc(p.name)} (স্টক ${p.stock})</option>`).join('');$('buyProduct').innerHTML=opts;$('sellProduct').innerHTML=opts;
const cops=db.customers.map(c=>`<option value="${c.id}">${esc(c.name)}${c.phone?' · '+esc(c.phone):''}</option>`).join('');
$('sellCustomer').innerHTML='<option value="">কাস্টমার (ঐচ্ছিক)</option>'+cops;$('payCustomer').innerHTML=cops;
$('customerList').innerHTML=db.customers.map(c=>`<div class="item"><div><b>${esc(c.name)}</b><small>${esc(c.phone||'')} · ${esc(c.address||'')}</small><strong>বাকি: ${money(Math.max(0,dueFor(c.id)))}</strong></div><button onclick="deleteCustomer('${c.id}')">মুছুন</button></div>`).join('')||'কোনো কাস্টমার নেই';
$('dueList').innerHTML=db.customers.map(c=>({c,d:Math.max(0,dueFor(c.id))})).filter(x=>x.d>.001).map(x=>`<div class="item"><div><b>${esc(x.c.name)}</b><small>${esc(x.c.phone||'')}</small></div><strong>${money(x.d)}</strong></div>`).join('')||'কোনো বাকি নেই';
$('salesList').innerHTML=db.tx.filter(t=>t.type==='sell').slice().reverse().slice(0,20).map(t=>`<div class="item"><div><b>${esc(product(t.productId)?.name||'মুছে ফেলা পণ্য')}</b><small>${t.date} · পরিমাণ ${t.qty} · ${esc(customer(t.customerId)?.name||'নগদ')}</small></div><strong>${money(t.total)}</strong></div>`).join('');
$('recent').innerHTML=db.tx.slice().reverse().slice(0,5).map(t=>`<p>${t.type==='buy'?'ক্রয়':'বিক্রয়'} · ${esc(product(t.productId)?.name||'পণ্য')} · ${money(t.total)}</p>`).join('')||'এখনো কোনো লেনদেন নেই';
$('reportSummary').innerHTML=`<p>মোট পণ্য: <b>${db.products.length}</b></p><p>মোট কাস্টমার: <b>${db.customers.length}</b></p><p>মোট ক্রয়: <b>${money(db.tx.filter(t=>t.type==='buy').reduce((s,t)=>s+t.total,0))}</b></p><p>মোট বিক্রয়: <b>${money(rev)}</b></p><p>মোট বাকি: <b>${money(db.customers.reduce((s,c)=>s+Math.max(0,dueFor(c.id)),0))}</b></p>`;
}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function id(){return crypto.randomUUID()}
$('productForm').onsubmit=e=>{e.preventDefault();db.products.push({id:id(),name:$('pname').value.trim(),cost:+$('pcost').value,price:+$('pprice').value,stock:+$('pstock').value});e.target.reset();save()};
$('customerForm').onsubmit=e=>{e.preventDefault();db.customers.push({id:id(),name:$('cname').value.trim(),phone:$('cphone').value.trim(),address:$('caddress').value.trim()});e.target.reset();save()};
$('buyForm').onsubmit=e=>{e.preventDefault();let p=product($('buyProduct').value),q=+$('buyQty').value,r=+$('buyRate').value;if(!p)return alert('আগে পণ্য যোগ করুন');p.stock+=q;p.cost=r;db.tx.push({id:id(),type:'buy',productId:p.id,qty:q,rate:r,total:q*r,cost:q*r,date:today(),note:$('buyNote').value});e.target.reset();save()};
$('sellForm').onsubmit=e=>{e.preventDefault();let p=product($('sellProduct').value),q=+$('sellQty').value,r=+$('sellRate').value,paid=+$('sellPaid').value;if(!p)return alert('আগে পণ্য যোগ করুন');if(q>p.stock)return alert('পর্যাপ্ত স্টক নেই');let total=q*r;if(paid>total)return alert('জমার টাকা বিক্রয় মূল্যের বেশি হতে পারে না');p.stock-=q;db.tx.push({id:id(),type:'sell',productId:p.id,customerId:$('sellCustomer').value||null,qty:q,rate:r,total,cost:q*p.cost,paid,date:today(),note:$('sellNote').value});e.target.reset();$('sellPaid').value=0;save()};
$('paymentForm').onsubmit=e=>{e.preventDefault();let cid=$('payCustomer').value,amt=+$('payAmount').value;if(!cid)return alert('কাস্টমার নির্বাচন করুন');if(amt>dueFor(cid))return alert('জমার টাকা বকির বেশি');db.payments.push({id:id(),customerId:cid,amount:amt,date:today(),note:$('payNote').value});e.target.reset();save()};
window.deleteProduct=id=>{if(confirm('পণ্যটি মুছবেন?')){db.products=db.products.filter(p=>p.id!==id);save()}};
window.deleteCustomer=id=>{if(confirm('কাস্টমারটি মুছবেন?')){db.customers=db.customers.filter(c=>c.id!==id);save()}};
window.exportData=()=>{let a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.href=u;a.download='paranpur-backup-'+today()+'.json';a.click();URL.revokeObjectURL(u)};
window.importData=async e=>{let f=e.target.files[0];if(!f)return;try{let d=JSON.parse(await f.text());if(!d.products||!d.customers||!d.tx)throw Error();db=d;save();alert('ব্যাকআপ ফিরিয়ে আনা হয়েছে')}catch{alert('ভুল ব্যাকআপ ফাইল')}};
let fbApp,fbDb;
window.saveFirebase=()=>{try{let c=JSON.parse($('firebaseConfig').value);localStorage.setItem('paranpur_firebase_config',JSON.stringify(c));$('firebaseMsg').textContent='কনফিগ সংরক্ষিত। পেজ রিফ্রেশ করে সিঙ্ক করুন।'}catch{$('firebaseMsg').textContent='সঠিক Firebase config JSON দিন।'}};
window.syncNow=async()=>{$('firebaseMsg').textContent='অনলাইন সিঙ্কের জন্য Firebase সেটআপ ও লগইন কোড সংযুক্ত করতে হবে। আপাতত ডাটা অফলাইনে সুরক্ষিত আছে।'};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
load();
