// ==========================================================================
// Application State & DOM Selectors
// ==========================================================================
let state = {
    unitSystem: 'metric', // 'metric' | 'imperial'
    gender: 'male',       // 'male' | 'female'
    age: 25,
    heightCm: 175,
    heightFt: 5,
    heightIn: 9,
    weightKg: 70,
    weightLbs: 154.3,
    activityLevel: 1.375,
    history: []
};

// DOM Elements
const unitMetricBtn = document.getElementById('unit-metric');
const unitImperialBtn = document.getElementById('unit-imperial');
const genderMaleBtn = document.getElementById('gender-male');
const genderFemaleBtn = document.getElementById('gender-female');

const inputAge = document.getElementById('input-age');
const ageMinusBtn = document.getElementById('age-minus');
const agePlusBtn = document.getElementById('age-plus');

const inputHeight = document.getElementById('input-height');
const sliderHeight = document.getElementById('slider-height');
const heightUnitLabel = document.getElementById('height-unit-label');
const heightSliderWrapper = document.getElementById('height-slider-wrapper');
const imperialHeightBox = document.getElementById('imperial-height-box');
const inputHeightFt = document.getElementById('input-height-ft');
const inputHeightIn = document.getElementById('input-height-in');

const inputWeight = document.getElementById('input-weight');
const sliderWeight = document.getElementById('slider-weight');
const weightUnitLabel = document.getElementById('weight-unit-label');

const inputActivity = document.getElementById('input-activity');
const saveReadingBtn = document.getElementById('save-reading-btn');
const clearAllBtn = document.getElementById('clear-all-btn');

// Output DOM Elements
const bmiDisplay = document.getElementById('bmi-display');
const bmiStatus = document.getElementById('bmi-status');
const statusDetailedText = document.getElementById('status-detailed-text');
const bmiAdvice = document.getElementById('bmi-advice');
const healthyRangeDisplay = document.getElementById('healthy-range-display');
const bmrDisplay = document.getElementById('bmr-display');
const tdeeDisplay = document.getElementById('tdee-display');
const needle = document.getElementById('gauge-needle');
const historyLogTbody = document.getElementById('history-log-tbody');

// Chart instance
let historyChart = null;

// ==========================================================================
// Initialization & Event Binding
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    loadHistoryFromStorage();
    setupEventListeners();
    updateUI();
});

function setupEventListeners() {
    // Unit system toggles
    unitMetricBtn.addEventListener('click', () => setUnitSystem('metric'));
    unitImperialBtn.addEventListener('click', () => setUnitSystem('imperial'));

    // Gender toggles
    genderMaleBtn.addEventListener('click', () => setGender('male'));
    genderFemaleBtn.addEventListener('click', () => setGender('female'));

    // Age stepper
    inputAge.addEventListener('change', (e) => {
        validateAndSetAge(parseInt(e.target.value));
    });
    ageMinusBtn.addEventListener('click', () => validateAndSetAge(state.age - 1));
    agePlusBtn.addEventListener('click', () => validateAndSetAge(state.age + 1));

    // Height change listeners
    inputHeight.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) || 0;
        state.heightCm = val;
        sliderHeight.value = val;
        calculateAndSyncImperialHeight();
        calculateMetrics();
    });
    sliderHeight.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.heightCm = val;
        inputHeight.value = val;
        calculateAndSyncImperialHeight();
        calculateMetrics();
    });
    inputHeightFt.addEventListener('input', handleImperialHeightChange);
    inputHeightIn.addEventListener('input', handleImperialHeightChange);

    // Weight change listeners
    inputWeight.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) || 0;
        if (state.unitSystem === 'metric') {
            state.weightKg = val;
            sliderWeight.value = val;
            state.weightLbs = kgToLbs(val);
        } else {
            state.weightLbs = val;
            sliderWeight.value = val;
            state.weightKg = lbsToKg(val);
        }
        calculateMetrics();
    });
    sliderWeight.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (state.unitSystem === 'metric') {
            state.weightKg = val;
            inputWeight.value = val;
            state.weightLbs = kgToLbs(val);
        } else {
            state.weightLbs = val;
            inputWeight.value = val.toFixed(1);
            state.weightKg = lbsToKg(val);
        }
        calculateMetrics();
    });

    // Activity level dropdown
    inputActivity.addEventListener('change', (e) => {
        state.activityLevel = parseFloat(e.target.value);
        calculateMetrics();
    });

    // Log & persistence buttons
    saveReadingBtn.addEventListener('click', saveHealthRecord);
    clearAllBtn.addEventListener('click', clearAllRecords);
}

// ==========================================================================
// Unit Conversions & Metric calculations
// ==========================================================================
function lbsToKg(lbs) { return lbs / 2.20462; }
function kgToLbs(kg) { return kg * 2.20462; }
function cmToInches(cm) { return cm * 0.393701; }
function inchesToCm(inches) { return inches * 2.54; }

