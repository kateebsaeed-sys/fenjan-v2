# (cat, idx): dict of changes. keys: L (level), q (question text), a (answer), e (emoji), sp (speak text)
# To replace a question fully use new=[...]. Indexes stay the same (packs + image numbering depend on order).
SP = lambda w: {"speak": {"t": w, "l": "en-US"}}
def word(level, w, ar):
    return [level, f"ما معنى كلمة «⁨{w}⁩» بالعربي؟", ar, "", SP(w)]
F = {}
def fx(cat, i, **kw):
    d = F.setdefault((cat, i), {})
    if 'new' in kw: d.clear()
    d.update(kw)

# en-jobs
fx("en-jobs", 61, e="🧑‍🌾🐑")
fx("en-jobs", 66, a="ممرض / ممرضة")
fx("en-jobs", 69, a="سكرتير / سكرتيرة")
fx("en-jobs", 78, new=word(3, "Blacksmith", "حدّاد"))
# en-fruits (duplicates with veg replaced in place)
fx("en-fruits", 18, new=word(2, "Lime", "ليمون أخضر صغير (ليم)"))
fx("en-fruits", 19, new=word(3, "Tamarind", "تمر هندي"))
fx("en-fruits", 20, a="⁨Palm tree⁩ (نخلة)")
# en-veg
fx("en-veg", 13, new=word(3, "Jute mallow (Molokhia)", "ملوخية"))
fx("en-veg", 18, new=word(2, "Spring onion", "بصل أخضر"))
fx("en-veg", 52, a="بصل صغير (شالوت)")
# en-animals
fx("en-animals", 18, a="⁨Unicorn⁩ (حصان أسطوري بقرن / يونيكورن)")
fx("en-animals", 45, a="⁨Sloth⁩ (حيوان الكسلان)")
fx("en-animals", 46, a="⁨Otter⁩ (ثعلب الماء / قضاعة)")
fx("en-animals", 58, a="⁨Orangutan⁩ (إنسان الغاب / أورانغوتان)")
fx("en-animals", 68, a="حَمَل (خروف صغير)")
fx("en-animals", 73, a="قطة صغيرة (هُريرة)")
fx("en-animals", 74, a="صغير الغزال (خِشف)")
fx("en-animals", 76, a="قطيع (ذئاب أو كلاب)")
fx("en-animals", 82, a="نمر أسود (بانثر)")
# en-animals
fx("en-animals", 88, new=word(2, "Arabian leopard", "النمر العربي"))
# en-birds (duplicates with animals / same emoji replaced in place)
fx("en-birds", 13, a="⁨Goose⁩ (إوزّة)", e="🪿", L=2)
fx("en-birds", 14, new=word(3, "Hoopoe", "هدهد"))
fx("en-birds", 17, a="⁨Caterpillar⁩ (يرقة / دودة)")
fx("en-birds", 31, a="⁨Lobster⁩ (كركند / استاكوزا)")
fx("en-birds", 44, new=word(3, "Firefly", "يراعة (حشرة مضيئة)"))
fx("en-birds", 46, new=word(3, "Kingfish", "كنعد"))
fx("en-birds", 47, new=word(3, "Grouper", "هامور"))
fx("en-birds", 56, a="نسر آكل الجيف (رخمة)")
fx("en-birds", 60, a="عندليب (هَزار)")
fx("en-birds", 71, a="لُخمة (سمكة الراي)")
fx("en-birds", 75, a="بطلينوس (نوع من المحار)")
fx("en-birds", 76, a="محار اللؤلؤ (أويستر)")
# en-food
fx("en-food", 6, a="⁨Falafel⁩ (فلافل)", e="🧆", L=1)
fx("en-food", 19, a="⁨Stew⁩ (يخنة / مرق)")
fx("en-food", 25, a="⁨Dumpling⁩ (فطيرة محشية مسلوقة / دامبلينج)")
fx("en-food", 26, a="⁨Shawarma (Pita)⁩ (شاورما / خبز محشي)", e="🥙")
fx("en-food", 34, a="⁨Soft drink⁩ (مشروب غازي)")
fx("en-food", 39, a="⁨Cookie⁩ (بسكويت / كوكيز)")
fx("en-food", 52, a="⁨Flatbread⁩ (خبز رقاق / خبز عربي)")
fx("en-food", 67, a="زبادي (روب)")
GEN = "ما اسم هذا بالإنجليزي؟"
fx("en-jobs", 19, a="⁨Soldier⁩ (جندي)", e="🪖")
fx("en-fruits", 20, a="⁨Palm tree⁩ (نخلة)", q="ما اسم هذه الشجرة بالإنجليزي؟")
fx("en-fruits", 22, q=GEN)  # peanuts
for i in (17,21,22,23): fx("en-veg", i, q=GEN)  # sprout, salad, herbs, wheat
# en-clothes
fx("en-clothes", 12, a="⁨High-heeled shoe⁩ (حذاء بكعب عالٍ)")
fx("en-clothes", 14, a="⁨Hiking boot⁩ (حذاء جبلي / بوت)")
fx("en-clothes", 15, a="⁨Flip-flops (Slippers)⁩ (شبشب / نعال)")
fx("en-clothes", 17, a="⁨Top hat⁩ (قبعة رسمية طويلة)")
# en-vehicles
fx("en-vehicles", 12, a="⁨Scooter (Moped)⁩ (دراجة نارية صغيرة / سكوتر)")
fx("en-vehicles", 16, a="⁨Skateboard⁩ (لوح تزلج / سكيت بورد)")
fx("en-vehicles", 33, a="⁨Ferris wheel⁩ (دولاب الهواء / عجلة دوّارة)")
fx("en-vehicles", 37, a="⁨Roadwork (Construction)⁩ (أعمال طرق / إنشاءات)")
for i in (22,23,26,33,34,35,36,37,38,39,40,41,42,43,46): fx("en-vehicles", i, q=GEN)
DRAW = set()   # emoji questions that get a Fenjan drawing instead of a 3D emoji
def dr(cat, *ii):
    for i in ii: DRAW.add((cat, i))
