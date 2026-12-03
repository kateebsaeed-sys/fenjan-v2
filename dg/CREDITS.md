# فنجان V2: قسم «دول وجغرافيا» (3 ديسمبر 2026)

**الحالة:** مبني في نسخة العمل المحلية من fenjan-v2، ومختبر في المعاينة. **ما انرفع على GitHub** (بطلب صاحب المشروع).

- القسم «جغرافيا» (`GEOG` في `fj/v2.js` و`index.html`) صار اسمه **«دول وجغرافيا»**: 32 فئة بنفس ترتيب كلك = 30 فئة جديدة + «خمّن العلم» (196) + «خمّن النشيد» (18).
- البيانات داخل `BUILTIN` في `index.html` بين `/* dg:begin */` و`/* dg:end */`. المولّد `build.py` يمسح البلوك ويبنيه من جديد.
- **أغلفة الفئات رسومات بأسلوب فنجان** (ChatGPT، محادثة «Create Fenjan Grid Illustration»، الصور sheet_dgc01..04.png في D:\download). **الصور الحقيقية داخل الأسئلة فقط** (قرار صاحب المشروع 3 ديسمبر).
- صور الأسئلة: `dg/<رمز><رقم>.jpg` (أسماء محايدة)، والجواب `dg/<رمز><رقم>a.jpg` إذا صورة السؤال فيها إخفاء. الأغلفة `fj/c/dg-*.webp` ومضافة لـ`FJ_COVERS`.
- كل سؤال فيه حقل `src` بمصادر التحقق، والإجابات المقبولة مكتوبة في نص الجواب («يُقبل أيضاً»). حقل `credit` يطلع تحت السؤال باسم صاحب الصورة والرخصة.
- **كل سؤال فيه صورة سؤال وصورة جواب** (3 ديسمبر): الفئات النصية صورة سؤالها من 6 رسومات فنجان مشتركة (`fj/q/dgpool-q1..6.webp` عن طريق `FJ_QART` و`pcat`)، وصورة جوابها حقيقية من ويكيميديا أو علم أو خريطة مكبّرة. صور الجواب: `dg/<الفئة>-a<رقم>.jpg`.
- ✅ **صور الأشخاص السبعة** (جوابات «رؤساء الدول» وعمر المختار) اختارها صاحب المشروع من بحث Google: `dg/leaders-a1..6.jpg` و`dg/ly-a4.jpg`. ما عليها credit لأن مصدرها غير محدد.
- **الفحص النهائي:** 225 صورة تفتح، وكل الأسئلة الـ180 فيها صورة سؤال وصورة جواب.

## الأسئلة

### خمّن الدولة من الجواز (`dg-passport`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | لأي دولة هذا الجواز؟ | الولايات المتحدة الأمريكية | أمريكا | https://en.wikipedia.org/wiki/United_States_passport |
| 200 | لأي دولة هذا الجواز؟ | السعودية | المملكة العربية السعودية | https://en.wikipedia.org/wiki/Saudi_Arabian_passport |
| 400 | لأي دولة هذا الجواز؟ | المملكة المتحدة | بريطانيا | https://en.wikipedia.org/wiki/British_passport |
| 400 | لأي دولة هذا الجواز؟ | الهند |  | https://en.wikipedia.org/wiki/Indian_passport |
| 600 | لأي دولة هذا الجواز؟ (الشعار زهرة الأقحوان) | اليابان |  | https://en.wikipedia.org/wiki/Japanese_passport |
| 600 | لأي دولة هذا الجواز؟ | البرازيل |  | https://en.wikipedia.org/wiki/Brazilian_passport |

### خمّن الدولة من المعلم (`dg-landmark`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | في أي دولة يقع هذا المعلم؟ | الأردن (البتراء) | الأردن | https://en.wikipedia.org/wiki/Petra |
| 200 | في أي دولة يقع هذا المعلم؟ | الهند (تاج محل) | الهند | https://en.wikipedia.org/wiki/Taj_Mahal |
| 400 | في أي دولة يقع هذا المعلم؟ | بيرو (ماتشو بيتشو) | بيرو | https://en.wikipedia.org/wiki/Machu_Picchu |
| 400 | في أي دولة يقع هذا المعلم؟ | إسبانيا (قصر الحمراء في غرناطة) | إسبانيا | https://en.wikipedia.org/wiki/Alhambra |
| 600 | في أي دولة يقع هذا المعلم؟ | كمبوديا (أنغكور وات) | كمبوديا | https://en.wikipedia.org/wiki/Angkor_Wat |
| 600 | في أي دولة يقع هذا المعلم؟ | المكسيك (تشيتشن إيتزا) | المكسيك | https://en.wikipedia.org/wiki/Chichen_Itza |

### معالم (`dg-wonders`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما اسم هذا المعلم؟ | برج إيفل (باريس) | إيفل | https://en.wikipedia.org/wiki/Eiffel_Tower |
| 200 | ما اسم هذا المعلم؟ | تمثال الحرية (نيويورك) |  | https://en.wikipedia.org/wiki/Statue_of_Liberty |
| 400 | ما اسم هذا المعلم؟ | الكولوسيوم (روما) | المدرج الروماني في روما، الكوليسيوم | https://en.wikipedia.org/wiki/Colosseum |
| 400 | ما اسم هذا المعلم؟ | دار أوبرا سيدني | أوبرا سيدني | https://en.wikipedia.org/wiki/Sydney_Opera_House |
| 600 | ما اسم هذه التماثيل الحجرية؟ | تماثيل مواي (جزيرة الفصح، تشيلي) | مواي، تماثيل جزيرة الفصح | https://en.wikipedia.org/wiki/Moai |
| 600 | ما اسم هذا المعلم؟ | بوابة براندنبورغ (برلين) | بوابة براندنبورغ | https://en.wikipedia.org/wiki/Brandenburg_Gate |

### خمّن الدولة من العملة (`dg-currency`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | لأي دولة هذه العملة؟ | الولايات المتحدة (دولار) | أمريكا | https://en.wikipedia.org/wiki/United_States_one-dollar_bill |
| 200 | هذا الرمز الرسمي الجديد لعملة دولة عربية (اعتُمد 2025). لأي دولة؟ | السعودية (رمز الريال السعودي) | المملكة العربية السعودية | https://en.wikipedia.org/wiki/Saudi_riyal_sign |
| 400 | لأي دولة هذه العملة؟ | المملكة المتحدة (جنيه إسترليني) | بريطانيا | https://en.wikipedia.org/wiki/One_pound_(British_coin) |
| 400 | لأي دولة هذه العملة؟ | اليابان (ين) |  | https://en.wikipedia.org/wiki/100_yen_coin |
| 600 | لأي دولة هذه العملة؟ | سويسرا (فرنك سويسري) |  | https://en.wikipedia.org/wiki/Coins_of_the_Swiss_franc |
| 600 | لأي دولة هذه العملة؟ | الهند (روبية) |  | https://en.wikipedia.org/wiki/Coins_of_the_Indian_rupee |

### خمّن المطار (`dg-airport`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | في أي دولة يقع هذا المطار؟ | الإمارات (مطار دبي الدولي) | الإمارات، دبي | https://en.wikipedia.org/wiki/Dubai_International_Airport |
| 200 | في أي دولة يقع هذا المطار؟ | قطر (مطار حمد الدولي) | قطر | https://en.wikipedia.org/wiki/Hamad_International_Airport |
| 400 | في أي دولة يقع هذا المطار؟ (فيه أطول شلال داخلي في العالم) | سنغافورة (مطار شانغي — جويل) | سنغافورة | https://en.wikipedia.org/wiki/Jewel_Changi_Airport |
| 400 | في أي دولة يقع هذا المطار؟ | تركيا (مطار إسطنبول) | تركيا | https://en.wikipedia.org/wiki/Istanbul_Airport |
| 600 | في أي دولة يقع هذا المطار؟ (سقفه يشبه الخيام) | الولايات المتحدة (مطار دنفر الدولي) | أمريكا | https://en.wikipedia.org/wiki/Denver_International_Airport |
| 600 | في أي دولة يقع هذا المطار؟ | إسبانيا (مطار مدريد باراخاس — المبنى 4) | إسبانيا | https://en.wikipedia.org/wiki/Madrid%E2%80%93Barajas_Airport |

