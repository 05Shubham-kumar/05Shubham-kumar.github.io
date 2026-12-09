window.addEventListener('DOMContentLoaded', () => {
  try { initBootSequence(); } catch (e) { console.warn('boot error', e); }
  initTerminalModel();
  try { initNavbar(); } catch (e) { console.warn('navbar error', e); }
  try { buildSkills(); } catch (e) { console.warn('skills error', e); }
  try { buildProjects(); } catch (e) { console.warn('projects error', e); }
  try { buildServices(); } catch (e) { console.warn('services error', e); }
  try { initReveals(); } catch (e) { console.warn('reveal error', e); }
  try { initForm(); } catch (e) { console.warn('form error', e); }
  try { setYear(); } catch (e) { console.warn('year error', e); }
  try { initCursor(); } catch (e) { console.warn('cursor error', e); }
});

// ── Boot Sequence Typewriter ─────────────────────────────────────────────
function initBootSequence() {
  const bootLine = document.getElementById('bootLine');
  const bootOutput = document.getElementById('bootOutput');
  const typewriter = document.getElementById('typewriter');
  if (!bootLine || !bootOutput || !typewriter) return;

  const bootMsgs = [
    '> initializing system...',
    '> loading kernel modules...',
    '> mounting filesystem...',
    '> starting network services...',
    '> system ready.',
  ];

  let i = 0;
  function nextBoot() {
    if (i < bootMsgs.length) {
      const line = document.createElement('div');
      line.className = 'boot-line';
      line.textContent = bootMsgs[i];
      bootOutput.appendChild(line);
      i++;
      setTimeout(nextBoot, 400);
    } else {
      setTimeout(() => {
        typeWriter('welcome to shubham@portfolio:~$ — data science & machine learning terminal', typewriter, 30, () => {
          typewriter.innerHTML += '<span class="blink">_</span>';
        });
      }, 500);
    }
  }
  setTimeout(nextBoot, 300);
}

function typeWriter(text, element, speed, callback) {
  let i = 0;
  function type() {
    if (i < text.length) {
      element.textContent += text.charAt(i);
      i++;
      setTimeout(type, speed);
    } else if (callback) {
      callback();
    }
  }
  type();
}

// ── Navbar ───────────────────────────────────────────────────────────────
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.createElement('button');
  hamburger.className = 'hamburger';
  hamburger.innerHTML = '<span></span><span></span><span></span>';
  hamburger.setAttribute('aria-label', 'Toggle menu');
  document.querySelector('.nav-container').appendChild(hamburger);

  const navLinks = document.querySelector('.nav-menu');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
    updateActiveLink();
  });

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });

  navLinks.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

function updateActiveLink() {
  const sections = document.querySelectorAll('section[id]');
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 100) current = s.id;
  });
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.section === current);
  });
}

// ── Build Skills (clean categories with progress bars) ───────────────────
function buildSkills() {
  const grid = document.getElementById('skillsGrid');
  if (!grid) return;
  SKILL_CATEGORIES.forEach(cat => {
    const section = document.createElement('div');
    section.className = 'skill-category reveal';
    section.innerHTML = `
      <div class="skill-category-header">
        <div class="skill-category-dot"></div>
        <span class="skill-category-title">${cat.title}</span>
      </div>
      <div class="skill-list">
        ${cat.items.map(s => {
          const filled = Math.round(s.level / 20);
          const dots = Array.from({ length: 5 }, (_, i) =>
            `<span class="skill-dot${i < filled ? ' filled' : ''}"></span>`
          ).join('');
          return `
            <div class="skill-item">
              <span class="skill-name">${s.name}</span>
              <div class="skill-dots">${dots}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    grid.appendChild(section);
  });
}

// ── Build Projects (list view) ───────────────────────────────────────────
function buildProjects() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;
  PROJECTS.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'project-card reveal';
    card.style.animationDelay = `${i * 0.1}s`;
    card.innerHTML = `
      <div class="project-header">
        <span class="project-tag">${p.tag}</span>
      </div>
      <h3 class="project-title">${p.title}</h3>
      <p class="project-subtitle">${p.subtitle}</p>
      <p class="project-desc">${p.desc}</p>
      <div class="project-tech">
        ${p.tech.map(t => `<span class="tech-tag">${t}</span>`).join('')}
      </div>
      <div class="project-links">
        ${p.live ? `<a href="${p.live}" target="_blank" rel="noopener" class="btn btn-primary">
          <i class="ri-external-link-line"></i> Live App
        </a>` : ''}
        <a href="${p.github}" target="_blank" rel="noopener" class="btn btn-outline">
          <i class="ri-github-line"></i> GitHub
        </a>
      </div>
    `;
    grid.appendChild(card);
  });
}

// ── Build Services ───────────────────────────────────────────────────────
function buildServices() {
  const grid = document.getElementById('servicesGrid');
  if (!grid) return;
  SERVICES.forEach((s, i) => {
    const card = document.createElement('div');
    card.className = 'service-card reveal';
    card.style.animationDelay = `${i * 0.05}s`;
    card.innerHTML = `
      <h3 class="svc-title">${s.title}</h3>
      <p class="svc-desc">${s.desc}</p>
    `;
    grid.appendChild(card);
  });
}

