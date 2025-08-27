import { db, auth } from './firebase.js';
import { collection, addDoc, Timestamp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { query, where, getDocs, doc, deleteDoc, updateDoc, getDoc } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// Global variables
let sidebarOpen = true;
let currentUser = null;
let currentUserData = null;

// === Sidebar Toggle ===
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    if (sidebarOpen) {
        sidebar.classList.add('collapsed');
        mainContent.classList.add('sidebar-collapsed');
        sidebarOpen = false;
    } else {
        sidebar.classList.remove('collapsed');
        mainContent.classList.remove('sidebar-collapsed');
        sidebarOpen = true;
    }
}

// === Profile Dropdown ===
const profileIcon = document.getElementById('profileIcon');
const profileWrapper = document.querySelector('.profile-wrapper');

if (profileIcon) {
    profileIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        profileWrapper?.classList.toggle('active');
    });
}

window.addEventListener('click', (e) => {
    if (profileWrapper && !profileWrapper.contains(e.target)) {
        profileWrapper.classList.remove('active');
    }
});

// === Firebase Authentication & Profile UI Update ===
onAuthStateChanged(auth, async (user) => {
    currentUser = user;

    // Cek apakah ada element user-name di halaman ini
    const nameElement = document.getElementById("user-name");
    if (nameElement) {
        if (user) {
            try {
                const userRef = doc(db, "user", user.uid);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                    currentUserData = userSnap.data();
                    nameElement.textContent = currentUserData.nama || currentUserData.username || user.displayName || user.email;
                } else {
                    nameElement.textContent = user.displayName || user.email;
                }
            } catch (error) {
                console.error("⚠️ Error fetching user data:", error);
                nameElement.textContent = user.displayName || user.email;
            }
        } else {
            nameElement.textContent = "Pengguna";
        }
    }

    // Load tasks when user is authenticated
    if (window.taskManager) {
        window.taskManager.currentUser = user;
        if (user) {
            await window.taskManager.loadTasksFromFirestore();
        } else {
            window.taskManager.tasks = [];
            window.taskManager.renderTasks();
            window.taskManager.updateStats();
            window.taskManager.renderHistory();
        }
    }

    updateProfileDropdown();
});

// === Update Profile Dropdown ===
function updateProfileDropdown() {
    const profileDropdown = document.querySelector('.dropdown-menu');
    if (!profileDropdown) return;

    if (currentUser) {
        profileDropdown.innerHTML = `
            <a href="editprofil.html">
                <i class="fas fa-user-edit"></i> Ubah Profil
            </a>
            <a href="index.html" id="logoutBtn">
                <i class="fas fa-sign-out-alt"></i> Keluar
            </a>
        `;
        document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
    } else {
        profileDropdown.innerHTML = `
            <a href="login.html">
                <i class="fa-regular fa-user"></i> Daftar/Masuk
            </a>
        `;
    }
}

// === Logout Handler ===
async function handleLogout(e) {
    e.preventDefault();
    if (!confirm('Yakin ingin logout?')) return;

    try {
        await signOut(auth);
        currentUser = null;
        currentUserData = null;
        localStorage.removeItem('redirectAfterLogin');

        const nameElement = document.getElementById("user-name");
        if (nameElement) nameElement.textContent = "Pengguna";
        updateProfileDropdown();
    } catch (error) {
        console.error('Gagal logout:', error);
    }
}

