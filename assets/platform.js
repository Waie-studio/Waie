/* ==========================================================================
   WAIE STUDIO • MINIMALIST INTERACTIONS, SCREEN SWITCHER & ACTIVE CONTACT API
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

  // 2. Portfolio Category Filter Segment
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

  // 3. Glintz Interactive Screen Switcher (smooth cross-fade of new UI layouts)
  const screenTabs = document.querySelectorAll('[data-glintz-left]');
  const imgLeft = document.getElementById('glintz-screen-left');
  const imgRight = document.getElementById('glintz-screen-right');
  if (screenTabs.length && imgLeft && imgRight) {
    screenTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        screenTabs.forEach(function (t) { t.classList.remove('is-active'); });
        tab.classList.add('is-active');
        const nextLeft = tab.getAttribute('data-glintz-left');
        const nextRight = tab.getAttribute('data-glintz-right');
        imgLeft.style.opacity = '0.35';
        imgRight.style.opacity = '0.35';
        setTimeout(function () {
          if (nextLeft) imgLeft.src = nextLeft;
          if (nextRight) imgRight.src = nextRight;
          imgLeft.style.opacity = '1';
          imgRight.style.opacity = '1';
        }, 120);
      });
    });
  }

  // 4. Quick "Build something similar" pre-fill triggers
  document.querySelectorAll('[data-pf-prefill]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      const cat = trigger.getAttribute('data-pf-prefill');
      const note = trigger.getAttribute('data-pf-note') || '';
      const chip = document.querySelector('[data-chip-group="type"] [data-chip-val="' + cat + '"]');
      if (chip) chip.click();
      const textarea = document.getElementById('pf-idea-input');
      if (textarea && note && !textarea.value.trim()) {
        textarea.value = note;
      }
    });
  });

  // 5. Project Intake Chip Selectors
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

  function getSelectedChips(root, groupName) {
    const group = root.querySelector('[data-chip-group="' + groupName + '"]') ||
                  document.querySelector('[data-chip-group="' + groupName + '"]');
    if (!group) return '';
    const vals = [];
    group.querySelectorAll('.pf-choice-chip.is-selected').forEach(function (c) {
      vals.push(c.textContent.trim());
    });
    return vals.join(', ');
  }

  // 6. Active Contact Form Submission -> POST /api/contact -> info@waie.be
  const forms = document.querySelectorAll('#pf-intake-form, [data-waie-contact]');
  forms.forEach(function (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const submitBtn = form.querySelector('button[type="submit"]');
      const resultBox = form.querySelector('.pf-intake-result') || document.getElementById('pf-intake-result');
      const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';

      const nameEl = form.querySelector('[name="name"], #pf-name-input');
      const contactEl = form.querySelector('[name="contact"], #pf-contact-input');
      const ideaEl = form.querySelector('[name="idea"], #pf-idea-input');
      const honeypotEl = form.querySelector('[name="website_url"]');

      const name = nameEl ? nameEl.value.trim() : '';
      const contact = contactEl ? contactEl.value.trim() : '';
      const idea = ideaEl ? ideaEl.value.trim() : '';
      const website_url = honeypotEl ? honeypotEl.value : '';

      const projectType = form.getAttribute('data-default-type') ||
        getSelectedChips(form, 'type') ||
        (isEN ? 'Project Inquiry' : 'Projectaanvraag');
      const audience = getSelectedChips(form, 'audience') || (isEN ? 'Website inquiry' : 'Website-aanvraag');
      const platforms = getSelectedChips(form, 'platform') || 'iOS, Android & Web';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.style.opacity = '0.7';
        submitBtn.innerHTML = isEN ? 'Sending...' : 'Versturen...';
      }

      if (resultBox) {
        resultBox.classList.remove('is-visible');
        resultBox.style.background = '';
        resultBox.style.borderColor = '';
        resultBox.style.color = '';
      }

      try {
        const apiUrl = window.location.protocol === 'file:'
          ? 'https://waie.be/api/contact'
          : '/api/contact';

        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            contact: contact,
            idea: idea,
            projectType: projectType,
            audience: audience,
            platforms: platforms,
            sourcePage: window.location.hostname + window.location.pathname,
            lang: isEN ? 'en' : 'nl',
            website_url: website_url
          })
        });

        const data = await response.json().catch(function () { return {}; });

        if (response.ok && data.ok) {
          if (typeof window.va === 'function') {
            window.va('event', {
              name: 'contact_submitted',
              data: {
                type: projectType,
                page: window.location.pathname,
                lang: isEN ? 'en' : 'nl'
              }
            });
          }
          if (resultBox) {
            resultBox.classList.add('is-visible');
            resultBox.innerHTML = isEN
              ? '<strong>Received — sent to info@waie.be.</strong> Thank you, ' + name.replace(/</g, '&lt;') + '. We usually reply within 24 hours on business days.'
              : '<strong>Ontvangen — verstuurd naar info@waie.be.</strong> Bedankt, ' + name.replace(/</g, '&lt;') + '. We reageren gewoonlijk binnen 24 uur op werkdagen.';
          }
          if (nameEl) nameEl.value = '';
          if (contactEl) contactEl.value = '';
          if (ideaEl) ideaEl.value = '';
        } else {
          throw new Error(data.error || 'Send failed');
        }
      } catch (err) {
        const fallbackSubject = (isEN ? 'WAIE Inquiry: ' : 'WAIE Aanvraag: ') + projectType + (name ? ' — ' + name : '');
        const fallbackBody = [
          (isEN ? 'Name: ' : 'Naam: ') + name,
          'Contact: ' + contact,
          'Type: ' + projectType,
          '',
          idea
        ].join('\n');
        const mailtoUrl = 'mailto:info@waie.be?subject=' + encodeURIComponent(fallbackSubject) + '&body=' + encodeURIComponent(fallbackBody);

        if (resultBox) {
          resultBox.classList.add('is-visible');
          resultBox.style.background = '#FEF3C7';
          resultBox.style.borderColor = '#F59E0B';
          resultBox.style.color = '#78350F';
          resultBox.innerHTML = isEN
            ? 'Could not complete direct send. <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:700;">Click here to email info@waie.be directly</a>.'
            : 'Direct verzenden lukte net niet. <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:700;">Klik hier om direct naar info@waie.be te mailen</a>.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = '1';
          submitBtn.innerHTML = origBtnHtml;
        }
      }
    });
  });
})();
