// package/proposal/update.ts
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  hashFile,
  languageFromFilename,
  proposalIdArray,
  proposalRoot,
  readAuthor,
  readProposal,
  writeProposal,
} from './util';

export async function update(hashOnly = false) {
  for (const id of await proposalIdArray()) {
    const proposal = await readProposal(id);
    const directory = join(proposalRoot, id);
    const languageArray = (await readdir(directory))
      .map(languageFromFilename)
      .filter((language): language is string => !!language)
      .sort();
    for (const language of Object.keys(proposal.alternative))
      if (!languageArray.includes(language))
        delete proposal.alternative[language];
    for (const language of languageArray) {
      const hash = await hashFile(join(directory, `${language}.ffm`));
      const alternative = proposal.alternative[language];
      if (!alternative) {
        const date = new Date().toISOString();
        proposal.alternative[language] = {
          author: [{ username: readAuthor() }],
          updated: date,
          hash,
        };
        continue;
      }
      if (alternative.hash === hash) continue;
      alternative.hash = hash;
      if (!hashOnly) alternative.updated = new Date().toISOString();
    }
    await writeProposal(id, proposal);
  }
}
