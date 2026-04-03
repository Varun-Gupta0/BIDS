const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

// Use process.cwd() for Windows ESM compatibility and consistent project root.
const projectRoot = '.';
const config = getDefaultConfig(projectRoot);

module.exports = withNativeWind(config, { input: path.join(projectRoot, 'global.css') });
