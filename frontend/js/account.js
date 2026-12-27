import {
  getCurrentUser,
  getMyNotifications,
  getMyReservations,
  markMyNotificationsRead,
  signOut
} from './api.js?v=20261227-7';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { $, escapeHTML, formatPrice } from './ui.js';

const notificationStatusLabels = {
  pending: 'عاد حجزك إلى الانتظار',
  confirmed: 'تم تأكيد الحجز',
  ready: 'حجزك جاهز للاستلام',
  completed: 'اكتمل حجزك',
  cancelled: 'تم إلغاء الحجز'
};

function renderNotifications({ notifications, unread_count: unreadCount }) {
  $('#notificationCount').textContent = Number(unreadCount).toLocaleString('en-US');
  $('#markNotificationsRead').hidden = Number(unreadCount) === 0;
  $('#accountNotifications').innerHTML = notifications.length
    ? notifications.map(notification => `
      <article class="account-notification${notification.read_at ? '' : ' unread'}">
        <span class="account-notification-indicator" aria-hidden="true"></span>
        <div>
          <b>${escapeHTML(notificationStatusLabels[notification.status] || 'تحديث على حجزك')}</b>
          <span>الحجز ${escapeHTML(notification.code)}</span>
        </div>
        <time datetime="${escapeHTML(notification.created_at)}">${escapeHTML(notification.created_at)}</time>
      </article>
    `).join('')
    : '<p class="auth-hint">لا توجد إشعارات حتى الآن.</p>';
}

try {
  const { user } = await getCurrentUser();
  if (!user) {
    window.location.replace('login.html?next=account.html');
  } else if (user.role === 'admin') {
    window.location.replace('admin/dashboard.php');
  } else {
    $('#accountName').textContent = user.name;
    $('#accountEmail').textContent = user.email;
    const [reservations, notifications] = await Promise.all([
      getMyReservations(),
      getMyNotifications()
    ]);
    renderNotifications(notifications);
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

$('#markNotificationsRead').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await markMyNotificationsRead();
    const notifications = await getMyNotifications();
    renderNotifications(notifications);
  } catch (error) {
    $('#accountNotice').textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

$('#accountLogout').addEventListener('click', async () => {
  if (!await confirmLogout()) return;

  try {
    await signOut();
    window.location.replace('../index.html');
  } catch (error) {
    $('#accountNotice').textContent = error.message;
  }
});
