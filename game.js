// Penguin Platformer Game with Mario-like Features and Bosses
(function() {
    const WIDTH = 800;
    const HEIGHT = 480;
    const TILE_SIZE = 40;
    const PLAYER_SIZE = 36;
    const ENEMY_SIZE = 36;
    const BOSS_SIZE = 48;
    const GRAVITY = 1.2;
    const JUMP_VELOCITY = -18;
    const MOVE_SPEED = 7;
    const LEVELS = 50;
    const INITIAL_LIVES = 5;
    const LEVEL_WIDTH = 20;
    const LEVEL_HEIGHT = 12;

    // Tile types
    const TILE = {
        EMPTY: 0,
        GROUND: 1,
        BLOCK: 2,
        PIPE: 3,
        FLAG: 4,
        HIDDEN: 5
    };

    let ctx, canvas, gameOptions;
    let player, enemies, boss, level, lives, score, isGameOver, keys, levelMap, powerUps, flagY, inPipe, inHidden, heartPowerUp, bossDefeated;
    let penguinAnim = 0, penguinAnimDir = 1;
    let lostLifeThisLevel = false;
    let superPowerTimer = 0;
    let lastSuperPowerTime = 0;

    function startPenguinGame(options) {
        gameOptions = options;
        setupCanvas();
        resetGame();
        superPowerTimer = 0;
        lastSuperPowerTime = Date.now();
        window.requestAnimationFrame(gameLoop);
    }

    function setupCanvas() {
        let container = document.getElementById('game-container');
        container.innerHTML = '';
        canvas = document.createElement('canvas');
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        canvas.style.display = 'block';
        ctx = canvas.getContext('2d');
        container.appendChild(canvas);
    }

    function resetGame() {
        level = 1;
        lives = INITIAL_LIVES;
        score = 0;
        isGameOver = false;
        keys = { left: false, right: false, up: false, down: false };
        inPipe = false;
        inHidden = false;
        lostLifeThisLevel = false;
        loadLevel();
        setupControls();
    }

    function loadLevel() {
        // Generate a unique level based on the level number
        levelMap = [];
        for (let y = 0; y < LEVEL_HEIGHT; y++) {
            let row = [];
            for (let x = 0; x < LEVEL_WIDTH; x++) {
                if (y === LEVEL_HEIGHT - 2) row.push(TILE.GROUND);
                else row.push(TILE.EMPTY);
            }
            levelMap.push(row);
        }
        // Place blocks, pipes, and obstacles based on level
        let blockCount = 2 + Math.floor(level / 5);
        let pipeCount = 1 + Math.floor(level / 10);
        let placed = 0;
        // Place blocks
        while (placed < blockCount) {
            let bx = 3 + (placed * 3 + level) % (LEVEL_WIDTH - 6);
            let by = LEVEL_HEIGHT - 3 - ((placed + level) % 3);
            if (levelMap[by][bx] === TILE.EMPTY) {
                levelMap[by][bx] = TILE.BLOCK;
                placed++;
            }
        }
        // Place pipes
        placed = 0;
        while (placed < pipeCount) {
            let px = 5 + (placed * 7 + level * 2) % (LEVEL_WIDTH - 8);
            let py = LEVEL_HEIGHT - 3;
            if (levelMap[py][px] === TILE.EMPTY) {
                levelMap[py][px] = TILE.PIPE;
                placed++;
            }
        }
        // Place flag
        levelMap[LEVEL_HEIGHT - 3][LEVEL_WIDTH - 2] = TILE.FLAG;
        // Place hidden ground area
        for (let y = 0; y < 3; y++) {
            for (let x = 2; x < 6; x++) {
                if (y === 2) levelMap[y][x] = TILE.HIDDEN;
            }
        }
        // Place player
        let hadSuperPower = player && player.superPower;
        player = {
            x: TILE_SIZE * 2,
            y: TILE_SIZE * (LEVEL_HEIGHT - 4),
            vx: 0,
            vy: 0,
            onGround: false,
            power: null,
            anim: 0,
            facing: 1,
            superPower: hadSuperPower || false
        };
        // Place random ghosts (enemies)
        enemies = [];
        let enemyCount = 1 + Math.floor(level / 7) + Math.floor(Math.random() * 2);
        for (let i = 0; i < enemyCount; i++) {
            let ex = TILE_SIZE * (6 + (i * 4 + level * 2 + Math.floor(Math.random()*5)) % (LEVEL_WIDTH - 8));
            let ey = TILE_SIZE * (LEVEL_HEIGHT - 4 - ((i + level + Math.floor(Math.random()*2)) % 2));
            let evx = 1.5 + (level * 0.2) + (i * 0.5) + Math.random();
            if (level % 2 === 0 && i % 2 === 1) evx *= -1;
            enemies.push({
                x: ex,
                y: ey,
                vx: evx,
                vy: 0,
                dir: evx > 0 ? 1 : -1
            });
        }
        // Place boss
        bossDefeated = false;
        let bossHealth = 3 + Math.floor(level / 3) + Math.floor(Math.random()*3);
        boss = {
            x: TILE_SIZE * (LEVEL_WIDTH - 6),
            y: TILE_SIZE * (LEVEL_HEIGHT - 4 - (level % 2)),
            vx: (level % 2 === 0 ? 2 : -2) * (1 + level * 0.05),
            vy: 0,
            dir: (level % 2 === 0 ? 1 : -1),
            health: bossHealth,
            maxHealth: bossHealth,
            color: `hsl(${(level*37)%360},80%,60%)`,
            active: true
        };
        // Place power-ups
        powerUps = [];
        if (level % 3 === 0 || level === 1) {
            powerUps.push({
                x: TILE_SIZE * (4 + (level * 2) % (LEVEL_WIDTH - 8)),
                y: TILE_SIZE * (LEVEL_HEIGHT - 4 - (level % 2)),
                type: 'fish',
                active: true
            });
        }
        // Place super power-up (star)
        if (level % 2 === 1 || Math.random() > 0.7) {
            powerUps.push({
                x: TILE_SIZE * (8 + (level * 3) % (LEVEL_WIDTH - 8)),
                y: TILE_SIZE * (LEVEL_HEIGHT - 5 - (level % 3)),
                type: 'star',
                active: true
            });
        }
        // No heart at start
        heartPowerUp = null;
        flagY = TILE_SIZE * (LEVEL_HEIGHT - 4);
    }

    function setupControls() {
        window.onkeydown = (e) => {
            if (e.code === 'ArrowLeft') keys.left = true;
            if (e.code === 'ArrowRight') keys.right = true;
            if (e.code === 'ArrowUp') keys.up = true;
            if (e.code === 'ArrowDown') keys.down = true;
        };
        window.onkeyup = (e) => {
            if (e.code === 'ArrowLeft') keys.left = false;
            if (e.code === 'ArrowRight') keys.right = false;
            if (e.code === 'ArrowUp') keys.up = false;
            if (e.code === 'ArrowDown') keys.down = false;
        };
    }

    function gameLoop() {
        if (isGameOver) return;
        update();
        render();
        window.requestAnimationFrame(gameLoop);
    }

    function update() {
        // Animation
        penguinAnim += penguinAnimDir * 0.2;
        if (penguinAnim > 2 || penguinAnim < 0) penguinAnimDir *= -1;

        // Player movement
        if (keys.left) { player.vx = -MOVE_SPEED; player.facing = -1; }
        else if (keys.right) { player.vx = MOVE_SPEED; player.facing = 1; }
        else player.vx = 0;

        if (keys.up && player.onGround) {
            player.vy = JUMP_VELOCITY;
            player.onGround = false;
        }

        // Pipe entry
        if (keys.down && onPipe(player.x, player.y)) {
            inPipe = true;
            setTimeout(() => {
                inHidden = !inHidden;
                player.x = TILE_SIZE * 3;
                player.y = TILE_SIZE * (inHidden ? 1 : LEVEL_HEIGHT - 4);
                inPipe = false;
            }, 400);
        }

        // Apply velocity
        player.x += player.vx;
        player.y += player.vy;
        player.vy += GRAVITY;

        // Collision with ground/blocks/hidden
        let tileBelow = getTile(player.x + PLAYER_SIZE/2, player.y + PLAYER_SIZE + 2);
        if (tileBelow === TILE.GROUND || tileBelow === TILE.BLOCK || tileBelow === TILE.HIDDEN) {
            player.y = Math.floor((player.y + PLAYER_SIZE) / TILE_SIZE) * TILE_SIZE - PLAYER_SIZE;
            player.vy = 0;
            player.onGround = true;
        } else {
            player.onGround = false;
        }

        // Wall collision
        if (player.x < 0) player.x = 0;
        if (player.x + PLAYER_SIZE > WIDTH) player.x = WIDTH - PLAYER_SIZE;

        // Power-up collision
        for (let p of powerUps) {
            if (p.active && Math.abs(player.x - p.x) < 30 && Math.abs(player.y - p.y) < 30) {
                p.active = false;
                if (p.type === 'fish') {
                    player.power = p.type;
                    setTimeout(() => player.power = null, 6000);
                } else if (p.type === 'star') {
                    player.superPower = true;
                    setTimeout(() => player.superPower = false, 5000);
                }
            }
        }
        // Heart power-up collision
        if (heartPowerUp && Math.abs(player.x - heartPowerUp.x) < 30 && Math.abs(player.y - heartPowerUp.y) < 30) {
            lives++;
            heartPowerUp = null;
        }

        // Enemy movement
        for (let enemy of enemies) {
            // Move horizontally
            enemy.x += enemy.vx;
            // Gravity for enemy
            enemy.y += enemy.vy;
            enemy.vy += GRAVITY * 0.5;
            // Check for ground/blocks/hidden below enemy
            let tileBelow = getTile(enemy.x + ENEMY_SIZE/2, enemy.y + ENEMY_SIZE + 2);
            if (tileBelow === TILE.GROUND || tileBelow === TILE.BLOCK || tileBelow === TILE.HIDDEN) {
                enemy.y = Math.floor((enemy.y + ENEMY_SIZE) / TILE_SIZE) * TILE_SIZE - ENEMY_SIZE;
                enemy.vy = 0;
            }
            // Bounce at edges or blocks/pipes
            let tileAhead = getTile(enemy.x + (enemy.vx > 0 ? ENEMY_SIZE + 2 : -2), enemy.y + ENEMY_SIZE/2);
            if (tileAhead === TILE.BLOCK || tileAhead === TILE.PIPE || enemy.x < 0 || enemy.x + ENEMY_SIZE > WIDTH) {
                enemy.vx *= -1;
                enemy.dir *= -1;
            }
        }
        // Boss movement
        if (boss && boss.active && !bossDefeated) {
            boss.x += boss.vx;
            boss.y += boss.vy;
            boss.vy += GRAVITY * 0.5;
            // Bounce at edges or blocks/pipes
            let tileBelow = getTile(boss.x + BOSS_SIZE/2, boss.y + BOSS_SIZE + 2);
            if (tileBelow === TILE.GROUND || tileBelow === TILE.BLOCK || tileBelow === TILE.HIDDEN) {
                boss.y = Math.floor((boss.y + BOSS_SIZE) / TILE_SIZE) * TILE_SIZE - BOSS_SIZE;
                boss.vy = 0;
            }
            let tileAhead = getTile(boss.x + (boss.vx > 0 ? BOSS_SIZE + 2 : -2), boss.y + BOSS_SIZE/2);
            if (tileAhead === TILE.BLOCK || tileAhead === TILE.PIPE || boss.x < 0 || boss.x + BOSS_SIZE > WIDTH) {
                boss.vx *= -1;
                boss.dir *= -1;
            }
        }

        // Collision with enemies
        for (let enemy of enemies) {
            if (rectsCollide(player, enemy, PLAYER_SIZE, ENEMY_SIZE)) {
                if (player.power === 'fish' || player.superPower) {
                    // Defeat enemy
                    enemy.x = -1000;
                } else {
                    loseLife();
                    break;
                }
            }
        }
        // Collision with boss
        if (boss && boss.active && !bossDefeated && rectsCollide(player, boss, PLAYER_SIZE, BOSS_SIZE)) {
            if (player.superPower) {
                boss.health--;
                if (boss.health <= 0) {
                    bossDefeated = true;
                    boss.active = false;
                    score += 500 * level;
                }
            } else {
                loseLife();
            }
        }

        // Flagpole finish (must defeat boss first)
        if (bossDefeated && getTile(player.x + PLAYER_SIZE/2, player.y + PLAYER_SIZE/2) === TILE.FLAG) {
            score += 100 * level;
            level++;
            if (level > LEVELS) {
                winGame();
                return;
            }
            lostLifeThisLevel = false;
            loadLevel();
        }

        // Super power (star) spawn every 10 seconds
        let now = Date.now();
        if (now - lastSuperPowerTime > 10000) {
            let hasStar = powerUps.some(p => p.active && p.type === 'star');
            if (!hasStar) {
                powerUps.push({
                    x: TILE_SIZE * (2 + Math.floor(Math.random() * (LEVEL_WIDTH - 4))),
                    y: TILE_SIZE * (2 + Math.floor(Math.random() * (LEVEL_HEIGHT - 6))),
                    type: 'star',
                    active: true
                });
            }
            lastSuperPowerTime = now;
        }
    }

    function onPipe(x, y) {
        return getTile(x + PLAYER_SIZE/2, y + PLAYER_SIZE) === TILE.PIPE;
    }

    function getTile(px, py) {
        let tx = Math.floor(px / TILE_SIZE);
        let ty = Math.floor(py / TILE_SIZE);
        if (tx < 0 || tx >= LEVEL_WIDTH || ty < 0 || ty >= LEVEL_HEIGHT) return TILE.EMPTY;
        return levelMap[ty][tx];
    }

    function loseLife() {
        lives--;
        lostLifeThisLevel = true;
        if (lives <= 0) {
            endGame();
            return;
        } else {
            // After losing a life, spawn a heart power-up if not already present
            if (!heartPowerUp) {
                heartPowerUp = {
                    x: TILE_SIZE * (2 + Math.floor(Math.random() * (LEVEL_WIDTH - 4))),
                    y: TILE_SIZE * (LEVEL_HEIGHT - 5 - Math.floor(Math.random() * 3)),
                    active: true
                };
            }
        }
        player.x = TILE_SIZE * 2;
        player.y = TILE_SIZE * (LEVEL_HEIGHT - 4);
        player.vx = 0;
        player.vy = 0;
    }

    function endGame() {
        isGameOver = true;
        if (gameOptions && gameOptions.onGameOver) {
            setTimeout(() => gameOptions.onGameOver(score), 500);
        }
    }

    function winGame() {
        isGameOver = true;
        if (gameOptions && gameOptions.onGameOver) {
            setTimeout(() => gameOptions.onGameOver(score + 5000), 500);
        }
    }

    function render() {
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        // Draw tiles
        for (let y = 0; y < LEVEL_HEIGHT; y++) {
            for (let x = 0; x < LEVEL_WIDTH; x++) {
                let t = levelMap[y][x];
                if (t === TILE.GROUND) drawTile(x, y, '#4caf50');
                if (t === TILE.BLOCK) drawBlock(x, y);
                if (t === TILE.PIPE) drawPipe(x, y);
                if (t === TILE.FLAG) drawFlag(x, y);
                if (t === TILE.HIDDEN && inHidden) drawTile(x, y, '#a1887f');
            }
        }
        // Draw power-ups
        for (let p of powerUps) {
            if (p.active) drawPowerUp(p.x, p.y, p.type);
        }
        // Draw heart power-up
        if (heartPowerUp && heartPowerUp.active !== false) drawHeart(heartPowerUp.x, heartPowerUp.y);
        // Draw player (penguin)
        drawPenguin(player.x, player.y, player.facing, player.power, player.superPower);
        // Draw enemies (ghosts)
        for (let enemy of enemies) {
            drawGhost(enemy.x, enemy.y);
        }
        // Draw boss
        if (boss && boss.active && !bossDefeated) drawBoss(boss.x, boss.y, boss.health, boss.maxHealth, boss.color);
        // Draw UI: lives, level, score
        drawLives();
        ctx.fillStyle = '#222';
        ctx.font = '20px Arial';
        ctx.fillText('Level: ' + level, WIDTH - 140, 35);
        ctx.fillText('Score: ' + score, WIDTH - 140, 65);
    }

    function drawTile(x, y, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
    function drawBlock(x, y) {
        ctx.fillStyle = '#ffb300';
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#fffde7';
        ctx.strokeRect(x * TILE_SIZE + 6, y * TILE_SIZE + 6, TILE_SIZE - 12, TILE_SIZE - 12);
    }
    function drawPipe(x, y) {
        ctx.fillStyle = '#388e3c';
        ctx.fillRect(x * TILE_SIZE + 6, y * TILE_SIZE + 10, TILE_SIZE - 12, TILE_SIZE + 20);
        ctx.fillStyle = '#43a047';
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, 16);
    }
    function drawFlag(x, y) {
        ctx.fillStyle = '#757575';
        ctx.fillRect(x * TILE_SIZE + TILE_SIZE/2 - 2, y * TILE_SIZE - 30, 4, TILE_SIZE + 30);
        ctx.fillStyle = '#039be5';
        ctx.beginPath();
        ctx.moveTo(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE - 30);
        ctx.lineTo(x * TILE_SIZE + TILE_SIZE/2 + 24, y * TILE_SIZE - 18);
        ctx.lineTo(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE - 6);
        ctx.closePath();
        ctx.fill();
    }
    function drawPowerUp(x, y, type) {
        if (type === 'fish') {
            ctx.save();
            ctx.translate(x + 18, y + 18);
            ctx.rotate(Math.sin(Date.now()/200) * 0.2);
            ctx.fillStyle = '#039be5';
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(6, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (type === 'star') {
            ctx.save();
            ctx.translate(x + 18, y + 18);
            ctx.rotate(Date.now()/300);
            ctx.fillStyle = '#ffd600';
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                ctx.lineTo(Math.cos((18 + i * 72) * Math.PI / 180) * 12, Math.sin((18 + i * 72) * Math.PI / 180) * 12);
                ctx.lineTo(Math.cos((54 + i * 72) * Math.PI / 180) * 5, Math.sin((54 + i * 72) * Math.PI / 180) * 5);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }
    function drawHeart(x, y) {
        ctx.save();
        ctx.translate(x + 18, y + 18);
        ctx.scale(1.2, 1.2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(0, -8, 12, -8, 12, 0);
        ctx.bezierCurveTo(12, 10, 0, 14, 0, 22);
        ctx.bezierCurveTo(0, 14, -12, 10, -12, 0);
        ctx.bezierCurveTo(-12, -8, 0, -8, 0, 0);
        ctx.closePath();
        ctx.fillStyle = '#e53935';
        ctx.fill();
        ctx.restore();
    }
    function drawPenguin(x, y, facing, power, superPower) {
        ctx.save();
        ctx.translate(x + PLAYER_SIZE/2, y + PLAYER_SIZE/2);
        ctx.scale(facing, 1);
        // Waddle effect
        let waddle = Math.sin(penguinAnim) * 4;
        // Body (rounder, cuter)
        ctx.beginPath();
        ctx.ellipse(0, 4, 15, 20 + waddle, 0, 0, Math.PI * 2);
        ctx.fillStyle = superPower ? '#ffd600' : (power === 'fish' ? '#039be5' : '#263238');
        ctx.fill();
        // White face mask
        ctx.beginPath();
        ctx.ellipse(0, -2, 11, 13, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        // Belly
        ctx.beginPath();
        ctx.ellipse(0, 8, 9, 12, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        // Beak (more expressive)
        ctx.save();
        ctx.rotate(waddle * 0.03);
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(-3, 17);
        ctx.lineTo(3, 17);
        ctx.closePath();
        ctx.fillStyle = '#ffb300';
        ctx.fill();
        ctx.restore();
        // Eyes (bigger, cuter)
        ctx.beginPath();
        ctx.arc(-5, -5, 3.2, 0, Math.PI * 2);
        ctx.arc(5, -5, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#222';
        ctx.fill();
        // Eye highlights
        ctx.beginPath();
        ctx.arc(-4, -6, 1, 0, Math.PI * 2);
        ctx.arc(6, -6, 1, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        // Blush
        ctx.beginPath();
        ctx.ellipse(-7, 0, 2, 1, 0, 0, Math.PI * 2);
        ctx.ellipse(7, 0, 2, 1, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ff8a80';
        ctx.globalAlpha = 0.5;
        ctx.fill();
        ctx.globalAlpha = 1;
        // Flippers (smaller, rounder)
        ctx.save();
        ctx.rotate(Math.sin(penguinAnim) * 0.2);
        ctx.beginPath();
        ctx.ellipse(-13, 7, 4, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(13, 7, 4, 8, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#263238';
        ctx.fill();
        ctx.restore();
        // Feet (orange, cute)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(-6, 18, 4, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(6, 18, 4, 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ff9800';
        ctx.fill();
        ctx.restore();
        ctx.restore();
    }
    function drawGhost(x, y) {
        ctx.save();
        ctx.translate(x + ENEMY_SIZE/2, y + ENEMY_SIZE/2);
        // Body
        ctx.beginPath();
        ctx.arc(0, 0, 16, Math.PI, 0, false);
        ctx.lineTo(16, 16);
        ctx.quadraticCurveTo(8, 10, 0, 16);
        ctx.quadraticCurveTo(-8, 10, -16, 16);
        ctx.closePath();
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#90caf9';
        ctx.stroke();
        // Eyes
        ctx.beginPath();
        ctx.arc(-5, -4, 3, 0, Math.PI * 2);
        ctx.arc(5, -4, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#1976d2';
        ctx.fill();
        ctx.restore();
    }
    function drawBoss(x, y, health, maxHealth, color) {
        ctx.save();
        ctx.translate(x + BOSS_SIZE/2, y + BOSS_SIZE/2);
        // Body
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 26, 0, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        // Eyes
        ctx.beginPath();
        ctx.arc(-8, -6, 3, 0, Math.PI * 2);
        ctx.arc(8, -6, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.fill();
        // Health bar
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#222';
        ctx.fillRect(x, y - 12, BOSS_SIZE, 8);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(x, y - 12, BOSS_SIZE * (health / maxHealth), 8);
        ctx.restore();
    }
    function drawLives() {
        for (let i = 0; i < lives; i++) {
            drawPenguin(10 + i * 32, 10, 1, null, false);
        }
    }
    function rectsCollide(a, b, sizeA, sizeB) {
        return (
            a.x < b.x + sizeB &&
            a.x + sizeA > b.x &&
            a.y < b.y + sizeB &&
            a.y + sizeA > b.y
        );
    }
    // Expose to main.js
    window.startPenguinGame = startPenguinGame;
})(); 