
// ==================================
// FOCUSFLOW - PRODUCTIVITY APP
// ==================================

const $ = id => document.getElementById(id);

let tasks = [];

try {
    const saved = JSON.parse(localStorage.getItem("focusflowTasks"));
    tasks = Array.isArray(saved) ? saved.filter(t =>
        t && typeof t.id === "number" &&
        typeof t.text === "string" &&
        typeof t.completed === "boolean"
    ) : [];
} catch {
    tasks = [];
}

let currentFilter = "all";
let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;

// ==================================
// LIVE DATE AND CLOCK
// ==================================

function updateClock() {
    const now = new Date();

    $("clock").textContent = now.toLocaleTimeString(
        "en-IN",
        { hour12: true }
    );

    $("date").textContent = now.toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );
}

updateClock();
setInterval(updateClock, 1000);

// ==================================
// SAVE TASKS
// ==================================

function saveTasks() {
    localStorage.setItem("focusflowTasks", JSON.stringify(tasks));
}

// ==================================
// ADD TASK
// ==================================

function addTask() {
    const text = $("taskInput").value.trim();
    const category = $("taskCategory").value;
    const priority = $("taskPriority").value;
    const date = $("taskDate").value;
    const time = $("taskTime").value;

    if (!text) {
        alert("Please enter a task!");
        $("taskInput").focus();
        return;
    }

    if (date && time) {
        const due = new Date(`${date}T${time}`);
        if (due.getTime() <= Date.now()) {
            alert("Please select a future date and time.");
            return;
        }
    }

    if (date && !time) {
        const endOfDay = new Date(`${date}T23:59:59`);
        if (endOfDay.getTime() < Date.now()) {
            alert("Please select a future date.");
            return;
        }
    }

    tasks.push({
        id: Date.now() + Math.floor(Math.random() * 1000),
        text,
        category,
        priority,
        date,
        time,
        completed: false,
        createdAt: Date.now()
    });

    $("taskInput").value = "";
    $("taskDate").value = "";
    $("taskTime").value = "";

    saveTasks();
    renderTasks();
}

$("addBtn").addEventListener("click", addTask);

$("taskInput").addEventListener("keydown", e => {
    if (e.key === "Enter") addTask();
});

// ==================================
// COUNTDOWN
// ==================================

