// STATE MANAGEMENT
let currentUser = null;
let entries = [];
let bmiChart = null;
let currentFilter = 'all';

// UTILITY FUNCTIONS
function calculateBMI(weight, height) {
    const heightInMeters = height / 100;
    return Math.round((weight / (heightInMeters * heightInMeters)) * 10) / 10;
}

function getBMICategory(bmi) {
    if (bmi < 18.5) return { text: 'Underweight', class: 'stat-badge-info' };
    if (bmi < 25) return { text: 'Normal', class: 'stat-badge-success' };
    if (bmi < 30) return { text: 'Overweight', class: 'stat-badge-warning' };
    return { text: 'Obese', class: 'stat-badge-danger' };
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return {
        day: date.getDate(),
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        year: date.getFullYear(),
        full: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
}

function getDaysActive() {
    if (entries.length === 0) return 0;
    const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
    return Math.ceil(Math.abs(new Date() - new Date(sorted[0].date)) / (1000 * 60 * 60 * 24));
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
}

// LOCAL STORAGE
function saveToLocalStorage() {
    localStorage.setItem('fitTrackUser', JSON.stringify(currentUser));
    localStorage.setItem('fitTrackEntries', JSON.stringify(entries));
}

function loadFromLocalStorage() {
    const savedUser = localStorage.getItem('fitTrackUser');
    const savedEntries = localStorage.getItem('fitTrackEntries');
    if (savedUser) { currentUser = JSON.parse(savedUser); showMainScreen(); }
    if (savedEntries) { entries = JSON.parse(savedEntries); updateDashboard(); }
}

// UI UPDATES
function showMainScreen() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('mainScreen').style.display = 'block';
    document.getElementById('userInfo').style.display = 'flex';
    document.getElementById('userAvatar').textContent = getInitials(currentUser.name);
    document.getElementById('userName').textContent = currentUser.name;
    updateDashboard();
}

function showAuthScreen() {
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('mainScreen').style.display = 'none';
    document.getElementById('userInfo').style.display = 'none';
}

function updateDashboard() { updateStats(); updateChart(); renderEntries(); }

function updateStats() {
    const currentBMIEl = document.getElementById('currentBMI');
    const bmiCategoryEl = document.getElementById('bmiCategory');
    if (entries.length > 0) {
        const latest = [...entries].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        const cat = getBMICategory(latest.bmi);
        currentBMIEl.textContent = latest.bmi;
        bmiCategoryEl.textContent = cat.text;
        bmiCategoryEl.className = `stat-badge ${cat.class}`;
    } else {
        currentBMIEl.textContent = '--';
        bmiCategoryEl.textContent = 'Not Recorded';
        bmiCategoryEl.className = 'stat-badge';
    }
    document.getElementById('totalEntries').textContent = entries.length;
    const bmiChangeEl = document.getElementById('bmiChange');
    const changeIndicatorEl = document.getElementById('changeIndicator');
    if (entries.length >= 2) {
        const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
        const change = sorted[sorted.length - 1].bmi - sorted[0].bmi;
        bmiChangeEl.textContent = change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1);
        if (change > 0) { changeIndicatorEl.textContent = 'Increased'; changeIndicatorEl.className = 'stat-badge stat-badge-warning'; }
        else if (change < 0) { changeIndicatorEl.textContent = 'Decreased'; changeIndicatorEl.className = 'stat-badge stat-badge-success'; }
        else { changeIndicatorEl.textContent = 'Stable'; changeIndicatorEl.className = 'stat-badge stat-badge-info'; }
    } else {
        bmiChangeEl.textContent = '--';
        changeIndicatorEl.textContent = '--';
        changeIndicatorEl.className = 'stat-badge';
    }
    document.getElementById('daysActive').textContent = getDaysActive();
}

function updateChart() {
    const ctx = document.getElementById('bmiChart').getContext('2d');
    if (bmiChart) bmiChart.destroy();
    const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
    bmiChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sorted.map(e => formatDate(e.date).full),
            datasets: [{
                label: 'BMI', data: sorted.map(e => e.bmi),
                borderColor: '#667eea', backgroundColor: 'rgba(102,126,234,0.1)',
                borderWidth: 3, fill: true, tension: 0.4,
                pointRadius: 6, pointHoverRadius: 8,
                pointBackgroundColor: '#667eea', pointBorderColor: '#fff', pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: 'rgba(20,25,45,0.95)', titleColor: '#fff', bodyColor: '#a0aec0', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 12 }
            },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' }, beginAtZero: false }
            }
        }
    });
}

