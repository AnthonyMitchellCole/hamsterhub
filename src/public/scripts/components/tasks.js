/**
 * TasksModule - Task list and add task modal
 * Manages the tasks page and task operations
 */
const TasksModule = {
    /**
     * Initialize tasks module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Filter tabs
        $('#page-tasks .filter-tab').on('click', function() {
            $('#page-tasks .filter-tab').removeClass('active');
            $(this).addClass('active');
            SoundManager.play('lightPop');
            
            const filter = $(this).data('filter');
            self.render(filter);
        });

        // Add Task buttons
        $('#addTaskBtn, #page-tasks .tasks-header .btn-primary, #tasksEmptyAddBtn').on('click', function() {
            self.openAddModal();
        });

        // Add Task Modal close handlers
        $('#closeTaskModal, #cancelTaskModal').on('click', function() {
            $('#addTaskModal').removeClass('active');
        });

        $('#addTaskModal').on('click', function(e) {
            if ($(e.target).is('#addTaskModal')) {
                $(this).removeClass('active');
            }
        });

        // Add Task Submit
        $('#addTaskModal .btn-primary').on('click', async function() {
            await self.handleAddTask();
        });
    },

    /**
     * Load tasks data
     */
    async load() {
        try {
            AppState.tasks = await HamsterAPI.tasks.getAll();
        } catch (error) {
            console.error('Failed to load tasks:', error);
            AppState.tasks = [];
        }
        this.render();
        await this.updateProgressBar();
    },

    /**
     * Render task list
     * @param {string} filter - Filter type ('all', 'done', 'todo', 'progress')
     */
    render(filter = 'all') {
        const $list = $('.task-list');
        const $empty = $('#tasksEmpty');
        $list.empty();

        let filteredTasks = [...AppState.tasks];

        // Apply filter
        if (filter === 'done') {
            filteredTasks = filteredTasks.filter(t => t.status === 'done');
        } else if (filter === 'todo') {
            filteredTasks = filteredTasks.filter(t => t.status === 'todo');
        } else if (filter === 'progress') {
            filteredTasks = filteredTasks.filter(t => t.status === 'in_progress');
        }

        // Sort: incomplete first, then by priority, then by due date
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        filteredTasks.sort((a, b) => {
            if (a.status === 'done' && b.status !== 'done') return 1;
            if (a.status !== 'done' && b.status === 'done') return -1;
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            }
            return new Date(a.dueDate) - new Date(b.dueDate);
        });

        // Show empty state if no tasks
        if (filteredTasks.length === 0) {
            $list.hide();
            $empty.addClass('visible');
            return;
        }

        $list.show();
        $empty.removeClass('visible');

        filteredTasks.forEach(task => {
            const isCompleted = task.status === 'done';
            const assignee = AppState.teamMembers.find(m => m.id === task.assignedTo);
            const assigneeName = assignee ? assignee.name.split(' ')[0] : 'Unassigned';
            
            const dueDateText = isCompleted && task.completedAt 
                ? `Completed ${AppState.formatDate(task.completedAt)}`
                : `Due ${AppState.formatDate(task.dueDate)}`;

            const priorityBadge = isCompleted ? 'Done' : task.priority.charAt(0).toUpperCase() + task.priority.slice(1);

            const html = `
                <div class="task-card ${isCompleted ? 'completed' : ''} priority-${task.priority}" data-id="${task.id}">
                    <div class="task-checkbox ${isCompleted ? 'checked' : ''}"></div>
                    <div class="task-info">
                        <div class="task-title">${task.title}</div>
                        <div class="task-meta">
                            <span class="task-due">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/></svg>
                                ${dueDateText}
                            </span>
                            <span>Assigned to: ${assigneeName}</span>
                        </div>
                    </div>
                    <span class="priority-badge ${isCompleted ? 'low' : task.priority}">${priorityBadge}</span>
                </div>
            `;
            $list.append(html);
        });

        // Re-attach click handlers
        this.attachTaskHandlers();
    },

    /**
     * Attach task checkbox handlers
     */
    attachTaskHandlers() {
        const self = this;

        $('.task-checkbox').off('click').on('click', async function() {
            const $card = $(this).closest('.task-card');
            const taskId = $card.data('id');
            const task = AppState.tasks.find(t => t.id === taskId || t.id === String(taskId));
            
            if (!task) return;
            SoundManager.play('tick');

            try {
                const updated = await HamsterAPI.tasks.toggleComplete(taskId, task.status);
                
                // Log activity
                const actorName = AppState.currentUser ? AppState.currentUser.firstName : 'Someone';
                if (updated.status === 'done') {
                    await HamsterAPI.activities.log({
                        type: 'task_completed',
                        actor: AppState.currentUser?.id,
                        actorName: actorName,
                        description: `completed "${task.title}"`
                    });
                }

                // Update local state and re-render
                task.status = updated.status;
                task.completedAt = updated.completedAt;
                
                $(this).toggleClass('checked');
                $card.toggleClass('completed');
                
                // Update progress bar
                await self.updateProgressBar();
                
                // Refresh dashboard stats
                Dashboard.load();
            } catch (error) {
                console.error('Failed to toggle task:', error);
            }
        });
    },

    /**
     * Update progress bar
     */
    async updateProgressBar() {
        try {
            const stats = await HamsterAPI.stats.getProgress();
            
            $('.progress-stat').eq(0).find('span').eq(0).text(stats.percentComplete + '%');
            $('.progress-stat').eq(1).find('span').eq(0).text(stats.done);
            $('.progress-stat').eq(1).find('span').eq(1).text(' of ' + stats.total + ' tasks done');
            $('.main-progress-fill').css('width', stats.percentComplete + '%');
        } catch (error) {
            console.error('Failed to update progress bar:', error);
        }
    },

    /**
     * Open add task modal
     */
    openAddModal() {
        SoundManager.play('lightPop');
        // Populate assignee dropdown
        const $assignee = $('#taskAssignee');
        $assignee.empty().append('<option value="">Select team member...</option>');
        AppState.teamMembers.forEach(member => {
            $assignee.append(`<option value="${member.id}">${member.name}</option>`);
        });
        
        $('#addTaskModal').addClass('active');
        $('#taskTitle').val('');
        $('#taskDueDate').val('');
        $('#taskPriority').val('medium');
    },

    /**
     * Handle add task form submission
     */
    async handleAddTask() {
        const title = $('#taskTitle').val().trim();
        const dueDate = $('#taskDueDate').val();
        const assignedTo = $('#taskAssignee').val();
        const priority = $('#taskPriority').val();
        
        if (!title) {
            ToastManager.warning('Please enter a task title');
            return;
        }
        
        try {
            const newTask = await HamsterAPI.tasks.create({
                title,
                dueDate: dueDate || null,
                assignedTo: assignedTo || null,
                priority,
                status: 'todo'
            });
            
            // Log activity
            const actorName = AppState.currentUser ? AppState.currentUser.firstName : 'Someone';
            await HamsterAPI.activities.log({
                type: 'task_added',
                actor: AppState.currentUser?.id,
                actorName: actorName,
                description: `added a new task "${title}"`
            });
            
            AppState.tasks.push(newTask);
            this.render($('.filter-tab.active').data('filter') || 'all');
            await this.updateProgressBar();
            
            SoundManager.play('heavyPop');
            ToastManager.success('Task created successfully!');
            $('#addTaskModal').removeClass('active');
            
            // Refresh dashboard
            Dashboard.load();
        } catch (error) {
            console.error('Failed to add task:', error);
            ToastManager.error('Failed to add task. Please try again.');
        }
    }
};

// Expose globally
window.TasksModule = TasksModule;
