import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { trustCaddyOnly } from '../src/trustProxy';

describe('trustCaddyOnly', () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        app = Fastify({ trustProxy: trustCaddyOnly });
        app.get('/ip', async (request) => ({ ip: request.ip }));
        await app.ready();
    });

    afterEach(async () => {
        await app.close();
    });

    /** A request as Caddy forwards it: from Caddy, with the client in X-Forwarded-For. */
    async function ipSeen(forwardedFor: string) {
        const response = await app.inject({
            method: 'GET',
            url: '/ip',
            remoteAddress: '172.18.0.2',
            headers: { 'x-forwarded-for': forwardedFor },
        });
        return response.json().ip;
    }

    it('sees the client Caddy forwarded, not Caddy', async () => {
        expect(await ipSeen('203.0.113.1')).toBe('203.0.113.1');
    });

    it('ignores an X-Forwarded-For the client sent itself', async () => {
        // Caddy appends the real client; a forged entry before it is not trusted
        expect(await ipSeen('198.51.100.99, 203.0.113.1')).toBe('203.0.113.1');
    });
});
