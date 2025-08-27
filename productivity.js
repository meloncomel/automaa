import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { 
  getFirestore, collection, query, where, getDocs, doc, setDoc, getDoc, updateDoc, onSnapshot, Timestamp, serverTimestamp 
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

// konfigurasi Firebase
// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDgdx_42uCRbr3xSU_hxjhMdBTo1clpbBI",
    authDomain: "automa-da9ed.firebaseapp.com",
    projectId: "automa-da9ed",
    storageBucket: "automa-da9ed.appspot.com",
    messagingSenderId: "198017098969",
    appId: "1:198017098969:web:6ce139413d4f56961bcac8",
    measurementId: "G-2L7MF8C2PW"
};

// Firebase initialization
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Debug Firebase import
console.log("=== DEBUGGING FIREBASE IMPORT ===");
import("./firebase.js").then(module => {
    console.log("Firebase module:", module);
    console.log("Available exports:", Object.keys(module));
});

// GLOBAL VARIABLES
let chartInstance;
let currentPlanners = [];
let currentProductivity = null;
let updateProductivityTimeout = null;

// INITIALIZATION WHEN DOCUMENT READY
console.log("=== PRODUCTIVITY.JS STARTING TO LOAD ===");

// Listener: tunggu user login/logout
onAuthStateChanged(auth, (user) => {
    if (user) {
        console.log("User login:", user.uid);
        loadUserProductivity(user.uid);      // 🔹 planner + task harian
        loadCurrentWeekProductivity(user.uid);
        loadWeeklyScores(user.uid);
    } else {
        resetProductivityUI();
    }
});

// Wait for Firebase ready
document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM loaded, wait for Firebase...");
    const waitForAuth = () => {
        if (auth) {
            console.log("Firebase ready, expose updateProductivityData");
            window.updateProductivityData = updateProductivityData;
        } else {
            setTimeout(waitForAuth, 100);
        }
    };
    waitForAuth();
});

// CALCULATE DAILY SCORES
function calculateDailyScores(plans, weekStart, weekEnd) {
    const days = [];
    let current = new Date(weekStart);
    
    while (current <= new Date(weekEnd)) {
        const dayStr = formatDateToYMD(current); // "YYYY-MM-DD"
        
        const dayPlans = plans.filter(p => {
            let planDate;
            if (p.date && typeof p.date.toDate === 'function') {
                planDate = formatDateToYMD(p.date.toDate());
            } else {
                planDate = formatDateToYMD(new Date(p.date));
            }
            return planDate === dayStr;
        });
        
        const completed = dayPlans.filter(p => p.completed === true).length;
        const score = hitungSkorProduktivitas(dayPlans.length, completed);
        
        days.push({ date: dayStr, score });
        current.setDate(current.getDate() + 1);
    }
    
    return days;
}

// RESET UI WHEN USER LOGOUT
function resetProductivityUI() {
    currentPlanners = [];
    currentProductivity = null;
    
    const scoreText = document.getElementById("scoreText");
    const categoryText = document.getElementById("categoryText");
    
    if (scoreText) scoreText.textContent = "0";
    if (categoryText) categoryText.textContent = "Belum Dihitung";
    
    resetIndicatorsDisplay();
    
    const plansList = document.getElementById("plansList");
    if (plansList) {
        plansList.innerHTML = '<div class="no-plans">Please login to view your productivity data.</div>';
    }
    
    if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
    }
}

// 🔹 Calculate score with penalty if tasks are too few
function hitungSkorProduktivitas(totalTugas, tugasSelesai) {
    if (totalTugas === 0) return 0; // no tasks → score 0
    
    let score = (tugasSelesai / totalTugas) * 100;
    
    // penalty: if total tasks < 5, scale down
    if (totalTugas < 5) {
        score = score * (totalTugas / 5);
    }
    
    return Math.round(score);
}