### خرائط (`dg-maps`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما اسم الدولة الملوّنة على الخريطة؟ | إيطاليا |  | https://en.wikipedia.org/wiki/Italy |
| 200 | ما اسم الدولة الملوّنة على الخريطة؟ | أستراليا |  | https://en.wikipedia.org/wiki/Australia |
| 400 | ما اسم الدولة الملوّنة على الخريطة؟ | اليابان |  | https://en.wikipedia.org/wiki/Japan |
| 400 | ما اسم الدولة الملوّنة على الخريطة؟ | تشيلي |  | https://en.wikipedia.org/wiki/Chile |
| 600 | ما اسم الدولة الملوّنة على الخريطة؟ | منغوليا |  | https://en.wikipedia.org/wiki/Mongolia |
| 600 | ما اسم الدولة الملوّنة على الخريطة؟ | كازاخستان |  | https://en.wikipedia.org/wiki/Kazakhstan |

### وصف العلم (`dg-flagdesc`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | علم أبيض في وسطه دائرة حمراء. لأي دولة؟ | اليابان |  | https://en.wikipedia.org/wiki/Flag_of_Japan |
| 200 | علم فيه شجرة أرز خضراء بين شريطين أحمرين. لأي دولة؟ | لبنان |  | https://en.wikipedia.org/wiki/Flag_of_Lebanon |
| 400 | علم أخضر في وسطه (مائل قليلاً لجهة السارية) دائرة حمراء. لأي دولة؟ | بنغلاديش |  | https://en.wikipedia.org/wiki/Flag_of_Bangladesh |
| 400 | علم مربّع الشكل أحمر في وسطه صليب أبيض. لأي دولة؟ | سويسرا |  | https://en.wikipedia.org/wiki/Flag_of_Switzerland |
| 600 | علم أبيض عليه خريطة الجزيرة بلون نحاسي وتحتها غصنا زيتون. لأي دولة؟ | قبرص |  | https://en.wikipedia.org/wiki/Flag_of_Cyprus |
| 600 | العلم الوطني الوحيد في العالم غير المستطيل، مكوّن من مثلثين فوق بعض. لأي دولة؟ | نيبال |  | https://en.wikipedia.org/wiki/Flag_of_Nepal |

### أعلام قديمة (`dg-oldflags`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | أي دولة كانت ترفع هذا العلم (1922–1991)؟ | الاتحاد السوفيتي | روسيا السوفيتية | https://en.wikipedia.org/wiki/Flag_of_the_Soviet_Union |
| 200 | أي دولة رفعت هذا العلم الأخضر السادة بين 1977 و2011؟ | ليبيا |  | https://en.wikipedia.org/wiki/Flag_of_Libya |
| 400 | أي دولة كانت ترفع هذا العلم بين 1922 و1958؟ | مصر (المملكة المصرية) | مصر | https://en.wikipedia.org/wiki/Flag_of_Egypt |
| 400 | أي دولة كانت ترفع هذا العلم (شعار الأسد والشمس) قبل 1979؟ | إيران |  | https://en.wikipedia.org/wiki/Flag_of_Iran |
| 600 | أي دولة كانت ترفع هذا العلم حتى 1957 قبل علم ورقة القيقب؟ | كندا |  | https://en.wikipedia.org/wiki/Canadian_Red_Ensign |
| 600 | أي دولة كانت ترفع هذا العلم بين 1928 و1994؟ | جنوب أفريقيا |  | https://en.wikipedia.org/wiki/Flag_of_South_Africa_(1928%E2%80%931994) |

### ما هي المدينة؟ (`dg-city`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما اسم هذه المدينة؟ | مسقط (كورنيش مطرح) | مطرح، مسقط | https://en.wikipedia.org/wiki/Mutrah |
| 200 | ما اسم هذه المدينة؟ | البندقية (فينيسيا) | فينيسيا، فينيس | https://en.wikipedia.org/wiki/Venice |
| 400 | ما اسم هذه المدينة؟ | مدينة الكويت | الكويت | https://en.wikipedia.org/wiki/Kuwait_City |
| 400 | ما اسم هذه المدينة؟ | ريو دي جانيرو | ريو | https://en.wikipedia.org/wiki/Rio_de_Janeiro |
| 600 | ما اسم هذه المدينة؟ (خلفها جبل مسطّح القمة) | كيب تاون | كيبتاون | https://en.wikipedia.org/wiki/Cape_Town |
| 600 | ما اسم هذه المدينة؟ | هونغ كونغ | هونج كونج | https://en.wikipedia.org/wiki/Hong_Kong |

### الزي الوطني (`dg-dress`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | لأي دولة هذا الزي التقليدي؟ | اليابان (الكيمونو) | اليابان | https://en.wikipedia.org/wiki/Kimono |
| 200 | لأي دولة هذا الزي التقليدي؟ | الهند (الساري) | الهند | https://en.wikipedia.org/wiki/Sari |
| 400 | لأي دولة هذا الزي التقليدي؟ | كوريا (الهانبوك) | كوريا الجنوبية، كوريا | https://en.wikipedia.org/wiki/Hanbok |
| 400 | لأي بلد هذا الزي التقليدي؟ | اسكتلندا (التنورة الاسكتلندية — الكِلت) | اسكتلندا، بريطانيا | https://en.wikipedia.org/wiki/Kilt |
| 600 | لأي دولة هذا الزي التقليدي؟ | ألمانيا والنمسا (الدرندل) | ألمانيا، النمسا، بافاريا | https://en.wikipedia.org/wiki/Dirndl |
| 600 | لأي دولة هذا الزي التقليدي؟ | منغوليا (الدِّيل) | منغوليا | https://en.wikipedia.org/wiki/Deel_(clothing) |

### جغرافيا العالم (`dg-world`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما أكبر محيط في العالم؟ | المحيط الهادئ | الهادي، الباسيفيكي | https://en.wikipedia.org/wiki/Pacific_Ocean |
| 200 | ما أعلى جبل في العالم فوق سطح البحر؟ | إيفرست | قمة إيفرست | https://en.wikipedia.org/wiki/Mount_Everest |
| 400 | ما أعمق بحيرة في العالم؟ | بحيرة بايكال (روسيا) | بايكال | https://en.wikipedia.org/wiki/Lake_Baikal |
| 400 | ما أكبر صحراء حارة في العالم؟ | الصحراء الكبرى | صحراء أفريقيا الكبرى | https://en.wikipedia.org/wiki/Sahara |
| 600 | ما أخفض نقطة على اليابسة في العالم؟ | البحر الميت (شاطئه) | البحر الميت | https://en.wikipedia.org/wiki/Dead_Sea |
| 600 | ما أطول سلسلة جبال على اليابسة في العالم؟ | جبال الأنديز | الأنديز | https://en.wikipedia.org/wiki/Andes |

### عواصم وعملات (`dg-capcur`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة اليابان؟ | طوكيو |  | https://en.wikipedia.org/wiki/Tokyo |
| 200 | ما اسم عملة السعودية؟ | الريال السعودي | الريال | https://en.wikipedia.org/wiki/Saudi_riyal |
| 400 | ما عاصمة أستراليا؟ | كانبرا |  | https://en.wikipedia.org/wiki/Canberra |
| 400 | ما اسم عملة المغرب؟ | الدرهم المغربي | الدرهم | https://en.wikipedia.org/wiki/Moroccan_dirham |
| 600 | ما عاصمة نيجيريا؟ | أبوجا |  | https://en.wikipedia.org/wiki/Abuja |
| 600 | ما اسم عملة تايلاند؟ | البات التايلاندي | البات | https://en.wikipedia.org/wiki/Thai_baht |

