// Get party UID from URL
function getPartyUidFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('uid');
}

// Rating value labels
const RATING_LABELS = {
    'strongly_agree': 'Stimme stark zu',
    'agree': 'Stimme zu',
    'neutral': 'Neutral',
    'disagree': 'Stimme nicht zu',
    'strongly_disagree': 'Stimme stark nicht zu',
    'yes': 'Stimmt zu',
    'no': 'Lehnt ab'
};

// Rating value icons
const RATING_ICONS = {
    'strongly_agree': 'bi-hand-thumbs-up-fill',
    'agree': 'bi-hand-thumbs-up',
    'neutral': 'bi-dash-circle',
    'disagree': 'bi-hand-thumbs-down',
    'strongly_disagree': 'bi-hand-thumbs-down-fill',
    'yes': 'bi-check-circle-fill',
    'no': 'bi-x-circle-fill'
};

// Rating value colors
const RATING_COLORS = {
    'strongly_agree': 'success',
    'agree': 'success',
    'neutral': 'secondary',
    'disagree': 'danger',
    'strongly_disagree': 'danger',
    'yes': 'success',
    'no': 'danger'
};

// Load and display party profile
async function loadPartyProfile() {
    const uid = getPartyUidFromUrl();

    if (!uid) {
        showError();
        return;
    }

    try {
        // Load election data
        const response = await fetch('static/data/elections.json');
        if (!response.ok) throw new Error('Failed to load data');

        const electionData = await response.json();

        // Find party
        const party = electionData.parties.find(p => p.uid === uid);

        if (!party) {
            showError();
            return;
        }

        // Display profile
        displayProfile(party, electionData);

    } catch (error) {
        console.error('Error loading profile:', error);
        showError();
    }
}

function displayProfile(party, electionData) {
    // Hide loading, show content
    document.getElementById('loading-state').style.display = 'none';
    document.getElementById('profile-content').style.display = 'block';

    // Update title
    document.title = `${party.name} - Kladomat`;

    // Display basic info
    document.getElementById('party-name').textContent = party.name;
    document.getElementById('party-party').textContent = party.party || 'Unabhängig';

    // Party link
    const partyLink = document.getElementById('party-link');
    const partyWebsite = PARTY_WEBSITES[party.party];
    if (partyWebsite) {
        partyLink.href = partyWebsite;
        partyLink.style.display = 'inline-block';
    } else {
        partyLink.style.display = 'none';
    }

    // Optional bio/info (if exists in future)
    if (party.bio || party.position) {
        document.getElementById('party-info-section').style.display = 'block';
        if (party.bio) {
            document.getElementById('party-bio').textContent = party.bio;
        }
        if (party.position) {
            document.getElementById('party-position').textContent = `Position: ${party.position}`;
        }
    }

    // Display positions
    displayPositions(party, electionData);
}

function displayPositions(party, electionData) {
    const container = document.getElementById('positions-container');
    container.innerHTML = '';

    // Get justifications for this party
    const justifications = RESPONSE_JUSTIFICATIONS[party.uid] || {};

    party.responses.forEach((response, index) => {
        const question = electionData.questions.find(q => q.uid === response.question_uid);
        if (!question) return;
        console.log(response.value);

        const ratingLabel = RATING_LABELS[response.value] || response.value;
        const ratingIcon = RATING_ICONS[response.value] || 'bi-circle';
        const ratingColor = RATING_COLORS[response.value] || 'secondary';
        const justification = justifications[response.question_uid] || 'Keine Begründung angegeben.';

        const positionCard = document.createElement('div');
        positionCard.className = 'mb-4 pb-4 border-bottom';
        if (index === party.responses.length - 1) {
            positionCard.className = 'mb-3';
        }

        positionCard.innerHTML = `
            <div class="d-flex align-items-start mb-2">
                <span class="badge bg-light text-dark me-2">${question.category}</span>
            </div>
            <h4 class="h6 mb-2">${question.text}</h4>
            <p class="text-muted small mb-3">${question.description || ''}</p>
            
            <div class="d-flex align-items-center mb-2">
                <i class="bi ${ratingIcon} text-${ratingColor} me-2" style="font-size: 1.5rem;"></i>
                <strong class="text-${ratingColor}">${ratingLabel}</strong>
            </div>
            
            <div class="alert alert-light mb-0">
                <i class="bi bi-quote text-muted"></i>
                <em class="text-muted">${justification}</em>
            </div>
        `;

        container.appendChild(positionCard);
    });
}

function showError() {
    document.getElementById('loading-state').style.display = 'none';
    document.getElementById('error-state').style.display = 'block';
}

function goBackToResults() {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('uid');
    const url = new URL('election.html', window.location.href);
    url.searchParams.set('show', 'results');
    if (uid) url.searchParams.set('focus', uid);
    window.location.href = url.toString();
}

// Hook für den Back-Button
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btn-back-to-results');
    if (btn) btn.addEventListener('click', goBackToResults);
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', loadPartyProfile);