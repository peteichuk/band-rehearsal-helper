import { describe, expect, it } from 'vitest';
import { parseSetlistsFile } from '@/lib/setlistFileTransfer';

const file = (content: unknown) =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], 'setlists.json');
const parse = (content: unknown) => parseSetlistsFile(file(content));

const songs = [{ songName: 'Alpha', customIndex: 0 }, { songName: 'Bravo' }];

describe('parseSetlistsFile', () => {
  it('reads a single-setlist file (version 1)', async () => {
    expect(await parse({ version: 1, name: ' Sunday ', songs })).toEqual({
      setlists: [{ name: 'Sunday', songs }],
    });
  });

  it('reads a bundle (version 2) with extras', async () => {
    const extras = {
      lineNotes: { Alpha: { '1': 'softly' } },
      tonalityPrefs: { Alpha: 'D' },
      metronomePresets: { Alpha: { bpm: 90 } },
    };
    const bundle = { version: 2, setlists: [{ name: 'Sunday', songs }], ...extras };
    expect(await parse(bundle)).toEqual({ setlists: [{ name: 'Sunday', songs }], ...extras });
  });

  it('reads a bundle without extras', async () => {
    expect(await parse({ version: 2, setlists: [{ name: 'Sunday', songs }] })).toEqual({
      setlists: [{ name: 'Sunday', songs }],
    });
  });

  it('skips bad setlists and bad songs', async () => {
    const bundle = {
      setlists: [
        null,
        'text',
        { name: '  ', songs: [] },
        { name: 'No songs' },
        {
          name: 'Good',
          songs: [null, 'x', { songName: 5 }, { songName: 'Alpha', customIndex: '2', extra: 1 }],
        },
      ],
    };
    expect(await parse(bundle)).toEqual({
      setlists: [{ name: 'Good', songs: [{ songName: 'Alpha' }] }],
    });
  });

  it.each([
    ['text that is not JSON', 'not json'],
    ['a cut file', '{"name":"Sunday","songs":['],
    ['an empty object', {}],
    ['a setlist without a name', { songs }],
    ['a setlist without songs', { name: 'Sunday' }],
    ['a bundle with no valid setlist', { setlists: [{}] }],
    ['an array', []],
  ])('rejects %s', async (_, content) => {
    await expect(parse(content)).rejects.toThrow();
  });

  it('rejects a file with null with a plain error', async () => {
    const error = await parse('null').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(TypeError);
  });

  it.each(['lineNotes', 'tonalityPrefs', 'metronomePresets'])(
    'ignores %s when it is an array',
    async key => {
      const result = await parse({ setlists: [{ name: 'Sunday', songs }], [key]: ['x'] });
      expect(result).not.toHaveProperty(key);
    }
  );
});
