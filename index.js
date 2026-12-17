
document.addEventListener("DOMContentLoaded", () => {

  // ===============================
  // SIDE MENU ELEMENTS
  // ===============================

  const menuToggle = document.getElementById("menuToggle");
  const menuClose = document.getElementById("menuClose");
  const menuOverlay = document.getElementById("menuOverlay");
  const sideMenu = document.getElementById("sideMenu");

  const sideLinks = document.querySelectorAll(".side-link");

  // ===============================
  // HIDE PROTECTED LINKS BY DEFAULT
  // ===============================

  const adminLink = document.querySelector(
    '.side-link[href="admin-dashboard.html"]'
  );

  const moderatorLink = document.querySelector(
    '.side-link[href="supervisor-dashboard.html"]'
  );

  if (adminLink) adminLink.hidden = true;
  if (moderatorLink) moderatorLink.hidden = true;

  // لن نُظهر روابط الإدارة أو المشرف
  // إلا بعد ربط تسجيل الدخول والتحقق من الصلاحيات.

  // ===============================
  // FOOTER YEAR
  // ===============================

  const year = new Date().getFullYear();

  const yearElement = document.getElementById("year");
  const menuYear = document.getElementById("menuYear");

  if (yearElement) yearElement.textContent = year;
  if (menuYear) menuYear.textContent = year;

  // ===============================
  // OPEN MENU
  // ===============================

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

  // ===============================
  // CLOSE MENU
  // ===============================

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

  // ===============================
  // MENU EVENTS
  // ===============================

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

  // ===============================
  // SIDE LINKS
  // ===============================

  sideLinks.forEach((link) => {
    link.addEventListener("click", () => {
      closeMenu();

      sideLinks.forEach((item) => {
        item.classList.remove("active");
      });

      link.classList.add("active");
    });
  });

  // ===============================
  // KEYBOARD SUPPORT
  // ===============================

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  // ===============================
  // RESIZE SUPPORT
  // ===============================

  window.addEventListener("resize", () => {
    if (window.innerWidth > 650) {
      closeMenu();
    }
  });

  // ===============================
  // ACTIVE LINK ON PAGE LOAD
  // ===============================

  const currentPage =
    window.location.pathname.split("/").pop() || "index.html";

  sideLinks.forEach((link) => {
    const linkPage = link.getAttribute("href")?.split("#")[0];

    if (linkPage && linkPage === currentPage && !link.hidden) {
      sideLinks.forEach((item) => {
        item.classList.remove("active");
      });

      link.classList.add("active");
    }
  });

});
