import {
  deleteAdminBook,
  getAdminBooks,
  getAdminCustomers,
  getAdminDashboard,
  getAdminReservations,
  getAdminSubscribers,
  getCurrentUser,
  saveAdminBook,
  signOut,
  updateAdminReservation
} from './api.js';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { $, escapeHTML, formatPrice, getFirstName, showToast } from './ui.js';

const statuses = {
  pending: 'بانتظار التأكيد',
  confirmed: 'تم التأكيد',
  ready: 'جاهز للاستلام',
  completed: 'مكتمل',
  cancelled: 'ملغي'
};
const sections = {
  dashboard: $('#dashboardSection'),
  books: $('#booksSection'),
  reservations: $('#reservationsSection'),
  customers: $('#customersSection'),
  newsletter: $('#newsletterSection')
};
let books = [];

function setNotice(message) {
  $('#adminNotice').textContent = message;
}

function renderDashboard(counts) {
  const labels = {
    books: 'الكتب',
    reservations: 'الحجوزات',
    pending: 'حجوزات بانتظار التأكيد',
    customers: 'حسابات القرّاء',
    subscribers: 'مشتركو النشرة'
  };
  $('#dashboardCards').innerHTML = Object.entries(counts).map(([key, value]) => `
    <article class="admin-stat">
      <span>${labels[key]}</span>
      <strong>${Number(value).toLocaleString('en-US')}</strong>
    </article>
  `).join('');
}

function renderBooks() {
  const availabilityLabels = {
    ok: 'متاح',
    low: 'كمية محدودة',
    pre: 'حجز مسبق',
    out: 'غير متوفر'
  };
  $('#adminBooksTable').innerHTML = books.map(book => `
    <tr>
      <td>${escapeHTML(book.title)}</td>
      <td>${escapeHTML(book.author)}</td>
      <td>${escapeHTML(book.category)}</td>
      <td>${formatPrice(book.price)}</td>
      <td>${availabilityLabels[book.availability] || escapeHTML(book.availability)}</td>
      <td>
        <button class="admin-button edit-book" data-id="${book.id}" type="button">تعديل</button>
        <button class="admin-button danger delete-book" data-id="${book.id}" type="button">حذف</button>
      </td>
    </tr>
  `).join('');
}

function renderReservations(reservations) {
  $('#adminReservationsTable').innerHTML = reservations.map(reservation => `
    <tr>
      <td>${escapeHTML(reservation.code)}</td>
      <td>${escapeHTML(reservation.customer_name || 'حجز سابق غير مرتبط بحساب')}</td>
      <td>${escapeHTML(reservation.customer_email || '—')}</td>
      <td>${escapeHTML(reservation.books)}</td>
      <td>${escapeHTML(reservation.branch)}</td>
      <td>${escapeHTML(reservation.pickup_date)}</td>
      <td>${formatPrice(reservation.total_price)}</td>
      <td>
        <select class="reservation-status" data-id="${reservation.id}" aria-label="حالة الحجز ${escapeHTML(reservation.code)}">
          ${Object.entries(statuses).map(([value, label]) =>
            `<option value="${value}"${value === reservation.status ? ' selected' : ''}>${label}</option>`
          ).join('')}
        </select>
      </td>
    </tr>
  `).join('');
}

function setTab(tab) {
  Object.entries(sections).forEach(([name, section]) => {
    section.hidden = name !== tab;
  });
  document.querySelectorAll('.admin-nav button').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === tab);
  });
}

function fillBookForm(book) {
  const form = $('#bookForm');
  form.reset();
  $('#bookId').value = book?.id || '';
  $('#bookTitle').value = book?.title || '';
  $('#bookAuthor').value = book?.author || '';
  $('#bookCategory').value = book?.category || '';
  $('#bookPrice').value = book?.price ?? '';
  $('#bookOriginalPrice').value = book?.original_price ?? '';
  $('#bookRating').value = book?.rating ?? 4;
  $('#bookAvailability').value = book?.availability || 'ok';
  $('#bookColor').value = book?.color || '#123f33';
  $('#bookPattern').value = book?.pattern || 'p-grid';
  $('#bookFormTitle').textContent = book ? 'تعديل بيانات الكتاب' : 'إضافة كتاب';
  $('#bookFormPanel').hidden = false;
  $('#bookTitle').focus();
}

