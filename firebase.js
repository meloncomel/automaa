// firebase.js (modular)
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

// Konfigurasi Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDgdx_42uCRbr3xSU_hxjhMdBTo1clpbBI",
  authDomain: "automa-da9ed.firebaseapp.com",
  projectId: "automa-da9ed",
  storageBucket: "automa-da9ed.appspot.com",
  messagingSenderId: "198017098969",
  appId: "1:198017098969:web:6ce139413d4f56961bcac8",
  measurementId: "G-2L7MF8C2PW"
};

// Inisialisasi Firebase App
const app = initializeApp(firebaseConfig);

// Inisialisasi Firestore dan Auth
export const db = getFirestore(app);
export const auth = getAuth(app);

