<div dir="rtl">

# محمّل مكتبة الإعلانات

إضافة متصفح مجانية لمكتبة إعلانات ميتا. بتنزّل صور وفيديوهات الإعلانات، وبتوريك كل إعلان شغال بقاله كام يوم، وإيه اتغيّر عند المنافس من آخر زيارة ليك.

تطوير **حازم** · [hazem2294.space](https://hazem2294.space/)

### [⬇️ نزّل آخر نسخة](https://github.com/hazem2294/meta-ad-library-downloader/releases/latest)

![شريط الإضافة تحت صفحة مكتبة الإعلانات](docs/bar.png)

## بتعمل إيه

- **تنزيل:** صور وفيديو أي إعلان بدوسة، أو كل الإعلانات اللي ظهرت في الصفحة مرة واحدة.
- **مدة الإعلان:** على كل إعلان عدد أيام تشغيله. الأصفر معناه إنه شغال من 30 يوم أو أكتر.
- **إيه اتغيّر:** من تاني زيارة لصفحة المعلن، بتشوف الإعلانات الجديدة، واللي وقفت، والأسعار والعروض اللي ظهرت.
- **تحليل المعلن:** بدأ إعلاناته امتى، والأسعار المكتوبة، وبيبيع بإيه، والأفكار المتكررة، والإعلانات رايحة لأنهي لاندنج. دوس على أي سطر وتشوف إعلاناته.
- **مقارنة المنافسين:** جدول واحد لكل المعلنين اللي فتحت صفحتهم.
- **تصدير شيت:** ملف CSV يتفتح في Google Sheets أو Excel.

![شريط الإضافة على كل إعلان](docs/ad.png)

## التسطيب (دقيقتين)

الإضافة مش على Chrome Web Store، فبتتسطّب يدوي من الكمبيوتر:

1. افتح [صفحة آخر نسخة](https://github.com/hazem2294/meta-ad-library-downloader/releases/latest)، ونزّل ملف الـ zip اللي تحت **Assets**.
2. فك الضغط، وحط الفولدر في مكان ثابت. لو نقلته أو مسحته بعد كده، الإضافة هتقف.
3. افتح صفحة الإضافات:
   - كروم: `chrome://extensions`
   - إيدج: `edge://extensions`
4. شغّل **Developer mode**.
5. دوس **Load unpacked**، واختار الفولدر اللي فيه `manifest.json`.
6. افتح [مكتبة الإعلانات](https://www.facebook.com/ads/library/)، ودوّر على أي معلن. الشريط هيظهر تحت.

## بتستخدمها إزاي

1. افتح صفحة المعلن في المكتبة، وانزل فيها. الإضافة بتشوف الإعلانات اللي اتحمّلت قدامك بس.
2. استخدم الأزرار اللي فوق كل إعلان، أو الشريط اللي تحت للكل.
3. الملفات بتنزل في فولدر `MetaAdLibrary` جوه التنزيلات.
4. ارجع لنفس المعلن بعد كام يوم، ودوس «إيه اتغيّر».

## التحديث

1. من أيقونة الإضافة، افتح «قارن المنافسين» ودوس «احفظ نسخة». كده ذاكرة المنافسين في أمان.
2. حط ملفات النسخة الجديدة مكان القديمة في نفس الفولدر.
3. دوس Reload على الإضافة. ماتدوسش Remove، لأنه بيمسح الذاكرة.

## الخصوصية

- كل حاجة بتتحفظ على جهازك. مفيش سيرفر، والإضافة مابتبعتش داتا لأي حد.
- بتشتغل على صفحات مكتبة الإعلانات بس.
- صلاحية `downloads` لتنزيل الملفات، و`storage` لذاكرة المنافسين، والوصول لـ `fbcdn.net` و`fbsbx.com` لأن ميتا مخزّنة الصور والفيديوهات هناك.

## حدود معروفة

- الأسعار والعروض بتتقري من نص الإعلان، مش من جوه الصورة أو الفيديو.
- مدة التشغيل مش دليل لوحدها إن الإعلان كسبان.
- فيسبوك بيغيّر صفحاته كل شوية. لو حاجة وقفت، [افتح Issue](https://github.com/hazem2294/meta-ad-library-downloader/issues).
- حقوق الإعلانات لأصحابها. استخدمها للدراسة، وماتنشرش كرياتيف حد تاني على إنه بتاعك.
- الإضافة مستقلة، ومش تابعة لشركة Meta.

## الأصل

الإضافة مبنية على نسخة أقدم اسمها Meta Library Downloader 2.4.0، وصلتني من غير اسم صاحبها. لو إنت صاحبها، افتح Issue وهضيف اسمك.

</div>

---

## English

**Meta Ad Library Downloader** is a free Chrome / Edge extension for the Facebook (Meta) Ad Library. Developed by **Hazem** · [hazem2294.space](https://hazem2294.space/). The interface is in Egyptian Arabic.

- Download the images and videos of one ad, or of every ad loaded on the page.
- See how many days each ad has been running. Yellow means active for 30+ days.
- See what changed since your last visit to an advertiser: new ads, stopped ads, new prices and offers.
- Analyze an advertiser: launch dates, written prices, offers, repeated ideas, landing pages.
- Compare saved competitors in one table, and export ads to CSV.

**Install:** download the zip from the [latest release](https://github.com/hazem2294/meta-ad-library-downloader/releases/latest) → unzip it → open `chrome://extensions` or `edge://extensions` → enable **Developer mode** → **Load unpacked** → pick the folder with `manifest.json` → open the [Ad Library](https://www.facebook.com/ads/library/).

**Privacy:** everything stays in your browser. No server, no tracking. It runs only on Ad Library pages.

Built on an older extension, Meta Library Downloader 2.4.0, which came without an author name. If it is yours, open an issue and you will be credited.

Not affiliated with or endorsed by Meta.