// === Task Manager Class ===
class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.editingTaskId = null;
        this.currentUser = null;
    }

    async loadTasksFromFirestore() {
        if (!this.currentUser) {
            this.tasks = [];
            this.renderTasks();
            this.updateStats();
            this.renderHistory();
            return;
        }

        try {
            // Load tasks
            const taskQuery = query(
                collection(db, "task"),
                where("user_id", "==", this.currentUser.uid)
            );
            const taskSnapshot = await getDocs(taskQuery);

            // Load planner events yang terkait dengan tasks
            const plannerQuery = query(
                collection(db, "planner"),
                where("user_id", "==", this.currentUser.uid),
                where("task_id", "!=", null) // hanya planner yang punya task_id
            );
            const plannerSnapshot = await getDocs(plannerQuery);

            // Buat map untuk planner data
            const plannerMap = {};
            plannerSnapshot.docs.forEach(doc => {
                const data = doc.data();
                plannerMap[data.task_id] = {
                    id: doc.id,
                    ...data
                };
            });

            // Gabungkan data task dengan planner
            this.tasks = taskSnapshot.docs.map(doc => {
                const taskData = doc.data();
                const plannerData = plannerMap[doc.id]; // cari planner berdasarkan task_id
                
                return {
                    id: doc.id,
                    title: taskData.title,
                    description: taskData.desc,
                    priority: taskData.priority || 'medium',
                    dueDate: taskData.day?.toDate().toISOString() || null,
                    time: taskData.time || null,
                    completed: taskData.is_completed,
                    createdAt: taskData.created_at?.toDate().toISOString() || '',
                    updatedAt: taskData.updated_at?.toDate().toISOString() || '',
                    completedAt: taskData.completed_at?.toDate().toISOString() || null,
                    planner_event_id: taskData.planner_event_id || null,
                    
                    // Tambahkan data dari planner jika ada
                    plannerData: plannerData ? {
                        id: plannerData.id,
                        completed: plannerData.completed,
                        date: plannerData.date,
                        time: plannerData.time,
                        category: plannerData.category,
                        updatedAt: plannerData.updated_at?.toDate().toISOString()
                    } : null
                };
            });
            
            this.saveToStorage();
            this.renderTasks();
            this.updateStats();
            this.renderHistory();
        } catch (error) {
            console.error("Gagal memuat task dari Firestore:", error);
        }
    }

    init() {
        this.setupEventListeners();
        this.loadFromStorage();
        this.renderTasks();
        this.updateStats();
        this.renderHistory();
        
        // Set current user from auth state
        this.currentUser = auth.currentUser;
        if (this.currentUser) {
        this.setupPlannerTaskSync();
    }
    }

    loadFromStorage() {
        const stored = localStorage.getItem('tasks');
        if (stored) {
            this.tasks = JSON.parse(stored);
        }
    }

    setupPlannerTaskSync() {
    if (!this.currentUser) return;

    // Clear existing listeners
    if (this.plannerListeners) {
        this.plannerListeners.forEach(unsubscribe => unsubscribe());
    }
    this.plannerListeners = [];

    // Import yang diperlukan sudah ada di atas file
    const plannerQuery = query(
        collection(db, "planner"),
        where("user_id", "==", this.currentUser.uid),
        where("task_id", "!=", null)
    );

    const unsubscribePlanner = onSnapshot(plannerQuery, (querySnapshot) => {
        querySnapshot.docChanges().forEach((change) => {
            if (change.type === "modified") {
                const plannerData = change.doc.data();
                const taskId = plannerData.task_id;
                const isCompleted = plannerData.completed;

                // Update task lokal berdasarkan perubahan planner
                const task = this.tasks.find(t => t.id === taskId);
                if (task) {
                    task.completed = isCompleted;
                    if (task.plannerData) {
                        task.plannerData.completed = isCompleted;
                        task.plannerData.updatedAt = new Date().toISOString();
                    }
                    
                    // Update tampilan tanpa save ke Firestore
                    this.saveToStorage();
                    this.renderTasks();
                    this.updateStats();
                    this.renderHistory();
                }
            }
        });
    });

    this.plannerListeners = this.plannerListeners || [];
    this.plannerListeners.push(unsubscribePlanner);
}


    setupEventListeners() {
        // Add Task Button
        const addTaskBtn = document.getElementById('addTaskBtn');
        if (addTaskBtn) {
            addTaskBtn.addEventListener('click', () => {
                if (!this.currentUser) {
                    showNotification("Harap masuk untuk menambah tugas baru.");
                    return;
                }
                this.openModal();
            });
        }

        // Modal close buttons
        const closeModalBtn = document.getElementById('closeModal');
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.closeModal());
        }

        const cancelBtn = document.getElementById('cancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeModal());
        }

        // Search input
        const searchInput = document.querySelector('.top-icons input[type="text"]');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchTasks(e.target.value));
        }

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelector('.filter-btn.active')?.classList.remove('active');
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        // Modal backdrop click
        const taskModal = document.getElementById('taskModal');
        if (taskModal) {
            taskModal.addEventListener('click', (e) => {
                if (e.target.id === 'taskModal') {
                    this.closeModal();
                }
            });
        }

        // Task form submission
        const taskForm = document.getElementById('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.saveTask();
            });
        }

        // Sidebar toggle
        const toggleBtn = document.getElementById('toggleBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', toggleSidebar);
        }
    }

    openModal(taskId = null) {
        if (!this.currentUser) {
            showNotification("Harap masuk untuk menambah tugas baru.");
            return;
        }
    
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        
        if (!modal || !modalTitle) {
            console.error('Modal elements not found');
            return;
        }
        
        if (taskId) {
            this.editingTaskId = taskId;
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                modalTitle.textContent = 'Edit Task';
                document.getElementById('taskTitle').value = task.title;
                document.getElementById('taskDescription').value = task.description || '';
                document.getElementById('taskPriority').value = task.priority;
                document.getElementById('taskDueDate').value = task.dueDate ? task.dueDate.split('T')[0] : '';
                document.getElementById('eventTime').value = task.time || ''; // FIX: Atur nilai input time
            }
        } else {
            this.editingTaskId = null;
            modalTitle.textContent = 'Add New Task';
            document.getElementById('taskForm').reset();
        }
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        const modal = document.getElementById('taskModal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
            this.editingTaskId = null;
            document.getElementById('taskForm')?.reset();
        }
    }

    async saveTask() {
        const title = document.getElementById('taskTitle')?.value.trim();
        const description = document.getElementById('taskDescription')?.value.trim();
        const priority = document.getElementById('taskPriority')?.value;
        const dueDate = document.getElementById('taskDueDate')?.value;
        const time = document.getElementById('eventTime')?.value;

        if (!title) {
            alert('Please enter a task title');
            return;
        }

        if (!this.currentUser) {
            alert('User not logged in');
            return;
        }
        
        let dueDateTime = null;
        if (dueDate && time) {
            dueDateTime = new Date(`${dueDate}T${time}:00`);
        } else if (dueDate) { // Handle case where time is not provided
            dueDateTime = new Date(dueDate);
        }

        try {
            if (this.editingTaskId) {
                // Edit mode
                const taskDataForFirestore = {
                    title,
                    desc: description,
                    priority,
                    day: dueDateTime ? Timestamp.fromDate(dueDateTime) : null,
                    time: time || null, // FIX: Tambahkan field time saat mengedit
                    user_id: this.currentUser.uid,
                    updated_at: Timestamp.now(),
                };

                const taskRef = doc(db, 'task', this.editingTaskId);
                await updateDoc(taskRef, taskDataForFirestore);

                // Update planner if exists
                const task = this.tasks.find(t => t.id === this.editingTaskId);
                if (task?.planner_event_id) {
                    const plannerRef = doc(db, 'planner', task.planner_event_id);
                    await updateDoc(plannerRef, {
                        title,
                        description,
                        category: 'Tugas',
                        priority,
                        date: dueDate, // FIX: Gunakan string dueDate
                        time: time || null, // FIX: Tambahkan time
                        updated_at: Timestamp.now(),
                    });
                }

                // Update local task
                const index = this.tasks.findIndex(t => t.id === this.editingTaskId);
                if (index !== -1) {
                    this.tasks[index] = {
                        ...this.tasks[index],
                        title,
                        description,
                        priority,
                        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
                        time: time || null, // FIX: Tambahkan field time di array lokal
                        updatedAt: new Date().toISOString()
                    };
                }
            } else {
                // Add mode
                const taskDataForFirestore = {
                    title,
                    desc: description,
                    priority,
                    day: dueDate ? Timestamp.fromDate(dueDateTime) : null,
                    time: time || null, // FIX: Tambahkan field time saat menambah
                    user_id: this.currentUser.uid,
                    is_completed: false,
                    created_at: Timestamp.now(),
                    updated_at: Timestamp.now(),
                    planner_event_id: null,
                };

                const taskRef = await addDoc(collection(db, 'task'), taskDataForFirestore);

                // Create planner event
                let plannerEventId = null;
                if (dueDate) {
                    const eventDataForPlanner = {
                        title,
                        description,
                        category: 'Tugas',
                        priority,
                        date: dueDate,
                        time: time || null, // FIX: Tambahkan time
                        completed: false,
                        user_id: this.currentUser.uid,
                        task_id: taskRef.id,
                        created_at: Timestamp.now(),
                        updated_at: Timestamp.now(),
                    };

                    const plannerRef = await addDoc(collection(db, 'planner'), eventDataForPlanner);
                    plannerEventId = plannerRef.id;
                    await updateDoc(taskRef, { planner_event_id: plannerEventId });
                }

                // Add to local tasks
                const newTask = {
                    id: taskRef.id,
                    title,
                    description,
                    priority,
                    dueDate: dueDate ? new Date(dueDate).toISOString() : null,
                    time: time || null, // FIX: Tambahkan field time di array lokal
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    completedAt: null,
                    planner_event_id: plannerEventId
                };

                this.tasks.push(newTask);
            }

            this.saveToStorage();
            this.renderTasks();
            this.updateStats();
            this.renderHistory();
            this.closeModal();

        } catch (error) {
            console.error('Error saving task:', error);
            showNotification('Gagal menyimpan tugas. Silakan coba lagi.', 'error');
        }
    }

    async deleteTask(taskId) {
        if (!this.currentUser) {
            alert("Anda belum login.");
            return;
        }

        if (confirm('Apakah kamu yakin ingin menghapus task ini?')) {
            try {
                const task = this.tasks.find(t => t.id === taskId);

                // Delete from Firestore
                await deleteDoc(doc(db, "task", taskId));

                // Delete planner event if exists
                if (task?.planner_event_id) {
                    await deleteDoc(doc(db, "planner", task.planner_event_id));
                }

                // Remove from local tasks
                this.tasks = this.tasks.filter(t => t.id !== taskId);
                this.saveToStorage();
                this.renderTasks();
                this.updateStats();
                this.renderHistory();
            } catch (error) {
                console.error("Gagal menghapus task:", error);
                alert("Terjadi kesalahan saat menghapus task.");
            }
        }
    }

    async toggleTaskComplete(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task || !this.currentUser) return;

        const wasCompleted = task.completed;
        task.completed = !task.completed;
        task.updatedAt = new Date().toISOString();
        
        if (task.completed && !wasCompleted) {
            task.completedAt = new Date().toISOString();
        } else if (!task.completed && wasCompleted) {
            task.completedAt = null;
        }

        try {
            // Update task di Firestore
            const taskRef = doc(db, "task", taskId);
            await updateDoc(taskRef, {
                is_completed: task.completed,
                completed_at: task.completed ? Timestamp.now() : null,
                updated_at: Timestamp.now()
            });

            // Update planner jika ada
            if (task.planner_event_id) {
                const plannerRef = doc(db, "planner", task.planner_event_id);
                await updateDoc(plannerRef, {
                    completed: task.completed,
                    updated_at: Timestamp.now()
                });
            }

            // Update plannerData lokal jika ada
            if (task.plannerData) {
                task.plannerData.completed = task.completed;
                task.plannerData.updatedAt = new Date().toISOString();
            }

            this.saveToStorage();
            this.renderTasks();
            this.updateStats();
            this.renderHistory();
        } catch (error) {
            console.error("Gagal update Firestore:", error);
            // Revert local changes if Firestore update fails
            task.completed = wasCompleted;
            task.completedAt = wasCompleted ? task.completedAt : null;
        }
    }


    saveToStorage() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    getFilteredTasks(searchQuery = '') {
    let filteredTasks = [...this.tasks];

    switch (this.currentFilter) {
        case 'pending':
            filteredTasks = filteredTasks.filter(task => !task.completed);
            break;
        case 'completed':
            filteredTasks = filteredTasks.filter(task => task.completed);
            break;
        case 'low': // Perbaikan: Menyesuaikan filter dengan case 'low'
            filteredTasks = filteredTasks.filter(task => task.priority === 'low' && !task.completed);
            break;
        case 'medium':
            filteredTasks = filteredTasks.filter(task => task.priority === 'medium' && !task.completed);
            break;
        case 'high': // Perbaikan: Menyesuaikan filter dengan case 'high'
            filteredTasks = filteredTasks.filter(task => task.priority === 'high' && !task.completed);
            break;
        case 'all':
        default:
            filteredTasks = filteredTasks.filter(task => !task.completed);
            break;
    }

    if (searchQuery) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }
    
    // Sort by priority then by due date
    const priorityOrder = { 'high': 1, 'medium': 2, 'low': 3 };
    filteredTasks.forEach(t => {
        if (!t.priority || !priorityOrder[t.priority]) {
            t.priority = 'medium';
        }
    });
    filteredTasks.sort((a, b) => {
        const priorityA = priorityOrder[a.priority] || 4;
        const priorityB = priorityOrder[b.priority] || 4;
        
        if (priorityA !== priorityB) {
            return priorityA - priorityB;
        }

        const dateA = a.dueDate ? new Date(a.dueDate) : null;
        const dateB = b.dueDate ? new Date(b.dueDate) : null;
        
        if (dateA && dateB) return dateA - dateB;
        if (dateA) return -1;
        if (dateB) return 1;
        return 0;
    });

    return filteredTasks;
}

    getCompletedTasks() {
        return this.tasks
            .filter(task => task.completed)
            .sort((a, b) => {
                const dateA = new Date(a.completedAt || a.updatedAt);
                const dateB = new Date(b.completedAt || b.updatedAt);
                return dateB - dateA;
            })
            .slice(0, 10); // Batasi maksimal 10 history terakhir
    }

    searchTasks(query) {
        this.renderTasks(query);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('id-ID');
    }

    formatDateTime(dateString, timeString) {
        if (!dateString) return '';
        if (timeString) {
            const date = new Date(`${dateString.split('T')[0]}T${timeString}:00`);
            return date.toLocaleString('id-ID', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } else {
            const date = new Date(dateString);
            return date.toLocaleString('id-ID', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            });
        }
    }

    renderTasks(searchQuery = '') {
        const taskList = document.getElementById('taskList');
        if (!taskList) return;

        const filteredTasks = this.getFilteredTasks(searchQuery);

        if (filteredTasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state" id="emptyState">
                    <div class="empty-state-icon">
                        <i class="fas fa-tasks"></i>
                    </div>
                    <div class="empty-state-text">Tidak ada tugas</div>
                    <div class="empty-state-subtext">Klik tombol "Tambah Tugas" untuk membuat tugas baru</div>
                </div>
            `;
            return;
        }

        taskList.innerHTML = '';

        filteredTasks.forEach(task => {
            const taskItem = document.createElement('div');
            taskItem.className = `task-item ${task.completed ? 'task-completed' : ''}`;
            
            // Cek status completed dari planner jika ada
            const isCompleted = task.plannerData ? task.plannerData.completed : task.completed;
            const statusIcon = isCompleted ? 'fa-circle' : '';
            const statusText = isCompleted ? '' : '';
            
            taskItem.innerHTML = `
                <div class="task-header">
                            <div class="task-title">${this.escapeHtml(task.title)}</div>
                            ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                            ${task.plannerData ? `<div class="task-planner-info">
                            <span class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
                            </div>` : ''}
                        </div>
                    </div>
                        <div class="task-meta">
                            ${task.dueDate ? `<span><i class="fas fa-calendar"></i> ${this.formatDateTime(task.dueDate, task.time)}</span>` : ''}
                            ${task.plannerData && task.plannerData.date ? `<span><i class="fas fa-clock"></i>  ${task.plannerData.time || ''}</span>` : ''}
                        </div>
                        <div class="task-actions">
                        <button class="btn-complete ${isCompleted ? 'completed' : ''}" 
                                onclick="taskManager.toggleTaskComplete('${task.id}')">
                             ✓ Selesai${statusText}
                        </button>  
                            <button class="btn-edit" onclick="taskManager.openModal('${task.id}')">
                                <i class="fas fa-edit"></i> Ubah
                            </button>
                            <button class="btn-delete" onclick="taskManager.deleteTask('${task.id}')">
                                <i class="fas fa-trash-alt"></i> Hapus
                    </div>
                </div>
            `;
            taskList.appendChild(taskItem);
        });
    }



    renderHistory() {
        const historyList = document.getElementById('historyList');
        const historyCount = document.getElementById('historyCount');
        
        if (!historyList || !historyCount) return;
        
        const completedTasks = this.getCompletedTasks();

        historyCount.textContent = completedTasks.length;

        if (completedTasks.length === 0) {
            historyList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-history"></i>
                    </div>
                    <div class="empty-state-text">Belum ada riwayat</div>
                    <div class="empty-state-subtext">Tugas yang sudah selesai akan muncul di sini</div>
                </div>
            `;
            return;
        }

        historyList.innerHTML = '';

        completedTasks.forEach(task => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            
            historyItem.innerHTML = `
                <i class="fas fa-check-circle history-checkbox"></i>
                <div class="history-content">
                    <div class="history-title">${this.escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="history-description">${this.escapeHtml(task.description)}</div>` : ''}
                    <div class="history-meta">
                        <span class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
                        ${task.dueDate ? `<span><i class="fas fa-calendar"></i> ${this.formatDate(task.dueDate)}</span>` : ''}
                        <span class="history-completed-date">
                            ✓ Selesai ${this.formatDateTime(task.completedAt || task.updatedAt)}
                        </span>
                    </div>
                </div>
            `;
            historyList.appendChild(historyItem);
        });
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const highPriority = this.tasks.filter(t => t.priority === 'high' && !t.completed).length;

        const totalEl = document.getElementById('totalTasks');
        const completedEl = document.getElementById('completedTasks');
        const pendingEl = document.getElementById('pendingTasks');
        const highPriorityEl = document.getElementById('highPriorityTasks');

        if (totalEl) totalEl.textContent = total;
        if (completedEl) completedEl.textContent = completed;
        if (pendingEl) pendingEl.textContent = pending;
        if (highPriorityEl) highPriorityEl.textContent = highPriority;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize TaskManager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
    taskManager.init();
});

function showNotification(message, type = 'info') {
    try {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#2c2f48' : type === 'error' ? '#f44336' : type === 'warning' ? '#ff9800' : '#2c2f48'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 10000;
            font-weight: 500;
            max-width: 300px;
            word-wrap: break-word;
            animation: slideInRight 0.3s ease;
        `;
        
        if (!document.querySelector('#notificationStyles')) {
            const style = document.createElement('style');
            style.id = 'notificationStyles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    } catch (error) {
        console.error('❌ Error showing notification:', error);
    }
}
// Tambahkan di akhir file task.js, setelah initialize TaskManager



// Event listener untuk mendeteksi perubahan dari planner
window.addEventListener('plannerTaskCompleted', (event) => {
    const { taskId, isCompleted } = event.detail;
    
    if (window.taskManager) {
        const taskIndex = window.taskManager.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            const task = window.taskManager.tasks[taskIndex];
            task.completed = isCompleted;
            task.updatedAt = new Date().toISOString();
            task.completedAt = isCompleted ? new Date().toISOString() : null;
            
            window.taskManager.saveToStorage();
            window.taskManager.renderTasks();
            window.taskManager.updateStats();
            window.taskManager.renderHistory();
        }
    }
});