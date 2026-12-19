
import { supabase } from "./supabase.js";

document.addEventListener("DOMContentLoaded", async () => {

  // =====================================
  // ELEMENTS
  // =====================================

  const menuToggle = document.getElementById("menuToggle");
  const menuClose = document.getElementById("menuClose");
  const menuOverlay = document.getElementById("menuOverlay");
  const sideMenu = document.getElementById("sideMenu");

  const sideLinks = document.querySelectorAll(".side-link");

  const yearElement = document.getElementById("year");
  const menuYear = document.getElementById("menuYear");

  // =====================================
  // FOOTER YEAR
  // =====================================

  const currentYear = new Date().getFullYear();

  if (yearElement) {
    yearElement.textContent = currentYear;
  }

  if (menuYear) {
    menuYear.textContent = currentYear;
  }

  // =====================================
  // SIDE MENU
  // =====================================

  function openMenu() {
    if (!sideMenu || !menuOverlay) return;

    sideMenu.classList.add("open");
    menuOverlay.classList.add("show");

    document.body.classList.add("menu-open");

    sideMenu.setAttribute("aria-hidden", "false");

    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "true");
      menuToggle.setAttribute("aria-label", "إغلاق القائمة");
    }
  }

  function closeMenu() {
    if (!sideMenu || !menuOverlay) return;

    sideMenu.classList.remove("open");
    menuOverlay.classList.remove("show");

    document.body.classList.remove("menu-open");

    sideMenu.setAttribute("aria-hidden", "true");

    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "فتح القائمة");
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      const isOpen = sideMenu?.classList.contains("open");

      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  }

  if (menuClose) {
    menuClose.addEventListener("click", closeMenu);
  }

  if (menuOverlay) {
    menuOverlay.addEventListener("click", closeMenu);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 650) {
      closeMenu();
    }
  });

  // =====================================
  // ACTIVE LINK
  // =====================================

  const currentPage =
    window.location.pathname.split("/").pop() || "index.html";

  sideLinks.forEach((link) => {
    const linkPage = link.getAttribute("href")?.split("#")[0];

    if (linkPage === currentPage) {
      link.classList.add("active");
    }
  });

  sideLinks.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  // =====================================
  // HIDE ADMIN LINKS FROM MAIN MENU
  // =====================================

  document.querySelectorAll(".side-link").forEach((link) => {
    const href = (link.getAttribute("href") || "").trim();

    if (
      href === "admin-dashboard.html" ||
      href === "supervisor-dashboard.html"
    ) {
      link.hidden = true;
      link.style.display = "none";
    }
  });

  // =====================================
  // AUTHENTICATION UI
  // =====================================

  const loginLinks = document.querySelectorAll(
    'a[href="login.html"]'
  );

  const signupLinks = document.querySelectorAll(
    'a[href="signup.html"]'
  );

  const studentDashboardLinks = document.querySelectorAll(
    'a[href="student-dashboard.html"]'
  );

  function updateLoginLink(text, href) {
    loginLinks.forEach((link) => {
      link.textContent = text;
      link.setAttribute("href", href);
    });
  }

  function hideStudentDashboardLinks() {
    studentDashboardLinks.forEach((link) => {
      link.hidden = true;
      link.style.display = "none";
    });
  }

  function showStudentDashboardLinks() {
    studentDashboardLinks.forEach((link) => {
      link.hidden = false;
      link.style.display = "";
    });
  }

  function hideSignupLinks() {
    signupLinks.forEach((link) => {
      link.hidden = true;
      link.style.display = "none";
    });
  }

  function showSignupLinks() {
    signupLinks.forEach((link) => {
      link.hidden = false;
      link.style.display = "";
    });
  }

  // =====================================
  // CHECK CURRENT SESSION
  // =====================================

  async function updateAuthenticationUI(session) {

    if (!session || !session.user) {

      updateLoginLink("تسجيل الدخول", "login.html");

      showSignupLinks();
      hideStudentDashboardLinks();

      return;
    }

    const user = session.user;

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Profile loading error:", error);

      updateLoginLink("حسابي", "login.html");

      hideSignupLinks();
      hideStudentDashboardLinks();

      return;
    }

    if (!profile) {

      updateLoginLink("حسابي", "login.html");

      hideSignupLinks();
      hideStudentDashboardLinks();

      return;
    }

    const role = String(profile.role || "").toLowerCase();

    hideSignupLinks();

    if (role === "student") {

      updateLoginLink("حسابي", "student-dashboard.html");

      showStudentDashboardLinks();

      return;
    }

    if (role === "admin") {

      updateLoginLink("لوحة الإدارة", "admin-dashboard.html");

      hideStudentDashboardLinks();

      return;
    }

    if (role === "moderator" || role === "supervisor") {

      const { data: moderator, error: moderatorError } =
        await supabase
          .from("moderator_accounts")
          .select("id, is_active")
          .eq("id", user.id)
          .maybeSingle();

      if (
        moderatorError ||
        !moderator ||
        moderator.is_active !== true
      ) {
        console.error(
          "Moderator verification failed:",
          moderatorError
        );

        updateLoginLink("حسابي", "login.html");
        hideStudentDashboardLinks();

        return;
      }

      updateLoginLink("لوحة المشرف", "supervisor-dashboard.html");

      hideStudentDashboardLinks();

      return;
    }

    updateLoginLink("حسابي", "login.html");

    hideStudentDashboardLinks();
  }

  // =====================================
  // INITIAL SESSION
  // =====================================

  try {

    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    await updateAuthenticationUI(data.session);

  } catch (error) {

    console.error("Session check error:", error);

    updateLoginLink("تسجيل الدخول", "login.html");

    hideStudentDashboardLinks();

  }

  // =====================================
  // AUTH STATE CHANGES
  // =====================================

  supabase.auth.onAuthStateChange((event, session) => {

    if (
      event === "SIGNED_IN" ||
      event === "SIGNED_OUT" ||
      event === "TOKEN_REFRESHED" ||
      event === "USER_UPDATED"
    ) {

      setTimeout(() => {
        updateAuthenticationUI(session);
      }, 0);

    }

  });

  // =====================================
  // HOMEPAGE ANNOUNCEMENTS
  // =====================================


async function loadHomepageAnnouncement() {

  const section = document.getElementById("announcementsSection");
  const titleElement = document.getElementById("announcementTitle");
  const textElement = document.getElementById("announcementText");
  const closeButton = document.getElementById("announcementClose");

  console.log("Announcement section:", section);

  if (!section || !titleElement || !textElement) {
    console.error("Announcement HTML elements are missing.");
    return;
  }

  try {

    const { data, error } = await supabase
      .from("announcements")
      .select("title, content, is_active")
      .eq("is_active", true);

    console.log("Announcements response:", data);
    console.log("Announcements error:", error);

    if (error) throw error;

    if (!data || data.length === 0) {
      console.warn("No active announcements found.");
      section.hidden = true;
      return;
    }

    const announcement = data[0];

    titleElement.textContent = announcement.title || "إعلان مهم";
    textElement.textContent = announcement.content || "";

    section.hidden = false;

    if (closeButton) {
      closeButton.onclick = () => {
        section.hidden = true;
      };
    }

  } catch (error) {

    console.error("Announcement loading error:", error);
    section.hidden = true;

  }
}

  // تحميل إعلان الصفحة الرئيسية
  loadHomepageAnnouncement();

});
