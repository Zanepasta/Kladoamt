// Shared utility function for category badges
function getCategoryInnerHTML(question) {
    const hasSubcategories = question.subcategories && question.subcategories.length > 0;
    let html = `<span class="badge bg-primary bg-opacity-10 text-primary px-3 py-2 ${hasSubcategories ? 'me-1' : ''} mt-1">
                            <i class="bi bi-tag-fill me-1"></i>${question.category}
                        </span>`;

    if (hasSubcategories) {
        question.subcategories.forEach((subcategory, index) => {
            const isLast = index === question.subcategories.length - 1;
            html += `<span class="badge bg-secondary bg-opacity-10 text-secondary px-3 py-2 ${isLast ? '' : 'me-1'} mt-1">
                            <i class="bi bi-tag-fill me-1"></i>${subcategory}
                        </span>`;
        });
    }

    return html;
}
