import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { APITime, type APITimeResponse200 } from '../api-schemas/time.api.schema';

/**
 * GET /api/time needs no login, so Max and the app can sync their clocks to
 * it.
 *
 * It has no rate limit. A limit would be per IP address, and at a venue every
 * phone on the Wi-Fi can share one public address, so it couldn't tell an
 * audience from a flood: it would have to be sized for the largest audience,
 * and a larger one would be cut off. A phone that can't sync pauses its timed
 * effects, so that failure would stop part of the show. The route is cheap
 * (no database or disk), and clients are polite: a sync is 3 to 6 sequential
 * requests every 60 s, retried every 10 s on failure. Flood protection, if
 * needed, belongs at the edge (Caddy or the network), for the whole server.
 */
export async function timeRoute(fastify: FastifyInstance) {
    const app = fastify.withTypeProvider<ZodTypeProvider>();

    app.route({
        method: 'GET',
        url: '/time',
        schema: APITime.route,
        handler: async (request, reply) => {
            const response: APITimeResponse200 = {
                serverTimestamp: request.serverTimestamp,
            };
            return reply.header('Cache-Control', 'no-store').status(200).send(response);
        },
    });
}
