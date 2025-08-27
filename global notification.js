// global-notification-service.js
// File ini harus di-include di setiap halaman untuk notifikasi global

class GlobalNotificationService {
    constructor() {
        this.isInitialized = false;
        this.currentUser = null;
        this.tasks = [];
        this.notifications = [];
        this.checkInterval = null;
        this.taskListeners = [];
        this.plannerListeners = [];
        this.lastCheckTime = new Date();
        this.telegramConfig = {
            chatId: null,
            enabled: false,
            botToken: '8476390301:AAENrZyB4MTVITKbuP07NDILbq0LzJIJtjo'
        };
        
        // Bind methods
        this.init = this.init.bind(this);
        this.cleanup = this.cleanup.bind(this);
        this.checkNotifications = this.checkNotifications.bind(this);
        
        // Auto-initialize when Firebase auth is ready
        this.waitForAuth();
    }

    async waitForAuth() {
        // Wait for Firebase auth to be available
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max wait

        const checkAuth = () => {
            if (window.auth && window.db) {
                this.initializeAuth();
                return;
            }
            
            attempts++;
            if (attempts < maxAttempts) {
                setTimeout(checkAuth, 100);
            } else {
                console.error('Firebase auth not available after 5 seconds');
            }
        };

        checkAuth();
    }

