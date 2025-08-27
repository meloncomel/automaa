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

function checkScreenSize() {
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.add('collapsed');
    document.getElementById('mainContent').classList.add('sidebar-collapsed');
    sidebarOpen = false;
  } else {
    if (!sidebarOpen) {
      document.getElementById('sidebar').classList.remove('collapsed');
      document.getElementById('mainContent').classList.remove('sidebar-collapsed');
      sidebarOpen = true;
    }
  }
}

window.addEventListener('load', checkScreenSize);
window.addEventListener('resize', checkScreenSize);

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

// === Firebase Authentication ===
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDgdx_42uCRbr3xSU_hxjhMdBTo1clpbBI",
  authDomain: "automa-da9ed.firebaseapp.com",
  projectId: "automa-da9ed",
  storageBucket: "automa-da9ed.appspot.com",
  messagingSenderId: "198017098969",
  appId: "1:198017098969:web:6ce139413d4f56961bcac8",
  measurementId: "G-2L7MF8C2PW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let currentUserData = null;

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  
  const nameElement = document.getElementById("user-name");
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
  
  updateProfileDropdown();
});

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

async function handleLogout(e) {
  e.preventDefault();
  if (!confirm('Yakin ingin logout?')) return;

  try {
    await signOut(auth);
    currentUser = null;
    currentUserData = null;
    localStorage.removeItem('redirectAfterLogin');
    showNotification('Berhasil logout', 'success');

    const nameElement = document.getElementById("user-name");
    nameElement.textContent = "Pengguna";
    updateProfileDropdown();
  } catch (error) {
    showNotification('Gagal logout: ' + error.message, 'error');
  }
}

document.getElementById('getStartedBtn')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (currentUser) {
    window.location.href = 'planner.html';
  } else {
    localStorage.setItem('redirectAfterLogin', 'planner.html');
    window.location.href = 'login.html';
  }
});

// === Notification Utility ===
function showNotification(message, type = 'info') {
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
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}
