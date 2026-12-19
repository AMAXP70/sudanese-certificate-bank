import { supabase } from "./supabase.js";

const els = {
  message: document.getElementById("page-message"),
  content: document.getElementById("bank-content"),
  subjects: document.getElementById("subjects-grid"),
  topic: document.getElementById("topic-filter"),
  difficulty: document.getElementById("difficulty-filter"),
  practice: document.getElementById("practice-panel"),
  empty: document.getElementById("empty-state"),
  subjectTitle: document.getElementById("selected-subject-title"),
  subtitle: document.getElementById("practice-subtitle"),
  counter: document.getElementById("question-counter"),
  progress: document.getElementById("progress-fill"),
  topicLabel: document.getElementById("question-topic"),
  difficultyLabel: document.getElementById("question-difficulty"),
  save: document.getElementById("save-question"),
  question: document.getElementById("question-text"),
  options: document.getElementById("options-list"),
  feedback: document.getElementById("answer-feedback"),
  next: document.getElementById("next-question"),
  back: document.getElementById("back-to-subjects")
};

let currentUser = null;
let subjects = [];
let topics = [];
let questions = [];
let currentIndex = 0;
let selectedSubject = null;
let savedQuestionIds = new Set();
let answeredCurrent = false;
let isSavedCurrent = false;

function showMessage(message, type = "") {
  els.message.textContent = message;
  els.message.className = `notice ${type}`.trim();
  els.message.hidden = false;
}
function hideMessage() { els.message.hidden = true; }

function difficultyName(value) {
  return ({ easy: "سهل", medium: "متوسط", hard: "صعب" })[value] || "غير محدد";
}

async function checkAccess() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error("تعذر التحقق من جلسة الدخول. يرجى تسجيل الدخول مجدداً.");
  currentUser = authData?.user;
  if (!currentUser) {
    window.location.href = "./index.html";
    return false;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (profileError) throw new Error("تعذر التحقق من بيانات الحساب.");
  if (!profile || !["student", "admin", "moderator"].includes(profile.role)) {
    throw new Error("هذا القسم متاح لحسابات الطلاب والإدارة فقط.");
  }

  const { data: allowed, error: accessError } = await supabase.rpc("can_access_study_questions");
  if (accessError) throw new Error("تعذر التحقق من صلاحية الاشتراك. حاول مرة أخرى أو تواصل مع الإدارة.");
  if (allowed !== true) {
    showMessage("الوصول إلى بنك الأسئلة متاح للمشتركين ذوي الاشتراك النشط فقط. يرجى مراجعة الإدارة لتفعيل اشتراكك.", "error");
    return false;
  }
  return true;
}

async function loadSubjects() {
  const { data, error } = await supabase
    .from("subjects")
    .select("id, name, description, image_url, display_order")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error("تعذر تحميل المواد الدراسية.");
  subjects = data || [];
  renderSubjects();
}

function renderSubjects() {
  els.subjects.innerHTML = "";
  if (!subjects.length) {
    els.subjects.innerHTML = '<div class="empty-state"><div class="empty-icon">✧</div><h3>لا توجد مواد متاحة حالياً</h3><p>ستظهر المواد هنا عند إضافتها وتفعيلها من الإدارة.</p></div>';
    return;
  }

  subjects.forEach((subject, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `subject-card${selectedSubject?.id === subject.id ? " active" : ""}`;
    button.innerHTML = `<span class="subject-icon">✦</span><strong></strong><small></small>`;
    button.querySelector("strong").textContent = subject.name;
    button.querySelector("small").textContent = subject.description || "اضغط لعرض أسئلة المادة";
    button.addEventListener("click", () => chooseSubject(subject));
    els.subjects.appendChild(button);
  });
}

async function chooseSubject(subject) {
  selectedSubject = subject;
  renderSubjects();
  els.practice.hidden = true;
  els.empty.hidden = true;
  els.topic.disabled = true;
  els.topic.innerHTML = '<option value="">جارٍ تحميل الموضوعات...</option>';
  showMessage(`جارٍ تحميل أسئلة مادة ${subject.name}...`);

  const { data: topicData, error: topicError } = await supabase
    .from("topics")
    .select("id, subject_id, title, description, display_order")
    .eq("subject_id", subject.id)
    .order("display_order", { ascending: true });

  if (topicError) {
    showMessage("تعذر تحميل موضوعات المادة. تحقق من صلاحيات قراءة جدول الموضوعات.", "error");
    return;
  }
  topics = topicData || [];
  els.topic.innerHTML = '<option value="">كل موضوعات المادة</option>';
  topics.forEach(topic => {
    const option = document.createElement("option");
    option.value = topic.id;
    option.textContent = topic.title;
    els.topic.appendChild(option);
  });
  els.topic.disabled = false;
  await loadQuestions();
}

