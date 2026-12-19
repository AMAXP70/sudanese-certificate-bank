
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const subjectId = params.get("subject");

let user = null;
let subject = null;
let topics = [];
let questions = [];
let index = 0;
let answered = false;
let savedIds = new Set();
let currentSaved = false;
let correctTotal = 0;

function message(text, type = "") {
  $("page-message").textContent = text;
  $("page-message").className = `notice ${type}`.trim();
  $("page-message").hidden = false;
}

function hideMessage() {
  $("page-message").hidden = true;
}

function difficultyName(value) {
  return ({
    easy: "سهل",
    medium: "متوسط",
    hard: "صعب"
  })[value] || "غير محدد";
}

// ===================== التحقق من الحساب والاشتراك =====================

async function authorize() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    window.location.href = "./index.html";
    return false;
  }

  user = data.user;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    !["student", "admin", "moderator"].includes(profile.role)
  ) {
    throw new Error("لا يمكن التحقق من صلاحية هذا الحساب.");
  }

  const { data: allowed, error: accessError } =
    await supabase.rpc("can_access_study_questions");

  if (accessError) {
    throw new Error("تعذر التحقق من صلاحية الاشتراك.");
  }

  if (allowed !== true) {
    message(
      "بنك الأسئلة متاح للطلاب أصحاب الاشتراك النشط فقط. يرجى مراجعة الإدارة.",
      "error"
    );
    return false;
  }

  return true;
}

// ===================== تحميل المادة والموضوعات =====================

async function loadSubject() {
  if (!subjectId) {
    throw new Error(
      "رابط المادة غير مكتمل. ارجع إلى قائمة المواد واختر المادة من جديد."
    );
  }

  const { data, error } = await supabase
    .from("subjects")
    .select("id, name, description")
    .eq("id", subjectId)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) {
    throw new Error("تعذر العثور على المادة المطلوبة.");
  }

  subject = data;

  $("subject-title").textContent = subject.name;
  $("practice-title").textContent = subject.name;
  $("subject-description").textContent =
    subject.description ||
    "اختر الموضوع ومستوى الصعوبة ثم ابدأ الحل مباشرة.";

  const { data: topicData, error: topicError } = await supabase
    .from("topics")
    .select("id, subject_id, title, display_order")
    .eq("subject_id", subject.id)
    .order("display_order", { ascending: true });

  if (topicError) {
    throw new Error("تعذر تحميل موضوعات المادة.");
  }

  topics = topicData || [];

  const select = $("topic-filter");
  select.innerHTML = '<option value="">كل موضوعات المادة</option>';

  topics.forEach(topic => {
    const option = document.createElement("option");
    option.value = topic.id;
    option.textContent = topic.title;
    select.appendChild(option);
  });
}

// ===================== تحميل الأسئلة والخيارات =====================

async function getFilteredQuestions() {
  let query = supabase
    .from("questions")
    .select(
      "id, subject_id, topic_id, question_text, difficulty"
    )
    .eq("subject_id", subject.id)
    .eq("is_active", true);

  const topicId = $("topic-filter").value;
  const difficulty = $("difficulty-filter").value;

  if (topicId) {
    query = query.eq("topic_id", topicId);
  }

  if (difficulty) {
    query = query.eq("difficulty", difficulty);
  }

  const { data, error } = await query.order(
    "created_at",
    { ascending: true }
  );

  if (error) {
    console.error("Questions error:", error);
    throw new Error(
      `تعذر تحميل الأسئلة: ${error.message}`
    );
  }

  const rows = data || [];

  if (!rows.length) {
    return [];
  }

  const ids = rows.map(row => row.id);

  // لا نطلب is_correct من المتصفح.
  const { data: options, error: optionsError } = await supabase
    .from("question_options")
    .select("id, question_id, option_text, display_order")
    .in("question_id", ids)
    .order("display_order", { ascending: true });

  if (optionsError) {
    console.error("Question options error:", optionsError);
    throw new Error(
      `تعذر تحميل الخيارات: ${optionsError.message} | Code: ${optionsError.code || "غير متوفر"}`
    );
  }

  const grouped = new Map();

  (options || []).forEach(option => {
    if (!grouped.has(option.question_id)) {
      grouped.set(option.question_id, []);
    }

    grouped.get(option.question_id).push(option);
  });

  return rows
    .map(question => ({
      ...question,
      options: grouped.get(question.id) || []
    }))
    .filter(question => question.options.length > 0);
}

// ===================== تحديث عدد الأسئلة =====================

