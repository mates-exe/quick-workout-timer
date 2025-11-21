class IntervalTimer {
    constructor() {
        this.intervals = [
            { id: 1, name: 'Rest', duration: 5, color: '#b8ff9f' },
            { id: 2, name: 'Workout', duration: 30, color: '#EDA33B' }
        ];
        this.rounds = 15;
        this.soundEnabled = true;
        this.soundType = 'square';
        
        this.currentRound = 1;
        this.currentIntervalIndex = 0;
        this.timeRemaining = 0;
        this.isRunning = false;
        this.timerIntervalId = null;
        
        // Audio Context for beeps
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        // Master volume control with compression
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 1.0;
        
        this.compressor = this.audioCtx.createDynamicsCompressor();
        this.compressor.threshold.value = -20;
        this.compressor.knee.value = 40;
        this.compressor.ratio.value = 12;
        this.compressor.attack.value = 0;
        this.compressor.release.value = 0.25;

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.audioCtx.destination);

        this.loadSettings(); // Load saved settings

        this.initElements();
        this.addEventListeners();
        this.renderIntervals();
        this.updateRoundsDisplay();
        this.updateSoundControls(); // Update UI based on loaded settings
    }

    initElements() {
        // Screens
        this.setupScreen = document.getElementById('setup-screen');
        this.timerScreen = document.getElementById('timer-screen');
        
        // Setup Elements
        this.intervalsList = document.getElementById('intervals-list');
        this.roundsDisplay = document.getElementById('rounds-display');
        this.soundToggle = document.getElementById('sound-toggle');
        this.soundTypeSelect = document.getElementById('sound-type-select');
        
        // Timer Elements
        this.timerIntervalName = document.getElementById('timer-interval-name');
        this.timerDisplay = document.getElementById('timer-display');
        this.timerRounds = document.getElementById('timer-rounds');
        this.soundToggleTimer = document.getElementById('sound-toggle-timer');
        this.btnPauseResume = document.getElementById('btn-pause-resume');
    }

    addEventListeners() {
        // Setup Controls
        document.getElementById('btn-add-interval').addEventListener('click', () => this.addInterval());
        document.getElementById('btn-rounds-minus').addEventListener('click', () => this.changeRounds(-1));
        document.getElementById('btn-rounds-plus').addEventListener('click', () => this.changeRounds(1));
        document.getElementById('btn-start-setup').addEventListener('click', () => this.startTimer());
        document.getElementById('btn-reset-settings').addEventListener('click', () => this.resetSettings());
        
        this.soundToggle.addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
            this.soundToggleTimer.checked = e.target.checked;
            this.saveSettings();
        });

        this.soundTypeSelect.addEventListener('change', (e) => {
            this.soundType = e.target.value;
            this.playBeep(600, 0.1, this.soundType); // Preview sound
            this.saveSettings();
        });

        // Timer Controls
        this.btnPauseResume.addEventListener('click', () => this.togglePause());
        document.getElementById('btn-restart').addEventListener('click', () => this.resetTimer());
        
        this.soundToggleTimer.addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
            this.soundToggle.checked = e.target.checked;
            this.saveSettings();
        });
    }

    renderIntervals() {
        this.intervalsList.innerHTML = '';
        this.intervals.forEach((interval, index) => {
            const el = document.createElement('div');
            el.className = 'interval-item';
            el.draggable = true; // Enable dragging
            el.dataset.index = index;
            
            el.innerHTML = `
                <span class="drag-handle" style="cursor: grab;">≡</span>
                <input type="text" class="interval-name" value="${interval.name}" data-index="${index}">
                <input type="color" class="color-picker" value="${interval.color}" data-index="${index}">
                <div class="time-input-group">
                    <button class="btn icon" onclick="timerApp.changeDuration(${index}, -1)">-</button>
                    <span>${this.formatTime(interval.duration)}</span>
                    <button class="btn icon" onclick="timerApp.changeDuration(${index}, 1)">+</button>
                </div>
                <button class="btn icon red" onclick="timerApp.removeInterval(${index})">×</button>
            `;
            
            // Add event listeners for inputs
            const nameInput = el.querySelector('.interval-name');
            nameInput.addEventListener('change', (e) => this.updateInterval(index, { name: e.target.value }));
            
            const colorInput = el.querySelector('.color-picker');
            colorInput.addEventListener('change', (e) => this.updateInterval(index, { color: e.target.value }));

            // Drag and Drop Events
            el.addEventListener('dragstart', (e) => this.handleDragStart(e, index));
            el.addEventListener('dragover', (e) => this.handleDragOver(e));
            el.addEventListener('drop', (e) => this.handleDrop(e, index));
            el.addEventListener('dragenter', (e) => e.preventDefault());

            // Touch Events for Mobile
            const handle = el.querySelector('.drag-handle');
            handle.addEventListener('touchstart', (e) => this.handleTouchStart(e, index), {passive: false});
            handle.addEventListener('touchmove', (e) => this.handleTouchMove(e), {passive: false});
            handle.addEventListener('touchend', (e) => this.handleTouchEnd(e), {passive: false});

            this.intervalsList.appendChild(el);
        });
    }

    // Drag and Drop Handlers
    handleDragStart(e, index) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index);
        e.target.style.opacity = '0.5';
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    handleDrop(e, targetIndex) {
        e.preventDefault();
        const sourceIndex = parseInt(e.dataTransfer.getData('text/plain'));
        
        if (sourceIndex !== targetIndex) {
            // Move element in array
            const itemToMove = this.intervals[sourceIndex];
            this.intervals.splice(sourceIndex, 1);
            this.intervals.splice(targetIndex, 0, itemToMove);
            
            this.renderIntervals();
            this.saveSettings();
        }
    }

    // Touch Handlers
    handleTouchStart(e, index) {
        e.preventDefault(); // Prevent scrolling while dragging
        this.draggedItemIndex = index;
        this.touchDragItem = e.target.closest('.interval-item');
        this.touchDragItem.style.opacity = '0.5';
        this.touchDragItem.style.border = '2px dashed #333';
    }

    handleTouchMove(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        
        // Visual feedback for potential drop target
        document.querySelectorAll('.interval-item').forEach(item => {
            item.style.transform = 'none';
        });

        if (target) {
            const closestItem = target.closest('.interval-item');
            if (closestItem && closestItem !== this.touchDragItem) {
                closestItem.style.transform = 'scale(1.02)';
            }
        }
    }

    handleTouchEnd(e) {
        if (this.touchDragItem) {
            this.touchDragItem.style.opacity = '1';
            this.touchDragItem.style.border = 'none';
        }
        
        // Reset transforms
        document.querySelectorAll('.interval-item').forEach(item => {
            item.style.transform = 'none';
        });

        const touch = e.changedTouches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        
        if (target) {
            const closestItem = target.closest('.interval-item');
            if (closestItem) {
                const targetIndex = parseInt(closestItem.dataset.index);
                
                if (!isNaN(targetIndex) && this.draggedItemIndex !== null && this.draggedItemIndex !== targetIndex) {
                    // Reorder
                    const itemToMove = this.intervals[this.draggedItemIndex];
                    this.intervals.splice(this.draggedItemIndex, 1);
                    this.intervals.splice(targetIndex, 0, itemToMove);
                    
                    this.renderIntervals();
                    this.saveSettings();
                }
            }
        }
        
        this.draggedItemIndex = null;
        this.touchDragItem = null;
    }

    randomColor() {
        const letters = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }

    addInterval() {
        this.intervals.push({
            id: Date.now(),
            name: 'New Interval',
            duration: 30,
            color: this.randomColor() // Default to random color
        });
        this.renderIntervals();
        this.saveSettings();
    }

    removeInterval(index) {
        if (this.intervals.length > 1) {
            this.intervals.splice(index, 1);
            this.renderIntervals();
            this.saveSettings();
        }
    }

    updateInterval(index, updates) {
        this.intervals[index] = { ...this.intervals[index], ...updates };
        this.saveSettings();
    }

    changeDuration(index, delta) {
        const newDuration = Math.max(5, this.intervals[index].duration + delta);
        this.intervals[index].duration = newDuration;
        this.renderIntervals();
        this.saveSettings();
    }

    changeRounds(delta) {
        this.rounds = Math.max(1, this.rounds + delta);
        this.updateRoundsDisplay();
        this.saveSettings();
    }

    updateRoundsDisplay() {
        this.roundsDisplay.textContent = this.rounds;
    }

    // Settings Management
    saveSettings() {
        const settings = {
            intervals: this.intervals,
            rounds: this.rounds,
            soundEnabled: this.soundEnabled,
            soundType: this.soundType
        };
        localStorage.setItem('workoutTimerSettings', JSON.stringify(settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('workoutTimerSettings');
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                if (settings.intervals) this.intervals = settings.intervals;
                if (settings.rounds) this.rounds = settings.rounds;
                if (typeof settings.soundEnabled !== 'undefined') this.soundEnabled = settings.soundEnabled;
                if (settings.soundType) this.soundType = settings.soundType;
            } catch (e) {
                console.error('Failed to load settings', e);
            }
        }
    }

    resetSettings() {
            this.intervals = [
                { id: 1, name: 'Rest', duration: 5, color: '#b8ff9f' },
                { id: 2, name: 'Workout', duration: 30, color: '#EDA33B' }
            ];
            this.rounds = 15;
            this.soundEnabled = true;
            this.soundType = 'square';
            
            this.saveSettings();
            this.renderIntervals();
            this.updateRoundsDisplay();
            this.updateSoundControls();
    }

    updateSoundControls() {
        this.soundToggle.checked = this.soundEnabled;
        this.soundToggleTimer.checked = this.soundEnabled;
        this.soundTypeSelect.value = this.soundType;
    }

    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    // Timer Logic
    startTimer() {
        if (this.intervals.length === 0) return;
        
        // Ensure AudioContext is ready
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        this.currentRound = 1;
        this.currentIntervalIndex = 0;
        this.setupScreen.classList.remove('active');
        this.timerScreen.classList.add('active');
        
        this.startInterval();
    }

    startInterval() {
        const interval = this.intervals[this.currentIntervalIndex];
        this.timeRemaining = interval.duration;
        this.updateTimerDisplay();
        this.updateBackgroundColor(interval.color);
        
        this.isRunning = true;
        this.btnPauseResume.textContent = 'Pause';
        
        this.timerIntervalId = setInterval(() => this.tick(), 1000);
    }

    tick() {
        this.timeRemaining--;
        
        if (this.timeRemaining < 0) {
            this.nextInterval();
            return;
        }

        this.updateTimerDisplay();

        // Sound logic
        if (this.soundEnabled) {
            if (this.timeRemaining > 0 && this.timeRemaining <= 3) {
                this.playBeep(600, 0.1, this.soundType); // Short beep
            } else if (this.timeRemaining === 0) {
                this.playBeep(1200, 0.3, this.soundType); // High pitch end beep
                // Instant transition: wait a tiny bit to let the beep start, then switch
                // Actually, to be truly instant, we should switch now. 
                // But we want to show 0 for a split second or just switch?
                // If we switch now, we skip the "0" second.
                // Let's trigger next interval immediately.
                setTimeout(() => this.nextInterval(), 100); 
                // Wait 500ms so "0" flashes briefly and beep plays, then switch. 
                // This reduces the 1s delay to 0.5s.
                // Or if they want "instant", maybe 0 delay?
                // Let's try 0 delay but then 0 is skipped. 
                // User said "too big delay", implying they don't want to wait on 0.
                // I will make it switch immediately after a very short delay to allow the UI to paint "0".
            }
        } else if (this.timeRemaining === 0) {
             setTimeout(() => this.nextInterval(), 200);
        }
    }

    nextInterval() {
        clearInterval(this.timerIntervalId);
        
        this.currentIntervalIndex++;
        
        if (this.currentIntervalIndex >= this.intervals.length) {
            // End of round
            this.currentIntervalIndex = 0;
            this.currentRound++;
            
            if (this.currentRound > this.rounds) {
                this.finishWorkout();
                return;
            }
        }
        
        this.startInterval();
    }

    togglePause() {
        if (this.isRunning) {
            clearInterval(this.timerIntervalId);
            this.isRunning = false;
            this.btnPauseResume.textContent = 'Resume';
        } else {
            this.timerIntervalId = setInterval(() => this.tick(), 1000);
            this.isRunning = true;
            this.btnPauseResume.textContent = 'Pause';
        }
    }

    resetTimer() {
        clearInterval(this.timerIntervalId);
        this.timerScreen.classList.remove('active');
        this.setupScreen.classList.add('active');
        document.body.style.backgroundColor = '#b8ff9f'; // Reset to default
    }

    finishWorkout() {
        clearInterval(this.timerIntervalId);
        this.resetTimer();
    }

    updateTimerDisplay() {
        const interval = this.intervals[this.currentIntervalIndex];
        this.timerIntervalName.textContent = interval.name;
        this.timerDisplay.textContent = this.formatTime(this.timeRemaining);
        this.timerRounds.textContent = `ROUND ${this.currentRound}/${this.rounds}`;
    }

    updateBackgroundColor(color) {
        document.body.style.backgroundColor = color;
    }

    playBeep(frequency, duration, type = 'sine') {
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        const t = this.audioCtx.currentTime;
        
        // Increased volume for all sounds
        if (['sine', 'square', 'sawtooth', 'triangle'].includes(type)) {
            const oscillator = this.audioCtx.createOscillator();
            oscillator.type = type;
            oscillator.frequency.value = frequency;
            
            const gainNode = this.audioCtx.createGain();
            // Boost volume significantly
            gainNode.gain.setValueAtTime(2.0, t);
            gainNode.gain.exponentialRampToValueAtTime(0.001, t + duration);

            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);

            oscillator.start(t);
            oscillator.stop(t + duration);
        } else if (type === 'arcade') {
            // Arpeggio
            const oscillator = this.audioCtx.createOscillator();
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(frequency, t);
            oscillator.frequency.setValueAtTime(frequency * 1.5, t + 0.1);
            oscillator.frequency.setValueAtTime(frequency * 2, t + 0.2);

            const gainNode = this.audioCtx.createGain();
            gainNode.gain.setValueAtTime(1.5, t);
            gainNode.gain.linearRampToValueAtTime(0, t + 0.3);

            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);

            oscillator.start(t);
            oscillator.stop(t + 0.3);
        } else if (type === 'bell') {
            // Bell-like sound (sine with harmonics)
            const fund = frequency;
            const ratios = [1, 2, 3, 4.2];
            // Much louder gains
            const gains = [2.0, 1.0, 0.5, 0.2];
            
            ratios.forEach((ratio, i) => {
                const osc = this.audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.value = fund * ratio;
                
                const g = this.audioCtx.createGain();
                g.gain.setValueAtTime(gains[i], t);
                g.gain.exponentialRampToValueAtTime(0.001, t + duration * 2); 
                
                osc.connect(g);
                g.connect(this.masterGain);
                
                osc.start(t);
                osc.stop(t + duration * 2);
            });
        } else if (type === 'laser') {
            // Laser sweep
            const oscillator = this.audioCtx.createOscillator();
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(frequency * 2, t);
            oscillator.frequency.exponentialRampToValueAtTime(frequency / 2, t + duration);

            const gainNode = this.audioCtx.createGain();
            gainNode.gain.setValueAtTime(1.5, t);
            gainNode.gain.exponentialRampToValueAtTime(0.001, t + duration);

            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);

            oscillator.start(t);
            oscillator.stop(t + duration);
        }
    }
}

const timerApp = new IntervalTimer();
window.timerApp = timerApp;
