
import { supabase } from "./supabase.js";

const SERVICE = "admin-service";

const WHATSAPP_URL =
  "https://wa.me/256765367723?text=" +
  encodeURIComponent(
    "السلام عليكم، أرغب في الاشتراك في بنك الشهادة السودانية."
  );

const $ = id => document.getElementById(id);

const statusMessage = $("statusMessage");
const subjectsGrid = $("subjectsGrid");
const yearsGrid = $("yearsGrid");
const examsGrid = $("examsGrid");
const searchInput = $("searchInput");

const subjectModePanel = $("subjectModePanel");
const yearModePanel = $("yearModePanel");
const resultsPanel = $("resultsPanel");

let exams = [];
let subjects = [];
let subjectsById = new Map();

let currentMode = "subject";
let selectedYear = null;
let selectedSubjectId = null;
let resultsContext = null;

$("currentYear").textContent = new Date().getFullYear();

function setStatus(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`.trim();
  statusMessage.hidden = false;
}

function hideStatus() {
  statusMessage.hidden = true;
}

function showEmpty(container, title, detail) {
  const empty = document.createElement("div");
  empty.className = "empty-state";

  const heading = document.createElement("strong");
  heading.textContent = title;

  const description = document.createElement("span");
  description.textContent = detail;

  empty.append(heading, description);
  container.appendChild(empty);
}

function getSubjectName(id) {
  return subjectsById.get(id) || "مادة غير محددة";
}

function getExamYear(exam) {
  return String(exam.exam_year ?? "").trim();
}

function yearNumber(year) {
  const match = String(year).match(/\d{4}/);
  return match ? Number(match[0]) : 0;
}

function sortExams(list) {
  return [...list].sort((a, b) => {
    const yearDifference =
      yearNumber(getExamYear(b)) - yearNumber(getExamYear(a));

    if (yearDifference !== 0) return yearDifference;

    return String(a.title || "").localeCompare(
      String(b.title || ""),
      "ar"
    );
  });
}

// استخراج تفاصيل خطأ Edge Function
async function getFunctionError(error) {
  let message = error?.message || "تعذر تنفيذ الطلب.";
  let status = error?.context?.status || 0;
  let code = "";

  try {
    if (error?.context?.clone) {
      const response = error.context.clone();
      const body = await response.json();

      message =
        body?.error ||
        body?.message ||
        body?.details ||
        message;

      code = body?.code || "";
    }
  } catch (_) {
    // الاحتفاظ برسالة الخطأ الأصلية
  }

  return { message, status, code };
}

// الاتصال بالخدمة الحالية دون تغييرها
async function callService(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke(SERVICE, {
    body: { action, ...payload }
  });

  if (error) {
    const details = await getFunctionError(error);
    const serviceError = new Error(details.message);

    serviceError.status = details.status;
    serviceError.code = details.code;

    throw serviceError;
  }

  if (!data?.success) {
    throw new Error(data?.error || "تعذر تنفيذ الطلب.");
  }

  return data.data;
}

// التحقق من حساب الطالب
async function verifyStudent() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    window.location.replace("login.html");
    return false;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "student") {
    window.location.replace("login.html");
    return false;
  }

  return true;
}

// تحميل المواد
async function loadSubjects() {
  const { data, error } = await supabase
    .from("subjects")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) throw new Error("تعذر تحميل المواد.");

  subjects = data || [];

  subjectsById = new Map(
    subjects.map(subject => [subject.id, subject.name])
  );
}

// تحميل الامتحانات
async function loadExams() {
  setStatus("جارٍ تحميل مكتبة الامتحانات...");

  try {
    exams = await callService("list_previous_exams") || [];

    if (!Array.isArray(exams)) {
      throw new Error("استجابة قائمة الامتحانات غير متوقعة.");
    }

    if (exams.length) {
      const ids = exams.map(exam => exam.id);

      const { data, error } = await supabase
        .from("previous_exams")
        .select("id, answer_pdf_url")
        .in("id", ids);

      if (!error) {
        const answerMap = new Map(
          (data || []).map(row => [row.id, row.answer_pdf_url])
        );

        exams = exams.map(exam => ({
          ...exam,
          answer_pdf_url: answerMap.get(exam.id) || null
        }));
      }
    }

    exams = sortExams(exams);

    renderSubjects();
    renderYears();

    hideStatus();

  } catch (error) {
    console.error("Load exams error:", error);
    setStatus(
      `تعذر تحميل الامتحانات: ${error.message}`,
      "error"
    );
  }
}

// تبديل طريقة التصفح
function switchMode(mode) {
  currentMode = mode;
  selectedYear = null;
  selectedSubjectId = null;
  resultsContext = null;

  $("subjectModeBtn").classList.toggle(
    "active",
    mode === "subject"
  );

  $("yearModeBtn").classList.toggle(
    "active",
    mode === "year"
  );

  $("subjectModeBtn").setAttribute(
    "aria-selected",
    String(mode === "subject")
  );

  $("yearModeBtn").setAttribute(
    "aria-selected",
    String(mode === "year")
  );

  resultsPanel.hidden = true;
  subjectModePanel.hidden = mode !== "subject";
  yearModePanel.hidden = mode !== "year";

  hideStatus();
}

// إنشاء بطاقة مادة
function createSubjectCard(subject, count, onClick) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "subject-card";

  const icon = document.createElement("span");
  icon.className = "subject-icon";
  icon.textContent = "📚";

  const info = document.createElement("span");
  info.className = "subject-info";

  const name = document.createElement("strong");
  name.textContent = subject.name;

  const detail = document.createElement("small");
  detail.textContent = `${count} امتحان`;

  info.append(name, detail);

  const arrow = document.createElement("span");
  arrow.className = "card-arrow";
  arrow.textContent = "←";

  card.append(icon, info, arrow);
  card.addEventListener("click", onClick);

  return card;
}

// عرض جميع المواد مع عدد امتحانات كل مادة
function renderSubjects() {
  subjectsGrid.replaceChildren();

  const availableSubjects = subjects
    .map(subject => {
      const count = exams.filter(
        exam => exam.subject_id === subject.id
      ).length;

      return { subject, count };
    })
    .filter(item => item.count > 0);

  if (!availableSubjects.length) {
    showEmpty(
      subjectsGrid,
      "لا توجد مواد متاحة",
      "ستظهر المواد هنا عند إضافة امتحاناتها."
    );
    return;
  }

  availableSubjects.forEach(({ subject, count }) => {
    subjectsGrid.appendChild(
      createSubjectCard(subject, count, () => {
        selectedSubjectId = subject.id;
        resultsContext = "subject";
        showExamResults();
      })
    );
  });
}

// استخراج السنوات المتاحة
function getAvailableYears() {
  return [...new Set(
    exams.map(getExamYear).filter(Boolean)
  )].sort((a, b) => {
    return yearNumber(b) - yearNumber(a);
  });
}

// عرض السنوات
function renderYears() {
  yearsGrid.replaceChildren();

  const years = getAvailableYears();

  if (!years.length) {
    showEmpty(
      yearsGrid,
      "لا توجد سنوات متاحة",
      "لم تتم إضافة امتحانات بعد."
    );
    return;
  }

  years.forEach(year => {
    const count = exams.filter(
      exam => getExamYear(exam) === year
    ).length;

    const card = document.createElement("button");
    card.type = "button";
    card.className = "year-card";

    const icon = document.createElement("span");
    icon.className = "year-icon";
    icon.textContent = "📅";

    const info = document.createElement("span");
    info.className = "year-info";

    const title = document.createElement("strong");
    title.textContent = year;

    const detail = document.createElement("small");
    detail.textContent = `${count} امتحان`;

    info.append(title, detail);

    const arrow = document.createElement("span");
    arrow.className = "card-arrow";
    arrow.textContent = "←";

    card.append(icon, info, arrow);

    card.addEventListener("click", () => {
      selectedYear = year;
      renderSubjectsForYear();
    });

    yearsGrid.appendChild(card);
  });
}

// بعد اختيار السنة: إظهار المواد الموجودة في هذه السنة فقط
function renderSubjectsForYear() {
  const yearExams = exams.filter(
    exam => getExamYear(exam) === selectedYear
  );

  yearsGrid.replaceChildren();

  const heading = yearModePanel.querySelector(".panel-heading h2");
  const description = yearModePanel.querySelector(".panel-heading p");

  heading.textContent = `مواد سنة ${selectedYear}`;
  description.textContent =
    "اختر المادة لعرض امتحاناتها في السنة المحددة.";

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "back-browse-btn year-back-btn";
  backButton.textContent = "← جميع السنوات";

  backButton.addEventListener("click", () => {
    selectedYear = null;
    restoreYearsHeading();
    renderYears();
  });

  yearsGrid.appendChild(backButton);

  const availableSubjects = subjects
    .map(subject => ({
      subject,
      count: yearExams.filter(
        exam => exam.subject_id === subject.id
      ).length
    }))
    .filter(item => item.count > 0);

  if (!availableSubjects.length) {
    showEmpty(
      yearsGrid,
      "لا توجد مواد لهذه السنة",
      "لا توجد امتحانات مسجلة في هذه السنة."
    );
    return;
  }

  availableSubjects.forEach(({ subject, count }) => {
    yearsGrid.appendChild(
      createSubjectCard(subject, count, () => {
        selectedSubjectId = subject.id;
        resultsContext = "year";
        showExamResults();
      })
    );
  });
}

function restoreYearsHeading() {
  const heading = yearModePanel.querySelector(".panel-heading h2");
  const description = yearModePanel.querySelector(".panel-heading p");

  heading.textContent = "اختر السنة";
  description.textContent =
    "بعد اختيار السنة، ستظهر المواد المتاحة فيها.";
}

// إظهار نتائج الامتحانات
function showExamResults() {
  subjectModePanel.hidden = true;
  yearModePanel.hidden = true;
  resultsPanel.hidden = false;

  searchInput.value = "";

  const subjectName = getSubjectName(selectedSubjectId);

  $("resultsTitle").textContent = subjectName;

  $("resultsDescription").textContent =
    resultsContext === "year"
      ? `امتحانات ${subjectName} لسنة ${selectedYear}`
      : `جميع امتحانات ${subjectName} من مختلف السنوات`;

  const breadcrumb = $("breadcrumb");
  breadcrumb.replaceChildren();

  const first = document.createElement("span");
  first.textContent =
    resultsContext === "year" ? "حسب السنة" : "حسب المادة";

  breadcrumb.appendChild(first);

  if (selectedYear) {
    const year = document.createElement("span");
    year.textContent = selectedYear;
    breadcrumb.appendChild(year);
  }

  const subject = document.createElement("span");
  subject.textContent = subjectName;
  breadcrumb.appendChild(subject);

  renderExamCards();
}

// الرجوع إلى شاشة التصفح المناسبة
function goBackBrowse() {
  resultsPanel.hidden = true;

  if (resultsContext === "year") {
    yearModePanel.hidden = false;
    subjectModePanel.hidden = true;
    renderSubjectsForYear();
  } else {
    subjectModePanel.hidden = false;
    yearModePanel.hidden = true;
  }

  searchInput.value = "";
  resultsContext = null;
}

// عرض بطاقات الامتحانات
function renderExamCards() {
  const search = searchInput.value.trim().toLowerCase();

  let filtered = exams.filter(exam => {
    const matchesSubject =
      exam.subject_id === selectedSubjectId;

    const matchesYear =
      resultsContext !== "year" ||
      getExamYear(exam) === selectedYear;

    const searchableText = [
      exam.title || "",
      getExamYear(exam),
      getSubjectName(exam.subject_id)
    ].join(" ").toLowerCase();

    return matchesSubject &&
      matchesYear &&
      (!search || searchableText.includes(search));
  });

  filtered = sortExams(filtered);

  examsGrid.replaceChildren();

  $("resultsCount").textContent =
    `${filtered.length} امتحان`;

  if (!filtered.length) {
    showEmpty(
      examsGrid,
      "لا توجد امتحانات مطابقة",
      "جرّب تغيير عبارة البحث."
    );
    return;
  }

  filtered.forEach(exam => {
    const card = document.createElement("article");
    card.className = "exam-card";

    const top = document.createElement("div");
    top.className = "exam-top";

    const icon = document.createElement("div");
    icon.className = "exam-icon";
    icon.textContent = "📄";

    const year = document.createElement("span");
    year.className = "year-pill";
    year.textContent = getExamYear(exam) || "سنة غير محددة";

    top.append(icon, year);

    const title = document.createElement("h3");
    title.textContent = exam.title || "امتحان سابق";

    const subject = document.createElement("div");
    subject.className = "exam-subject";
    subject.textContent = getSubjectName(exam.subject_id);

    const actions = document.createElement("div");
    actions.className = "exam-actions";

    const readButton = document.createElement("button");
    readButton.type = "button";
    readButton.className = "action-btn";
    readButton.textContent = "◉ قراءة";
    readButton.addEventListener("click", () => {
      openPDF(exam.id, "exam", "read");
    });

    const downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.className = "action-btn secondary";
    downloadButton.textContent = "↓ تحميل";
    downloadButton.addEventListener("click", () => {
      openPDF(exam.id, "exam", "download");
    });

    actions.append(readButton, downloadButton);

    if (exam.answer_pdf_url) {
      const answerButton = document.createElement("button");
      answerButton.type = "button";
      answerButton.className = "action-btn secondary";
      answerButton.textContent = "الإجابة النموذجية";
      answerButton.addEventListener("click", () => {
        openPDF(exam.id, "answer", "read");
      });

      actions.appendChild(answerButton);
    }

    card.append(top, title, subject, actions);
    examsGrid.appendChild(card);
  });
}

// بطاقة الاشتراك
function showSubscriptionCard(reason = "") {
  $("subscriptionOverlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "subscriptionOverlay";

  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "99999",
    background: "rgba(0,0,0,.88)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    direction: "rtl"
  });

  const card = document.createElement("div");

  Object.assign(card.style, {
    width: "100%",
    maxWidth: "410px",
    background: "#20201e",
    border: "1px solid #b99a52",
    borderRadius: "18px",
    padding: "28px 22px",
    textAlign: "center",
    color: "#f5f0e4",
    boxShadow: "0 15px 50px rgba(0,0,0,.5)",
    fontFamily: "inherit"
  });

  const icon = document.createElement("div");
  icon.textContent = "♛";
  icon.style.cssText =
    "font-size:42px;color:#d6b568;margin-bottom:12px";

  const title = document.createElement("h2");
  title.textContent = "افتح جميع الامتحانات";
  title.style.cssText =
    "color:#e2c477;font-size:23px;margin:0 0 12px";

  const description = document.createElement("p");
  description.textContent =
    reason === "trial_limit"
      ? "لقد استخدمت امتحان التجربة المتاح لك. اشترك الآن للوصول إلى بقية الامتحانات."
      : "للوصول إلى هذا الامتحان والاستفادة من جميع الامتحانات السابقة، يرجى الاشتراك.";

  description.style.cssText =
    "color:#d0cec7;line-height:1.9;font-size:15px;margin:0 0 20px";

  const priceBox = document.createElement("div");
  priceBox.style.cssText =
    "background:#292822;border:1px solid #9e8244;border-radius:13px;padding:18px;margin-bottom:20px";

  const priceLabel = document.createElement("div");
  priceLabel.textContent = "سعر الاشتراك";
  priceLabel.style.cssText =
    "color:#c8c2b2;font-size:14px;margin-bottom:8px";

  const price = document.createElement("div");
  price.textContent = "20,000 SD";
  price.style.cssText =
    "color:#e5c574;font-size:30px;font-weight:bold";

  priceBox.append(priceLabel, price);

  const subscribeButton = document.createElement("a");
  subscribeButton.href = WHATSAPP_URL;
  subscribeButton.target = "_blank";
  subscribeButton.rel = "noopener noreferrer";
  subscribeButton.textContent = "اشترك الآن";

  subscribeButton.style.cssText =
    "display:block;background:linear-gradient(135deg,#d9bb70,#a9873f);color:#171716;text-decoration:none;padding:14px;border-radius:10px;font-weight:bold;font-size:17px;margin-bottom:12px";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "العودة إلى الامتحانات";

  closeButton.style.cssText =
    "width:100%;background:transparent;color:#d0cec7;border:1px solid #55534b;border-radius:10px;padding:12px;cursor:pointer;font-size:14px";

  closeButton.addEventListener("click", () => overlay.remove());

  card.append(
    icon,
    title,
    description,
    priceBox,
    subscribeButton,
    closeButton
  );

  overlay.appendChild(card);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
}

// تحديد أخطاء الاشتراك
function isSubscriptionError(error) {
  const message = String(error?.message || "").toLowerCase();
  const code = String(error?.code || "").toLowerCase();

  return (
    error?.status === 402 ||
    error?.status === 403 ||
    /subscription|required|subscribe|paid|membership|trial|one previous exam only|no active plan/i.test(message) ||
    /subscription|required|trial|payment/i.test(code)
  );
}

// فتح أو تحميل PDF
async function openPDF(examId, kind, action) {
  let pdfWindow = null;

  // فتح نافذة القراءة مباشرة حتى لا يمنعها المتصفح
  if (action === "read") {
    pdfWindow = window.open("about:blank", "_blank");

    if (!pdfWindow) {
      setStatus(
        "اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.",
        "error"
      );
      return;
    }
  }

  try {
    const result = await callService(
      "previous_exam_signed_url",
      {
        id: examId,
        kind
      }
    );

    if (!result?.signed_url) {
      throw new Error("لم يصل رابط ملف PDF.");
    }

    const fileUrl = new URL(result.signed_url);

    if (action === "download") {
      const fileName =
        `${kind === "answer" ? "answer" : "exam"}-${examId}.pdf`;

      fileUrl.searchParams.set("download", fileName);

      const link = document.createElement("a");
      link.href = fileUrl.toString();
      link.download = fileName;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();

    } else {
      pdfWindow.location.replace(fileUrl.toString());
    }

  } catch (error) {
    console.error("PDF access error:", error);

    if (pdfWindow && !pdfWindow.closed) {
      pdfWindow.close();
    }

    const message = String(error.message || "");

    if (/one previous exam only/i.test(message)) {
      showSubscriptionCard("trial_limit");
      return;
    }

    if (isSubscriptionError(error)) {
      showSubscriptionCard();
      return;
    }

    if (/open the exam pdf first/i.test(message)) {
      setStatus(
        "افتح الامتحان أولاً قبل الإجابة النموذجية.",
        "error"
      );
      return;
    }

    setStatus(
      "تعذر فتح الملف حالياً. يرجى المحاولة مرة أخرى.",
      "error"
    );
  }
}

// أحداث التصفح
$("subjectModeBtn").addEventListener("click", () => {
  switchMode("subject");
});

$("yearModeBtn").addEventListener("click", () => {
  switchMode("year");
});

$("backBrowseBtn").addEventListener("click", goBackBrowse);

searchInput.addEventListener("input", renderExamCards);

// تشغيل الصفحة - التعديل الخاص بسرعة ظهور المحتوى
async function init() {
  const root = document.documentElement;

  try {
    // التحقق من حساب الطالب أولاً
    const authenticated = await verifyStudent();
    if (!authenticated) return;

    // إظهار الصفحة فور التحقق من الحساب
    root.classList.remove("auth-checking");

    // تحميل المواد والامتحانات
    await loadSubjects();
    await loadExams();

  } catch (error) {
    console.error(error);

    setStatus(
      error.message || "حدث خطأ أثناء تشغيل الصفحة.",
      "error"
    );

  } finally {
    // ضمان ظهور الصفحة حتى عند حدوث خطأ
    root.classList.remove("auth-checking");
  }
}

init();
