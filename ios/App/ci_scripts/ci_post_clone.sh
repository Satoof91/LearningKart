#!/bin/sh
# Xcode Cloud runs this right after cloning, before it resolves the Swift packages and builds.
# The game (www/), the Capacitor plugins (node_modules/) and the copied web files (App/public) are not in git,
# so they are made here, the same way as `npm run ios` does on a Mac.
set -e
cd "$CI_PRIMARY_REPOSITORY_PATH"

# a store build: the full game stays behind the purchase (never the test build that opens everything)
unset LK_TEST_UNLOCK

# Node (Homebrew is installed on the Xcode Cloud machines)
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
command -v node >/dev/null 2>&1 || brew install node
node -v

npm ci
npm run build
if grep -q 'window.LK_TEST_UNLOCK=true' www/index.html; then
  echo 'TEST BUILD (everything unlocked): refusing to build for TestFlight or the App Store'
  exit 1
fi
npx cap sync ios

# Xcode Cloud builds with automatic package resolution off: write Package.resolved now
cd ios/App
xcodebuild -resolvePackageDependencies -project App.xcodeproj -scheme App
