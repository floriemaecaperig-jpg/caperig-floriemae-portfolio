'use strict';

(() => {
  const DATA_URL = 'data/portfolio.json';
  const THEME_KEY = 'portfolio-theme';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BADGE_CIRCUMFERENCE = 2 * Math.PI * 44;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const list = (value) => (Array.isArray(value) ? value : []);
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const slugify = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const initials = (name) =>
    String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('');
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- DOM helpers (textContent only, so JSON can never inject HTML) ---------- */

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) {
      if (child === undefined || child === null || child === false) continue;
      node.append(child);
    }
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }

  function isSafeHref(href) {
    if (typeof href !== 'string' || !href.trim()) return false;
    try {
      const url = new URL(href, document.baseURI);
      return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol);
    } catch {
      return false;
    }
  }

  function makeLink(label, href, className, withArrow = false) {
    if (!label || !isSafeHref(href)) return null;
    const external = /^https?:\/\//i.test(href);
    const anchor = el('a', { class: className, href }, label);
    if (external) {
      anchor.setAttribute('target', '_blank');
      anchor.setAttribute('rel', 'noopener noreferrer');
      anchor.append(el('span', { class: 'visually-hidden', text: ' (opens in a new tab)' }));
    }
    if (withArrow) anchor.append(el('span', { 'aria-hidden': 'true', text: '→' }));
    return anchor;
  }

  function socialList(socialLinks, className) {
    const links = list(socialLinks)
      .map((item) => makeLink(item && item.label, item && item.url, 'pill pill-ghost'))
      .filter(Boolean);
    if (!links.length) return null;
    return el('ul', { class: className }, links.map((link) => el('li', {}, link)));
  }

  function sectionShell(section, title, intro) {
    section.replaceChildren();
    const heading = el('h2', { class: 'section-title', id: `${section.id}-title`, text: title });
    const head = el('div', { class: 'section-head' }, heading, intro && el('p', { class: 'section-intro', text: intro }));
    const inner = el('div', { class: 'container' }, head);
    section.setAttribute('aria-labelledby', heading.id);
    section.append(inner);
    return inner;
  }

  /* ---------- Hero: 3D orbital stage ---------- */

  function buildBadge(text) {
    const label = text.repeat(Math.max(1, Math.ceil(28 / text.length)));
    const svg = svgEl('svg', { class: 'badge', viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' });
    const defs = svgEl('defs');
    defs.append(svgEl('path', { id: 'badge-path', d: 'M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0' }));
    const textPath = svgEl('textPath', { href: '#badge-path' });
    textPath.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#badge-path');
    textPath.textContent = label;
    const textNode = svgEl('text', { class: 'badge-text' });
    textNode.append(textPath);
    svg.append(
      defs,
      svgEl('circle', { class: 'badge-bg', cx: '60', cy: '60', r: '59' }),
      textNode,
      svgEl('circle', { class: 'badge-disc', cx: '60', cy: '60', r: '28' }),
      svgEl('path', { class: 'badge-arrow', d: 'M50 70 L70 50 M52 50 H70 V68' })
    );
    return svg;
  }

  /* The text must be rendered to be measured, so this runs once <main> is visible. */
  function fitBadge() {
    const textNode = $('.badge-text');
    if (!textNode) return;
    try {
      textNode.style.letterSpacing = '0px';
      const length = textNode.getComputedTextLength();
      const chars = textNode.textContent.length;
      if (length > 0 && chars > 0) textNode.style.letterSpacing = `${(BADGE_CIRCUMFERENCE - length) / chars}px`;
    } catch {
      /* the badge still reads fine without fitting */
    }
  }

  function buildPortrait(info) {
    const alt = info.profileImageAlt || `Portrait of ${info.fullName}`;
    const fallback = () => el('span', { class: 'portrait-fallback', role: 'img', 'aria-label': alt, text: initials(info.fullName) });
    const portrait = el('figure', { class: 'portrait' });
    if (!info.profileImage) {
      portrait.append(fallback());
      return portrait;
    }
    const image = el('img', { src: info.profileImage, alt, width: 320, height: 320, decoding: 'async' });
    image.addEventListener('error', () => portrait.replaceChildren(fallback()));
    portrait.append(image);
    return portrait;
  }

  function renderHero(data) {
    const info = data.personalInfo;
    const section = $('#hero');
    section.replaceChildren();

    const primary = info.primaryCta || {};
    const secondary = info.secondaryCta || {};
    const ctas = [
      makeLink(primary.text, primary.link, 'pill pill-solid', true),
      makeLink(secondary.text, secondary.link, 'pill pill-ghost')
    ].filter(Boolean);

    const copy = el(
      'div',
      { class: 'hero-copy' },
      info.role && el('p', { class: 'hero-role', text: info.role }),
      el('h1', { id: 'hero-title', text: info.headline || info.fullName }),
      info.subheadline && el('p', { class: 'hero-sub', text: info.subheadline }),
      ctas.length ? el('div', { class: 'cta-row' }, ctas) : null
    );

    /* Center: portrait with the rotating badge */
    const portraitLayer = el(
      'div',
      { class: 'layer portrait-layer' },
      buildPortrait(info),
      info.badgeText ? buildBadge(info.badgeText) : null
    );
    portraitLayer.style.setProperty('--depth', '12');

    /* Orbit: floating glass cards around the portrait */
    const highlights = list(data.heroHighlights).filter((item) => item && item.title);
    const rows = Math.ceil(highlights.length / 2);
    const orbit = el('ul', { class: 'orbit', 'aria-label': 'Highlights' });
    highlights.forEach((item, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const baseY = rows === 1 ? 44 : 24 + row * (40 / (rows - 1));
      const card = el(
        'li',
        { class: 'layer orbit-item' },
        el(
          'article',
          { class: 'orbit-card glass' },
          item.badge && el('span', { class: 'orbit-badge', text: item.badge }),
          el('h3', { text: item.title }),
          item.subtitle && el('p', { text: item.subtitle })
        )
      );
      card.style.setProperty('--dx', `${side * (16.5 + (row % 2) * 1.5)}rem`);
      card.style.setProperty('--y', `${baseY + (side === 1 ? 8 : 0)}%`);
      card.style.setProperty('--cry', `${side === -1 ? 24 : -24}deg`);
      card.style.setProperty('--z', `${row % 2 ? -20 : 40}px`);
      card.style.setProperty('--depth', String(26 + row * 8));
      card.style.setProperty('--i', String(index));
      orbit.append(card);
    });

    /* Two peripheral callouts joined to the portrait by curved SVG lines */
    const callouts = list(data.heroCallouts).filter((item) => item && item.text).slice(0, 2);
    const calloutList = el('ul', { class: 'callouts', 'aria-label': 'Quick facts' });
    callouts.forEach((item, index) => {
      const card = el(
        'li',
        { class: `layer callout callout-${index + 1}` },
        el(
          'article',
          { class: 'callout-card glass' },
          item.label && el('p', { class: 'callout-label', text: item.label }),
          el('p', { class: 'callout-text', text: item.text })
        )
      );
      card.style.setProperty('--depth', '18');
      card.style.setProperty('--z', '24px');
      calloutList.append(card);
    });

    const lines = svgEl('svg', {
      class: 'stage-lines',
      viewBox: '0 0 1000 576',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    const paths = ['M160 40 C 330 40, 360 250, 500 288', 'M840 530 C 670 530, 640 330, 500 288'];
    callouts.forEach((item, index) => {
      lines.append(svgEl('path', { d: paths[index], 'vector-effect': 'non-scaling-stroke' }));
    });

    const scene = el('div', { class: 'scene' }, lines, portraitLayer, orbit, calloutList);
    const stage = el('div', { class: 'stage' }, scene);

    const notes = info.cornerNotes || {};
    const cornerNotes =
      notes.left || notes.right
        ? el('div', { class: 'corner-notes' }, el('p', { text: notes.left }), el('p', { text: notes.right }))
        : null;

    section.append(el('div', { class: 'container hero-inner' }, copy, stage, cornerNotes));
  }

  /* ---------- Content sections (each returns true when it has something to show) ---------- */

  function renderAbout(section, title, cfg, data) {
    const paragraphs = list(data.personalInfo.about).filter(Boolean);
    if (!paragraphs.length) return false;
    const inner = sectionShell(section, title, cfg.intro);
    const card = el(
      'article',
      { class: 'about-card glass', 'data-tilt': '' },
      paragraphs.map((text, index) => el('p', { class: index === 0 ? 'lead' : '', text }))
    );
    inner.append(card);
    return true;
  }

  function skillRow(skill) {
    const name = typeof skill === 'string' ? skill : skill && skill.name;
    if (!name) return null;
    const level = typeof skill === 'object' ? skill.level : '';
    return el(
      'li',
      { class: 'skill-row' },
      el('span', { class: 'skill-name', text: name }),
      level && el('span', { class: `level level-${slugify(level)}`, text: level })
    );
  }

  function renderSkills(section, title, cfg, data) {
    const groups = list(data.skills).filter((group) => group && group.category);
    if (!groups.length) return false;
    const inner = sectionShell(section, title, cfg.intro);
    const grid = el('div', { class: 'skill-grid' });
    groups.forEach((group) => {
      grid.append(
        el(
          'article',
          { class: 'skill-card glass', 'data-tilt': '' },
          el('h3', { text: group.category }),
          el('ul', { class: 'skill-list' }, list(group.items).map(skillRow))
        )
      );
    });
    inner.append(grid);
    return true;
  }

  function projectCard(project, index) {
    let media = null;
    if (project.image) {
      const image = el('img', {
        src: project.image,
        alt: project.imageAlt || `Preview of the project ${project.title}`,
        loading: 'lazy',
        decoding: 'async'
      });
      media = el('figure', { class: 'card-media' }, image);
      /* A missing file becomes a numbered tile instead of a broken-image icon. */
      image.addEventListener('error', () => {
        media.replaceChildren(
          el('span', { class: 'media-fallback', 'aria-hidden': 'true', text: String(index + 1).padStart(2, '0') })
        );
      });
    }

    const tags = list(project.technologies);
    const link = makeLink('View project', project.link, 'pill pill-ghost card-link', true);

    return el(
      'article',
      { class: 'project-card glass', 'data-tilt': '' },
      media,
      el(
        'div',
        { class: 'card-body' },
        project.category && el('p', { class: 'card-category', text: project.category }),
        el('h3', { text: project.title }),
        project.description && el('p', { class: 'card-text', text: project.description }),
        tags.length
          ? el('ul', { class: 'tag-list', 'aria-label': 'Technologies used' }, tags.map((tag) => el('li', { class: 'tag', text: tag })))
          : null,
        link
      )
    );
  }

  function renderProjects(section, title, cfg, data) {
    const projects = list(data.projects).filter((project) => project && project.title);
    if (!projects.length) return false;
    const inner = sectionShell(section, title, cfg.intro);

    const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b)
    );

    const cards = projects.map((project, index) => ({
      project,
      item: el('li', { class: 'project-item' }, projectCard(project, index))
    }));
    const grid = el('ul', { class: 'project-grid' }, cards.map((card) => card.item));
    const status = el('p', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });
    const buttons = [];

    function applyFilter(category) {
      let shown = 0;
      cards.forEach(({ project, item }) => {
        const match = category === 'All' || project.category === category;
        item.hidden = !match;
        if (match) shown += 1;
      });
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
      const noun = shown === 1 ? 'project' : 'projects';
      status.textContent =
        category === 'All' ? `Showing all ${shown} ${noun}` : `Showing ${shown} ${noun} in ${category}`;
    }

    if (categories.length) {
      const group = el('div', {
        class: 'filters',
        role: 'group',
        'aria-label': cfg.filterLabel || 'Filter projects by category'
      });
      ['All', ...categories].forEach((category) => {
        const button = el('button', {
          class: 'pill pill-filter',
          type: 'button',
          'data-filter': category,
          'aria-pressed': String(category === 'All'),
          text: category
        });
        button.addEventListener('click', () => applyFilter(category));
        buttons.push(button);
        group.append(button);
      });
      inner.append(group);
    }

    inner.append(status, grid);
    return true;
  }

  function renderEducation(section, title, cfg, data) {
    const records = list(data.education).filter((item) => item && item.institution);
    if (!records.length) return false;
    const inner = sectionShell(section, title, cfg.intro);
    inner.append(
      el(
        'div',
        { class: 'edu-list' },
        records.map((item) => {
          const meta = [
            item.academicLevel,
            item.expectedGraduation ? `Expected graduation ${item.expectedGraduation}` : '',
            item.location
          ].filter(Boolean);
          return el(
            'article',
            { class: 'edu-card glass', 'data-tilt': '' },
            el('h3', { text: item.institution }),
            item.program && el('p', { class: 'edu-program', text: item.program }),
            meta.length ? el('ul', { class: 'edu-meta' }, meta.map((text) => el('li', { text }))) : null,
            item.description && el('p', { class: 'edu-text', text: item.description })
          );
        })
      )
    );
    return true;
  }

  function renderContact(section, title, cfg, data) {
    const info = data.personalInfo;
    const socials = socialList(data.socialLinks, 'social-list');
    if (!cfg.intro && !info.email && !socials) return false;

    const inner = sectionShell(section, title);
    const emailLink = info.email
  ? makeLink(
      info.email,
      `https://mail.google.com/mail/u/0/?view=cm&fs=1&to=${encodeURIComponent(info.email)}`,
      'contact-email'
    )
  : null;
    inner.append(
      el(
        'article',
        { class: 'contact-card glass', 'data-tilt': '' },
        cfg.intro && el('p', { class: 'contact-intro', text: cfg.intro }),
        emailLink,
        info.location && el('p', { class: 'contact-location', text: info.location }),
        socials && cfg.socialsHeading ? el('h3', { class: 'contact-social-title', text: cfg.socialsHeading }) : null,
        socials
      )
    );
    return true;
  }

  const SECTION_RENDERERS = {
    about: renderAbout,
    skills: renderSkills,
    projects: renderProjects,
    education: renderEducation,
    contact: renderContact
  };

  function renderNav(items) {
    $('#nav-list').replaceChildren(
      ...items.map((item) => el('li', {}, el('a', { class: 'nav-link', href: `#${item.id}`, text: item.label })))
    );
  }

  function renderHeader(info) {
    $('#brand').textContent = info.brand || info.fullName;
    const cta = $('#header-cta');
    const config = info.headerCta;
    if (config && config.text && isSafeHref(config.link)) {
      cta.textContent = config.text;
      cta.setAttribute('href', config.link);
      cta.hidden = false;
    } else {
      cta.hidden = true;
    }
  }

  function renderFooter(data) {
    const footer = $('#site-footer');
    footer.replaceChildren();
    const text =
      data.footer && data.footer.text ? data.footer.text.replace('{year}', String(new Date().getFullYear())) : '';
    const socials = socialList(data.socialLinks, 'social-list social-list-small');
    footer.append(el('div', { class: 'container footer-inner' }, text && el('p', { text }), socials));
  }

  function applyMeta(data) {
    const meta = data.meta || {};
    if (meta.lang) document.documentElement.lang = meta.lang;
    document.title = meta.title || `${data.personalInfo.fullName} | Portfolio`;
    const description = $('meta[name="description"]');
    if (description && meta.description) description.setAttribute('content', meta.description);
  }

  function render(data) {
    if (!data || typeof data !== 'object' || !data.personalInfo || !data.personalInfo.fullName) {
      throw new Error('portfolio.json needs a "personalInfo" object with a "fullName".');
    }

    applyMeta(data);
    renderHeader(data.personalInfo);
    renderHero(data);

    const navItems = [];
    const sectionConfig = data.sections || {};
    for (const [key, renderer] of Object.entries(SECTION_RENDERERS)) {
      const section = document.getElementById(key);
      if (!section) continue;
      const cfg = sectionConfig[key] || {};
      const title = cfg.title || capitalize(key);
      const hasContent = renderer(section, title, cfg, data);
      section.hidden = !hasContent;
      if (hasContent) navItems.push({ id: key, label: cfg.navLabel || title });
    }

    renderNav(navItems);
    renderFooter(data);
  }

  /* ---------- Loading and error states ---------- */

  function setState(state, error) {
    $('#loading').hidden = state !== 'loading';
    $('#error').hidden = state !== 'error';
    $('#main').hidden = state !== 'ready';
    $('#site-footer').hidden = state !== 'ready';
    if (state === 'error') {
      $('#error-message').textContent =
        'The content file (data/portfolio.json) could not be loaded. Check your connection and try again. ' +
        'If you opened index.html straight from your computer, use VS Code Live Server instead.' +
        (error && error.message ? ` Details: ${error.message}` : '');
    }
  }

  let interactionsReady = false;

  async function loadPortfolio() {
    setState('loading');
    try {
      const response = await fetch(DATA_URL, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`The server answered with status ${response.status}.`);
      const data = await response.json();
      render(data);
      setState('ready');
      fitBadge();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBadge);
      initScrollSpy();
      if (!interactionsReady) {
        interactionsReady = true;
        initHeroTilt();
        initCardTilt();
      }
      scrollToInitialHash();
    } catch (error) {
      console.error('Portfolio failed to load:', error);
      setState('error', error);
    }
  }

  function scrollToInitialHash() {
    if (location.hash.length < 2) return;
    try {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target && !target.hidden) target.scrollIntoView();
    } catch {
      /* ignore malformed hashes */
    }
  }

  /* ---------- Feature 2: dark / light mode (persisted, with smooth color transition) ---------- */

  function initTheme() {
    const button = $('#theme-toggle');
    const root = document.documentElement;

    const readStored = () => {
      try {
        return localStorage.getItem(THEME_KEY);
      } catch {
        return null;
      }
    };
    const store = (theme) => {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        /* storage can be blocked; the theme still applies for this visit */
      }
    };
    const apply = (theme) => {
      root.dataset.theme = theme;
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    };

    const saved = readStored();
    apply(saved === 'dark' ? 'dark' : 'light');

    button.addEventListener('click', () => {
      root.classList.add('theme-transition');
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(next);
      store(next);
      window.setTimeout(() => root.classList.remove('theme-transition'), 450);
    });
  }

  /* ---------- Feature 3: accessible mobile drawer menu ---------- */

  function initMenu() {
    const toggle = $('#menu-toggle');
    const nav = $('#site-nav');
    const scrim = $('#scrim');
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    function setMenu(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
      scrim.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (open) {
        const first = $('a', nav);
        if (first) first.focus();
      }
    }

    toggle.addEventListener('click', () => setMenu(!isOpen()));
    scrim.addEventListener('click', () => setMenu(false));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (!isOpen()) return;
      if (event.key === 'Escape') {
        setMenu(false);
        toggle.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...$$('a[href]', nav), toggle];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.matchMedia('(min-width: 56em)').addEventListener('change', (event) => {
      if (event.matches && isOpen()) setMenu(false);
    });

    return () => isOpen() && setMenu(false);
  }

  /* ---------- Feature 5: smooth scroll, scroll-spy navigation, back to top ---------- */

  function initSmoothScroll() {
    document.addEventListener('click', (event) => {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor) return;
      let id;
      try {
        id = decodeURIComponent(anchor.getAttribute('href').slice(1));
      } catch {
        return;
      }
      const target = id ? document.getElementById(id) : null;
      if (!target || target.hidden) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      try {
        history.pushState(null, '', `#${id}`);
      } catch {
        /* pushState can fail on file:// pages */
      }
    });
  }

  function setActiveNav(id) {
    $$('#nav-list a').forEach((link) => {
      if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  let spyObserver = null;
  let spyScrollBound = false;

  function initScrollSpy() {
    if (spyObserver) spyObserver.disconnect();
    const ids = $$('#nav-list a').map((link) => link.getAttribute('href').slice(1));
    if (!ids.length) return;

    const targets = ['hero', ...ids].map((id) => document.getElementById(id)).filter(Boolean);
    spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );
    targets.forEach((target) => spyObserver.observe(target));

    if (!spyScrollBound) {
      spyScrollBound = true;
      window.addEventListener(
        'scroll',
        () => {
          const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
          if (!atBottom) return;
          const links = $$('#nav-list a');
          if (links.length) setActiveNav(links[links.length - 1].getAttribute('href').slice(1));
        },
        { passive: true }
      );
    }
  }

  function initBackToTop() {
    const button = $('#back-to-top');
    let ticking = false;

    const update = () => {
      button.hidden = window.scrollY < 600;
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      const brand = $('#brand');
      if (brand) brand.focus({ preventScroll: true });
    });

    update();
  }

  /* ---------- Feature 1: 3D mouse-tracking parallax and card tilt ---------- */

  function initHeroTilt() {
    const stage = $('.stage');
    const scene = $('.scene');
    if (!stage || !scene || prefersReducedMotion() || !hasFinePointer()) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = null;

    function tick() {
      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;
      scene.style.setProperty('--ry', `${(currentX * 12).toFixed(2)}deg`);
      scene.style.setProperty('--rx', `${(-currentY * 8).toFixed(2)}deg`);
      scene.style.setProperty('--px', currentX.toFixed(3));
      scene.style.setProperty('--py', currentY.toFixed(3));
      const settled = Math.abs(targetX - currentX) < 0.001 && Math.abs(targetY - currentY) < 0.001;
      frame = settled ? null : requestAnimationFrame(tick);
    }

    const start = () => {
      if (frame === null) frame = requestAnimationFrame(tick);
    };

    stage.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      start();
    });

    stage.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      start();
    });
  }

  function initCardTilt() {
    if (prefersReducedMotion() || !hasFinePointer()) return;
    let active = null;

    const reset = (card) => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
      card.classList.remove('is-tilting');
    };

    document.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const card = event.target.closest ? event.target.closest('[data-tilt]') : null;
      if (active && active !== card) {
        reset(active);
        active = null;
      }
      if (!card) return;
      active = card;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-y', `${(px * 10).toFixed(2)}deg`);
      card.style.setProperty('--tilt-x', `${(-py * 10).toFixed(2)}deg`);
      card.style.setProperty('--glow-x', `${((px + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty('--glow-y', `${((py + 0.5) * 100).toFixed(1)}%`);
      card.classList.add('is-tilting');
    });

    document.documentElement.addEventListener('pointerleave', () => {
      if (active) {
        reset(active);
        active = null;
      }
    });
  }

  /* ---------- Start ---------- */

  function init() {
    initTheme();
    initMenu();
    initSmoothScroll();
    initBackToTop();
    $('#retry').addEventListener('click', loadPortfolio);
    loadPortfolio();
  }

  init();
})();
