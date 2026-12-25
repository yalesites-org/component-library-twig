/**
 * October 2026 for the Mini calendar stories: it starts on a Thursday, today is
 * Monday the 26th, and a festival runs from the 16th to the 19th.
 */
const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const eventCounts = { 2: 1, 7: 2, 14: 4, 21: 1, 26: 3, 28: 4, 30: 1 };
const bands = { 16: 'start', 17: 'middle', 18: 'middle', 19: 'end' };

const month = ({
  withEvents = true,
  today = 26,
  selected = 0,
  pointedAt = [],
  past = false,
} = {}) => {
  const days = [1, 2, 3].map(() => ({ blank: true }));

  for (let number = 1; number <= 31; number += 1) {
    const count = (withEvents && eventCounts[number]) || 0;
    const band = (withEvents && bands[number]) || '';
    const label = [`${weekdays[(number + 2) % 7]}, October ${number}`];
    const total = count + (band ? 1 : 0);
    if (total) {
      label.push(total === 1 ? '1 event' : `${total} events`);
    }
    if (band) {
      label.push('multi-day event');
    }
    if (number === today) {
      label.push('today');
    }
    if (number === selected) {
      label.push('selected');
    }
    days.push({
      number: String(number),
      label: label.join(', '),
      has_events: Boolean(count || band),
      today: number === today,
      selected: number === selected,
      past: past || number < today,
      event_count: count,
      band,
      pointed_at: pointedAt.includes(number),
    });
  }

  days.push({ blank: true });

  return Array.from({ length: days.length / 7 }, (_, week) => ({
    days: days.slice(week * 7, week * 7 + 7),
  }));
};

export default month;
