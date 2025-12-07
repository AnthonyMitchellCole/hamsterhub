$(document).ready(function() {
    // ========================================
    // App State
    // ========================================
    let teamMembers = [];
    let tasks = [];
    let transactions = [];
    let notifications = [];
    let currentUser = null;
    
    // Chart instances
    let weeklyChart = null;
    let taskChart = null;
    let transactionLineChart = null;
    let transactionRadialChart = null;
    
    // Chart carousel state
    let currentChartPage = 0;
    const totalChartPages = 2;
    let chartDataCache = {
        tasks: null,
        transactions: null
    };

    // ========================================
    // Game Time State & Socket.IO
    // ========================================
    let socket = null;
    let gameTimeState = {
        virtualTime: new Date('2025-01-01T09:00:00'),
        isRunning: false,
        speedMultiplier: 1
    };

    // Initialize Socket.IO connection
    function initSocket() {
        socket = io();
        
        socket.on('connect', () => {
            console.log('🔌 Connected to server');
        });
        
        socket.on('time-update', (data) => {
            gameTimeState.virtualTime = new Date(data.virtualTime);
            gameTimeState.isRunning = data.isRunning;
            gameTimeState.speedMultiplier = data.speedMultiplier || 1;
            updateGameTimeDisplay();
            updateGameTimeToggle();
            updateGameTimeSpeed();
        });
        
        socket.on('disconnect', () => {
            console.log('🔌 Disconnected from server');
        });
    }

    // Format game time for display
    function formatGameTime(date) {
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
    }

    // Update game time display elements
    function updateGameTimeDisplay() {
        const formatted = formatGameTime(gameTimeState.virtualTime);
        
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
    }

    // Update toggle button state
    function updateGameTimeToggle() {
        const $toggle = $('#gameTimeToggle');
        if (gameTimeState.isRunning) {
            $toggle.addClass('playing');
            $toggle.attr('title', 'Pause Time');
        } else {
            $toggle.removeClass('playing');
            $toggle.attr('title', 'Play Time');
        }
    }

    // Toggle game time play/pause
    function toggleGameTime() {
        if (gameTimeState.isRunning) {
            socket.emit('pause');
        } else {
            socket.emit('play');
        }
    }

    // Game time toggle button click handler
    $('#gameTimeToggle').on('click', function() {
        SoundManager.play('tick');
        toggleGameTime();
    });

    // Update speed button state
    function updateGameTimeSpeed() {
        const $speed = $('#gameTimeSpeed');
        const speed = gameTimeState.speedMultiplier;
        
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
    }

    // Cycle through speeds: 1 -> 2 -> 3 -> 10 -> 1
    function cycleGameTimeSpeed() {
        const currentSpeed = gameTimeState.speedMultiplier;
        const speedCycle = { 1: 2, 2: 3, 3: 10, 10: 1 };
        const newSpeed = speedCycle[currentSpeed] || 1;
        socket.emit('set-speed', newSpeed);
    }

    // Game time speed button click handler
    $('#gameTimeSpeed').on('click', function() {
        SoundManager.play('tick');
        cycleGameTimeSpeed();
    });

    // Initialize socket connection
    initSocket();

    // ========================================
    // Sound Manager
    // ========================================
    const SoundManager = {
        sounds: {
            button: new Audio('sounds/button.mp3'),
            heavyPop: new Audio('sounds/heavy-pop.mp3'),
            lightPop: new Audio('sounds/light-pop.mp3'),
            tick: new Audio('sounds/tick.mp3')
        },
        
        currentVolume: 0.5,
        
        init() {
            // Preload all sounds
            Object.values(this.sounds).forEach(audio => {
                audio.load();
                audio.volume = this.currentVolume;
            });
        },
        
        setVolume(value) {
            // value is 0-100, convert to 0-1
            this.currentVolume = value / 100;
            Object.values(this.sounds).forEach(audio => {
                audio.volume = this.currentVolume;
            });
        },
        
        getVolume() {
            return Math.round(this.currentVolume * 100);
        },
        
        play(soundName) {
            if (!currentUser?.preferences?.soundEffects) return;
            const sound = this.sounds[soundName];
            if (sound) {
                sound.currentTime = 0;
                sound.play().catch(() => {});
            }
        },
        
        // Play a preview sound (bypasses soundEffects check for volume testing)
        playPreview(soundName) {
            const sound = this.sounds[soundName];
            if (sound) {
                sound.currentTime = 0;
                sound.play().catch(() => {});
            }
        }
    };

    // Initialize sounds
    SoundManager.init();

    // ========================================
    // Theme Management (Dark Mode)
    // ========================================
    function applyTheme(isDark) {
        if (isDark) {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
        // Sync to localStorage for early theme detection on next load
        localStorage.setItem('hamsterhub-darkMode', isDark ? 'true' : 'false');
        // Update Chart.js colors if charts exist
        updateChartTheme(isDark);
    }

    function updateChartTheme(isDark) {
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';
        
        // Update line charts (weekly and transaction)
        [weeklyChart, transactionLineChart].forEach(chart => {
            if (chart) {
                chart.options.scales.y.grid.color = gridColor;
                chart.options.scales.y.ticks.color = textColor;
                chart.options.scales.x.ticks.color = textColor;
                chart.options.plugins.legend.labels.color = textColor;
                chart.update('none');
            }
        });
        
        // Update radial/doughnut charts
        [taskChart, transactionRadialChart].forEach(chart => {
            if (chart) {
                chart.options.plugins.legend.labels.color = textColor;
                chart.update('none');
            }
        });
    }

    // ========================================
    // Loading Screen
    // ========================================
    async function initializeApp() {
        try {
            // Load all initial data
            await Promise.all([
                loadDashboard(),
                loadTeam(),
                loadTasks(),
                loadTransactions(),
                loadUser(),
                updateNotificationBadge()
            ]);
            
            // Apply user's dark mode preference after user data is loaded
            if (currentUser && currentUser.preferences) {
                applyTheme(currentUser.preferences.darkMode);
            }
            
            // Hide loading after data is loaded
            setTimeout(function() {
                $('#loadingOverlay').addClass('hidden');
            }, 800);
        } catch (error) {
            console.error('Failed to initialize app:', error);
            $('#loadingOverlay').addClass('hidden');
        }
    }

    // Start initialization
    initializeApp();

    // ========================================
    // Dashboard Functions
    // ========================================
    async function loadDashboard() {
        try {
            const [stats, taskChartData, transactionChartData, activities] = await Promise.all([
                HamsterAPI.stats.getDashboard(),
                HamsterAPI.stats.getCharts(),
                HamsterAPI.stats.getTransactionCharts(),
                HamsterAPI.activities.getRecent(4)
            ]);
            
            // Cache chart data
            chartDataCache.tasks = taskChartData;
            chartDataCache.transactions = transactionChartData;
            
            renderStats(stats);
            renderAllCharts();
            renderActivities(activities);
            initChartNavigation();
        } catch (error) {
            console.error('Failed to load dashboard:', error);
        }
    }

    function renderStats(stats) {
        // Update stat cards
        const $statCards = $('.stat-card');
        
        // Total Revenue
        $statCards.eq(0).find('.stat-value').text('$' + stats.totalRevenue.toLocaleString());
        $statCards.eq(0).find('.stat-change')
            .removeClass('positive negative')
            .addClass(stats.revenueChange >= 0 ? 'positive' : 'negative')
            .text((stats.revenueChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(stats.revenueChange) + '% from last month');
        
        // Active Tasks
        $statCards.eq(1).find('.stat-value').text(stats.activeTasks);
        $statCards.eq(1).find('.stat-change')
            .removeClass('positive negative')
            .addClass(stats.taskChange >= 0 ? 'negative' : 'positive')
            .text((stats.taskChange >= 0 ? '↓' : '↑') + ' ' + Math.abs(stats.taskChange) + ' from yesterday');
        
        // Team Members
        $statCards.eq(2).find('.stat-value').text(stats.teamMembers);
        $statCards.eq(2).find('.stat-change')
            .addClass('positive')
            .text('↑ ' + stats.newMembersThisWeek + ' new this week');
        
        // Active Projects
        $statCards.eq(3).find('.stat-value').text(stats.activeProjects);
        $statCards.eq(3).find('.stat-change')
            .addClass('positive')
            .text('↑ ' + stats.projectsCompleted + ' completed');
    }

    // Render all charts (both pages)
    function renderAllCharts() {
        renderTransactionCharts(chartDataCache.transactions);
        renderTaskCharts(chartDataCache.tasks);
    }

    // Render Transaction Charts (Page 0)
    function renderTransactionCharts(chartData) {
        if (!chartData) return;
        
        // Destroy existing charts if they exist
        if (transactionLineChart) transactionLineChart.destroy();
        if (transactionRadialChart) transactionRadialChart.destroy();

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';

        // Revenue Trend Line Chart
        const lineCtx = document.getElementById('transactionLineChart');
        if (lineCtx) {
            transactionLineChart = new Chart(lineCtx, {
                type: 'line',
                data: {
                    labels: chartData.weekly.labels,
                    datasets: [{
                        label: 'Income',
                        data: chartData.weekly.income,
                        borderColor: 'hsl(150, 70%, 45%)',
                        backgroundColor: 'hsla(150, 70%, 45%, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: 'hsl(150, 70%, 45%)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }, {
                        label: 'Expenses',
                        data: chartData.weekly.expenses,
                        borderColor: 'hsl(0, 70%, 60%)',
                        backgroundColor: 'hsla(0, 70%, 60%, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: 'hsl(0, 70%, 60%)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    animation: {
                        duration: 800,
                        easing: 'easeOutQuart'
                    },
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                usePointStyle: true,
                                padding: 20,
                                font: { family: 'Nunito', size: 12 },
                                color: textColor
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return context.dataset.label + ': $' + context.raw.toLocaleString();
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            ticks: { 
                                font: { family: 'Nunito' },
                                color: textColor,
                                callback: function(value) {
                                    return '$' + value.toLocaleString();
                                }
                            }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { font: { family: 'Nunito' }, color: textColor }
                        }
                    },
                    interaction: { intersect: false, mode: 'index' }
                }
            });
        }

        // Income by Category Radial Chart
        const radialCtx = document.getElementById('transactionRadialChart');
        if (radialCtx) {
            // If no data, show placeholder
            const hasData = chartData.categoryBreakdown.data.some(v => v > 0);
            
            transactionRadialChart = new Chart(radialCtx, {
                type: 'doughnut',
                data: {
                    labels: hasData ? chartData.categoryBreakdown.labels : ['No Data'],
                    datasets: [{
                        data: hasData ? chartData.categoryBreakdown.data : [1],
                        backgroundColor: hasData ? chartData.categoryBreakdown.colors : ['hsl(0, 0%, 85%)'],
                        borderColor: isDark ? 'hsl(220, 15%, 25%)' : '#fff',
                        borderWidth: 3,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    cutout: '65%',
                    animation: {
                        duration: 800,
                        easing: 'easeOutQuart'
                    },
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                usePointStyle: true,
                                padding: 15,
                                font: { family: 'Nunito', size: 11 },
                                color: textColor
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    if (!hasData) return 'No transactions yet';
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = Math.round((context.raw / total) * 100);
                                    return context.label + ': $' + context.raw.toLocaleString() + ' (' + percentage + '%)';
                                }
                            }
                        }
                    }
                }
            });
        }
    }

    // Render Task Charts (Page 1)
    function renderTaskCharts(chartData) {
        if (!chartData) return;
        
        // Destroy existing charts if they exist
        if (weeklyChart) weeklyChart.destroy();
        if (taskChart) taskChart.destroy();

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';

        // Weekly Progress Chart
        const weeklyCtx = document.getElementById('weeklyChart');
        if (weeklyCtx) {
            weeklyChart = new Chart(weeklyCtx, {
                type: 'line',
                data: {
                    labels: chartData.weekly.labels,
                    datasets: [{
                        label: 'Tasks Completed',
                        data: chartData.weekly.tasksCompleted,
                        borderColor: 'hsl(30, 90%, 55%)',
                        backgroundColor: 'hsla(30, 90%, 55%, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: 'hsl(30, 90%, 55%)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }, {
                        label: 'Tasks Added',
                        data: chartData.weekly.tasksAdded,
                        borderColor: 'hsl(220, 70%, 55%)',
                        backgroundColor: 'hsla(220, 70%, 55%, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: 'hsl(220, 70%, 55%)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    animation: {
                        duration: 800,
                        easing: 'easeOutQuart'
                    },
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                usePointStyle: true,
                                padding: 20,
                                font: { family: 'Nunito', size: 12 },
                                color: textColor
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            ticks: { font: { family: 'Nunito' }, color: textColor }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { font: { family: 'Nunito' }, color: textColor }
                        }
                    },
                    interaction: { intersect: false, mode: 'index' }
                }
            });
        }

        // Task Distribution Doughnut
        const taskCtx = document.getElementById('taskChart');
        if (taskCtx) {
            taskChart = new Chart(taskCtx, {
                type: 'doughnut',
                data: {
                    labels: chartData.taskDistribution.labels,
                    datasets: [{
                        data: chartData.taskDistribution.data,
                        backgroundColor: chartData.taskDistribution.colors,
                        borderColor: isDark ? 'hsl(220, 15%, 25%)' : '#fff',
                        borderWidth: 3,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    cutout: '65%',
                    animation: {
                        duration: 800,
                        easing: 'easeOutQuart'
                    },
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                usePointStyle: true,
                                padding: 15,
                                font: { family: 'Nunito', size: 11 },
                                color: textColor
                            }
                        }
                    }
                }
            });
        }
    }

    // ========================================
    // Chart Navigation
    // ========================================
    const chartPageLabels = ['Revenue', 'Tasks'];
    
    function initChartNavigation() {
        // Set initial state
        updateChartNavState();
    }

    function switchChartPage(newPage, direction = 'auto') {
        if (newPage === currentChartPage) return;
        if (newPage < 0 || newPage >= totalChartPages) return;
        
        SoundManager.play('lightPop');
        
        const $pages = $('.charts-page');
        const $currentPage = $pages.filter('.active');
        const $newPage = $pages.filter(`[data-page="${newPage}"]`);
        
        // Determine direction if auto
        if (direction === 'auto') {
            direction = newPage > currentChartPage ? 'right' : 'left';
        }
        
        // Animate out current page
        $currentPage.removeClass('active slide-in-left slide-in-right');
        $currentPage.addClass(direction === 'right' ? 'slide-out-left' : 'slide-out-right');
        
        // Animate label text change
        animateLabelChange(chartPageLabels[newPage]);
        
        // After animation, hide current and show new
        setTimeout(() => {
            $currentPage.removeClass('slide-out-left slide-out-right').css('display', 'none');
            
            // Show and animate in new page
            $newPage.css('display', 'block');
            $newPage.addClass('active ' + (direction === 'right' ? 'slide-in-right' : 'slide-in-left'));
            
            // Clean up animation classes after animation completes
            setTimeout(() => {
                $newPage.removeClass('slide-in-left slide-in-right');
            }, 400);
        }, 200);
        
        currentChartPage = newPage;
        updateChartNavState();
    }

    function animateLabelChange(newText) {
        const $labelText = $('#chartLabelText');
        const $label = $('#chartLabel');
        
        // Add transition class
        $labelText.addClass('transitioning');
        $label.addClass('pulse');
        
        // Update text at the midpoint of animation
        setTimeout(() => {
            $labelText.text(newText);
        }, 150);
        
        // Remove animation classes
        setTimeout(() => {
            $labelText.removeClass('transitioning');
            $label.removeClass('pulse');
        }, 300);
    }

    function updateChartNavState() {
        // Update label text (without animation on init)
        $('#chartLabelText').text(chartPageLabels[currentChartPage]);
        
        // Update arrow buttons disabled state
        $('#chartPrevBtn').toggleClass('disabled', currentChartPage === 0);
        $('#chartNextBtn').toggleClass('disabled', currentChartPage === totalChartPages - 1);
    }

    // Chart navigation event handlers - Arrow buttons
    $(document).on('click', '#chartPrevBtn', function() {
        if (!$(this).hasClass('disabled') && currentChartPage > 0) {
            switchChartPage(currentChartPage - 1, 'left');
        }
    });

    $(document).on('click', '#chartNextBtn', function() {
        if (!$(this).hasClass('disabled') && currentChartPage < totalChartPages - 1) {
            switchChartPage(currentChartPage + 1, 'right');
        }
    });

    // Label click cycles through pages
    $(document).on('click', '#chartLabel', function() {
        const nextPage = (currentChartPage + 1) % totalChartPages;
        switchChartPage(nextPage, 'right');
    });

    function renderActivities(activities) {
        const $list = $('.activity-list');
        $list.empty();

        const iconMap = {
            task_completed: { icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>', bg: 'var(--cream)', color: 'var(--primary)' },
            task_added: { icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: var(--accent);"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>', bg: 'var(--accent-light)', color: 'var(--accent)' },
            member_joined: { icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: hsl(220, 70%, 45%);"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>', bg: 'hsl(220, 70%, 92%)', color: 'hsl(220, 70%, 45%)' },
            report_generated: { icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="fill: hsl(150, 70%, 35%);"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>', bg: 'hsl(150, 70%, 90%)', color: 'hsl(150, 70%, 35%)' }
        };

        activities.forEach(activity => {
            const config = iconMap[activity.type] || iconMap.task_completed;
            const timeAgo = getTimeAgo(activity.timestamp);
            const actorText = activity.actorName ? `<strong>${activity.actorName}</strong> ` : '';
            
            const html = `
                <li class="activity-item">
                    <div class="activity-icon" style="background: ${config.bg};">
                        ${config.icon}
                    </div>
                    <div class="activity-content">
                        <div class="activity-text">${actorText}${activity.description}</div>
                        <div class="activity-time">${timeAgo}</div>
                    </div>
                </li>
            `;
            $list.append(html);
        });
    }

    function getTimeAgo(timestamp) {
        const now = new Date();
        const then = new Date(timestamp);
        const diffMs = now - then;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }

    // ========================================
    // Team Functions
    // ========================================
    async function loadTeam() {
        try {
            teamMembers = await HamsterAPI.team.getAll();
            renderTeam();
        } catch (error) {
            console.error('Failed to load team:', error);
        }
    }

    function renderTeam() {
        const $grid = $('.team-grid');
        $grid.empty();

        teamMembers.forEach(member => {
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
                    <div class="team-avatar" style="background: linear-gradient(135deg, ${member.avatarColor}, ${adjustHsl(member.avatarColor, 15)});">${initial}</div>
                    <h4 class="team-name">${member.name}</h4>
                    <p class="team-role">${member.role}</p>
                    <span class="team-status ${statusClass}"><span class="status-dot"></span> ${statusText}</span>
                    <div class="team-skills">${skillsHtml}</div>
                </div>
            `;
            $grid.append(html);
        });

        // Animate skill bars
        setTimeout(animateSkillBars, 100);
    }

    function adjustHsl(hsl, amount) {
        // Simple HSL lightness adjustment
        const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
        if (match) {
            const h = parseInt(match[1]);
            const s = parseInt(match[2]);
            const l = Math.min(100, parseInt(match[3]) + amount);
            return `hsl(${h}, ${s}%, ${l}%)`;
        }
        return hsl;
    }

    function animateSkillBars() {
        $('.skill-progress').each(function() {
            const width = $(this).css('width');
            $(this).css('width', '0').animate({ width: width }, 800);
        });
    }

    // ========================================
    // View Member Modal Functions
    // ========================================
    function openMemberModal(memberId) {
        const member = teamMembers.find(m => m.id === memberId || m.id === String(memberId));
        if (!member) return;

        // Populate avatar
        const initial = member.name.charAt(0).toUpperCase();
        $('#memberModalAvatar')
            .text(initial)
            .css('background', `linear-gradient(135deg, ${member.avatarColor}, ${adjustHsl(member.avatarColor, 15)})`);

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
        renderMemberModalSkills(member.skills, member.avatarColor);

        // Show modal
        $('#viewMemberModal').addClass('active');
        $('body').css('overflow', 'hidden');
    }

    function closeMemberModal() {
        $('#viewMemberModal').removeClass('active');
        $('body').css('overflow', '');
    }

    function renderMemberModalSkills(skills, avatarColor) {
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
    }

    // Team card click - open member modal
    $(document).on('click', '.team-card', function() {
        const memberId = $(this).data('id');
        SoundManager.play('lightPop');
        openMemberModal(memberId);
    });

    // Close member modal handlers
    $('#closeViewMemberModal, #closeMemberModalBtn').on('click', function() {
        closeMemberModal();
    });

    $('#viewMemberModal').on('click', function(e) {
        if ($(e.target).is('#viewMemberModal')) {
            closeMemberModal();
        }
    });

    // ========================================
    // View Transaction Modal Functions
    // ========================================
    function openTransactionModal(transactionId) {
        const transaction = transactions.find(t => t.id === transactionId || t.id === String(transactionId));
        if (!transaction) return;

        const isIncome = transaction.type === 'income';
        const typeClass = isIncome ? 'type-income' : 'type-expense';

        // Update header styling based on type
        $('#transactionModalHeader').removeClass('type-income type-expense').addClass(typeClass);
        
        // Update icon
        const iconSvg = isIncome
            ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>'
            : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>';
        $('#transactionModalIcon')
            .html(iconSvg)
            .removeClass('type-income type-expense')
            .addClass(typeClass);

        // Update amount
        const amountPrefix = isIncome ? '+' : '-';
        $('#transactionModalAmount')
            .text(amountPrefix + '$' + transaction.amount.toLocaleString())
            .removeClass('type-income type-expense')
            .addClass(typeClass);

        // Update status
        $('#transactionModalStatus')
            .text(transaction.status)
            .removeClass('completed pending cancelled')
            .addClass(transaction.status);

        // Update info
        $('#transactionModalDescription').text(transaction.description);
        $('#transactionModalCategory').text(transaction.category);

        // Update date
        $('#transactionDateValue').text(formatFullDate(transaction.date));

        // Update reference
        if (transaction.reference) {
            $('#transactionReferenceValue').text(transaction.reference);
            $('#transactionModalReference').removeClass('hidden');
        } else {
            $('#transactionModalReference').addClass('hidden');
        }

        // Update created/updated times
        $('#transactionCreatedValue').text(formatDateTime(transaction.createdAt));
        $('#transactionUpdatedValue').text(formatDateTime(transaction.updatedAt));

        // Update client section
        if (transaction.client && transaction.client.name) {
            const clientInitial = transaction.client.name.charAt(0).toUpperCase();
            $('#transactionClientAvatar').text(clientInitial);
            $('#transactionClientName').text(transaction.client.name);
            $('#transactionClientEmail').text(transaction.client.email || 'No email provided');
            $('#transactionModalClient').removeClass('hidden');
        } else {
            $('#transactionModalClient').addClass('hidden');
        }

        // Update assignee section
        if (transaction.assignedTo) {
            const assignee = teamMembers.find(m => m.id === transaction.assignedTo || m.id === String(transaction.assignedTo));
            if (assignee) {
                const assigneeInitial = assignee.name.charAt(0).toUpperCase();
                $('#transactionAssigneeAvatar')
                    .text(assigneeInitial)
                    .css('background', `linear-gradient(135deg, ${assignee.avatarColor}, ${adjustHsl(assignee.avatarColor, 15)})`);
                $('#transactionAssigneeName').text(assignee.name);
                $('#transactionAssigneeRole').text(assignee.role);
                $('#transactionAssigneeCard').data('member-id', assignee.id);
                $('#transactionModalAssignee').removeClass('hidden');
            } else {
                $('#transactionModalAssignee').addClass('hidden');
            }
        } else {
            $('#transactionModalAssignee').addClass('hidden');
        }

        // Update tags section
        if (transaction.tags && transaction.tags.length > 0) {
            renderTransactionModalTags(transaction.tags);
            $('#transactionModalTags').removeClass('hidden');
        } else {
            $('#transactionModalTags').addClass('hidden');
        }

        // Show modal
        $('#viewTransactionModal').addClass('active');
        $('body').css('overflow', 'hidden');
    }

    function closeTransactionModal() {
        $('#viewTransactionModal').removeClass('active');
        $('body').css('overflow', '');
    }

    function renderTransactionModalTags(tags) {
        const $container = $('#transactionTagsList');
        $container.empty();

        tags.forEach((tag, index) => {
            const delay = index * 0.05;
            const html = `<span class="transaction-tag" style="animation-delay: ${delay}s">${tag}</span>`;
            $container.append(html);
        });
    }

    function formatFullDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    function formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
        const timeOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
        return date.toLocaleDateString('en-US', dateOptions) + ' at ' + date.toLocaleTimeString('en-US', timeOptions);
    }

    // Transaction card click - open transaction modal
    $(document).on('click', '.transaction-card', function() {
        const transactionId = $(this).data('id');
        SoundManager.play('lightPop');
        openTransactionModal(transactionId);
    });

    // Close transaction modal handlers
    $('#closeViewTransactionModal, #closeTransactionModalBtn').on('click', function() {
        closeTransactionModal();
    });

    $('#viewTransactionModal').on('click', function(e) {
        if ($(e.target).is('#viewTransactionModal')) {
            closeTransactionModal();
        }
    });

    // Click on assignee to view team member
    $('#transactionAssigneeCard').on('click', function() {
        const memberId = $(this).data('member-id');
        if (memberId) {
            closeTransactionModal();
            // Navigate to team page and open member modal
            $('[data-page="team"]').click();
            setTimeout(() => {
                openMemberModal(memberId);
            }, 400);
        }
    });

    // ========================================
    // Tasks Functions
    // ========================================
    async function loadTasks() {
        try {
            tasks = await HamsterAPI.tasks.getAll();
            renderTasks();
            await updateProgressBar();
        } catch (error) {
            console.error('Failed to load tasks:', error);
        }
    }

    function renderTasks(filter = 'all') {
        const $list = $('.task-list');
        $list.empty();

        let filteredTasks = [...tasks];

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

        filteredTasks.forEach(task => {
            const isCompleted = task.status === 'done';
            const assignee = teamMembers.find(m => m.id === task.assignedTo);
            const assigneeName = assignee ? assignee.name.split(' ')[0] : 'Unassigned';
            
            const dueDateText = isCompleted && task.completedAt 
                ? `Completed ${formatDate(task.completedAt)}`
                : `Due ${formatDate(task.dueDate)}`;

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
        attachTaskHandlers();
    }

    function formatDate(dateString) {
        if (!dateString) return 'No date';
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    async function updateProgressBar() {
        try {
            const stats = await HamsterAPI.stats.getProgress();
            
            $('.progress-stat').eq(0).find('span').eq(0).text(stats.percentComplete + '%');
            $('.progress-stat').eq(1).find('span').eq(0).text(stats.done);
            $('.progress-stat').eq(1).find('span').eq(1).text(' of ' + stats.total + ' tasks done');
            $('.main-progress-fill').css('width', stats.percentComplete + '%');
        } catch (error) {
            console.error('Failed to update progress bar:', error);
        }
    }

    function attachTaskHandlers() {
        $('.task-checkbox').off('click').on('click', async function() {
            const $card = $(this).closest('.task-card');
            const taskId = $card.data('id');
            const task = tasks.find(t => t.id === taskId || t.id === String(taskId));
            
            if (!task) return;
            SoundManager.play('tick');

            try {
                const updated = await HamsterAPI.tasks.toggleComplete(taskId, task.status);
                
                // Log activity
                const actorName = currentUser ? currentUser.firstName : 'Someone';
                if (updated.status === 'done') {
                    await HamsterAPI.activities.log({
                        type: 'task_completed',
                        actor: currentUser?.id,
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
                await updateProgressBar();
                
                // Refresh dashboard stats
                loadDashboard();
            } catch (error) {
                console.error('Failed to toggle task:', error);
            }
        });
    }

    // ========================================
    // Transactions Functions
    // ========================================
    async function loadTransactions() {
        try {
            const [allTransactions, summary] = await Promise.all([
                HamsterAPI.transactions.getAll(),
                HamsterAPI.transactions.getSummary()
            ]);
            transactions = allTransactions;
            renderTransactionSummary(summary);
            renderTransactions();
        } catch (error) {
            console.error('Failed to load transactions:', error);
        }
    }

    function renderTransactionSummary(summary) {
        // Total Revenue
        $('#transTotalRevenue').text('$' + summary.totalRevenue.toLocaleString());
        const revenueChangeEl = $('#transRevenueChange');
        revenueChangeEl
            .removeClass('positive negative')
            .addClass(summary.revenueChange >= 0 ? 'positive' : 'negative')
            .text((summary.revenueChange >= 0 ? '↑' : '↓') + ' ' + Math.abs(summary.revenueChange) + '% from last month');

        // Income This Month
        $('#transMonthlyIncome').text('$' + summary.currentMonthIncome.toLocaleString());
        
        // Count income transactions this month
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const incomeCount = transactions.filter(t => {
            const d = new Date(t.date);
            return t.type === 'income' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        }).length;
        $('#transIncomeCount').text(incomeCount + ' transaction' + (incomeCount !== 1 ? 's' : ''));

        // Expenses This Month
        $('#transMonthlyExpenses').text('$' + summary.currentMonthExpenses.toLocaleString());
        
        const expenseCount = transactions.filter(t => {
            const d = new Date(t.date);
            return t.type === 'expense' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        }).length;
        $('#transExpenseCount').text(expenseCount + ' transaction' + (expenseCount !== 1 ? 's' : ''));

        // Pending
        $('#transPendingAmount').text('$' + Math.abs(summary.pendingAmount).toLocaleString());
        $('#transPendingCount').text(summary.pendingCount + ' awaiting');
    }

    function renderTransactions(filter = 'all') {
        const $list = $('.transaction-list');
        $list.empty();

        let filteredTransactions = [...transactions];

        // Apply filter
        if (filter === 'income') {
            filteredTransactions = filteredTransactions.filter(t => t.type === 'income');
        } else if (filter === 'expense') {
            filteredTransactions = filteredTransactions.filter(t => t.type === 'expense');
        } else if (filter === 'pending') {
            filteredTransactions = filteredTransactions.filter(t => t.status === 'pending');
        }

        // Sort by date (newest first)
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filteredTransactions.length === 0) {
            $list.append('<div class="card" style="text-align: center; padding: 3rem; color: var(--text-muted);">No transactions found</div>');
            return;
        }

        filteredTransactions.forEach(transaction => {
            const isIncome = transaction.type === 'income';
            const iconSvg = isIncome
                ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>'
                : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z"/></svg>';

            const clientName = transaction.client ? transaction.client.name : '';
            const categoryLabel = transaction.category.charAt(0).toUpperCase() + transaction.category.slice(1);
            
            const html = `
                <div class="transaction-card type-${transaction.type} status-${transaction.status}" data-id="${transaction.id}">
                    <div class="transaction-icon ${transaction.type}">
                        ${iconSvg}
                    </div>
                    <div class="transaction-info">
                        <div class="transaction-description">${transaction.description}</div>
                        <div class="transaction-meta">
                            <span>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg>
                                ${formatDate(transaction.date)}
                            </span>
                            <span>${categoryLabel}</span>
                            ${clientName ? `<span>${clientName}</span>` : ''}
                            ${transaction.reference ? `<span>#${transaction.reference}</span>` : ''}
                        </div>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${isIncome ? '+' : '-'}$${transaction.amount.toLocaleString()}
                    </div>
                    <span class="transaction-status ${transaction.status}">${transaction.status}</span>
                </div>
            `;
            $list.append(html);
        });
    }

    // ========================================
    // User/Settings Functions
    // ========================================
    async function loadUser() {
        try {
            currentUser = await HamsterAPI.user.get();
            renderUserSettings();
            updateUserUI();
        } catch (error) {
            console.error('Failed to load user:', error);
        }
    }

    function renderUserSettings() {
        if (!currentUser) return;

        // Update profile header
        $('.profile-avatar').text(currentUser.avatar);
        $('.profile-info h2').text(`${currentUser.firstName} ${currentUser.lastName}`);
        $('.profile-info p').text(`${currentUser.role} @ HamsterHub`);

        // Update form fields
        $('input[value="Jamie"]').val(currentUser.firstName);
        $('input[value="Doe"]').val(currentUser.lastName);
        $('input[value="jamie.doe@hamsterhub.com"]').val(currentUser.email);

        // Update toggle switches
        $('#darkModeToggle').toggleClass('active', currentUser.preferences.darkMode);
        $('.toggle-control').eq(1).toggleClass('active', currentUser.preferences.emailNotifications);
        $('.toggle-control').eq(2).toggleClass('active', currentUser.preferences.desktopNotifications);
        $('#soundEffectsToggle').toggleClass('active', currentUser.preferences.soundEffects);
        
        // Update volume slider
        const soundVolume = currentUser.preferences.soundVolume ?? 50;
        $('#volumeSlider').val(soundVolume);
        $('#volumeValue').text(soundVolume + '%');
        updateVolumeSliderTrack(soundVolume);
        SoundManager.setVolume(soundVolume);
        
        // Update volume control disabled state based on sound effects
        updateVolumeControlState(currentUser.preferences.soundEffects);
    }
    
    function updateVolumeSliderTrack(value) {
        // Update CSS custom property for gradient track fill
        $('#volumeSlider').css('--volume-percent', value + '%');
    }
    
    function updateVolumeControlState(soundEnabled) {
        const $container = $('#volumeControlContainer');
        if (soundEnabled) {
            $container.removeClass('disabled');
            $('#volumeSlider').prop('disabled', false);
        } else {
            $container.addClass('disabled');
            $('#volumeSlider').prop('disabled', true);
        }
    }

    function updateUserUI() {
        if (!currentUser) return;
        $('.user-avatar').text(currentUser.avatar);
    }

    // ========================================
    // Sidebar Toggle
    // ========================================
    const $sidebar = $('#sidebar');
    const $sidebarToggle = $('#sidebarToggle');
    
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
        $sidebar.addClass('collapsed');
    }

    $sidebarToggle.on('click', function() {
        $sidebar.toggleClass('collapsed');
        localStorage.setItem('sidebarCollapsed', $sidebar.hasClass('collapsed'));
    });

    // ========================================
    // Page Navigation
    // ========================================
    const $navItems = $('.nav-item');
    const $pages = $('.page');
    const $pageTitle = $('#pageTitle');

    const pageTitles = {
        'dashboard': 'Dashboard',
        'team': 'Team Members',
        'tasks': 'Tasks',
        'transactions': 'Transactions',
        'settings': 'Settings'
    };

    $navItems.on('click', function() {
        const page = $(this).data('page');
        SoundManager.play('lightPop');
        
        $('#loadingOverlay').removeClass('hidden');
        
        setTimeout(async () => {
            $navItems.removeClass('active');
            $(this).addClass('active');
            
            $pages.removeClass('active');
            $('#page-' + page).addClass('active');
            
            $pageTitle.text(pageTitles[page]);
            
            // Reload data for the page
            if (page === 'dashboard') {
                await loadDashboard();
            } else if (page === 'team') {
                await loadTeam();
            } else if (page === 'tasks') {
                await loadTasks();
            } else if (page === 'transactions') {
                await loadTransactions();
            } else if (page === 'settings') {
                await loadUser();
            }
            
            $('#loadingOverlay').addClass('hidden');
        }, 300);
    });

    // ========================================
    // Filter Tabs (Tasks Page)
    // ========================================
    $('#page-tasks .filter-tab').on('click', function() {
        $('#page-tasks .filter-tab').removeClass('active');
        $(this).addClass('active');
        SoundManager.play('lightPop');
        
        const filter = $(this).data('filter');
        renderTasks(filter);
    });

    // ========================================
    // Filter Tabs (Transactions Page)
    // ========================================
    $('#transactionFilters .filter-tab').on('click', function() {
        $('#transactionFilters .filter-tab').removeClass('active');
        $(this).addClass('active');
        SoundManager.play('lightPop');
        
        const filter = $(this).data('filter');
        renderTransactions(filter);
    });

    // ========================================
    // Toggle Switches (Settings)
    // ========================================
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
            applyTheme(isActive);
        }
        
        // Update volume control state when sound effects is toggled
        if (prefKey === 'soundEffects') {
            updateVolumeControlState(isActive);
        }
        
        if (prefKey && currentUser) {
            try {
                await HamsterAPI.user.updatePreferences({ [prefKey]: isActive });
                currentUser.preferences[prefKey] = isActive;
            } catch (error) {
                console.error('Failed to update preference:', error);
                $(this).toggleClass('active'); // Revert on error
                // Revert theme if dark mode save failed
                if (prefKey === 'darkMode') {
                    applyTheme(!isActive);
                }
                // Revert volume control state if sound effects save failed
                if (prefKey === 'soundEffects') {
                    updateVolumeControlState(!isActive);
                }
            }
        }
    });

    // ========================================
    // Volume Slider Controls
    // ========================================
    let volumeDebounceTimer = null;
    
    // Real-time volume adjustment (while dragging)
    $('#volumeSlider').on('input', function() {
        const value = parseInt($(this).val());
        
        // Update display immediately
        $('#volumeValue').text(value + '%').addClass('changing');
        setTimeout(() => $('#volumeValue').removeClass('changing'), 200);
        
        // Update slider track fill
        updateVolumeSliderTrack(value);
        
        // Apply volume to sound manager immediately
        SoundManager.setVolume(value);
    });
    
    // Save volume on release (change event)
    $('#volumeSlider').on('change', async function() {
        const value = parseInt($(this).val());
        
        // Play preview sound so user can hear the volume level
        SoundManager.playPreview('lightPop');
        
        // Save to backend
        if (currentUser) {
            try {
                await HamsterAPI.user.updatePreferences({ soundVolume: value });
                currentUser.preferences.soundVolume = value;
            } catch (error) {
                console.error('Failed to save volume preference:', error);
            }
        }
    });

    // ========================================
    // Save Profile Button
    // ========================================
    $('#page-settings .btn-primary').on('click', async function() {
        SoundManager.play('button');
        const firstName = $('#page-settings input').eq(0).val();
        const lastName = $('#page-settings input').eq(1).val();
        const email = $('#page-settings input').eq(2).val();
        
        try {
            const updated = await HamsterAPI.user.update({ firstName, lastName, email });
            currentUser = updated;
            updateUserUI();
            SoundManager.play('heavyPop');
            alert('Profile saved successfully!');
        } catch (error) {
            console.error('Failed to save profile:', error);
            alert('Failed to save profile. Please try again.');
        }
    });

    // ========================================
    // Add Member Modal
    // ========================================
    $('#addMemberBtn').on('click', function() {
        SoundManager.play('lightPop');
        $('#addMemberModal').addClass('active');
        $('#addMemberModal input').val(''); // Clear inputs
    });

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
            
            teamMembers.push(newMember);
            renderTeam();
            
            SoundManager.play('heavyPop');
            $('#addMemberModal').removeClass('active');
            
            // Refresh dashboard
            loadDashboard();
        } catch (error) {
            console.error('Failed to add member:', error);
            alert('Failed to add team member. Please try again.');
        }
    });

    // ========================================
    // Add Task Modal
    // ========================================
    $('#addTaskBtn, #page-tasks .tasks-header .btn-primary').on('click', function() {
        SoundManager.play('lightPop');
        // Populate assignee dropdown
        const $assignee = $('#taskAssignee');
        $assignee.empty().append('<option value="">Select team member...</option>');
        teamMembers.forEach(member => {
            $assignee.append(`<option value="${member.id}">${member.name}</option>`);
        });
        
        $('#addTaskModal').addClass('active');
        $('#taskTitle').val('');
        $('#taskDueDate').val('');
        $('#taskPriority').val('medium');
    });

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
        const title = $('#taskTitle').val().trim();
        const dueDate = $('#taskDueDate').val();
        const assignedTo = $('#taskAssignee').val();
        const priority = $('#taskPriority').val();
        
        if (!title) {
            alert('Please enter a task title');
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
            const actorName = currentUser ? currentUser.firstName : 'Someone';
            await HamsterAPI.activities.log({
                type: 'task_added',
                actor: currentUser?.id,
                actorName: actorName,
                description: `added a new task "${title}"`
            });
            
            tasks.push(newTask);
            renderTasks($('.filter-tab.active').data('filter') || 'all');
            await updateProgressBar();
            
            SoundManager.play('heavyPop');
            $('#addTaskModal').removeClass('active');
            
            // Refresh dashboard
            loadDashboard();
        } catch (error) {
            console.error('Failed to add task:', error);
            alert('Failed to add task. Please try again.');
        }
    });

    // ========================================
    // Add Transaction Modal
    // ========================================
    $('#addTransactionBtn').on('click', function() {
        SoundManager.play('lightPop');
        $('#addTransactionModal').addClass('active');
        // Reset form
        $('#transactionType').val('income');
        $('#transactionCategory').val('sales');
        $('#transactionAmount').val('');
        $('#transactionDate').val(new Date().toISOString().split('T')[0]);
        $('#transactionDescription').val('');
        $('#transactionClientName').val('');
        $('#transactionReference').val('');
        $('#transactionStatus').val('completed');
    });

    $('#closeTransactionModal, #cancelTransactionModal').on('click', function() {
        $('#addTransactionModal').removeClass('active');
    });

    $('#addTransactionModal').on('click', function(e) {
        if ($(e.target).is('#addTransactionModal')) {
            $(this).removeClass('active');
        }
    });

    // Add Transaction Submit
    $('#submitTransaction').on('click', async function() {
        const type = $('#transactionType').val();
        const category = $('#transactionCategory').val();
        const amount = parseFloat($('#transactionAmount').val());
        const date = $('#transactionDate').val();
        const description = $('#transactionDescription').val().trim();
        const clientName = $('#transactionClientName').val().trim();
        const reference = $('#transactionReference').val().trim();
        const status = $('#transactionStatus').val();

        // Validation
        if (!amount || amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        if (!description) {
            alert('Please enter a description');
            return;
        }

        // Build client object if name provided
        const client = clientName ? { name: clientName, email: null } : null;

        try {
            const newTransaction = await HamsterAPI.transactions.create({
                type,
                category,
                amount,
                description,
                reference: reference || null,
                date: date || new Date().toISOString().split('T')[0],
                status,
                client,
                tags: []
            });

            // Log activity
            const actorName = currentUser ? currentUser.firstName : 'Someone';
            await HamsterAPI.activities.log({
                type: type === 'income' ? 'task_completed' : 'task_added',
                actor: currentUser?.id,
                actorName: actorName,
                description: `added ${type} transaction: "${description}"`
            });

            transactions.push(newTransaction);
            
            // Refresh the transactions page
            await loadTransactions();

            SoundManager.play('heavyPop');
            $('#addTransactionModal').removeClass('active');

            // Refresh dashboard stats since revenue changed
            loadDashboard();
        } catch (error) {
            console.error('Failed to add transaction:', error);
            alert('Failed to add transaction. Please try again.');
        }
    });

    // ========================================
    // Quick Actions (Dashboard)
    // ========================================
    $('.quick-actions .btn-primary').on('click', function() {
        SoundManager.play('button');
        // Navigate to tasks and open modal
        $('[data-page="tasks"]').click();
        setTimeout(() => {
            $('#addTaskModal').addClass('active');
        }, 400);
    });

    $('.quick-actions .btn-secondary').not('#quickAddTransaction').on('click', function() {
        SoundManager.play('button');
        // Navigate to team and open modal
        $('[data-page="team"]').click();
        setTimeout(() => {
            $('#addMemberModal').addClass('active');
        }, 400);
    });

    $('#quickAddTransaction').on('click', function() {
        SoundManager.play('button');
        // Navigate to transactions and open modal
        $('[data-page="transactions"]').click();
        setTimeout(() => {
            $('#addTransactionModal').addClass('active');
            $('#transactionType').val('income');
            $('#transactionCategory').val('sales');
            $('#transactionAmount').val('');
            $('#transactionDate').val(new Date().toISOString().split('T')[0]);
            $('#transactionDescription').val('');
            $('#transactionClientName').val('');
            $('#transactionReference').val('');
            $('#transactionStatus').val('completed');
        }, 400);
    });

    // ========================================
    // Settings Navigation
    // ========================================
    $('.settings-nav-item').on('click', function() {
        $('.settings-nav-item').removeClass('active');
        $(this).addClass('active');
    });

    // ========================================
    // Notification Drawer Functions
    // ========================================
    async function updateNotificationBadge() {
        try {
            const { count } = await HamsterAPI.notifications.getUnreadCount();
            const $badge = $('#notificationBadge');
            
            if (count > 0) {
                $badge.removeClass('hidden');
            } else {
                $badge.addClass('hidden');
            }
        } catch (error) {
            console.error('Failed to update notification badge:', error);
        }
    }

    async function loadNotifications() {
        try {
            notifications = await HamsterAPI.notifications.getAll();
            renderNotifications();
            await updateNotificationBadge();
        } catch (error) {
            console.error('Failed to load notifications:', error);
        }
    }

    function renderNotifications() {
        const $list = $('#notificationList');
        const $empty = $('#notificationEmpty');
        
        $list.empty();

        if (notifications.length === 0) {
            $list.hide();
            $empty.show();
            return;
        }

        $list.show();
        $empty.hide();

        const iconMap = {
            task_completed: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
                bg: 'var(--cream)',
                color: 'var(--primary)'
            },
            task_assigned: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
                bg: 'hsl(220, 70%, 92%)',
                color: 'hsl(220, 70%, 45%)'
            },
            member_joined: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
                bg: 'hsl(150, 70%, 90%)',
                color: 'hsl(150, 70%, 35%)'
            },
            transaction_added: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z"/></svg>',
                bg: 'hsl(150, 70%, 90%)',
                color: 'hsl(150, 70%, 35%)'
            },
            system: {
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
                bg: 'var(--accent-light)',
                color: 'var(--accent-dark)'
            }
        };

        notifications.forEach((notification, index) => {
            const config = iconMap[notification.type] || iconMap.system;
            const timeAgo = getTimeAgo(notification.createdAt);
            const readClass = notification.read ? 'read' : 'unread';

            const html = `
                <div class="notification-item ${readClass}" data-id="${notification.id}" data-link="${notification.link || ''}" data-link-id="${notification.linkId || ''}" style="animation-delay: ${index * 0.05}s">
                    <div class="notification-item-icon" style="background: ${config.bg}; color: ${config.color};">
                        ${config.icon}
                    </div>
                    <div class="notification-item-content">
                        <div class="notification-item-title">${notification.title}</div>
                        <div class="notification-item-message">${notification.message}</div>
                        <div class="notification-item-time">${timeAgo}</div>
                    </div>
                    <button class="notification-item-delete" data-id="${notification.id}" title="Delete">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
            `;
            $list.append(html);
        });

        // Attach click handlers for notification items
        attachNotificationHandlers();
    }

    function attachNotificationHandlers() {
        // Click on notification item (not delete button)
        $('.notification-item').off('click').on('click', async function(e) {
            if ($(e.target).closest('.notification-item-delete').length) return;
            SoundManager.play('lightPop');
            
            const id = $(this).data('id');
            const link = $(this).data('link');
            
            // Mark as read
            if ($(this).hasClass('unread')) {
                try {
                    await HamsterAPI.notifications.markAsRead(id);
                    $(this).removeClass('unread').addClass('read');
                    
                    // Update local state
                    const notification = notifications.find(n => n.id === id);
                    if (notification) notification.read = true;
                    
                    await updateNotificationBadge();
                } catch (error) {
                    console.error('Failed to mark notification as read:', error);
                }
            }
            
            // Navigate to linked page
            if (link) {
                closeNotificationDrawer();
                $(`[data-page="${link}"]`).click();
                
                // Open specific item modal if linkId exists
                const linkId = $(this).data('link-id');
                if (linkId) {
                    setTimeout(() => {
                        if (link === 'transactions') {
                            openTransactionModal(linkId);
                        } else if (link === 'team') {
                            openMemberModal(linkId);
                        }
                    }, 400);
                }
            }
        });

        // Delete notification
        $('.notification-item-delete').off('click').on('click', async function(e) {
            e.stopPropagation();
            
            const id = $(this).data('id');
            const $item = $(this).closest('.notification-item');
            
            try {
                await HamsterAPI.notifications.delete(id);
                
                // Animate out
                $item.css({
                    transform: 'translateX(100%)',
                    opacity: 0
                });
                
                setTimeout(() => {
                    $item.remove();
                    
                    // Update local state
                    notifications = notifications.filter(n => n.id !== id);
                    
                    // Show empty state if no notifications left
                    if (notifications.length === 0) {
                        $('#notificationList').hide();
                        $('#notificationEmpty').show();
                    }
                }, 300);
                
                await updateNotificationBadge();
            } catch (error) {
                console.error('Failed to delete notification:', error);
            }
        });
    }

    function openNotificationDrawer() {
        loadNotifications();
        $('#notificationOverlay').addClass('active');
        $('#notificationDrawer').addClass('active');
        $('body').css('overflow', 'hidden');
    }

    function closeNotificationDrawer() {
        $('#notificationOverlay').removeClass('active');
        $('#notificationDrawer').removeClass('active');
        $('body').css('overflow', '');
    }

    // Notification button click - open drawer
    $('#notificationBtn').on('click', function() {
        SoundManager.play('lightPop');
        openNotificationDrawer();
    });

    // Close drawer on overlay click
    $('#notificationOverlay').on('click', function() {
        closeNotificationDrawer();
    });

    // Close drawer button
    $('#closeDrawerBtn').on('click', function() {
        closeNotificationDrawer();
    });

    // Mark all as read
    $('#markAllReadBtn').on('click', async function() {
        try {
            await HamsterAPI.notifications.markAllAsRead();
            
            // Update UI
            $('.notification-item').removeClass('unread').addClass('read');
            
            // Update local state
            notifications.forEach(n => n.read = true);
            
            await updateNotificationBadge();
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    });

    // Clear all notifications
    $('#clearAllBtn').on('click', async function() {
        if (notifications.length === 0) return;
        
        try {
            await HamsterAPI.notifications.clearAll();
            
            // Animate out all items
            $('.notification-item').css({
                transform: 'translateX(100%)',
                opacity: 0
            });
            
            setTimeout(() => {
                notifications = [];
                renderNotifications();
            }, 300);
            
            await updateNotificationBadge();
        } catch (error) {
            console.error('Failed to clear notifications:', error);
        }
    });

    // Close drawer/modals on escape key
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape') {
            if ($('#searchDropdown').hasClass('active')) {
                closeSearchDropdown();
            }
            if ($('#notificationDrawer').hasClass('active')) {
                closeNotificationDrawer();
            }
            if ($('#viewMemberModal').hasClass('active')) {
                closeMemberModal();
            }
            if ($('#viewTransactionModal').hasClass('active')) {
                closeTransactionModal();
            }
        }
    });

    // ========================================
    // Global Search Functionality
    // ========================================
    let searchDebounceTimer = null;
    let activities = []; // Store activities for search

    // Load activities for search
    async function loadActivitiesForSearch() {
        try {
            activities = await HamsterAPI.activities.getRecent(50);
        } catch (error) {
            console.error('Failed to load activities for search:', error);
            activities = [];
        }
    }

    // Load activities on init
    loadActivitiesForSearch();

    // Type prefix configuration
    const searchPrefixes = {
        'tea:': { type: 'team', label: 'Team' },
        'tas:': { type: 'task', label: 'Tasks' },
        'tra:': { type: 'transaction', label: 'Transactions' },
        'act:': { type: 'activity', label: 'Activities' }
    };

    // SVG icons for each type
    const searchIcons = {
        team: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
        task: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
        transaction: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z"/></svg>',
        activity: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>'
    };

    // Parse search query for prefix
    function parseSearchQuery(query) {
        const trimmed = query.trim().toLowerCase();
        
        for (const [prefix, config] of Object.entries(searchPrefixes)) {
            if (trimmed.startsWith(prefix)) {
                return {
                    filterType: config.type,
                    filterLabel: config.label,
                    searchTerm: trimmed.slice(prefix.length).trim()
                };
            }
        }
        
        return {
            filterType: null,
            filterLabel: null,
            searchTerm: trimmed
        };
    }

    // Search team members
    function searchTeam(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return teamMembers
            .filter(member => 
                member.name.toLowerCase().includes(lowerQuery) ||
                member.role.toLowerCase().includes(lowerQuery) ||
                (member.email && member.email.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(member => ({
                type: 'team',
                id: member.id,
                primary: member.name,
                secondary: member.role,
                data: member
            }));
    }

    // Search tasks
    function searchTasks(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return tasks
            .filter(task => task.title.toLowerCase().includes(lowerQuery))
            .slice(0, limit)
            .map(task => {
                const assignee = teamMembers.find(m => m.id === task.assignedTo);
                const dueDateText = task.status === 'done' 
                    ? 'Completed' 
                    : `Due ${formatDate(task.dueDate)}`;
                
                return {
                    type: 'task',
                    id: task.id,
                    primary: task.title,
                    secondary: `${dueDateText} • ${task.priority} priority`,
                    data: task
                };
            });
    }

    // Search transactions
    function searchTransactions(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return transactions
            .filter(t => 
                t.description.toLowerCase().includes(lowerQuery) ||
                t.category.toLowerCase().includes(lowerQuery) ||
                (t.client && t.client.name && t.client.name.toLowerCase().includes(lowerQuery)) ||
                (t.reference && t.reference.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(t => ({
                type: 'transaction',
                id: t.id,
                primary: t.description,
                secondary: `${t.type === 'income' ? '+' : '-'}$${t.amount.toLocaleString()} • ${formatDate(t.date)}`,
                data: t
            }));
    }

    // Search activities
    function searchActivities(query, limit = 4) {
        if (!query) return [];
        const lowerQuery = query.toLowerCase();
        
        return activities
            .filter(a => 
                a.description.toLowerCase().includes(lowerQuery) ||
                (a.actorName && a.actorName.toLowerCase().includes(lowerQuery))
            )
            .slice(0, limit)
            .map(a => ({
                type: 'activity',
                id: a.id,
                primary: a.actorName ? `${a.actorName} ${a.description}` : a.description,
                secondary: getTimeAgo(a.timestamp),
                data: a
            }));
    }

    // Main search function
    function performSearch(query) {
        const { filterType, filterLabel, searchTerm } = parseSearchQuery(query);
        
        const $dropdown = $('#searchDropdown');
        const $results = $('#searchResults');
        const $empty = $('#searchEmpty');
        const $hint = $('#searchHint');
        
        // If no search term (or just prefix with no text), show hint
        if (!searchTerm && !filterType) {
            $results.removeClass('has-results').empty();
            $empty.removeClass('visible');
            $hint.show();
            return;
        }

        $hint.hide();
        
        let allResults = [];
        
        // Search based on filter type or all types
        if (!filterType || filterType === 'team') {
            const teamResults = searchTeam(searchTerm, filterType ? 8 : 3);
            if (teamResults.length) allResults.push({ type: 'team', label: 'Team Members', items: teamResults });
        }
        
        if (!filterType || filterType === 'task') {
            const taskResults = searchTasks(searchTerm, filterType ? 8 : 3);
            if (taskResults.length) allResults.push({ type: 'task', label: 'Tasks', items: taskResults });
        }
        
        if (!filterType || filterType === 'transaction') {
            const transactionResults = searchTransactions(searchTerm, filterType ? 8 : 3);
            if (transactionResults.length) allResults.push({ type: 'transaction', label: 'Transactions', items: transactionResults });
        }
        
        if (!filterType || filterType === 'activity') {
            const activityResults = searchActivities(searchTerm, filterType ? 8 : 3);
            if (activityResults.length) allResults.push({ type: 'activity', label: 'Activities', items: activityResults });
        }
        
        // Render results
        if (allResults.length === 0) {
            $results.removeClass('has-results').empty();
            $empty.addClass('visible');
            return;
        }
        
        $empty.removeClass('visible');
        $results.empty();
        
        let itemIndex = 0;
        
        allResults.forEach(group => {
            const $group = $('<div class="search-result-group"></div>');
            $group.append(`<div class="search-result-group-title">${group.label}</div>`);
            
            group.items.forEach(item => {
                const delay = itemIndex * 0.03;
                const highlightedPrimary = highlightMatch(item.primary, searchTerm);
                
                const $item = $(`
                    <div class="search-result-item" style="animation-delay: ${delay}s" 
                         data-type="${item.type}" data-id="${item.id}">
                        <div class="search-result-icon type-${item.type}">
                            ${searchIcons[item.type]}
                        </div>
                        <div class="search-result-content">
                            <div class="search-result-primary">${highlightedPrimary}</div>
                            <div class="search-result-secondary">${item.secondary}</div>
                        </div>
                        <span class="search-result-badge type-${item.type}">${group.label.replace('Members', '').trim()}</span>
                    </div>
                `);
                
                $group.append($item);
                itemIndex++;
            });
            
            $results.append($group);
        });
        
        $results.addClass('has-results');
    }

    // Highlight matching text
    function highlightMatch(text, query) {
        if (!query) return text;
        const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
        return text.replace(regex, '<span class="search-highlight">$1</span>');
    }

    // Escape special regex characters
    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Open search dropdown
    function openSearchDropdown() {
        $('#searchDropdown').addClass('active');
    }

    // Close search dropdown
    function closeSearchDropdown() {
        $('#searchDropdown').removeClass('active');
    }

    // Navigate to result
    function navigateToResult(type, id) {
        closeSearchDropdown();
        $('#globalSearch').val('').blur();
        
        const pageMap = {
            team: 'team',
            task: 'tasks',
            transaction: 'transactions',
            activity: 'dashboard'
        };
        
        const targetPage = pageMap[type];
        
        // Navigate to page
        $(`[data-page="${targetPage}"]`).click();
        
        // Special handling for team - open modal
        if (type === 'team') {
            setTimeout(() => {
                openMemberModal(id);
            }, 400);
        }
        
        // For tasks - highlight/scroll to item
        if (type === 'task') {
            setTimeout(() => {
                const $taskCard = $(`.task-card[data-id="${id}"]`);
                if ($taskCard.length) {
                    $taskCard[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
                    $taskCard.addClass('highlight-flash');
                    setTimeout(() => $taskCard.removeClass('highlight-flash'), 2000);
                }
            }, 400);
        }
        
        // For transactions - open modal
        if (type === 'transaction') {
            setTimeout(() => {
                openTransactionModal(id);
            }, 400);
        }
    }

    // Search input event handlers
    $('#globalSearch').on('input', function() {
        const query = $(this).val();
        
        // Debounce search
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            performSearch(query);
        }, 150);
    });

    $('#globalSearch').on('focus', function() {
        openSearchDropdown();
        const query = $(this).val();
        if (query) {
            performSearch(query);
        }
    });

    // Click on search result - bind directly to results container
    $('#searchResults').on('click', '.search-result-item', function(e) {
        e.stopPropagation();
        SoundManager.play('lightPop');
        const type = $(this).data('type');
        const id = $(this).data('id');
        navigateToResult(type, id);
    });

    // Close dropdown when clicking outside
    $(document).on('click', function(e) {
        if (!$(e.target).closest('.search-box').length) {
            closeSearchDropdown();
        }
    });
});
