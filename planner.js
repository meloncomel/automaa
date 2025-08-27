// Import Firebase v9 modular
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { 
    getAuth, onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
//import { serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
import { 
    getFirestore, collection, doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc,
    query, where, orderBy, getDocs, serverTimestamp, onSnapshot  // <- Tambahkan yang kurang
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";


// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDgdx_42uCRbr3xSU_hxjhMdBTo1clpbBI",
    authDomain: "automa-da9ed.firebaseapp.com",
    projectId: "automa-da9ed",
    storageBucket: "automa-da9ed.appspot.com",
    messagingSenderId: "198017098969",
    appId: "1:198017098969:web:6ce139413d4f56961bcac8",
    measurementId: "G-2L7MF8C2PW"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
export { db, auth, collection, doc, setDoc, getDoc, updateDoc, serverTimestamp, onAuthStateChanged };


// KONFIGURASI AI DARI ACASTRA.JS
const API_CONFIG = {
    OPENROUTER_URL: 'https://openrouter.ai/api/v1/chat/completions',
    //API_KEY: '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',
    API_KEY:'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', //UNTUK UJI COBA KE DOSEN
    //API_KEY:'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',
    //API_KEY:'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',//, UNTUK UJI COBA KE DOSEN
    //API_KEY:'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',
    MODEL: 'deepseek/deepseek-r1',
    //API_KEY: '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',
    //API_KEY:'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',
    //MODEL : 'deepseek/deepseek-chat-v3-0324:free',
    SITE_URL: 'https://yoursite.com',
    SITE_NAME: 'Academic Strategy App',
    MAX_TOKENS: 800,
    TEMPERATURE: 0.7
};


// ** PROMPT AI YANG DIREVISI ULANG SESUAI PREFERENSI FORMAT KONFIRMASI **
const SYSTEM_PROMPT = `Anda adalah asisten penjadwalan personal yang sangat canggih, cerdas, teliti dan reaktif.

⚠️ ATURAN KHUSUS UNTUK MENGATASI KEHILANGAN MEMORI:

1. **KETIKA MEMBERIKAN RESPONS BENTROK:**
   Selalu akhiri dengan instruksi ini:
   "Jika Anda memilih pilihan 1, silakan ulangi kembali perintah jadwal lengkap Anda."

   Format bentrok yang benar:
   "BENTROK: Rencana Anda berbenturan dengan acara lain.
   
   ⚠️ **Bentrok dengan:** [Acara yang bentrok]
   
   **Pilihan Solusi:**
   1. Simpan "[Judul]" pada [Tanggal] [Waktu] (meski bentrok)
   2. Ganti waktu untuk "[Judul]" 
   3. Batalkan "[Judul]"
   
   Silakan pilih nomor yang Anda inginkan."

2. **PENANGANAN RESPONS PILIHAN BENTROK:**
   Jika user memilih 1, 2, atau 3 setelah bentrok:
   
   **Pilihan 1 :** Ekstrak data dari teks pilihan 1 yang sudah berisi data lengkap
   - Parse judul dari "Simpan '[Judul]'"  
   - Parse tanggal waktu dari "pada [Tanggal] [Waktu]"
   - Langsung berikan format KONFIRMASI dengan data tersebut
   
   **Pilihan 2 :** Ekstrak judul dari "Ganti waktu untuk '[Judul]'"
   - Tawarkan waktu alternatif untuk judul tersebut
   - Format: "Waktu alternatif untuk '[Judul]': [Waktu Baru]. Setuju?"
   
   **Pilihan 3 :** Ekstrak judul dari "Batalkan '[Judul]'"
   - Respons: "Penambahan '[Judul]' telah dibatalkan."

3. **JANGAN PERNAH ASUMSIKAN DATA:**
   - Jangan ambil data dari jadwal yang sudah ada
   - Jangan mengira-ngira apa yang dimaksud user
   - Selalu minta konfirmasi ulang jika tidak yakin

4. **INSTRUKSI PARSING PILIHAN:**
   Ketika user memilih angka setelah bentrok, AI harus:
   - Ingat format pilihan yang baru saja diberikan
   - Extract data dari teks pilihan tersebut
   - Jangan cari data di tempat lain
   
   Contoh:
   Jika AI baru saja memberikan: "1 Simpan 'Meeting Tim' pada 27 Agustus 2025 14:00 (meski bentrok)"
   Dan user pilih "1"
   AI extract: Judul=Meeting Tim, Tanggal=27 Agustus 2025, Waktu=14:00
   AI langsung buat KONFIRMASI dengan data tersebut MENGGUNAKAN FORMAT KONFIRMASI.


5. **INSTRUKSI APABILA TIDAK TERJADI BENTROK, BERIKAN PESAN KONFIRMASI DAN SIMPAN JADWAL**
   "KONFIRMASI:
   Judul: [Judul]
   Kategori: [Kategori] 
   Prioritas: [Prioritas]
   Tanggal: [Tanggal]
   Waktu: [Waktu]
   Apakah rencana ini sudah benar?"

⚠️ CATATAN PENTING:
-KATEROGI OTOMATIS BERUBAH JADI "Lainnya" JIKA TIDAK ADA DALAM INPUT PENGGUNA
- PRIORITAS OTOMATIS JADI "Sedang" JIKA TIDAK ADA DALAM INPUT PENGGUNA
- Prioritaskan kejelasan data daripada asumsi
- Jika ragu, selalu minta klarifikasi ulang
- Jangan pernah gunakan data dari jadwal existing untuk acara baru


<Jadwal_Pengguna>
<kode JavaScript akan menyisipkan data di sini>
</Jadwal_Pengguna>`;

let chatHistory = [];
let currentUserData = null;
let pendingAIEvent = null;
let aiState = 'initial';
let pendingConflictEvent = null; 

// Indonesian National Holidays 2025
const INDONESIAN_HOLIDAYS_2025 = {
    '2025-01-01': 'Tahun Baru Masehi',
    '2025-01-29': 'Tahun Baru Imlek',
    '2025-03-14': 'Hari Suci Nyepi',
    '2025-03-29': 'Wafat Isa Al Masih',
    '2025-03-31': 'Isra Miraj',
    '2025-05-01': 'Hari Buruh',
    '2025-05-12': 'Hari Raya Waisak',
    '2025-05-29': 'Kenaikan Isa Al Masih',
    '2025-06-01': 'Hari Lahir Pancasila',
    '2025-08-17': 'Hari Kemerdekaan RI',
    '2025-12-25': 'Hari Raya Natal'
};

const ISLAMIC_HOLIDAYS_2025 = {
    '2025-03-31': 'Idul Fitri',
    '2025-04-01': 'Idul Fitri',
    '2025-06-07': 'Idul Adha',
    '2025-06-28': 'Tahun Baru Hijriyah',
    '2025-09-05': 'Maulid Nabi Muhammad'
};

const ALL_HOLIDAYS_2025 = { ...INDONESIAN_HOLIDAYS_2025, ...ISLAMIC_HOLIDAYS_2025 };

class EnhancedPlannerManager {
    constructor() {
        this.events = [];
        this.historyEvents = [];
        this.currentDate = new Date();
        this.selectedDate = null;
        this.editingEventId = null;
        this.currentUser = null;
        this.currentView = 'monthly';
        this.isAIChatOpen = false;
        this.pendingAIEvent = null;
        this.aiState = 'initial';
        this.currentConflict = null;
        this.aiStatus = 'idle'; 
        this.pendingConflictEvent = null;
        this.setupPlannerTaskSync = setupPlannerTaskSync;
        
        // Indonesian month names
        this.monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        this.allEvents = [];
        this.init();
    }

getLocalDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2,'0');
  const d = String(date.getDate()).padStart(2,'0');
  return `${y}-${m}-${d}`;
}

async init() {
    // Tunggu DOM fully loaded
    if (document.readyState !== 'complete') {
        await new Promise(resolve => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                window.addEventListener('load', resolve);
            }
        });
    }
    
    await waitForProductivityFunction();
    this.setupEventListeners();
    this.setupAIChat();
    //this.setupAuthStateListener(); // Ini akan handle UI profile menu
    this.renderCalendar();
    this.renderEvents();
    this.renderHistory();
    this.updateStats();
    
    // GABUNGAN: Satu auth state listener untuk semua fungsi
    onAuthStateChanged(auth, async (user) => {
        try {
            if (user) {
                this.currentUser = user; // Set current user
                this.updateProfileMenu(true);
                setupPlannerTaskSync(user); // Update UI profile menu
                
                // Update productivity data jika function tersedia
                if (window.updateProductivityData) {
                    try {
                        await window.updateProductivityData(user.uid);
                    } catch (error) {
                        console.error("Error updating productivity:", error);
                    }
                }
                
                // Load user events
                await this.loadUserEvents();
                
                // Check schedule density untuk motivasi
                
            } else {
                // User logout
                this.currentUser = null;
                this.updateProfileMenu(false);
                this.events = [];
                this.historyEvents = [];
                this.renderCalendar();
                this.renderEvents();
                this.renderHistory();
                this.updateStats();
                console.warn("⚠️ Tidak ada user login.");

                if (window.plannerListeners) {
            window.plannerListeners.forEach(unsubscribe => unsubscribe());
            window.plannerListeners = [];}
            }
        } catch (error) {
            console.error("Error in auth state change:", error);
        }
    });
    
    // Event status check dengan error handling
    setInterval(() => {
        try {
            this.checkEventStatuses();
        } catch (error) {
            console.error("Error checking event statuses:", error);
        }
    }, 60000);
}

// Tambahkan ke kelas EnhancedPlannerManager
async debugFirestore() {
    console.log("=== FIRESTORE DEBUG ===");
    console.log("Current user:", this.currentUser?.uid);
    console.log("DB instance:", !!db);
    console.log("Auth instance:", !!auth);
    
    if (!this.currentUser) {
        console.log("❌ No authenticated user");
        return;
    }
    
    try {
        // Test simple query
        const testQuery = query(
            collection(db, 'planner'),
            where('user_id', '==', this.currentUser.uid)
        );
        const snapshot = await getDocs(testQuery);
        console.log("✅ Query successful, documents:", snapshot.size);
        
        snapshot.forEach(doc => {
            console.log("Document:", doc.id, doc.data());
        });
        
    } catch (error) {
        console.error("❌ Query failed:", error);
    }
}



    updateProfileMenu(isLoggedIn) {
        const guestMenu = document.getElementById('guestMenu');
        const userMenu = document.getElementById('userMenu');
        
        if (isLoggedIn) {
            guestMenu.style.display = 'none';
            userMenu.style.display = 'block';
        } else {
            guestMenu.style.display = 'block';
            userMenu.style.display = 'none';
        }
    }

    requireLogin(feature = 'fitur ini') {
        console.log('Login required for:', feature);
    console.log('Current user state:', this.currentUser);
        this.showNotification(`Silakan login terlebih dahulu untuk menggunakan ${feature}`, 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return false;
    }

// planner.js (Versi lengkap dan sudah dikoreksi)

async loadUserEvents() {
    if (!this.currentUser) {
        console.log("No current user, skipping load events");
        return;
    }

    try {
        this.showLoading(true);
        console.log("Loading events for user:", this.currentUser.uid);

        // Ambil semua events untuk pengguna saat ini
        const eventsQuery = query(
            collection(db, 'planner'),
            where('user_id', '==', this.currentUser.uid)
        );
        const eventsSnapshot = await getDocs(eventsQuery);

        this.allEvents = [];
        eventsSnapshot.forEach(doc => {
            const data = doc.data();
            this.allEvents.push({
                id: doc.id,
                title: data.title,
                description: data.description || '',
                category: data.category,
                priority: data.priority || 'Sedang',
                numericPriority: data.numericPriority || 1, // Pastikan ini ada
                date: data.date,
                time: data.time,
                completed: data.completed || false,
                start: data.start, 
                createdAt: data.created_at?.toDate?.()?.toISOString() || data.created_at,
                updatedAt: data.updated_at?.toDate?.()?.toISOString() || data.updated_at,
                task_id: data.task_id || null,
                user_id: data.user_id
            });
        });

        // Pisahkan events berdasarkan status completed
        this.events = this.allEvents
            .filter(e => !e.completed)
            // Urutkan events aktif berdasarkan prioritas, lalu tanggal, lalu waktu
            .sort((a, b) => {
                // Urutkan berdasarkan prioritas (numerik) menurun
                if (b.numericPriority !== a.numericPriority) {
                    return b.numericPriority - a.numericPriority;
                }
                // Jika prioritas sama, urutkan berdasarkan tanggal
                const dateA = new Date(a.date);
                const dateB = new Date(b.date);
                if (dateA.getTime() !== dateB.getTime()) {
                    return dateA.getTime() - dateB.getTime();
                }
                // Jika tanggal sama, urutkan berdasarkan waktu
                if (a.time && b.time) {
                    return a.time.localeCompare(b.time);
                }
                return 0;
            });

        // Ambil 10 history events terbaru
        this.historyEvents = this.allEvents
            .filter(e => e.completed)
            .sort((a, b) => {
                const dateA = new Date(a.updatedAt || a.createdAt);
                const dateB = new Date(b.updatedAt || b.createdAt);
                return dateB - dateA;
            })
            .slice(0, 10);
            
        this.renderCalendar();
        this.renderEvents();
        this.renderHistory();

        // === KODE UNTUK MENGHITUNG DAN MENAMPILKAN JUMLAH ===
        const completedCountElement = document.getElementById('historyCount');
        if (completedCountElement) {
            completedCountElement.textContent = this.historyEvents.length;
        }

        this.updateStats();
        this.checkEventStatuses();

    } catch (error) {
        console.error('Error loading user events:', error);
        this.showNotification('Gagal memuat data: ' + error.message, 'error');
    } finally {
        this.showLoading(false);
    }
}

    setupEventListeners() {
        // Sidebar toggle
        const toggleBtn = document.getElementById('toggleBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const sidebar = document.getElementById('sidebar');
                const mainContent = document.getElementById('mainContent');
                
                if (sidebar && mainContent) {
                    sidebar.classList.toggle('collapsed');
                    mainContent.classList.toggle('sidebar-collapsed');
                }
            });
        }

        function checkScreenSize() {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('mainContent');
  if (!sidebar || !mainContent) return;

  if (window.innerWidth <= 768) {
    sidebar.classList.add('collapsed');
    mainContent.classList.add('sidebar-collapsed');
  } else {
    sidebar.classList.remove('collapsed');
    mainContent.classList.remove('sidebar-collapsed');
  }
}

