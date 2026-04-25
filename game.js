class PicoBattleGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;

        this.gameState = 'menu';
        this.currentLevel = 1;
        this.unlockedLevels = 3;

        this.gold = 100;
        this.goldPerSecond = 5;
        this.energy = 100;
        this.energyPerSecond = 2;

        this.playerUnits = [];
        this.enemyUnits = [];
        this.projectiles = [];
        this.particles = [];
        this.floatTexts = [];

        this.playerBaseHealth = 1000;
        this.playerBaseMaxHealth = 1000;
        this.enemyBaseHealth = 1000;
        this.enemyBaseMaxHealth = 1000;

        this.kills = 0;
        this.gameTime = 0;
        this.wave = 1;
        this.waveTimer = 0;
        this.waveInterval = 15;

        this.selectedUnit = null;
        this.mouseX = 0;
        this.mouseY = 0;

        this.playerSpawnZone = { x: 0, y: 100, width: 200, height: 400 };

        this.lastTime = 0;
        this.resourceTimer = 0;
        this.uiUpdateTimer = 0;

        this.unitTypes = {
            warrior: {
                name: '战士',
                cost: 20,
                health: 50,
                maxHealth: 50,
                damage: 10,
                attackRange: 35,
                attackSpeed: 1,
                moveSpeed: 6.5,
                color: '#4a9eff',
                secondaryColor: '#2a6ecc',
                size: 16,
                isRanged: false,
                isHealer: false
            },
            archer: {
                name: '弓箭手',
                cost: 30,
                health: 30,
                maxHealth: 30,
                damage: 15,
                attackRange: 200,
                attackSpeed: 0.8,
                moveSpeed: 7.5,
                color: '#7cfc00',
                secondaryColor: '#4a9c00',
                size: 14,
                isRanged: true,
                isHealer: false
            },
            mage: {
                name: '法师',
                cost: 50,
                health: 20,
                maxHealth: 20,
                damage: 25,
                attackRange: 180,
                attackSpeed: 0.5,
                moveSpeed: 5.0,
                color: '#ff69b4',
                secondaryColor: '#cc4488',
                size: 15,
                isRanged: true,
                isHealer: false,
                aoeRadius: 40
            },
            tank: {
                name: '坦克',
                cost: 60,
                health: 150,
                maxHealth: 150,
                damage: 5,
                attackRange: 40,
                attackSpeed: 0.8,
                moveSpeed: 4.0,
                color: '#ffa500',
                secondaryColor: '#cc8400',
                size: 22,
                isRanged: false,
                isHealer: false
            },
            healer: {
                name: '治疗师',
                cost: 40,
                health: 40,
                maxHealth: 40,
                damage: 10,
                healAmount: 15,
                attackRange: 35,
                healRange: 120,
                attackSpeed: 1,
                healSpeed: 0.8,
                moveSpeed: 5.5,
                color: '#00ff88',
                secondaryColor: '#00cc66',
                size: 14,
                isRanged: false,
                isHealer: true
            }
        };

        this.enemyTypes = [
            { ...this.unitTypes.warrior, name: '敌方战士', color: '#ff4444', secondaryColor: '#cc2222' },
            { ...this.unitTypes.archer, name: '敌方弓箭手', color: '#ff6644', secondaryColor: '#cc4422' },
            { ...this.unitTypes.tank, name: '敌方坦克', color: '#ff8800', secondaryColor: '#cc6600' }
        ];

        this.levels = [
            {
                name: '新手训练营',
                enemyHealthMultiplier: 0.8,
                enemyDamageMultiplier: 0.7,
                enemySpawnRate: 3,
                maxWaves: 3,
                startingGold: 150,
                enemyBaseHealth: 800
            },
            {
                name: '平原战场',
                enemyHealthMultiplier: 1,
                enemyDamageMultiplier: 1,
                enemySpawnRate: 2.5,
                maxWaves: 5,
                startingGold: 120,
                enemyBaseHealth: 1000
            },
            {
                name: '艰难战役',
                enemyHealthMultiplier: 1.3,
                enemyDamageMultiplier: 1.2,
                enemySpawnRate: 2,
                maxWaves: 7,
                startingGold: 100,
                enemyBaseHealth: 1200
            }
        ];

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.gameLoop();
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.selectedUnit = null;
            this.updateUnitCards();
        });

        document.querySelectorAll('.unit-card').forEach(card => {
            card.addEventListener('click', () => {
                if (this.gameState !== 'playing') return;
                const unitType = card.dataset.unit;
                if (this.gold >= this.unitTypes[unitType].cost) {
                    this.selectedUnit = unitType;
                    this.updateUnitCards();
                }
            });
        });

        document.getElementById('startBtn').addEventListener('click', () => this.startGame(1));
        document.getElementById('levelSelectBtn').addEventListener('click', () => this.toggleLevelSelect());
        
        document.querySelectorAll('.level-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('locked')) return;
                const level = parseInt(btn.dataset.level);
                this.startGame(level);
            });
        });

        document.getElementById('restartBtn').addEventListener('click', () => this.startGame(this.currentLevel));
        document.getElementById('menuBtn').addEventListener('click', () => this.showMenu());
    }

    toggleLevelSelect() {
        const levelSelect = document.getElementById('levelSelect');
        levelSelect.style.display = levelSelect.style.display === 'flex' ? 'none' : 'flex';
    }

    startGame(level) {
        this.currentLevel = level;
        this.gameState = 'playing';
        
        const levelConfig = this.levels[level - 1] || this.levels[0];
        
        this.gold = levelConfig.startingGold;
        this.energy = 100;
        this.playerUnits = [];
        this.enemyUnits = [];
        this.projectiles = [];
        this.particles = [];
        this.floatTexts = [];
        this.kills = 0;
        this.gameTime = 0;
        this.wave = 1;
        this.waveTimer = 0;
        this.waveInterval = 15;
        this.selectedUnit = null;
        this.resourceTimer = 0;

        this.playerBaseHealth = 1000;
        this.playerBaseMaxHealth = 1000;
        this.enemyBaseHealth = levelConfig.enemyBaseHealth;
        this.enemyBaseMaxHealth = levelConfig.enemyBaseHealth;

        this.levelConfig = levelConfig;

        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').style.display = 'none';
        
        this.updateUI();
        this.updateUnitCards();
    }

    showMenu() {
        this.gameState = 'menu';
        document.getElementById('startScreen').classList.remove('hidden');
        document.getElementById('gameOverScreen').style.display = 'none';
    }

    gameOver(victory) {
        this.gameState = 'gameover';
        
        const resultText = document.getElementById('resultText');
        resultText.textContent = victory ? '胜利!' : '失败!';
        resultText.className = `result-text ${victory ? 'victory' : 'defeat'}`;
        
        document.getElementById('finalKills').textContent = this.kills;
        document.getElementById('finalTime').textContent = this.formatTime(this.gameTime);
        
        document.getElementById('gameOverScreen').style.display = 'flex';

        if (victory && this.currentLevel >= this.unlockedLevels) {
            this.unlockedLevels = Math.min(this.unlockedLevels + 1, 10);
            const nextLevelBtn = document.querySelector(`.level-btn[data-level="${this.currentLevel + 1}"]`);
            if (nextLevelBtn) {
                nextLevelBtn.classList.remove('locked');
                nextLevelBtn.querySelector('.level-stars').textContent = '⭐⭐⭐';
            }
        }
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = (e.clientX - rect.left) * (this.width / rect.width);
        this.mouseY = (e.clientY - rect.top) * (this.height / rect.height);
    }

    handleClick(e) {
        if (this.gameState !== 'playing') return;
        
        if (this.selectedUnit) {
            const x = this.mouseX;
            const y = this.mouseY;
            const cost = this.unitTypes[this.selectedUnit].cost;
            
            if (this.isInPlayerSpawnZone(x, y) && this.gold >= cost) {
                this.spawnUnit(this.selectedUnit, x, y, 'player');
                this.gold = Math.max(0, this.gold - cost);
                this.updateUI();
                this.updateUnitCards();
            }
        }
    }

    isInPlayerSpawnZone(x, y) {
        const zone = this.playerSpawnZone;
        return x >= zone.x && x <= zone.x + zone.width &&
               y >= zone.y && y <= zone.y + zone.height;
    }

    spawnUnit(type, x, y, team) {
        const typeData = team === 'player' 
            ? this.unitTypes[type] 
            : type;

        const unit = {
            ...typeData,
            type: team === 'player' ? type : 'enemy',
            x: x,
            y: y,
            team: team,
            health: typeData.health,
            maxHealth: typeData.maxHealth,
            attackCooldown: 0,
            healCooldown: 0,
            target: null,
            animFrame: 0,
            animTimer: 0
        };

        if (team === 'player') {
            this.playerUnits.push(unit);
        } else {
            this.enemyUnits.push(unit);
        }

        this.createSpawnEffect(x, y, unit.color);
    }

    spawnEnemy() {
        if (!this.levelConfig) return;

        const typeIndex = Math.floor(Math.random() * this.enemyTypes.length);
        const baseType = this.enemyTypes[typeIndex];
        
        const enemyType = {
            ...baseType,
            health: baseType.health * this.levelConfig.enemyHealthMultiplier,
            maxHealth: baseType.health * this.levelConfig.enemyHealthMultiplier,
            damage: baseType.damage * this.levelConfig.enemyDamageMultiplier
        };

        const y = 150 + Math.random() * 300;
        this.spawnUnit(enemyType, this.width - 50, y, 'enemy');
    }

    createSpawnEffect(x, y, color) {
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                size: 3 + Math.random() * 3,
                color: color,
                life: 1,
                decay: 0.03 + Math.random() * 0.02
            });
        }
    }

    createDamageEffect(x, y, damage, isHeal = false) {
        this.floatTexts.push({
            x: x,
            y: y - 20,
            text: isHeal ? `+${Math.floor(damage)}` : `-${Math.floor(damage)}`,
            color: isHeal ? '#00ff00' : '#ff4444',
            life: 1,
            vy: -1.5
        });
    }

    createProjectile(fromX, fromY, toX, toY, damage, color, ownerTeam, isAoe = false, aoeRadius = 0) {
        const angle = Math.atan2(toY - fromY, toX - fromX);
        const speed = 10;
        
        this.projectiles.push({
            x: fromX,
            y: fromY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            targetX: toX,
            targetY: toY,
            damage: damage,
            color: color,
            size: 6,
            ownerTeam: ownerTeam,
            isAoe: isAoe,
            aoeRadius: aoeRadius,
            trail: []
        });
    }

    createExplosion(x, y, color, radius = 30) {
        for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * Math.PI * 2;
            const speed = 2 + Math.random() * 3;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 4,
                color: color,
                life: 1,
                decay: 0.02 + Math.random() * 0.02
            });
        }
    }

    update(deltaTime) {
        if (this.gameState !== 'playing') return;

        const dt = deltaTime / 1000;

        this.resourceTimer += dt;
        if (this.resourceTimer >= 1) {
            this.resourceTimer = 0;
            this.gold += this.goldPerSecond;
            this.energy = Math.min(this.energy + this.energyPerSecond, 100);
        }

        this.gameTime += dt;

        if (this.levelConfig) {
            this.waveTimer += dt;
            if (this.waveTimer >= this.levelConfig.enemySpawnRate) {
                this.waveTimer = 0;
                const enemiesPerWave = 1 + Math.floor(this.wave / 2);
                for (let i = 0; i < Math.min(enemiesPerWave, 3); i++) {
                    setTimeout(() => this.spawnEnemy(), i * 500);
                }
            }

            if (this.wave < this.levelConfig.maxWaves) {
                if (this.gameTime >= this.wave * this.waveInterval) {
                    this.wave++;
                    this.createWaveAnnouncement();
                }
            }
        }

        this.updateUnits(this.playerUnits, this.enemyUnits, dt);
        this.updateUnits(this.enemyUnits, this.playerUnits, dt);
        this.updateProjectiles(dt);
        this.updateParticles(dt);
        this.updateFloatTexts(dt);

        this.checkBaseDamage(this.enemyUnits, 'player', dt);
        this.checkBaseDamage(this.playerUnits, 'enemy', dt);

        this.checkWinCondition();

        this.uiUpdateTimer += dt;
        if (this.uiUpdateTimer >= 0.1) {
            this.uiUpdateTimer = 0;
            this.updateUI();
        }
    }

    updateUnits(units, enemyUnits, dt) {
        for (let i = units.length - 1; i >= 0; i--) {
            const unit = units[i];
            
            unit.animTimer += dt;
            if (unit.animTimer >= 0.15) {
                unit.animTimer = 0;
                unit.animFrame = (unit.animFrame + 1) % 4;
            }

            if (unit.isHealer && unit.team === 'player') {
                unit.healCooldown -= dt;
                if (unit.healCooldown <= 0) {
                    const healTarget = this.findHealTarget(units, unit);
                    if (healTarget) {
                        healTarget.health = Math.min(healTarget.health + unit.healAmount, healTarget.maxHealth);
                        unit.healCooldown = 1 / unit.healSpeed;
                        this.createDamageEffect(healTarget.x, healTarget.y, unit.healAmount, true);
                        this.createHealEffect(healTarget.x, healTarget.y);
                    }
                }
            }

            unit.target = this.findTarget(unit, enemyUnits);

            if (unit.target) {
                const dist = this.distance(unit, unit.target);
                
                if (dist <= unit.attackRange) {
                    unit.attackCooldown -= dt;
                    if (unit.attackCooldown <= 0) {
                        this.attack(unit, unit.target);
                        unit.attackCooldown = 1 / unit.attackSpeed;
                    }
                } else {
                    this.moveToward(unit, unit.target, unit.moveSpeed * dt);
                }
            } else {
                if (unit.team === 'player') {
                    this.moveToward(unit, { x: this.width - 50, y: unit.y }, unit.moveSpeed * dt);
                } else {
                    this.moveToward(unit, { x: 50, y: unit.y }, unit.moveSpeed * dt);
                }
            }

            if (unit.health <= 0) {
                this.createDeathEffect(unit.x, unit.y, unit.color);
                if (unit.team === 'enemy') {
                    this.kills++;
                    this.gold += 10 + Math.floor(Math.random() * 10);
                }
                units.splice(i, 1);
            }
        }
    }

    findTarget(unit, enemyUnits) {
        let nearest = null;
        let minDist = Infinity;

        for (const enemy of enemyUnits) {
            const dist = this.distance(unit, enemy);
            if (dist < minDist) {
                minDist = dist;
                nearest = enemy;
            }
        }

        return nearest;
    }

    findHealTarget(units, healer) {
        let target = null;
        let lowestHealthPercent = 1;

        for (const unit of units) {
            if (unit === healer) continue;
            const dist = this.distance(healer, unit);
            const healthPercent = unit.health / unit.maxHealth;
            
            if (dist <= healer.healRange && healthPercent < lowestHealthPercent && healthPercent < 1) {
                lowestHealthPercent = healthPercent;
                target = unit;
            }
        }

        return target;
    }

    attack(attacker, target) {
        if (attacker.isRanged) {
            const isAoe = attacker.aoeRadius > 0;
            this.createProjectile(
                attacker.x, attacker.y,
                target.x, target.y,
                attacker.damage,
                attacker.color,
                attacker.team,
                isAoe,
                attacker.aoeRadius || 0
            );
        } else {
            target.health -= attacker.damage;
            this.createDamageEffect(target.x, target.y, attacker.damage);
            this.createMeleeEffect(attacker.x, attacker.y, target.x, target.y, attacker.color);
        }
    }

    moveToward(unit, target, distance) {
        const dx = target.x - unit.x;
        const dy = target.y - unit.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            unit.x += (dx / dist) * distance;
            unit.y += (dy / dist) * distance;
        }
    }

    updateProjectiles(dt) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];

            proj.trail.push({ x: proj.x, y: proj.y, size: proj.size * 0.8 });
            if (proj.trail.length > 5) proj.trail.shift();

            proj.x += proj.vx;
            proj.y += proj.vy;

            const enemyUnits = proj.ownerTeam === 'player' ? this.enemyUnits : this.playerUnits;
            let hitUnit = null;

            for (const unit of enemyUnits) {
                const dist = this.distance(proj, unit);
                if (dist <= unit.size + proj.size + 5) {
                    hitUnit = unit;
                    break;
                }
            }

            if (proj.isAoe) {
                const distToTarget = Math.sqrt(
                    (proj.x - proj.targetX) ** 2 +
                    (proj.y - proj.targetY) ** 2
                );
                if (distToTarget < 15 || hitUnit) {
                    this.createExplosion(proj.x, proj.y, proj.color, proj.aoeRadius);
                    for (const unit of enemyUnits) {
                        const dist = this.distance(proj, unit);
                        if (dist <= proj.aoeRadius) {
                            unit.health -= proj.damage;
                            this.createDamageEffect(unit.x, unit.y, proj.damage);
                        }
                    }
                    this.projectiles.splice(i, 1);
                    continue;
                }
            } else if (hitUnit) {
                hitUnit.health -= proj.damage;
                this.createDamageEffect(hitUnit.x, hitUnit.y, proj.damage);
                this.projectiles.splice(i, 1);
                continue;
            }

            if (proj.x < -20 || proj.x > this.width + 20 || 
                proj.y < -20 || proj.y > this.height + 20) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            p.vy += 0.1;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    updateFloatTexts(dt) {
        for (let i = this.floatTexts.length - 1; i >= 0; i--) {
            const ft = this.floatTexts[i];
            ft.y += ft.vy;
            ft.life -= 0.02;

            if (ft.life <= 0) {
                this.floatTexts.splice(i, 1);
            }
        }
    }

    checkBaseDamage(units, baseTeam, dt) {
        for (const unit of units) {
            if (baseTeam === 'player' && unit.x < 80) {
                this.playerBaseHealth -= unit.damage * dt;
            } else if (baseTeam === 'enemy' && unit.x > this.width - 80) {
                this.enemyBaseHealth -= unit.damage * dt;
            }
        }
    }

    checkWinCondition() {
        if (this.playerBaseHealth <= 0) {
            this.gameOver(false);
        } else if (this.enemyBaseHealth <= 0) {
            this.gameOver(true);
        }
    }

    createMeleeEffect(fromX, fromY, toX, toY, color) {
        const angle = Math.atan2(toY - fromY, toX - fromX);
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: fromX + Math.cos(angle) * 20,
                y: fromY + Math.sin(angle) * 20,
                vx: Math.cos(angle + (Math.random() - 0.5) * 0.5) * (2 + Math.random() * 2),
                vy: Math.sin(angle + (Math.random() - 0.5) * 0.5) * (2 + Math.random() * 2),
                size: 2 + Math.random() * 3,
                color: color,
                life: 1,
                decay: 0.08
            });
        }
    }

    createHealEffect(x, y) {
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * 2,
                vy: Math.sin(angle) * 2 - 1,
                size: 3 + Math.random() * 2,
                color: '#00ff88',
                life: 1,
                decay: 0.03
            });
        }
    }

    createDeathEffect(x, y, color) {
        for (let i = 0; i < 15; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 4,
                color: color,
                life: 1,
                decay: 0.02 + Math.random() * 0.02
            });
        }
    }

    createWaveAnnouncement() {
        this.floatTexts.push({
            x: this.width / 2,
            y: this.height / 2 - 50,
            text: `第 ${this.wave} 波!`,
            color: '#ffff00',
            life: 2,
            vy: 0
        });
    }

    distance(a, b) {
        return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
    }

    render() {
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.drawBackground();

        if (this.gameState === 'playing') {
            this.drawSpawnZone();
        }

        this.drawBases();

        this.drawProjectiles();
        this.drawUnits(this.enemyUnits);
        this.drawUnits(this.playerUnits);
        this.drawParticles();
        this.drawFloatTexts();

        if (this.gameState === 'playing' && this.selectedUnit) {
            this.drawPlacementPreview();
        }
    }

    drawBackground() {
        this.ctx.strokeStyle = 'rgba(74, 74, 106, 0.3)';
        this.ctx.lineWidth = 1;
        
        const gridSize = 50;
        for (let x = 0; x < this.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }

        this.ctx.strokeStyle = 'rgba(255, 255, 0, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);
        this.ctx.beginPath();
        this.ctx.moveTo(this.width / 2, 100);
        this.ctx.lineTo(this.width / 2, this.height - 80);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        for (let i = 0; i < 15; i++) {
            const x = (i * 67 + 30) % this.width;
            const y = 120 + (i * 89) % 380;
            this.drawPixelGrass(x, y);
        }
    }

    drawPixelGrass(x, y) {
        this.ctx.fillStyle = '#2a4a2a';
        this.ctx.fillRect(x, y, 4, 4);
        this.ctx.fillStyle = '#3a5a3a';
        this.ctx.fillRect(x + 4, y + 2, 4, 4);
        this.ctx.fillStyle = '#4a6a4a';
        this.ctx.fillRect(x - 2, y + 4, 4, 4);
    }

    drawSpawnZone() {
        const zone = this.playerSpawnZone;
        
        const isInZone = this.isInPlayerSpawnZone(this.mouseX, this.mouseY);
        const canAfford = this.selectedUnit && this.gold >= this.unitTypes[this.selectedUnit].cost;
        
        const alpha = isInZone && canAfford ? 0.3 : 0.15;
        
        this.ctx.fillStyle = `rgba(0, 255, 100, ${alpha})`;
        this.ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
        
        this.ctx.strokeStyle = isInZone && canAfford ? '#00ff66' : '#008844';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([8, 4]);
        this.ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = '#00ff66';
        this.ctx.font = 'bold 18px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        const text = '部署区域';
        const centerX = zone.x + zone.width / 2;
        const centerY = zone.y + zone.height / 2;
        const lineHeight = 28;
        const startY = centerY - ((text.length - 1) * lineHeight) / 2;
        
        for (let i = 0; i < text.length; i++) {
            this.ctx.fillText(text[i], centerX, startY + i * lineHeight);
        }
    }

    drawBases() {
        this.drawBase(60, this.height / 2, 'player');
        this.drawBase(this.width - 60, this.height / 2, 'enemy');
    }

    drawBase(x, y, team) {
        const isPlayer = team === 'player';
        const health = isPlayer ? this.playerBaseHealth : this.enemyBaseHealth;
        const maxHealth = isPlayer ? this.playerBaseMaxHealth : this.enemyBaseMaxHealth;
        
        const size = 50;
        
        this.ctx.fillStyle = isPlayer ? '#2a4a8a' : '#8a2a2a';
        this.ctx.fillRect(x - size/2, y - size/2, size, size);
        
        this.ctx.fillStyle = isPlayer ? '#4a7aaa' : '#aa4a4a';
        this.ctx.fillRect(x - size/2 + 5, y - size/2 - 10, size - 10, 15);
        
        this.ctx.fillStyle = isPlayer ? '#1a3a6a' : '#6a1a1a';
        this.ctx.fillRect(x - 10, y - 5, 20, 30);
        
        this.ctx.fillStyle = isPlayer ? '#00aaff' : '#ff4444';
        this.ctx.fillRect(x + 5, y - size/2 - 25, 2, 35);
        this.ctx.fillStyle = isPlayer ? '#00ffff' : '#ff8888';
        this.ctx.beginPath();
        this.ctx.moveTo(x + 7, y - size/2 - 25);
        this.ctx.lineTo(x + 25, y - size/2 - 15);
        this.ctx.lineTo(x + 7, y - size/2 - 5);
        this.ctx.fill();

        const barWidth = 60;
        const barHeight = 8;
        const barY = y + size/2 + 15;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x - barWidth/2, barY, barWidth, barHeight);
        
        const healthPercent = health / maxHealth;
        const healthColor = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffff00' : '#ff0000';
        this.ctx.fillStyle = healthColor;
        this.ctx.fillRect(x - barWidth/2, barY, barWidth * healthPercent, barHeight);
        
        this.ctx.strokeStyle = '#555';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x - barWidth/2, barY, barWidth, barHeight);
    }

    drawUnits(units) {
        for (const unit of units) {
            this.drawUnit(unit);
        }
    }

    drawUnit(unit) {
        const x = unit.x;
        const y = unit.y;
        const size = unit.size;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + size/2 + 2, size/2, size/4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        const bobOffset = Math.sin(unit.animFrame * Math.PI / 2) * 2;

        this.ctx.fillStyle = unit.color;
        
        if (unit.type === 'warrior' || unit.name === '敌方战士') {
            this.drawWarrior(x, y - bobOffset, size, unit.color, unit.secondaryColor, unit.team);
        } else if (unit.type === 'archer' || unit.name === '敌方弓箭手') {
            this.drawArcher(x, y - bobOffset, size, unit.color, unit.secondaryColor, unit.team);
        } else if (unit.type === 'mage') {
            this.drawMage(x, y - bobOffset, size, unit.color, unit.secondaryColor, unit.team);
        } else if (unit.type === 'tank' || unit.name === '敌方坦克') {
            this.drawTank(x, y - bobOffset, size, unit.color, unit.secondaryColor, unit.team);
        } else if (unit.type === 'healer') {
            this.drawHealer(x, y - bobOffset, size, unit.color, unit.secondaryColor, unit.team);
        }

        const barWidth = size + 4;
        const barHeight = 4;
        const barY = y - size/2 - 8;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x - barWidth/2, barY, barWidth, barHeight);
        
        const healthPercent = unit.health / unit.maxHealth;
        this.ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffff00' : '#ff0000';
        this.ctx.fillRect(x - barWidth/2, barY, barWidth * healthPercent, barHeight);

        this.ctx.strokeStyle = '#222';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x - barWidth/2, barY, barWidth, barHeight);

        if (unit.team === 'player') {
            this.ctx.fillStyle = '#00aaff';
            this.ctx.beginPath();
            this.ctx.moveTo(x - size/2, y - size/2 - 12);
            this.ctx.lineTo(x - size/2, y - size/2 - 5);
            this.ctx.lineTo(x - size/2 + 6, y - size/2 - 8.5);
            this.ctx.fill();
        }
    }

    drawWarrior(x, y, size, color, secondary, team) {
        const p = size / 8;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - p*3, y - p*2, p*6, p*5);
        
        this.ctx.fillStyle = '#ffcc99';
        this.ctx.fillRect(x - p*2, y - p*4, p*4, p*3);
        
        this.ctx.fillStyle = secondary;
        this.ctx.fillRect(x - p*2.5, y - p*4.5, p*5, p*1.5);
        
        const swordOffset = team === 'player' ? p*3 : -p*3;
        this.ctx.fillStyle = '#aaaaaa';
        this.ctx.fillRect(x + swordOffset - p*0.5, y - p*3, p, p*4);
        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(x + swordOffset - p, y + p*1, p*2, p);
    }

    drawArcher(x, y, size, color, secondary, team) {
        const p = size / 7;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - p*2.5, y - p*2, p*5, p*4);
        
        this.ctx.fillStyle = '#ffcc99';
        this.ctx.fillRect(x - p*1.5, y - p*4, p*3, p*3);
        
        this.ctx.fillStyle = '#228b22';
        this.ctx.fillRect(x - p*2, y - p*5, p*4, p*1.5);
        this.ctx.fillRect(x - p, y - p*6, p*2, p*1.5);
        
        const bowOffset = team === 'player' ? p*2.5 : -p*2.5;
        this.ctx.strokeStyle = '#8b4513';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x + bowOffset, y - p, p*2, -Math.PI/2, Math.PI/2);
        this.ctx.stroke();
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(x + bowOffset, y - p*3);
        this.ctx.lineTo(x + bowOffset, y + p*1);
        this.ctx.stroke();
    }

    drawMage(x, y, size, color, secondary, team) {
        const p = size / 7.5;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - p*2.5, y - p*1.5, p*5, p*4);
        
        this.ctx.fillStyle = '#ffcc99';
        this.ctx.fillRect(x - p*1.5, y - p*4, p*3, p*3);
        
        this.ctx.fillStyle = '#4a0080';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - p*7);
        this.ctx.lineTo(x - p*2.5, y - p*4);
        this.ctx.lineTo(x + p*2.5, y - p*4);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x - p*0.5, y - p*5.5, p, p);
        
        const staffOffset = team === 'player' ? p*3 : -p*3;
        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(x + staffOffset - p*0.5, y - p*5, p, p*8);
        
        this.ctx.fillStyle = '#ff00ff';
        this.ctx.beginPath();
        this.ctx.arc(x + staffOffset, y - p*5.5, p*1.2, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawTank(x, y, size, color, secondary, team) {
        const p = size / 11;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - p*4, y - p*3, p*8, p*6);
        
        this.ctx.fillStyle = secondary;
        this.ctx.fillRect(x - p*4.5, y - p*2.5, p*1, p*5);
        this.ctx.fillRect(x + p*3.5, y - p*2.5, p*1, p*5);
        
        this.ctx.fillStyle = '#ffcc99';
        this.ctx.fillRect(x - p*2, y - p*5, p*4, p*3);
        
        this.ctx.fillStyle = secondary;
        this.ctx.fillRect(x - p*3, y - p*6, p*6, p*2);
        this.ctx.fillRect(x - p*1, y - p*7, p*2, p*1.5);
        
        const shieldOffset = team === 'player' ? p*4 : -p*4;
        this.ctx.fillStyle = '#888888';
        this.ctx.beginPath();
        this.ctx.ellipse(x + shieldOffset, y, p*2, p*3.5, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#aaaaaa';
        this.ctx.fillRect(x + shieldOffset - p*0.5, y - p*1.5, p, p*3);
    }

    drawHealer(x, y, size, color, secondary, team) {
        const p = size / 7;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - p*2.5, y - p*2, p*5, p*4);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(x - p*1, y - p*1, p*2, p);
        this.ctx.fillRect(x - p*0.5, y - p*2, p, p*3);
        
        this.ctx.fillStyle = '#ffcc99';
        this.ctx.fillRect(x - p*1.5, y - p*4, p*3, p*3);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(x - p*2, y - p*5, p*4, p*1.5);
        this.ctx.fillRect(x - p*0.5, y - p*6, p, p*1.5);
        
        const staffOffset = team === 'player' ? p*2.5 : -p*2.5;
        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(x + staffOffset - p*0.5, y - p*4, p, p*6);
        
        this.ctx.fillStyle = '#00ff88';
        this.ctx.beginPath();
        this.ctx.moveTo(x + staffOffset, y - p*5);
        this.ctx.lineTo(x + staffOffset - p, y - p*4);
        this.ctx.lineTo(x + staffOffset + p, y - p*4);
        this.ctx.fill();
    }

    drawProjectiles() {
        for (const proj of this.projectiles) {
            for (let i = 0; i < proj.trail.length; i++) {
                const t = proj.trail[i];
                const alpha = (i + 1) / proj.trail.length * 0.5;
                this.ctx.fillStyle = proj.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
                this.ctx.beginPath();
                this.ctx.arc(t.x, t.y, t.size * (i + 1) / proj.trail.length, 0, Math.PI * 2);
                this.ctx.fill();
            }

            this.ctx.fillStyle = proj.color;
            this.ctx.beginPath();
            this.ctx.arc(proj.x, proj.y, proj.size, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.beginPath();
            this.ctx.arc(proj.x, proj.y, proj.size * 0.4, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawParticles() {
        for (const p of this.particles) {
            const alpha = Math.floor(p.life * 255).toString(16).padStart(2, '0');
            this.ctx.fillStyle = p.color + alpha;
            this.ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
        }
    }

    drawFloatTexts() {
        for (const ft of this.floatTexts) {
            const alpha = Math.floor(ft.life * 255).toString(16).padStart(2, '0');
            this.ctx.fillStyle = ft.color + alpha;
            this.ctx.font = 'bold 16px Courier New';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(ft.text, ft.x, ft.y);
        }
    }

    drawPlacementPreview() {
        const unitType = this.unitTypes[this.selectedUnit];
        const isInZone = this.isInPlayerSpawnZone(this.mouseX, this.mouseY);
        const canAfford = this.gold >= unitType.cost;
        
        const x = this.mouseX;
        const y = this.mouseY;
        const size = unitType.size;

        if (isInZone) {
            const alpha = canAfford ? 0.6 : 0.3;
            
            this.ctx.globalAlpha = alpha;
            
            this.ctx.fillStyle = canAfford ? 'rgba(0, 255, 0, 0.3)' : 'rgba(255, 0, 0, 0.3)';
            this.ctx.beginPath();
            this.ctx.arc(x, y, size * 1.5, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.fillStyle = unitType.color;
            this.ctx.globalAlpha = alpha;
            this.ctx.fillRect(x - size/2, y - size/2, size, size);
            
            this.ctx.globalAlpha = 1;
            
            if (unitType.attackRange > 50) {
                this.ctx.strokeStyle = canAfford ? 'rgba(0, 255, 0, 0.3)' : 'rgba(255, 0, 0, 0.3)';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([5, 5]);
                this.ctx.beginPath();
                this.ctx.arc(x, y, unitType.attackRange, 0, Math.PI * 2);
                this.ctx.stroke();
                this.ctx.setLineDash([]);
            }
        } else {
            this.ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
            this.ctx.font = 'bold 14px Courier New';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('请在部署区域内放置', x, y - 10);
        }
    }

    updateUI() {
        document.getElementById('gold').textContent = Math.floor(this.gold);
        document.getElementById('energy').textContent = Math.floor(this.energy);
        document.getElementById('kills').textContent = this.kills;
        document.getElementById('time').textContent = this.formatTime(this.gameTime);
        document.getElementById('waveInfo').textContent = `第 ${this.wave} 波`;

        const playerHealthPercent = (this.playerBaseHealth / this.playerBaseMaxHealth) * 100;
        const enemyHealthPercent = (this.enemyBaseHealth / this.enemyBaseMaxHealth) * 100;
        
        document.getElementById('playerHealthBar').style.width = `${playerHealthPercent}%`;
        document.getElementById('enemyHealthBar').style.width = `${enemyHealthPercent}%`;
    }

    updateUnitCards() {
        document.querySelectorAll('.unit-card').forEach(card => {
            const unitType = card.dataset.unit;
            const canAfford = this.gold >= this.unitTypes[unitType].cost;
            
            card.classList.remove('selected', 'disabled');
            
            if (this.selectedUnit === unitType) {
                card.classList.add('selected');
            }
            
            if (!canAfford) {
                card.classList.add('disabled');
            }
        });
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    gameLoop(timestamp = 0) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(Math.min(deltaTime, 100));
        this.render();

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}

window.onload = () => {
    new PicoBattleGame();
};
