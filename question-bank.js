import { supabase } from "./supabase.js";

const message = document.getElementById("page-message");
const content = document.getElementById("bank-content");
const subjectsGrid = document.getElementById("subjects-grid");

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `notice ${type}`.trim();
  message.hidden = false;
}

async function init() {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      window.location.href = "./index.html";
      return;
    }

    const user = authData.user;
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile || !["student", "admin", "moderator"].includes(profile.role)) {
      throw new Error("لا يمكن التحقق من صلاحية هذا الحساب.");
    }

    const { data: allowed, error: accessError } = await supabase.rpc("can_access_study_questions");
    if (accessError) throw new Error("تعذر التحقق من صلاحية الاشتراك.");
    if (allowed !== true) {
      showMessage("بنك الأسئلة متاح للطلاب أصحاب الاشتراك النشط فقط. يرجى مراجعة الإدارة.", "error");
      return;
    }

    const { data: subjects, error } = await supabase
      .from("subjects")
      .select("id, name, description, image_url, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw new Error("تعذر تحميل المواد الدراسية.");
    subjectsGrid.innerHTML = "";

    if (!subjects?.length) {
      subjectsGrid.innerHTML = '<div class="empty-state"><div class="empty-icon">✧</div><h3>لا توجد مواد متاحة حالياً</h3><p>ستظهر المواد هنا عند إضافتها وتفعيلها من الإدارة.</p></div>';
    } else {
      subjects.forEach(subject => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "subject-card";
        card.innerHTML = '<span class="subject-icon">✦</span><strong></strong><small></small>';
        card.querySelector("strong").textContent = subject.name;
        card.querySelector("small").textContent = subject.description || "اضغط للدخول إلى أسئلة المادة";
        card.addEventListener("click", () => {
          window.location.href = `./subject-questions.html?subject=${encodeURIComponent(subject.id)}`;
        });
        subjectsGrid.appendChild(card);
      });
    }

    content.hidden = false;
    showMessage("اختر المادة التي تريد التدريب عليها.", "success");
  } catch (error) {
    showMessage(error?.message || "حدث خطأ أثناء تحميل بنك الأسئلة.", "error");
  }
}

init();