// 🔹 Get all user planners in current week
async function getWeeklyPlans(userId) {
    try {
      const { weekStart, weekEnd } = getWeekRange();
      const startStr = formatDateToYMD(weekStart);
      const endStr = formatDateToYMD(weekEnd);
  
      const plansRef = collection(db, "planner");
      const q = query(
        plansRef,
        where("user_id", "==", userId),
        where("date", ">=", startStr),
        where("date", "<=", endStr)
      );
  
      const snapshot = await getDocs(q);
      const plans = snapshot.docs.map((doc) => {
        const data = doc.data();
  
        // 🔹 data.date = string ("2025-08-20")
        const dateValue = data.date || null; // simpan string saja
  
        return {
          id: doc.id,
          ...data,
          completed: data.completed === true,
          date: dateValue, // simpan sebagai Date untuk hitung
        };
      });
  
      return { plans, weekStart, weekEnd };
    } catch (error) {
      console.error("❌ Failed to get planner data:", error);
      return { plans: [], weekStart: null, weekEnd: null };
    }
  }
  

// LOAD USER PRODUCTIVITY DATA
async function loadUserProductivity(uid) {
    try {
        // Load Planners (already connected to tasks)
        const plannersSnapshot = await getDocs(query(
            collection(db, "planner"), 
            where("user_id", "==", uid)
        ));
        
       currentPlanners = plannersSnapshot.docs.map(doc => {
    const data = doc.data();
    return {
        id: doc.id,
        title: data.title || 'Untitled Plan',
        completed: data.completed === true,
        priority: data.priority || 'normal',
        is_priority: data.is_priority === true,
        category: data.category || 'general',
        is_productive: data.is_productive === true,
        deadline: data.deadline,
        date: data.date && data.date.toDate 
              ? formatDateToYMD(data.date.toDate()) // kalau Firestore Timestamp
              : data.date, 
        completed_at: data.completed_at,
        ...data
    };
});


        // Update Productivity Data
        await updateProductivityData(uid);

        // Render UI
       // Render UI
renderPlans(currentPlanners);
renderDailyPlans(currentPlanners); // 🔹 tambahan untuk progres harian

    } catch (error) {
        console.error("Error loading user productivity:", error);
    }
}

async function loadCurrentWeekProductivity(uid) {
    try {
        const { weekStart, weekEnd } = getWeekRange();
        const weekId = `${uid}_${weekStart.toISOString().split("T")[0]}_${weekEnd.toISOString().split("T")[0]}`;
        const productivityRef = doc(db, "productivity", weekId);

        // Realtime listener for weekly productivity document
        onSnapshot(productivityRef, (docSnap) => {
            if (docSnap.exists()) {
                currentProductivity = { id: docSnap.id, ...docSnap.data() };
                console.log('Weekly productivity data loaded:', currentProductivity);
                displayProductivityScore(currentProductivity);

                // 🔥 Update title <h3> Weekly Analysis
                const weekRangeText = formatWeekRangeText(weekStart, weekEnd);
                const titleEl = document.getElementById("weekly-analysis-title");
                if (titleEl) {
                    titleEl.textContent = "Analisis Mingguan (" + weekRangeText + ")";
                }
            } else {
                console.log('No weekly productivity data found, creating...');
                updateProductivityData();
            }
        }, error => {
            console.error("Error loading weekly productivity:", error);
        });
    } catch (error) {
        console.error('Error loading current week productivity data:', error);
    }
}

function formatDateToYMD(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}


