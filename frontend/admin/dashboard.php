<?php
require_once __DIR__ . '/../../backend/bootstrap.php';

header('Content-Type: text/html; charset=utf-8');

$user = current_user();
if (!$user || $user['role'] !== 'admin') {
    header('Location: ../login.html?next=admin/dashboard.php', true, 302);
    exit();
}
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#0d2e26">
    <meta name="color-scheme" content="light">
    <title>لوحة الإدارة | الورّاق</title>
    <link rel="icon" type="image/svg+xml" href="../../favicon.svg?v=20261227-1">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../css/base.css?v=20261227-4">
    <link rel="stylesheet" href="../css/components.css?v=20261227-6">
    <link rel="stylesheet" href="../css/admin.css?v=20261227-8">
</head>
<body class="admin-page">
    <p class="admin-loading" id="adminLoading">جارٍ التحقق من صلاحيات الإدارة…</p>
    <div id="adminApp" class="admin-layout" hidden>
        <aside class="admin-sidebar">
            <a class="account-logo" href="../../index.html"><img class="site-logo-icon" src="../../favicon.svg?v=20261227-1" alt=""> الورّاق</a>
            <p id="adminWelcome" class="admin-welcome"></p>
            <nav id="adminNav" class="admin-nav" aria-label="قائمة الإدارة">
                <button class="active" data-tab="dashboard" type="button">الرئيسية</button>
                <button data-tab="books" type="button">إدارة الكتب</button>
                <button data-tab="branches" type="button">إدارة الفروع</button>
                <button data-tab="reservations" type="button">الحجوزات</button>
                <button data-tab="customers" type="button">حسابات القرّاء</button>
                <button data-tab="newsletter" type="button">مشتركو النشرة</button>
            </nav>
            <a class="admin-back" href="../../index.html">العودة إلى المكتبة</a>
            <button class="admin-logout" id="adminLogout" type="button">تسجيل الخروج</button>
        </aside>
        <main class="admin-content">
            <p class="admin-notice" id="adminNotice" role="alert"></p>
            <section id="dashboardSection">
                <h1>لوحة الإدارة</h1>
                <p class="admin-subtitle">ملخص بيانات المكتبة والحجوزات المسجلة.</p>
                <div id="dashboardCards" class="admin-stats"></div>
                <div class="admin-dashboard-grid">
                    <article class="admin-panel">
                        <div class="admin-panel-heading">
                            <div>
                                <h2>الحجوزات خلال آخر 6 أشهر</h2>
                                <p>عدد الحجوزات المسجلة لكل شهر.</p>
                            </div>
                        </div>
                        <div id="reservationChart" class="admin-chart"></div>
                    </article>
                    <article class="admin-panel">
                        <div class="admin-panel-heading">
                            <div>
                                <h2>حالة الحجوزات</h2>
                                <p>توزيع الحجوزات حسب حالتها الحالية.</p>
                            </div>
                        </div>
                        <div id="reservationStatusSummary" class="admin-status-summary"></div>
                    </article>
                </div>
                <section class="admin-panel admin-branches-panel">
                    <div class="admin-panel-heading">
                        <div>
                            <h2>فروع الاستلام</h2>
                            <p>الحجوزات المسجلة وساعات العمل لكل فرع.</p>
                        </div>
                    </div>
                    <div id="adminBranches" class="admin-branches"></div>
                </section>
                <section class="admin-panel admin-recent-panel">
                    <div class="admin-panel-heading">
                        <div>
                            <h2>أحدث الحجوزات</h2>
                            <p>آخر 5 حجوزات وصلت إلى المكتبة.</p>
                        </div>
                    </div>
                    <div class="admin-table-wrap">
                        <table>
                            <thead>
                                <tr><th>الرمز</th><th>القارئ</th><th>الفرع</th><th>تاريخ الطلب</th><th>الإجمالي</th><th>الحالة</th></tr>
                            </thead>
                            <tbody id="recentReservationsTable"></tbody>
                        </table>
                    </div>
                </section>
            </section>
            <section id="booksSection" hidden>
                <div class="admin-section-heading">
                    <div><h1>إدارة الكتب</h1><p class="admin-subtitle">أضف الكتب وعدّل بياناتها أو توفرها.</p></div>
                    <button class="btn btn-green" id="addBookButton" type="button">إضافة كتاب</button>
                </div>
                <div class="admin-form-panel" id="bookFormPanel" hidden>
                    <h2 id="bookFormTitle">إضافة كتاب</h2>
                    <form id="bookForm" class="admin-book-form">
                        <input id="bookId" name="id" type="hidden">
                        <label>عنوان الكتاب<input id="bookTitle" name="title" required maxlength="255"></label>
                        <label>المؤلف<input id="bookAuthor" name="author" required maxlength="255"></label>
                        <label>الفئة<input id="bookCategory" name="category" required maxlength="100"></label>
                        <label>السعر<input id="bookPrice" name="price" type="number" min="1" step="0.01" required></label>
                        <label>السعر السابق<input id="bookOriginalPrice" name="original_price" type="number" min="1" step="0.01"></label>
                        <label>التقييم<input id="bookRating" name="rating" type="number" min="0" max="5" step="0.1" required></label>
                        <label>التوفر
                            <select id="bookAvailability" name="availability">
                                <option value="ok">متاح</option><option value="low">كمية محدودة</option>
                                <option value="pre">حجز مسبق</option><option value="out">غير متوفر</option>
                            </select>
                        </label>
                        <label>لون الغلاف<input id="bookColor" name="color" type="color" required></label>
                        <label>نمط الغلاف
                            <select id="bookPattern" name="pattern">
                                <option value="p-grid">شبكي</option><option value="p-dots">نقاط</option>
                                <option value="p-stripes">خطوط</option><option value="p-rays">أشعة</option>
                            </select>
                        </label>
                        <div class="admin-form-actions">
                            <button class="btn btn-green" type="submit">حفظ</button>
                            <button class="btn btn-ghost" id="cancelBookButton" type="button">إلغاء</button>
                        </div>
                    </form>
                </div>
                <div class="admin-table-wrap"><table><thead><tr><th>الكتاب</th><th>المؤلف</th><th>الفئة</th><th>السعر</th><th>التوفر</th><th>إجراء</th></tr></thead><tbody id="adminBooksTable"></tbody></table></div>
            </section>
            <section id="branchesSection" hidden>
                <div class="admin-section-heading">
                    <div><h1>إدارة الفروع</h1><p class="admin-subtitle">أضف الفروع وعدّل بياناتها أو أوقفها مع الحفاظ على حجوزاتها السابقة.</p></div>
                    <button class="btn btn-green" id="addBranchButton" type="button">إضافة فرع</button>
                </div>
                <div class="admin-form-panel" id="branchFormPanel" hidden>
                    <h2 id="branchFormTitle">إضافة فرع</h2>
                    <form id="branchForm" class="admin-book-form">
                        <input id="branchId" name="id" type="hidden">
                        <label>اسم الفرع<input id="branchName" name="name" required maxlength="100"></label>
                        <label>ساعات العمل<input id="branchHours" name="hours" required maxlength="120" placeholder="يومياً 9ص – 12م"></label>
                        <label>الحالة
                            <select id="branchActive" name="is_active">
                                <option value="1">نشط</option><option value="0">متوقف</option>
                            </select>
                        </label>
                        <div class="admin-form-actions">
                            <button class="btn btn-green" type="submit">حفظ</button>
                            <button class="btn btn-ghost" id="cancelBranchButton" type="button">إلغاء</button>
                        </div>
                    </form>
                </div>
                <div class="admin-table-wrap">
                    <table>
                        <thead><tr><th>الفرع</th><th>ساعات العمل</th><th>الحجوزات</th><th>الحالة</th><th>إجراء</th></tr></thead>
                        <tbody id="adminBranchesTable"></tbody>
                    </table>
                </div>
            </section>
            <section id="reservationsSection" hidden>
                <h1>إدارة الحجوزات</h1><p class="admin-subtitle">راجع بيانات الاستلام وحدّث حالة كل حجز.</p>
                <div class="admin-table-wrap"><table><thead><tr><th>الرمز</th><th>القارئ</th><th>البريد</th><th>الكتب</th><th>الفرع</th><th>التاريخ</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody id="adminReservationsTable"></tbody></table></div>
            </section>
            <section id="customersSection" hidden>
                <h1>حسابات القرّاء</h1><p class="admin-subtitle">قائمة الحسابات المسجلة.</p>
                <div class="admin-table-wrap"><table><thead><tr><th>الاسم</th><th>البريد الإلكتروني</th><th>تاريخ الإنشاء</th></tr></thead><tbody id="adminCustomersTable"></tbody></table></div>
            </section>
            <section id="newsletterSection" hidden>
                <h1>مشتركو النشرة</h1><p class="admin-subtitle">عناوين البريد المسجلة في النشرة البريدية.</p>
                <div class="admin-table-wrap"><table><thead><tr><th>البريد الإلكتروني</th><th>تاريخ الاشتراك</th></tr></thead><tbody id="adminNewsletterTable"></tbody></table></div>
            </section>
        </main>
    </div>
    <div class="toast-wrap" id="toastWrap"></div>
    <script type="module" src="../js/admin.js?v=20261227-9"></script>
</body>
</html>
