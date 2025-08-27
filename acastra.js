// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { 
    collection, 
    doc, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    getDoc,
    query, 
    where, 
    orderBy, onSnapshot 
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
const auth = getAuth(app);
const db = getFirestore(app);

// OpenRouter AI Configuration
const API_CONFIG = {
    OPENROUTER_URL: 'https://openrouter.ai/api/v1/chat/completions',
    //API_KEY: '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',
    //API_KEY:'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',//, UNTUK UJI COBA KE DOSEN
    API_KEY:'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', //UNTUK UJI COBA KE DOSEN
    MODEL: 'deepseek/deepseek-r1',
    SITE_URL: 'https://yoursite.com',
    SITE_NAME: 'Academic Strategy App',
    MAX_TOKENS: 1000,
    TEMPERATURE: 0.7
};

// Program Studi UNM
const UNM_STUDY_PROGRAMS = {
    'FEB': {
        'Manajemen': 'Management',
        'Akuntansi': 'Accounting',
        'Akuntansi D4': 'Applied Accounting',
        'Pend. Akuntansi': 'Accounting Education',
        'Kewirausahaan': 'Entrepreneurship',
        'Bisnis Digital': 'Digital Business',
        'Pendidikan Ekonomi': 'Economic Education',
        'Ekonomi Pembangunan': 'Development Economics'
    },
    'FISH': {
        'Pendidikan Sosiologi': 'Sociology Education',
        'Sosiologi': 'Sociology',
        'Pend. Adm Perkantoran': 'Office Administration Education',
        'Pend. IPS': 'Social Studies Education',
        'Pend. Sejarah': 'History Education',
        'Adm. Negara': 'Public Administration',
        'Adm. Bisnis': 'Business Administration',
        'PPKN': 'Civic Education',
        'Pend. Antropologi': 'Anthropology Education',
        'Hukum Bisnis': 'Business Law'
    },
    'FPSI': {
        'Psikologi': 'Psychology'
    },
    'FMIPA': {
        'Matematika': 'Mathematics',
        'Pend. IPA': 'Science Education',
        'Statistika': 'Statistics',
        'Kimia': 'Chemistry',
        'Pend Kimia': 'Chemistry Education',
        'Kimia Sains': 'Chemistry Science',
        'Biologi Sains': 'Biology Science',
        'Pendidikan Biologi': 'Biology Education',
        'Biotek': 'Biotechnology',
        'Geografi': 'Geography',
        'Pend Fisika': 'Physics Education',
        'Fisika ICP': 'Physics ICP',
        'Fisika Murni': 'Pure Physics'
    },
    'FSD': {
        'Pend Seni Rupa': 'Fine Arts Education',
        'Seni Tari': 'Dance Arts',
        'Pend Sendratasik': 'Performing Arts Education',
        'DKV': 'Visual Communication Design',
        'Animasi': 'Animation'
    },
    'FIKK': {
        'Adm Kesehatan': 'Health Administration',
        'PJKR': 'Physical Education',
        'Fisioterapi': 'Physiotherapy',
        'Ilmu Keolahragaan': 'Sports Science',
        'Gizi': 'Nutrition'
    },
    'FBS': {
        'Sastra Indonesia': 'Indonesian Literature',
        'Pend Bahasa Mandarin': 'Mandarin Education',
        'Pend Bahasa dan Sastra Daerah': 'Regional Language Education',
        'Business English': 'Business English',
        'Pend Bahasa Arab': 'Arabic Education',
        'Pend Bahasa Jerman': 'German Education',
        'Pend Bahasa dan Sastra Indonesia': 'Indonesian Language Education',
        'Sastra Inggris': 'English Literature',
        'Pend Bahasa Inggris': 'English Education'
    },
    'FIP': {
        'Pendidikan Guru Sekolah Dasar': 'Elementary Education',
        'Bimbingan Konseling': 'Guidance and Counseling',
        'Teknologi Pendidikan': 'Educational Technology',
        'Pendidikan Luar Biasa': 'Special Education',
        'Pendidikan Luar Sekolah': 'Non-Formal Education',
        'Administrasi Pendidikan': 'Educational Administration',
        'Pendidikan Guru PAUD': 'Early Childhood Education'
    },
    'FT': {
        'Pendidikan Teknik Informatika dan Komputer': 'Computer and Informatics Education',
        'Teknik Komputer': 'Computer Engineering',
        'Pend Teknik Mesin': 'Mechanical Engineering Education',
        'Pend Teknik Sipil dan Bangunan Gedung': 'Civil Engineering Education',
        'Teknik Pertanian': 'Agricultural Engineering',
        'Pend. Kesejahteraan Keluarga PKK': 'Family Welfare Education',
        'Pendidikan Teknik Elektro': 'Electrical Engineering Education',
        'Pendidikan Teknik Elektronika': 'Electronics Engineering Education',
        'Pendidikan Teknik Otomotif': 'Automotive Engineering Education'
    }
};

// Global variables
let currentUser = null;
let currentUserData = null;
let semesters = [];
let chatHistory = [];
let pendingAiGoals = [];
let currentSemesterForAi = null;

// DOM Elements helper
const getElement = (id) => document.getElementById(id);

//promt ai
const SYSTEM_PROMPT = `Anda adalah konselor akademik AI untuk mahasiswa Universitas Negeri Makassar (UNM).

Aturan Utama:
1. Jika user MEMINTA rekomendasi target → jawab dalam format daftar target akademik dengan format berikut:
    🎯 **Rekomendasi Target Akademik:**

    1. **[Judul Target]**
    - Deskripsi: [Penjelasan singkat]
    - Prioritas: [Tinggi/Sedang/Rendah]

    2. **[Judul Target]**
    - Deskripsi: [Penjelasan singkat] 
    - Prioritas: [Tinggi/Sedang/Rendah]

    3. **[Judul Target]**
    - Deskripsi: [Penjelasan singkat]
    - Prioritas: [Tinggi/Sedang/Rendah]

2. Jika user TIDAK meminta target → jangan berikan rekomendasi target. Cukup respon ramah seperti konselor akademik.
3. Setelah memberi daftar target:
   - Jangan langsung meminta penyimpanan.
   - Akhiri jawaban dengan pertanyaan:  
     "Dari pilihan yang saya berikan, target mana yang ingin kamu tambahkan?"
   - Biarkan user memilih terlebih dahulu

4. Jika user **memilih target tertentu**:
   - Tampilkan kembali hanya target yang dipilih dalam format yang sama.
   - Setelah itu, selalu akhiri dengan kalimat:   
     "Apakah Anda ingin menambahkan rekomendasi ini pada semester?"

⚠️ Catatan penting:
- Jangan pernah memberikan daftar target jika user tidak memintanya.
- Gunakan bahasa Indonesia yang ramah, profesional, dan praktis.`;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Academic Strategy App initialized');
    
    try {
        setupEventListeners();
        setupGlobalFunctions();
        
        // Check authentication state with improved handling
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            console.log('🔄 Auth state changed:', user ? user.email : 'Not logged in');
            currentUser = user;
            handleAuthState(user);
        });
        
        // Store unsubscribe function for cleanup if needed
        window.authUnsubscribe = unsubscribe;
        
    } catch (error) {
        console.error('❌ Error initializing app:', error);
        showNotification('Gagal menginisialisasi aplikasi. Coba refresh halaman.', 'error');
    }
});

