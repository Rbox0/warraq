/* ================= البيانات ================= */
const BOOKS = [
 {id:1, t:'موسم الهجرة إلى الشمال', a:'الطيب صالح', c:'روايات', p:5400, op:6800, r:4.8, pop:342, av:'ok', col:'#8c2f24', pat:'p-stripes'},
 {id:2, t:'ثلاثية غرناطة', a:'رضوى عاشور', c:'روايات', p:8900, r:4.9, pop:318, av:'low', col:'#22334f', pat:'p-rays'},
 {id:3, t:'رجال في الشمس', a:'غسان كنفاني', c:'روايات', p:3800, r:4.7, pop:246, av:'ok', col:'#a4502e', pat:'p-dots'},
 {id:4, t:'مقدمة ابن خلدون', a:'عبد الرحمن بن خلدون', c:'فكر وفلسفة', p:9600, r:4.9, pop:289, av:'ok', col:'#b77f22', pat:'p-grid'},
 {id:5, t:'العاقل: تاريخ مختصر للنوع البشري', a:'يوفال نوح هراري', c:'فكر وفلسفة', p:7400, r:4.6, pop:264, av:'ok', col:'#1d5c55', pat:'p-dots'},
 {id:6, t:'موجز تاريخ الزمن', a:'ستيفن هوكينغ', c:'علوم', p:6200, r:4.5, pop:171, av:'ok', col:'#22334f', pat:'p-dots'},
 {id:7, t:'لا تعتذر عمّا فعلت', a:'محمود درويش', c:'شعر', p:4500, r:4.9, pop:298, av:'low', col:'#5a2e46', pat:'p-rays'},
 {id:8, t:'ديوان المتنبي', a:'أبو الطيب المتنبي', c:'شعر', p:5800, r:4.8, pop:187, av:'ok', col:'#1f4d3a', pat:'p-grid'},
 {id:9, t:'هكذا تكلم زرادشت', a:'فريدريك نيتشه', c:'فكر وفلسفة', p:6800, r:4.4, pop:142, av:'ok', col:'#5b6236', pat:'p-stripes'},
 {id:10, t:'تهافت الفلاسفة', a:'أبو حامد الغزالي', c:'فكر وفلسفة', p:5200, r:4.6, pop:98, av:'pre', col:'#1d5c55', pat:'p-grid'},
 {id:11, t:'مئة عام من العزلة', a:'غابرييل غارسيا ماركيز', c:'روايات', p:6600, r:4.7, pop:232, av:'ok', col:'#5a2e46', pat:'p-dots'},
 {id:12, t:'ساق البامبو', a:'سعود السنعوسي', c:'روايات', p:4900, r:4.6, pop:205, av:'ok', col:'#b77f22', pat:'p-rays'},
 {id:13, t:'عائد إلى حيفا', a:'غسان كنفاني', c:'روايات', p:3500, r:4.8, pop:176, av:'ok', col:'#8c2f24', pat:'p-grid'},
 {id:14, t:'رحلة ابن بطوطة', a:'ابن بطوطة', c:'تاريخ', p:7800, r:4.8, pop:121, av:'ok', col:'#1f4d3a', pat:'p-rays'},
 {id:15, t:'الأيام', a:'طه حسين', c:'تاريخ', p:4200, r:4.7, pop:158, av:'ok', col:'#a4502e', pat:'p-stripes'},
 {id:16, t:'الخيميائي', a:'باولو كويلو', c:'روايات', p:3900, r:4.3, pop:268, av:'out', col:'#22334f', pat:'p-stripes'},
];
const CATS = ['الكل','روايات','شعر','فكر وفلسفة','تاريخ','علوم'];
const AV = {ok:['متاح',''], low:['أخيرة على الرف','low'], pre:['حجز مسبق','pre'], out:['نفد مؤقتاً','out']};
const state = {cat:'الكل', q:'', sort:'popular'};

let cart = [];
try { 
  cart = JSON.parse(localStorage.getItem('warraq-cart') || '[]');
  cart = cart.filter(item => BOOKS.find(b => b.id === item.id));
} catch(e) { cart = []; }

