class FarmGame {
    constructor() {
        this.selectedParcel = null;
        this.waterAllocations = {};
        this.init();
    }

    async init() {
        await this.loadGameState();
        this.renderFarmMap();
        this.setupEventListeners();
        this.updateControls();
        this.addLog('Game started! Click "View Satellite Image" to see NASA data.');
    }

    async loadGameState() {
        try {
            const response = await fetch('/api/game-state');
            this.gameState = await response.json();
            this.updateUI();
            this.updateNASAStatus();
        } catch (error) {
            console.error('Failed to load game state:', error);
            this.addLog('Error loading game state. Please refresh the page.');
        }
    }

    updateNASAStatus() {
        const nasaStatus = document.getElementById('nasa-status');
        if (!nasaStatus || !this.gameState.nasa_data) return;

        const nasaData = this.gameState.nasa_data;
        
        let statusHTML = '';
        if (nasaData.status === 'connected') {
            statusHTML = `
                <div class="text-success">
                    <strong>✅ Connected to NASA</strong>
                    <br><small>${nasaData.service}</small>
                    <br><small>${nasaData.message}</small>
                </div>
            `;
        } else {
            statusHTML = `
                <div class="text-warning">
                    <strong>🌍 Using NASA Patterns</strong>
                    <br><small>${nasaData.message}</small>
                </div>
            `;
        }

        nasaStatus.innerHTML = statusHTML;
    }

    async loadSatelliteImage() {
        const satelliteView = document.getElementById('satellite-view');
        const satelliteInfo = document.getElementById('satellite-info');

        if (!satelliteView) return;

        // Show loading state with progress indication
        satelliteView.innerHTML = `
            <div class="text-center">
                <div class="spinner-border text-primary mb-2" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="text-muted mb-1">Downloading NASA satellite image...</p>
                <div class="progress" style="height: 6px;">
                    <div class="progress-bar progress-bar-striped progress-bar-animated" 
                         style="width: 0%"></div>
                </div>
                <small class="text-muted">This may take a moment - downloading from NASA servers</small>
            </div>
        `;

        const progressBar = satelliteView.querySelector('.progress-bar');
        
        try {
            const response = await fetch('/api/nasa/satellite-image');
            const data = await response.json();

            if (data.success && data.image_url) {
                // Update progress
                progressBar.style.width = '50%';
                
                // Create image element with better loading handling
                const img = new Image();
                img.src = data.image_url;
                img.alt = 'NASA Satellite Image';
                img.style.maxWidth = '100%';
                img.style.border = '2px solid #0b3d91';
                img.style.borderRadius = '8px';
                img.style.display = 'none'; // Hide until fully loaded
                
                // Show loading progress
                img.onloadstart = () => {
                    progressBar.style.width = '75%';
                };
                
                img.onload = () => {
                    progressBar.style.width = '100%';
                    
                    // Brief pause to show completion
                    setTimeout(() => {
                        satelliteView.innerHTML = '';
                        satelliteView.appendChild(img);
                        img.style.display = 'block';
                        
                        satelliteInfo.textContent = `Source: ${data.source} - ${new Date().toLocaleTimeString()}`;
                        if (data.educational_note) {
                            satelliteInfo.innerHTML += `<br><small class="text-info">${data.educational_note}</small>`;
                        }
                        this.addLog('NASA satellite imagery loaded successfully');
                    }, 500);
                };
                
                img.onerror = () => {
                    this.showSatelliteError('Failed to load satellite image. The NASA server may be busy.');
                };
                
                // Add timeout for image loading
                setTimeout(() => {
                    if (!img.complete) {
                        this.showSatelliteError('Image taking longer than expected. Still loading...');
                    }
                }, 10000); // 10 second timeout
                
            } else {
                throw new Error(data.error || 'No image URL received');
            }
        } catch (error) {
            console.error('Failed to load satellite image:', error);
            this.showSatelliteError('Unable to load NASA imagery at this time.');
        }
    }

    showSatelliteError(message) {
        const satelliteView = document.getElementById('satellite-view');
        const satelliteInfo = document.getElementById('satellite-info');
        
        satelliteView.innerHTML = `
            <div class="alert alert-warning">
                <h6>🛰️ NASA Satellite View</h6>
                <p class="mb-2">${message}</p>
                <div class="mt-3">
                    <strong>How NASA Helps Farmers:</strong>
                    <ul class="small mb-2">
                        <li>Satellites monitor crop health daily</li>
                        <li>NDVI data helps optimize irrigation</li>
                        <li>Soil moisture tracking prevents waste</li>
                        <li>Weather patterns inform planting decisions</li>
                    </ul>
                </div>
                <button class="btn btn-sm btn-outline-primary" onclick="game.loadSatelliteImage()">
                    Try Again
                </button>
            </div>
        `;
        
        satelliteInfo.textContent = 'NASA Earth Data - Educational Simulation';
        this.addLog('NASA satellite image load attempt failed');
    }

