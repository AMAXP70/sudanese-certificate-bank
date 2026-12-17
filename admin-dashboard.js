
import { supabase } from "./supabase.js";

// ======================================
// عناصر الصفحة
// ======================================

const sidebar = document.getElementById("adminSidebar");
const overlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const logoutBtn = document.getElementById("logoutBtn");

const pageTitle = document.getElementById("pageTitle");
const adminName = document.getElementById("adminName");

const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".admin-section");

// ======================================
// أسماء الأقسام
// ======================================

const sectionTitles = {
  overview: "الرئيسية",
  students: "إدارة الطلاب",
  moderators: "إدارة المشرفين",
  subjects: "المواد الدراسية",
  questions: "بنك الأسئلة",
  "previous-exams": "الامتحانات السابقة",
  "mock-exams": "الامتحانات التجريبية",
  subscriptions: "إدارة الاشتراكات",
  announcements: "الإعلانات",
  audit: "سجل النشاط"
};

// ======================================
// إظهار القسم المطلوب
// ======================================

function showSection(sectionId) {
  const targetSection = document.getElementById(sectionId);

  if (!targetSection || !sectionTitles[sectionId]) {
    return;
  }

  sections.forEach(section => {
    section.classList.remove("active");
  });

  navLinks.forEach(link => {
    link.classList.remove("active");
  });

  targetSection.classList.add("active");

  const activeLink = document.querySelector(
    `.nav-link[data-section="${sectionId}"]`
  );

  if (activeLink) {
    activeLink.classList.add("active");
  }

  pageTitle.textContent = sectionTitles[sectionId];

  closeSidebar();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ======================================
// التنقل بين الأقسام
// ======================================

navLinks.forEach(link => {
  link.addEventListener("click", () => {
    const sectionId = link.dataset.section;
    showSection(sectionId);
  });
});

// ======================================
// أزرار الانتقال السريع
// ======================================

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showSection(button.dataset.go);
  });
});

// ======================================
// القائمة الجانبية للهاتف
// ======================================

function openSidebar() {
  sidebar.classList.add("open");
  overlay.classList.add("show");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });
}

if (overlay) {
  overlay.addEventListener("click", closeSidebar);
}

// ======================================
// التحقق من المدير
// ======================================

async function verifyAdmin() {
  try {
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.replace("login.html");
      return false;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile verification error:", profileError);

      document.body.innerHTML = `
        <div style="
          min-height:100vh;
          display:grid;
          place-items:center;
          background:#111;
          color:#fff;
          font-family:Arial,sans-serif;
          padding:20px;
          text-align:center;
          direction:rtl;
        ">
          <div>
            <h2 style="color:#d6ad55;margin-bottom:12px">
              تعذر التحقق من صلاحيات الحساب
            </h2>
            <p>يرجى التأكد من إعدادات قاعدة البيانات ثم المحاولة مجدداً.</p>
            <button onclick="location.replace('login.html')"
              style="
                margin-top:20px;
                padding:12px 22px;
                border:0;
                border-radius:8px;
                background:#d6ad55;
                color:#111;
                cursor:pointer;
              ">
              العودة لتسجيل الدخول
            </button>
          </div>
        </div>
      `;

      return false;
    }

    if (!profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      window.location.replace("login.html");
      return false;
    }

    adminName.textContent =
      profile.full_name || "مدير المنصة";

    document.body.style.visibility = "visible";

    return true;

  } catch (error) {
    console.error("Admin verification error:", error);
    window.location.replace("login.html");
    return false;
  }
}

// ======================================
// تسجيل الخروج
// ======================================

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    const confirmed = window.confirm(
      "هل تريد تسجيل الخروج من لوحة الإدارة؟"
    );

    if (!confirmed) return;

    logoutBtn.disabled = true;
    logoutBtn.textContent = "جارٍ تسجيل الخروج...";

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);

      logoutBtn.disabled = false;
      logoutBtn.textContent = "⇥ تسجيل الخروج";

      alert("تعذر تسجيل الخروج. حاول مرة أخرى.");
      return;
    }

    window.location.replace("login.html");
  });
}

// ======================================
// تشغيل الصفحة
// ======================================

async function initializeAdminDashboard() {
  document.body.style.visibility = "hidden";

  const isAdmin = await verifyAdmin();

  if (!isAdmin) return;

  showSection("overview");
}

initializeAdminDashboard();
