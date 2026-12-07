let lastFocusedTrigger = null;
let revealObserver = null;
let activeTerminalRun = 0;
let activeArchAnimFrame = null;

function prefersReducedMotion() {
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

function showToast(message) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'true');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 260);
  }, 2600);
}

async function copyToClipboard(text, btnEl) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }

    if (btnEl) {
      const original = btnEl.textContent;
      btnEl.textContent = 'Copied ✓';
      btnEl.classList.add('copied');
      setTimeout(() => {
        btnEl.textContent = original;
        btnEl.classList.remove('copied');
      }, 1800);
    }
    showToast(`Copied "${text}" to clipboard`);
  } catch (err) {
    showToast('Could not copy to clipboard');
  }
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

  // 5. Command Palette (Ctrl+K / Cmd+K Accelerator — Shneiderman's Golden Rules)
  initCommandPalette();

  // 6. Global Keyboard Shortcuts (Ctrl+K, Escape for modals/menu, Physical Keys for Virtual Keyboard)
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const palette = document.getElementById('cmdPalette');
      if (palette?.classList.contains('open')) {
        closeModal(palette);
      } else {
        openCommandPalette();
      }
      return;
    }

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

function getCommandActions() {
  const isReduced = prefersReducedMotion();
  return [
    { label: 'Go to 01. Home', tag: 'Page', run: () => navigateTo('index.html') },
    { label: 'Go to 02. About & Qualities', tag: 'Page', run: () => navigateTo('about.html') },
    { label: 'Go to 03. Academic History', tag: 'Page', run: () => navigateTo('academic.html') },
    { label: 'Go to 04. Projects & Case Studies', tag: 'Page', run: () => navigateTo('projects.html') },
    { label: 'Go to 05. Multimedia Showcase', tag: 'Page', run: () => navigateTo('showcase.html') },
    { label: 'Go to 06. Contact & Resume', tag: 'Page', run: () => navigateTo('contact.html') },
    {
      label: 'Toggle Dark / Light Theme',
      tag: 'Action',
      run: () => {
        document.getElementById('themeToggle')?.click();
        const theme = document.documentElement.getAttribute('data-theme');
        showToast(`Switched to ${theme} theme`);
      },
    },
    {
      label: isReduced ? 'Enable Animations' : 'Enable Reduced Motion',
      tag: 'Accessibility',
      run: () => {
        const next = prefersReducedMotion() ? 'normal' : 'reduced';
        document.documentElement.setAttribute('data-motion', next);
        localStorage.setItem('portfolio-motion', next);
        showToast(next === 'reduced' ? 'Reduced motion enabled' : 'Animations enabled');
      },
    },
    {
      label: 'Copy Email (fauz14dabi@yahoo.com)',
      tag: 'Contact',
      run: () => copyToClipboard('fauz14dabi@yahoo.com'),
    },
    {
      label: 'Open GitHub Profile (p0poj1)',
      tag: 'External',
      run: () => window.open('https://github.com/p0poj1', '_blank', 'noopener,noreferrer'),
    },
  ];
}

let cmdSelectedIndex = 0;

