/**
 * @type {import('electron-builder').Configuration}
 */
module.exports = {
  appId: 'com.dutchie.monitor',
  productName: 'Dutchie Monitor',
  copyright: 'Copyright © 2025',
  directories: {
    output: 'release',
    buildResources: 'assets',
  },
  files: [
    'dist-electron/**/*',
    'out/**/*',
    'package.json',
  ],
  extraMetadata: {
    main: 'dist-electron/main.js',
  },
  // Rebuild native modules (better-sqlite3) against Electron's Node.js
  npmRebuild: true,
  win: {
    target: [{ target: 'nsis', arch: ['x64'] }],
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Dutchie Monitor',
  },
  mac: {
    target: [{ target: 'dmg', arch: ['x64', 'arm64'] }],
    category: 'public.app-category.business',
  },
}
