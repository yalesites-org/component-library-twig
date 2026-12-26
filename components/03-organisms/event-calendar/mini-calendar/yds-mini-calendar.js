Drupal.behaviors.miniCalendar = {
  attach(context) {
    once('mini-calendar', '.mini-calendar__grid', context).forEach((grid) => {
      // Blank days have no button, so this list is the month in date order.
      const days = [...grid.querySelectorAll('.day-cell')];

      const setTabStop = (day) => {
        days.forEach((other) =>
          other.setAttribute('tabindex', other === day ? '0' : '-1'),
        );
      };

      grid.addEventListener('keydown', (event) => {
        const index = days.indexOf(event.target);
        const modified =
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
        if (index === -1 || modified) {
          return;
        }
        const week = [
          ...event.target.closest('[role="row"]').querySelectorAll('.day-cell'),
        ];
        const targets = {
          ArrowLeft: days[index - 1],
          ArrowRight: days[index + 1],
          ArrowUp: days[index - 7],
          ArrowDown: days[index + 7],
          Home: week[0],
          End: week[week.length - 1],
        };
        if (!(event.key in targets)) {
          return;
        }
        // Keep the page still, also at the edge of the month.
        event.preventDefault();
        const target = targets[event.key];
        if (target) {
          setTabStop(target);
          target.focus();
        }
      });

      grid.addEventListener('click', (event) => {
        const day = event.target.closest('.day-cell');
        if (day) {
          setTabStop(day);
        }
      });
    });
  },
};