function calculateAndSyncImperialHeight() {
    const totalInches = cmToInches(state.heightCm);
    state.heightFt = Math.floor(totalInches / 12);
    state.heightIn = Math.round(totalInches % 12);
    if (state.heightIn === 12) {
        state.heightFt += 1;
        state.heightIn = 0;
    }
    inputHeightFt.value = state.heightFt;
    inputHeightIn.value = state.heightIn;
}

function handleImperialHeightChange() {
    const ft = parseInt(inputHeightFt.value) || 0;
    const inch = parseInt(inputHeightIn.value) || 0;
    state.heightFt = ft;
    state.heightIn = inch;
    const totalIn = (ft * 12) + inch;
    state.heightCm = inchesToCm(totalIn);
    inputHeight.value = Math.round(state.heightCm);
    sliderHeight.value = Math.round(state.heightCm);
    calculateMetrics();
}

// ==========================================================================
// Core States Logic (Gender, Units, Age)
// ==========================================================================
function setUnitSystem(system) {
    state.unitSystem = system;
    if (system === 'metric') {
        unitMetricBtn.classList.add('active');
        unitImperialBtn.classList.remove('active');
        
        // Setup metric range limits & values
        heightUnitLabel.textContent = 'cm';
        weightUnitLabel.textContent = 'kg';
        
        heightSliderWrapper.classList.remove('hidden');
        inputHeight.parentElement.classList.remove('hidden');
        imperialHeightBox.classList.add('hidden');
        
        sliderWeight.min = 10;
        sliderWeight.max = 250;
        sliderWeight.step = 0.5;
        sliderWeight.value = state.weightKg.toFixed(1);
        inputWeight.value = state.weightKg.toFixed(1);
    } else {
        unitMetricBtn.classList.remove('active');
        unitImperialBtn.classList.add('active');
        
        // Setup imperial range limits & values
        heightUnitLabel.textContent = '';
        weightUnitLabel.textContent = 'lbs';
        
        heightSliderWrapper.classList.add('hidden');
        inputHeight.parentElement.classList.add('hidden');
        imperialHeightBox.classList.remove('hidden');
        
        calculateAndSyncImperialHeight();
        
        sliderWeight.min = 20;
        sliderWeight.max = 550;
        sliderWeight.step = 1;
        sliderWeight.value = Math.round(state.weightLbs);
        inputWeight.value = Math.round(state.weightLbs);
    }
    calculateMetrics();
}

function setGender(gender) {
    state.gender = gender;
    if (gender === 'male') {
        genderMaleBtn.classList.add('active');
        genderFemaleBtn.classList.remove('active');
    } else {
        genderMaleBtn.classList.remove('active');
        genderFemaleBtn.classList.add('active');
    }
    calculateMetrics();
}

function validateAndSetAge(newAge) {
    if (isNaN(newAge) || newAge < 2) newAge = 2;
    if (newAge > 120) newAge = 120;
    state.age = newAge;
    inputAge.value = newAge;
    calculateMetrics();
}

// ==========================================================================
// Math / Calculators (BMI, BMR, Caloric TDEE)
// ==========================================================================
function calculateMetrics() {
    let bmi = 0;
    let bmr = 0;
    let tdee = 0;
    
    // BMI Calculations
    if (state.unitSystem === 'metric') {
        const heightMeters = state.heightCm / 100;
        if (heightMeters > 0) {
            bmi = state.weightKg / (heightMeters * heightMeters);
        }
    } else {
        const totalHeightInches = (state.heightFt * 12) + state.heightIn;
        if (totalHeightInches > 0) {
            bmi = (state.weightLbs / (totalHeightInches * totalHeightInches)) * 703;
        }
    }
    
    // BMR Mifflin-St Jeor Formula (Uses Metric Inputs)
    // Male: 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) + 5
    // Female: 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) - 161
    const weightVal = state.weightKg;
    const heightVal = state.heightCm;
    
    if (state.gender === 'male') {
        bmr = (10 * weightVal) + (6.25 * heightVal) - (5 * state.age) + 5;
    } else {
        bmr = (10 * weightVal) + (6.25 * heightVal) - (5 * state.age) - 161;
    }
    
    tdee = bmr * state.activityLevel;
    
    updateCalculationUI(bmi, bmr, tdee);
}

