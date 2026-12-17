
import { supabase } from "./supabase.js";

const ADMIN_SERVICE = "admin-service";

const $ = (id) => document.getElementById(id);

let currentSubscriptions = [];
let currentStudents = [];

const sectionTitles = {
  overview: "الرئيسية",
  students: "إدارة الطلاب",
  moderators: "إدارة المشرفين",
  subjects: "المواد الدراسية",
  questions: "بنك الأسئلة",
  "previous-exams": "الامتحانات السابقة",
  "mock-exams": "الامتحانات التجريبية",
  subscriptions: "إدارة الاشتراكات",
  announcements: "الإعلانات",
  audit: "سجل النشاط"
};

// ======================================
// أدوات مساعدة
// ======================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("ar", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function showMessage(message) {
  alert(message);
}

function setLoading(id, message = "جارٍ التحميل...") {
  const element = $(id);
  if (!element) return;

  element.innerHTML = `
    <tr>
      <td colspan="8">${escapeHTML(message)}</td>
    </tr>
  `;
}

function setError(id, message) {
  const element = $(id);
  if (!element) return;

  element.innerHTML = `
    <tr>
      <td colspan="8" style="color:#e16b6b">
        ${escapeHTML(message)}
      </td>
    </tr>
  `;
}

// ======================================
// تفاصيل حالة الاشتراك
// ======================================

function getSubscriptionDates(subscription) {
  const isTrial = subscription.status === "trial";

  return {
    start: isTrial
      ? subscription.trial_started_at
      : subscription.created_at,

    end: isTrial
      ? subscription.trial_ends_at
      : subscription.subscription_ends_at
  };
}

function subscriptionState(subscription) {
  const now = Date.now();

  if (subscription.status === "cancelled") {
    return {
      key: "cancelled",
      label: "ملغى"
    };
  }

  if (
    subscription.status === "trial" &&
    subscription.trial_ends_at &&
    new Date(subscription.trial_ends_at).getTime() > now
  ) {
    return {
      key: "trial",
      label: "فترة تجريبية"
    };
  }

  if (
    subscription.status === "active" &&
    subscription.subscription_ends_at &&
    new Date(subscription.subscription_ends_at).getTime() > now
  ) {
    return {
      key: "active",
      label: "نشط"
    };
  }

  return {
    key: "expired",
    label: "منتهي"
  };
}

function getRemainingTime(endDate, state) {
  if (state.key === "cancelled") {
    return {
      text: "الاشتراك ملغى",
      color: "#e0a44d"
    };
  }

  if (!endDate) {
    return {
      text: "لا يوجد تاريخ انتهاء",
      color: "#999"
    };
  }

  const end = new Date(endDate).getTime();

  if (Number.isNaN(end)) {
    return {
      text: "تاريخ غير صالح",
      color: "#999"
    };
  }

  const difference = end - Date.now();

  if (difference <= 0) {
    const elapsed = Math.abs(difference);
    const days = Math.floor(elapsed / 86400000);
    const hours = Math.floor(
      (elapsed % 86400000) / 3600000
    );

    if (days === 0 && hours === 0) {
      return {
        text: "انتهى الاشتراك للتو",
        color: "#e16b6b"
      };
    }

    return {
      text: `انتهى منذ ${days} يوم و${hours} ساعة`,
      color: "#e16b6b"
    };
  }

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor(
    (difference % 86400000) / 3600000
  );

  if (days > 0) {
    return {
      text: `متبقي ${days} يوم و${hours} ساعة`,
      color: "#55bd86"
    };
  }

  if (hours > 0) {
    return {
      text: `متبقي ${hours} ساعة`,
      color: "#e0a44d"
    };
  }

  const minutes = Math.max(
    1,
    Math.floor((difference % 3600000) / 60000)
  );

  return {
    text: `متبقي ${minutes} دقيقة`,
    color: "#e0a44d"
  };
}

// ======================================
// الاتصال بالخدمة الخلفية
// ======================================

async function adminAction(action, payload = {}) {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  const token = sessionData?.session?.access_token;

  if (sessionError || !token) {
    throw new Error("انتهت جلسة الدخول. سجل الدخول مرة أخرى.");
  }

  const { data, error } = await supabase.functions.invoke(
    ADMIN_SERVICE,
    {
      body: {
        action,
        ...payload
      }
    }
  );

  if (error) {
    console.error("Admin service error:", error);

    const serverMessage =
      data?.error ||
      error.message ||
      "تعذر الاتصال بالخدمة.";

    throw new Error(serverMessage);
  }

  if (!data?.success) {
    throw new Error(data?.error || "فشلت العملية.");
  }

  return data.data;
}

