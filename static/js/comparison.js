let electionData = null;
let savedResults = null;
let selectedParties = new Set();
let selectedCategories = new Set();
let selectedSubcategories = new Set();
let isFirstRender = true;

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    loadData();
    setupEventListeners();
});

// Fisher-Yates shuffle algorithm for random party order
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function loadData() {
    // Load election data from embedded script
    if (!window.__ELECTION_DATA) {
        console.error('Election data not found');
        document.getElementById('loading-state').style.display = 'none';
        showNoResultsMessage();
        return;
    }

    electionData = window.__ELECTION_DATA;

    // Randomize party order to avoid bias
    electionData.parties = shuffleArray(electionData.parties);

    // Load saved results from sessionStorage
    try {
        const savedData = sessionStorage.getItem('electionResults');
        if (!savedData) {
            document.getElementById('loading-state').style.display = 'none';
            showNoResultsMessage();
            return;
        }

        savedResults = JSON.parse(savedData);

        // Initialize filters - select all by default
        electionData.parties.forEach(p => selectedParties.add(p.uid));
        const categories = getUniqueCategories();
        categories.forEach(c => selectedCategories.add(c));
        const subcategories = getUniqueSubcategories();
        subcategories.forEach(sc => selectedSubcategories.add(sc));

        // Hide loading state and show comparison view
        document.getElementById('loading-state').style.display = 'none';
        document.getElementById('comparison-view').style.display = 'block';

        initializeFilters();
        renderComparison();

    } catch (error) {
        console.error('Error loading saved results:', error);
        document.getElementById('loading-state').style.display = 'none';
        showNoResultsMessage();
    }
}

function setupEventListeners() {
    document.getElementById('select-all-parties')?.addEventListener('click', selectAllParties);
    document.getElementById('select-all-categories')?.addEventListener('click', selectAllCategories);
    document.getElementById('select-all-subcategories')?.addEventListener('click', selectAllSubcategories);
    document.getElementById('reset-filters')?.addEventListener('click', resetFilters);
}

function showNoResultsMessage() {
    document.getElementById('loading-state').style.display = 'none';
    document.getElementById('no-results-message').style.display = 'block';
    document.getElementById('comparison-view').style.display = 'none';
}

function getUniqueCategories() {
    const categories = new Set();
    electionData.questions.forEach(q => {
        categories.add(q.category);
    });
    return Array.from(categories).sort();
}

function getUniqueSubcategories() {
    const subcategories = new Set();
    electionData.questions.forEach(q => {
        if (q.subcategories && Array.isArray(q.subcategories)) {
            q.subcategories.forEach(sc => subcategories.add(sc));
        }
    });
    return Array.from(subcategories).sort();
}

