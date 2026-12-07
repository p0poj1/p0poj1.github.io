  let lastFocusedTrigger = null;

  function openModal(modal, triggerEl) {
    if (!modal) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    const focusTarget = modal.querySelector('button, [href], input, [tabindex]:not([tabindex="-1"])');
    focusTarget?.focus();
  }

  function closeModal(modal) {
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
    lastFocusedTrigger = null;
  }

  function closeMobileMenu() {
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  function initGlobalFeatures() {
    // 1. Theme Persistence (runs once — prevents duplicate listeners)
    const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      const syncThemeButton = (theme) => {
        themeBtn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
        themeBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
      };

      syncThemeButton(savedTheme);
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('portfolio-theme', next);
        syncThemeButton(next);
      });
    }

    // 2. Mobile Navigation Drawer Toggle
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');

    if (menuToggle && navLinks) {
      menuToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
      });

      // Close menu when clicking outside the navbar
      document.addEventListener('click', (e) => {
        if (!navLinks.classList.contains('open')) return;
        if (!e.target.closest('.navbar')) {
          closeMobileMenu();
        }
      });

      // Reset drawer state when expanding back to desktop width
      window.addEventListener('resize', () => {
        if (window.innerWidth > 960 && navLinks.classList.contains('open')) {
          closeMobileMenu();
        }
      });
    }

    // 3. HCI Principles Modal (outside <main> on index.html)
    const hciModal = document.getElementById('hciModal');
    const openHciBtn = document.getElementById('openHciModal');
    const closeHciBtn = document.getElementById('closeHciModal');

    if (openHciBtn && hciModal) {
      openHciBtn.addEventListener('click', () => openModal(hciModal, openHciBtn));
      closeHciBtn?.addEventListener('click', () => closeModal(hciModal));
      hciModal.addEventListener('click', (e) => {
        if (e.target === hciModal) closeModal(hciModal);
      });
    }

    // 4. Global Escape Key Support (Modals & Mobile Menu)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openDialog = document.querySelector('.modal-backdrop.open');
      if (openDialog) {
        closeModal(openDialog);
        return;
      }
      const nav = document.getElementById('navLinks');
      if (nav?.classList.contains('open')) {
        closeMobileMenu();
        document.getElementById('menuToggle')?.focus();
      }
    });
  }

  function initPageFeatures() {
    // 1. Projects Category Filter + Keyword Search (Menu Selection & Live Search)
    const filterBtns = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('projectSearch');
    const projectCards = document.querySelectorAll('.project-card');
    const projectStatus = document.getElementById('projectStatus');

    function filterProjects() {
      const activeCat = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
      const query = (searchInput?.value || '').toLowerCase().trim();
      let visibleCount = 0;

      projectCards.forEach((card) => {
        const cat = card.dataset.category || '';
        const text = card.textContent.toLowerCase();
        const matchesCat = activeCat === 'all' || cat.includes(activeCat);
        const matchesQuery = !query || text.includes(query);
        const isVisible = matchesCat && matchesQuery;
        card.style.display = isVisible ? 'block' : 'none';
        if (isVisible) visibleCount += 1;
      });

      if (projectStatus) {
        projectStatus.textContent =
          visibleCount === 0
            ? 'No projects match your current filter or search.'
            : `Showing ${visibleCount} of ${projectCards.length} projects.`;
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        filterProjects();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', filterProjects);
    }

    if (projectCards.length > 0) {
      filterProjects();
    }

    // 2. Multimedia Lightbox Preview (Showcase Page)
    const previewBtns = document.querySelectorAll('.preview-trigger');
    const lightbox = document.getElementById('mediaLightbox');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxDesc = document.getElementById('lightboxDesc');
    const closeLightbox = document.getElementById('closeLightbox');

    previewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!lightbox) return;
        lightboxTitle.textContent = btn.dataset.title;
        lightboxDesc.textContent = btn.dataset.desc;
        openModal(lightbox, btn);
      });
    });

    if (lightbox) {
      closeLightbox?.addEventListener('click', () => closeModal(lightbox));
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeModal(lightbox);
      });
    }

    // 3. Dual-Legend Virtual Keyboard (Showcase Page)
    const kbdOutput = document.getElementById('kbdOutput');
    const kbdKeys = document.querySelectorAll('.kbd-key');

    if (kbdOutput && kbdKeys.length > 0) {
      kbdKeys.forEach((key) => {
        key.addEventListener('click', () => {
          const action = key.dataset.action;
          if (action === 'clear') {
            kbdOutput.value = '';
          } else if (action === 'backspace') {
            kbdOutput.value = kbdOutput.value.slice(0, -1);
          } else if (key.dataset.char !== undefined) {
            kbdOutput.value += key.dataset.char;
          }
        });
      });
    }

    // 4. Contact Form Validation & Immediate Feedback (Form Fill-in Interaction)
    const contactForm = document.getElementById('contactForm');
    const formFeedback = document.getElementById('formFeedback');

    if (contactForm && formFeedback) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('senderName').value.trim();
        const email = document.getElementById('senderEmail').value.trim();
        const message = document.getElementById('senderMsg').value.trim();

        if (name.length < 2 || !email.includes('@') || message.length < 10) {
          formFeedback.style.display = 'block';
          formFeedback.style.background = 'rgba(244, 63, 94, 0.15)';
          formFeedback.style.color = '#f43f5e';
          formFeedback.textContent = 'Please enter a valid name, email address, and message (at least 10 characters).';
          return;
        }

        formFeedback.style.display = 'block';
        formFeedback.style.background = 'rgba(16, 185, 129, 0.15)';
        formFeedback.style.color = '#10b981';
        formFeedback.textContent = `Thank you, ${name}! Your message has been validated and logged.`;
        contactForm.reset();
      });
    }
  }

    // 5. SPA Navigation with History Support & Mobile Drawer Auto-Close
    async function navigateTo(href, pushHistory = true) {
      try {
        const response = await fetch(href);
        if (!response.ok) {
          window.location.href = href;
          return;
        }

        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const newMain = doc.querySelector('main');
        const currentMain = document.querySelector('main');
        if (newMain && currentMain) {
          currentMain.innerHTML = newMain.innerHTML;
        }

        document.title = doc.title;
        const targetFile = href.split('/').pop() || 'index.html';
        document.querySelectorAll('.nav-links a').forEach((navLink) => {
          const isActive = navLink.getAttribute('href') === targetFile;
          navLink.classList.toggle('active', isActive);
          if (isActive) {
            navLink.setAttribute('aria-current', 'page');
          } else {
            navLink.removeAttribute('aria-current');
          }
        });

        if (pushHistory) {
          history.pushState({ href: targetFile }, '', targetFile);
        }

        closeMobileMenu();

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });

        initPageFeatures();
      } catch (err) {
        window.location.href = href;
      }
    }

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href || !href.endsWith('.html') || href.startsWith('http') || href.startsWith('mailto:')) return;

      e.preventDefault();
      navigateTo(href, true);
    });

    window.addEventListener('popstate', () => {
      const currentFile = window.location.pathname.split('/').pop() || 'index.html';
      navigateTo(currentFile, false);
    });

    document.addEventListener('DOMContentLoaded', () => {
      initGlobalFeatures();
      initPageFeatures();
    });
