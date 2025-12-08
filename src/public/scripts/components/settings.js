/**
 * SettingsModule - User settings and preferences
 * Manages the settings page and user preferences
 */
const SettingsModule = {
    // Selected profile color
    selectedProfileColor: 'hsl(280, 60%, 55%)',

    /**
     * Initialize settings module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Toggle switches
        $('.toggle-control').on('click', async function() {
            // Skip disabled toggles
            const $toggleSwitch = $(this).closest('.toggle-switch');
            if ($toggleSwitch.hasClass('disabled')) return;
            
            $(this).toggleClass('active');
            SoundManager.play('tick');
            
            const isActive = $(this).hasClass('active');
            
            // Get the preference key from the toggle's ID or parent's ID
            let prefKey = null;
            const toggleId = $(this).attr('id') || $toggleSwitch.attr('id');
            
            if (toggleId === 'darkModeToggle') {
                prefKey = 'darkMode';
            } else if (toggleId === 'soundEffectsToggle') {
                prefKey = 'soundEffects';
            }
            
            // Apply dark mode immediately for instant feedback
            if (prefKey === 'darkMode') {
                ThemeManager.applyTheme(isActive);
            }
            
            // Update volume control state when sound effects is toggled
            if (prefKey === 'soundEffects') {
                self.updateVolumeControlState(isActive);
            }
            
            if (prefKey && AppState.currentUser) {
                try {
                    await HamsterAPI.user.updatePreferences({ [prefKey]: isActive });
                    AppState.currentUser.preferences[prefKey] = isActive;
                } catch (error) {
                    console.error('Failed to update preference:', error);
                    $(this).toggleClass('active'); // Revert on error
                    // Revert theme if dark mode save failed
                    if (prefKey === 'darkMode') {
                        ThemeManager.applyTheme(!isActive);
                    }
                    // Revert volume control state if sound effects save failed
                    if (prefKey === 'soundEffects') {
                        self.updateVolumeControlState(!isActive);
                    }
                }
            }
        });

        // Volume slider - real-time adjustment while dragging
        $('#volumeSlider').on('input', function() {
            const value = parseInt($(this).val());
            
            // Update display immediately
            $('#volumeValue').text(value + '%').addClass('changing');
            setTimeout(() => $('#volumeValue').removeClass('changing'), 200);
            
            // Update slider track fill
            self.updateVolumeSliderTrack(value);
            
            // Apply volume to sound manager immediately
            SoundManager.setVolume(value);
        });

        // Volume slider - save on release
        $('#volumeSlider').on('change', async function() {
            const value = parseInt($(this).val());
            
            // Play preview sound so user can hear the volume level
            SoundManager.playPreview('lightPop');
            
            // Save to backend
            if (AppState.currentUser) {
                try {
                    await HamsterAPI.user.updatePreferences({ soundVolume: value });
                    AppState.currentUser.preferences.soundVolume = value;
                } catch (error) {
                    console.error('Failed to save volume preference:', error);
                }
            }
        });

        // Save Profile button
        $('#page-settings .btn-primary').on('click', async function() {
            await self.handleSaveProfile();
        });

        // Profile color swatches click handler
        $('#profileColorSwatches').on('click', '.color-swatch', function() {
            $('#profileColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedProfileColor = $(this).data('color');
            SoundManager.play('tick');
            
            // Update preview avatar with selected color and trigger pulse animation
            self.updatePreviewAvatar(self.selectedProfileColor);
            const $preview = $('#profileColorPreview');
            $preview.removeClass('pulse');
            void $preview[0].offsetWidth; // Trigger reflow to restart animation
            $preview.addClass('pulse');
        });

        // Profile Saved Modal close handlers
        $('#closeProfileSavedModal, #profileSavedDoneBtn').on('click', function() {
            self.closeProfileSavedModal();
        });

        $('#profileSavedModal').on('click', function(e) {
            if ($(e.target).is('#profileSavedModal')) {
                self.closeProfileSavedModal();
            }
        });

        // Settings navigation - smooth scroll
        $('.settings-nav-item').on('click', function() {
            const targetSection = $(this).data('settings');
            const $section = $(`#settings-section-${targetSection}`);
            
            if ($section.length) {
                SoundManager.play('tick');
                $section[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
        
        // Initialize scroll spy for settings navigation
        this.initScrollSpy();
    },

    /**
     * Initialize scroll spy for settings navigation
     * Auto-highlights nav items based on scroll position
     */
    initScrollSpy() {
        const sections = document.querySelectorAll('.settings-section[id]');
        const navItems = document.querySelectorAll('.settings-nav-item');
        
        if (sections.length === 0) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const sectionId = entry.target.id.replace('settings-section-', '');
                    navItems.forEach(item => {
                        const isActive = item.dataset.settings === sectionId;
                        item.classList.toggle('active', isActive);
                    });
                }
            });
        }, {
            rootMargin: '-20% 0px -70% 0px',
            threshold: 0
        });
        
        sections.forEach(section => observer.observe(section));
    },

    /**
     * Load user settings
     */
    async load() {
        try {
            AppState.currentUser = await HamsterAPI.user.get();
            this.render();
            this.updateUserUI();
        } catch (error) {
            console.error('Failed to load user:', error);
        }
    },

    /**
     * Render user settings form
     */
    render() {
        if (!AppState.currentUser) return;

        // Update profile header
        $('.profile-avatar').text(AppState.currentUser.avatar);
        $('.profile-info h2').text(`${AppState.currentUser.firstName} ${AppState.currentUser.lastName}`);
        $('.profile-info p').text(`${AppState.currentUser.role} @ HamsterHub`);

        // Update form fields
        $('input[value="Jamie"]').val(AppState.currentUser.firstName);
        $('input[value="Doe"]').val(AppState.currentUser.lastName);
        $('input[value="jamie.doe@hamsterhub.com"]').val(AppState.currentUser.email);

        // Update toggle switches (only active toggles, not disabled notification toggles)
        $('#darkModeToggle').toggleClass('active', AppState.currentUser.preferences.darkMode);
        $('#soundEffectsToggle').toggleClass('active', AppState.currentUser.preferences.soundEffects);
        
        // Update volume slider
        const soundVolume = AppState.currentUser.preferences.soundVolume ?? 50;
        $('#volumeSlider').val(soundVolume);
        $('#volumeValue').text(soundVolume + '%');
        this.updateVolumeSliderTrack(soundVolume);
        SoundManager.setVolume(soundVolume);
        
        // Update volume control disabled state based on sound effects
        this.updateVolumeControlState(AppState.currentUser.preferences.soundEffects);

        // Update profile color selection
        const profileColor = AppState.currentUser.profileColor || 'hsl(280, 60%, 55%)';
        this.selectedProfileColor = profileColor;
        $('#profileColorSwatches .color-swatch').removeClass('selected');
        $(`#profileColorSwatches .color-swatch[data-color="${profileColor}"]`).addClass('selected');
        
        // If no exact match found, select the first one
        if ($('#profileColorSwatches .color-swatch.selected').length === 0) {
            $('#profileColorSwatches .color-swatch').first().addClass('selected');
        }
        
        // Update preview avatar
        this.updatePreviewAvatar(profileColor);
    },

    /**
     * Update volume slider track fill
     * @param {number} value - Volume value 0-100
     */
    updateVolumeSliderTrack(value) {
        // Update CSS custom property for gradient track fill
        $('#volumeSlider').css('--volume-percent', value + '%');
    },

    /**
     * Update volume control enabled/disabled state
     * @param {boolean} soundEnabled - Whether sound effects are enabled
     */
    updateVolumeControlState(soundEnabled) {
        const $container = $('#volumeControlContainer');
        if (soundEnabled) {
            $container.removeClass('disabled');
            $('#volumeSlider').prop('disabled', false);
        } else {
            $container.addClass('disabled');
            $('#volumeSlider').prop('disabled', true);
        }
    },

    /**
     * Update preview avatar with color
     * @param {string} color - HSL color string
     */
    updatePreviewAvatar(color) {
        if (!AppState.currentUser) return;
        const gradientColor = AppState.adjustHsl(color, 15);
        $('#profileColorPreview')
            .text(AppState.currentUser.avatar)
            .css('background', `linear-gradient(135deg, ${color}, ${gradientColor})`);
    },

    /**
     * Apply profile color to all user avatars in the app
     * @param {string} color - HSL color string
     */
    applyProfileColor(color) {
        const gradientColor = AppState.adjustHsl(color, 15);
        const gradient = `linear-gradient(135deg, ${color}, ${gradientColor})`;
        
        // Update header avatar
        $('.user-avatar').css('background', gradient);
        
        // Update settings profile avatar
        $('.profile-avatar').css('background', gradient);
    },

    /**
     * Update user UI elements throughout the app
     */
    updateUserUI() {
        if (!AppState.currentUser) return;
        $('.user-avatar').text(AppState.currentUser.avatar);
        
        // Apply profile color
        const profileColor = AppState.currentUser.profileColor || 'hsl(280, 60%, 55%)';
        this.applyProfileColor(profileColor);
    },

    /**
     * Handle save profile button click
     */
    async handleSaveProfile() {
        SoundManager.play('button');
        const firstName = $('#page-settings input').eq(0).val();
        const lastName = $('#page-settings input').eq(1).val();
        const email = $('#page-settings input').eq(2).val();
        const profileColor = this.selectedProfileColor;
        
        try {
            const updated = await HamsterAPI.user.update({ firstName, lastName, email, profileColor });
            AppState.currentUser = updated;
            this.updateUserUI();
            this.render();
            SoundManager.play('heavyPop');
            this.showProfileSavedModal();
        } catch (error) {
            console.error('Failed to save profile:', error);
            ToastManager.error('Failed to save profile. Please try again.');
        }
    },

    /**
     * Show the Profile Saved success modal
     */
    showProfileSavedModal() {
        if (!AppState.currentUser) return;
        
        const user = AppState.currentUser;
        const profileColor = user.profileColor || 'hsl(280, 60%, 55%)';
        const gradientColor = AppState.adjustHsl(profileColor, 15);
        
        // Update modal avatar
        $('#profileSavedAvatar')
            .text(user.avatar)
            .css('background', `linear-gradient(135deg, ${profileColor}, ${gradientColor})`);
        
        // Update modal details
        $('#profileSavedName').text(`${user.firstName} ${user.lastName}`);
        $('#profileSavedEmail').text(user.email);
        
        // Show modal
        $('#profileSavedModal').addClass('active');
        $('body').css('overflow', 'hidden');
    },

    /**
     * Close the Profile Saved modal
     */
    closeProfileSavedModal() {
        $('#profileSavedModal').removeClass('active');
        $('body').css('overflow', '');
        SoundManager.play('lightPop');
    }
};

// Expose globally
window.SettingsModule = SettingsModule;
