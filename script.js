/* Israeli Tax Calculator Logic (2024/2025 Approximations) */

const elements = {
    grossIncome: document.getElementById('gross-income'),
    creditPoints: document.getElementById('credit-points'),
    incPointsBtn: document.getElementById('inc-points'),
    decPointsBtn: document.getElementById('dec-points'),
    localitySearch: document.getElementById('locality-search'),
    localityDropdown: document.getElementById('locality-dropdown'),
    selectedLocalityInfo: document.getElementById('selected-locality-info'),
    locBenefitPct: document.getElementById('loc-benefit-pct'),
    locCeiling: document.getElementById('loc-ceiling'),
    clearLocalityBtn: document.getElementById('clear-locality'),

    resultNet: document.getElementById('result-net'),
    valTax: document.getElementById('val-tax'),
    valBtl: document.getElementById('val-btl'),
    valHealth: document.getElementById('val-health'),

    incomeSegment: document.querySelector('.income-segment'),
    deductionSegment: document.getElementById('deduction-bar'),
    summaryText: document.getElementById('summary-text')
};

// --- Constants ---
const ZIKUY_POINT_VALUE = 242; // Monthly value in ILS

// Tax Brackets (Monthly) - 2024 Approx
const TAX_BRACKETS = [
    { limit: 7010, rate: 0.10 },
    { limit: 10060, rate: 0.14 },
    { limit: 16150, rate: 0.20 },
    { limit: 22440, rate: 0.31 },
    { limit: 46690, rate: 0.35 },
    { limit: Infinity, rate: 0.47 } // Surtax (Mas Yeseff) of 3% applies above ~58k, usually complex. Sticking to 47 for simplicity or adding 50% top. 47 is standard top marginal.
];

// National Insurance & Health Tax (Approx)
// Tier 1: Up to 7522 (60% avg wage) -> BTL 0.4%, Health 3.1% = 3.5%
// Tier 2: Above 7522 up to 49030 (Max) -> BTL 7%, Health 5% = 12%
const NI_THRESHOLDS = {
    step1: 7522,
    max: 49030
};
const NI_RATES = {
    low: { btl: 0.004, health: 0.031 },
    high: { btl: 0.07, health: 0.05 }
};


// State
let localities = [];
let selectedLocality = null;

// --- Init ---
function init() {
    setupEventListeners();
    fetchLocalities();
}

function setupEventListeners() {
    elements.grossIncome.addEventListener('input', update);
    elements.creditPoints.addEventListener('input', update);

    // Points Buttons
    elements.incPointsBtn.addEventListener('click', () => adjustPoints(0.25));
    elements.decPointsBtn.addEventListener('click', () => adjustPoints(-0.25));

    // Locality Search
    elements.localitySearch.addEventListener('input', handleSearch);
    elements.clearLocalityBtn.addEventListener('click', clearLocality);

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) {
            elements.localityDropdown.classList.add('hidden');
        }
    });

    // Prevent manual non-numeric chars in simple number fields? (HTML5 handles most)
}

function adjustPoints(delta) {
    let current = parseFloat(elements.creditPoints.value) || 0;
    let newValue = Math.max(0, current + delta);
    elements.creditPoints.value = newValue;
    update();
}

// --- Logic ---

function calculateIncomeTax(gross, points, locality) {
    // 1. Calculate Base Tax by Brackets
    let tax = 0;
    let remainingIncome = gross;
    let previousLimit = 0;

    for (let bracket of TAX_BRACKETS) {
        if (gross > previousLimit) {
            let taxableInBracket = Math.min(bracket.limit, gross) - previousLimit;
            tax += taxableInBracket * bracket.rate;
            previousLimit = bracket.limit;
        } else {
            break;
        }
    }

    // 2. Reduce by Credit Points
    const pointsReduction = points * ZIKUY_POINT_VALUE;
    tax = tax - pointsReduction;

    // Tax cannot be negative (before locality benefit? Technically yes, but usually stops at 0)
    if (tax < 0) tax = 0;

    // 3. Locality Benefit
    // Benefit is % of income, up to ceiling, deducted from TAX.
    // Actually, regulations say: Tax credit X% of "Income from personal exertion" up to Ceiling.
    // So calculation is: Min(Gross, Ceiling) * Benefit% = MaxCredit.
    // Subtract this from calculated tax.
    if (locality && tax > 0) {
        const eligibleIncome = Math.min(gross, locality.limit);
        const benefitAmount = eligibleIncome * (locality.rate / 100);
        tax = tax - benefitAmount;
    }

    return Math.max(0, tax);
}

