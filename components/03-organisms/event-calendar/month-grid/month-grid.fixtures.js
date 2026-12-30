/**
 * October 2026, the month in the design handoff, as Month grid data. Shared by
 * the stories and the visual regression stories. Today is Monday, October 26.
 */
const MONTHS = ['September', 'October', 'November'];
const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const event = (time, place, title) => ({ time, place, title, url: '#' });

// Keyed by month and day.
const EVENTS = {
  '9-29': [event('4:15 p.m.', 'Room 215', 'Hodge structures on moduli')],
  '10-1': [event('4:00 p.m.', 'Auditorium', 'What is a random surface?')],
  '10-6': [
    event('3:30 p.m.', 'Common Room', 'Department tea'),
    event('4:00 p.m.', 'Room 214', 'Floer homology for knots in lens spaces'),
  ],
  '10-14': [
    event('11:00 a.m.', 'Room 214', 'Nonlinear equations on the torus'),
    event('12:00 p.m.', 'Common Room', 'Graduate student lunch'),
    event('2:30 p.m.', 'Room 215', 'Reading group'),
    event('4:00 p.m.', 'Room 214', 'Colloquium'),
  ],
  '10-23': [event('2:30 p.m.', 'Room 214', 'Spectral gaps and expanders')],
  '10-26': [event('4:15 p.m.', 'Room 215', 'Moduli of vector bundles')],
  '10-29': [
    event(
      '4:00 p.m.',
      'Auditorium',
      'Counting curves with a long and descriptive title that is cut off',
    ),
  ],
};

export const workshop = {
  title: 'Workshop in arithmetic geometry',
  date_range: 'Oct 22–24',
  label_range: 'October 22 to 24',
  url: '#',
  past: true,
  start: 4,
  span: 3,
};

// Week n starts n weeks after Monday, September 28.
const day = (week, column, withEvents) => {
  const date = new Date(2026, 8, 28 + week * 7 + column);
  const month = date.getMonth() + 1;
  const number = date.getDate();
  const otherMonth = month !== 10;
  const today = month === 10 && number === 26;
  const events = withEvents ? EVENTS[`${month}-${number}`] || [] : [];
  const past = month === 9 || (month === 10 && number < 26);
  const name = `${MONTHS[month - 9]} ${number}`;
  const spoken = `${WEEKDAYS[column]}, ${name}`;
  let label = otherMonth ? `${name} (other month)` : spoken;
  if (today) label += ', today';

  return {
    number:
      number === 1 || (week === 0 && column === 0)
        ? `${MONTHS[month - 9].slice(0, 3)} ${number}`
        : String(number),
    label,
    date: spoken,
    has_events: events.length > 0,
    today,
    past,
    other_month: otherMonth,
    events: events.map((item) => ({ ...item, past, today })),
  };
};

/** Five weeks; bars is a map of week index to that week's multi-day events. */
export const month = ({ withEvents = true, bars = {} } = {}) =>
  [0, 1, 2, 3, 4].map((week) => ({
    days: [0, 1, 2, 3, 4, 5, 6].map((column) => day(week, column, withEvents)),
    bars: bars[week] || [],
  }));
