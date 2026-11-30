# AWS SSO Auto Login Browser Extension

Extension that automatically clicks through the AWS SSO approval pages during
`aws sso login` and closes the tab when login is done.

It handles:

- the device-code flow (`device.sso.<region>.amazonaws.com`, `*.awsapps.com/start`)
- the `Allow access` consent page, including the `*.signin.aws` login domain
- the AWS CLI's local callback page (`http://127.0.0.1:<port>/oauth/callback`),
  which is closed once it reports success

## Demo

[Watch the video](https://youtu.be/xYQ1Sbu83J4)

## Installing

### Chrome

1. Clone this repository
2. Type `chrome://extensions` in Google Chrome
3. Enable `Developer mode`
4. Click `Load unpacked`
5. Select the folder of this repository

### Firefox (128+)

The Firefox build shares the Chrome sources and only swaps the manifest. It
needs `jq`.

1. Run `./scripts/build-firefox.sh`
2. Type `about:debugging#/runtime/this-firefox` in Firefox
3. Click `Load Temporary Add-on…`
4. Select `dist/firefox/manifest.json`

Temporary add-ons are removed when Firefox restarts. To install permanently,
run `./scripts/build-firefox.sh --zip` and sign `dist/firefox.zip` through
[addons.mozilla.org](https://addons.mozilla.org/developers/) as an unlisted add-on.

If logins are not approved in Firefox, check that the site permissions are
allowed under `about:addons` → the extension → `Permissions`.
