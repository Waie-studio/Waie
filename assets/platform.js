/* ==========================================================================
   WAIE PLATFORM • INTERACTIVE PORTFOLIO FILTER, MOBILE MENU & PROJECT INTAKE
   ========================================================================== */
(function () {
  'use strict';

  const isEN = (document.documentElement.lang || '').toLowerCase().startsWith('en');

  // 1. Mobile Navigation Drawer
  const menuBtn = document.getElementById('pf-menu-toggle');
  const navLinks = document.getElementById('pf-nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', function () {
      const open = navLinks.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Portfolio Category Filter Tabs
  const filterBtns = document.querySelectorAll('[data-pf-filter]');
  const filterItems = document.querySelectorAll('[data-pf-cat]');
  if (filterBtns.length && filterItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-pf-filter');
        filterBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');

        filterItems.forEach(function (card) {
          const cats = (card.getAttribute('data-pf-cat') || '').split(/\s+/);
          if (target === 'all' || cats.indexOf(target) !== -1) {
            card.classList.remove('is-hidden');
          } else {
            card.classList.add('is-hidden');
          }
        });
      });
    });
  }

  // 3. Quick "Build something like this" pre-fill buttons
  document.querySelectorAll('[data-pf-prefill]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      const cat = trigger.getAttribute('data-pf-prefill');
      const note = trigger.getAttribute('data-pf-note') || '';
      const chip = document.querySelector('[data-chip-group="type"] [data-chip-val="' + cat + '"]');
      if (chip) {
        chip.click();
      }
      const textarea = document.getElementById('pf-idea-input');
      if (textarea && note && !textarea.value.trim()) {
        textarea.value = note;
      }
    });
  });

  // 4. Interactive Project Intake Chip Groups & Submission
  document.querySelectorAll('[data-chip-group]').forEach(function (group) {
    const multi = group.getAttribute('data-chip-multi') === 'true';
    group.querySelectorAll('.pf-choice-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (multi) {
          chip.classList.toggle('is-selected');
        } else {
          group.querySelectorAll('.pf-choice-chip').forEach(function (c) {
            c.classList.remove('is-selected');
          });
          chip.classList.add('is-selected');
        }
      });
    });
  });

  function getSelectedChips(groupName) {
    const group = document.querySelector('[data-chip-group="' + groupName + '"]');
    if (!group) return '';
    const vals = [];
    group.querySelectorAll('.pf-choice-chip.is-selected').forEach(function (c) {
      vals.push(c.textContent.trim());
    });
    return vals.join(', ');
  }

  const intakeForm = document.getElementById('pf-intake-form');
  const intakeResult = document.getElementById('pf-intake-result');
  let latestSummary = '';

  if (intakeForm) {
    intakeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const projectType = getSelectedChips('type') || (isEN ? 'App / Game' : 'App / Game');
      const audience = getSelectedChips('audience') || (isEN ? 'Not specified' : 'Niet opgegeven');
      const platforms = getSelectedChips('platform') || 'iOS, Android & Web';
      const name = (document.getElementById('pf-name-input') || {}).value || '';
      const contact = (document.getElementById('pf-contact-input') || {}).value || '';
      const idea = (document.getElementById('pf-idea-input') || {}).value || '';

      const subject = isEN
        ? 'WAIE Project Inquiry: ' + projectType + (name ? ' — ' + name : '')
        : 'WAIE Projectaanvraag: ' + projectType + (name ? ' — ' + name : '');

      const lines = isEN
        ? [
            'Hello WAIE Team,',
            '',
            'I would like to submit a non-binding app/game project inquiry:',
            '• What to build: ' + projectType,
            '• For whom: ' + audience,
            '• Target platforms: ' + platforms,
            '• Name / Organization: ' + name,
            '• Email / Phone: ' + contact,
            '',
            'Project idea / description:',
            idea || '(Let us discuss the idea together)',
            '',
            'Sent via WAIE App & Game Platform (waie.be)'
          ]
        : [
            'Hallo WAIE-team,',
            '',
            'Ik wil graag vrijblijvend een idee / projectaanvraag bespreken:',
            '• Wat ik wil laten maken: ' + projectType,
            '• Voor wie / organisatie: ' + audience,
            '• Gewenste platformen: ' + platforms,
            '• Naam: ' + name,
            '• E-mail of telefoon: ' + contact,
            '',
            'Omschrijving van mijn idee:',
            idea || '(Ik licht mijn idee graag kort toe)',
            '',
            'Verzonden via het WAIE App- & Game-Platform (waie.be)'
          ];

      latestSummary = lines.join('\n');
      const mailtoUrl = 'mailto:info@waie.be?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(latestSummary);

      if (intakeResult) {
        intakeResult.classList.add('is-visible');
        intakeResult.innerHTML = isEN
          ? '<strong>✅ Your project brief is ready!</strong> Your email app is opening with everything pre-filled for <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:800;">info@waie.be</a>. Prefer copying your brief? <button type="button" id="pf-copy-brief" style="margin-left:6px;background:#064E3B;color:#fff;border:none;padding:5px 11px;border-radius:8px;font-weight:800;cursor:pointer;">Copy Brief</button>'
          : '<strong>✅ Je projectaanvraag staat klaar!</strong> Je mailprogramma opent nu met jouw ingevulde voorstel naar <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:800;">info@waie.be</a>. Geen mailprogramma? <button type="button" id="pf-copy-brief" style="margin-left:6px;background:#064E3B;color:#fff;border:none;padding:5px 11px;border-radius:8px;font-weight:800;cursor:pointer;">Kopieer Aanvraag</button>';

        const copyBtn = document.getElementById('pf-copy-brief');
        if (copyBtn && navigator.clipboard) {
          copyBtn.addEventListener('click', function () {
            navigator.clipboard.writeText(latestSummary).then(function () {
              copyBtn.textContent = isEN ? 'Copied ✓' : 'Gekopieerd ✓';
            });
          });
        }
      }

      window.location.href = mailtoUrl;
    });
  }
})();
