document.addEventListener('DOMContentLoaded', () => {
  // 1. Theme Persistence (Direct Manipulation)
  const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.textContent = savedTheme === 'dark' ? '☀️ Light' : '🌙 Dark';
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
      themeBtn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
    });
  }

  // 2. HCI Principles Rationale Drawer/Modal (Uniqueness & Added Value)
  const hciModal = document.getElementById('hciModal');
  const openHciBtn = document.getElementById('openHciModal');
  const closeHciBtn = document.getElementById('closeHciModal');

  if (openHciBtn && hciModal) {
    openHciBtn.addEventListener('click', () => hciModal.classList.add('open'));
    closeHciBtn?.addEventListener('click', () => hciModal.classList.remove('open'));
    hciModal.addEventListener('click', (e) => {
      if (e.target === hciModal) hciModal.classList.remove('open');
    });
  }

  // 3. Projects Category Filter + Keyword Search (Menu Selection & Command/Search)
  const filterBtns = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('projectSearch');
  const projectCards = document.querySelectorAll('.project-card');

  function filterProjects() {
    const activeCat = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const query = (searchInput?.value || '').toLowerCase().trim();

    projectCards.forEach((card) => {
      const cat = card.dataset.category || '';
      const text = card.textContent.toLowerCase();
      const matchesCat = activeCat === 'all' || cat.includes(activeCat);
      const matchesQuery = !query || text.includes(query);
      card.style.display = matchesCat && matchesQuery ? 'block' : 'none';
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filterProjects();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', filterProjects);
  }

  // 4. Multimedia Lightbox Preview (Showcase Page)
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
      lightbox.classList.add('open');
    });
  });

  closeLightbox?.addEventListener('click', () => lightbox?.classList.remove('open'));

  // 5. Contact Form Validation & Immediate Feedback (Form Fill-in Interaction)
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
});