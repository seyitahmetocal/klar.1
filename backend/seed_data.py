"""Static seed content for German A1+A2 course (Turkish speakers).
Used as initial seed only — admin can add/edit content via /admin endpoints.
"""

COURSE = {
    "id": "a1",
    "title": "A1 - Başlangıç",
    "description": "Almanca'ya ilk adımınız",
    "units": [
        {
            "id": "u1",
            "title": "Selamlaşma",
            "icon": "hand",
            "color": "primary",
            "lessons": [
                {
                    "id": "l1",
                    "title": "Merhaba & Hoşçakal",
                    "xp": 15,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Merhaba' Almanca nasıl söylenir?", "options": ["Hallo", "Tschüss", "Danke", "Bitte"], "correct": "Hallo"},
                        {"type": "multiple_choice", "prompt_tr": "'Tschüss' ne demek?", "options": ["Merhaba", "Hoşçakal", "Lütfen", "Teşekkür"], "correct": "Hoşçakal"},
                        {"type": "translate", "prompt_tr": "Almancaya çevir: 'Günaydın'", "options": ["Guten Morgen", "Guten Abend", "Gute Nacht", "Hallo"], "correct": "Guten Morgen"},
                        {"type": "match", "pairs": [["Hallo", "Merhaba"], ["Tschüss", "Hoşçakal"], ["Guten Tag", "İyi günler"], ["Gute Nacht", "İyi geceler"]]},
                        {"type": "sentence_builder", "prompt_tr": "'İyi akşamlar' cümlesini kur", "words": ["Abend", "Guten", "Hallo"], "correct": ["Guten", "Abend"]},
                    ],
                },
                {
                    "id": "l2",
                    "title": "Tanışma",
                    "xp": 15,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Benim adım Ali' nasıl denir?", "options": ["Ich heiße Ali", "Du heißt Ali", "Er heißt Ali", "Wir heißen Ali"], "correct": "Ich heiße Ali"},
                        {"type": "translate", "prompt_tr": "Çevir: 'Adın ne?'", "options": ["Wie heißt du?", "Wie geht's?", "Wer bist du?", "Was machst du?"], "correct": "Wie heißt du?"},
                        {"type": "multiple_choice", "prompt_tr": "'Memnun oldum' Almanca?", "options": ["Freut mich", "Danke", "Bitte", "Entschuldigung"], "correct": "Freut mich"},
                        {"type": "match", "pairs": [["Ich", "Ben"], ["Du", "Sen"], ["Er", "O (erkek)"], ["Sie", "O (kadın)"]]},
                        {"type": "sentence_builder", "prompt_tr": "'Adım Maria' cümlesini kur", "words": ["heiße", "Ich", "Maria", "bin"], "correct": ["Ich", "heiße", "Maria"]},
                    ],
                },
            ],
        },
        {
            "id": "u2",
            "title": "Sayılar & Renkler",
            "icon": "palette",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l3",
                    "title": "1'den 10'a Sayılar",
                    "xp": 15,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Beş' Almanca?", "options": ["fünf", "vier", "sechs", "sieben"], "correct": "fünf"},
                        {"type": "multiple_choice", "prompt_tr": "'drei' kaç demek?", "options": ["2", "3", "4", "5"], "correct": "3"},
                        {"type": "match", "pairs": [["eins", "Bir"], ["zwei", "İki"], ["drei", "Üç"], ["vier", "Dört"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'On'", "options": ["zehn", "neun", "acht", "sieben"], "correct": "zehn"},
                        {"type": "sentence_builder", "prompt_tr": "'İki kitap' cümlesini kur", "words": ["zwei", "Bücher", "ein", "drei"], "correct": ["zwei", "Bücher"]},
                    ],
                },
                {
                    "id": "l4",
                    "title": "Renkler",
                    "xp": 15,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Kırmızı' Almanca?", "options": ["rot", "blau", "grün", "gelb"], "correct": "rot"},
                        {"type": "match", "pairs": [["blau", "Mavi"], ["grün", "Yeşil"], ["gelb", "Sarı"], ["schwarz", "Siyah"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Beyaz'", "options": ["weiß", "schwarz", "grau", "rosa"], "correct": "weiß"},
                        {"type": "multiple_choice", "prompt_tr": "'grün' ne demek?", "options": ["Yeşil", "Mavi", "Sarı", "Mor"], "correct": "Yeşil"},
                        {"type": "sentence_builder", "prompt_tr": "'Kırmızı araba' cümlesini kur", "words": ["rotes", "Auto", "ein", "blau"], "correct": ["ein", "rotes", "Auto"]},
                    ],
                },
                {
                    "id": "l4b",
                    "title": "11-20 Sayılar",
                    "xp": 15,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'On bir' Almanca?", "options": ["elf", "zwölf", "zehn", "neun"], "correct": "elf"},
                        {"type": "multiple_choice", "prompt_tr": "'fünfzehn' kaç demek?", "options": ["14", "15", "16", "50"], "correct": "15"},
                        {"type": "match", "pairs": [["elf", "11"], ["zwölf", "12"], ["dreizehn", "13"], ["zwanzig", "20"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'On sekiz'", "options": ["achtzehn", "siebzehn", "neunzehn", "sechzehn"], "correct": "achtzehn"},
                        {"type": "sentence_builder", "prompt_tr": "'Yirmi öğrenci' cümlesini kur", "words": ["zwanzig", "Schüler", "zehn", "ein"], "correct": ["zwanzig", "Schüler"]},
                    ],
                },
            ],
        },
        {
            "id": "u3",
            "title": "Aile",
            "icon": "users",
            "color": "primary",
            "lessons": [
                {
                    "id": "l5",
                    "title": "Aile Bireyleri",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Anne' Almanca?", "options": ["Mutter", "Vater", "Bruder", "Schwester"], "correct": "Mutter"},
                        {"type": "multiple_choice", "prompt_tr": "'Vater' ne demek?", "options": ["Baba", "Anne", "Kardeş", "Çocuk"], "correct": "Baba"},
                        {"type": "match", "pairs": [["Bruder", "Erkek kardeş"], ["Schwester", "Kız kardeş"], ["Kind", "Çocuk"], ["Eltern", "Ebeveyn"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Büyükanne'", "options": ["Großmutter", "Großvater", "Tante", "Onkel"], "correct": "Großmutter"},
                        {"type": "sentence_builder", "prompt_tr": "'Bu benim annem' cümlesini kur", "words": ["Mutter", "ist", "Das", "meine"], "correct": ["Das", "ist", "meine", "Mutter"]},
                    ],
                },
                {
                    "id": "l5b",
                    "title": "Akrabalar",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Tante' ne demek?", "options": ["Teyze/Hala", "Amca", "Kuzen", "Yeğen"], "correct": "Teyze/Hala"},
                        {"type": "match", "pairs": [["Onkel", "Amca/Dayı"], ["Cousin", "Kuzen (e)"], ["Cousine", "Kuzen (k)"], ["Neffe", "Yeğen"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Eş (kadın)'", "options": ["Ehefrau", "Ehemann", "Freundin", "Tochter"], "correct": "Ehefrau"},
                        {"type": "multiple_choice", "prompt_tr": "'Tochter' ne demek?", "options": ["Kız çocuk", "Erkek çocuk", "Yenge", "Anne"], "correct": "Kız çocuk"},
                        {"type": "sentence_builder", "prompt_tr": "'Onun bir kardeşi var' cümlesini kur", "words": ["hat", "Bruder", "einen", "Er"], "correct": ["Er", "hat", "einen", "Bruder"]},
                    ],
                },
            ],
        },
        {
            "id": "u4",
            "title": "Yiyecek & İçecek",
            "icon": "utensils",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l6",
                    "title": "Temel Yiyecekler",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Ekmek' Almanca?", "options": ["Brot", "Käse", "Wasser", "Apfel"], "correct": "Brot"},
                        {"type": "match", "pairs": [["Wasser", "Su"], ["Apfel", "Elma"], ["Käse", "Peynir"], ["Milch", "Süt"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Kahve'", "options": ["Kaffee", "Tee", "Saft", "Bier"], "correct": "Kaffee"},
                        {"type": "multiple_choice", "prompt_tr": "'Ich trinke Wasser' ne demek?", "options": ["Su içiyorum", "Su istiyorum", "Su seviyorum", "Suyum var"], "correct": "Su içiyorum"},
                        {"type": "sentence_builder", "prompt_tr": "'Bir elma istiyorum' cümlesini kur", "words": ["möchte", "Ich", "Apfel", "einen"], "correct": ["Ich", "möchte", "einen", "Apfel"]},
                    ],
                },
                {
                    "id": "l6b",
                    "title": "Restoranda",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Hesap, lütfen' nasıl denir?", "options": ["Die Rechnung, bitte", "Das Menü, bitte", "Das Wasser, bitte", "Danke schön"], "correct": "Die Rechnung, bitte"},
                        {"type": "match", "pairs": [["Speisekarte", "Menü"], ["Kellner", "Garson"], ["Tisch", "Masa"], ["Trinkgeld", "Bahşiş"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Aç değilim'", "options": ["Ich habe keinen Hunger", "Ich bin satt", "Ich esse nicht", "Ich bin krank"], "correct": "Ich habe keinen Hunger"},
                        {"type": "multiple_choice", "prompt_tr": "'Es schmeckt gut' ne demek?", "options": ["Lezzetli", "Çok pahalı", "Soğuk", "Yeterli"], "correct": "Lezzetli"},
                        {"type": "sentence_builder", "prompt_tr": "'Bir pizza alabilir miyim?' cümlesini kur", "words": ["ich", "Pizza", "Kann", "eine", "haben"], "correct": ["Kann", "ich", "eine", "Pizza", "haben"]},
                    ],
                },
            ],
        },
        {
            "id": "u5",
            "title": "Günlük Hayat",
            "icon": "sun",
            "color": "primary",
            "lessons": [
                {
                    "id": "l7",
                    "title": "Günlük İfadeler",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Teşekkür ederim' Almanca?", "options": ["Danke", "Bitte", "Entschuldigung", "Hallo"], "correct": "Danke"},
                        {"type": "translate", "prompt_tr": "Çevir: 'Lütfen'", "options": ["Bitte", "Danke", "Tschüss", "Ja"], "correct": "Bitte"},
                        {"type": "match", "pairs": [["Ja", "Evet"], ["Nein", "Hayır"], ["Vielleicht", "Belki"], ["Natürlich", "Tabii ki"]]},
                        {"type": "multiple_choice", "prompt_tr": "'Wie geht's?' ne demek?", "options": ["Nasılsın?", "Adın ne?", "Nereden geldin?", "Kaç yaşındasın?"], "correct": "Nasılsın?"},
                        {"type": "sentence_builder", "prompt_tr": "'Bugün hava güzel' cümlesini kur", "words": ["ist", "Wetter", "Heute", "schön", "das"], "correct": ["Heute", "ist", "das", "Wetter", "schön"]},
                    ],
                },
            ],
        },
        {
            "id": "u6",
            "title": "Zaman & Saat",
            "icon": "clock",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l8",
                    "title": "Günler & Aylar",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Pazartesi' Almanca?", "options": ["Montag", "Dienstag", "Mittwoch", "Sonntag"], "correct": "Montag"},
                        {"type": "match", "pairs": [["Januar", "Ocak"], ["März", "Mart"], ["Juli", "Temmuz"], ["Dezember", "Aralık"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Hafta sonu'", "options": ["Wochenende", "Wochentag", "Feiertag", "Urlaub"], "correct": "Wochenende"},
                        {"type": "multiple_choice", "prompt_tr": "'Freitag' ne demek?", "options": ["Cuma", "Cumartesi", "Pazar", "Perşembe"], "correct": "Cuma"},
                        {"type": "sentence_builder", "prompt_tr": "'Bugün cumartesi' cümlesini kur", "words": ["Samstag", "ist", "Heute", "Sonntag"], "correct": ["Heute", "ist", "Samstag"]},
                    ],
                },
                {
                    "id": "l9",
                    "title": "Saat Kaç?",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Saat üç' nasıl denir?", "options": ["Es ist drei Uhr", "Es ist drei", "Drei Uhr ist", "Drei ist Uhr"], "correct": "Es ist drei Uhr"},
                        {"type": "translate", "prompt_tr": "Çevir: 'Yarım'", "options": ["halb", "viertel", "Stunde", "Minute"], "correct": "halb"},
                        {"type": "match", "pairs": [["Stunde", "Saat"], ["Minute", "Dakika"], ["Sekunde", "Saniye"], ["Tag", "Gün"]]},
                        {"type": "multiple_choice", "prompt_tr": "'Wie spät ist es?' ne demek?", "options": ["Saat kaç?", "Bugün kaçı?", "Geç mi kaldım?", "Ne zaman?"], "correct": "Saat kaç?"},
                        {"type": "sentence_builder", "prompt_tr": "'Saat sekiz' cümlesini kur", "words": ["acht", "ist", "Es", "Uhr"], "correct": ["Es", "ist", "acht", "Uhr"]},
                    ],
                },
            ],
        },
        {
            "id": "u7",
            "title": "Hava Durumu",
            "icon": "cloud",
            "color": "primary",
            "lessons": [
                {
                    "id": "l10",
                    "title": "Hava Nasıl?",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Yağmur' Almanca?", "options": ["Regen", "Schnee", "Wind", "Sonne"], "correct": "Regen"},
                        {"type": "match", "pairs": [["Sonne", "Güneş"], ["Wolke", "Bulut"], ["Schnee", "Kar"], ["Wind", "Rüzgar"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Sıcak'", "options": ["heiß", "kalt", "warm", "kühl"], "correct": "heiß"},
                        {"type": "multiple_choice", "prompt_tr": "'Es regnet' ne demek?", "options": ["Yağmur yağıyor", "Hava güneşli", "Kar var", "Bulutlu"], "correct": "Yağmur yağıyor"},
                        {"type": "sentence_builder", "prompt_tr": "'Bugün soğuk' cümlesini kur", "words": ["kalt", "ist", "Heute", "es"], "correct": ["Heute", "ist", "es", "kalt"]},
                    ],
                },
            ],
        },
        {
            "id": "u8",
            "title": "Vücut & Sağlık",
            "icon": "heart",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l11",
                    "title": "Vücut Bölümleri",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Baş' Almanca?", "options": ["Kopf", "Hand", "Fuß", "Auge"], "correct": "Kopf"},
                        {"type": "match", "pairs": [["Auge", "Göz"], ["Mund", "Ağız"], ["Hand", "El"], ["Fuß", "Ayak"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Kalp'", "options": ["Herz", "Kopf", "Bauch", "Bein"], "correct": "Herz"},
                        {"type": "multiple_choice", "prompt_tr": "'Ich habe Kopfschmerzen' ne demek?", "options": ["Başım ağrıyor", "Karnım ağrıyor", "Kalbim atıyor", "Yorgunum"], "correct": "Başım ağrıyor"},
                        {"type": "sentence_builder", "prompt_tr": "'İyi hissetmiyorum' cümlesini kur", "words": ["mich", "fühle", "Ich", "nicht", "gut"], "correct": ["Ich", "fühle", "mich", "nicht", "gut"]},
                    ],
                },
                {
                    "id": "l12",
                    "title": "Doktorda",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Hastayım' Almanca?", "options": ["Ich bin krank", "Ich bin müde", "Ich bin gesund", "Ich bin satt"], "correct": "Ich bin krank"},
                        {"type": "match", "pairs": [["Arzt", "Doktor"], ["Apotheke", "Eczane"], ["Medikament", "İlaç"], ["Schmerz", "Ağrı"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Ateşim var'", "options": ["Ich habe Fieber", "Ich bin heiß", "Mir ist warm", "Ich schwitze"], "correct": "Ich habe Fieber"},
                        {"type": "multiple_choice", "prompt_tr": "'Gute Besserung!' ne demek?", "options": ["Geçmiş olsun!", "Hoş geldin!", "İyi şanslar!", "Tebrikler!"], "correct": "Geçmiş olsun!"},
                        {"type": "sentence_builder", "prompt_tr": "'Bir doktora ihtiyacım var' cümlesini kur", "words": ["brauche", "Arzt", "Ich", "einen"], "correct": ["Ich", "brauche", "einen", "Arzt"]},
                    ],
                },
            ],
        },
        {
            "id": "u9",
            "title": "Ulaşım",
            "icon": "car",
            "color": "primary",
            "lessons": [
                {
                    "id": "l13",
                    "title": "Araçlar",
                    "xp": 20,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Tren' Almanca?", "options": ["Zug", "Auto", "Bus", "Flugzeug"], "correct": "Zug"},
                        {"type": "match", "pairs": [["Auto", "Araba"], ["Bus", "Otobüs"], ["Fahrrad", "Bisiklet"], ["Flugzeug", "Uçak"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Tramvay'", "options": ["Straßenbahn", "U-Bahn", "Zug", "Bus"], "correct": "Straßenbahn"},
                        {"type": "multiple_choice", "prompt_tr": "'Bahnhof' ne demek?", "options": ["Tren istasyonu", "Havalimanı", "Otogar", "Liman"], "correct": "Tren istasyonu"},
                        {"type": "sentence_builder", "prompt_tr": "'Otobüsle gidiyorum' cümlesini kur", "words": ["fahre", "mit", "Ich", "Bus", "dem"], "correct": ["Ich", "fahre", "mit", "dem", "Bus"]},
                    ],
                },
                {
                    "id": "l14",
                    "title": "Yön Sorma",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Sağ' Almanca?", "options": ["rechts", "links", "geradeaus", "oben"], "correct": "rechts"},
                        {"type": "match", "pairs": [["links", "Sol"], ["rechts", "Sağ"], ["geradeaus", "Düz"], ["zurück", "Geri"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Nerede?'", "options": ["Wo?", "Wann?", "Was?", "Wer?"], "correct": "Wo?"},
                        {"type": "multiple_choice", "prompt_tr": "'Wie komme ich zum Bahnhof?' ne demek?", "options": ["Tren istasyonuna nasıl giderim?", "Tren ne zaman?", "Bahnhof nerede?", "Bilet ne kadar?"], "correct": "Tren istasyonuna nasıl giderim?"},
                        {"type": "sentence_builder", "prompt_tr": "'Düz git' cümlesini kur", "words": ["geradeaus", "Geh", "links", "rechts"], "correct": ["Geh", "geradeaus"]},
                    ],
                },
            ],
        },
        {
            "id": "u10",
            "title": "Alışveriş",
            "icon": "shopping",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l15",
                    "title": "Mağazada",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Ne kadar?' Almanca?", "options": ["Wie viel?", "Wie viele?", "Wie weit?", "Wie lange?"], "correct": "Wie viel?"},
                        {"type": "match", "pairs": [["billig", "Ucuz"], ["teuer", "Pahalı"], ["Geld", "Para"], ["Preis", "Fiyat"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Kart ile ödeyebilir miyim?'", "options": ["Kann ich mit Karte bezahlen?", "Akzeptieren Sie Bargeld?", "Wie viel kostet das?", "Wo ist die Kasse?"], "correct": "Kann ich mit Karte bezahlen?"},
                        {"type": "multiple_choice", "prompt_tr": "'Es kostet zehn Euro' ne demek?", "options": ["On Euro tutuyor", "On Euro istiyorum", "On Euro var", "On Euro al"], "correct": "On Euro tutuyor"},
                        {"type": "sentence_builder", "prompt_tr": "'Bunu istiyorum' cümlesini kur", "words": ["möchte", "Ich", "haben", "das"], "correct": ["Ich", "möchte", "das", "haben"]},
                    ],
                },
            ],
        },
        {
            "id": "u11",
            "title": "Hobi & Aktivite",
            "icon": "music",
            "color": "primary",
            "lessons": [
                {
                    "id": "l16",
                    "title": "Hobiler",
                    "xp": 25,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Müzik dinlemek' Almanca?", "options": ["Musik hören", "Musik machen", "Musik spielen", "Musik sehen"], "correct": "Musik hören"},
                        {"type": "match", "pairs": [["lesen", "Okumak"], ["schwimmen", "Yüzmek"], ["tanzen", "Dans etmek"], ["kochen", "Yemek pişirmek"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Spor yapıyorum'", "options": ["Ich mache Sport", "Ich treibe Sport", "Ich spiele Sport", "Ich tue Sport"], "correct": "Ich mache Sport"},
                        {"type": "multiple_choice", "prompt_tr": "'Ich spiele Fußball' ne demek?", "options": ["Futbol oynuyorum", "Tenis oynuyorum", "Top atıyorum", "Maç izliyorum"], "correct": "Futbol oynuyorum"},
                        {"type": "sentence_builder", "prompt_tr": "'Kitap okumayı seviyorum' cümlesini kur", "words": ["lese", "Ich", "gerne", "Bücher"], "correct": ["Ich", "lese", "gerne", "Bücher"]},
                    ],
                },
            ],
        },
        {
            "id": "u12",
            "title": "Geçmiş Zaman (A2)",
            "icon": "book",
            "color": "secondary",
            "lessons": [
                {
                    "id": "l17",
                    "title": "Perfekt Temelleri",
                    "xp": 30,
                    "exercises": [
                        {"type": "multiple_choice", "prompt_tr": "'Yaptım' Almanca (Perfekt)?", "options": ["Ich habe gemacht", "Ich mache", "Ich machte", "Ich werde machen"], "correct": "Ich habe gemacht"},
                        {"type": "match", "pairs": [["gespielt", "oynadı"], ["gegessen", "yedi"], ["gelesen", "okudu"], ["gegangen", "gitti"]]},
                        {"type": "translate", "prompt_tr": "Çevir: 'Geçen hafta'", "options": ["letzte Woche", "nächste Woche", "diese Woche", "jede Woche"], "correct": "letzte Woche"},
                        {"type": "multiple_choice", "prompt_tr": "'Ich bin gegangen' ne demek?", "options": ["Gittim", "Gidiyorum", "Gideceğim", "Gitsem"], "correct": "Gittim"},
                        {"type": "sentence_builder", "prompt_tr": "'Dün sinemaya gittim' cümlesini kur", "words": ["bin", "Kino", "ins", "gestern", "Ich", "gegangen"], "correct": ["Ich", "bin", "gestern", "ins", "Kino", "gegangen"]},
                    ],
                },
            ],
        },
    ],
}
