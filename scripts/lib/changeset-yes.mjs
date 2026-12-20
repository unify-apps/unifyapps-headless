// The person's answer to the changeset question, recorded on the session state
// so the tenant bridge can check it before a save, send or export leaves.
//
// The changeset-manager skill asks one question (Send / Export) and, for an
// export, one more (I'll type it / Fill it for me). A skill that only *says*
// "never send without the yes" held two times out of three in the first live
// run: on the third request the session reviewed, saved and sent a changeset
// with no question at all. So the yes is a recorded step, the way `plan
// confirm` records a deploy's yes: `ua.mjs changeset confirm` writes it
// here, and `mcp-bridge.mjs` refuses `send_changeset`, `export_changeset` and
// a `save_changeset` that sets a password for a changeset with no matching
// record. A draft saved with no password goes through: it sends nothing, and
// saving it before the question is what makes it visible in the screens.
//
// A new changeset has no id until it is saved, so its answer is recorded by
// the exact `name` the save will carry; the bridge moves the record to the id
// the save answers. A draft that already exists (a resumed draft, a clone) is
// recorded by id and by the version the person saw: a send, an export or a
// password save must name that version as `expectedVersion`, so a draft changed
// after the yes is not shipped on it. The gated password save moves the record
// to the version it answers. Once a send or export has started on that version,
// its later calls (a scan still running, a rescan, an override) need no version:
// the scan itself moves the changeset on. Pure: no files, no network.

export const ANSWERS = Object.freeze(['Send', 'Export']);
export const PASSWORD_CHOICES = Object.freeze(['typed', 'generated']);
export const GATED_TOOLS = Object.freeze(['save_changeset', 'send_changeset', 'export_changeset']);
const TYPE_OF = Object.freeze({ Send: 'MOVE', Export: 'EXPORT' });
const CONFIRM = 'node scripts/ua.mjs changeset confirm';

const records = (state) => ({
  byName: { ...(state?.changesetYes?.byName ?? {}) },
  byId: { ...(state?.changesetYes?.byId ?? {}) },
});
const cleanName = (name) => String(name ?? '').trim();

/** The state patch that records one answer, by name (a changeset not yet saved) or by id. */
export function withAnswer(state, { name, id, version, answer, passwordChoice, at = new Date().toISOString() }) {
  if (!ANSWERS.includes(answer)) throw new Error(`The answer must be one of ${ANSWERS.join(', ')}.`);
  if (passwordChoice !== undefined && !PASSWORD_CHOICES.includes(passwordChoice)) throw new Error(`The password choice must be one of ${PASSWORD_CHOICES.join(', ')}.`);
  if (id && !Number.isInteger(version)) throw new Error('A changeset recorded by id needs the version the person saw.');
  const yes = records(state);
  const entry = { answer, ...(id ? { version } : {}), ...(passwordChoice ? { passwordChoice } : {}), at };
  if (id) yes.byId[String(id)] = entry;
  else {
    const key = cleanName(name);
    if (!key) throw new Error('A name or an id is required.');
    yes.byName[key] = entry;
  }
  return { changesetYes: yes };
}

function passwordProblem(entry, args, label) {
  if (args.generatePassword && entry.passwordChoice !== 'generated') {
    return `Nothing was sent: generatePassword needs the person's "Fill it for me", recorded as --password-choice generated for ${label}; the record says ${entry.passwordChoice ?? 'no password choice'}. Ask the Password question, record the answer, then send the same call again.`;
  }
  if (args.password !== undefined && entry.passwordChoice !== 'typed') {
    return `Nothing was sent: a typed password needs the person's "I'll type it", recorded as --password-choice typed for ${label}; the record says ${entry.passwordChoice ?? 'no password choice'}. Ask the Password question, record the answer, then send the same call again.`;
  }
  return null;
}

function versionProblem(entry, args, id) {
  if (entry.started) return null;
  if (!Number.isInteger(entry.version)) return `Nothing was sent: the answer for changeset ${id} has no version. Read it with get_changeset, run \`${CONFIRM} --id ${id} --version <its version> --answer ${entry.answer}\` after the person's answer, and send the call again with expectedVersion.`;
  if (Number(args.expectedVersion) === entry.version) return null;
  return `Nothing was sent: the person answered for version ${entry.version} of changeset ${id}, and this call names ${args.expectedVersion === undefined ? 'no expectedVersion' : `version ${args.expectedVersion}`}. Send it again with expectedVersion ${entry.version}; if the draft changed since, show the new manifest and ask again.`;
}

