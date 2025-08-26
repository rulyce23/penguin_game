// UI Elements
const mainMenu = document.getElementById('main-menu');
const playBtn = document.getElementById('play-btn');
const instructionsBtn = document.getElementById('instructions-btn');
const highscoreBtn = document.getElementById('highscore-btn');
const loadingScreen = document.getElementById('loading-screen');
const gameContainer = document.getElementById('game-container');
const instructionsModal = document.getElementById('instructions-modal');
const closeInstructions = document.getElementById('close-instructions');
const highscoreModal = document.getElementById('highscore-modal');
const closeHighscore = document.getElementById('close-highscore');
const highscoreList = document.getElementById('highscore-list');
const gameoverModal = document.getElementById('gameover-modal');
const finalScore = document.getElementById('final-score');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const resetHighscoresBtn = document.getElementById('reset-highscores-btn');
const downloadCsvLink = document.getElementById('download-csv-link');

// Show/hide helpers
function show(element) { element.classList.remove('hidden'); }
function hide(element) { element.classList.add('hidden'); }

// Main menu buttons
playBtn.onclick = () => {
    hide(mainMenu);
    show(loadingScreen);
    setTimeout(() => {
        hide(loadingScreen);
        show(gameContainer);
        startGame();
    }, 1200); // Simulate loading
};

instructionsBtn.onclick = () => {
    show(instructionsModal);
};
closeInstructions.onclick = () => {
    hide(instructionsModal);
};
highscoreBtn.onclick = () => {
    updateHighScores();
    show(highscoreModal);
};
closeHighscore.onclick = () => {
    hide(highscoreModal);
};

// Game over modal
saveScoreBtn.onclick = () => {
    const name = playerNameInput.value.trim() || 'Anonymous';
    const score = parseInt(finalScore.textContent, 10) || 0;
    saveHighScore(name, score);
    hide(gameoverModal);
    show(mainMenu);
};

// High score logic
function saveHighScore(name, score) {
    let scores = JSON.parse(localStorage.getItem('penguin_highscores') || '[]');
    scores.push({ name, score });
    scores = scores.sort((a, b) => b.score - a.score).slice(0, 10);
    localStorage.setItem('penguin_highscores', JSON.stringify(scores));
}
function updateHighScores() {
    let scores = JSON.parse(localStorage.getItem('penguin_highscores') || '[]');
    highscoreList.innerHTML = '';
    if (scores.length === 0) {
        highscoreList.innerHTML = '<li>No high scores yet.</li>';
    } else {
        scores.forEach(s => {
            const li = document.createElement('li');
            li.textContent = `${s.name}: ${s.score}`;
            highscoreList.appendChild(li);
        });
    }
    // Show reset button if 10 records
    if (scores.length === 10) {
        resetHighscoresBtn.style.display = '';
    } else {
        resetHighscoresBtn.style.display = 'none';
    }
}

resetHighscoresBtn.onclick = function() {
    let scores = JSON.parse(localStorage.getItem('penguin_highscores') || '[]');
    if (scores.length === 10) {
        // Prepare CSV
        let csv = 'Penguin Adventure Game High Scores\n';
        csv += 'Name,Score\n';
        scores.forEach(s => {
            csv += `"${s.name}",${s.score}\n`;
        });
        // Create blob and download
        let blob = new Blob([csv], { type: 'text/csv' });
        let url = URL.createObjectURL(blob);
        downloadCsvLink.href = url;
        downloadCsvLink.download = 'penguin_adventure_highscores.csv';
        downloadCsvLink.style.display = 'none';
        downloadCsvLink.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        // Clear high scores
        localStorage.removeItem('penguin_highscores');
        updateHighScores();
    }
};

// Placeholder for game start
function startGame() {
    // This will be implemented in game.js
    if (window.startPenguinGame) {
        window.startPenguinGame({
            onGameOver: (score) => {
                hide(gameContainer);
                finalScore.textContent = score;
                playerNameInput.value = '';
                show(gameoverModal);
            }
        });
    }
}

// On load, show main menu
hide(loadingScreen);
hide(gameContainer);
hide(instructionsModal);
hide(highscoreModal);
hide(gameoverModal);
show(mainMenu); 