function renderCommandList(query = '') {
  const listEl = document.getElementById('cmdList');
  if (!listEl) return;

  const q = query.toLowerCase().trim();
  const actions = getCommandActions().filter(
    (item) => !q || item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)
  );

  listEl.innerHTML = '';
  cmdSelectedIndex = 0;

  if (actions.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'status-text';
    empty.style.padding = '0.75rem';
    empty.style.marginBottom = '0';
    empty.textContent = 'No matching commands found.';
    listEl.appendChild(empty);
    return;
  }

  actions.forEach((action, idx) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cmd-item${idx === 0 ? ' is-selected' : ''}`;
    btn.innerHTML = `<span>${action.label}</span><span class="cmd-item-tag">${action.tag}</span>`;
    btn.addEventListener('click', () => {
      closeModal(document.getElementById('cmdPalette'));
      action.run();
    });
    li.appendChild(btn);
    listEl.appendChild(li);
  });
}

function openCommandPalette(triggerEl) {
  const palette = document.getElementById('cmdPalette');
  const input = document.getElementById('cmdInput');
  if (!palette || !input) return;

  input.value = '';
  renderCommandList('');
  openModal(palette, triggerEl);
  input.focus();
}

function initCommandPalette() {
  const savedMotion = localStorage.getItem('portfolio-motion');
  if (savedMotion === 'reduced') {
    document.documentElement.setAttribute('data-motion', 'reduced');
  }

  // Inject quick-open button into navbar actions
  const navActions = document.querySelector('.nav-actions');
  if (navActions && !document.getElementById('openCmdPalette')) {
    const cmdBtn = document.createElement('button');
    cmdBtn.id = 'openCmdPalette';
    cmdBtn.type = 'button';
    cmdBtn.className = 'icon-btn cmd-trigger';
    cmdBtn.setAttribute('aria-haspopup', 'dialog');
    cmdBtn.setAttribute('aria-controls', 'cmdPalette');
    cmdBtn.setAttribute('aria-label', 'Open command palette');
    cmdBtn.innerHTML = '<span>⌘</span><span class="cmd-kbd">Ctrl K</span>';
    cmdBtn.addEventListener('click', () => openCommandPalette(cmdBtn));
    navActions.prepend(cmdBtn);
  }

  if (document.getElementById('cmdPalette')) return;

  const palette = document.createElement('div');
  palette.id = 'cmdPalette';
  palette.className = 'modal-backdrop';
  palette.setAttribute('role', 'dialog');
  palette.setAttribute('aria-modal', 'true');
  palette.setAttribute('aria-label', 'Quick command palette');
  palette.setAttribute('aria-hidden', 'true');
  palette.innerHTML = `
    <div class="modal-box cmd-palette-box">
      <input type="search" id="cmdInput" class="cmd-input" placeholder="Type a command or page (e.g. Projects, Theme, Copy)..." aria-label="Filter commands" />
      <ul id="cmdList" class="cmd-list" role="listbox"></ul>
      <div class="cmd-footer-hint">
        <span>↑↓ Navigate &bull; ↵ Run &bull; Esc Close</span>
        <span>Command Palette</span>
      </div>
    </div>
  `;
  document.body.appendChild(palette);

  palette.addEventListener('click', (e) => {
    if (e.target === palette) closeModal(palette);
  });

  const input = document.getElementById('cmdInput');
  input.addEventListener('input', () => renderCommandList(input.value));
  input.addEventListener('keydown', (e) => {
    const items = Array.from(document.querySelectorAll('#cmdList .cmd-item'));
    if (items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[cmdSelectedIndex]?.classList.remove('is-selected');
      cmdSelectedIndex = (cmdSelectedIndex + 1) % items.length;
      items[cmdSelectedIndex]?.classList.add('is-selected');
      items[cmdSelectedIndex]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[cmdSelectedIndex]?.classList.remove('is-selected');
      cmdSelectedIndex = (cmdSelectedIndex - 1 + items.length) % items.length;
      items[cmdSelectedIndex]?.classList.add('is-selected');
      items[cmdSelectedIndex]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[cmdSelectedIndex]?.click();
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
        card.style.display = 'flex';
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

  // 1b. Project Case-Study Modal (Projects Page)
  const caseStudyBtns = document.querySelectorAll('.case-study-trigger');
  const projectModal = document.getElementById('projectModal');
  const closeProjectModal = document.getElementById('closeProjectModal');

  if (projectModal && caseStudyBtns.length > 0) {
    const eyebrowEl = document.getElementById('projectModalEyebrow');
    const titleEl = document.getElementById('projectModalTitle');
    const roleEl = document.getElementById('projectModalRole');
    const problemEl = document.getElementById('projectModalProblem');
    const solutionEl = document.getElementById('projectModalSolution');
    const stackEl = document.getElementById('projectModalStack');

    caseStudyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (eyebrowEl) eyebrowEl.textContent = btn.dataset.eyebrow || 'CASE STUDY';
        if (titleEl) titleEl.textContent = btn.dataset.title || '';
        if (roleEl) roleEl.textContent = btn.dataset.role ? `Role: ${btn.dataset.role}` : '';
        if (problemEl) problemEl.textContent = btn.dataset.problem || '';
        if (solutionEl) solutionEl.textContent = btn.dataset.solution || '';
        if (stackEl) {
          stackEl.innerHTML = '';
          (btn.dataset.stack || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .forEach((tag) => {
              const span = document.createElement('span');
              span.className = 'badge';
              span.textContent = tag;
              stackEl.appendChild(span);
            });
        }
        openModal(projectModal, btn);
      });
    });

    closeProjectModal?.addEventListener('click', () => closeModal(projectModal));
    projectModal.addEventListener('click', (e) => {
      if (e.target === projectModal) closeModal(projectModal);
    });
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

  // 4b. One-Click Copy Buttons (Contact Page)
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.copy;
      if (value) copyToClipboard(value, btn);
    });
  });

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
