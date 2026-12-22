
const USERS_KEY = "studymate_premium_users";
const SESSION_KEY = "studymate_premium_session";
const DEFAULT_AVATAR = "https://cdn-icons-png.flaticon.com/512/3135/3135715.png";

let currentUser = null;
let tasks = [];
let studies = [];
let calendarDate = new Date();
let selectedDate = dateKey(new Date());
let toastTimer;

const $ = id => document.getElementById(id);

// ---------- ข้อมูลบัญชี ----------

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function dataKey(type) {
  return `studymate_premium_${type}_${currentUser.id}`;
}

function loadData() {
  tasks = JSON.parse(localStorage.getItem(dataKey("tasks")) || "[]");
  studies = JSON.parse(localStorage.getItem(dataKey("studies")) || "[]");
}

function saveData() {
  localStorage.setItem(dataKey("tasks"), JSON.stringify(tasks));
  localStorage.setItem(dataKey("studies"), JSON.stringify(studies));
}

// ---------- สมัครสมาชิก / เข้าสู่ระบบ ----------

function showRegister() {
  $("loginForm").classList.add("hidden");
  $("registerForm").classList.remove("hidden");
  $("authMessage").textContent = "";
}

function showLogin() {
  $("registerForm").classList.add("hidden");
  $("loginForm").classList.remove("hidden");
  $("authMessage").textContent = "";
}

function register() {
  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim().toLowerCase();
  const password = $("registerPassword").value;

  if (!name || !email || !password) {
    return authMessage("กรุณากรอกข้อมูลให้ครบ");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return authMessage("รูปแบบอีเมลไม่ถูกต้อง");
  }

  if (password.length < 6) {
    return authMessage("รหัสผ่านต้องมีอย่างน้อย 6 ตัว");
  }

  const users = getUsers();

  if (users.some(u => u.email === email)) {
    return authMessage("อีเมลนี้มีบัญชีอยู่แล้ว");
  }

  users.push({
    id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
    name,
    email,
    password,
    avatar: DEFAULT_AVATAR,
    goal: 10
  });

  saveUsers(users);

  $("registerName").value = "";
  $("registerEmail").value = "";
  $("registerPassword").value = "";

  showLogin();
  authMessage("สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ");
}

function authMessage(message) {
  $("authMessage").textContent = message;
}

function login() {
  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  const user = getUsers().find(u =>
    u.email === email && u.password === password
  );

  if (!user) return authMessage("อีเมลหรือรหัสผ่านไม่ถูกต้อง");

  currentUser = user;
  localStorage.setItem(SESSION_KEY, user.id);
  startApp();
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  tasks = [];
  studies = [];

  $("appPage").classList.add("hidden");
  $("authPage").classList.remove("hidden");
  $("loginEmail").value = "";
  $("loginPassword").value = "";
  showLogin();
}

function startApp() {
  $("authPage").classList.add("hidden");
  $("appPage").classList.remove("hidden");

  loadData();
  updateProfile();
  updateDate();
  renderAll();
  showPage("dashboard");
}

// ---------- เปลี่ยนหน้า ----------

const pageNames = {
  dashboard: "ภาพรวม",
  tasks: "งานและการบ้าน",
  calendar: "ปฏิทินการเรียน",
  planner: "แผนอ่านหนังสือ",
  progress: "สถิติการเรียน",
  notifications: "การแจ้งเตือน",
  profile: "โปรไฟล์"
};

function showPage(page, button) {
  document.querySelectorAll(".page").forEach(p =>
    p.classList.add("hidden")
  );

  $(page).classList.remove("hidden");
  $("pageTitle").textContent = pageNames[page] || page;

  document.querySelectorAll(".nav-item").forEach(b =>
    b.classList.toggle("active", b.dataset.page === page)
  );

  $("sidebar").classList.remove("open");
  renderAll();
}

function toggleSidebar() {
  $("sidebar").classList.toggle("open");
}

// ---------- เครื่องมือทั่วไป ----------

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value + "T00:00:00");
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function toast(message) {
  const box = $("toast");
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
}

