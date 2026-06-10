
const RATING_TYPES = {
    AGREE_DISAGREE: 'agree_disagree',
    NO_NEUTRAL: 'no_neutral',
    YES_NO: 'yes_no'
};

// Check if user prefers reduced motion
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Helper function for animation-aware setTimeout
function animationTimeout(callback, delay) {
    // If user prefers reduced motion, execute immediately
    if (prefersReducedMotion) {
        callback();
        return null;
    }
    // Otherwise use normal timeout
    return setTimeout(callback, delay);
}

let electionData = null;
let currentQuestionIndex = 0;
let userAnswers = [];
let userImportance = [];
let navigationDirection = 'forward';

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    loadElectionData();

    // Event listeners
    document.getElementById('btn-previous').addEventListener('click', previousQuestion);
    document.getElementById('btn-next').addEventListener('click', nextQuestion);
    document.getElementById('btn-skip').addEventListener('click', skipQuestion);
    document.getElementById('btn-restart').addEventListener('click', restartQuiz);

    // Hilfe-Button für Tutorial
    const helpButton = document.getElementById('btn-help');
    if (helpButton) {
        helpButton.addEventListener('click', function () {
            startTutorial();
        });
    }

    // Prüfen ob gespeicherte Ergebnisse vorhanden sind
    checkForSavedResults();

    // Tutorial beim ersten Besuch in der Sitzung anzeigen
    showTutorialIfFirstVisit();

    // Keyboard Navigation für Tutorial (Presenter-Modus)
    document.addEventListener('keydown', function(e) {
        // Nur wenn Tutorial aktiv ist
        if (!tutorialActive) return;

        // Arrow Left = Vorheriger Schritt
        if (e.key === 'ArrowLeft' || e.keyCode === 37) {
            e.preventDefault();
            prevTutorialStep();
        }
        // Arrow Right = Nächster Schritt
        else if (e.key === 'ArrowRight' || e.keyCode === 39) {
            e.preventDefault();
            nextTutorialStep();
        }
        // Escape = Tutorial schließen
        else if (e.key === 'Escape' || e.keyCode === 27) {
            e.preventDefault();
            closeTutorial();
        }
    });

    const importanceContainer = document.querySelector('.importance-container');
    const importanceCheckbox = document.getElementById('importance-checkbox');

    if (importanceContainer && importanceCheckbox) {
        importanceContainer.addEventListener('click', function (e) {
            if (e.target !== importanceCheckbox) {
                e.preventDefault();
                e.stopPropagation();
                importanceCheckbox.checked = !importanceCheckbox.checked;

                const changeEvent = new Event('change', { bubbles: true });
                importanceCheckbox.dispatchEvent(changeEvent);
            }
        });

        importanceCheckbox.addEventListener('change', function (e) {
            toggleImportance(this.checked);
            updateImportanceContainerState(this.checked);
        });
    }
});

function updateImportanceContainerState(isChecked) {
    const container = document.querySelector('.importance-container');
    if (container) {
        if (isChecked) {
            container.classList.add('checked');
        } else {
            container.classList.remove('checked');
        }
    }
}

function toggleImportance(isImportant) {
    if (!Array.isArray(userImportance) || userImportance.length !== electionData.questions.length) {
        userImportance = new Array(electionData.questions.length).fill(1);
    }
    userImportance[currentQuestionIndex] = isImportant ? 2 : 1;
}

// Load election data
function loadElectionData() {
    try {
        // Daten sind bereits in window.__ELECTION_DATA eingebettet (durch Jinja2)
        if (!window.__ELECTION_DATA) {
            throw new Error('Election data not found. Make sure the page was built with the build script.');
        }

        electionData = window.__ELECTION_DATA;

        // Initialize arrays
        userAnswers = new Array(electionData.questions.length).fill(null);
        userImportance = new Array(electionData.questions.length).fill(1);

        // Update UI
        document.getElementById('total-questions').textContent = electionData.questions.length;
        document.getElementById('loading-state').style.display = 'none';
        document.getElementById('question-view').style.display = 'block';

        // Show first question
        showQuestion(0);

    } catch (error) {
        console.error('Error loading election data:', error);
        alert('Fehler beim Laden der Fragen. Bitte versuchen Sie es später erneut.');
    }
}

// Show question
function showQuestion(index) {
    const questionCard = document.querySelector('.question-card');

    const direction = typeof navigationDirection !== 'undefined' ? navigationDirection : 'forward';

    const exitClass = direction === 'forward' ? 'slide-out-left' : 'slide-out-right';
    const enterClass = direction === 'forward' ? 'slide-in-right' : 'slide-in-left';

    if (questionCard && currentQuestionIndex !== index) {
        // Scroll-Position fixieren für die gesamte Animationsdauer
        const scrollY = window.pageYOffset;
        const body = document.body;
        const html = document.documentElement;

        // Aktuelles padding-top speichern
        const currentPaddingTop = window.getComputedStyle(body).paddingTop;

        // Body fixieren
        body.style.position = 'fixed';
        body.style.top = `-${scrollY}px`;
        body.style.left = '0';
        body.style.right = '0';
        body.style.width = '100%';
        body.style.paddingTop = currentPaddingTop; // Padding explizit beibehalten
        //body.style.overflowY = 'scroll'; // Verhindert Layout-Shift durch Scrollbar

        questionCard.classList.add('animating');
        questionCard.classList.add(exitClass);

        animationTimeout(() => {
            updateQuestionContent(index);
            questionCard.classList.remove(exitClass);
            questionCard.classList.add(enterClass);

            animationTimeout(() => {
                questionCard.classList.remove(enterClass, 'animating');

                // Body-Fixierung aufheben
                body.style.position = '';
                body.style.top = '';
                body.style.left = '';
                body.style.right = '';
                body.style.width = '';
                body.style.paddingTop = '';
                body.style.overflowY = '';

                // Scroll-Position wiederherstellen
                window.scrollTo(0, scrollY);
            }, 400);
        }, 400);
    } else {
        updateQuestionContent(index);
    }
}

// Update question content
function updateQuestionContent(index) {
    currentQuestionIndex = index;
    const question = electionData.questions[index];

    // Update header
    document.getElementById('current-question-number').textContent = index + 1;
    document.getElementById('category-display').textContent = question.category;

    // Update question card
    const categoryContainer = document.getElementById('question-category-container').innerHTML = getCategoryInnerHTML(question);
    document.getElementById('question-text').textContent = question.text;
    document.getElementById('question-description').textContent = question.description || '';

    // Build rating options
    buildRatingOptions(electionData.rating_type, question.uid);

    // Update importance checkbox
    const importanceCheckbox = document.getElementById('importance-checkbox');
    const isImportant = userImportance[index] === 2;
    importanceCheckbox.checked = isImportant;
    updateImportanceContainerState(isImportant);

    // Update navigation buttons
    document.getElementById('btn-previous').disabled = currentQuestionIndex === 0;

    const nextButton = document.getElementById('btn-next');
    nextButton.disabled = userAnswers[currentQuestionIndex] === null;

    // Update progress bar
    const progress = ((index + 1) / electionData.questions.length) * 100;
    const progressBar = document.getElementById('progress-bar');
    progressBar.style.width = progress + '%';
    progressBar.setAttribute('aria-valuenow', Math.round(progress));

}

