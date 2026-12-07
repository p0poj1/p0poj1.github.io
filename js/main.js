let lastFocusedTrigger = null;
let revealObserver = null;
let activeTerminalRun = 0;
let activeArchAnimFrame = null;

function prefersReducedMotion() {
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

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

function pressVirtualKey(keyEl) {
  const kbdOutput = document.getElementById('kbdOutput');
  if (!kbdOutput || !keyEl) return;

  const action = keyEl.dataset.action;
  if (action === 'clear') {
    kbdOutput.value = '';
  } else if (action === 'backspace') {
    kbdOutput.value = kbdOutput.value.slice(0, -1);
  } else if (keyEl.dataset.char !== undefined) {
    kbdOutput.value += keyEl.dataset.char;
  }

  keyEl.classList.add('is-pressed');
  setTimeout(() => keyEl.classList.remove('is-pressed'), 140);
}

function updateScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  bar.style.transform = `scaleX(${progress})`;
}

function initGlobalFeatures() {
  // 1. Scroll Progress Bar
  if (!document.getElementById('scrollProgress')) {
    const progressBar = document.createElement('div');
    progressBar.id = 'scrollProgress';
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.prepend(progressBar);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateScrollProgress();
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollProgress();
  }

  // 2. Theme Persistence (runs once — prevents duplicate listeners)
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

  // 3. Mobile Navigation Drawer Toggle
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!navLinks.classList.contains('open')) return;
      if (!e.target.closest('.navbar')) {
        closeMobileMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && navLinks.classList.contains('open')) {
        closeMobileMenu();
      }
    });
  }

  // 4. HCI Principles Modal (outside <main> on index.html)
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

  // 5. Global Keyboard Shortcuts (Escape for modals/menu + Physical Keys for Virtual Keyboard)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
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
      return;
    }

    // Physical keyboard support for Showcase Arabic/QWERTY pad
    const kbdOutput = document.getElementById('kbdOutput');
    if (!kbdOutput) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      if (document.activeElement !== kbdOutput) return;
    }

    const keyName = e.key.toLowerCase();
    const matchedBtn = document.querySelector(`.kbd-key[data-key="${CSS.escape(keyName)}"]`);
    if (matchedBtn) {
      e.preventDefault();
      pressVirtualKey(matchedBtn);
    }
  });
}

