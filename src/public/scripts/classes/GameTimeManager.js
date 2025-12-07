/**
 * GameTimeManager - Game time & Socket.IO management
 * Handles virtual time simulation and real-time updates
 */
const GameTimeManager = {
    socket: null,
    state: {
        virtualTime: new Date('2025-01-01T09:00:00'),
        isRunning: false,
        speedMultiplier: 1
    },

    /**
     * Initialize Socket.IO connection and event handlers
     */
    init() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('🔌 Connected to server');
        });
        
        this.socket.on('time-update', (data) => {
            this.state.virtualTime = new Date(data.virtualTime);
            this.state.isRunning = data.isRunning;
            this.state.speedMultiplier = data.speedMultiplier || 1;
            this.updateDisplay();
            this.updateToggle();
            this.updateSpeed();
        });
        
        this.socket.on('disconnect', () => {
            console.log('🔌 Disconnected from server');
        });

        // Attach click handlers
        this.attachEventHandlers();
    },

    /**
     * Attach DOM event handlers
     */
    attachEventHandlers() {
        const self = this;
        
        $('#gameTimeToggle').on('click', function() {
            SoundManager.play('tick');
            self.toggle();
        });

        $('#gameTimeSpeed').on('click', function() {
            SoundManager.play('tick');
            self.cycleSpeed();
        });
    },

    /**
     * Format game time for display
     * @param {Date} date - The date to format
     * @returns {Object} Formatted time parts
     */
    formatTime(date) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        const dayOfWeek = days[date.getDay()];
        const month = months[date.getMonth()];
        const dayOfMonth = date.getDate();
        const year = date.getFullYear();
        
        let hours = date.getHours();
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // 0 should be 12
        
        return {
            day: dayOfWeek,
            date: `${month} ${dayOfMonth}, ${year}`,
            time: `${hours}:${minutes} ${ampm}`
        };
    },

    /**
     * Update game time display elements
     */
    updateDisplay() {
        const formatted = this.formatTime(this.state.virtualTime);
        
        const $day = $('#gameTimeDay');
        const $date = $('#gameTimeDate');
        const $clock = $('#gameTimeClock');
        
        // Only update if values changed to avoid unnecessary DOM manipulation
        if ($day.text() !== formatted.day) {
            $day.text(formatted.day);
        }
        if ($date.text() !== formatted.date) {
            $date.text(formatted.date);
        }
        if ($clock.text() !== formatted.time) {
            $clock.text(formatted.time);
            // Add a subtle pulse animation on time change
            $clock.addClass('time-tick');
            setTimeout(() => $clock.removeClass('time-tick'), 200);
        }
    },

    /**
     * Update toggle button state
     */
    updateToggle() {
        const $toggle = $('#gameTimeToggle');
        if (this.state.isRunning) {
            $toggle.addClass('playing');
            $toggle.attr('title', 'Pause Time');
        } else {
            $toggle.removeClass('playing');
            $toggle.attr('title', 'Play Time');
        }
    },

    /**
     * Toggle game time play/pause
     */
    toggle() {
        if (this.state.isRunning) {
            this.socket.emit('pause');
        } else {
            this.socket.emit('play');
        }
    },

    /**
     * Update speed button state
     */
    updateSpeed() {
        const $speed = $('#gameTimeSpeed');
        const speed = this.state.speedMultiplier;
        
        // Update label text
        $speed.find('.speed-label').text(speed + 'x');
        
        // Update title
        $speed.attr('title', 'Speed: ' + speed + 'x');
        
        // Update classes for styling
        $speed.removeClass('speed-1x speed-2x speed-3x speed-10x');
        $speed.addClass('speed-' + speed + 'x');
        
        // Add animation class briefly
        $speed.addClass('speed-change');
        setTimeout(() => $speed.removeClass('speed-change'), 300);
    },

    /**
     * Cycle through speeds: 1 -> 2 -> 3 -> 10 -> 1
     */
    cycleSpeed() {
        const currentSpeed = this.state.speedMultiplier;
        const speedCycle = { 1: 2, 2: 3, 3: 10, 10: 1 };
        const newSpeed = speedCycle[currentSpeed] || 1;
        this.socket.emit('set-speed', newSpeed);
    }
};

// Expose globally
window.GameTimeManager = GameTimeManager;