// Convert deadline ke relative time (ex: "7 hours left", "30 min left", "expired 2h ago")
function formatRelativeTime(dateString, timeString) {
    if (!dateString) return "Tidak ada tenggat waktu";

    try {
        const deadline = new Date(`${dateString}T${timeString || "00:00"}`);
        const now = new Date();
        const diffMs = deadline - now;
        const diffMinutes = Math.round(diffMs / 60000);

        if (diffMinutes > 1440) {
            const days = Math.floor(diffMinutes / 1440);
            return `${days} hari lagi`;
        } else if (diffMinutes > 60) {
            const hours = Math.floor(diffMinutes / 60);
            return `${hours} jam lagi`;
        } else if (diffMinutes > 0) {
            return `${diffMinutes} menit lagi`;
        } else {
            const pastMinutes = Math.abs(diffMinutes);
            if (pastMinutes < 60) return `lewat ${pastMinutes} menit lalu`;
            const pastHours = Math.floor(pastMinutes / 60);
            return `lewat ${pastHours} jam lalu`;
        }
    } catch (err) {
        console.error("Error formatting relative time:", err);
        return "Invalid deadline";
    }
}
function renderDailyPlans(plans) {
    const dailyList = document.getElementById("dailyPlansListt");
    if (!dailyList) return;

    dailyList.innerHTML = "";

    const todayStr = formatDateToYMD(new Date());
    const todayPlans = plans.filter(p => {
        const planDate = p.date instanceof Date ? formatDateToYMD(p.date) : p.date;
        return planDate === todayStr;
    });

    if (todayPlans.length === 0) {
        dailyList.innerHTML = '<p class="text-gray-400 text-sm">Tidak ada tugas hari ini</p>';
        return;
    }

    todayPlans.forEach((plan) => {
        const el = document.createElement("div");
        el.className = "task-item flex justify-between items-center";

        // Variabel untuk ikon dan teks status
        let statusIcon;
        let statusText;

        if (plan.completed) {
            // Jika tugas selesai, gunakan ikon centang dan teks "done"
            statusIcon = `<i class="fa-solid fa-circle-check" style="color: #06bc85;"></i>`;
            statusText = 'Selesai';
        } else {
            // Jika tugas belum selesai, gunakan ikon jam dan sisa waktu
            statusIcon = `<i class="fas fa-clock style="color:#2c2f48"></i>`;
            statusText = formatRelativeTime(plan.date, plan.time || "00:00");
        }


        el.innerHTML = `
            <span class="font-medium">${escapeHtml(plan.title || "Untitled")}</span>
            <span class="text-sm text-gray-600">
                ${statusIcon} ${statusText}
            </span>
        `;

        dailyList.appendChild(el);
    });
}



  

async function calculateWeeklyProductivity(userId, weekStart, weekEnd, plans) {
    // 1. COMPLETION (40%)
    const totalPlans = plans.length;
    const completedPlans = plans.filter(p => p.completed === true).length;
    const completionRate = totalPlans > 0 ? (completedPlans / totalPlans) * 100 : 0;

    // 2. CONSISTENCY (30%)
    let activeDays = 0;
    let current = new Date(weekStart);
    
    while (current <= new Date(weekEnd)) {
        const dayStr = formatDateToYMD(current);
        const dayPlans = plans.filter(p => {
           const planDate = typeof p.date === "string" ? p.date : formatDateToYMD(p.date);
            return planDate === dayStr;
          });           
        if (dayPlans.length > 0) activeDays++;
        current.setDate(current.getDate() + 1);
    }
    
    const consistency = (activeDays / 7) * 100;

    // 3. SPEED (20%)
    let completedEarly = 0;
    if (completedPlans > 0) {
        completedEarly = plans.filter(p => {
            if (!p.completed || !p.completed_at || !p.deadline) return false;
            
            try {
                const completedDate = new Date(
                    p.completed_at.toDate ? p.completed_at.toDate() : p.completed_at
                );
                const deadlineDate = new Date(
                    p.deadline.toDate ? p.deadline.toDate() : p.deadline
                );
                return completedDate <= deadlineDate;
            } catch (err) {
                console.warn("Date parse error:", err);
                return false;
            }
        }).length;
    }
    
    const speed = completedPlans > 0 ? (completedEarly / completedPlans) * 100 : 0;

    // 4. VOLUME (10%)
    const volume = Math.min((totalPlans / 20) * 100, 100); // full 100 if >= 20 tasks

    // 5. FINAL SCORE
    const finalScore = (completionRate * 0.4) + (consistency * 0.3) + (speed * 0.2) + (volume * 0.1);

    return {
        score: Math.round(finalScore),
        breakdown: {
            completion: Math.round(completionRate),
            consistency: Math.round(consistency),
            speed: Math.round(speed),
            volume: Math.round(volume),
        },
        details: {
            totalPlans,
            completedPlans,
            completedEarly,
            activeDays
        }
    };
}