function getCountdown(task) {
    if (!task.date) return "No deadline";

    const deadline = new Date(
        `${task.date}T${task.time || "23:59"}:00`
    );

    const difference = deadline - Date.now();

    if (difference < 0) return "Overdue";

    const days = Math.floor(difference / 86400000);
    const hours = Math.floor((difference % 86400000) / 3600000);
    const minutes = Math.floor((difference % 3600000) / 60000);

    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h ${minutes}m left`;

    return `${minutes}m left`;
}

// ==================================
// RENDER TASKS
// ==================================

function renderTasks() {
    const list = $("taskList");
    list.innerHTML = "";

    const search = $("searchInput").value.toLowerCase();
    const priority = $("priorityFilter").value;
    const category = $("categoryFilter").value;

    const now = new Date();
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    const filtered = tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(search);

        const matchesPriority =
            priority === "all" || task.priority === priority;

        const matchesCategory =
            category === "all" || task.category === category;

        let matchesStatus = true;
        if (currentFilter === "pending") {
            matchesStatus = task.completed === false;
        }
        else if (currentFilter === "completed") {
            matchesStatus = task.completed === true;
        }
        else if (currentFilter === "today") {
            matchesStatus = task.date === today;
        }


        return matchesSearch &&
        matchesPriority &&
        matchesCategory &&
        matchesStatus;

        if (currentFilter === "pending") {
            matchesStatus = !task.completed;
        }

        if (currentFilter === "completed") {
            matchesStatus = task.completed;
        }

        if (currentFilter === "today") {
            matchesStatus = task.date === today;
        }

        return matchesSearch &&
            matchesPriority &&
            matchesCategory &&
            matchesStatus;
    });

    $("emptyMessage").style.display =
        filtered.length === 0 ? "block" : "none";

    $("visibleCount").textContent =
        `${filtered.length} tasks`;

    filtered.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const check = document.createElement("input");
        check.type = "checkbox";
        check.className = "task-check";
        check.checked = task.completed;

        check.addEventListener("change", () => {
            task.completed = check.checked;
            saveTasks();
            renderTasks();
        });

        const details = document.createElement("div");
        details.className = "task-details";

        if (task.completed) details.classList.add("done");

        const title = document.createElement("h4");
        title.textContent = task.text;

        const info = document.createElement("p");

        let deadline = "No deadline";

        if (task.date) {
            deadline = new Date(
                `${task.date}T${task.time || "12:00"}`
            ).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                ...(task.time ? {
                    hour: "2-digit",
                    minute: "2-digit"
                } : {})
            });
        }

        info.textContent = `📅 ${deadline}  |  ⏳ ${
            task.completed ? "Completed" : getCountdown(task)
        }`;

        const tags = document.createElement("div");
        tags.className = "task-meta";

        const categoryTag = document.createElement("span");
        categoryTag.className = "tag";
        categoryTag.textContent = task.category;

        const priorityTag = document.createElement("span");
        priorityTag.className = `tag ${task.priority}`;
        priorityTag.textContent = `${task.priority} Priority`;

        tags.append(categoryTag, priorityTag);

        details.append(title, info, tags);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.textContent = "✎";
        edit.title = "Edit task";

        edit.addEventListener("click", () => {
            const updated = prompt("Edit your task:", task.text);

            if (updated !== null && updated.trim()) {
                task.text = updated.trim();
                saveTasks();
                renderTasks();
            }
        });

        const remove = document.createElement("button");
        remove.textContent = "✕";
        remove.className = "delete";
        remove.title = "Delete task";

        remove.addEventListener("click", () => {
            if (confirm("Delete this task?")) {
                tasks = tasks.filter(t => t.id !== task.id);
                saveTasks();
                renderTasks();
            }
        });

        actions.append(edit, remove);
        card.append(check, details, actions);
        list.appendChild(card);
    });

    updateStats();
}

// ==================================
// UPDATE STATISTICS
// ==================================

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    $("totalTasks").textContent = total;
    $("completedTasks").textContent = completed;
    $("pendingTasks").textContent = pending;
    $("percentage").textContent = `${percentage}%`;

    $("progressBar").style.width = `${percentage}%`;
    $("progressLabel").textContent =
        `${percentage}% completed`;
}

// ==================================
// FILTER AND SEARCH
// ==================================

document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav").forEach(b =>
            b.classList.remove("active")
        );

        button.classList.add("active");
        currentFilter = button.dataset.filter;

        renderTasks();
    });
});

$("searchInput").addEventListener("input", renderTasks);
$("priorityFilter").addEventListener("change", renderTasks);
$("categoryFilter").addEventListener("change", renderTasks);

// ==================================
// POMODORO FOCUS TIMER
// ==================================

function displayTimer() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    $("timer").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

$("timerBtn").addEventListener("click", () => {
    if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
        $("timerBtn").textContent = "Resume Focus";
        return;
    }

    timerRunning = true;
    $("timerBtn").textContent = "Pause Focus";

    timerInterval = setInterval(() => {
        timerSeconds--;
        displayTimer();

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerRunning = false;
            timerSeconds = 0;
            $("timerBtn").textContent = "Start Focus";
            alert("🎉 Focus session completed! Take a short break.");
        }
    }, 1000);
});

$("resetTimer").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = 25 * 60;
    $("timerBtn").textContent = "Start Focus";
    displayTimer();
});

// ==================================
// UPDATE COUNTDOWN EVERY MINUTE
// ==================================

setInterval(() => {
    renderTasks();
}, 60000);

// INITIAL LOAD

displayTimer();
renderTasks();
