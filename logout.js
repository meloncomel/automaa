// logout.js - Universal Logout System
// Panggil script ini di semua halaman yang memiliki tombol logout

import { auth } from './firebase.js';
import { signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

// 🔧 Fungsi untuk menyimpan halaman saat ini sebelum logout
function saveCurrentPageForReturn() {
  const currentPage = window.location.pathname;
  const currentSearch = window.location.search;
  const currentHash = window.location.hash;
  const fullCurrentUrl = currentPage + currentSearch + currentHash;
  
  // Jangan simpan jika sudah di halaman login
  if (!fullCurrentUrl.includes('login.html')) {
    sessionStorage.setItem('returnAfterLogout', fullCurrentUrl);
    console.log('📍 Saved return URL:', fullCurrentUrl);
  }
}

// 🔄 Fungsi logout universal dengan Firebase Auth
async function performFirebaseLogout() {
  try {
    await signOut(auth);
    console.log('✅ Firebase logout successful');
    return true;
  } catch (error) {
    console.error('❌ Firebase logout error:', error);
    // Tetap lanjutkan dengan logout manual jika Firebase gagal
    return false;
  }
}

// 🧹 Clear semua data storage
function clearStorageData() {
  // Simpan returnURL sebelum clear
  const returnUrl = sessionStorage.getItem('returnAfterLogout');
  
  try {
    // Clear localStorage
    localStorage.clear();
    
    // Clear sessionStorage tapi restore returnURL
    sessionStorage.clear();
    if (returnUrl && !returnUrl.includes('index.html')) {
      sessionStorage.setItem('returnAfterLogout', returnUrl);
    }
    
    console.log('🧹 Storage cleared successfully');
  } catch (error) {
    console.warn('⚠️ Storage clear error:', error);
  }
}

// 🚪 Fungsi logout utama
async function universalLogout(showConfirm = true) {
  if (showConfirm && !confirm('Yakin ingin logout?')) {
    return;
  }
  
  // 1. Simpan halaman saat ini
  saveCurrentPageForReturn();
  
  // 2. Logout dari Firebase
  await performFirebaseLogout();
  
  // 3. Clear storage
  clearStorageData();
  
  // 4. Show success message
  alert('Berhasil logout!');
  
  // 5. Redirect ke login
  window.location.href = 'index.html';
}

// 🎯 Auto-setup untuk semua tombol logout
function setupLogoutButtons() {
  // Tunggu DOM selesai load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeLogoutButtons);
  } else {
    initializeLogoutButtons();
  }
}

function initializeLogoutButtons() {
  // Cari semua kemungkinan tombol logout
  const logoutSelectors = [
    '#logoutBtn',
    '#logout-btn', 
    '.logout-btn',
    '[data-logout]',
    'a[href="#logout"]',
    'button[onclick*="logout"]',
    '.dropdown-menu a[href="#"]' // untuk dropdown logout
  ];
  
  let logoutButtons = [];
  
  logoutSelectors.forEach(selector => {
    const buttons = document.querySelectorAll(selector);
    buttons.forEach(btn => {
      // Periksa apakah ini tombol logout berdasarkan teks
      const text = btn.textContent?.toLowerCase() || '';
      const hasLogoutText = text.includes('logout') || text.includes('keluar') || text.includes('sign out');
      
      if (hasLogoutText || selector.includes('logout')) {
        logoutButtons.push(btn);
      }
    });
  });
  
  // Remove duplicates
  logoutButtons = [...new Set(logoutButtons)];
  
  // Setup event listeners
  logoutButtons.forEach(button => {
    // Remove existing onclick handlers
    button.removeAttribute('onclick');
    
    // Remove existing event listeners (clone and replace)
    const newButton = button.cloneNode(true);
    button.parentNode?.replaceChild(newButton, button);
    
    // Add new event listener
    newButton.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      universalLogout(true);
    });
  });

  console.log(`🔧 Setup logout for ${logoutButtons.length} button(s)`);
}

// 🔄 Setup dropdown functionality (untuk profile dropdown)
function setupProfileDropdowns() {
  const profileIcon = document.getElementById('profileIcon');
  const dropdown = document.getElementById('profileDropdown');
  const profileWrapper = document.querySelector('.profile-wrapper');

  // Setup dropdown toggle
  if (profileIcon && (dropdown || profileWrapper)) {
    profileIcon.addEventListener('click', (e) => {
      e.stopPropagation();
      
      // Toggle dropdown
      if (dropdown) dropdown.classList.toggle('show');
      if (profileWrapper) profileWrapper.classList.toggle('active');
    });

    // Close dropdown when clicking outside
    window.addEventListener('click', (e) => {
      if (dropdown && !dropdown.contains(e.target) && !profileIcon.contains(e.target)) {
        dropdown.classList.remove('show');
      }
      if (profileWrapper && !profileWrapper.contains(e.target)) {
        profileWrapper.classList.remove('active');
      }
    });
  }
}

// 🚀 Quick logout tanpa konfirmasi (untuk penggunaan khusus)
async function quickLogout() {
  await universalLogout(false);
}

// 🔙 Fungsi untuk handle return setelah login (export untuk digunakan di login.js)
function handleReturnAfterLogin() {
  // Check URL parameter first
  const urlParams = new URLSearchParams(window.location.search);
  const returnFromParam = urlParams.get('return');
  
  // Check sessionStorage
  const returnFromStorage = sessionStorage.getItem('returnAfterLogout');
  
  const returnUrl = returnFromParam || returnFromStorage;
  
  if (returnUrl && returnUrl !== window.location.pathname && !returnUrl.includes('login.html')) {
    // Clear stored URL
    sessionStorage.removeItem('returnAfterLogout');
    
    console.log('🔙 Redirecting back to:', returnUrl);
    
    // Small delay to ensure login process completes
    setTimeout(() => {
      window.location.href = returnUrl;
    }, 1000);
    
    return true; // Indicates redirect will happen
  }
  
  return false; // No redirect needed
}

// 🎮 Auto-initialize everything
document.addEventListener('DOMContentLoaded', () => {
  setupLogoutButtons();
  setupProfileDropdowns();
});

// 🌐 Export functions for external use
window.universalLogout = universalLogout;
window.quickLogout = quickLogout;
window.handleReturnAfterLogin = handleReturnAfterLogin;

// For ES6 modules
export { universalLogout, quickLogout, handleReturnAfterLogin };

console.log('🚀 Universal logout system loaded and ready!');