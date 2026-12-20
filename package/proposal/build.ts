// package/proposal/build.ts
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  currentStage,
  parseFfm,
  proposalIdArray,
  proposalRoot,
  readProposal,
} from './util';

export async function build() {
  const result: Array<Record<string, unknown>> = [];
  for (const id of await proposalIdArray()) {
    const proposal = await readProposal(id);
    const directory = join(proposalRoot, id);
    const title: Record<string, string> = {};
    const summary: Record<string, string> = {};
    for (const language of Object.keys(proposal.alternative)) {
      const parsed = parseFfm(
        await readFile(join(directory, `${language}.ffm`), 'utf8'),
        language,
      );
      title[language] = parsed.title;
      summary[language] = parsed.summary;
    }
    const alternative: Record<string, { updated: string }> = {};
    for (const [language, value] of Object.entries(proposal.alternative))
      alternative[language] = { updated: value.updated };
    result.push({
      id,
      stage: currentStage(proposal),
      ...(proposal.scope && { scope: proposal.scope }),
      ...(proposal.require && { require: proposal.require }),
      timeline: proposal.timeline,
      title,
      summary,
      alternative,
    });
  }
  await writeFile(
    join(proposalRoot, 'index.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  return result;
}
