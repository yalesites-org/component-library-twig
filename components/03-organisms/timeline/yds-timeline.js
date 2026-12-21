// Timeline behavior: the open and close pattern of the Vertical + collapsed
// layout and the previous and next arrows of the Horizontal layout.
//
// Both layouts render complete, readable markup without JavaScript. This
// behavior collapses the events or reveals the arrows once it runs.
Drupal.behaviors.timeline = {
  attach(context) {
    const COLLAPSE_ALL = 'Collapse all';
    const EXPAND_ALL = 'Expand all';
    // Matches the card width and gap in _yds-timeline.scss, in rem.
    const CARD_REM = 19;
    const GAP_REM = 2;

    const rem = () =>
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

    const setOpen = (event, open) => {
      const toggle = event.querySelector('.timeline-event__toggle');
      const panel = event.querySelector('.timeline-event__panel');

      if (!toggle || !panel) return;

      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      // `until-found` lets the browser's find-in-page open a panel by itself
      // (and fire `beforematch`); browsers without it treat it as `hidden`.
      if (open) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    };

    const initCollapsed = (timeline) => {
      const events = [...timeline.querySelectorAll('.timeline-event')];
      const controls = timeline.querySelector('.timeline__controls');
      const toggleAll = timeline.querySelector('.timeline__toggle-all');
      const toggleAllText = timeline.querySelector(
        '.timeline__toggle-all-text',
      );

      const allOpen = () =>
        events.every(
          (event) =>
            event
              .querySelector('.timeline-event__toggle')
              ?.getAttribute('aria-expanded') === 'true',
        );

      const syncToggleAll = () => {
        if (!toggleAll) return;

        const open = allOpen();

        toggleAll.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggleAllText.textContent = open ? COLLAPSE_ALL : EXPAND_ALL;
      };

      events.forEach((event) => {
        const toggle = event.querySelector('.timeline-event__toggle');
        const panel = event.querySelector('.timeline-event__panel');

        setOpen(event, false);

        toggle.addEventListener('click', () => {
          setOpen(event, toggle.getAttribute('aria-expanded') !== 'true');
          syncToggleAll();
        });

        // Find-in-page revealed the panel: keep the button in step.
        panel.addEventListener('beforematch', () => {
          toggle.setAttribute('aria-expanded', 'true');
          syncToggleAll();
        });
      });

      if (toggleAll) {
        toggleAll.addEventListener('click', () => {
          const open = !allOpen();

          events.forEach((event) => setOpen(event, open));
          syncToggleAll();
        });
      }

      syncToggleAll();
      if (controls && events.length > 1) controls.hidden = false;
    };

    const initHorizontal = (timeline) => {
      const viewport = timeline.querySelector('.timeline__viewport');
      const list = timeline.querySelector('.timeline__list');
      const controls = timeline.querySelector('.timeline__slide-controls');
      const previous = timeline.querySelector('.timeline__previous');
      const next = timeline.querySelector('.timeline__next');
      const status = timeline.querySelector('.timeline__status');
      const events = [...list.children];
      let index = 0;

      // Below the fallback width the layout is Vertical and the controls are
      // hidden by the behavior.
      const isHorizontal = () =>
        getComputedStyle(list).display === 'flex' && viewport.clientWidth > 0;

      const visibleCount = () => {
        const card = CARD_REM * rem();
        const gap = GAP_REM * rem();

        return Math.max(
          1,
          Math.min(
            events.length,
            Math.floor((viewport.clientWidth + gap) / (card + gap)),
          ),
        );
      };

      const render = () => {
        const horizontal = isHorizontal();

        controls.hidden = !horizontal || events.length <= visibleCount();

        if (!horizontal) {
          list.style.removeProperty('--timeline-index');
          events.forEach((event) => event.removeAttribute('inert'));
          return;
        }

        const visible = visibleCount();
        const max = Math.max(0, events.length - visible);

        index = Math.min(Math.max(index, 0), max);
        list.style.setProperty('--timeline-index', String(index));
        previous.disabled = index === 0;
        next.disabled = index >= max;
        status.textContent = `${index + 1}\u2013${index + visible} of ${
          events.length
        }`;

        // Cards outside the window are clipped, so keep them out of the tab
        // order and the accessibility tree.
        events.forEach((event, i) => {
          if (i >= index && i < index + visible) {
            event.removeAttribute('inert');
          } else {
            event.setAttribute('inert', '');
          }
        });
      };

      previous.addEventListener('click', () => {
        index -= 1;
        render();
      });
      next.addEventListener('click', () => {
        index += 1;
        render();
      });

      if (typeof ResizeObserver === 'function') {
        new ResizeObserver(render).observe(viewport);
      } else {
        window.addEventListener('resize', render);
      }

      render();
    };

    once('timeline', '.timeline', context).forEach((timeline) => {
      const layout = timeline.getAttribute('data-timeline-layout');

      if (layout === 'collapsed') initCollapsed(timeline);
      if (layout === 'horizontal') initHorizontal(timeline);
    });
  },
};