// 🔹 Calculate weekly statistics
function calculateWeeklyStats(plans) {
    const totalPlans = plans.length;
    const today = new Date();
    const completedPlans = plans.filter(p => 
        p.completed === true && new Date(p.date) <= today
    ).length;
    const completionRate = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

    return { totalPlans, completedPlans, completionRate };
}

function calculateProductivity(plans) {
    if (!plans || plans.length === 0) {
        return {
            total_score: 0,
            category: "Tidak Ada Data",
            totalPointsEarned: 0,
            maxPossiblePoints: 0
        };
    }

    const totalPlans = plans.length;
    const completedPlans = plans.filter(p => p.completed === true).length;
    const total_score = (completedPlans / totalPlans) * 100;

    let category = "Kurang Produktif";
    if (total_score >= 80) category = "Sangat Produktif";
    else if (total_score >= 60) category = "Produktif";
    else if (total_score === 0) category = "Tidak Ada Data";

    return {
        total_score: Math.round(total_score),
        category,
        totalPointsEarned: completedPlans,
        maxPossiblePoints: totalPlans
    };
}

export async function calculateAndSaveProductivity(userId) {
    return await updateProductivityData(userId);
}

function getWeeklyLabels() {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("id-ID", { month: "short" }); // example: "Agu", "Sep"
    let labels = [];
    
    for (let i = 3; i >= 1; i--) {
        let pastDate = new Date();
        pastDate.setDate(now.getDate() - (7 * i));
        labels.push(`Minggu ${-i} (${formatter.format(pastDate)})`);
    }
    
    labels.push(`Minggu Ini (${formatter.format(now)})`);
    return labels;
}

// LOAD WEEKLY SCORES - Updated for new structure
async function loadWeeklyScores(uid) {
    try {
        const weeklyScores = [];
        const today = new Date();

        // Generate data for last 4 weeks
        for (let i = 3; i >= 0; i--) {
            const weekDate = new Date(today);
            weekDate.setDate(weekDate.getDate() - (i * 7));
            
            const { weekStart, weekEnd } = getWeekRange(weekDate);
            const weekId = `${uid}_${weekStart.toISOString().split("T")[0]}_${weekEnd.toISOString().split("T")[0]}`;

            try {
                const productivityRef = doc(db, "productivity", weekId);
                const docSnap = await getDoc(productivityRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    weeklyScores.push(data.total_score || 0);
                } else {
                    weeklyScores.push(0);
                }
            } catch (error) {
                console.error(`Error loading weekly data for ${weekDate.toDateString()}:`, error);
                weeklyScores.push(0);
            }
        }

        renderWeeklyChart(weeklyScores);
    } catch (error) {
        console.error("Error loading weekly scores:", error);
        renderWeeklyChart([0, 0, 0, 0]);
    }
}

// Helper function to get week start & end (Monday - Sunday)
function getWeekRange(baseDate = new Date()) {
    const now = new Date(baseDate);
    const day = now.getDay(); // 0=Sun, 1=Mon
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + diffToMonday);
    weekStart.setHours(0, 0, 0, 0);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);
    
    return { weekStart, weekEnd };
}

// Function format to text
function formatWeekRangeText(weekStart, weekEnd) {
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    const startStr = weekStart.toLocaleDateString('id-ID', options);
    const endStr = weekEnd.toLocaleDateString('id-ID', options);
    return `${startStr} - ${endStr}`;
}

