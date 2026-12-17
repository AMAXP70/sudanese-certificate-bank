import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// ===============================
// SUPABASE CONFIGURATION
// ===============================

const SUPABASE_URL =
  "https://sdmvsfwrkjfdmjimkxhv.supabase.co";

// استخدم المفتاح العام Publishable أو anon
const SUPABASE_KEY = "ضع_المفتاح_العام_هنا";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ===============================
// ELEMENTS
// ===============================

const signupForm = document.getElementById("signupForm");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const signupButton = document.getElementById("signupButton");
const signupMessage = document.getElementById("signupMessage");

// ===============================
// MESSAGE
// ===============================

function showMessage(message, type = "error") {
  signupMessage.textContent = message;
  signupMessage.className = `auth-message ${type}`;
  signupMessage.hidden = false;
}

// ===============================
// SIGNUP
// ===============================

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  signupMessage.hidden = true;

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!fullName || !email || !password || !confirmPassword) {
    showMessage("يرجى تعبئة جميع الحقول.");
    return;
  }

  if (password.length < 8) {
    showMessage("يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("كلمتا المرور غير متطابقتين.");
    return;
  }

  signupButton.disabled = true;
  signupButton.textContent = "جارٍ إنشاء الحساب...";

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) {
      throw error;
    }

    if (!data.user) {
      throw new Error("لم يتم إنشاء الحساب. حاول مرة أخرى.");
    }

    if (data.session) {
      showMessage(
        "تم إنشاء الحساب بنجاح. جارٍ تحويلك إلى لوحة الطالب...",
        "success"
      );

      window.location.href = "student-dashboard.html";
      return;
    }

    showMessage(
      "تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. أكد بريدك ثم سجّل الدخول.",
      "success"
    );

    signupForm.reset();

  } catch (error) {
    console.error("Signup error:", error);

    showMessage(
      error.message || "حدث خطأ أثناء إنشاء الحساب."
    );

  } finally {
    signupButton.disabled = false;
    signupButton.textContent = "إنشاء الحساب";
  }
});
