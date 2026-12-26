import { getBranches } from './api.js';
import { $, showToast } from './ui.js';

export async function initializeBranches() {
  const select = $('#branchSel');
  const list = $('#branchList');
  const confirmButton = $('#confirmBtn');

  try {
    const branches = await getBranches();
    if (!Array.isArray(branches) || branches.length === 0) {
      throw new Error('لا توجد فروع استلام مسجلة');
    }

    branches.forEach((branch, index) => {
      const option = document.createElement('option');
      option.value = branch.id;
      option.textContent = branch.name;
      option.selected = index === 0;
      select.appendChild(option);

      const item = document.createElement('li');
      item.className = 'branch';
      const name = document.createElement('b');
      name.textContent = branch.name;
      const hours = document.createElement('span');
      hours.textContent = branch.hours;
      item.append(name, hours);
      list.appendChild(item);
    });

    confirmButton.disabled = false;
    return branches.length;
  } catch (error) {
    console.error('تعذر تحميل فروع الاستلام:', error);
    select.disabled = true;
    showToast(error.message);
    return 0;
  }
}
