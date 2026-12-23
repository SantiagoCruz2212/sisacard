import type { SavedGames } from '../application/use-cases.js';
import express, { type Request, type RequestHandler } from 'express';
import { identityFromHeaders } from '@sisacard/contracts';
import { DomainError } from '../domain/shared.js';
import type { LootService } from '../application/loot-use-cases.js';
import type { BuyBattlePass, BuyCombo, SpinSlots, BuyItem, GetAvatar, GetLeaderboard, GetPlayerStats, GetShop, UpdateAvatar } from '../application/use-cases.js';

interface Deps {
  getStats: GetPlayerStats;
  getLeaderboard: GetLeaderboard;
  getAvatar: GetAvatar;
  updateAvatar: UpdateAvatar;
  getShop: GetShop;
  buyItem: BuyItem;
  buyPass: BuyBattlePass;
  buyCombo: BuyCombo;
  spinSlots: SpinSlots;
  savedGames: SavedGames;
  loot: LootService;
  gatewaySecret: string;
}

export function createHttpApp({ getStats, getLeaderboard, getAvatar, updateAvatar, getShop, buyItem, buyPass, buyCombo, spinSlots, savedGames, loot, gatewaySecret }: Deps) {
  const app = express();
  app.use(express.json());

  /** Exige la identidad que valida el api-gateway y traduce errores de dominio a HTTP. */
  const authed =
    (fn: (req: Request, userId: string) => unknown | Promise<unknown>): RequestHandler =>
    async (req, res) => {
      const identity = identityFromHeaders(req.headers, gatewaySecret);
      if (!identity) return void res.status(401).json({ error: 'No autorizado' });
      try {
        res.json(await fn(req, identity.id));
      } catch (e) {
        if (e instanceof DomainError) return void res.status(e.status).json({ error: e.message });
        console.error(e);
        res.status(500).json({ error: 'Error interno' });
      }
    };

  app.get('/health', (_req, res) => void res.json({ service: 'games-core', ok: true }));
  app.get('/stats/me', authed(async (_req, userId) => ({ stats: await getStats.execute(userId) })));
  app.get(
    '/leaderboard',
    authed(async (req) => ({
      entries: await getLeaderboard.execute(typeof req.query.game === 'string' ? req.query.game : undefined),
    })),
  );
  app.get('/avatar/me', authed((_req, userId) => ({ avatar: getAvatar.execute(userId) })));
  app.put('/avatar/me', authed((req, userId) => ({ avatar: updateAvatar.execute(userId, req.body) })));
  app.get('/shop/me', authed((_req, userId) => getShop.execute(userId)));
  app.post('/shop/buy', authed((req, userId) => buyItem.execute(userId, req.body?.itemId)));
  app.get('/saved/me', authed((_req, userId) => ({ games: savedGames.list(userId) })));
  app.post('/saved/delete', authed((req, userId) => savedGames.delete(userId, req.body?.id)));
  app.post('/slots/spin', authed((req, userId) => spinSlots.execute(userId, req.body?.bet)));
  app.post('/shop/combo', authed((req, userId) => buyCombo.execute(userId, req.body?.comboId)));
  app.post('/shop/pass', authed((_req, userId) => buyPass.execute(userId)));

  // --- cajas, mercado e intercambios ---
  const player = (req: Request) => identityFromHeaders(req.headers, gatewaySecret)!;
  app.get('/loot/me', authed((req) => loot.state(player(req))));
  app.get('/loot/equipped', authed(() => ({ equipped: loot.equipped() })));
  app.post('/loot/buy', authed((req) => loot.buy(player(req), req.body ?? {})));
  app.post('/loot/pack', authed((req) => loot.buyPack(player(req), req.body?.packId)));
  app.post('/loot/open', authed((req) => loot.open(player(req), req.body?.caseId)));
  app.post('/loot/kit', authed((req) => loot.claimKit(player(req))));
  app.post('/loot/equip', authed((req) => loot.equip(player(req), req.body?.itemId ?? null)));
  app.get('/market', authed(() => loot.market()));
  app.post('/market/sell', authed((req) => loot.sell(player(req), req.body?.itemId, req.body?.price)));
  app.post('/market/cancel', authed((req) => loot.cancelListing(player(req), req.body?.listingId)));
  app.post('/market/buy', authed((req) => loot.buyListing(player(req), req.body?.listingId)));
  app.get('/trades', authed((req) => loot.tradeBoard(player(req))));
  app.get('/trades/inventory/:userId', authed((req) => loot.inventoryOf(String(req.params.userId))));
  app.post('/trades', authed((req) => loot.offer(player(req), req.body ?? {})));
  app.post('/trades/:id', authed((req) => loot.respond(player(req), String(req.params.id), req.body?.action)));

  return app;
}
