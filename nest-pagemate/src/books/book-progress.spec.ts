import { type BookState, changePage, changeStatus, changeTotalPages } from './book-progress';

const start = new Date('2027-01-01T10:00:00Z');
const now = new Date('2027-01-20T10:00:00Z');

const wishlist: BookState = {
  status: 'wishlist',
  currentPage: 0,
  totalPages: 300,
  startedAt: null,
  finishedAt: null,
};
const reading: BookState = { ...wishlist, status: 'reading', currentPage: 120, startedAt: start };
const finished: BookState = {
  ...reading,
  status: 'finished',
  currentPage: 300,
  finishedAt: new Date('2027-01-10T10:00:00Z'),
};

describe('changeStatus', () => {
  it('starts a wishlist book', () => {
    expect(changeStatus(wishlist, 'reading', now)).toEqual({
      ...wishlist,
      status: 'reading',
      startedAt: now,
    });
  });

  it('finishes a book on its last page and keeps the start date', () => {
    expect(changeStatus(reading, 'finished', now)).toEqual({
      ...reading,
      status: 'finished',
      currentPage: 300,
      finishedAt: now,
    });
  });

  it('restarts a finished book from the beginning', () => {
    expect(changeStatus(finished, 'reading', now)).toEqual({
      ...reading,
      currentPage: 0,
      startedAt: now,
    });
  });

  it('clears progress when a book goes back to the wishlist', () => {
    expect(changeStatus(reading, 'wishlist', now)).toEqual(wishlist);
  });

  it('keeps the original finish date when the status does not change', () => {
    expect(changeStatus(finished, 'finished', now)).toEqual(finished);
  });
});

describe('changePage', () => {
  it('moves the bookmark, also backwards', () => {
    expect(changePage(reading, 150, now)).toEqual({ ...reading, currentPage: 150 });
    expect(changePage(reading, 80, now)).toEqual({ ...reading, currentPage: 80 });
  });

  it('starts a wishlist book', () => {
    expect(changePage(wishlist, 5, now)).toMatchObject({
      status: 'reading',
      currentPage: 5,
      startedAt: now,
    });
  });

  it('finishes the book on the last page', () => {
    expect(changePage(reading, 300, now)).toMatchObject({ status: 'finished', finishedAt: now });
  });

  it('puts a finished book back to reading on an earlier page', () => {
    expect(changePage(finished, 40, now)).toMatchObject({
      status: 'reading',
      currentPage: 40,
      finishedAt: null,
    });
  });
});

describe('changeTotalPages', () => {
  it('leaves the bookmark alone while reading', () => {
    expect(changeTotalPages(reading, 320)).toEqual({ ...reading, totalPages: 320 });
  });

  it('keeps a finished book on its last page', () => {
    expect(changeTotalPages(finished, 280)).toMatchObject({ totalPages: 280, currentPage: 280 });
  });
});
