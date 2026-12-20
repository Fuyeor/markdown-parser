// package/proposal/bin.ts
import { add } from './add';
import { alter } from './alter';
import { build } from './build';
import { update } from './update';

const [command, ...argumentArray] = process.argv.slice(2);

async function main() {
  if (command === 'add' && argumentArray.length === 1)
    return add(argumentArray[0]);
  if (command === 'alter' && argumentArray.length === 2)
    return alter(argumentArray[0], argumentArray[1]);
  if (command === 'update' && argumentArray.length === 0) return update();
  if (
    command === 'update' &&
    argumentArray.length === 1 &&
    argumentArray[0] === '--hash-only'
  )
    return update(true);
  if (command === 'build' && argumentArray.length === 0) return build();
  throw new Error(
    'Usage: proposal add <id> | alter <id> <stage> | update [--hash-only] | build',
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