    initializeAuth() {
        // Listen for auth state changes
        window.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            if (user && !this.isInitialized) {
                this.init();
            } else if (!user && this.isInitialized) {
                this.cleanup();
            }
        });
    }

    async init() {
        if (this.isInitialized) return;
        
        try {
            console.log('🔔 Initializing Global Notification Service...');
            
            await this.loadTelegramSettings();
            await this.loadTasksAndPlannerItems();
            this.startRealtimeListeners();
            this.startNotificationChecker();
            
            this.isInitialized = true;
            console.log('✅ Global Notification Service initialized');
            
            // Initial notification check
            await this.checkNotifications();
            
        } catch (error) {
            console.error('❌ Error initializing notification service:', error);
        }
    }

    cleanup() {
        console.log('🧹 Cleaning up Global Notification Service...');
        
        // Stop all listeners
        this.taskListeners.forEach(unsubscribe => unsubscribe());
        this.plannerListeners.forEach(unsubscribe => unsubscribe());
        this.taskListeners = [];
        this.plannerListeners = [];

        // Clear interval
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }

        // Reset state
        this.isInitialized = false;
        this.tasks = [];
        this.notifications = [];
    }

    async loadTelegramSettings() {
        if (!this.currentUser) return;

        try {
            const userDoc = await window.db.collection('users').doc(this.currentUser.uid).get();
            if (userDoc.exists) {
                const data = userDoc.data();
                this.telegramConfig.chatId = data.telegram_chat_id || null;
                this.telegramConfig.enabled = data.telegram_enabled || false;
            }
        } catch (error) {
            console.error('Error loading Telegram settings:', error);
        }
    }

    async loadTasksAndPlannerItems() {
        if (!this.currentUser) return;

        try {
            const allItems = [];

            // Load tasks
            const taskQuery = window.db.collection('task')
                .where('user_id', '==', this.currentUser.uid);
            const taskSnapshot = await taskQuery.get();
            
            taskSnapshot.docs.forEach(doc => {
                const data = doc.data();
                allItems.push({
                    id: doc.id,
                    type: 'task',
                    title: data.title,
                    deadline: data.day?.toDate(),
                    is_completed: data.is_completed || false,
                    priority: data.priority,
                    notificationState: data.notificationState || {}
                });
            });

            // Load planner items
            const plannerQuery = window.db.collection('planner')
                .where('user_id', '==', this.currentUser.uid);
            const plannerSnapshot = await plannerQuery.get();
            
            plannerSnapshot.docs.forEach(doc => {
                const data = doc.data();
                let deadline = null;
                if (data.date && data.time) {
                    const dateTimeStr = `${data.date}T${data.time}:00`;
                    deadline = new Date(dateTimeStr);
                }
                allItems.push({
                    id: doc.id,
                    type: 'planner',
                    title: data.title,
                    deadline: deadline,
                    is_completed: data.completed || false,
                    priority: data.priority,
                    category: data.category,
                    notificationState: data.notificationState || {}
                });
            });

            this.tasks = allItems.filter(item => item.deadline && !item.is_completed);
            console.log(`📋 Loaded ${this.tasks.length} active items with deadlines`);

        } catch (error) {
            console.error('Error loading tasks and planner items:', error);
        }
    }

    startRealtimeListeners() {
        // Listen for task changes
        const taskQuery = window.db.collection('task')
            .where('user_id', '==', this.currentUser.uid);

        const taskUnsubscribe = taskQuery.onSnapshot((snapshot) => {
            let hasChanges = false;
            
            snapshot.docChanges().forEach((change) => {
                const data = change.doc.data();
                const taskItem = {
                    id: change.doc.id,
                    type: 'task',
                    title: data.title,
                    deadline: data.day?.toDate(),
                    is_completed: data.is_completed || false,
                    priority: data.priority,
                    notificationState: data.notificationState || {}
                };

                if (change.type === "added" || change.type === "modified") {
                    this.updateTaskInArray(taskItem);
                    hasChanges = true;
                } else if (change.type === "removed") {
                    this.removeTaskFromArray(change.doc.id);
                    hasChanges = true;
                }
            });

            if (hasChanges) {
                // Re-check notifications after changes
                setTimeout(() => this.checkNotifications(), 1000);
            }
        });

        this.taskListeners.push(taskUnsubscribe);

        // Listen for planner changes
        const plannerQuery = window.db.collection('planner')
            .where('user_id', '==', this.currentUser.uid);

        const plannerUnsubscribe = plannerQuery.onSnapshot((snapshot) => {
            let hasChanges = false;
            
            snapshot.docChanges().forEach((change) => {
                const data = change.doc.data();
                let deadline = null;
                if (data.date && data.time) {
                    const dateTimeStr = `${data.date}T${data.time}:00`;
                    deadline = new Date(dateTimeStr);
                }
                
                const plannerItem = {
                    id: change.doc.id,
                    type: 'planner',
                    title: data.title,
                    deadline: deadline,
                    is_completed: data.completed || false,
                    priority: data.priority,
                    category: data.category,
                    notificationState: data.notificationState || {}
                };

                if (change.type === "added" || change.type === "modified") {
                    this.updateTaskInArray(plannerItem);
                    hasChanges = true;
                } else if (change.type === "removed") {
                    this.removeTaskFromArray(change.doc.id);
                    hasChanges = true;
                }
            });

            if (hasChanges) {
                // Re-check notifications after changes
                setTimeout(() => this.checkNotifications(), 1000);
            }
        });

        this.plannerListeners.push(plannerUnsubscribe);
    }

    updateTaskInArray(item) {
        const existingIndex = this.tasks.findIndex(t => t.id === item.id);
        
        // Only include items with deadlines and not completed
        if (item.deadline && !item.is_completed) {
            if (existingIndex !== -1) {
                this.tasks[existingIndex] = item;
            } else {
                this.tasks.push(item);
            }
        } else if (existingIndex !== -1) {
            // Remove if completed or no deadline
            this.tasks.splice(existingIndex, 1);
        }
    }

    removeTaskFromArray(itemId) {
        this.tasks = this.tasks.filter(t => t.id !== itemId);
    }

    startNotificationChecker() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
        }

        // Check every 1 minute
        this.checkInterval = setInterval(() => {
            this.checkNotifications();
        }, 60000);

        console.log('⏰ Notification checker started (1-minute intervals)');
    }

    async checkNotifications() {
        if (!this.currentUser || !this.tasks.length) return;

        const now = new Date();
        console.log(`🔍 Checking notifications for ${this.tasks.length} items at ${now.toLocaleTimeString()}`);

        for (const item of this.tasks) {
            await this.checkItemNotification(item, now);
        }
    }

    async checkItemNotification(item, now) {
        const deadline = item.deadline;
        if (!deadline) return;

        const timeDiff = deadline - now;
        const hoursUntilDeadline = timeDiff / (1000 * 60 * 60);
        const daysUntilDeadline = timeDiff / (1000 * 60 * 60 * 24);
        const minutesUntilDeadline = timeDiff / (1000 * 60);

        const isTask = item.type === 'task';
        const itemType = isTask ? 'tugas' : 'kegiatan';
        const priorityEmoji = this.getPriorityEmoji(item.priority);
        const categoryInfo = item.category ? ` (${item.category})` : '';

        // Default notification state
        const defaultState = {
            notif_3days: false,
            notif_1day: false,
            notif_3hours: false,
            notif_1hour: false,
            notif_15minutes: false,
            notif_expired: false
        };

        let notificationState = { ...defaultState, ...item.notificationState };
        let shouldUpdate = false;

        // 3 Days Before
        if (daysUntilDeadline <= 3 && daysUntilDeadline > 1 && !notificationState.notif_3days) {
            await this.showNotification(
                `⚠️ Peringatan 3 Hari! ${priorityEmoji}`,
                `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} "${item.title}"${categoryInfo} akan berakhir dalam ${Math.ceil(daysUntilDeadline)} hari lagi.`,
                'warning',
                item.id
            );
            notificationState.notif_3days = true;
            shouldUpdate = true;
        }
        // 1 Day Before
        else if (daysUntilDeadline <= 1 && hoursUntilDeadline > 3 && !notificationState.notif_1day) {
            await this.showNotification(
                `🔥 BESOK ${isTask ? 'DEADLINE' : 'JADWAL'}! ${priorityEmoji}`,
                `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} "${item.title}"${categoryInfo} akan ${isTask ? 'berakhir' : 'dimulai'} besok!`,
                'warning',
                item.id
            );
            notificationState.notif_1day = true;
            shouldUpdate = true;
        }
        // 3 Hours Before
        else if (hoursUntilDeadline <= 3 && hoursUntilDeadline > 1 && !notificationState.notif_3hours) {
            await this.showNotification(
                `⚠️ ${isTask ? 'DEADLINE' : 'JADWAL'} MENDEKATI! ${priorityEmoji}`,
                `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} "${item.title}"${categoryInfo} akan ${isTask ? 'berakhir' : 'dimulai'} dalam 3 jam lagi!`,
                'warning',
                item.id
            );
            notificationState.notif_3hours = true;
            shouldUpdate = true;
        }
        // 1 Hour Before
        else if (hoursUntilDeadline <= 1 && minutesUntilDeadline > 15 && !notificationState.notif_1hour) {
            const minutes = Math.floor(minutesUntilDeadline);
            await this.showNotification(
                `🚨 URGENT: ${isTask ? 'DEADLINE' : 'JADWAL'} SANGAT DEKAT! ${priorityEmoji}`,
                `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} "${item.title}"${categoryInfo} akan ${isTask ? 'berakhir' : 'dimulai'} dalam ${minutes} menit lagi!`,
                'urgent',
                item.id
            );
            notificationState.notif_1hour = true;
            shouldUpdate = true;
        }
        // 15 Minutes Before
        else if (minutesUntilDeadline <= 15 && minutesUntilDeadline > 0 && !notificationState.notif_15minutes) {
            const minutes = Math.floor(minutesUntilDeadline);
            await this.showNotification(
                `🔥 ${isTask ? 'DEADLINE' : 'JADWAL'} TINGGAL ${minutes} MENIT! ${priorityEmoji}`,
                `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} "${item.title}"${categoryInfo} akan ${isTask ? 'berakhir' : 'dimulai'} dalam ${minutes} menit lagi! INI PERINGATAN TERAKHIR!`,
                'urgent',
                item.id
            );
            notificationState.notif_15minutes = true;
            shouldUpdate = true;
        }
        // Expired
        else if (timeDiff <= 0 && timeDiff > -3600000 && !notificationState.notif_expired) {
            await this.showNotification(
                `⏰ ${isTask ? 'DEADLINE' : 'JADWAL'} TELAH TIBA! ${priorityEmoji}`,
                `Waktu untuk ${itemType} "${item.title}"${categoryInfo} telah ${isTask ? 'habis' : 'dimulai'}!`,
                'urgent',
                item.id
            );
            notificationState.notif_expired = true;
            shouldUpdate = true;
        }

        // Update Firestore if needed
        if (shouldUpdate) {
            try {
                const collectionName = item.type === 'task' ? 'task' : 'planner';
                await window.db.collection(collectionName).doc(item.id).update({
                    notificationState: notificationState,
                    updated_at: new Date()
                });
                
                // Update local state
                item.notificationState = notificationState;
            } catch (error) {
                console.error('Error updating notification state:', error);
            }
        }
    }

    getPriorityEmoji(priority) {
        const priorityMap = {
            'tinggi': '🔴',
            'high': '🔴',
            'medium': '🟡',
            'sedang': '🟡',
            'rendah': '🟢',
            'low': '🟢'
        };
        return priorityMap[priority?.toLowerCase()] || '⚪';
    }

    async showNotification(title, message, type, taskId) {
        console.log(`🔔 Showing notification: ${title}`);
        
        // Show browser notification popup
        this.showBrowserPopup(title, message, type);
        
        // Send to Telegram if enabled
        if (this.telegramConfig.enabled && this.telegramConfig.chatId) {
            await this.sendTelegramNotification(title, message, type);
        }
        
        // Save to database
        await this.saveNotificationToDatabase(title, message, type, taskId);
        
        // Update notification badge if on notification page
        this.updateNotificationBadge();
    }

    showBrowserPopup(title, message, type) {
        // Create popup element
        const popup = document.createElement('div');
        popup.className = `global-notification-popup type-${type}`;
        popup.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            max-width: 400px;
            padding: 20px;
            border-radius: 12px;
            color: white;
            box-shadow: 0 8px 32px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: 'Inter', sans-serif;
            border-left: 4px solid rgba(255,255,255,0.5);
            animation: slideInRight 0.4s ease;
            cursor: pointer;
            background: ${this.getTypeColor(type)};
        `;

        popup.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 8px; font-size: 16px;">${title}</div>
            <div style="font-size: 14px; opacity: 0.9; line-height: 1.4; margin-bottom: 12px;">${message}</div>
            <div style="font-size: 12px; opacity: 0.7;">${new Date().toLocaleTimeString('id-ID')}</div>
            <div style="position: absolute; top: 8px; right: 12px; cursor: pointer; font-size: 18px; opacity: 0.7; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; border-radius: 50%; transition: all 0.3s ease;" onclick="this.parentElement.remove()">×</div>
        `;

        // Add CSS animation if not already added
        if (!document.getElementById('global-notification-styles')) {
            const style = document.createElement('style');
            style.id = 'global-notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
                .global-notification-popup:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 12px 40px rgba(0,0,0,0.4);
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(popup);

        // Auto remove after delay
        const removeDelay = type === 'urgent' ? 15000 : 8000;
        setTimeout(() => {
            if (popup.parentNode) {
                popup.style.animation = 'slideOutRight 0.4s ease';
                setTimeout(() => {
                    if (popup.parentNode) {
                        popup.parentNode.removeChild(popup);
                    }
                }, 400);
            }
        }, removeDelay);

        // Click to dismiss
        popup.addEventListener('click', () => {
            popup.remove();
        });

        // Play notification sound
        this.playNotificationSound(type);

        // Request browser notification permission and show native notification
        this.showNativeNotification(title, message);
    }

    async showNativeNotification(title, message) {
        if ('Notification' in window) {
            if (Notification.permission === 'granted') {
                new Notification(title, {
                    body: message,
                    icon: '/favicon.ico', // Add your icon path
                    tag: 'automa-notification'
                });
            } else if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    new Notification(title, {
                        body: message,
                        icon: '/favicon.ico',
                        tag: 'automa-notification'
                    });
                }
            }
        }
    }

    playNotificationSound(type) {
        try {
            // Create different sounds for different types
            const context = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(context.destination);

            // Different frequencies for different notification types
            const frequencies = {
                'urgent': 880,   // Higher pitch for urgent
                'warning': 440,  // Medium pitch for warning
                'info': 220      // Lower pitch for info
            };

            oscillator.frequency.value = frequencies[type] || frequencies.info;
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0.1, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.5);

            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.5);
        } catch (error) {
            console.log('Could not play notification sound:', error);
        }
    }

    async sendTelegramNotification(title, message, type) {
        try {
            const typeEmojis = {
                'urgent': '🚨',
                'warning': '⚠️',
                'info': 'ℹ️'
            };

            const emoji = typeEmojis[type] || 'ℹ️';
            const telegramMessage = `${emoji} *${title}*\n\n${message}\n\n📱 Automa System\n📅 ${new Date().toLocaleString('id-ID')}`;

            const response = await fetch(`https://api.telegram.org/bot${this.telegramConfig.botToken}/sendMessage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    chat_id: this.telegramConfig.chatId,
                    text: telegramMessage,
                    parse_mode: 'Markdown',
                    disable_web_page_preview: true
                })
            });

            const data = await response.json();
            if (data.ok) {
                console.log('✅ Telegram notification sent successfully');
            } else {
                console.error('❌ Telegram API error:', data);
            }
        } catch (error) {
            console.error('❌ Error sending Telegram notification:', error);
        }
    }

    async saveNotificationToDatabase(title, message, type, taskId) {
        if (!this.currentUser) return;

        try {
            await window.db.collection('notifications').add({
                user_id: this.currentUser.uid,
                task_id: taskId,
                title: title,
                message: message,
                type: type,
                is_read: false,
                created_at: new Date(),
                updated_at: new Date()
            });
        } catch (error) {
            console.error('Error saving notification to database:', error);
        }
    }

    updateNotificationBadge() {
        // Update notification badge on current page if it exists
        const badge = document.getElementById('notificationCount');
        if (badge) {
            // This will be handled by the notification page's real-time listener
            // Just trigger a refresh if we're on the notification page
            if (window.notificationManager && window.notificationManager.loadNotifications) {
                window.notificationManager.loadNotifications();
            }
        }
    }

    getTypeColor(type) {
        const colors = {
            'urgent': '#e74c3c',
            'warning': '#f39c12',
            'info': '#2c2f48',
            'success': '#27ae60'
        };
        return colors[type] || colors.info;
    }
}

// Initialize global notification service
window.globalNotificationService = new GlobalNotificationService();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.globalNotificationService) {
        window.globalNotificationService.cleanup();
    }
});