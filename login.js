
import { supabase } from "./supabase.js";

// =====================================
// ELEMENTS
// =====================================

const authForm = document.getElementById("authForm");

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const authTabs = document.querySelector(".auth-tabs");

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

const emailGroup = emailInput.closest(".form-group");

const authButton = document.getElementById("authButton");
const authMessage = document.getElementById("authMessage");

// Resend confirmation elements
const resendConfirmationGroup =
  document.getElementById("resendConfirmationGroup");

const resendConfirmationButton =
  document.getElementById("resendConfirmationButton");

let currentMode = "login";

// =====================================
// RESEND CONFIRMATION VARIABLES
// =====================================

let pendingConfirmationEmail = "";
let resendCooldown = 0;
let resendTimer = null;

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
// RESEND CONFIRMATION HELPERS
// =====================================

function hideResendConfirmation() {
  if (resendConfirmationGroup) {
    resendConfirmationGroup.hidden = true;
  }
}

function showResendConfirmation() {
  if (!resendConfirmationGroup || !resendConfirmationButton) {
    console.error(
      "Resend confirmation button elements were not found in login.html."
    );
    return;
  }

  resendConfirmationGroup.hidden = false;
  resendConfirmationButton.disabled = resendCooldown > 0;

  if (resendCooldown > 0) {
    resendConfirmationButton.textContent =
      `إعادة الإرسال بعد ${resendCooldown} ثانية`;
  } else {
    resendConfirmationButton.textContent =
      "إعادة إرسال رسالة التأكيد";
  }
}

function startResendCooldown() {
  if (resendTimer) {
    clearInterval(resendTimer);
  }

  resendCooldown = 60;

  showResendConfirmation();

  resendTimer = setInterval(() => {
    resendCooldown--;

    if (resendCooldown <= 0) {
      clearInterval(resendTimer);
      resendTimer = null;
      resendCooldown = 0;

      if (resendConfirmationButton) {
        resendConfirmationButton.disabled = false;
        resendConfirmationButton.textContent =
          "إعادة إرسال رسالة التأكيد";
      }

      return;
    }

    if (resendConfirmationButton) {
      resendConfirmationButton.textContent =
        `إعادة الإرسال بعد ${resendCooldown} ثانية`;
    }
  }, 1000);
}

// =====================================
// RESEND CONFIRMATION EMAIL
// =====================================

if (resendConfirmationButton) {
  resendConfirmationButton.addEventListener("click", async () => {
    if (!pendingConfirmationEmail) {
      showMessage(
        "لم يتم العثور على البريد الإلكتروني. يرجى إنشاء الحساب مرة أخرى أو تسجيل الدخول.",
        "error"
      );
      return;
    }

    if (resendCooldown > 0) {
      return;
    }

    resendConfirmationButton.disabled = true;
    resendConfirmationButton.textContent = "جارٍ إرسال الرسالة...";

    // Start cooldown to prevent repeated requests
    startResendCooldown();

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingConfirmationEmail
      });

      if (error) throw error;

      showMessage(
        "تم طلب إعادة إرسال رسالة التأكيد بنجاح. تحقق من صندوق الوارد ومجلد Spam / Junk.",
        "success"
      );

    } catch (error) {
      console.error("Resend confirmation error:", error);

      showMessage(
        error.message ||
          "تعذر إعادة إرسال رسالة التأكيد. يرجى المحاولة لاحقاً.",
        "error"
      );
    }
  });
}

// =====================================
// SWITCH AUTH MODE
// =====================================