// ======================================
// التنقل بين الأقسام
// ======================================

function showSection(sectionId) {
  if (!sectionTitles[sectionId]) return;

  const section = $(sectionId);
  if (!section) return;

  document.querySelectorAll(".admin-section").forEach(item => {
    item.classList.remove("active");
  });

  document.querySelectorAll(".nav-link").forEach(item => {
    item.classList.remove("active");
  });

  section.classList.add("active");

  const activeLink = document.querySelector(
    `.nav-link[data-section="${sectionId}"]`
  );

  if (activeLink) {
    activeLink.classList.add("active");
  }

  $("pageTitle").textContent = sectionTitles[sectionId];

  closeSidebar();

  if (sectionId === "students") loadStudents();
  if (sectionId === "moderators") loadModerators();
  if (sectionId === "subjects") loadSubjects();
  if (sectionId === "questions") loadQuestions();
  if (sectionId === "previous-exams") loadPreviousExams();
  if (sectionId === "mock-exams") loadMockExams();
  if (sectionId === "subscriptions") loadSubscriptions();
  if (sectionId === "announcements") loadAnnouncements();
  if (sectionId === "audit") loadAuditLogs();
}

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    showSection(link.dataset.section);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showSection(button.dataset.go);
  });
});

// ======================================
// القائمة الجانبية
// ======================================

const sidebar = $("adminSidebar");
const overlay = $("sidebarOverlay");

function openSidebar() {
  sidebar?.classList.add("open");
  overlay?.classList.add("show");
}

function closeSidebar() {
  sidebar?.classList.remove("open");
  overlay?.classList.remove("show");
}

