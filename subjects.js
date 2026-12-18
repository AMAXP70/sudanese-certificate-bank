

import { supabase } from "./supabase.js";

// =====================================
// عناصر الصفحة
// =====================================

const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");

const subjectsSection = document.getElementById("subjectsSection");
const subjectsGrid = document.getElementById("subjectsGrid");

const contentSection = document.getElementById("contentSection");
const backToSubjects = document.getElementById("backToSubjects");
const selectedSubjectName = document.getElementById("selectedSubjectName");

const topicsList = document.getElementById("topicsList");
const questionsList = document.getElementById("questionsList");

let currentStudent = null;
let currentSubject = null;

// =====================================
// أدوات مساعدة
// =====================================

function showLoading(message = "جارٍ التحميل...") {
  loading.textContent = message;
  loading.hidden = false;
  errorMessage.textContent = "";
}

function hideLoading() {
  loading.hidden = true;
}

function showError(message) {
  errorMessage.textContent = message;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function showEmpty(container, message) {
  container.replaceChildren(
    createElement("div", "message", message)
  );
}

// =====================================
// التحقق من الطالب
// =====================================

async function checkStudent() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    window.location.replace("login.html");
    return false;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "student") {
    window.location.replace("login.html");
    return false;
  }

  currentStudent = profile;
  return true;
}

// =====================================
// تحميل المواد
// =====================================

async function loadSubjects() {
  showLoading("جارٍ تحميل المواد الدراسية...");

  const { data: subjects, error } = await supabase
    .from("subjects")
    .select("id, name, description, image_url")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  hideLoading();

  if (error) {
    console.error("Subjects error:", error);
    showError("تعذر تحميل المواد. حاول مرة أخرى.");
    return;
  }

  if (!subjects || subjects.length === 0) {
    showEmpty(subjectsGrid, "لا توجد مواد دراسية متاحة حالياً.");
    return;
  }

  subjectsGrid.replaceChildren();

  subjects.forEach(subject => {
    const card = createElement("article", "subject-card");
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    card.append(
      createElement("div", "subject-icon", "📚"),
      createElement("h3", "", subject.name),
      createElement(
        "p",
        "",
        subject.description || "اضغط لاستعراض الموضوعات والأسئلة"
      )
    );

    card.addEventListener("click", () => openSubject(subject));

    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openSubject(subject);
      }
    });

    subjectsGrid.appendChild(card);
  });
}

// =====================================
// فتح المادة
// =====================================

async function openSubject(subject) {
  currentSubject = subject;

  subjectsSection.hidden = true;
  contentSection.hidden = false;

  selectedSubjectName.textContent = subject.name;

  topicsList.replaceChildren();
  questionsList.replaceChildren();

  showLoading("جارٍ تحميل موضوعات المادة...");

  const { data: topics, error } = await supabase
    .from("topics")
    .select("id, title, description")
    .eq("subject_id", subject.id)
    .order("display_order", { ascending: true });

  hideLoading();

  if (error) {
    console.error("Topics error:", error);
    showError("تعذر تحميل موضوعات المادة.");
    return;
  }

  if (topics && topics.length) {
    topics.forEach(topic => {
      const card = createElement("article", "topic-card");
      card.tabIndex = 0;
      card.setAttribute("role", "button");

      card.append(
        createElement("h3", "", topic.title),
        createElement(
          "p",
          "",
          topic.description || "اضغط لعرض أسئلة الموضوع"
        )
      );

      card.addEventListener("click", () => loadQuestions(topic.id));

      card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          loadQuestions(topic.id);
        }
      });

      topicsList.appendChild(card);
    });
  } else {
    showEmpty(topicsList, "لا توجد موضوعات مسجلة لهذه المادة.");
  }

  // الأسئلة المرتبطة بالمادة مباشرة والتي ليس لها موضوع
  await loadQuestions(null);
}

// =====================================
// تحميل الأسئلة
// =====================================

