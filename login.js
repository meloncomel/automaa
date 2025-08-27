import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  onAuthStateChanged, signInWithPopup, GoogleAuthProvider,
  sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

import {
  getFirestore, doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

import { auth, db } from "./firebase.js";
import { handleReturnAfterLogin } from "./logout.js";

// ✅ CEK STATUS LOGIN
onAuthStateChanged(auth, (user) => {
  if (user) {
    console.log("Berhasil Masuk:", user.email);
  } else {
    console.log("🔒 No user signed in.");
  }
});

// 🔄 Handle successful login redirect
function handleSuccessfulLogin() {
  // Coba redirect ke halaman sebelumnya jika ada
  const didRedirect = handleReturnAfterLogin();
  
  if (!didRedirect) {
    // Jika tidak ada halaman return, ke dashboard
    window.location.href = "index.html";
  }
}

// 📄 FORM EVENT LISTENERS
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  // 🔐 LOGIN FORM
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      
      const submitButton = loginForm.querySelector('.login-button');
      const originalText = submitButton.querySelector('.button-text').textContent;
      
      try {
        // Show loading state
        submitButton.disabled = true;
        submitButton.querySelector('.button-text').textContent = 'Signing In...';
        
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        console.log("✅ Login successful:", userCredential.user.email);
        
        // Show success
        submitButton.querySelector('.button-text').textContent = 'Success!';
        alert("Berhasil login!");
        
        // Handle redirect
        handleSuccessfulLogin();
        
      } catch (error) {
        console.error("❌ Login failed:", error.message);
        
        let errorMessage = "Login gagal";
        switch(error.code) {
          case 'auth/user-not-found':
            errorMessage = "Email tidak terdaftar";
            break;
          case 'auth/wrong-password':
            errorMessage = "Password salah";
            break;
          case 'auth/invalid-email':
            errorMessage = "Format email tidak valid";
            break;
          case 'auth/too-many-requests':
            errorMessage = "Terlalu banyak percobaan. Coba lagi nanti";
            break;
          default:
            errorMessage = `Login gagal: ${error.message}`;
        }
        
        alert(errorMessage);
        
        // Reset button
        submitButton.disabled = false;
        submitButton.querySelector('.button-text').textContent = originalText;
      }
    });
  }

  // 📝 REGISTER FORM
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const submitButton = registerForm.querySelector('.login-button');
      const originalText = submitButton.querySelector('.button-text').textContent;
      
      try {
        // Show loading state
        submitButton.disabled = true;
        submitButton.querySelector('.button-text').textContent = 'Creating...';

        const name = document.getElementById("register-name").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const password = document.getElementById("register-password").value;
        const confirmPassword = document.getElementById("register-confirm-password").value;

        // Validation
        if (password !== confirmPassword) {
          throw new Error("Password tidak cocok!");
        }
        
        if (password.length < 6) {
          throw new Error("Password minimal 6 karakter!");
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await setDoc(doc(db, "user", user.uid), {
          nama: name,
          email: email,
          created_at: serverTimestamp()
        });

        // Show success
        submitButton.querySelector('.button-text').textContent = 'Berhasil!';
        alert("Pendaftaran berhasil! Silakan masuk.");
        
        // Reset form and switch to login
        registerForm.reset();
        switchTab('login');

      } catch (error) {
        console.error("❌ Register failed:", error.message);
        
        let errorMessage = "Pendaftaran gagal";
        switch(error.code) {
          case 'auth/email-already-in-use':
            errorMessage = "Email sudah terdaftar";
            break;
          case 'auth/invalid-email':
            errorMessage = "Format email tidak valid";
            break;
          case 'auth/weak-password':
            errorMessage = "Password terlalu lemah";
            break;
          default:
            errorMessage = error.message;
        }
        
        alert(errorMessage);
        
        // Reset button
        submitButton.disabled = false;
        submitButton.querySelector('.button-text').textContent = originalText;
      }
    });
  }
});