function initScrollReveals() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }

  const targets = document.querySelectorAll('main .page-header, main .card, main .timeline-item');
  if (targets.length === 0) return;

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  targets.forEach((el, index) => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 75}ms`);
  });

  // Wait for initial hidden state to paint before observing so above-the-fold cards animate smoothly
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
      );

      targets.forEach((el) => revealObserver.observe(el));
    });
  });
}

function initCardSpotlight() {
  if (prefersReducedMotion()) return;
  document.querySelectorAll('main .card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });
}

function initTerminalTypewriter() {
  const cmdEl = document.getElementById('terminalCommand');
  const outEl = document.getElementById('terminalOutput');
  if (!cmdEl || !outEl || prefersReducedMotion()) return;

  const runId = ++activeTerminalRun;
  const fullCmd = cmdEl.textContent.trim();
  const fullLines = outEl.textContent.split('\n');

  cmdEl.textContent = '';
  outEl.textContent = '';

  let charIdx = 0;
  function typeNextChar() {
    if (runId !== activeTerminalRun) return;
    if (charIdx < fullCmd.length) {
      cmdEl.textContent += fullCmd[charIdx++];
      setTimeout(typeNextChar, 45);
    } else {
      let lineIdx = 0;
      function streamNextLine() {
        if (runId !== activeTerminalRun) return;
        if (lineIdx < fullLines.length) {
          outEl.textContent += (lineIdx === 0 ? '' : '\n') + fullLines[lineIdx++];
          setTimeout(streamNextLine, 55);
        }
      }
      setTimeout(streamNextLine, 140);
    }
  }

  setTimeout(typeNextChar, 220);
}

function initArchSimulation() {
  if (activeArchAnimFrame) {
    cancelAnimationFrame(activeArchAnimFrame);
    activeArchAnimFrame = null;
  }

  const simBtn = document.getElementById('simulateArchBtn');
  const packet = document.getElementById('archPacket');
  const statusEl = document.getElementById('archStatus');
  const svg = document.getElementById('archSvg');
  if (!simBtn || !packet || !statusEl || !svg) return;

  const nodes = {
    client: svg.querySelector('.arch-node[data-node="client"]'),
    server: svg.querySelector('.arch-node[data-node="server"]'),
    db: svg.querySelector('.arch-node[data-node="db"]'),
  };

  let running = false;

  const highlightNode = (name) => {
    Object.entries(nodes).forEach(([key, el]) => {
      el?.classList.toggle('is-active', key === name);
    });
  };

  const animateSegment = (fromX, toX, duration, color) =>
    new Promise((resolve) => {
      packet.setAttribute('fill', color);
      packet.setAttribute('opacity', '1');
      if (prefersReducedMotion()) {
        packet.setAttribute('cx', String(toX));
        setTimeout(resolve, 180);
        return;
      }

      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const x = fromX + (toX - fromX) * eased;
        packet.setAttribute('cx', x.toFixed(1));
        if (t < 1) {
          activeArchAnimFrame = requestAnimationFrame(step);
        } else {
          resolve();
        }
      }
      activeArchAnimFrame = requestAnimationFrame(step);
    });

  simBtn.addEventListener('click', async () => {
    if (running) return;
    running = true;
    simBtn.disabled = true;
    simBtn.textContent = 'Simulating...';

    try {
      highlightNode('client');
      statusEl.textContent = '1/4 Client UI → Sending POST /api/stock request...';
      await animateSegment(72, 210, 520, '#38bdf8');

      highlightNode('server');
      statusEl.textContent = '2/4 Laravel / C++ → Validating payload & querying ksms_db...';
      await animateSegment(210, 347, 520, '#38bdf8');

      highlightNode('db');
      statusEl.textContent = '3/4 MySQL DB → Returning normalized inventory rows...';
      await animateSegment(347, 210, 520, '#10b981');

      highlightNode('server');
      statusEl.textContent = '4/4 Client UI ← Received 200 OK JSON response (38ms)';
      await animateSegment(210, 72, 520, '#10b981');

      highlightNode('client');
      setTimeout(() => {
        packet.setAttribute('opacity', '0');
        highlightNode(null);
      }, 450);
    } finally {
      running = false;
      simBtn.disabled = false;
      simBtn.textContent = '▶ Simulate Request';
    }
  });
}

function initPageFeatures() {
  // 1. Projects Category Filter + Keyword Search (Animated Transitions)
  const filterBtns = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('projectSearch');
  const projectCards = document.querySelectorAll('.project-card');
  const projectStatus = document.getElementById('projectStatus');

  function filterProjects(animate = true) {
    const activeCat = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const query = (searchInput?.value || '').toLowerCase().trim();
    let visibleCount = 0;

    projectCards.forEach((card) => {
      const cat = card.dataset.category || '';
      const text = card.textContent.toLowerCase();
      const matchesCat = activeCat === 'all' || cat.includes(activeCat);
      const matchesQuery = !query || text.includes(query);
      const isVisible = matchesCat && matchesQuery;

      card.classList.remove('filter-entering');
      if (isVisible) {
        card.style.display = 'block';
        if (animate && !prefersReducedMotion()) {
          card.style.animationDelay = `${Math.min(visibleCount, 5) * 45}ms`;
          void card.offsetWidth;
          card.classList.add('filter-entering');
        }
        visibleCount += 1;
      } else {
        card.style.display = 'none';
      }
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
      filterProjects(true);
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => filterProjects(true));
  }

  if (projectCards.length > 0) {
    filterProjects(false);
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
  const kbdKeys = document.querySelectorAll('.kbd-key');
  kbdKeys.forEach((key) => {
    key.addEventListener('click', () => pressVirtualKey(key));
  });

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

  // 5. Initialize Page Animations
  initScrollReveals();
  initCardSpotlight();
  initTerminalTypewriter();
  initArchSimulation();
  updateScrollProgress();
}

// 6. SPA Navigation (keeps address bar clean without showing .html filenames)
async function navigateTo(href) {
  const currentMain = document.querySelector('main');
  try {
    const response = await fetch(href);
    if (!response.ok) {
      window.location.href = href;
      return;
    }

    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const newMain = doc.querySelector('main');

    if (currentMain && !prefersReducedMotion()) {
      currentMain.classList.add('page-leaving');
      await new Promise((r) => setTimeout(r, 150));
    }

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

    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

    initPageFeatures();
    if (currentMain) {
      requestAnimationFrame(() => currentMain.classList.remove('page-leaving'));
    }
  } catch (err) {
    currentMain?.classList.remove('page-leaving');
    window.location.href = href;
  }
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link) return;

  const href = link.getAttribute('href');
  if (!href || !href.endsWith('.html') || href.startsWith('http') || href.startsWith('mailto:')) return;

  e.preventDefault();
  navigateTo(href);
});

function bootstrapPortfolio() {
  // Strip /index.html on hosted HTTP/HTTPS URLs so the address bar stays clean
  if (
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    window.location.pathname.endsWith('/index.html')
  ) {
    const cleanPath = window.location.pathname.replace(/index\.html$/, '');
    history.replaceState(null, '', cleanPath);
  }
  initGlobalFeatures();
  initPageFeatures();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapPortfolio);
} else {
  bootstrapPortfolio();
}
