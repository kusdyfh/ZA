import {
  DEFAULT_CUSTOMER_DIRECTORY_SORT,
  readCustomerSearch,
  readCustomerSort,
} from './customer-directory-query';

describe('readCustomerSearch', () => {
  it('lists everyone when nothing is typed', () => {
    expect(readCustomerSearch(undefined)).toBeNull();
    expect(readCustomerSearch('   ')).toBeNull();
  });

  it.each([
    ['0770 123 4567', '7701234567'],
    ['07701234567', '7701234567'],
    ['+964 770 123 4567', '9647701234567'],
    ['00964 770 123 4567', '9647701234567'],
    ['770-123-4567', '7701234567'],
    ['(0770) 123', '770123'],
  ])('reads %s as a phone number containing %s', (typed, digits) => {
    expect(readCustomerSearch(typed)).toEqual({
      text: typed,
      words: [],
      phoneDigits: digits,
    });
  });

  it('reads anything else as words of a name or an email', () => {
    expect(readCustomerSearch('  Sara   Ali ')).toEqual({
      text: 'Sara Ali',
      words: ['Sara', 'Ali'],
      phoneDigits: null,
    });
    expect(readCustomerSearch('سارة')).toEqual({
      text: 'سارة',
      words: ['سارة'],
      phoneDigits: null,
    });
    expect(readCustomerSearch('sara@example.com')?.words).toEqual([
      'sara@example.com',
    ]);
  });

  it('keeps a long search short', () => {
    const filter = readCustomerSearch(`${'a'.repeat(150)} b c d e f g`);
    expect(filter?.text).toHaveLength(100);
    expect(readCustomerSearch('a b c d e f g')?.words).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
  });
});

describe('readCustomerSort', () => {
  it('sorts newest first unless told otherwise', () => {
    expect(readCustomerSort(undefined)).toEqual(
      DEFAULT_CUSTOMER_DIRECTORY_SORT,
    );
    expect(readCustomerSort('')).toEqual(DEFAULT_CUSTOMER_DIRECTORY_SORT);
  });

  it('takes a known field and its direction', () => {
    expect(readCustomerSort('name:asc')).toEqual({
      field: 'name',
      direction: 'asc',
    });
    expect(readCustomerSort('orderCount:desc')).toEqual({
      field: 'orderCount',
      direction: 'desc',
    });
    expect(readCustomerSort('email')).toEqual({
      field: 'email',
      direction: 'asc',
    });
    expect(readCustomerSort('createdAt:asc,name:desc')).toEqual({
      field: 'createdAt',
      direction: 'asc',
    });
  });

  it('ignores fields that are not on the list', () => {
    expect(readCustomerSort('passwordHash:asc')).toEqual(
      DEFAULT_CUSTOMER_DIRECTORY_SORT,
    );
  });
});
