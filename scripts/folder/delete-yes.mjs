// The person's yes to one call that cannot be undone. The bridge writes a
// pending file when it refuses the call; only the AskUserQuestion hook moves
// it to approved, from the person's real answer; the bridge takes it once.
// The folder and every export carry a name no one's work would use, because
// the tool guard refuses any command that names them: an everyday name
// (`approvals`, `approve(`) refused an app's own Approvals page.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UA_HOME } from '../lib/session-paths.mjs';

export const DELETE_YES_DIR = path.join(UA_HOME, 'ua-delete-yes');
// How long a yes may be used. The call it allowed is sent again right after it.
export const DELETE_YES_TTL_MS = 30 * 60 * 1000;
// How long a refused call waits for the person's answer. A waiting request lets
// nothing through on its own, and a builder's question can wait behind another
// one or for a person who stepped away. An old yes stays this long too, unusable,
// so the next refusal can say why it did not count.
export const DELETE_WAIT_TTL_MS = 24 * 60 * 60 * 1000;
const PENDING = path.join(DELETE_YES_DIR, 'pending');
const APPROVED = path.join(DELETE_YES_DIR, 'approved');
const ID = /^d_[0-9a-f]{6}$/u;

function folder(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.chmodSync(DELETE_YES_DIR, 0o700);
  fs.chmodSync(dir, 0o700);
  return dir;
}
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const write = (file, value) => {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value) + '\n', { mode: 0o600 });
  fs.renameSync(temp, file);
};
const squash = (text) => String(text ?? '').replace(/\s+/gu, ' ').trim().toLowerCase();
const showsSummary = (question, summary) => !!squash(summary) && squash(question).includes(squash(summary));
const remove = (file) => { try { fs.unlinkSync(file); } catch { /* already gone */ } };

function entries(dir, now = Date.now()) {
  const out = [];
  for (const name of fs.readdirSync(folder(dir))) {
    const file = path.join(dir, name);
    const value = name.endsWith('.json') ? read(file) : null;
    const at = Date.parse(value?.approvedAt ?? value?.createdAt ?? '');
    if (!value || !(now - at < DELETE_WAIT_TTL_MS)) { remove(file); continue; }
    out.push({ file, value });
  }
  return out;
}
const usable = ({ value }, now = Date.now()) => now - Date.parse(value.approvedAt) < DELETE_YES_TTL_MS;

/** The id the person answers; an open request for the same call keeps its id. */
export function addPendingDelete({ key, tool, summary, args }) {
  const open = entries(PENDING).find(({ value }) => value.key === key);
  if (open) return open.value.id;
  const id = `d_${crypto.randomBytes(3).toString('hex')}`;
  write(path.join(PENDING, `${id}.json`), { id, key, tool, summary, ...(args ? { args } : {}), createdAt: new Date().toISOString() });
  return id;
}

/**
 * Why an unused yes did not cover a refused call, or null. Read at each
 * refusal, so it says what is true now. Either the yes for this exact call is
 * older than 30 minutes, or the newest unused yes for a call with the same
 * summary differs in some arguments: a run whose automation was saved again,
 * or a save with a new expectedVersion. `args` holds one hash per top-level
 * argument, so only the names that differ are known, never their values.
 */
export function unusedYesFor({ key, tool, summary, args }) {
  const approved = entries(APPROVED);
  const old = approved.find(({ value }) => value.key === key);
  if (old) return { id: old.value.id, why: 'late' };
  if (!args) return null;
  const differs = (other) => [...new Set([...Object.keys(args), ...Object.keys(other)])].filter((name) => args[name] !== other[name]).sort();
  const near = approved.filter((entry) => entry.value.tool === tool && entry.value.summary === summary && entry.value.args && usable(entry))
    .map((entry) => ({ id: entry.value.id, args: differs(entry.value.args), at: entry.value.approvedAt }))
    .sort((a, b) => a.args.length - b.args.length || (a.at < b.at ? 1 : -1))[0];
  return near ? { id: near.id, why: 'changed', args: near.args } : null;
}

/** Whether `id` is a refused call still waiting for an answer. */
export function isWaitingDelete(id) {
  return ID.test(String(id)) && entries(PENDING).some(({ value }) => value.id === id);
}

/**
 * Whether `id` is waiting for a yes and `question` shows its summary. Checks
 * only, so a question naming several ids can be checked whole before any of
 * them is approved.
 */
export function pendingSummaryShown(id, question) {
  if (!ID.test(String(id))) return false;
  const pending = entries(PENDING).find(({ value }) => value.id === id);
  return !!pending && showsSummary(question, pending.value.summary);
}

/**
 * The person's yes to the question that showed `id`. The question must also
 * show the call's summary, so a yes always answers what the call really does:
 * a question that hid it ("Tidy up? (d_…)") approves nothing.
 */
export function approveDelete(id, question) {
  if (!ID.test(String(id))) return false;
  const pending = entries(PENDING).find(({ value }) => value.id === id);
  if (!pending || !showsSummary(question, pending.value.summary)) return false;
  // An older yes for the same call that ended unused is replaced by this one.
  for (const { file, value } of entries(APPROVED)) if (value.key === pending.value.key) remove(file);
  write(path.join(APPROVED, `${id}.json`), { ...pending.value, approvedAt: new Date().toISOString() });
  remove(pending.file);
  return true;
}

export function dropDelete(id) {
  if (!ID.test(String(id))) return;
  remove(path.join(folder(PENDING), `${id}.json`));
  remove(path.join(folder(APPROVED), `${id}.json`));
}

/**
 * A "yes" that named this id but whose question did not quote the summary, so
 * `approveDelete` returned false: recorded on the still-pending entry, so the
 * same id's next refusal can say why an earlier yes did not count, instead of
 * discarding that fact silently. A no-op when the id has no pending entry
 * (already approved, already dropped, or never asked).
 */
export function recordFailedYes(id) {
  if (!ID.test(String(id))) return false;
  const pending = entries(PENDING).find(({ value }) => value.id === id);
  if (!pending) return false;
  write(path.join(PENDING, `${id}.json`), { ...pending.value, failedYesAt: new Date().toISOString() });
  return true;
}

/** Whether a yes that did not count is on record for this pending id, or null when there is none. */
export function failedYesFor(id) {
  if (!ID.test(String(id))) return null;
  return entries(PENDING).find(({ value }) => value.id === id)?.value?.failedYesAt ?? null;
}

/** True once per yes, within 30 minutes: the approval is used up by the call it allowed. */
export function takeDeleteYes(key) {
  entries(PENDING);
  const hit = entries(APPROVED).find((entry) => entry.value.key === key && usable(entry));
  if (!hit) return false;
  remove(hit.file);
  return true;
}