$("menuToggle")?.addEventListener("click", () => {
  if (sidebar?.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

overlay?.addEventListener("click", closeSidebar);

// ======================================
// التحقق من المدير
// ======================================

async function verifyAdmin() {
  document.body.style.visibility = "hidden";

  try {
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.replace("login.html");
      return false;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id,full_name,email,role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error("تعذر التحقق من صلاحيات الحساب.");
    }

    if (!profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      window.location.replace("login.html");
      return false;
    }

    $("adminName").textContent =
      profile.full_name || "مدير المنصة";

    document.body.style.visibility = "visible";

    return true;

  } catch (error) {
    console.error(error);

    document.body.style.visibility = "visible";

    document.body.innerHTML = `
      <div style="
        min-height:100vh;
        display:grid;
        place-items:center;
        background:#111;
        color:#fff;
        padding:25px;
        text-align:center;
        direction:rtl;
        font-family:Arial,sans-serif;
      ">
        <div>
          <h2 style="color:#d6ad55">
            تعذر التحقق من الحساب
          </h2>
          <p>${escapeHTML(error.message)}</p>
          <button onclick="location.replace('login.html')"
            style="padding:12px 20px;margin-top:15px">
            العودة لتسجيل الدخول
          </button>
        </div>
      </div>
    `;

    return false;
  }
}

// ======================================
// تسجيل الخروج
// ======================================

$("logoutBtn")?.addEventListener("click", async () => {
  if (!confirm("هل تريد تسجيل الخروج؟")) return;

  const button = $("logoutBtn");
  button.disabled = true;

  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    window.location.replace("login.html");

  } catch (error) {
    console.error(error);
    showMessage("تعذر تسجيل الخروج.");
    button.disabled = false;
  }
});

// ======================================
// تحميل الإحصائيات
// ======================================

async function loadReports() {
  try {
    const [report, students, subscriptions] = await Promise.all([
      adminAction("get_reports"),
      adminAction("list_students"),
      adminAction("list_subscriptions")
    ]);

    currentStudents = Array.isArray(students) ? students : [];

    const studentIds = new Set(
      currentStudents
        .map(student => student.id)
        .filter(Boolean)
    );

    const studentSubscriptions = (
      Array.isArray(subscriptions) ? subscriptions : []
    ).filter(subscription =>
      studentIds.has(subscription.student_id)
    );

    $("totalStudents").textContent =
      report.total_students ?? currentStudents.length;

    $("totalSubjects").textContent =
      report.total_subjects ?? 0;

    $("totalQuestions").textContent =
      report.total_questions ?? 0;

    updateSubscriptionCounts(studentSubscriptions);

  } catch (error) {
    console.error("Reports:", error);
  }
}

// ======================================
// الطلاب
// ======================================

async function loadStudents() {
  setLoading("studentsTableBody");

  try {
    currentStudents = await adminAction("list_students");

    if (!Array.isArray(currentStudents)) {
      currentStudents = [];
    }

    renderStudents(currentStudents);

  } catch (error) {
    console.error(error);
    setError("studentsTableBody", error.message);
  }
}

function renderStudents(students) {
  const body = $("studentsTableBody");
  if (!body) return;

  if (!students?.length) {
    body.innerHTML = `
      <tr><td colspan="5">لا يوجد طلاب حالياً.</td></tr>
    `;
    return;
  }

  body.innerHTML = students.map(student => `
    <tr>
      <td>${escapeHTML(student.full_name)}</td>
      <td>${escapeHTML(student.email)}</td>
      <td>طالب</td>
      <td>${formatDate(student.created_at)}</td>
      <td>${escapeHTML(String(student.id || "").slice(0, 8))}</td>
    </tr>
  `).join("");
}

$("studentSearch")?.addEventListener("input", event => {
  const term = event.target.value.trim().toLowerCase();

  const filtered = currentStudents.filter(student => {
    return (
      String(student.full_name || "").toLowerCase().includes(term) ||
      String(student.email || "").toLowerCase().includes(term)
    );
  });

  renderStudents(filtered);
});

$("refreshStudents")?.addEventListener("click", loadStudents);

// ======================================
// المشرفون
// ======================================

async function loadModerators() {
  setLoading("moderatorsTableBody");

  try {
    const moderators = await adminAction("list_moderators");

    const body = $("moderatorsTableBody");

    if (!moderators?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا يوجد مشرفون حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = moderators.map(moderator => {
      const profile = moderator.profiles || {};
      const permissions = moderator.permissions || [];

      return `
        <tr>
          <td>${escapeHTML(profile.full_name)}</td>
          <td>${escapeHTML(profile.email)}</td>
          <td>${moderator.is_active ? "نشط" : "معطل"}</td>
          <td>${permissions.length}</td>
          <td>${escapeHTML(moderator.id.slice(0, 8))}</td>
        </tr>
      `;
    }).join("");

    $("totalModerators").textContent = moderators.length;

  } catch (error) {
    console.error(error);
    setError("moderatorsTableBody", error.message);
  }
}

// ======================================
// المواد الدراسية
// ======================================

async function loadSubjects() {
  setLoading("subjectsTableBody");

  try {
    const subjects = await adminAction("list_subjects");

    const body = $("subjectsTableBody");

    if (!subjects?.length) {
      body.innerHTML = `
        <tr><td colspan="4">لا توجد مواد دراسية حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = subjects.map(subject => `
      <tr>
        <td>${escapeHTML(subject.name)}</td>
        <td>${escapeHTML(subject.description)}</td>
        <td>${subject.is_active ? "نشطة" : "غير نشطة"}</td>
        <td>${escapeHTML(subject.id.slice(0, 8))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("subjectsTableBody", error.message);
  }
}

// ======================================
// الأسئلة
// ======================================

async function loadQuestions() {
  setLoading("questionsTableBody");

  try {
    const questions = await adminAction("list_questions");

    const body = $("questionsTableBody");

    if (!questions?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا توجد أسئلة حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = questions.map(question => `
      <tr>
        <td>${escapeHTML(question.question_text)}</td>
        <td>${escapeHTML(question.subject_id)}</td>
        <td>${escapeHTML(question.difficulty)}</td>
        <td>${question.is_active ? "نشط" : "غير نشط"}</td>
        <td>${escapeHTML(question.id.slice(0, 8))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("questionsTableBody", error.message);
  }
}

// ======================================
// الامتحانات السابقة
// ======================================

async function loadPreviousExams() {
  setLoading("previousExamsTableBody");

  try {
    const exams = await adminAction("list_previous_exams");

    const body = $("previousExamsTableBody");

    if (!exams?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا توجد امتحانات سابقة حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = exams.map(exam => `
      <tr>
        <td>${escapeHTML(exam.title)}</td>
        <td>${escapeHTML(exam.subject_id)}</td>
        <td>${escapeHTML(exam.exam_year)}</td>
        <td>متاح في التخزين</td>
        <td>${escapeHTML(exam.id.slice(0, 8))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("previousExamsTableBody", error.message);
  }
}

// ======================================
// الامتحانات التجريبية
// ======================================

async function loadMockExams() {
  setLoading("mockExamsTableBody");

  try {
    const exams = await adminAction("list_mock_exams");

    const body = $("mockExamsTableBody");

    if (!exams?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا توجد امتحانات تجريبية حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = exams.map(exam => `
      <tr>
        <td>${escapeHTML(exam.title)}</td>
        <td>${escapeHTML(exam.duration_minutes)} دقيقة</td>
        <td>${escapeHTML(exam.total_marks ?? 0)}</td>
        <td>${exam.is_active ? "نشط" : "غير نشط"}</td>
        <td>${escapeHTML(exam.id.slice(0, 8))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("mockExamsTableBody", error.message);
  }
}

// ======================================
// الاشتراكات
// ======================================

async function loadSubscriptions() {
  setLoading("subscriptionsTableBody");

  try {
    const [subscriptions, students] = await Promise.all([
      adminAction("list_subscriptions"),
      adminAction("list_students")
    ]);

    currentStudents = Array.isArray(students) ? students : [];

    const studentIds = new Set(
      currentStudents
        .map(student => student.id)
        .filter(Boolean)
    );

    currentSubscriptions = (
      Array.isArray(subscriptions) ? subscriptions : []
    ).filter(subscription =>
      studentIds.has(subscription.student_id)
    );

    renderSubscriptions(currentSubscriptions);
    updateSubscriptionCounts(currentSubscriptions);

  } catch (error) {
    console.error(error);
    setError("subscriptionsTableBody", error.message);
  }
}

function updateSubscriptionCounts(subscriptions) {
  let trial = 0;
  let active = 0;
  let expired = 0;

  subscriptions.forEach(subscription => {
    const state = subscriptionState(subscription);

    if (state.key === "trial") trial++;
    if (state.key === "active") active++;
    if (state.key === "expired") expired++;
  });

  if ($("subscriptionActiveCount")) {
    $("subscriptionActiveCount").textContent = active;
  }

  if ($("subscriptionTrialCount")) {
    $("subscriptionTrialCount").textContent = trial;
  }

  if ($("subscriptionExpiredCount")) {
    $("subscriptionExpiredCount").textContent = expired;
  }

  if ($("activeSubscriptions")) {
    $("activeSubscriptions").textContent = active;
  }

  if ($("trialSubscriptions")) {
    $("trialSubscriptions").textContent = trial;
  }

  if ($("expiredSubscriptions")) {
    $("expiredSubscriptions").textContent = expired;
  }
}

function renderSubscriptions(subscriptions) {
  const body = $("subscriptionsTableBody");
  if (!body) return;

  const term = $("subscriptionSearch")?.value
    ?.trim()
    .toLowerCase() || "";

  const filter = $("subscriptionFilter")?.value || "all";

  const filtered = subscriptions.filter(subscription => {
    const profile = subscription.profiles || {};

    const name = String(profile.full_name || "").toLowerCase();
    const email = String(profile.email || "").toLowerCase();

    const state = subscriptionState(subscription);

    const matchesSearch =
      name.includes(term) || email.includes(term);

    const matchesFilter =
      filter === "all" || state.key === filter;

    return matchesSearch && matchesFilter;
  });

  if (!filtered.length) {
    body.innerHTML = `
      <tr><td colspan="5">لا توجد اشتراكات طلاب مطابقة.</td></tr>
    `;
    return;
  }

  body.innerHTML = filtered.map(subscription => {
    const profile = subscription.profiles || {};
    const state = subscriptionState(subscription);
    const dates = getSubscriptionDates(subscription);

    const remaining = getRemainingTime(
      dates.end,
      state
    );

    const startDescription =
      subscription.status === "trial"
        ? "بداية الفترة التجريبية"
        : "تاريخ إنشاء سجل الاشتراك";

    return `
      <tr>
        <td>
          <strong>${escapeHTML(profile.full_name || "طالب")}</strong>
          <br>
          <small>${escapeHTML(profile.email || "")}</small>
        </td>

        <td>
          <strong>${escapeHTML(state.label)}</strong>
        </td>

        <td>
          ${formatDate(dates.start)}
          <br>
          <small style="color:#999">
            ${escapeHTML(startDescription)}
          </small>
        </td>

        <td>
          ${formatDate(dates.end)}
          <br>
          <small style="
            display:inline-block;
            margin-top:5px;
            color:${remaining.color};
            font-weight:600;
          ">
            ${escapeHTML(remaining.text)}
          </small>
        </td>

        <td>
          <button
            class="secondary-btn subscription-action"
            data-action="activate"
            data-student="${escapeHTML(subscription.student_id)}">
            تفعيل 30 يوماً
          </button>

          <button
            class="secondary-btn subscription-action"
            data-action="extend"
            data-student="${escapeHTML(subscription.student_id)}">
            تجديد 30 يوماً
          </button>

          <button
            class="secondary-btn subscription-action"
            data-action="cancel"
            data-student="${escapeHTML(subscription.student_id)}">
            إلغاء
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

$("subscriptionSearch")?.addEventListener("input", () => {
  renderSubscriptions(currentSubscriptions);
});

$("subscriptionFilter")?.addEventListener("change", () => {
  renderSubscriptions(currentSubscriptions);
});

$("refreshSubscriptions")?.addEventListener(
  "click",
  loadSubscriptions
);

// ======================================
// تنفيذ إجراءات الاشتراك
// ======================================

$("subscriptionsTableBody")?.addEventListener(
  "click",
  async event => {
    const button = event.target.closest(
      ".subscription-action"
    );

    if (!button) return;

    const action = button.dataset.action;
    const studentId = button.dataset.student;

    const isStudent = currentStudents.some(
      student => student.id === studentId
    );

    if (!isStudent) {
      showMessage("لا يمكن تنفيذ الاشتراك إلا لحساب طالب.");
      return;
    }

    const messages = {
      activate: "هل تريد تفعيل اشتراك هذا الطالب لمدة 30 يوماً؟",
      extend: "هل تريد تمديد اشتراك هذا الطالب 30 يوماً؟",
      cancel: "هل تريد إلغاء اشتراك هذا الطالب؟"
    };

    if (!messages[action]) return;

    if (!confirm(messages[action])) return;

    button.disabled = true;

    try {
      const actionNames = {
        activate: "activate_subscription",
        extend: "extend_subscription",
        cancel: "cancel_subscription"
      };

      await adminAction(actionNames[action], {
        student_id: studentId,
        days: 30
      });

      showMessage("تم تنفيذ العملية بنجاح.");

      await loadSubscriptions();
      await loadReports();

    } catch (error) {
      console.error(error);
      showMessage(error.message);
      button.disabled = false;
    }
  }
);

// ======================================
// الإعلانات
// ======================================

async function loadAnnouncements() {
  setLoading("announcementsTableBody");

  try {
    const announcements = await adminAction(
      "list_announcements"
    );

    const body = $("announcementsTableBody");

    if (!announcements?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا توجد إعلانات حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = announcements.map(item => `
      <tr>
        <td>${escapeHTML(item.title)}</td>
        <td>${escapeHTML(item.content)}</td>
        <td>${item.is_active ? "نشط" : "غير نشط"}</td>
        <td>${formatDate(item.created_at)}</td>
        <td>${escapeHTML(item.id.slice(0, 8))}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("announcementsTableBody", error.message);
  }
}

// ======================================
// سجل النشاط
// ======================================

async function loadAuditLogs() {
  setLoading("auditTableBody");

  try {
    const logs = await adminAction("list_audit_logs", {
      limit: 100
    });

    const body = $("auditTableBody");

    if (!logs?.length) {
      body.innerHTML = `
        <tr><td colspan="5">لا توجد سجلات حالياً.</td></tr>
      `;
      return;
    }

    body.innerHTML = logs.map(log => `
      <tr>
        <td>${escapeHTML(log.action)}</td>
        <td>${escapeHTML(log.resource)}</td>
        <td>${escapeHTML(log.target_id || "—")}</td>
        <td>${escapeHTML(JSON.stringify(log.details || {}))}</td>
        <td>${formatDate(log.created_at)}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("auditTableBody", error.message);
  }
}

// ======================================
// تشغيل لوحة الإدارة
// ======================================

async function initializeAdminDashboard() {
  const allowed = await verifyAdmin();

  if (!allowed) return;

  showSection("overview");

  await loadReports();
}

initializeAdminDashboard();