    showNASAInfo() {
        const nasaModal = new bootstrap.Modal(document.getElementById('nasaModal'));
        
        // Add educational content about image loading
        const modalContent = document.getElementById('nasa-modal-content');
        if (modalContent) {
            modalContent.innerHTML += `
                <div class="mt-3 alert alert-info">
                    <strong>About Satellite Imagery:</strong>
                    <ul class="mb-0">
                        <li>Images come from NASA's Earth Observing System</li>
                        <li>Data is processed and distributed globally</li>
                        <li>Large file sizes ensure high quality for analysis</li>
                        <li>Loading times vary based on server availability</li>
                    </ul>
                </div>
            `;
        }
        
        nasaModal.show();
    }

    renderFarmMap() {
        const svg = document.querySelector('#farm-map svg');
        if (!svg) return;
        
        svg.innerHTML = '';

        this.gameState.parcels.forEach(parcel => {
            this.createParcelElement(parcel, svg);
        });
    }

    createParcelElement(parcel, svg) {
        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        
        // Create parcel polygon
        const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        const points = parcel.coordinates.map(coord => coord.join(',')).join(' ');
        polygon.setAttribute("points", points);
        polygon.setAttribute("class", "farm-parcel");
        polygon.setAttribute("data-parcel-id", parcel.id);
        polygon.setAttribute("fill", this.getNDVIColor(parcel.ndvi));
        
        polygon.addEventListener('click', () => this.selectParcel(parcel.id));
        
        // Create label
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        const center = this.getPolygonCenter(parcel.coordinates);
        label.setAttribute("x", center.x);
        label.setAttribute("y", center.y);
        label.setAttribute("class", "parcel-label");
        label.textContent = `${parcel.name}\nNDVI: ${parcel.ndvi.toFixed(2)}`;
        
        group.appendChild(polygon);
        group.appendChild(label);
        svg.appendChild(group);
    }

    getNDVIColor(ndvi) {
        if (ndvi >= 0.7) return '#44ff44';
        if (ndvi >= 0.5) return '#aaff00';
        if (ndvi >= 0.3) return '#ffaa00';
        return '#ff4444';
    }

    getPolygonCenter(coordinates) {
        const x = coordinates.reduce((sum, coord) => sum + coord[0], 0) / coordinates.length;
        const y = coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length;
        return { x, y };
    }

    selectParcel(parcelId) {
        this.selectedParcel = parcelId;
        
        // Update visual selection
        document.querySelectorAll('.farm-parcel').forEach(p => {
            p.setAttribute('stroke', '#333');
            p.setAttribute('stroke-width', '2');
        });
        
        const selected = document.querySelector(`[data-parcel-id="${parcelId}"]`);
        if (selected) {
            selected.setAttribute('stroke', '#007bff');
            selected.setAttribute('stroke-width', '4');
        }
        
        this.updateControls();
        this.addLog(`Selected ${this.getParcelName(parcelId)} for irrigation`);
    }

    getParcelName(parcelId) {
        const parcel = this.gameState.parcels.find(p => p.id === parcelId);
        return parcel ? parcel.name : `Field ${parcelId}`;
    }

    updateControls() {
        const controls = document.getElementById('irrigation-controls');
        const advanceBtn = document.getElementById('advance-week');
        
        if (this.selectedParcel) {
            const parcel = this.gameState.parcels.find(p => p.id === this.selectedParcel);
            const currentWater = this.waterAllocations[this.selectedParcel] || 0;
            const remainingWater = this.gameState.water_credits - this.getTotalAllocatedWater() + currentWater;
            
            controls.innerHTML = `
                <h6>${parcel.name}</h6>
                <p><strong>Crop:</strong> ${parcel.crop_type}</p>
                <p><strong>Soil:</strong> ${parcel.soil_type}</p>
                <p><strong>Current NDVI:</strong> ${parcel.ndvi.toFixed(2)}</p>
                <div class="water-control">
                    <label>Water Allocation: <span id="water-amount">${currentWater}</span></label>
                    <input type="range" class="form-range" min="0" max="${Math.min(50, remainingWater)}" 
                           value="${currentWater}" 
                           oninput="game.updateWaterAllocation(${this.selectedParcel}, this.value)">
                    <small class="text-muted">Remaining water: ${remainingWater}</small>
                </div>
            `;
        } else {
            controls.innerHTML = `
                <p>Click on a field to irrigate it</p>
                <div class="alert alert-info">
                    <strong>🌱 NASA Farming Tip:</strong>
                    <ul class="mb-0 mt-1">
                        <li>Real satellites monitor crop health daily</li>
                        <li>NASA data helps optimize water usage</li>
                        <li>Different crops need different water amounts</li>
                    </ul>
                </div>
            `;
        }
        
        // Enable/disable advance button
        advanceBtn.disabled = Object.keys(this.waterAllocations).length === 0;
    }

