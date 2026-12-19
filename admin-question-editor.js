import { supabase } from "./supabase.js";

const $ = (id) => document.getElementById(id);
const SERVICE = "admin-service";
let topics = [];
let editingQuestion = null;

function esc(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

async function adminAction(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke(SERVICE, {
    body: { action, ...payload }
  });
  if (error) {
    let message = error.message;
    try {
      const details = await error.context?.json?.();
      message = details?.error || details?.message || message;
    } catch (_) {}
    throw new Error(message || "تعذر الاتصال بالخدمة.");
  }
  if (!data?.success) throw new Error(data?.error || "فشلت العملية.");
  return data.data;
}

function notify(message) {
  window.alert(message);
}

function topicOptions(subjectId, selectedId = "") {
  const rows = topics.filter(item => item.subject_id === subjectId);
  return `<option value="">بدون موضوع</option>${rows.map(item =>
    `<option value="${esc(item.id)}" ${item.id === selectedId ? "selected" : ""}>${esc(item.title)}</option>`
  ).join("")}`;
}

function ensureTopicField() {
  const subject = $("questionSubject");
  if (!subject) throw new Error("لم يتم العثور على حقل المادة questionSubject.");
  let topic = $("questionTopic");
  if (!topic) {
    const wrapper = document.createElement("div");
    wrapper.className = subject.parentElement?.className || "question-topic-field";
    wrapper.innerHTML = `<label for="questionTopic">موضوع المادة</label><select id="questionTopic" name="topic_id"><option value="">بدون موضوع</option></select>`;
    const subjectWrapper = subject.closest(".form-group,.form-field,.field,.mb-3") || subject.parentElement;
    subjectWrapper?.after(wrapper);
    topic = wrapper.querySelector("#questionTopic");
  }
  return topic;
}

function populateTopics(selectedId = "") {
  const subject = $("questionSubject");
  const topic = ensureTopicField();
  topic.innerHTML = topicOptions(subject.value, selectedId);
}

function optionRow(letter, value = "", correct = false, locked = false) {
  return `<div class="question-option-row" style="display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:9px;align-items:center;margin:8px 0">
    <strong>${letter}</strong>
    <input type="text" class="question-option-text" maxlength="1000" value="${esc(value)}" placeholder="الخيار ${letter}" ${locked ? "readonly" : "required"}>
    <label style="display:flex;gap:5px;align-items:center;white-space:nowrap"><input type="radio" name="correctQuestionOption" class="question-option-correct" ${correct ? "checked" : ""} required> صحيحة</label>
  </div>`;
}

function renderOptions(type = "mcq", saved = []) {
  const container = $("questionOptionsContainer");
  if (!container) throw new Error("لم يتم العثور على questionOptionsContainer.");
  const label = container.previousElementSibling;
  const addButton = $("addQuestionOptionBtn");
  if (type === "direct") {
    container.innerHTML = "";
    container.style.display = "none";
    if (label?.tagName === "LABEL") label.style.display = "none";
    if (addButton) addButton.style.display = "none";
    return;
  }
  container.style.display = "";
  if (label?.tagName === "LABEL") label.style.display = "";
  if (addButton) addButton.style.display = "none";
  if (type === "true_false") {
    const yes = saved.find(x => /^(صح|صحيح|true)$/i.test(String(x.option_text).trim()));
    const no = saved.find(x => /^(خطأ|خاطئ|false)$/i.test(String(x.option_text).trim()));
    container.innerHTML = optionRow("✓", "صح", Boolean(yes?.is_correct), true) + optionRow("✕", "خطأ", Boolean(no?.is_correct), true);
    return;
  }
  const rows = [0, 1, 2, 3].map(i => saved[i] || {});
  container.innerHTML = rows.map((x, i) => optionRow(String.fromCharCode(65 + i), x.option_text || "", Boolean(x.is_correct))).join("");
}

function setQuestionType(type, saved = []) {
  renderOptions(type, saved);
}

function moveFieldNear(inputId, beforeId) {
  const input = $(inputId), before = $(beforeId);
  if (!input || !before) return;
  const a = input.closest(".form-group,.form-field,.field,.mb-3") || input.parentElement;
  const b = before.closest(".form-group,.form-field,.field,.mb-3") || before.parentElement;
  if (a && b && a.parentElement === b.parentElement) b.before(a);
}

function arrangeFields() {
  // Place the subject and topic selectors before the question text when their wrappers share a parent.
  moveFieldNear("questionSubject", "questionText");
  moveFieldNear("questionDifficulty", "questionText");
  const topic = $("questionTopic");
  const subject = $("questionSubject");
  const topicWrap = topic?.closest(".form-group,.form-field,.field,.mb-3") || topic?.parentElement;
  const subjectWrap = subject?.closest(".form-group,.form-field,.field,.mb-3") || subject?.parentElement;
  if (topicWrap && subjectWrap && topicWrap.parentElement === subjectWrap.parentElement) subjectWrap.after(topicWrap);
}

async function openQuestion(question = null) {
  const subject = $("questionSubject");
  const typeInput = $("questionType");
  if (!subject || !typeInput || !$("questionOptionsContainer")) {
    throw new Error("حقول نموذج السؤال غير مكتملة في صفحة الإدارة.");
  }
  const subjects = [...subject.options].filter(option => option.value);
  if (!subjects.length) throw new Error("حمّل المواد الدراسية أولاً ثم افتح نموذج السؤال.");
  topics = await adminAction("list_topics");
  if (!Array.isArray(topics)) topics = [];
  editingQuestion = question;

  if (question) {
    $("questionId").value = question.id;
    $("questionText").value = question.question_text || "";
    subject.value = question.subject_id || "";
    typeInput.value = question.question_type || "mcq";
    $("questionDifficulty").value = question.difficulty || "medium";
    $("questionExplanation").value = question.explanation || "";
    if ($("questionRecommended")) $("questionRecommended").checked = Boolean(question.is_recommended);
    if ($("questionActive")) $("questionActive").checked = question.is_active !== false;
  } else {
    $("questionId").value = "";
    $("questionText").value = "";
    typeInput.value = "mcq";
    $("questionDifficulty").value = "medium";
    $("questionExplanation").value = "";
    if ($("questionRecommended")) $("questionRecommended").checked = false;
    if ($("questionActive")) $("questionActive").checked = true;
  }

  populateTopics(question?.topic_id || "");
  let saved = [];
  if (question && question.question_type !== "direct") {
    saved = await adminAction("get_question_options", { question_id: question.id });
    if (!Array.isArray(saved)) saved = [];
  }
  setQuestionType(typeInput.value, saved);
  arrangeFields();
  const modal = $("questionModal");
  modal.hidden = false;
  modal.removeAttribute("hidden");
  modal.classList.add("active", "show");
  modal.style.display = "flex";
}

function getOptions() {
  const type = $("questionType").value;
  if (type === "direct") return [];
  const rows = [...$("questionOptionsContainer").querySelectorAll(".question-option-row")];
  const options = rows.map(row => ({
    option_text: row.querySelector(".question-option-text")?.value.trim() || "",
    is_correct: Boolean(row.querySelector(".question-option-correct")?.checked)
  }));
  if (type === "mcq" && options.length !== 4) throw new Error("يجب أن يحتوي سؤال الاختيار من متعدد على أربعة خيارات A وB وC وD.");
  if (options.some(x => !x.option_text)) throw new Error("أكمل جميع خيارات الإجابة.");
  if (options.filter(x => x.is_correct).length !== 1) throw new Error("حدد إجابة صحيحة واحدة فقط.");
  return options;
}

async function saveQuestion(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
  const id = $("questionId")?.value || "";
  const subjectId = $("questionSubject")?.value;
  const topicId = $("questionTopic")?.value || null;
  const questionText = $("questionText")?.value.trim();
  const type = $("questionType")?.value || "mcq";
  if (!subjectId || !questionText) throw new Error("حدد المادة واكتب نص السؤال.");
  const options = getOptions(); // Validate all options before creating/updating the question.
  const payload = {
    subject_id: subjectId,
    topic_id: topicId,
    question_text: questionText,
    question_type: type,
    difficulty: $("questionDifficulty")?.value || "medium",
    explanation: $("questionExplanation")?.value.trim() || "",
    is_recommended: $("questionRecommended")?.checked ?? false,
    is_active: $("questionActive")?.checked ?? true
  };
  const button = event.submitter || $("questionForm")?.querySelector('[type="submit"]');
  if (button) button.disabled = true;
  try {
    let questionId = id;
    if (id) await adminAction("update_questions", { id, ...payload });
    else {
      const created = await adminAction("create_questions", payload);
      questionId = created?.id || created?.question?.id;
    }
    if (type !== "direct") {
      if (!questionId) throw new Error("تم حفظ السؤال لكن لم يصل معرّف السؤال لحفظ الخيارات.");
      await adminAction("save_question_options", { question_id: questionId, options });
    }
    const modal = $("questionModal");
    modal.classList.remove("active", "show");
    modal.style.display = "none";
    modal.hidden = true;
    notify(id ? "تم تحديث السؤال." : "تمت إضافة السؤال.");
    location.reload();
  } finally {
    if (button) button.disabled = false;
  }
}

// Capture handlers run before the legacy handlers, preventing duplicate saves and prompt-based editing.
document.addEventListener("click", async event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const add = target.closest("#addQuestionBtn");
  const edit = target.closest('[data-edit="question"]');
  if (add) {
    event.preventDefault(); event.stopImmediatePropagation();
    try { await openQuestion(); } catch (error) { notify(error.message); }
  } else if (edit) {
    event.preventDefault(); event.stopImmediatePropagation();
    const question = (window.__adminQuestions || []).find(x => x.id === edit.dataset.id);
    // Legacy table data is not exposed globally; fetch the record from the service as a fallback.
    try {
      let item = question;
      if (!item) {
        const all = await adminAction("list_questions");
        item = (Array.isArray(all) ? all : []).find(x => x.id === edit.dataset.id);
      }
      if (!item) throw new Error("لم يتم العثور على السؤال المطلوب.");
      await openQuestion(item);
    } catch (error) { notify(error.message); }
  }
}, true);

$("questionSubject")?.addEventListener("change", () => populateTopics());
$("questionType")?.addEventListener("change", event => setQuestionType(event.target.value));
$("questionForm")?.addEventListener("submit", event => {
  saveQuestion(event).catch(error => notify(error.message || "تعذر حفظ السؤال."));
}, true);
