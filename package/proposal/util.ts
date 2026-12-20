// package/proposal/util.ts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const proposalRoot = join(process.cwd(), 'proposal');
export const stageArray = [
  'proposal',
  'draft',
  'candidate',
  'finished',
] as const;
export const terminalStageArray = ['withdrawn', 'rejected'] as const;
export type Stage =
  (typeof stageArray)[number] | (typeof terminalStageArray)[number];
type Author = { username: string };
type Timeline = Partial<Record<Stage, { date: string; author: Author[] }>>;
export type Alternative = { author: Author[]; updated: string; hash: string };
export type Proposal = {
  id: string;
  scope?: string[];
  require?: string[];
  timeline: Timeline;
  alternative: Record<string, Alternative>;
};

export function assertId(id: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error(`Invalid proposal id: ${id}`);
}
export function assertStage(stage: string): asserts stage is Stage {
  if (![...stageArray, ...terminalStageArray].includes(stage as Stage))
    throw new Error(`Invalid proposal stage: ${stage}`);
}
export function readAuthor() {
  try {
    return (
      execFileSync('git', ['config', 'user.name'], {
        encoding: 'utf8',
      }).trim() || 'Anonymous'
    );
  } catch {
    return 'Anonymous';
  }
}
export function hashText(text: string) {
  return createHash('sha256').update(text).digest('hex');
}
export async function hashFile(path: string) {
  return hashText(await readFile(path, 'utf8'));
}
export async function readProposal(id: string) {
  return JSON.parse(
    await readFile(join(proposalRoot, id, 'index.json'), 'utf8'),
  ) as Proposal;
}
export async function writeProposal(id: string, proposal: Proposal) {
  await writeFile(
    join(proposalRoot, id, 'index.json'),
    `${JSON.stringify(proposal, null, 2)}\n`,
  );
}
export function currentStage(proposal: Proposal) {
  return Object.keys(proposal.timeline).at(-1) as Stage | undefined;
}
export function assertTransition(current: Stage | undefined, next: Stage) {
  if (!current) throw new Error('Proposal timeline is empty');
  if (current === 'finished' || isTerminalStage(current))
    throw new Error(`Proposal is already in terminal stage: ${current}`);
  if (isTerminalStage(next)) return;
  if (
    stageArray.indexOf(next as (typeof stageArray)[number]) <=
    stageArray.indexOf(current as (typeof stageArray)[number])
  )
    throw new Error(`Invalid stage transition: ${current} -> ${next}`);
}
function isTerminalStage(
  stage: Stage,
): stage is (typeof terminalStageArray)[number] {
  return (terminalStageArray as readonly string[]).includes(stage);
}
export async function proposalIdArray() {
  try {
    return (await readdir(proposalRoot, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
export function parseFfm(text: string, language: string) {
  const lineArray = text.split(/\r?\n/);
  const titleMatch = /^#\s+(.+)$/.exec(lineArray[0]);
  if (!titleMatch) throw new Error(`Invalid title in ${language}.ffm`);
  const summary = lineArray
    .slice(1)
    .find((line) => line.trim() && !/^#+\s/.test(line))
    ?.trim();
  if (!summary) throw new Error(`Missing summary in ${language}.ffm`);
  return { title: titleMatch[1], summary };
}
export function languageFromFilename(name: string) {
  return /^([a-z][a-z0-9-]*)\.ffm$/.exec(name)?.[1];
}