async function loadQuestions() {
  if (!selectedSubject) return;
  showMessage("جارٍ تجهيز الأسئلة...");
  const topicId = els.topic.value;
  const difficulty = els.difficulty.value;

  let query = supabase
    .from("questions")
    .select("id, subject_id, topic_id, question_text, question_type, difficulty, explanation, is_recommended")
    .eq("subject_id", selectedSubject.id)
    .eq("is_active", true);

  if (topicId) query = query.eq("topic_id", topicId);
  if (difficulty) query = query.eq("difficulty", difficulty);

  const { data: questionData, error } = await query.order("created_at", { ascending: true });
  if (error) {
    showMessage("تعذر تحميل الأسئلة. تأكد من صلاحيات الوصول إلى بنك الأسئلة.", "error");
    return;
  }

  const rawQuestions = questionData || [];
  if (!rawQuestions.length) {
    questions = [];
    els.practice.hidden = true;
    els.empty.hidden = false;
    hideMessage();
    return;
  }

  const ids = rawQuestions.map(q => q.id);
  const { data: optionData, error: optionError } = await supabase
    .from("question_options")
    .select("id, question_id, option_text, is_correct, display_order")
    .in("question_id", ids)
    .order("display_order", { ascending: true });

  if (optionError) {
    showMessage("تعذر تحميل اختيارات الأسئلة. يرجى مراجعة صلاحيات جدول الاختيارات.", "error");
    return;
  }

  const optionsByQuestion = new Map();
  (optionData || []).forEach(option => {
    if (!optionsByQuestion.has(option.question_id)) optionsByQuestion.set(option.question_id, []);
    optionsByQuestion.get(option.question_id).push(option);
  });

  questions = rawQuestions
    .map(question => ({ ...question, options: optionsByQuestion.get(question.id) || [] }))
    .filter(question => question.options.length > 0);

  if (!questions.length) {
    els.practice.hidden = true;
    els.empty.hidden = false;
    hideMessage();
    return;
  }

  currentIndex = 0;
  els.practice.hidden = false;
  els.empty.hidden = true;
  els.subjectTitle.textContent = selectedSubject.name;
  els.subtitle.textContent = `${questions.length} سؤال متاح في التصفية الحالية`;
  hideMessage();
  renderQuestion();
}

async function loadSavedQuestions() {
  const { data, error } = await supabase
    .from("saved_questions")
    .select("question_id")
    .eq("student_id", currentUser.id);
  if (!error) savedQuestionIds = new Set((data || []).map(row => row.question_id));
}

function renderQuestion() {
  const question = questions[currentIndex];
  if (!question) return;

  answeredCurrent = false;
  isSavedCurrent = savedQuestionIds.has(question.id);
  els.counter.textContent = `السؤال ${currentIndex + 1} من ${questions.length}`;
  els.progress.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;
  const topic = topics.find(item => item.id === question.topic_id);
  els.topicLabel.textContent = topic?.title || "عام";
  els.difficultyLabel.textContent = difficultyName(question.difficulty);
  els.question.textContent = question.question_text;
  els.options.innerHTML = "";
  els.feedback.hidden = true;
  els.feedback.className = "answer-feedback";
  els.next.disabled = true;
  els.next.textContent = currentIndex === questions.length - 1 ? "إنهاء التدريب" : "السؤال التالي ←";
  updateSaveButton();

  const letters = ["أ", "ب", "ج", "د", "هـ", "و"];
  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-button";
    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = letters[index] || String(index + 1);
    const text = document.createElement("span");
    text.textContent = option.option_text;
    button.append(letter, text);
    button.addEventListener("click", () => submitAnswer(option, button));
    els.options.appendChild(button);
  });
}

