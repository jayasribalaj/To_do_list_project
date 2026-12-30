const STORAGE_KEY = "taskly_tasks_v1";
const THEME_KEY = "taskly_theme";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const dueDateInput = document.getElementById("dueDateInput");
const priorityInput = document.getElementById("priorityInput");
const taskList = document.getElementById("taskList");
const filterButtons = document.querySelectorAll(".filter-button");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = themeToggle.querySelector(".theme-icon");
const editDialog = document.getElementById("editDialog");
const editForm = document.getElementById("editForm");
const editText = document.getElementById("editText");
const editDate = document.getElementById("editDate");
const editPriority = document.getElementById("editPriority");
const toast = document.getElementById("toast");

let tasks = loadTasks();
let activeFilter = "all";
let editingId = null;
let toastTimer;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHTML(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T00:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function isOverdue(dateString, completed) {
  if (!dateString || completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${dateString}T00:00:00`) < today;
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function setTodayLabel() {
  document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(new Date()).toUpperCase();
}

function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("progressText").textContent = `${completed} of ${total} completed`;
  document.getElementById("progressPercent").textContent = `${percent}%`;
  document.getElementById("progressFill").style.width = `${percent}%`;

  const progressTrack = document.querySelector(".progress-track");
  progressTrack.setAttribute("aria-valuenow", String(percent));
  document.getElementById("allCount").textContent = total;
  document.getElementById("pendingCount").textContent = total - completed;
  document.getElementById("completedCount").textContent = completed;
}

function filteredTasks() {
  if (activeFilter === "pending") return tasks.filter(task => !task.completed);
  if (activeFilter === "completed") return tasks.filter(task => task.completed);
  return tasks;
}

function renderTasks() {
  const visibleTasks = filteredTasks();

  if (!visibleTasks.length) {
    const messages = {
      all: ["✓", "No tasks yet. Add one above!"],
      pending: ["🎉", "Nothing pending. You're all caught up!"],
      completed: ["○", "No completed tasks yet."]
    };
    const [icon, message] = messages[activeFilter];
    taskList.innerHTML = `<div class="empty-state"><span class="empty-icon">${icon}</span><p>${message}</p></div>`;
  } else {
    taskList.innerHTML = visibleTasks.map(task => `
      <article class="task-item ${task.completed ? "completed" : ""}" data-id="${task.id}">
        <button class="check-button" type="button" data-action="toggle" aria-label="${task.completed ? "Mark as pending" : "Mark as complete"}"></button>
        <div class="task-content">
          <p class="task-title">${escapeHTML(task.text)}</p>
          <div class="task-meta">
            ${task.dueDate ? `<span class="due-date ${isOverdue(task.dueDate, task.completed) ? "overdue" : ""}">◷ ${formatDate(task.dueDate)}</span>` : ""}
            <span class="priority ${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="task-action edit" type="button" data-action="edit" aria-label="Edit task" title="Edit">✎</button>
          <button class="task-action delete" type="button" data-action="delete" aria-label="Delete task" title="Delete">⌫</button>
        </div>
      </article>
    `).join("");
  }

  updateProgress();
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    text,
    dueDate: dueDateInput.value,
    priority: priorityInput.value,
    completed: false,
    createdAt: Date.now()
  });

  taskForm.reset();
  priorityInput.value = "medium";
  saveTasks();
  renderTasks();
  showToast("Task added");
  taskInput.focus();
});

taskList.addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const item = actionButton.closest(".task-item");
  const id = item.dataset.id;
  const task = tasks.find(current => current.id === id);
  if (!task) return;

  const action = actionButton.dataset.action;
  if (action === "toggle") {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
    showToast(task.completed ? "Task completed" : "Moved to pending");
  }

  if (action === "edit") openEditDialog(task);

  if (action === "delete") {
    item.classList.add("removing");
    setTimeout(() => {
      tasks = tasks.filter(current => current.id !== id);
      saveTasks();
      renderTasks();
      showToast("Task deleted");
    }, 220);
  }
});

function openEditDialog(task) {
  editingId = task.id;
  editText.value = task.text;
  editDate.value = task.dueDate || "";
  editPriority.value = task.priority;
  editDialog.showModal();
  editText.focus();
}

editForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = editText.value.trim();
  if (!text) return;

  const task = tasks.find(current => current.id === editingId);
  if (task) {
    task.text = text;
    task.dueDate = editDate.value;
    task.priority = editPriority.value;
    saveTasks();
    renderTasks();
    showToast("Changes saved");
  }
  editDialog.close();
});

document.getElementById("closeDialog").addEventListener("click", () => editDialog.close());
document.getElementById("cancelEdit").addEventListener("click", () => editDialog.close());

editDialog.addEventListener("click", event => {
  const rect = editDialog.getBoundingClientRect();
  const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  if (outside) editDialog.close();
});

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach(current => current.classList.remove("active"));
    button.classList.add("active");
    renderTasks();
  });
});

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.dataset.theme = "dark";
    themeIcon.textContent = "☀";
    themeToggle.setAttribute("aria-label", "Switch to light mode");
  } else {
    delete document.documentElement.dataset.theme;
    themeIcon.textContent = "☾";
    themeToggle.setAttribute("aria-label", "Switch to dark mode");
  }
}

const savedTheme = localStorage.getItem(THEME_KEY);
const preferredTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
applyTheme(preferredTheme);

themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  localStorage.setItem(THEME_KEY, theme);
});

setTodayLabel();
renderTasks();