function updateDate() {
  const now = new Date();
  $("todayDate").textContent = now.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// ---------- งานและการบ้าน ----------

function openTaskForm(id = "") {
  $("taskForm").classList.remove("hidden");
  $("editTaskId").value = id;

  if (id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    $("taskFormTitle").textContent = "แก้ไขงาน";
    $("taskTitle").value = task.title;
    $("taskSubject").value = task.subject;
    $("taskDate").value = task.date;
    $("taskPriority").value = task.priority;
  } else {
    $("taskFormTitle").textContent = "เพิ่มงานใหม่";
    $("taskTitle").value = "";
    $("taskSubject").value = "";
    $("taskDate").value = "";
    $("taskPriority").value = "ปกติ";
  }

  $("taskForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeTaskForm() {
  $("taskForm").classList.add("hidden");
}

function saveTask() {
  const title = $("taskTitle").value.trim();
  const subject = $("taskSubject").value.trim();
  const date = $("taskDate").value;
  const priority = $("taskPriority").value;
  const id = $("editTaskId").value;

  if (!title || !subject || !date) {
    return toast("กรุณากรอกข้อมูลงานให้ครบ");
  }

  if (id) {
    const task = tasks.find(t => t.id === id);
    if (task) Object.assign(task, { title, subject, date, priority });
    toast("แก้ไขงานเรียบร้อยแล้ว");
  } else {
    tasks.push({
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      title, subject, date, priority, done: false
    });
    toast("เพิ่มงานใหม่เรียบร้อยแล้ว");
  }

  saveData();
  closeTaskForm();
  renderAll();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.done = !task.done;
  saveData();
  renderAll();
  toast(task.done ? "ยอดเยี่ยม! ทำงานสำเร็จแล้ว 🎉" : "เปลี่ยนสถานะงานแล้ว");
}

function deleteTask(id) {
  if (!confirm("ต้องการลบงานนี้หรือไม่?")) return;

  tasks = tasks.filter(t => t.id !== id);
  saveData();
  renderAll();
  toast("ลบงานเรียบร้อยแล้ว");
}

function taskRow(task, full = false) {
  const priorityClass = task.priority === "เร่งด่วน"
    ? "เร่งด่วน" : task.priority === "สำคัญ" ? "สำคัญ" : "";

  return `
    <div class="${full ? "task-list-row" : "task-row"}">
      <button class="task-check ${task.done ? "checked" : ""}"
        onclick="toggleTask('${task.id}')">${task.done ? "✓" : ""}</button>
      <div class="task-row-info">
        <strong>${escapeHTML(task.title)}</strong>
        <small>${escapeHTML(task.subject)} · กำหนดส่ง ${formatDate(task.date)}</small>
      </div>
      <span class="priority ${priorityClass}">${escapeHTML(task.priority)}</span>
      ${full ? `<div class="row-actions">
        <button onclick="openTaskForm('${task.id}')">แก้ไข</button>
        <button onclick="deleteTask('${task.id}')">ลบ</button>
      </div>` : ""}
    </div>
  `;
}

function renderTasks() {
  const search = $("taskSearch").value.trim().toLowerCase();
  const filter = $("taskFilter").value;
  const priority = $("priorityFilter").value;

  let list = [...tasks].sort((a,b) => a.date.localeCompare(b.date));

  list = list.filter(t =>
    (filter === "all" || (filter === "done" ? t.done : !t.done)) &&
    (priority === "all" || t.priority === priority) &&
    (t.title + " " + t.subject).toLowerCase().includes(search)
  );

  $("taskList").innerHTML = list.length
    ? list.map(t => taskRow(t, true)).join("")
    : '<div class="empty-state">ไม่พบรายการงานที่ตรงกับการค้นหา</div>';
}

// ---------- ปฏิทิน ----------

function changeMonth(amount) {
  calendarDate = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + amount,
    1
  );
  renderCalendar();
}

function selectCalendarDate(date) {
  selectedDate = date;
  renderCalendar();
}


function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  $("calendarMonth").textContent =
    calendarDate.toLocaleDateString("th-TH", {
      month: "long",
      year: "numeric"
    });

  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const previousDays = new Date(year, month, 0).getDate();
  const today = dateKey(new Date());

  const names = ["อา","จ","อ","พ","พฤ","ศ","ส"];
  let html = names.map(n =>
    `<div class="calendar-cell day-name">${n}</div>`
  ).join("");

  for (let i = 0; i < 42; i++) {
    let day, date, extra = "";

    if (i < firstDay) {
      day = previousDays - firstDay + i + 1;
      date = dateKey(new Date(year, month - 1, day));
      extra = "other-month";
    } else if (i >= firstDay + days) {
      day = i - firstDay - days + 1;
      date = dateKey(new Date(year, month + 1, day));
      extra = "other-month";
    } else {
      day = i - firstDay + 1;
      date = dateKey(new Date(year, month, day));
    }

    const dayTasks = tasks.filter(t => t.date === date);
    const dayStudies = studies.filter(s => s.date === date);

    const stamps = [
      ...dayTasks.map(t =>
        t.done ? "⭐" :
        t.priority === "เร่งด่วน" ? "🔥" :
        t.priority === "สำคัญ" ? "📝" : "📚"
      ),
      ...dayStudies.map(() => "📖")
    ];

    html += `
      <button class="calendar-cell ${extra}
        ${date === selectedDate ? "selected" : ""}
        ${date === today ? "today" : ""}"
        onclick="selectCalendarDate('${date}')">

        <span>${day}</span>

        <div class="stamp-container">
          ${stamps.map(stamp =>
            `<span class="calendar-stamp">${stamp}</span>`
          ).join("")}
        </div>
      </button>
    `;
  }

  $("calendarGrid").innerHTML = html;
  $("selectedDateTitle").textContent = formatDate(selectedDate);

  const dayTasks = tasks.filter(t => t.date === selectedDate);
  $("selectedDateTasks").innerHTML = dayTasks.length
    ? dayTasks.map(t => taskRow(t)).join("")
    : '<div class="empty-state">ไม่มีงานที่กำหนดส่งในวันนี้ ✨</div>';
}


