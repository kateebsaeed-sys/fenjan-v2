# استبدال بطاقات الجواب المرسومة بصور حقيقية (شعارات وصور ويكيميديا)
CR = 'صورة: ويكيميديا كومنز'
def L(key, t, sub=None): return dict(club=dict(n=t, c=['#fff', '#fff'], s='solid', img=f'crests/k-{key}.png'), t=t, sub=sub, tt=285, st=395)
def W(path, t, sub=None): return dict(wphoto=path, credit=CR, t=t, sub=sub, tt=300, st=398)
def A(path, t, sub=None): return dict(art=path, t=t, sub=sub, tt=305, st=400)
OV = {
 ('fbk-missing',5): L('ahlisa',"الأهلي السعودي"),
 ('fbk-general',1): W('real/uclcup.jpg',"ذات الأذنين"),
 ('fbk-general',4): L('fifa',"1904","تأسيس فيفا"),
 ('fbk-general',5): W('real/homefifa.jpg',"زيورخ","مقر فيفا"),
 ('fbk-ksa',4): L('roshn',"دوري روشن"),
 ('fbk-ksa',5): L('ettifaq',"الدمام","نادي الاتفاق"),
 ('fbk-afc',1): L('afc',"AFC","الاتحاد الآسيوي"),
 ('fbk-afc',2): L('ahlisa',"الأهلي","بطل 2025"),
 ('fbk-afc',3): L('sadd',"السد","بطل 2011"),
 ('fbk-afc',4): L('urawa',"أوراوا","3 ألقاب"),
 ('fbk-afc',5): L('pohang',"بوهانغ ستيلرز","3 ألقاب"),
 ('fbk-youth',3): L('arabcont',"المقاولون العرب"),
 ('fbk-youth',5): L('newells',"نيولز أولد بويز"),
 ('fbk-laliga',2): W('stadiums/metropolitano.jpg',"ميتروبوليتانو"),
 ('fbk-laliga',3): L('bilbao',"أتلتيك بيلباو"),
 ('fbk-laliga',5): L('atletico',"أتلتيكو مدريد","بطل 2014"),
 ('fbk-kuwait',0): L('kuwaitsc',"نادي الكويت","الأكثر تتويجاً"),
 ('fbk-kuwait',2): A('real/kw-two.jpg',"القادسية والعربي","17 لقب"),
 ('fbk-kuwait',4): L('kuwaitsc',"نادي الكويت","كأس الاتحاد الآسيوي"),
 ('fbk-kuwait',5): L('kuwaitsc',"3 مرات","2009 و2012 و2013"),
 ('fbk-clasico',0): W('real/clasico.jpg',"ريال × برشلونة"),
 ('fbk-clasico',3): W('stadiums/bernabeu.jpg',"6-2","برشلونة في البرنابيو"),
 ('fbk-clasico',4): W('stadiums/campnou.jpg',"5-0","المانيتا"),
 ('fbk-egypt',0): L('ahly',"الأهلي","الأكثر تتويجاً"),
 ('fbk-egypt',1): W('real/cairostad2.jpg',"الأهلي × الزمالك"),
 ('fbk-egypt',3): L('ahly',"الأهلي","نادي القرن"),
 ('fbk-egypt',4): L('ismaily',"الإسماعيلي","الدراويش"),
 ('fbk-egypt',5): L('ittihadalex',"الإسكندرية","الاتحاد السكندري"),
 ('fbk-caf',0): L('ahly',"الأهلي","الأكثر تتويجاً"),
 ('fbk-caf',1): L('caf',"CAF","الاتحاد الأفريقي"),
 ('fbk-caf',2): L('wydad',"الوداد"),
 ('fbk-caf',3): L('esperance',"الترجي"),
 ('fbk-caf',4): L('mazembe',"مازيمبي","5 ألقاب"),
 ('fbk-caf',5): L('sundowns',"صنداونز","بطل 2016"),
 ('fbk-seriea',2): W('real/madonnina.jpg',"ديلا مادونينا"),
 ('fbk-seriea',4): W('stadiums/sansiro.jpg',"سان سيرو"),
 ('fbk-ucl',4): L('porto',"بورتو","بطل 2004"),
 ('fbk-jordan',0): L('faisaly',"الفيصلي","الأكثر تتويجاً"),
 ('fbk-jordan',1): W('real/ammanstad.jpg',"الفيصلي × الوحدات"),
 ('fbk-jordan',2): L('faisaly',"النسور الزرق","الفيصلي"),
 ('fbk-jordan',3): L('hussein',"إربد","نادي الحسين"),
 ('fbk-jordan',4): L('faisaly',"مرتين","2005 و2006"),
 ('fbk-jordan',5): L('shabab',"شباب الأردن","بطل 2007"),
 ('fbk-wc26',0): L('wc26logo',"104 مباريات"),
 ('fbk-wc26',2): W('stadiums/metlife.jpg',"ملعب ميتلايف","نهائي 2026"),
 ('fbk-copa',0): L('conmebol',"أمريكا الجنوبية"),
}
G = ['g-ball', 'g-net', 'g-corner', 'g-boots', 'g-gloves', 'g-whistle', 'g-pitch', 'g-tunnel', 'g-night', 'g-trophies', 'g-pen', 'g-ball2']
TH = {'fbk-ksa': ['kfs'], 'fbk-afc': ['acl'], 'fbk-caf': ['afcon'], 'fbk-afcon': ['afcon'], 'fbk-euro': ['euro'], 'fbk-wc26': ['wc26b'], 'fbk-ucl': ['uclcup'], 'fbk-copa': ['copacup'], 'fbk-egypt': ['cairostad']}
def pool(cid, idx):
    th = TH.get(cid, []); rest = [G[(idx * 5 + k) % len(G)] for k in range(12)]
    out = th + [g for g in rest if g not in th]
    return out[:6]