function setupGlobalFunctions() {
    // Make functions globally accessible
    window.openSemesterModal = openSemesterModal;
    window.closeSemesterModal = closeSemesterModal;
    window.toggleAddGoalForm = toggleAddGoalForm;
    window.cancelAddGoal = cancelAddGoal;
    window.saveGoal = saveGoal;
    window.toggleGoal = toggleGoal;
    window.deleteGoal = deleteGoal;
    window.deleteSemester = deleteSemester;
    window.requestAiGoals = requestAiGoals;
    window.closeGoalConfirmationModal = closeGoalConfirmationModal;
    window.closeLoginModal = closeLoginModal;
    window.redirectToLogin = redirectToLogin;
}

function setupEventListeners() {
    try {
        // AI Chat
        const aiChatBtn = getElement('aiChatBtn');
        const closeChatBtn = getElement('closeChatBtn');
        const overlay = getElement('overlay');
        const sendBtn = getElement('sendBtn');
        const chatInput = getElement('chatInput');
        
        if (aiChatBtn) {
            aiChatBtn.addEventListener('click', openChatModal);
        }
        
        if (closeChatBtn) {
            closeChatBtn.addEventListener('click', closeChatModal);
        }
        
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    closeAllModals();
                }
            });
        }
        
        if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.addEventListener('click', sendMessage);
        }
        
        if (chatInput) {
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                }
            });
        }

        // Semester form
        const semesterForm = getElement('semesterForm');
        if (semesterForm) {
            semesterForm.addEventListener('submit', handleSemesterSubmit);
        }
        


        console.log('✅ Event listeners setup completed');
        
    } catch (error) {
        console.error('❌ Error setting up event listeners:', error);
    }
}

// Authentication Functions - IMPROVED
async function handleAuthState(user) {
    try {
        if (user) {
            console.log('✅ User authenticated:', user.email);
            console.log('🔄 Loading user data...');
            
             loadUserData();
            updateProfileDropdown();
            
            console.log('👤 Current user data:', currentUserData);
            
             loadData();
            
        } else {
            console.log('❌ User not authenticated - showing guest state');
            showGuestState();
            currentUserData = null;
            semesters = [];
        }
    } catch (error) {
        console.error('❌ Error handling auth state:', error);
        showNotification('Gagal memproses status autentikasi', 'error');
    }
}



// Ganti fungsi loadUserData() Anda dengan kode ini
async function loadUserData() {
    if (!currentUser) {
        console.log('❌ No current user to load data for');
        return;
    }
    
    console.log('🔍 Loading user data for UID:', currentUser.uid);
    
    try {
        const userRef = doc(db, 'user', currentUser.uid);
        const docSnap = await getDoc(userRef);
        
        if (docSnap.exists()) {
            currentUserData = docSnap.data();
            console.log('✅ User data loaded successfully:', currentUserData);
        } else {
            console.log('❌ No user document found in Firestore');
            currentUserData = null;
            showNotification('⚠️ Data profil tidak ditemukan. Silakan lengkapi profil Anda.', 'warning');
        }
    } catch (error) {
        // Blok ini akan menangkap semua error terkait Firestore, termasuk izin
        console.error('❌ Error loading user data:', error);
        currentUserData = null;
        showNotification('Gagal memuat data pengguna: ' + error.message, 'error');
    }
}

// --- Kode UI dan event listeners yang dipindahkan dari HTML ---

// Profile dropdown functionality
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

// === Sidebar Toggle & Responsive ===
let sidebarOpen = true;

document.addEventListener("DOMContentLoaded", () => {
    const toggleBtn = document.getElementById("toggleBtn");
    if (toggleBtn) {
        toggleBtn.addEventListener("click", toggleSidebar);
    }
});

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainWrapper = document.getElementById('mainWrapper');

    if (sidebarOpen) {
        sidebar.classList.add('collapsed');
        mainWrapper.classList.add('sidebar-collapsed');
        sidebarOpen = false;
    } else {
        sidebar.classList.remove('collapsed');
        mainWrapper.classList.remove('sidebar-collapsed');
        sidebarOpen = true;
    }
}

function checkScreenSize() {
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.add('collapsed');
        document.getElementById('mainWrapper').classList.add('sidebar-collapsed');
        sidebarOpen = false;
    } else {
        if (!sidebarOpen) {
            document.getElementById('sidebar').classList.remove('collapsed');
            document.getElementById('mainWrapper').classList.remove('sidebar-collapsed');
            sidebarOpen = true;
        }
    }
}

window.addEventListener('load', checkScreenSize);
window.addEventListener('resize', checkScreenSize);

// Additional event listeners for modal buttons
document.addEventListener('DOMContentLoaded', () => {
    // Add Semester button
    const addSemesterBtn = document.getElementById('addSemesterBtn');
    if (addSemesterBtn) {
        addSemesterBtn.addEventListener('click', () => {
            if (window.openSemesterModal) {
                window.openSemesterModal();
            }
        });
    }

    // Close Semester Modal button
    const closeSemesterModalBtn = document.getElementById('closeSemesterModalBtn');
    if (closeSemesterModalBtn) {
        closeSemesterModalBtn.addEventListener('click', () => {
            if (window.closeSemesterModal) {
                window.closeSemesterModal();
            }
        });
    }

    // Cancel Semester button
    const cancelSemesterBtn = document.getElementById('cancelSemesterBtn');
    if (cancelSemesterBtn) {
        cancelSemesterBtn.addEventListener('click', () => {
            if (window.closeSemesterModal) {
                window.closeSemesterModal();
            }
        });
    }

    // Close Goal Confirmation Modal button
    const closeGoalConfirmationBtn = document.getElementById('closeGoalConfirmationBtn');
    if (closeGoalConfirmationBtn) {
        closeGoalConfirmationBtn.addEventListener('click', () => {
            if (window.closeGoalConfirmationModal) {
                window.closeGoalConfirmationModal();
            }
        });
    }

    // Cancel AI Goals button
    const cancelAiGoalsBtn = document.getElementById('cancelAiGoalsBtn');
    if (cancelAiGoalsBtn) {
        cancelAiGoalsBtn.addEventListener('click', () => {
            if (window.closeGoalConfirmationModal) {
                window.closeGoalConfirmationModal();
            }
        });
    }

    // Close Login Modal button
    const closeLoginModalBtn = document.getElementById('closeLoginModalBtn');
    if (closeLoginModalBtn) {
        closeLoginModalBtn.addEventListener('click', () => {
            if (window.closeLoginModal) {
                window.closeLoginModal();
            }
        });
    }

    // Login Now button
    const loginNowBtn = document.getElementById('loginNowBtn');
    if (loginNowBtn) {
        loginNowBtn.addEventListener('click', () => {
            if (window.redirectToLogin) {
                window.redirectToLogin();
            }
        });
    }
});