### رؤساء الدول (`dg-leaders`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | من هو أول رئيس للولايات المتحدة الأمريكية؟ | جورج واشنطن | واشنطن | https://en.wikipedia.org/wiki/George_Washington |
| 200 | من أول رئيس لجنوب أفريقيا بعد نهاية الفصل العنصري، وقضى 27 سنة في السجن؟ | نيلسون مانديلا | مانديلا | https://en.wikipedia.org/wiki/Nelson_Mandela |
| 400 | من مؤسس الجمهورية التركية وأول رئيس لها؟ | مصطفى كمال أتاتورك | أتاتورك | https://en.wikipedia.org/wiki/Mustafa_Kemal_Atat%C3%BCrk |
| 400 | من أول رئيس لدولة الإمارات العربية المتحدة؟ | الشيخ زايد بن سلطان آل نهيان | الشيخ زايد، زايد | https://en.wikipedia.org/wiki/Zayed_bin_Sultan_Al_Nahyan |
| 600 | من أول رئيس لمصر بعد إعلان الجمهورية عام 1953؟ | محمد نجيب |  | https://en.wikipedia.org/wiki/Mohamed_Naguib |
| 600 | من أول امرأة تُنتخب رئيسةً لدولة في العالم (آيسلندا 1980)؟ | فيغديس فينبوغادوتير | فيغديس | https://en.wikipedia.org/wiki/Vigd%C3%ADs_Finnbogad%C3%B3ttir |

### قارة أوروبا (`dg-europe`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما أصغر دولة في العالم مساحةً، وتقع داخل روما؟ | الفاتيكان |  | https://en.wikipedia.org/wiki/Vatican_City |
| 200 | كم عدد النجوم في علم الاتحاد الأوروبي؟ | 12 نجمة | 12، اثنا عشر | https://en.wikipedia.org/wiki/Flag_of_Europe |
| 400 | ما أطول نهر في أوروبا؟ | نهر الفولغا | الفولغا، الفولجا | https://en.wikipedia.org/wiki/Volga |
| 400 | أي دولة أوروبية تُلقّب بـ«بلاد الألف بحيرة»؟ | فنلندا |  | https://en.wikipedia.org/wiki/Finland |
| 600 | ما عاصمة سلوفينيا؟ | ليوبليانا |  | https://en.wikipedia.org/wiki/Ljubljana |
| 600 | أي نهر أوروبي يمر بأربع عواصم: فيينا وبراتيسلافا وبودابست وبلغراد؟ | نهر الدانوب | الدانوب | https://en.wikipedia.org/wiki/Danube |

### بلاد الشام (`dg-levant`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة سوريا؟ | دمشق | الشام | https://en.wikipedia.org/wiki/Damascus |
| 200 | أي مدينة فلسطينية تُنسب إليها الكنافة النابلسية؟ | نابلس |  | https://en.wikipedia.org/wiki/Nablus |
| 400 | ما النهر الذي يفصل بين الأردن وفلسطين؟ | نهر الأردن |  | https://en.wikipedia.org/wiki/Jordan_River |
| 400 | أي مدينة سورية تشتهر بقلعتها الكبيرة وصابون الغار؟ | حلب |  | https://en.wikipedia.org/wiki/Aleppo |
| 600 | ما اسم السهل الخصب في لبنان بين سلسلتي الجبال الغربية والشرقية؟ | سهل البقاع | البقاع | https://en.wikipedia.org/wiki/Beqaa_Valley |
| 600 | ما اسم البحيرة العذبة في فلسطين التي يمر بها نهر الأردن؟ | بحيرة طبريا | طبريا | https://en.wikipedia.org/wiki/Sea_of_Galilee |

### السعودية (`dg-ksa`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة المملكة العربية السعودية؟ | الرياض |  | https://en.wikipedia.org/wiki/Riyadh |
| 200 | ما اسم أكبر صحراء رملية في السعودية؟ | الربع الخالي |  | https://en.wikipedia.org/wiki/Rub%27_al_Khali |
| 400 | في أي يوم تحتفل السعودية بيومها الوطني؟ | 23 سبتمبر |  | https://en.wikipedia.org/wiki/Saudi_National_Day |
| 400 | ما اسم الجبل الذي يُعدّ أعلى قمة في السعودية (منطقة عسير)؟ | جبل السودة | السودة | https://en.wikipedia.org/wiki/Jabal_Sawda |
| 600 | كم عدد المناطق الإدارية في السعودية؟ | 13 منطقة | 13، ثلاث عشرة | https://en.wikipedia.org/wiki/Regions_of_Saudi_Arabia |
| 600 | ما اسم أول موقع سعودي سُجّل في التراث العالمي لليونسكو (2008)؟ | الحِجر (مدائن صالح) في العُلا | مدائن صالح، الحجر | https://en.wikipedia.org/wiki/Hegra_(Mada%27in_Salih) |

### الكويت (`dg-kw`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة دولة الكويت؟ | مدينة الكويت | الكويت | https://en.wikipedia.org/wiki/Kuwait_City |
| 200 | ما اسم عملة الكويت؟ | الدينار الكويتي | الدينار | https://en.wikipedia.org/wiki/Kuwaiti_dinar |
| 400 | ما أكبر جزيرة كويتية؟ | جزيرة بوبيان | بوبيان | https://en.wikipedia.org/wiki/Bubiyan_Island |
| 400 | في أي يوم تحتفل الكويت بعيدها الوطني؟ | 25 فبراير |  | https://en.wikipedia.org/wiki/Kuwait_National_Day |
| 600 | كم عدد محافظات الكويت؟ | 6 محافظات | 6، ست | https://en.wikipedia.org/wiki/Governorates_of_Kuwait |
| 600 | ما اسم الجزيرة الكويتية التي فيها آثار إغريقية قديمة (إيكاروس)؟ | جزيرة فيلكا | فيلكا | https://en.wikipedia.org/wiki/Failaka_Island |

### مناطق الكويت (`dg-kwareas`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | في أي محافظة كويتية تقع منطقة السالمية؟ | محافظة حولي | حولي | https://en.wikipedia.org/wiki/Salmiya |
| 200 | في أي محافظة كويتية يقع القصر الأحمر التاريخي؟ | محافظة الجهراء | الجهراء | https://en.wikipedia.org/wiki/Red_Fort_(Kuwait) |
| 400 | منطقة الأحمدي سُمّيت باسم أي حاكم للكويت؟ | الشيخ أحمد الجابر الصباح | أحمد الجابر | https://en.wikipedia.org/wiki/Ahmadi,_Kuwait |
| 400 | في أي محافظة كويتية يقع سوق المباركية؟ | محافظة العاصمة | العاصمة، مدينة الكويت | https://en.wikipedia.org/wiki/Souq_Al-Mubarakiya |
| 600 | ما أحدث محافظات الكويت الست إنشاءً؟ | محافظة مبارك الكبير | مبارك الكبير | https://en.wikipedia.org/wiki/Mubarak_Al-Kabeer_Governorate |
| 600 | في أي محافظة كويتية تقع منطقتا الخيران والوفرة؟ | محافظة الأحمدي | الأحمدي | https://en.wikipedia.org/wiki/Al_Ahmadi_Governorate |

### سوريا (`dg-sy`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة سوريا؟ | دمشق |  | https://en.wikipedia.org/wiki/Damascus |
| 200 | ما اسم المسجد الكبير التاريخي في دمشق؟ | الجامع الأموي | المسجد الأموي | https://en.wikipedia.org/wiki/Umayyad_Mosque |
| 400 | ما أطول نهر يمر في سوريا؟ | نهر الفرات | الفرات | https://en.wikipedia.org/wiki/Euphrates |
| 400 | ما اسم المدينة الأثرية في البادية السورية التي حكمتها الملكة زنوبيا؟ | تدمر |  | https://en.wikipedia.org/wiki/Palmyra |
| 600 | ما الميناء الرئيسي لسوريا على البحر المتوسط؟ | اللاذقية | ميناء اللاذقية | https://en.wikipedia.org/wiki/Port_of_Latakia |
| 600 | ما الجبل الذي يُرى من دمشق وتغطي الثلوج قمته؟ | جبل الشيخ (حرمون) | جبل الشيخ، حرمون | https://en.wikipedia.org/wiki/Mount_Hermon |

