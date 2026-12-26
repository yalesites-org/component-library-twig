import dateTimeTwig from './yds-date-time.twig';

// Sat Feb 27, 2027 at 12:00 am Eastern, the end of that day, and the end of
// Sat Mar 6, 2027. Drupal passes UNIX timestamps.
const feb27Start = 1803704400;
const feb27End = feb27Start + 86340;
const mar6End = feb27Start + 7 * 86400 + 86340;

/**
 * Storybook Definition.
 */
export default {
  title: 'Atoms/Date Time',
  tags: ['!dev'],
};

/** A single-day all-day event keeps "All day". */
export const AllDaySingleDay = () =>
  dateTimeTwig({
    date_time__start: feb27Start,
    date_time__end: feb27End,
    date_time__all_day: true,
  });

/** A multi-day all-day event shows only its date range. */
export const AllDayMultiDay = () =>
  dateTimeTwig({
    date_time__start: feb27Start,
    date_time__end: mar6End,
    date_time__all_day: true,
  });
