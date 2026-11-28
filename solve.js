// Adapted from makefun-diff 1.0.0 (MIT, see LICENSE), which derives its
// Myers line diff from jsdiff 9.0.0 (BSD-3-Clause, see NOTICE).

const CONTEXT = 3;

function tokenize(text) {
  const lines = text.split('\n');
  const last = lines.length - 1;
  if (lines[last] === '') {
    lines.pop();
  } else {
    // Only the unterminated line carries a marker. Other tokens cannot contain LF.
    lines[last] += '\n';
  }
  return lines;
}

function written(op, token) {
  return token.endsWith('\n') ? `${op}${token}%\n` : `${op}${token}\n`;
}

// The trimmed range has no common prefix. Record only runs of kept lines:
// the gaps between them fully determine the normalized deletes and inserts.
function findKeeps(a, b, start, oldEnd, newEnd) {
  const oldLength = oldEnd - start;
  const newLength = newEnd - start;
  if (oldLength === 0 || newLength === 0) return undefined;

  const maxEdits = oldLength + newLength;
  const offset = maxEdits + 1;
  const furthest = new Uint32Array(2 * maxEdits + 3);
  const history = new Array(furthest.length);
  // A zero cell means unreachable. Otherwise the value is old lines consumed + 1.
  furthest[offset] = 1;

  for (let edits = 1; edits <= maxEdits; edits++) {
    for (let diagonal = -edits; diagonal <= edits; diagonal += 2) {
      const index = offset + diagonal;
      // Parity changes on every row, so both neighbors still hold the previous row.
      const removed = furthest[index - 1];
      const added = furthest[index + 1];
      const afterDelete = removed > 0 && removed <= oldLength ? removed + 1 : 0;
      const afterInsert = added > 0 && added - 1 - diagonal <= newLength ? added : 0;
      if (afterDelete === 0 && afterInsert === 0) {
        furthest[index] = 0;
        history[index] = undefined;
        continue;
      }

      const useDelete = afterDelete >= afterInsert;
      const previous = history[useDelete ? index - 1 : index + 1];
      const oldStart = start + (useDelete ? afterDelete : afterInsert) - 1;
      const newStart = oldStart - diagonal;
      let old = oldStart;
      let next = newStart;
      while (old < oldEnd && next < newEnd && a[old] === b[next]) {
        old++;
        next++;
      }

      const keeps = old === oldStart ? previous : { oldStart, newStart, count: old - oldStart, previous };
      if (old === oldEnd && next === newEnd) return keeps;
      furthest[index] = old - start + 1;
      history[index] = keeps;
    }
  }
  throw new Error('makefun-diff: the search ended without reaching both ends');
}

function header(n, m, hunks, deleted, inserted) {
  return `makefun-diff/1 old=${n} new=${m} hunks=${hunks} deleted=${deleted} inserted=${inserted}\n`;
}

export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const a = tokenize(input.old);
  const n = a.length;
  if (input.old === input.new) return header(n, n, 0, 0, 0);

  const b = tokenize(input.new);
  const m = b.length;
  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix++;
  let oldEnd = n;
  let newEnd = m;
  while (oldEnd > prefix && newEnd > prefix && a[oldEnd - 1] === b[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }

  const keeps = [];
  for (let keep = findKeeps(a, b, prefix, oldEnd, newEnd); keep !== undefined; keep = keep.previous) {
    keeps.push(keep);
  }
  // A zero-length run at the end accounts for a final gap.
  keeps.unshift({ oldStart: oldEnd, newStart: newEnd, count: 0 });
  let old = prefix;
  let next = prefix;
  let deleted = 0;
  let inserted = 0;
  const hunks = [];
  for (let i = keeps.length - 1; i >= 0; i--) {
    const keep = keeps[i];
    const dels = keep.oldStart - old;
    const ins = keep.newStart - next;
    if (dels !== 0 || ins !== 0) {
      const change = { o: old, p: next, dels, ins };
      const hunk = hunks.at(-1);
      const prev = hunk?.at(-1);
      if (prev !== undefined && old - (prev.o + prev.dels) <= 2 * CONTEXT) hunk.push(change);
      else hunks.push([change]);
      deleted += dels;
      inserted += ins;
    }
    old = keep.oldStart + keep.count;
    next = keep.newStart + keep.count;
  }

  const out = [header(n, m, hunks.length, deleted, inserted)];
  for (const hunk of hunks) {
    const first = hunk[0];
    const last = hunk.at(-1);
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldStop = last.o + last.dels + after;
    const newStop = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldStop - oldStart} ${newStart + 1} ${newStop - newStart}\n`);
    let at = oldStart;
    for (const c of hunk) {
      for (; at < c.o; at++) out.push(written('=', a[at]));
      for (let i = 0; i < c.dels; i++) out.push(written('-', a[c.o + i]));
      for (let i = 0; i < c.ins; i++) out.push(written('+', b[c.p + i]));
      at = c.o + c.dels;
    }
    for (; at < oldStop; at++) out.push(written('=', a[at]));
  }
  return out.join('');
}
