<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <title>إنشاء حساب | بنك الشهادة السودانية</title>

  <link rel="stylesheet" href="index.css">
  <link rel="stylesheet" href="login.css">
</head>

<body>

  <main class="auth-page">

    <section class="auth-card">

      <a href="index.html" class="auth-logo">
        بنك الشهادة السودانية
      </a>

      <div class="auth-heading">
        <h1>إنشاء حساب طالب</h1>
        <p>أنشئ حسابك وابدأ رحلة الاستعداد للامتحانات.</p>
      </div>

      <form id="signupForm">

        <div class="form-group">
          <label for="fullName">الاسم الكامل</label>
          <input
            type="text"
            id="fullName"
            name="fullName"
            placeholder="أدخل اسمك الكامل"
            autocomplete="name"
            required
          >
        </div>

        <div class="form-group">
          <label for="email">البريد الإلكتروني</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="example@email.com"
            autocomplete="email"
            required
          >
        </div>

        <div class="form-group">
          <label for="password">كلمة المرور</label>
          <input
            type="password"
            id="password"
            name="password"
            placeholder="أدخل كلمة المرور"
            autocomplete="new-password"
            minlength="8"
            required
          >
        </div>

        <div class="form-group">
          <label for="confirmPassword">تأكيد كلمة المرور</label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            placeholder="أعد كتابة كلمة المرور"
            autocomplete="new-password"
            minlength="8"
            required
          >
        </div>

        <button
          type="submit"
          id="signupButton"
          class="auth-button"
        >
          إنشاء الحساب
        </button>

        <p
          id="signupMessage"
          class="auth-message"
          role="status"
          aria-live="polite"
          hidden
        ></p>

      </form>

      <div class="auth-footer">
        <p>
          لديك حساب بالفعل؟
          <a href="login.html">تسجيل الدخول</a>
        </p>

        <a href="index.html" class="back-home">
          العودة إلى الصفحة الرئيسية
        </a>
      </div>

    </section>

  </main>

  <script type="module" src="signup.js"></script>

</body>
</html>
