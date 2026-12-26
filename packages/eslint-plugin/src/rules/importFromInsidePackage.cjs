'use strict';

const INSIDE = /(?:^|\/node_modules\/)(@eavfw\/[^/]+)\/(.+)$/;

/** What a package means to share beside its root is not in `src`. */
function readInside(path) {
  const [, name, rest] = INSIDE.exec(path) ?? [];
  if (!name) return null;
  if (name === '@eavfw/core') return rest === 'kit' || rest === 'package.json' ? null : name;
  return rest === 'src' || rest.startsWith('src/') ? name : null;
}

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Import from the root of an @eavfw package, not from a file inside it' },
    schema: [],
    messages: {
      inside:
        "Import from {{roots}}, not from '{{path}}'. Files inside the package can move in any version. If what you need is not exported, say so, and do not copy it.",
    },
  },
  create(context) {
    const check = (source) => {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') return;
      const name = readInside(source.value);
      if (!name) return;
      const roots = name === '@eavfw/core' ? "'@eavfw/core' or '@eavfw/core/kit'" : `'${name}'`;
      context.report({ node: source, messageId: 'inside', data: { roots, path: source.value } });
    };
    return {
      ImportDeclaration: ({ source }) => check(source),
      ExportNamedDeclaration: ({ source }) => check(source),
      ExportAllDeclaration: ({ source }) => check(source),
      ImportExpression: ({ source }) => check(source),
      TSImportType: ({ source }) => check(source),
      TSExternalModuleReference: ({ expression }) => check(expression),
      CallExpression({ callee, arguments: [first] }) {
        if (callee.type === 'Identifier' && callee.name === 'require') check(first);
      },
    };
  },
};
