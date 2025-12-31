// Frontend JavaScript for ToDoPro
class ToDoPro {
    constructor() {
        this.apiBase = 'http://localhost:3000/api';
        this.currentUser = this.getCurrentUser();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadInitialData();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.logout();
        });

        // Task management
        document.getElementById('addTaskBtn')?.addEventListener('click', () => this.openTaskModal());
        document.getElementById('saveTaskBtn')?.addEventListener('click', () => this.saveTask());
        document.getElementById('search')?.addEventListener('input', () => this.filterTasks());
        document.getElementById('statusFilter')?.addEventListener('change', () => this.filterTasks());
        document.getElementById('priorityFilter')?.addEventListener('change', () => this.filterTasks());
        document.getElementById('clearFilters')?.addEventListener('click', () => this.clearFilters());

        // Category management
        document.getElementById('addCategoryBtn')?.addEventListener('click', () => this.openCategoryModal());
        document.getElementById('saveCategoryBtn')?.addEventListener('click', () => this.saveCategory());

        // Profile management
        document.getElementById('saveProfileBtn')?.addEventListener('click', () => this.saveProfile());
        document.getElementById('settingsForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSettings();
        });
    }

    getCurrentUser() {
        // For demo purposes, using user ID 1
        // In a real app, this would come from authentication
        return { id: 1, name: 'John Doe', email: 'john.doe@example.com' };
    }

    async loadInitialData() {
        const currentPage = window.location.pathname.split('/').pop();
        
        switch(currentPage) {
            case 'index.html':
            case '':
                await this.loadDashboard();
                break;
            case 'tasks.html':
                await this.loadTasks();
                await this.loadCategoriesForSelect();
                break;
            case 'categories.html':
                await this.loadCategories();
                break;
            case 'analytics.html':
                await this.loadAnalytics();
                break;
            case 'profile.html':
                await this.loadProfile();
                break;
        }
    }

    // Dashboard functions
    async loadDashboard() {
        try {
            const response = await fetch(`${this.apiBase}/dashboard/${this.currentUser.id}`);
            const data = await response.json();
            
            document.getElementById('totalTasks').textContent = data.totalTasks;
            document.getElementById('inProgressTasks').textContent = data.inProgressTasks;
            document.getElementById('completedTasks').textContent = data.completedTasks;
            document.getElementById('totalCategories').textContent = data.totalCategories;
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    }

    // Task management functions
    async loadTasks() {
        try {
            const response = await fetch(`${this.apiBase}/tasks/user/${this.currentUser.id}`);
            const tasks = await response.json();
            this.renderTasks(tasks);
            this.setupPagination(tasks);
        } catch (error) {
            console.error('Error loading tasks:', error);
        }
    }

    async loadCategoriesForSelect() {
        try {
            const response = await fetch(`${this.apiBase}/categories/user/${this.currentUser.id}`);
            const categories = await response.json();
            this.populateCategorySelect(categories);
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }

    renderTasks(tasks) {
        const tbody = document.getElementById('taskTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        tasks.forEach(task => {
            const row = document.createElement('tr');
            row.className = 'fade-in';
            
            const statusClass = `status-${task.status.toLowerCase().replace(' ', '-')}`;
            const priorityClass = `priority-${task.priority.toLowerCase()}`;
            
            row.innerHTML = `
                <td>${task.id}</td>
                <td>${this.escapeHtml(task.task_name)}</td>
                <td>
                    <span class="badge" style="background-color: ${task.category_color || '#6c757d'}">
                        ${task.category_name || 'Uncategorized'}
                    </span>
                </td>
                <td><span class="priority-badge ${priorityClass}">${task.priority}</span></td>
                <td>${task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}</td>
                <td><span class="status-badge ${statusClass}">${task.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="todoPro.editTask(${task.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="todoPro.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    populateCategorySelect(categories) {
        const select = document.getElementById('taskCategory');
        if (!select) return;

        select.innerHTML = '<option value="">Select Category</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
    }

    openTaskModal(taskId = null) {
        const modal = document.getElementById('taskModal');
        const title = document.getElementById('taskModalLabel');
        const saveBtn = document.getElementById('saveTaskBtn');
        
        if (taskId) {
            // Edit mode
            title.textContent = 'Edit Task';
            saveBtn.textContent = 'Update Task';
            saveBtn.setAttribute('data-task-id', taskId);
            this.loadTaskData(taskId);
        } else {
            // Add mode
            title.textContent = 'Add New Task';
            saveBtn.textContent = 'Save Task';
            saveBtn.removeAttribute('data-task-id');
            this.resetTaskForm();
        }
    }

    async loadTaskData(taskId) {
        try {
            const response = await fetch(`${this.apiBase}/tasks/${taskId}`);
            const task = await response.json();
            
            document.getElementById('taskName').value = task.task_name;
            document.getElementById('taskCategory').value = task.category_id || '';
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskDueDate').value = task.due_date || '';
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskStatus').value = task.status;
        } catch (error) {
            console.error('Error loading task data:', error);
            this.showAlert('Error loading task data', 'danger');
        }
    }

    resetTaskForm() {
        document.getElementById('taskForm').reset();
        document.getElementById('taskPriority').value = 'Medium';
        document.getElementById('taskStatus').value = 'Todo';
    }

    async saveTask() {
        const taskId = document.getElementById('saveTaskBtn').getAttribute('data-task-id');
        const formData = {
            task_name: document.getElementById('taskName').value,
            category_id: document.getElementById('taskCategory').value || null,
            priority: document.getElementById('taskPriority').value,
            due_date: document.getElementById('taskDueDate').value || null,
            description: document.getElementById('taskDescription').value,
            status: document.getElementById('taskStatus').value,
            user_id: this.currentUser.id
        };

        if (!formData.task_name.trim()) {
            this.showAlert('Task name is required', 'warning');
            return;
        }

        try {
            const url = taskId ? `${this.apiBase}/tasks/${taskId}` : `${this.apiBase}/tasks`;
            const method = taskId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.showAlert(`Task ${taskId ? 'updated' : 'created'} successfully`, 'success');
                await this.loadTasks();
                bootstrap.Modal.getInstance(document.getElementById('taskModal')).hide();
                
                // Update dashboard if on dashboard page
                if (window.location.pathname.includes('index.html')) {
                    await this.loadDashboard();
                }
            } else {
                throw new Error('Failed to save task');
            }
        } catch (error) {
            console.error('Error saving task:', error);
            this.showAlert('Error saving task', 'danger');
        }
    }

    async editTask(taskId) {
        await this.loadCategoriesForSelect();
        this.openTaskModal(taskId);
        const modal = new bootstrap.Modal(document.getElementById('taskModal'));
        modal.show();
    }

    async deleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/tasks/${taskId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showAlert('Task deleted successfully', 'success');
                await this.loadTasks();
                
                // Update dashboard if on dashboard page
                if (window.location.pathname.includes('index.html')) {
                    await this.loadDashboard();
                }
            } else {
                throw new Error('Failed to delete task');
            }
        } catch (error) {
            console.error('Error deleting task:', error);
            this.showAlert('Error deleting task', 'danger');
        }
    }

    filterTasks() {
        // This would be implemented with backend filtering in a real app
        // For now, we'll reload all tasks and let the backend handle filtering
        this.loadTasks();
    }

    clearFilters() {
        document.getElementById('search').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('priorityFilter').value = '';
        this.loadTasks();
    }

    setupPagination(tasks) {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        // Simple pagination implementation
        const itemsPerPage = 5;
        const totalPages = Math.ceil(tasks.length / itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `
                <li class="page-item ${i === 1 ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="todoPro.goToPage(${i})">${i}</a>
                </li>
            `;
        }
        
        pagination.innerHTML = paginationHTML;
    }

    goToPage(page) {
        // This would be implemented with backend pagination in a real app
        console.log('Navigate to page:', page);
    }

    // Category management functions
    async loadCategories() {
        try {
            const response = await fetch(`${this.apiBase}/categories/user/${this.currentUser.id}`);
            const categories = await response.json();
            this.renderCategories(categories);
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }

    renderCategories(categories) {
        const grid = document.getElementById('categoriesGrid');
        if (!grid) return;

        grid.innerHTML = '';

        categories.forEach(category => {
            const col = document.createElement('div');
            col.className = 'col-md-6 col-lg-4';
            
            col.innerHTML = `
                <div class="card category-card fade-in">
                    <div class="category-header" style="background-color: ${category.color}">
                        <h5 class="mb-0">${this.escapeHtml(category.name)}</h5>
                    </div>
                    <div class="card-body">
                        <p class="card-text">${this.escapeHtml(category.description || 'No description')}</p>
                        <div class="d-flex justify-content-between">
                            <button class="btn btn-outline-primary btn-sm" onclick="todoPro.editCategory(${category.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-outline-danger btn-sm" onclick="todoPro.deleteCategory(${category.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            grid.appendChild(col);
        });
    }

    openCategoryModal(categoryId = null) {
        const modal = document.getElementById('categoryModal');
        const title = document.getElementById('categoryModalLabel');
        const saveBtn = document.getElementById('saveCategoryBtn');
        
        if (categoryId) {
            title.textContent = 'Edit Category';
            saveBtn.textContent = 'Update Category';
            saveBtn.setAttribute('data-category-id', categoryId);
            this.loadCategoryData(categoryId);
        } else {
            title.textContent = 'Add New Category';
            saveBtn.textContent = 'Save Category';
            saveBtn.removeAttribute('data-category-id');
            this.resetCategoryForm();
        }
    }

    async loadCategoryData(categoryId) {
        try {
            const response = await fetch(`${this.apiBase}/categories/${categoryId}`);
            const category = await response.json();
            
            document.getElementById('categoryName').value = category.name;
            document.getElementById('categoryColor').value = category.color;
            document.getElementById('categoryDescription').value = category.description || '';
        } catch (error) {
            console.error('Error loading category data:', error);
            this.showAlert('Error loading category data', 'danger');
        }
    }

    resetCategoryForm() {
        document.getElementById('categoryForm').reset();
        document.getElementById('categoryColor').value = '#17a2b8';
    }

    async saveCategory() {
        const categoryId = document.getElementById('saveCategoryBtn').getAttribute('data-category-id');
        const formData = {
            name: document.getElementById('categoryName').value,
            color: document.getElementById('categoryColor').value,
            description: document.getElementById('categoryDescription').value,
            user_id: this.currentUser.id
        };

        if (!formData.name.trim()) {
            this.showAlert('Category name is required', 'warning');
            return;
        }

        try {
            const url = categoryId ? `${this.apiBase}/categories/${categoryId}` : `${this.apiBase}/categories`;
            const method = categoryId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.showAlert(`Category ${categoryId ? 'updated' : 'created'} successfully`, 'success');
                await this.loadCategories();
                bootstrap.Modal.getInstance(document.getElementById('categoryModal')).hide();
                
                // Reload categories for task form if on tasks page
                if (window.location.pathname.includes('tasks.html')) {
                    await this.loadCategoriesForSelect();
                }
            } else {
                throw new Error('Failed to save category');
            }
        } catch (error) {
            console.error('Error saving category:', error);
            this.showAlert('Error saving category', 'danger');
        }
    }

    async editCategory(categoryId) {
        this.openCategoryModal(categoryId);
        const modal = new bootstrap.Modal(document.getElementById('categoryModal'));
        modal.show();
    }

    async deleteCategory(categoryId) {
        if (!confirm('Are you sure you want to delete this category? Tasks in this category will become uncategorized.')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/categories/${categoryId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showAlert('Category deleted successfully', 'success');
                await this.loadCategories();
                
                // Reload categories for task form if on tasks page
                if (window.location.pathname.includes('tasks.html')) {
                    await this.loadCategoriesForSelect();
                }
            } else {
                throw new Error('Failed to delete category');
            }
        } catch (error) {
            console.error('Error deleting category:', error);
            this.showAlert('Error deleting category', 'danger');
        }
    }

    // Analytics functions
    async loadAnalytics() {
        try {
            const response = await fetch(`${this.apiBase}/analytics/user/${this.currentUser.id}`);
            const data = await response.json();
            this.renderCharts(data);
            this.updateCompletionRate(data.completionRate);
            this.renderUpcomingTasks(data.upcomingTasks);
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    }

    renderCharts(data) {
        // Status distribution chart
        const statusCtx = document.getElementById('statusChart')?.getContext('2d');
        if (statusCtx) {
            new Chart(statusCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Todo', 'In Progress', 'Complete'],
                    datasets: [{
                        data: [data.todoCount, data.inProgressCount, data.completedCount],
                        backgroundColor: ['#e74c3c', '#f39c12', '#27ae60']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }

        // Priority distribution chart
        const priorityCtx = document.getElementById('priorityChart')?.getContext('2d');
        if (priorityCtx) {
            new Chart(priorityCtx, {
                type: 'pie',
                data: {
                    labels: ['High', 'Medium', 'Low'],
                    datasets: [{
                        data: [data.highPriorityCount, data.mediumPriorityCount, data.lowPriorityCount],
                        backgroundColor: ['#e74c3c', '#f39c12', '#27ae60']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }
    }

    updateCompletionRate(rate) {
        const completionElement = document.getElementById('completionRate');
        const circle = document.querySelector('.completion-circle');
        
        if (completionElement) {
            completionElement.textContent = `${rate}%`;
        }
        
        if (circle) {
            circle.style.background = `conic-gradient(#27ae60 ${rate}%, #ecf0f1 ${rate}%)`;
        }
    }

    renderUpcomingTasks(tasks) {
        const container = document.getElementById('upcomingTasks');
        if (!container) return;

        container.innerHTML = '';

        if (tasks.length === 0) {
            container.innerHTML = '<p class="text-muted text-center">No upcoming deadlines</p>';
            return;
        }

        tasks.forEach(task => {
            const taskElement = document.createElement('div');
            taskElement.className = 'd-flex justify-content-between align-items-center mb-2 p-2 border rounded';
            
            taskElement.innerHTML = `
                <div>
                    <strong>${this.escapeHtml(task.task_name)}</strong>
                    <br>
                    <small class="text-muted">Due: ${new Date(task.due_date).toLocaleDateString()}</small>
                </div>
                <span class="badge bg-${task.priority === 'High' ? 'danger' : task.priority === 'Medium' ? 'warning' : 'success'}">
                    ${task.priority}
                </span>
            `;
            
            container.appendChild(taskElement);
        });
    }

    // Profile functions
    async loadProfile() {
        try {
            const response = await fetch(`${this.apiBase}/users/${this.currentUser.id}`);
            const user = await response.json();
            this.renderProfile(user);
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }

    renderProfile(user) {
        document.getElementById('userName').textContent = user.full_name;
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('editUserName').value = user.full_name;
        document.getElementById('editUserEmail').value = user.email;
        document.getElementById('editUserBio').value = user.bio || '';
        
        // Load stats
        this.loadProfileStats();
    }

    async loadProfileStats() {
        try {
            const response = await fetch(`${this.apiBase}/dashboard/${this.currentUser.id}`);
            const data = await response.json();
            
            document.getElementById('profileTotalTasks').textContent = data.totalTasks;
            document.getElementById('profileCompletedTasks').textContent = data.completedTasks;
            document.getElementById('profileInProgressTasks').textContent = data.inProgressTasks;
            document.getElementById('profileCategories').textContent = data.totalCategories;
        } catch (error) {
            console.error('Error loading profile stats:', error);
        }
    }

    async saveProfile() {
        const formData = {
            full_name: document.getElementById('editUserName').value,
            email: document.getElementById('editUserEmail').value,
            bio: document.getElementById('editUserBio').value
        };

        try {
            const response = await fetch(`${this.apiBase}/users/${this.currentUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.showAlert('Profile updated successfully', 'success');
                await this.loadProfile();
                bootstrap.Modal.getInstance(document.getElementById('editProfileModal')).hide();
            } else {
                throw new Error('Failed to update profile');
            }
        } catch (error) {
            console.error('Error updating profile:', error);
            this.showAlert('Error updating profile', 'danger');
        }
    }

    async saveSettings() {
        const formData = {
            notification_preferences: {
                email: document.getElementById('emailNotifications').checked,
                reminders: document.getElementById('taskReminders').checked,
                weekly_reports: document.getElementById('weeklyReports').checked
            },
            theme_preference: document.getElementById('themePreference').value,
            items_per_page: parseInt(document.getElementById('itemsPerPage').value)
        };

        try {
            const response = await fetch(`${this.apiBase}/users/${this.currentUser.id}/settings`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.showAlert('Settings saved successfully', 'success');
            } else {
                throw new Error('Failed to save settings');
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showAlert('Error saving settings', 'danger');
        }
    }

    // Utility functions
    showAlert(message, type) {
        // Create alert element
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        // Add to page
        const container = document.querySelector('.container') || document.body;
        container.insertBefore(alert, container.firstChild);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    logout() {
        // In a real app, this would clear authentication tokens
        localStorage.removeItem('authToken');
        window.location.href = 'index.html';
    }
}

// Initialize the application
const todoPro = new ToDoPro();
