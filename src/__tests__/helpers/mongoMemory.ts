import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Parallel Jest workers can be handed the same free port before mongod binds it
 * ("Port … already in use"); retry with a fresh port instead of failing the whole file.
 */
export const startMongo = async (attempts = 3): Promise<MongoMemoryServer> => {
  try {
    return await MongoMemoryServer.create();
  } catch (err) {
    if (attempts <= 1 || !(err instanceof Error) || !err.message.includes('already in use')) throw err;
    return startMongo(attempts - 1);
  }
};
