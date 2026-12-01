// Generic helpers for chapter claims. Course-specific shorthands live in ../shorthands.mjs.
import cfg from '../course.config.mjs';

export const MODULES = Object.fromEntries(Object.entries(cfg.modules).map(([k, v]) => [k, v.title]));
export const OF = Object.fromEntries(Object.entries(cfg.modules).map(([k, v]) => [k, v.chapters]));

// code(repo, file, a, b, contains): the text `contains` (string or list) must sit in lines a..b
// of <repo>/<file> at the configured ref. Omit a and b to search the whole file.
export const code = (repo, file, a, b, contains) => ({ repo, file, lines: a ? [a, b] : null, contains });
// at(repo, prefix) returns a code() bound to a repo and a folder, for long paths:
//   const svc = at('my-api', 'src/Services');  svc('Orders.cs', 10, 40, 'Submit(')
export const at = (repo, prefix = '') => (file, a, b, contains) =>
  code(repo, prefix ? `${prefix}/${file}` : file, a, b, contains);
// note(name, contains): a note of the knowledge base (cfg.notesDir) contains the text.
export const note = (n, contains) => ({ note: n, contains });
// dossier(file, contains): a file of the course dossier (cfg.dossierDir) contains the text.
export const dossier = (file, contains) => ({ dossier: file, contains });
// shot(file, reopened): a capture of this chapter; `reopened` says what was looked at in it.
export const shot = (file, reopened) => ({ shot: file, reopened });
