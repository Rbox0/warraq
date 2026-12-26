import { getBooks, getTopBooks } from './api.js';
import { $, escapeHTML, formatPrice, observeReveals, showToast } from './ui.js';

const availability = {
  ok: ['متاح', ''],
  low: ['أخيرة على الرف', 'low'],
  pre: ['حجز مسبق', 'pre'],
  out: ['نفد مؤقتاً', 'out']
};
const patterns = new Set(['p-stripes', 'p-rays', 'p-dots', 'p-grid']);
const featuredIds = [1, 7, 4, 11, 2, 8, 5, 12, 14, 3];
const shelfHeights = [210, 178, 228, 168, 196, 158, 218, 184, 204, 172];
const state = { category: 'الكل', search: '', sort: 'popular' };
let books = [];

export function findBook(id) {
  return books.find(book => book.id === Number(id));
}

function normalizeBook(book) {
  const normalized = {
    ...book,
    id: Number(book.id),
    price: Number(book.price),
    original_price: book.original_price === null ? null : Number(book.original_price),
    rating: Number(book.rating),
    popularity: Number(book.popularity)
  };

  if (
    !Number.isInteger(normalized.id) ||
    !Number.isFinite(normalized.price) ||
    !Number.isFinite(normalized.rating) ||
    !Number.isFinite(normalized.popularity)
  ) {
    throw new Error('بيانات أحد الكتب غير صالحة');
  }

  return normalized;
}

function colorStyle(color) {
  return /^#[\da-f]{6}$/i.test(color) ? color : '#123f33';
}

function renderShelf(addToCart) {
  const shelf = $('#shelf');
  shelf.replaceChildren();

  featuredIds.forEach((id, index) => {
    const book = findBook(id);
    if (!book) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spine';
    button.style.cssText = `--h:${shelfHeights[index]}px;--c:${colorStyle(book.color)};--w:${38 + (index % 3) * 6}px`;
    button.title = `${book.title} — ${book.author} · اضغط للحجز`;
    button.textContent = book.title;
    button.addEventListener('click', () => addToCart(id));
    shelf.appendChild(button);
  });
}

function renderChips() {
  const categories = ['الكل', ...new Set(books.map(book => book.category))];
  $('#chips').innerHTML = categories.map(category =>
    `<button class="chip${category === state.category ? ' on' : ''}" data-category="${escapeHTML(category)}" type="button">${escapeHTML(category)}</button>`
  ).join('');
}

function renderBookCard(book, index) {
  const [availabilityLabel, availabilityClass] = availability[book.availability] || availability.ok;
  const pattern = patterns.has(book.pattern) ? book.pattern : '';
  const button = book.availability === 'out'
    ? `<button class="btn btn-ghost btn-sm btn-block notify" data-id="${book.id}" type="button">🔔 أعلمني عند التوفر</button>`
    : `<button class="btn btn-green btn-sm btn-block add" data-id="${book.id}" type="button">احجزه الآن</button>`;
  const originalPrice = book.original_price
    ? `<s>${formatPrice(book.original_price)}</s>`
    : '';

  return `<article class="bcard rv" style="transition-delay:${(index % 4) * 70}ms">
    <div class="cover ${pattern}" style="background-color:${colorStyle(book.color)}">
      <span class="press">الورّاق · طبعة ٢٠٢٦</span>
      <span class="avail ${availabilityClass}">${availabilityLabel}</span>
      <h3>${escapeHTML(book.title)}</h3>
      <span class="auth">— ${escapeHTML(book.author)} —</span>
    </div>
    <div class="binfo">
      <div class="bmeta"><span class="cat-tag">${escapeHTML(book.category)}</span><span class="rate">★ ${book.rating.toFixed(1)}</span></div>
      <h3>${escapeHTML(book.title)}</h3>
      <p class="bauth">${escapeHTML(book.author)}</p>
      <div class="brow">
        <span class="price">${formatPrice(book.price)}${originalPrice}</span>
        <span class="popularity">حُجز في ${book.popularity} طلب</span>
      </div>
      ${button}
    </div>
  </article>`;
}