const $ = s => document.querySelector(s);
const find = id => BOOKS.find(b => b.id === id);
const fmt = n => n.toLocaleString('en-US') + ' ر.ي';

/* ================= التوست ================= */
function toast(msg){
  const t = document.createElement('div');
  t.className = 'toast'; 
  t.setAttribute('role', 'alert');
  t.textContent = msg;
  $('#toastWrap').appendChild(t);
  setTimeout(()=>{ t.classList.add('hide'); setTimeout(()=>t.remove(),400); }, 2800);
}

/* ================= الرف ================= */
(function buildShelf(){
  const ids = [1,7,4,11,2,8,5,12,14,3];
  const hs  = [210,178,228,168,196,158,218,184,204,172];
  const shelf = $('#shelf');
  ids.forEach((id,i)=>{
    const b = find(id);
    if(!b) return;
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'spine';
    s.style.cssText = `--h:${hs[i]}px;--c:${b.col};--w:${38+(i%3)*6}px`;
    s.title = `${b.t} — ${b.a} · اضغط للحجز`;
    s.innerHTML = `<span>${b.t}</span>`;
    s.onclick = ()=> addToCart(id);
    shelf.appendChild(s);
  });
  const lean = find(9);
  if(lean) {
    const l = document.createElement('button');
    l.type = 'button';
    l.className = 'spine lean';
    l.style.cssText = `--h:190px;--c:${lean.col};--w:42px`;
    l.title = `${lean.t} — ${lean.a} · اضغط للحجز`;
    l.innerHTML = `<span>${lean.t}</span>`;
    l.onclick = ()=> addToCart(9);
    shelf.appendChild(l);
  }
})();

/* ================= الشرائح ================= */
$('#chips').innerHTML = CATS.map(c=>`<button class="chip${c===state.cat?' on':''}" data-cat="${c}" type="button">${c}</button>`).join('');
$('#chips').addEventListener('click', e=>{
  const b = e.target.closest('.chip'); if(!b) return;
  document.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));
  b.classList.add('on'); state.cat = b.dataset.cat; apply();
});

/* ================= الكتالوج ================= */
function coverHTML(b){
  return `<div class="cover ${b.pat}" style="background-color:${b.col}">
    <span class="press">الورّاق · طبعة ٢٠٢٦</span>
    <span class="avail ${AV[b.av][1]}">${AV[b.av][0]}</span>
    <h3>${b.t}</h3><span class="auth">— ${b.a} —</span>
  </div>`;
}
function cardHTML(b,i){
  const btn = b.av==='out'
    ? `<button class="btn btn-ghost btn-sm btn-block notify" data-id="${b.id}" type="button">🔔 أعلمني عند التوفر</button>`
    : `<button class="btn btn-green btn-sm btn-block add" data-id="${b.id}" type="button">احجزه الآن</button>`;
  return `<article class="bcard rv" style="transition-delay:${(i%4)*70}ms">
    ${coverHTML(b)}
    <div class="binfo">
      <div class="bmeta"><span class="cat-tag">${b.c}</span><span class="rate">★ ${b.r}</span></div>
      <h3>${b.t}</h3>
      <p class="bauth">${b.a}</p>
      <div class="brow">
        <span class="price">${fmt(b.p)}${b.op?`<s>${fmt(b.op)}</s>`:''}</span>
        <span style="font-size:11px;color:var(--muted)">حُجز ${b.pop} مرة</span>
      </div>
      ${btn}
    </div>
  </article>`;
}
function apply(){
  let list = BOOKS.filter(b =>
    (state.cat==='الكل' || b.c===state.cat) &&
    (b.t.includes(state.q) || b.a.includes(state.q)));
  const s = state.sort;
  list.sort((a,b)=> s==='popular'? b.pop-a.pop : s==='rate'? b.r-a.r : s==='priceAsc'? a.p-b.p : b.p-a.p);
  $('#bookGrid').innerHTML = list.length
    ? list.map(cardHTML).join('')
    : `<div class="no-res"><span class="disp">لا نتيجة على الرف…</span>جرّب كلمة أخرى، أو تصفّح فئة مختلفة.</div>`;
  $('#resultCount').textContent = `${list.length} عنواناً`;
  document.querySelectorAll('#bookGrid .rv').forEach(el=>revealObs.observe(el));
}
$('#bookGrid').addEventListener('click', e=>{
  const add = e.target.closest('.add');
  const nf  = e.target.closest('.notify');
  if(add) addToCart(+add.dataset.id);
  if(nf) toast('سنبعث لك إشعاراً فور عودته إلى الرف 🔔');
});
$('#catalogSearch').addEventListener('input', e=>{ state.q = e.target.value.trim(); apply(); });
$('#sortSel').addEventListener('change', e=>{ state.sort = e.target.value; apply(); });
$('#heroSearchForm').addEventListener('submit', e=>{
  e.preventDefault();
  state.q = $('#heroSearch').value.trim();
  $('#catalogSearch').value = state.q; apply();
  document.getElementById('catalog').scrollIntoView({behavior:'smooth'});
});