dr("en-veg", 19)          # 🎃 is a Halloween face
dr("en-food", 55, 36)     # oden skewer, water drop
# en-objects
fx("en-objects", 34, a="⁨Flashlight⁩ (مصباح يدوي / كشّاف)")
fx("en-objects", 43, a="⁨Nut and bolt⁩ (صامولة وبرغي)")
fx("en-objects", 83, a="⁨Nesting dolls⁩ (دمى متداخلة / ماتريوشكا)")
fx("en-objects", 85, a="⁨Dagger (Khanjar)⁩ (خنجر)")
fx("en-objects", 90, a="⁨Hand fan⁩ (مروحة يدوية)", e="🪭")
fx("en-objects", 96, new=word(3, "Doormat", "دعّاسة (ممسحة أرجل)"))
fx("en-objects", 99, a="مرتبة (فرشة سرير)")
dr("en-objects", 58, 59)  # cup/glass share emoji with coffee/milk
# en-tech
fx("en-tech", 3, a="⁨Pager⁩ (جهاز نداء / بيجر)")
fx("en-tech", 23, a="⁨Power bank⁩ (شاحن متنقل / باور بانك)", L=2)
fx("en-tech", 24, a="⁨Router⁩ (راوتر / موزّع إنترنت)", L=2)
fx("en-tech", 29, a="⁨Drone⁩ (طائرة بدون طيار / درون)")
fx("en-tech", 57, a="مخترق (هاكر)")
dr("en-tech", 23, 24, 27, 29)
dr("en-jobs", 44)
for i in (28,30,31,32,33): fx("en-tech", i, q=GEN)
# en-body
fx("en-body", 0, a="⁨Eyes⁩ (عينان)")
fx("en-body", 19, a="⁨Thumbs up⁩ (إعجاب / إبهام لأعلى)")
fx("en-body", 36, a="⁨Sick (Fever)⁩ (مريض / حرارة)")
fx("en-body", 44, a="⁨Crutch⁩ (عكّاز)", e="🩼", L=2)
fx("en-body", 60, a="معدة / بطن")
dr("en-body", 31, 32, 33)
# fruits 20 again: palm tree lives in en-nature
fx("en-fruits", 20, new=word(1, "Fruit salad", "سلطة فواكه"))
fx("en-veg", 17, new=word(2, "Green beans", "فاصوليا خضراء"))
fx("en-veg", 22, new=word(1, "Vegetables", "خضروات"))
# en-nature
fx("en-nature", 6, a="⁨Lightning⁩ (برق)")
fx("en-nature", 15, a="⁨Partly cloudy⁩ (غائم جزئياً)", e="🌤️")
fx("en-nature", 23, a="⁨Snowy mountain⁩ (جبل ثلجي)")
fx("en-nature", 24, a="⁨Mountain (Hill)⁩ (جبل / تلّة)")
fx("en-nature", 46, a="⁨Shooting star⁩ (شهاب)")
fx("en-nature", 52, a="⁨New moon⁩ (مُحاق / قمر جديد)", e="🌑", L=3)
fx("en-nature", 57, a="عاصف (فيه رياح قوية)")
# en-sports
dr("en-sports", 52, 31, 43)
dr("en-jobs", 42, 47, 48)
fx("en-sports", 44, a="⁨Roller skates⁩ (تزلج بالعجلات / باتيناج)", e="🛼")
fx("en-sports", 45, a="⁨Playing card (Joker)⁩ (ورقة لعب / جوكر)")
fx("en-sports", 46, a="⁨Frisbee (Flying disc)⁩ (قرص طائر / فريسبي)", e="🥏", L=2)
fx("en-sports", 47, a="⁨Boomerang⁩ (بومرانج)", e="🪃", L=3)
fx("en-sports", 55, new=word(2, "Whistle", "صافرة"))
fx("en-sports", 60, a="ملعب (استاد)")
fx("en-sports", 74, a="تمارين الإطالة (تمديد العضلات)")
# en-places
dr("en-places", 6, 8, 33, 40, 41, 42, 43, 44)
dr("en-jobs", 15)
fx("en-places", 22, a="⁨Roller coaster⁩ (قطار الموت / رولر كوستر)")
fx("en-places", 31, a="⁨City⁩ (مدينة)", e="🏙️")
fx("en-places", 33, a="⁨Airport⁩ (مطار)")
fx("en-places", 35, a="⁨Park⁩ (حديقة عامة / منتزه)", e="🏞️")
fx("en-places", 37, a="⁨Playground⁩ (ملعب أطفال)", e="🛝")
fx("en-places", 39, a="⁨Shopping (Shopping bags)⁩ (تسوّق / أكياس تسوّق)", q=GEN)
fx("en-places", 40, a="⁨Restaurant⁩ (مطعم)")
fx("en-places", 42, a="⁨Cinema (Movie theater)⁩ (سينما)")
fx("en-vehicles", 33, a="⁨Sled⁩ (مزلجة)", e="🛷", L=3, q="ما اسم هذه المركبة بالإنجليزي؟")
fx("en-vehicles", 34, a="⁨Tram⁩ (ترام)", e="🚃", L=2, q="ما اسم هذه المركبة بالإنجليزي؟")
fx("en-vehicles", 42, a="⁨Siren (Police light)⁩ (ضوء الإنذار / سفتي)", e="🚨")
# en-body extra dups
fx("en-body", 40, a="⁨Skull⁩ (جمجمة)", e="💀", L=2)
fx("en-body", 43, a="⁨Hearing aid⁩ (سماعة أذن طبية)", e="🦻", L=3)
fx("en-body", 47, a="⁨Massage⁩ (تدليك / مساج)", e="💆", L=2)
# en-feelings
fx("en-feelings", 27, a="⁨Expressionless (Blank)⁩ (وجه بلا تعبير)", e="😑", L=3)
fx("en-feelings", 30, a="⁨Hot⁩ (حرّان / متعرّق)")
fx("en-feelings", 32, a="⁨Yummy (Delicious)⁩ (لذيذ)")
fx("en-feelings", 36, a="⁨Rolling eyes⁩ (يقلب عينيه باستياء)")
fx("en-feelings", 46, a="⁨Mind blown⁩ (مصدوم جداً / عقله انفجر)")
fx("en-feelings", 48, a="⁨Crazy (Goofy)⁩ (مجنون / مستهبل)", e="🤪")
fx("en-feelings", 54, a="⁨Saluting⁩ (يؤدّي التحية)", e="🫡")
for i in (49,50,51,52,53,54): fx("en-feelings", i, q=GEN)
fx("en-feelings", 66, a="متفائل (عنده أمل)")
fx("en-feelings", 68, a="متوتر (تحت ضغط)")
# en-actions: every emoji question gets a drawing of someone doing the action
dr("en-actions", *range(0, 60))
fx("en-actions", 10, a="⁨Juggle⁩ (يلعب بالكرات / خفّة يد)")
fx("en-actions", 42, a="⁨Shrug⁩ (يهزّ كتفيه / لا أدري)")
fx("en-actions", 44, a="⁨Snore⁩ (يشخر)")
fx("en-actions", 45, a="⁨Fish⁩ (يصطاد سمك)")
# en-colors
fx("en-colors", 0, a="⁨Red⁩ (أحمر)")
fx("en-colors", 5, a="⁨Purple⁩ (بنفسجي / أرجواني)")
fx("en-colors", 11, a="⁨Light blue⁩ (أزرق فاتح / سماوي)")
fx("en-colors", 16, a="⁨Square⁩ (مربع)")
fx("en-colors", 20, new=word(2, "Semicircle", "نصف دائرة"))
fx("en-feelings", 52, e="💕")
dr("en-sports", 53, 54)
# en-family / dups
fx("en-body", 29, a="⁨Fingers⁩ (أصابع اليد)", e="🖐️")
fx("en-body", 30, a="⁨OK sign⁩ (علامة تمام / أوكي)", e="👌")
fx("en-family", 7, a="⁨Grey-haired person⁩ (شخص شعره أبيض / شايب)", e="🧑‍🦳")
fx("en-jobs", 18, a="⁨Nanny (Babysitter)⁩ (مربّية أطفال)", e="🧑‍🍼", L=2)
dr("en-family", 14)
fx("en-family", 39, a="ابن أو بنت العم أو الخال")
fx("en-family", 58, a="أخ أو أخت (شقيق)")
def opp(level, w, ans):
    return [level, f"ما عكس كلمة «⁨{w}⁩» بالإنجليزي؟", ans, "", SP(w)]
