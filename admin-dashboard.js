import { supabase } from "./supabase.js";

const ADMIN_SERVICE = "admin-service";
const MODERATOR_SERVICE = "moderator-list";
const $ = id => document.getElementById(id);

let currentSubscriptions = [];
let currentStudents = [];
let currentModerators = [];
let currentSubjects = [];
let currentQuestions = [];
let currentPreviousExams = [];
let currentMockExams = [];
let currentAnnouncements = [];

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
  element.innerHTML = `<tr><td colspan="8">${escapeHTML(message)}</td></tr>`;
}

function setError(id, message) {
  const element = $(id);
  if (!element) return;

  element.innerHTML = `
    <tr><td colspan="8" style="color:#e16b6b">
      ${escapeHTML(message)}
    </td></tr>
  `;
}

function setValue(id, value) {
  const element = $(id);
  if (element) element.value = value ?? "";
}

function setChecked(id, value) {
  const element = $(id);
  if (element) element.checked = Boolean(value);
}

function openModal(id) {
  const modal = $(id);

  if (!modal) {
    showMessage("لم يتم العثور على نافذة النموذج: " + id);
    return;
  }

  modal.hidden = false;
  modal.removeAttribute("hidden");
  modal.classList.add("active", "show");
  modal.style.display = "flex";
}

function closeModal(id) {
  const modal = $(id);
  if (!modal) return;

  modal.classList.remove("active", "show");
  modal.style.display = "none";
  modal.hidden = true;
}

function closeAllModals() {
  document.querySelectorAll(".admin-modal, .modal").forEach(modal => {
    modal.classList.remove("active", "show");
    modal.style.display = "none";
    modal.hidden = true;
  });
}

function resetForm(formId, idField) {
  const form = $(formId);
  if (form) form.reset();
  if (idField) setValue(idField, "");
}

function setButtonLoading(button, loading, originalText = "حفظ") {
  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = "جارٍ الحفظ...";
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || originalText;
  }
}

async function runForm(button, callback) {
  setButtonLoading(button, true);

  try {
    await callback();
  } catch (error) {
    console.error(error);
    showMessage(error.message || "حدث خطأ أثناء تنفيذ العملية.");
  } finally {
    setButtonLoading(button, false);
  }
}

function readFileBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);

    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.split(",")[1] || "");
    };

    reader.onerror = () => reject(new Error("تعذر قراءة الملف."));
    reader.readAsDataURL(file);
  });
}

function populateSelect(id, items, valueKey, labelKey, placeholder) {
  const select = $(id);
  if (!select) return;

  const oldValue = select.value;

  select.innerHTML = `
    <option value="">${escapeHTML(placeholder || "اختر")}</option>
    ${items.map(item => `
      <option value="${escapeHTML(item[valueKey])}">
        ${escapeHTML(item[labelKey])}
      </option>
    `).join("")}
  `;

  if (oldValue) select.value = oldValue;
}

function actionButtons(type, id) {
  return `
    <button type="button" class="secondary-btn"
      data-edit="${type}" data-id="${escapeHTML(id)}">تعديل</button>
    <button type="button" class="secondary-btn"
      data-delete="${type}" data-id="${escapeHTML(id)}">حذف</button>
  `;
}

// ======================================
// الاتصال بالخدمة الخلفية
// ======================================

async function adminAction(action, payload = {}) {
  const {
    data: sessionData,
    error: sessionError
  } = await supabase.auth.getSession();

  const token = sessionData?.session?.access_token;

  if (sessionError || !token) {
    throw new Error("انتهت جلسة الدخول. سجل الدخول مرة أخرى.");
  }

  const { data, error } = await supabase.functions.invoke(
    ADMIN_SERVICE,
    { body: { action, ...payload } }
  );

  if (error) {
    console.error("Admin service error:", error);
    let serverMessage = data?.error || error.message;

    try {
      if (error.context?.json) {
        const details = await error.context.json();
        serverMessage = details.error || details.message || serverMessage;
      }
    } catch (_) {}

    throw new Error(serverMessage || "تعذر الاتصال بالخدمة.");
  }

  if (!data?.success) {
    throw new Error(data?.error || "فشلت العملية.");
  }

  return data.data;
}
async function moderatorList() {
  const { data, error } = await supabase.functions.invoke(
    MODERATOR_SERVICE,
    { body: {} }
  );

  if (error) {
    console.error("Moderator list error:", error);

    let message = error.message;

    try {
      if (error.context?.json) {
        const details = await error.context.json();
        message = details.error || details.message || message;
      }
    } catch (_) {}

    throw new Error(message || "تعذر تحميل قائمة المشرفين.");
  }

  if (!data?.success) {
    throw new Error(data?.error || "تعذر تحميل قائمة المشرفين.");
  }

  return Array.isArray(data.moderators)
    ? data.moderators
    : [];
}
// ======================================
// الاشتراكات
// ======================================

function getSubscriptionDates(subscription) {
  const isTrial = subscription.status === "trial";

  return {
    start: isTrial ? subscription.trial_started_at : subscription.created_at,
    end: isTrial ? subscription.trial_ends_at : subscription.subscription_ends_at
  };
}

function subscriptionState(subscription) {
  const now = Date.now();

  if (subscription.status === "cancelled") {
    return { key: "cancelled", label: "ملغى" };
  }

  if (
    subscription.status === "trial" &&
    subscription.trial_ends_at &&
    new Date(subscription.trial_ends_at).getTime() > now
  ) {
    return { key: "trial", label: "فترة تجريبية" };
  }

  if (
    subscription.status === "active" &&
    subscription.subscription_ends_at &&
    new Date(subscription.subscription_ends_at).getTime() > now
  ) {
    return { key: "active", label: "نشط" };
  }

  return { key: "expired", label: "منتهي" };
}