async function refreshAvailableCount() {
  try {
    const found = await getFilteredQuestions();

    $("available-count").textContent =
      `عدد الأسئلة المتاحة وفق اختيارك: ${found.length}`;
  } catch (error) {
    console.error(error);
    $("available-count").textContent =
      error.message || "تعذر حساب عدد الأسئلة.";
  }
}

// ===================== الأسئلة المحفوظة =====================

async function loadSaved() {
  const { data, error } = await supabase
    .from("saved_questions")
    .select("question_id")
    .eq("student_id", user.id);

  if (error) {
    console.error("Saved questions error:", error);
    savedIds = new Set();
    return;
  }

  savedIds = new Set(
    (data || []).map(row => row.question_id)
  );
}

// ===================== بدء التدريب =====================

async function startPractice() {
  try {
    $("start-button").disabled = true;
    $("start-button").textContent = "جارٍ تجهيز الأسئلة...";

    questions = await getFilteredQuestions();

    $("practice-panel").hidden = true;
    $("empty-state").hidden = true;
    $("completion-state").hidden = true;

    if (!questions.length) {
      $("empty-state").hidden = false;
      return;
    }

    index = 0;
    correctTotal = 0;

    $("setup-panel").hidden = true;
    $("practice-panel").hidden = false;

    renderQuestion();

    $("practice-panel").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("Start practice error:", error);

    message(
      error.message || "حدث خطأ أثناء تجهيز الأسئلة.",
      "error"
    );

  } finally {
    $("start-button").disabled = false;
    $("start-button").innerHTML =
      'ابدأ الحل الآن <span>←</span>';
  }
}

// ===================== عرض السؤال =====================

function renderQuestion() {
  const q = questions[index];

  answered = false;
  currentSaved = savedIds.has(q.id);

  $("question-counter").textContent =
    `السؤال ${index + 1} من ${questions.length}`;

  $("progress-fill").style.width =
    `${((index + 1) / questions.length) * 100}%`;

  $("question-text").textContent = q.question_text;

  $("question-topic").textContent =
    topics.find(t => t.id === q.topic_id)?.title || "عام";

  $("question-difficulty").textContent =
    difficultyName(q.difficulty);

  $("options-list").innerHTML = "";

  $("answer-feedback").hidden = true;
  $("answer-feedback").innerHTML = "";
  $("answer-feedback").className = "answer-feedback";

  $("next-question").disabled = true;

  $("next-question").textContent =
    index === questions.length - 1
      ? "عرض النتيجة ←"
      : "السؤال التالي ←";

  updateSaveButton();

  const letters = ["أ", "ب", "ج", "د", "هـ", "و"];

  q.options.forEach((option, i) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option-button";
    button.dataset.optionId = option.id;

    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = letters[i] || String(i + 1);

    const text = document.createElement("span");
    text.textContent = option.option_text;

    button.append(letter, text);

    button.addEventListener("click", () => {
      chooseAnswer(option, button);
    });

    $("options-list").appendChild(button);
  });
}

// ===================== تصحيح الإجابة من الخادم =====================