function initializeFilters() {
    // Party filters
    const partyContainer = document.getElementById('party-filters');
    partyContainer.innerHTML = '';

    electionData.parties.forEach(party => {
        const wrapper = document.createElement('div');
        wrapper.className = 'form-check';

        const checkbox = document.createElement('input');
        checkbox.className = 'form-check-input';
        checkbox.type = 'checkbox';
        checkbox.id = `party-${party.uid}`;
        checkbox.value = party.uid;
        checkbox.checked = selectedParties.has(party.uid);
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                selectedParties.add(party.uid);
            } else {
                selectedParties.delete(party.uid);
            }
            renderComparison();
        });

        const label = document.createElement('label');
        label.className = 'form-check-label';
        label.htmlFor = `party-${party.uid}`;
        label.textContent = `${party.name}`;

        wrapper.appendChild(checkbox);
        wrapper.appendChild(label);
        partyContainer.appendChild(wrapper);
    });

    // Category filters
    const categoryContainer = document.getElementById('category-filters');
    categoryContainer.innerHTML = '';

    const categories = getUniqueCategories();
    categories.forEach(category => {
        const wrapper = document.createElement('div');
        wrapper.className = 'form-check';

        const checkbox = document.createElement('input');
        checkbox.className = 'form-check-input';
        checkbox.type = 'checkbox';
        checkbox.id = `cat-${category.replace(/\s+/g, '-')}`;
        checkbox.value = category;
        checkbox.checked = selectedCategories.has(category);
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                selectedCategories.add(category);
            } else {
                selectedCategories.delete(category);
            }
            renderComparison();
        });

        const label = document.createElement('label');
        label.className = 'form-check-label';
        label.htmlFor = `cat-${category.replace(/\s+/g, '-')}`;
        label.textContent = category;

        wrapper.appendChild(checkbox);
        wrapper.appendChild(label);
        categoryContainer.appendChild(wrapper);
    });

    // Subcategory filters
    const subcategoryContainer = document.getElementById('subcategory-filters');
    subcategoryContainer.innerHTML = '';

    const subcategories = getUniqueSubcategories();
    subcategories.forEach(subcategory => {
        const wrapper = document.createElement('div');
        wrapper.className = 'form-check';

        const checkbox = document.createElement('input');
        checkbox.className = 'form-check-input';
        checkbox.type = 'checkbox';
        checkbox.id = `subcat-${subcategory.replace(/\s+/g, '-')}`;
        checkbox.value = subcategory;
        checkbox.checked = selectedSubcategories.has(subcategory);
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                selectedSubcategories.add(subcategory);
            } else {
                selectedSubcategories.delete(subcategory);
            }
            renderComparison();
        });

        const label = document.createElement('label');
        label.className = 'form-check-label';
        label.htmlFor = `subcat-${subcategory.replace(/\s+/g, '-')}`;
        label.textContent = subcategory;

        wrapper.appendChild(checkbox);
        wrapper.appendChild(label);
        subcategoryContainer.appendChild(wrapper);
    });

    document.getElementById('comparison-view').style.display = 'block';
}

