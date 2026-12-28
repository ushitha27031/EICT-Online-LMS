#!/bin/bash
set -euo pipefail
dir=build/Payload/EICTTeacher.app
mkdir -p "$dir" build/Brand.xcassets/AppIcon.appiconset
cp ios/Info.plist "$dir/Info.plist"
cp app/icon-512.png "$dir/Logo.png"
sips -s format jpeg -z 1024 1024 app/icon-512.png --out build/brand.jpg
sips -s format png build/brand.jpg --out build/Brand.xcassets/AppIcon.appiconset/Icon.png
echo '{"images":[{"filename":"Icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > build/Brand.xcassets/AppIcon.appiconset/Contents.json
xcrun actool build/Brand.xcassets --compile "$dir" --platform iphoneos --minimum-deployment-target 16.0 --target-device iphone --app-icon AppIcon --output-partial-info-plist build/icons.plist
/usr/libexec/PlistBuddy -c 'Merge build/icons.plist' "$dir/Info.plist"
xcrun --sdk iphoneos swiftc -parse-as-library -swift-version 5 -O -whole-module-optimization -target arm64-apple-ios16.0 -sdk "$(xcrun --sdk iphoneos --show-sdk-path)" ios/*.swift -o "$dir/EICTTeacher"
plutil -lint "$dir/Info.plist"
xcrun lipo "$dir/EICTTeacher" -verify_arch arm64
codesign --force --sign - "$dir"
codesign --verify --strict "$dir"
cd build
zip -qr EICT-Teacher.ipa Payload
unzip -t EICT-Teacher.ipa