function renderEntries() {
    const list = document.getElementById('entriesList');
    let filtered = [...entries];
    const now = new Date();
    if (currentFilter === 'week') filtered = filtered.filter(e => new Date(e.date) >= new Date(now - 7 * 24 * 60 * 60 * 1000));
    else if (currentFilter === 'month') filtered = filtered.filter(e => new Date(e.date) >= new Date(now - 30 * 24 * 60 * 60 * 1000));
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (filtered.length === 0) {
        list.innerHTML = `<div class="empty-state"><svg width="80" height="80" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M40 10v60M10 40h60"/></svg><h3>No entries found</h3><p>Start tracking your transformation by adding your first measurement</p></div>`;
        return;
    }
    list.innerHTML = filtered.map((entry, i) => {
        const date = formatDate(entry.date);
        const cat = getBMICategory(entry.bmi);
        return `<div class="entry-item" style="animation-delay:${i * 0.05}s">
            <div class="entry-date"><div class="day">${date.day}</div><div class="month">${date.month}</div></div>
            <div class="entry-details">
                <div class="entry-bmi">BMI: ${entry.bmi} <span class="stat-badge ${cat.class}" style="font-size:0.7rem;margin-left:0.5rem;">${cat.text}</span></div>
                <div class="entry-metrics">Weight: ${entry.weight} kg • Height: ${entry.height} cm</div>
                ${entry.notes ? `<div class="entry-notes">${entry.notes}</div>` : ''}
            </div>
            <div class="entry-actions">
                <button class="btn-icon" onclick="deleteEntry(${i})" title="Delete">
                    <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/></svg>
                </button>
            </div>
        </div>`;
    }).join('');
}

// EVENT HANDLERS
document.getElementById('authForm').addEventListener('submit', (e) => {
    e.preventDefault();
    currentUser = {
        name: document.getElementById('authName').value.trim(),
        email: document.getElementById('authEmail').value.trim(),
        age: document.getElementById('authAge').value || null,
        gender: document.getElementById('authGender').value,
        createdAt: new Date().toISOString()
    };
    saveToLocalStorage();
    showMainScreen();
});

let isSignUp = false;
document.getElementById('toggleAuthBtn').addEventListener('click', () => {
    isSignUp = !isSignUp;
    const fields = document.getElementById('signupFields');
    if (isSignUp) {
        document.getElementById('authTitle').textContent = 'Create Account';
        document.getElementById('toggleText').textContent = 'Already have an account?';
        document.getElementById('toggleAuthBtn').textContent = 'Sign In';
        document.getElementById('authSubmitBtn').textContent = 'Sign Up';
        fields.style.display = 'block';
        document.getElementById('authAge').required = true;
    } else {
        document.getElementById('authTitle').textContent = 'Welcome Back';
        document.getElementById('toggleText').textContent = "Don't have an account?";
        document.getElementById('toggleAuthBtn').textContent = 'Sign Up';
        document.getElementById('authSubmitBtn').textContent = 'Sign In';
        fields.style.display = 'none';
        document.getElementById('authAge').required = false;
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null; entries = [];
        localStorage.clear();
        showAuthScreen();
    }
});

document.getElementById('toggleFormBtn').addEventListener('click', () => {
    const form = document.getElementById('entryForm');
    const show = form.style.display !== 'block';
    form.style.display = show ? 'block' : 'none';
    if (show) document.getElementById('entryDate').value = new Date().toISOString().split('T')[0];
});

document.getElementById('cancelFormBtn').addEventListener('click', () => {
    document.getElementById('entryForm').style.display = 'none';
    document.getElementById('entryForm').reset();
});

document.getElementById('entryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const entry = {
        id: Date.now(),
        date: document.getElementById('entryDate').value,
        weight: parseFloat(document.getElementById('entryWeight').value),
        height: parseFloat(document.getElementById('entryHeight').value),
        notes: document.getElementById('entryNotes').value.trim(),
        createdAt: new Date().toISOString()
    };
    entry.bmi = calculateBMI(entry.weight, entry.height);
    entries.push(entry);
    saveToLocalStorage();
    updateDashboard();
    document.getElementById('entryForm').style.display = 'none';
    document.getElementById('entryForm').reset();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderEntries();
    });
});

function deleteEntry(index) {
    if (confirm('Delete this entry?')) {
        const filtered = [...entries].sort((a, b) => new Date(b.date) - new Date(a.date));
        entries = entries.filter(e => e.id !== filtered[index].id);
        saveToLocalStorage();
        updateDashboard();
    }
}

document.addEventListener('DOMContentLoaded', loadFromLocalStorage);
