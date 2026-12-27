import { findBook, initializeCatalog } from './catalog.js';
import { initializeBranches } from './branches.js';
import { addToCart, initializeCart, refreshCart } from './cart.js';
import { getCurrentUser, signOut } from './api.js';
import { confirmLogout } from './confirm.js?v=20261227-6';
import { initializeNewsletter } from './newsletter.js';
import { $, animateCounter, observeReveals, showToast } from './ui.js';

function initializeNavigation() {
  $('#menuToggle').addEventListener('click', () => {
    $('#navLinks').classList.toggle('open');
  });
  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => $('#navLinks').classList.remove('open'));
  });
  $('#logoutBtn').addEventListener('click', async () => {
    if (!await confirmLogout()) return;

    try {
      await signOut();
      window.location.reload();
    } catch (error) {
      showToast(error.message);
    }
  });
}

async function initializeAccountNavigation() {
  try {
    const { user } = await getCurrentUser();
    const link = $('#authLink');
    if (!user) return;
    link.textContent = user.role === 'admin' ? 'لوحة الإدارة' : 'حجوزاتي';
    link.href = user.role === 'admin' ? 'frontend/admin/dashboard.php' : 'frontend/account.html';
    $('#logoutBtn').hidden = false;
  } catch (error) {
    console.error('تعذر التحقق من جلسة المستخدم:', error);
  }
}

function initializeMembershipCard() {
  const card = $('#mcard');
  card.addEventListener('mousemove', event => {
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    card.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
  $('#memberJoinBtn').addEventListener('click', () => {
    showToast('أهلاً بك بين الورّاقين! 🎉 سنتواصل معك لإتمام العضوية');
  });
}

initializeCart(findBook);
initializeNavigation();
initializeAccountNavigation();
initializeNewsletter();
initializeBranches().then(branchCount => {
  animateCounter($('#branchCount'), branchCount);
});
observeReveals();
initializeMembershipCard();

initializeCatalog({
  addToCart,
  onBooksLoaded: (books, categoryCount) => {
    animateCounter($('#bookCount'), books.length);
    animateCounter($('#categoryCount'), categoryCount);
    refreshCart(books);
  }
});