// ---------- แผนอ่านหนังสือ ----------

function openStudyForm() {
  $("studyForm").classList.remove("hidden");
  $("studySubject").value = "";
  $("studyDate").value = dateKey(new Date());
  $("studyHours").value = "";
  $("studyForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeStudyForm() {
  $("studyForm").classList.add("hidden");
}

function saveStudy() {
  const subject = $("studySubject").value.trim();
  const date = $("studyDate").value;
  const hours = Number($("studyHours").value);

  if (!subject || !date || !Number.isFinite(hours) || hours <= 0) {
    return toast("กรุณากรอกข้อมูลให้ถูกต้อง");
  }

  studies.push({
    id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
    subject, date, hours
  });

  saveData();
  closeStudyForm();
  renderAll();
  toast("บันทึกเวลาอ่านหนังสือแล้ว 📚");
}

function deleteStudy(id) {
  if (!confirm("ต้องการลบรายการอ่านหนังสือนี้หรือไม่?")) return;

  studies = studies.filter(s => s.id !== id);
  saveData();
  renderAll();
  toast("ลบรายการแล้ว");
}

function renderStudies() {
  const list = [...studies].sort((a,b) => b.date.localeCompare(a.date));

  $("studyList").innerHTML = list.length
    ? list.map(s => `
      <div class="study-row">
        <div><strong>${escapeHTML(s.subject)}</strong><small>${formatDate(s.date)}</small></div>
        <div><b>${s.hours} ชม.</b><button onclick="deleteStudy('${s.id}')">ลบ</button></div>
      </div>
    `).join("")
    : '<div class="empty-state">ยังไม่มีประวัติการอ่านหนังสือ เริ่มบันทึกรายการแรกกันเลย</div>';
}

function getWeeklyHours() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 6);
  start.setHours(0,0,0,0);

  return studies.filter(s => {
    const d = new Date(s.date + "T00:00:00");
    return d >= start && d <= now;
  }).reduce((sum,s) => sum + s.hours, 0);
}

