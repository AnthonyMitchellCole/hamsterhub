$(document).ready(function() {
    // ========================================
    // Loading Screen
    // ========================================
    setTimeout(function() {
        $('#loadingOverlay').addClass('hidden');
    }, 1500);

    // ========================================
    // Sidebar Toggle
    // ========================================
    const $sidebar = $('#sidebar');
    const $sidebarToggle = $('#sidebarToggle');
    
    // Check localStorage for sidebar state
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
        'settings': 'Settings'
    };

    $navItems.on('click', function() {
        const page = $(this).data('page');
        
        // Show loading briefly for page transitions
        $('#loadingOverlay').removeClass('hidden');
        
        setTimeout(function() {
            // Update nav active state
            $navItems.removeClass('active');
            $(this).addClass('active');
            
            // Update page
            $pages.removeClass('active');
            $('#page-' + page).addClass('active');
            
            // Update title
            $pageTitle.text(pageTitles[page]);
            
            // Hide loading
            $('#loadingOverlay').addClass('hidden');
        }.bind(this), 400);
    });

    // ========================================
    // Task Checkboxes
    // ========================================
    $('.task-checkbox').on('click', function() {
        $(this).toggleClass('checked');
        $(this).closest('.task-card').toggleClass('completed');
    });

    // ========================================
    // Filter Tabs (Tasks Page)
    // ========================================
    $('.filter-tab').on('click', function() {
        $('.filter-tab').removeClass('active');
        $(this).addClass('active');
        
        const filter = $(this).data('filter');
        const $tasks = $('.task-card');
        
        if (filter === 'all') {
            $tasks.show();
        } else if (filter === 'done') {
            $tasks.hide();
            $('.task-card.completed').show();
        } else if (filter === 'todo') {
            $tasks.show();
            $('.task-card.completed').hide();
        } else if (filter === 'progress') {
            $tasks.hide();
            $('.task-card:not(.completed)').show();
        }
    });

    // ========================================
    // Toggle Switches
    // ========================================
    $('.toggle-control').on('click', function() {
        $(this).toggleClass('active');
    });

    // ========================================
    // Modal Handling
    // ========================================
    $('#addMemberBtn').on('click', function() {
        $('#addMemberModal').addClass('active');
    });

    $('#closeModal, #cancelModal').on('click', function() {
        $('#addMemberModal').removeClass('active');
    });

    $('#addMemberModal').on('click', function(e) {
        if ($(e.target).is('#addMemberModal')) {
            $(this).removeClass('active');
        }
    });

    // ========================================
    // Settings Navigation
    // ========================================
    $('.settings-nav-item').on('click', function() {
        $('.settings-nav-item').removeClass('active');
        $(this).addClass('active');
    });

    // ========================================
    // Chart.js - Weekly Progress Chart
    // ========================================
    const weeklyCtx = document.getElementById('weeklyChart');
    if (weeklyCtx) {
        new Chart(weeklyCtx, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Tasks Completed',
                    data: [12, 19, 15, 25, 22, 18, 30],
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
                    data: [8, 15, 12, 18, 14, 10, 20],
                    borderColor: 'hsl(0, 90%, 75%)',
                    backgroundColor: 'hsla(0, 90%, 75%, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: 'hsl(0, 90%, 75%)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                family: 'Nunito',
                                size: 12
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            font: {
                                family: 'Nunito'
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            font: {
                                family: 'Nunito'
                            }
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    }

    // ========================================
    // Chart.js - Task Distribution Doughnut
    // ========================================
    const taskCtx = document.getElementById('taskChart');
    if (taskCtx) {
        new Chart(taskCtx, {
            type: 'doughnut',
            data: {
                labels: ['Completed', 'In Progress', 'Pending', 'Overdue'],
                datasets: [{
                    data: [45, 25, 20, 10],
                    backgroundColor: [
                        'hsl(150, 70%, 45%)',
                        'hsl(30, 90%, 55%)',
                        'hsl(220, 70%, 55%)',
                        'hsl(0, 90%, 65%)'
                    ],
                    borderColor: '#fff',
                    borderWidth: 3,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '65%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                family: 'Nunito',
                                size: 12
                            }
                        }
                    }
                }
            }
        });
    }

    // ========================================
    // Animate skill bars on Team page view
    // ========================================
    function animateSkillBars() {
        $('.skill-progress').each(function() {
            const width = $(this).css('width');
            $(this).css('width', '0').animate({ width: width }, 800);
        });
    }

    // Trigger on team page load
    $('[data-page="team"]').on('click', function() {
        setTimeout(animateSkillBars, 500);
    });

    // Initial animation if team page is active
    if ($('#page-team').hasClass('active')) {
        animateSkillBars();
    }
});