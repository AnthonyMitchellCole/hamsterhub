/**
 * SoundManager - Audio playback manager
 * Handles all sound effects in the application
 */
const SoundManager = {
    sounds: {
        button: new Audio('sounds/button.mp3'),
        heavyPop: new Audio('sounds/heavy-pop.mp3'),
        lightPop: new Audio('sounds/light-pop.mp3'),
        tick: new Audio('sounds/tick.mp3')
    },
    
    currentVolume: 0.5,
    
    /**
     * Initialize sound manager - preload all sounds
     */
    init() {
        Object.values(this.sounds).forEach(audio => {
            audio.load();
            audio.volume = this.currentVolume;
        });
    },
    
    /**
     * Set volume for all sounds
     * @param {number} value - Volume level 0-100
     */
    setVolume(value) {
        // value is 0-100, convert to 0-1
        this.currentVolume = value / 100;
        Object.values(this.sounds).forEach(audio => {
            audio.volume = this.currentVolume;
        });
    },
    
    /**
     * Get current volume level
     * @returns {number} Volume level 0-100
     */
    getVolume() {
        return Math.round(this.currentVolume * 100);
    },
    
    /**
     * Play a sound effect (respects user preferences)
     * @param {string} soundName - Name of sound to play (button, heavyPop, lightPop, tick)
     */
    play(soundName) {
        if (!AppState.currentUser?.preferences?.soundEffects) return;
        const sound = this.sounds[soundName];
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(() => {});
        }
    },
    
    /**
     * Play a preview sound (bypasses soundEffects check for volume testing)
     * @param {string} soundName - Name of sound to play
     */
    playPreview(soundName) {
        const sound = this.sounds[soundName];
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(() => {});
        }
    }
};

// Expose globally
window.SoundManager = SoundManager;
