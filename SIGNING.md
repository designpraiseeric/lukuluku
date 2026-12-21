# Android signing

Lukuluku's APK is signed with a private release key (RSA 4096, valid to 2056), alias `lukuluku`.

- `android-keystore/lukuluku-release.jks.enc` is the keystore, encrypted (AES-256, PBKDF2 600,000 rounds).
- The repository secret `ANDROID_RELEASE_PASSWORD` decrypts it and is also the keystore and key password. Without it the APK workflow stops and nothing is released.
- The workflow checks every APK's certificate against the expected SHA-256 fingerprint before releasing.
- Keep a copy of the keystore and password somewhere safe. If either is lost, no future update can install over the app.

## The legacy bridge
Builds 1.0.14 to 1.0.35 were signed with `android-keystore/lukuluku-debug.keystore`, which is public. Each release also ships `Lukuluku-<version>-legacy.apk`, signed with that old key, so it installs over those copies. It shows a notice on every launch: save a backup, uninstall, install the new app, and open the backup there (Project › Open project…). The backup is every `lukuluku` localStorage entry; Stage restores it.
