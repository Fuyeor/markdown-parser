// package/proposal/add.ts
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  assertId,
  hashText,
  proposalRoot,
  readAuthor,
  writeProposal,
} from './util';

export async function add(id: string) {
  assertId(id);
  const directory = join(proposalRoot, id);
  await mkdir(proposalRoot, { recursive: true });
  try {
    await mkdir(directory, { recursive: false });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new Error(`Proposal already exists: ${id}`);
    throw error;
  }
  const author = readAuthor();
  const text = `# ${id}\n\nThis proposal describes a change.\n\n## Motivation\n\n## Detailed Design\n`;
  await writeFile(join(directory, 'en.ffm'), text);
  const date = new Date().toISOString();
  await writeProposal(id, {
    id,
    timeline: { proposal: { date, author: [{ username: author }] } },
    alternative: {
      en: {
        author: [{ username: author }],
        updated: date,
        hash: hashText(text),
      },
    },
  });
}