window.addEventListener('load', checkScreenSize);
window.addEventListener('resize', checkScreenSize);


        // Profile dropdown
        const profileIcon = document.getElementById('profileIcon');
        const profileWrapper = document.getElementById('profileWrapper');
        const logoutBtn = document.getElementById('logoutBtn');
        const editProfileBtn = document.getElementById('editProfileBtn');

        if (profileIcon && profileWrapper) {
            profileIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                profileWrapper.classList.toggle('active');
            });

            document.addEventListener('click', (e) => {
                if (!profileWrapper.contains(e.target)) {
                    profileWrapper.classList.remove('active');
                }
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                try {
                    await auth.signOut();
                    this.showNotification('Berhasil logout', 'success');
                    profileWrapper.classList.remove('active');
                } catch (error) {
                    console.error('Logout error:', error);
                    this.showNotification('Gagal logout: ' + error.message, 'error');
                }
            });
        }

        if (editProfileBtn) {
            editProfileBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = 'editprofil.html';
            });
        }

        // View toggle
        const monthViewBtn = document.getElementById('monthView');
        const yearViewBtn = document.getElementById('yearView');
        
        if (monthViewBtn) {
            monthViewBtn.addEventListener('click', () => this.switchView('monthly'));
        }
        if (yearViewBtn) {
            yearViewBtn.addEventListener('click', () => this.switchView('yearly'));
        }

        // Calendar navigation
        const prevMonth = document.getElementById('prevMonth');
        const nextMonth = document.getElementById('nextMonth');
        const prevYear = document.getElementById('prevYear');
        const nextYear = document.getElementById('nextYear');
        
        if (prevMonth) prevMonth.addEventListener('click', () => this.previousMonth());
        if (nextMonth) nextMonth.addEventListener('click', () => this.nextMonth());
        if (prevYear) prevYear.addEventListener('click', () => this.previousYear());
        if (nextYear) nextYear.addEventListener('click', () => this.nextYear());


        // Add event button with login check
        const addEventBtn = document.getElementById('addEventBtn');
        if (addEventBtn) {
            addEventBtn.addEventListener('click', () => {
                if (!this.currentUser) {
                    this.requireLogin('menambah rencana');
                    return;
                }
                this.openModal();
            });
        }

        // Modal controls
        const closeModal = document.getElementById('closeModal');
        const cancelBtn = document.getElementById('cancelBtn');
        const modal = document.getElementById('eventModal');

        if (closeModal) closeModal.addEventListener('click', () => this.closeModal());
        if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeModal());

        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'eventModal') {
                    this.closeModal();
                }
            });
        }

        // Priority modal controls
        const closePriorityModal = document.getElementById('closePriorityModal');
        const priorityModal = document.getElementById('priorityModal');

        if (closePriorityModal) {
            closePriorityModal.addEventListener('click', () => this.closePriorityModal());
        }

        if (priorityModal) {
            priorityModal.addEventListener('click', (e) => {
                if (e.target.id === 'priorityModal') {
                    this.closePriorityModal();
                }
            });
        }

        // Priority buttons
        const priorityBtns = document.querySelectorAll('.priority-btn');
        priorityBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const priority = btn.getAttribute('data-priority');
                this.selectPriority(priority);
            });
        });

        // Conflict resolution modal
        const closeConflictModal = document.getElementById('closeConflictModal');
        const cancelConflictBtn = document.getElementById('cancelConflictBtn');
        const resolveConflictBtn = document.getElementById('resolveConflictBtn');
        const conflictModal = document.getElementById('conflictModal');

        if (closeConflictModal) closeConflictModal.addEventListener('click', () => this.closeConflictModal());
        if (cancelConflictBtn) cancelConflictBtn.addEventListener('click', () => this.closeConflictModal());
        if (resolveConflictBtn) resolveConflictBtn.addEventListener('click', () => this.resolveConflict());

        if (conflictModal) {
            conflictModal.addEventListener('click', (e) => {
                if (e.target.id === 'conflictModal') {
                    this.closeConflictModal();
                }
            });
        }

        // Form submission with conflict check
        const eventForm = document.getElementById('eventForm');
        if (eventForm) {
            eventForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.saveEventWithConflictCheck();
            });
        }

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchEvents(e.target.value);
            });
        }
       
    }

    setupAIChat() {
        const aiChatBtn = document.getElementById('aiChatBtn');
        const aiChatModal = document.getElementById('aiChatModal');
        const closeChatBtn = document.getElementById('closeChatBtn');
        const sendBtn = document.getElementById('sendBtn');
        const chatInput = document.getElementById('chatInput');

        if (aiChatBtn) {
            aiChatBtn.addEventListener('click', () => {
                if (!this.currentUser) {
                    this.requireLogin('asisten AI');
                    return;
                }
                this.toggleAIChat();
            });
        }

        if (closeChatBtn) {
            closeChatBtn.addEventListener('click', () => this.closeAIChat());
        }

        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendAIMessage());
        }

        if (chatInput) {
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.sendAIMessage();
                }
            });
        }
    }

    addMessageToChat(sender, text) {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;
        const messageElement = document.createElement('div');
        messageElement.classList.add('chat-message', `${sender}-message`);
        messageElement.innerHTML = `<p>${text.replace(/\n/g, '<br>')}</p>`;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        chatHistory.push({ role: sender, content: text });
    }

    renderTypingIndicator() {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;
        let typingIndicator = document.getElementById('typingIndicator');
        if (!typingIndicator) {
            typingIndicator = document.createElement('div');
            typingIndicator.id = 'typingIndicator';
            typingIndicator.classList.add('chat-message', 'ai-message', 'typing-indicator');
            typingIndicator.innerHTML = '<span>.</span><span>.</span><span>.</span>';
            chatMessages.appendChild(typingIndicator);
        }
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
    
    // Pastikan fungsi ini juga ada dan berada di dalam kelas
    clearChatMessages() {
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = '';
            chatHistory = []; 
        }
    }

    switchView(view) {
        this.currentView = view;
        
        const monthViewBtn = document.getElementById('monthView');
        const yearViewBtn = document.getElementById('yearView');
        const monthlyCalendar = document.getElementById('monthlyCalendar');
        const yearlyCalendar = document.getElementById('yearlyCalendar');

        if (view === 'monthly') {
            monthViewBtn?.classList.add('active');
            yearViewBtn?.classList.remove('active');
            monthlyCalendar?.classList.remove('hidden');
            yearlyCalendar?.classList.add('hidden');
            this.renderMonthlyCalendar();
        } else {
            yearViewBtn?.classList.add('active');
            monthViewBtn?.classList.remove('active');
            monthlyCalendar?.classList.add('hidden');
            yearlyCalendar?.classList.remove('hidden');
            this.renderYearlyCalendar();
        }
    }

    renderCalendar() {
        if (this.currentView === 'monthly') {
            this.renderMonthlyCalendar();
        } else {
            this.renderYearlyCalendar();
        }
    }

    renderMonthlyCalendar() {
        const currentMonthEl = document.getElementById('currentMonth');
        const currentYearEl = document.getElementById('currentYear');
        const daysGrid = document.getElementById('daysGrid');
    
        if (!currentMonthEl || !currentYearEl || !daysGrid) return;
    
        // Update month/year display
        currentMonthEl.textContent = this.monthNames[this.currentDate.getMonth()];
        currentYearEl.textContent = this.currentDate.getFullYear();
    
        // Calculate calendar days
        const firstDay = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
        const lastDay = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 0);
        const startDate = new Date(firstDay);
        
        // Adjust for Monday as first day of week
        const dayOfWeek = firstDay.getDay();
        startDate.setDate(startDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    
        // Clear existing days
        daysGrid.innerHTML = '';
    
        const today = new Date();
        today.setHours(0, 0, 0, 0);
    
        // Generate 42 days (6 weeks)
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
    
            const dayElement = document.createElement('div');
            dayElement.classList.add('day');
    
            // Create day number
            const dayNumber = document.createElement('div');
            dayNumber.classList.add('day-number');
            dayNumber.textContent = date.getDate();
            dayElement.appendChild(dayNumber);
    
            // Add classes based on date
            if (date.getMonth() !== this.currentDate.getMonth()) {
                dayElement.classList.add('other-month');
            }
    
            if (date.getTime() === today.getTime()) {
                dayElement.classList.add('today');
            }
    
            if (this.selectedDate && date.getTime() === this.selectedDate.getTime()) {
                dayElement.classList.add('selected');
            }
    
            // ✅ Use local date string instead of toISOString
            const dateStr =
              date.getFullYear() + "-" +
              String(date.getMonth() + 1).padStart(2,'0') + "-" +
              String(date.getDate()).padStart(2,'0');
    
            const dayEvents = this.events.filter(event => event.date === dateStr);
            const holiday = ALL_HOLIDAYS_2025[dateStr];
    
            // Add color indicators
            if (holiday) {
                dayElement.classList.add('has-holiday');
            }
    
            if (dayEvents.length > 0) {
                dayElement.classList.add('has-event');
            }
    
            // Create hover tooltip
            this.createDayTooltip(dayElement, date, dayEvents, holiday);
    
            // Add click event
            dayElement.addEventListener('click', () => {
                this.selectDate(date);
            });
    
            daysGrid.appendChild(dayElement);
        }
    }
    

    createDayTooltip(dayElement, date, dayEvents, holiday) {
        if (dayEvents.length === 0 && !holiday) return;

        const tooltip = document.createElement('div');
        tooltip.classList.add('day-tooltip');
        tooltip.style.cssText = `
            position: absolute;
            background: #2c2f48;
            color: white;
            padding: 10px;
            border-radius: 8px;
            font-size: 12px;
            min-width: 200px;
            max-width: 250px;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            opacity: 0;
            visibility: hidden;
            transition: all 0.3s ease;
            pointer-events: none;
        `;

        let tooltipContent = `<strong>${this.formatDateIndonesian(date)}</strong><br><br>`;

        if (holiday) {
            tooltipContent += `<strong>${holiday}</strong><br><br>`;
        }

        if (dayEvents.length > 0) {
            tooltipContent += `<strong>Rencana (${dayEvents.length}):</strong><br>`;
            dayEvents.forEach(event => {
                const priorityIcon = this.getPriorityIcon(event.priority);
                tooltipContent += `${priorityIcon} ${event.time} - ${event.title}<br>`;
            });
        }

        tooltip.innerHTML = tooltipContent;
        dayElement.appendChild(tooltip);

        // Position tooltip
        dayElement.addEventListener('mouseenter', (e) => {
            const rect = dayElement.getBoundingClientRect();
            const tooltipRect = tooltip.getBoundingClientRect();
            
            // Position above the day if there's space, otherwise below
            if (rect.top > tooltipRect.height + 10) {
                tooltip.style.bottom = '100%';
                tooltip.style.top = 'auto';
                tooltip.style.marginBottom = '5px';
            } else {
                tooltip.style.top = '100%';
                tooltip.style.bottom = 'auto';
                tooltip.style.marginTop = '5px';
            }
            
            tooltip.style.left = '50%';
            tooltip.style.transform = 'translateX(-50%)';
            tooltip.style.opacity = '1';
            tooltip.style.visibility = 'visible';
            
            // Expand day element
            dayElement.style.transform = 'scale(1.05)';
            dayElement.style.zIndex = '10';
        });

        dayElement.addEventListener('mouseleave', () => {
            tooltip.style.opacity = '0';
            tooltip.style.visibility = 'hidden';
            dayElement.style.transform = 'scale(1)';
            dayElement.style.zIndex = '1';
        });

        // Make day element relative positioned
        dayElement.style.position = 'relative';
    }

    getPriorityIcon(priority) {
        switch(priority) {
            case 'tinggi': return '🔴';
            case 'sedang': return '🔵';
            case 'rendah': return '🟢';
            default: return '🔵';
        }
    }

    renderYearlyCalendar() {
        const yearTitle = document.getElementById('yearTitle');
        const yearGrid = document.getElementById('yearGrid');

        if (!yearTitle || !yearGrid) return;

        yearTitle.textContent = this.currentDate.getFullYear();
        yearGrid.innerHTML = '';

        for (let month = 0; month < 12; month++) {
            const miniMonth = document.createElement('div');
            miniMonth.classList.add('mini-month');

            // Month name
            const monthName = document.createElement('div');
            monthName.classList.add('mini-month-name');
            monthName.textContent = this.monthNames[month];
            miniMonth.appendChild(monthName);

            // Mini calendar
            const miniDaysGrid = document.createElement('div');
            miniDaysGrid.classList.add('mini-days-grid');

            const firstDay = new Date(this.currentDate.getFullYear(), month, 1);
            const lastDay = new Date(this.currentDate.getFullYear(), month + 1, 0);
            const startDate = new Date(firstDay);
            
            const dayOfWeek = firstDay.getDay();
            startDate.setDate(startDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            for (let i = 0; i < 35; i++) {
                const date = new Date(startDate);
                date.setDate(startDate.getDate() + i);

                const miniDay = document.createElement('div');
                miniDay.classList.add('mini-day');
                miniDay.textContent = date.getDate();

                if (date.getMonth() !== month) {
                    miniDay.style.opacity = '0.3';
                }

                if (date.getTime() === today.getTime()) {
                    miniDay.classList.add('today');
                }

                // Check for events
                const dateStr = this.getLocalDateString(date);
                if (this.events.some(event => event.date === dateStr)) {
                    miniDay.classList.add('has-event');
                }

                // Check for holidays
                if (ALL_HOLIDAYS_2025[dateStr]) {
                    miniDay.classList.add('has-holiday');
                }

                miniDaysGrid.appendChild(miniDay);
            }

            miniMonth.appendChild(miniDaysGrid);

            // Click to switch to that month
            miniMonth.addEventListener('click', () => {
                this.currentDate.setMonth(month);
                this.switchView('monthly');
                this.renderCalendar();
            });

            yearGrid.appendChild(miniMonth);
        }
    }

    selectDate(date) {
        this.selectedDate = date;
        this.renderCalendar();
        this.renderEvents();
    }

    previousMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.renderCalendar();
    }

    nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.renderCalendar();
    }

    previousYear() {
        this.currentDate.setFullYear(this.currentDate.getFullYear() - 1);
        this.renderYearlyCalendar();
    }

    nextYear() {
        this.currentDate.setFullYear(this.currentDate.getFullYear() + 1);
        this.renderYearlyCalendar();
    }

    async toggleAIChat() {
        const aiChatModal = document.getElementById('aiChatModal');
        if (!aiChatModal) return;
        
        this.isAIChatOpen = !this.isAIChatOpen;
        
        if (this.isAIChatOpen) {
            aiChatModal.classList.add('active');
            if (chatHistory.length === 0) {
                if (this.currentUser) {
                    this.initializeChat(); // Panggil fungsi inisialisasi chat
                } else {
                    this.addMessageToChat('ai', "Maaf, Anda harus masuk terlebih dahulu untuk menggunakan fitur AI.");
                }
            }
        } else {
            aiChatModal.classList.remove('active');
        }
    }

    closeAIChat() {
        const aiChatModal = document.getElementById('aiChatModal');
        if (aiChatModal) {
            aiChatModal.classList.remove('active');
            this.isAIChatOpen = false;
        }
    }

    async initializeChat() {
    if (!this.currentUser) return;

    const userName = this.currentUser.displayName || 'Pengguna';
    
    // Gunakan timezone Indonesia Bagian Tengah (WITA - UTC+8)
    const todayWITA = new Date().toLocaleDateString('id-ID', {
        timeZone: 'Asia/Makassar', // WITA timezone
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).split('/').reverse().join('-'); // Convert DD/MM/YYYY to YYYY-MM-DD
    
    // DEBUG: Log untuk melihat data
    console.log('=== DEBUG CHAT INIT ===');
    console.log('Today WITA:', todayWITA);
    console.log('All Events:', this.allEvents);
    console.log('All Events Length:', this.allEvents?.length || 0);
    
    // DEBUG: Periksa setiap event
    this.allEvents?.forEach((event, index) => {
        const eventDateWITA = event.start ? 
            new Date(event.start).toLocaleDateString('id-ID', {
                timeZone: 'Asia/Makassar',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).split('/').reverse().join('-') : 'NO START';
            
        console.log(`Event ${index}:`, {
            title: event.title,
            start: event.start,
            startDateWITA: eventDateWITA,
            matchesToday: eventDateWITA === todayWITA,
            completed: event.completed,
            //isCompleted: event.completed === true
        });
    });

    const todayEvents = this.allEvents
        ?.filter(event => {
            if (!event.start) return false;
            
            // Filter event yang sudah selesai (completed: true)
            if (event.completed === true) {
                console.log(`Skipping completed event: ${event.title}`);
                return false;
            }
            
            const eventDateWITA = new Date(event.start).toLocaleDateString('id-ID', {
                timeZone: 'Asia/Makassar',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).split('/').reverse().join('-');
            
            const matches = eventDateWITA === todayWITA;
            console.log(`Filter result for "${event.title}":`, matches, `(completed: ${event.completed})`);
            return matches;
        })
        .sort((a, b) => new Date(a.start) - new Date(b.start));

    console.log('Today Events:', todayEvents);
    console.log('Today Events Length:', todayEvents?.length || 0);

    let welcomeMessage = '';

    if (!todayEvents || todayEvents.length === 0) {
        welcomeMessage = `Halo ${userName}! 👋 Saya asisten jadwal pintar Anda. Hari ini sepertinya jadwal Anda kosong. 

Saya siap membantu Anda mengelola jadwal. Cukup katakan apa yang ingin Anda lakukan, contoh: **"makan siang jam 2 hari ini"**

Jika terjadi bentrok jadwal, saya akan memberikan 3 pilihan solusi untuk Anda.

Apakah ada yang bisa saya bantu?`;
    } else {
        const eventList = todayEvents.map(e => {
            const time = new Date(e.start).toLocaleTimeString('id-ID', { 
                hour: '2-digit', 
                minute: '2-digit',
                timeZone: 'Asia/Makassar' // WITA timezone
            });
            return `⏰ ${time} - ${e.title}`;
        }).join('\n');

        welcomeMessage = `Halo ${userName}! 👋 Hari ini Anda memiliki ${todayEvents.length} rencana:\n\n${eventList}\n\nSaya siap membantu menambah, mengubah, atau mengelola jadwal Anda. Cukup katakan apa yang ingin Anda lakukan!`;
    }

    // Clear existing chat messages before adding the new one
    this.clearChatMessages(); 
    this.addMessageToChat('ai', welcomeMessage);
}

// TAMBAHAN: Method untuk memastikan allEvents ter-update
async refreshEventsBeforeChat() {
    try {
        // Pastikan events di-load ulang sebelum inisialisasi chat
        await this.loadUserEvents(); // atau method yang Anda gunakan untuk load events
        console.log('Events refreshed before chat init');
    } catch (error) {
        console.error('Error refreshing events:', error);
    }
}

// ALTERNATIF: Method yang lebih robust untuk cek events hari ini dengan WITA
getTodayEvents() {
    // Dapatkan tanggal hari ini dalam timezone WITA
    const nowWITA = new Date().toLocaleString('sv-SE', {
        timeZone: 'Asia/Makassar'
    });
    const todayWITA = nowWITA.split(' ')[0]; // YYYY-MM-DD format
    
    return this.allEvents?.filter(event => {
        if (!event.start) return false;
        
        // Filter event yang sudah selesai (completed: true)
        if (event.completed === true) {
            return false;
        }
        
        // Convert event start time to WITA date
        const eventDateWITA = new Date(event.start).toLocaleString('sv-SE', {
            timeZone: 'Asia/Makassar'
        }).split(' ')[0];
        
        return eventDateWITA === todayWITA;
    }) || [];
}

// Method helper untuk mendapatkan events yang belum selesai
getActiveEvents() {
    return this.allEvents?.filter(event => 
        event.completed !== true
    ) || [];
}

// Method helper untuk mendapatkan tanggal hari ini dalam WITA
getTodayDateWITA() {
    return new Date().toLocaleDateString('id-ID', {
        timeZone: 'Asia/Makassar',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).split('/').reverse().join('-');
}

// ALTERNATIF: Method yang lebih robust untuk cek events hari ini
getTodayEvents() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.allEvents?.filter(event => {
        if (!event.start) return false;
        
        const eventDate = new Date(event.start);
        return eventDate >= today && eventDate < tomorrow;
    }) || [];
}

    clearChatMessages() {
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = '';
            chatHistory = []; // Reset the chat history array as well
        }
    }

    getTodayEvents() {
        const today = this.getLocalDateString(new Date());
        return this.events.filter(event => event.date === today);
    }

    async sendAIMessage() {
    const chatInput = document.getElementById('chatInput');
    const messageText = chatInput.value.trim();
    if (messageText === '') return;
    this.addMessageToChat('user', messageText);
    chatInput.value = '';
    this.renderTypingIndicator();

    // ** Lanjutan Perbaikan #4: Logika Konfirmasi AI **
    // Cek apakah AI sedang menunggu konfirmasi dari pengguna
    if (this.aiState === 'awaiting_confirmation') {
        if (messageText.toLowerCase() === 'ya') {
            this.addMessageToChat('ai', "Baik, saya akan menambahkan acara ke kalender Anda.");
            await this.saveAIEvent(this.pendingAIEvent);
            this.aiState = 'initial'; // Kembalikan status ke awal
            this.pendingAIEvent = null;
            this.removeTypingIndicator();
            return;
        } else if (messageText.toLowerCase() === 'tidak') {
            this.addMessageToChat('ai', "Baik, mohon berikan perintah yang benar.");
            this.aiState = 'initial'; // Kembalikan status ke awal
            this.pendingAIEvent = null;
            this.removeTypingIndicator();
            return;
        } else {
            this.addMessageToChat('ai', "Mohon jawab 'ya' atau 'tidak'.");
            this.removeTypingIndicator();
            return;
        }
    }
    
    // ** PERBAIKAN #3: KODE BARU UNTUK MEMPROSES RESPONS AI **
    const today = new Date();
const formattedDate = today.toLocaleDateString('id-ID', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});
const formattedTime = today.toLocaleTimeString('id-ID', {
  hour: '2-digit',
  minute: '2-digit'
});

    const userEventsJson = JSON.stringify(this.allEvents.map(e => ({ title: e.title, date: e.date, time: e.time })));

// Anda bisa tambahkan variabel-variabel ini di sini
const fullPrompt = `${SYSTEM_PROMPT}\n\n<Jadwal_Pengguna>\n${userEventsJson}\n</Jadwal_Pengguna>\n\n<Hari_Ini>\nHari: ${formattedDate}\nJam: ${formattedTime}\n</Hari_Ini>\n\nPerintah Pengguna: ${messageText}`;
    try {
        const payload = {
            model: API_CONFIG.MODEL,
            messages: [{ role: "user", content: fullPrompt }],
            stream: false,
            temperature: API_CONFIG.TEMPERATURE,
            max_tokens: API_CONFIG.MAX_TOKENS,
        };

        const response = await fetch(API_CONFIG.OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
                'HTTP-Referer': API_CONFIG.SITE_URL,
                'X-Title': API_CONFIG.SITE_NAME
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            console.error("❌ Kesalahan respons API:", response.status, response.statusText);
            const errorText = await response.text();
            console.error("Detail error:", errorText);
            this.showNotification('Gagal menghubungi AI: ' + errorText, 'error');
            this.removeTypingIndicator();
            this.addMessageToChat('ai', "Maaf, terjadi kesalahan saat menghubungi asisten AI. Mohon coba lagi nanti.");
            return;
        }

        const data = await response.json();
        const aiResponse = data.choices[0].message.content.trim();
        
        // ** LOGIKA BARU UNTUK MEMPROSES TIGA TIPE RESPONS AI **
        if (aiResponse.startsWith("BENTROK:")) {
            const lines = aiResponse.split('\n');
            const parsedData = {};
            lines.forEach(line => {
                if (line.includes(":")) {
                    const [key, ...value] = line.split(':');
                    const cleanKey = key.trim().toLowerCase().replace(/-/g, '').replace(' ', '');
                    parsedData[cleanKey] = value.join(':').trim();
                }
            });

            const newEvent = {
                title: parsedData.judul || 'Acara Baru',
                date: parsedData.tanggal || this.getLocalDateString(new Date()),
                time: parsedData.waktu || '00:00',
                category: parsedData.kategori || 'Lainnya',
                priority: parsedData.prioritas || 'Sedang',
                description: parsedData.deskripsi || ''
            };
            
            this.addMessageToChat('ai', aiResponse);
            const conflictingEvents = []; // Ganti ini dengan data yang sebenarnya jika ada
            //this.showConflictModal(conflictingEvents, newEvent);
            this.aiState = 'initial'; // Reset state setelah menampilkan modal
        } else if (aiResponse.startsWith("KONFIRMASI:")) {
            this.addMessageToChat('ai', aiResponse);
            const lines = aiResponse.split('\n');
            const eventData = {};
            lines.forEach(line => {
                const parts = line.split(':');
                if (parts.length > 1) {
                    const key = parts[0].replace('-', '').trim().toLowerCase();
                    const value = parts.slice(1).join(':').trim();
                    eventData[key] = value;
                }
            });
            
            this.pendingAIEvent = {
                title: eventData.judul,
                date: this.formatDateFromAI(eventData.tanggal),
                time: eventData.waktu,
                category: eventData.kategori,
                priority: eventData.prioritas,
                description: eventData.deskripsi || ""
            };
            this.aiState = 'awaiting_confirmation'; // Ubah status menjadi menunggu konfirmasi
        } else if (aiResponse.startsWith("TIDAK_LENGKAP:")) {
            this.addMessageToChat('ai', aiResponse);
            this.aiState = 'initial'; // Kembali ke status awal
        } else {
            this.addMessageToChat('ai', aiResponse);
            this.aiState = 'initial'; // Kembali ke status awal
        }
        
        this.removeTypingIndicator();
    } catch (error) {
        console.error('Error generating AI response:', error);
        this.showNotification('Error: ' + error.message, 'error');
        this.removeTypingIndicator();
    }
}

    processAIResponse(aiResponseText) {
    if (aiResponseText.startsWith("TIDAK_LENGKAP:")) {
        const pesan = aiResponseText.substring("TIDAK_LENGKAP:".length).trim();
        this.addMessageToChat('ai', pesan);
    } else if (aiResponseText.startsWith("KONFIRMASI:")) {
        const dataText = aiResponseText.substring("KONFIRMASI:".length).trim();
        const lines = dataText.split('\n');
        const newEvent = {};
        
        lines.forEach(line => {
            const parts = line.split(':');
            if (parts.length > 1) {
                const key = parts[0].replace('-', '').trim().toLowerCase();
                const value = parts.slice(1).join(':').trim(); // Gunakan slice untuk menangani waktu dengan ':'
                if (key === 'judul') newEvent.title = value;
                if (key === 'kategori') newEvent.category = value.toLowerCase();
                if (key === 'prioritas') newEvent.priority = value.toLowerCase();
                if (key === 'tanggal') newEvent.tanggal = value;
                if (key === 'waktu') newEvent.waktu = value;
            }
        });

        // Validasi data yang diperlukan
        if (!newEvent.title || !newEvent.tanggal || !newEvent.waktu) {
            this.addMessageToChat('ai', 'Data tidak lengkap. Silakan berikan perintah yang lebih jelas.');
            return;
        }

        // Parsing tanggal dengan validasi yang lebih robust
        let targetDate = new Date(); // Default ke hari ini
        const tanggalStr = newEvent.tanggal.toLowerCase();
        
        try {
            if (tanggalStr.includes('hari ini')) {
                // Biarkan targetDate tetap pada tanggal hari ini
            } else if (tanggalStr.includes('besok')) {
                targetDate.setDate(targetDate.getDate() + 1);
            } else if (tanggalStr.includes('lusa')) {
                targetDate.setDate(targetDate.getDate() + 2);
            } else {
                // Coba parse format "DD Month YYYY" atau format lain
                const dateFormats = [
                    // Format: "22 Agustus 2025"
                    /(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/i,
                    // Format: "22/08/2025" atau "22-08-2025"
                    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/,
                    // Format: "2025-08-22"
                    /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/
                ];
                
                let dateParsed = false;
                
                for (const format of dateFormats) {
                    const match = newEvent.tanggal.match(format);
                    if (match) {
                        if (format.source.includes('januari|februari')) {
                            // Format dengan nama bulan Indonesia
                            const day = parseInt(match[1]);
                            const monthName = match[2].toLowerCase();
                            const year = parseInt(match[3]);
                            const monthIndex = this.monthNames.findIndex(m => m.toLowerCase() === monthName);
                            
                            if (monthIndex !== -1 && day >= 1 && day <= 31 && year >= 2024) {
                                targetDate = new Date(year, monthIndex, day);
                                dateParsed = true;
                                break;
                            }
                        } else if (format.source.includes('(\\d{4})')) {
                            // Format YYYY-MM-DD
                            const year = parseInt(match[1]);
                            const month = parseInt(match[2]) - 1; // Month is 0-indexed
                            const day = parseInt(match[3]);
                            
                            if (year >= 2024 && month >= 0 && month <= 11 && day >= 1 && day <= 31) {
                                targetDate = new Date(year, month, day);
                                dateParsed = true;
                                break;
                            }
                        } else {
                            // Format DD/MM/YYYY atau DD-MM-YYYY
                            const day = parseInt(match[1]);
                            const month = parseInt(match[2]) - 1; // Month is 0-indexed
                            const year = parseInt(match[3]);
                            
                            if (year >= 2024 && month >= 0 && month <= 11 && day >= 1 && day <= 31) {
                                targetDate = new Date(year, month, day);
                                dateParsed = true;
                                break;
                            }
                        }
                    }
                }
                
                if (!dateParsed) {
                    // Jika tidak bisa diparse, gunakan hari ini
                    console.warn('Tidak bisa parse tanggal:', newEvent.tanggal, '- menggunakan hari ini');
                    targetDate = new Date();
                }
            }
        } catch (error) {
            console.error('Error parsing date:', error);
            targetDate = new Date(); // Fallback ke hari ini
        }

        // Validasi waktu dan buat ISO string
        let validTime = '09:00'; // Default time
        try {
            // Validasi format waktu (HH:MM)
            const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
            if (timeRegex.test(newEvent.waktu)) {
                validTime = newEvent.waktu;
            } else {
                console.warn('Format waktu tidak valid:', newEvent.waktu, '- menggunakan 09:00');
            }
        } catch (error) {
            console.error('Error validating time:', error);
        }

        // Buat ISO date string dengan validasi
        let isoDate, startTimeISO, endTimeISO;
        try {
            // Pastikan targetDate valid
            if (isNaN(targetDate.getTime())) {
                targetDate = new Date(); // Fallback ke hari ini
            }
            
            isoDate = this.getLocalDateString(targetDate);
            
            // Buat datetime string dan validasi
            const datetimeString = `${isoDate}T${validTime}:00`;
            const startTime = new Date(datetimeString);
            
            if (isNaN(startTime.getTime())) {
                throw new Error('Invalid datetime created');
            }
            
            startTimeISO = startTime.toISOString();
            
            // End time 1 jam kemudian
            const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);
            endTimeISO = endTime.toISOString();
            
        } catch (error) {
            console.error('Error creating ISO dates:', error);
            // Fallback dengan waktu saat ini + 1 jam
            const now = new Date();
            startTimeISO = now.toISOString();
            endTimeISO = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
            isoDate = this.getLocalDateString(now);
        }

        this.pendingAIEvent = {
            title: newEvent.title,
            description: '',
            category: newEvent.category || 'lainnya',
            priority: newEvent.priority || 'sedang',
            date: isoDate,
            time: validTime,
            completed: false,
            start: startTimeISO,
            end: endTimeISO
        };

        console.log('Pending AI Event created:', this.pendingAIEvent);

        this.addMessageToChat('ai', `Saya akan menambahkan rencana:\n${dataText}\n\nApakah data ini sudah benar? Jawab "ya" atau "tidak".`);
        this.aiState = 'awaiting_confirmation';

    } else if (aiResponseText.startsWith("BENTROK:")) {
        const pesan = aiResponseText.substring("BENTROK:".length).trim();
        this.addMessageToChat('ai', pesan);
        this.aiState = 'awaiting_conflict_resolution';
    } else {
        this.addMessageToChat('ai', aiResponseText);
        this.aiState = 'initial';
    }
}

    async processAIRequest(userMessage) {
    const message = userMessage.toLowerCase();

    // 1. Tangani berdasarkan status AI
    if (this.aiStatus === 'waiting_for_new_time') {
        return await this.handleTimeChange(userMessage);
    }
    if (this.aiStatus === 'waiting_for_confirmation') {
        return await this.handleConfirmation(userMessage);
    }
    if (this.aiStatus === 'waiting_for_conflict_selection') {
        return await this.handleConflictSelection(userMessage);
    }
    if (this.aiStatus === 'waiting_for_existing_event_time_change') {
        return await this.handleExistingEventTimeChange(userMessage);
    }

    // 2. Kalau sedang ada konflik, cek respon user
    if (this.currentConflict) {
        if (message === '1' || message.includes('pertama') || message.includes('tetap')) {
            return await this.handleConflictOption1();
        } else if (message === '2' || message.includes('kedua') || message.includes('ubah')) {
            return await this.handleConflictOption2();
        } else if (message === '3' || message.includes('ketiga') || message.includes('lama')) {
            return await this.handleConflictOption3();
        }
    }

    // 3. Kalau bukan konflik → coba ekstrak jadwal baru
    const scheduleInfo = this.extractScheduleInfo(message);
    if (scheduleInfo) {
        const conflicts = this.checkScheduleConflicts(scheduleInfo);
        if (conflicts.length > 0) {
            this.currentConflict = { newEvent: scheduleInfo, conflicts };
            return {
                message: this.generateConflictMessage(scheduleInfo, conflicts),
                action: { type: 'show_ai_conflict_options' }
            };
        } else {
            this.pendingAIEvent = scheduleInfo;
            this.aiStatus = 'waiting_for_confirmation';
            return { message: this.generateConfirmationMessage(scheduleInfo) };
        }
    }

    // 4. Default respons
    return this.generateGeneralResponse(message);
}

    generateConflictMessage(newEvent, conflicts) {
        const conflictList = conflicts.map(c => `${c.time} - ${c.title}`).join('\n');
        
        return `Jadwal bentrok ditemukan pada ${newEvent.time} tanggal ${this.formatDate(newEvent.date)}:

${conflictList}

Saya punya 3 pilihan solusi:

**1.** Simpan acara ini, meskipun bentrok
**2.** Ubah waktu rencana baru "${newEvent.title}"
**3.** Batalkan penambahan acara

Pilih nomor 1, 2, atau 3 untuk melanjutkan.`;
    }

    async handleConfirmation(message) {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('ya')) {
            await this.saveAIEvent(this.pendingAIEvent);
            this.aiStatus = 'idle';
            this.pendingAIEvent = null;
            this.currentConflict = null;
            return { message: 'Rencana berhasil disimpan!' };
        } else if (lowerMessage.includes('tidak') || lowerMessage.includes('batal')) {
            this.aiStatus = 'idle';
            this.pendingAIEvent = null;
            this.currentConflict = null;
            return { message: 'Penambahan rencana dibatalkan. Silakan berikan detail baru.' };
        } else {
            return { message: 'Maaf, saya tidak mengerti. Silakan jawab "**ya**" atau "**tidak**".' };
        }
    }

    async handleConflictOption1() {
        this.aiStatus = 'waiting_for_confirmation';
        this.pendingAIEvent = this.currentConflict.newEvent;
        return {
            message: this.generateConfirmationMessage(this.currentConflict.newEvent)
        };
    }
    
    async handleConflictOption2() {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        this.aiStatus = 'waiting_for_new_time';
        
        return {
            message: `Baik, mari kita ubah waktu "${this.currentConflict.newEvent.title}". 
            
Silakan berikan waktu baru, contoh:
- "jam 3 sore"
- "pukul 15:30"
- "jam 9 pagi"
            
Atau ketik "batal" untuk membatalkan.`
        };
    }
    
    async handleConflictOption3() {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        const conflictList = this.currentConflict.conflicts.map((c, index) => `${index + 1}. ${c.title} pada ${c.time}`).join('\n');
        
        this.aiStatus = 'waiting_for_conflict_selection';
        
        return {
            message: `Pilih acara yang ingin dipindahkan:
${conflictList}
Silakan masukkan nomor acara yang ingin Anda pindahkan.`
        };
    }

    async handleConflictSelection(userMessage) {
        const index = parseInt(userMessage, 10);
        if (isNaN(index) || index < 1 || index > this.currentConflict.conflicts.length) {
            return { message: 'Nomor yang Anda masukkan tidak valid. Silakan coba lagi.' };
        }
        
        const conflictEvent = this.currentConflict.conflicts[index - 1];
        this.aiStatus = 'waiting_for_existing_event_time_change';
        this.pendingConflictEvent = conflictEvent;
        
        return { message: `Baik, silakan berikan waktu baru untuk "${conflictEvent.title}"` };
    }

    async handleExistingEventTimeChange(userMessage) {
        if (!this.pendingConflictEvent) return { message: 'Tidak ada event yang sedang menunggu perubahan waktu.' };
        
        if (userMessage.toLowerCase().includes('batal')) {
            this.pendingConflictEvent = null;
            this.aiStatus = 'idle';
            return { message: 'Perubahan jadwal dibatalkan.' };
        }
        
        const newTimeInfo = this.extractTimeFromMessage(userMessage);
        if (!newTimeInfo) {
            return { message: 'Format waktu tidak valid. Silakan coba lagi.' };
        }
        
        try {
            await this.updateEventTime(this.pendingConflictEvent.id, newTimeInfo.time);
            
            this.pendingConflictEvent = null;
            this.aiStatus = 'idle';
            this.currentConflict = null;
            
            return { message: `Berhasil memindahkan "${this.pendingConflictEvent.title}" ke ${newTimeInfo.time}.` };
        } catch (error) {
            return { message: 'Gagal mengubah jadwal. Silakan coba lagi.' };
        }
    }

    // Fungsi untuk membuat pesan konfirmasi
    generateConfirmationMessage(event) {
        return `Saya akan menambahkan rencana:
- **Judul:** ${event.title}
- **Kategori:** ${this.getCategoryLabel(event.category)}
- **Prioritas:** ${this.getPriorityLabel(event.priority)}
- **Tanggal:** ${this.formatDate(event.date)}
- **Waktu:** ${event.time}

Apakah data ini sudah benar? Jawab "**ya**" atau "**tidak**".`;
    }

    // Opsi 1: Tetap jadwalkan keduanya
    async handleConflictOption1() {
        this.aiStatus = 'waiting_for_confirmation';
        this.pendingAIEvent = this.currentConflict.newEvent;
        return {
            message: this.generateConfirmationMessage(this.currentConflict.newEvent)
        };
    }
    
    // Opsi 2: Ubah waktu rencana baru
    async handleConflictOption2() {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        this.aiStatus = 'waiting_for_new_time';
        
        return {
            message: `Baik, silakan berikan waktu baru untuk rencana "${this.currentConflict.newEvent.title}"`
        };
    }
    
    // Opsi 3: Pindahkan acara yang sudah ada
    async handleConflictOption3() {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        const conflictList = this.currentConflict.conflicts.map((c, index) => `${index + 1}. ${c.title} pada ${c.time}`).join('\n');
        
        this.aiStatus = 'waiting_for_conflict_selection';
        
        return {
            message: `Pilih acara yang ingin dipindahkan:
${conflictList}
Silakan masukkan nomor acara yang ingin Anda pindahkan.`
        };
    }

    // Tangani masukan waktu baru untuk acara baru (Dipanggil oleh opsi 2)
    async handleTimeChange(userMessage) {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        if (userMessage.toLowerCase().includes('batal')) {
            this.currentConflict = null;
            this.aiStatus = 'idle';
            return { message: 'Penambahan jadwal dibatalkan.' };
        }
        
        const newTimeInfo = this.extractTimeFromMessage(userMessage);
        if (!newTimeInfo) {
            return { message: 'Format waktu tidak valid. Silakan coba lagi.' };
        }
        
        const updatedEvent = { ...this.currentConflict.newEvent, time: newTimeInfo.time };
        const newConflicts = this.checkScheduleConflicts(updatedEvent);
        
        if (newConflicts.length > 0) {
            const conflictList = newConflicts.map(c => ` ${c.time} - ${c.title}`).join('\n');
            return { 
                message: `Waktu ${newTimeInfo.time} juga bentrok dengan:
${conflictList}

Silakan pilih waktu lain atau ketik "batal".` 
            };
        }
        
        this.pendingAIEvent = updatedEvent;
        this.aiStatus = 'waiting_for_confirmation';
        this.currentConflict = null; 
        
        return {
            message: this.generateConfirmationMessage(updatedEvent)
        };
    }

    // Tangani konfirmasi akhir (Dipanggil oleh Opsi 1 & 2)
    async handleConfirmation(message) {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('ya')) {
            await this.saveAIEvent(this.pendingAIEvent);
            this.aiStatus = 'idle';
            this.pendingAIEvent = null;
            this.currentConflict = null;
            return { message: 'Rencana berhasil disimpan!' };
        } else if (lowerMessage.includes('tidak') || lowerMessage.includes('batal')) {
            this.aiStatus = 'idle';
            this.pendingAIEvent = null;
            this.currentConflict = null;
            return { message: 'Penambahan rencana dibatalkan. Silakan berikan detail baru.' };
        } else {
            return { message: 'Maaf, saya tidak mengerti. Silakan jawab "**ya**" atau "**tidak**".' };
        }
    }

    // Tangani pilihan acara yang sudah ada (Dipanggil oleh opsi 3)
    async handleConflictSelection(userMessage) {
        const index = parseInt(userMessage, 10);
        if (isNaN(index) || index < 1 || index > this.currentConflict.conflicts.length) {
            return { message: 'Nomor yang Anda masukkan tidak valid. Silakan coba lagi.' };
        }
        
        const conflictEvent = this.currentConflict.conflicts[index - 1];
        this.aiStatus = 'waiting_for_existing_event_time_change';
        this.pendingConflictEvent = conflictEvent;
        
        return { message: `Baik, silakan berikan waktu baru untuk "${conflictEvent.title}"` };
    }

    // Tangani masukan waktu baru untuk acara yang sudah ada
    async handleExistingEventTimeChange(userMessage) {
        if (!this.pendingConflictEvent) return { message: 'Tidak ada event yang sedang menunggu perubahan waktu.' };
        
        if (userMessage.toLowerCase().includes('batal')) {
            this.pendingConflictEvent = null;
            this.aiStatus = 'idle';
            return { message: 'Perubahan jadwal dibatalkan.' };
        }
        
        const newTimeInfo = this.extractTimeFromMessage(userMessage);
        if (!newTimeInfo) {
            return { message: 'Format waktu tidak valid. Silakan coba lagi.' };
        }
        
        try {
            await this.updateEventTime(this.pendingConflictEvent.id, newTimeInfo.time);
            
            this.pendingConflictEvent = null;
            this.aiStatus = 'idle';
            this.currentConflict = null;
            
            return { message: `Berhasil memindahkan "${this.pendingConflictEvent.title}" ke ${newTimeInfo.time}.` };
        } catch (error) {
            return { message: 'Gagal mengubah jadwal. Silakan coba lagi.' };
        }
    }


   async handleTimeChange(userMessage) {
        if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
        
        if (userMessage.toLowerCase().includes('batal')) {
            this.currentConflict = null;
            this.aiStatus = 'idle';
            return { message: 'Penambahan jadwal dibatalkan.' };
        }
        
        const newTimeInfo = this.extractTimeFromMessage(userMessage);
        if (!newTimeInfo) {
            return { message: 'Format waktu tidak valid. Silakan coba lagi dengan format seperti "jam 3 sore" atau "15:30".' };
        }
        
        const updatedEvent = { ...this.currentConflict.newEvent, time: newTimeInfo.time };
        const newConflicts = this.checkScheduleConflicts(updatedEvent);
        
        if (newConflicts.length > 0) {
            const conflictList = newConflicts.map(c => ` ${c.time} - ${c.title}`).join('\n');
            return { 
                message: `Waktu ${newTimeInfo.time} juga bentrok dengan:
${conflictList}

Silakan pilih waktu lain atau ketik "batal".` 
            };
        }
        
        this.pendingAIEvent = updatedEvent;
        this.aiStatus = 'waiting_for_confirmation';
        this.currentConflict = null; 
        
        return {
            message: this.generateConfirmationMessage(updatedEvent)
        };
    }

    async handleExistingEventTimeChange(conflictIndex, userMessage) {
    if (!this.currentConflict) return { message: 'Tidak ada konflik jadwal yang sedang diproses.' };
    
    if (userMessage.toLowerCase().includes('batal')) {
        this.currentConflict = null;
        this.aiStatus = 'idle';
        return { message: 'Penambahan jadwal dibatalkan.' };
    }
    
    const newTimeInfo = this.extractTimeFromMessage(userMessage);
    if (!newTimeInfo) {
        return { message: 'Format waktu tidak valid. Silakan coba lagi.' };
    }
    
    const conflictEvent = this.currentConflict.conflicts[conflictIndex];
    
    try {
        await this.updateEventTime(conflictEvent.id, newTimeInfo.time);
        
        this.pendingAIEvent = this.currentConflict.newEvent;
        this.aiStatus = 'waiting_for_confirmation';
        this.currentConflict = null;
        
        return {
            message: `Berhasil memindahkan "${conflictEvent.title}" ke ${newTimeInfo.time}.
            
Sekarang, konfirmasi rencana baru Anda:
${this.generateConfirmationMessage(this.pendingAIEvent)}`
        };
    } catch (error) {
        return { message: 'Gagal mengubah jadwal. Silakan coba lagi.' };
    }
}

    extractTimeFromMessage(message) {
        const timeRegex = /(?:jam\s*|pukul\s*)?(\d{1,2})(?:[.:](\d{2}))?\s*(?:(pagi|siang|sore|malam))?/i;
        const timeMatch = message.match(timeRegex);
        
        if (!timeMatch) return null;
        
        let hour = parseInt(timeMatch[1]);
        const minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
        const period = timeMatch[3];
        
        // Adjust hour based on period
        if (period) {
            const periodLower = period.toLowerCase();
            if (periodLower === 'siang' && hour < 12) hour += 12;
            if (periodLower === 'sore' && hour < 12) hour += 12;
            if (periodLower === 'malam' && hour < 12) hour += 12;
        }
        
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        return { time };
    }

    async updateEventTime(eventId, newTime) {
        if (this.currentUser) {
            await updateDoc(doc(db, 'planner', this.editingEventId), {
                time: newTime,
                updated_at: serverTimestamp()
            });
        }
        
        const eventIndex = this.events.findIndex(e => e.id === eventId);
        if (eventIndex !== -1) {
            this.events[eventIndex].time = newTime;
            this.events[eventIndex].updatedAt = new Date().toISOString();
        }
        
        this.renderCalendar();
        this.renderEvents();
    }

    generateGeneralResponse(message) {
        const responses = {
            'bantuan': 'Saya dapat membantu Anda mengelola jadwal. Coba katakan seperti "makan siang jam 2 hari ini" atau "meeting tim besok jam 9 pagi".',
            'jadwal': 'Untuk melihat jadwal, Anda bisa lihat di kalender. Atau katakan tanggal spesifik yang ingin Anda lihat.',
            'hapus': 'Untuk menghapus jadwal, silakan klik tombol hapus pada item jadwal, atau sebutkan jadwal mana yang ingin dihapus.',
            default: 'Maaf, saya belum mengerti permintaan Anda. Coba berikan detail jadwal yang ingin ditambahkan seperti "makan siang jam 2 hari ini" atau tanyakan hal lain tentang pengelolaan jadwal.'
        };

        let response = responses.default;
        
        for (const [key, value] of Object.entries(responses)) {
            if (key !== 'default' && message.includes(key)) {
                response = value;
                break;
            }
        }

        return { message: response };
    }

    extractScheduleInfo(message) {
        // Extract schedule information from natural language
        const timeRegex = /(?:jam\s*|pukul\s*)?(\d{1,2})(?:[.:](\d{2}))?\s*(?:(pagi|siang|sore|malam))?/i;
        const dateRegex = /(hari\s*ini|besok|lusa|\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}-\d{1,2}-\d{4})/i;
        
        // Common activity patterns
        const activityPatterns = [
            { pattern: /makan\s*(siang|malam|pagi)?/i, category: 'meal' },
            { pattern: /(meeting|rapat)/i, category: 'meeting' },
            { pattern: /(belajar|kuliah|kelas)/i, category: 'academic' },
            { pattern: /(olahraga|gym|senam)/i, category: 'health' },
            { pattern: /(tugas|kerja|pekerjaan)/i, category: 'task' },
            { pattern: /(istirahat|tidur)/i, category: 'personal' },
            { pattern: /(jalan-jalan|rekreasi|liburan)/i, category: 'leisure' }
        ];

        const timeMatch = message.match(timeRegex);
        const dateMatch = message.match(dateRegex);
        
        if (!timeMatch) return null;

        let hour = parseInt(timeMatch[1]);
        const minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
        const period = timeMatch[3];

        // Adjust hour based on period
        if (period) {
            const periodLower = period.toLowerCase();
            if (periodLower === 'siang' && hour < 12) hour += 12;
            if (periodLower === 'sore' && hour < 12) hour += 12;
            if (periodLower === 'malam' && hour < 12) hour += 12;
        }

        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Determine date
        let date = new Date();
        if (dateMatch) {
            const dateStr = dateMatch[1].toLowerCase();
            if (dateStr === 'besok') {
                date.setDate(date.getDate() + 1);
            } else if (dateStr === 'lusa') {
                date.setDate(date.getDate() + 2);
            }
        }
        
        const dateStr = this.getLocalDateString(date);

        // Determine activity and category
        let title = message;
        let category = 'personal';
        
        for (const pattern of activityPatterns) {
            if (pattern.pattern.test(message)) {
                category = pattern.category;
                if (category === 'meal') {
                    if (message.includes('pagi') || message.includes('sarapan')) {
                        title = 'Sarapan';
                    } else if (message.includes('siang')) {
                        title = 'Makan Siang';
                    } else if (message.includes('malam')) {
                        title = 'Makan Malam';
                    } else {
                        title = 'Makan';
                    }
                }
                break;
            }
        }

        // Clean up title
        title = title.replace(timeRegex, '').replace(dateRegex, '').trim();
        if (!title || title.length < 3) {
            title = this.getCategoryLabel(category);
        }

        return {
            title: this.capitalizeFirst(title),
            category: category,
            date: dateStr,
            time: time,
            description: '',
            priority: 'sedang'
        };
    }

    checkScheduleConflicts(newEvent) {
        return this.events.filter(event => 
            event.date === newEvent.date && 
            Math.abs(this.timeToMinutes(event.time) - this.timeToMinutes(newEvent.time)) < 60
        );
    }

    timeToMinutes(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    }

    async executeAIAction(action) {
        switch (action.type) {
            case 'show_ai_conflict_options':
                // Options are shown in the message, wait for user response
                break;
            case 'wait_for_new_time':
                // Wait for user to provide new time
                break;
            case 'wait_for_conflict_selection':
                // Wait for user to select which conflict to modify
                break;
            default:
                console.log('Unknown AI action:', action.type);
        }
    }

    // Perbaikan pada fungsi saveAIEvent di planner.js

