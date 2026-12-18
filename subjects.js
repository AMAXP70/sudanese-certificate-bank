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
let hasPaidSubscription = false;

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
// رسالة الاشتراك للطلاب غير المدفوعين
// =====================================

function showSubscriptionRequired() {
  subjectsGrid.replaceChildren();

  const card = createElement("article", "message");
  card.style.maxWidth = "560px";
  card.style.margin = "24px auto";
  card.style.padding = "28px 20px";
  card.style.textAlign = "center";
  card.style.borderRadius = "16px";
  card.style.background = "#ffffff";
  card.style.border = "1px solid #e5e7eb";
  card.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.06)";

  const icon = createElement("div", "", "🔒");
  icon.style.fontSize = "42px";
  icon.style.marginBottom = "12px";

  const heading = createElement(
    "h2",
    "",
    "الأسئلة متاحة للمشتركين المدفوعين فقط"
  );
  heading.style.margin = "0 0 12px";
  heading.style.color = "#172554";
  heading.style.fontSize = "22px";

  const description = createElement(
    "p",
    "",
    "اشترك الآن لفتح جميع المواد والأسئلة والتدرب على بنك الأسئلة."
  );
  description.style.margin = "0 0 20px";
  description.style.lineHeight = "1.8";
  description.style.color = "#4b5563";

  const price = createElement("div", "", "20,000 SD");
  price.style.fontSize = "28px";
  price.style.fontWeight = "700";
  price.style.color = "#15803d";
  price.style.marginBottom = "20px";

  const whatsappMessage = encodeURIComponent(
    "السلام عليكم، أرغب في الاشتراك في بنك الشهادة السودانية. أرجو إرسال تفاصيل الاشتراك وطريقة الدفع."
  );
  const whatsappUrl =
    `https://wa.me/256765367723?text=${whatsappMessage}`;

  const subscribeButton = createElement(
    "a",
    "back-btn",
    "اشترك الآن"
  );
  subscribeButton.href = whatsappUrl;
  subscribeButton.target = "_blank";
  subscribeButton.rel = "noopener noreferrer";
  subscribeButton.style.display = "inline-block";
  subscribeButton.style.padding = "12px 30px";
  subscribeButton.style.borderRadius = "10px";
  subscribeButton.style.background = "#15803d";
  subscribeButton.style.color = "#ffffff";
  subscribeButton.style.fontWeight = "700";
  subscribeButton.style.textDecoration = "none";
  subscribeButton.style.cursor = "pointer";

  card.append(
    icon,
    heading,
    description,
    price,
    subscribeButton
  );

  subjectsGrid.appendChild(card);
}

// =====================================
// التحقق من الطالب والاشتراك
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

  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions")
    .select("status, subscription_ends_at")
    .eq("student_id", user.id)
    .maybeSingle();

  if (subscriptionError) {
    console.error("Subscription error:", subscriptionError);
    throw new Error("تعذر التحقق من حالة الاشتراك. حاول مرة أخرى.");
  }

  const now = Date.now();
  const subscriptionEnd = subscription?.subscription_ends_at
    ? new Date(subscription.subscription_ends_at).getTime()
    : 0;

  hasPaidSubscription =
    subscription?.status === "active" &&
    Number.isFinite(subscriptionEnd) &&
    subscriptionEnd > now;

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
  if (!hasPaidSubscription) {
    showSubscriptionRequired();
    return;
  }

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

  await loadQuestions(null);
}

// =====================================
// تحميل الأسئلة
// =====================================