function switchMode(mode) {
  currentMode = mode;
  clearMessage();

  hideResendConfirmation();

  const isSignup = mode === "signup";

  if (authTabs) authTabs.hidden = false;
  if (emailGroup) emailGroup.hidden = false;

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
// MODERATOR INVITATION MODE
// =====================================

function isInvitationCallback() {
  const hashParams = new URLSearchParams(
    window.location.hash.replace(/^#/, "")
  );

  const queryParams = new URLSearchParams(
    window.location.search
  );

  return (
    hashParams.get("type") === "invite" ||
    queryParams.get("type") === "invite"
  );
}

function activateInvitationMode(user) {
  currentMode = "invite";

  clearMessage();
  hideResendConfirmation();

  if (authTabs) authTabs.hidden = true;
  if (emailGroup) emailGroup.hidden = true;

  nameGroup.hidden = true;
  confirmPasswordGroup.hidden = false;

  if (forgotPasswordGroup) {
    forgotPasswordGroup.hidden = true;
  }

  fullNameInput.required = false;
  confirmPasswordInput.required = true;

  emailInput.value = user.email || "";

  passwordInput.value = "";
  confirmPasswordInput.value = "";

  passwordInput.autocomplete = "new-password";

  const passwordLabel = document.querySelector(
    'label[for="password"]'
  );

  if (passwordLabel) {
    passwordLabel.textContent = "كلمة المرور الجديدة";
  }

  authTitle.textContent = "إكمال دعوة المشرف";

  authDescription.textContent =
    "اختر كلمة مرور جديدة لإكمال تفعيل حسابك.";

  authButton.textContent = "تفعيل الحساب";
}

// =====================================
// COMPLETE MODERATOR INVITATION
// =====================================

async function completeInvitation() {
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!password || !confirmPassword) {
    throw new Error("يرجى إدخال كلمة المرور وتأكيدها.");
  }

  if (password.length < 8) {
    throw new Error("كلمة المرور يجب ألا تقل عن 8 أحرف.");
  }

  if (password !== confirmPassword) {
    throw new Error("كلمتا المرور غير متطابقتين.");
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !sessionData.session) {
    throw new Error(
      "جلسة الدعوة غير صالحة أو انتهت صلاحيتها. اطلب من الإدارة إرسال دعوة جديدة."
    );
  }

  const { data, error } = await supabase.auth.updateUser({
    password
  });

  if (error) {
    throw new Error(
      error.message || "تعذر تفعيل الحساب."
    );
  }

  if (!data.user) {
    throw new Error("تعذر التحقق من حساب المشرف.");
  }

  showMessage(
    "تم تفعيل كلمة المرور بنجاح. جارٍ فتح لوحة المشرف...",
    "success"
  );

  await redirectByRole(data.user);
}

// =====================================
// PASSWORD RECOVERY
// =====================================

if (forgotPasswordLink) {
  forgotPasswordLink.addEventListener("click", async (event) => {
    event.preventDefault();
    clearMessage();

    const email = emailInput.value.trim().toLowerCase();

    if (!email) {
      showMessage("يرجى إدخال البريد الإلكتروني أولاً.");
      emailInput.focus();
      return;
    }

    forgotPasswordLink.style.pointerEvents = "none";
    forgotPasswordLink.style.opacity = "0.5";

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo:
            `${window.location.origin}/reset-password.html`
        });

      if (error) throw error;

      showMessage(
        "إذا كان البريد مسجلاً، فستصلك رسالة لاستعادة كلمة المرور. تحقق من صندوق الوارد والبريد غير المرغوب فيه.",
        "success"
      );

    } catch (error) {
      console.error("Password recovery error:", error);

      showMessage(
        error.message || "تعذر إرسال رسالة الاستعادة."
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
    throw new Error(
      "يرجى إدخال البريد الإلكتروني وكلمة المرور."
    );
  }

  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password
    });

  if (error) {
    throw new Error(
      "البريد الإلكتروني أو كلمة المرور غير صحيحة."
    );
  }

  if (!data.user) {
    throw new Error("تعذر التحقق من الحساب.");
  }

  await redirectByRole(data.user);
}

// =====================================
// STUDENT SIGNUP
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

  if (error) throw error;

  if (!data.user) {
    throw new Error("تعذر إنشاء الحساب.");
  }

  if (!data.session) {
    // Keep the email for the resend button
    pendingConfirmationEmail = email;

    authForm.reset();
    switchMode("login");

    // Restore email so the student can log in later
    emailInput.value = pendingConfirmationEmail;

    showMessage(
      "تم إنشاء حسابك بنجاح! أرسلنا رسالة تأكيد إلى بريدك الإلكتروني. لم تجدها؟ تحقق من مجلد Spam / Junk (البريد غير المرغوب فيه).",
      "success"
    );

    showResendConfirmation();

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
    currentMode === "invite"
      ? "جارٍ تفعيل الحساب..."
      : currentMode === "signup"
        ? "جارٍ إنشاء الحساب..."
        : "جارٍ تسجيل الدخول...";

  try {
    if (currentMode === "invite") {
      await completeInvitation();
    } else if (currentMode === "signup") {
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
      currentMode === "invite"
        ? "تفعيل الحساب"
        : currentMode === "signup"
          ? "إنشاء الحساب"
          : "تسجيل الدخول";
  }
});

// =====================================
// INITIALIZATION
// =====================================

switchMode("login");

async function initializeAuthPage() {
  if (!isInvitationCallback()) return;

  try {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
      showMessage(
        "رابط الدعوة غير صالح أو انتهت صلاحيته. يرجى طلب دعوة جديدة من الإدارة."
      );
      return;
    }

    activateInvitationMode(data.session.user);

  } catch (error) {
    console.error("Invitation initialization error:", error);

    showMessage(
      "تعذر فتح دعوة المشرف. يرجى المحاولة مرة أخرى."
    );
  }
}

initializeAuthPage();