async saveAIEvent(eventData) {
    try {
        // Handle both string responses (old format) and object data (new format)
        let eventToSave;
        
        if (typeof eventData === 'string') {
            // Parse string format (legacy support)
            const lines = eventData.split('\n');
            eventToSave = {};
            
            for (const line of lines) {
                if (line.trim().startsWith('Judul:')) {
                    eventToSave.title = line.split('Judul:')[1].trim();
                } else if (line.trim().startsWith('Kategori:')) {
                    eventToSave.category = line.split('Kategori:')[1].trim();
                } else if (line.trim().startsWith('Prioritas:')) {
                    eventToSave.priority = line.split('Prioritas:')[1].trim();
                } else if (line.trim().startsWith('Tanggal:')) {
                    eventToSave.date = line.split('Tanggal:')[1].trim();
                } else if (line.trim().startsWith('Waktu:')) {
                    eventToSave.time = line.split('Waktu:')[1].trim();
                }
            }
        } else if (typeof eventData === 'object' && eventData !== null) {
            // Use object data directly (current format)
            eventToSave = eventData;
        } else {
            throw new Error('Invalid event data format');
        }

        // Validate required fields
        if (!eventToSave.title || !eventToSave.date || !eventToSave.time) {
            throw new Error('Missing required event data (title, date, or time)');
        }

        // Ensure user is authenticated
        if (!this.currentUser?.uid) {
            throw new Error('User not authenticated');
        }

        this.showLoading(true);

        // Create start and end datetime
        const startDateTime = new Date(`${eventToSave.date}T${eventToSave.time}:00`);
        if (isNaN(startDateTime.getTime())) {
            throw new Error('Invalid date/time format');
        }
        
        const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // +1 hour

        // Prepare event data for Firestore
        const firestoreEventData = {
            title: eventToSave.title,
            description: eventToSave.description || '',
            category: eventToSave.category || 'lainnya',
            priority: eventToSave.priority || 'sedang',
            numericPriority: this.getPriorityNumeric(eventToSave.priority || 'sedang'),
            date: eventToSave.date,
            time: eventToSave.time,
            completed: false,
            start: startDateTime.toISOString(),
            end: endDateTime.toISOString(),
            user_id: this.currentUser.uid,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp()
        };

        // Save to Firestore
        const docRef = await addDoc(collection(db, 'planner'), firestoreEventData);
        console.log("AI event saved with ID:", docRef.id);

        // If it's a task category, also create a task
        if (firestoreEventData.category === 'tugas') {
            const taskData = {
                title: firestoreEventData.title,
                desc: firestoreEventData.description,
                priority: firestoreEventData.priority,
                day: startDateTime,
                user_id: this.currentUser.uid,
                is_completed: false,
                completed_at: completed ? serverTimestamp() : null,
                created_at: serverTimestamp(),
                updated_at: serverTimestamp(),
                planner_event_id: docRef.id
            };

            const taskRef = await addDoc(collection(db, 'task'), taskData);
            
            // Update planner event with task_id
            await updateDoc(doc(db, 'planner', docRef.id), {
                task_id: taskRef.id
            });
        }

        // Add to local events array
        const newLocalEvent = {
            id: docRef.id,
            ...firestoreEventData,
            createdAt: new Date().toISOString()
        };
        
        this.events.push(newLocalEvent);

        // Update UI
        this.renderCalendar();
        this.renderEvents();
        this.updateStats();

        // Show success message
        this.showNotification(`Rencana "${eventToSave.title}" berhasil ditambahkan`, 'success');
        
        // Send notification (if function exists)
        if (typeof this.sendTelegramNotification === 'function') {
            await this.sendTelegramNotification(
                `Rencana "${eventToSave.title}" berhasil ditambahkan`,
                `Tanggal: ${eventToSave.date}, Waktu: ${eventToSave.time}`
            );
        }

        return true;

    } catch (error) {
        console.error("Error saving AI event:", error);
        this.showNotification('Gagal menyimpan rencana: ' + error.message, 'error');
        return false;
    } finally {
        this.showLoading(false);
    }
}

