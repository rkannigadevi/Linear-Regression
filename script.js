/**
 * Simple Linear Regression Application
 * Logic for calculations, data management, and visualization.
 */

// State
let dataPoints = [];
let chartInstance = null;
let regressionModel = { m: 0, b: 0 };

// DOM Elements
const inputX = document.getElementById('input-x');
const inputY = document.getElementById('input-y');
const btnAdd = document.getElementById('btn-add');
const btnSample = document.getElementById('btn-sample');
const btnReset = document.getElementById('btn-reset');
const tableBody = document.querySelector('#data-table tbody');
const countDisplay = document.getElementById('data-count');
const ctx = document.getElementById('regressionChart').getContext('2d');

const predX = document.getElementById('pred-x');
const btnPredict = document.getElementById('btn-predict');
const predResultBox = document.getElementById('prediction-result');
const predYVal = document.getElementById('pred-y-val');

// Calculation display elements
const dispMeanX = document.getElementById('calc-mean-x');
const dispMeanY = document.getElementById('calc-mean-y');
const dispSlope = document.getElementById('calc-slope');
const dispNumerator = document.getElementById('val-numerator');
const dispDenominator = document.getElementById('val-denominator');
const dispIntercept = document.getElementById('calc-intercept');
const dispFinalM = document.getElementById('final-m');
const dispFinalB = document.getElementById('final-b');

const metricMAE = document.getElementById('metric-mae');
const metricMSE = document.getElementById('metric-mse');
const metricRMSE = document.getElementById('metric-rmse');

// --- Initialization ---

function init() {
    initChart();
    renderTable();
    updateCalculations();
}

// --- Data Management ---

function addPoint() {
    const x = parseFloat(inputX.value);
    const y = parseFloat(inputY.value);

    if (isNaN(x) || isNaN(y)) {
        alert("Please enter valid numeric values for X and Y.");
        return;
    }

    dataPoints.push({ x, y });
    
    // Sort points by X for better line rendering (optional, but good for table)
    dataPoints.sort((a, b) => a.x - b.x);

    inputX.value = '';
    inputY.value = '';
    inputX.focus();

    updateUI();
}

function removePoint(index) {
    dataPoints.splice(index, 1);
    updateUI();
}

function loadSampleData() {
    // A simple linear-ish dataset
    dataPoints = [
        { x: 1, y: 2 },
        { x: 2, y: 3.8 },
        { x: 3, y: 6.1 },
        { x: 4, y: 7.9 },
        { x: 5, y: 9.8 },
        { x: 6, y: 12.2 }
    ];
    updateUI();
}

function resetApp() {
    dataPoints = [];
    predResultBox.classList.add('hidden');
    predX.value = '';
    updateUI();
}

function updateUI() {
    renderTable();
    updateCalculations();
    updateChart();
    updateCount();
}

function updateCount() {
    countDisplay.textContent = `(${dataPoints.length} points)`;
}

// --- Render Table ---

