class StudyPlanner {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.currentSubjectFilter = 'all';
        this.editingTaskId = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateCurrentDate();
        this.loadTheme();
        this.renderDashboard();
        this.checkReminders();
        setInterval(() => this.checkReminders(), 60000);
    }

    setupEventListeners() {
        document.getElementById('addTaskBtn').addEventListener('click', () => this.openModal());
        document.getElementById('fabBtn').addEventListener('click', () => this.openModal());
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleTaskSubmit(e));
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.closest('.nav-btn').dataset.view));
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        document.getElementById('subjectFilter').addEventListener('change', (e) => {
            this.currentSubjectFilter = e.target.value;
            this.renderTasks();
        });

        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target.id === 'taskModal') {
                this.closeModal();
            }
        });
    }

    updateCurrentDate() {
        const dateElement = document.getElementById('currentDate');
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }

    loadTasks() {
        const stored = localStorage.getItem('studyPlannerTasks');
        return stored ? JSON.parse(stored) : [];
    }

    saveTasks() {
        localStorage.setItem('studyPlannerTasks', JSON.stringify(this.tasks));
    }

    loadTheme() {
        const theme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        this.updateThemeButton(theme);
    }

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.updateThemeButton(newTheme);
    }

    updateThemeButton(theme) {
        const btn = document.getElementById('themeToggle');
        btn.innerHTML = theme === 'light' 
            ? '<span class="icon">🌙</span><span>Dark Mode</span>' 
            : '<span class="icon">☀️</span><span>Light Mode</span>';
    }

    switchView(viewName) {
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-view="${viewName}"]`).classList.add('active');

        document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
        document.getElementById(`${viewName}View`).classList.add('active');

        const titles = {
            'dashboard': 'Dashboard',
            'timeline': 'Timeline',
            'subjects': 'Subjects'
        };
        document.getElementById('viewTitle').textContent = titles[viewName];

        if (viewName === 'timeline') {
            this.renderTimeline();
        } else if (viewName === 'subjects') {
            this.renderSubjects();
        }
    }

    openModal(task = null) {
        const modal = document.getElementById('taskModal');
        const form = document.getElementById('taskForm');
        const title = document.getElementById('modalTitle');

        if (task) {
            this.editingTaskId = task.id;
            title.textContent = 'Edit Task';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskSubject').value = task.subject;
            document.getElementById('taskDeadline').value = task.deadline;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskDescription').value = task.description || '';
        } else {
            this.editingTaskId = null;
            title.textContent = 'Add New Task';
            form.reset();
            const now = new Date();
            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
            document.getElementById('taskDeadline').min = now.toISOString().slice(0, 16);
        }

        modal.classList.add('active');
    }

    closeModal() {
        document.getElementById('taskModal').classList.remove('active');
        document.getElementById('taskForm').reset();
        this.editingTaskId = null;
    }

    handleTaskSubmit(e) {
        e.preventDefault();

        const task = {
            id: this.editingTaskId || Date.now().toString(),
            title: document.getElementById('taskTitle').value,
            subject: document.getElementById('taskSubject').value,
            deadline: document.getElementById('taskDeadline').value,
            priority: document.getElementById('taskPriority').value,
            description: document.getElementById('taskDescription').value,
            completed: false,
            createdAt: new Date().toISOString()
        };

        if (this.editingTaskId) {
            const index = this.tasks.findIndex(t => t.id === this.editingTaskId);
            task.completed = this.tasks[index].completed;
            this.tasks[index] = task;
        } else {
            this.tasks.push(task);
        }

        this.saveTasks();
        this.closeModal();
        this.renderDashboard();
        this.showNotification(this.editingTaskId ? 'Task updated successfully' : 'Task created successfully');
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.renderDashboard();
            this.showNotification('Task deleted successfully');
        }
    }

    toggleTaskComplete(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderDashboard();
        }
    }

    renderDashboard() {
        this.updateStats();
        this.updateProgress();
        this.updateSubjectFilter();
        this.renderTasks();
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const upcoming = this.tasks.filter(t => {
            if (t.completed) return false;
            const deadline = new Date(t.deadline);
            const now = new Date();
            const diffDays = (deadline - now) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays <= 3;
        }).length;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('pendingTasks').textContent = pending;
        document.getElementById('upcomingTasks').textContent = upcoming;
    }

    updateProgress() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('progressFill').style.width = `${percentage}%`;
        document.getElementById('progressText').textContent = `${percentage}%`;
    }

    updateSubjectFilter() {
        const subjects = [...new Set(this.tasks.map(t => t.subject))];
        const select = document.getElementById('subjectFilter');
        
        select.innerHTML = '<option value="all">All Subjects</option>';
        subjects.forEach(subject => {
            const option = document.createElement('option');
            option.value = subject;
            option.textContent = subject;
            select.appendChild(option);
        });
    }

    renderTasks() {
        const container = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');

        let filteredTasks = this.tasks;

        if (this.currentFilter !== 'all') {
            if (this.currentFilter === 'pending') {
                filteredTasks = filteredTasks.filter(t => !t.completed);
            } else if (this.currentFilter === 'completed') {
                filteredTasks = filteredTasks.filter(t => t.completed);
            } else if (this.currentFilter === 'high') {
                filteredTasks = filteredTasks.filter(t => t.priority === 'high' && !t.completed);
            }
        }

        if (this.currentSubjectFilter !== 'all') {
            filteredTasks = filteredTasks.filter(t => t.subject === this.currentSubjectFilter);
        }

        filteredTasks.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return new Date(a.deadline) - new Date(b.deadline);
        });

        if (filteredTasks.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            container.style.display = 'flex';
            emptyState.style.display = 'none';
            container.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');

            filteredTasks.forEach(task => {
                document.getElementById(`checkbox-${task.id}`).addEventListener('change', () => {
                    this.toggleTaskComplete(task.id);
                });
                document.getElementById(`edit-${task.id}`).addEventListener('click', () => {
                    this.openModal(task);
                });
                document.getElementById(`delete-${task.id}`).addEventListener('click', () => {
                    this.deleteTask(task.id);
                });
            });
        }
    }

    createTaskHTML(task) {
        const deadline = new Date(task.deadline);
        const now = new Date();
        const isPast = deadline < now && !task.completed;
        const timeLeft = this.getTimeLeft(deadline);

        return `
            <div class="task-item priority-${task.priority} ${task.completed ? 'completed' : ''}">
                <input type="checkbox" class="task-checkbox" id="checkbox-${task.id}" ${task.completed ? 'checked' : ''}>
                <div class="task-content">
                    <div class="task-header">
                        <h4 class="task-title">${task.title}</h4>
                        <div class="task-actions">
                            <button class="task-btn" id="edit-${task.id}" title="Edit">✏️</button>
                            <button class="task-btn" id="delete-${task.id}" title="Delete">🗑️</button>
                        </div>
                    </div>
                    <div class="task-meta">
                        <span class="task-meta-item">📚 ${task.subject}</span>
                        <span class="task-meta-item">📅 ${this.formatDate(deadline)}</span>
                        <span class="task-meta-item ${isPast ? 'text-danger' : ''}">${isPast ? '⚠️ Overdue' : '⏳ ' + timeLeft}</span>
                        <span class="priority-badge ${task.priority}">${task.priority}</span>
                    </div>
                    ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
                </div>
            </div>
        `;
    }

    renderTimeline() {
        const container = document.getElementById('timelineContent');
        const emptyState = document.getElementById('timelineEmpty');

        const sortedTasks = [...this.tasks]
            .filter(t => !t.completed)
            .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

        if (sortedTasks.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        container.style.display = 'block';
        emptyState.style.display = 'none';

        const groupedByDate = sortedTasks.reduce((acc, task) => {
            const dateKey = this.formatDate(new Date(task.deadline));
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(task);
            return acc;
        }, {});

        container.innerHTML = Object.entries(groupedByDate).map(([date, tasks]) => `
            <div class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-date">${date}</div>
                <div class="timeline-content">
                    ${tasks.map(task => `
                        <div style="margin-bottom: 0.75rem;">
                            <strong>${task.title}</strong>
                            <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">
                                📚 ${task.subject} • <span class="priority-badge ${task.priority}">${task.priority}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    renderSubjects() {
        const container = document.getElementById('subjectsContainer');
        const emptyState = document.getElementById('subjectsEmpty');

        if (this.tasks.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        const subjectGroups = this.tasks.reduce((acc, task) => {
            if (!acc[task.subject]) {
                acc[task.subject] = {
                    total: 0,
                    completed: 0,
                    tasks: []
                };
            }
            acc[task.subject].total++;
            if (task.completed) acc[task.subject].completed++;
            acc[task.subject].tasks.push(task);
            return acc;
        }, {});

        container.style.display = 'grid';
        emptyState.style.display = 'none';

        container.innerHTML = Object.entries(subjectGroups).map(([subject, data]) => `
            <div class="subject-card">
                <div class="subject-header">
                    <h3 class="subject-name">${subject}</h3>
                    <span class="subject-count">${data.total} tasks</span>
                </div>
                <div style="margin-bottom: 1rem;">
                    <div class="progress-bar" style="height: 0.5rem;">
                        <div class="progress-fill" style="width: ${(data.completed / data.total * 100)}%"></div>
                    </div>
                    <p style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.5rem;">
                        ${data.completed} of ${data.total} completed
                    </p>
                </div>
                <div class="subject-tasks">
                    ${data.tasks.slice(0, 5).map(task => `
                        <div class="subject-task-item ${task.completed ? 'completed' : ''}">
                            ${task.title} ${task.completed ? '✓' : ''}
                        </div>
                    `).join('')}
                    ${data.tasks.length > 5 ? `<div class="subject-task-item" style="font-style: italic;">+${data.tasks.length - 5} more...</div>` : ''}
                </div>
            </div>
        `).join('');
    }

    checkReminders() {
        const now = new Date();
        
        this.tasks.forEach(task => {
            if (task.completed) return;

            const deadline = new Date(task.deadline);
            const diffMinutes = (deadline - now) / (1000 * 60);

            if (diffMinutes > 0 && diffMinutes <= 60) {
                const lastNotified = localStorage.getItem(`notified-${task.id}`);
                if (!lastNotified || (now - new Date(lastNotified)) > 3600000) {
                    this.showNotification(`📚 Reminder: "${task.title}" is due in ${Math.round(diffMinutes)} minutes!`, true);
                    localStorage.setItem(`notified-${task.id}`, now.toISOString());
                }
            }
        });
    }

    showNotification(message, isReminder = false) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Smart Study Planner', { body: message });
        }

        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 2rem;
            right: 2rem;
            background: var(--primary-color);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: var(--shadow-lg);
            z-index: 10000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, isReminder ? 5000 : 3000);
    }

    formatDate(date) {
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    getTimeLeft(deadline) {
        const now = new Date();
        const diff = deadline - now;
        
        if (diff < 0) return 'Overdue';

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        if (days > 0) return `${days} day${days > 1 ? 's' : ''} left`;
        if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} left`;
        return 'Due soon';
    }
}

const app = new StudyPlanner();

if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}