function saveGoal() {
  const value = Number($("weeklyGoal").value);
  if (!Number.isFinite(value) || value < 1 || value > 100) {
    return toast("กำหนดเป้าหมายระหว่าง 1–100 ชั่วโมง");
  }

  updateCurrentUser({ goal: value });
  renderPlanner();
  toast("บันทึกเป้าหมายแล้ว");
}

function renderPlanner() {
  const goal = Number(currentUser.goal) || 10;
  const hours = getWeeklyHours();
  const percent = Math.min(100, Math.round(hours / goal * 100));

  $("weeklyGoal").value = goal;
  $("goalText").textContent = `${hours} / ${goal} ชั่วโมง`;
  $("goalBar").style.width = percent + "%";
}

// ---------- Dashboard ----------

function renderDashboard() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const pending = total - done;
  const hours = studies.reduce((sum,s) => sum + s.hours, 0);
  const percent = total ? Math.round(done / total * 100) : 0;

  $("totalTasks").textContent = total;
  $("pendingTasks").textContent = pending;
  $("doneTasks").textContent = done;
  $("totalHours").innerHTML = `${hours} <small>ชม.</small>`;

  $("dashboardPercent").textContent = percent + "%";
  $("dashboardDonut").style.background =
    `conic-gradient(#8065d5 ${percent}%,#eeeaf5 ${percent}%)`;

  $("legendDone").textContent = done;
  $("legendPending").textContent = pending;

  const pendingTasks = tasks.filter(t => !t.done)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0,5);

  $("dashboardTasks").innerHTML = pendingTasks.length
    ? pendingTasks.map(t => taskRow(t)).join("")
    : '<div class="empty-state">ไม่มีงานค้างแล้ว เก่งมาก! 🎉</div>';

  const recent = [...studies]
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0,4);

  $("dashboardStudies").innerHTML = recent.length
    ? recent.map(s => `
      <div class="study-row">
        <div><strong>${escapeHTML(s.subject)}</strong><small>${formatDate(s.date)}</small></div>
        <b>${s.hours} ชม.</b>
      </div>
    `).join("")
    : '<div class="empty-state">ยังไม่มีแผนอ่านหนังสือ</div>';
}

// ---------- สถิติ ----------

function renderProgress() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const hours = studies.reduce((sum,s) => sum + s.hours, 0);
  const percent = total ? Math.round(done / total * 100) : 0;

  $("progressTotal").textContent = total;
  $("progressDone").textContent = done;
  $("progressHours").textContent = hours;
  $("progressPercent").textContent = percent + "%";
  $("progressDonut").style.background =
    `conic-gradient(#8065d5 ${percent}%,#eeeaf5 ${percent}%)`;

  $("progressHeadline").textContent =
    percent === 100 && total ? "ยอดเยี่ยมมาก! 🎉" :
    percent >= 50 ? "คุณกำลังไปได้ดี!" : "เริ่มต้นได้ดี!";

  $("progressDescription").textContent =
    total ? `คุณทำสำเร็จแล้ว ${done} จาก ${total} งาน` :
    "เพิ่มงานและทำให้สำเร็จทีละรายการ";

  const now = new Date();
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = dateKey(d);
    const hoursToday = studies.filter(s => s.date === key)
      .reduce((sum,s) => sum + s.hours, 0);

    days.push({
      label: d.toLocaleDateString("th-TH", { weekday:"short" }),
      hours: hoursToday
    });
  }

  const max = Math.max(1, ...days.map(d => d.hours));

  $("weeklyChart").innerHTML = days.map(d => `
    <div class="bar-column">
      <span class="bar-value">${d.hours} ชม.</span>
      <div class="bar" style="height:${Math.max(3, d.hours / max * 125)}px"></div>
      <span class="bar-label">${d.label}</span>
    </div>
  `).join("");
}