function getRemainingTime(endDate, state) {
  if (state.key === "cancelled") {
    return { text: "الاشتراك ملغى", color: "#e0a44d" };
  }

  if (!endDate) {
    return { text: "لا يوجد تاريخ انتهاء", color: "#999" };
  }

  const difference = new Date(endDate).getTime() - Date.now();

  if (Number.isNaN(difference)) {
    return { text: "تاريخ غير صالح", color: "#999" };
  }

  if (difference <= 0) {
    const elapsed = Math.abs(difference);
    const days = Math.floor(elapsed / 86400000);
    const hours = Math.floor((elapsed % 86400000) / 3600000);

    return {
      text: `انتهى منذ ${days} يوم و${hours} ساعة`,
      color: "#e16b6b"
    };
  }

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);

  if (days > 0) {
    return {
      text: `متبقي ${days} يوم و${hours} ساعة`,
      color: "#55bd86"
    };
  }

  if (hours > 0) {
    return { text: `متبقي ${hours} ساعة`, color: "#e0a44d" };
  }

  return {
    text: `متبقي ${Math.max(1, Math.floor(difference / 60000))} دقيقة`,
    color: "#e0a44d"
  };
}

// ======================================
// التنقل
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

  document.querySelector(
    `.nav-link[data-section="${sectionId}"]`
  )?.classList.add("active");

  if ($("pageTitle")) {
    $("pageTitle").textContent = sectionTitles[sectionId];
  }

  closeSidebar();

  const loaders = {
    students: loadStudents,
    moderators: loadModerators,
    subjects: loadSubjects,
    questions: loadQuestions,
    "previous-exams": loadPreviousExams,
    "mock-exams": loadMockExams,
    subscriptions: loadSubscriptions,
    announcements: loadAnnouncements,
    audit: loadAuditLogs
  };

  if (loaders[sectionId]) loaders[sectionId]();
}

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => showSection(link.dataset.section));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showSection(button.dataset.go));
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
  sidebar?.classList.contains("open") ? closeSidebar() : openSidebar();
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

    if (error) throw new Error("تعذر التحقق من صلاحيات الحساب.");

    if (!profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      window.location.replace("login.html");
      return false;
    }

    if ($("adminName")) {
      $("adminName").textContent = profile.full_name || "مدير المنصة";
    }

    document.body.style.visibility = "visible";
    return true;

  } catch (error) {
    console.error(error);
    document.body.style.visibility = "visible";

    document.body.innerHTML = `
      <div style="min-height:100vh;display:grid;place-items:center;
      background:#111;color:#fff;padding:25px;text-align:center;
      direction:rtl;font-family:Arial,sans-serif">
        <div>
          <h2 style="color:#d6ad55">تعذر التحقق من الحساب</h2>
          <p>${escapeHTML(error.message)}</p>
          <button onclick="location.replace('login.html')">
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
// الإحصائيات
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
      currentStudents.map(student => student.id).filter(Boolean)
    );

    const filtered = (
      Array.isArray(subscriptions) ? subscriptions : []
    ).filter(item => studentIds.has(item.student_id));

    if ($("totalStudents")) {
      $("totalStudents").textContent =
        report?.total_students ?? currentStudents.length;
    }

    if ($("totalSubjects")) {
      $("totalSubjects").textContent = report?.total_subjects ?? 0;
    }

    if ($("totalQuestions")) {
      $("totalQuestions").textContent = report?.total_questions ?? 0;
    }

    updateSubscriptionCounts(filtered);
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
    const result = await adminAction("list_students");
    currentStudents = Array.isArray(result) ? result : [];
    renderStudents(currentStudents);
  } catch (error) {
    console.error(error);
    setError("studentsTableBody", error.message);
  }
}

function renderStudents(students) {
  const body = $("studentsTableBody");
  if (!body) return;

  if (!students.length) {
    body.innerHTML = `<tr><td colspan="5">لا يوجد طلاب حالياً.</td></tr>`;
    return;
  }

  body.innerHTML = students.map(student => `
    <tr>
      <td>${escapeHTML(student.full_name)}</td>
      <td>${escapeHTML(student.email)}</td>
      <td>${student.is_active === false ? "معطل" : "طالب"}</td>
      <td>${formatDate(student.created_at)}</td>
      <td>
        ${actionButtons("student", student.id)}
        <button type="button" class="secondary-btn"
          data-student-status="${escapeHTML(student.id)}"
          data-active="${student.is_active === false ? "true" : "false"}">
          ${student.is_active === false ? "تفعيل" : "تعطيل"}
        </button>
      </td>
    </tr>
  `).join("");
}

$("studentSearch")?.addEventListener("input", event => {
  const term = event.target.value.trim().toLowerCase();

  renderStudents(currentStudents.filter(student =>
    String(student.full_name || "").toLowerCase().includes(term) ||
    String(student.email || "").toLowerCase().includes(term)
  ));
});

$("refreshStudents")?.addEventListener("click", loadStudents);

$("addStudentBtn")?.addEventListener("click", () => {
  resetForm("studentForm", "studentId");
  openModal("studentModal");
});

function editStudent(id) {
  const student = currentStudents.find(item => item.id === id);
  if (!student) return;

  setValue("studentId", student.id);
  setValue("studentName", student.full_name);
  setValue("studentEmail", student.email);
  setValue("studentPassword", "");

  openModal("studentModal");
}

$("studentForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const name = $("studentName")?.value.trim();
    const email = $("studentEmail")?.value.trim();
    const id = $("studentId")?.value;

    if (!name || !email) {
      throw new Error("أدخل اسم الطالب والبريد الإلكتروني.");
    }

    if (id) {
      await adminAction("update_student", {
        student_id: id,
        name,
        email
      });
      showMessage("تم تحديث بيانات الطالب.");
    } else {
      await adminAction("create_student", { name, email });
      showMessage("تم إرسال دعوة إنشاء الحساب إلى البريد الإلكتروني.");
    }

    closeModal("studentModal");
    resetForm("studentForm", "studentId");
    await loadStudents();
    await loadReports();
  });
});

// ======================================
// المشرفون - نظام الصلاحيات المبسط
// ======================================

// كل قسم رئيسي مرتبط بالموارد والعمليات التي تقبلها الخدمة الخلفية.
// لا نرسل أسماء أقسام مختصرة للخدمة؛ بل نرسل resource/action لكل عملية.

const MODERATOR_PERMISSION_SECTIONS = [
  {
    id: "subjects",
    label: "إدارة المواد",
    description: "عرض وإضافة وتعديل وحذف المواد والموضوعات.",
    permissions: [
      ["subjects", "view"],
      ["subjects", "create"],
      ["subjects", "update"],
      ["subjects", "delete"],
      ["topics", "view"],
      ["topics", "create"],
      ["topics", "update"],
      ["topics", "delete"]
    ]
  },
  {
    id: "questions",
    label: "إدارة الأسئلة",
    description: "عرض وإضافة وتعديل وحذف الأسئلة.",
    permissions: [
      ["questions", "view"],
      ["questions", "create"],
      ["questions", "update"],
      ["questions", "delete"]
    ]
  },
  {
    id: "previous_exams",
    label: "إدارة الامتحانات السابقة",
    description: "عرض ورفع وتعديل وحذف الامتحانات السابقة.",
    permissions: [
      ["previous_exams", "view"],
      ["previous_exams", "create"],
      ["previous_exams", "update"],
      ["previous_exams", "delete"]
    ]
  },
  {
    id: "mock_exams",
    label: "إدارة الامتحانات التجريبية",
    description: "عرض وإنشاء وتعديل وحذف الامتحانات وإضافة الأسئلة إليها.",
    permissions: [
      ["mock_exams", "view"],
      ["mock_exams", "create"],
      ["mock_exams", "update"],
      ["mock_exams", "delete"]
    ]
  },
  {
    id: "students",
    label: "إدارة الطلاب",
    description: "عرض وإضافة وتعديل وحذف وتفعيل وتعطيل حسابات الطلاب.",
    permissions: [
      ["students", "view"],
      ["students", "create"],
      ["students", "update"],
      ["students", "delete"],
      ["students", "activate"],
      ["students", "disable"]
    ]
  },
  {
    id: "subscriptions",
    label: "إدارة الاشتراكات",
    description: "عرض الاشتراكات وتفعيلها وتجديدها وإلغاؤها.",
    permissions: [
      ["subscriptions", "view"],
      ["subscriptions", "activate"],
      ["subscriptions", "extend"],
      ["subscriptions", "cancel"]
    ]
  }
];

let editingModeratorOriginalPermissions = [];

// فتح نافذة إضافة مشرف جديد
$("addModeratorBtn")?.addEventListener("click", () => {
  resetForm("moderatorForm", "moderatorId");

  editingModeratorOriginalPermissions = [];

  const nameInput = $("moderatorName");
  const emailInput = $("moderatorEmail");

  if (nameInput) {
    nameInput.readOnly = false;
    nameInput.value = "";
  }

  if (emailInput) {
    emailInput.readOnly = false;
    emailInput.value = "";
  }

  renderModeratorPermissionSections();

  setModeratorPermissionSelections([]);

  openModal("moderatorModal");
});

function normalizeModeratorPermissions(permissions) {
  if (!Array.isArray(permissions)) return [];

  const normalized = permissions
    .filter(item =>
      item &&
      typeof item.resource === "string" &&
      typeof item.action === "string"
    )
    .map(item => ({
      resource: item.resource,
      action: item.action
    }));

  const unique = new Map();

  normalized.forEach(item => {
    unique.set(`${item.resource}:${item.action}`, item);
  });

  return [...unique.values()];
}

function moderatorPermissionKey(permission) {
  return `${permission.resource}:${permission.action}`;
}

function getSectionPermissionKeys(section) {
  return section.permissions.map(([resource, action]) =>
    `${resource}:${action}`
  );
}

function renderModeratorPermissionSections() {
  const container = $("moderatorPermissions");
  if (!container) return;

  container.innerHTML = `
    <div class="moderator-permission-sections"
      style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
      gap:12px;margin-top:10px">

      ${MODERATOR_PERMISSION_SECTIONS.map(section => `
        <label class="moderator-permission-card"
          style="display:block;border:1px solid rgba(150,150,150,.3);
          border-radius:10px;padding:13px;cursor:pointer">

          <span style="display:flex;align-items:center;gap:9px">
            <input
              type="checkbox"
              name="moderator_section_permissions"
              value="${escapeHTML(section.id)}"
              style="width:18px;height:18px;flex-shrink:0"
            >
            <strong>${escapeHTML(section.label)}</strong>
          </span>

          <small style="display:block;margin-top:8px;opacity:.75;line-height:1.6">
            ${escapeHTML(section.description)}
          </small>
        </label>
      `).join("")}

    </div>
    <small style="display:block;margin-top:10px;opacity:.7">
      تفعيل القسم يمنح المشرف جميع صلاحياته، وإلغاء التفعيل يسحب صلاحياته.
    </small>
  `;
}

function getSelectedModeratorPermissions() {
  const selectedSections = [
    ...document.querySelectorAll(
      '#moderatorPermissions input[name="moderator_section_permissions"]:checked'
    )
  ].map(input => input.value);

  const selectedKeys = new Set();

  MODERATOR_PERMISSION_SECTIONS.forEach(section => {
    if (!selectedSections.includes(section.id)) return;

    getSectionPermissionKeys(section).forEach(key => {
      selectedKeys.add(key);
    });
  });

  // الاحتفاظ بأي صلاحيات أخرى لا تدخل ضمن الأقسام الستة.
  const managedResources = new Set(
    MODERATOR_PERMISSION_SECTIONS.flatMap(section =>
      section.permissions.map(permission => permission[0])
    )
  );

  const preservedPermissions = editingModeratorOriginalPermissions.filter(
    permission => !managedResources.has(permission.resource)
  );

  const sectionPermissions = [];

  MODERATOR_PERMISSION_SECTIONS.forEach(section => {
    if (!selectedSections.includes(section.id)) return;

    section.permissions.forEach(([resource, action]) => {
      sectionPermissions.push({ resource, action });
    });
  });

  return normalizeModeratorPermissions([
    ...preservedPermissions,
    ...sectionPermissions
  ]);
}

function setModeratorPermissionSelections(permissions) {
  const normalized = normalizeModeratorPermissions(permissions);
  editingModeratorOriginalPermissions = normalized;

  const granted = new Set(
    normalized.map(moderatorPermissionKey)
  );

  MODERATOR_PERMISSION_SECTIONS.forEach(section => {
    const checkbox = document.querySelector(
      `#moderatorPermissions input[name="moderator_section_permissions"][value="${section.id}"]`
    );

    if (!checkbox) return;

    const keys = getSectionPermissionKeys(section);
    const grantedCount = keys.filter(key => granted.has(key)).length;

    checkbox.checked = keys.length > 0 && grantedCount === keys.length;
    checkbox.indeterminate = grantedCount > 0 && grantedCount < keys.length;
  });
}

