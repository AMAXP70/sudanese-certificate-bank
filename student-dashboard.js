
import { supabase } from "./supabase.js";

// ===============================
// عناصر الصفحة
// ===============================

const studentName = document.getElementById("studentName");
const subscriptionStatus = document.getElementById("subscriptionStatus");
const logoutBtn = document.getElementById("logoutBtn");
const currentYear = document.getElementById("currentYear");

const subjectsCount = document.getElementById("subjectsCount");
const questionsCount = document.getElementById("questionsCount");
const examsCount = document.getElementById("examsCount");
const progressPercent = document.getElementById("progressPercent");

// ===============================
// أدوات مساعدة
// ===============================

function showDashboard() {
  document.documentElement.classList.remove("auth-checking");
}

function showMessage(element, message) {
  if (element) {
    element.textContent = message;
  }
}

function setStat(element, value) {
  if (element) {
    element.textContent = value;
  }
}

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// ===============================
// التحقق من حساب الطالب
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

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile error:", profileError);
      showDashboard();
      showMessage(studentName, "تعذر تحميل بيانات الطالب");
      return;
    }

    if (!profile || profile.role !== "student") {
      window.location.replace("login.html");
      return;
    }

    showMessage(
      studentName,
      profile.full_name ||
      user.user_metadata?.full_name ||
      "الطالب"
    );

    showDashboard();

    await Promise.all([
      loadStudentStats(profile.id),
      loadSubscription(profile.id)
    ]);

  } catch (error) {
    console.error("Dashboard error:", error);
    showDashboard();
    showMessage(studentName, "حدث خطأ أثناء تحميل بيانات الطالب");
  }
}

// ===============================
// إحصائيات الطالب الحقيقية
// ===============================

async function loadStudentStats(studentId) {
  try {
    const [
      subjectsResult,
      questionsResult,
      answersResult,
      examsResult
    ] = await Promise.all([

      // عدد المواد النشطة
      supabase
        .from("subjects")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),

      // عدد الأسئلة النشطة
      supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),

      // عدد الإجابات الصحيحة فقط
      supabase
        .from("student_answers")
        .select("id", { count: "exact", head: true })
        .eq("student_id", studentId)
        .eq("is_correct", true),

      // عدد الامتحانات التي سلّمها الطالب
      supabase
        .from("exam_attempts")
        .select("id", { count: "exact", head: true })
        .eq("student_id", studentId)
        .not("submitted_at", "is", null)

    ]);

    // عرض عدد المواد
    if (subjectsResult.error) {
      console.error("Subjects error:", subjectsResult.error);
    } else {
      setStat(subjectsCount, subjectsResult.count ?? 0);
    }

    // عرض عدد الإجابات الصحيحة
    if (answersResult.error) {
      console.error("Answers error:", answersResult.error);
    } else {
      setStat(questionsCount, answersResult.count ?? 0);
    }

    // عرض عدد الامتحانات المكتملة
    if (examsResult.error) {
      console.error("Exams error:", examsResult.error);
    } else {
      setStat(examsCount, examsResult.count ?? 0);
    }

    // حساب نسبة التقدم بناءً على الإجابات الصحيحة
    if (questionsResult.error) {
      console.error("Questions error:", questionsResult.error);
    } else if (!questionsResult.count) {
      setStat(progressPercent, "0%");
    } else if (!answersResult.error) {

      const totalQuestions = questionsResult.count;
      const correctAnswers = answersResult.count ?? 0;

      const percentage = Math.min(
        100,
        Math.round((correctAnswers / totalQuestions) * 100)
      );

      setStat(progressPercent, `${percentage}%`);
    }

  } catch (error) {
    console.error("Statistics error:", error);
  }
}

// ===============================
// تحميل الاشتراك
// ===============================

async function loadSubscription(studentId) {
  try {
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("status, trial_started_at, trial_ends_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Subscription error:", error);
      showMessage(subscriptionStatus, "تعذر تحميل بيانات الاشتراك");
      return;
    }

    if (!subscription) {
      showMessage(
        subscriptionStatus,
        "لا يوجد اشتراك مسجل لهذا الحساب حالياً"
      );
      return;
    }

    if (subscription.status === "trial") {
      const endDate = subscription.trial_ends_at;

      if (endDate && new Date(endDate) <= new Date()) {
        showMessage(
          subscriptionStatus,
          "انتهت الفترة التجريبية"
        );
        return;
      }

      const remaining = endDate
        ? Math.ceil(
            (new Date(endDate).getTime() - Date.now()) /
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
    console.error("Subscription error:", error);
    showMessage(subscriptionStatus, "حدث خطأ أثناء تحميل الاشتراك");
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