// 🔑 GOOGLE SIGN-IN (FIXED VERSION)
window.signInWithGoogle = async () => {
  const googleButton = document.querySelector('.google-signin');
  const originalText = googleButton.innerHTML;
  
  try {
    // Show loading state
    googleButton.disabled = true;
    googleButton.innerHTML = '<div style="width: 20px; height: 20px; border: 2px solid #4285f4; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div> Signing in...';
    
    // Configure Google provider dengan pengaturan yang lebih baik
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    
    // Set custom parameters untuk memaksa pilih akun
    provider.setCustomParameters({
      prompt: 'select_account',
      hd: '' // Allow any domain
    });

    console.log("🔄 Attempting Google Sign-In...");
    
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    console.log("✅ Google Sign-In successful:", user.email);
    
    const userRef = doc(db, "user", user.uid);
    const docSnap = await getDoc(userRef);

    const isRegisterTab = document.querySelector("#registerForm")?.classList.contains("active");
    const mode = isRegisterTab ? "register" : "login";

    if (mode === "register") {
      if (!docSnap.exists()) {
        await setDoc(userRef, {
          nama: user.displayName || "",
          email: user.email,
          photoURL: user.photoURL || "",
          provider: "google",
          created_at: serverTimestamp()
        });
        
        googleButton.innerHTML = '✅ Account Created!';
        alert("✅ Akun berhasil dibuat dengan Google.");
      } else {
        googleButton.innerHTML = '⚠️ Already Registered';
        alert("⚠️ Akun Google ini sudah pernah didaftarkan. Beralih ke login...");
        switchTab('login');
        return;
      }
    } else {
      if (!docSnap.exists()) {
        await signOut(auth);
        googleButton.disabled = false;
        googleButton.innerHTML = originalText;
        alert("❌ Akun Google ini belum terdaftar. Silakan daftar terlebih dahulu.");
        switchTab('register');
        return;
      }
    }

    // Success - redirect
    googleButton.innerHTML = '✅ Success!';
    setTimeout(() => {
      handleSuccessfulLogin();
    }, 1000);
    
  } catch (error) {
    console.error("❌ Google Sign-In Error:", error);
    
    // Reset button
    googleButton.disabled = false;
    googleButton.innerHTML = originalText;
    
    // Better error handling
    let errorMessage = "Google Sign-In gagal";
    
    switch(error.code) {
      case 'auth/popup-closed-by-user':
        errorMessage = "Sign-in dibatalkan oleh pengguna";
        break;
      case 'auth/popup-blocked':
        errorMessage = "Popup diblokir browser. Silakan aktifkan popup untuk situs ini";
        break;
      case 'auth/cancelled-popup-request':
        errorMessage = "Permintaan popup dibatalkan";
        break;
      case 'auth/operation-not-allowed':
        errorMessage = "Google Sign-In tidak diaktifkan. Hubungi administrator";
        break;
      case 'auth/unauthorized-domain':
        errorMessage = "Domain tidak diizinkan untuk Google Sign-In";
        break;
      case 'auth/web-storage-unsupported':
        errorMessage = "Browser tidak mendukung web storage";
        break;
      case 'auth/network-request-failed':
        errorMessage = "Koneksi internet bermasalah";
        break;
      default:
        errorMessage = `Google Sign-In gagal: ${error.message}`;
    }
    
    alert(errorMessage);
  }
};

// 📧 LUPA PASSWORD
window.showForgotPassword = () => {
  const email = prompt("Masukkan email untuk reset password:");
  if (!email) return;
  
  if (!email.includes('@')) {
    alert("Format email tidak valid");
    return;
  }

  sendPasswordResetEmail(auth, email)
    .then(() => {
      alert("✅ Email reset password telah dikirim ke " + email + "\n\nSilakan cek inbox atau folder spam Anda.");
    })
    .catch(error => {
      let errorMessage = "Gagal mengirim email reset";
      if (error.code === 'auth/user-not-found') {
        errorMessage = "Email tidak terdaftar";
      }
      alert(errorMessage + ": " + error.message);
    });
};

// 🔄 SWITCH TAB (Login/Register)
export function switchTab(tab) {
  const tabs = document.querySelectorAll('.auth-tab');
  const forms = document.querySelectorAll('.auth-form');

  // Update tabs
  tabs.forEach(t => t.classList.remove('active'));
  const activeTab = document.querySelector(`[onclick="switchTab('${tab}')"]`);
  if (activeTab) activeTab.classList.add('active');

  // Update forms
  forms.forEach(f => f.classList.remove('active'));
  setTimeout(() => {
    const targetForm = document.getElementById(tab + 'Form');
    if (targetForm) targetForm.classList.add('active');
  }, 150);
  
  // Update header text
  const loginTitle = document.querySelector('.login-title');
  const loginSubtitle = document.querySelector('.login-subtitle');
  
  if (tab === 'register') {
    loginTitle.textContent = 'Create Account';
    loginSubtitle.textContent = 'Lengkapi informasi anda';
  } else {
    loginTitle.textContent = 'Welcome Back';
    loginSubtitle.textContent = 'Silahkan masuk ke akun anda';
  }
}

window.switchTab = switchTab;

// 🎨 Add loading animation CSS
const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

console.log("🚀 Login system initialized with return functionality!");