async function loadQuestions(topicId) {
  if (!currentSubject || !hasPaidSubscription) return;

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
    showError(`خطأ تحميل الأسئلة: ${error.message}`);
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
// عرض نتيجة التصحيح
// =====================================

function showAnswerResult(
  resultMessage,
  explanation,
  result,
  question,
  selectedOption
) {
  resultMessage.replaceChildren();
  explanation.replaceChildren();

  const isCorrect = result.already_solved === true
    ? selectedOption.id === result.correct_option_id
    : result.is_correct === true;

  if (isCorrect) {
    resultMessage.textContent = "✓ إجابة صحيحة! أحسنت.";

    resultMessage.style.color = "#15803d";
    resultMessage.style.backgroundColor = "#dcfce7";
    resultMessage.style.border = "1px solid #86efac";

  } else {
    resultMessage.textContent =
      "✗ إجابة خاطئة. راجع الإجابة الصحيحة والشرح.";

    resultMessage.style.color = "#b91c1c";
    resultMessage.style.backgroundColor = "#fee2e2";
    resultMessage.style.border = "1px solid #fca5a5";
  }

  resultMessage.style.padding = "12px";
  resultMessage.style.borderRadius = "8px";
  resultMessage.style.marginTop = "12px";

  const correctAnswer = createElement(
    "p",
    "",
    `الإجابة الصحيحة: ${result.correct_answer || "غير متوفرة"}`
  );

  correctAnswer.style.color = "#15803d";
  correctAnswer.style.fontWeight = "bold";

  explanation.appendChild(correctAnswer);

  if (result.explanation || question.explanation) {
    const explanationText = createElement(
      "p",
      "",
      `الشرح: ${result.explanation || question.explanation}`
    );

    explanationText.style.marginTop = "10px";
    explanation.appendChild(explanationText);
  }

  explanation.hidden = false;
}

// =====================================
// عرض السؤال والخيارات
// =====================================

async function renderQuestion(question, number) {
  if (!hasPaidSubscription) return;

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

  const submitButton = createElement(
    "button",
    "back-btn",
    "تأكيد الإجابة"
  );

  const resultMessage = createElement("p", "message", "");
  const explanation = createElement("div", "explanation", "");

  submitButton.type = "button";
  submitButton.disabled = true;
  explanation.hidden = true;

  let selectedOption = null;
  let answerSubmitted = false;
  let submitting = false;

  const radios = [];

  options.forEach(option => {
    const label = createElement("label", "option");
    const radio = document.createElement("input");

    radio.type = "radio";
    radio.name = `question-${question.id}`;
    radio.value = option.id;

    radio.addEventListener("change", () => {
      if (answerSubmitted || submitting) return;

      selectedOption = option;
      submitButton.disabled = false;
    });

    radios.push(radio);

    label.append(
      radio,
      document.createTextNode(option.option_text)
    );

    optionsContainer.appendChild(label);
  });

  // =====================================
  // إرسال الإجابة والتصحيح عبر Supabase
  // =====================================

  submitButton.addEventListener("click", async () => {
    if (
      !selectedOption ||
      !currentStudent ||
      answerSubmitted ||
      submitting
    ) {
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "جارٍ تصحيح الإجابة...";

    resultMessage.textContent = "";
    explanation.hidden = true;

    const submittedOption = selectedOption;

    try {
      const { data: result, error: submitError } = await supabase.rpc(
        "submit_student_answer",
        {
          p_question_id: question.id,
          p_selected_option_id: submittedOption.id
        }
      );

      if (submitError) {
        throw submitError;
      }

      if (
        !result ||
        typeof result.is_correct !== "boolean" ||
        !result.correct_option_id
      ) {
        throw new Error("لم تصل نتيجة التصحيح بصورة صحيحة.");
      }

      showAnswerResult(
        resultMessage,
        explanation,
        result,
        question,
        submittedOption
      );

      const currentAnswerIsCorrect =
        submittedOption.id === result.correct_option_id;

      if (currentAnswerIsCorrect) {
        answerSubmitted = true;

        submitButton.textContent = "تم حل السؤال";
        submitButton.disabled = true;

        radios.forEach(radio => {
          radio.disabled = true;
        });

      } else {
        submitButton.textContent = "حاول مرة أخرى";
        submitButton.disabled = true;

        radios.forEach(radio => {
          radio.disabled = false;
          radio.checked = false;
        });

        selectedOption = null;
      }

    } catch (error) {
      console.error("Answer submission error:", error);

      resultMessage.textContent =
        `تعذر تصحيح الإجابة: ${error.message}`;

      resultMessage.style.color = "#b91c1c";

      submitButton.disabled = !selectedOption;
      submitButton.textContent = "إعادة المحاولة";

    } finally {
      submitting = false;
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

    if (!hasPaidSubscription) {
      hideLoading();
      subjectsSection.hidden = false;
      contentSection.hidden = true;
      showSubscriptionRequired();
      return;
    }

    await loadSubjects();

  } catch (error) {
    console.error("Page initialization error:", error);
    hideLoading();
    showError(error.message || "حدث خطأ أثناء تشغيل الصفحة.");
  }
}

init();
