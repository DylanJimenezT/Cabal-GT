import { fileURLToPath, URL } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const apiRoot = fileURLToPath(new URL('../../', import.meta.url));
const eslint = new ESLint({ cwd: apiRoot });
const filePath = 'src/modules/health/probe.service.ts';

describe('ESLint architecture boundaries', () => {
  it.each([
    "import '../../../../web/src/internal';",
    "export { shared } from '../../../../web/src/internal';",
    "export * from '../../../../web/src/internal';",
    "void import('@cabal-gt/web/shared');",
    "export type Shared = import('../../../../web/src/internal').Shared;",
  ])('rejects dependencies on the web app (%s)', async (source) => {
    const [result] = await eslint.lintText(source, { filePath });

    expect(result?.messages).toEqual([
      expect.objectContaining({ ruleId: 'architecture/no-web-imports' }),
    ]);
  });

  it('permits services to import their repositories', async () => {
    const [result] = await eslint.lintText("import './probe.repository';", { filePath });

    expect(result?.messages).toEqual([]);
  });
});
