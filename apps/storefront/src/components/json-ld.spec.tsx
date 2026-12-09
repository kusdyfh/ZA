import { serializeJsonLd } from './json-ld';

describe('serializeJsonLd', () => {
  it('cannot be closed from inside by product text', () => {
    const data = { name: '</script><script>alert(1)</script>', note: 'A & B' };

    const html = serializeJsonLd(data);

    expect(html).not.toContain('</script>');
    expect(html).not.toContain('<');
    expect(JSON.parse(html)).toEqual(data);
  });
});