function selectAllParties() {
    selectedParties.clear();
    electionData.parties.forEach(p => selectedParties.add(p.uid));

    document.querySelectorAll('#party-filters input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });

    renderComparison();
}

function selectAllCategories() {
    selectedCategories.clear();
    const categories = getUniqueCategories();
    categories.forEach(c => selectedCategories.add(c));

    document.querySelectorAll('#category-filters input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });

    renderComparison();
}

function selectAllSubcategories() {
    selectedSubcategories.clear();
    const subcategories = getUniqueSubcategories();
    subcategories.forEach(sc => selectedSubcategories.add(sc));

    document.querySelectorAll('#subcategory-filters input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });

    renderComparison();
}

function resetFilters() {
    selectAllParties();
    selectAllCategories();
    selectAllSubcategories();
}

function getAnswerLabel(value) {
    const labels = {
        'strongly_agree': 'Stimme voll zu',
        'agree': 'Stimme eher zu',
        'neutral': 'Neutral',
        'disagree': 'Stimme eher nicht zu',
        'strongly_disagree': 'Stimme überhaupt nicht zu',
        'yes': 'Ja',
        'no': 'Nein'
    };
    return labels[value] || value;
}

function getAnswerIcon(value) {
    const icons = {
        'strongly_agree': 'hand-thumbs-up-fill',
        'agree': 'hand-thumbs-up',
        'neutral': 'dash-circle',
        'disagree': 'hand-thumbs-down',
        'strongly_disagree': 'hand-thumbs-down-fill',
        'yes': 'check-circle-fill',
        'no': 'x-circle-fill'
    };
    return icons[value] || 'circle';
}

function getAnswerColor(value) {
    const colors = {
        'strongly_agree': 'success',
        'agree': 'success',
        'neutral': 'secondary',
        'disagree': 'danger',
        'strongly_disagree': 'danger',
        'yes': 'success',
        'no': 'danger'
    };
    return colors[value] || 'secondary';
}

function compareAnswers(userAnswer, partyAnswer) {
    // Gleiche Antworten → exakte Übereinstimmung
    if (userAnswer === partyAnswer) return 'exact';

    // Eine Antwort ist neutral, die andere ja/nein → teilweise Übereinstimmung
    if (userAnswer === 'neutral' && (partyAnswer === 'yes' || partyAnswer === 'no')) {
        return 'partial';
    }
    if (partyAnswer === 'neutral' && (userAnswer === 'yes' || userAnswer === 'no')) {
        return 'partial';
    }

    // Komplett gegensätzliche Positionen (ja vs nein) → Meinungsverschiedenheit
    if ((userAnswer === 'yes' && partyAnswer === 'no') ||
        (userAnswer === 'no' && partyAnswer === 'yes')) {
        return 'different';
    }

    // Fallback für andere Kombinationen
    return 'partial';
}

function renderComparison() {
    const container = document.getElementById('comparison-results');
    container.innerHTML = '';

    let totalAgreements = 0;
    let totalPartial = 0;
    let totalDisagreements = 0;

    // Filter questions by selected categories and subcategories
    const filteredQuestions = electionData.questions.filter(q => {
        // Check if category is selected
        if (!selectedCategories.has(q.category)) return false;

        // Check if question has any selected subcategory
        if (q.subcategories && Array.isArray(q.subcategories) && q.subcategories.length > 0) {
            return q.subcategories.some(sc => selectedSubcategories.has(sc));
        }

        // If question has no subcategories, include it
        return true;
    });

    if (filteredQuestions.length === 0) {
        container.innerHTML = `
            <div class="card card-tile">
                <div class="card-body text-center py-5">
                    <i class="bi bi-funnel text-muted" style="font-size: 3rem;"></i>
                    <p class="text-muted mt-3 mb-0">Keine Fragen entsprechen den ausgewählten Filtern</p>
                </div>
            </div>
        `;
        updateStatistics(0, 0, 0);
        return;
    }

    filteredQuestions.forEach((question, index) => {
        const userAnswer = savedResults.userAnswers[electionData.questions.indexOf(question)];

        if (userAnswer === null) return; // Skip unanswered questions

        const card = document.createElement('div');
        card.className = 'card card-tile comparison-card mb-4';

        const isImportant = savedResults.userImportance[electionData.questions.indexOf(question)] === 2;

        let partyResponsesHtml = '';

        // Filter parties
        const filteredParties = electionData.parties.filter(p =>
            selectedParties.has(p.uid)
        );

        const userColor = getAnswerColor(userAnswer);

        filteredParties.forEach(party => {
            const response = party.responses.find(r => r.question_uid === question.uid);

            if (!response) return;

            const comparisonType = compareAnswers(userAnswer, response.value);
            const matchClass =
                comparisonType === 'exact' ? 'match-exact' :
                    comparisonType === 'partial' ? 'match-partial' :
                        'match-different';

            if (comparisonType === 'exact') totalAgreements++;
            else if (comparisonType === 'partial') totalPartial++;
            else totalDisagreements++;

            const polColor = getAnswerColor(response.value);
            const cardId = `party-${party.uid}-q-${question.uid}`.replace(/[^a-zA-Z0-9-]/g, '-');
            const hasJustification = response.justification && response.justification.trim().length > 0;

            partyResponsesHtml += `
                <div class="party-response-card ${matchClass}">
                    <div class="party-header">
                        <div class="party-name">
                            <strong>${party.name}</strong>
                        </div>
                        <div class="match-indicator" title="${comparisonType === 'exact' ? 'Übereinstimmung' :
                    comparisonType === 'partial' ? 'Teilweise einig' :
                        'Unterschiedlich'
                }">
                            ${comparisonType === 'exact' ? '<i class="bi bi-check-circle-fill text-success"></i>' : ''}
                            ${comparisonType === 'partial' ? '<i class="bi bi-dash-circle-fill text-warning"></i>' : ''}
                            ${comparisonType === 'different' ? '<i class="bi bi-x-circle-fill text-danger"></i>' : ''}
                        </div>
                    </div>
                    <div class="party-answer d-flex align-items-center justify-content-between gap-2">
                        <span class="badge bg-secondary bg-opacity-10 text-secondary">
                            <i class="bi bi-${getAnswerIcon(response.value)} me-1"></i>
                            ${getAnswerLabel(response.value)}
                        </span>
                        <a href="partei-${party.uid}.html#${question.uid}" 
                           class="btn btn-sm btn-outline-primary" 
                           title="Zur Partei-Seite">
                            <i class="bi bi-box-arrow-up-right"></i>
                        </a>
                    </div>
                    ${hasJustification ? `
                        <button class="btn btn-sm btn-outline-secondary w-100 mt-2 justification-toggle" 
                                type="button" 
                                data-bs-toggle="collapse" 
                                data-bs-target="#${cardId}" 
                                aria-expanded="false" 
                                aria-controls="${cardId}">
                            <i class="bi bi-chevron-down me-1"></i>
                            <span>Begründung anzeigen</span>
                        </button>
                        <div class="collapse" id="${cardId}">
                            <div class="party-reasoning mt-2">
                                <small class="text-muted">
                                    "${response.justification}"
                                </small>
                            </div>
                        </div>
                    ` : `
                        <div class="mt-2">
                            <small class="text-muted fst-italic">
                                Keine Begründung angegeben
                            </small>
                        </div>
                    `}
                </div>
            `;
        });

        card.innerHTML = `
            <div class="card-body">
                <div class="question-header mb-3">
                    <div class="d-flex align-items-start justify-content-between">
                        <div>
                            ${getCategoryInnerHTML(question)}
                            ${isImportant ? '<span class="badge bg-warning bg-opacity-10 text-warning ms-2 mt-1"><i class="bi bi-star-fill me-1"></i>Wichtig</span>' : ''}
                        </div>
                        <span class="text-muted small">Frage ${index + 1}</span>
                    </div>
                    <h5 class="question-text mt-2 mb-2">${question.text}</h5>
                    ${question.description ? `<p class="text-muted small mb-0">${question.description}</p>` : ''}
                </div>
                <div class="user-answer-section">
                    <div class="user-answer-label">Deine Antwort:</div>
                    <div class="user-answer-badge">
                        <span class="badge bg-${userColor} bg-opacity-10 text-${userColor}">
                            <i class="bi bi-${getAnswerIcon(userAnswer)} me-1"></i>
                            ${getAnswerLabel(userAnswer)}
                        </span>
                    </div>
                </div>
                <div class="parties-responses-grid">
                    ${partyResponsesHtml || '<p class="text-muted mb-0">Keine passenden Parteien ausgewählt</p>'}
                </div>
            </div>
        `;

        container.appendChild(card);

        // Add animation class only on first render
        if (isFirstRender) {
            card.classList.add('animate-in');
        }
    });

    updateStatistics(totalAgreements, totalPartial, totalDisagreements);

    // Mark first render as complete
    if (isFirstRender) {
        isFirstRender = false;
    }

    // Add event listeners for justification toggles
    setupJustificationToggles();
}

function setupJustificationToggles() {
    document.querySelectorAll('.justification-toggle').forEach(button => {
        const targetId = button.getAttribute('data-bs-target');
        const collapseEl = document.querySelector(targetId);

        if (collapseEl) {
            collapseEl.addEventListener('show.bs.collapse', () => {
                const icon = button.querySelector('.bi');
                const span = button.querySelector('span');
                icon.classList.remove('bi-chevron-down');
                icon.classList.add('bi-chevron-up');
                span.textContent = 'Begründung ausblenden';
            });

            collapseEl.addEventListener('hide.bs.collapse', () => {
                const icon = button.querySelector('.bi');
                const span = button.querySelector('span');
                icon.classList.remove('bi-chevron-up');
                icon.classList.add('bi-chevron-down');
                span.textContent = 'Begründung anzeigen';
            });
        }
    });
}

function updateStatistics(agreements, partial, disagreements) {
    document.getElementById('stat-agreements').textContent = agreements;
    document.getElementById('stat-partial').textContent = partial;
    document.getElementById('stat-disagreements').textContent = disagreements;
}
