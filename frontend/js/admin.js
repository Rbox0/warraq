import {
  deleteAdminBook,
  getAdminBooks,
  getAdminBranches,
  getAdminCustomers,
  getAdminDashboard,
  getAdminReservations,
  getAdminSubscribers,
  getCurrentUser,
  saveAdminBook,
  saveAdminBranch,
  setAdminBranchActive,
  signOut,
  updateAdminReservation
} from './api.js?v=20261227-9';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { $, escapeHTML, formatPrice, getFirstName, showToast } from './ui.js?v=20261227-8';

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
  branches: $('#branchesSection'),
  reservations: $('#reservationsSection'),
  customers: $('#customersSection'),
  newsletter: $('#newsletterSection')
};
let books = [];
let branches = [];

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

function renderReservationChart(reservationsByMonth, currentMonth) {
  const totalsByMonth = new Map(reservationsByMonth.map(item => [item.month, Number(item.total)]));
  const monthFormatter = new Intl.DateTimeFormat('ar', { month: 'short' });
  const [year, month] = currentMonth.split('-').map(Number);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(year, month - 6 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      label: monthFormatter.format(date),
      total: totalsByMonth.get(key) || 0
    };
  });
  const maxTotal = Math.max(...months.map(month => month.total), 1);

  $('#reservationChart').innerHTML = months.map(month => {
    const height = month.total ? Math.max(5, month.total / maxTotal * 100) : 2;
    return `
      <div class="admin-chart-column">
        <span class="admin-chart-value">${month.total.toLocaleString('en-US')}</span>
        <div class="admin-chart-track" role="img" aria-label="${escapeHTML(month.label)}: ${month.total}">
          <span class="admin-chart-bar" style="--bar-height: ${height}%"></span>
        </div>
        <span class="admin-chart-label">${escapeHTML(month.label)}</span>
      </div>
    `;
  }).join('');
}

function renderReservationStatuses(statusCounts) {
  const total = Object.values(statusCounts).reduce((sum, count) => sum + Number(count), 0);
  $('#reservationStatusSummary').innerHTML = Object.entries(statuses).map(([key, label]) => {
    const count = Number(statusCounts[key] || 0);
    const width = total ? count / total * 100 : 0;
    return `
      <div class="admin-status-item">
        <div class="admin-status-label"><span>${label}</span><strong>${count.toLocaleString('en-US')}</strong></div>
        <div class="admin-status-track" aria-hidden="true"><span data-status="${key}" style="--status-width: ${width}%"></span></div>
      </div>
    `;
  }).join('');
}

function renderBranches(branches) {
  $('#adminBranches').innerHTML = branches.map(branch => `
    <article class="admin-branch-card">
      <h3>${escapeHTML(branch.name)}</h3>
      <p>${escapeHTML(branch.hours)}</p>
      <strong>${Number(branch.reservation_count).toLocaleString('en-US')}</strong>
      <span>${Number(branch.is_active) === 1 ? 'نشط · عدد الحجوزات' : 'متوقف · عدد الحجوزات'}</span>
    </article>
  `).join('');
}

function renderAdminBranches() {
  $('#adminBranchesTable').innerHTML = branches.length
    ? branches.map(branch => {
      const isActive = Number(branch.is_active) === 1;
      const id = Number(branch.id);
      return `
        <tr>
          <td>${escapeHTML(branch.name)}</td>
          <td>${escapeHTML(branch.hours)}</td>
          <td>${Number(branch.reservation_count).toLocaleString('en-US')}</td>
          <td><span class="admin-status-badge" data-status="${isActive ? 'completed' : 'cancelled'}">${isActive ? 'نشط' : 'متوقف'}</span></td>
          <td>
            <button class="admin-button edit-branch" data-id="${id}" type="button">تعديل</button>
            <button class="admin-button ${isActive ? 'danger' : ''} toggle-branch" data-id="${id}" type="button">${isActive ? 'إيقاف' : 'تفعيل'}</button>
          </td>
        </tr>
      `;
    }).join('')
    : '<tr><td colspan="5">لا توجد فروع مسجلة.</td></tr>';
}

function renderRecentReservations(reservations) {
  $('#recentReservationsTable').innerHTML = reservations.length
    ? reservations.map(reservation => {
      const status = Object.prototype.hasOwnProperty.call(statuses, reservation.status)
        ? reservation.status
        : 'unknown';
      return `
        <tr>
          <td>${escapeHTML(reservation.code)}</td>
          <td>${escapeHTML(reservation.customer_name || 'حجز سابق غير مرتبط بحساب')}</td>
          <td>${escapeHTML(reservation.branch)}</td>
          <td>${escapeHTML(reservation.created_at)}</td>
          <td>${formatPrice(reservation.total_price)}</td>
          <td><span class="admin-status-badge" data-status="${status}">${statuses[status] || 'غير معروف'}</span></td>
        </tr>
      `;
    }).join('')
    : '<tr><td colspan="6">لا توجد حجوزات حتى الآن.</td></tr>';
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

function fillBranchForm(branch = null) {
  const form = $('#branchForm');
  form.reset();
  $('#branchId').value = branch?.id || '';
  $('#branchName').value = branch?.name || '';
  $('#branchHours').value = branch?.hours || '';
  $('#branchActive').value = branch ? String(Number(branch.is_active)) : '1';
  $('#branchFormTitle').textContent = branch ? 'تعديل بيانات الفرع' : 'إضافة فرع';
  $('#branchFormPanel').hidden = false;
  $('#branchName').focus();
}

async function loadSection(tab) {
  setNotice('');
  try {
    if (tab === 'dashboard') {
      const dashboard = await getAdminDashboard();
      renderDashboard(dashboard.counts);
      renderReservationChart(dashboard.reservations_by_month, dashboard.current_month);
      renderReservationStatuses(dashboard.reservation_statuses);
      renderBranches(dashboard.branches);
      renderRecentReservations(dashboard.recent_reservations);
    } else if (tab === 'books') {
      books = await getAdminBooks();
      renderBooks();
    } else if (tab === 'branches') {
      branches = await getAdminBranches();
      renderAdminBranches();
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

$('#addBranchButton').addEventListener('click', () => fillBranchForm());
$('#cancelBranchButton').addEventListener('click', () => {
  $('#branchFormPanel').hidden = true;
});
$('#branchForm').addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const id = data.id ? Number(data.id) : null;
  delete data.id;
  data.is_active = Number(data.is_active);

  try {
    await saveAdminBranch(data, id);
    $('#branchFormPanel').hidden = true;
    showToast(id ? 'تم تحديث بيانات الفرع' : 'تمت إضافة الفرع');
    await loadSection('branches');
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

$('#adminBranchesTable').addEventListener('click', async event => {
  const editButton = event.target.closest('.edit-branch');
  const toggleButton = event.target.closest('.toggle-branch');
  if (editButton) {
    fillBranchForm(branches.find(branch => Number(branch.id) === Number(editButton.dataset.id)));
    return;
  }
  if (!toggleButton) return;

  const branch = branches.find(item => Number(item.id) === Number(toggleButton.dataset.id));
  if (!branch) return;
  const isActive = Number(branch.is_active) === 1;
  try {
    await setAdminBranchActive(Number(branch.id), isActive ? 0 : 1);
    showToast(isActive ? 'تم إيقاف استقبال الحجوزات في الفرع' : 'تم تفعيل الفرع');
    await loadSection('branches');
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
