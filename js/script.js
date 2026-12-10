"use strict";

// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const taskForm = document.getElementById("taskForm");
const taskIdInput = document.getElementById("taskId");
const taskTitleInput = document.getElementById("taskTitle");
const taskDescriptionInput = document.getElementById("taskDescription");
const taskDateInput = document.getElementById("taskDate");
const taskPriorityInput = document.getElementById("taskPriority");

const taskList = document.getElementById("taskList");
const taskSearch = document.getElementById("taskSearch");
const priorityFilter = document.getElementById("priorityFilter");
const sortTasks = document.getElementById("sortTasks");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");
const completionRate = document.getElementById("completionRate");

const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");

const formHeading = document.getElementById("formHeading");
const submitTaskBtn = document.getElementById("submitTaskBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formMessage = document.getElementById("formMessage");

const themeToggle = document.getElementById("themeToggle");
const currentDate = document.getElementById("currentDate");
const quickAddBtn = document.getElementById("quickAddBtn");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");

const filterButtons = document.querySelectorAll(".filter-btn");

// ==========================================
// 2. APPLICATION STATE
// ==========================================

const STORAGE_KEY = "taskflow_pro_tasks_v1";

let tasks = loadTasks();
let activeFilter = "all";

// ==========================================
// 3. LOCAL STORAGE
// ==========================================

function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (!savedTasks) {
            return [];
        }

        const parsedTasks = JSON.parse(savedTasks);

        return Array.isArray(parsedTasks) ? parsedTasks : [];

    } catch (error) {
        console.error("Unable to load tasks:", error);
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        console.error("Unable to save tasks:", error);
        showMessage("Unable to save tasks in this browser.", true);
    }
}

// ==========================================
// 4. HELPER FUNCTIONS
// ==========================================

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.style.color = isError ? "var(--danger)" : "var(--success)";

    setTimeout(() => {
        formMessage.textContent = "";
    }, 3000);
}

function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return Date.now().toString() + Math.random().toString(16).slice(2);
}

function formatDate(dateString) {
    if (!dateString) {
        return "No deadline";
    }

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getDeadlineInfo(dateString, completed) {
    if (completed) {
        return "Completed";
    }

    if (!dateString) {
        return "No deadline";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(dateString + "T00:00:00");

    if (deadline < today) {
        return "Overdue";
    }

    if (deadline.getTime() === today.getTime()) {
        return "Due today";
    }

    return "Upcoming";
}

// ==========================================
// 5. ADD TASK
// ==========================================

function addTask(taskData) {
    const newTask = {
        id: generateId(),
        title: taskData.title,
        description: taskData.description,
        date: taskData.date,
        priority: taskData.priority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);

    saveTasks();
    renderApp();

    showMessage("Task added successfully!");
}

// ==========================================
// 6. UPDATE TASK
// ==========================================

function updateTask(id, updatedData) {
    const task = tasks.find(item => item.id === id);

    if (!task) {
        showMessage("Task not found.", true);
        return;
    }

    task.title = updatedData.title;
    task.description = updatedData.description;
    task.date = updatedData.date;
    task.priority = updatedData.priority;

    saveTasks();
    renderApp();
    resetForm();

    showMessage("Task updated successfully!");
}

// ==========================================
// 7. DELETE TASK
// ==========================================

function deleteTask(id) {
    const confirmed = confirm("Are you sure you want to delete this task?");

    if (!confirmed) {
        return;
    }

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    renderApp();

    if (taskIdInput.value === id) {
        resetForm();
    }

    showMessage("Task deleted successfully!");
}

// ==========================================
// 8. TOGGLE TASK STATUS
// ==========================================

function toggleTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) {
        return;
    }

    task.completed = !task.completed;

    saveTasks();
    renderApp();

    showMessage(
        task.completed
            ? "Great work! Task completed."
            : "Task moved back to pending."
    );
}

// ==========================================
// 9. EDIT TASK
// ==========================================

function editTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) {
        return;
    }

    taskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    taskDescriptionInput.value = task.description;
    taskDateInput.value = task.date;
    taskPriorityInput.value = task.priority;

    formHeading.textContent = "Edit Task";
    submitTaskBtn.textContent = "Update Task";
    cancelEditBtn.hidden = false;

    document.getElementById("create-task").scrollIntoView({
        behavior: "smooth"
    });

    taskTitleInput.focus();
}

function resetForm() {
    taskForm.reset();

    taskIdInput.value = "";
    formHeading.textContent = "Create a Task";
    submitTaskBtn.textContent = "Add Task";
    cancelEditBtn.hidden = true;
}

// ==========================================
// 10. SEARCH, FILTER AND SORT
// ==========================================

