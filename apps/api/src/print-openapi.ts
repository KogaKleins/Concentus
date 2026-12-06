import { administrationPaths } from './administration/contracts.js';
import { openApi } from './health-contract.js';
import { identityPaths } from './identity/contracts.js';

console.log(
  JSON.stringify(
    { ...openApi, paths: { ...openApi.paths, ...identityPaths, ...administrationPaths } },
    null,
    2,
  ),
);