// Global functions for backward compatibility
window.closeLoginModal = function() {
    const modal = document.getElementById('loginRequiredModal');
    const overlay = document.getElementById('overlay');
    if (modal) modal.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
};

window.redirectToLogin = function() {
    localStorage.setItem('redirectAfterLogin', window.location.href);
    window.location.href = 'login.html';
};

function updateProfileDropdown() {
    try {
        const profileDropdown = document.querySelector('.dropdown-menu');
        if (!profileDropdown) return;

        if (currentUser) {
            profileDropdown.innerHTML = `
                <a href="editprofil.html">
                    <i class="fas fa-user-edit"></i> Ubah Profil
                </a>
                <a href="academicstrategy.html" id="logoutBtn">
                    <i class="fas fa-sign-out-alt"></i> Keluar
                </a>
            `;
            
            // Add logout event listener with improved handling
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', handleLogout);
            }
        } else {
            profileDropdown.innerHTML = `
                <a href="login.html">
                    <i class="fa-solid fa-sign-in-alt"></i> Daftar/Masuk
                </a>
            `;
        }
    } catch (error) {
        console.error('❌ Error updating profile dropdown:', error);
    }
}

function isProfileComplete() {
    if (!currentUserData) {
        showNotification('⚠️ Data pengguna tidak ditemukan. Silakan login ulang.', 'error');
        return false;
    }

    if (!currentUserData.nama || currentUserData.nama.trim() === '') {
        showNotification('⚠️ Nama belum diisi!', 'error');
        return false;
    }

    if (!currentUserData.username || currentUserData.username.trim() === '') {
        showNotification('⚠️ Username belum diisi!', 'error');
        return false;
    }

    if (!currentUserData.prodi || currentUserData.prodi.trim() === '') {
        showNotification('⚠️ Program Studi belum diisi!', 'error');
        return false;
    }

    const facultyInfo = getFacultyFromProdi(currentUserData.prodi);
    if (!facultyInfo.faculty || facultyInfo.faculty === 'Tidak diketahui') {
        showNotification('⚠️ Fakultas tidak valid. Periksa kembali Program Studi.', 'error');
        return false;
    }

    console.log('✅ Profil lengkap:', {
        nama: currentUserData.nama,
        username: currentUserData.username,
        prodi: currentUserData.prodi,
        fakultas: facultyInfo.faculty
    });

    return true;
}

function showLoginRequired() {
    try {
        // Store current page for redirect after login
        localStorage.setItem('redirectAfterLogin', window.location.href);
        
        const loginRequiredModal = getElement('loginRequiredModal');
        const overlay = getElement('overlay');
        
        if (loginRequiredModal && overlay) {
            loginRequiredModal.classList.add('active');
            overlay.classList.add('active');
        }
    } catch (error) {
        console.error('❌ Error showing login required modal:', error);
    }
}

function closeLoginModal() {
    const modal = getElement('loginRequiredModal');
    const overlay = getElement('overlay');
    if (modal) modal.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
}

function redirectToLogin() {
    // Store current page for redirect after login
    localStorage.setItem('redirectAfterLogin', window.location.href);
    window.location.href = 'login.html';
}

// Logout Function - IMPROVED
async function handleLogout(e) {
    e.preventDefault();
    
    if (!confirm('Yakin ingin logout?')) {
        return;
    }
    
    try {
        console.log('🔄 Logging out user...');
        
        await signOut(auth);
        console.log('✅ User signed out successfully');
        
        // Clear data
        currentUser = null;
        currentUserData = null;
        semesters = [];
        chatHistory = [];
        
        // Clear any stored redirect URLs
        localStorage.removeItem('redirectAfterLogin');
        
        // Show success message
        showNotification('Berhasil logout', 'success');
        
        // Redirect to login page after a short delay
        setTimeout(() => {
            window.location.href = 'academicstrategy.html';
        }, 1000);
        
    } catch (error) {
        console.error('❌ Error signing out:', error);
        showNotification('Gagal logout: ' + error.message, 'error');
    }
}

