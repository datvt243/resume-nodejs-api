import { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';

describe('startMongo', () => {
  afterEach(() => jest.restoreAllMocks());

  it('retries when another worker took the port, and returns the started server', async () => {
    const server = {} as MongoMemoryServer;
    const create = jest.spyOn(MongoMemoryServer, 'create').mockRejectedValueOnce(new Error('Port "57247" already in use')).mockResolvedValueOnce(server);

    await expect(startMongo()).resolves.toBe(server);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('rethrows any other error at once, and a port clash after the last attempt', async () => {
    const create = jest.spyOn(MongoMemoryServer, 'create').mockRejectedValue(new Error('spawn failed'));
    await expect(startMongo()).rejects.toThrow('spawn failed');
    expect(create).toHaveBeenCalledTimes(1);

    create.mockReset().mockRejectedValue(new Error('Port "1" already in use'));
    await expect(startMongo()).rejects.toThrow('already in use');
    expect(create).toHaveBeenCalledTimes(3);
  });
});
