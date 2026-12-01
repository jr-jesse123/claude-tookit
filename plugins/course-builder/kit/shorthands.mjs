// Course-specific shorthands for chapter claims, re-exported by tools/h.mjs.
// Chapters import them as: import { MODULES, OF, web, svc, dossier } from '../tools/h.mjs';
// Define one per repo, plus one per long folder the chapters cite often. Fictitious example.
import { at, code } from './tools/h-core.mjs';

export const WEB = 'acme-web';
export const API = 'acme-api';

// web(file, a, b, contains) -> code claim: lines a..b of acme-web/<file> contain `contains`
export const web = (file, a, b, contains) => code(WEB, file, a, b, contains);
export const api = (file, a, b, contains) => code(API, file, a, b, contains);
// svc('OrdersService.cs', 10, 40, 'Submit(') -> acme-api/src/Services/OrdersService.cs
export const svc = at(API, 'src/Services');
