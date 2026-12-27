export const $ = selector => document.querySelector(selector);

export function getFirstName(fullName) {
  return fullName.trim().split(/\s+/)[0];
}

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

export function formatPrice(value) {
  return `${Number(value).toLocaleString('en-US')} ر.ي`;
}

export function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'alert');
  toast.textContent = message;
  $('#toastWrap').appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 400);
  }, 2800);
}

export function observeReveals(root = document) {
  root.querySelectorAll('.rv:not(.in)').forEach(element => revealObserver.observe(element));
}

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

export function animateCounter(element, value) {
  const start = performance.now();
  const duration = 900;

  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = Math.round(value * eased).toLocaleString('en-US');
    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}