async function loadModerators() {
  setLoading("moderatorsTableBody");

  try {
    currentModerators = await moderatorList();

    const body = $("moderatorsTableBody");
    if (!body) return;

    if (!currentModerators.length) {
      body.innerHTML = `<tr><td colspan="5">لا يوجد مشرفون حالياً.</td></tr>`;
      return;
    }

    body.innerHTML = currentModerators.map(item => {
      const profile = item.profiles || {};
      const permissions = normalizeModeratorPermissions(item.permissions);

      const sectionCount = MODERATOR_PERMISSION_SECTIONS.filter(section => {
        const granted = new Set(permissions.map(moderatorPermissionKey));
        return getSectionPermissionKeys(section).every(key => granted.has(key));
      }).length;

      return `
        <tr>
          <td>${escapeHTML(profile.full_name)}</td>
          <td>${escapeHTML(profile.email)}</td>
          <td>${item.is_active ? "نشط" : "معطل"}</td>
          <td>${sectionCount} من 6 أقسام</td>
          <td>${actionButtons("moderator", item.id)}</td>
        </tr>
      `;
    }).join("");

    if ($("totalModerators")) {
      $("totalModerators").textContent = currentModerators.length;
    }

  } catch (error) {
    console.error(error);
    setError("moderatorsTableBody", error.message);
  }
}

