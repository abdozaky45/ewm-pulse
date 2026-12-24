export default async function tearDown(): Promise<void> {
  await Promise.all((globalThis.integrationContainers ?? []).map((container) => container.stop()));
}
