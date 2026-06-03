// --- Initialization ---
const tg = window.Telegram.WebApp;
const state = {
    user: {
        id: 0,
        first_name: 'Stark',
        username: 'stark_dev',
        photo_url: '',
        wins: 0,
        losses: 0,
        rank: 'Rookie',
        level: 1
    },
    inventory: [],
    activeTab: 'home'
};

// Expand Telegram WebApp to full height
tg.expand();
tg.ready();

// Set UI colors based on Telegram theme
document.documentElement.style.setProperty('--tg-theme-bg-color', tg.backgroundColor || '#0f172a');
document.documentElement.style.setProperty('--tg-theme-text-color', tg.textColor || '#f8fafc');

// --- Core Functions ---

function initApp() {
    // 1. Get User Data from Telegram
    if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
        const u = tg.initDataUnsafe.user;
        state.user.id = u.id;
        state.user.first_name = u.first_name;
        state.user.username = u.username || 'unknown';
        state.user.photo_url = u.photo_url || '';
        
        document.getElementById('user-name').innerText = u.first_name;
        if (u.photo_url) {
            const img = document.getElementById('user-photo');
            img.src = u.photo_url;
            img.style.display = 'block';
        }
    }

    // 2. Load Local Data
    loadData();
    
    // 3. Initial Render
    renderInventory();
    updateHeaderStats();
    
    document.body.classList.remove('loading');
}

function loadData() {
    const saved = localStorage.getItem(`finnd_data_${state.user.id}`);
    if (saved) {
        const data = JSON.parse(saved);
        state.inventory = data.inventory || [];
        state.user.wins = data.wins || 0;
        state.user.losses = data.losses || 0;
        state.user.level = data.level || 1;
    }
}

function saveData() {
    const data = {
        inventory: state.inventory,
        wins: state.user.wins,
        losses: state.user.losses,
        level: state.user.level
    };
    localStorage.setItem(`finnd_data_${state.user.id}`, JSON.stringify(data));
}

// --- Navigation ---

window.switchTab = function(tabId) {
    if (tabId === 'settings') {
        tg.showAlert("Stats & Settings coming soon!");
        return;
    }

    // Update UI
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    document.getElementById(`${tabId}-tab`).classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const navItems = document.querySelectorAll('.nav-item');
    // Simple matching logic for nav highlight
    if (tabId === 'home') navItems[0].classList.add('active');
    if (tabId === 'inventory') navItems[1].classList.add('active');
    if (tabId === 'forge') navItems[2].classList.add('active');
    if (tabId === 'arena') navItems[3].classList.add('active');

    state.activeTab = tabId;
    
    // Haptic feedback from Telegram
    tg.HapticFeedback.impactOccurred('light');
};

// --- The Forge (AI Card Creation) ---

document.getElementById('forge-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('card-name').value;
    const desc = document.getElementById('card-desc').value;
    const imgUrl = document.getElementById('card-image').value;

    // Show Loading in Main Button
    const btn = e.target.querySelector('button');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';

    // Simulated AI Processing (1.5 seconds)
    setTimeout(() => {
        const newCard = generateCardStats(name, desc, imgUrl);
        state.inventory.unshift(newCard);
        saveData();
        
        renderInventory();
        showPreview(newCard);
        
        // Reset form
        btn.disabled = false;
        btn.innerHTML = originalText;
        e.target.reset();
        
        tg.HapticFeedback.notificationOccurred('success');
    }, 1500);
});

function generateCardStats(name, desc, imgUrl) {
    // Mock AI Logic: Stats based on description length and keywords
    const seed = desc.length + name.length;
    
    // Simple pseudo-random logic for MVP
    let pwr = 10 + (seed % 80);
    let def = 10 + ((seed * 2) % 80);
    let spd = 10 + ((seed * 3) % 80);

    // Boost based on keywords
    const d = desc.toLowerCase();
    if (d.includes('fast') || d.includes('quick')) spd += 15;
    if (d.includes('heavy') || d.includes('shield')) def += 15;
    if (d.includes('fire') || d.includes('killer')) pwr += 15;

    // Cap at 100
    pwr = Math.min(100, pwr);
    def = Math.min(100, def);
    spd = Math.min(100, spd);

    const perk = generatePerk(d);

    return {
        id: Date.now(),
        name: name,
        desc: desc,
        image: imgUrl || 'https://via.placeholder.com/300/1e293b/00f2ff?text=Object',
        stats: { pwr, def, spd },
        perk: perk,
        level: 1,
        xp: 0
    };
}

