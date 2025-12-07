const elements = {
    grossIncome: document.getElementById('gross-income'),
    payFrequency: document.getElementById('pay-frequency'),
    hourlyInputs: document.getElementById('hourly-inputs'),
    hoursPerWeek: document.getElementById('hours-per-week'),
    deductionsList: document.getElementById('deductions-list'),
    addDeductionBtn: document.getElementById('add-deduction-btn'),
    resultAnnual: document.getElementById('result-annual'),
    resultMonthly: document.getElementById('result-monthly'),
    resultBiweekly: document.getElementById('result-biweekly'),
    resultWeekly: document.getElementById('result-weekly'),
    incomeSegment: document.querySelector('.income-segment'), // Actually displays Net
    deductionSegment: document.getElementById('deduction-bar'),
    summaryText: document.getElementById('summary-text')
};

// Constants for frequency conversion to Annual
const FREQUENCY_MULTIPLIERS = {
    annual: 1,
    monthly: 12,
    biweekly: 26,
    weekly: 52
};

let deductions = [];

function init() {
    setupEventListeners();
    // Initialize with one default deduction block if existing in HTML, or clear it and bind.
    // The HTML has one static .deduction-item. Let's make it dynamic.
    // Actually, let's grab the existing one and bind listeners to it to start.
    const defaultDeduction = document.querySelector('.deduction-item');
    if (defaultDeduction) {
        bindDeductionEvents(defaultDeduction);
    }

    update();
}

function setupEventListeners() {
    elements.grossIncome.addEventListener('input', update);
    elements.payFrequency.addEventListener('change', (e) => {
        toggleHourlyInputs(e.target.value);
        update();
    });
    elements.hoursPerWeek.addEventListener('input', update);
    elements.addDeductionBtn.addEventListener('click', addDeduction);
}

function toggleHourlyInputs(freq) {
    if (freq === 'hourly') {
        elements.hourlyInputs.classList.remove('hidden');
    } else {
        elements.hourlyInputs.classList.add('hidden');
    }
}

function getAnnualGross() {
    const rawVal = parseFloat(elements.grossIncome.value) || 0;
    const freq = elements.payFrequency.value;

    if (freq === 'hourly') {
        const hours = parseFloat(elements.hoursPerWeek.value) || 0;
        return rawVal * hours * 52;
    }

    return rawVal * FREQUENCY_MULTIPLIERS[freq];
}

function calculateDeductions(annualGross) {
    let totalDeductionAmount = 0;
    const deductionItems = document.querySelectorAll('.deduction-item');

    deductionItems.forEach(item => {
        const valInput = item.querySelector('.deduction-value');
        const typeSelect = item.querySelector('.deduction-type');

        let val = parseFloat(valInput.value) || 0;
        const type = typeSelect.value; // 'percent' or 'fixed'

        if (type === 'percent') {
            totalDeductionAmount += annualGross * (val / 100);
        } else {
            // Fixed amount. We need to know if this fixed amount is per pay period or annual?
            // Usually calculators assume fixed amounts are per the selected pay period, or annual?
            // Let's assume the user enters the fixed amount based on the *selected Pay Frequency*.
            // Only exception: if entering % it's always % of gross.
            // Wait, if I select "Monthly" and enter $500 deduction, it means $500/month.
            // If I select "Annual" and enter $500, it means $500/year.
            // This is the most intuitive behavior.

            const freq = elements.payFrequency.value;
            // If freq is hourly, fixed deduction usually implies per hour ? Or per paycheck?
            // Let's assume per 'period' defined by frequency.

            if (freq === 'hourly') {
                // Hourly fixed deduction? e.g. Union dues per hour.
                // Annualize it: val * hours/week * 52
                const hours = parseFloat(elements.hoursPerWeek.value) || 0;
                totalDeductionAmount += val * hours * 52;
            } else {
                totalDeductionAmount += val * FREQUENCY_MULTIPLIERS[freq];
            }
        }
    });

    return totalDeductionAmount;
}

function addDeduction() {
    const div = document.createElement('div');
    div.className = 'deduction-item';
    div.innerHTML = `
        <input type="text" class="deduction-name" placeholder="Deduction Name">
        <div class="deduction-value-wrapper">
            <input type="number" class="deduction-value" placeholder="0" min="0">
            <select class="deduction-type">
                <option value="percent">%</option>
                <option value="fixed">$</option>
            </select>
        </div>
        <button class="remove-deduction-btn"></button>
    `;
    elements.deductionsList.appendChild(div);
    bindDeductionEvents(div);

    // Animate in? handled by CSS
}

function bindDeductionEvents(element) {
    const inputs = element.querySelectorAll('input, select');
    inputs.forEach(input => input.addEventListener('input', update));

    const removeBtn = element.querySelector('.remove-deduction-btn');
    // If it's the first one, it might be disabled in HTML, but logic should handle it.
    // Let's allow removing all, but maybe keep at least one? No, valid to have 0 deductions.
    if (removeBtn) { // The first one in HTML might be disabled/empty
        removeBtn.addEventListener('click', () => {
            element.remove();
            update();
        });
        removeBtn.disabled = false; // Enable it for dynamic ones
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function update() {
    const annualGross = getAnnualGross();
    const annualDeductions = calculateDeductions(annualGross);
    const annualNet = Math.max(0, annualGross - annualDeductions); // No negative income

    // Update Text
    elements.resultAnnual.textContent = formatCurrency(annualNet);
    elements.resultMonthly.textContent = formatCurrency(annualNet / 12);
    elements.resultBiweekly.textContent = formatCurrency(annualNet / 26);
    elements.resultWeekly.textContent = formatCurrency(annualNet / 52);

    // Visuals
    const total = Math.max(annualGross, 1); // Avoid div by zero
    const netPercent = (annualNet / total) * 100;
    const dedPercent = (annualDeductions / total) * 100;

    // Use flex basics or width. 'income' here actually displays NET income in the bar (green), 
    // and 'deduction' displays tax/deductions (red).
    // Gross is the full width.

    // If we want the bar to represent the split of the Gross:
    // Green bar width = Net %
    // Red bar width = Deduction %
    // They sum to 100% (unless deductions > gross, handled by max 0 above)

    elements.incomeSegment.style.width = `${netPercent}%`;
    elements.deductionSegment.style.width = `${dedPercent}%`;

    // Summary Text
    const taxRate = (annualDeductions / annualGross * 100) || 0;
    if (annualGross > 0) {
        elements.summaryText.innerHTML = `
            From an annual gross of <strong>${formatCurrency(annualGross)}</strong>, 
            you keep <strong>${formatCurrency(annualNet)}</strong>. 
            <br>Total deductions amount to <strong>${taxRate.toFixed(1)}%</strong> of your income.
        `;
    } else {
        elements.summaryText.textContent = "Enter your income details to see the breakdown.";
    }
}

init();
