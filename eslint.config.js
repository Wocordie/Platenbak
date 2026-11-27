import js from '@eslint/js'
import prettierConfig from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**'] },
  { files: ['**/*.{ts,tsx}'], extends: [...tseslint.configs.recommended] },
  { files: ['**/*.{js,mjs,cjs}'], ...js.configs.recommended },
  prettierConfig,
)
