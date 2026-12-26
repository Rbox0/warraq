import { subscribe } from './api.js';
import { showToast } from './ui.js';

export function initializeNewsletter() {
  document.querySelector('#newsForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = form.querySelector('input').value;

    try {
      await subscribe(email);
      showToast('اشتركت في نشرة الورّاق — وصية الجمعة قادمة 📜');
      form.reset();
    } catch (error) {
      console.error('تعذر الاشتراك في النشرة:', error);
      showToast(error.message);
    }
  });
}
