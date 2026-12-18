
import { supabase } from "./supabase.js";

const SERVICE = "admin-service";
const WHATSAPP_URL = "https://wa.me/256765367723?text=" +
  encodeURIComponent("السلام عليكم، أرغب في الاشتراك في بنك الشهادة السودانية.");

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

// قراءة تفاصيل الخطأ القادمة من Edge Function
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
    // نحتفظ برسالة الخطأ الأصلية إذا تعذرت قراءة التفاصيل
  }

  return { message, status, code };
}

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

// تحميل الامتحانات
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

// عرض بطاقة الاشتراك
function showSubscriptionCard(reason = "") {
  document.getElementById("subscriptionOverlay")?.remove();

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
  Object.assign(icon.style, {
    fontSize: "42px",
    color: "#d6b568",
    marginBottom: "12px"
  });

  const title = document.createElement("h2");
  title.textContent = "افتح جميع الامتحانات";
  Object.assign(title.style, {
    color: "#e2c477",
    fontSize: "23px",
    margin: "0 0 12px"
  });

  const description = document.createElement("p");
  description.textContent =
    reason === "trial_limit"
      ? "لقد استخدمت امتحان التجربة المتاح لك. اشترك الآن للوصول إلى بقية الامتحانات."
      : "للوصول إلى هذا الامتحان والاستفادة من جميع الامتحانات السابقة، يرجى الاشتراك في بنك الشهادة السودانية.";

  Object.assign(description.style, {
    color: "#d0cec7",
    lineHeight: "1.9",
    fontSize: "15px",
    margin: "0 0 20px"
  });

  const priceBox = document.createElement("div");

  Object.assign(priceBox.style, {
    background: "#292822",
    border: "1px solid #9e8244",
    borderRadius: "13px",
    padding: "18px",
    marginBottom: "20px"
  });

  const priceLabel = document.createElement("div");
  priceLabel.textContent = "سعر الاشتراك";
  priceLabel.style.color = "#c8c2b2";
  priceLabel.style.fontSize = "14px";
  priceLabel.style.marginBottom = "8px";

  const price = document.createElement("div");
  price.textContent = "20,000 SD";
  Object.assign(price.style, {
    color: "#e5c574",
    fontSize: "30px",
    fontWeight: "bold"
  });

  priceBox.append(priceLabel, price);

  const subscribeButton = document.createElement("a");
  subscribeButton.href = WHATSAPP_URL;
  subscribeButton.target = "_blank";
  subscribeButton.rel = "noopener noreferrer";
  subscribeButton.textContent = "اشترك الآن";

  Object.assign(subscribeButton.style, {
    display: "block",
    background: "linear-gradient(135deg,#d9bb70,#a9873f)",
    color: "#171716",
    textDecoration: "none",
    padding: "14px",
    borderRadius: "10px",
    fontWeight: "bold",
    fontSize: "17px",
    marginBottom: "12px"
  });

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "العودة إلى الامتحانات";

  Object.assign(closeButton.style, {
    width: "100%",
    background: "transparent",
    color: "#d0cec7",
    border: "1px solid #55534b",
    borderRadius: "10px",
    padding: "12px",
    cursor: "pointer",
    fontSize: "14px"
  });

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

// عرض الامتحانات
function renderExams() {
  const search = searchInput.value.trim().toLowerCase();
  const subjectId = subjectFilter.value;

  const filtered = exams.filter(exam => {
    const subject = subjectsById.get(exam.subject_id) || "";
    const text =
      `${exam.title || ""} ${exam.exam_year || ""} ${subject}`.toLowerCase();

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
      answerButton.addEventListener("click", () =>
        openPDF(exam.id, "answer")
      );
      actions.appendChild(answerButton);
    }

    card.append(top, title, subject, actions);
    examsGrid.appendChild(card);
  });

  hideStatus();
}

// فتح ملف PDF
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
    console.error("PDF access error:", error);

    pdfWindow.close();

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
      "تعذر فتح ملف PDF حالياً. يرجى المحاولة مرة أخرى.",
      "error"
    );
  }
}

searchInput.addEventListener("input", renderExams);
subjectFilter.addEventListener("change", renderExams);

// تشغيل الصفحة
async function init() {
  try {
    const authenticated = await verifyStudent();
    if (!authenticated) return;

    await loadSubjects();
    await loadExams();

  } catch (error) {
    console.error(error);
    setStatus(
      error.message || "حدث خطأ أثناء تشغيل الصفحة.",
      "error"
    );

  } finally {
    document.documentElement.classList.remove("auth-checking");
  }
}

init();