async function chooseAnswer(option, selectedButton) {
  if (answered) return;

  answered = true;

  const q = questions[index];
  const buttons = [
    ...$("options-list").querySelectorAll("button")
  ];

  buttons.forEach(button => {
    button.disabled = true;
  });

  selectedButton.classList.add("selected");

  const feedback = $("answer-feedback");
  feedback.hidden = false;
  feedback.innerHTML = "";
  feedback.className = "answer-feedback";

  const loading = document.createElement("p");
  loading.textContent = "جارٍ التحقق من إجابتك...";
  feedback.appendChild(loading);

  $("next-question").disabled = true;

  try {
    // التصحيح والحفظ يتمان داخل Supabase.
    const { data, error } = await supabase.rpc(
      "submit_student_answer",
      {
        p_question_id: q.id,
        p_selected_option_id: option.id
      }
    );

    if (error) {
      console.error("Answer submission error:", error);
      throw new Error(error.message || "تعذر التحقق من الإجابة.");
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (
      !result ||
      typeof result.is_correct !== "boolean"
    ) {
      throw new Error("استجابة التصحيح غير مكتملة.");
    }

    const isCorrect = result.is_correct;

    if (isCorrect) {
      correctTotal++;
    }

    feedback.innerHTML = "";
    feedback.className = "answer-feedback";
    feedback.classList.add(isCorrect ? "good" : "bad");

    selectedButton.classList.remove("selected");
    selectedButton.classList.add(
      isCorrect ? "correct" : "wrong"
    );

    // تمييز الإجابة الصحيحة بعد استلام نتيجة الخادم فقط.
    if (result.correct_option_id) {
      const correctButton = buttons.find(
        button =>
          button.dataset.optionId === result.correct_option_id
      );

      if (correctButton) {
        correctButton.classList.add("correct");
      }
    }

    const heading = document.createElement("strong");

    heading.textContent = isCorrect
      ? "إجابة صحيحة، أحسنت!"
      : "الإجابة غير صحيحة.";

    feedback.appendChild(heading);

    if (result.already_solved === true) {
      const note = document.createElement("p");
      note.textContent =
        "سبق أن أجبت عن هذا السؤال، وتم استرجاع نتيجتك السابقة.";
      feedback.appendChild(note);
    }

    if (result.correct_answer) {
      const answer = document.createElement("p");
      answer.textContent =
        `الإجابة الصحيحة: ${result.correct_answer}`;
      feedback.appendChild(answer);
    }

    if (result.explanation) {
      const explanation = document.createElement("p");
      explanation.textContent =
        `التوضيح: ${result.explanation}`;
      feedback.appendChild(explanation);
    }

    $("next-question").disabled = false;

  } catch (error) {
    console.error("Answer processing error:", error);

    feedback.innerHTML = "";

    const heading = document.createElement("strong");
    heading.textContent = "تعذر التحقق من الإجابة.";

    const detail = document.createElement("p");
    detail.textContent =
      error.message || "حدث خطأ غير متوقع. حاول مرة أخرى.";

    feedback.append(heading, detail);

    // السماح بإعادة المحاولة عند فشل الاتصال أو التصحيح.
    answered = false;

    buttons.forEach(button => {
      button.disabled = false;
      button.classList.remove("selected");
    });

    $("next-question").disabled = true;
  }
}

// ===================== زر حفظ السؤال =====================

function updateSaveButton() {
  $("save-question").classList.toggle(
    "saved",
    currentSaved
  );

  $("save-question").setAttribute(
    "aria-pressed",
    String(currentSaved)
  );

  $("save-question").textContent =
    currentSaved ? "★ السؤال محفوظ" : "☆ حفظ السؤال";
}

async function toggleSave() {
  const q = questions[index];

  if (!q) return;

  $("save-question").disabled = true;

  try {
    if (currentSaved) {
      const { error } = await supabase
        .from("saved_questions")
        .delete()
        .eq("student_id", user.id)
        .eq("question_id", q.id);

      if (error) throw error;

      savedIds.delete(q.id);
      currentSaved = false;

    } else {
      const { error } = await supabase
        .from("saved_questions")
        .insert({
          student_id: user.id,
          question_id: q.id
        });

      if (error) throw error;

      savedIds.add(q.id);
      currentSaved = true;
    }

    updateSaveButton();

  } catch (error) {
    console.error("Toggle save error:", error);

    message(
      "تعذر تحديث قائمة الأسئلة المحفوظة. حاول مرة أخرى.",
      "error"
    );

  } finally {
    $("save-question").disabled = false;
  }
}

// ===================== إنهاء التدريب =====================

function finishPractice() {
  $("practice-panel").hidden = true;
  $("completion-state").hidden = false;

  const percent = questions.length
    ? Math.round((correctTotal / questions.length) * 100)
    : 0;

  $("completion-summary").textContent =
    `أجبت إجابة صحيحة عن ${correctTotal} من ${questions.length} سؤالاً. نسبة الإجابات الصحيحة: ${percent}%.`;

  $("completion-state").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// ===================== أحداث الصفحة =====================

$("topic-filter").addEventListener(
  "change",
  refreshAvailableCount
);

$("difficulty-filter").addEventListener(
  "change",
  refreshAvailableCount
);

$("start-button").addEventListener(
  "click",
  startPractice
);

$("next-question").addEventListener("click", () => {
  if (!answered) return;

  if (index < questions.length - 1) {
    index++;
    renderQuestion();
  } else {
    finishPractice();
  }
});

$("finish-button").addEventListener(
  "click",
  finishPractice
);

$("save-question").addEventListener(
  "click",
  toggleSave
);

$("change-settings").addEventListener("click", () => {
  $("empty-state").hidden = true;
  $("setup-panel").hidden = false;
});

$("new-session").addEventListener("click", () => {
  $("completion-state").hidden = true;
  $("setup-panel").hidden = false;

  refreshAvailableCount();

  $("setup-panel").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// ===================== تشغيل الصفحة =====================

async function init() {
  try {
    const allowed = await authorize();

    if (!allowed) return;

    await loadSubject();
    await loadSaved();

    $("setup-panel").hidden = false;

    hideMessage();

    await refreshAvailableCount();

  } catch (error) {
    console.error("Page initialization error:", error);

    message(
      error?.message || "حدث خطأ أثناء فتح صفحة المادة.",
      "error"
    );
  }
}

init();