// RENDER WEEKLY CHART
function renderWeeklyChart(weeklyScores) {
    const canvas = document.getElementById("weeklyChart");
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    
    if (chartInstance) chartInstance.destroy();

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded");
        return;
    }

    // weeklyScores can be Array[7] or Object {monday..sunday}
    const dataArray = Array.isArray(weeklyScores) ? 
        weeklyScores.slice(0, 7) : 
        [
            weeklyScores?.monday ?? 0,
            weeklyScores?.tuesday ?? 0,
            weeklyScores?.wednesday ?? 0,
            weeklyScores?.thursday ?? 0,
            weeklyScores?.friday ?? 0,
            weeklyScores?.saturday ?? 0,
            weeklyScores?.sunday ?? 0,
        ];

    // Purple gradient like example
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#7C3AED");
    gradient.addColorStop(1, "#4F46E5");

    chartInstance = new Chart(ctx, {
        type: "bar",
        data: {
            // So bottom labels from HTML only, we empty the Chart ticks
            labels: ["", "", "", "", "", "", ""],
            datasets: [
                {
                    data: dataArray,
                    backgroundColor: gradient,
                    borderWidth: 0,
                    borderRadius: 10,
                    maxBarThickness: 28,
                    categoryPercentage: 0.9,
                    barPercentage: 0.6,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 24 } // space for numbers above bars
            },
            scales: {
                x: {
                    grid: { display: false, drawBorder: false },
                    ticks: { display: false }, // Mon–Sun labels from HTML
                },
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        display: false, // ⬅️ remove Y grid lines
                        drawBorder: false // ⬅️ remove Y axis line
                    },
                    ticks: { display: false },
                },
            },
            plugins: {
                legend: { display: false },
                title: { display: false }, // title already in <h3 id="weekly-analysis-title">
                tooltip: {
                    callbacks: {
                        label: (ctx) => ctx.parsed.y + "%"
                    },
                },
                // percentage numbers above bars
                datalabels: {
                    anchor: "end",
                    align: "end",
                    offset: 6,
                    formatter: (v) => v + "%",
                    font: { weight: "600" },
                    color: "#111827",
                },
            },
        },
        plugins: typeof ChartDataLabels !== "undefined" ? [ChartDataLabels] : [],
    });
}

// UPDATE PRODUCTIVITY DATA BASED ON CURRENT TASKS AND EVENTS
window.updateProductivityData = async function updateProductivityData() {
    try {
        let userId = auth.currentUser?.uid;
        if (!userId) throw new Error("User ID not available");
        
        console.log("🔄 Starting to calculate productivity for user:", userId);

        // Get current week planner data
        const { plans, weekStart, weekEnd } = await getWeeklyPlans(userId);
        const result = await calculateWeeklyProductivity(userId, weekStart, weekEnd, plans);
        const dailyScores = calculateDailyScoresWeighted(plans, weekStart, weekEnd);
        
        const totalPlans = plans.length;
        const completedPlans = plans.filter(p => p.completed === true).length;

        // 🔹 ensure boolean filter
        console.log("📝 DEBUG Plans:", plans.map(p => ({id: p.id, completed: p.completed})));
        console.log("📊 Total Plans:", totalPlans, "Completed Plans:", completedPlans);

        // FinalScore & category
        const finalScore = result.score;
        let category = "Kurang Produktif";
        if (finalScore >= 80) category = "Sangat Produktif";
        else if (finalScore >= 60) category = "Produktif";
        else if (finalScore >= 40) category = "Cukup Produktif";

        // Save to Firebase
        const weekId = `${userId}_${weekStart.toISOString().split("T")[0]}_${weekEnd.toISOString().split("T")[0]}`;
        const productivityRef = doc(db, "productivity", weekId);

        const productivityData = {
            user_id: userId,
            week_start: weekStart.toISOString(),
            week_end: weekEnd.toISOString(),
            total_plans: totalPlans,
            completed_plans: completedPlans,
            total_score: Math.round(finalScore),
            category,
            breakdown: result.breakdown,
            updated_at: new Date().toISOString()
        };

        await setDoc(productivityRef, productivityData, { merge: true });
        console.log("✅ Weekly productivity successfully saved:", productivityData);

        // Update daily chart
        renderWeeklyChart(dailyScores.map(d => d.score));
        

        // Update UI scoreText
        currentProductivity = { id: weekId, ...productivityData };
        displayProductivityScore({
            total_score: finalScore,
            breakdown: result.breakdown,
            category
        });

        return currentProductivity;
    } catch (error) {
        console.error("❌ Error saving weekly productivity:", error);
        throw error;
    }
};

