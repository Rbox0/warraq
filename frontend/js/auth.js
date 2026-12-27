import { authenticate, getCurrentUser, signOut } from './api.js';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { $ } from './ui.js';

const form = $('#authForm');
const notice = $('#authNotice');
const parameters = new URLSearchParams(window.location.search);
const isAdminLogin = parameters.get('next') === 'admin/dashboard.php';

function destination(user) {
  if (user.role === 'admin') return 'admin/dashboard.php';
  const next = parameters.get('next');
  if (next === 'index.html') {
    return '../index.html';
  }
  if (next === 'account.html') {
    return next;
  }
  return 'account.html';
}

try {
  const { user } = await getCurrentUser();
  if (user && (!isAdminLogin || user.role === 'admin')) {
    window.location.replace(destination(user));
  } else if (user) {
    form.hidden = true;
    $('#adminAccountNotice').hidden = false;
  }
} catch (error) {
  notice.textContent = error.message;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(form));

  if (form.dataset.mode === 'register' && values.password !== values.password_confirmation) {
    notice.textContent = 'كلمتا المرور غير متطابقتين';
    return;
  }

  button.disabled = true;
  notice.textContent = '';

  try {
    const action = form.dataset.mode;
    const { user } = await authenticate(action, values);
    if (isAdminLogin && user.role !== 'admin') {
      form.hidden = true;
      $('#adminAccountNotice').hidden = false;
      return;
    }
    window.location.replace(destination(user));
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

$('#adminAccountLogout')?.addEventListener('click', async () => {
  if (!await confirmLogout()) return;

  try {
    await signOut();
    window.location.reload();
  } catch (error) {
    notice.textContent = error.message;
  }
});
