/**
 * TeamModule - Team grid and member modal
 * Manages the team members page and related modals
 */
const TeamModule = {
    // Selected color for new member
    selectedMemberColor: 'hsl(280, 60%, 55%)',
    
    // Edit mode tracking
    editingMemberId: null,  // null = add mode, string = edit mode
    currentViewingMemberId: null,  // Track which member is being viewed
    selectedMemberStatus: 'online',
    
    // AI Generation state
    isGenerating: false,
    
    // Skills management
    skills: [],
    maxSkills: 6,
    highlightedSuggestionIndex: -1,
    skillSuggestions: [
        'Leadership', 'Communication', 'Problem Solving', 'Coding', 'Design',
        'Marketing', 'Analytics', 'Customer Service', 'Creativity', 'Testing',
        'Project Management', 'Teamwork', 'Organization', 'Writing', 'Research',
        'Data Analysis', 'UX Design', 'Budgeting', 'Negotiation', 'Presentation'
    ],

    /**
     * Initialize team module
     */
    init() {
        this.attachEventHandlers();
        this.initSkillsInput();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Team card click - open member modal
        $(document).on('click', '.team-card', function() {
            const memberId = $(this).data('id');
            SoundManager.play('lightPop');
            self.openMemberModal(memberId);
        });

        // Close member modal handlers
        $('#closeViewMemberModal, #closeMemberModalBtn').on('click', function() {
            self.closeMemberModal();
        });

        $('#viewMemberModal').on('click', function(e) {
            if ($(e.target).is('#viewMemberModal')) {
                self.closeMemberModal();
            }
        });

        // Edit Member button (from view modal)
        $('#editMemberModalBtn').on('click', function() {
            SoundManager.play('lightPop');
            self.openEditMemberModal(self.currentViewingMemberId);
        });

        // Add Member button (opens in add mode)
        $('#addMemberBtn, #teamEmptyAddBtn').on('click', function() {
            SoundManager.play('lightPop');
            self.openMemberFormModal(null);
        });

        // AI Generate Member button
        $('#generateMemberBtn').on('click', function() {
            if (!self.isGenerating) {
                SoundManager.play('lightPop');
                self.generateRandomMember();
            }
        });

        // Member color swatches click handler
        $('#memberColorSwatches').on('click', '.color-swatch', function() {
            $('#memberColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedMemberColor = $(this).data('color');
            SoundManager.play('tick');
        });

        // Status selector change handler
        $('input[name="memberStatus"]').on('change', function() {
            self.selectedMemberStatus = $(this).val();
            SoundManager.play('tick');
        });

        // Add/Edit Member Modal close handlers
        $('#closeModal, #cancelModal').on('click', function() {
            $('#addMemberModal').removeClass('active');
            self.editingMemberId = null;
        });

        $('#addMemberModal').on('click', function(e) {
            if ($(e.target).is('#addMemberModal')) {
                $(this).removeClass('active');
                self.editingMemberId = null;
            }
        });

        // Member Submit (Add or Edit)
        $('#memberSubmitBtn').on('click', async function() {
            await self.handleSubmitMember();
        });

        // Member modal records tab switching
        $('.member-records-tab').on('click', function() {
            const tab = $(this).data('tab');
            
            // Update active tab
            $('.member-records-tab').removeClass('active');
            $(this).addClass('active');
            
            // Update active panel
            $('.member-records-panel').removeClass('active');
            $(`#member${tab.charAt(0).toUpperCase() + tab.slice(1)}Panel`).addClass('active');
            
            SoundManager.play('tick');
        });

        // Record item click handlers - navigate to relevant page
        $(document).on('click', '.member-record-item.task-record', function() {
            const taskId = $(this).data('id');
            self.closeMemberModal();
            $('[data-page="tasks"]').click();
            SoundManager.play('lightPop');
        });

        $(document).on('click', '.member-record-item.trans-record', function() {
            const transId = $(this).data('id');
            self.closeMemberModal();
            $('[data-page="transactions"]').click();
            setTimeout(() => {
                TransactionsModule.openTransactionModal(transId);
            }, 400);
            SoundManager.play('lightPop');
        });

        $(document).on('click', '.member-record-item.activity-record', function() {
            self.closeMemberModal();
            $('[data-page="activities"]').click();
            SoundManager.play('lightPop');
        });
    },

    /**
     * Load team data
     */
    async load() {
        try {
            AppState.teamMembers = await HamsterAPI.team.getAll();
        } catch (error) {
            console.error('Failed to load team:', error);
            AppState.teamMembers = [];
        }
        this.render();
    },

    /**
     * Render team grid
     */
    render() {
        const $grid = $('.team-grid');
        const $empty = $('#teamEmpty');
        $grid.empty();

        // Show empty state if no team members
        if (AppState.teamMembers.length === 0) {
            $grid.hide();
            $empty.addClass('visible');
            return;
        }

        $grid.show();
        $empty.removeClass('visible');

        AppState.teamMembers.forEach(member => {
            const initial = member.name.charAt(0).toUpperCase();
            const skillsHtml = member.skills.map((skill, index) => {
                const colors = ['var(--primary)', 'var(--accent)', 'hsl(150, 70%, 45%)', 'hsl(220, 70%, 55%)'];
                const color = colors[index % colors.length];
                return `
                    <div class="skill-bar">
                        <div class="skill-label"><span>${skill.name}</span><span>${skill.level}%</span></div>
                        <div class="skill-track"><div class="skill-progress" style="width: ${skill.level}%; background: ${color};"></div></div>
                    </div>
                `;
            }).join('');

            const statusClass = member.status;
            const statusText = member.status.charAt(0).toUpperCase() + member.status.slice(1);

            const html = `
                <div class="team-card" data-id="${member.id}">
                    <div class="team-avatar" style="background: linear-gradient(135deg, ${member.avatarColor}, ${AppState.adjustHsl(member.avatarColor, 15)});">${initial}</div>
                    <h4 class="team-name">${member.name}</h4>
                    <p class="team-role">${member.role}</p>
                    <span class="team-status ${statusClass}"><span class="status-dot"></span> ${statusText}</span>
                    <div class="team-skills">${skillsHtml}</div>
                </div>
            `;
            $grid.append(html);
        });

        // Animate skill bars
        setTimeout(() => this.animateSkillBars(), 100);
    },

    /**
     * Animate skill bars on team cards
     */
    animateSkillBars() {
        $('.skill-progress').each(function() {
            const width = $(this).css('width');
            $(this).css('width', '0').animate({ width: width }, 800);
        });
    },

    /**
     * Open member modal (view mode)
     * @param {string|number} memberId - Member ID
     */
    openMemberModal(memberId) {
        const member = AppState.teamMembers.find(m => m.id === memberId || m.id === String(memberId));
        if (!member) return;

        // Store current viewing member ID for edit button
        this.currentViewingMemberId = member.id;

        // Populate avatar
        const initial = member.name.charAt(0).toUpperCase();
        $('#memberModalAvatar')
            .text(initial)
            .css('background', `linear-gradient(135deg, ${member.avatarColor}, ${AppState.adjustHsl(member.avatarColor, 15)})`);

        // Populate status
        const statusText = member.status.charAt(0).toUpperCase() + member.status.slice(1);
        $('#memberModalStatus')
            .removeClass('online busy offline')
            .addClass(member.status)
            .find('.status-text').text(statusText);

        // Populate info
        $('#memberModalName').text(member.name);
        $('#memberModalRole').text(member.role);
        $('#memberModalEmail').text(member.email || 'No email provided');

        // Render skills
        this.renderMemberModalSkills(member.skills, member.avatarColor);

        // Reset tabs to default (Tasks)
        $('.member-records-tab').removeClass('active');
        $('.member-records-tab[data-tab="tasks"]').addClass('active');
        $('.member-records-panel').removeClass('active');
        $('#memberTasksPanel').addClass('active');

        // Show modal
        $('#viewMemberModal').addClass('active');
        $('body').css('overflow', 'hidden');

        // Render related records (tasks, transactions, activities)
        this.renderMemberRelatedRecords(member.id);
    },

    /**
     * Close member modal
     */
    closeMemberModal() {
        $('#viewMemberModal').removeClass('active');
        $('body').css('overflow', '');
    },

    /**
     * Render related records in member modal
     * @param {string} memberId - Member ID
     */
    async renderMemberRelatedRecords(memberId) {
        // Filter tasks assigned to this member
        const memberTasks = (AppState.tasks || []).filter(t => 
            t.assignedTo === memberId || t.assignedTo === String(memberId)
        );
        
        // Filter transactions assigned to this member
        const memberTrans = (AppState.transactions || []).filter(t => 
            t.assignedTo === memberId || t.assignedTo === String(memberId)
        );
        
        // Load activities if not already loaded
        if (!AppState.activities || AppState.activities.length === 0) {
            try {
                AppState.activities = await HamsterAPI.activities.getRecent(50);
            } catch (error) {
                console.error('Failed to load activities:', error);
                AppState.activities = [];
            }
        }
        
        // Filter activities by this member
        const memberActs = (AppState.activities || []).filter(a => 
            a.actor === memberId || a.actor === String(memberId)
        );

        // Update counts
        $('#memberTasksCount').text(memberTasks.length);
        $('#memberTransCount').text(memberTrans.length);
        $('#memberActCount').text(memberActs.length);

        // Render tasks
        this.renderMemberTaskRecords(memberTasks);
        
        // Render transactions
        this.renderMemberTransRecords(memberTrans);
        
        // Render activities
        this.renderMemberActivityRecords(memberActs);
    },

    /**
     * Render task records in member modal
     * @param {Array} tasks - Task items
     */
    renderMemberTaskRecords(tasks) {
        const $list = $('#memberTasksList');
        const $panel = $('#memberTasksPanel');
        $list.empty();

        if (tasks.length === 0) {
            $panel.addClass('empty');
            return;
        }

        $panel.removeClass('empty');

        // Sort: incomplete first, then by priority
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        const sorted = [...tasks].sort((a, b) => {
            if (a.status === 'done' && b.status !== 'done') return 1;
            if (a.status !== 'done' && b.status === 'done') return -1;
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        });

        sorted.forEach((task, index) => {
            const delay = index * 0.05;
            const isCompleted = task.status === 'done';
            const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
            const dueText = task.dueDate ? AppState.formatDate(task.dueDate) : 'No date';

            const html = `
                <div class="member-record-item task-record ${isCompleted ? 'completed' : ''}" 
                     data-id="${task.id}" style="animation-delay: ${delay}s">
                    <span class="record-status ${task.status}"></span>
                    <span class="record-title">${task.title}</span>
                    <span class="record-priority ${task.priority}">${priorityLabel}</span>
                    <span class="record-date">${dueText}</span>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Render transaction records in member modal
     * @param {Array} transactions - Transaction items
     */
    renderMemberTransRecords(transactions) {
        const $list = $('#memberTransList');
        const $panel = $('#memberTransPanel');
        $list.empty();

        if (transactions.length === 0) {
            $panel.addClass('empty');
            return;
        }

        $panel.removeClass('empty');

        // Sort by date (newest first)
        const sorted = [...transactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        sorted.forEach((trans, index) => {
            const delay = index * 0.05;
            const isIncome = trans.type === 'income';
            const amountPrefix = isIncome ? '+' : '-';
            const iconSvg = isIncome
                ? '<svg viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z" fill="currentColor"/></svg>'
                : '<svg viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z" fill="currentColor"/></svg>';

            const html = `
                <div class="member-record-item trans-record" data-id="${trans.id}" style="animation-delay: ${delay}s">
                    <span class="record-icon type-${trans.type}">${iconSvg}</span>
                    <span class="record-title">${trans.description}</span>
                    <span class="record-amount type-${trans.type}">${amountPrefix}$${trans.amount.toLocaleString()}</span>
                    <span class="record-badge ${trans.status}">${trans.status}</span>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Render activity records in member modal
     * @param {Array} activities - Activity items
     */
    renderMemberActivityRecords(activities) {
        const $list = $('#memberActList');
        const $panel = $('#memberActPanel');
        $list.empty();

        if (activities.length === 0) {
            $panel.addClass('empty');
            return;
        }

        $panel.removeClass('empty');

        // Sort by timestamp (newest first)
        const sorted = [...activities].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        // Activity type icons
        const typeIcons = {
            task_completed: '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/></svg>',
            task_added: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/></svg>',
            member_joined: '<svg viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/></svg>',
            member_updated: '<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor"/></svg>',
            report_generated: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" fill="currentColor"/></svg>',
            default: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/></svg>'
        };

        sorted.forEach((activity, index) => {
            const delay = index * 0.05;
            const iconSvg = typeIcons[activity.type] || typeIcons.default;
            const timeAgo = AppState.getTimeAgo(activity.timestamp);

            const html = `
                <div class="member-record-item activity-record" data-id="${activity.id}" style="animation-delay: ${delay}s">
                    <span class="record-icon">${iconSvg}</span>
                    <span class="record-desc">${activity.description}</span>
                    <span class="record-time">${timeAgo}</span>
                </div>
            `;
            $list.append(html);
        });
    },

    /**
     * Render skills in member modal
     * @param {Array} skills - Skill items
     * @param {string} avatarColor - Member's avatar color
     */
    renderMemberModalSkills(skills, avatarColor) {
        const $container = $('#memberModalSkills');
        $container.empty();

        if (!skills || skills.length === 0) {
            $container.html('<p class="no-skills">No skills listed yet</p>');
            return;
        }

        const colors = [avatarColor, 'var(--primary)', 'var(--accent)', 'hsl(150, 70%, 45%)', 'hsl(220, 70%, 55%)'];

        skills.forEach((skill, index) => {
            const color = colors[index % colors.length];
            const delay = index * 0.1;
            
            const html = `
                <div class="member-modal-skill" style="animation-delay: ${delay}s">
                    <div class="member-modal-skill-header">
                        <span class="member-modal-skill-name">${skill.name}</span>
                        <span class="member-modal-skill-level">${skill.level}%</span>
                    </div>
                    <div class="member-modal-skill-track">
                        <div class="member-modal-skill-progress" style="--skill-level: ${skill.level}%; --skill-color: ${color}; animation-delay: ${delay + 0.2}s"></div>
                    </div>
                </div>
            `;
            $container.append(html);
        });
    },

    /**
     * Open member form modal (add or edit mode)
     * @param {string|null} memberId - Member ID for edit mode, null for add mode
     */
    openMemberFormModal(memberId = null) {
        this.editingMemberId = memberId;
        
        if (memberId) {
            // Edit mode - populate form with member data
            const member = AppState.teamMembers.find(m => m.id === memberId || m.id === String(memberId));
            if (!member) return;

            // Set modal title and button text
            $('#memberFormTitle').text('Edit Team Member');
            $('#memberSubmitBtn').text('Save Changes');

            // Populate form fields
            $('#memberNameInput').val(member.name);
            $('#memberRoleInput').val(member.role);
            $('#memberEmailInput').val(member.email || '');

            // Set status
            this.selectedMemberStatus = member.status || 'online';
            $(`input[name="memberStatus"][value="${this.selectedMemberStatus}"]`).prop('checked', true);

            // Set color swatch
            this.selectedMemberColor = member.avatarColor || 'hsl(280, 60%, 55%)';
            $('#memberColorSwatches .color-swatch').removeClass('selected');
            const $matchingSwatch = $(`#memberColorSwatches .color-swatch[data-color="${this.selectedMemberColor}"]`);
            if ($matchingSwatch.length) {
                $matchingSwatch.addClass('selected');
            } else {
                // If no exact match, select first and update color
                $('#memberColorSwatches .color-swatch').first().addClass('selected');
            }

            // Load existing skills
            this.skills = member.skills ? [...member.skills] : [];
            this.renderSkillTags();
            this.updateAddButton();
        } else {
            // Add mode - clear form
            $('#memberFormTitle').text('Add New Team Member');
            $('#memberSubmitBtn').text('Add Member');

            // Clear form fields
            $('#memberNameInput').val('');
            $('#memberRoleInput').val('');
            $('#memberEmailInput').val('');

            // Reset status to online
            this.selectedMemberStatus = 'online';
            $('input[name="memberStatus"][value="online"]').prop('checked', true);

            // Reset color selection
            $('#memberColorSwatches .color-swatch').removeClass('selected');
            $('#memberColorSwatches .color-swatch').first().addClass('selected');
            this.selectedMemberColor = $('#memberColorSwatches .color-swatch').first().data('color');

            // Clear skills
            this.clearSkillsInput();
        }

        // Show modal
        $('#addMemberModal').addClass('active');
    },

    /**
     * Open edit member modal from view modal
     * @param {string} memberId - Member ID to edit
     */
    openEditMemberModal(memberId) {
        // Close view modal first with a slight delay for smooth transition
        $('#viewMemberModal').removeClass('active');
        $('body').css('overflow', '');
        
        // Open edit form modal after brief transition
        setTimeout(() => {
            this.openMemberFormModal(memberId);
        }, 150);
    },

    /**
     * Generate a random team member using AI
     */
    async generateRandomMember() {
        if (this.isGenerating) return;
        
        const $btn = $('#generateMemberBtn');
        const $btnText = $btn.find('.btn-generate-text');
        const originalText = $btnText.text();
        
        // Set loading state
        this.isGenerating = true;
        $btn.addClass('generating');
        $btnText.text('Generating...');
        
        // Show hamster spinner overlay
        $('#memberModalLoading').addClass('active');
        
        try {
            const result = await HamsterAPI.ai.generateMember();
            
            if (result.success && result.data) {
                const member = result.data;
                
                // Populate form fields with animation
                this.populateFormWithAIData(member);
                
                // Success feedback
                SoundManager.play('heavyPop');
                ToastManager.success(`AI generated a new hamster in ${result.attempts} attempt${result.attempts > 1 ? 's' : ''}!`);
                
                // Add success animation to button
                $btn.addClass('success');
                $btnText.text('Generated!');
                
                setTimeout(() => {
                    $btn.removeClass('success');
                    $btnText.text(originalText);
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to generate member');
            }
        } catch (error) {
            console.error('AI Generation failed:', error);
            SoundManager.play('tick');
            ToastManager.error(error.message || 'Failed to generate member. Please try again.');
            
            // Error animation
            $btn.addClass('error');
            $btnText.text('Failed');
            
            setTimeout(() => {
                $btn.removeClass('error');
                $btnText.text(originalText);
            }, 1500);
        } finally {
            this.isGenerating = false;
            $btn.removeClass('generating');
            
            // Hide hamster spinner overlay
            $('#memberModalLoading').removeClass('active');
        }
    },

    /**
     * Populate form fields with AI-generated data
     * @param {object} member - Generated member data
     */
    populateFormWithAIData(member) {
        // Animate each field population
        const fields = [
            { selector: '#memberNameInput', value: member.name, delay: 0 },
            { selector: '#memberRoleInput', value: member.role, delay: 100 },
            { selector: '#memberEmailInput', value: member.email, delay: 200 }
        ];
        
        fields.forEach(({ selector, value, delay }) => {
            setTimeout(() => {
                const $input = $(selector);
                $input.addClass('ai-populated');
                $input.val(value);
                setTimeout(() => $input.removeClass('ai-populated'), 500);
            }, delay);
        });
        
        // Set status with delay
        setTimeout(() => {
            this.selectedMemberStatus = member.status || 'online';
            $(`input[name="memberStatus"][value="${this.selectedMemberStatus}"]`).prop('checked', true);
            $(`.status-option-label.${this.selectedMemberStatus}`).addClass('ai-populated');
            setTimeout(() => $(`.status-option-label`).removeClass('ai-populated'), 500);
        }, 300);
        
        // Set color swatch with delay
        setTimeout(() => {
            if (member.avatarColor) {
                this.selectedMemberColor = member.avatarColor;
                $('#memberColorSwatches .color-swatch').removeClass('selected');
                const $matchingSwatch = $(`#memberColorSwatches .color-swatch[data-color="${member.avatarColor}"]`);
                if ($matchingSwatch.length) {
                    $matchingSwatch.addClass('selected ai-populated');
                    setTimeout(() => $matchingSwatch.removeClass('ai-populated'), 500);
                } else {
                    // Select first if no match
                    $('#memberColorSwatches .color-swatch').first().addClass('selected');
                }
            }
        }, 400);
        
        // Populate skills with delay
        setTimeout(() => {
            this.skills = [];
            this.renderSkillTags();
            
            if (member.skills && Array.isArray(member.skills)) {
                member.skills.forEach((skill, index) => {
                    setTimeout(() => {
                        this.addSkill(skill.name, skill.level);
                    }, index * 150);
                });
            }
            this.updateAddButton();
        }, 500);
    },

    /**
     * Handle member form submission (add or edit)
     */
    async handleSubmitMember() {
        const name = $('#memberNameInput').val().trim();
        const role = $('#memberRoleInput').val().trim();
        const email = $('#memberEmailInput').val().trim();
        
        if (!name || !role) {
            ToastManager.warning('Please enter name and role');
            return;
        }
        
        // Get selected status
        const status = this.selectedMemberStatus;
        
        // Use custom skills or defaults if none added (only for new members)
        const memberSkills = this.skills.length > 0 
            ? [...this.skills] 
            : (this.editingMemberId ? [] : [{ name: 'Getting Started', level: 50 }, { name: 'Enthusiasm', level: 100 }]);
        
        try {
            if (this.editingMemberId) {
                // Edit mode - update existing member
                const updatedMember = await HamsterAPI.team.update(this.editingMemberId, {
                    name,
                    role,
                    email,
                    status,
                    avatarColor: this.selectedMemberColor,
                    skills: memberSkills
                });
                
                // Log activity
                await HamsterAPI.activities.log({
                    type: 'member_updated',
                    actor: this.editingMemberId,
                    actorName: name.split(' ')[0],
                    description: 'updated their profile'
                });
                
                // Update in local state
                const index = AppState.teamMembers.findIndex(m => m.id === this.editingMemberId);
                if (index !== -1) {
                    AppState.teamMembers[index] = updatedMember;
                }
                
                SoundManager.play('heavyPop');
                ToastManager.success('Team member updated successfully!');
            } else {
                // Add mode - create new member
                const newMember = await HamsterAPI.team.create({
                    name,
                    role,
                    email,
                    status,
                    avatarColor: this.selectedMemberColor,
                    skills: memberSkills
                });
                
                // Log activity
                await HamsterAPI.activities.log({
                    type: 'member_joined',
                    actor: newMember.id,
                    actorName: name.split(' ')[0],
                    description: 'joined the team'
                });
                
                AppState.teamMembers.push(newMember);
                SoundManager.play('heavyPop');
                ToastManager.success('Team member added successfully!');
            }
            
            this.render();
            $('#addMemberModal').removeClass('active');
            this.editingMemberId = null;
            
            // Refresh dashboard
            Dashboard.load();
        } catch (error) {
            console.error('Failed to save member:', error);
            ToastManager.error('Failed to save team member. Please try again.');
        }
    },

    /**
     * Initialize skills input handlers
     */
    initSkillsInput() {
        const self = this;

        // Update slider value display and track fill
        $('#skillLevelSlider').on('input', function() {
            const value = $(this).val();
            $('#skillLevelValue').text(value + '%').addClass('pulse');
            $(this).css('--level-percent', value + '%');
            setTimeout(() => $('#skillLevelValue').removeClass('pulse'), 200);
        });

        // Initialize slider visual
        const initialValue = $('#skillLevelSlider').val();
        $('#skillLevelSlider').css('--level-percent', initialValue + '%');

        // Add skill button click
        $('#addSkillBtn').on('click', function() {
            self.addSkillFromInput();
        });

        // Enter key in skill name input
        $('#skillNameInput').on('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                self.addSkillFromInput();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                self.navigateSuggestions(1);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                self.navigateSuggestions(-1);
            } else if (e.key === 'Escape') {
                self.hideSuggestions();
            }
        });

        // Show suggestions on focus
        $('#skillNameInput').on('focus', function() {
            self.showSuggestions($(this).val());
        });

        // Filter suggestions on input
        $('#skillNameInput').on('input', function() {
            self.showSuggestions($(this).val());
        });

        // Hide suggestions on click outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.skill-input-wrapper').length) {
                self.hideSuggestions();
            }
        });

        // Click on suggestion item
        $(document).on('click', '.skill-suggestion-item:not(.disabled)', function() {
            const skillName = $(this).text();
            $('#skillNameInput').val(skillName);
            self.hideSuggestions();
            self.addSkillFromInput();
        });

        // Remove skill tag
        $(document).on('click', '.skill-tag-remove', function(e) {
            e.stopPropagation();
            const index = $(this).closest('.skill-tag').data('index');
            self.removeSkill(index);
        });
    },

    /**
     * Add skill from input fields
     */
    addSkillFromInput() {
        const name = $('#skillNameInput').val().trim();
        const level = parseInt($('#skillLevelSlider').val());

        if (this.addSkill(name, level)) {
            $('#skillNameInput').val('');
            $('#skillLevelSlider').val(75).css('--level-percent', '75%');
            $('#skillLevelValue').text('75%');
            this.hideSuggestions();
        }
    },

    /**
     * Add a skill with validation
     * @param {string} name - Skill name
     * @param {number} level - Skill level (0-100)
     * @returns {boolean} Success
     */
    addSkill(name, level) {
        // Validate
        if (!name) {
            this.shakeInput('#skillNameInput');
            return false;
        }

        if (this.skills.length >= this.maxSkills) {
            this.shakeInput('#memberSkillsContainer');
            SoundManager.play('tick');
            return false;
        }

        // Check for duplicates (case-insensitive)
        const duplicate = this.skills.find(s => s.name.toLowerCase() === name.toLowerCase());
        if (duplicate) {
            // Find and shake the duplicate tag
            const $tag = $(`.skill-tag[data-name="${duplicate.name}"]`);
            $tag.addClass('shake');
            setTimeout(() => $tag.removeClass('shake'), 400);
            SoundManager.play('tick');
            return false;
        }

        // Add skill
        this.skills.push({ name, level });
        this.renderSkillTags();
        SoundManager.play('lightPop');
        this.updateAddButton();
        
        return true;
    },

    /**
     * Remove a skill by index
     * @param {number} index - Index of skill to remove
     */
    removeSkill(index) {
        const $tag = $(`.skill-tag[data-index="${index}"]`);
        $tag.addClass('removing');
        
        SoundManager.play('tick');
        
        setTimeout(() => {
            this.skills.splice(index, 1);
            this.renderSkillTags();
            this.updateAddButton();
        }, 250);
    },

    /**
     * Render skill tags in the container
     */
    renderSkillTags() {
        const $container = $('#memberSkillsList');
        $container.empty();

        this.skills.forEach((skill, index) => {
            const html = `
                <div class="skill-tag" data-index="${index}" data-name="${skill.name}">
                    <div class="skill-tag-info">
                        <span class="skill-tag-name">${skill.name}</span>
                        <div class="skill-tag-bar">
                            <div class="skill-tag-progress" style="width: ${skill.level}%"></div>
                        </div>
                    </div>
                    <span class="skill-tag-level">${skill.level}%</span>
                    <button type="button" class="skill-tag-remove" title="Remove skill">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
            `;
            $container.append(html);
        });
    },

    /**
     * Show skill suggestions dropdown
     * @param {string} filter - Filter text
     */
    showSuggestions(filter) {
        const $dropdown = $('#skillSuggestions');
        $dropdown.empty();

        const filterLower = filter.toLowerCase();
        const existingSkills = this.skills.map(s => s.name.toLowerCase());
        
        // Filter suggestions
        let suggestions = this.skillSuggestions.filter(s => 
            s.toLowerCase().includes(filterLower)
        );

        // Limit to 6 suggestions
        suggestions = suggestions.slice(0, 6);

        if (suggestions.length === 0 && filter) {
            // Show "Add custom" option
            $dropdown.html(`
                <div class="skill-suggestion-item" data-custom="true">
                    Add "${filter}"
                </div>
            `);
        } else {
            suggestions.forEach(suggestion => {
                const isDisabled = existingSkills.includes(suggestion.toLowerCase());
                const disabledClass = isDisabled ? 'disabled' : '';
                const disabledTitle = isDisabled ? ' (already added)' : '';
                $dropdown.append(`
                    <div class="skill-suggestion-item ${disabledClass}" title="${suggestion}${disabledTitle}">
                        ${suggestion}
                    </div>
                `);
            });
        }

        this.highlightedSuggestionIndex = -1;
        $dropdown.addClass('active');
    },

    /**
     * Hide suggestions dropdown
     */
    hideSuggestions() {
        $('#skillSuggestions').removeClass('active');
        this.highlightedSuggestionIndex = -1;
    },

    /**
     * Navigate suggestions with arrow keys
     * @param {number} direction - 1 for down, -1 for up
     */
    navigateSuggestions(direction) {
        const $items = $('#skillSuggestions .skill-suggestion-item:not(.disabled)');
        if ($items.length === 0) return;

        $items.removeClass('highlighted');
        
        this.highlightedSuggestionIndex += direction;
        
        if (this.highlightedSuggestionIndex < 0) {
            this.highlightedSuggestionIndex = $items.length - 1;
        } else if (this.highlightedSuggestionIndex >= $items.length) {
            this.highlightedSuggestionIndex = 0;
        }

        const $highlighted = $items.eq(this.highlightedSuggestionIndex);
        $highlighted.addClass('highlighted');

        // If enter is pressed after navigation, select this item
        $('#skillNameInput').off('keydown.select').on('keydown.select', (e) => {
            if (e.key === 'Enter' && this.highlightedSuggestionIndex >= 0) {
                e.preventDefault();
                $highlighted.click();
            }
        });
    },

    /**
     * Clear skills input state
     */
    clearSkillsInput() {
        this.skills = [];
        this.renderSkillTags();
        $('#skillNameInput').val('');
        $('#skillLevelSlider').val(75).css('--level-percent', '75%');
        $('#skillLevelValue').text('75%');
        this.hideSuggestions();
        this.updateAddButton();
    },

    /**
     * Update add button state
     */
    updateAddButton() {
        const $btn = $('#addSkillBtn');
        if (this.skills.length >= this.maxSkills) {
            $btn.prop('disabled', true);
        } else {
            $btn.prop('disabled', false);
        }
    },

    /**
     * Shake an input to indicate error
     * @param {string} selector - Input selector
     */
    shakeInput(selector) {
        const $el = $(selector);
        $el.addClass('shake');
        setTimeout(() => $el.removeClass('shake'), 400);
    }
};

// Expose globally
window.TeamModule = TeamModule;