/* ================= الأكثر حجزاً ================= */
(function buildTop(){
  const top5 = [...BOOKS].sort((a,b)=>b.pop-a.pop).slice(0,5);
  $('#topList').innerHTML = top5.map((b,i)=>`
    <div class="top-row rv">
      <div class="top-num">${String(i+1).padStart(2,'0')}</div>
      <div class="top-cov" style="background:${b.col}">${b.t[0]}</div>
      <div class="top-info"><h3>${b.t}</h3><p>${b.a} · ${b.c} · ★ ${b.r}</p></div>
      <div class="top-count">حُجز ${b.pop} مرة هذا الأسبوع</div>
      <button class="btn btn-gold btn-sm add" data-id="${b.id}" type="button">احجزه</button>
    </div>`).join('');
  $('#topList').addEventListener('click', e=>{
    const add = e.target.closest('.add'); if(add) addToCart(+add.dataset.id);
  });
})();

/* ================= سلة الحجز ================= */
function save(){ localStorage.setItem('warraq-cart', JSON.stringify(cart)); }
function cartQty(){ return cart.reduce((s,i)=>s+i.qty,0); }
function cartTotal(){ 
  return cart.reduce((s,i)=>{
    const b = find(i.id);
    return b ? s + (b.p * i.qty) : s;
  }, 0); 
}
function updateBadge(){
  const n = cartQty(), b = $('#basketCount');
  b.hidden = n===0; b.textContent = n;
  b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
function addToCart(id){
  const b = find(id); if(!b || b.av==='out') return;
  const ex = cart.find(i=>i.id===id);
  ex ? ex.qty++ : cart.push({id, qty:1});
  save(); updateBadge(); renderCart();
  toast(`أُضيف «${b.t}» إلى قائمة الحجز ✓`);
}
function renderCart(){
  const list = $('#cartList');
  $('#drawerCount').textContent = cartQty()? `(${cartQty()})` : '';
  $('#cartForm').hidden = cart.length===0;
  if(!cart.length){
    list.innerHTML = `<div class="cart-empty"><span class="disp">رفّك فارغ</span>الكتب تنتظر… اذهب واختر رفيقك.</div>`;
    $('#cartTotal').textContent = fmt(0);
    return;
  }
  list.innerHTML = cart.map(i=>{
    const b = find(i.id);
    if(!b) return '';
    return `<div class="citem">
      <div class="citem-cov" style="background:${b.col}">${b.t[0]}</div>
      <div class="citem-info">
        <h4>${b.t}</h4><small>${b.a}</small>
        <div class="citem-row">
          <span class="qty">
            <button type="button" data-act="inc" data-id="${b.id}" aria-label="زيادة">+</button>
            <b>${i.qty}</b>
            <button type="button" data-act="dec" data-id="${b.id}" aria-label="إنقاص">−</button>
          </span>
          <span class="citem-price">${fmt(b.p*i.qty)}</span>
        </div>
        <button class="rm" type="button" data-act="rm" data-id="${b.id}">✕ إزالة من القائمة</button>
      </div>
    </div>`;
  }).join('');
  $('#cartTotal').textContent = fmt(cartTotal());
}
$('#cartList').addEventListener('click', e=>{
  const btn = e.target.closest('[data-act]'); if(!btn) return;
  const id = +btn.dataset.id, it = cart.find(i=>i.id===id);
  if(!it) return;
  if(btn.dataset.act==='inc') it.qty++;
  if(btn.dataset.act==='dec'){ it.qty--; if(it.qty<1) cart = cart.filter(i=>i.id!==id); }
  if(btn.dataset.act==='rm'){ cart = cart.filter(i=>i.id!==id); toast('أُزيل الكتاب من القائمة'); }
  save(); updateBadge(); renderCart();
});

function openDrawer(){ renderCart(); $('#drawer').classList.add('open'); $('#overlay').classList.add('open'); document.body.style.overflow='hidden'; }
function closeDrawer(){ $('#drawer').classList.remove('open'); $('#overlay').classList.remove('open'); document.body.style.overflow=''; }

$('#openBasket').onclick = openDrawer;
$('#closeDrawer').onclick = closeDrawer;
$('#overlay').onclick = closeDrawer;
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeDrawer(); });