### الأردن (`dg-jo`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة الأردن؟ | عمّان |  | https://en.wikipedia.org/wiki/Amman |
| 200 | ما اسم المدينة الأثرية الأردنية المعروفة بـ«المدينة الوردية»؟ | البتراء |  | https://en.wikipedia.org/wiki/Petra |
| 400 | ما المنفذ البحري الوحيد للأردن؟ | العقبة | ميناء العقبة | https://en.wikipedia.org/wiki/Aqaba |
| 400 | ما اسم الوادي الصحراوي الأردني الملقّب بـ«وادي القمر»؟ | وادي رم |  | https://en.wikipedia.org/wiki/Wadi_Rum |
| 600 | ما اسم المدينة الأثرية الرومانية شمال عمّان؟ | جرش |  | https://en.wikipedia.org/wiki/Jerash |
| 600 | ما المسطح المائي الذي يقع على حدود الأردن ويُعد أخفض نقطة على اليابسة؟ | البحر الميت |  | https://en.wikipedia.org/wiki/Dead_Sea |

### البحرين (`dg-bh`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة البحرين؟ | المنامة |  | https://en.wikipedia.org/wiki/Manama |
| 200 | ما اسم عملة البحرين؟ | الدينار البحريني | الدينار | https://en.wikipedia.org/wiki/Bahraini_dinar |
| 400 | ما اسم الجسر الذي يربط البحرين بالسعودية؟ | جسر الملك فهد |  | https://en.wikipedia.org/wiki/King_Fahd_Causeway |
| 400 | ما اسم الشجرة الشهيرة التي تعيش وحدها وسط صحراء البحرين؟ | شجرة الحياة |  | https://en.wikipedia.org/wiki/Tree_of_Life_(Bahrain) |
| 600 | ما اسم القلعة البحرينية المسجلة في التراث العالمي لليونسكو (2005)؟ | قلعة البحرين | قلعة البرتغال | https://en.wikipedia.org/wiki/Qal%27at_al-Bahrain |
| 600 | في أي منطقة بحرينية تقع حلبة سباق الفورمولا 1؟ | الصخير |  | https://en.wikipedia.org/wiki/Bahrain_International_Circuit |

### الولايات المتحدة (`dg-us`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة الولايات المتحدة الأمريكية؟ | واشنطن العاصمة | واشنطن | https://en.wikipedia.org/wiki/Washington,_D.C. |
| 200 | كم عدد الولايات الأمريكية؟ | 50 ولاية | 50، خمسون | https://en.wikipedia.org/wiki/U.S._state |
| 400 | ما أكبر ولاية أمريكية مساحةً؟ | ألاسكا |  | https://en.wikipedia.org/wiki/Alaska |
| 400 | ما أكثر ولاية أمريكية سكاناً؟ | كاليفورنيا |  | https://en.wikipedia.org/wiki/California |
| 600 | ما عاصمة ولاية كاليفورنيا؟ | ساكرامنتو |  | https://en.wikipedia.org/wiki/Sacramento,_California |
| 600 | ما آخر ولاية انضمت للولايات المتحدة (عام 1959)؟ | هاواي |  | https://en.wikipedia.org/wiki/Hawaii |

### مصر (`dg-eg`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة مصر؟ | القاهرة |  | https://en.wikipedia.org/wiki/Cairo |
| 200 | ما اسم النهر الذي يمر بمصر من الجنوب إلى الشمال؟ | نهر النيل | النيل | https://en.wikipedia.org/wiki/Nile |
| 400 | في أي سنة افتُتحت قناة السويس؟ | 1869 |  | https://en.wikipedia.org/wiki/Suez_Canal |
| 400 | أي فرعون بُني له الهرم الأكبر في الجيزة؟ | خوفو |  | https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza |
| 600 | ما أعلى قمة في مصر (جنوب سيناء)؟ | جبل كاترين | جبل سانت كاترين | https://en.wikipedia.org/wiki/Mount_Catherine |
| 600 | ما اسم أكبر منخفض في الصحراء الغربية المصرية؟ | منخفض القطارة | القطارة | https://en.wikipedia.org/wiki/Qattara_Depression |

### ليبيا (`dg-ly`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة ليبيا؟ | طرابلس |  | https://en.wikipedia.org/wiki/Tripoli,_Libya |
| 200 | ما اسم عملة ليبيا؟ | الدينار الليبي | الدينار | https://en.wikipedia.org/wiki/Libyan_dinar |
| 400 | ما ثاني أكبر مدينة في ليبيا؟ | بنغازي |  | https://en.wikipedia.org/wiki/Benghazi |
| 400 | بماذا لُقّب المجاهد الليبي عمر المختار؟ | شيخ الشهداء | أسد الصحراء | https://en.wikipedia.org/wiki/Omar_Mukhtar |
| 600 | ما اسم المدينة الأثرية الرومانية الكبيرة شرق طرابلس؟ | لبدة الكبرى | لبدة، لِبدة | https://en.wikipedia.org/wiki/Leptis_Magna |
| 600 | ما المدينة الليبية الصحراوية الملقّبة بـ«لؤلؤة الصحراء»؟ | غدامس |  | https://en.wikipedia.org/wiki/Ghadames |

### العراق (`dg-iq`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة العراق؟ | بغداد |  | https://en.wikipedia.org/wiki/Baghdad |
| 200 | ما النهران اللذان يجريان في العراق؟ | دجلة والفرات |  | https://en.wikipedia.org/wiki/Tigris%E2%80%93Euphrates_river_system |
| 400 | ما اسم المدينة الأثرية العراقية التي تُنسب إليها الجنائن المعلّقة؟ | بابل |  | https://en.wikipedia.org/wiki/Babylon |
| 400 | في أي مدينة عراقية تقع المئذنة الملوية؟ | سامراء |  | https://en.wikipedia.org/wiki/Great_Mosque_of_Samarra |
| 600 | في أي محافظة عراقية تقع زقّورة أور؟ | ذي قار | الناصرية | https://en.wikipedia.org/wiki/Ziggurat_of_Ur |
| 600 | ما اسم المسطحات المائية جنوب العراق التي سُجّلت في التراث العالمي عام 2016؟ | الأهوار | أهوار العراق | https://en.wikipedia.org/wiki/Mesopotamian_Marshes |

### لبنان (`dg-lb`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة لبنان؟ | بيروت |  | https://en.wikipedia.org/wiki/Beirut |
| 200 | ما الشجرة الموجودة على علم لبنان؟ | شجرة الأرز | الأرز | https://en.wikipedia.org/wiki/Flag_of_Lebanon |
| 400 | في أي مدينة لبنانية تقع معابد باخوس وجوبيتر الرومانية؟ | بعلبك |  | https://en.wikipedia.org/wiki/Baalbek |
| 400 | ما اسم المغارة اللبنانية الشهيرة بالصواعد والهوابط؟ | مغارة جعيتا | جعيتا | https://en.wikipedia.org/wiki/Jeita_Grotto |
| 600 | ما أعلى قمة في لبنان؟ | القرنة السوداء |  | https://en.wikipedia.org/wiki/Qurnat_as_Sawda%27 |
| 600 | ما أطول نهر داخل لبنان؟ | نهر الليطاني | الليطاني | https://en.wikipedia.org/wiki/Litani_River |

### قطر (`dg-qa`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة قطر؟ | الدوحة |  | https://en.wikipedia.org/wiki/Doha |
| 200 | أي بطولة عالمية كبرى استضافتها قطر عام 2022؟ | كأس العالم لكرة القدم | كأس العالم | https://en.wikipedia.org/wiki/2022_FIFA_World_Cup |
| 400 | ما اسم عملة قطر؟ | الريال القطري | الريال | https://en.wikipedia.org/wiki/Qatari_riyal |
| 400 | ما اسم الجزيرة الاصطناعية الفخمة في الدوحة؟ | اللؤلؤة | اللؤلؤة قطر | https://en.wikipedia.org/wiki/The_Pearl-Qatar |
| 600 | في أي يوم تحتفل قطر بيومها الوطني؟ | 18 ديسمبر |  | https://en.wikipedia.org/wiki/Qatar_National_Day |
| 600 | ما اسم البلدة الأثرية القطرية المسجلة في التراث العالمي عام 2013؟ | الزبارة |  | https://en.wikipedia.org/wiki/Al_Zubarah |

