// package/proposal/index.spec.ts
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { add } from './add';
import { alter } from './alter';
import { build } from './build';
import { update } from './update';
import { hashText, proposalRoot, parseFfm } from './util';

async function readIndex(id: string) {
  return JSON.parse(
    await readFile(join(proposalRoot, id, 'index.json'), 'utf8'),
  );
}

beforeEach(async () => rm(proposalRoot, { recursive: true, force: true }));
afterEach(async () => rm(proposalRoot, { recursive: true, force: true }));

describe('proposal add', () => {
  it('creates the English source and metadata with a hash', async () => {
    await add('sample-proposal');
    const text = await readFile(
      join(proposalRoot, 'sample-proposal', 'en.ffm'),
      'utf8',
    );
    const index = await readIndex('sample-proposal');
    expect(text).toContain('# sample-proposal\n\n');
    expect(text).toContain('## Motivation');
    expect(index.timeline.proposal.date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(index.alternative.en.hash).toBe(hashText(text));
  });
  it('fails for invalid ids and duplicate directories', async () => {
    await expect(add('Bad_id')).rejects.toThrow('Invalid proposal id');
    await add('sample-proposal');
    await expect(add('sample-proposal')).rejects.toThrow(
      'Proposal already exists',
    );
  });
});

describe('proposal alter', () => {
  it('appends valid stages without reordering the timeline', async () => {
    await add('sample-proposal');
    await alter('sample-proposal', 'draft');
    await alter('sample-proposal', 'candidate');
    expect(Object.keys((await readIndex('sample-proposal')).timeline)).toEqual([
      'proposal',
      'draft',
      'candidate',
    ]);
  });
  it('rejects invalid, backward, and terminal transitions', async () => {
    await add('sample-proposal');
    await expect(alter('sample-proposal', 'unknown')).rejects.toThrow(
      'Invalid proposal stage',
    );
    await expect(alter('sample-proposal', 'proposal')).rejects.toThrow(
      'Invalid stage transition',
    );
    await alter('sample-proposal', 'withdrawn');
    await expect(alter('sample-proposal', 'draft')).rejects.toThrow(
      'terminal stage',
    );
  });
});

describe('proposal update', () => {
  it('registers new translations, removes deleted ones, and refreshes changed hashes', async () => {
    await add('sample-proposal');
    const directory = join(proposalRoot, 'sample-proposal');
    await writeFile(join(directory, 'zh-hans.ffm'), '# 标题\n\n摘要文本\n');
    await update();
    let index = await readIndex('sample-proposal');
    expect(index.alternative['zh-hans'].hash).toBe(
      hashText('# 标题\n\n摘要文本\n'),
    );
    const oldUpdated = index.alternative.en.updated;
    await writeFile(
      join(directory, 'en.ffm'),
      '# sample-proposal\n\nChanged summary.\n',
    );
    await update(true);
    index = await readIndex('sample-proposal');
    expect(index.alternative.en.hash).toBe(
      hashText('# sample-proposal\n\nChanged summary.\n'),
    );
    expect(index.alternative.en.updated).toBe(oldUpdated);
    await rm(join(directory, 'zh-hans.ffm'));
    await update();
    expect(
      (await readIndex('sample-proposal')).alternative['zh-hans'],
    ).toBeUndefined();
  });
});

describe('proposal build', () => {
  it('builds a root index without hashes and derives stage/title/summary', async () => {
    await add('sample-proposal');
    await alter('sample-proposal', 'draft');
    await writeFile(
      join(proposalRoot, 'sample-proposal', 'zh-hans.ffm'),
      '# 中文标题\n\n中文摘要\n',
    );
    await update();
    const result = await build();
    expect(result[0]).toMatchObject({
      id: 'sample-proposal',
      stage: 'draft',
      title: { en: 'sample-proposal', 'zh-hans': '中文标题' },
      summary: {
        en: 'This proposal describes a change.',
        'zh-hans': '中文摘要',
      },
    });
    expect(result[0].alternative).toEqual({
      en: { updated: expect.any(String) },
      'zh-hans': { updated: expect.any(String) },
    });
    expect(JSON.stringify(result[0])).not.toContain(
      hashText(
        '# sample-proposal\n\nThis proposal describes a change.\n\n## Motivation\n\n## Detailed Design\n',
      ),
    );
  });
  it('fails fast when the title or summary is malformed', () => {
    expect(() => parseFfm('not a title\n\nsummary', 'en')).toThrow(
      'Invalid title',
    );
    expect(() => parseFfm('# title\n\n## Motivation', 'en')).toThrow(
      'Missing summary',
    );
  });
});