/** Why the bridge must refuse this call, or null when the recorded answer covers it. */
export function gateProblem(state, tool, args = {}) {
  if (!GATED_TOOLS.includes(tool)) return null;
  const { byName, byId } = records(state);
  if (tool === 'save_changeset') {
    if (args.password === undefined && !args.generatePassword) return null;
    if (args.id !== undefined && args.id !== null && args.id !== '') {
      const id = String(args.id);
      const entry = byId[id];
      if (!entry) return `Nothing was sent: no recorded answer for changeset ${id}. Show the manifest, ask the person, then run \`${CONFIRM} --id ${id} --version <its version> --answer <Send|Export>\` and send the same call again.`;
      return passwordProblem(entry, args, id) ?? versionProblem(entry, args, id);
    }
    const name = cleanName(args.name);
    const entry = byName[name];
    if (!entry) return `Nothing was sent: no recorded answer for a changeset named ${JSON.stringify(name)}. Show the manifest, ask the person, then run \`${CONFIRM} --name ${JSON.stringify(name)} --answer <Send|Export> [--password-choice typed|generated]\` and send the same call again.`;
    const type = String(args.type ?? '').toUpperCase();
    if (TYPE_OF[entry.answer] !== type) return `Nothing was sent: the recorded answer for ${JSON.stringify(name)} is ${entry.answer}, which is for a ${TYPE_OF[entry.answer]} changeset, and this save is ${type ? `a ${type}` : 'a changeset with no type'}. Ask again and record the answer that matches.`;
    return passwordProblem(entry, args, JSON.stringify(name));
  }
  const want = tool === 'send_changeset' ? 'Send' : 'Export';
  const id = String(args.id ?? '');
  const entry = byId[id];
  if (!entry) return `Nothing was sent: no recorded answer for changeset ${id || '(no id)'}. Show the manifest, ask the person, then run \`${CONFIRM} --id ${id} --version <its version> --answer ${want}\` and send the same call again.`;
  if (entry.answer !== want) return `Nothing was sent: the recorded answer for changeset ${id} is ${entry.answer}, and this call needs ${want}. Ask again and record the answer that matches.`;
  return versionProblem(entry, args, id);
}

/**
 * After a save: a create's record moves from the name to the id it answered, and a gated password
 * save moves its record to the version it answered. Any other save leaves the record on the old
 * version, so the next send or export asks again.
 */
export function afterSave(state, args = {}, replyText) {
  let reply;
  try { reply = JSON.parse(replyText ?? ''); } catch { return null; }
  const id = reply?.id;
  const version = reply?.changeset?.version;
  if (typeof id !== 'string' || !id) return null;
  const yes = records(state);
  const hasId = args.id !== undefined && args.id !== null && args.id !== '';
  if (hasId) {
    const entry = yes.byId[String(args.id)];
    const gated = args.password !== undefined || Boolean(args.generatePassword);
    if (!entry || !gated || !Number.isInteger(version)) return null;
    yes.byId[String(args.id)] = { ...entry, version };
    return { changesetYes: yes };
  }
  const name = cleanName(args.name);
  const entry = yes.byName[name];
  if (!entry) return null;
  delete yes.byName[name];
  yes.byId[id] = { ...entry, ...(Number.isInteger(version) ? { version } : {}) };
  return { changesetYes: yes };
}

const SHIP_STARTED = Object.freeze(['sent', 'scanning', 'blocked', 'exported']);

/** Whether a send or export reply shows the tenant took the call. */
export function shipStarted(replyText) {
  try { return SHIP_STARTED.includes(JSON.parse(replyText ?? '')?.result); } catch { return false; }
}

/** After a send or export the tenant took: its later calls carry on without a version. */
export function afterShip(state, args = {}) {
  const yes = records(state);
  const id = String(args.id ?? '');
  const entry = yes.byId[id];
  if (!entry || entry.started) return null;
  yes.byId[id] = { ...entry, started: true };
  return { changesetYes: yes };
}

/** A draft reverted for new content needs a new answer: the old one goes. */
export function afterRevert(state, id) {
  const yes = records(state);
  if (!Object.hasOwn(yes.byId, String(id ?? ''))) return null;
  delete yes.byId[String(id)];
  return { changesetYes: yes };
}