### فلسطين (`dg-ps`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما المدينة التي يقع فيها المسجد الأقصى؟ | القدس |  | https://en.wikipedia.org/wiki/Al-Aqsa |
| 200 | ما اسم القبة الذهبية الشهيرة في ساحة المسجد الأقصى؟ | قبة الصخرة |  | https://en.wikipedia.org/wiki/Dome_of_the_Rock |
| 400 | في أي مدينة فلسطينية يقع المسجد الإبراهيمي؟ | الخليل |  | https://en.wikipedia.org/wiki/Cave_of_the_Patriarchs |
| 400 | في أي مدينة فلسطينية تقع كنيسة المهد؟ | بيت لحم |  | https://en.wikipedia.org/wiki/Church_of_the_Nativity |
| 600 | ما المدينة الفلسطينية التي تُعدّ من أقدم المدن المأهولة وأخفض مدينة في العالم؟ | أريحا |  | https://en.wikipedia.org/wiki/Jericho |
| 600 | ما المدينة الفلسطينية الساحلية التي اشتهرت ببرتقالها؟ | يافا |  | https://en.wikipedia.org/wiki/Jaffa_orange |

### الإمارات (`dg-ae`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة الإمارات العربية المتحدة؟ | أبوظبي |  | https://en.wikipedia.org/wiki/Abu_Dhabi |
| 200 | في أي إمارة يقع برج خليفة؟ | دبي |  | https://en.wikipedia.org/wiki/Burj_Khalifa |
| 400 | في أي سنة قام اتحاد دولة الإمارات؟ | 1971 |  | https://en.wikipedia.org/wiki/United_Arab_Emirates |
| 400 | في أي يوم تحتفل الإمارات بعيدها الوطني؟ | 2 ديسمبر |  | https://en.wikipedia.org/wiki/National_Day_(United_Arab_Emirates) |
| 600 | في أي إمارة تقع قمة جبل جيس؟ | رأس الخيمة |  | https://en.wikipedia.org/wiki/Jebel_Jais |
| 600 | في أي جزيرة يقع متحف اللوفر أبوظبي؟ | جزيرة السعديات | السعديات | https://en.wikipedia.org/wiki/Louvre_Abu_Dhabi |

### سلطنة عُمان (`dg-om`)
| النقاط | السؤال | الجواب | يُقبل أيضاً | المصدر |
|---|---|---|---|---|
| 200 | ما عاصمة سلطنة عُمان؟ | مسقط |  | https://en.wikipedia.org/wiki/Muscat |
| 200 | ما اسم عملة سلطنة عُمان؟ | الريال العُماني | الريال | https://en.wikipedia.org/wiki/Omani_rial |
| 400 | كم عدد محافظات سلطنة عُمان؟ | 11 محافظة | 11، إحدى عشرة | https://en.wikipedia.org/wiki/Governorates_of_Oman |
| 400 | ما أعلى قمة جبلية في سلطنة عُمان؟ | جبل شمس |  | https://en.wikipedia.org/wiki/Jebel_Shams |
| 600 | أي محافظة عُمانية تطل على مضيق هرمز؟ | محافظة مسندم | مسندم | https://en.wikipedia.org/wiki/Musandam_Governorate |
| 600 | ما أكبر جزيرة في سلطنة عُمان؟ | جزيرة مصيرة | مصيرة | https://en.wikipedia.org/wiki/Masirah_Island |

## الصور: المصدر والرخصة والتعديلات
| الملف | صاحبها | الرخصة | الصفحة | التعديل |
|---|---|---|---|---|
| dg/jw1.jpg + dg/jw1a.jpg | User:DeliciousBoson | Public domain | https://commons.wikimedia.org/wiki/File:United_States_Passport_-_Diplomatic_-_Biometric.svg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/jw2.jpg + dg/jw2a.jpg | มองโกเลีย๔๔ | Public domain | https://commons.wikimedia.org/wiki/File:Saudi_Arabia_Passport.svg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/jw3.jpg + dg/jw3a.jpg | Swapnil1101 | Public domain | https://commons.wikimedia.org/wiki/File:British_Passport_2020.svg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/jw4.jpg + dg/jw4a.jpg | FireDragonValo | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Indian_Passport_(e-Passport,_2024).svg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/jw5.jpg + dg/jw5a.jpg | Staka | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Japanese_biometric_passport.jpg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/jw6.jpg + dg/jw6a.jpg | Abdulrahman.Abbadi96 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Brazilian_Passport_Cover.jpg | تصغير، إخفاء اسم الدولة المكتوب على الغلاف؛ صورة الجواب بدون إخفاء |
| dg/lm1.jpg | Davidchocron | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Petra,_Jordan_-The_Treasury.JPG | تصغير |
| dg/lm2.jpg | Matthew T Rader | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:The_Taj_Mahal_main_building.jpg | تصغير |
| dg/lm3.jpg | Diego Delso | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Machu_Picchu,_Per%C3%BA,_2015-07-30,_DD_47.JPG | تصغير |
| dg/lm4.jpg | Jebulon | CC0 | https://commons.wikimedia.org/wiki/File:Pavillon_Cour_des_Lions_Alhambra_Granada_Spain.jpg | تصغير |
| dg/lm5.jpg | Jakub Hałun | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:20171126_Angkor_Wat_4712_DxO.jpg | تصغير |
| dg/lm6.jpg | Daniel Schwen | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Chichen_Itza_3.jpg | تصغير |
| dg/wd1.jpg | Benh LIEU SONG | Public domain | https://commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons.jpg | تصغير |
| dg/wd2.jpg | William Warby | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Statue_of_Liberty,_NY.jpg | تصغير |
| dg/wd3.jpg | Nicholas Hartmann | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Rome_Colosseum_exterior_panorama.jpg | تصغير |
| dg/wd4.jpg | Benh LIEU SONG (Flickr) | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_and_Harbour_Bridge_Dusk_(2)_2019-06-21.jpg | تصغير |
| dg/wd5.jpg | Rivi | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Ahu_Tongariki_cropped.jpg | تصغير |
| dg/wd6.jpg | Thomas Wolf, www.foto-tw.de | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_morgens.jpg | تصغير |
| dg/cu1.jpg + dg/cu1a.jpg | ESEMES | Public domain | https://commons.wikimedia.org/wiki/File:US_one_dollar_bill,_obverse,_series_2009.jpg | تصغير، تغبيش الكتابة التي تكشف اسم الدولة؛ صورة الجواب بدون إخفاء |
| dg/cu2.jpg | البنك المركزي السعودي | Public domain | https://commons.wikimedia.org/wiki/File:Saudi_Riyal_Symbol.svg | تصغير |
| dg/cu3.jpg | Abxbay | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:One_Pound_1983_obverse.jpg | تصغير |
| dg/cu4.jpg + dg/cu4a.jpg | Bank of Japan | Public domain | https://commons.wikimedia.org/wiki/File:100_Yen_R%C3%BCckseite.jpg | تصغير، تغبيش الكتابة التي تكشف اسم الدولة؛ صورة الجواب بدون إخفاء |
| dg/cu5.jpg | Billjones94 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:2_Swiss_francs_coin_of_1981.jpg | تصغير |
| dg/cu6.jpg | Muhammed Rishad AJ | GODL-India | https://commons.wikimedia.org/wiki/File:Indian_1-rupee_coin_2011.png | تصغير |
| dg/ai1.jpg | Chris Olszewski | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Dubai_International_Airport_interior_of_Terminal_3,_2019,_04.jpg | تصغير |
| dg/ai2.jpg | Arne Müseler | CC BY-SA 3.0 de | https://commons.wikimedia.org/wiki/File:Hamad_International_Airport_Doha_Qatar_7.jpg | تصغير |
| dg/ai3.jpg | kallerna | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Rain_Vortex_Jewel_Changi_Airport.jpg | تصغير |
| dg/ai4.jpg | Fatih Renkligil | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Istanbul_Airport_Interior.jpg | تصغير |
| dg/ai5.jpg | Photograph provided courtesy of Denver International Airport | Attribution | https://commons.wikimedia.org/wiki/File:DIA_Roof_and_Hotel.jpg | تصغير |
| dg/ai6.jpg | Diego Delso | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Terminal_4_del_aeropuerto_de_Madrid-Barajas,_Espa%C3%B1a,_2013-01-09,_DD_09.jpg | تصغير |
| dg/mp1.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp1a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/mp2.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp2a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/mp3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp3a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/mp4.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp4a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/mp5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp5a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/mp6.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية مع دائرة |
| dg/mp6a.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية، تكبير على الدولة |
| dg/fd1.jpg | Various | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Japan.svg | تصغير |
| dg/fd2.jpg | Henri Pharaon | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Lebanon.svg | تصغير |
| dg/fd3.jpg | See File history below for details. | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Bangladesh.svg | تصغير |
| dg/fd4.jpg | Original: Unknown
Vector:
User:Marc Mongenet
Credits:

User:-xfi-
User:Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Switzerland.svg | تصغير |
| dg/fd5.jpg | İsmet Güney, SVG by User:Vzb83~commonswiki | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Cyprus.svg | تصغير |
| dg/fd6.jpg | Drawn by Pumbaa80, Achim1999 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Nepal.svg | تصغير |
| dg/of1.jpg | СССР | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_the_Soviet_Union.svg | تصغير |
| dg/of2.jpg | Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Libya_(1977%E2%80%932011).svg | تصغير |
| dg/of3.jpg | Mysid | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Egypt_(1922-1958).svg | تصغير |
| dg/of4.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Civil_flag_of_Iran_(1964%E2%80%931980).svg | تصغير |
| dg/of5.jpg | Sangjinhwa | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Canada_(1921%E2%80%931957,_2-3).svg | تصغير |
| dg/of6.jpg | Parliament of South Africa (Vector graphics image by Denelson83) | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_South_Africa_(1928%E2%80%931994,_dark_colors).svg | تصغير |
| dg/ci1.jpg | Dan | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:MuscatCorniche.jpg | تصغير |
| dg/ci2.jpg | This Photo was taken by Wolfgang Moroder.  

Feel free to use my photos, but please mention me as the author and send me a  message. 



This image is not in the public domain. Please respect the copyright protection. It may only be used according to the rules mentioned here. This specifically excludes use in social media, if applicable terms of the licenses listed here are not appropriate.



Please do not upload an updated image here without consultation with the Author. The author would like to make corrections only at his own source. This ensures that the changes are preserved.Please if you think that any changes should be required, please inform the author.Otherwise you can upload a new image with a new name. Please use one of the templates derivative or extract. | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Canal_Grande_Chiesa_della_Salute_e_Dogana_dal_ponte_dell_Accademia.jpg | تصغير |
| dg/ci3.jpg | Maryam | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Kuwait_City.jpg | تصغير |
| dg/ci4.jpg | Breogan67 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Rio_de_Janeiro_from_Sugarloaf_mountain,_May_2004.jpg | تصغير |
| dg/ci5.jpg | lumoplank | CC0 | https://commons.wikimedia.org/wiki/File:Cape_Town,_assorted_-_CapeTown4035.jpg | تصغير |
| dg/ci6.jpg | Wilfredo Rodríguez (Wilfredor) | CC0 | https://commons.wikimedia.org/wiki/File:Victoria_Harbour_skyscrapers.jpg | تصغير |
| dg/dr1.jpg | HAGAT hOMSZE | CC0 | https://commons.wikimedia.org/wiki/File:JP_%E6%97%A5%E6%9C%AC_Japan_%E4%BA%AC%E9%83%BD_Kyoto_%E4%B8%B9%E5%B1%B1%E5%85%AC%E5%9C%92_Maruyama_Park_lake_n_female_visitor_wearing_red_n_white_kimono_June_2026_N13P_03.jpg | تصغير |
| dg/dr2.jpg | Yann (talk) | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Sari_2.jpg | تصغير |
| dg/dr3.jpg | gwangju kimchi | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Korean_women%27s_hanbok.jpg | تصغير |
| dg/dr4.jpg | After: Robert Ronald McIan

