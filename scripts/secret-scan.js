#!/usr/bin/env node
/**
 * Secret scanner (no dependencies). Fails if a key/token/password pattern or a
 * secret-looking file is committed. Runs in CI (checks job) and in Jest
 * (src/lib/__tests__/secretScan.test.ts).
 *
 *   node scripts/secret-scan.js            # every tracked file (working tree)
 *   node scripts/secret-scan.js --history  # plus every commit in git history
 *
 * Real values belong in GitHub Actions secrets / Supabase function secrets /
 * EAS env vars, never in the repo (CLAUDE.md "Security & legal rules").
 * Output never prints the matched value, only file:line and the rule name.
 */
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

/** [rule name, regex]. Keep them specific: placeholders like "sk-ant-..." must not match. */
const PATTERNS = [
  ['JWT (Supabase anon/service_role key or session token)', /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['Anthropic API key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['Supabase publishable key', /sb_publishable_[A-Za-z0-9_-]{16,}/],
  ['Supabase access token', /sbp_[A-Za-z0-9]{30,}/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['OpenAI key', /\bsk-(?:proj-)?[A-Za-z0-9]{32,}/],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP |ENCRYPTED )?PRIVATE KEY-----/],
  ['Postgres URL with password', /postgres(?:ql)?:\/\/[^:\s/]+:[^@\s]{6,}@[^\s]+/],
  [
    'Secret assignment',
    /\b(?:SERVICE_ROLE_KEY|SUPABASE_SERVICE_ROLE_KEY|ANTHROPIC_API_KEY|EXPO_TOKEN|SUPABASE_ACCESS_TOKEN|SUPABASE_DB_PASSWORD|SUPABASE_SECRET_KEY)\s*[=:]\s*['"]?(?!\$|env\(|your-|<|\.\.\.)[A-Za-z0-9_\-.]{16,}/,
  ],
];

/** Files that must never be committed (by path). */
const BAD_FILES = [
  /(^|\/)\.env$/,
  /(^|\/)\.env\.(?!example$)[^/]+$/,
  /\.(pem|p8|p12|pfx|jks|keystore|key)$/i,
  /(^|\/)google-services\.json$/,
  /(^|\/)GoogleService-Info\.plist$/,
  /(^|\/)service[-_]?account[^/]*\.json$/i,
  /(^|\/)credentials\.json$/i,
];

/** The scanner and its test contain the patterns themselves. */
const SKIP = [/^scripts\/secret-scan\.js$/, /secretScan\.test\.ts$/, /^package-lock\.json$/, /\.(png|jpe?g|gif|webp|ttf|otf|ico)$/i];

/** Pure: findings for one file's text. */
function scanText(path, text) {
  const out = [];
  if (BAD_FILES.some((re) => re.test(path))) out.push({ path, line: 0, rule: 'Secret-looking file committed' });
  if (SKIP.some((re) => re.test(path))) return out;
  const lines = text.split('\n');
  lines.forEach((l, i) => {
    for (const [rule, re] of PATTERNS) if (re.test(l)) out.push({ path, line: i + 1, rule });
  });
  return out;
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
}

/** Scan every tracked file in the working tree. */
function scanTracked(cwd = process.cwd()) {
  const files = git(['ls-files', '-z'], cwd).split('\0').filter(Boolean);
  const out = [];
  for (const f of files) {
    let text = '';
    try {
      text = SKIP.some((re) => re.test(f)) ? '' : readFileSync(`${cwd}/${f}`, 'utf8');
    } catch {
      continue; // deleted in the working tree
    }
    out.push(...scanText(f, text));
  }
  return out;
}

/** Scan every added line of every commit (catches secrets that were committed and later removed). */
function scanHistory(cwd = process.cwd()) {
  const log = git(['log', '--all', '-p', '--no-color', '--unified=0', '--format=commit %H'], cwd);
  const out = [];
  let commit = '';
  let file = '';
  for (const l of log.split('\n')) {
    if (l.startsWith('commit ')) commit = l.slice(7, 19);
    else if (l.startsWith('+++ b/')) {
      file = l.slice(6);
      if (BAD_FILES.some((re) => re.test(file))) out.push({ path: `${commit}:${file}`, line: 0, rule: 'Secret-looking file committed' });
    } else if (l.startsWith('+') && !l.startsWith('+++') && !SKIP.some((re) => re.test(file))) {
      for (const [rule, re] of PATTERNS) if (re.test(l)) out.push({ path: `${commit}:${file}`, line: 0, rule });
    }
  }
  return out;
}

module.exports = { PATTERNS, BAD_FILES, scanText, scanTracked, scanHistory };

if (require.main === module) {
  const findings = [...scanTracked(), ...(process.argv.includes('--history') ? scanHistory() : [])];
  if (findings.length) {
    for (const f of findings) process.stderr.write(`::error::possible secret (${f.rule}) in ${f.path}${f.line ? `:${f.line}` : ''}\n`);
    process.stderr.write('Remove it, rotate the key, and keep secrets in GitHub/Supabase/EAS secrets.\n');
    process.exit(1);
  }
  process.stdout.write('secret scan: clean\n');
}
