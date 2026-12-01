// Course configuration. Every value the tools would otherwise hard-code lives here.
// The values are a fictitious example ("Acme Orders", a web app with a front end and an API).
// The course-builder build skill fills them from the interview and the reconnaissance (phase 2).
// Paths are relative to the course folder (the folder holding this file).
export default {
  // Shown in page titles, the index header and the INDEX.md heading.
  title: 'Curso Acme Orders',
  // The product as the learner calls it ("a tela do <product>").
  product: 'Acme Orders',
  lang: 'pt-BR',

  // Code the claims are checked against. `ref` is the ref that counts as "what runs"
  // (the branch the test environment deploys). Claims are re-read with `git show <ref>:<file>`;
  // nothing is checked out.
  repos: [
    { name: 'acme-web', dir: '../../acme-web', ref: 'origin/main' },
    { name: 'acme-api', dir: '../../acme-api', ref: 'origin/main' },
  ],

  // Markdown knowledge base checked by note(...) claims (Basic Memory, an Obsidian vault, a docs/
  // folder). null when there is none, which is the usual day-one case: use the dossier instead.
  notesDir: null,
  // The course dossier built in phase 2 (glossary, maps, sources). dossier(...) claims read it.
  dossierDir: 'dossier',

  // Environment where captures are made, as the chapters name it.
  env: { name: 'staging', practiceLabel: 'Tarefa em staging' },

  // Ticket keys, so the index can list and search them.
  ticketPattern: 'ACME-\\d+',
  searchPlaceholder: 'Buscar: pedido, desconto, ACME-123',
  indexSubtitle: 'escrito em português a partir do código, das specs e de capturas do staging',

  // Modules: title and planned number of chapters.
  modules: {
    1: { title: 'O vocabulário do negócio', chapters: 3 },
    2: { title: 'O fluxo principal', chapters: 4 },
  },

  // Local servers (loopback only).
  server: { port: 8100 },
  // Narration. enabled: false builds chapters without audio players and skips --synth/--audio.
  tts: { enabled: false, port: 8099, voice: 'pt_BR-jeff-medium', engine: 'Piper', smokeSentence: 'Teste da narração do curso.' },
  // What scripts/check-nav.js searches for on the index page (a ticket key and a term that exist).
  navCheck: { ticket: 'ACME-123', term: 'pedido' },

  // Extensions of the `file:line` citations that the builder resolves inside <code>.
  citeExtensions: ['cs', 'tsx', 'ts', 'js', 'json', 'md', 'sql', 'py', 'go', 'java', 'kt', 'rb'],
};
