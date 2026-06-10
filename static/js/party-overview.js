// Shuffle party options to avoid bias in display order
document.addEventListener('DOMContentLoaded', function () {
    const container = document.querySelector('.party-grid');

    if (!container) return;

    // Get all party options
    const partyOptions = Array.from(container.children);

    // Fisher-Yates shuffle
    for (let i = partyOptions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [partyOptions[i], partyOptions[j]] = [partyOptions[j], partyOptions[i]];
    }

    // Re-append in shuffled order
    partyOptions.forEach(option => container.appendChild(option));
});