Print made by: James Gordon
Published by: A & C Black | Public domain | https://commons.wikimedia.org/wiki/File:Highland_Piper,_Clan_Gregarach_(BM_1852,1009.1137).jpg | تصغير |
| dg/dr5.jpg | Naturpuur | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Damen_in_Dirndl_Tracht,_K%C3%A4rnten,_%C3%96sterreich.jpg | تصغير |
| dg/dr6.jpg | Marcin Konsek | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:S%C4%99dziowie_w_deel_na_lokalnym_festiwalu_Naadam_(04).jpg | تصغير |
| dg/world-a1.jpg | NASA / Kayla Barron | Public domain | https://commons.wikimedia.org/wiki/File:ISS-66_Atmospheric_plume_from_2022_Hunga_Tonga_eruption_-_edited.jpg | تصغير |
| dg/world-a2.jpg | Luca Galuzzi (Lucag) | CC BY-SA 2.5 | https://commons.wikimedia.org/wiki/File:Everest_North_Face_toward_Base_Camp_Tibet_Luca_Galuzzi_2006.jpg | تصغير |
| dg/world-a3.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Baikal,_Cape_Burhan,_Olkhon_Island,_Lake_Baikal,_Russia.jpg | تصغير |
| dg/world-a4.jpg | Bureau of Land Management - Utah/Bob Wick | Public domain | https://commons.wikimedia.org/wiki/File:Utah_Dunes_Landscape_-_West_Desert_District.jpg | تصغير |
| dg/world-a5.jpg | Jan Helebrant | CC0 | https://commons.wikimedia.org/wiki/File:2010-06-17_14-43-40_Israel_Dead_Sea_JH_(52794253055).jpg | تصغير |
| dg/world-a6.jpg | Gerard Prins | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Hornopir%C3%A9n_and_hualiaque_or_apagado_volcanoes_chile_x_region.jpg | تصغير |
| dg/capcur-a1.jpg | David Kernan | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Tokyo_Tower,_Minato_City.jpg | تصغير |
| dg/capcur-a2.jpg | البنك المركزي السعودي | Public domain | https://commons.wikimedia.org/wiki/File:Saudi_Riyal_Symbol.svg | تصغير |
| dg/capcur-a3.jpg | Thennicke | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Parliament_House_at_dusk,_Canberra_ACT.jpg | تصغير |
| dg/capcur-a4.jpg | Denelson83, Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Morocco.svg | تصغير |
| dg/capcur-a5.jpg | Shiraz Chakera | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:AbujaNationalMosque.jpg | تصغير |
| dg/capcur-a6.jpg | Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Thailand.svg | تصغير |
| dg/europe-a1.jpg | lafiguradelpadre Congreso | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Vatican_City_and_St._Peter_Square_evening_twilight_aerial_view.jpg | تصغير |
| dg/europe-a2.jpg | User:Verdy p, User:-xfi-, User:Paddu, User:Nightstallion, User:Funakoshi, User:Jeltz, User:Dbenbenn, User:Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Europe.svg | تصغير |
| dg/europe-a3.jpg | Alexxx1979 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Volga_river_P6190247_2600.jpg | تصغير |
| dg/europe-a4.jpg | Ximonic (Simo Räsänen) | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Bisaj%C3%A4rvi_in_evening_light_from_the_southwest_in_Sipoonkorpi,_Vantaa,_Finland,_2021_May.jpg | تصغير |
| dg/europe-a5.jpg | Valerio2468 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Triple_Bridge_and_Preseren_Square_fron_the_Ljubljanica.jpg | تصغير |
| dg/europe-a6.jpg | Godot13 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:HUN-2015-Budapest-Hungarian_Parliament_(Budapest)_2015-02.jpg | تصغير |
| dg/levant-a1.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Damascus,_Syria,_Street_in_the_Old_City_of_Damascus.jpg | تصغير |
| dg/levant-a2.jpg | derivative work: Anna Frodesiak (talk) | CC BY-SA 1.0 | https://commons.wikimedia.org/wiki/File:Nablus_panorama-cropped_enhanced.jpg | تصغير |
| dg/levant-a3.jpg | Jan Smith | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Jesus_baptism_site,_River_Jordan..jpg | تصغير |
| dg/levant-a4.jpg | Bernard Gagnon | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Aleppo_Citadel_05_-_Inner_gate.jpg | تصغير |
| dg/levant-a5.jpg | Freedom's Falcon | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Beqaa_valley_12.jpg | تصغير |
| dg/levant-a6.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Sea_of_Galilee.jpg | تصغير |
| dg/ksa-a1.jpg | B.alotaby | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Riyadh_Skyline.jpg | تصغير |
| dg/ksa-a2.jpg | Nepenthes | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Rub_al_Khali_002.JPG | تصغير |
| dg/ksa-a3.jpg | The Shura Council | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Saudi_Arabia.svg | تصغير |
| dg/ksa-a4.jpg | marviikad | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Al_Sawda_peak.jpg | تصغير |
| dg/ksa-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/ksa-a6.jpg | Ahmad AlHasanat | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Madain_Saleh_2017_02.jpg | تصغير |
| dg/kw-a1.jpg | Zairon | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Kuwait_City_Skyline_at_Night_5.jpg | تصغير |
| dg/kw-a2.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Kuwait.svg | تصغير |
| dg/kw-a3.jpg | Earth Science and Remote Sensing Unit, Lyndon B. Johnson Space Center | Public domain | https://commons.wikimedia.org/wiki/File:ISS067-E-1156_-_View_of_Earth_-_Bubiyan_Island_-_Persian_Gulf_-_Umm_Kasr_(cropped).jpg | تصغير |
| dg/kw-a4.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Kuwait.svg | تصغير |
| dg/kw-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/kw-a6.jpg | NASA/METI/AIST/Japan Space Systems, and U.S./Japan ASTER Science Team | Public domain | https://commons.wikimedia.org/wiki/File:Failaka_Island,_Kuwait_(ASTER).jpg | تصغير |
| dg/kwareas-a1.jpg | Salwa Farwaneh | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Pyramids_Mosque,_Salmiya,_Kuwait_City,_Kuwait_01.jpg | تصغير |
| dg/kwareas-a2.jpg | Zairon | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Al_Jahra_al-Qasr_al-Ahmar_Exterior_8.jpg | تصغير |
| dg/kwareas-a3.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Kuwait.svg | تصغير |
| dg/kwareas-a4.jpg | Zairon | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Kuwait_City_Souq_al-Mubarakeya_at_Night_01.jpg | تصغير |
| dg/kwareas-a5.jpg | غير معروف | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Kuwait.svg | تصغير |
| dg/kwareas-a6.jpg | Salwa Farwaneh Dameh | CC0 | https://commons.wikimedia.org/wiki/File:Khiran_Kuwait_in_the_80%27s.jpg | تصغير |
| dg/sy-a1.jpg | غير معروف | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Damascus_by_night.JPG | تصغير |
| dg/sy-a2.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Damascus,_Syria,_The_Umayyad_Mosque,_The_Courtyard,_Islamic_Art.jpg | تصغير |
| dg/sy-a3.jpg | NASA | Public domain | https://commons.wikimedia.org/wiki/File:Euphrates_Lake_and_River_from_ISS.jpg | تصغير |
| dg/sy-a4.jpg | Bernard Gagnon | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Temple_of_Bel,_Palmyra_02.jpg | تصغير |
| dg/sy-a5.jpg | فادي شاهين | Public domain | https://commons.wikimedia.org/wiki/File:Latakia_harbour.jpg | تصغير |
| dg/sy-a6.jpg | Someone35 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Snow_in_mount_hermon,_Golan_Heights.jpg | تصغير |
| dg/jo-a1.jpg | David Bjorgen | CC BY 2.5 | https://commons.wikimedia.org/wiki/File:Amman_Citadel.jpg | تصغير |
| dg/jo-a2.jpg | Diego Delso | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:The_Monastery,_Petra,_Jordan8.jpg | تصغير |
| dg/jo-a3.jpg | Berthold Werner | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Aqaba_BW_2.JPG | تصغير |
| dg/jo-a4.jpg | Berthold Werner | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Wadi_Rum_BW_16.JPG | تصغير |
| dg/jo-a5.jpg | لا روسا | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Jerash_Oval_Plaza_003.JPG | تصغير |
| dg/jo-a6.jpg | Faris El-Gwely | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Dead_Sea_from_Jordan.JPG | تصغير |
| dg/bh-a1.jpg | Zairon | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Manama_Manama_Skyline_04.jpg | تصغير |
| dg/bh-a2.jpg | Source: Drawn by SKopp, rewritten by Zscout370 | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Bahrain.svg | تصغير |
| dg/bh-a3.jpg | Greens n cornbread | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:King_Fahd_Causeway_bridge_num4.jpg | تصغير |
| dg/bh-a4.jpg | കാക്കര | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Tree_of_Life,_Bahrain_-_%E0%B4%9C%E0%B5%80%E0%B4%B5%E0%B4%A8%E0%B5%8D%E0%B4%B1%E0%B5%86_%E0%B4%AE%E0%B4%B0%E0%B4%82,_%E0%B4%AC%E0%B4%B9%E0%B5%8D%E0%B4%B1%E0%B5%88%E0%B5%BB_01.JPG | تصغير |
| dg/bh-a5.jpg | Joel from Manama, Bahrain | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Bahrain_Fort_1.jpg | تصغير |
| dg/bh-a6.jpg | Planet Labs, Inc. | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Bahrain_International_Circuit,_November_2,_2017_SkySat_(cropped).jpg | تصغير |
| dg/us-a1.jpg | Martin Falbisoner | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:US_Capitol_west_side.JPG | تصغير |
| dg/us-a2.jpg | Uploaded by Dbenbenn; edited by users such as Zscout370, Jacobolus, Indolences, and Technion. | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_the_United_States.svg | تصغير |
| dg/us-a3.jpg | Diego Delso | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Parque_nacional_y_reserva_Denali,_Alaska,_Estados_Unidos,_2017-08-30,_DD_72.jpg | تصغير |
| dg/us-a4.jpg | Diliff | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Bixby_Creek_Bridge,_California,_USA_-_May_2013.jpg | تصغير |
| dg/us-a5.jpg | Photograph:  Radomianin | Public domain | https://commons.wikimedia.org/wiki/File:California_State_Capitol_(top),_NW_view_up.jpg | تصغير |
| dg/us-a6.jpg | Jokazoo | CC0 | https://commons.wikimedia.org/wiki/File:View_of_Waikiki_from_Diamond_Head.jpg | تصغير |
| dg/eg-a1.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Cairo_skyline,_Nile_River,_Egypt.jpg | تصغير |
| dg/eg-a2.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Nile_River,_Felucca_boats,_Aswan,_Egypt.jpg | تصغير |
| dg/eg-a3.jpg | Envisat satellite | CC BY-SA 3.0 igo | https://commons.wikimedia.org/wiki/File:Suez_Canal_-_Envisat.jpg | تصغير |
| dg/eg-a4.jpg | Petar Milošević | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Great_Sphinx_of_Giza_(%D8%A3%D8%A8%D9%88_%D8%A7%D9%84%D9%87%D9%88%D9%84).jpg | تصغير |
| dg/eg-a5.jpg | Berthold Werner | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Katharinenkloster_Sinai_BW_2.jpg | تصغير |
| dg/eg-a6.jpg | cheesy42 | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Qattara_Depression_(March_2007).jpg | تصغير |
| dg/ly-a1.jpg | Cüneyt Türksen | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:The_Green_Square_at_Tripoli,_Libya_-_panoramio.jpg | تصغير |
| dg/ly-a2.jpg | Waves of Editing | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Counterfeit_East_Libya_dinar_-_1_dinar_coin_-_reverse.jpg | تصغير |
| dg/ly-a3.jpg | Gabrielle22fkflmd | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Benghazi_maisons_italiennes.jpg | تصغير |
| dg/ly-a5.jpg | bobrayner | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Theatre,_Leptis_Magna,_Libya.jpg | تصغير |
| dg/ly-a6.jpg | Franzfoto | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Ghadames_-_Altstadt,_Thermalquelle.jpg | تصغير |
| dg/iq-a1.jpg | Chairman of the Joint Chiefs of Staff from Washington D.C, United States | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Tigris_River_in_Baghdad_(2016).jpg | تصغير |
| dg/iq-a2.jpg | Christiaan Briggs | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Boat_on_Euphrates.jpg | تصغير |
| dg/iq-a3.jpg | Rictor Norton | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Ishtar_Gate_at_Berlin_Museum.jpg | تصغير |
| dg/iq-a4.jpg | David Stanley from Nanaimo, Canada | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Malwiya_Minaret_(30553349415).jpg | تصغير |
| dg/iq-a5.jpg | en:User:Hardnfast | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Ancient_ziggurat_at_Ali_Air_Base_Iraq_2005.jpg | تصغير |
| dg/iq-a6.jpg | Unknown authorUnknown author | CC0 | https://commons.wikimedia.org/wiki/File:Chibaish_Marches,_Iraq_-_An_Nasiriyah.jpg | تصغير |
| dg/lb-a1.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Beirut_skyline,_Beirut,_Lebanon.jpg | تصغير |
| dg/lb-a2.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Cedars_of_God_(Lebanon_cedar_forest),_Lebanon.jpg | تصغير |
| dg/lb-a3.jpg | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Lebanon,_Baalbek,_Temple_of_Bacchus_2.jpg | تصغير |
| dg/lb-a4.jpg | kcakduman | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Upper_Jeita_Grotto.jpg | تصغير |
| dg/lb-a5.jpg | Hachoumi92 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Qurnat_as_sawda_early_summer.jpg | تصغير |
| dg/lb-a6.jpg | Original uploader was Eternalsleeper at en.wikipedia | Public domain | https://commons.wikimedia.org/wiki/File:South_litani_river.JPG | تصغير |
| dg/qa-a1.jpg | P. Hughes | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Doha_-_West_Bay_Skyline_04.jpg | تصغير |
| dg/qa-a2.jpg | AFL Architects on Vimeo.com | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Rendering_of_Lusail_Stadium_upon_completion.jpg | تصغير |
| dg/qa-a3.jpg | See File history below for details. | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Qatar.svg | تصغير |
| dg/qa-a4.jpg | km2bp @ Mapillary.com | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Qatar_Cool_Plant_in_The_Pearl-Qatar.jpg | تصغير |
| dg/qa-a5.jpg | See File history below for details. | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Qatar.svg | تصغير |
| dg/qa-a6.jpg | P. Hughes | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Qatar_-_Al_Zubarah_Fort_01.jpg | تصغير |
| dg/ps-a1.jpg | Godot13 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Jerusalem-2013-Temple_Mount-Al-Aqsa_Mosque_01.jpg | تصغير |
| dg/ps-a2.jpg | Ralf Roletschek | GFDL 1.2 | https://commons.wikimedia.org/wiki/File:16-04-04-Felsendom-Tempelberg-Jerusalem-RalfR-WAT_6385.jpg | تصغير |
| dg/ps-a3.jpg | Madosophy Ahmad | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Ibrahimi_mosque_-Hebron.jpg | تصغير |
| dg/ps-a4.jpg | Diego Delso | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Church_of_Saint_Catherine_of_Alexandria_at_the_Basilica_of_the_Nativity,_Bethlehem,_Palestine2.jpg | تصغير |
| dg/ps-a5.jpg | Bukvoed | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Jericho-6005-hisham-palace.jpg | تصغير |
| dg/ps-a6.jpg | Godot13 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:ISR-2013-Aerial-Jaffa-Port_of_Jaffa.jpg | تصغير |
| dg/ae-a1.jpg | FritzDaCat | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Abu_Dhabi_Skyline_fron_Corniche_Rd.JPG | تصغير |
| dg/ae-a2.jpg | Laika ac | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Burj_Khalifa_(16260269606).jpg | تصغير |
| dg/ae-a3.jpg | Abdulla Mohammed Al Maainah | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_the_United_Arab_Emirates.svg | تصغير |
| dg/ae-a4.jpg | Abdulla Mohammed Al Maainah | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_the_United_Arab_Emirates.svg | تصغير |
| dg/ae-a5.jpg | IbrahimKumar | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:View_of_the_top_of_Jabal_Bil_Ays_-_Jebel_Jais_and_its_southern_slope.jpg | تصغير |
| dg/ae-a6.jpg | Saschaporsche | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Visitors_Louvre_Abu_Dhabi.jpg | تصغير |
| dg/om-a1.jpg | Mostafameraji | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Sultan_Qaboos_Grand_Mosque_(1).jpg | تصغير |
| dg/om-a2.jpg | See File history below for details. | OGL-om 1.0 | https://commons.wikimedia.org/wiki/File:Flag_of_Oman.svg | تصغير |
| dg/om-a3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/om-a4.jpg | albinfo | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Jebel_Shams_plateau.jpg | تصغير |
| dg/om-a5.jpg | Banja-Frans Mulder | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Fjords_near_Khasab,_Oman_-_panoramio.jpg | تصغير |
| dg/om-a6.jpg | NASA | Public domain | https://commons.wikimedia.org/wiki/File:Masirah.jpg | تصغير |
| dg/landmark-a1.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/landmark-a2.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/landmark-a3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/landmark-a4.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/landmark-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/landmark-a6.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a1.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a2.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a4.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/wonders-a6.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a1.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a2.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a4.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/dress-a6.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a1.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a2.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a3.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a4.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a5.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/oldflags-a6.jpg | مرسومة بالكود | Natural Earth (ملكية عامة) | https://www.naturalearthdata.com/ | خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة |
| dg/currency-a2.jpg | The Shura Council | Public domain | https://commons.wikimedia.org/wiki/File:Flag_of_Saudi_Arabia.svg | تصغير |