function getFilteredTasks() {
    const searchTerm = taskSearch.value.trim().toLowerCase();
    const selectedPriority = priorityFilter.value;
    const selectedSort = sortTasks.value;

    let filteredTasks = tasks.filter(task => {

        const matchesSearch =
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm);

        const matchesPriority =
            selectedPriority === "all" ||
            task.priority === selectedPriority;

        const matchesStatus =
            activeFilter === "all" ||
            (activeFilter === "completed" && task.completed) ||
            (activeFilter === "pending" && !task.completed);

        return matchesSearch && matchesPriority && matchesStatus;
    });

    if (selectedSort === "newest") {
        filteredTasks.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
    }

    if (selectedSort === "oldest") {
        filteredTasks.sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );
    }

    if (selectedSort === "deadline") {
        filteredTasks.sort(
            (a, b) => (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31")
        );
    }

    if (selectedSort === "priority") {
        const priorityOrder = {
            high: 1,
            medium: 2,
            low: 3
        };

        filteredTasks.sort(
            (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
        );
    }

    return filteredTasks;
}

// ==========================================
// 11. CREATE TASK CARD
// ==========================================

function createTaskCard(task) {

    const card = document.createElement("article");

    card.className = `task-card ${task.completed ? "completed" : ""}`;

    const top = document.createElement("div");
    top.className = "task-card-top";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    const priority = document.createElement("span");
    priority.className = `badge ${task.priority}`;
    priority.textContent =
        task.priority.charAt(0).toUpperCase() + task.priority.slice(1);

    top.append(title, priority);

    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "No description provided.";

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const deadline = document.createElement("span");
    deadline.className = "badge";
    deadline.textContent = `Deadline: ${formatDate(task.date)}`;

    const status = document.createElement("span");
    status.className = "badge";
    status.textContent = getDeadlineInfo(task.date, task.completed);

    meta.append(deadline, status);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.textContent = task.completed ? "Undo" : "Complete";
    completeButton.addEventListener("click", () => toggleTask(task.id));

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(completeButton, editButton, deleteButton);

    card.append(top, description, meta, actions);

    return card;
}

// ==========================================
// 12. RENDER TASKS
// ==========================================

function renderTasks() {
    taskList.replaceChildren();

    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {

        const emptyState = document.createElement("div");
        emptyState.className = "empty-state";

        const icon = document.createElement("span");
        icon.textContent = "✦";

        const heading = document.createElement("h3");
        heading.textContent = tasks.length === 0
            ? "No tasks yet"
            : "No matching tasks";

        const message = document.createElement("p");
        message.textContent = tasks.length === 0
            ? "Create your first task to get started."
            : "Try changing your search or filters.";

        emptyState.append(icon, heading, message);
        taskList.append(emptyState);

        return;
    }

    const fragment = document.createDocumentFragment();

    filteredTasks.forEach(task => {
        fragment.append(createTaskCard(task));
    });

    taskList.append(fragment);
}

// ==========================================
// 13. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(task => task.completed).length;

    const pending = total - completed;

    const rate = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    totalTasks.textContent = total;
    completedTasks.textContent = completed;
    pendingTasks.textContent = pending;
    completionRate.textContent = `${rate}%`;

    progressText.textContent = `${rate}% completed`;
    progressBar.style.width = `${rate}%`;
}

// ==========================================
// 14. TASK FORM SUBMISSION
// ==========================================

taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = taskTitleInput.value.trim();
    const description = taskDescriptionInput.value.trim();
    const date = taskDateInput.value;
    const priority = taskPriorityInput.value;

    if (!title) {
        showMessage("Please enter a task title.", true);
        taskTitleInput.focus();
        return;
    }

    if (!date) {
        showMessage("Please select a deadline.", true);
        taskDateInput.focus();
        return;
    }

    const taskData = {
        title,
        description,
        date,
        priority
    };

    const editingId = taskIdInput.value;

    if (editingId) {
        updateTask(editingId, taskData);
    } else {
        addTask(taskData);
        resetForm();
    }
});

// ==========================================
// 15. EVENT LISTENERS
// ==========================================

taskSearch.addEventListener("input", renderTasks);

priorityFilter.addEventListener("change", renderTasks);

sortTasks.addEventListener("change", renderTasks);

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        activeFilter = button.dataset.filter;

        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });

});

cancelEditBtn.addEventListener("click", resetForm);

quickAddBtn.addEventListener("click", () => {

    document.getElementById("create-task").scrollIntoView({
        behavior: "smooth"
    });

    taskTitleInput.focus();

});

clearCompletedBtn.addEventListener("click", () => {

    const completedCount = tasks.filter(task => task.completed).length;

    if (completedCount === 0) {
        showMessage("There are no completed tasks to clear.", true);
        return;
    }

    const confirmed = confirm(
        `Delete all ${completedCount} completed tasks?`
    );

    if (!confirmed) {
        return;
    }

    tasks = tasks.filter(task => !task.completed);

    saveTasks();
    renderApp();
    resetForm();

    showMessage("Completed tasks cleared!");
});

// ==========================================
// 16. DARK AND LIGHT THEME
// ==========================================

function applyTheme(theme) {

    document.body.classList.toggle(
        "dark-theme",
        theme === "dark"
    );

    themeToggle.textContent = theme === "dark"
        ? "☀ Light Theme"
        : "◐ Dark Theme";
}

function initializeTheme() {

    const savedTheme = localStorage.getItem("taskflow_pro_theme");

    const preferredTheme = savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : "light";

    applyTheme(preferredTheme);
}

themeToggle.addEventListener("click", () => {

    const isDark = document.body.classList.contains("dark-theme");

    const newTheme = isDark ? "light" : "dark";

    localStorage.setItem("taskflow_pro_theme", newTheme);

    applyTheme(newTheme);

});

// ==========================================
// 17. DATE DISPLAY
// ==========================================

function updateCurrentDate() {

    const today = new Date();

    currentDate.textContent = today.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// ==========================================
// 18. RENDER COMPLETE APPLICATION
// ==========================================

function renderApp() {
    updateStatistics();
    renderTasks();
}

// ==========================================
// 19. INITIALIZE APPLICATION
// ==========================================

function initializeApp() {

    initializeTheme();

    updateCurrentDate();

    renderApp();

}

// Start application
initializeApp();

// Expose selected functions for browser debugging
window.TaskFlow = {
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    editTask,
    renderApp
};
