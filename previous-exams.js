
import { supabase } from "./supabase.js";

const SERVICE = "admin-service";

const statusMessage = document.getElementById("statusMessage");
const examsGrid = document.getElementById("examsGrid");
const searchInput = document.getElementById("searchInput");
const subjectFilter = document.getElementById("subjectFilter");

let exams = [];
let subjectsById = new Map();

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

function setStatus(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`.trim();
  statusMessage.hidden = false;
}

function hideStatus() {
  statusMessage.hidden = true;
}

async function callService(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke(SERVICE, {
    body: { action, ...payload }
  });

  if (error) throw new Error(error.message);

  if (!data?.success) {
    throw new Error(data?.error || "تعذر تنفيذ الطلب.");
  }

  return data.data;
}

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

async function loadSubjects() {
  const { data, error } = await supabase
    .from("subjects")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) throw new Error("تعذر تحميل المواد.");

  subjectsById = new Map(
    (data || []).map(subject => [subject.id, subject.name])
  );

  subjectFilter.innerHTML = '<option value="">كل المواد</option>';

  (data || []).forEach(subject => {
    const option = document.createElement("option");
    option.value = subject.id;
    option.textContent = subject.name;
    subjectFilter.appendChild(option);
  });
}

async function loadExams() {
  setStatus("جارٍ تحميل الامتحانات السابقة...");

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

    renderExams();

  } catch (error) {
    console.error(error);
    setStatus(`تعذر تحميل الامتحانات: ${error.message}`, "error");
  }
}

function renderExams() {
  const search = searchInput.value.trim().toLowerCase();
  const subjectId = subjectFilter.value;

  const filtered = exams.filter(exam => {
    const subject = subjectsById.get(exam.subject_id) || "";
    const text = `${exam.title || ""} ${exam.exam_year || ""} ${subject}`.toLowerCase();

    return (!subjectId || exam.subject_id === subjectId) &&
      (!search || text.includes(search));
  });

  examsGrid.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const title = document.createElement("strong");
    title.textContent = exams.length
      ? "لا توجد نتائج مطابقة"
      : "لا توجد امتحانات مضافة حالياً";

    const detail = document.createElement("span");
    detail.textContent = exams.length
      ? "جرّب تغيير البحث أو المادة."
      : "ستظهر الامتحانات هنا بعد إضافتها من الإدارة.";

    empty.append(title, detail);
    examsGrid.appendChild(empty);
    hideStatus();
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
    year.textContent = exam.exam_year || "سنة غير محددة";

    top.append(icon, year);

    const title = document.createElement("h2");
    title.textContent = exam.title || "امتحان سابق";

    const subject = document.createElement("div");
    subject.className = "exam-subject";
    subject.textContent =
      subjectsById.get(exam.subject_id) || "مادة غير محددة";

    const actions = document.createElement("div");
    actions.className = "exam-actions";

    const examButton = document.createElement("button");
    examButton.type = "button";
    examButton.className = "action-btn";
    examButton.textContent = "عرض الامتحان PDF";
    examButton.addEventListener("click", () => openPDF(exam.id, "exam"));

    actions.appendChild(examButton);

    if (exam.answer_pdf_url) {
      const answerButton = document.createElement("button");
      answerButton.type = "button";
      answerButton.className = "action-btn secondary";
      answerButton.textContent = "الإجابة النموذجية";
      answerButton.addEventListener(
        "click",
        () => openPDF(exam.id, "answer")
      );
      actions.appendChild(answerButton);
    }

    card.append(top, title, subject, actions);
    examsGrid.appendChild(card);
  });

  hideStatus();
}

async function openPDF(examId, kind) {
  const pdfWindow = window.open("about:blank", "_blank");

  if (!pdfWindow) {
    setStatus("اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.", "error");
    return;
  }

  try {
    const result = await callService("previous_exam_signed_url", {
      id: examId,
      kind
    });

    if (!result?.signed_url) {
      throw new Error("لم يصل رابط ملف PDF.");
    }

    pdfWindow.location.replace(result.signed_url);

  } catch (error) {
    pdfWindow.close();

    let message = error.message || "تعذر فتح الملف.";

    if (/one previous exam only/i.test(message)) {
      message = "التجربة تسمح بفتح امتحان سابق واحد فقط.";
    } else if (/open the exam pdf first/i.test(message)) {
      message = "افتح الامتحان أولاً قبل الإجابة النموذجية.";
    }

    setStatus(message, "error");
  }
}

searchInput.addEventListener("input", renderExams);
subjectFilter.addEventListener("change", renderExams);

async function init() {
  try {
    const authenticated = await verifyStudent();
    if (!authenticated) return;

    await loadSubjects();
    await loadExams();

  } catch (error) {
    console.error(error);
    setStatus(error.message || "حدث خطأ أثناء تشغيل الصفحة.", "error");

  } finally {
    document.documentElement.classList.remove("auth-checking");
  }
}

init();