async function loadQuestions(topicId) {
  if (!currentSubject) return;

  questionsList.replaceChildren();

  showLoading("جارٍ تحميل الأسئلة...");

  let query = supabase
    .from("questions")
    .select(`
      id,
      question_text,
      question_type,
      difficulty,
      explanation
    `)
    .eq("subject_id", currentSubject.id)
    .eq("is_active", true);

  if (topicId) {
    query = query.eq("topic_id", topicId);
  } else {
    query = query.is("topic_id", null);
  }

  const { data: questions, error } = await query.order(
    "created_at",
    { ascending: true }
  );

  hideLoading();

  if (error) {
  console.error("Questions error:", error);

  showError(
    `خطأ تحميل الأسئلة: ${error.message}`
  );

  return;
}
  if (!questions || questions.length === 0) {
    showEmpty(
      questionsList,
      topicId
        ? "لا توجد أسئلة في هذا الموضوع حالياً."
        : "لا توجد أسئلة مرتبطة بالمادة مباشرة."
    );
    return;
  }

  const heading = createElement(
    "h2",
    "",
    topicId ? "أسئلة الموضوع" : "أسئلة المادة"
  );

  questionsList.appendChild(heading);

  for (let i = 0; i < questions.length; i++) {
    await renderQuestion(questions[i], i + 1);
  }
}

// =====================================
// عرض السؤال والخيارات
// =====================================

async function renderQuestion(question, number) {
  const card = createElement("article", "question-card");

  card.appendChild(
    createElement(
      "h3",
      "",
      `${number}. ${question.question_text}`
    )
  );

  if (question.question_type !== "mcq") {
    card.appendChild(
      createElement("p", "message", "نوع السؤال غير مدعوم حالياً.")
    );

    questionsList.appendChild(card);
    return;
  }

  const { data: options, error } = await supabase
    .from("question_options")
    .select("id, option_text, display_order")
    .eq("question_id", question.id)
    .order("display_order", { ascending: true });

  if (error) {
    console.error("Options error:", error);

    card.appendChild(
      createElement("p", "error", "تعذر تحميل خيارات السؤال.")
    );

    questionsList.appendChild(card);
    return;
  }

  if (!options || options.length === 0) {
    card.appendChild(
      createElement("p", "message", "لا توجد خيارات لهذا السؤال.")
    );

    questionsList.appendChild(card);
    return;
  }

  const optionsContainer = createElement("div", "options-container");
  const submitButton = createElement("button", "back-btn", "تأكيد الإجابة");
  const resultMessage = createElement("p", "message", "");
  const explanation = createElement("div", "explanation", "");

  submitButton.type = "button";
  submitButton.disabled = true;
  explanation.hidden = true;

  let selectedOption = null;

  options.forEach(option => {
    const label = createElement("label", "option");
    const radio = document.createElement("input");

    radio.type = "radio";
    radio.name = `question-${question.id}`;
    radio.value = option.id;

    radio.addEventListener("change", () => {
      selectedOption = option;
      submitButton.disabled = false;
    });

    label.append(
      radio,
      document.createTextNode(option.option_text)
    );

    optionsContainer.appendChild(label);
  });

  submitButton.addEventListener("click", async () => {
    if (!selectedOption || !currentStudent) return;

    submitButton.disabled = true;
    submitButton.textContent = "جارٍ حفظ الإجابة...";

    const { error: saveError } = await supabase
      .from("student_answers")
      .insert({
        student_id: currentStudent.id,
        question_id: question.id,
        selected_option_id: selectedOption.id,
        is_correct: null
      });

    if (saveError) {
      console.error("Save answer error:", saveError);

      resultMessage.textContent = "تعذر حفظ الإجابة. حاول مرة أخرى.";
      submitButton.disabled = false;
      submitButton.textContent = "إعادة المحاولة";
      return;
    }

    resultMessage.textContent = "تم حفظ إجابتك بنجاح.";
    submitButton.textContent = "تمت الإجابة";
    submitButton.disabled = true;

    optionsContainer.querySelectorAll("input").forEach(input => {
      input.disabled = true;
    });

    if (question.explanation) {
      explanation.textContent = `الشرح: ${question.explanation}`;
      explanation.hidden = false;
    }
  });

  card.append(
    optionsContainer,
    submitButton,
    resultMessage,
    explanation
  );

  questionsList.appendChild(card);
}

// =====================================
// العودة إلى المواد
// =====================================

backToSubjects.addEventListener("click", () => {
  contentSection.hidden = true;
  subjectsSection.hidden = false;

  currentSubject = null;

  topicsList.replaceChildren();
  questionsList.replaceChildren();

  errorMessage.textContent = "";
});

// =====================================
// تشغيل الصفحة
// =====================================

async function init() {
  try {
    const authenticated = await checkStudent();

    if (!authenticated) return;

    await loadSubjects();

  } catch (error) {
    console.error("Page initialization error:", error);
    hideLoading();
    showError("حدث خطأ أثناء تشغيل الصفحة.");
  }
}

init();