/* القائمة المتجاوبة */
$('#menuToggle').addEventListener('click', ()=>{
  $('#navLinks').classList.toggle('open');
});
document.querySelectorAll('.nav-links a').forEach(a=>{
  a.addEventListener('click', ()=> $('#navLinks').classList.remove('open'));
});

/* تاريخ الاستلام */
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const iso = tomorrow.getFullYear() + '-' + 
            String(tomorrow.getMonth() + 1).padStart(2, '0') + '-' + 
            String(tomorrow.getDate()).padStart(2, '0');
const dateEl = $('#pickupDate'); 
dateEl.min = iso; 
dateEl.value = iso;

/* تأكيد الحجز */
$('#confirmBtn').onclick = ()=>{
  if(!cart.length) return;
  if(!dateEl.value){ toast('اختر تاريخ الاستلام أولاً 📅'); dateEl.focus(); return; }
  const code = 'WRQ-' + Math.floor(1000 + Math.random()*9000);
  const branch = $('#branchSel').value;
  $('#resCode').textContent = code;
  $('#resSummary').innerHTML = `${cartQty()} كتاب/كتب · ${fmt(cartTotal())}<br>الاستلام: <b>${dateEl.value}</b> — ${branch}`;
  $('#cartBody').hidden = true; $('#cartSuccess').hidden = false;
  cart = []; save(); updateBadge();
};
$('#newReserve').onclick = ()=>{
  $('#cartSuccess').hidden = true; $('#cartBody').hidden = false;
  renderCart(); closeDrawer();
  document.getElementById('catalog').scrollIntoView({behavior:'smooth'});
};

/* النشرة */
$('#newsForm').addEventListener('submit', e=>{
  e.preventDefault();
  toast('اشتركت في نشرة الورّاق — وصية الجمعة قادمة 📜');
  e.target.reset();
});

/* ================= العدّادات والكشف ================= */
const revealObs = new IntersectionObserver(es=>{
  es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); revealObs.unobserve(e.target); } });
},{threshold:.12});
document.querySelectorAll('.rv').forEach(el=>revealObs.observe(el));

const cntObs = new IntersectionObserver(es=>{
  es.forEach(e=>{
    if(!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.to, t0 = performance.now();
    (function tick(t){
      const k = Math.min((t-t0)/1400,1), v = Math.round(to*(1-Math.pow(1-k,3)));
      el.textContent = v.toLocaleString('en-US');
      if(k<1) requestAnimationFrame(tick);
    })(t0);
    cntObs.unobserve(el);
  });
},{threshold:.6});
document.querySelectorAll('.count').forEach(el=>cntObs.observe(el));

/* إمالة بطاقة العضوية */
const mc = $('#mcard');
if(mc) {
  mc.addEventListener('mousemove', e=>{
    const r = mc.getBoundingClientRect();
    const x = (e.clientX-r.left)/r.width - .5, y = (e.clientY-r.top)/r.height - .5;
    mc.style.transform = `rotateY(${x*14}deg) rotateX(${-y*10}deg)`;
  });
  mc.addEventListener('mouseleave', ()=> mc.style.transform = '');
}

/* تشغيل أولي */
apply(); renderCart(); updateBadge();