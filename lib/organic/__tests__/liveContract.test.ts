/**
 * A2 Organic Acquisition — Live Contract Verification
 * Testa a conexão real com um Organic no ar. Só roda quando A2_ORGANIC_LIVE_URL
 * estiver definida (ex.: https://revista.a2max.com.br); senão, é pulado.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createOrganicClient, type OrganicConfig } from '../index.ts';

const liveServerUrl = process.env.A2_ORGANIC_LIVE_URL?.trim() || '';

describe('A2 Organic Live Contract — Publication & Brand Isolation', { skip: !liveServerUrl && 'defina A2_ORGANIC_LIVE_URL para rodar' }, () => {
  it('1. Live connection: A2Max blog never shows articles from another site of the group', async () => {
    const a2maxConfig: OrganicConfig = {
      apiUrl: liveServerUrl,
      publicationId: 'a2max', // Key for A2Max publication (not yet populated in DB)
      installationKey: 'inst-a2max-poc',
      timeoutMs: 5000,
      revalidateSeconds: 60,
    };

    const client = createOrganicClient(a2maxConfig);
    const result = await client.getArticles();

    // O blog da A2Max nunca mostra matérias de outro site do grupo (ex.: Tickets)
    const tickets = await createOrganicClient({ ...a2maxConfig, publicationId: 'a2tickets360' }).getArticles();
    const ticketSlugs = new Set(tickets.articles.map((t) => t.slug));
    assert.ok(result.articles.every((x) => !ticketSlugs.has(x.slug)));
  });

  it('2. Live connection: Non-existent slug in A2Max returns null (404 NOT_FOUND)', async () => {
    const a2maxConfig: OrganicConfig = {
      apiUrl: liveServerUrl,
      publicationId: 'a2max',
      installationKey: 'inst-a2max-poc',
      timeoutMs: 5000,
      revalidateSeconds: 60,
    };

    const client = createOrganicClient(a2maxConfig);
    const article = await client.getArticleBySlug('artigo-inexistente-a2max');

    assert.equal(article, null);
  });

  it('3. Live connection: Another site of the group (A2Tickets360) returns its own published articles', async () => {
    const revistaConfig: OrganicConfig = {
      apiUrl: liveServerUrl,
      publicationId: 'a2tickets360', // Blog do A2Tickets360, que tem matérias publicadas
      installationKey: 'inst-a2tickets360-web',
      timeoutMs: 5000,
      revalidateSeconds: 60,
    };

    const client = createOrganicClient(revistaConfig);
    const result = await client.getArticles();

    assert.ok(result.total > 0);
    assert.ok(result.articles.length > 0);
    const slugs = result.articles.map((a) => a.slug);
    assert.ok(slugs.includes('como-divulgar-um-evento'));
    assert.ok(slugs.includes('o-futuro-dos-eventos-e-experiencias-ao-vivo'));
  });
});