// ==========================================================================
// UI Rendering & Animations
// ==========================================================================
function updateCalculationUI(bmi, bmr, tdee) {
    // 1. BMI Value
    const roundedBMI = isFinite(bmi) && bmi > 0 ? parseFloat(bmi.toFixed(1)) : 0;
    bmiDisplay.textContent = roundedBMI;
    
    // 2. BMI Class Selection & Details
    let statusClass = 'normal';
    let statusText = 'Healthy Weight';
    let advice = 'You are in great shape! Maintaining a healthy weight reduces the risk of cardiovascular diseases.';
    
    if (roundedBMI < 18.5) {
        statusClass = 'underweight';
        statusText = 'Underweight';
        advice = 'A BMI below 18.5 indicates that your body weight is lower than normal. Consider consulting a nutritionist.';
    } else if (roundedBMI >= 18.5 && roundedBMI < 25) {
        statusClass = 'normal';
        statusText = 'Normal Weight';
        advice = 'Excellent! You are in a healthy BMI range. Keep up your active lifestyle and balanced diet.';
    } else if (roundedBMI >= 25 && roundedBMI < 30) {
        statusClass = 'overweight';
        statusText = 'Overweight';
        advice = 'A BMI between 25 and 29.9 is classified as overweight. Increasing physical activity can help balance your weight.';
    } else if (roundedBMI >= 30) {
        statusClass = 'obese';
        statusText = 'Obese';
        advice = 'A BMI above 30 indicates obesity. We highly recommend consulting a healthcare provider for fitness guidance.';
    }
    
    // Apply dynamic classes for status visual markers
    bmiStatus.className = `bmi-status-label ${statusClass}`;
    bmiStatus.textContent = statusText;
    statusDetailedText.className = 'status-text';
    statusDetailedText.textContent = statusText;
    bmiAdvice.textContent = advice;
    
    // 3. Healthy Weight Range calculation
    const heightInMeters = state.heightCm / 100;
    const minHealthyKg = 18.5 * (heightInMeters * heightInMeters);
    const maxHealthyKg = 24.9 * (heightInMeters * heightInMeters);
    
    if (state.unitSystem === 'metric') {
        healthyRangeDisplay.textContent = `${minHealthyKg.toFixed(1)} kg - ${maxHealthyKg.toFixed(1)} kg`;
    } else {
        const minHealthyLbs = kgToLbs(minHealthyKg);
        const maxHealthyLbs = kgToLbs(maxHealthyKg);
        healthyRangeDisplay.textContent = `${Math.round(minHealthyLbs)} lbs - ${Math.round(maxHealthyLbs)} lbs`;
    }
    
    // 4. BMR & TDEE updates
    const roundedBMR = isNaN(bmr) ? 0 : Math.round(bmr);
    const roundedTDEE = isNaN(tdee) ? 0 : Math.round(tdee);
    bmrDisplay.textContent = roundedBMR.toLocaleString();
    tdeeDisplay.textContent = roundedTDEE.toLocaleString();
    
    // 5. Gauge Needle Rotation
    // Range of gauge: -90 degrees (10 BMI) to +90 degrees (40 BMI)
    let degrees = -90;
    if (roundedBMI <= 10) {
        degrees = -90;
    } else if (roundedBMI >= 40) {
        degrees = 90;
    } else {
        // Interpolation
        const ratio = (roundedBMI - 10) / 30; // 30 is the span from 10 to 40
        degrees = (ratio * 180) - 90;
    }
    needle.style.transform = `rotate(${degrees}deg)`;
}

function updateUI() {
    // Make sure unit systems are styled properly on initial loading
    setUnitSystem(state.unitSystem);
    setGender(state.gender);
    validateAndSetAge(state.age);
}

// ==========================================================================
// Local Storage History Tracking & Rendering
// ==========================================================================
function loadHistoryFromStorage() {
    const rawHistory = localStorage.getItem('biometrics_history');
    if (rawHistory) {
        try {
            state.history = JSON.parse(rawHistory);
        } catch (e) {
            state.history = [];
        }
    }
    renderHistory();
}

function saveHealthRecord() {
    // Current variables
    const heightStr = state.unitSystem === 'metric' ? 
        `${Math.round(state.heightCm)} cm` : 
        `${state.heightFt}'${state.heightIn}"`;
        
    const weightVal = state.unitSystem === 'metric' ? state.weightKg : state.weightLbs;
    const weightStr = state.unitSystem === 'metric' ? 
        `${weightVal.toFixed(1)} kg` : 
        `${Math.round(weightVal)} lbs`;
        
    const heightMeters = state.heightCm / 100;
    const bmiVal = parseFloat((state.weightKg / (heightMeters * heightMeters)).toFixed(1));
    
    const bmrVal = state.gender === 'male' ? 
        (10 * state.weightKg) + (6.25 * state.heightCm) - (5 * state.age) + 5 : 
        (10 * state.weightKg) + (6.25 * state.heightCm) - (5 * state.age) - 161;
        
    const timestamp = new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    const record = {
        id: Date.now().toString(),
        date: timestamp,
        heightText: heightStr,
        weightText: weightStr,
        weightVal: parseFloat(weightVal.toFixed(1)),
        unit: state.unitSystem === 'metric' ? 'kg' : 'lbs',
        bmi: bmiVal,
        bmr: Math.round(bmrVal)
    };
    
    state.history.unshift(record);
    // Limit to last 20 entries
    if (state.history.length > 20) {
        state.history.pop();
    }
    
    localStorage.setItem('biometrics_history', JSON.stringify(state.history));
    renderHistory();
}

