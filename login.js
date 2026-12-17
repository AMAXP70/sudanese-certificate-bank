
import { supabase } from "./supabase.js";

// =====================================
// ELEMENTS
// =====================================

const authForm = document.getElementById("authForm");

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");

const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");

const nameGroup = document.getElementById("nameGroup");
const confirmPasswordGroup =
  document.getElementById("confirmPasswordGroup");

const forgotPasswordGroup =
  document.getElementById("forgotPasswordGroup");

const forgotPasswordLink =
  document.getElementById("forgotPasswordLink");

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput =
  document.getElementById("confirmPassword");

const authButton = document.getElementById("authButton");
const authMessage = document.getElementById("authMessage");

let currentMode = "login";

// =====================================
// MESSAGES
// =====================================

function showMessage(message, type = "error") {
  authMessage.textContent = message;
  authMessage.className = `auth-message ${type}`;
  authMessage.hidden = false;
}

function clearMessage() {
  authMessage.hidden = true;
  authMessage.textContent = "";
}

// =====================================
// SWITCH AUTH MODE
// =====================================

function switchMode(mode) {
  currentMode = mode;
  clearMessage();

  const isSignup = mode === "signup";

  loginTab.classList.toggle("active", !isSignup);
  signupTab.classList.toggle("active", isSignup);

  nameGroup.hidden = !isSignup;
  confirmPasswordGroup.hidden = !isSignup;

  if (forgotPasswordGroup) {
    forgotPasswordGroup.hidden = isSignup;
  }

  fullNameInput.required = isSignup;
  confirmPasswordInput.required = isSignup;

  passwordInput.autocomplete = isSignup
    ? "new-password"
    : "current-password";

  authTitle.textContent = isSignup
    ? "إنشاء حساب طالب"
    : "مرحباً بعودتك!";

  authDescription.textContent = isSignup
    ? "أنشئ حسابك وابدأ رحلة الاستعداد للامتحانات."
    : "سجّل الدخول لمتابعة رحلتك الدراسية.";

  authButton.textContent = isSignup
    ? "إنشاء الحساب"
    : "تسجيل الدخول";
}

loginTab.addEventListener("click", () => switchMode("login"));
signupTab.addEventListener("click", () => switchMode("signup"));

// =====================================
// PASSWORD RECOVERY
// =====================================

if (forgotPasswordLink) {
  forgotPasswordLink.addEventListener("click", async (event) => {
    event.preventDefault();
    clearMessage();

    const email = emailInput.value.trim().toLowerCase();

    if (!email) {
      showMessage(
        "يرجى إدخال البريد الإلكتروني أولاً."
      );
      emailInput.focus();
      return;
    }

    forgotPasswordLink.style.pointerEvents = "none";
    forgotPasswordLink.style.opacity = "0.5";

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password.html`
        });

      if (error) {
        throw error;
      }

      showMessage(
        "إذا كان البريد مسجلاً، فستصلك رسالة لاستعادة كلمة المرور. تحقق من صندوق الوارد والبريد غير المرغوب فيه.",
        "success"
      );

    } catch (error) {
      console.error("Password recovery error:", error);

      showMessage(
        error.message || "تعذر إرسال رسالة الاستعادة. حاول مرة أخرى."
      );

    } finally {
      forgotPasswordLink.style.pointerEvents = "";
      forgotPasswordLink.style.opacity = "";
    }
  });
}

// =====================================
// REDIRECT BY ACCOUNT ROLE
// =====================================

async function redirectByRole(user) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("تعذر التحقق من بيانات الحساب.");
  }

  if (!profile) {
    throw new Error(
      "لم يتم العثور على ملف الحساب. يرجى التواصل مع الإدارة."
    );
  }

  if (profile.role === "admin") {
    window.location.href = "admin-dashboard.html";
    return;
  }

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
      throw new Error("تعذر التحقق من حالة حساب المشرف.");
    }

    if (!moderator || moderator.is_active !== true) {
      throw new Error("حساب المشرف غير نشط.");
    }

    window.location.href = "supervisor-dashboard.html";
    return;
  }

  if (profile.role === "student") {
    window.location.href = "student-dashboard.html";
    return;
  }

  throw new Error("نوع الحساب غير معروف.");
}

// =====================================
// LOGIN
// =====================================

async function login() {
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  }

  if (!data.user) {
    throw new Error("تعذر التحقق من الحساب.");
  }

  await redirectByRole(data.user);
}

// =====================================
// SIGNUP
// =====================================

async function signup() {
  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!fullName || !email || !password || !confirmPassword) {
    throw new Error("يرجى تعبئة جميع الحقول.");
  }

  if (password.length < 8) {
    throw new Error("كلمة المرور يجب ألا تقل عن 8 أحرف.");
  }

  if (password !== confirmPassword) {
    throw new Error("كلمتا المرور غير متطابقتين.");
  }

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
    throw new Error("تعذر إنشاء الحساب.");
  }

  if (!data.session) {
    authForm.reset();
    switchMode("login");

    showMessage(
      "تم إنشاء الحساب. يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول.",
      "success"
    );

    return;
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", data.user.id)
      .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();

    throw new Error(
      "تم إنشاء حساب الدخول، لكن لم يتم العثور على ملف الطالب. يرجى مراجعة الإدارة."
    );
  }

  if (profile.role !== "student") {
    await supabase.auth.signOut();

    throw new Error("تعذر إكمال تسجيل الطالب.");
  }

  window.location.href = "student-dashboard.html";
}

// =====================================
// FORM SUBMISSION
// =====================================

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();

  authButton.disabled = true;

  authButton.textContent =
    currentMode === "signup"
      ? "جارٍ إنشاء الحساب..."
      : "جارٍ تسجيل الدخول...";

  try {
    if (currentMode === "signup") {
      await signup();
    } else {
      await login();
    }
  } catch (error) {
    console.error("Authentication error:", error);

    showMessage(
      error.message || "حدث خطأ غير متوقع."
    );
  } finally {
    authButton.disabled = false;

    authButton.textContent =
      currentMode === "signup"
        ? "إنشاء الحساب"
        : "تسجيل الدخول";
  }
});

// =====================================
// INITIAL MODE
// =====================================

switchMode("login");