// 🔹 Calculate daily scores with weighted formula
function calculateDailyScoresWeighted(plans, weekStart, weekEnd) {
    const days = [];
    const totalDays = 7;
    let current = new Date(weekStart);
    
    while (current <= new Date(weekEnd)) {
        const dayStr = formatDateToYMD(current);
        
        // Filter planners for today
        const dayPlans = plans.filter(p => {
           const planDate = typeof p.date === "string" ? p.date : formatDateToYMD(p.date);
            return planDate === dayStr;
        });
        
        const totalPlans = dayPlans.length;
        const completedPlans = dayPlans.filter(p => p.completed === true).length;

        // Completion score (40%)
        const completionRate = totalPlans > 0 ? (completedPlans / totalPlans) * 100 : 0;

        // Speed score (20%)
        let completedEarly = 0;
        if (completedPlans > 0) {
            completedEarly = dayPlans.filter(p => {
                if (!p.completed || !p.completed_at || !p.deadline) return false;
                
                const completedDate = p.completed_at.toDate ? 
                    p.completed_at.toDate() : new Date(p.completed_at);
                const deadlineDate = p.deadline.toDate ? 
                    p.deadline.toDate() : new Date(p.deadline);
                
                return completedDate <= deadlineDate;
            }).length;
        }
        const speed = completedPlans > 0 ? (completedEarly / completedPlans) * 100 : 0;

        // Volume (10%) — cap maximum 20 tasks per day
        const volume = Math.min((totalPlans / 20) * 100, 100);

        // Daily consistency (30%) = 100 if there are planners today, 0 if empty
        const consistency = totalPlans > 0 ? 100 : 0;

        // Final weighted daily score
        const finalScore = (completionRate * 0.4) + (consistency * 0.3) + (speed * 0.2) + (volume * 0.1);

        days.push({
            date: dayStr,
            score: Math.round(finalScore),
            breakdown: {
                completionRate,
                consistency,
                speed,
                volume
            }
        });
        
        current.setDate(current.getDate() + 1);
    }
    
    return days;
}

// DISPLAY PRODUCTIVITY SCORE TO UI
function displayProductivityScore(productivityData) {
    if (!productivityData) return;
  
    const scoreText = document.getElementById("scoreText");
    const progressCircle = document.getElementById("progressCircle");
  
    const score = productivityData.score || productivityData.total_score || 0;
    const category = productivityData.category || "Kurang Produktif"; // 🔹 tambahin
  
    if (scoreText) animateCounter(scoreText, score);
  
    if (progressCircle) {
      const percentage = score;
      const circumference = 2 * Math.PI * 45;
      const offset = circumference - (percentage / 100) * circumference;
      progressCircle.style.strokeDasharray = circumference;
      progressCircle.style.strokeDashoffset = offset;
    }
  
    updateScoreColor(score, category); // 🔹 fix
  }
  

function updateScoreColor(score, category) {
    const scoreText = document.getElementById("scoreText");
    const progressCircle = document.getElementById("progressCircle");
    
    let color;
    switch(category) {
        case 'Produktif':
            color = "#10B981"; // Green
            break;
        case 'Cukup Produktif':
            color = "#F59E0B"; // Orange
            break;
        case 'Kurang Produktif':
            color = "#EF4444"; // Red
            break;
        default:
            color = "#6B7280"; // Gray
    }
    
    if (scoreText) scoreText.style.color = color;
    if (progressCircle) progressCircle.style.stroke = color;
}

// UPDATE STATISTICS
function updateStatistics() {
    const completedPlans = currentPlanners.filter(p => p.completed === true).length;
    const totalPlans = currentPlanners.length;
    const completionRate = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

    const statsElements = {
        'completed-plans': completedPlans,
        'total-plans': totalPlans,
        'completion-rate': completionRate + '%'
    };

    Object.keys(statsElements).forEach(key => {
        const element = document.querySelector(`[data-stat="${key}"]`);
        if (element) element.textContent = statsElements[key];
    });
}


// ANIMATE COUNTER
function animateCounter(element, target) {
    if (!element) return;
    
    const current = parseInt(element.textContent) || 0;
    const increment = target > current ? 1 : -1;
    const steps = Math.abs(target - current);
    const duration = Math.min(steps * 50, 1000); // Max 1 second
    
    if (steps === 0) return;
    
    let val = current;
    const stepTime = duration / steps;
    
    const interval = setInterval(() => {
        val += increment;
        element.textContent = val;
        
        if ((increment > 0 && val >= target) || (increment < 0 && val <= target)) {
            element.textContent = target;
            clearInterval(interval);
        }
    }, Math.max(stepTime, 20));
}