function editModerator(id) {
  const moderator = currentModerators.find(item => item.id === id);
  if (!moderator) return;

  setValue("moderatorId", moderator.id);
  setValue("moderatorName", moderator.profiles?.full_name);
  setValue("moderatorEmail", moderator.profiles?.email);

  const nameInput = $("moderatorName");
  const emailInput = $("moderatorEmail");

  // الخدمة الحالية لا تحتوي على إجراء لتعديل بيانات المشرف.
  // لذلك تبقى البيانات للعرض فقط أثناء تعديل الصلاحيات.
  if (nameInput) nameInput.readOnly = true;
  if (emailInput) emailInput.readOnly = true;

  renderModeratorPermissionSections();
  setModeratorPermissionSelections(moderator.permissions || []);

  openModal("moderatorModal");
}

$("moderatorForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("moderatorId")?.value;
    const name = $("moderatorName")?.value.trim();
    const email = $("moderatorEmail")?.value.trim();

    if (!id && (!name || !email)) {
      throw new Error("أدخل اسم المشرف والبريد الإلكتروني.");
    }

    const permissions = getSelectedModeratorPermissions();

    if (id) {
      await adminAction("set_moderator_permissions", {
        moderator_id: id,
        permissions
      });

      showMessage("تم تحديث صلاحيات المشرف بنجاح.");
    } else {
      await adminAction("create_moderator", {
        name,
        email,
        permissions
      });

      showMessage("تم إرسال دعوة المشرف إلى بريده الإلكتروني.");
    }

    closeModal("moderatorModal");
    resetForm("moderatorForm", "moderatorId");
    editingModeratorOriginalPermissions = [];

    await loadModerators();
  });
});

// ======================================
// المواد الدراسية
// ======================================

async function loadSubjects() {
  setLoading("subjectsTableBody");

  try {
    const result = await adminAction("list_subjects");
    currentSubjects = Array.isArray(result) ? result : [];

    const body = $("subjectsTableBody");
    if (!body) return;

    if (!currentSubjects.length) {
      body.innerHTML = `<tr><td colspan="4">لا توجد مواد دراسية حالياً.</td></tr>`;
    } else {
      body.innerHTML = currentSubjects.map(subject => `
        <tr>
          <td>${escapeHTML(subject.name)}</td>
          <td>${escapeHTML(subject.description)}</td>
          <td>${subject.is_active ? "نشطة" : "غير نشطة"}</td>
          <td>${actionButtons("subject", subject.id)}</td>
        </tr>
      `).join("");
    }

    populateSelect("questionSubject", currentSubjects, "id", "name", "اختر المادة");
    populateSelect("previousExamSubject", currentSubjects, "id", "name", "اختر المادة");

  } catch (error) {
    console.error(error);
    setError("subjectsTableBody", error.message);
  }
}

$("addSubjectBtn")?.addEventListener("click", () => {
  resetForm("subjectForm", "subjectId");
  setChecked("subjectActive", true);
  openModal("subjectModal");
});

function editSubject(id) {
  const subject = currentSubjects.find(item => item.id === id);
  if (!subject) return;

  setValue("subjectId", subject.id);
  setValue("subjectName", subject.name);
  setValue("subjectDescription", subject.description);
  setValue("subjectOrder", subject.display_order);
  setChecked("subjectActive", subject.is_active);

  openModal("subjectModal");
}

$("subjectForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("subjectId")?.value;
    const name = $("subjectName")?.value.trim();

    if (!name) throw new Error("أدخل اسم المادة.");

    const payload = {
      name,
      description: $("subjectDescription")?.value.trim() || "",
      display_order: Number($("subjectOrder")?.value || 0),
      is_active: $("subjectActive")?.checked ?? true
    };

    if (id) {
      await adminAction("update_subjects", { id, ...payload });
      showMessage("تم تحديث المادة.");
    } else {
      await adminAction("create_subjects", payload);
      showMessage("تمت إضافة المادة.");
    }

    closeModal("subjectModal");
    resetForm("subjectForm", "subjectId");
    await loadSubjects();
    await loadReports();
  });
});

// ======================================
// الأسئلة والخيارات
// ======================================

