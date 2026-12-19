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

  const card = createElement("section", "subscription-card");

  // إصلاح عرض البطاقة داخل شبكة المواد
  card.style.gridColumn = "1 / -1";
  card.style.justifySelf = "center";
  card.style.width = "min(100%, 560px)";
  card.style.maxWidth = "560px";

  card.style.cssText += `
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
    width: min(100%, 560px);
    max-width: 560px;
    grid-column: 1 / -1;
    justify-self: center;
    margin: 28px auto;
    padding: 30px 22px 32px;
    text-align: center;
    direction: rtl;
    color: #f8f5ed;
    background:
      radial-gradient(ellipse at 50% 0%, rgba(201, 163, 74, 0.13), transparent 48%),
      linear-gradient(145deg, #242321 0%, #171716 58%, #101010 100%);
    border: 1px solid #b9913e;
    border-radius: 22px;
    box-shadow: 0 18px 45px rgba(0, 0, 0, 0.34),
                inset 0 0 0 1px rgba(255, 218, 132, 0.08);
  `;

  const topLine = createElement("div", "");

  topLine.style.cssText = `
    width: 72px;
    height: 3px;
    margin: 0 auto 20px;
    border-radius: 10px;
    background: linear-gradient(90deg, transparent, #e0b85e, transparent);
  `;

  const icon = createElement("div", "", "🔒");

  icon.style.cssText = `
    display: grid;
    place-items: center;
    width: 76px;
    height: 76px;
    margin: 0 auto 18px;
    border: 1px solid rgba(218, 179, 91, 0.65);
    border-radius: 50%;
    background: linear-gradient(145deg, #3a3020, #201c16);
    color: #e3bd68;
    font-size: 36px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  `;

  const heading = createElement(
    "h2",
    "",
    "الأسئلة متاحة للمشتركين المدفوعين فقط"
  );

  heading.style.cssText = `
    max-width: 460px;
    margin: 0 auto 14px;
    color: #f7f4ec;
    font-size: clamp(21px, 5vw, 27px);
    font-weight: 800;
    line-height: 1.65;
  `;

  const goldRule = createElement("div", "");

  goldRule.style.cssText = `
    width: 54px;
    height: 2px;
    margin: 0 auto 17px;
    background: #d5ad59;
    border-radius: 5px;
  `;

  const description = createElement(
    "p",
    "",
    "اشترك الآن لفتح جميع المواد والأسئلة والتدرب على بنك الأسئلة."
  );

  description.style.cssText = `
    max-width: 430px;
    margin: 0 auto 24px;
    color: #d2cec4;
    font-size: 16px;
    line-height: 1.9;
  `;

  const price = createElement("div", "", "20,000 SD");

  price.style.cssText = `
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 210px;
    box-sizing: border-box;
    margin: 0 auto 24px;
    padding: 12px 24px;
    color: #f2d28a;
    background: linear-gradient(
      135deg,
      rgba(213, 173, 89, 0.12),
      rgba(213, 173, 89, 0.04)
    );
    border: 1px solid #c49a48;
    border-radius: 999px;
    font-size: clamp(25px, 6vw, 32px);
    font-weight: 800;
    letter-spacing: 0.3px;
    direction: ltr;
    box-shadow: inset 0 0 18px rgba(213, 173, 89, 0.06);
  `;

  const whatsappMessage = encodeURIComponent(
    "السلام عليكم، أرغب في الاشتراك في بنك الشهادة السودانية. أرجو إرسال تفاصيل الاشتراك وطريقة الدفع."
  );

  const whatsappUrl =
    `https://wa.me/256765367723?text=${whatsappMessage}`;

  const subscribeButton = createElement(
    "a",
    "subscribe-gold-btn",
    "اشترك الآن"
  );

  subscribeButton.href = whatsappUrl;
  subscribeButton.target = "_blank";
  subscribeButton.rel = "noopener noreferrer";

  subscribeButton.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    box-sizing: border-box;
    width: min(100%, 330px);
    min-height: 60px;
    margin: 0 auto;
    padding: 14px 24px;
    color: #211b10;
    background: linear-gradient(
      180deg,
      #f1d28a 0%,
      #d4a94f 55%,
      #b9852e 100%
    );
    border: 1px solid #f6dfaa;
    border-radius: 14px;
    box-shadow:
      0 8px 22px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 rgba(255, 255, 255, 0.42);
    font-size: 19px;
    font-weight: 800;
    text-decoration: none;
    transition: transform 0.18s ease, filter 0.18s ease;
  `;

  const buttonIcon = createElement("span", "", "✦");
  buttonIcon.setAttribute("aria-hidden", "true");
  buttonIcon.style.fontSize = "20px";

  const buttonArrow = createElement("span", "", "←");
  buttonArrow.setAttribute("aria-hidden", "true");
  buttonArrow.style.fontSize = "22px";

  subscribeButton.replaceChildren(
    buttonIcon,
    document.createTextNode("اشترك الآن"),
    buttonArrow
  );

  subscribeButton.addEventListener("mouseenter", () => {
    subscribeButton.style.filter = "brightness(1.08)";
    subscribeButton.style.transform = "translateY(-2px)";
  });

  subscribeButton.addEventListener("mouseleave", () => {
    subscribeButton.style.filter = "none";
    subscribeButton.style.transform = "none";
  });

  const bottomLine = createElement("div", "");

  bottomLine.style.cssText = `
    width: 100%;
    height: 1px;
    margin-top: 28px;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(213, 173, 89, 0.55),
      transparent
    );
  `;

  card.append(
    topLine,
    icon,
    heading,
    goldRule,
    description,
    price,
    subscribeButton,
    bottomLine
  );

  subjectsGrid.appendChild(card);
}

// =====================================
// التحقق من الطالب والاشتراك
// =====================================

async function checkStudent() {
  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) {
    window.location.replace("login.html");
    return false;
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .maybeSingle();

  if (
    profileError ||
    !profile ||
    profile.role !== "student"
  ) {
    window.location.replace("login.html");
    return false;
  }

  currentStudent = profile;

  const { data: subscription, error: subscriptionError } =
    await supabase
      .from("subscriptions")
      .select("status, subscription_ends_at")
      .eq("student_id", user.id)
      .maybeSingle();

  if (subscriptionError) {
    console.error("Subscription error:", subscriptionError);

    throw new Error(
      "تعذر التحقق من حالة الاشتراك. حاول مرة أخرى."
    );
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
    showEmpty(
      subjectsGrid,
      "لا توجد مواد دراسية متاحة حالياً."
    );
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
        subject.description ||
          "اضغط لاستعراض الموضوعات والأسئلة"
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

      card.addEventListener(
        "click",
        () => loadQuestions(topic.id)
      );

      card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          loadQuestions(topic.id);
        }
      });

      topicsList.appendChild(card);
    });
  } else {
    showEmpty(
      topicsList,
      "لا توجد موضوعات مسجلة لهذه المادة."
    );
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
      createElement(
        "p",
        "message",
        "نوع السؤال غير مدعوم حالياً."
      )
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

    const errorDetails = [
  error.message,
  error.code ? `Code: ${error.code}` : "",
  error.details || "",
  error.hint || ""
].filter(Boolean).join(" | ");

card.appendChild(
  createElement(
    "p",
    "error",
    `تعذر تحميل خيارات السؤال: ${errorDetails}`
  )
);

    questionsList.appendChild(card);
    return;
  }

  if (!options || options.length === 0) {
    card.appendChild(
      createElement(
        "p",
        "message",
        "لا توجد خيارات لهذا السؤال."
      )
    );

    questionsList.appendChild(card);
    return;
  }

  const optionsContainer =
    createElement("div", "options-container");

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
      const { data: result, error: submitError } =
        await supabase.rpc(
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
        throw new Error(
          "لم تصل نتيجة التصحيح بصورة صحيحة."
        );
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
    showError(
      error.message || "حدث خطأ أثناء تشغيل الصفحة."
    );
  }
}

init();
