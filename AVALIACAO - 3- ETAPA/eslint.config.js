const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  {
    ignores: [
      'scripts/**', 'src/hooks/**', 'src/constants/**', 'src/global.css',
      'src/components/animated-icon*', 'src/components/app-tabs*', 'src/components/web-badge.tsx',
      'src/components/hint-row.tsx', 'src/components/external-link.tsx',
      'src/components/themed-*.tsx', 'src/components/ui/**',
    ],
  },
  ...expoConfig,
];
