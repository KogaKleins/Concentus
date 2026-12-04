import { randomUUID } from 'node:crypto';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

export function postgresFixture(purpose: 'identity' | 'migrations') {
  const id = randomUUID();
  const component = `postgres-${purpose}`;
  return new PostgreSqlContainer('postgres:17.12-bookworm')
    .withName(`concentus-test-${id}-${component}`)
    .withLabels({
      'io.github.kogakleins.concentus.environment': 'test',
      'io.github.kogakleins.concentus.component': component,
      'io.github.kogakleins.concentus.lifecycle': 'temporary',
      'io.github.kogakleins.concentus.run-id': id,
    })
    .withTmpFs({ '/var/lib/postgresql/data': 'rw' });
}
