import { fontStackVariables, withArabic } from './font-stacks';

jest.mock('./brand-fonts', () => ({
  fraunces: { style: { fontFamily: "'Fraunces', 'Fraunces Fallback'" } },
  nunitoSans: { style: { fontFamily: "'Nunito Sans'" } },
  caveat: { style: { fontFamily: "'Caveat', 'Caveat Fallback'" } },
}));

jest.mock('./arabic-fonts', () => ({
  ARABIC_FONT_FAMILIES: {
    'el-messiri': "'El Messiri'",
    rubik: "'Rubik'",
    'aref-ruqaa': "'Aref Ruqaa'",
    amiri: "'Amiri'",
    tajawal: "'Tajawal'",
    ruwudu: "'Ruwudu'",
  },
}));

describe('withArabic', () => {
  it('puts the Arabic font between the brand font and its fallback', () => {
    expect(
      withArabic(
        { style: { fontFamily: "'Fraunces', 'Fraunces Fallback'" } },
        "'Amiri'",
      ),
    ).toBe("'Fraunces', 'Amiri', 'Fraunces Fallback'");
  });

  it('adds the Arabic font after a brand font that has no fallback', () => {
    expect(
      withArabic({ style: { fontFamily: "'Nunito Sans'" } }, "'Rubik'"),
    ).toBe("'Nunito Sans', 'Rubik'");
  });
});

describe('fontStackVariables', () => {
  it("sets each role's variable to ZA's font and the chosen Arabic one", () => {
    expect(
      fontStackVariables({
        display: 'amiri',
        body: 'tajawal',
        script: 'ruwudu',
      }),
    ).toEqual({
      '--font-display': "'Fraunces', 'Amiri', 'Fraunces Fallback'",
      '--font-sans': "'Nunito Sans', 'Tajawal'",
      '--font-script': "'Caveat', 'Ruwudu', 'Caveat Fallback'",
    });
  });
});
