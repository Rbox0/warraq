import { createReservation } from './api.js';
import { $, escapeHTML, formatPrice, showToast } from './ui.js';

const STORAGE_KEY = 'warraq-cart';
let cart = [];
let findBook;

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error('تعذر حفظ قائمة الحجز:', error);
    showToast('تعذر حفظ قائمة الحجز على هذا الجهاز');
  }
}

function cartQuantity() {
  return cart.reduce((total, item) => total + item.qty, 0);
}

function updateBadge() {
  const badge = $('#basketCount');
  const count = cartQuantity();
  badge.hidden = count === 0;
  badge.textContent = count;
  badge.classList.remove('bump');
  void badge.offsetWidth;
  badge.classList.add('bump');
}

export function renderCart() {
  const list = $('#cartList');
  $('#drawerCount').textContent = cartQuantity() ? `(${cartQuantity()})` : '';
  $('#cartForm').hidden = cart.length === 0;

  if (!cart.length) {
    list.innerHTML = '<div class="cart-empty"><span class="disp">رفّك فارغ</span>الكتب تنتظر… اذهب واختر رفيقك.</div>';
    $('#cartTotal').textContent = formatPrice(0);
    return;
  }

  if (!cart.every(item => findBook(item.id))) {
    list.innerHTML = '<div class="cart-empty">جارٍ تحميل بيانات الكتب…</div>';
    return;
  }

  let total = 0;
  list.innerHTML = cart.map(item => {
    const book = findBook(item.id);
    if (!book) return '';
    total += book.price * item.qty;
    return `<div class="citem">
      <div class="citem-cov" style="background:${/^#[\da-f]{6}$/i.test(book.color) ? book.color : '#123f33'}">${escapeHTML(book.title[0] || '')}</div>
      <div class="citem-info">
        <h4>${escapeHTML(book.title)}</h4><small>${escapeHTML(book.author)}</small>
        <div class="citem-row">
          <span class="qty">
            <button type="button" data-act="inc" data-id="${book.id}" aria-label="زيادة">+</button>
            <b>${item.qty}</b>
            <button type="button" data-act="dec" data-id="${book.id}" aria-label="إنقاص">−</button>
          </span>
          <span class="citem-price">${formatPrice(book.price * item.qty)}</span>
        </div>
        <button class="rm" type="button" data-act="rm" data-id="${book.id}">✕ إزالة من القائمة</button>
      </div>
    </div>`;
  }).join('');
  $('#cartTotal').textContent = formatPrice(total);
}

function addToCart(id) {
  const book = findBook(id);
  if (!book || book.availability === 'out') return;

  const item = cart.find(entry => entry.id === book.id);
  if (item) item.qty += 1;
  else cart.push({ id: book.id, qty: 1 });

  saveCart();
  updateBadge();
  renderCart();
  showToast(`أُضيف «${book.title}» إلى قائمة الحجز ✓`);
}

function setDrawerOpen(open) {
  $('#drawer').classList.toggle('open', open);
  $('#overlay').classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}

function initializePickupDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const tomorrow = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
  $('#pickupDate').min = tomorrow;
  $('#pickupDate').value = tomorrow;
}

async function submitReservation() {
  const button = $('#confirmBtn');
  const pickupDate = $('#pickupDate').value;
  if (!cart.length) return;
  if (!cart.every(item => findBook(item.id))) {
    showToast('انتظر حتى يكتمل تحميل بيانات الكتب');
    return;
  }
  if (!pickupDate) {
    showToast('اختر تاريخ الاستلام أولاً 📅');
    $('#pickupDate').focus();
    return;
  }

  button.disabled = true;
  try {
    const branch = $('#branchSel').value;
    const result = await createReservation({
      books: cart.map(item => ({ id: item.id, qty: item.qty })),
      branch,
      pickup_date: pickupDate
    });

    $('#resCode').textContent = result.code;
    $('#resSummary').textContent = `${cartQuantity()} كتاب/كتب · ${formatPrice(result.total)} — الاستلام: ${pickupDate} — ${result.branch}`;
    $('#cartBody').hidden = true;
    $('#cartSuccess').hidden = false;
    cart = [];
    saveCart();
    updateBadge();
    renderCart();
    showToast('تم الحجز بنجاح! ✓');
  } catch (error) {
    console.error('تعذر إنشاء الحجز:', error);
    if (error.status === 401) {
      window.location.assign('frontend/login.html?next=index.html');
      return;
    }
    showToast(error.message);
  } finally {
    button.disabled = false;
  }
}

export function initializeCart(getBook) {
  findBook = getBook;
  $('#confirmBtn').disabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) {
      cart = saved.filter(item =>
        Number.isInteger(item.id) && Number.isInteger(item.qty) && item.qty > 0
      );
    }
  } catch (error) {
    console.error('قائمة الحجز المحفوظة غير صالحة:', error);
    cart = [];
    showToast('تعذر قراءة قائمة الحجز المحفوظة');
  }

  $('#cartList').addEventListener('click', event => {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    const id = Number(button.dataset.id);
    const item = cart.find(entry => entry.id === id);
    if (!item) return;

    if (button.dataset.act === 'inc') item.qty += 1;
    if (button.dataset.act === 'dec') item.qty -= 1;
    if (button.dataset.act === 'rm' || item.qty < 1) {
      cart = cart.filter(entry => entry.id !== id);
    }
    saveCart();
    updateBadge();
    renderCart();
  });

  $('#openBasket').addEventListener('click', () => {
    renderCart();
    setDrawerOpen(true);
  });
  $('#closeDrawer').addEventListener('click', () => setDrawerOpen(false));
  $('#overlay').addEventListener('click', () => setDrawerOpen(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setDrawerOpen(false);
  });
  $('#confirmBtn').addEventListener('click', submitReservation);
  $('#newReserve').addEventListener('click', () => {
    $('#cartSuccess').hidden = true;
    $('#cartBody').hidden = false;
    renderCart();
    setDrawerOpen(false);
    $('#catalog').scrollIntoView({ behavior: 'smooth' });
  });

  initializePickupDate();
  updateBadge();
  renderCart();
}

export function refreshCart(books) {
  const validBooks = new Set(books.map(book => book.id));
  const filtered = cart.filter(item => validBooks.has(item.id));
  if (filtered.length !== cart.length) {
    cart = filtered;
    saveCart();
    updateBadge();
  }
  renderCart();
}

export { addToCart };