O = "en-opposites"
fx(O, 6, a="⁨Young⁩ (صغير في السن) — وتُقبل ⁨New⁩ (جديد)")
fx(O, 7, new=opp(1, "Left", "⁨Right⁩ (يمين)"))
fx(O, 10, new=opp(1, "Correct", "⁨Wrong (Incorrect)⁩ (خطأ)"))
fx(O, 15, a="⁨Soft⁩ (ليّن / ناعم) — وتُقبل ⁨Easy⁩ (سهل)")
fx(O, 29, a="⁨Blunt⁩ (غير حادّ / كليل)")
fx(O, 33, a="⁨Free⁩ (متفرّغ / فاضي)")
fx(O, 38, a="⁨Depart (Leave)⁩ (يغادر)")
fx(O, 41, a="⁨Decrease⁩ (ينقص / يقلّ)")
fx(O, 48, a="⁨Contract (Shrink)⁩ (ينكمش)")
fx(O, 50, a="⁨Urban⁩ (حضري / مدني)")
fx(O, 51, new=opp(3, "Selfish", "⁨Selfless (Generous)⁩ (غير أناني / كريم)"))
fx(O, 60, a="⁨End (Finish)⁩ (ينتهي)")
fx(O, 70, a="⁨End (Ending)⁩ (نهاية)")
def phr(level, w, ar):
    return [level, f"ما معنى العبارة «⁨{w}⁩»؟", ar, "", SP(w)]
