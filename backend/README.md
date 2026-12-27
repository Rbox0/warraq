# إعداد حساب المدير

1. استورد `database.sql` إلى MySQL؛ ينشئ الجداول ويحدّث المخطط الحالي مع الإبقاء على بيانات الحجوزات.
2. من PowerShell في مجلد المشروع، أنشئ حساب المدير الأول. أدخل كلمة مرور من 14 إلى 72 بايتاً عند الطلب؛ لن تظهر أثناء الكتابة:

```powershell
$env:WARRAQ_ADMIN_EMAIL = 'admin@example.com'
$env:WARRAQ_ADMIN_NAME = 'مدير المكتبة'
$securePassword = Read-Host 'كلمة مرور المدير (14 حرفاً على الأقل)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:WARRAQ_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    php backend\cli\create_admin.php
} finally {
    Remove-Item Env:\WARRAQ_ADMIN_EMAIL, Env:\WARRAQ_ADMIN_NAME, Env:\WARRAQ_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}
```

3. شغّل Apache وMySQL في WAMP وافتح `http://localhost/warraq/` للمكتبة، أو `http://localhost/warraq/frontend/login.html` لتسجيل الدخول. توجد صفحة المكتبة الرئيسية في ملف `index.html` واحد في جذر المشروع، وتتحقق صفحة الإدارة `frontend/admin/dashboard.php` من جلسة المدير على الخادم قبل عرضها. لا تفتح ملفات HTML مباشرة باستخدام `file://` لأن PHP والجلسات يحتاجان خادماً. بعد تسجيل الدخول يفتح حساب المدير لوحة الإدارة، بينما ينشئ نموذج التسجيل العام حسابات قرّاء فقط.

تعرض لوحة الإدارة إحصاءات المكتبة، وتدير الكتب والحجوزات وحسابات القراء ومشتركي النشرة. استخدم `DB_HOST` و`DB_NAME` و`DB_USER` و`DB_PASS` كمتغيرات بيئة لإعداد اتصال MySQL مختلف.
