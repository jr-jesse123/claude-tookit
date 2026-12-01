// Example chapter, fictitious product "Acme Orders". It shows every field the builder reads.
// Copy it to m<N>/c<N>.chapter.mjs and replace the content. The HTML strings may hold two tokens:
//   {{audio:<block id>}}           an audio player for that narration block (every block must be placed once)
//   {{fig:<shot>|<alt>|<caption>}} a figure; the file must exist under m<N>/
import { MODULES, OF, web, svc, dossier, shot } from '../tools/h.mjs';

export default {
  title: 'O pedido e o seu status',
  moduleTitle: MODULES[1],
  of: OF[1],
  // Where the captures came from, and whether anything was written.
  env: 'staging (leitura; o pedido do curso já existia)',
  // Date of the claim-by-claim verification (step 3). Change it only after re-verifying:
  // the first full build after a change pins the repo commits in c1.verified.json.
  verifiedAt: '2026-12-01',
  // Step 1: what the probe found, including where it contradicts PLAN.md (code and screen win).
  probe: [
    'O plano dizia que o status "Shipped" é gravado pelo front-end; o código mostra que só a API o grava (OrdersService.cs:40-52). O capítulo ensina o que o código faz.',
    'Não achei regra para pedido sem itens. Ficou como pergunta aberta.',
  ],
  objetivo: 'Ao final deste capítulo você diz em que status um pedido está e quem muda esse status.',
  objetivoAudio: '{{audio:b01}}',
  // Term, full form, what it is. Acronyms always get the full form.
  vocab: [
    ['Order', 'pedido', 'o que o cliente comprou; tem itens e um status'],
    ['SKU', 'Stock Keeping Unit', 'o código de um produto no estoque'],
  ],
  negocio: `<p>O cliente precisa saber onde está o pedido, e o suporte precisa saber quem o mudou. Por isso o status só anda para frente e cada mudança tem um autor.</p>
  {{audio:b02}}`,
  passo: [
    {
      h: 'A lista de pedidos',
      html: `<p>A coluna <strong>Status</strong> mostra o estado atual.</p>
      {{fig:shots/c1-01-lista.png|Lista de pedidos com a coluna Status marcada|A lista no staging. A marca vermelha foi adicionada na captura.}}
      {{audio:b03}}`,
    },
  ],
  baixo: {
    intro: '<p>O status é um campo do pedido, gravado pela API.</p>',
    er: {
      q: 'Onde mora o status?',
      title: 'Diagrama entidade-relacionamento: pedido, itens e histórico de status',
      bands: [
        { id: 'api', label: 'Orders', sub: 'acme-api', color: 'blue', entities: [
          { id: 'o', name: 'Order', table: 'orders', fields: ['id · status · customerId'] },
          { id: 'i', name: 'OrderItem', table: 'order_items', fields: ['orderId · sku · qty'] },
          { id: 'h', name: 'StatusChange', table: 'order_status_changes', fields: ['orderId · from · to · by'] },
        ] },
      ],
      relations: [
        { from: 'i', to: 'o', kind: 'fk', card: ['N', '1'], label: '', title: 'cada item pertence a um pedido' },
        { from: 'h', to: 'o', kind: 'q', card: ['N', '1'], label: 'não verificado', title: 'o histórico existe na migração, mas não achei quem grava' },
      ],
      caption: 'Fonte: as migrações do acme-api. A seta laranja é uma pergunta aberta.',
      read: ['O status vive no pedido; o histórico é outra tabela.'],
    },
    arch: {
      q: 'Quem muda o status?',
      title: 'Visão de serviços: navegador, API e banco',
      cols: [
        [{ id: 'br', name: 'Navegador', sub: 'acme-web', lines: ['lista de pedidos'], color: 'other' }],
        [{ id: 'ap', name: 'API', sub: '/api', lines: ['OrdersService'], color: 'blue' }],
      ],
      calls: [{ n: '1', from: 'br', to: 'ap', label: 'POST orders/{id}/ship', title: 'pede a mudança de status' }],
      table: [['1', '<code>POST /api/orders/{id}/ship</code>', 'muda o status para Shipped', '<code>OrdersService.cs:40-52</code>']],
      caption: 'Uma chamada, lida no código e vista na captura.',
    },
  },
  quebra: `<h3>6.1 O status não volta</h3><p>Um ticket "não consigo voltar o pedido para Pending" descreve a regra, não um bug.</p>`,
  verifAudio: '{{audio:b04}}',
  perguntas: [{ q: 'Quem grava o status Shipped?', a: 'A API, em <code>OrdersService.cs:40-52</code>.' }],
  tarefa: 'abra o pedido do curso no staging e confira o status. Não clique em Ship.',
  fontes: ['Código: <code>OrdersService.cs</code>.', 'Dossiê: <code>dossier/glossario.md</code>.'],
  // Narration blocks: one WAV each. The text is written to be spoken (numbers in words).
  blocks: [
    { id: 'b01', label: 'abertura', text: 'Neste capítulo você aprende a ler o status de um pedido.' },
    { id: 'b02', label: 'por que', text: 'O status só anda para frente, e cada mudança tem um autor.' },
    { id: 'b03', label: 'a lista', text: 'Na lista, a coluna Status mostra o estado atual.' },
    { id: 'b04', label: 'verificação', text: 'Responda às perguntas antes de abrir as respostas.' },
  ],
  // Step 3: one entry per statement of the page and the narration, each with a source reopened now.
  // code: lines a..b contain the text; dossier/note: the file contains the text; shot: the capture exists.
  claims: [
    { claim: 'Só a API grava o status Shipped', code: svc('OrdersService.cs', 40, 52, ['Status = OrderStatus.Shipped']) },
    { claim: 'A coluna Status é renderizada pela lista de pedidos', code: web('src/orders/OrdersList.tsx', null, null, 'Status') },
    { claim: 'Order é o pedido, com itens e status', ...dossier('glossario', 'Order') },
    { claim: 'Captura da lista com a coluna Status', ...shot('m1/shots/c1-01-lista.png', 'imagem aberta e conferida em 01/12/2026') },
  ],
  // The INDEX.md entry, read by /estudar-style reading plans.
  index: {
    prereq: 'nenhum',
    conceitos: 'Order; Order status',
    telas: 'Lista de pedidos (`/orders`)',
    endpoints: '`POST /api/orders/{id}/ship`',
    codigo: '`acme-web/src/orders/OrdersList.tsx`, `acme-api/src/Services/OrdersService.cs`',
    tickets: 'ACME-123',
    busca: 'order status shipped pending ship cannot revert',
    abertas: 'quem grava order_status_changes',
  },
};
