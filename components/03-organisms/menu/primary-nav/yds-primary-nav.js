Drupal.behaviors.primaryNav = {
  attach(context) {
    // Selectors
    const [primaryNav] = once('primary-nav', '.primary-nav', context);
    if (!primaryNav) {
      return;
    }
    const primaryNavToggles = context.querySelectorAll(
      '.primary-nav__toggle--level-0',
    );

    // Function to show a menu.
    const show = (toggle) => {
      const nav = toggle.nextElementSibling;

      toggle.setAttribute('aria-expanded', true);
      nav.style.setProperty('--open-nav-height', `${nav.scrollHeight}px`);
    };

    // Function to hide a menu.
    const hide = (toggle) => {
      toggle.setAttribute('aria-expanded', false);
    };

    // Function to hide all menus.
    const hideAll = () => {
      primaryNavToggles.forEach((toggle) => {
        hide(toggle);
      });
    };

    // The phone and tablet menu scrolls inside this panel. On desktop it is not
    // a scroll container, so setting its scrollTop does nothing.
    const panel = primaryNav.closest('.site-header__menu-wrapper');
    let holdFrame;

    // Holds a tapped row where it was on screen while the open section above it
    // collapses. Otherwise the collapse pulls the row off the top of the panel.
    const holdInPlace = (toggle, top, closingMenu) => {
      const hold = () => {
        panel.scrollTop += toggle.getBoundingClientRect().top - top;

        // The fade-out animation keeps its end state, so it stays in this list
        // after it finishes. Only a running one means the collapse is going on.
        const isCollapsing = closingMenu
          .getAnimations()
          .some(({ playState }) => playState === 'running');

        if (isCollapsing) {
          holdFrame = requestAnimationFrame(hold);
        }
      };

      hold();
    };

    // Let go as soon as the visitor scrolls the menu themselves.
    if (panel) {
      ['touchstart', 'wheel'].forEach((type) => {
        panel.addEventListener(type, () => cancelAnimationFrame(holdFrame), {
          passive: true,
        });
      });
    }

    // Function to close dropdown when tabbing out of the expended menu.
    function tabOut(toggle, menu) {
      const parent = toggle.parentElement;
      const menuLinks = menu.querySelectorAll('.primary-nav__link');
      const lastItem = menuLinks[menuLinks.length - 1];

      // Function to close an expanded menu when a user tabs out of it.
      parent.addEventListener('keydown', (e) => {
        const isTabPressed = e.key === 'Tab' || e.keyCode === 9;

        // If the key pressed isn't "tab" return early.
        if (!isTabPressed) {
          return;
        }

        if (e.shiftKey) {
          if (document.activeElement === toggle) {
            // Close when shift-tabbing from the toggle element.
            hide(toggle);
          }
        } else if (document.activeElement === lastItem) {
          // Close when tabbing from the last nested item to a new top-level item.
          hide(toggle);
        }
      });
    }

    // Function to toggle the open/closed state of the main menu.
    function toggleMenuState(target) {
      const ariaButtonState =
        target.getAttribute('aria-expanded') === 'true' ? 'false' : 'true';

      // If opening an item, close all nav items.
      if (ariaButtonState === 'true') {
        const openToggle = [...primaryNavToggles].find(
          (toggle) => toggle.getAttribute('aria-expanded') === 'true',
        );
        const { top } = target.getBoundingClientRect();

        cancelAnimationFrame(holdFrame);
        hideAll();
        show(target);

        if (panel && openToggle) {
          holdInPlace(target, top, openToggle.nextElementSibling);
        }

        // Pass the expanded menu and related toggle to the tabOut function.
        tabOut(target, target.nextElementSibling);
      } else {
        // Set the button aria attribute.
        hide(target);
      }
    }

    // Show/Hide menu on toggle click.
    primaryNavToggles.forEach((button) => {
      button.addEventListener('click', () => {
        toggleMenuState(button);
      });
    });

    window.addEventListener('click', (e) => {
      if (primaryNav) {
        if (!primaryNav.contains(e.target)) {
          hideAll();
        }
      }
    });
  },
};