function generatePerk(desc) {
    const perks = [
        { name: "Double Strike", effect: "Attacks twice in the first round.", keyword: "fast" },
        { name: "Steel Wall", effect: "+20 Defense when HP is low.", keyword: "shield" },
        { name: "Berserk", effect: "Sacrifice 10 SPD for 20 ATK.", keyword: "angry" },
        { name: "Vampirism", effect: "Heals 10% of damage dealt.", keyword: "blood" },
        { name: "Invisibility", effect: "30% chance to dodge any attack.", keyword: "shadow" },
        { name: "Overcharge", effect: "Deals massive damage but breaks after use.", keyword: "electro" }
    ];

    // Find perk by keyword or return random
    const found = perks.find(p => desc.includes(p.keyword));
    return found || perks[Math.floor(Math.random() * perks.length)];
}

// --- Rendering ---

function renderInventory() {
    const grid = document.getElementById('card-grid');
    const hint = document.getElementById('empty-inventory-hint');
    const countEl = document.getElementById('inventory-count');
    
    grid.innerHTML = '';
    countEl.innerText = state.inventory.length;

    if (state.inventory.length === 0) {
        hint.style.display = 'block';
    } else {
        hint.style.display = 'none';
        state.inventory.forEach(card => {
            const el = document.createElement('div');
            el.className = 'game-card';
            el.innerHTML = `
                <img src="${card.image}" class="card-img" alt="${card.name}">
                <div class="card-info">
                    <h4>${card.name}</h4>
                    <div class="perk-badge">
                        <i class="fa-solid fa-bolt"></i> ${card.perk.name}
                    </div>
                    <div class="card-stats">
                        <span class="stat-pwr">P: ${card.stats.pwr}</span>
                        <span class="stat-def">D: ${card.stats.def}</span>
                        <span class="stat-spd">S: ${card.stats.spd}</span>
                    </div>
                </div>
            `;
            grid.appendChild(el);
        });
    }
}

function updateHeaderStats() {
    document.getElementById('stat-wins').innerText = state.user.wins;
    document.getElementById('stat-losses').innerText = state.user.losses;
    document.getElementById('user-rank').innerText = `Rank: ${state.user.rank} (Lv. ${state.user.level})`;
}

// --- UI Helpers ---

function showPreview(card) {
    const overlay = document.getElementById('creation-overlay');
    const preview = document.getElementById('new-card-preview');
    
    preview.innerHTML = `
        <div class="game-card" style="width: 200px; margin: 0 auto; transform: scale(1.2);">
            <img src="${card.image}" class="card-img" alt="${card.name}">
            <div class="card-info">
                <h4>${card.name}</h4>
                <div class="perk-detail">
                    <strong>${card.perk.name}</strong>
                    <p>${card.perk.effect}</p>
                </div>
                <div class="card-stats">
                    <span class="stat-pwr">ATK: ${card.stats.pwr}</span>
                    <span class="stat-def">DEF: ${card.stats.def}</span>
                    <span class="stat-spd">SPD: ${card.stats.spd}</span>
                </div>
            </div>
        </div>
    `;
    
    overlay.classList.add('open');
}

// --- Battle Engine ---

window.startQuickBattle = function() {
    if (state.inventory.length === 0) {
        tg.showAlert("You need at least one card to enter the Arena!");
        switchTab('forge');
        return;
    }

    // Select first card or random for MVP
    const userCard = state.inventory[0];
    
    // Generate Random Enemy
    const enemyNames = ["Void Walker", "Glitch Knight", "Cyber Dragon", "Neon Shadow"];
    const enemyName = enemyNames[Math.floor(Math.random() * enemyNames.length)];
    const enemyCard = generateCardStats(enemyName, "A dangerous foe from the digital waste.", "");
    
    // Battle Logic
    const userScore = (userCard.stats.pwr * 1.2) + (userCard.stats.def * 0.8) + (userCard.stats.spd * 0.5) + (Math.random() * 50);
    const enemyScore = (enemyCard.stats.pwr * 1.2) + (enemyCard.stats.def * 0.8) + (enemyCard.stats.spd * 0.5) + (Math.random() * 50);

    const win = userScore > enemyScore;
    
    if (win) {
        state.user.wins++;
        state.user.level += 0.2; // Gain some level progress
        tg.showConfirm(`VICTORY! You defeated ${enemyName}. Your ${userCard.name} grows stronger.`, (ok) => {
            saveData();
            updateHeaderStats();
        });
        tg.HapticFeedback.notificationOccurred('success');
    } else {
        state.user.losses++;
        // HIGH STAKES: Remove the card!
        state.inventory = state.inventory.filter(c => c.id !== userCard.id);
        
        tg.showAlert(`DEFEAT! Your ${userCard.name} was destroyed by ${enemyName}. You lost the card forever!`);
        saveData();
        updateHeaderStats();
        renderInventory();
        switchTab('inventory');
        tg.HapticFeedback.notificationOccurred('error');
    }
};
