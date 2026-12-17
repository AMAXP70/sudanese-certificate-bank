
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// ===============================
// SUPABASE CONFIGURATION
// ===============================

const SUPABASE_URL =
  "https://sdmvsfwrkjfdmjimkxhv.supabase.co";

// ضع هنا مفتاح Supabase Publishable أو Anon العام
const SUPABASE_KEY = "ضع_المفتاح_العام_هنا";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ===============================
// ELEMENTS
// ===============================

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

// ===============================
// SHOW MESSAGE
// ===============================

function showMessage(message, type = "error") {
  loginMessage.textContent = message;
  loginMessage.className = `auth-message ${type}`;
  loginMessage.hidden = false;
}

// ===============================
// LOGIN
// ===============================

loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  loginMessage.hidden = true;

  if (!email || !password) {
    showMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "جارٍ تسجيل الدخول...";

  try {

    // تسجيل الدخول باستخدام Supabase Auth
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (authError) {
      throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
    }

    const user = authData.user;

    if (!user) {
      throw new Error("تعذر التحقق من الحساب.");
    }

    // ===============================
    // GET USER PROFILE
    // ===============================

    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
      throw new Error(
        "تعذر التحقق من صلاحيات الحساب. يرجى المحاولة لاحقاً."
      );
    }

    if (!profile) {
      throw new Error(
        "الحساب موجود، لكن لم يتم العثور على ملفه في المنصة. تواصل مع الإدارة."
      );
    }

    // ===============================
    // ADMIN
    // ===============================

    if (profile.role === "admin") {

      showMessage("تم تسجيل الدخول بنجاح.", "success");

      window.location.href = "admin-dashboard.html";
      return;
    }

    // ===============================
    // SUPERVISOR / MODERATOR
    // ===============================

    if (
      profile.role === "moderator" ||
      profile.role === "supervisor"
    ) {

      const { data: moderator, error: moderatorError } =
        await supabase
          .from("moderator_accounts")
          .select("id, is_active")
          .eq("id", user.id)
          .maybeSingle();

      if (moderatorError) {
        throw new Error(
          "تعذر التحقق من حالة حساب المشرف."
        );
      }

      if (!moderator || moderator.is_active !== true) {
        throw new Error(
          "حساب المشرف غير نشط. يرجى التواصل مع الإدارة."
        );
      }

      showMessage("تم تسجيل الدخول بنجاح.", "success");

      window.location.href = "supervisor-dashboard.html";
      return;
    }

    // ===============================
    // STUDENT
    // ===============================

    if (profile.role === "student") {

      showMessage("تم تسجيل الدخول بنجاح.", "success");

      window.location.href = "student-dashboard.html";
      return;
    }

    // ===============================
    // UNKNOWN ROLE
    // ===============================

    throw new Error(
      "نوع الحساب غير معروف. يرجى التواصل مع الإدارة."
    );

  } catch (error) {

    showMessage(
      error.message || "حدث خطأ أثناء تسجيل الدخول."
    );

  } finally {

    loginButton.disabled = false;
    loginButton.textContent = "تسجيل الدخول";

  }

});
