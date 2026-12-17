:root {
  --bg: #171717;
  --panel: #202020;
  --panel-light: #292929;
  --border: #383838;
  --gold: #d6ad55;
  --gold-dark: #b58b36;
  --text: #f4f0e7;
  --muted: #aaa49a;
  --danger: #d85c5c;
  --success: #55b887;
  --radius: 14px;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body.admin-page {
  margin: 0;
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family: Tahoma, Arial, sans-serif;
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.admin-layout {
  min-height: 100vh;
}

/* القائمة الجانبية */

.admin-sidebar {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 260px;
  background: #1d1d1d;
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 22px 15px;
  z-index: 100;
  overflow-y: auto;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 8px 25px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 22px;
}

.brand-mark {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  background: var(--gold);
  color: #171717;
  border-radius: 12px;
  font-size: 25px;
  font-weight: bold;
}

.sidebar-brand h2 {
  margin: 0 0 5px;
  font-size: 17px;
}

.sidebar-brand span {
  color: var(--muted);
  font-size: 12px;
}

.sidebar-section {
  margin-bottom: 22px;
}

.sidebar-label {
  display: block;
  color: #8f8980;
  font-size: 11px;
  padding: 0 12px 10px;
}

.nav-link {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 5px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #c8c3ba;
  text-align: right;
  transition: 0.2s;
}

.nav-link span {
  width: 22px;
  color: var(--gold);
  font-size: 18px;
  text-align: center;
}

.nav-link:hover,
.nav-link.active {
  background: rgba(214, 173, 85, 0.13);
  color: var(--gold);
}

.sidebar-bottom {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.sidebar-home,
.sidebar-logout {
  display: block;
  width: 100%;
  padding: 12px;
  margin-top: 7px;
  border-radius: 9px;
  text-align: center;
  text-decoration: none;
  color: var(--muted);
  background: var(--panel-light);
  border: 1px solid var(--border);
}

.sidebar-logout {
  color: #e58a8a;
}

.sidebar-home:hover,
.sidebar-logout:hover {
  border-color: var(--gold);
}

/* المحتوى الرئيسي */

.admin-main {
  margin-right: 260px;
  min-height: 100vh;
}

.admin-header {
  height: 82px;
  padding: 0 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #1c1c1c;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 50;
}

.header-start,
.admin-user {
  display: flex;
  align-items: center;
  gap: 13px;
}

.header-small {
  color: var(--muted);
  font-size: 11px;
}

.admin-header h1 {
  margin: 5px 0 0;
  font-size: 21px;
}

.admin-user strong,
.admin-user span {
  display: block;
}

.admin-user strong {
  font-size: 13px;
}

.admin-user span {
  color: var(--muted);
  font-size: 11px;
  margin-top: 5px;
}

.admin-avatar {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  background: rgba(214, 173, 85, 0.15);
  color: var(--gold);
  border: 1px solid rgba(214, 173, 85, 0.35);
  border-radius: 50%;
  font-weight: bold;
}

.menu-toggle {
  display: none;
  border: 1px solid var(--border);
  background: var(--panel-light);
  color: var(--gold);
  border-radius: 8px;
  padding: 8px 11px;
  font-size: 19px;
}

.admin-content {
  padding: 28px;
  max-width: 1500px;
  margin: auto;
}

.admin-section {
  display: none;
}

.admin-section.active {
  display: block;
}

/* الترحيب */

.welcome-banner {
  background: linear-gradient(120deg, #29251c, #242424);
  border: 1px solid rgba(214, 173, 85, 0.3);
  border-radius: 17px;
  padding: 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 30px;
}

.welcome-banner span {
  color: var(--gold);
  font-size: 12px;
}

.welcome-banner h2 {
  font-size: 22px;
  margin: 12px 0;
}

.welcome-banner p {
  color: var(--muted);
  margin: 0;
  line-height: 1.8;
  font-size: 13px;
}

.welcome-symbol {
  width: 75px;
  height: 75px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--gold);
  color: var(--gold);
  border-radius: 20px;
  font-size: 38px;
  background: rgba(214, 173, 85, 0.08);
}

/* العناوين والإحصائيات */

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin: 25px 0 17px;
}

.section-heading h2 {
  margin: 0 0 7px;
  font-size: 18px;
}

.section-heading p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 25px;
}

.subscription-stats {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stat-card {
  min-height: 125px;
  padding: 20px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stat-icon {
  color: var(--gold);
  font-size: 20px;
}

.stat-label {
  color: var(--muted);
  font-size: 12px;
}

.stat-card strong {
  font-size: 25px;
  color: var(--gold);
}

.dashboard-note {
  padding: 15px 18px;
  background: rgba(214, 173, 85, 0.07);
  border: 1px solid rgba(214, 173, 85, 0.2);
  border-radius: 10px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.dashboard-note strong {
  color: var(--gold);
}

/* الأزرار */

.primary-btn,
.secondary-btn,
.text-action {
  border-radius: 9px;
  padding: 11px 17px;
  font-size: 12px;
  font-weight: bold;
  transition: 0.2s;
}

.primary-btn {
  color: #171717;
  background: var(--gold);
  border: 1px solid var(--gold);
}

.primary-btn:hover {
  background: #e7c477;
}

.secondary-btn {
  background: var(--panel-light);
  border: 1px solid var(--border);
  color: var(--text);
}

.secondary-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}

.text-action {
  border: 0;
  background: transparent;
  color: var(--gold);
}

/* الجداول */

.content-card {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px;
  margin-bottom: 22px;
}

.table-toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.table-toolbar input {
  flex: 1;
}

.table-responsive {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 650px;
}

th,
td {
  padding: 14px 12px;
  border-bottom: 1px solid var(--border);
  text-align: right;
  font-size: 12px;
  white-space: normal;
}

th {
  color: var(--gold);
  background: rgba(214, 173, 85, 0.06);
  font-weight: bold;
}

td {
  color: #d5d0c7;
}

tbody tr:hover {
  background: rgba(255, 255, 255, 0.025);
}

tbody tr:last-child td {
  border-bottom: 0;
}

/* الحقول */

input,
select,
textarea {
  width: 100%;
  padding: 12px 13px;
  background: #181818;
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text);
  outline: none;
  font-size: 13px;
}

input:focus,
select:focus,
textarea:focus {
  border-color: var(--gold);
  box-shadow: 0 0 0 2px rgba(214, 173, 85, 0.1);
}

input::placeholder,
textarea::placeholder {
  color: #77716a;
}

textarea {
  resize: vertical;
  min-height: 85px;
  line-height: 1.7;
}

select {
  cursor: pointer;
}

input[type="checkbox"],
input[type="radio"] {
  width: auto;
  accent-color: var(--gold);
  cursor: pointer;
}

input[type="file"] {
  padding: 9px;
}

/* النوافذ المنبثقة */

.admin-modal[hidden] {
  display: none !important;
}

.admin-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.78);
  overflow-y: auto;
}

