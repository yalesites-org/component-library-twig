import MicroModal from 'micromodal';

// Which month button was pressed ('prev' or 'next'). A month change replaces
// the whole calendar, so the next attach reads this to put focus back.
let pendingNavFocus = null;

Drupal.behaviors.eventsCalendar = {
  attach(context) {
    // Classes and selectors.
    const calendar = '.calendar';
    const event = '.calendar-event';
    const eventClass = 'calendar-event';
    const visibleClass = 'is-visible';
    const day = '.calendar__day';
    const modalContent = '.modal__calendar-events';
    const modalTitleSelector = '.modal__title';
    const eventToggle = '.calendar-event__toggle';
    const prevButton = '.calendar__nav-btn--prev';
    const nextButton = '.calendar__nav-btn--next';
    const desktopNav = '.calendar__nav--desktop';
    const dialogTitle = '.calendar__dialog-title';
    const dayEvents = '.calendar__day--events';
    const noEvents = '.calendar__no-events-message';
    const storybook = '.sb-show-main';

    const wrapperSelector =
      '#event-calendar-wrapper-static, [id^="event-calendar-wrapper"], [id^="calendar-wrapper"]';

    // Query elements.
    const calendars = once('calendar', calendar, context);

    // Environment check. The marker class is on <body>, outside any story root.
    const isStorybook = !!document.querySelector(storybook);

    // Media query for responsive behavior.
    const mql = window.matchMedia(`(min-width: 1200px )`);

    // Temporary div for HTML parsing.
    const tempDiv = document.createElement('div');

    // MicroModal 0.7 caches one instance per modal id, bound to the element
    // that existed when it was first created. A month change replaces the whole
    // calendar, modal included, so a cached instance would open the detached
    // old modal. When this attach found a new calendar, drop the stale instance
    // (a no-op if none is registered) so init() binds to the current element.
    // Done here, not per click: closing on every click would race the
    // data-micromodal-trigger listener that init() registers on each toggle.
    // Drupal renders the same wrapper and modal ids for every calendar, so a
    // later calendar's copies are renamed to be unique before anything binds
    // to them. Month navigation targets the wrapper id and MicroModal keys on
    // the modal id, so both must name exactly one calendar.
    const uniqueId = (el, base = el.id) => {
      if (!base) return base;
      const taken = (id) => document.getElementById(id);
      if (taken(base) === el) return base;
      let n = 2;
      while (taken(`${base}-${n}`)) n += 1;
      el.setAttribute('id', `${base}-${n}`);
      return el.id;
    };
    calendars.forEach((cal) => {
      const staleId = cal.querySelector('.modal')?.id;
      if (staleId) MicroModal.removeModal(staleId);
    });
    calendars.forEach((cal) => {
      // Outermost matching wrapper, the element month navigation replaces.
      let wrapper = cal.closest(wrapperSelector);
      while (wrapper?.parentElement?.closest(wrapperSelector)) {
        wrapper = wrapper.parentElement.closest(wrapperSelector);
      }
      if (wrapper) uniqueId(wrapper);

      const modal = cal.querySelector('.modal');
      if (!modal) return;
      const oldId = modal.id;
      const finalId = uniqueId(modal);
      // The cached instance under the final id may be bound to a modal that a
      // month change replaced, so drop it before init() rebinds.
      MicroModal.removeModal(finalId);
      // A calendar that kept its id keeps its title id and triggers as is.
      if (finalId === oldId) return;
      const title = modal.querySelector(`[id="${oldId}-title"]`);
      if (title) title.id = `${modal.id}-title`;
      modal
        .querySelector('[aria-labelledby]')
        ?.setAttribute('aria-labelledby', `${modal.id}-title`);
      cal
        .querySelectorAll(`[data-micromodal-trigger="${oldId}"]`)
        .forEach((t) => t.setAttribute('data-micromodal-trigger', modal.id));
    });
    MicroModal.init();

    // Debounce utility.
    const debounce = (fn, wait) => {
      let timeout;
      return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), wait);
      };
    };

    // Setup search handling for calendar forms.
    const setupSearchHandling = () => {
      const forms = context.querySelectorAll('form');

      forms.forEach((form) => {
        const isCalendarFilterForm =
          form.matches(
            '#event-calendar-filter-form, form#event-calendar-filter-form, form.ys-filter-form',
          ) || !!form.querySelector('.ys-filter-form');

        if (
          !isCalendarFilterForm ||
          form.dataset.ysCalendarSearchDebounced === 'true'
        ) {
          return;
        }

        const triggerSearchIfReady = (input) => {
          const value = (input.value || '').trim();
          if (
            !window.YS_CALENDAR_NAV_IN_PROGRESS &&
            (value.length === 0 || value.length >= 3)
          ) {
            input.dispatchEvent(
              new Event('ys-calendar-search', { bubbles: true }),
            );
          }
        };

        const debouncedHandler = debounce((ev) => {
          if (ev.target?.matches?.('.ys-events-search-input')) {
            triggerSearchIfReady(ev.target);
          }
        }, 500);

        // Attach event listeners.
        form.addEventListener('input', debouncedHandler, true);
        form.addEventListener(
          'search',
          (ev) => {
            if (ev.target?.matches?.('.ys-events-search-input')) {
              triggerSearchIfReady(ev.target);
            }
          },
          true,
        );

        // Initial trigger for existing search value.
        const existingSearchInput = form.querySelector(
          '.ys-events-search-input',
        );
        if (existingSearchInput) {
          triggerSearchIfReady(existingSearchInput);
        }

        // eslint-disable-next-line no-param-reassign
        form.dataset.ysCalendarSearchDebounced = 'true';
      });
    };

    setupSearchHandling();

    // Helper functions.
    const getSelectedValues = (select) =>
      Array.from(select.options)
        .filter((option) => option.selected)
        .map((option) => option.value);

    const setHiddenField = (form, name, value) => {
      let field = form.querySelector(`[name="${name}"]`);
      if (!field) {
        field = document.createElement('input');
        field.type = 'hidden';
        field.name = name;
        form.appendChild(field);
      }
      field.value = value;
    };

    // Process each calendar.
    calendars.forEach((calendarElement) => {
      const moreEventsContainer = calendarElement.querySelector(modalContent);
      const modalTitle = calendarElement.querySelector(modalTitleSelector);
      const desktopNavElement = calendarElement.querySelector(desktopNav);

      if (!desktopNavElement) return;

      const prevBtn = desktopNavElement.querySelector(prevButton);
      const nextBtn = desktopNavElement.querySelector(nextButton);
      const calendarEventsElements =
        calendarElement.querySelectorAll(dayEvents);
      const calendarNoEvents = calendarElement.querySelector(noEvents);
      const modalId =
        calendarElement.querySelector('.modal')?.id || 'calendar-modal';

      // Utility functions.
      const getNearestForm = () =>
        calendarElement.closest('form') ||
        document.querySelector('form.ys-filter-form');

      // After a month change swaps the grid, return keyboard focus to the
      // button that was pressed instead of letting it fall back to the page.
      if (pendingNavFocus) {
        const restoreTarget = pendingNavFocus === 'prev' ? prevBtn : nextBtn;
        pendingNavFocus = null;
        restoreTarget?.focus();
      }

      const handleNoMonthEvents = () => {
        if (!calendarEventsElements.length) {
          calendarNoEvents?.classList.add(visibleClass);
        }
      };

      // Prevent form submission from nav buttons.
      const installFormSubmitGuard = () => {
        const form = getNearestForm();
        if (!form || form.dataset.ysCalendarSubmitGuardInstalled === 'true')
          return;

        form.addEventListener(
          'submit',
          (ev) => {
            const activeEl = document.activeElement;
            if (activeEl?.closest?.('.calendar__nav-btn')) {
              ev.preventDefault();
              ev.stopImmediatePropagation?.();
              ev.stopPropagation?.();
            }
          },
          true,
        );

        // eslint-disable-next-line no-param-reassign
        form.dataset.ysCalendarSubmitGuardInstalled = 'true';
      };

      installFormSubmitGuard();

      // Put focus on the first event in the open modal, or on Close when the
      // list is empty, so keyboard focus always lands inside the dialog.
      const focusModal = () => {
        const modal = document.getElementById(modalId);
        const target =
          modal?.querySelector('.modal__calendar-events a[href]') ||
          modal?.querySelector('button[data-micromodal-close]');
        target?.focus();
      };

      // Handle "More events" modal. Scoped to this calendar: it is bound once
      // per calendar (see `once` above), so toggles outside it must not be
      // bound here too.
      calendarElement.querySelectorAll(eventToggle).forEach((toggle) => {
        toggle.addEventListener('click', (clickEvent) => {
          // Prevent default behavior to avoid conflicts with MicroModal auto-trigger.
          clickEvent.preventDefault();
          clickEvent.stopPropagation();

          const dayElement = toggle.closest(day);
          const dayEventElements = dayElement.querySelectorAll(event);

          // Set modal title.
          tempDiv.innerHTML = dayElement.querySelector(dialogTitle).innerHTML;
          modalTitle.innerHTML = tempDiv.textContent || tempDiv.innerText;

          // Clear and populate modal content.
          moreEventsContainer.innerHTML = '';
          dayEventElements.forEach((eventElement) => {
            const clonedEvent = eventElement.cloneNode(true);
            clonedEvent.classList.add(`${eventClass}--modal`);
            moreEventsContainer.appendChild(clonedEvent);
          });

          // The list ships `hidden` so an unopened modal leaves no empty list
          // container in the DOM. Reveal it only once it holds events: the
          // clear above runs first, so a day click that produced none has to
          // stay hidden rather than expose an empty list.
          moreEventsContainer.hidden =
            moreEventsContainer.children.length === 0;

          // Manually open the modal after content is populated.
          MicroModal.show(modalId);

          // The toggle also carries `data-micromodal-trigger`, and init() bound
          // that listener before this one, so MicroModal already opened the
          // modal and moved focus to the previous open's event link before the
          // list above was rebuilt. Rebuilding removed that link and focus fell
          // back to the page, so move it into the freshly populated modal.
          focusModal();
        });
      });

      // Calendar wrapper finder.
      // Month navigation re-renders the grid inside a container that keeps the
      // original id, and the re-render carries its own id that can match the
      // first calendar on the page. Take the outermost match so later requests
      // keep targeting this calendar.
      const getCalendarWrapper = (element) => {
        let wrapper = element?.closest?.(wrapperSelector) || null;
        while (wrapper?.parentElement?.closest(wrapperSelector)) {
          wrapper = wrapper.parentElement.closest(wrapperSelector);
        }
        return wrapper;
      };

      // AJAX calendar refresh.
      const refreshCalendarData = (wrapper, button) => {
        if (isStorybook || !wrapper) return;

        // Prevent search interference.
        window.YS_CALENDAR_NAV_IN_PROGRESS = true;
        setTimeout(() => {
          window.YS_CALENDAR_NAV_IN_PROGRESS = false;
        }, 300);

        const form =
          wrapper.closest('form') ||
          document.querySelector('form.ys-filter-form');
        const { month, year } = button.dataset;
        const submitData = {
          calendar_id: `#${wrapper.id}`,
          month,
          year,
          calendar_month: month,
          calendar_year: year,
        };

        if (form) {
          // Update hidden fields for month persistence.
          setHiddenField(form, 'calendar_month', month);
          setHiddenField(form, 'calendar_year', year);

          // Read filter values using exact selectors from the HTML.
          const formElements = {
            categorySelect: form.querySelector('#edit-category-included-terms'),
            audienceSelect: form.querySelector('#edit-audience-included-terms'),
            customVocabSelect: form.querySelector(
              '#edit-custom-vocab-included-terms',
            ),
            searchInput: form.querySelector('#edit-search'),
            parentTermsInput: form.querySelector('[name="parent_terms"]'),
            termsIncludeInput: form.querySelector('[name="terms_include"]'),
            termsExcludeInput: form.querySelector('[name="terms_exclude"]'),
            termOperatorInput: form.querySelector('[name="term_operator"]'),
            eventTimePeriodInput: form.querySelector(
              '[name="event_time_period"]',
            ),
          };

          // Build submit data with exact field values.
          Object.assign(submitData, {
            category_included_terms: JSON.stringify(
              formElements.categorySelect
                ? getSelectedValues(formElements.categorySelect)
                : [],
            ),
            audience_included_terms: JSON.stringify(
              formElements.audienceSelect
                ? getSelectedValues(formElements.audienceSelect)
                : [],
            ),
            custom_vocab_included_terms: JSON.stringify(
              formElements.customVocabSelect
                ? getSelectedValues(formElements.customVocabSelect)
                : [],
            ),
            parent_terms: formElements.parentTermsInput?.value || '',
            terms_include: formElements.termsIncludeInput?.value || '',
            terms_exclude: formElements.termsExcludeInput?.value || '',
            term_operator: formElements.termOperatorInput?.value || '+',
            event_time_period:
              formElements.eventTimePeriodInput?.value || 'all',
            search: formElements.searchInput?.value || '',
          });
        }

        // Execute AJAX request. The path sits under a reserved prefix so a
        // page alias cannot shadow it. The wrapper gives core's insert
        // command a target even if a response arrives with no selector.
        Drupal.ajax({
          url: '/ys-views-basic/ajax/events-calendar',
          wrapper: wrapper.id,
          submit: submitData,
          progress: { type: 'fullscreen' },
        }).execute();
      };

      // Navigation event handler.
      const handleNavigation = (navEvent, button) => {
        navEvent.preventDefault();
        navEvent.stopImmediatePropagation?.();
        navEvent.stopPropagation?.();

        const wrapper = getCalendarWrapper(button);
        if (!isStorybook && wrapper) {
          pendingNavFocus = button === prevBtn ? 'prev' : 'next';
        }
        refreshCalendarData(wrapper, button);
        return false;
      };

      // Setup navigation.
      const setupNavigation = () => {
        // Ensure buttons don't submit forms.
        [prevBtn, nextBtn].forEach((btn) => {
          if (btn) btn.setAttribute('type', 'button');
        });

        // Click handlers.
        prevBtn?.addEventListener(
          'click',
          (e) => handleNavigation(e, prevBtn),
          { capture: true },
        );
        nextBtn?.addEventListener(
          'click',
          (e) => handleNavigation(e, nextBtn),
          { capture: true },
        );

        // Keyboard support.
        [prevBtn, nextBtn].forEach((btn) => {
          btn?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleNavigation(e, btn);
            }
          });
        });
      };

      setupNavigation();

      // Responsive behavior.
      if (!mql.matches) {
        handleNoMonthEvents();
      }

      mql.addEventListener('change', () => {
        if (mql.matches) {
          calendarNoEvents?.classList.remove(visibleClass);
        } else {
          handleNoMonthEvents();
          MicroModal.close();
        }
      });
    });
  },
};
