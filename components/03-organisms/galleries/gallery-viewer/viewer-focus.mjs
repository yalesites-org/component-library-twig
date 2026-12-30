const focusableElements =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * trapFocus
 * @description Moves focus into a dialog and keeps Tab and Shift+Tab inside it.
 * @param {Element} modal the dialog element to trap focus within.
 */
const trapFocus = (modal) => {
  const focusableModalElements = modal.querySelectorAll(focusableElements);
  const firstFocusableElement = focusableModalElements[0];
  const lastFocusableElement =
    focusableModalElements[focusableModalElements.length - 1];

  // Set initial focus inside modal when opened.
  firstFocusableElement.focus();

  modal.addEventListener('keydown', (e) => {
    const isTabPressed = e.key === 'Tab' || e.keyCode === 9;

    if (!isTabPressed) {
      return;
    }

    if (e.shiftKey) {
      if (document.activeElement === firstFocusableElement) {
        e.preventDefault();

        lastFocusableElement.focus();
      }
    } else if (document.activeElement === lastFocusableElement) {
      e.preventDefault();

      firstFocusableElement.focus();
    }
  });
};

export default trapFocus;
