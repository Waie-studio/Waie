/* ==========================================================================
   WAIE PLATFORM • INTERACTIVE PORTFOLIO FILTER, MOBILE MENU & ACTIVE CONTACT API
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

  // 4. Interactive Project Intake Chip Groups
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

  // 5. Active API Contact Form Submission -> POST /api/contact -> info@waie.be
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
      const audience = getSelectedChips(form, 'audience') || (isEN ? 'Direct form' : 'Direct formulier');
      const platforms = getSelectedChips(form, 'platform') || 'iOS, Android & Web';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.style.opacity = '0.75';
        submitBtn.innerHTML = isEN ? '⏳ Sending message...' : '⏳ Bezig met versturen...';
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
          if (resultBox) {
            resultBox.classList.add('is-visible');
            resultBox.innerHTML = isEN
              ? '<strong>✅ Message sent to info@waie.be!</strong> Thank you, ' + name.replace(/</g, '&lt;') + '. We have received your inquiry and will get back to you within 24 hours on business days.'
              : '<strong>✅ Bericht verstuurd naar info@waie.be!</strong> Bedankt, ' + name.replace(/</g, '&lt;') + '. We hebben je aanvraag goed ontvangen en reageren gewoonlijk binnen 24 uur op werkdagen.';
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
          (isEN ? 'Audience: ' : 'Doelgroep: ') + audience,
          (isEN ? 'Platforms: ' : 'Platformen: ') + platforms,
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
            ? '<strong>⚠️ Direct delivery could not complete right now.</strong> Click here to send your pre-filled message directly to <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:800;">info@waie.be</a>.'
            : '<strong>⚠️ Direct verzenden kon nu niet worden afgerond.</strong> Klik hier om je ingevulde bericht meteen te versturen naar <a href="' + mailtoUrl + '" style="text-decoration:underline;font-weight:800;">info@waie.be</a>.';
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
