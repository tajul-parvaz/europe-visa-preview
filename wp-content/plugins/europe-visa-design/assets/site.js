(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const header = document.querySelector('.elementor-location-header .elementor-element-538c5d3 > .e-con-inner');
    const languageSwitcher = document.querySelector('body > .gtranslate_wrapper');
    if (header && languageSwitcher) {
        header.append(languageSwitcher);
    }

    const navigation = header?.querySelector('.elementor-widget-nav-menu');
    navigation?.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;

        const toggle = navigation.querySelector('.elementor-menu-toggle[aria-expanded="true"]');
        if (toggle) {
            event.preventDefault();
            event.stopPropagation();
            toggle.click();
            toggle.focus();
        }
    }, true);

    // Keep focus on the controls rather than the Elementor card wrapper.
    document.querySelectorAll('.home .elementor-flip-box').forEach((card) => {
        const link = card.querySelector('.elementor-flip-box__button[href]');
        const title = card.querySelector('.elementor-flip-box__back .elementor-flip-box__layer__title');
        if (link && title) {
            card.removeAttribute('tabindex');
            if (!link.hasAttribute('aria-label')) {
                link.setAttribute('aria-label', `${link.textContent.trim()} — ${title.textContent.trim()}`);
            }
        }
    });

    function artworkIcon(name) {
        const icon = document.createElement('i');
        icon.className = `fas fa-${name}`;
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    function enhanceContactBar() {
        const oldBar = document.querySelector('.elementor-location-header > .elementor-element-8e0eacf');
        const officeRow = oldBar?.querySelector('[data-id="603f261"] .elementor-icon-box-title');
        const email = oldBar?.querySelector('[data-id="d2ef13c"] .elementor-icon-box-title')?.textContent.trim();
        const phones = oldBar?.querySelector('.evl-contact-header-source');
        const office = officeRow?.textContent.trim();
        if (!office || !email || !phones) return null;

        const contact = document.createElement('nav');
        contact.className = 'evl-contact-bar';
        contact.setAttribute('aria-label', 'Office contact');
        const row = document.createElement('div');
        row.className = 'evl-contact-row';

        function contactLink(type, icon, value, href) {
            const link = document.createElement('a');
            link.className = `evl-contact-link evl-contact-${type}`;
            link.href = href;
            link.append(artworkIcon(icon), document.createTextNode(value));
            return link;
        }

        const [officeName, ...streetParts] = office.split(',');
        const officeLabel = /^HQ\s*-\s*BONN$/i.test(officeName) ? 'Bonn HQ' : officeName;
        const street = streetParts.join(',').trim();
        const maps = new URL('https://maps.google.com/maps');
        maps.searchParams.set('q', street || office);
        const location = contactLink('location', 'map-marker-alt', officeLabel, officeRow.querySelector('a[href]')?.href ?? maps.href);
        location.target = '_blank';
        location.rel = 'noopener noreferrer';
        location.setAttribute('aria-label', `${officeLabel}${street ? `, ${street}` : ''} on Google Maps (opens in a new tab)`);
        const address = document.createElement('span');
        address.className = 'evl-contact-address';
        address.textContent = street;
        location.append(address);

        const route = document.createElement('span');
        route.className = 'evl-contact-route';
        route.setAttribute('aria-hidden', 'true');
        const phoneGroup = document.createElement('div');
        phoneGroup.className = 'evl-contact-phones';
        const more = document.createElement('a');
        more.className = 'evl-contact-more';
        more.href = document.querySelector('.evl-whatsapp-launcher').href;
        more.setAttribute('data-evl-contact-open', '');
        more.setAttribute('aria-label', 'More contact numbers');
        more.append(artworkIcon('chevron-down'));
        phoneGroup.append(phones, more);
        row.append(
            location,
            route,
            contactLink('email', 'envelope', email, `mailto:${email}`),
            phoneGroup
        );
        contact.append(row);
        oldBar.parentElement.before(contact);
        oldBar.remove();
        return contact;
    }

    function initializePageTools() {
        const contactBar = enhanceContactBar();
        const contactDialog = document.querySelector('.evl-contact-dialog');
        if (typeof contactDialog?.showModal === 'function') {
            document.querySelectorAll('[data-evl-contact-open]').forEach((link) => {
                link.setAttribute('aria-haspopup', 'dialog');
                link.addEventListener('click', (event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || contactDialog.open) return;
                    event.preventDefault();
                    const card = link.closest('.evl-photo-card');
                    const title = card?.querySelector('.evl-card-cover-copy h3')?.textContent;
                    let heading = 'Choose a contact number';
                    if (title) {
                        heading = card.querySelector('.evl-sector-media')
                            ? `${title} consultation`
                            : `Ask about working in ${title}`;
                    }
                    contactDialog.querySelector('h2').textContent = heading;
                    contactDialog.showModal();
                });
            });
        }
        const pageTop = document.querySelector('.evl-page-top');
        const percentage = pageTop?.querySelector('[data-evl-percentage]');
        const root = document.documentElement;
        const visibleScenes = new Set();
        let frame = 0;
        let lastProgress = -1;

        function updatePageTools() {
            frame = 0;
            const viewport = root.clientHeight;
            const scrollY = window.scrollY;
            const scrollable = document.scrollingElement.scrollHeight - viewport;
            const scenes = motionPreference.matches
                ? Array.from(visibleScenes, (element) => [element, element.getBoundingClientRect()])
                : [];

            scenes.forEach(([element, { top, height }]) => {
                const progress = Math.max(0, Math.min(1, (viewport - top) / (viewport + height))).toFixed(3);
                if (element.style.getPropertyValue('--evl-scene-progress') !== progress) {
                    element.style.setProperty('--evl-scene-progress', progress);
                }
            });
            contactBar?.classList.toggle('evl-contact-scrolled', scrollY > 2);
            if (!percentage) return;

            const progress = scrollable > 0
                ? Math.max(0, Math.min(100, Math.round(100 * scrollY / scrollable)))
                : 0;
            if (progress === lastProgress) return;

            lastProgress = progress;
            percentage.textContent = `${progress}%`;
            pageTop.style.setProperty('--evl-scroll-progress', `${progress}%`);
        }

        function scheduleUpdate() {
            if (!frame) frame = requestAnimationFrame(updatePageTools);
        }

        function updatePageSize() {
            if (contactBar) {
                const stickyTop = parseFloat(getComputedStyle(contactBar).top) || 0;
                root.style.setProperty('--evl-contact-offset', `${contactBar.offsetHeight + stickyTop}px`);
            }
            scheduleUpdate();
        }

        const scrollScenes = {
            'hero-flight': '.home [data-id="5035c39"]',
            photo: '.evl-destination-media, .evl-sector-media, .evl-visa-media',
            accent: '[data-evl-motion="heading"], [data-evl-motion="step"]',
            route: '.evl-destination-route, .evl-sector-route',
            proof: '.evl-why-choose',
            enquiry: '.evl-enquiry-area',
            map: '.home [data-id="a7794e5"], .elementor-3311 .elementor-widget-google_maps',
            footer: '.elementor-location-footer [data-id="f2cc513"]',
        };
        if ('IntersectionObserver' in window) {
            const sceneObserver = new IntersectionObserver((entries) => {
                entries.forEach(({ target, isIntersecting }) => {
                    if (isIntersecting) visibleScenes.add(target);
                    else visibleScenes.delete(target);
                });
                scheduleUpdate();
            }, { rootMargin: '64px 0px' });

            Object.entries(scrollScenes).forEach(([effect, selector]) => {
                document.querySelectorAll(selector).forEach((element) => {
                    element.dataset.evlScene = effect;
                    sceneObserver.observe(element);
                });
            });
        }

        if (pageTop) {
            pageTop.hidden = false;
            pageTop.addEventListener('click', (event) => {
                event.preventDefault();
                const contactLinks = Array.from(contactBar?.querySelectorAll('a') ?? []);
                const topLink = contactLinks.find((link) => link.getClientRects().length > 0) ?? header?.querySelector('a[href]');
                topLink?.focus({ preventScroll: true });
                window.scrollTo({ top: 0, behavior: motionPreference.matches ? 'smooth' : 'instant' });
            });
        }
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('load', updatePageSize);
        window.addEventListener('resize', updatePageSize);
        motionPreference.addEventListener?.('change', scheduleUpdate);
        if ('ResizeObserver' in window) {
            const pageSize = new ResizeObserver(updatePageSize);
            pageSize.observe(document.body);
            if (contactBar) pageSize.observe(contactBar);
        }
        updatePageSize();
    }

    const hoverPointer = window.matchMedia('(any-hover: hover)');
    function installPhotoCard(card, { title, teaser, type, id, turn = 'horizontal' }) {
        const front = card.querySelector('.elementor-flip-box__front');
        const back = card.querySelector('.elementor-flip-box__back');
        if (!front || !back) return;

        const cover = document.createElement('div');
        cover.className = `evl-card-cover evl-${type}-media`;

        const photo = document.createElement('div');
        photo.className = `evl-card-photo evl-${type}-photo`;
        photo.setAttribute('aria-hidden', 'true');
        photo.append(front);

        const copy = document.createElement('div');
        copy.className = 'evl-card-cover-copy';
        const heading = document.createElement('h3');
        heading.textContent = title;
        const summary = document.createElement('p');
        summary.textContent = teaser;
        copy.append(heading, summary);
        cover.append(photo, copy);

        const details = document.createElement('div');
        details.className = 'evl-card-details';
        details.id = `evl-card-details-${id}`;
        details.append(back);

        const toggle = document.createElement('button');
        toggle.className = 'evl-card-toggle';
        toggle.type = 'button';
        toggle.setAttribute('aria-controls', details.id);
        const icon = artworkIcon('hand-pointer');
        const label = document.createElement('span');
        toggle.append(icon, label);

        card.classList.add('evl-photo-card');
        card.dataset.turn = turn;
        card.removeAttribute('tabindex');
        card.append(toggle, cover, details);

        let pinned = false;
        let hovered = false;

        function updatePreview() {
            const open = pinned || hovered;
            card.classList.toggle('evl-card-open', open);
            cover.inert = open;
            details.inert = !open;
            cover.setAttribute('aria-hidden', String(open));
            details.setAttribute('aria-hidden', String(!open));
            toggle.setAttribute('aria-expanded', String(open));
            label.textContent = pinned ? 'Show photo' : 'More details';
            toggle.setAttribute('aria-label', `${label.textContent} for ${title}`);
            icon.classList.toggle('fa-hand-pointer', !pinned);
            icon.classList.toggle('fa-undo', pinned);
        }

        function closeDetails() {
            if (details.contains(document.activeElement)) toggle.focus({ preventScroll: true });
            pinned = false;
            hovered = false;
            updatePreview();
        }

        updatePreview();
        toggle.addEventListener('click', () => {
            if (pinned) {
                closeDetails();
            } else {
                pinned = true;
                updatePreview();
            }
        });
        card.addEventListener('click', (event) => {
            if (pinned || event.target.closest('a, button')) return;
            pinned = true;
            updatePreview();
        });
        details.addEventListener('focusin', () => {
            pinned = true;
            updatePreview();
        });
        card.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && (pinned || hovered)) closeDetails();
        });
        card.addEventListener('pointerenter', (event) => {
            if (!hoverPointer.matches || event.pointerType !== 'mouse') return;
            hovered = true;
            updatePreview();
        });
        card.addEventListener('pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            hovered = false;
            updatePreview();
        });
    }

    const destinations = document.querySelector('.home [data-id="cc1b98e"]');
    const destinationHeading = document.querySelector('.home [data-id="35d1866"] h2');
    if (destinations && destinationHeading) {
        const divider = document.createElement('span');
        divider.className = 'evl-destination-route';
        divider.setAttribute('aria-hidden', 'true');
        divider.append(artworkIcon('plane'));
        destinationHeading.after(divider);

        const heroPhoto = document.querySelector('.home [data-id="5035c39"]');
        if (heroPhoto) {
            const flight = document.createElement('span');
            flight.className = 'evl-hero-flight';
            flight.setAttribute('aria-hidden', 'true');
            const planeBadge = document.createElement('span');
            planeBadge.className = 'evl-flight-plane';
            planeBadge.append(artworkIcon('plane'));
            flight.append(planeBadge);
            heroPhoto.append(flight);
        }

        const actions = document.querySelector('.home [data-id="8d76687"] .elementor-button-wrapper');
        if (actions) {
            const explore = document.createElement('a');
            explore.className = 'evl-explore-destinations';
            explore.href = '#europe-destinations';
            explore.textContent = 'Explore destinations';
            explore.append(artworkIcon('plane'));
            actions.classList.add('evl-hero-actions');
            actions.append(explore);
        }

        const destinationTurns = {
            'italy-2': 'reverse',
            romania: 'vertical',
            poland: 'vertical-reverse',
            hungary: 'diagonal',
            czech: 'diagonal-reverse',
            slovakia: 'diagonal',
            lithunia: 'vertical',
            latvia: 'reverse',
            estonia: 'diagonal-reverse',
        };
        destinations.querySelectorAll('.elementor-flip-box').forEach((card, index) => {
            const country = card.querySelector('.elementor-flip-box__front .elementor-flip-box__layer__title')?.textContent.trim();
            const details = card.querySelector('.elementor-flip-box__button[href]');
            if (!country || !details) return;

            const destination = new URL(details.href).pathname.split('/').filter(Boolean).pop();
            installPhotoCard(card, {
                title: destination === 'czech' ? 'Czechia' : country,
                teaser: card.dataset.teaser ?? 'Work permit opportunities',
                type: 'destination',
                id: `destination-${index + 1}`,
                turn: destinationTurns[destination],
            });
        });
    }

    const sectorHeading = document.querySelector('.home [data-id="ec19c52"] h2');
    if (sectorHeading) {
        const route = document.createElement('div');
        route.className = 'evl-sector-route';
        route.setAttribute('aria-hidden', 'true');
        const track = document.createElement('span');
        track.className = 'evl-sector-track';
        track.append(artworkIcon('plane'));
        const work = document.createElement('span');
        work.className = 'evl-sector-work';
        work.append(artworkIcon('briefcase'));
        route.append(track, work);
        sectorHeading.classList.add('evl-sector-heading');
        sectorHeading.after(route);
    }

    document.querySelectorAll('.home [data-id="99782dd"] .elementor-widget-flip-box').forEach((widget) => {
        const card = widget.querySelector('.elementor-flip-box');
        const title = card?.querySelector('.elementor-flip-box__front .elementor-flip-box__layer__title')?.textContent.trim();
        if (!title) return;

        installPhotoCard(card, {
            title,
            teaser: card.dataset.teaser ?? 'Explore this work sector',
            type: 'sector',
            id: `sector-${widget.dataset.id}`,
            turn: 'vertical',
        });
    });
    const enquiry = document.querySelector('.home [data-id="101d4e2"]');
    const enquiryTitle = document.querySelector('.home [data-id="267690c"]');
    const enquiryHeading = enquiryTitle?.querySelector('h2');
    const enquiryLayout = enquiry?.querySelector('.e-con-inner');
    const enquiryOptions = [
        {
            id: 'work', panel: enquiry?.querySelector('[data-id="b3273b4"]'),
            label: 'Looking for work', audience: 'Work permit support', icon: 'briefcase',
            title: 'Work permit enquiry', intro: 'Share your preferred destination and type of work.',
            message: 'Destination and type of work', submit: 'Send work enquiry',
        },
        {
            id: 'hire', panel: enquiry?.querySelector('[data-id="ae4f933"]'),
            label: 'Hiring workers', audience: 'Employers and agencies', icon: 'users',
            title: 'Hiring enquiry', intro: 'Share the roles you need to fill, the work location, and how many people you need.',
            message: 'Roles, location and number of workers', submit: 'Send hiring enquiry',
        },
    ];

    if (enquiryLayout && enquiryHeading && enquiryOptions.every(({ panel }) => panel?.querySelector('form'))) {
        const sidebar = document.createElement('div');
        sidebar.className = 'evl-enquiry-sidebar';
        enquiryHeading.id = 'how-can-we-help';
        enquiryHeading.classList.add('evl-enquiry-heading');
        enquiryHeading.tabIndex = -1;
        sidebar.append(enquiryHeading);

        const prompt = document.createElement('p');
        prompt.className = 'evl-enquiry-prompt';
        prompt.textContent = 'Choose the enquiry that fits what you need.';
        const tabs = document.createElement('div');
        tabs.className = 'evl-enquiry-tabs';
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', 'Enquiry type');
        tabs.setAttribute('aria-orientation', 'vertical');
        const panels = document.createElement('div');
        panels.className = 'evl-enquiry-panels';
        const route = document.createElement('span');
        route.className = 'evl-enquiry-route';
        route.setAttribute('aria-hidden', 'true');
        route.append(artworkIcon('plane'));

        const controls = enquiryOptions.map(({ id, panel, label, audience, icon, title, intro, message, submit }) => {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.className = 'evl-enquiry-tab';
            tab.id = `evl-enquiry-tab-${id}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', `evl-enquiry-panel-${id}`);
            const tabCopy = document.createElement('span');
            const tabLabel = document.createElement('strong');
            tabLabel.textContent = label;
            const tabAudience = document.createElement('small');
            tabAudience.textContent = audience;
            tabCopy.append(tabLabel, tabAudience);
            const arrow = document.createElement('span');
            arrow.className = 'evl-enquiry-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '→';
            tab.append(artworkIcon(icon), tabCopy, arrow);
            tabs.append(tab);

            panel.id = `evl-enquiry-panel-${id}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            const head = document.createElement('div');
            head.className = 'evl-enquiry-panel-head';
            const h3 = document.createElement('h3');
            h3.textContent = title;
            const explanation = document.createElement('p');
            explanation.textContent = intro;
            head.append(h3, explanation);
            panel.querySelector('.elementor-widget-heading')?.remove();
            panel.prepend(head);

            const form = panel.querySelector('form');
            const labels = [...form.querySelectorAll('label[for]')];
            form.querySelectorAll('.elementor-field[id]').forEach((field) => {
                const label = labels.find((item) => item.htmlFor === field.id);
                field.id = `evl-${id}-${field.id}`;
                if (label) label.htmlFor = field.id;
            });
            const note = form.querySelector('textarea');
            if (note?.labels[0]) {
                note.labels[0].textContent = message;
                note.removeAttribute('placeholder');
            }
            form.querySelector('input[type="tel"]')?.setAttribute('placeholder', 'Include country code');
            const send = form.querySelector('button[type="submit"] .elementor-button-text');
            if (send) send.textContent = submit;
            panels.append(panel);
            return { id, tab, panel };
        });

        function selectEnquiry(index, focus = false) {
            controls.forEach(({ tab, panel }, position) => {
                const selected = index === position;
                tab.tabIndex = selected ? 0 : -1;
                tab.setAttribute('aria-selected', String(selected));
                panel.hidden = !selected;
            });
            enquiry.dataset.enquiryType = controls[index].id;
            if (focus) controls[index].tab.focus();
        }

        controls.forEach(({ tab }, index) => {
            tab.addEventListener('click', () => selectEnquiry(index));
            tab.addEventListener('keydown', (event) => {
                const choices = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: controls.length - 1 };
                const next = choices[event.key];
                if (next === undefined) return;
                event.preventDefault();
                selectEnquiry((next + controls.length) % controls.length, true);
            });
        });

        sidebar.append(prompt, tabs, route);
        enquiryLayout.append(sidebar, panels);
        enquiry.classList.add('evl-enquiry-area');
        enquiry.setAttribute('role', 'region');
        enquiry.setAttribute('aria-labelledby', enquiryHeading.id);
        enquiryTitle.hidden = true;
        selectEnquiry(0);
    }

    const motionGroups = {
        hero: '.home [data-id="1c183f3"]',
        'hero-photo': '.home [data-id="5035c39"]',
        heading: '[data-elementor-type="wp-page"] .elementor-widget-heading :is(h1, h2, h3).elementor-heading-title:not([data-id="1c183f3"] *, [data-id="7d7d0d5"] *)',
        step: '.evl-country-page [data-elementor-type="wp-page"] > .e-con:nth-child(2) h4.elementor-heading-title',
        destination: '[data-id="cc1b98e"] .elementor-flip-box',
        sector: '[data-id="99782dd"] .elementor-flip-box',
        'visa-feature': '.evl-visa-media',
        proof: '.evl-proof-card',
        portrait: '.team-block-one > .inner-box',
        story: '.news-block-one > .inner-box',
        form: ':is([data-id="101d4e2"], [data-id="f2c620d"]) > .e-con-inner > .e-con',
        enquiry: '.evl-enquiry-area',
        artwork: '.elementor-2295 [data-id="ab75f54"] .elementor-widget-image',
        'office-map': ':is([data-id="c2e5dd5"], [data-id="0cb3363"]) .elementor-widget-google_maps',
        'office-details': ':is([data-id="c2e5dd5"], [data-id="0cb3363"]) .elementor-widget-icon-list',
        visit: '.home [data-id="7d7d0d5"]',
        'footer-column': '.elementor-location-footer [data-id="f2cc513"] > .e-con-inner > .e-con',
    };
    const canAnimate = motionPreference.matches && 'IntersectionObserver' in window;

    const countedProofs = new WeakSet();
    function countHighlights(section) {
        if (countedProofs.has(section)) return;
        countedProofs.add(section);

        const flight = section.querySelector('.evl-proof-route');
        const figures = [...section.querySelectorAll('[data-evl-count]')].map((display) => {
            const total = Number(display.dataset.evlCount);
            const isMillions = total >= 1000000;
            const formatter = new Intl.NumberFormat('en-GB', { maximumFractionDigits: isMillions ? 2 : 0 });
            return { display, total, isMillions, formatter, finalValue: display.textContent };
        });
        const start = performance.now();

        function frame(time) {
            const progress = motionPreference.matches ? Math.max(0, Math.min(1, (time - start) / 1450)) : 1;
            const eased = 1 - (1 - progress) ** 3;
            flight?.style.setProperty('--evl-proof-flight', `${eased * 100}%`);

            figures.forEach(({ display, total, isMillions, formatter, finalValue }) => {
                const current = Math.floor(total * eased);
                const formatted = isMillions
                    ? `${formatter.format(Math.floor(current / 10000) / 100)}M+`
                    : `${formatter.format(current)}+`;
                const next = progress === 1 ? finalValue : formatted;
                if (display.textContent !== next) display.textContent = next;
            });
            if (progress < 1) requestAnimationFrame(frame);
        }

        requestAnimationFrame(frame);
    }

    // One observer for all sections. Targets are visible before their animation starts.
    const observer = canAnimate ? new IntersectionObserver((entries, currentObserver) => {
        entries.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            target.classList.add('evl-motion-seen');
            if (target.classList.contains('evl-proof-metric')) {
                const proof = target.closest('.evl-why-choose');
                if (proof) countHighlights(proof);
            }
            currentObserver.unobserve(target);
        });
    }, { rootMargin: '0px 0px -6% 0px' }) : null;

    Object.entries(motionGroups).forEach(([effect, selector]) => {
        document.querySelectorAll(selector).forEach((target) => {
            target.dataset.evlMotion = effect;
            observer?.observe(target);
        });
    });

    if (!document.body.classList.contains('elementor-editor-active')) {
        initializePageTools();
    }

    const officeSwitch = document.querySelector('.evl-office-switch');
    if (officeSwitch) {
        const choices = officeSwitch.querySelectorAll('button');
        function selectOffice(selected) {
            choices.forEach((choice) => {
                const active = choice === selected;
                choice.setAttribute('aria-pressed', String(active));
                document.getElementById(choice.getAttribute('aria-controls')).hidden = !active;
            });
        }
        choices.forEach((choice) => choice.addEventListener('click', () => selectOffice(choice)));
        selectOffice(choices[0]);
        officeSwitch.hidden = false;
    }

    const visit = document.querySelector('.home [data-id="7d7d0d5"]');
    const contact = visit?.querySelector('[data-id="3a829b3"]');
    const map = visit?.querySelector('[data-id="a7794e5"]');
    const frame = map?.querySelector('iframe[src]');
    if (!contact || !map || !frame) return;

    const heading = contact.querySelector('h2');
    if (heading) {
        heading.id = 'contact-or-visit-us';
        visit.setAttribute('role', 'region');
        visit.setAttribute('aria-labelledby', heading.id);
    }

    // Keep reading and keyboard order aligned with the visual order.
    map.before(contact);
    const offices = new Map([
        ['Bonn headquarters', frame.title.replace(/^HQ-\s*BONN,\s*/i, '')],
    ]);
    contact.querySelectorAll('.elementor-icon-list-item').forEach((row) => {
        const text = row.querySelector('.elementor-icon-list-text');
        if (!text) return;

        const value = text.textContent.trim();
        if (/\bBonn\b/i.test(value)) {
            offices.set('Bonn headquarters', value.replace(/^HQ-\s*BONN,\s*/i, ''));
            row.remove();
            return;
        }
        if (/\bWarszawa\b|\bWarsaw\b/i.test(value)) {
            offices.set('Warsaw office', value);
            row.remove();
            return;
        }

        const isEmail = row.querySelector('.fa-envelope');

        if (!row.querySelector('a') && isEmail) {
            const link = document.createElement('a');
            link.href = `mailto:${value}`;
            link.append(...row.childNodes);
            row.append(link);
        }

        const label = document.createElement('span');
        label.className = 'evl-visit-label';
        label.textContent = 'Office';
        if (isEmail) label.textContent = 'Email';
        const details = document.createElement('span');
        details.className = 'evl-visit-value';
        details.textContent = value;
        text.replaceChildren(label, details);
    });

    const mapUrl = new URL(frame.src);
    mapUrl.searchParams.delete('output');

    const mapTitle = document.createElement('strong');
    mapTitle.className = 'evl-visit-map-title';
    mapTitle.textContent = 'Visit our offices';
    const mapLink = document.createElement('a');
    mapLink.className = 'evl-visit-map-link';
    mapLink.href = mapUrl.href;
    mapLink.target = '_blank';
    mapLink.rel = 'noopener noreferrer';
    mapLink.textContent = 'Bonn directions';
    mapLink.setAttribute('aria-label', 'Open Bonn directions in Google Maps (opens in a new tab)');

    const mapWidget = frame.closest('.elementor-widget-google_maps');
    const embedUrl = frame.src;
    frame.removeAttribute('src');
    mapWidget.id = 'evl-bonn-interactive-map';
    mapWidget.hidden = true;

    const mapPreview = document.createElement('div');
    mapPreview.className = 'evl-visit-map-preview';
    const officeList = document.createElement('div');
    officeList.className = 'evl-visit-offices';
    offices.forEach((address, name) => {
        const office = document.createElement('div');
        office.className = 'evl-visit-office';
        const label = document.createElement('strong');
        label.textContent = name;
        const details = document.createElement('span');
        details.textContent = address;
        office.append(label, details);
        officeList.append(office);
    });
    const flight = artworkIcon('plane');
    flight.classList.add('evl-visit-flight');
    officeList.firstElementChild.append(flight);
    mapPreview.append(officeList);

    const mapToggle = document.createElement('button');
    mapToggle.type = 'button';
    mapToggle.className = 'evl-visit-map-toggle';
    mapToggle.textContent = 'Show map';
    mapToggle.setAttribute('aria-expanded', 'false');
    mapToggle.setAttribute('aria-controls', mapWidget.id);
    mapToggle.addEventListener('click', () => {
        const opening = mapWidget.hidden;
        if (opening && !frame.hasAttribute('src')) frame.src = embedUrl;
        mapWidget.hidden = !opening;
        mapToggle.setAttribute('aria-expanded', String(opening));
        mapToggle.textContent = opening ? 'Hide map' : 'Show map';
    });
    const mapActions = document.createElement('div');
    mapActions.className = 'evl-visit-map-actions';
    mapActions.append(mapLink, mapToggle);
    map.prepend(mapTitle, mapPreview, mapActions);
})();
