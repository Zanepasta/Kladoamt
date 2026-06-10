// Navbar scroll effect
document.addEventListener('DOMContentLoaded', function () {
    // Navbar scroll behavior
    const navbar = document.getElementById('mainNavbar');
    const headerLogo = document.getElementById('headerLogo');
    let lastScroll = 0;

    window.addEventListener('scroll', function () {
        const currentScroll = window.pageYOffset;

        if (currentScroll > 100) {
            navbar.classList.add('scrolled');
            document.body.classList.add('navbar-scrolled');
            // Logo verkleinern beim Scrollen
            if (headerLogo) {
                headerLogo.setAttribute('height', '30');
            }
        } else {
            navbar.classList.remove('scrolled');
            document.body.classList.remove('navbar-scrolled');
            // Logo auf Originalgröße zurücksetzen
            if (headerLogo) {
                headerLogo.setAttribute('height', '45');
            }
        }

        lastScroll = currentScroll;
    });
});