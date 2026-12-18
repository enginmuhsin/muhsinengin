// Maket İstanbul'un Android paketini (Play Store için) üretir.
// GitHub Actions'ta çalışır: node uygulama/maket-istanbul/android-paket.mjs <hedef-klasör>
// Sitedeki uygulama tanımını (istanbul.webmanifest) okur, Trusted Web Activity projesi kurar.
// İmzalama bu betikte yapılmaz; iş akışı ayrıca imzalar.
import { readFile } from 'node:fs/promises';
import { TwaManifest, TwaGenerator, ConsoleLog } from '@bubblewrap/core';

const ayar = JSON.parse(await readFile(new URL('./ayar.json', import.meta.url), 'utf8'));
const tanim = JSON.parse(await readFile(new URL('../../dron-ucus/istanbul.webmanifest', import.meta.url), 'utf8'));
const hedef = process.argv[2] || 'android-proje';

const taslak = TwaManifest.fromWebManifestJson(new URL(ayar.tanimAdresi), tanim).toJson();
const koyu = tanim.background_color;
const m = new TwaManifest({
  ...taslak,
  packageId: ayar.paketAdi,
  launcherName: ayar.ekranAdi,
  appVersionCode: ayar.surumKodu,
  appVersion: ayar.surumAdi,
  appVersionName: ayar.surumAdi,
  themeColorDark: tanim.theme_color,
  navigationColor: koyu,
  navigationColorDark: koyu,
  navigationDividerColor: koyu,
  navigationDividerColorDark: koyu,
  fallbackType: 'customtabs',
  enableNotifications: false,
  enableSiteSettingsShortcut: false,
  signingKey: { path: './anahtar.keystore', alias: 'maket' },
});
const hata = m.validate();
if (hata) { console.error('Uygulama tanımı hatalı:', hata); process.exit(1); }
console.log('Paket:', m.packageId, '· açılış:', m.host + m.startUrl, '· sürüm', m.appVersionName);
await new TwaGenerator().createTwaProject(hedef, m, new ConsoleLog('android-paket'));
await m.saveToFile(`${hedef}/twa-manifest.json`);
