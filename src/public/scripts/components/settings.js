/**
 * SettingsModule - User settings and preferences
 * Manages the settings page and user preferences
 */
const SettingsModule = {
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
            $(this).toggleClass('active');
            SoundManager.play('tick');
            
            const index = $('.toggle-control').index(this);
            const isActive = $(this).hasClass('active');
            
            const prefMap = {
                0: 'darkMode',
                1: 'emailNotifications',
                2: 'desktopNotifications',
                3: 'soundEffects'
            };
            
            const prefKey = prefMap[index];
            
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

        // Settings navigation
        $('.settings-nav-item').on('click', function() {
            $('.settings-nav-item').removeClass('active');
            $(this).addClass('active');
        });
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

        // Update toggle switches
        $('#darkModeToggle').toggleClass('active', AppState.currentUser.preferences.darkMode);
        $('.toggle-control').eq(1).toggleClass('active', AppState.currentUser.preferences.emailNotifications);
        $('.toggle-control').eq(2).toggleClass('active', AppState.currentUser.preferences.desktopNotifications);
        $('#soundEffectsToggle').toggleClass('active', AppState.currentUser.preferences.soundEffects);
        
        // Update volume slider
        const soundVolume = AppState.currentUser.preferences.soundVolume ?? 50;
        $('#volumeSlider').val(soundVolume);
        $('#volumeValue').text(soundVolume + '%');
        this.updateVolumeSliderTrack(soundVolume);
        SoundManager.setVolume(soundVolume);
        
        // Update volume control disabled state based on sound effects
        this.updateVolumeControlState(AppState.currentUser.preferences.soundEffects);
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
     * Update user UI elements throughout the app
     */
    updateUserUI() {
        if (!AppState.currentUser) return;
        $('.user-avatar').text(AppState.currentUser.avatar);
    },

    /**
     * Handle save profile button click
     */
    async handleSaveProfile() {
        SoundManager.play('button');
        const firstName = $('#page-settings input').eq(0).val();
        const lastName = $('#page-settings input').eq(1).val();
        const email = $('#page-settings input').eq(2).val();
        
        try {
            const updated = await HamsterAPI.user.update({ firstName, lastName, email });
            AppState.currentUser = updated;
            this.updateUserUI();
            SoundManager.play('heavyPop');
            alert('Profile saved successfully!');
        } catch (error) {
            console.error('Failed to save profile:', error);
            alert('Failed to save profile. Please try again.');
        }
    }
};

// Expose globally
window.SettingsModule = SettingsModule;