// Build rating options
function buildRatingOptions(ratingType, questionId) {
    const container = document.getElementById('rating-container');
    container.innerHTML = '';

    const currentAnswer = userAnswers[currentQuestionIndex];

    if (ratingType === RATING_TYPES.YES_NO) {
        container.className = 'rating-yesno-row';
    } else {
        container.className = 'rating-options-row';
    }

    let options = [];
    if (ratingType === RATING_TYPES.AGREE_DISAGREE) {
        options = [
            { value: 'strongly_agree', label: 'Stimme voll zu', icon: 'hand-thumbs-up-fill', color: 'text-success' },
            { value: 'agree', label: 'Stimme eher zu', icon: 'hand-thumbs-up', color: 'text-success' },
            { value: 'neutral', label: 'Neutral', icon: 'dash-circle', color: 'text-secondary' },
            { value: 'disagree', label: 'Stimme eher nicht zu', icon: 'hand-thumbs-down', color: 'text-danger' },
            { value: 'strongly_disagree', label: 'Stimme überhaupt nicht zu', icon: 'hand-thumbs-down-fill', color: 'text-danger' }
        ];
    } else if (ratingType === RATING_TYPES.NO_NEUTRAL) {
        options = [
            { value: 'strongly_agree', label: 'Stimme voll zu', icon: 'hand-thumbs-up-fill', color: 'text-success' },
            { value: 'agree', label: 'Stimme eher zu', icon: 'hand-thumbs-up', color: 'text-success' },
            { value: 'disagree', label: 'Stimme eher nicht zu', icon: 'hand-thumbs-down', color: 'text-danger' },
            { value: 'strongly_disagree', label: 'Stimme überhaupt nicht zu', icon: 'hand-thumbs-down-fill', color: 'text-danger' }
        ];
    } else {
        options = [
            { value: 'yes', label: 'Stimme zu', icon: 'check-circle-fill', color: 'text-success' },
            { value: 'neutral', label: 'Neutral', icon: 'dash-circle', color: 'text-secondary' },
            { value: 'no', label: 'Lehne ab', icon: 'x-circle-fill', color: 'text-danger' }
        ];
    }

    options.forEach(opt => {
        const isSelected = currentAnswer === opt.value;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `rating-option ${isSelected ? 'selected' : ''}`;
        btn.setAttribute('data-value', opt.value);
        btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        btn.tabIndex = 0;
        btn.innerHTML = `
            <div class="rating-option-content">
                <i class="bi bi-${opt.icon} ${opt.color}" aria-hidden="true"></i>
                <div class="rating-label">${opt.label}</div>
            </div>
        `;

        btn.addEventListener('click', () => {
            container.querySelectorAll('.rating-option').forEach(b => {
                b.classList.remove('selected');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('selected');
            btn.setAttribute('aria-pressed', 'true');

            userAnswers[currentQuestionIndex] = opt.value;
            document.getElementById('btn-next').disabled = false;
        });

        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                btn.click();
            }
        });

        container.appendChild(btn);
    });
}

// Navigation functions
function previousQuestion() {
    // Focus sofort entfernen, bevor Animation startet
    document.getElementById('btn-previous').blur();

    if (currentQuestionIndex > 0) {
        navigationDirection = 'backward';
        showQuestion(currentQuestionIndex - 1);
    }
}

function nextQuestion() {
    // Focus sofort entfernen, bevor Animation startet
    document.getElementById('btn-next').blur();

    navigationDirection = 'forward';
    if (currentQuestionIndex < electionData.questions.length - 1) {
        showQuestion(currentQuestionIndex + 1);
    } else {
        showResults();
    }
}

function skipQuestion() {
    // Focus sofort entfernen, bevor Animation startet
    document.getElementById('btn-skip').blur();

    userAnswers[currentQuestionIndex] = null;
    userImportance[currentQuestionIndex] = 1;
    navigationDirection = 'forward';
    nextQuestion();
}

// Calculate and show results
function calculateMatches() {
    const results = [];

    const pointValues = {
        'strongly_agree': 2,
        'agree': 1,
        'neutral': 0,
        'disagree': -1,
        'strongly_disagree': -2,
        'yes': 2,
        'no': -2
    };

    electionData.parties.forEach(party => {
        let totalPoints = 0;
        let maxPossiblePoints = 0;
        let agreedQuestions = 0;

        // Prüfen ob Partei teilgenommen hat
        const hasParticipated = party.responses && party.responses.length > 0;

        electionData.questions.forEach((question, index) => {
            const userAnswer = userAnswers[index];
            if (userAnswer === null) return;

            const partyResponse = party.responses.find(
                r => r.question_uid === question.uid
            );
            if (!partyResponse) return;

            const userPoints = pointValues[userAnswer] ?? 0;
            const partyPoints = pointValues[partyResponse.value] ?? 0;

            const difference = Math.abs(userPoints - partyPoints);
            const maxDifference = 4;
            const basePoints = maxDifference - difference;

            const weighting = userImportance[index] === 2 ? 2 : 1;

            totalPoints += basePoints * weighting;
            maxPossiblePoints += maxDifference * weighting;
            if (difference === 0) agreedQuestions++;
        });

        const matchPercentage = maxPossiblePoints > 0
            ? Math.round((totalPoints / maxPossiblePoints) * 1000) / 10
            : 0;

        results.push({
            party: {
                uid: party.uid,
                name: party.name,
                full_name: party.full_name || '',
                logo: party.logo || ''
            },
            matchPercentage: matchPercentage,
            totalPoints: totalPoints,
            maxPossiblePoints: maxPossiblePoints,
            agreedQuestions: agreedQuestions,
            hasParticipated: hasParticipated
        });
    });

    results.sort((a, b) => {
        // Parteien ohne Teilnahme ans Ende sortieren
        if (a.hasParticipated !== b.hasParticipated) {
            return b.hasParticipated ? 1 : -1;
        }

        // Bei teilnehmenden Parteien: nach Match-Prozentsatz sortieren
        if (b.matchPercentage !== a.matchPercentage) {
            return b.matchPercentage - a.matchPercentage;
        }
        return b.agreedQuestions - a.agreedQuestions;
    });

    return results;
}

function animatePercentage(element, targetPercentage, delay) {
    animationTimeout(() => {
        // Bei deaktivierten Animationen sofort Endwert setzen
        if (prefersReducedMotion) {
            element.textContent = targetPercentage.toFixed(1).replace('.', ',') + '%';
            return;
        }

        element.classList.add('counting');
        let currentPercentage = 0;
        const steps = 30;
        const increment = targetPercentage / steps;
        const duration = 800;
        const stepDuration = duration / steps;

        const counter = setInterval(() => {
            currentPercentage += increment;
            if (currentPercentage >= targetPercentage) {
                currentPercentage = targetPercentage;
                clearInterval(counter);
                element.classList.remove('counting');
            }
            element.textContent = currentPercentage.toFixed(1).replace('.', ',') + '%';
        }, stepDuration);
    }, delay);
}