// ---------- แจ้งเตือน ----------

function getNotifications() {
  const today = dateKey(new Date());

  return tasks.filter(t => !t.done && t.date <= addDays(today, 3))
    .sort((a,b) => a.date.localeCompare(b.date));
}

function addDays(date, amount) {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + amount);
  return dateKey(d);
}

function renderNotifications() {
  const items = getNotifications();

  $("navAlertCount").textContent = items.length;
  $("topAlertDot").style.display = items.length ? "block" : "none";

  $("notificationList").innerHTML = items.length
    ? items.map(t => {
      const diff = Math.round(
        (new Date(t.date + "T00:00:00") -
         new Date(dateKey(new Date()) + "T00:00:00")) / 86400000
      );

      const message = diff < 0 ? "เลยกำหนดส่งแล้ว" :
        diff === 0 ? "ครบกำหนดส่งวันนี้" :
        diff === 1 ? "ครบกำหนดส่งพรุ่งนี้" :
        `เหลืออีก ${diff} วัน`;

      return `
        <div class="task-row">
          <div class="stat-icon ${diff <= 0 ? "orange" : "purple"}">♧</div>
          <div class="task-row-info">
            <strong>${escapeHTML(t.title)}</strong>
            <small>${escapeHTML(t.subject)} · ${message}</small>
          </div>
          <button class="secondary" onclick="showPage('tasks')">ดูงาน</button>
        </div>
      `;
    }).join("")
    : '<div class="empty-state">ไม่มีงานใกล้ครบกำหนดใน 3 วันนี้ เยี่ยมเลย! ✨</div>';
}

// ---------- โปรไฟล์ ----------

function updateCurrentUser(changes) {
  const users = getUsers();
  const index = users.findIndex(u => u.id === currentUser.id);
  if (index < 0) return;

  Object.assign(users[index], changes);
  currentUser = users[index];
  saveUsers(users);
}

function updateProfile() {
  const avatar = currentUser.avatar || DEFAULT_AVATAR;

  $("sideAvatar").src = avatar;
  $("topAvatar").src = avatar;
  $("profileAvatar").src = avatar;

  $("sideName").textContent = currentUser.name;
  $("topName").textContent = currentUser.name;
  $("welcomeName").textContent = currentUser.name;

  $("profileName").value = currentUser.name;
  $("profileEmail").value = currentUser.email;
}

function saveProfile() {
  const name = $("profileName").value.trim();
  if (!name) return toast("กรุณากรอกชื่อ");

  updateCurrentUser({ name });
  updateProfile();
  $("profileMessage").textContent = "บันทึกข้อมูลเรียบร้อยแล้ว 💜";
  toast("อัปเดตโปรไฟล์แล้ว");
}

function changeAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    return toast("กรุณาเลือกไฟล์รูปภาพ");
  }

  if (file.size > 700 * 1024) {
    return toast("รูปต้องไม่เกิน 700 KB เพื่อประหยัดพื้นที่");
  }

  const reader = new FileReader();

  reader.onload = () => {
    updateCurrentUser({ avatar: reader.result });
    updateProfile();
    toast("เปลี่ยนรูปโปรไฟล์เรียบร้อยแล้ว");
    event.target.value = "";
  };

  reader.readAsDataURL(file);
}

// ---------- อัปเดตทุกหน้า ----------

function renderAll() {
  if (!currentUser) return;

  renderDashboard();
  renderTasks();
  renderCalendar();
  renderStudies();
  renderPlanner();
  renderProgress();
  renderNotifications();

  $("accountTaskCount").textContent = tasks.length;
  $("accountStudyCount").textContent = studies.length;
}

// ---------- เริ่มแอป ----------

window.addEventListener("DOMContentLoaded", () => {
  const sessionId = localStorage.getItem(SESSION_KEY);
  const user = getUsers().find(u => u.id === sessionId);

  if (user) {
    currentUser = user;
    startApp();
  } else {
    $("authPage").classList.remove("hidden");
    $("appPage").classList.add("hidden");
    showLogin();
  }
});