function renderCatalog() {
  const filteredBooks = books.filter(book =>
    (state.category === 'الكل' || book.category === state.category) &&
    (book.title.includes(state.search) || book.author.includes(state.search))
  );

  filteredBooks.sort((a, b) => {
    if (state.sort === 'rate') return b.rating - a.rating;
    if (state.sort === 'priceAsc') return a.price - b.price;
    if (state.sort === 'priceDesc') return b.price - a.price;
    return b.popularity - a.popularity;
  });

  $('#bookGrid').innerHTML = filteredBooks.length
    ? filteredBooks.map(renderBookCard).join('')
    : '<div class="no-res"><span class="disp">لا نتيجة على الرف…</span>جرّب كلمة أخرى، أو تصفّح فئة مختلفة.</div>';
  $('#resultCount').textContent = `${filteredBooks.length} عنواناً`;
  observeReveals($('#bookGrid'));
}

function renderTopBooks(topBooks, addToCart) {
  $('#topList').innerHTML = topBooks.map((book, index) => `
    <div class="top-row rv">
      <div class="top-num">${String(index + 1).padStart(2, '0')}</div>
      <div class="top-cov" style="background:${colorStyle(book.color)}">${escapeHTML(book.title[0] || '')}</div>
      <div class="top-info"><h3>${escapeHTML(book.title)}</h3><p>${escapeHTML(book.author)} · ${escapeHTML(book.category)} · ★ ${book.rating.toFixed(1)}</p></div>
      <div class="top-count">حُجز في ${book.popularity} طلب</div>
      <button class="btn btn-gold btn-sm ${book.availability === 'out' ? 'notify' : 'add'}" data-id="${book.id}" type="button">${book.availability === 'out' ? 'أعلمني' : 'احجزه'}</button>
    </div>
  `).join('');
  observeReveals($('#topList'));
  $('#topList').addEventListener('click', event => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    if (button.classList.contains('notify')) {
      showToast('سنبعث لك إشعاراً فور عودته إلى الرف 🔔');
    } else {
      addToCart(Number(button.dataset.id));
    }
  });
}

export function initializeCatalog({ addToCart, onBooksLoaded }) {
  $('#chips').addEventListener('click', event => {
    const button = event.target.closest('.chip');
    if (!button) return;
    state.category = button.dataset.category;
    renderChips();
    renderCatalog();
  });

  $('#bookGrid').addEventListener('click', event => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    if (button.classList.contains('notify')) {
      showToast('سنبعث لك إشعاراً فور عودته إلى الرف 🔔');
    } else {
      addToCart(Number(button.dataset.id));
    }
  });

  $('#catalogSearch').addEventListener('input', event => {
    state.search = event.target.value.trim();
    renderCatalog();
  });
  $('#sortSel').addEventListener('change', event => {
    state.sort = event.target.value;
    renderCatalog();
  });
  $('#heroSearchForm').addEventListener('submit', event => {
    event.preventDefault();
    state.search = $('#heroSearch').value.trim();
    $('#catalogSearch').value = state.search;
    renderCatalog();
    $('#catalog').scrollIntoView({ behavior: 'smooth' });
  });

  const load = async () => {
    try {
      const result = await getBooks();
      if (!Array.isArray(result)) throw new Error('استجابة قائمة الكتب غير صالحة');
      books = result.map(normalizeBook);
      renderChips();
      renderCatalog();
      renderShelf(addToCart);
      onBooksLoaded(books, new Set(books.map(book => book.category)).size);

      try {
        const topBooks = await getTopBooks();
        renderTopBooks(topBooks.map(normalizeBook), addToCart);
      } catch (error) {
        console.error('تعذر تحميل الكتب الأكثر حجزاً:', error);
        showToast(error.message);
      }
    } catch (error) {
      console.error('تعذر تحميل الكتب:', error);
      $('#bookGrid').textContent = 'تعذر تحميل الكتب. تحقق من اتصال قاعدة البيانات ثم أعد المحاولة.';
      showToast(error.message);
    }
  };

  load();
}