async function loadQuestions() {
  setLoading("questionsTableBody");

  try {
    const result = await adminAction("list_questions");
    currentQuestions = Array.isArray(result) ? result : [];

    if (!currentSubjects.length) await loadSubjects();

    const body = $("questionsTableBody");
    if (!body) return;

    if (!currentQuestions.length) {
      body.innerHTML = `<tr><td colspan="5">لا توجد أسئلة حالياً.</td></tr>`;
      return;
    }

    body.innerHTML = currentQuestions.map(question => {
      const subject = currentSubjects.find(item => item.id === question.subject_id);

      return `
        <tr>
          <td>${escapeHTML(question.question_text)}</td>
          <td>${escapeHTML(subject?.name || question.subject_id)}</td>
          <td>${escapeHTML(question.difficulty)}</td>
          <td>${question.is_active ? "نشط" : "غير نشط"}</td>
          <td>${actionButtons("question", question.id)}</td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    setError("questionsTableBody", error.message);
  }
}

function addOptionRow(text = "", correct = false) {
  const container = $("questionOptionsContainer");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "question-option-row";

  row.innerHTML = `
    <input type="text" class="question-option-text"
      placeholder="اكتب الخيار" maxlength="1000">
    <label>
      <input type="radio" name="correctQuestionOption"
        class="question-option-correct">
      الإجابة الصحيحة
    </label>
    <button type="button" class="remove-question-option">حذف</button>
  `;

  row.querySelector(".question-option-text").value = text;
  row.querySelector(".question-option-correct").checked = Boolean(correct);

  container.appendChild(row);
}

function setQuestionOptionsVisibility() {
  const type = $("questionType")?.value || "mcq";
  const container = $("questionOptionsContainer");
  const addButton = $("addQuestionOptionBtn");

  if (!container || !addButton) return;

  const optionsLabel = container.previousElementSibling;

  if (type === "direct") {
    container.style.display = "none";
    addButton.style.display = "none";
    if (optionsLabel?.tagName === "LABEL") optionsLabel.style.display = "none";
    return;
  }

  container.style.display = "";
  addButton.style.display = "";
  if (optionsLabel?.tagName === "LABEL") optionsLabel.style.display = "";

  const rows = [...container.querySelectorAll(".question-option-row")];

  if (type === "true_false") {
    while (rows.length > 2) {
      rows.pop().remove();
    }

    const currentRows = [...container.querySelectorAll(".question-option-row")];

    if (currentRows.length < 2) {
      while (container.children.length < 2) addOptionRow();
    }

    const fixedRows = [...container.querySelectorAll(".question-option-row")];
    const values = ["صح", "خطأ"];

    fixedRows.forEach((row, index) => {
      const input = row.querySelector(".question-option-text");
      if (input) {
        input.value = values[index];
        input.readOnly = true;
      }

      const removeButton = row.querySelector(".remove-question-option");
      if (removeButton) removeButton.style.display = "none";
    });

    addButton.style.display = "none";
  } else {
    container.querySelectorAll(".question-option-text").forEach(input => {
      input.readOnly = false;
    });

    container.querySelectorAll(".remove-question-option").forEach(button => {
      button.style.display = "";
    });

    addButton.style.display = "";

    while (container.children.length < 4) addOptionRow();
  }
}

function prepareNewQuestionOptions() {
  const container = $("questionOptionsContainer");
  if (!container) return;

  container.innerHTML = "";

  const type = $("questionType")?.value || "mcq";

  if (type === "direct") {
    setQuestionOptionsVisibility();
    return;
  }

  if (type === "true_false") {
    addOptionRow("صح");
    addOptionRow("خطأ");
  } else {
    for (let i = 0; i < 4; i++) addOptionRow();
  }

  setQuestionOptionsVisibility();
}

$("addQuestionOptionBtn")?.addEventListener("click", () => {
  if ($("questionType")?.value === "true_false") return;
  addOptionRow();
});

$("questionOptionsContainer")?.addEventListener("click", event => {
  if (event.target.classList.contains("remove-question-option")) {
    const row = event.target.closest(".question-option-row");
    if (row) row.remove();
  }
});

$("questionType")?.addEventListener("change", () => {
  prepareNewQuestionOptions();
});

$("addQuestionBtn")?.addEventListener("click", async () => {
  resetForm("questionForm", "questionId");
  setChecked("questionRecommended", false);
  setChecked("questionActive", true);

  if (!currentSubjects.length) await loadSubjects();

  prepareNewQuestionOptions();
  openModal("questionModal");
});

async function editQuestion(id) {
  const question = currentQuestions.find(item => item.id === id);
  if (!question) return;

  setValue("questionId", question.id);
  setValue("questionText", question.question_text);
  setValue("questionSubject", question.subject_id);
  setValue("questionType", question.question_type);
  setValue("questionDifficulty", question.difficulty);
  setValue("questionExplanation", question.explanation);
  setChecked("questionRecommended", question.is_recommended);
  setChecked("questionActive", question.is_active);

  const container = $("questionOptionsContainer");
  if (container) container.innerHTML = "";

  if (question.question_type === "direct") {
    setQuestionOptionsVisibility();
  } else {
    const options = await adminAction("get_question_options", {
      question_id: id
    });

    const savedOptions = Array.isArray(options) ? options : [];

    if (question.question_type === "true_false") {
      const trueOption = savedOptions.find(option =>
        /^(صح|صحيح|true)$/i.test(String(option.option_text).trim())
      );
      const falseOption = savedOptions.find(option =>
        /^(خطأ|خاطئ|false)$/i.test(String(option.option_text).trim())
      );

      addOptionRow(
        trueOption?.option_text || "صح",
        trueOption?.is_correct || false
      );

      addOptionRow(
        falseOption?.option_text || "خطأ",
        falseOption?.is_correct || false
      );
    } else {
      savedOptions.forEach(option => {
        addOptionRow(option.option_text, option.is_correct);
      });

      while (container && container.children.length < 4) {
        addOptionRow();
      }
    }

    setQuestionOptionsVisibility();
  }

  openModal("questionModal");
}

$("questionForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("questionId")?.value;
    const questionText = $("questionText")?.value.trim();
    const subjectId = $("questionSubject")?.value;
    const questionType = $("questionType")?.value || "mcq";

    if (!questionText || !subjectId) {
      throw new Error("أدخل نص السؤال وحدد المادة.");
    }

    const payload = {
      subject_id: subjectId,
      question_text: questionText,
      question_type: questionType,
      difficulty: $("questionDifficulty")?.value || "medium",
      explanation: $("questionExplanation")?.value.trim() || "",
      is_recommended: $("questionRecommended")?.checked ?? false,
      is_active: $("questionActive")?.checked ?? true
    };

    let questionId = id;

    if (id) {
      await adminAction("update_questions", { id, ...payload });
    } else {
      const created = await adminAction("create_questions", payload);
      questionId = created?.id || created?.question?.id;
    }

    if (questionType !== "direct") {
      const rows = [
        ...($("questionOptionsContainer")
          ?.querySelectorAll(".question-option-row") || [])
      ];

      const options = rows.map(row => ({
        option_text: row.querySelector(".question-option-text")?.value.trim(),
        is_correct: row.querySelector(".question-option-correct")?.checked || false
      })).filter(option => option.option_text);

      if (questionType === "true_false" && options.length !== 2) {
        throw new Error("سؤال الصح والخطأ يجب أن يحتوي خيارين.");
      }

      if (questionType === "mcq" && options.length < 2) {
        throw new Error("أضف خيارين على الأقل للسؤال.");
      }

      if (options.filter(option => option.is_correct).length !== 1) {
        throw new Error("حدد إجابة صحيحة واحدة فقط.");
      }

      if (!questionId) {
        throw new Error("تم حفظ السؤال، لكن لم يتم استلام رقمه لحفظ الخيارات.");
      }

      await adminAction("save_question_options", {
        question_id: questionId,
        options
      });
    }

    showMessage(id ? "تم تحديث السؤال." : "تمت إضافة السؤال.");
    closeModal("questionModal");
    resetForm("questionForm", "questionId");
    await loadQuestions();
    await loadReports();
  });
});

// ======================================
// الامتحانات السابقة
// ======================================

async function loadPreviousExams() {
  setLoading("previousExamsTableBody");

  try {
    if (!currentSubjects.length) await loadSubjects();

    const result = await adminAction("list_previous_exams");
    currentPreviousExams = Array.isArray(result) ? result : [];

    const body = $("previousExamsTableBody");
    if (!body) return;

    if (!currentPreviousExams.length) {
      body.innerHTML = `<tr><td colspan="5">لا توجد امتحانات سابقة حالياً.</td></tr>`;
      return;
    }

    body.innerHTML = currentPreviousExams.map(exam => {
      const subject = currentSubjects.find(item => item.id === exam.subject_id);

      return `
        <tr>
          <td>${escapeHTML(exam.title)}</td>
          <td>${escapeHTML(subject?.name || exam.subject_id)}</td>
          <td>${escapeHTML(exam.exam_year)}</td>
          <td>ملف محفوظ</td>
          <td>
            ${actionButtons("previous-exam", exam.id)}
            <button type="button" class="secondary-btn"
              data-open-exam="${escapeHTML(exam.id)}" data-kind="exam">
              عرض الامتحان
            </button>
            ${exam.answer_pdf_url ? `
              <button type="button" class="secondary-btn"
                data-open-exam="${escapeHTML(exam.id)}" data-kind="answer">
                الإجابة
              </button>
            ` : ""}
          </td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    setError("previousExamsTableBody", error.message);
  }
}

$("addPreviousExamBtn")?.addEventListener("click", async () => {
  resetForm("previousExamForm", "previousExamId");
  if (!currentSubjects.length) await loadSubjects();
  openModal("previousExamModal");
});

async function editPreviousExam(id) {
  const exam = currentPreviousExams.find(item => item.id === id);
  if (!exam) return;

  setValue("previousExamId", exam.id);
  setValue("previousExamTitle", exam.title);
  setValue("previousExamSubject", exam.subject_id);
  setValue("previousExamYear", exam.exam_year);

  openModal("previousExamModal");
}

$("previousExamForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("previousExamId")?.value;
    const title = $("previousExamTitle")?.value.trim();
    const subjectId = $("previousExamSubject")?.value;
    const year = Number($("previousExamYear")?.value);

    if (!title || !subjectId || !year) {
      throw new Error("أكمل عنوان الامتحان والمادة والسنة.");
    }

    const examFile = $("previousExamFile")?.files?.[0];
    const answerFile = $("previousExamAnswerFile")?.files?.[0];

    if (!id && !examFile) throw new Error("اختر ملف الامتحان PDF.");
    if (examFile && examFile.type !== "application/pdf") {
      throw new Error("ملف الامتحان يجب أن يكون PDF.");
    }
    if (answerFile && answerFile.type !== "application/pdf") {
      throw new Error("ملف الإجابة يجب أن يكون PDF.");
    }

    const payload = {
      title,
      subject_id: subjectId,
      exam_year: year
    };

    if (id) {
      await adminAction("update_previous_exam", { id, ...payload });
      showMessage("تم تحديث بيانات الامتحان.");
    } else {
      payload.pdf_base64 = await readFileBase64(examFile);

      if (answerFile) {
        payload.answer_pdf_base64 = await readFileBase64(answerFile);
      }

      await adminAction("create_previous_exam", payload);
      showMessage("تم رفع الامتحان السابق.");
    }

    closeModal("previousExamModal");
    resetForm("previousExamForm", "previousExamId");
    await loadPreviousExams();
  });
});