// FORMAT DATE HELPER
function formatDate(dateString) {
    if (!dateString || dateString === 'No date' || dateString === 'No deadline') {
        return dateString;
    }
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch (error) {
        console.error('Date formatting error:', error);
        return dateString;
    }
}

// ESCAPE HTML HELPER
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
// SHOW NOTIFICATION FUNCTION
function showNotification(message, type = 'info') {
    // Cek apakah ada sistem notifikasi yang sudah ada
    if (typeof window.showNotification === 'function') {
        window.showNotification(message, type);
        return;
    }
    
    // Fallback: buat notifikasi sederhana
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#3B82F6'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 10000;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Di akhir productivity.js
async function forceUpdateProductivity(userId = null) {
    const targetUserId = userId || (auth.currentUser ? auth.currentUser.uid : null);
    
    if (!targetUserId) {
        console.error('No user ID available');
        return;
    }

    try {
        await updateProductivityData(targetUserId);
        console.log('Force update completed successfully');
    } catch (error) {
        console.error('Force update failed:', error);
    }
}

export async function markPlanCompleted(planId, userId, Completed) {
    try {
        const planRef = doc(db, "planner", planId);
        await updateDoc(planRef, {
            completed: Completed,
            completed_at: Completed ? serverTimestamp() : null,
        });
        console.log(`✅ Plan ${planId} updated: completed=${Completed}`);
  
        await updateProductivityData(userId);
    } catch (err) {
        console.error("❌ Gagal markPlanCompleted:", err);
    }
}

// RENDER PLANS (MENGGANTIKAN RENDER TASKS DAN EVENTS)
function renderPlans(plans) {
    const list = document.getElementById("plansList");
    if (!list) return;

    list.innerHTML = "";
    
    const displayPlans = plans.slice(0, 15);

    displayPlans.forEach(plan => {
        const el = document.createElement("div");
        el.className = `plan-item ${plan.completed ? 'completed' : ''}`;
        
        const planName = plan.title || 'Unnamed Plan';
        const deadline = plan.deadline || plan.date || 'No deadline';
        const Completed = plan.completed === true;
        const priority = plan.priority || 'normal';
        const category = plan.category || 'general';
        const uid = auth.currentUser?.uid;
        
        el.innerHTML = `
            <div class="plan-header">
                <h4>${escapeHtml(planName)}</h4>
                <div class="plan-badges">
                    <span class="priority-badge ${priority}">${priority}</span>
                    <span class="category-badge">${category}</span>
                    <span class="plan-status ${Completed ? 'completed' : 'pending'}">
                        ${Completed ? 'completed' : 'pending'}
                    </span>
                </div>
            </div>
            <div class="plan-meta">
                <small class="plan-deadline">Due: ${formatDate(deadline)}</small>
                <span class="plan-points">Contributes to productivity score</span>
            </div>
            <div class="plan-actions">
                <button class="plan-btn ${Completed ? 'undo-btn' : 'complete-btn'}">
                    ${Completed ? 'Undo' : 'Complete'}
                </button>
            </div>
        `;

        const button = el.querySelector('button');
        button.addEventListener('click', () => {
            markPlanCompleted(plan.id, uid, !Completed);
        });

        list.appendChild(el);
    });

    if (displayPlans.length === 0) {
        list.innerHTML = '<div class="no-plans">No plans available. Create your first plan to start tracking productivity!</div>';
    }
}

// Expose jQuery dari module ke global (jika diperlukan)
if (typeof $ !== 'undefined') {
    window.$ = $;
    window.jQuery = $;
}

// ERROR HANDLING
window.addEventListener('error', (event) => {
    console.error('Productivity.js Error:', event.error);
});

window.markPlanCompleted = markPlanCompleted;
window.updateProductivityData = updateProductivityData;
window.forceUpdateProductivity = forceUpdateProductivity;

window.db = db;
window.auth = auth;
