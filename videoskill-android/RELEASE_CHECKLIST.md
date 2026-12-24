# VideoSkill Studio — Official Release & Real-Device Testing Guide
> **អ្នកបង្កើត:** ថុង ចំរើន · `098676781`  
> **កំណែបច្ចុប្បន្ន:** `v1.2.1 (Build 6)` · Package: `kh.videoskill.studio` · `minSdk 24` (Android 7.0+) · `targetSdk 35` (Android 15)

---

## 1. ឯកសារ Distribution & Checksum
- **Android APK:** `/home/antigravity/VideoSkill-Studio.apk` (3.2 MB)
- **Web Download Copy:** `/home/antigravity/videoskill-studio/static/downloads/VideoSkill-Studio.apk`
- **SHA-256 File:** `/home/antigravity/VideoSkill-Studio.apk.sha256`
- **Update Manifest:** `/home/antigravity/videoskill-studio/static/downloads/version.json`
- **Signing Verification:** `zipalign -c 4` PASS · APK Signature Scheme **v2 & v3** verified (`apksigner verify --verbose`).

> **សុវត្ថិភាព Keystore (សំខាន់បំផុត!):**
> 1. **កុំ** Upload ឯកសារ `videoskill-release.keystore` ឬ `keystore.env` ទៅ GitHub / Public! (បានការពាររួចក្នុង `.gitignore`)។
> 2. **Backup** ឯកសារ `videoskill-release.keystore` ទុកកន្លែងសុវត្ថិភាព (Google Drive ឯកជន / USB) — បើបាត់ Keystore អ្នកនឹងមិនអាច Update ជាន់លើ App ចាស់បានទេ។
> 3. មុនចែកចាយជាផ្លូវការ សូម Copy `keystore.env.example` → `keystore.env` ហើយប្ដូរទៅប្រើ Password ផ្ទាល់ខ្លួនខ្លាំង (`VS_STORE_PASS` / `VS_KEY_PASS`) រួចដំណើរការ `./build_apk.sh`។

---

## 2. របៀបបញ្ចេញ Update ស្វ័យប្រវត្តិ (4G/5G Online)
1. ដំឡើង `android:versionCode` (+1) និង `android:versionName` ក្នុង `AndroidManifest.xml` (និង `assets/www/index.html` / `app.js`).
2. ដំណើរការ `./build_apk.sh` ដើម្បី Build & Sign APK ថ្មី + SHA-256។
3. Upload ឯកសារទាំង 2 ទៅកាន់ Hosting ដែលមាន **HTTPS** (ឧ. **GitHub Releases**, **Cloudflare R2**, ឬ **Google Cloud Run**):
   - `VideoSkill-Studio.apk`
   - `version.json` (កែ `version_code`, `version_name`, `apk_url` ទៅ Link HTTPS ពិត, និង `changelog_km`)
4. ក្នុង **Android App → Update / កំណត់ → Update Server / version.json URL** ដាក់ Link `https://.../version.json`។ ពេលអ្នកបើក App វានឹងពិនិត្យ និងលោតសញ្ញា Update ស្វ័យប្រវត្តិ!

---

## 3. បញ្ជីតេស្តពិតលើទូរសព្ទ Android (Real-Device QA Checklist)
- [ ] **Install / Upgrade:** ដំឡើង `VideoSkill-Studio.apk` (`v1.2.1`) លើ Android 7.0 – 15 (និងតេស្តដំឡើងជាន់លើកំណែចាស់ ដើម្បីធានាមិនបាត់ Skills)។
- [ ] **Offline Khmer Font:** បើក **Airplane Mode** ហើយបើក App → ពិនិត្យអក្សរខ្មែរ (`NotoSansKhmer-Variable.ttf`) លើ Title, Blueprint, Prompts, `SKILL.md` ថាស្អាតច្បាស់ គ្មានជាន់ស្រៈ/ជើង។
- [ ] **Video Picker:** ចូល Tab **បំបែក → វីដេអូក្នុងទូរសព្ទ** → ចុចលើប្រអប់ → រើស `.mp4`/`.mov` → ពិនិត្យថាទាញ Keyframes, Duration, Ratio & Palette បានត្រឹមត្រូវ។
- [ ] **Direct Share Video (`video/*`):** បើក **Gallery** ឬ **Telegram** → ចុច **Share → VideoSkill Studio** លើវីដេអូ → ពិនិត្យថា App បើក និងបង្ហាញ Keyframes ភ្លាមៗ។
- [ ] **Share Social Link (`text/plain`):** បើក **TikTok / YouTube / Facebook** → **Share → VideoSkill Studio** → ពិនិត្យថា Link ត្រូវបានបំពេញស្វ័យប្រវត្តិ។
- [ ] **Export `.SRT` → CapCut:** បង្កើត Script វីដេអូថ្មី → ចុច **`Export .SRT (CapCut)`** → បើក CapCut → **Text → Captions → Import `.srt`** ពី `Downloads/VideoSkill/`។
- [ ] **Gemini API Key & Voiceover TTS:** ក្នុង **កំណត់** ចុច **`យក Key ឥតគិតថ្លៃ`** → **`Paste Key`** → **`តេស្ត Key`** → ចុច **`🔊 ស្ដាប់ Voiceover`** និង **`🎙️ បង្កើតសម្លេង AI (.wav)`**។
- [ ] **AI Video Launchers:** ចុច **`Veo / Flow ↗`**, **`Kling ↗`**, **`Runway ↗`** → ពិនិត្យថា Prompt ត្រូវបាន Copy និងបើក Browser ត្រឹមត្រូវ។
- [ ] **Backup & Restore:** ក្នុង **កំណត់** ចុច **`Backup (.json)`** → បញ្ជាក់មានឯកសារក្នុង `Downloads/VideoSkill/` → តេស្ត **`Restore`** ចូលវិញ។
- [ ] **In-App Update:** ចុចប៊ូតុង **`Update`** ខាងលើ → **`សាកល្បងសញ្ញា Update`** → បញ្ជាក់លោត Red Dot, Banner, និង Modal; បន្ទាប់មកតេស្តជាមួយ `version.json` ពិត (ដោនឡូតតាម `DownloadManager` ហើយលោតផ្ទាំង Install)។

---

## 4. កំណត់ចំណាំសុវត្ថិភាព មុនដាក់ Google Play Store (`.aab`)
- បច្ចុប្បន្ន APK នេះត្រូវបានរៀបចំសម្រាប់ **Direct APK Sideload Distribution** (ដំឡើងផ្ទាល់លើទូរសព្ទ Android 7.0 – 15)។
- បើចង់បង្ហោះឡើង **Google Play Store** នៅថ្ងៃក្រោយ ត្រូវរៀបចំបន្ថែម៖
  1. បំប្លែង Project ទៅ **Gradle Android App Bundle (`.aab`)**។
  2. ប្ដូរពី `file://` WebView (`allowUniversalAccessFromFileURLs`) ទៅ **`androidx.webkit.WebViewAssetLoader`** (`https://appassets.androidplatform.net/...`) និងបិទ `usesCleartextTraffic="true"` (ប្រើ HTTPS សុទ្ធ)។
  3. បង្កើតទំព័រ **Privacy Policy URL** (បញ្ជាក់ថាទិន្នន័យ Skills/API Key រក្សាទុកលើឧបករណ៍អ្នកប្រើផ្ទាល់)។
  4. **iPhone (iOS):** Host Web App (`videoskill-studio`) លើ HTTPS → អ្នកប្រើ iPhone បើកតាម **Safari → Share → Add to Home Screen** (`manifest.json` រួចរាល់!)។