function renderTable() {
    tableBody.innerHTML = '';
    if (dataPoints.length === 0) {
        tableBody.innerHTML = '<tr class="empty-state"><td colspan="3">No data points added yet.</td></tr>';
        return;
    }

    dataPoints.forEach((point, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${point.x}</td>
            <td>${point.y}</td>
            <td><button class="delete-btn" onclick="removePoint(${index})">×</button></td>
        `;
        tableBody.appendChild(row);
    });
}

// --- Mathematical Calculations ---

function calculateMean(values) {
    if (values.length === 0) return 0;
    const sum = values.reduce((a, b) => a + b, 0);
    return sum / values.length;
}

function round(num, decimals = 4) {
    return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

function updateCalculations() {
    if (dataPoints.length < 2) {
        // Reset displays if not enough data
        dispMeanX.textContent = '...';
        dispMeanY.textContent = '...';
        dispSlope.textContent = '--';
        dispIntercept.textContent = '--';
        dispFinalM.textContent = 'm';
        dispFinalB.textContent = 'b';
        dispNumerator.textContent = '--';
        dispDenominator.textContent = '--';
        metricMAE.textContent = '--';
        metricMSE.textContent = '--';
        metricRMSE.textContent = '--';
        return;
    }

    const xValues = dataPoints.map(p => p.x);
    const yValues = dataPoints.map(p => p.y);

    // Step 1: Means
    const meanX = calculateMean(xValues);
    const meanY = calculateMean(yValues);

    dispMeanX.textContent = round(meanX);
    dispMeanY.textContent = round(meanY);

    // Step 2: Slope (m)
    // m = Σ(x - x̄)(y - ȳ) / Σ(x - x̄)²
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < dataPoints.length; i++) {
        const xDiff = dataPoints[i].x - meanX;
        const yDiff = dataPoints[i].y - meanY;
        numerator += xDiff * yDiff;
        denominator += xDiff * xDiff;
    }

    // Protection against division by zero (vertical line)
    const m = denominator === 0 ? 0 : numerator / denominator;

    dispNumerator.textContent = round(numerator);
    dispDenominator.textContent = round(denominator);
    dispSlope.textContent = round(m);

    // Step 3: Intercept (b)
    // b = ȳ - m * x̄
    const b = meanY - (m * meanX);
    
    dispIntercept.textContent = round(b);

    // Step 4: Final Equation
    regressionModel = { m, b };
    const sign = b >= 0 ? '+ ' : '- ';
    const absB = Math.abs(b);
    
    dispFinalM.textContent = round(m);
    dispFinalB.textContent = `${sign} ${round(absB)}`;

    // Calculate Errors
    calculateErrors(xValues, yValues, m, b);
}

function calculateErrors(xVals, yVals, m, b) {
    let sumAbsError = 0;
    let sumSquaredError = 0;
    const n = xVals.length;

    for(let i=0; i<n; i++) {
        const actual = yVals[i];
        const predicted = (m * xVals[i]) + b;
        const error = actual - predicted;
        
        sumAbsError += Math.abs(error);
        sumSquaredError += error * error;
    }

    const mae = sumAbsError / n;
    const mse = sumSquaredError / n;
    const rmse = Math.sqrt(mse);

    metricMAE.textContent = round(mae);
    metricMSE.textContent = round(mse);
    metricRMSE.textContent = round(rmse);
}

// --- Prediction ---

function makePrediction() {
    const val = parseFloat(predX.value);
    if (isNaN(val)) {
        alert("Enter a valid X value for prediction.");
        return;
    }
    
    // Check if model exists (slope is computed)
    if (dataPoints.length < 2) {
        alert("Need at least 2 points to create a model first.");
        return;
    }

    const predictedY = (regressionModel.m * val) + regressionModel.b;
    predYVal.textContent = round(predictedY);
    predResultBox.classList.remove('hidden');

    // Add prediction point to chart transiently (optional concept)
    // For now, simple text display is sufficient.
}

// --- Charts (Chart.js) ---

function initChart() {
    chartInstance = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Data Points',
                data: [],
                backgroundColor: '#2563eb', // primary color
                borderColor: '#2563eb',
                pointRadius: 5,
                order: 1
            }, {
                label: 'Regression Line',
                data: [],
                type: 'line',
                borderColor: '#f59e0b', // accent color
                borderWidth: 2,
                pointRadius: 0,
                fill: false,
                tension: 0,
                order: 2 // Draw line on top or bottom
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: { display: true, text: 'Variable X' }
                },
                y: {
                    title: { display: true, text: 'Variable Y' }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `(${context.parsed.x}, ${context.parsed.y})`;
                        }
                    }
                }
            }
        }
    });
}

function updateChart() {
    if (!chartInstance) return;

    // Update Scatter points
    chartInstance.data.datasets[0].data = dataPoints;

    // Update Regression Line
    // We only need two points to draw the line: Min X and Max X
    if (dataPoints.length >= 2) {
        const xValues = dataPoints.map(p => p.x);
        const minX = Math.min(...xValues);
        const maxX = Math.max(...xValues);
        
        // Extend line slightly beyond min/max for visual appeal
        const range = maxX - minX || 1; // if all x same, avoid 0
        const startX = minX // - (range * 0.1);
        const endX = maxX // + (range * 0.1); 

        const startY = (regressionModel.m * startX) + regressionModel.b;
        const endY = (regressionModel.m * endX) + regressionModel.b;

        chartInstance.data.datasets[1].data = [
            { x: startX, y: startY },
            { x: endX, y: endY }
        ];
    } else {
        chartInstance.data.datasets[1].data = [];
    }

    chartInstance.update();
}

// --- Event Listeners ---

btnAdd.addEventListener('click', addPoint);
btnSample.addEventListener('click', loadSampleData);
btnReset.addEventListener('click', resetApp);
btnPredict.addEventListener('click', makePrediction);

// Allow Enter key in inputs
inputX.addEventListener('keypress', (e) => { if (e.key === 'Enter') inputY.focus(); });
inputY.addEventListener('keypress', (e) => { if (e.key === 'Enter') addPoint(); });
predX.addEventListener('keypress', (e) => { if (e.key === 'Enter') makePrediction(); });

// Start
init();
