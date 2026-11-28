import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

const webRoot = fileURLToPath(new URL('../web/', import.meta.url));
const webAlias = /^@cabal-gt\/web(?:\/|$)/;
const noWebImports = {
  meta: {
    messages: { boundary: 'Keep the API independent of the web app.' },
  },
  create(context) {
    function checkSource(node) {
      const source = node.source;
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        return;
      }

      const specifier = source.value;
      if (webAlias.test(specifier)) {
        context.report({ node: source, messageId: 'boundary' });
      } else if (specifier.startsWith('.') || isAbsolute(specifier)) {
        const target = resolve(dirname(context.filename), specifier);
        const fromWebRoot = relative(webRoot, target);
        if (
          fromWebRoot !== '..' &&
          !fromWebRoot.startsWith(`..${sep}`) &&
          !isAbsolute(fromWebRoot)
        ) {
          context.report({ node: source, messageId: 'boundary' });
        }
      }
    }

    return {
      ImportDeclaration: checkSource,
      ExportNamedDeclaration: checkSource,
      ExportAllDeclaration: checkSource,
      ImportExpression: checkSource,
      TSImportType: checkSource,
    };
  },
};

const http = { regex: '^hono(?:/|$)|(?:^|/)middleware(?:/|$)|\\.routes(?:\\.[cm]?tsx?)?$', message: 'Keep HTTP dependencies out of services and repositories.' };
const persistence = { regex: '^(?:pg|drizzle-orm)(?:/|$)|(?:^|/)infrastructure(?:/|$)', message: 'Access persistence through a repository.' };
const repositories = { regex: '\\.repository(?:\\.[cm]?tsx?)?$', message: 'Call a service from a route instead of reaching into its repository.' };
const services = { regex: '\\.service(?:\\.[cm]?tsx?)?$', message: 'Keep repositories independent of business services.' };

function restrictImports(...patterns) {
  return { 'no-restricted-imports': ['error', { patterns }] };
}

export default tseslint.config(
  { ignores: ['.wrangler/**', 'dist/**', 'coverage/**', 'worker-configuration.d.ts'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,mjs}'],
    plugins: { architecture: { rules: { 'no-web-imports': noWebImports } } },
    rules: { 'architecture/no-web-imports': 'error' },
  },
  { files: ['src/**/*.routes.ts'], rules: restrictImports(persistence, repositories) },
  { files: ['src/**/*.service.ts'], rules: restrictImports(http, persistence) },
  { files: ['src/**/*.repository.ts'], rules: restrictImports(http, services) },
  { files: ['src/infrastructure/**/*.ts'], rules: restrictImports(http, services, repositories) },
);
