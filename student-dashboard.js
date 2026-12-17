
import { supabase } from "./supabase.js";

// ===============================
// عناصر الصفحة
// ===============================

const studentName = document.getElementById("studentName");
const subscriptionStatus = document.getElementById("subscriptionStatus");
const logoutBtn = document.getElementById("logoutBtn");
const currentYear = document.getElementById("currentYear");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// ===============================
// رسائل الصفحة
// ===============================

function showMessage(element, message) {
  if (element) {
    element.textContent = message;
  }
}

// ===============================
// التحقق من تسجيل الدخول
// ===============================

async function checkStudent() {
  try {
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.replace("login.html");
      return;
    }

    // ===============================
    // تحميل بيانات الطالب
    // ===============================

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile error:", profileError);
      showMessage(studentName, "تعذر تحميل بيانات الطالب");
      return;
    }

    if (!profile) {
      showMessage(studentName, "لم يتم العثور على ملف الطالب");
      return;
    }

    // منع دخول الحسابات غير الطلاب
    if (profile.role !== "student") {
      window.location.replace("login.html");
      return;
    }

    showMessage(
      studentName,
      profile.full_name || user.user_metadata?.full_name || "الطالب"
    );

    // ===============================
    // تحميل الاشتراك
    // ===============================

    await loadSubscription(profile.id);

  } catch (error) {
    console.error("Dashboard error:", error);
    showMessage(studentName, "حدث خطأ أثناء تحميل لوحة الطالب");
  }
}

// ===============================
// حالة الاشتراك
// ===============================

async function loadSubscription(studentId) {
  try {
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("status, trial_started_at, trial_ends_at, subscription_ends_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Subscription error:", error);
      showMessage(
        subscriptionStatus,
        "تعذر تحميل بيانات الاشتراك"
      );
      return;
    }

    if (!subscription) {
      showMessage(
        subscriptionStatus,
        "لا يوجد اشتراك مسجل لهذا الحساب حالياً"
      );
      return;
    }

    const now = new Date();
    let endDate = null;

    if (subscription.status === "trial") {
      endDate = subscription.trial_ends_at;
    } else {
      endDate = subscription.subscription_ends_at;
    }

    if (endDate && new Date(endDate) <= now) {
      showMessage(
        subscriptionStatus,
        "انتهت الفترة التجريبية أو صلاحية الاشتراك"
      );
      return;
    }

    if (subscription.status === "trial") {
      const remaining = endDate
        ? Math.ceil(
            (new Date(endDate).getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24)
          )
        : null;

      showMessage(
        subscriptionStatus,
        remaining === null
          ? "اشتراك تجريبي"
          : `اشتراك تجريبي — متبقي ${remaining} يوم`
      );

      return;
    }

    if (subscription.status === "active") {
      showMessage(subscriptionStatus, "اشتراك نشط");
      return;
    }

    showMessage(
      subscriptionStatus,
      `حالة الاشتراك: ${subscription.status}`
    );

  } catch (error) {
    console.error("Subscription loading error:", error);
    showMessage(
      subscriptionStatus,
      "حدث خطأ أثناء تحميل الاشتراك"
    );
  }
}

// ===============================
// تسجيل الخروج
// ===============================

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = "جارٍ تسجيل الخروج...";

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      window.location.replace("login.html");

    } catch (error) {
      console.error("Logout error:", error);

      logoutBtn.disabled = false;
      logoutBtn.textContent = "تسجيل الخروج";

      alert("تعذر تسجيل الخروج. حاول مرة أخرى.");
    }
  });
}

// ===============================
// تشغيل لوحة الطالب
// ===============================

checkStudent();