function displayResults(results) {
    const container = document.getElementById('results-container');
    container.innerHTML = '';

    results.forEach((result, index) => {
        const rank = index + 1;
        const matchColor = result.matchPercentage >= 70 ? 'success' :
            result.matchPercentage >= 50 ? 'warning' : 'danger';

        const card = document.createElement('div');
        card.className = 'col-12 mb-3';

        const full_name = result.party.full_name || '';

        // Badge für Parteien ohne Teilnahme
        const participationBadge = !result.hasParticipated ? `
            <div class="alert alert-warning no-participation-badge mb-2" role="alert">
                <i class="bi bi-info-circle-fill me-2 text-warning"></i>
                <strong>Keine Stellungnahme vorhanden</strong>
            </div>
        ` : '';

        // Ergebnisanzeige nur für teilnehmende Parteien
        const matchPercentageDisplay = result.hasParticipated ? `
            <div class="match-percentage text-${matchColor}" data-target="${result.matchPercentage}">0%</div>
            <small class="text-muted d-block">${result.agreedQuestions} genaue Übereinstimmungen</small>
        ` : `
            <div class="match-percentage text-muted">–</div>
            <small class="text-muted d-block">Keine Antworten</small>
        `;

        const progressBarDisplay = result.hasParticipated ? `
            <div class="col-12 mt-3">
                <div class="progress" style="height: 10px;">
                    <div class="progress-bar bg-${matchColor}" role="progressbar" 
                        style="width: 0%;" 
                        aria-valuenow="${result.matchPercentage}" aria-valuemin="0" aria-valuemax="100">
                    </div>
                </div>
            </div>
        ` : '';

        card.innerHTML = `
            <a href="partei-${result.party.uid}.html" class="text-decoration-none">
                <div class="card result-card clickable-card ${!result.hasParticipated ? 'no-participation' : ''}">
                    <div class="card-body">
                        ${participationBadge}
                        <div class="row align-items-center">
                            <div class="col-auto">
                                <div class="position-relative">
                                    <img src="${result.party.logo}" alt="${result.party.name}" 
                                        class="rounded" 
                                        style="width: 70px; height: 70px; object-fit: contain;">
                                    ${result.hasParticipated ? `
                                    <div class="position-absolute bottom-0 end-0 badge bg-${matchColor} rounded-circle" 
                                        style="width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: 600; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.15);">
                                        ${rank}
                                    </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="col">
                                <h5 class="mb-1 text-dark">${result.party.name}</h5>
                                <p class="text-muted mb-0 small">${full_name}</p>
                            </div>
                            <div class="col-auto text-end">
                                ${matchPercentageDisplay}
                                <small class="text-primary mt-1 d-inline-flex align-items-center">
                                    Details anzeigen <i class="bi bi-arrow-right ms-1"></i>
                                </small>
                            </div>
                            ${progressBarDisplay}
                        </div>
                    </div>
                </div>
            </a>
        `;
        container.appendChild(card);

        const resultCard = card.querySelector('.result-card');

        if (prefersReducedMotion) {
            // Keine Animationen - alles sofort anzeigen
            resultCard.classList.add('animation-complete');

            if (result.hasParticipated) {
                const progressBar = resultCard.querySelector('.progress-bar');
                const percentageEl = resultCard.querySelector('.match-percentage');

                progressBar.style.width = `${result.matchPercentage}%`;
                percentageEl.textContent = `${result.matchPercentage}%`;
            }
        } else {
            // Mit Animationen
            resultCard.offsetHeight;

            requestAnimationFrame(() => {
                resultCard.classList.add('animate-in');
                resultCard.style.animationDelay = `${index * 0.1}s`;

                if (result.hasParticipated) {
                    const progressBar = resultCard.querySelector('.progress-bar');
                    const percentageEl = resultCard.querySelector('.match-percentage');

                    animationTimeout(() => {
                        progressBar.style.width = `${result.matchPercentage}%`;
                        animatePercentage(percentageEl, result.matchPercentage, 0);
                    }, index * 100 + 400);
                }

                animationTimeout(() => {
                    resultCard.classList.add('animation-complete');
                }, index * 100 + 1400);
            });
        }
    });
}

function showResults() {
    const results = calculateMatches();

    const answeredCount = userAnswers.filter(a => a !== null).length;
    document.getElementById('answered-questions-count').textContent = answeredCount;

    // Ergebnisse im sessionStorage speichern
    saveResultsToSession(results, answeredCount);

    displayResults(results);

    document.getElementById('question-view').style.display = 'none';
    document.getElementById('results-view').style.display = 'block';

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Modal nach kurzer Verzögerung anzeigen, damit Animationen zuerst laufen
    animationTimeout(() => {
        showDisclaimerModal();
    }, 1000);
}

function restartQuiz() {
    currentQuestionIndex = 0;
    userAnswers = new Array(electionData.questions.length).fill(null);
    userImportance = new Array(electionData.questions.length).fill(1);

    // Gespeicherte Ergebnisse aus sessionStorage löschen
    clearSavedResults();

    document.getElementById('results-view').style.display = 'none';
    document.getElementById('question-view').style.display = 'block';

    showQuestion(0);
}

// SessionStorage Funktionen
function saveResultsToSession(results, answeredCount) {
    try {
        const sessionData = {
            results: results,
            answeredCount: answeredCount,
            userAnswers: userAnswers,
            userImportance: userImportance,
            timestamp: new Date().toISOString()
        };
        sessionStorage.setItem('electionResults', JSON.stringify(sessionData));
    } catch (error) {
        console.error('Fehler beim Speichern der Ergebnisse:', error);
    }
}

function loadResultsFromSession() {
    try {
        const savedData = sessionStorage.getItem('electionResults');
        if (!savedData) return null;

        return JSON.parse(savedData);
    } catch (error) {
        console.error('Fehler beim Laden der Ergebnisse:', error);
        return null;
    }
}

function clearSavedResults() {
    try {
        sessionStorage.removeItem('electionResults');
    } catch (error) {
        console.error('Fehler beim Löschen der Ergebnisse:', error);
    }
}

function checkForSavedResults() {
    const savedData = loadResultsFromSession();
    if (savedData && savedData.results) {
        // Button zum Wiederherstellen der Ergebnisse anzeigen
        showRestoreResultsButton();
    }
}

// =============================================================================
// Tutorial System
// =============================================================================

const tutorialSteps = [
    {
        title: 'Willkommen zum Wahlcheck!',
        text: 'In diesem Tutorial zeigen wir dir, wie du den Wahlcheck bedienst und das Beste aus deinem Ergebnis herausholst.',
        icon: 'bi bi-emoji-smile-fill'
    },
    {
        target: '#election-title',
        title: 'Wahlbeschreibung',
        text: 'Hier siehst du den Titel der Wahl, für die du dich orientierst.',
        icon: 'bi bi-info-circle-fill'
    },
    {
        target: '#question-text',
        title: 'Die These',
        text: 'Hier wird die konkrete These oder Aussage angezeigt, zu der du deine Meinung abgeben kannst. Lies sie aufmerksam durch, bevor du antwortest.',
        icon: 'bi-chat-quote-fill'
    },
    {
        target: '#question-category-container',
        title: 'Kategorien der These',
        text: 'Hier siehst du die Kategorien der aktuellen These. Die hervorgehobenen Badges sind Hauptkategorien (z.B. Überregional, Land Berlin), weitere Badges zeigen Unterkategorien.',
        icon: 'bi-tags-fill'
    },
    {
        target: '#rating-container',
        title: 'These beantworten',
        text: 'Wähle eine Antwort aus: Stimme zu (grün), Neutral (grau) oder Lehne ab (rot). Je nach Wahlcheck können auch differenziertere Optionen verfügbar sein.',
        icon: 'bi-hand-thumbs-up-fill'
    },
    {
        target: '.importance-container',
        title: 'Besonders wichtig',
        text: 'Markiere Themen, die dir besonders am Herzen liegen. Diese werden bei der Auswertung stärker gewichtet (doppeltes Gewicht).',
        icon: 'bi-star-fill'
    },
    {
        target: '.question-card .d-flex.flex-column-reverse',
        title: 'Navigation',
        text: 'Mit "Weiter" gelangst du zur nächsten These (nur nach einer Auswahl möglich), "Zurück" zur vorherigen und "Überspringen" lässt eine These aus.',
        icon: 'bi-arrow-left-right'
    },
    {
        target: '.progress',
        title: 'Fortschrittsbalken',
        text: 'Hier siehst du deinen Fortschritt durch alle Thesen.',
        icon: 'bi-graph-up'
    },
    {
        target: '#current-question',
        title: 'Genauer Fortschritt',
        text: 'Hier siehst du, welche These du gerade beantwortest und wie viele insgesamt vorhanden sind.',
        icon: 'bi-list-ol'
    },
    {
        target: '#btn-help',
        title: 'Hilfe jederzeit verfügbar',
        text: 'Mit diesem Button kannst du das Tutorial jederzeit wieder aufrufen, falls du eine Funktion vergessen hast.',
        icon: 'bi-question-circle-fill'
    }
];

let currentTutorialStep = 0;
let tutorialActive = false;
let tutorialScrollListener = null;
let currentHighlightSelector = null;
let previousMobilePosition = null; // Trackt vorherige Position auf Mobile (top/bottom)
let isChangingStep = false; // Verhindert Animationen während Schrittwechseln
let adjustPositionDebounceTimer = null; // Debounce für Position-Anpassungen
let restoreNotificationWasVisible = false; // Merkt sich ob Restore-Modal vor Tutorial sichtbar war

function showTutorialIfFirstVisit() {
    // Prüfen ob das Tutorial in dieser Sitzung bereits angezeigt wurde
    const hasSeenTutorial = sessionStorage.getItem('wahlcheck_tutorial_seen');

    // Prüfen ob bereits Ergebnisse vorhanden sind
    const savedData = loadResultsFromSession();

    // Tutorial nur anzeigen, wenn in dieser Sitzung noch nicht gesehen UND keine gespeicherten Ergebnisse vorhanden sind
    if (!hasSeenTutorial && !savedData) {
        // Warten bis die Seite vollständig geladen ist
        animationTimeout(() => {
            startTutorial();
        }, 800);
    }
}

function startTutorial() {
    currentTutorialStep = 0;
    tutorialActive = true;

    // Restore-Notification mit Animation verstecken falls sichtbar
    const restoreNotification = document.getElementById('restore-results-notification');
    if (restoreNotification && !restoreNotification.classList.contains('fade-out')) {
        restoreNotificationWasVisible = true;
        if (prefersReducedMotion) {
            // Keine Animation - Notification direkt verstecken
            restoreNotification.style.display = 'none';
        } else {
            // Inline-Styles zurücksetzen damit Animation greift
            restoreNotification.style.opacity = '';
            restoreNotification.style.transform = '';
            // Fade-Out Animation triggern
            restoreNotification.classList.remove('fade-in');
            restoreNotification.classList.add('fade-out');
            restoreNotification.addEventListener('animationend', function handleHide() {
                restoreNotification.removeEventListener('animationend', handleHide);
                restoreNotification.style.display = 'none';
                restoreNotification.classList.remove('fade-out');
            });
        }
    } else {
        restoreNotificationWasVisible = false;
    }

    // Tutorial-Overlay anzeigen
    const overlay = document.getElementById('tutorial-overlay');
    if (!overlay) return;

    overlay.style.display = 'block';
    // Opacity wird erst nach Positionierung gesetzt

    // Auf Mobile: Initiale Slide-In Animation triggern
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
        const tutorialBox = document.querySelector('.tutorial-box');
        if (tutorialBox) {
            tutorialBox.classList.add('position-bottom'); // Startet unten
            tutorialBox.classList.add('animate-in');
            // Animation nach Abschluss entfernen
            animationTimeout(() => {
                tutorialBox.classList.remove('animate-in');
            }, 400);
        }
    }

    // Event Listener für Tutorial-Buttons
    document.getElementById('tutorial-next').addEventListener('click', nextTutorialStep);
    document.getElementById('tutorial-prev').addEventListener('click', prevTutorialStep);
    document.querySelector('.tutorial-close').addEventListener('click', closeTutorial);

    // Warte bis Fonts und CSS vollständig geladen sind bevor Tutorial startet
    // Dies verhindert Positionierungsprobleme beim ersten Laden
    const showFirstStep = () => {
        showTutorialStep(0);
        sessionStorage.setItem('wahlcheck_tutorial_seen', 'true');
        // Overlay sichtbar machen, nachdem die Box positioniert wurde
        animationTimeout(() => {
            overlay.classList.add('visible');
        }, 200);
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
        document.fonts.ready.then(() => {
            // Zusätzlich ein Frame warten um sicher zu sein
            requestAnimationFrame(() => {
                showFirstStep();
            });
        });
    } else {
        // Fonts bereits geladen oder nicht verfügbar
        requestAnimationFrame(() => {
            showFirstStep();
        });
    }
}

function showTutorialStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= tutorialSteps.length) {
        closeTutorial();
        return;
    }

    currentTutorialStep = stepIndex;
    const step = tutorialSteps[stepIndex];

    // Tutorial Box Content aktualisieren
    const tutorialBox = document.querySelector('.tutorial-box');
    const tutorialIcon = tutorialBox.querySelector('.tutorial-icon i');
    const tutorialTitle = tutorialBox.querySelector('.tutorial-title');
    const tutorialText = tutorialBox.querySelector('.tutorial-text');
    const stepCounter = tutorialBox.querySelector('.tutorial-step-counter');
    const prevButton = document.getElementById('tutorial-prev');
    const nextButton = document.getElementById('tutorial-next');

    const isMobile = window.innerWidth <= 768;

    // Flag setzen: Schrittwechsel ist aktiv
    isChangingStep = true;

    // Auf Mobile: Keine Fade-Animation, Content direkt ändern
    if (isMobile) {
        // Animation-Klassen zurücksetzen
        tutorialBox.classList.remove('animate-in', 'animate-out', 'animate-in-centered');

        // Icon setzen
        tutorialIcon.className = `bi ${step.icon}`;

        // Titel und Text setzen
        tutorialTitle.textContent = step.title;
        tutorialText.textContent = step.text;

        // Schrittzähler aktualisieren
        stepCounter.textContent = `Schritt ${stepIndex + 1} von ${tutorialSteps.length}`;

        // Buttons aktualisieren
        prevButton.style.display = stepIndex > 0 ? 'inline-block' : 'none';

        if (stepIndex === tutorialSteps.length - 1) {
            nextButton.innerHTML = '<i class="bi bi-check-lg me-1"></i>Tutorial beenden';
        } else {
            nextButton.innerHTML = 'Weiter<i class="bi bi-arrow-right ms-1"></i>';
        }

        // Ziel-Element hervorheben oder Box zentrieren
        if (step.target) {
            highlightElement(step.target);
        } else {
            centerTutorialBox();
        }

        // Flag zurücksetzen NACH Abschluss des Scrollens
        // 900ms gibt genug Zeit für smooth-scroll (800ms) + Buffer
        animationTimeout(() => {
            isChangingStep = false;
        }, 100);
    } else {
        // Desktop: Fade-Animation wie bisher
        tutorialBox.classList.add('tutorial-box-hidden');

        animationTimeout(() => {
            tutorialBox.classList.remove('animate-in', 'animate-out', 'animate-in-centered');

            tutorialIcon.className = `bi ${step.icon}`;
            tutorialTitle.textContent = step.title;
            tutorialText.textContent = step.text;
            stepCounter.textContent = `Schritt ${stepIndex + 1} von ${tutorialSteps.length}`;
            prevButton.style.display = stepIndex > 0 ? 'inline-block' : 'none';

            if (stepIndex === tutorialSteps.length - 1) {
                nextButton.innerHTML = '<i class="bi bi-check-lg me-1"></i>Tutorial beenden';
            } else {
                nextButton.innerHTML = 'Weiter<i class="bi bi-arrow-right ms-1"></i>';
            }

            if (step.target) {
                highlightElement(step.target);
            } else {
                centerTutorialBox();
            }

            animationTimeout(() => {
                tutorialBox.classList.remove('tutorial-box-hidden');
                // Flag zurücksetzen nach Fade-In
                animationTimeout(() => {
                    isChangingStep = false;
                }, 100);
            }, 50);
        }, 200);
    }
}

function centerTutorialBox() {
    const backdrop = document.querySelector('.tutorial-backdrop');
    const highlight = document.querySelector('.tutorial-highlight');
    const spotlight = document.querySelector('.tutorial-spotlight');
    const tutorialBox = document.querySelector('.tutorial-box');

    if (!backdrop || !highlight || !spotlight || !tutorialBox) return;

    // Backdrop und Spotlight sanft umschalten (während Box unsichtbar ist)
    backdrop.classList.add('no-target');
    spotlight.style.display = 'none';
    highlight.style.display = 'none';

    // Scroll-Listener entfernen
    if (tutorialScrollListener) {
        window.removeEventListener('scroll', tutorialScrollListener);
        tutorialScrollListener = null;
    }
    currentHighlightSelector = null;

    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
        // Mobile: Standard Footer-Position
        tutorialBox.style.position = 'fixed';
        tutorialBox.style.left = '0';
        tutorialBox.style.top = 'auto';
        tutorialBox.style.transform = 'none';
        tutorialBox.classList.remove('position-top');
        tutorialBox.classList.add('position-bottom');
    } else {
        // Desktop: Zentriert mit position: absolute (wie alle anderen Positionierungen)
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;

        // Alle Inline-Styles zurücksetzen um CSS-Dimensionen zu bekommen
        tutorialBox.style.position = '';
        tutorialBox.style.top = '';
        tutorialBox.style.left = '';
        tutorialBox.style.transform = '';

        // Force Reflow um korrekte Dimensionen zu erhalten
        void tutorialBox.offsetHeight;
        void tutorialBox.offsetWidth;

        const boxRect = tutorialBox.getBoundingClientRect();

        const top = scrollTop + (viewportHeight - boxRect.height) / 2;
        const left = scrollLeft + (viewportWidth - boxRect.width) / 2;

        // Jetzt Position setzen
        tutorialBox.style.position = 'absolute';
        tutorialBox.style.top = top + 'px';
        tutorialBox.style.left = left + 'px';
        tutorialBox.style.transform = 'none';
        tutorialBox.classList.remove('position-top', 'position-bottom');

        // Spezielle Animation für zentrierte Box
        tutorialBox.classList.remove('animate-in', 'animate-out');
        void tutorialBox.offsetWidth; // Force reflow
        tutorialBox.classList.add('animate-in-centered');
    }
}

function highlightElement(selector) {
    const targetElement = document.querySelector(selector);
    const backdrop = document.querySelector('.tutorial-backdrop');
    const highlight = document.querySelector('.tutorial-highlight');
    const spotlight = document.querySelector('.tutorial-spotlight');
    const tutorialBox = document.querySelector('.tutorial-box');

    if (!targetElement || !backdrop || !highlight || !spotlight || !tutorialBox) return;

    // Warte bis Target-Element gerendert ist (wichtig beim ersten Laden)
    const rect = targetElement.getBoundingClientRect();

    // Prüfe ob Target-Element gültige Dimensionen hat
    if (rect.width === 0 || rect.height === 0) {
        console.warn('Target element not yet rendered, retrying...', selector);
        setTimeout(() => {
            highlightElement(selector);
        }, 100);
        return;
    }

    // Backdrop und Spotlight sanft umschalten (während Box unsichtbar ist)
    backdrop.classList.remove('no-target');
    spotlight.style.display = 'block';
    highlight.style.display = 'block';

    // Aktuellen Selector speichern
    currentHighlightSelector = selector;

    // Tutorial-Box Styles zurücksetzen (wichtig nach centerTutorialBox)
    // Muss VOR positionTutorialBox passieren, damit Dimensionen korrekt sind
    const isMobile = window.innerWidth <= 768;
    if (!isMobile) {
        // Desktop: Setze konsistente Basis-Styles für korrekte Dimensionsmessung
        tutorialBox.style.position = 'absolute';
        tutorialBox.style.top = '0';
        tutorialBox.style.left = '0';
        tutorialBox.style.transform = 'none';
        tutorialBox.style.bottom = 'auto';
        tutorialBox.style.right = 'auto';
        tutorialBox.classList.remove('position-top', 'position-bottom');

        // Force Reflow um sicherzustellen dass Styles angewendet sind
        void tutorialBox.offsetHeight;
        void tutorialBox.offsetWidth;
    }

    // Element hervorheben
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

    const padding = 10;

    // Auf Mobile: fixed positioning damit Hervorhebung beim Scrollen mitkommt
    if (isMobile) {
        const top = rect.top - padding;
        const left = rect.left - padding;
        const width = rect.width + padding * 2;
        const height = rect.height + padding * 2;

        spotlight.style.position = 'fixed';
        highlight.style.position = 'fixed';
        // Keine Transition auf Mobile - Hervorhebung soll nicht animiert werden
        spotlight.style.transition = 'none';
        highlight.style.transition = 'none';

        spotlight.style.top = top + 'px';
        spotlight.style.left = left + 'px';
        spotlight.style.width = width + 'px';
        spotlight.style.height = height + 'px';
        spotlight.style.display = 'block';

        highlight.style.top = top + 'px';
        highlight.style.left = left + 'px';
        highlight.style.width = width + 'px';
        highlight.style.height = height + 'px';
        highlight.style.display = 'block';

        // Scroll-Listener entfernen falls vorhanden
        if (tutorialScrollListener) {
            window.removeEventListener('scroll', tutorialScrollListener);
        }

        // Neuer Scroll-Listener für Mobile
        tutorialScrollListener = function () {
            updateHighlightPosition();
        };
        window.addEventListener('scroll', tutorialScrollListener, { passive: true });

    } else {
        // Desktop: absolute positioning
        const top = rect.top + scrollTop - padding;
        const left = rect.left + scrollLeft - padding;
        const width = rect.width + padding * 2;
        const height = rect.height + padding * 2;

        spotlight.style.position = 'absolute';
        highlight.style.position = 'absolute';

        spotlight.style.top = top + 'px';
        spotlight.style.left = left + 'px';
        spotlight.style.width = width + 'px';
        spotlight.style.height = height + 'px';
        spotlight.style.display = 'block';

        highlight.style.top = top + 'px';
        highlight.style.left = left + 'px';
        highlight.style.width = width + 'px';
        highlight.style.height = height + 'px';
        highlight.style.display = 'block';

        // Scroll-Listener auch auf Desktop aktivieren
        if (tutorialScrollListener) {
            window.removeEventListener('scroll', tutorialScrollListener);
        }
        tutorialScrollListener = function () {
            updateHighlightPosition();
        };
        window.addEventListener('scroll', tutorialScrollListener, { passive: true });
    }

    // Tutorial Box positionieren
    // Warte ein Frame um sicherzustellen dass Styles angewendet sind
    requestAnimationFrame(() => {
        positionTutorialBox(rect, scrollTop, scrollLeft);

        // Auf Mobile: Initiale Position ohne Verdeckungs-Check
        // Position wird erst nach automatischem Scrollen geprüft
        if (isMobile) {
            const tutorialBox = document.querySelector('.tutorial-box');
            if (tutorialBox) {
                // Setze Standardposition (bottom) ohne zu prüfen ob was verdeckt wird
                tutorialBox.classList.remove('position-top', 'position-bottom');
                tutorialBox.classList.add('position-bottom');
                previousMobilePosition = 'bottom';
            }
        }
    });

    // Zu Element scrollen
    if (isMobile) {
        // Scroll-Listener temporär entfernen während des automatischen Scrollens
        if (tutorialScrollListener) {
            window.removeEventListener('scroll', tutorialScrollListener);
        }

        // Element sanft in den Viewport bringen
        const targetTop = rect.top + scrollTop;
        const viewportHeight = window.innerHeight;
        const tutorialBoxHeight = 280; // Ungefähre Höhe der Tutorial-Box als Footer
        const desiredScrollTop = targetTop - (viewportHeight - tutorialBoxHeight) / 2;

        window.scrollTo({
            top: Math.max(0, desiredScrollTop),
            behavior: 'smooth'
        });

        // Während der Scroll-Animation kontinuierlich Position aktualisieren
        let scrollAnimationFrame;
        const updateDuringScroll = () => {
            if (currentHighlightSelector) {
                updateHighlightPosition();
                scrollAnimationFrame = requestAnimationFrame(updateDuringScroll);
            }
        };
        scrollAnimationFrame = requestAnimationFrame(updateDuringScroll);

        // Nach Abschluss des Scrollens: Animation stoppen und Listener aktivieren
        // 800ms ist genug Zeit für smooth-scroll Animation
        animationTimeout(() => {
            // Animation-Frame stoppen
            if (scrollAnimationFrame) {
                cancelAnimationFrame(scrollAnimationFrame);
            }
            
            // Finale Position nach dem Scrollen aktualisieren
            updateHighlightPosition();
            
            // Scroll-Listener wieder aktivieren für manuelles Scrollen
            tutorialScrollListener = function () {
                updateHighlightPosition();
            };
            window.addEventListener('scroll', tutorialScrollListener, { passive: true });
        }, 800);
    } else {
        // Desktop: Smooth scroll mit kontinuierlicher Position-Aktualisierung
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Während der Scroll-Animation kontinuierlich Position aktualisieren
        let scrollAnimationFrame;
        const updateDuringScroll = () => {
            if (currentHighlightSelector) {
                updateHighlightPosition();
                scrollAnimationFrame = requestAnimationFrame(updateDuringScroll);
            }
        };
        scrollAnimationFrame = requestAnimationFrame(updateDuringScroll);

        // Nach Abschluss des Scrollens: Animation stoppen
        // 800ms ist genug Zeit für smooth-scroll Animation
        animationTimeout(() => {
            // Animation-Frame stoppen
            if (scrollAnimationFrame) {
                cancelAnimationFrame(scrollAnimationFrame);
            }
            
            // Finale Position nach dem Scrollen aktualisieren
            updateHighlightPosition();
        }, 800);
    }
}

function updateHighlightPosition() {
    if (!currentHighlightSelector) return;

    const targetElement = document.querySelector(currentHighlightSelector);
    const highlight = document.querySelector('.tutorial-highlight');
    const spotlight = document.querySelector('.tutorial-spotlight');

    if (!targetElement || !highlight || !spotlight) return;

    const isMobile = window.innerWidth <= 768;
    const rect = targetElement.getBoundingClientRect();
    const padding = 10;

    let top, left;
    const width = rect.width + padding * 2;
    const height = rect.height + padding * 2;

    if (isMobile) {
        // Mobile: fixed positioning - viewport-relative Koordinaten
        top = rect.top - padding;
        left = rect.left - padding;
    } else {
        // Desktop: absolute positioning - page-relative Koordinaten
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        top = rect.top + scrollTop - padding;
        left = rect.left + scrollLeft - padding;
    }

    spotlight.style.top = top + 'px';
    spotlight.style.left = left + 'px';
    spotlight.style.width = width + 'px';
    spotlight.style.height = height + 'px';

    highlight.style.top = top + 'px';
    highlight.style.left = left + 'px';
    highlight.style.width = width + 'px';
    highlight.style.height = height + 'px';

    // Auf Mobile: Tutorial-Box Position anpassen (mit Debounce)
    if (isMobile && !isChangingStep) {
        // Debounce um zu viele Position-Updates zu vermeiden
        if (adjustPositionDebounceTimer) {
            clearTimeout(adjustPositionDebounceTimer);
        }
        adjustPositionDebounceTimer = setTimeout(() => {
            adjustTutorialBoxPosition(rect);
        }, 50); // Schnellere Reaktion für bessere UX
    }
}

function adjustTutorialBoxPosition(targetRect) {
    const tutorialBox = document.querySelector('.tutorial-box');
    if (!tutorialBox) return;

    // Keine Positionsänderung während Schrittwechsel
    if (isChangingStep) return;

    const viewportHeight = window.innerHeight;

    // Standardmäßig immer unten positionieren
    let newPosition = 'bottom';

    // Prüfen ob Box in bottom-Position das hervorgehobene Element verdecken würde
    const boxHeight = tutorialBox.offsetHeight || 280; // Fallback-Höhe
    const boxTopWhenAtBottom = viewportHeight - boxHeight;
    const wouldCoverElement = boxTopWhenAtBottom < targetRect.bottom;

    // Nur zu 'top' wechseln wenn Element verdeckt würde
    if (wouldCoverElement) {
        newPosition = 'top';
    }

    // Setze Position nur wenn sie sich geändert hat
    if (previousMobilePosition !== newPosition) {
        tutorialBox.classList.remove('position-top', 'position-bottom');
        tutorialBox.classList.add(`position-${newPosition}`);
        previousMobilePosition = newPosition;
    }
}

function positionTutorialBox(targetRect, scrollTop, scrollLeft) {
    const tutorialBox = document.querySelector('.tutorial-box');
    const isMobile = window.innerWidth <= 768;

    if (!isMobile) {
        // Desktop: Setze position:absolute BEVOR wir Dimensionen messen
        // Entferne transform und setze temporäre Werte um Box aus dem Flow zu nehmen
        tutorialBox.style.position = 'absolute';
        tutorialBox.style.top = '0';
        tutorialBox.style.left = '0';
        tutorialBox.style.transform = 'none';
        tutorialBox.style.bottom = 'auto';
        tutorialBox.style.right = 'auto';

        // Force reflow um sicherzustellen, dass Box-Dimensionen korrekt sind
        void tutorialBox.offsetHeight;
        void tutorialBox.offsetWidth;
    }

    const boxRect = tutorialBox.getBoundingClientRect();

    if (isMobile) {
        // Mobile: Fixed positioning am unteren Rand
        tutorialBox.style.position = 'fixed';
        tutorialBox.style.left = '0';
        tutorialBox.style.top = 'auto';
        tutorialBox.style.bottom = 'auto';
        tutorialBox.style.right = 'auto';
        tutorialBox.style.transform = 'none';

        // Standardmäßig immer unten positionieren
        const viewportHeight = window.innerHeight;
        let newPosition = 'bottom';

        // Prüfen ob Box in bottom-Position das hervorgehobene Element verdecken würde
        const boxHeight = tutorialBox.offsetHeight || 280; // Fallback-Höhe
        const boxTopWhenAtBottom = viewportHeight - boxHeight;
        const wouldCoverElement = boxTopWhenAtBottom < targetRect.bottom;

        // Nur zu 'top' wechseln wenn Element verdeckt würde
        if (wouldCoverElement) {
            newPosition = 'top';
        }

        tutorialBox.classList.remove('position-top', 'position-bottom');
        tutorialBox.classList.add(`position-${newPosition}`);

        // Speichere Position für spätere Vergleiche
        previousMobilePosition = newPosition;

        return;
    }

    // ===== DESKTOP: Intelligente Positionierung =====
    tutorialBox.style.position = 'absolute';
    tutorialBox.style.transform = 'none';
    tutorialBox.style.bottom = 'auto';
    tutorialBox.style.right = 'auto';

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const minMargin = 30; // Mindestabstand zu Viewport-Rändern
    const spotlightPadding = 10; // Padding um das Target-Element (entspricht CSS)
    const gap = 30; // Mindestabstand zwischen Box und Spotlight

    // Spotlight-Koordinaten (Target + Padding in absoluten Koordinaten)
    const spotlightTop = targetRect.top + scrollTop - spotlightPadding;
    const spotlightBottom = targetRect.bottom + scrollTop + spotlightPadding;
    const spotlightLeft = targetRect.left + scrollLeft - spotlightPadding;
    const spotlightRight = targetRect.right + scrollLeft + spotlightPadding;

    // Viewport-Grenzen in absoluten Koordinaten
    const viewportTop = scrollTop + minMargin;
    const viewportBottom = scrollTop + viewportHeight - minMargin;
    const viewportLeft = minMargin;
    const viewportRight = viewportWidth - minMargin;

    // Verfügbarer Platz in jede Richtung (vom Spotlight-Rand bis zum Viewport-Rand)
    const spaceBottom = viewportBottom - spotlightBottom;
    const spaceTop = spotlightTop - viewportTop;
    const spaceRight = viewportRight - spotlightRight;
    const spaceLeft = spotlightLeft - viewportLeft;

    // Sammle alle möglichen Positionen (die genug Platz haben UND nicht überdecken)
    const validPositions = [];

    // UNTEN: Box unterhalb des Spotlights
    if (spaceBottom >= gap) {
        const top = spotlightBottom + gap;
        // Box horizontal zentrieren zum Target, aber innerhalb Viewport
        let left = targetRect.left + scrollLeft + (targetRect.width / 2) - (boxRect.width / 2);
        left = Math.max(viewportLeft, Math.min(left, viewportRight - boxRect.width));

        // Prüfe ob Box innerhalb Viewport bleibt
        const bottom = top + boxRect.height;
        if (bottom <= viewportBottom) {
            validPositions.push({
                direction: 'bottom',
                top: top,
                left: left,
                space: spaceBottom
            });
        }
    }

    // OBEN: Box oberhalb des Spotlights
    if (spaceTop >= gap) {
        const top = spotlightTop - gap - boxRect.height;
        // Box horizontal zentrieren zum Target, aber innerhalb Viewport
        let left = targetRect.left + scrollLeft + (targetRect.width / 2) - (boxRect.width / 2);
        left = Math.max(viewportLeft, Math.min(left, viewportRight - boxRect.width));

        // Prüfe ob Box innerhalb Viewport bleibt
        if (top >= viewportTop) {
            validPositions.push({
                direction: 'top',
                top: top,
                left: left,
                space: spaceTop
            });
        }
    }

    // RECHTS: Box rechts vom Spotlight
    if (spaceRight >= gap) {
        const left = spotlightRight + gap;
        // Box vertikal zentrieren zum Target, aber innerhalb Viewport
        let top = targetRect.top + scrollTop + (targetRect.height / 2) - (boxRect.height / 2);
        top = Math.max(viewportTop, Math.min(top, viewportBottom - boxRect.height));

        // Prüfe ob Box innerhalb Viewport bleibt
        const right = left + boxRect.width;
        if (right <= viewportRight) {
            validPositions.push({
                direction: 'right',
                top: top,
                left: left,
                space: spaceRight
            });
        }
    }

    // LINKS: Box links vom Spotlight
    if (spaceLeft >= gap) {
        const left = spotlightLeft - gap - boxRect.width;
        // Box vertikal zentrieren zum Target, aber innerhalb Viewport
        let top = targetRect.top + scrollTop + (targetRect.height / 2) - (boxRect.height / 2);
        top = Math.max(viewportTop, Math.min(top, viewportBottom - boxRect.height));

        // Prüfe ob Box innerhalb Viewport bleibt
        if (left >= viewportLeft) {
            validPositions.push({
                direction: 'left',
                top: top,
                left: left,
                space: spaceLeft
            });
        }
    }

    let finalPosition;

    if (validPositions.length > 0) {
        // Wähle Position mit dem meisten verfügbaren Platz
        validPositions.sort((a, b) => b.space - a.space);
        finalPosition = validPositions[0];
    } else {
        // Fallback: Wenn keine Position passt, wähle Richtung mit meistem Platz
        // und positioniere so gut wie möglich
        const allSpaces = [
            { direction: 'bottom', space: spaceBottom },
            { direction: 'top', space: spaceTop },
            { direction: 'right', space: spaceRight },
            { direction: 'left', space: spaceLeft }
        ];
        allSpaces.sort((a, b) => b.space - a.space);
        const bestDirection = allSpaces[0].direction;

        if (bestDirection === 'bottom') {
            const top = Math.min(spotlightBottom + gap, viewportBottom - boxRect.height);
            let left = targetRect.left + scrollLeft + (targetRect.width / 2) - (boxRect.width / 2);
            left = Math.max(viewportLeft, Math.min(left, viewportRight - boxRect.width));
            finalPosition = { top, left };
        } else if (bestDirection === 'top') {
            const top = Math.max(viewportTop, spotlightTop - gap - boxRect.height);
            let left = targetRect.left + scrollLeft + (targetRect.width / 2) - (boxRect.width / 2);
            left = Math.max(viewportLeft, Math.min(left, viewportRight - boxRect.width));
            finalPosition = { top, left };
        } else if (bestDirection === 'right') {
            const left = Math.min(spotlightRight + gap, viewportRight - boxRect.width);
            let top = targetRect.top + scrollTop + (targetRect.height / 2) - (boxRect.height / 2);
            top = Math.max(viewportTop, Math.min(top, viewportBottom - boxRect.height));
            finalPosition = { top, left };
        } else { // left
            const left = Math.max(viewportLeft, spotlightLeft - gap - boxRect.width);
            let top = targetRect.top + scrollTop + (targetRect.height / 2) - (boxRect.height / 2);
            top = Math.max(viewportTop, Math.min(top, viewportBottom - boxRect.height));
            finalPosition = { top, left };
        }
    }

    tutorialBox.style.top = finalPosition.top + 'px';
    tutorialBox.style.left = finalPosition.left + 'px';
}

function nextTutorialStep() {
    if (currentTutorialStep < tutorialSteps.length - 1) {
        showTutorialStep(currentTutorialStep + 1);
    } else {
        closeTutorial();
    }
}

function prevTutorialStep() {
    if (currentTutorialStep > 0) {
        showTutorialStep(currentTutorialStep - 1);
    }
}

function closeTutorial() {
    tutorialActive = false;
    const overlay = document.getElementById('tutorial-overlay');
    if (overlay) {
        // Erst ausblenden, dann verstecken
        overlay.classList.remove('visible');
        animationTimeout(() => {
            overlay.style.display = 'none';

            // Alle Tutorial-Zustände zurücksetzen (verhindert Flackern beim Neustart)
            resetTutorialState();

            // Restore-Notification mit Animation wieder anzeigen falls sie vorher sichtbar war
            if (restoreNotificationWasVisible) {
                const restoreNotification = document.getElementById('restore-results-notification');
                if (restoreNotification) {
                    // Display und Inline-Styles zurücksetzen
                    restoreNotification.style.display = 'block';
                    if (prefersReducedMotion) {
                        // Keine Animation - Styles direkt setzen
                        restoreNotification.style.opacity = '1';
                        restoreNotification.style.transform = 'translateX(-50%) translateY(0)';
                    } else {
                        restoreNotification.style.opacity = '';
                        restoreNotification.style.transform = '';
                        // Kurz warten und dann Fade-In Animation triggern
                        requestAnimationFrame(() => {
                            restoreNotification.classList.add('fade-in');
                            // Nach Animation: Klasse entfernen aber sichtbaren Zustand mit Inline-Styles fixieren
                            restoreNotification.addEventListener('animationend', function handleShow() {
                                restoreNotification.removeEventListener('animationend', handleShow);
                                restoreNotification.style.opacity = '1';
                                restoreNotification.style.transform = 'translateX(-50%) translateY(0)';
                                restoreNotification.classList.remove('fade-in');
                            });
                        });
                    }
                }
                restoreNotificationWasVisible = false;
            }
        }, 300); // Warten bis Fade-Out abgeschlossen ist
    }

    // Scroll-Listener entfernen
    if (tutorialScrollListener) {
        window.removeEventListener('scroll', tutorialScrollListener);
        tutorialScrollListener = null;
    }
    currentHighlightSelector = null;
    previousMobilePosition = null; // Reset Mobile Position
    isChangingStep = false; // Reset Flag

    // Clear Debounce Timer
    if (adjustPositionDebounceTimer) {
        clearTimeout(adjustPositionDebounceTimer);
        adjustPositionDebounceTimer = null;
    }

    // Event Listener entfernen
    const nextBtn = document.getElementById('tutorial-next');
    const prevBtn = document.getElementById('tutorial-prev');
    const closeBtn = document.querySelector('.tutorial-close');

    if (nextBtn) nextBtn.removeEventListener('click', nextTutorialStep);
    if (prevBtn) prevBtn.removeEventListener('click', prevTutorialStep);
    if (closeBtn) closeBtn.removeEventListener('click', closeTutorial);
}

function resetTutorialState() {
    // Tutorial-Box zurücksetzen
    const tutorialBox = document.querySelector('.tutorial-box');
    if (tutorialBox) {
        // Alle Inline-Styles entfernen
        tutorialBox.style.position = '';
        tutorialBox.style.top = '';
        tutorialBox.style.left = '';
        tutorialBox.style.bottom = '';
        tutorialBox.style.right = '';
        tutorialBox.style.transform = '';
        tutorialBox.style.width = '';

        // Alle Klassen entfernen
        tutorialBox.classList.remove('animate-in', 'animate-out', 'animate-in-centered',
            'position-top', 'position-bottom', 'tutorial-box-hidden');
    }

    // Backdrop zurücksetzen
    const backdrop = document.querySelector('.tutorial-backdrop');
    if (backdrop) {
        backdrop.classList.remove('no-target');
    }

    // Spotlight und Highlight zurücksetzen
    const spotlight = document.querySelector('.tutorial-spotlight');
    const highlight = document.querySelector('.tutorial-highlight');
    if (spotlight) {
        spotlight.style.display = 'none';
        spotlight.style.position = '';
        spotlight.style.top = '';
        spotlight.style.left = '';
        spotlight.style.width = '';
        spotlight.style.height = '';
        spotlight.style.transition = '';
    }
    if (highlight) {
        highlight.style.display = 'none';
        highlight.style.position = '';
        highlight.style.top = '';
        highlight.style.left = '';
        highlight.style.width = '';
        highlight.style.height = '';
        highlight.style.transition = '';
    }
}

function showInfoModalIfFirstVisit() {
    // Alte Funktion - wird durch showTutorialIfFirstVisit ersetzt
    // Zur Kompatibilität beibehalten
    showTutorialIfFirstVisit();
}

function showRestoreResultsButton() {
    // Prüfen ob wir uns auf der Wahlcheck-Seite befinden
    const questionView = document.getElementById('question-view');
    if (!questionView) return;

    // Button nur anzeigen, wenn nicht bereits Ergebnisse angezeigt werden
    const resultsView = document.getElementById('results-view');
    if (resultsView && resultsView.style.display === 'block') return;

    // Prüfen ob Notification bereits existiert
    if (document.getElementById('restore-results-notification')) return;

    const notification = document.createElement('div');
    notification.id = 'restore-results-notification';
    notification.className = 'restore-results-notification';
    notification.innerHTML = `
        <div class="restore-notification-content">
            <div class="restore-notification-icon">
                <i class="bi bi-check-circle-fill text-light"></i>
            </div>
            <div class="restore-notification-text">
                <div class="restore-notification-title">Ergebnisse verfügbar</div>
                <div class="restore-notification-message">Du hast bereits einen Wahlcheck abgeschlossen</div>
            </div>
            <div class="restore-notification-actions">
                <button type="button" class="restore-btn" onclick="restoreSavedResults()">
                    <i class="bi bi-arrow-clockwise text-light"></i>
                    Ergebnisse anzeigen
                </button>
                <button type="button" class="close-notification-btn" onclick="closeRestoreNotification()" aria-label="Schließen">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(notification);

    // Animation triggern (nach dem DOM-Insert)
    if (prefersReducedMotion) {
        // Keine Animation - Styles direkt setzen
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(-50%) translateY(0)';
    } else {
        requestAnimationFrame(() => {
            notification.classList.add('fade-in');
            // Nach Animation: Klasse entfernen aber sichtbaren Zustand mit Inline-Styles fixieren
            notification.addEventListener('animationend', function handleInitialShow() {
                notification.removeEventListener('animationend', handleInitialShow);
                notification.style.opacity = '1';
                notification.style.transform = 'translateX(-50%) translateY(0)';
                notification.classList.remove('fade-in');
            }, { once: true });
        });
    }
}

function restoreSavedResults() {
    const savedData = loadResultsFromSession();
    if (!savedData) {
        alert('Keine gespeicherten Ergebnisse gefunden.');
        return;
    }

    // Gespeicherte Antworten wiederherstellen
    userAnswers = savedData.userAnswers;
    userImportance = savedData.userImportance;

    // Ergebnisse anzeigen
    document.getElementById('answered-questions-count').textContent = savedData.answeredCount;
    displayResults(savedData.results);

    document.getElementById('question-view').style.display = 'none';
    document.getElementById('results-view').style.display = 'block';

    // Benachrichtigung ausblenden
    closeRestoreNotification();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeRestoreNotification() {
    const notification = document.getElementById('restore-results-notification');
    if (!notification) return;

    if (prefersReducedMotion) {
        // Keine Animation - Notification direkt entfernen
        notification.remove();
    } else {
        // Inline-Styles zurücksetzen (falls vorhanden) damit Animation greift
        notification.style.opacity = '';
        notification.style.transform = '';

        // Fade-In Animation entfernen und Fade-Out hinzufügen
        notification.classList.remove('fade-in');
        notification.classList.add('fade-out');

        // Auf Animationsende warten, bevor Notification entfernt wird
        // {once: true} sorgt dafür, dass der Listener automatisch entfernt wird
        notification.addEventListener('animationend', () => {
            notification.remove();
        }, { once: true });
    }
}

// Disclaimer Modal nach Abschluss des Wahlchecks
function showDisclaimerModal() {
    // Prüfen ob Modal bereits existiert
    if (document.getElementById('disclaimer-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'disclaimer-modal';
    modal.className = 'disclaimer-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-labelledby', 'disclaimer-title');
    modal.setAttribute('aria-modal', 'true');

    modal.innerHTML = `
        <div class="disclaimer-modal-backdrop"></div>
        <div class="disclaimer-modal-content">
            <div class="disclaimer-modal-header">
                <div class="disclaimer-icon">
                    <i class="bi bi-info-circle-fill text-primary"></i>
                </div>
                <h3 id="disclaimer-title" class="disclaimer-title">Wichtige Hinweise zu deinen Ergebnissen</h3>
            </div>
            <div class="disclaimer-modal-body">
                <div class="disclaimer-section">
                    <i class="bi bi-lightbulb text-warning me-2"></i>
                    <div>
                        <h5>Nur eine Orientierungshilfe</h5>
                        <p>Diese Auswertung dient ausschließlich als <strong>Orientierungshilfe</strong> und zeigt, welche Parteien am ehesten mit deinen Ansichten übereinstimmen könnten. Die finale Wahlentscheidung triffst du selbstständig.</p>
                    </div>
                </div>
                <div class="disclaimer-section">
                    <i class="bi bi-search text-info me-2"></i>
                    <div>
                        <h5>Begründungen prüfen</h5>
                        <p>Bevor du deine Wahlentscheidung triffst, empfehlen wir dir dringend, die <strong>Begründungen der Parteien</strong> zu den einzelnen Fragen zu lesen. Diese findest du:</p>
                        <ul class="disclaimer-list">
                            <li>Auf den <strong>Partei-Detailseiten</strong> (klicke auf eine Partei)</li>
                            <li>Im <strong>Detailvergleich</strong> zwischen mehreren Parteien</li>
                        </ul>
                    </div>
                </div>
                <div class="disclaimer-section">
                    <i class="bi bi-shield-check text-success me-2"></i>
                    <div>
                        <h5>Positionen kritisch hinterfragen</h5>
                        <p>Vergleiche die Begründungen der Parteien, um sicherzustellen, dass sie ihre Positionen auch so vertreten, wie du es erwartest. Parteien können unterschiedliche Schwerpunkte setzen, auch wenn sie auf eine Frage ähnlich antworten.</p>
                    </div>
                </div>
            </div>
            <div class="disclaimer-modal-footer">
                <button type="button" class="btn btn-primary btn-lg w-100" onclick="closeDisclaimerModal()">
                    <i class="bi bi-check-circle me-2"></i>
                    Ich habe verstanden
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Modal mit Animation einblenden
    requestAnimationFrame(() => {
        modal.classList.add('show');
    });

    // Body scrollen verhindern
    document.body.style.overflow = 'hidden';
}

function closeDisclaimerModal() {
    const modal = document.getElementById('disclaimer-modal');
    if (!modal) return;

    modal.classList.remove('show');

    animationTimeout(() => {
        modal.remove();
        // Body scrollen wieder erlauben
        document.body.style.overflow = '';
    }, 300);
}