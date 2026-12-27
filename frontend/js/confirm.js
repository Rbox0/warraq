export function confirmLogout() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'logout-dialog';
    dialog.setAttribute('aria-labelledby', 'logoutDialogTitle');
    dialog.setAttribute('aria-describedby', 'logoutDialogMessage');
    dialog.innerHTML = `
      <form method="dialog" class="logout-dialog__content">
        <h2 id="logoutDialogTitle">تأكيد تسجيل الخروج</h2>
        <p id="logoutDialogMessage">هل تريد تسجيل الخروج من حسابك؟</p>
        <div class="logout-dialog__actions">
          <button class="btn btn-ghost" value="cancel" autofocus>إلغاء</button>
          <button class="btn btn-green" value="confirm">تسجيل الخروج</button>
        </div>
      </form>
    `;
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'confirm');
      dialog.remove();
    }, { once: true });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close('cancel');
    });

    document.body.appendChild(dialog);
    dialog.showModal();
  });
}