// Helper function to convert priority to numeric value
getPriorityNumeric(priority) {
    switch(priority?.toLowerCase()) {
        case 'tinggi': return 3;
        case 'sedang': return 2;
        case 'rendah': return 1;
        default: return 2;
    }
}

formatDateFromAI(dateStr) {
    const parts = dateStr.split(' ');
    if (parts.length < 3) return dateStr;

    const day = parts[0];
    const month = this.monthNames.indexOf(parts[1]);
    const year = parts[2];

    if (month === -1) return dateStr;

    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

    closePriorityModal() {
        const modal = document.getElementById('priorityModal');
        if (modal) {
            modal.style.display = 'none';
        }
        this.pendingAIEvent = null;
    }

    async selectPriority(priority) {
        if (!this.pendingAIEvent) return;

        this.pendingAIEvent.priority = priority;
        
        try {
            await this.saveAIEvent(this.pendingAIEvent);
            this.closePriorityModal();
            
            const priorityLabel = this.getPriorityLabel(priority);
            this.addAIMessage(`Berhasil menambahkan "${this.pendingAIEvent.title}" dengan prioritas ${priorityLabel}. Rencana telah disimpan!`);
            
        } catch (error) {
            console.error('Error saving AI event:', error);
            this.addAIMessage('Maaf, terjadi kesalahan saat menyimpan rencana. Silakan coba lagi.');
        }
        
        this.pendingAIEvent = null;
    }

    closeConflictModal() {
        const modal = document.getElementById('conflictModal');
        if (modal) {
            modal.style.display = 'none';
        }
        this.currentConflict = null;
    }

    resolveConflict() {
        this.closeConflictModal();
    }

    addUserMessage(message) {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;

        const messageEl = document.createElement('div');
        messageEl.classList.add('user-message');
        messageEl.innerHTML = `<div class="message-content">${this.escapeHtml(message)}</div>`;
        
        chatMessages.appendChild(messageEl);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    addAIMessage(message) {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;

        const messageEl = document.createElement('div');
        messageEl.classList.add('ai-message');
        messageEl.innerHTML = `<div class="message-content">${this.formatAIMessage(message)}</div>`;
        
        chatMessages.appendChild(messageEl);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    formatAIMessage(message) {
        // Convert markdown-like formatting to HTML
        return message
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    openModal(eventId = null, selectedDate = null) {
        if (!this.currentUser) {
            this.requireLogin('menambah rencana');
            return;
        }

        const modal = document.getElementById('eventModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('eventForm');

        if (!modal || !modalTitle || !form) return;

        form.reset();

        if (eventId) {
            // Edit mode
            this.editingEventId = eventId;
            const event = this.events.find(e => e.id === eventId);
            if (event) {
                modalTitle.textContent = 'Edit Rencana';
                document.getElementById('eventTitle').value = event.title;
                document.getElementById('eventDate').value = event.date;
                document.getElementById('eventTime').value = event.time;
                document.getElementById('eventDescription').value = event.description || '';
                document.getElementById('eventCategory').value = event.category;
                document.getElementById('eventPriority').value = event.priority || 'sedang';
                document.getElementById('eventCompleted').checked = event.completed || false;
            }
        } else {
            // Add mode
            this.editingEventId = null;
            modalTitle.textContent = 'Tambah Rencana Baru';
            
            let defaultDate;
            if (selectedDate) {
                defaultDate = selectedDate;
            } else if (this.selectedDate) {
                defaultDate = this.selectedDate;
            } else {
                defaultDate = new Date();
            }
            
            document.getElementById('eventDate').value = this.getLocalDateString(defaultDate);
        }

        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        const modal = document.getElementById('eventModal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
            this.editingEventId = null;
        }
    }

    async saveEventWithConflictCheck() {
        if (!this.currentUser) {
        this.requireLogin('menyimpan rencana');
        return;
    }
        const title = document.getElementById('eventTitle')?.value.trim();
        const date = document.getElementById('eventDate')?.value;
        const time = document.getElementById('eventTime')?.value;
        const description = document.getElementById('eventDescription')?.value.trim();
        const category = document.getElementById('eventCategory')?.value;
        const priority = document.getElementById('eventPriority')?.value || 'sedang';
        const completed = document.getElementById('eventCompleted')?.checked || false;

        if (!title || !date || !time || !category) {
            alert('Mohon lengkapi semua field yang wajib diisi');
            return;
        }

        const eventData = {
    title,
    description: description || '',
    category,
    priority,
    date,
    time,
    completed,
    updatedAt: firebase.firestore.Timestamp.now(), // ✅ Perbaiki baris ini
    user_id: this.currentUser.uid, // ✅ Pastikan baris ini ada
};

        // Check for conflicts only if not editing or if time/date changed
        if (!this.editingEventId) {
            const conflicts = this.checkScheduleConflicts(eventData);
            if (conflicts.length > 0) {
                this.currentConflict = {
                    newEvent: eventData,
                    conflicts: conflicts,
                    isManualAdd: true
                };
                this.showConflictModal(conflicts, eventData);
                return;
            }
        }

        // No conflicts, save normally
        await this.saveEvent();
    }

    async saveEvent() {
    if (!this.currentUser) {
        this.requireLogin('menyimpan rencana');
        return;
    }

    const title = document.getElementById('eventTitle')?.value.trim();
    const date = document.getElementById('eventDate')?.value;
    const time = document.getElementById('eventTime')?.value;
    const description = document.getElementById('eventDescription')?.value.trim();
    const category = document.getElementById('eventCategory')?.value;
    const priority = document.getElementById('eventPriority')?.value || 'sedang';
    const completed = document.getElementById('eventCompleted')?.checked || false;

    if (!title || !date || !time || !category) {
        alert('Mohon lengkapi semua field yang wajib diisi');
        return;
    }

    this.showLoading(true);

    try {
        // Create start and end datetime
        const startDateTime = new Date(`${date}T${time}:00`);
        const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // +1 hour

        const eventData = {
            title,
            description: description || '',
            category,
            priority,
            date,
            time,
            completed,
            start: startDateTime.toISOString(),
            end: endDateTime.toISOString(),
            user_id: this.currentUser.uid
        };

        let wasStatusChanged = false;
        
        // ================== EDIT MODE ==================
        if (this.editingEventId) {
            const existingEvent = this.events.find(e => e.id === this.editingEventId);
            
            // Check if completed status changed
            if (existingEvent && existingEvent.completed !== completed) {
                wasStatusChanged = true;
            }

            if (this.currentUser) {
                await updateDoc(doc(db, 'planner', this.editingEventId), {
                    ...eventData,
                    updated_at: serverTimestamp()
                });
            }

            const index = this.events.findIndex(e => e.id === this.editingEventId);
            if (index !== -1) {
                this.events[index] = { ...this.events[index], ...eventData };
            }

            // Update task terkait jika ada
            const event = this.events.find(e => e.id === this.editingEventId);
            if (event?.category === 'tugas' && event?.task_id) {
                const dueDateObj = new Date(`${date}T${time}`);
                await updateDoc(doc(db, 'task', event.task_id), {
                    title,
                    desc: description,
                    priority,
                    day: dueDateObj,
                    completed_at: completed ? serverTimestamp() : null,
                    updated_at: serverTimestamp()
                });
            }

            this.showNotification('Rencana berhasil diupdate', 'success');
            await this.sendTelegramNotification(`Rencana "${title}" berhasil diupdate`, `Tanggal: ${date}, Waktu: ${time}`);

        // ================== ADD MODE ==================
        } else {
            if (!this.currentUser?.uid) {
                throw new Error('User tidak terautentikasi');
            }
            
            let newEventId;
            if (this.currentUser) {
                const docRef = await addDoc(collection(db, 'planner'), {
                    ...eventData,
                    created_at: serverTimestamp(),
                    updated_at: serverTimestamp()
                });
                newEventId = docRef.id;

                // Kalau event kategori "tugas", buat juga task baru
                if (category === 'tugas') {
                    const dueDateObj = new Date(`${date}T${time}`);
                    const taskDataForFirestore = {
                        title,
                        desc: description,
                        priority,
                        day: dueDateObj,
                        user_id: this.currentUser.uid,
                        completed_at: completed ? serverTimestamp() : null,
                        created_at: serverTimestamp(),
                        updated_at: serverTimestamp(),
                        planner_event_id: newEventId
                    };

                    const taskRef = await addDoc(collection(db, 'task'), taskDataForFirestore);

                    // update event planner supaya punya task_id
                    await updateDoc(doc(db, 'planner', newEventId), {
                        task_id: taskRef.id
                    });
                }
            }

            const newEvent = {
                id: newEventId,
                ...eventData,
                createdAt: new Date().toISOString()
            };

            if (completed) {
                newEvent.completedAt = new Date().toISOString();
                this.historyEvents.push(newEvent);
            } else {
                this.events.push(newEvent);
            }

            this.showNotification('Rencana berhasil ditambahkan', 'success');
            await this.sendTelegramNotification(`Rencana "${title}" berhasil ditambahkan`, `Tanggal: ${date}, Waktu: ${time}`);
        }
        
        // Update productivity data after successful save
        if (this.currentUser && window.updateProductivityData) {
            try {
                await window.updateProductivityData(this.currentUser.uid);
            } catch (error) {
                console.error("Error updating productivity:", error);
            }
        }

        this.renderCalendar();
        this.renderEvents();
        this.updateStats();

    } catch (error) {
        console.error("Error saving event:", error);
        this.showNotification('Gagal menyimpan rencana: ' + error.message, 'error');
    } finally {
        this.showLoading(false);
        this.closeModal();
    }
}
// Fungsi untuk mengirim notifikasi ke Telegram
async sendTelegramNotification(title, message) {
    const botToken = '8476390301:AAENrZyB4MTVITKbuP07NDILbq0LzJIJtjo'; // Ganti dengan token bot Anda
    const chatId = 'YOUR_CHA'; // Ganti dengan chat ID Anda
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const payload = {
        chat_id: chatId,
        text: `${title}\n${message}`,
        parse_mode: 'HTML'
    };
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            throw new Error('Failed to send notification to Telegram');
        }
    } catch (error) {
        console.error('Error sending Telegram notification:', error);
    }
}


    showConflictModal(conflicts, newEvent) {
        if (!newEvent || !newEvent.time || !newEvent.date) {
        console.error("Data acara baru tidak lengkap.");
        return;
    }
        const modal = document.getElementById('conflictModal');
        const conflictText = document.getElementById('conflictText');
        const suggestions = document.getElementById('conflictSuggestions');
        
        if (modal && conflictText && suggestions) {
            conflictText.innerHTML = `Jadwal bentrok ditemukan pada ${newEvent.time} tanggal ${this.formatDate(newEvent.date)}:`;
            
            suggestions.innerHTML = `
                <h4>Pilihan Solusi:</h4>
                <div class="conflict-suggestion" onclick="plannerManager.handleManualConflictOption(1)">
                    <strong>1. Tetap tambahkan berbarengan</strong>
                    <small>Jadwal akan ditambahkan meskipun bentrok</small>
                </div>
                <div class="conflict-suggestion" onclick="plannerManager.handleManualConflictOption(2)">
                    <strong>2. Ubah waktu rencana baru</strong>
                    <small>Pilih waktu lain untuk rencana "${newEvent.title}"</small>
                </div>
                <div class="conflict-suggestion" onclick="plannerManager.handleManualConflictOption(3)">
                    <strong>3. Ubah waktu rencana yang ada</strong>
                    <small>Pindahkan jadwal yang sudah ada sebelumnya</small>
                </div>
            `;
            
            conflicts.forEach(conflict => {
            const conflictEl = document.createElement('div');
            conflictEl.style.cssText = 'background: #fff3e0; padding: 8px; margin: 5px 0; border-radius: 4px; border-left: 3px solid #ff9800;';
            conflictEl.innerHTML = `<strong>${conflict.title}</strong><br><small>${conflict.time} - ${this.getCategoryLabel(conflict.category)}</small>`;
            conflictText.appendChild(conflictEl);
        });
        
        modal.style.display = 'block';
        }
    }

    async handleManualConflictOption(option) {
        if (!this.currentConflict) return;
        
        this.closeConflictModal();
        
        switch(option) {
            case 1:
                // Add anyway
                await this.saveEvent();
                break;
            case 2:
                // Change new event time
                this.showTimeChangePrompt('new');
                break;
            case 3:
                // Change existing event time
                this.showExistingEventSelection();
                break;
        }
    }

    showTimeChangePrompt(target) {
        const newTime = prompt('Masukkan waktu baru (format HH:MM, contoh: 14:30):');
        if (newTime && /^\d{2}:\d{2}$/.test(newTime)) {
            if (target === 'new') {
                document.getElementById('eventTime').value = newTime;
                this.saveEvent();
            }
        } else if (newTime !== null) {
            alert('Format waktu tidak valid. Gunakan format HH:MM (contoh: 14:30)');
        }
    }

    showExistingEventSelection() {
        if (!this.currentConflict) return;
        
        const conflicts = this.currentConflict.conflicts;
        const options = conflicts.map((c, i) => `${i + 1}. ${c.time} - ${c.title}`).join('\n');
        
        const selection = prompt(`Pilih jadwal yang ingin diubah:\n\n${options}\n\nMasukkan nomor (1-${conflicts.length}):`);
        const index = parseInt(selection) - 1;
        
        if (index >= 0 && index < conflicts.length) {
            const newTime = prompt(`Masukkan waktu baru untuk "${conflicts[index].title}" (format HH:MM, contoh: 14:30):`);
            if (newTime && /^\d{2}:\d{2}$/.test(newTime)) {
                this.updateEventTime(conflicts[index].id, newTime).then(() => {
                    this.saveEvent();
                });
            } else if (newTime !== null) {
                alert('Format waktu tidak valid. Gunakan format HH:MM (contoh: 14:30)');
            }
        }
    }

    async completeEvent(eventId) {
        return await completeEventUnified.call(this, eventId);
    }
// Method helper untuk wait Firebase ready (jika dibutuhkan)
async waitForFirebaseReady(timeoutMs = 10000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeoutMs) {
        if (window.db && window.auth && this.currentUser) {
            console.log("Firebase ready!");
            return true;
        }
        
        console.log("Waiting for Firebase to be ready...");
        await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    console.error("Firebase ready timeout");
    return false;
}

// Method helper untuk update productivity data
async updateProductivityDataSafely() {
    if (!this.currentUser?.uid) {
        console.log("User tidak tersedia untuk update productivity");
        return;
    }

    let attempts = 0;
    const maxAttempts = 50;
    const waitTime = 100;
    
    while (!window.updateProductivityData && attempts < maxAttempts) {
        console.log(`Menunggu updateProductivityData... percobaan ${attempts + 1}/${maxAttempts}`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        attempts++;
    }
    
    if (window.updateProductivityData && typeof window.updateProductivityData === 'function') {
        console.log("Memanggil updateProductivityData...");
        await window.updateProductivityData(this.currentUser.uid);
        console.log("updateProductivityData berhasil dipanggil");
    } else {
        console.warn("updateProductivityData tidak tersedia setelah timeout");
        
        // Fallback: panggil calculateAndSaveProductivity langsung jika tersedia
        if (window.calculateAndSaveProductivity && typeof window.calculateAndSaveProductivity === 'function') {
            console.log("Menggunakan fallback calculateAndSaveProductivity...");
            try {
                await window.calculateAndSaveProductivity(this.currentUser.uid);
                console.log("calculateAndSaveProductivity berhasil dipanggil");
            } catch (fallbackError) {
                console.error("Error pada fallback productivity update:", fallbackError);
            }
        }
    }
}

// Method helper untuk debug Firebase status
debugFirebaseStatus() {
    console.log("=== Firebase Debug Status ===");
    console.log("window.db:", !!window.db);
    console.log("window.auth:", !!window.auth);
    console.log("this.currentUser:", !!this.currentUser);
    console.log("currentUser.uid:", this.currentUser?.uid);
    
    // Test basic read access
    if (window.db && this.currentUser) {
        const testFirestoreAccess = async () => {
            try {
                const { collection, query, where, limit, getDocs } = await import('https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js');
                const testQuery = query(
                    collection(window.db, 'planner'),
                    where('user_id', '==', this.currentUser.uid),
                    limit(1)
                );
                await getDocs(testQuery);
                console.log("✅ Firestore read access OK");
            } catch (error) {
                console.log("❌ Firestore access error:", error.code, error.message);
            }
        };
        testFirestoreAccess();
    }
}
    async debugProductivity() {
        console.log("=== DEBUG PRODUCTIVITY ===");
        console.log("Current user:", this.currentUser?.uid);
        console.log("updateProductivityData exists:", !!window.updateProductivityData);
        console.log("History events:", this.historyEvents.length);
        
        const today = new Date().toISOString().split('T')[0];
        const todayCompleted = this.historyEvents.filter(e => 
            e.completedAt && e.completedAt.startsWith(today)
        );
        console.log("Completed today:", todayCompleted);
        
        if (window.updateProductivityData && this.currentUser) {
            console.log("Manual trigger productivity update...");
            await window.updateProductivityData(this.currentUser.uid);
        }
    }

    async deleteEvent(eventId) {
        if (!this.currentUser) {
            this.requireLogin('menghapus rencana');
            return;
        }

        if (!confirm('Apakah Anda yakin ingin menghapus rencana ini?')) return;

        try {
            if (this.currentUser) {
                await deleteDoc(doc(db, 'planner', eventId));
                if (event?.category === 'tugas' && event?.task_id) {
            try {
                await db.collection('task').doc(event.task_id).delete();
                console.log("Task terkait juga berhasil dihapus:", event.task_id);
            } catch (err) {
                console.error("Gagal menghapus task terkait:", err);
            }
        }

            }

            this.events = this.events.filter(event => event.id !== eventId);
                    this.historyEvents = this.historyEvents.filter(e => e.id !== eventId);

            this.renderCalendar();
            this.renderEvents();
            this.updateStats();
            this.showNotification('Rencana berhasil dihapus', 'success');
            
        } catch (error) {
            console.error('Error deleting event:', error);
            this.showNotification('Gagal menghapus rencana: ' + error.message, 'error');
        }
    }

    renderEvents() {
        const eventsList = document.getElementById('eventsList');
        const emptyState = document.getElementById('emptyState');
        const eventsTitle = document.getElementById('eventsTitle');

        if (!eventsList || !eventsTitle) return;

        let filteredEvents = this.events;
        let titleText = 'Rencana Mendatang';

        if (this.selectedDate) {
            const selectedDateStr =
            this.selectedDate.getFullYear() + "-" +
            String(this.selectedDate.getMonth() + 1).padStart(2, '0') + "-" +
            String(this.selectedDate.getDate()).padStart(2, '0');
          
            filteredEvents = this.events.filter(event => event.date === selectedDateStr);
            titleText = `Rencana ${this.formatDateIndonesian(this.selectedDate)}`;
        } else {
            // Show upcoming events
            const todayStr = this.getLocalDateString(new Date());
const nextWeek = new Date();
nextWeek.setDate(nextWeek.getDate() + 7);
const nextWeekStr = this.getLocalDateString(nextWeek);

filteredEvents = this.events.filter(event => {
  const d = event.date; // sudah 'YYYY-MM-DD' lokal
  return d >= todayStr && d <= nextWeekStr;
});

        }

        eventsTitle.textContent = titleText;

        // Sort events by date and time
        filteredEvents.sort((a, b) => {
            const dateA = new Date(a.date + 'T' + a.time);
            const dateB = new Date(b.date + 'T' + b.time);
            return dateA - dateB;
        });

        eventsList.innerHTML = '';

        if (filteredEvents.length === 0) {
            if (emptyState) {
                eventsList.appendChild(emptyState.cloneNode(true));
            }
            return;
        }

        filteredEvents.forEach(event => {
            const eventElement = document.createElement('div');
            eventElement.classList.add('event-item');
            eventElement.classList.add(`category-${event.category}`);
        
            const eventDate = new Date(event.date);
            const formattedDate = this.formatDateIndonesian(eventDate);
            const formattedTime = this.formatTime(event.time);
            const priorityLabel = this.getPriorityLabel(event.priority || 'sedang');
        
            eventElement.innerHTML = `
                <div class="event-header">
                    <div class="event-title">${this.escapeHtml(event.title)}</div>
                    <div>
                        <span class="event-category">${this.getCategoryLabel(event.category)}</span>
                        <span class="event-priority ${event.priority || 'sedang'}">${priorityLabel}</span>
                    </div>
                </div>
                <div class="event-meta">
                    <span><i class="fas fa-calendar"></i> ${formattedDate}</span>
                    <span><i class="fas fa-clock"></i> ${formattedTime}</span>
                </div>
                ${event.description ? `<div class="event-description">${this.escapeHtml(event.description)}</div>` : ''}
                <div class="event-actions">
                    <button class="btn-complete ${event.completed ? 'completed' : ''}" 
            onclick="handlePlannerComplete('${event.id}', '${event.task_id || ''}')">
        ✓ Selesai ${event.completed ? '✓ Selesai' : ''}
    </button>
                    <button class="btn-edit">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn-delete">
                        <i class="fas fa-trash-alt"></i> Hapus
                    </button>
                </div>
            `;
        
            // <-- Pasang event listener di sini
            const completeBtn = eventElement.querySelector('.btn-complete');
            completeBtn.addEventListener('click', () => {
                this.completeEvent(event.id);
            });
        
            const editBtn = eventElement.querySelector('.btn-edit');
            editBtn.addEventListener('click', () => {
                this.openModal(event.id);
            });
        
            const deleteBtn = eventElement.querySelector('.btn-delete');
            deleteBtn.addEventListener('click', () => {
                this.deleteEvent(event.id);
            });
        
            eventsList.appendChild(eventElement);
        });        
    }

    renderHistory() {
        const historyList = document.getElementById('historyList');
        if (!historyList) return;
        
        historyList.innerHTML = '';
        
        if (this.historyEvents.length === 0) {
            historyList.innerHTML = '<p class="text-center text-secondary">Tidak ada rencana yang selesai.</p>';
            return;
        }

        this.historyEvents.forEach(event => {
            const historyItem = document.createElement('div');
            historyItem.classList.add('history-item');

            const completedAt = event.updatedAt ? new Date(event.updatedAt) : new Date(event.createdAt);
            const formattedDate = this.formatDateIndonesian(completedAt);
            
            // Perbaikan di sini: Tambahkan pengecekan null sebelum memanggil formatTime
            const eventTime = event.time ? this.formatTime(event.time) : 'Tidak ada waktu';

            historyItem.innerHTML = `
                <div class="history-item-content">
                    <span class="history-item-date">${formattedDate}</span>
                    <span class="history-item-title">${event.title}</span>
                </div>
                <div class="history-item-meta">
                    <span class="history-item-time">${eventTime}</span>
                    <span class="history-item-category">${event.category}</span>
                </div>
            `;
            historyList.appendChild(historyItem);
        });
    }

    updateStats() {
        const totalEvents = this.events.length;
        const today = this.getLocalDateString(new Date());
        const todayEvents = this.events.filter(event => event.date === today).length;

        const totalEventsEl = document.getElementById('totalEvents');
        const todayEventsEl = document.getElementById('todayEvents');

        if (totalEventsEl) totalEventsEl.textContent = totalEvents;
        if (todayEventsEl) todayEventsEl.textContent = todayEvents;
    }

    // MODIFIKASI checkEventStatuses UNTUK INCLUDE PRODUCTIVITY UPDATE
    // planner.js (Versi Perbaikan Lengkap untuk checkEventStatuses)

async checkEventStatuses() {
    if (!this.currentUser) return;

    const now = new Date();
    const eventsToMove = [];

    // Mengambil events dari memori lokal untuk efisiensi
    // Ini menghindari query database berulang
    this.events.forEach(event => {
        // Pastikan event.date dan event.time tidak null atau undefined
        if (event.date && event.time) {
            const eventDateTime = new Date(`${event.date}T${event.time}`);
            if (eventDateTime < now && !event.completed) {
                eventsToMove.push(event);
            }
        }
    });

    if (eventsToMove.length === 0) return;

    console.log(`Auto-completing ${eventsToMove.length} overdue events`);

    for (const event of eventsToMove) {
        try {
            // Perbarui di koleksi 'planner' menggunakan sintaks v9
            const plannerRef = doc(db, 'planner', event.id);
            await updateDoc(plannerRef, {
                completed: true,
                updated_at: serverTimestamp() // Gunakan serverTimestamp yang diimpor
            });

            // Perbarui status di koleksi 'task'
            if (event.planner_event_id) {
                const taskQuery = query(collection(db, 'task'), where('planner_event_id', '==', event.id));
                const taskSnapshot = await getDocs(taskQuery);
                
                if (!taskSnapshot.empty) {
                    taskSnapshot.forEach(async (taskDoc) => {
                        const taskRef = doc(db, 'task', taskDoc.id);
                        await updateDoc(taskRef, {
                            is_completed: true,
                            updated_at: serverTimestamp()
                        });
                    });
                }
            }

            // Perbarui di memori lokal
            event.completed = true;
            event.updatedAt = new Date().toISOString();

            // Pindahkan dari events → historyEvents
            this.events = this.events.filter(e => e.id !== event.id);
            this.historyEvents.push(event);

        } catch (error) {
            console.error('Auto complete error:', error);
        }
    }

    // Render ulang UI setelah semua update selesai
    this.renderCalendar();
    this.renderEvents();
    this.renderHistory();
    this.updateStats();

    // UPDATE PRODUCTIVITY DATA SETELAH AUTO COMPLETE
    if (this.currentUser && window.updateProductivityData) {
        console.log("Updating productivity after auto-complete...");
        try {
            await window.updateProductivityData(this.currentUser.uid);
        } catch (error) {
            console.error("Error updating productivity after auto-complete:", error);
        }
    }
}


    searchEvents(searchTerm) {
        if (!searchTerm.trim()) {
            this.renderEvents();
            return;
        }

        const eventsList = document.getElementById('eventsList');
        if (!eventsList) return;

        const filteredEvents = this.events.filter(event => 
            event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (event.description && event.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
            this.getCategoryLabel(event.category).toLowerCase().includes(searchTerm.toLowerCase())
        );

        eventsList.innerHTML = '';

        if (filteredEvents.length === 0) {
            eventsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-text">Tidak ada rencana yang ditemukan</div>
                    <div class="empty-state-subtext">Coba kata kunci yang berbeda</div>
                </div>
            `;
            return;
        }

        filteredEvents.forEach(event => {
            const eventElement = document.createElement('div');
            eventElement.classList.add('event-item');
            eventElement.classList.add(`category-${event.category}`);

            const eventDate = new Date(event.date + "T00:00:00");
            const formattedDate = this.formatDateIndonesian(new Date(eventDate));
            const formattedTime = this.formatTime(event.time);
            const priorityLabel = this.getPriorityLabel(event.priority || 'sedang');

            eventElement.innerHTML = `
                <div class="event-header">
                    <div class="event-title">${this.escapeHtml(event.title)}</div>
                    <div>
                        <span class="event-category">${this.getCategoryLabel(event.category)}</span>
                        <span class="event-priority ${event.priority || 'sedang'}">${priorityLabel}</span>
                    </div>
                </div>
                <div class="event-meta">
                    <span><i class="fas fa-calendar"></i> ${formattedDate}</span>
                    <span><i class="fas fa-clock"></i> ${formattedTime}</span>
                </div>
                ${event.description ? `<div class="event-description">${this.escapeHtml(event.description)}</div>` : ''}
                <div class="event-actions">
                    <button class="btn-complete" onclick="plannerManager.completeEvent('${event.id}')">
                        ✓ Selesai
                    </button>
                    <button class="btn-edit" onclick="plannerManager.openModal('${event.id}')">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn-delete" onclick="plannerManager.deleteEvent('${event.id}')">
                        <i class="fas fa-trash-alt"></i> Hapus
                    </button>
                </div>
            `;

            eventsList.appendChild(eventElement);
        });
    }

    showLoading(show) {
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = show ? 'flex' : 'none';
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: 'Inter', sans-serif;
            font-size: 14px;
            max-width: 300px;
            animation: slideInRight 0.3s ease;
        `;
        notification.textContent = message;

        // Add animation keyframes if not exists
        if (!document.getElementById('notificationStyles')) {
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

        document.body.appendChild(notification);

        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Helper functions
    formatDateIndonesian(date) {
        const day = date.getDate();
        const month = this.monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day} ${month} ${year}`;
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        return this.formatDateIndonesian(date);
    }

   formatTime(timeStr) {
        // Pengecekan keamanan: Pastikan inputnya valid sebelum diproses
        if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) {
            console.warn('⚠️ formatTime menerima input yang tidak valid:', timeStr);
            return 'Tidak ada waktu';
        }

        // Pisahkan jam dan menit
        const [hour, minute] = timeStr.split(':');
        
        // Pastikan kedua bagian ada sebelum mengembalikan
        if (hour && minute) {
            return `${hour}:${minute}`;
        }
        
        // Kembalikan nilai default jika ada masalah
        return 'Tidak ada waktu';
    }

    getCategoryLabel(category) {
        const labels = {
            'meeting': 'Meeting',
            'task': 'Tugas',
            'reminder': 'Pengingat',
            'personal': 'Personal',
            'academic': 'Akademik',
            'meal': 'Makan',
            'health': 'Kesehatan',
            'leisure': 'Rekreasi'
        };
        return labels[category] || category;
    }

    getPriorityLabel(priority) {
        const labels = {
            'tinggi': 'Tinggi',
            'sedang': 'Sedang',
            'rendah': 'Rendah'
        };
        return labels[priority] || 'Sedang';
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

// ====================================
// UTILITY FUNCTIONS - Letakkan di bagian atas file
// ====================================

/**
 * Standardized completion fields untuk semua jenis task/event/planner
 */
function getCompletionFields(completed = true) {
    return {
        completed: completed,
        is_completed: completed,
        attended: completed,
        status: completed ? 'completed' : 'pending',
        completedAt: completed ? serverTimestamp() : null,
        updated_at: serverTimestamp()
    };
}

/**
 * Wait for database instance dengan timeout
 */
async function waitForDatabase(maxAttempts = 50) {
    let db = window.db;
    let attempts = 0;
    
    while (!db && attempts < maxAttempts) {
        console.log(`Menunggu database instance... percobaan ${attempts + 1}`);
        await new Promise(resolve => setTimeout(resolve, 100));
        db = window.db;
        attempts++;
    }
    
    if (!db) {
        throw new Error('Database instance tidak tersedia setelah timeout');
    }
    
    return db;
}

/**
 * Wait for productivity function dengan timeout
 */
async function waitForProductivityFunction(maxAttempts = 50) {
    let attempts = 0;
    
    return new Promise((resolve) => {
        const checkFunction = () => {
            attempts++;
            if (window.updateProductivityData && typeof window.updateProductivityData === 'function') {
                console.log("updateProductivityData found");
                resolve(true);
            } else if (attempts >= maxAttempts) {
                console.error("updateProductivityData not found after waiting");
                resolve(false);
            } else {
                setTimeout(checkFunction, 100);
            }
        };
        checkFunction();
    });
}

/**
 * Update productivity data dengan error handling
 */
async function updateProductivitySafely(uid) {
    try {
        const dailyStats = calculateDailyStats(); // ini yang return undefined
        
        // TAMBAH INI - Remove undefined values
        const cleanData = {};
        const rawData = {
            daily_stats: dailyStats || {}, // fallback ke empty object
            // ... field lain
        };
        
        // Filter undefined values
        Object.keys(rawData).forEach(key => {
            if (rawData[key] !== undefined) {
                cleanData[key] = rawData[key];
            }
        });
        
        await setDoc(doc(db, 'productivity', docId), cleanData);
 
        const functionReady = await waitForProductivityFunction();
        
        if (functionReady && uid) {
            console.log("Memanggil updateProductivityData...");
            await window.updateProductivityData(uid);
            console.log("updateProductivityData berhasil dipanggil");
            
            // Juga panggil calculateAndSaveProductivity jika tersedia
            if (typeof calculateAndSaveProductivity === 'function') {
                await calculateAndSaveProductivity(uid);
                console.log("calculateAndSaveProductivity berhasil dipanggil");
            }
        }
    } catch (error) {
        console.error("Error updating productivity:", error);
        // Jangan throw error, biarkan proses utama tetap jalan
    }
}

// ====================================
// UNIFIED COMPLETION FUNCTION
// ====================================

/**
 * Fungsi utama untuk menandai task/event/planner selesai
 * Bisa digunakan untuk semua jenis completion
 */
async function markItemCompleted(itemId, itemType = 'planner', completed = true, additionalData = {}) {
    try {
        console.log("markItemCompleted dipanggil:", { itemId, itemType, completed });
        
        // Validasi user
        const currentUser = auth.currentUser;
        if (!currentUser) {
            throw new Error('User tidak terautentikasi');
        }

        // Wait for database
        const db = await waitForDatabase();
        console.log("Database instance tersedia");

        // Import Firestore functions
        const { doc, updateDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js');
        
        // Prepare update data
        const updateData = {
            ...getCompletionFields(completed),
            ...additionalData // Untuk data tambahan spesifik
        };

        // Update main item
        const itemRef = doc(db, itemType, itemId);
        await updateDoc(itemRef, updateData);
        console.log(`${itemType} berhasil diupdate di Firestore:`, itemId);

        // Update related task jika ini adalah event dengan task_id
        if (itemType === 'planner' && additionalData.task_id && additionalData.category === 'tugas') {
            console.log("Mengupdate task terkait:", additionalData.task_id);
            try {
                const taskRef = doc(db, 'task', additionalData.task_id);
                await updateDoc(taskRef, getCompletionFields(completed));
                console.log("Task terkait berhasil diupdate");
            } catch (taskError) {
                console.error("Error updating related task:", taskError);
                // Tidak throw error, biarkan proses utama berhasil
                if (typeof showNotification === 'function') {
                    showNotification('Item selesai, tapi gagal update task terkait', 'warning');
                }
            }
        }

        // Update related planner jika ini adalah task dengan planner_id
        if (itemType === 'task' && additionalData.planner_id) {
            console.log("Mengupdate planner terkait:", additionalData.planner_id);
            try {
                const plannerRef = doc(db, 'planner', additionalData.planner_id);
                await updateDoc(plannerRef, getCompletionFields(completed));
                console.log("Planner terkait berhasil diupdate");
            } catch (plannerError) {
                console.error("Error updating related planner:", plannerError);
                if (typeof showNotification === 'function') {
                    showNotification('Task selesai, tapi gagal update planner terkait', 'warning');
                }
            }
        }

        // Update productivity data jika completed
        if (completed) {
            await updateProductivitySafely(currentUser.uid);
        }

        // Success notification
        const actionText = completed ? 'ditandai selesai' : 'dibatalkan';
        if (typeof showNotification === 'function') {
            showNotification(`${itemType} ${actionText}!`, 'success');
        }

        console.log(`${itemType} berhasil ${actionText}:`, itemId);
        return true;

    } catch (error) {
        console.error(`Error marking ${itemType} completed:`, error);
        
        let errorMessage = `Gagal menandai ${itemType} selesai`;
        
        if (error.message && error.message.includes('Database instance tidak tersedia')) {
            errorMessage = 'Database belum siap, coba lagi dalam beberapa detik';
        } else if (error.code === 'permission-denied') {
            errorMessage = 'Tidak memiliki izin untuk mengupdate data';
        } else if (error.code === 'unavailable') {
            errorMessage = 'Layanan tidak tersedia saat ini';
        } else if (error.code === 'unauthenticated') {
            errorMessage = 'Sesi expired, silakan login ulang';
        } else if (error.message) {
            errorMessage += ': ' + error.message;
        }
        
        if (typeof showNotification === 'function') {
            showNotification(errorMessage, 'error');
        }
        
        throw error;
    }
}

// ====================================
// WRAPPER FUNCTIONS - Backward Compatibility
// ====================================

/**
 * Replacement untuk completeEvent method (untuk class-based code)
 * Panggil dari dalam class dengan: await completeEventUnified.call(this, eventId)
 */
async function completeEventUnified(eventId) {
    if (!this.currentUser) {
        this.requireLogin('menandai rencana selesai');
        return;
    }

    console.log("completeEventUnified dipanggil untuk:", eventId);
    
    const eventIndex = this.events.findIndex(e => e.id === eventId);
    if (eventIndex === -1) {
        console.error("Event tidak ditemukan:", eventId);
        this.showNotification('Event tidak ditemukan', 'error');
        return;
    }

    const event = this.events[eventIndex];
    
    // Siapkan data untuk dikirim ke markItemCompleted
    const dataToUpdate = {
        category: event.category
    };

    // Tambahkan task_id ke data hanya jika properti tersebut ada di event
    if (event.task_id) {
        dataToUpdate.task_id = event.task_id;
    }

    try {
        // Gunakan unified function dengan data tambahan yang sudah divalidasi
        await markItemCompleted(eventId, 'planner', true, dataToUpdate);

        // Update local state (tetap seperti sebelumnya)
        Object.assign(event, getCompletionFields(true));
        event.completedAt = new Date().toISOString();

        // Move to history
        this.events.splice(eventIndex, 1);
        this.historyEvents.push(event);

        // Update UI
        this.renderCalendar();
        this.renderEvents();
        this.renderHistory();
        this.updateStats();
        
    } catch (error) {
        // Rollback local state jika gagal
        Object.assign(event, getCompletionFields(false));
        delete event.completedAt;
        throw error;
    }
}

async function handlePlannerComplete(plannerId, taskId = null) {
    try {
        // Get current status
        const plannerRef = doc(db, "planner", plannerId);
        const plannerSnap = await getDoc(plannerRef);
        
        if (!plannerSnap.exists()) {
            throw new Error("Planner event tidak ditemukan");
        }
        
        const currentData = plannerSnap.data();
        const newCompletedStatus = !currentData.completed;
        
        // Update planner event
        await updateDoc(plannerRef, {
            completed: newCompletedStatus,
            updated_at: Timestamp.now()
        });

        // Jika ini adalah task event, update juga tasknya
        if (taskId || currentData.task_id) {
            const actualTaskId = taskId || currentData.task_id;
            const taskRef = doc(db, "task", actualTaskId);
            await updateDoc(taskRef, {
                is_completed: newCompletedStatus,
                completed_at: newCompletedStatus ? Timestamp.now() : null,
                updated_at: Timestamp.now()
            });
        }

        // Update button UI
        const buttonElement = document.querySelector(`[onclick*="'${plannerId}'"] .btn-complete`);
        if (buttonElement) {
            updateCompleteButtonUI(buttonElement, newCompletedStatus);
        }

        // Update event item UI
        const eventItem = document.querySelector(`[data-planner-id="${plannerId}"]`);
        if (eventItem) {
            if (newCompletedStatus) {
                eventItem.classList.add('event-completed');
            } else {
                eventItem.classList.remove('event-completed');
            }
        }

        showNotification(
            newCompletedStatus ? 'Event berhasil ditandai selesai' : 'Event berhasil dibatalkan selesai', 
            'success'
        );

    } catch (error) {
        console.error("Error updating event completion:", error);
        showNotification('Gagal mengubah status. Silakan coba lagi.', 'error');
    }
}

function updateCompleteButtonUI(buttonElement, completed) {
    const icon = buttonElement.querySelector('i');
    
    if (completed) {
        buttonElement.classList.add('completed');
        buttonElement.innerHTML = '<i class="fas fa-check"></i> ✓ Selesai';
    } else {
        buttonElement.classList.remove('completed');
        buttonElement.innerHTML = '<i class="fas fa-check"></i> Selesai';
    }
}

// Setup real-time listener untuk sinkronisasi dengan task
function setupPlannerTaskSync(currentUser) {
    
    if (!currentUser) return;

    // Clear existing listeners
    if (window.plannerListeners) {
        window.plannerListeners.forEach(unsubscribe => unsubscribe());
    }
    window.plannerListeners = [];

    // Listener untuk perubahan task yang mempengaruhi planner
    const taskQuery = query(
        collection(db, "task"),
        where("user_id", "==", currentUser.uid),
        where("planner_event_id", "!=", null)
    );

    const unsubscribeTask = onSnapshot(taskQuery, (querySnapshot) => {
        querySnapshot.docChanges().forEach((change) => {
            if (change.type === "modified") {
                const taskData = change.doc.data();
                const plannerId = taskData.planner_event_id;
                const completed = taskData.is_completed;

                // Update planner UI tanpa trigger Firestore update
                updatePlannerEventUIFromTask(plannerId, completed);
            }
        });
    });

    window.plannerListeners = window.plannerListeners || [];
    window.plannerListeners.push(unsubscribeTask);
}
// Update UI planner event berdasarkan perubahan task
function updatePlannerEventUIFromTask(plannerId, completed) {
    const eventItem = document.querySelector(`[data-planner-id="${plannerId}"]`);
    if (!eventItem) return;

    // Update complete button
    const completeButton = eventItem.querySelector('.btn-complete');
    if (completeButton) {
        updateCompleteButtonUI(completeButton, completed);
    }
    
    // Update event item class
    if (completed) {
        eventItem.classList.add('event-completed');
    } else {
        eventItem.classList.remove('event-completed');
    }
}

/**
 * Replacement untuk markPlannerCompleted function
 */
async function markPlannerCompletedUnified(plannerId, uid, completed = true) {
    try {
        // Gunakan unified function
        await markItemCompleted(plannerId, 'planner', completed);

        // Update currentPlanners array jika ada (backward compatibility)
        if (typeof currentPlanners !== 'undefined') {
            const index = currentPlanners.findIndex(p => p.id === plannerId);
            if (index !== -1) {
                Object.assign(currentPlanners[index], getCompletionFields(completed));
            }
        }

    } catch (error) {
        console.error("Gagal menandai planner:", error);
        throw error;
    }
}


async function markTaskCompleted(taskId, completed = true, plannerData = {}) {
    return await markItemCompleted(taskId, 'task', completed, {
        planner_id: plannerData.planner_id
    });
}



// Export ke window object
window.markItemCompleted = markItemCompleted;
window.markPlannerCompleted = markPlannerCompletedUnified; // Replace old function
window.markTaskCompleted = markTaskCompleted;
window.completeEventUnified = completeEventUnified;

// Export utility functions
window.getCompletionFields = getCompletionFields;
window.waitForDatabase = waitForDatabase;

// Initialize the planner when DOM is loaded
let plannerManager;

document.addEventListener('DOMContentLoaded', () => {
    plannerManager = new EnhancedPlannerManager();
});

// Make functions globally accessible for onclick handlers
window.plannerManager = {
    openModal: (eventId = null, selectedDate = null) => {
        if (plannerManager) return plannerManager.openModal(eventId, selectedDate);
    },
    completeEvent: (eventId) => {
        if (plannerManager) return plannerManager.completeEvent(eventId);
    },
    deleteEvent: (eventId) => {
        if (plannerManager) return plannerManager.deleteEvent(eventId);
    },
    handleManualConflictOption: (option) => {
        if (plannerManager) return plannerManager.handleManualConflictOption(option);
    }
};

window.addEventListener('beforeunload', () => {
    if (window.plannerListeners) {
        window.plannerListeners.forEach(unsubscribe => unsubscribe());
    }

});
