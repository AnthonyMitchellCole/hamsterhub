/**
 * TeamModule - Team grid and member modal
 * Manages the team members page and related modals
 */
const TeamModule = {
    // Selected color for new member
    selectedMemberColor: 'hsl(280, 60%, 55%)',

    /**
     * Initialize team module
     */
    init() {
        this.attachEventHandlers();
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

        // Add Member button
        $('#addMemberBtn').on('click', function() {
            SoundManager.play('lightPop');
            $('#addMemberModal').addClass('active');
            $('#addMemberModal input').val(''); // Clear inputs
            
            // Reset color selection
            $('#memberColorSwatches .color-swatch').removeClass('selected');
            $('#memberColorSwatches .color-swatch').first().addClass('selected');
            self.selectedMemberColor = $('#memberColorSwatches .color-swatch').first().data('color');
        });

        // Member color swatches click handler
        $('#memberColorSwatches').on('click', '.color-swatch', function() {
            $('#memberColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedMemberColor = $(this).data('color');
            SoundManager.play('tick');
        });

        // Add Member Modal close handlers
        $('#closeModal, #cancelModal').on('click', function() {
            $('#addMemberModal').removeClass('active');
        });

        $('#addMemberModal').on('click', function(e) {
            if ($(e.target).is('#addMemberModal')) {
                $(this).removeClass('active');
            }
        });

        // Add Member Submit
        $('#addMemberModal .btn-primary').on('click', async function() {
            await self.handleAddMember();
        });
    },

    /**
     * Load team data
     */
    async load() {
        try {
            AppState.teamMembers = await HamsterAPI.team.getAll();
            this.render();
        } catch (error) {
            console.error('Failed to load team:', error);
        }
    },

    /**
     * Render team grid
     */
    render() {
        const $grid = $('.team-grid');
        $grid.empty();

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
     * Open member modal
     * @param {string|number} memberId - Member ID
     */
    openMemberModal(memberId) {
        const member = AppState.teamMembers.find(m => m.id === memberId || m.id === String(memberId));
        if (!member) return;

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

        // Show modal
        $('#viewMemberModal').addClass('active');
        $('body').css('overflow', 'hidden');
    },

    /**
     * Close member modal
     */
    closeMemberModal() {
        $('#viewMemberModal').removeClass('active');
        $('body').css('overflow', '');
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
     * Handle add member form submission
     */
    async handleAddMember() {
        const name = $('#addMemberModal input').eq(0).val().trim();
        const role = $('#addMemberModal input').eq(1).val().trim();
        const email = $('#addMemberModal input').eq(2).val().trim();
        
        if (!name || !role) {
            alert('Please enter name and role');
            return;
        }
        
        try {
            const newMember = await HamsterAPI.team.create({
                name,
                role,
                email,
                status: 'online',
                avatarColor: this.selectedMemberColor,
                skills: [
                    { name: 'Getting Started', level: 50 },
                    { name: 'Enthusiasm', level: 100 }
                ]
            });
            
            // Log activity
            await HamsterAPI.activities.log({
                type: 'member_joined',
                actor: newMember.id,
                actorName: name.split(' ')[0],
                description: 'joined the team'
            });
            
            AppState.teamMembers.push(newMember);
            this.render();
            
            SoundManager.play('heavyPop');
            $('#addMemberModal').removeClass('active');
            
            // Refresh dashboard
            Dashboard.load();
        } catch (error) {
            console.error('Failed to add member:', error);
            alert('Failed to add team member. Please try again.');
        }
    }
};

// Expose globally
window.TeamModule = TeamModule;