function deleteRecord(id) {
    state.history = state.history.filter(item => item.id !== id);
    localStorage.setItem('biometrics_history', JSON.stringify(state.history));
    renderHistory();
}

function clearAllRecords() {
    if (confirm('Are you sure you want to delete all historical logs? This action is irreversible.')) {
        state.history = [];
        localStorage.removeItem('biometrics_history');
        renderHistory();
    }
}

function renderHistory() {
    renderHistoryTable();
    updateHistoryChart();
}

function renderHistoryTable() {
    historyLogTbody.innerHTML = '';
    
    if (state.history.length === 0) {
        const emptyRow = document.createElement('tr');
        emptyRow.className = 'empty-row';
        emptyRow.innerHTML = `<td colspan="6">No health records logged yet. Use the button above to record metrics.</td>`;
        historyLogTbody.appendChild(emptyRow);
        return;
    }
    
    state.history.forEach(item => {
        const row = document.createElement('tr');
        
        let badgeClass = 'normal';
        if (item.bmi < 18.5) badgeClass = 'underweight';
        else if (item.bmi >= 25 && item.bmi < 30) badgeClass = 'overweight';
        else if (item.bmi >= 30) badgeClass = 'obese';
        
        row.innerHTML = `
            <td>${item.date}</td>
            <td>${item.heightText}</td>
            <td>${item.weightText}</td>
            <td><span class="bmi-badge ${badgeClass}">${item.bmi}</span></td>
            <td>${item.bmr.toLocaleString()} kcal</td>
            <td>
                <button class="delete-entry-btn" data-id="${item.id}" title="Delete Record">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        historyLogTbody.appendChild(row);
    });
    
    // Add delete events
    const deleteBtns = historyLogTbody.querySelectorAll('.delete-entry-btn');
    deleteBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            deleteRecord(id);
        });
    });
}

// ==========================================================================
// Chart.js Visualization logic
// ==========================================================================
function updateHistoryChart() {
    const chartContext = document.getElementById('historyChart').getContext('2d');
    
    if (state.history.length === 0) {
        if (historyChart) {
            historyChart.destroy();
            historyChart = null;
        }
        return;
    }
    
    // Reverse historical log data to show chronological order left-to-right
    const chronologicalData = [...state.history].reverse();
    
    const labels = chronologicalData.map(item => item.date);
    const weightDataset = chronologicalData.map(item => item.weightVal);
    const bmiDataset = chronologicalData.map(item => item.bmi);
    
    const weightLabel = state.unitSystem === 'metric' ? 'Weight (kg)' : 'Weight (lbs)';
    
    if (historyChart) {
        // Update data in existing chart
        historyChart.data.labels = labels;
        historyChart.data.datasets[0].label = weightLabel;
        historyChart.data.datasets[0].data = weightDataset;
        historyChart.data.datasets[1].data = bmiDataset;
        historyChart.update();
    } else {
        // Initialize new Chart.js instance
        historyChart = new Chart(chartContext, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: weightLabel,
                        data: weightDataset,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.08)',
                        borderWidth: 3,
                        pointBackgroundColor: '#10b981',
                        pointBorderColor: '#ffffff',
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        tension: 0.35,
                        yAxisID: 'y'
                    },
                    {
                        label: 'BMI Score',
                        data: bmiDataset,
                        borderColor: '#0ea5e9',
                        backgroundColor: 'rgba(14, 165, 233, 0.05)',
                        borderWidth: 2,
                        pointBackgroundColor: '#0ea5e9',
                        pointBorderColor: '#ffffff',
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        borderDash: [5, 5],
                        tension: 0.35,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#94a3b8',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                size: 11,
                                weight: '600'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.95)',
                        titleFont: {
                            family: "'Plus Jakarta Sans', sans-serif",
                            weight: '700'
                        },
                        bodyFont: {
                            family: "'Plus Jakarta Sans', sans-serif"
                        },
                        borderColor: 'rgba(255, 255, 255, 0.08)',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.03)'
                        },
                        ticks: {
                            color: '#64748b',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                size: 9
                            }
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        grid: {
                            color: 'rgba(255, 255, 255, 0.04)'
                        },
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif"
                            }
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: {
                            drawOnChartArea: false // prevent grid line overlap
                        },
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif"
                            }
                        }
                    }
                }
            }
        });
    }
}
