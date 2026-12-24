import { RequestLimit } from '../adapters/odata/request-limit';

/** A request that takes until `finish` or `fail` is called. */
function request(name: string, started: string[]) {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  return {
    send: () => {
      started.push(name);
      return promise;
    },
    finish: () => {
      resolve(name);
    },
    fail: () => {
      reject(new Error(name));
    },
  };
}

/** Until everything that can go on has gone on. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

let limit: RequestLimit;
let started: string[];

beforeEach(() => {
  limit = new RequestLimit(2);
  started = [];
});

it('starts the next request only when one has ended', async () => {
  const [a, b, c, d] = [
    request('a', started),
    request('b', started),
    request('c', started),
    request('d', started),
  ];
  const results = [a, b, c, d].map((it) => limit.run(it.send));
  await settle();
  expect(started).toEqual(['a', 'b']);

  b.finish();
  await settle();
  expect(started).toEqual(['a', 'b', 'c']);

  for (const it of [a, c, d]) {
    it.finish();
  }
  expect(await Promise.all(results)).toEqual(['a', 'b', 'c', 'd']);
});

it('gives back the place of a request that failed', async () => {
  const [a, b, c] = [request('a', started), request('b', started), request('c', started)];
  const outcomes = Promise.allSettled([a, b, c].map((it) => limit.run(it.send)));

  a.fail();
  b.fail();
  c.finish();

  expect((await outcomes).map(({ status }) => status)).toEqual([
    'rejected',
    'rejected',
    'fulfilled',
  ]);
  // Both places are free again.
  void limit.run(request('d', started).send);
  void limit.run(request('e', started).send);
  void limit.run(request('f', started).send);
  await settle();
  expect(started).toEqual(['a', 'b', 'c', 'd', 'e']);
});

it('lets an urgent request go before those that wait', async () => {
  const a = request('a', started);
  for (const it of [a, request('b', started), request('c', started)]) {
    void limit.run(it.send);
  }
  void limit.run(request('urgent', started).send, true);

  a.finish();
  await settle();

  expect(started).toEqual(['a', 'b', 'urgent']);
});
