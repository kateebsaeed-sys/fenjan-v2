# أدوات فنجان الأطفال (tools/kidsgen)

ثلاثة سكربتات تملأ التطبيق `kids/` بالصور والقصص والأناشيد والقرآن. التطبيق يشتغل من الآن بدونها (يعرض الإيموجي مكان الصور الناقصة)، وكل ما تحمّله يظهر فيه تلقائيًا.

## التجهيز (مرة وحدة)
انقر `setup.bat`. يثبّت: playwright و pillow و requests و yt-dlp.
لتحويل الأناشيد إلى mp3 ثبّت ffmpeg (اختياري): `winget install Gyan.FFmpeg`

## 1) توليد الصور من ChatGPT: `kids_images.bat`
يستخدم نفس نافذة Chrome ونفس المشغّل (`tools/fenjan_runner.py`) اللي ولّدنا بها أغلفة الفئات.

1. شغّل `tools/start_chrome.bat` وخلّ النافذة مفتوحة (ChatGPT مسجّل دخول فيها).
2. انقر `kids_images.bat`، أو جرّب أول بصورة وحدة: `kids_images.bat --max 1`

| المجموعة | العدد | المكان |
|---|---|---|
| logo | 1 | `kids/img/logo-kids.webp` |
| buildings | 9 | `kids/img/b/<القسم>.webp` |
| stories | 49 | `kids/img/st/<القصة>-<الصفحة>.webp` |
| prophets | 14 | `kids/img/st/pr-<id>-<الصفحة>.webp` (أماكن وطبيعة فقط، بدون رسم أي نبي أو إنسان) |

- مجموعة وحدة: `kids_images.bat --group buildings`
- إعادة صورة: `kids_images.bat --only st-amana-2`
- القائمة بس: `kids_images.bat --dry`
- كل قصة في محادثة خاصة فيها، مع صورة فنجان وفنجانة كمرجع، عشان تبقى الشخصيات بنفس الشكل.
- يمشي بهدوء (دقيقة إلى دقيقتين ونص بين كل صورة)، ويوقف بنفسه إذا طلب ChatGPT التحقق أو وصل حد الصور، ويكمل من حيث وقف.
- أي قصة جديدة تضيفها في `kids/data/content.js` يطلع لها طلب صور تلقائيًا.

## 2) الصور والقصص: `fetch_open_media.bat`
| الأمر | ماذا يجلب |
|---|---|
| `fetch_open_media.bat stories --max 40` | قصص عربية مصورة من StoryWeaver |
| `fetch_open_media.bat page "<رابط قصة من أي موقع>"` | يحوّل صفحة القصة (صورها وفقراتها بالترتيب) إلى قصة في التطبيق |
| `fetch_open_media.bat web --q "قلعة نزوى" --max 10` | بحث صور في الإنترنت كله |
| `fetch_open_media.bat web --batch` | كل عمليات البحث في `sources.json` ← `image_searches` |
| `fetch_open_media.bat images` / `commons --q "…"` | Openverse و Wikimedia Commons |

## 3) القرآن والأناشيد والفيديوهات: `fetch_av.bat`
| الأمر | ماذا يحمّل |
|---|---|
| `fetch_av.bat quran` | الحصري المعلّم والمنشاوي المعلّم آية بآية للسور الـ13 في التطبيق + نص المصحف (يعمل بدون إنترنت) |
| `fetch_av.bat quran-full --reciter "العفاسي" --surahs 78-114` | سور كاملة لأي قارئ من mp3quran.net |
| `fetch_av.bat batch` | كل عمليات البحث والروابط والقنوات في `sources.json` (11 بحثًا جاهزًا: أناشيد، جزء عم مكرر، قصص أنبياء، حروف…) |
| `fetch_av.bat youtube --q "أناشيد أطفال" --max 10 --audio` | بحث يوتيوب (`--cc-only` للمشاع الإبداعي فقط) |
| `fetch_av.bat url "<أي رابط>" --audio` | فيديو أو قائمة تشغيل من يوتيوب أو أي موقع يدعمه yt-dlp |

- فلاتر سلامة الأطفال باقية: يتخطى البث المباشر والمقيّد بالعمر والأطول من 12 دقيقة (`--max-min` لتغييرها) والعناوين غير المناسبة.
- **التراخيص:** كل ملف يُسجّل مع رابطه ومصدره و`"license": "needs-permission"` في `kids/media/av.json` و`kids/media/credits.json`. راجعها من هناك قبل النشر وغيّر الحالة بعد ما تحصل الإذن.
- **حجم الموقع:** GitHub Pages ليس استضافة فيديو (حد الملف 100MB، والمستودع المنصوح أقل من 1GB). خلّ الفيديوهات 480p وقصيرة، ولو كبرت المكتبة ننقلها لاستضافة خارجية.

## بعد أي تحميل
`build_media.py` يشتغل تلقائيًا ويكتب `kids/data/media.js`. افتح `kids/index.html` وتشوف المحتوى الجديد.