async function loadSection(tab) {
  setNotice('');
  try {
    if (tab === 'dashboard') {
      const dashboard = await getAdminDashboard();
      renderDashboard(dashboard.counts);
    } else if (tab === 'books') {
      books = await getAdminBooks();
      renderBooks();
    } else if (tab === 'reservations') {
      renderReservations(await getAdminReservations());
    } else if (tab === 'customers') {
      const customers = await getAdminCustomers();
      $('#adminCustomersTable').innerHTML = customers.map(customer => `
        <tr><td>${escapeHTML(customer.name)}</td><td>${escapeHTML(customer.email)}</td><td>${escapeHTML(customer.created_at)}</td></tr>
      `).join('');
    } else if (tab === 'newsletter') {
      const subscribers = await getAdminSubscribers();
      $('#adminNewsletterTable').innerHTML = subscribers.map(subscriber => `
        <tr><td>${escapeHTML(subscriber.email)}</td><td>${escapeHTML(subscriber.subscribed_at)}</td></tr>
      `).join('');
    }
  } catch (error) {
    setNotice(error.message);
  }
}

$('#adminNav').addEventListener('click', event => {
  const button = event.target.closest('[data-tab]');
  if (!button) return;
  setTab(button.dataset.tab);
  loadSection(button.dataset.tab);
});

$('#addBookButton').addEventListener('click', () => fillBookForm(null));
$('#cancelBookButton').addEventListener('click', () => {
  $('#bookFormPanel').hidden = true;
});
$('#bookForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const book = Object.fromEntries(new FormData(form));
  book.price = Number(book.price);
  book.original_price = book.original_price === '' ? null : Number(book.original_price);
  book.rating = Number(book.rating);
  const id = book.id ? Number(book.id) : null;
  delete book.id;

  try {
    await saveAdminBook(book, id);
    $('#bookFormPanel').hidden = true;
    showToast(id ? 'تم تحديث بيانات الكتاب' : 'تمت إضافة الكتاب');
    await loadSection('books');
  } catch (error) {
    setNotice(error.message);
  }
});

$('#adminBooksTable').addEventListener('click', async event => {
  const editButton = event.target.closest('.edit-book');
  const deleteButton = event.target.closest('.delete-book');
  if (editButton) {
    fillBookForm(books.find(book => book.id === Number(editButton.dataset.id)));
    return;
  }
  if (!deleteButton || !window.confirm('هل تريد حذف هذا الكتاب؟')) return;

  try {
    await deleteAdminBook(Number(deleteButton.dataset.id));
    showToast('تم حذف الكتاب');
    await loadSection('books');
  } catch (error) {
    setNotice(error.message);
  }
});

$('#adminReservationsTable').addEventListener('change', async event => {
  const select = event.target.closest('.reservation-status');
  if (!select) return;
  select.disabled = true;
  try {
    await updateAdminReservation(Number(select.dataset.id), select.value);
    showToast('تم تحديث حالة الحجز');
  } catch (error) {
    setNotice(error.message);
    await loadSection('reservations');
  } finally {
    select.disabled = false;
  }
});

$('#adminLogout').addEventListener('click', async () => {
  if (!await confirmLogout()) return;

  try {
    await signOut();
    window.location.replace('../login.html?next=admin/dashboard.php');
  } catch (error) {
    setNotice(error.message);
  }
});

try {
  const { user } = await getCurrentUser();
  if (!user) {
    window.location.replace('../login.html?next=admin/dashboard.php');
  } else if (user.role !== 'admin') {
    window.location.replace('../account.html');
  } else {
    $('#adminWelcome').textContent = `مرحباً، ${getFirstName(user.name)}`;
    $('#adminLoading').hidden = true;
    $('#adminApp').hidden = false;
    await loadSection('dashboard');
  }
} catch (error) {
  $('#adminLoading').textContent = error.message;
}
