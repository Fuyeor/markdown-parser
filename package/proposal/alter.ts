// package/proposal/alter.ts
import {
  assertStage,
  assertTransition,
  currentStage,
  readAuthor,
  readProposal,
  writeProposal,
} from './util';

export async function alter(id: string, stage: string) {
  assertStage(stage);
  const proposal = await readProposal(id);
  assertTransition(currentStage(proposal), stage);
  proposal.timeline[stage] = {
    date: new Date().toISOString(),
    author: [{ username: readAuthor() }],
  };
  await writeProposal(id, proposal);
}