    getTotalAllocatedWater() {
        return Object.values(this.waterAllocations).reduce((sum, water) => sum + water, 0);
    }

    updateWaterAllocation(parcelId, amount) {
        const waterAmount = parseInt(amount);
        this.waterAllocations[parcelId] = waterAmount;
        
        // Update the displayed amount
        const waterAmountSpan = document.getElementById('water-amount');
        if (waterAmountSpan) {
            waterAmountSpan.textContent = waterAmount;
        }
        
        this.updateControls();
        this.addLog(`Allocated ${waterAmount} water to ${this.getParcelName(parcelId)}`);
    }

    async advanceWeek() {
        const advanceBtn = document.getElementById('advance-week');
        advanceBtn.disabled = true;
        advanceBtn.textContent = 'Processing...';
        
        try {
            const response = await fetch('/api/irrigate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ decisions: this.waterAllocations })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.gameState = result.new_state;
                this.waterAllocations = {};
                this.selectedParcel = null;
                this.updateUI();
                this.updateNASAStatus();
                this.addLog(result.message);
                if (result.nasa_note) {
                    this.addLog(result.nasa_note);
                }
                this.renderFarmMap();
                this.updateControls();
                
                // Show weather effects
                this.showWeatherEffects();
            } else {
                this.addLog(`Error: ${result.error}`);
                alert(result.error);
            }
        } catch (error) {
            console.error('Failed to advance week:', error);
            this.addLog('Network error. Please try again.');
        } finally {
            advanceBtn.disabled = false;
            advanceBtn.textContent = 'Advance Week';
        }
    }

    async showWeatherEffects() {
        const weather = this.gameState.weather;
        let weatherMessage = `Weather: ${weather.description}`;
        
        if (weather.events && weather.events.length > 0) {
            weatherMessage += ` (${weather.events.join(', ')})`;
        }
        
        this.addLog(weatherMessage);
        
        // Add NASA context for weather
        if (weather.events.includes('drought')) {
            this.addLog('🌍 NASA satellites can detect drought conditions from space');
        }
    }

    async restartGame() {
        if (confirm('Are you sure you want to restart? All progress will be lost.')) {
            try {
                const response = await fetch('/api/restart', { method: 'POST' });
                const result = await response.json();
                
                if (result.success) {
                    this.waterAllocations = {};
                    this.selectedParcel = null;
                    await this.loadGameState();
                    this.renderFarmMap();
                    this.updateControls();
                    this.addLog('Game restarted! Fresh NASA data loaded.');
                }
            } catch (error) {
                console.error('Failed to restart game:', error);
                this.addLog('Error restarting game. Please refresh the page.');
            }
        }
    }

    updateUI() {
        document.getElementById('current-week').textContent = this.gameState.week;
        document.getElementById('water-credits').textContent = this.gameState.water_credits;
        document.getElementById('money').textContent = this.gameState.money;
        document.getElementById('score').textContent = this.gameState.score;
        
        const weather = this.gameState.weather;
        let weatherHTML = `
            <strong>Season:</strong> ${weather.season}<br>
            <strong>Precipitation:</strong> ${weather.precipitation}mm<br>
            <strong>Temperature:</strong> ${weather.temperature}°C<br>
            <em>${weather.description}</em>
        `;
        
        if (weather.events && weather.events.length > 0) {
            weatherHTML += `<br><small class="text-warning"><strong>Special: ${weather.events.join(', ')}</strong></small>`;
        }
        
        document.getElementById('weather-info').innerHTML = weatherHTML;
    }

    addLog(message) {
        const log = document.getElementById('game-log');
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        
        const timestamp = new Date().toLocaleTimeString();
        entry.innerHTML = `<small class="text-muted">[${timestamp}]</small> ${message}`;
        
        log.appendChild(entry);
        log.scrollTop = log.scrollHeight;
        
        // Keep only last 20 log entries
        const entries = log.querySelectorAll('.log-entry');
        if (entries.length > 20) {
            entries[0].remove();
        }
    }

    setupEventListeners() {
        document.getElementById('advance-week').addEventListener('click', () => this.advanceWeek());
        document.getElementById('restart-game').addEventListener('click', () => this.restartGame());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'r' && e.ctrlKey) {
                e.preventDefault();
                this.restartGame();
            }
            if (e.key === 'n' && e.ctrlKey) {
                e.preventDefault();
                this.loadSatelliteImage();
            }
        });
    }
}

// Start the game when page loads
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new FarmGame();
});