P = "en-phrases"
fx(P, 12, a="عفواً / على الرحب والسعة")
fx(P, 42, a="أودّ أن أطلب قهوة")
fx(P, 52, a="شو الأخبار؟ / كيف الحال؟")
fx(P, 57, new=phr(3, "Could you do me a favor?", "هل تستطيع أن تخدمني بشيء؟ (تسوّي لي معروف)"))
fx(P, 60, new=phr(2, "Sorry I'm late", "آسف على التأخير"))
fx(P, 61, a="يرحمك الله (تُقال لمن عطس)")
I = "en-idioms"
fx(I, 40, a="يمزح معه / يضحك عليه مزحاً")
fx(I, 41, a="جبنا طاريه وجا (ذُكر الغائب فحضر)")
fx(I, 49, a="لا نجاح بدون تعب (من طلب العلا سهر الليالي)")
G = "en-grammar"
fx(G, 20, a="⁨Read⁩ (تُنطق «رِد» مثل Red)")
fx(G, 89, a="⁨Fish⁩ (أو ⁨Fishes⁩)")
fx(G, 103, a="⁨Radii⁩ (أو ⁨Radiuses⁩)")
V = "en-vocab"
def voc(level, w, ar):
    return [level, f"ما معنى كلمة «⁨{w}⁩»؟", ar, "", SP(w)]
fx(V, 2, new=voc(1, "Kind", "طيّب / لطيف"))
fx(V, 9, new=voc(1, "Friendly", "ودود (اجتماعي)"))
fx(V, 17, new=voc(1, "Promise", "وعد"))
fx(V, 19, new=voc(2, "Confident", "واثق من نفسه"))
fx(V, 53, a="قديم انتهى استخدامه (عفا عليه الزمن)")
fx(V, 74, a="يتكلّم بطلاقة")
fx(V, 76, new=voc(2, "Punctual", "ملتزم بالمواعيد"))

fx("en-actions", 87, new=word(2, "Fold", "يطوي"))
fx("en-sports", 60, new=word(2, "Draw (Tie)", "تعادل"))
dr("en-jobs", 41, 62, 63)
dr("en-vehicles", 44)
dr("en-jobs", 16,20,22,23,24,25,26,29,30,31,32,33,34,35,36,37,38,39,40,43,45,49,50,51,52,53,54,55,56,57,58,59,60,61,64,65)
dr("en-family", 0, 11, 12, 13)