function calculateNI_Health(gross) {
    // Bituah Leumi & Mas Briut
    let btl = 0;
    let health = 0;

    // Cap income for NI
    const effectiveGross = Math.min(gross, NI_THRESHOLDS.max);

    // Step 1
    const step1Amount = Math.min(effectiveGross, NI_THRESHOLDS.step1);
    btl += step1Amount * NI_RATES.low.btl;
    health += step1Amount * NI_RATES.low.health;

    // Step 2
    if (effectiveGross > NI_THRESHOLDS.step1) {
        const step2Amount = effectiveGross - NI_THRESHOLDS.step1;
        btl += step2Amount * NI_RATES.high.btl;
        health += step2Amount * NI_RATES.high.health;
    }

    return { btl, health };
}

function update() {
    const gross = parseFloat(elements.grossIncome.value) || 0;
    const points = parseFloat(elements.creditPoints.value) || 0;

    const niCalc = calculateNI_Health(gross);
    const tax = calculateIncomeTax(gross, points, selectedLocality);
    const totalDeductions = tax + niCalc.btl + niCalc.health;
    const net = Math.max(0, gross - totalDeductions);

    // Render Stats
    elements.resultNet.textContent = formatILS(net);
    elements.valTax.textContent = formatILS(tax);
    elements.valBtl.textContent = formatILS(niCalc.btl);
    elements.valHealth.textContent = formatILS(niCalc.health);

    const safeGross = Math.max(gross, 1);
    const netPercent = (net / safeGross) * 100;
    const dedPercent = (totalDeductions / safeGross) * 100;

    elements.incomeSegment.style.width = `${netPercent}%`;
    elements.deductionSegment.style.width = `${dedPercent}%`; // simplified visual

    // Update Summary
    if (gross > 0) {
        const totalRate = (totalDeductions / gross) * 100;
        elements.summaryText.innerHTML = `
            You keep <strong>${formatILS(net)}</strong> (${netPercent.toFixed(1)}%) of your salary.<br>
            Total deductions: <strong>${formatILS(totalDeductions)}</strong> (${totalRate.toFixed(1)}%).
        `;
    } else {
        elements.summaryText.textContent = "Enter your monthly Bruto to see the result.";
    }
}

function formatILS(num) {
    return new Intl.NumberFormat('he-IL', {
        style: 'currency',
        currency: 'ILS',
        maximumFractionDigits: 0
    }).format(num);
}

// --- CSV / Locality Data ---
async function fetchLocalities() {
    try {
        const response = await fetch('localities.csv');
        const text = await response.text();
        localities = parseCSV(text);
    } catch (err) {
        console.error("Failed to load localities", err);
    }
}

function parseCSV(csvText) {
    const lines = csvText.split(/\r?\n/);
    const result = [];
    // Skip header (row 0)
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const [name, rateStr, limitStr] = line.split(',');
        if (name && rateStr) {
            result.push({
                name: name.trim(),
                rate: parseFloat(rateStr),
                limit: parseFloat(limitStr) || 999999
            });
        }
    }
    return result;
}

function handleSearch(e) {
    const term = e.target.value.toLowerCase();
    elements.localityDropdown.innerHTML = '';

    if (term.length < 2) {
        elements.localityDropdown.classList.add('hidden');
        return;
    }

    const matches = localities.filter(l => l.name.toLowerCase().includes(term));

    if (matches.length > 0) {
        elements.localityDropdown.classList.remove('hidden');
        matches.forEach(loc => {
            const div = document.createElement('div');
            div.className = 'dropdown-item';
            div.textContent = `${loc.name} (${loc.rate}%)`;
            div.addEventListener('click', () => selectLocality(loc));
            elements.localityDropdown.appendChild(div);
        });
    } else {
        elements.localityDropdown.classList.add('hidden');
    }
}

function selectLocality(loc) {
    selectedLocality = loc;
    elements.localitySearch.value = loc.name;
    elements.localityDropdown.classList.add('hidden');

    // Show info
    elements.selectedLocalityInfo.classList.remove('hidden');
    elements.locBenefitPct.textContent = loc.rate;
    elements.locCeiling.textContent = loc.limit.toLocaleString();

    update();
}

function clearLocality() {
    selectedLocality = null;
    elements.localitySearch.value = '';
    elements.selectedLocalityInfo.classList.add('hidden');
    update();
}

// Start
init();
