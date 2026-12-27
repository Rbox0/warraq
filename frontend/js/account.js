import { getCurrentUser, getMyReservations, signOut } from './api.js';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { $, escapeHTML, formatPrice } from './ui.js';

try {
  const { user } = await getCurrentUser();
  if (!user) {
    window.location.replace('login.html?next=account.html');
  } else if (user.role === 'admin') {
    window.location.replace('admin/dashboard.php');
  } else {
    $('#accountName').textContent = user.name;
    $('#accountEmail').textContent = user.email;
    const reservations = await getMyReservations();
    const statusLabels = {
      pending: 'بانتظار التأكيد',
      confirmed: 'تم التأكيد',
      ready: 'جاهز للاستلام',
      completed: 'مكتمل',
      cancelled: 'ملغي'
    };
    $('#accountReservations').innerHTML = reservations.length
      ? reservations.map(reservation => `
        <article class="account-reservation">
          <div><b>${escapeHTML(reservation.code)}</b><span>${escapeHTML(reservation.branch)}</span></div>
          <div><b>${escapeHTML(statusLabels[reservation.status] || reservation.status)}</b><span>${escapeHTML(reservation.pickup_date)}</span></div>
          <strong>${formatPrice(reservation.total_price)}</strong>
        </article>
      `).join('')
      : '<p class="auth-hint">لا توجد حجوزات بعد. تصفّح المكتبة وابدأ بحجزك الأول.</p>';
  }
} catch (error) {
  $('#accountNotice').textContent = error.message;
}

$('#accountLogout').addEventListener('click', async () => {
  if (!await confirmLogout()) return;

  try {
    await signOut();
    window.location.replace('../index.html');
  } catch (error) {
    $('#accountNotice').textContent = error.message;
  }
});
