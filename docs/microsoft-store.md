# Publish Dev Hub to the Microsoft Store

Dev Hub can be packaged as an **AppX** (MSIX) package for Microsoft Store submission.

## Prerequisites

1. A [Microsoft Partner Center](https://partner.microsoft.com/dashboard) developer account
2. Windows 10/11 with the Windows 10/11 SDK (usually installed with Visual Studio)
3. This repository built with Node.js 18+

## One-time Partner Center setup

1. In Partner Center, create a new **MSIX or PWA app** (or Windows app) and reserve the name **Dev Hub** (or your preferred Store name).
2. Open the app → **Product identity**.
3. Copy these values into `store.env` (start from `store.env.example`):

| Partner Center field | `store.env` key |
| --- | --- |
| Package/Identity/Name | `APPX_IDENTITY_NAME` |
| Package/Identity/Publisher | `APPX_PUBLISHER` |
| Package/Properties/PublisherDisplayName | `APPX_PUBLISHER_DISPLAY_NAME` |

4. Set `APPX_APPLICATION_ID` to a short alphanumeric id such as `DevHub` (no spaces).

Example:

```env
APPX_IDENTITY_NAME=LucilvioLima.DevHub
APPX_PUBLISHER=CN=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
APPX_PUBLISHER_DISPLAY_NAME=Lucilvio Lima
APPX_APPLICATION_ID=DevHub
```

`store.env` is gitignored — never commit your publisher CN.

## Build the Store package

```bash
npm install
copy store.env.example store.env   # then edit store.env
npm run dist:store
```

Output (unsigned, ready for Partner Center):

```text
release/Dev Hub-1.0.0-store.appx
```

Do **not** code-sign this package yourself for Store upload. Microsoft signs it during certification.

## Submit to the Store

1. Partner Center → your app → **Start a submission** (or update an existing one).
2. Upload `release/Dev Hub-*.appx` under **Packages**.
3. Complete Store listing fields:
   - Description, screenshots (see `docs/screenshots/`)
   - Age ratings
   - Privacy policy URL (required if the app uses a network / account features)
   - Pricing & availability
4. Submit for certification (often 1–3 business days).

## Local testing (optional)

Unsigned Store packages are intended for upload. For local sideloading tests you typically need Developer Mode and/or a signed package.

```powershell
# Developer Mode enabled:
Add-AppxPackage -Path ".\release\Dev Hub-1.0.0-store.appx"
```

To remove:

```powershell
Get-AppxPackage *DevHub* | Remove-AppxPackage
```

## Assets

Store tile / splash images live in `build-resources/appx/` and are generated from `assets/icon.png`. Replace those PNGs if you want custom Store artwork.

## Notes for Electron / Desktop Bridge apps

- The package requests `runFullTrust` and `internetClient` so Git, terminals, and Azure DevOps API calls work.
- Store auto-update is handled by the Microsoft Store (not `electron-updater`).
- Desktop (NSIS / portable) builds remain available via `npm run dist` for non-Store distribution.