async function submitAnswer(selectedOption, selectedButton) {
  if (answeredCurrent) return;
  answeredCurrent = true;
  const question = questions[currentIndex];
  const correctOption = question.options.find(option => option.is_correct === true);
  const isCorrect = selectedOption.is_correct === true;

  [...els.options.querySelectorAll("button")].forEach(button => {
    button.disabled = true;
  });
  selectedButton.classList.add(isCorrect ? "correct" : "wrong");

  if (!isCorrect && correctOption) {
    const buttons = [...els.options.querySelectorAll("button")];
    const correctIndex = question.options.findIndex(option => option.id === correctOption.id);
    buttons[correctIndex]?.classList.add("correct");
  }

  els.feedback.hidden = false;
  els.feedback.classList.add(isCorrect ? "good" : "bad");
  const title = document.createElement("strong");
  title.textContent = isCorrect ? "إجابة صحيحة، أحسنت!" : "ليست الإجابة الصحيحة.";
  els.feedback.appendChild(title);

  if (question.explanation) {
    const explanation = document.createElement("p");
    explanation.textContent = `التوضيح: ${question.explanation}`;
    els.feedback.appendChild(explanation);
  } else if (correctOption) {
    const explanation = document.createElement("p");
    explanation.textContent = `الإجابة الصحيحة: ${correctOption.option_text}`;
    els.feedback.appendChild(explanation);
  }

  els.next.disabled = false;

  const { error } = await supabase.from("student_answers").insert({
    student_id: currentUser.id,
    question_id: question.id,
    selected_option_id: selectedOption.id,
    is_correct: isCorrect
  });
  if (error) {
    const warning = document.createElement("p");
    warning.textContent = "ملاحظة: لم يتم حفظ إجابتك في سجل التقدم. يمكنك متابعة التدريب، وقد تحتاج الإدارة إلى مراجعة صلاحيات الحفظ.";
    els.feedback.appendChild(warning);
  }
}

function updateSaveButton() {
  els.save.classList.toggle("saved", isSavedCurrent);
  els.save.setAttribute("aria-pressed", String(isSavedCurrent));
  els.save.textContent = isSavedCurrent ? "★ السؤال محفوظ" : "☆ حفظ السؤال";
}

async function toggleSave() {
  const question = questions[currentIndex];
  if (!question) return;
  els.save.disabled = true;

  if (isSavedCurrent) {
    const { error } = await supabase.from("saved_questions")
      .delete()
      .eq("student_id", currentUser.id)
      .eq("question_id", question.id);
    if (error) {
      showMessage("تعذر إزالة السؤال من المحفوظات. حاول مرة أخرى.", "error");
    } else {
      savedQuestionIds.delete(question.id);
      isSavedCurrent = false;
      updateSaveButton();
      showMessage("تمت إزالة السؤال من المحفوظات.", "success");
    }
  } else {
    const { error } = await supabase.from("saved_questions").insert({
      student_id: currentUser.id,
      question_id: question.id
    });
    if (error) {
      showMessage("تعذر حفظ السؤال. ربما يكون محفوظاً بالفعل أو توجد مشكلة في الصلاحيات.", "error");
    } else {
      savedQuestionIds.add(question.id);
      isSavedCurrent = true;
      updateSaveButton();
      showMessage("تم حفظ السؤال بنجاح.", "success");
    }
  }
  els.save.disabled = false;
}

function nextQuestion() {
  if (currentIndex < questions.length - 1) {
    currentIndex += 1;
    renderQuestion();
    return;
  }
  els.practice.hidden = true;
  els.empty.hidden = false;
  els.empty.innerHTML = '<div class="empty-icon">✦</div><h3>أكملت أسئلة هذه الجلسة</h3><p>أحسنت! يمكنك اختيار موضوع آخر أو تغيير مستوى الصعوبة لمواصلة التدريب.</p>';
  els.subjects.scrollIntoView({ behavior: "smooth", block: "start" });
}

function backToSubjects() {
  els.practice.hidden = true;
  els.empty.hidden = true;
  els.subjects.scrollIntoView({ behavior: "smooth", block: "start" });
}

els.topic.addEventListener("change", loadQuestions);
els.difficulty.addEventListener("change", () => {
  if (selectedSubject) loadQuestions();
});
els.save.addEventListener("click", toggleSave);
els.next.addEventListener("click", nextQuestion);
els.back.addEventListener("click", backToSubjects);

async function init() {
  try {
    const allowed = await checkAccess();
    if (!allowed) return;
    await loadSavedQuestions();
    await loadSubjects();
    els.content.hidden = false;
    if (!subjects.length) hideMessage();
    else showMessage("اختر المادة التي تريد التدريب عليها.", "success");
  } catch (error) {
    showMessage(error?.message || "حدث خطأ غير متوقع أثناء تحميل بنك الأسئلة.", "error");
  }
}

init();
