import { react } from '@konnectere/eslint-config';

export default [
  { ignores: ['dist', 'coverage', 'storybook-static', 'node_modules'] },
  ...react,
  {
    files: ['scripts/**/*.mjs', '*.config.{js,ts}', '.storybook/**'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
    rules: { 'no-console': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
          message: 'Colores hardcodeados prohibidos: usar tokens semánticos (--knx-color-*).',
        },
      ],
    },
  },
  {
    files: ['src/theme/brands.ts', 'src/**/*.test.{ts,tsx}', 'src/**/*.stories.tsx'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // Las stories usan hooks dentro de `render` (patrón estándar de Storybook).
    files: ['src/**/*.stories.tsx'],
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
];
