const RECIPES = {
    baseYield: 13,
    moist: {
        pistachio_paste: 600,
        fried_kadaifi: 150,
        marshmallow: 150,
        white_chocolate: 100,
        cocoa_powder: 20,
        skim_milk_powder: 15,
        unsalted_butter: 45
    },
    dense: {
        pistachio_paste: 500,
        fried_kadaifi: 200,
        marshmallow: 140,
        white_chocolate: 100,
        cocoa_powder: 20,
        skim_milk_powder: 15,
        unsalted_butter: 45
    }
};

const INGREDIENTS = {
    pistachio_paste: { kr: '피스타치오 페이스트', en: 'Pistachio paste' },
    fried_kadaifi: { kr: '볶은 카다이프', en: 'Fried kadaifi pastry' },
    marshmallow: { kr: '마시멜로', en: 'Marshmallow' },
    white_chocolate: { kr: '화이트 초콜릿', en: 'White chocolate' },
    cocoa_powder: { kr: '코코아 파우더', en: 'Cocoa powder' },
    skim_milk_powder: { kr: '탈지분유', en: 'Skim milk powder' },
    unsalted_butter: { kr: '무염버터', en: 'Unsalted butter' }
};

const MAIN_INGREDIENTS = ['pistachio_paste', 'fried_kadaifi', 'marshmallow'];

const state = {
    style: 'moist',
    selectedMain: new Set(),
    amounts: {}
};

// DOM Elements
const mainIngredientsList = document.getElementById('mainIngredientsList');
const gramInputs = document.getElementById('gramInputs');
const resultsSection = document.getElementById('results');
const cookieCountEl = document.getElementById('cookieCount');
const batchScaleEl = document.getElementById('batchScale');
const resultsTableBody = document.getElementById('resultsTableBody');
const shortageMsg = document.getElementById('shortageMsg');
const btnReset = document.getElementById('btnReset');
const btnCopy = document.getElementById('btnCopy');

function init() {
    renderMainIngredients();
    setupEventListeners();
}

function renderMainIngredients() {
    mainIngredientsList.innerHTML = MAIN_INGREDIENTS.map(key => `
        <label class="checkbox-label">
            <input type="checkbox" value="${key}" class="main-ing-check">
            <span>${INGREDIENTS[key].kr} (${INGREDIENTS[key].en})</span>
        </label>
    `).join('');
}

function setupEventListeners() {
    // Style switching
    document.querySelectorAll('input[name="style"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.style = e.target.value;
            calculate();
        });
    });

    // Main ingredient selection
    document.getElementById('mainIngredientsList').addEventListener('change', (e) => {
        if (e.target.classList.contains('main-ing-check')) {
            const key = e.target.value;
            if (e.target.checked) {
                state.selectedMain.add(key);
            } else {
                state.selectedMain.delete(key);
                delete state.amounts[key];
            }
            renderInputs();
            calculate();
        }
    });

    // Input changes (event delegation)
    gramInputs.addEventListener('input', (e) => {
        if (e.target.classList.contains('gram-input')) {
            const key = e.target.dataset.key;
            state.amounts[key] = parseFloat(e.target.value) || 0;
            calculate();
        }
    });

    // Buttons
    btnReset.addEventListener('click', resetAll);
    btnCopy.addEventListener('click', copyResults);
}

function renderInputs() {
    if (state.selectedMain.size === 0) {
        gramInputs.innerHTML = '<p class="helper-text">위에서 재료를 먼저 선택해주세요.</p>';
        return;
    }

    // Preserve focus if re-rendering (though we usually just append/remove, simplest is full re-render for sorted order)
    // To avoid focus loss, we could be smarter, but let's just re-render cleanly for now.
    // Order based on MAIN_INGREDIENTS to keep it consistent
    const activeKeys = MAIN_INGREDIENTS.filter(k => state.selectedMain.has(k));

    gramInputs.innerHTML = activeKeys.map(key => `
        <div class="input-group">
            <label class="input-label">${INGREDIENTS[key].kr} (g)</label>
            <input type="number" 
                   class="gram-input" 
                   data-key="${key}" 
                   placeholder="0" 
                   min="0"
                   value="${state.amounts[key] || ''}">
        </div>
    `).join('');
}

