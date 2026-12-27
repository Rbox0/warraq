const API_BASE = new URL('../../backend/api/', import.meta.url);
let csrfToken = '';

async function request(endpoint, options) {
  const requestOptions = { credentials: 'same-origin', ...options };
  const method = (requestOptions.method || 'GET').toUpperCase();

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!csrfToken) {
      const csrfResponse = await fetch(new URL('auth.php?action=csrf', API_BASE), {
        credentials: 'same-origin'
      });
      const csrfResult = await csrfResponse.json();
      if (!csrfResponse.ok || !csrfResult.csrf_token) {
        throw new Error(csrfResult.error || 'انتهت صلاحية الجلسة، حدّث الصفحة');
      }
      csrfToken = csrfResult.csrf_token;
    }

    requestOptions.headers = {
      ...requestOptions.headers,
      'X-CSRF-Token': csrfToken
    };
  }

  const response = await fetch(new URL(endpoint, API_BASE), requestOptions);
  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new Error('استجابة الخادم غير صالحة');
  }

  if (!response.ok) {
    const error = new Error(result.error || 'تعذر إكمال الطلب');
    error.status = response.status;
    throw error;
  }

  if (result.csrf_token) csrfToken = result.csrf_token;
  return result;
}

export const getBooks = () => request('books.php?action=list');
export const getTopBooks = () => request('books.php?action=top');
export const getBranches = () => request('branches.php');
export const getCurrentUser = () => request('auth.php?action=me');
export const authenticate = (action, credentials) => request(`auth.php?action=${action}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(credentials)
});
export const signOut = () => request('auth.php?action=logout', { method: 'POST' });
export const createReservation = data => request('reservations.php', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
});
export const subscribe = email => request('newsletter.php', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email })
});
export const getMyReservations = () => request('reservations.php?action=list');
export const getMyNotifications = () => request('notifications.php');
export const markMyNotificationsRead = () => request('notifications.php', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({})
});
export const getAdminDashboard = () => request('admin/dashboard.php');
export const getAdminBooks = () => request('admin/books.php');
export const getAdminBranches = () => request('admin/branches.php');
export const saveAdminBranch = (branch, id) => request('admin/branches.php', {
  method: id ? 'PUT' : 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(id ? { ...branch, id } : branch)
});
export const setAdminBranchActive = (id, is_active) => request('admin/branches.php', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id, is_active })
});
export const saveAdminBook = (book, id) => request('admin/books.php', {
  method: id ? 'PUT' : 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(id ? { ...book, id } : book)
});
export const deleteAdminBook = id => request('admin/books.php', {
  method: 'DELETE',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id })
});
export const getAdminReservations = () => request('admin/reservations.php');
export const updateAdminReservation = (id, status) => request('admin/reservations.php', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ id, status })
});
export const getAdminCustomers = () => request('admin/customers.php');
export const getAdminSubscribers = () => request('admin/newsletter.php');
