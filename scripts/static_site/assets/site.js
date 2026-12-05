(() => {
  const state = { query: '', tag: '', album: '' };
  const cards = [...document.querySelectorAll('.card')];
  const entries = [...document.querySelectorAll('.entry')];
  const search = document.getElementById('search');
  const album = document.getElementById('albumFilter');
  const count = document.getElementById('galleryCount');
  const empty = document.getElementById('emptyState');
  const clear = document.getElementById('clearFilters');
  const chips = [...document.querySelectorAll('[data-tag]')];

  function normalized(value) {
    return (value || '').toLowerCase();
  }

  function matches(element) {
    const haystack = normalized(element.dataset.search);
    if (state.query && !haystack.includes(state.query)) return false;
    if (state.tag && !(element.dataset.tags || '').split(',').includes(state.tag)) return false;
    if (state.album && element.dataset.album !== state.album) return false;
    return true;
  }

  function applyFilters() {
    let visible = 0;
    cards.forEach((card) => {
      const show = matches(card);
      card.classList.toggle('is-hidden', !show);
      if (show) visible += 1;
    });
    entries.forEach((entry) => {
      entry.classList.toggle('is-hidden', !matches(entry));
    });
    count.textContent = `${visible} ${visible === 1 ? 'piece' : 'pieces'}`;
    empty.hidden = visible > 0;
    clear.hidden = !(state.query || state.tag || state.album);
    chips.forEach((chip) => chip.classList.toggle('is-active', chip.dataset.tag === state.tag));
  }

  search?.addEventListener('input', () => {
    state.query = normalized(search.value.trim());
    applyFilters();
  });

  album?.addEventListener('change', () => {
    state.album = album.value;
    applyFilters();
  });

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.tag = state.tag === chip.dataset.tag ? '' : chip.dataset.tag;
      applyFilters();
    });
  });

  clear?.addEventListener('click', () => {
    state.query = '';
    state.tag = '';
    state.album = '';
    if (search) search.value = '';
    if (album) album.value = '';
    applyFilters();
  });

  // ---------- lightbox ----------
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxMeta = document.getElementById('lightboxMeta');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxTags = document.getElementById('lightboxTags');
  const lightboxCount = document.getElementById('lightboxCount');
  let activeIndex = 0;
  let opener = null;

  function visibleSlides() {
    return [...document.querySelectorAll('[data-lightbox]')].filter(
      (button) => !button.closest('.is-hidden'),
    );
  }

  function fill(button) {
    lightboxImage.src = button.dataset.src;
    lightboxImage.alt = button.dataset.alt || button.dataset.title;
    lightboxTitle.textContent = button.dataset.title;
    lightboxMeta.textContent = [button.dataset.date, button.dataset.location, button.dataset.album]
      .filter(Boolean)
      .join(' · ');
    lightboxDesc.textContent = button.dataset.desc || '';
    lightboxDesc.hidden = !button.dataset.desc;
    lightboxTags.innerHTML = '';
    (button.dataset.tags || '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .forEach((tag) => {
        const span = document.createElement('span');
        span.textContent = `#${tag}`;
        lightboxTags.appendChild(span);
      });
    const slides = visibleSlides();
    activeIndex = slides.indexOf(button);
    lightboxCount.textContent = `${activeIndex + 1} / ${slides.length}`;
  }

  function open(button) {
    opener = button;
    fill(button);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    document.querySelector('.lightbox-close')?.focus();
  }

  function close() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    opener?.focus();
  }

  function step(direction) {
    const slides = visibleSlides();
    if (!slides.length) return;
    activeIndex = (activeIndex + direction + slides.length) % slides.length;
    fill(slides[activeIndex]);
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-lightbox]');
    if (trigger) {
      event.preventDefault();
      open(trigger);
    }
  });

  document.querySelector('.lightbox-close')?.addEventListener('click', close);
  document.querySelector('.lightbox-prev')?.addEventListener('click', () => step(-1));
  document.querySelector('.lightbox-next')?.addEventListener('click', () => step(1));
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) close();
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox?.classList.contains('is-open')) return;
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });

  // ---------- nav highlight ----------
  const sections = [...document.querySelectorAll('section[id]')];
  const navLinks = [...document.querySelectorAll('.site-nav a')];
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (records) => {
        records.forEach((record) => {
          if (!record.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${record.target.id}`);
          });
        });
      },
      { rootMargin: '-25% 0px -60% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
  }

  applyFilters();
})();