// ── Scroll Reveals (IntersectionObserver, no GSAP needed) ────────────────
function initReveals() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => {
    el.classList.add('reveal-pending');
    observer.observe(el);
  });

  // Add CSS for reveal animation
  const style = document.createElement('style');
  style.textContent = `
    .reveal-pending { opacity: 0; transform: translateY(20px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .reveal-pending.visible { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);
}

// ── Contact Form ─────────────────────────────────────────────────────────
function initForm() {
  const form = document.getElementById('contactForm');
  const note = document.getElementById('formNote');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.form-btn');
    const original = btn.innerHTML;
    btn.innerHTML = '<span>SENDING...</span>';
    btn.disabled = true;
    if (note) {
      note.textContent = '';
      note.style.color = 'var(--text-muted)';
    }
    const formData = new FormData(form);
    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: formData,
        headers: { 'Accept': 'application/json' }
      });
      if (response.ok) {
        btn.innerHTML = '<span>MESSAGE SENT</span>';
        btn.style.background = 'var(--success)';
        btn.style.color = 'var(--bg)';
        if (note) {
          note.textContent = 'Message sent successfully. I will respond shortly.';
          note.style.color = 'var(--success)';
        }
        form.reset();
      } else {
        throw new Error('Form submission failed');
      }
    } catch (error) {
      btn.innerHTML = '<span>SEND FAILED</span>';
      btn.style.background = 'var(--error)';
      btn.style.color = '#fff';
      if (note) {
        note.textContent = 'Something went wrong. Please email me directly.';
        note.style.color = 'var(--error)';
      }
    } finally {
      setTimeout(() => {
        btn.innerHTML = original;
        btn.style.background = '';
        btn.style.color = '';
        btn.disabled = false;
      }, 2000);
    }
  });
}

// ── Footer Year ──────────────────────────────────────────────────────────
function setYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
}

// ── Custom Cursor ────────────────────────────────────────────────────────
function initCursor() {
  const cursor = document.getElementById('cursor');
  if (!cursor) return;
  let mouseX = 0, mouseY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.left = mouseX + 'px';
    cursor.style.top = mouseY + 'px';
  });
  const hoverables = document.querySelectorAll('a, button, .skill-item, .project-card, .service-card, .btn, .contact-link');
  hoverables.forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(2)';
      cursor.style.background = 'var(--accent)';
      cursor.style.opacity = '0.6';
    });
    el.addEventListener('mouseleave', () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(1)';
      cursor.style.background = 'var(--accent)';
      cursor.style.opacity = '1';
    });
  });
}

function initTerminalModel() {
  const model = document.getElementById('terminalModel');
  if (!model) return;
  const canvas = model.querySelector('canvas');
  const pen = canvas.getContext('2d');
  if (!pen) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const button = model.querySelector('button');
  const palette = getComputedStyle(model);
  const accent = palette.getPropertyValue('--accent').trim();
  const success = palette.getPropertyValue('--success').trim();
  const corners = Array.from({ length: 8 }, (_, i) =>
    [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]
  );
  const samples = Array.from({ length: 44 }, (_, i) => {
    const group = i < 22 ? -1 : 1;
    const phase = i * 2.39996;
    const spread = (i % 11) / 11;
    return [group * .44 + Math.cos(phase) * spread * .41,
      group * .24 + Math.sin(phase) * spread * .57,
      Math.sin(phase * .61) * .72, group];
  });

  let angle = .62;
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let inView = false;
  let rotating = !motion.matches;

  function draw() {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tilt = .41;
    const size = Math.min(width, height) * .27;
    function project([x, y, z]) {
      const across = x * cos - z * sin;
      const depth = x * sin + z * cos;
      const up = y * Math.cos(tilt) - depth * Math.sin(tilt);
      const forward = y * Math.sin(tilt) + depth * Math.cos(tilt);
      const perspective = 5.7 / (5.7 - forward);
      return [width / 2 + across * size * perspective,
        height / 2 - up * size * perspective, forward];
    }

    pen.clearRect(0, 0, width, height);
    const cube = corners.map(project);
    pen.strokeStyle = accent;
    pen.lineWidth = 1;
    for (let i = 0; i < cube.length; i++) {
      for (const axis of [1, 2, 4]) {
        if (i & axis) continue;
        const [x, y, depth] = cube[i];
        const [endX, endY, endDepth] = cube[i | axis];
        pen.globalAlpha = .47 + (depth + endDepth) * .12;
        pen.beginPath();
        pen.moveTo(x, y);
        pen.lineTo(endX, endY);
        pen.stroke();
      }
    }
    for (const point of samples) {
      const [x, y, depth] = project(point);
      pen.globalAlpha = .72 + depth * .15;
      pen.fillStyle = point[3] > 0 ? accent : success;
      const radius = 1.55 + depth * .32;
      pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    pen.globalAlpha = 1;
  }

  function tick(now) {
    if (previous) angle += Math.min(35, now - previous) * .00047;
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    if (rotating && inView && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
  }

  function setRotating(value) {
    rotating = value;
    button.setAttribute('aria-pressed', String(value));
    button.textContent = value ? 'Pause' : 'Rotate';
    syncAnimation();
  }

  model.hidden = false;
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    pen.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncAnimation();
  }).observe(model);

  setRotating(rotating);
  button.addEventListener('click', () => setRotating(!rotating));
  motion.addEventListener('change', event => setRotating(!event.matches));
  document.addEventListener('visibilitychange', syncAnimation);
}
