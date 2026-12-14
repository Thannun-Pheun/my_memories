/**
 * The dates the site always shows, before they exist in Firestore.
 *
 * Firestore stays the real source: a saved `specialDates` row wins whenever it
 * shares a type and a day of the year with an entry here (see
 * `specialDates.display()` in services/content.js). Adding any of these in the
 * admin dashboard therefore replaces its built-in card instead of doubling it,
 * and this file can be deleted without losing anything once that is done.
 */
export const OUR_DATES = [
  {
    id: 'builtin-birthday-her',
    title: 'Her birthday',
    eventDate: '2004-02-15',
    type: 'BIRTHDAY',
    recurring: true,
    description: null,
  },
  {
    id: 'builtin-birthday-me',
    title: 'My birthday',
    eventDate: '2004-08-21',
    type: 'BIRTHDAY',
    recurring: true,
    description: null,
  },
  {
    id: 'builtin-anniversary',
    title: 'The day we fell in love',
    eventDate: '2026-11-01',
    type: 'ANNIVERSARY',
    recurring: true,
    description: 'Where it all started.',
  },
]