## الأغلفة
- `fj/c/dg-passport.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 1)
- `fj/c/dg-landmark.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 2)
- `fj/c/dg-wonders.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 3)
- `fj/c/dg-currency.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 4)
- `fj/c/dg-airport.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 5)
- `fj/c/dg-flagdesc.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 7)
- `fj/c/dg-oldflags.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 8)
- `fj/c/dg-city.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 9)
- `fj/c/dg-dress.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 1)
- `fj/c/dg-world.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 2)
- `fj/c/dg-capcur.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 3)
- `fj/c/dg-leaders.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 4)
- `fj/c/dg-europe.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 5)
- `fj/c/dg-levant.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 6)
- `fj/c/dg-ksa.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 7)
- `fj/c/dg-kw.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 8)
- `fj/c/dg-kwareas.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc04.png، الخانة 3)
- `fj/c/dg-sy.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc02.png، الخانة 9)
- `fj/c/dg-jo.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 1)
- `fj/c/dg-bh.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 2)
- `fj/c/dg-us.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 3)
- `fj/c/dg-eg.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 4)
- `fj/c/dg-ly.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 5)
- `fj/c/dg-iq.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 6)
- `fj/c/dg-lb.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 7)
- `fj/c/dg-qa.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 8)
- `fj/c/dg-ps.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc03.png، الخانة 9)
- `fj/c/dg-ae.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc04.png، الخانة 1)
- `fj/c/dg-om.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc04.png، الخانة 2)
- `fj/c/dg-maps.webp`: رسمة ChatGPT بأسلوب فنجان (sheet_dgc01.png، الخانة 6)