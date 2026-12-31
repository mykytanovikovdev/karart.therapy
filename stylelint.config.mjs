/** @type {import('stylelint').Config} */
const config = {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    // CSS modules: a selector outside of the module.
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
    // CSS module classes are read as object keys, so they are camelCase.
    'selector-class-pattern': [
      '^[a-z][a-zA-Z0-9]*$',
      { message: (selector) => `Expected "${selector}" to be camelCase` },
    ],
  },
  overrides: [
    {
      files: ['src/app/(payload)/custom.scss'],
      // Names that Payload has given.
      rules: { 'selector-class-pattern': null, 'selector-id-pattern': null },
    },
  ],
}

export default config
