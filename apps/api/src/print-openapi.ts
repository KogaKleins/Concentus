import { openApi } from './health-contract.js';
import { identityPaths } from './identity/contracts.js';

console.log(JSON.stringify({ ...openApi, paths: { ...openApi.paths, ...identityPaths } }, null, 2));