// ======================================
// الامتحانات التجريبية
// ======================================

async function loadMockExams() {
  setLoading("mockExamsTableBody");

  try {
    const result = await adminAction("list_mock_exams");
    currentMockExams = Array.isArray(result) ? result : [];

    const body = $("mockExamsTableBody");
    if (!body) return;

    if (!currentMockExams.length) {
      body.innerHTML = `<tr><td colspan="5">لا توجد امتحانات تجريبية حالياً.</td></tr>`;
      return;
    }

    body.innerHTML = currentMockExams.map(exam => `
      <tr>
        <td>${escapeHTML(exam.title)}</td>
        <td>${escapeHTML(exam.duration_minutes)} دقيقة</td>
        <td>${escapeHTML(exam.total_marks ?? 0)}</td>
        <td>${exam.is_active ? "نشط" : "غير نشط"}</td>
        <td>
          ${actionButtons("mock-exam", exam.id)}
          <button type="button" class="secondary-btn"
            data-assign-mock="${escapeHTML(exam.id)}">إضافة أسئلة</button>
        </td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("mockExamsTableBody", error.message);
  }
}

$("addMockExamBtn")?.addEventListener("click", () => {
  resetForm("mockExamForm", "mockExamId");
  setChecked("mockExamActive", true);
  openModal("mockExamModal");
});

function editMockExam(id) {
  const exam = currentMockExams.find(item => item.id === id);
  if (!exam) return;

  setValue("mockExamId", exam.id);
  setValue("mockExamTitle", exam.title);
  setValue("mockExamDescription", exam.description);
  setValue("mockExamDuration", exam.duration_minutes);
  setChecked("mockExamActive", exam.is_active);

  openModal("mockExamModal");
}

$("mockExamForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("mockExamId")?.value;
    const title = $("mockExamTitle")?.value.trim();
    const duration = Number($("mockExamDuration")?.value);

    if (!title || !duration || duration <= 0) {
      throw new Error("أدخل عنوان الامتحان ومدة صحيحة.");
    }

    const payload = {
      title,
      description: $("mockExamDescription")?.value.trim() || "",
      duration_minutes: duration,
      is_active: $("mockExamActive")?.checked ?? true
    };

    if (id) {
      await adminAction("update_mock_exams", { id, ...payload });
      showMessage("تم تحديث الامتحان التجريبي.");
    } else {
      await adminAction("create_mock_exams", payload);
      showMessage("تم إنشاء الامتحان التجريبي.");
    }

    closeModal("mockExamModal");
    resetForm("mockExamForm", "mockExamId");
    await loadMockExams();
  });
});

async function assignMockExam(id) {
  const exam = currentMockExams.find(item => item.id === id);
  if (!exam) return;

  if (!currentQuestions.length) await loadQuestions();

  const existing = await adminAction("get_mock_exam_questions", {
    mock_exam_id: id
  });

  const available = currentQuestions.filter(question => question.is_active !== false);

  if (!available.length) {
    showMessage("لا توجد أسئلة نشطة لإضافتها.");
    return;
  }

  const selected = prompt(
    "أدخل أرقام الأسئلة مفصولة بفواصل.\n" +
    available.map((question, index) =>
      `${index + 1}. ${question.question_text.slice(0, 80)}`
    ).join("\n")
  );

  if (!selected) return;

  const indexes = selected.split(",")
    .map(value => Number(value.trim()) - 1)
    .filter(index =>
      Number.isInteger(index) && index >= 0 && index < available.length
    );

  if (!indexes.length) {
    showMessage("لم يتم تحديد أرقام أسئلة صحيحة.");
    return;
  }

  const questions = indexes.map(index => {
    const question = available[index];
    const old = (Array.isArray(existing) ? existing : [])
      .find(item => item.question_id === question.id);

    const marks = Number(prompt(
      `حدد درجة السؤال:\n${question.question_text}`,
      old?.marks || 1
    ));

    return {
      question_id: question.id,
      marks: Number.isFinite(marks) && marks > 0 ? marks : 1
    };
  });

  await adminAction("assign_mock_exam_questions", {
    mock_exam_id: id,
    questions
  });

  showMessage("تم حفظ أسئلة الامتحان.");
  await loadMockExams();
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
      currentStudents.map(student => student.id).filter(Boolean)
    );

    currentSubscriptions = (
      Array.isArray(subscriptions) ? subscriptions : []
    ).filter(item => studentIds.has(item.student_id));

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

  const values = {
    subscriptionActiveCount: active,
    subscriptionTrialCount: trial,
    subscriptionExpiredCount: expired,
    activeSubscriptions: active,
    trialSubscriptions: trial,
    expiredSubscriptions: expired
  };

  Object.entries(values).forEach(([id, value]) => {
    if ($(id)) $(id).textContent = value;
  });
}

function renderSubscriptions(subscriptions) {
  const body = $("subscriptionsTableBody");
  if (!body) return;

  const term = $("subscriptionSearch")?.value.trim().toLowerCase() || "";
  const filter = $("subscriptionFilter")?.value || "all";

  const filtered = subscriptions.filter(subscription => {
    const profile = subscription.profiles || {};
    const state = subscriptionState(subscription);

    const matchesSearch =
      String(profile.full_name || "").toLowerCase().includes(term) ||
      String(profile.email || "").toLowerCase().includes(term);

    return matchesSearch && (filter === "all" || state.key === filter);
  });

  if (!filtered.length) {
    body.innerHTML = `<tr><td colspan="5">لا توجد اشتراكات مطابقة.</td></tr>`;
    return;
  }

  body.innerHTML = filtered.map(subscription => {
    const profile = subscription.profiles || {};
    const state = subscriptionState(subscription);
    const dates = getSubscriptionDates(subscription);
    const remaining = getRemainingTime(dates.end, state);

    return `
      <tr>
        <td>
          <strong>${escapeHTML(profile.full_name || "طالب")}</strong><br>
          <small>${escapeHTML(profile.email || "")}</small>
        </td>
        <td>${escapeHTML(state.label)}</td>
        <td>${formatDate(dates.start)}</td>
        <td>
          ${formatDate(dates.end)}<br>
          <small style="color:${remaining.color}">
            ${escapeHTML(remaining.text)}
          </small>
        </td>
        <td>
          <button type="button" class="secondary-btn subscription-action"
            data-action="activate" data-student="${escapeHTML(subscription.student_id)}">
            تفعيل 30 يوماً
          </button>
          <button type="button" class="secondary-btn subscription-action"
            data-action="extend" data-student="${escapeHTML(subscription.student_id)}">
            تجديد 30 يوماً
          </button>
          <button type="button" class="secondary-btn subscription-action"
            data-action="cancel" data-student="${escapeHTML(subscription.student_id)}">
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

$("refreshSubscriptions")?.addEventListener("click", loadSubscriptions);

$("subscriptionsTableBody")?.addEventListener("click", async event => {
  const button = event.target.closest(".subscription-action");
  if (!button) return;

  const action = button.dataset.action;
  const studentId = button.dataset.student;

  if (!currentStudents.some(student => student.id === studentId)) {
    showMessage("لا يمكن تنفيذ الاشتراك إلا لحساب طالب.");
    return;
  }

  const messages = {
    activate: "هل تريد تفعيل اشتراك الطالب لمدة 30 يوماً؟",
    extend: "هل تريد تمديد الاشتراك 30 يوماً؟",
    cancel: "هل تريد إلغاء اشتراك الطالب؟"
  };

  if (!messages[action] || !confirm(messages[action])) return;

  button.disabled = true;

  try {
    const actions = {
      activate: "activate_subscription",
      extend: "extend_subscription",
      cancel: "cancel_subscription"
    };

    await adminAction(actions[action], {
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
});

// ======================================
// الإعلانات
// ======================================

async function loadAnnouncements() {
  setLoading("announcementsTableBody");

  try {
    const result = await adminAction("list_announcements");
    currentAnnouncements = Array.isArray(result) ? result : [];

    const body = $("announcementsTableBody");
    if (!body) return;

    if (!currentAnnouncements.length) {
      body.innerHTML = `<tr><td colspan="5">لا توجد إعلانات حالياً.</td></tr>`;
      return;
    }

    body.innerHTML = currentAnnouncements.map(item => `
      <tr>
        <td>${escapeHTML(item.title)}</td>
        <td>${escapeHTML(item.content)}</td>
        <td>${item.is_active ? "نشط" : "غير نشط"}</td>
        <td>${formatDate(item.created_at)}</td>
        <td>${actionButtons("announcement", item.id)}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    setError("announcementsTableBody", error.message);
  }
}

$("addAnnouncementBtn")?.addEventListener("click", () => {
  resetForm("announcementForm", "announcementId");
  setChecked("announcementActive", true);
  openModal("announcementModal");
});

function editAnnouncement(id) {
  const item = currentAnnouncements.find(entry => entry.id === id);
  if (!item) return;

  setValue("announcementId", item.id);
  setValue("announcementTitle", item.title);
  setValue("announcementContent", item.content);
  setChecked("announcementActive", item.is_active);

  openModal("announcementModal");
}

$("announcementForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  await runForm(event.submitter, async () => {
    const id = $("announcementId")?.value;
    const title = $("announcementTitle")?.value.trim();
    const content = $("announcementContent")?.value.trim();

    if (!title || !content) {
      throw new Error("أدخل عنوان الإعلان ومحتواه.");
    }

    const payload = {
      title,
      content,
      is_active: $("announcementActive")?.checked ?? true
    };

    if (id) {
      await adminAction("update_announcements", { id, ...payload });
      showMessage("تم تحديث الإعلان.");
    } else {
      await adminAction("create_announcements", payload);
      showMessage("تم نشر الإعلان.");
    }

    closeModal("announcementModal");
    resetForm("announcementForm", "announcementId");
    await loadAnnouncements();
  });
});

// ======================================
// سجل النشاط
// ======================================

async function loadAuditLogs() {
  setLoading("auditTableBody");

  try {
    const logs = await adminAction("list_audit_logs", { limit: 100 });

    const body = $("auditTableBody");
    if (!body) return;

    if (!logs?.length) {
      body.innerHTML = `<tr><td colspan="5">لا توجد سجلات حالياً.</td></tr>`;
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
// أحداث التعديل والحذف العامة
// ======================================

document.addEventListener("click", async event => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const editButton = target.closest("[data-edit]");
  const deleteButton = target.closest("[data-delete]");
  const statusButton = target.closest("[data-student-status]");
  const examButton = target.closest("[data-open-exam]");
  const assignButton = target.closest("[data-assign-mock]");

  try {
    if (editButton) {
      const type = editButton.dataset.edit;
      const id = editButton.dataset.id;

      const editors = {
        student: editStudent,
        moderator: editModerator,
        subject: editSubject,
        question: editQuestion,
        "previous-exam": editPreviousExam,
        "mock-exam": editMockExam,
        announcement: editAnnouncement
      };

      if (editors[type]) await editors[type](id);
    }

    if (deleteButton) {
      const type = deleteButton.dataset.delete;
      const id = deleteButton.dataset.id;

      if (!confirm("هل أنت متأكد من حذف هذا العنصر؟")) return;

      const actions = {
        student: async () => adminAction("delete_student", {
          student_id: id,
          confirm: true
        }),
        moderator: async () => adminAction("delete_moderator", {
          moderator_id: id
        }),
        subject: async () => adminAction("delete_subjects", { id }),
        question: async () => adminAction("delete_questions", { id }),
        "previous-exam": async () => adminAction("delete_previous_exam", { id }),
        "mock-exam": async () => adminAction("delete_mock_exams", { id }),
        announcement: async () => adminAction("delete_announcements", { id })
      };

      if (!actions[type]) return;

      await actions[type]();
      showMessage("تم الحذف بنجاح.");

      const reloaders = {
        student: loadStudents,
        moderator: loadModerators,
        subject: loadSubjects,
        question: loadQuestions,
        "previous-exam": loadPreviousExams,
        "mock-exam": loadMockExams,
        announcement: loadAnnouncements
      };

      await reloaders[type]?.();
      await loadReports();
    }

    if (statusButton) {
      const id = statusButton.dataset.studentStatus;
      const activate = statusButton.dataset.active === "true";

      if (!confirm(
        activate ? "هل تريد تفعيل الطالب؟" : "هل تريد تعطيل الطالب؟"
      )) return;

      await adminAction(
        activate ? "activate_student" : "disable_student",
        { student_id: id }
      );

      showMessage("تم تحديث حالة الطالب.");
      await loadStudents();
    }

    if (examButton) {
      const result = await adminAction("previous_exam_signed_url", {
        id: examButton.dataset.openExam,
        kind: examButton.dataset.kind
      });

      if (!result?.signed_url) {
        throw new Error("لم يتم العثور على رابط الملف.");
      }

      window.open(result.signed_url, "_blank", "noopener");
    }

    if (assignButton) {
      await assignMockExam(assignButton.dataset.assignMock);
    }

  } catch (error) {
    console.error(error);
    showMessage(error.message || "تعذر تنفيذ العملية.");
  }
});

// ======================================
// إغلاق النوافذ
// ======================================

document.querySelectorAll("[data-close-modal]").forEach(button => {
  button.addEventListener("click", () => {
    const modal = button.closest(".admin-modal, .modal");
    if (modal) closeModal(modal.id);
  });
});

document.querySelectorAll(".admin-modal, .modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal(modal.id);
  });
});

// ======================================
// تشغيل لوحة الإدارة
// ======================================

async function initializeAdminDashboard() {
  // تجهيز قائمة صلاحيات المشرفين قبل فتح نافذتهم.
  renderModeratorPermissionSections();

  const allowed = await verifyAdmin();
  if (!allowed) return;

  showSection("overview");
  await loadReports();
}

initializeAdminDashboard();
