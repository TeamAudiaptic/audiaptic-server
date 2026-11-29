import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { timeRoute } from '../src/routes/time.route';

/** Set up like index.ts. */
async function buildApp() {
    const app = Fastify();
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
    app.decorateRequest('serverTimestamp', 0);
    app.addHook('onRequest', async (request) => {
        request.serverTimestamp = Date.now();
    });
    await app.register(timeRoute, { prefix: '/api' });
    await app.ready();
    return app;
}

describe('GET /api/time', () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        app = await buildApp();
    });

    afterEach(async () => {
        await app.close();
    });

    it('serves the server time, uncached', async () => {
        const before = Date.now();
        const response = await app.inject({ method: 'GET', url: '/api/time' });
        expect(response.statusCode).toBe(200);
        expect(response.headers['cache-control']).toBe('no-store');
        const { serverTimestamp } = response.json();
        expect(serverTimestamp).toBeGreaterThanOrEqual(before);
        expect(serverTimestamp).toBeLessThanOrEqual(Date.now());
    });

    it('is not rate limited, even for many requests from one address', async () => {
        for (let i = 0; i < 200; i += 1) {
            const response = await app.inject({ method: 'GET', url: '/api/time', remoteAddress: '203.0.113.1' });
            expect(response.statusCode).toBe(200);
        }
    });
});