// Data Loading Functions - IMPROVED
function loadData() {
    try {
        if (!currentUser) {
            console.log('❌ No user logged in, cannot load data');
            return;
        }
        
        const loadingState = getElement('loadingState');
        const emptyState = getElement('emptyState');
        
        if (loadingState) loadingState.style.display = 'flex';
        if (emptyState) emptyState.style.display = 'none';
        
        console.log('🔄 Loading semesters for user:', currentUser.uid);
        
        const semestersQuery = query(
            collection(db, 'academic_strategy'),
            where('userId', '==', currentUser.uid),
            orderBy('createdAt', 'asc')
        );
        
        const unsubscribe = onSnapshot(semestersQuery, (snapshot) => {
            console.log('Pembaruan data terdeteksi, memperbarui tampilan');
        semesters = [];
        
        snapshot.forEach((doc) => {
            semesters.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('📊 Loaded semesters:', semesters.length);
        
        if (loadingState) loadingState.style.display = 'none';
        
        if (semesters.length === 0) {
            if (emptyState) {
                emptyState.style.display = 'flex';
                emptyState.innerHTML = `
                    <div class="empty-state-icon">
                        <i class="fas fa-graduation-cap"></i>
                    </div>
                    <div class="empty-state-text">Belum ada semester yang ditambahkan</div>
                    <div class="empty-state-subtext">Klik "Tambah Semester" untuk membuat goals per semestermu</div>
                `;
            }
        } else {
            if (emptyState) emptyState.style.display = 'none';
            renderSemesters();
        }
        
        // Catatan: isProfileComplete() dan showProfileWarning()
            // bisa dipanggil di sini jika Anda ingin memperbarui peringatan profil
            // setiap kali data semester diperbarui.
            if (!isProfileComplete()) {
                 showProfileWarning();
            }
            
        }, (error) => {
            console.error('❌ Error with snapshot listener:', error);
            if (loadingState) loadingState.style.display = 'none';
            showNotification('Gagal memuat data secara real-time: ' + error.message, 'error');
        });
        
        // Simpan fungsi unsubscribe di luar scope agar bisa diakses
        // misalnya, saat pengguna logout
        window.unsubscribeFromSemesters = unsubscribe;
        
    } catch (error) {
        console.error('❌ Error setting up listener:', error);
        const loadingState = getElement('loadingState');
        if (loadingState) loadingState.style.display = 'none';
        showNotification('Gagal menyiapkan pendengar data: ' + error.message, 'error');
    }
}

function showGuestState() {
    try {
        const loadingState = getElement('loadingState');
        const emptyState = getElement('emptyState');
        const semesterCards = getElement('semesterCards');
        const chatMessages = getElement('chatMessages');
        
        if (loadingState) loadingState.style.display = 'none';
        
        if (emptyState) {
            emptyState.style.display = 'flex';
            emptyState.innerHTML = `
                <div class="empty-state-icon">
                    <i class="fas fa-graduation-cap"></i>
                </div>
                <div class="empty-state-text">Selamat datang di Strategi Akademik</div>
                <div class="empty-state-subtext">Mulai perjalanan akademikmu dengan login dan membuat semester serta goals yang terstruktur</div>
            `;
        }
        
        if (semesterCards) semesterCards.innerHTML = '';
        
        if (chatMessages) {
            chatMessages.innerHTML = `
                <div class="ai-message">
                    <div class="message-content">
                        Halo! 👋 Saya adalah konsultan akademik AI untuk mahasiswa UNM.
                        <br><br>Untuk menggunakan fitur AI dan manajemen semester, silakan <strong>login terlebih dahulu</strong>.
                        <br><br>Setelah login, saya akan membantu Anda dengan:
                        <br><br>🎯 <strong>Rekomendasi Target</strong> - Target akademik yang spesifik
                        <br>📈 <strong>Strategi IPK</strong> - Tips meningkatkan nilai
                        <br>📚 <strong>Perencanaan Semester</strong> - Pemilihan mata kuliah optimal
                        <br>⏰ <strong>Manajemen Waktu</strong> - Produktivitas maksimal
                        <br>🚀 <strong>Persiapan Karir</strong> - Langkah menuju kesuksesan
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('❌ Error showing guest state:', error);
    }
}

function showProfileWarning() {
    try {
        const warningDiv = document.createElement('div');
        warningDiv.className = 'profile-warning';
        warningDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #fff3cd;
            color: #856404;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            max-width: 400px;
            text-align: center;
            border: 1px solid #ffeaa7;
        `;
        
        warningDiv.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 8px;">⚠️ Profil Belum Lengkap</div>
            <div style="font-size: 14px; margin-bottom: 15px;">Lengkapi profil untuk menggunakan fitur AI</div>
            <a href="editprofil.html" style="background: #856404; color: white; padding: 8px 16px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 500;">
                Lengkapi Profil
            </a>
        `;
        
        document.body.appendChild(warningDiv);
        
        setTimeout(() => {
            if (warningDiv.parentNode) {
                warningDiv.style.animation = 'slideUp 0.3s ease-out reverse';
                setTimeout(() => warningDiv.remove(), 300);
            }
        }, 8000);
    } catch (error) {
        console.error('❌ Error showing profile warning:', error);
    }
}

// Semester Modal Functions
async function openSemesterModal() {
    if (!currentUser) {
        showNotification("Harap masuk untuk menambah semester baru.");
        return;
    }

    // Periksa apakah profil sudah lengkap sebelum melanjutkan
    const profileIsComplete = await isProfileComplete(); // Panggil fungsi pemeriksaan profil
    if (!profileIsComplete) {
        showNotification("Harap lengkapi profil Anda terlebih dahulu untuk menambah semester.");
        return;
    }

    // Jika sampai di sini, artinya pengguna sudah login dan profil sudah lengkap
    const modal = getElement('semesterModal');
    const overlay = getElement('overlay');
    if (modal && overlay) {
        modal.classList.add('active');
        overlay.classList.add('active');
        document.getElementById('semesterForm').reset();
    }
}

function closeSemesterModal() {
    const modal = getElement('semesterModal');
    const overlay = getElement('overlay');
    const form = getElement('semesterForm');
    
    if (modal) modal.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    if (form) form.reset();
}

async function handleSemesterSubmit(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showLoginRequired();
        return;
    }
    
    const semesterName = getElement('semesterName')?.value?.trim();
    const semesterSks = getElement('semesterSks')?.value;
    const semesterIpk = getElement('semesterIpk')?.value;
    
    if (!semesterName) {
        showNotification('Nama semester harus diisi!', 'error');
        return;
    }
    
    try {
        const semesterData = {
            name: semesterName,
            targetSks: parseInt(semesterSks) || 20,
            targetIpk: parseFloat(semesterIpk) || null,
            status: 'Aktif',
            goals: [],
            userId: currentUser.uid,
            createdAt: new Date().toISOString()
        };
        
        const docRef = await addDoc(collection(db, 'academic_strategy'), semesterData);
        console.log('✅ Semester saved with ID:', docRef.id);
        
        semesters.push({ id: docRef.id, ...semesterData });
        renderSemesters();
        closeSemesterModal();
        showNotification('Semester berhasil ditambahkan!', 'success');
        
    } catch (error) {
        console.error('❌ Error saving semester:', error);
        showNotification('Gagal menyimpan semester: ' + error.message, 'error');
    }
}

// Goal Management Functions
function toggleAddGoalForm(semesterId) {
    const form = getElement(`addGoalForm${semesterId}`);
    if (form) {
        const isActive = form.classList.contains('active');
        
        // Close all other forms first
        document.querySelectorAll('.add-subject-form.active').forEach(f => {
            f.classList.remove('active');
        });
        
        if (!isActive) {
            form.classList.add('active');
            const titleInput = getElement(`goalTitle${semesterId}`);
            if (titleInput) {
                setTimeout(() => titleInput.focus(), 100);
            }
        }
    }
}

function cancelAddGoal(semesterId) {
    const form = getElement(`addGoalForm${semesterId}`);
    if (form) {
        form.classList.remove('active');
        
        // Clear form
        const titleInput = getElement(`goalTitle${semesterId}`);
        const descInput = getElement(`goalDescription${semesterId}`);
        const prioritySelect = getElement(`goalPriority${semesterId}`);
        
        if (titleInput) titleInput.value = '';
        if (descInput) descInput.value = '';
        if (prioritySelect) prioritySelect.value = 'medium';
    }
}

async function saveGoal(semesterId) {
    const title = getElement(`goalTitle${semesterId}`)?.value?.trim();
    const description = getElement(`goalDescription${semesterId}`)?.value?.trim();
    const priority = getElement(`goalPriority${semesterId}`)?.value || 'medium';
    
    if (!title) {
        showNotification('Judul goal harus diisi!', 'error');
        return;
    }
    
    try {
        const semesterIndex = semesters.findIndex(s => s.id === semesterId);
        if (semesterIndex === -1) {
            showNotification('Semester tidak ditemukan!', 'error');
            return;
        }
        
        const newGoal = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            title,
            description,
            priority,
            completed: false,
            createdAt: new Date().toISOString(),
            source: 'manual'
        };
        
        const existingGoals = semesters[semesterIndex].goals || [];
        const updatedGoals = [...existingGoals, newGoal];
        
        await updateDoc(doc(db, 'academic_strategy', semesterId), {
            goals: updatedGoals
        });
        
        semesters[semesterIndex].goals = updatedGoals;
        renderSemesters();
        cancelAddGoal(semesterId);
        showNotification('Goal berhasil ditambahkan!', 'success');
        
    } catch (error) {
        console.error('❌ Error saving goal:', error);
        showNotification('Gagal menyimpan goal: ' + error.message, 'error');
    }
}

async function toggleGoal(semesterId, goalId) {
    try {
        const semesterIndex = semesters.findIndex(s => s.id === semesterId);
        if (semesterIndex === -1) return;
        
        const goals = semesters[semesterIndex].goals || [];
        const goalIndex = goals.findIndex(g => g.id === goalId);
        if (goalIndex === -1) return;
        
        const updatedGoals = [...goals];
        updatedGoals[goalIndex] = {
            ...updatedGoals[goalIndex],
            completed: !updatedGoals[goalIndex].completed,
            completedAt: !updatedGoals[goalIndex].completed ? new Date().toISOString() : null
        };
        
        await updateDoc(doc(db, 'academic_strategy', semesterId), {
            goals: updatedGoals
        });
        
        semesters[semesterIndex].goals = updatedGoals;
        renderSemesters();
        
        const action = updatedGoals[goalIndex].completed ? 'selesai' : 'dibatalkan';
        showNotification(`Goal berhasil di${action}!`, 'success');
        
    } catch (error) {
        console.error('❌ Error toggling goal:', error);
        showNotification('Gagal mengubah status goal', 'error');
    }
}

async function deleteGoal(semesterId, goalId) {
    if (!confirm('Yakin ingin menghapus goal ini?')) return;
    
    try {
        const semesterIndex = semesters.findIndex(s => s.id === semesterId);
        if (semesterIndex === -1) return;
        
        const goals = semesters[semesterIndex].goals || [];
        const updatedGoals = goals.filter(g => g.id !== goalId);
        
        await updateDoc(doc(db, 'academic_strategy', semesterId), {
            goals: updatedGoals
        });
        
        semesters[semesterIndex].goals = updatedGoals;
        renderSemesters();
        showNotification('Goal berhasil dihapus!', 'success');
        
    } catch (error) {
        console.error('❌ Error deleting goal:', error);
        showNotification('Gagal menghapus goal', 'error');
    }
}

async function deleteSemester(semesterId) {
    if (!confirm('Yakin ingin menghapus semester ini beserta semua goals?')) return;
    
    try {
        await deleteDoc(doc(db, 'academic_strategy', semesterId));
        semesters = semesters.filter(s => s.id !== semesterId);
        renderSemesters();
        
        if (semesters.length === 0) {
            const emptyState = getElement('emptyState');
            if (emptyState) emptyState.style.display = 'flex';
        }
        
        showNotification('Semester berhasil dihapus!', 'success');
        
    } catch (error) {
        console.error('❌ Error deleting semester:', error);
        showNotification('Gagal menghapus semester', 'error');
    }
}

// AI Request Functions
function requestAiGoals(semesterId) {
    if (!currentUser) {
        showLoginRequired();
        return;
    }
    
    if (!isProfileComplete()) {
        showNotification('⚠️ Lengkapi profil terlebih dahulu untuk menggunakan fitur AI!', 'error');
        setTimeout(() => {
            window.location.href = 'editprofil.html';
        }, 2000);
        return;
    }
    
    const semester = semesters.find(s => s.id === semesterId);
    if (!semester) return;
    
    currentSemesterForAi = semesterId;
    
    openChatModal();
    
    setTimeout(() => {
        const chatInput = getElement('chatInput');
        if (chatInput) {
            chatInput.value = `Berikan rekomendasi 3-5 target akademik untuk ${semester.name} saya di program studi ${currentUserData?.prodi || 'saya'}`;
            chatInput.focus();
            // ⚠️ Jangan langsung kirim!
            sendMessage(); //← HAPUS atau KOMENTAR
        }
    }, 500);
}


// Ganti fungsi openChatModal() yang lama dengan ini
function openChatModal() {
    if (!currentUser) {
        showNotification("Harap masuk untuk menggunakan fitur AI."); // PERUBAHAN: Ganti modal dengan toast
        return;
    }
    const modal = getElement('aiChatModal');
    const overlay = getElement('overlay');
    if (modal && overlay) {
        modal.classList.add('active');
        overlay.classList.add('active');
        // Clear chat history on open
        const chatMessages = getElement('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = '';
            showGuestState();
        }
        // Focus on input
        const chatInput = getElement('chatInput');
        if (chatInput) {
            setTimeout(() => chatInput.focus(), 100);
        }
    }
}

function closeChatModal() {
    try {
        const aiChatModal = getElement('aiChatModal');
        const overlay = getElement('overlay');
        
        if (aiChatModal) aiChatModal.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
    } catch (error) {
        console.error('❌ Error closing chat modal:', error);
    }
    loadData();
}

function closeAllModals() {
    try {
        const modals = document.querySelectorAll('.semester-modal, .goal-confirmation-modal, .login-required-modal, .ai-chat-modal');
        const overlay = getElement('overlay');
        
        modals.forEach(modal => modal.classList.remove('active'));
        if (overlay) overlay.classList.remove('active');
        
    } catch (error) {
        console.error('❌ Error closing modals:', error);
    }
}

function closeGoalConfirmationModal() {
    const modal = getElement('goalConfirmationModal');
    const overlay = getElement('overlay');
    if (modal) modal.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
}

function initializeChat() {
    const chatMessages = getElement('chatMessages');
    if (!chatMessages || !currentUserData) return;
    
    try {
        const facultyInfo = getFacultyFromProdi(currentUserData?.prodi);
        const welcomeMessage = `
            Halo ${currentUserData?.nama || 'User'}! 👋 Saya adalah konsultan akademik AI untuk mahasiswa ${currentUserData?.prodi || ''} ${facultyInfo.faculty} UNM.
            <br><br>🎯 <strong>Rekomendasi Goals</strong> - Ketik "rekomendasi target untuk [semester]"
            <br>📈 <strong>Strategi IPK</strong> - Tips meningkatkan nilai akademik
            <br>📚 <strong>Perencanaan Semester</strong> - Pemilihan mata kuliah optimal
            <br>⏰ <strong>Manajemen Waktu</strong> - Produktivitas belajar maksimal
            <br>🚀 <strong>Persiapan Karir</strong> - Langkah menuju kesuksesan
            <br><br><strong>Fitur Spesial:</strong> Saya bisa langsung menambahkan target rekomendasi ke semester Anda!
        `;
        
        // Clear existing messages except welcome
        chatMessages.innerHTML = '';
        addMessage(welcomeMessage, 'ai');
    } catch (error) {
        console.error('❌ Error initializing chat:', error);
    }
}

async function sendMessage() {
    const chatInput = getElement('chatInput');
    const message = chatInput?.value.trim();
    
    if (!message) return;

    console.log('📤 Sending message:', message);

    // 🚨 Cek kelengkapan profil
    if (!isProfileComplete()) {
        closeChatModal();
        setTimeout(() => {
            window.location.href = 'editprofil.html';
        }, 1500);
        return;
    }

    // 🚨 Cek API key
    if (API_CONFIG.API_KEY === 'YOUR_OPENROUTER_API_KEY_HERE') {
        addMessage('⚠️ Silakan set API Key OpenRouter terlebih dahulu!', 'ai');
        return;
    }

    try {
        addMessage(message, 'user');
        if (chatInput) chatInput.value = '';
        
        const sendBtn = getElement('sendBtn');
        if (sendBtn) sendBtn.disabled = true;
        
        showTypingIndicator();
        
        // 🔹 Ambil info pengguna
        const facultyInfo = getFacultyFromProdi(currentUserData?.prodi);

        const enhancedSystemPrompt = `${SYSTEM_PROMPT}

📋 INFORMASI PENGGUNA:
- Nama: ${currentUserData?.nama}
- Program Studi: ${currentUserData?.prodi}
- Username: ${currentUserData?.username}
- Fakultas: ${facultyInfo.faculty}
- Program Studi (English): ${facultyInfo.englishName}

Gunakan informasi ini hanya untuk membuat jawaban lebih relevan.
Responlah sesuai konteks pesan user:
- Jika hanya menyapa → balas ramah.
- Jika bertanya akademik umum → beri saran singkat.
- Jika meminta rekomendasi target → gunakan format daftar target sesuai aturan SYSTEM_PROMPT.
- Jika memberi rekomendasi target, akhiri dengan kalimat:
  "Apakah Anda ingin menambahkan rekomendasi ini pada semester?"
`;

        const messages = [
            { role: 'system', content: enhancedSystemPrompt },
            ...chatHistory.slice(-10),
            { role: 'user', content: message }
        ];

        console.log('🤖 Calling OpenRouter API...');

        const response = await fetch(API_CONFIG.OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
                'HTTP-Referer': API_CONFIG.SITE_URL,
                'X-Title': API_CONFIG.SITE_NAME,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: API_CONFIG.MODEL,
                messages: messages,
                max_tokens: API_CONFIG.MAX_TOKENS,
                temperature: API_CONFIG.TEMPERATURE
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`OpenRouter API Error ${response.status}: ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        console.log('✅ AI Response received');
        
        hideTypingIndicator();

        const reply = data.choices?.[0]?.message?.content || "⚠️ Tidak ada respons dari AI.";
        
        // tampilkan jawaban AI
        addMessage(reply, 'ai');
        
        // 🔹 Kalau balasan AI berisi konfirmasi, tampilkan tombol Iya/Tidak
        if (reply.includes("Apakah Anda ingin menambahkan rekomendasi ini")) {
            const chatMessages = getElement('chatMessages');
            const confirmDiv = document.createElement('div');
            confirmDiv.className = 'ai-message';
            confirmDiv.innerHTML = `
              <div class="message-content" style="margin-top:10px; display:flex; gap:10px;">
                <button onclick="showGoalAdditionOptions(\`${reply.replace(/`/g, "\\`")}\`)" 
                  style="background:#2c2f48; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:13px;">
                  Iya
                </button>
                <button onclick="this.parentElement.parentElement.remove()" 
                  style="background:#6c757d; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:13px;">
                  Tidak
                </button>
              </div>
            `;
            chatMessages.appendChild(confirmDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            window.showGoalAdditionOptions = showGoalAdditionOptions;

        }
        
        // Simpan history percakapan
        chatHistory.push({ role: 'user', content: message });
        chatHistory.push({ role: 'assistant', content: reply });

    } catch (error) {
        console.error("❌ Gagal mengirim ke AI:", error);
        hideTypingIndicator();
        
        let errorMessage = "❌ Terjadi kesalahan saat menghubungi AI.";
        
        if (error.message.includes('401')) {
            errorMessage = `❌ **API Key tidak valid!**\n\nPastikan API key OpenRouter Anda benar dan masih aktif.`;
        } else if (error.message.includes('403')) {
            errorMessage = `❌ **Akses ditolak!**\n\nKemungkinan model tidak tersedia atau credit habis.`;
        } else if (error.message.includes('429')) {
            errorMessage = `❌ **Rate limit exceeded!**\n\nTerlalu banyak request. Tunggu sebentar dan coba lagi.`;
        } else {
            errorMessage = `❌ **API Error:** ${error.message}`;
        }
        
        addMessage(errorMessage, 'ai');
    } finally {
        const sendBtn = getElement('sendBtn');
        if (sendBtn) sendBtn.disabled = false;
    }
}


function containsGoalRecommendations(text) {
    const goalKeywords = [
        'rekomendasi target',
        'rekomendasi target',
        'target akademik',
        'target akademik',
        'daftar target',
        'daftar target',
        '1. **',
        '2. **',
        '1.',
        '2.',
        'prioritas:',
        'deskripsi:',
        'semester tertentu'
    ];
    
    const lowerText = text.toLowerCase();
    return goalKeywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
}

function showGoalAdditionOptions(aiResponse) {
    try {
        const goals = extractGoalsFromAIResponse(aiResponse);
        
        if (goals.length > 0) {
            // Add action buttons after the AI message
            setTimeout(() => {
                const chatMessages = getElement('chatMessages');
                if (chatMessages) {
                    const actionDiv = document.createElement('div');
                    actionDiv.className = 'ai-message';
                    actionDiv.style.cssText = 'background: #e3f2fd; border: 1px solid #2c2f48; margin-top: 10px;';
                    
                    let semesterOptions = '';
                    if (semesters.length > 0) {
                        semesterOptions = semesters.map(sem => 
                            `<option value="${sem.id}">${sem.name}</option>`
                        ).join('');
                        
                        actionDiv.innerHTML = `
                            <div class="message-content">
                                <div style="font-weight: 600; color: #2c2f48; margin-bottom: 10px;">
                                    🎯 Ingin menambahkan target ini ke semester?
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <select id="semesterSelect" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 6px; font-size: 14px;">
                                        <option value="">Pilih semester...</option>
                                        ${semesterOptions}
                                    </select>
                                </div>
                                <div style="display: flex; gap: 10px;">
                                    <button onclick="addGoalsToSemester()" style="
                                        background: #2c2f48; 
                                        color: white; 
                                        border: none; 
                                        padding: 10px 16px; 
                                        border-radius: 6px; 
                                        cursor: pointer; 
                                        font-size: 14px; 
                                        font-weight: 500;
                                        transition: all 0.3s ease;
                                    " onmouseover="this.style.background='#1e2139'" onmouseout="this.style.background='#2c2f48'">
                                        Tambahkan Target
                                    </button>
                                    <button onclick="this.parentElement.parentElement.parentElement.remove()" style="
                                        background: #6c757d; 
                                        color: white; 
                                        border: none; 
                                        padding: 10px 16px; 
                                        border-radius: 6px; 
                                        cursor: pointer; 
                                        font-size: 14px;
                                        transition: all 0.3s ease;
                                    " onmouseover="this.style.background='#5a6268'" onmouseout="this.style.background='#6c757d'">
                                        Batal
                                    </button>
                                </div>
                            </div>
                        `;
                    } else {
                        actionDiv.innerHTML = `
                            <div class="message-content">
                                <div style="font-weight: 600; color: #ff9800; margin-bottom: 10px;">
                                    ⚠️ Belum ada semester
                                </div>
                                <div style="margin-bottom: 15px; color: #666;">
                                    Buat semester terlebih dahulu untuk menambahkan target ini.
                                </div>
                                <button onclick="openSemesterModal();" style="
                                    background: #2c2f48; 
                                    color: white; 
                                    border: none; 
                                    padding: 10px 16px; 
                                    border-radius: 6px; 
                                    cursor: pointer; 
                                    font-size: 14px; 
                                    font-weight: 500;
                                    transition: all 0.3s ease;
                                " onmouseover="this.style.background='#1e2139'" onmouseout="this.style.background='#2c2f48'">
                                    + Buat Semester
                                </button>
                            </div>
                        `;
                    }
                    
                    chatMessages.appendChild(actionDiv);
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                    
                    // Store the goals globally for later use
                    window.currentAiGoals = goals;
                }
            }, 500);
        }
    } catch (error) {
        console.error('❌ Error showing goal addition options:', error);
    }
}

function extractGoalsFromAIResponse(text) {
    const goals = [];
    const lines = text.split('\n');
    
    let currentGoal = null;
    let goalCounter = 0;
    
    for (let line of lines) {
        line = line.trim();
        
        // Pattern untuk numbered goals dengan **bold**
        const numberedBoldPattern = /^\d+\.\s*\*\*(.*?)\*\*/;
        const numberedPlainPattern = /^\d+\.\s*(.+)$/;
        
        // Pattern untuk deskripsi dan prioritas
        const descPattern = /^[-•*]\s*Deskripsi:\s*(.+)$/i;
        const priorityPattern = /^[-•*]\s*Prioritas:\s*(.+)$/i;
        
        if (numberedBoldPattern.test(line)) {
            // Save previous goal if exists
            if (currentGoal) {
                goals.push(currentGoal);
            }
            
            const match = line.match(numberedBoldPattern);
            currentGoal = {
                title: match[1].trim(),
                description: '',
                priority: 'medium'
            };
            goalCounter++;
        } else if (numberedPlainPattern.test(line) && goalCounter < 5) {
            // Save previous goal if exists
            if (currentGoal) {
                goals.push(currentGoal);
            }
            
            const match = line.match(numberedPlainPattern);
            const title = match[1].trim();
            
            // Skip if it's too generic or contains skip words
            const skipWords = ['misalnya', 'contoh', 'seperti', 'dll', 'dsb', 'dan lain'];
            const shouldSkip = skipWords.some(word => title.toLowerCase().includes(word));
            
            if (!shouldSkip && title.length > 5 && title.length < 100) {
                currentGoal = {
                    title: title,
                    description: '',
                    priority: 'medium'
                };
                goalCounter++;
            }
        } else if (currentGoal && descPattern.test(line)) {
            const match = line.match(descPattern);
            currentGoal.description = match[1].trim();
        } else if (currentGoal && priorityPattern.test(line)) {
            const match = line.match(priorityPattern);
            const priority = match[1].toLowerCase();
            
            if (priority.includes('tinggi') || priority.includes('high')) {
                currentGoal.priority = 'high';
            } else if (priority.includes('rendah') || priority.includes('low')) {
                currentGoal.priority = 'low';
            } else {
                currentGoal.priority = 'medium';
            }
        }
        
        // Limit to 5 goals
        if (goalCounter >= 5) break;
    }
    
    // Add the last goal
    if (currentGoal) {
        goals.push(currentGoal);
    }
    
    return goals;
}

// Global function for adding goals to semester
window.addGoalsToSemester = async function() {
    const semesterSelect = document.getElementById('semesterSelect');
    const selectedSemesterId = semesterSelect?.value;
    
    if (!selectedSemesterId) {
        showNotification('Pilih semester terlebih dahulu!', 'error');
        return;
    }
    
    if (!window.currentAiGoals || window.currentAiGoals.length === 0) {
        showNotification('Tidak ada target untuk ditambahkan!', 'error');
        return;
    }
    
    try {
        const semesterIndex = semesters.findIndex(s => s.id === selectedSemesterId);
        if (semesterIndex === -1) {
            showNotification('Semester tidak ditemukan!', 'error');
            return;
        }
        
        const existingGoals = semesters[semesterIndex].goals || [];
        const newGoals = window.currentAiGoals.map(goal => ({
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            title: goal.title,
            description: goal.description || '',
            priority: goal.priority || 'medium',
            completed: false,
            createdAt: new Date().toISOString(),
            source: 'ai'
        }));
        
        const updatedGoals = [...existingGoals, ...newGoals];
        
        console.log('🔄 Updating Firestore with goals:', updatedGoals);
        
        await updateDoc(doc(db, 'academic_strategy', selectedSemesterId), {
            goals: updatedGoals
        });
        
        semesters[semesterIndex].goals = updatedGoals;
        renderSemesters();
        
        // Remove the action buttons
        const actionDiv = semesterSelect.closest('.ai-message');
        if (actionDiv) actionDiv.remove();
        
        showNotification(`${newGoals.length} target dari AI berhasil ditambahkan!`, 'success');
        
        // Clear stored goals
        window.currentAiGoals = null;
        
        console.log('✅ AI target successfully saved');
        
    } catch (error) {
        console.error('❌ Error saving AI goals:', error);
        showNotification('Gagal menyimpan target dari AI: ' + error.message, 'error');
    }
};

function showTypingIndicator() {
    const chatMessages = getElement('chatMessages');
    if (!chatMessages) return;
    
    try {
        const typing = document.createElement('div');
        typing.className = 'ai-message';
        typing.id = 'typingIndicator';
        typing.innerHTML = `<div class="message-content">
            <div style="display: flex; align-items: center; gap: 8px;">
                <div class="typing-dots">
                    <span style="animation: typing 1.4s infinite ease-in-out;">.</span>
                    <span style="animation: typing 1.4s infinite ease-in-out 0.2s;">.</span>
                    <span style="animation: typing 1.4s infinite ease-in-out 0.4s;">.</span>
                </div>
            </div>
        </div>
        <style>
            @keyframes typing {
                0%, 60%, 100% { opacity: 0.3; }
                30% { opacity: 1; }
            }
            .typing-dots span { color: #2c2f48; margin-right: 2px; }
        </style>`;
        
        chatMessages.appendChild(typing);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    } catch (error) {
        console.error('❌ Error showing typing indicator:', error);
    }
}

function hideTypingIndicator() {
    try {
        const typing = getElement('typingIndicator');
        if (typing) typing.remove();
    } catch (error) {
        console.error('❌ Error hiding typing indicator:', error);
    }
}

function addMessage(content, sender) {
    const chatMessages = getElement('chatMessages');
    if (!chatMessages) return;
    
    try {
        const div = document.createElement('div');
        div.className = `${sender}-message`;
        div.innerHTML = `
            <div class="message-content">${formatText(content)}</div>
            <div class="timestamp" style="font-size: 11px; color: #999; margin-top: 5px;">
                ${getTime()}
            </div>`;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    } catch (error) {
        console.error('❌ Error adding message:', error);
    }
}

function getTime() {
    return new Date().toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function formatText(text) {
    return text
        .replace(/\n/g, '<br>')
        .replace(/^• (.+)$/gm, '<div style="margin: 4px 0; padding-left: 16px;">• $1</div>')
        .replace(/^(\d+)\. (.+)$/gm, '<div style="margin: 4px 0; padding-left: 16px;">$1. $2</div>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code style="background: #f4f4f4; padding: 2px 4px; border-radius: 3px; font-family: monospace;">$1</code>');
}

function getFacultyFromProdi(prodi) {
    if (!prodi) return { faculty: 'Tidak diketahui', englishName: 'Unknown' };
    
    for (const [faculty, programs] of Object.entries(UNM_STUDY_PROGRAMS)) {
        for (const [indonesianName, englishName] of Object.entries(programs)) {
            if (prodi.toLowerCase().includes(indonesianName.toLowerCase()) || 
                indonesianName.toLowerCase().includes(prodi.toLowerCase())) {
                return { 
                    faculty: faculty,
                    englishName: englishName 
                };
            }
        }
    }
    
    return { faculty: 'Tidak diketahui', englishName: 'Unknown' };
}

// Render Functions
function renderSemesters() {
    const semesterCards = getElement('semesterCards');
    if (!semesterCards) return;
    
    try {
        semesterCards.innerHTML = '';
        
        semesters.forEach(semester => {
            const goals = semester.goals || [];
            const completedGoals = goals.filter(goal => goal.completed).length;
            const progressPercentage = goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;
            
            const semesterCard = document.createElement('div');
            semesterCard.className = 'semester-card';
            semesterCard.innerHTML = `
                <div class="semester-header">
                    <h3>${semester.name}</h3>
                    <span class="semester-status" style="background: ${getStatusColor(semester.status)};">
                        ${semester.status || 'Aktif'}
                    </span>
                </div>
                
                <div style="margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 10px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span style="color: #666; font-size: 14px;">🎯 Target SKS: ${semester.targetSks || 'N/A'}</span>
                        <span style="color: #666; font-size: 14px;">📊 Target IPK: ${semester.targetIpk || 'N/A'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 14px; color: #666;">
                        <span>Goals: ${completedGoals}/${goals.length}</span>
                        <span>${progressPercentage}% selesai</span>
                    </div>
                    <div style="margin-top: 8px; background: #e9ecef; border-radius: 10px; height: 8px; overflow: hidden;">
                        <div style="height: 100%; background: #2c2f48; width: ${progressPercentage}%; transition: width 0.3s ease;"></div>
                    </div>
                </div>
                
                <div class="semester-actions">
                    <button class="btn-primary" onclick="toggleAddGoalForm('${semester.id}')" style="background: #2c2f48">
                        + Tambah Target
                    </button>
                    <button class="btn-secondary" onclick="requestAiGoals('${semester.id}')" style="background: #667eea;">
                        🤖 Rekomendasi AI
                    </button>
                    <button class="btn-secondary" onclick="deleteSemester('${semester.id}')" style="background: #dc3545;">
                        <i class="fa-solid fa-trash" style="color: #ffffff;"></i> Hapus
                    </button>
                </div>
                
                <div class="add-subject-form" id="addGoalForm${semester.id}">
                    <div class="form-group">
                        <input type="text" id="goalTitle${semester.id}" placeholder="Judul target (contoh: Ikut Lomba Programming)" required>
                    </div>
                    <div class="form-group">
                        <textarea id="goalDescription${semester.id}" placeholder="Deskripsi target (opsional)" rows="2"></textarea>
                    </div>
                    <div class="form-group">
                        <select id="goalPriority${semester.id}">
                            <option value="medium">Prioritas Sedang</option>
                            <option value="high">Prioritas Tinggi</option>
                            <option value="low">Prioritas Rendah</option>
                        </select>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn-cancel" onclick="cancelAddGoal('${semester.id}')">Batal</button>
                        <button type="button" class="btn-save" onclick="saveGoal('${semester.id}')"> Simpan Target</button>
                    </div>
                </div>
                
                <div class="subjects-list" id="goalsList${semester.id}">
                    ${goals.length === 0 ? renderEmptyGoals(semester.id) : renderGoals(goals, semester.id)}
                </div>
            `;
            
            semesterCards.appendChild(semesterCard);
        });
    } catch (error) {
        console.error('❌ Error rendering semesters:', error);
    }
}

function renderEmptyGoals(semesterId) {
    return `
        <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
            text-align: center;
            color: #9ca3af;
            background: #f9fafb;
            border-radius: 12px;
            margin: 20px 0;
            border: 1px dashed #d1d5db;
        ">
            <div style="
                width: 80px;
                height: 80px;
                background: #e5e7eb;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 16px;
            ">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="7" height="7"></rect>
                    <rect x="14" y="3" width="7" height="7"></rect>
                    <rect x="14" y="14" width="7" height="7"></rect>
                    <rect x="3" y="14" width="7" height="7"></rect>
                </svg>
            </div>
            <div style="
                font-size: 18px;
                font-weight: 600;
                color: #6b7280;
                margin-bottom: 8px;
            ">Belum ada target</div>
            <div style="
                font-size: 14px;
                color: #9ca3af;
                margin-bottom: 24px;
            ">Klik "Tambah target" untuk membuat target pertama atau gunakan AI untuk rekomendasi</div>
        </div>
    `;
}

function renderGoals(goals, semesterId) {
    return goals.map(goal => `
        <div class="subject-item goal-item" style="cursor: pointer;" onclick="toggleGoal('${semesterId}', '${goal.id}')">
            <div style="display: flex; align-items: center; flex: 1;">
                <input type="checkbox" ${goal.completed ? 'checked' : ''} 
                       style="margin-right: 12px; width: 18px; height: 18px; cursor: pointer;"
                       onclick="event.stopPropagation(); toggleGoal('${semesterId}', '${goal.id}')">
                <div style="flex: 1;">
                    <div class="subject-name" style="${goal.completed ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${goal.title}</div>
                    ${goal.description ? `<div style="font-size: 12px; color: #666; margin-top: 2px;">${goal.description}</div>` : ''}
                    ${goal.completed && goal.completedAt ? `<div style="font-size: 11px; color: #2c2f48; margin-top: 2px;">✅ Selesai pada ${new Date(goal.completedAt).toLocaleDateString('id-ID')}</div>` : ''}
                    ${goal.source === 'ai' ? `<div style="font-size: 11px; color: #667eea; margin-top: 2px;">🤖 Rekomendasi AI</div>` : ''}
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
                <span class="goal-priority priority-${goal.priority}">
                    ${getPriorityLabel(goal.priority)}
                </span>
                <button onclick="event.stopPropagation(); deleteGoal('${semesterId}', '${goal.id}')" 
                        style="background: none; border: none; color: #666; cursor: pointer; padding: 4px; border-radius: 4px; font-size: 16px;"
                        onmouseover="this.style.background='#ffebee'; this.style.color='#c62828';"
                        onmouseout="this.style.background='none'; this.style.color='#666';"
                        title="Hapus goal">
                    <i class="fas fa-trash"> </i>
                </button>
            </div>
        </div>
    `).join('');
}

function getStatusColor(status) {
    switch (status) {
        case 'Aktif': return '#2c2f48';
        case 'Selesai': return '#2c2f48';
        case 'Belum Dimulai': return '#ffc107';
        default: return '#6c757d';
    }
}

function getPriorityLabel(priority) {
    switch (priority) {
        case 'high': return 'TINGGI';
        case 'medium': return 'SEDANG';
        case 'low': return 'RENDAH';
        default: return 'SEDANG';
    }
}

// Utility Functions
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
