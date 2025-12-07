/**
 * Charts - Chart.js rendering and carousel management
 * Handles all dashboard charts and chart page navigation
 */
const Charts = {
    // Chart instances
    weeklyChart: null,
    taskChart: null,
    transactionLineChart: null,
    transactionRadialChart: null,
    
    // Chart carousel state
    currentPage: 0,
    totalPages: 2,
    dataCache: {
        tasks: null,
        transactions: null
    },
    
    pageLabels: ['Revenue', 'Tasks'],

    /**
     * Initialize charts module
     */
    init() {
        this.attachEventHandlers();
    },

    /**
     * Attach chart navigation event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Arrow buttons
        $(document).on('click', '#chartPrevBtn', function() {
            if (!$(this).hasClass('disabled') && self.currentPage > 0) {
                self.switchPage(self.currentPage - 1, 'left');
            }
        });

        $(document).on('click', '#chartNextBtn', function() {
            if (!$(this).hasClass('disabled') && self.currentPage < self.totalPages - 1) {
                self.switchPage(self.currentPage + 1, 'right');
            }
        });

        // Label click cycles through pages
        $(document).on('click', '#chartLabel', function() {
            const nextPage = (self.currentPage + 1) % self.totalPages;
            self.switchPage(nextPage, 'right');
        });
    },

    /**
     * Initialize chart navigation state
     */
    initNavigation() {
        this.updateNavState();
    },

    /**
     * Cache chart data
     * @param {Object} taskData - Task chart data
     * @param {Object} transactionData - Transaction chart data
     */
    cacheData(taskData, transactionData) {
        this.dataCache.tasks = taskData;
        this.dataCache.transactions = transactionData;
    },

    /**
     * Render all charts (both pages)
     */
    renderAll() {
        this.renderTransactionCharts(this.dataCache.transactions);
        this.renderTaskCharts(this.dataCache.tasks);
    },

    /**
     * Render Transaction Charts (Page 0)
     * @param {Object} chartData - Transaction chart data
     */
    renderTransactionCharts(chartData) {
        if (!chartData) return;
        
        // Destroy existing charts if they exist
        if (this.transactionLineChart) this.transactionLineChart.destroy();
        if (this.transactionRadialChart) this.transactionRadialChart.destroy();

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';

        // Revenue Trend Line Chart
        const lineCtx = document.getElementById('transactionLineChart');
        if (lineCtx) {
            this.transactionLineChart = new Chart(lineCtx, {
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
                    animation: { duration: 800, easing: 'easeOutQuart' },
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
            const hasData = chartData.categoryBreakdown.data.some(v => v > 0);
            
            this.transactionRadialChart = new Chart(radialCtx, {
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
                    animation: { duration: 800, easing: 'easeOutQuart' },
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
    },

    /**
     * Render Task Charts (Page 1)
     * @param {Object} chartData - Task chart data
     */
    renderTaskCharts(chartData) {
        if (!chartData) return;
        
        // Destroy existing charts if they exist
        if (this.weeklyChart) this.weeklyChart.destroy();
        if (this.taskChart) this.taskChart.destroy();

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? 'hsl(0, 0%, 80%)' : 'hsl(0, 0%, 40%)';

        // Weekly Progress Chart
        const weeklyCtx = document.getElementById('weeklyChart');
        if (weeklyCtx) {
            this.weeklyChart = new Chart(weeklyCtx, {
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
                    animation: { duration: 800, easing: 'easeOutQuart' },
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
            this.taskChart = new Chart(taskCtx, {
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
                    animation: { duration: 800, easing: 'easeOutQuart' },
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
    },

    /**
     * Switch to a different chart page
     * @param {number} newPage - Target page index
     * @param {string} direction - Animation direction ('left' or 'right' or 'auto')
     */
    switchPage(newPage, direction = 'auto') {
        if (newPage === this.currentPage) return;
        if (newPage < 0 || newPage >= this.totalPages) return;
        
        SoundManager.play('lightPop');
        
        const $pages = $('.charts-page');
        const $currentPage = $pages.filter('.active');
        const $newPage = $pages.filter(`[data-page="${newPage}"]`);
        
        // Determine direction if auto
        if (direction === 'auto') {
            direction = newPage > this.currentPage ? 'right' : 'left';
        }
        
        // Animate out current page
        $currentPage.removeClass('active slide-in-left slide-in-right');
        $currentPage.addClass(direction === 'right' ? 'slide-out-left' : 'slide-out-right');
        
        // Animate label text change
        this.animateLabelChange(this.pageLabels[newPage]);
        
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
        
        this.currentPage = newPage;
        this.updateNavState();
    },

    /**
     * Animate the chart label text change
     * @param {string} newText - New label text
     */
    animateLabelChange(newText) {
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
    },

    /**
     * Update chart navigation button states
     */
    updateNavState() {
        // Update label text (without animation on init)
        $('#chartLabelText').text(this.pageLabels[this.currentPage]);
        
        // Update arrow buttons disabled state
        $('#chartPrevBtn').toggleClass('disabled', this.currentPage === 0);
        $('#chartNextBtn').toggleClass('disabled', this.currentPage === this.totalPages - 1);
    }
};

// Expose globally
window.Charts = Charts;
