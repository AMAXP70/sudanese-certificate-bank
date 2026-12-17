
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// =====================================
// SUPABASE CONFIGURATION
// =====================================

const SUPABASE_URL =
  "https://sdmvsfwrkjfdmjimkxhv.supabase.co";

// ضع المفتاح العام Publishable أو anon هنا
const SUPABASE_KEY = "ضع_المفتاح_العام_هنا";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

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

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput =
  document.getElementById("confirmPassword");

const authButton = document.getElementById("authButton");
const authMessage = document.getElementById("authMessage");

// =====================================
// CURRENT MODE
// =====================================

let currentMode = "login";

// =====================================
// MESSAGE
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
// SWITCH BETWEEN LOGIN AND SIGNUP
// =====================================

function switchMode(mode) {
  currentMode = mode;
  clearMessage();

  const isSignup = mode === "signup";

  loginTab.classList.toggle("active", !isSignup);
  signupTab.classList.toggle("active", isSignup);

  nameGroup.hidden = !isSignup;
  confirmPasswordGroup.hidden = !isSignup;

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

loginTab.addEventListener("click", () => {
  switchMode("login");
});

signupTab.addEventListener("click", () => {
  switchMode("signup");
});

// =====================================
// GET PROFILE AND REDIRECT BY ROLE
// =====================================

async function redirectByRole(user) {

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
      "لم يتم العثور على ملف الحساب في المنصة. يرجى التواصل مع الإدارة."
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
      throw new Error(
        "تعذر التحقق من حالة حساب المشرف."
      );
    }

    if (!moderator || moderator.is_active !== true) {
      throw new Error(
        "حساب المشرف غير نشط. يرجى التواصل مع الإدارة."
      );
    }

    window.location.href = "supervisor-dashboard.html";
    return;
  }

  if (profile.role === "student") {
    window.location.href = "student-dashboard.html";
    return;
  }

  throw new Error(
    "نوع الحساب غير معروف. يرجى التواصل مع الإدارة."
  );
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

  showMessage("تم تسجيل الدخول بنجاح.", "success");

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
    throw new Error(
      "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل."
    );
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
    showMessage(
      "تم إنشاء الحساب. يرجى تأكيد بريدك الإلكتروني من الرسالة المرسلة إليك، ثم تسجيل الدخول.",
      "success"
    );

    authForm.reset();
    switchMode("login");
    return;
  }

  // التحقق من وجود ملف الطالب قبل تحويله
  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", data.user.id)
      .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();

    throw new Error(
      "تم إنشاء حساب الدخول، لكن ملف الطالب لم يُنشأ في قاعدة البيانات. يرجى مراجعة الإدارة قبل المحاولة مرة أخرى."
    );
  }

  if (profile.role !== "student") {
    await supabase.auth.signOut();

    throw new Error(
      "تعذر إكمال تسجيل الطالب. يرجى التواصل مع الإدارة."
    );
  }

  showMessage("تم إنشاء الحساب بنجاح.", "success");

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