function calculate() {
    if (state.selectedMain.size === 0) {
        resultsSection.classList.add('hidden');
        return;
    }

    const recipe = RECIPES[state.style];
    let minFactor = Infinity;

    // 1. Calculate limiting factor
    for (const key of state.selectedMain) {
        const have = state.amounts[key] || 0;
        const requiredPerBatch = recipe[key];
        const factor = have / requiredPerBatch;
        if (factor < minFactor) minFactor = factor;
    }

    // 2. Cookie count calculation
    // Base Yield = 13.
    // cookies = floor(13 * factor)
    const rawCookies = RECIPES.baseYield * minFactor;
    const cookies = Math.floor(rawCookies);

    // 3. Scale factor for requirements
    // scale = cookies / 13
    // If cookies is 0, scale is 0.
    const scale = cookies / RECIPES.baseYield;

    // Show results section
    resultsSection.classList.remove('hidden');
    cookieCountEl.textContent = `${cookies}개`;
    batchScaleEl.textContent = `${scale.toFixed(2)}x`;

    // 4. Update Table
    updateTable(recipe, scale);

    // 5. Shortage Warning
    if (cookies === 0) {
        shortageMsg.classList.remove('hidden');
    } else {
        shortageMsg.classList.add('hidden');
    }
}

function updateTable(recipe, scale) {
    let rows = '';
    // Show selected main ingredients first, then others
    const allKeys = Object.keys(recipe);

    // Sort: Selected Main first, then everything else
    allKeys.sort((a, b) => {
        const aSel = state.selectedMain.has(a);
        const bSel = state.selectedMain.has(b);
        if (aSel && !bSel) return -1;
        if (!aSel && bSel) return 1;
        return 0;
    });

    for (const key of allKeys) {
        const req = Math.round(recipe[key] * scale);
        const have = state.amounts[key]; // undefined if not selected
        const rem = (have !== undefined) ? Math.round(have - req) : '—';

        const haveDisplay = (have !== undefined) ? have : '—';
        const name = `${INGREDIENTS[key].kr}<br><span style="color:#aaa;font-size:0.75em">${INGREDIENTS[key].en}</span>`;

        rows += `
            <tr>
                <td>${name}</td>
                <td class="num-col">${req}</td>
                <td class="num-col">${haveDisplay}</td>
                <td class="num-col">${rem}</td>
            </tr>
        `;
    }
    resultsTableBody.innerHTML = rows;
}

function resetAll() {
    state.selectedMain.clear();
    state.amounts = {};
    document.querySelectorAll('.main-ing-check').forEach(ck => ck.checked = false);
    document.querySelectorAll('input[name="style"][value="moist"]').forEach(r => r.click()); // Reset to Moist
    renderInputs();
    calculate(); // Will hide results
}

function copyResults() {
    const cookies = cookieCountEl.textContent;
    const styleName = state.style === 'moist' ? '촉촉 (Moist)' : '꾸덕 (Dense)';
    let text = `[두바이 쿠키 계산기]\n스타일: ${styleName}\n결과: ${cookies}\n\n[재료 필요량]\n`;

    const recipe = RECIPES[state.style];
    const scale = parseFloat(batchScaleEl.textContent); // Get from UI or recalc

    // We already have the logic in calculate(), but let's just grab the displayed table rows for simplicity or re-calc
    // Re-calc is safer
    for (const key in recipe) {
        const req = Math.round(recipe[key] * scale);
        text += `${INGREDIENTS[key].kr}: ${req}g\n`;
    }

    navigator.clipboard.writeText(text).then(() => {
        alert('결과가 클립보드에 복사되었습니다.');
    }).catch(err => {
        console.error('Copy failed', err);
    });
}

init();