.admin-modal-card {
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  background: #222;
  border: 1px solid #494235;
  border-radius: 16px;
  padding: 23px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.modal-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding-bottom: 17px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.modal-heading h2 {
  margin: 0;
  font-size: 18px;
  color: var(--gold);
}

.modal-close {
  width: 34px;
  height: 34px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: #303030;
  color: #eee;
  font-size: 23px;
}

.modal-close:hover {
  color: var(--gold);
  border-color: var(--gold);
}

.admin-modal form > label {
  display: block;
  margin: 15px 0 8px;
  color: #ddd6ca;
  font-size: 12px;
  font-weight: bold;
}

.admin-modal form > input,
.admin-modal form > select,
.admin-modal form > textarea {
  margin-bottom: 5px;
}

.admin-modal small {
  color: var(--muted);
  font-weight: normal;
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 23px;
  padding-top: 17px;
  border-top: 1px solid var(--border);
}

.modal-actions button {
  flex: 1;
}

.form-hint {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
  margin: 10px 0;
}

.check-line {
  display: flex !important;
  align-items: center;
  gap: 9px;
  margin: 16px 0 !important;
  color: #ddd6ca;
  font-size: 12px;
}

/* صلاحيات المشرف */

.permission-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  padding: 14px;
  margin-top: 8px;
  background: #191919;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.permission-list label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 9px;
  margin: 0;
  border: 1px solid #333;
  border-radius: 7px;
  background: #222;
  color: #d7d0c4;
  font-size: 11px;
  cursor: pointer;
}

.permission-list label:hover {
  border-color: var(--gold-dark);
  color: var(--gold);
}

.permission-list input {
  flex-shrink: 0;
}

/* خيارات الأسئلة */

#questionOptionsContainer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 10px 0;
}

.question-option-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px;
  background: #191919;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.question-option-row input[type="text"] {
  flex: 1;
}

#mockExamQuestionsContainer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 10px 0;
}

/* القائمة على الهاتف */

.sidebar-overlay {
  display: none;
}

@media (max-width: 1000px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .admin-sidebar {
    transform: translateX(100%);
    transition: transform 0.25s ease;
  }

  .admin-sidebar.open {
    transform: translateX(0);
  }

  .admin-main {
    margin-right: 0;
  }

  .menu-toggle {
    display: block;
  }

  .admin-header {
    height: 72px;
    padding: 0 15px;
  }

  .admin-content {
    padding: 18px 13px;
  }

  .sidebar-overlay.show {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgba(0, 0, 0, 0.65);
  }

  .welcome-banner {
    padding: 20px;
  }

  .welcome-banner h2 {
    font-size: 17px;
    line-height: 1.7;
  }

  .welcome-symbol {
    width: 55px;
    height: 55px;
    font-size: 28px;
  }

  .section-heading {
    align-items: flex-start;
  }

  .section-heading h2 {
    font-size: 16px;
  }

  .table-toolbar {
    flex-direction: column;
  }

  .permission-list {
    grid-template-columns: 1fr;
  }

  .admin-modal {
    align-items: flex-start;
    padding: 12px;
  }

  .admin-modal-card {
    margin: auto 0;
    padding: 17px;
    max-height: 95vh;
  }
}

@media (max-width: 420px) {
  .stats-grid,
  .subscription-stats {
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .stat-card {
    min-height: 105px;
    padding: 13px;
  }

  .stat-card strong {
    font-size: 21px;
  }

  .admin-user span {
    display: none;
  }

  .admin-header h1 {
    font-size: 17px;
  }

  .modal-actions {
    flex-direction: column;
  }
}
