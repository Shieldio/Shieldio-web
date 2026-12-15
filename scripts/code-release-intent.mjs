import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export const codeReleaseRequested = (before, current, event) => event === 'workflow_dispatch' || before !== current;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = JSON.parse(readFileSync('assets/data/software-version.json', 'utf8')).version;
  if (process.env.EVENT_NAME === 'workflow_dispatch') console.log('requested=true');
  else {
    const before = process.env.BEFORE_SHA;
    if (!/^[a-f0-9]{40}$/.test(before || '') || /^0+$/.test(before)) throw Error('Missing previous main SHA; refusing an implicit Code release');
    const previous = JSON.parse(execFileSync('git', ['show', `${before}:assets/data/software-version.json`], {encoding:'utf8'})).version;
    console.log('requested=' + codeReleaseRequested(previous, current, process.env.EVENT_NAME));
  }
}
