#!/usr/bin/env python3
"""Import real deals from public deal-community RSS feeds: Europe,
plus selected US deals (fashion/beauty/sports/travel-shopping only).

Standard library only. No API keys, no paid services.
Writes data/deals.json next to the project root.

Each source is tried independently: a dead or changed feed is reported
and skipped, it never breaks the whole import.

Attribution: every deal keeps the source name and the original post URL,
and only a short excerpt (max ~200 chars) is stored.

Titles are translated into English, Arabic and Swedish so visitors see
deals in their selected language, not only in the source language.
Translations are cached in data/translations.json (keyed by normalized
original title) and reused across runs. New titles go through the free
MyMemory API; set TRANSLATE_EMAIL to the site owner's email to raise
the free daily quota. On quota/failure the original title is kept and
translation is retried on the next run.
"""

import csv
import hashlib
import html
import io
import json
import os
import time
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = PROJECT_ROOT / "data" / "deals.json"
TRANSLATIONS_PATH = PROJECT_ROOT / "data" / "translations.json"
TARGET_LANGS = ("en", "ar", "sv")
MYMEMORY_URL = "https://api.mymemory.translated.net/get"

MAX_TOTAL = 240
MAX_PER_SOURCE = 450
MAX_PER_DEPARTMENT = 55
MAX_PER_SUBCATEGORY = 26
MAX_PER_SOURCE_FINAL = 80
EXCERPT_MAX = 200
# Deals older than this are treated as expired and never selected:
# community posts that old are usually sold out or back to full
# price, and showing them wastes the visitor's click. Fashion/
# beauty sales commonly run 1-2 weeks, so 14 days keeps real
# sales while dropping stale threads (some category feeds surface
# posts months old). The frontend applies the same rule against
# the catalogue's generated_at as a safety net.
MAX_AGE_DAYS = int(os.environ.get("SALERADAR_MAX_AGE_DAYS", "14"))
USER_AGENT = (
    "Mozilla/5.0 (compatible; SaleRadar/1.0; "
    "+https://github.com/) RSS importer"
)

# To add a source: copy a block, change the values. To remove one,
# delete its block. `urls` are tried in order until one returns valid RSS.
SOURCES = [
    # Category feeds first (verified 2026-12-18 to return RSS items):
    # they strengthen the thin departments (Women/Beauty/Travel)
    # before the general hot/new feeds fill the per-source cap.
    # A dead feed is skipped and reported, never breaks the run.
    {
        "name": "mydealz",
        "country": "DE", "lang": "de",
        "country_ar": "ألمانيا", "country_en": "Germany",
        "currency": "EUR",
        "urls": ["https://www.mydealz.de/rss/gruppe/beauty",
                 "https://www.mydealz.de/rss/gruppe/kosmetik",
                 "https://www.mydealz.de/rss/gruppe/gesichtspflege",
                 "https://www.mydealz.de/rss/gruppe/haarpflege",
                 "https://www.mydealz.de/rss/gruppe/koffer",
                 "https://www.mydealz.de/rss/gruppe/handtaschen",
                 "https://www.mydealz.de/rss/gruppe/taschen",
                 "https://www.mydealz.de/rss/gruppe/kleider",
                 "https://www.mydealz.de/rss/gruppe/kleidung",
                 "https://www.mydealz.de/rss/gruppe/schuhe",
                 "https://www.mydealz.de/rss/gruppe/sport",
                 "https://www.mydealz.de/rss/hot",
                 "https://www.mydealz.de/rss/new"],
    },
    {
        "name": "HotUKDeals",
        "country": "GB", "lang": "en",
        "country_ar": "بريطانيا", "country_en": "United Kingdom",
        "currency": "GBP",
        "urls": ["https://www.hotukdeals.com/rss/tag/make-up",
                 "https://www.hotukdeals.com/rss/tag/skincare",
                 "https://www.hotukdeals.com/rss/tag/beauty",
                 "https://www.hotukdeals.com/rss/tag/hair",
                 "https://www.hotukdeals.com/rss/tag/hair-dryer",
                 "https://www.hotukdeals.com/rss/tag/toothbrush",
                 "https://www.hotukdeals.com/rss/tag/suitcase",
                 "https://www.hotukdeals.com/rss/tag/backpack",
                 "https://www.hotukdeals.com/rss/tag/handbag",
                 "https://www.hotukdeals.com/rss/tag/womens-shoes",
                 "https://www.hotukdeals.com/rss/tag/sandals",
                 "https://www.hotukdeals.com/rss/tag/jewellery",
                 "https://www.hotukdeals.com/rss/tag/fashion",
                 "https://www.hotukdeals.com/rss/tag/perfume",
                 "https://www.hotukdeals.com/rss/tag/kids",
                 "https://www.hotukdeals.com/rss/tag/fitness",
                 "https://www.hotukdeals.com/rss/hot",
                 "https://www.hotukdeals.com/rss/new"],
    },
    {
        "name": "Dealabs",
        "country": "FR", "lang": "fr",
        "country_ar": "فرنسا", "country_en": "France",
        "currency": "EUR",
        "urls": ["https://www.dealabs.com/rss/groupe/mode-femme",
                 "https://www.dealabs.com/rss/groupe/beaute",
                 "https://www.dealabs.com/rss/groupe/maquillage",
                 "https://www.dealabs.com/rss/groupe/seche-cheveux",
                 "https://www.dealabs.com/rss/groupe/valises",
                 "https://www.dealabs.com/rss/groupe/sacs-a-main",
                 "https://www.dealabs.com/rss/groupe/chaussures",
                 "https://www.dealabs.com/rss/groupe/bijoux",
                 "https://www.dealabs.com/rss/groupe/mode",
                 "https://www.dealabs.com/rss/hot",
                 "https://www.dealabs.com/rss/new"],
    },
    {
        # No working category-feed pattern found for Chollometro
        # (grupo/tag/categoria variants all returned 404 on
        # 2026-12-18), so it stays on the general feeds only.
        "name": "Chollometro",
        "country": "ES", "lang": "es",
        "country_ar": "إسبانيا", "country_en": "Spain",
        "currency": "EUR",
        "urls": ["https://www.chollometro.com/rss/hot", "https://www.chollometro.com/rss/new"],
    },
    {
        "name": "Preisjäger",
        "country": "AT", "lang": "de",
        "country_ar": "النمسا", "country_en": "Austria",
        "currency": "EUR",
        "urls": ["https://www.preisjaeger.at/rss/gruppe/beauty",
                 "https://www.preisjaeger.at/rss/gruppe/drogerie",
                 "https://www.preisjaeger.at/rss/gruppe/kleidung",
                 "https://www.preisjaeger.at/rss/gruppe/schuhe",
                 "https://www.preisjaeger.at/rss/gruppe/sport",
                 "https://www.preisjaeger.at/rss/hot",
                 "https://www.preisjaeger.at/rss/new"],
    },
    {
        "name": "Pepper.nl",
        "country": "NL", "lang": "nl",
        "country_ar": "هولندا", "country_en": "Netherlands",
        "currency": "EUR",
        "urls": [
            "https://nl.pepper.com/rss/groep/mode",
            "https://nl.pepper.com/rss/groep/dameskleding",
            "https://nl.pepper.com/rss/groep/beauty",
            "https://nl.pepper.com/rss/groep/make-up",
            "https://nl.pepper.com/rss/groep/haarverzorging",
            "https://nl.pepper.com/rss/groep/koffers",
            "https://nl.pepper.com/rss/groep/tassen",
            "https://nl.pepper.com/rss/groep/handtassen",
            "https://nl.pepper.com/rss/groep/schoenen",
            "https://nl.pepper.com/rss/hot",
            "https://nl.pepper.com/rss/new",
        ],
    },
    {
        "name": "Pepper.pl",
        "country": "PL", "lang": "pl",
        "country_ar": "بولندا", "country_en": "Poland",
        "currency": "PLN",
        "urls": ["https://www.pepper.pl/rss/grupa/moda",
                 "https://www.pepper.pl/rss/grupa/odziez-damska",
                 "https://www.pepper.pl/rss/grupa/sukienki",
                 "https://www.pepper.pl/rss/grupa/makijaz",
                 "https://www.pepper.pl/rss/grupa/kosmetyki",
                 "https://www.pepper.pl/rss/grupa/walizki",
                 "https://www.pepper.pl/rss/grupa/plecaki",
                 "https://www.pepper.pl/rss/grupa/bagaz",
                 "https://www.pepper.pl/rss/grupa/torebki",
                 "https://www.pepper.pl/rss/grupa/sport",
                 "https://www.pepper.pl/rss/hot",
                 "https://www.pepper.pl/rss/new"],
    },
    {
        # Selected US deals only: focused search feeds (fashion /
        # beauty / sports / travel-shopping), verified 2026-12-18 to
        # return 25 RSS items each. Classification + exclusions still
        # apply, and final_cap keeps America <= ~25% of the catalogue.
        "name": "Slickdeals",
        "country": "US", "lang": "en", "region": "america",
        "country_ar": "أمريكا", "country_en": "United States",
        "currency": "USD", "final_cap": 60,
        "urls": [
            "https://slickdeals.net/newsearch.php?rss=1&searcharea=deals&searchin=first&q=" + q
            for q in ("beauty", "makeup", "skincare", "perfume",
                      "women+clothing", "women+shoes", "handbag",
                      "men+clothing", "kids+clothing", "lego+toys",
                      "luggage", "backpack", "fitness",
                      "running+shoes", "hair+dryer")
        ],
    },
]

# ---------- department / subcategory taxonomy ----------
# Store-style departments, focused catalogue (owner decision):
# Women, Men, Kids, Beauty, Sports, Travel-shopping only.
# No Home & Decor / household, and no general Electronics:
# electronics survive only as Beauty "devices" (hair dryer,
# straightener, electric toothbrush, shaver, ...) or Sports
# "tech" (fitness tracker, GPS/sport watch, sport earbuds, ...).
# Travel = travel SHOPPING products only (luggage, backpacks,
# accessories); flights/hotels/packages are excluded entirely
# (see EXCLUDE_PATTERNS). Anything unclassified is dropped.

DEPARTMENTS = {
    "women": ["clothing", "shoes", "bags", "accessories"],
    "men": ["clothing", "shoes", "accessories", "grooming", "perfume"],
    "kids": ["clothing", "shoes", "toys", "baby"],
    "beauty": ["makeup", "perfume", "skincare", "hair",
               "personal-care", "devices"],
    "sports": ["shoes", "clothing", "fitness", "outdoor",
               "cycling", "tech"],
    "travel": ["luggage", "backpacks", "accessories", "organizers"],
}

WOMEN_TERMS = [
    "women", "women's", "womens", "woman", "pour femme", "para mujer", "voor dames", "dla kobiet", "för damer", "ladies", "lady", "damen", "dame",
    "femme", "mujer", "mujeres", "dames", "damskie", "damska", "damski",
    "kobiet", "kobiece", "kvinnor", "kvinna", "dam", "pour elle",
    "for her", "für sie", "para ella", "voor haar", "dla niej",
    "för henne", "girls", "mädchen", "fille", "niña", "meisje",
    "dziewczynka", "flicka",
]
MEN_TERMS = [
    "men", "men's", "mens", "man", "pour homme", "para hombre", "voor heren", "dla mężczyzn", "för herrar", "herren", "herr", "homme", "hombre",
    "heren", "męskie", "męska", "mężczyzn", "män", "pour lui",
    "for him", "für ihn", "para él", "voor hem", "dla niego",
    "för honom", "boys", "jungen", "garçon", "niño", "jongen",
    "boxershorts", "boxer shorts",
    "chłopiec", "pojke", "homme",
]
KIDS_TERMS = [
    "kids", "kid", "children", "child", "kinder", "kind", "enfant",
    "enfants", "niños", "niño", "niña", "kinderen", "dzieci", "dziecięce",
    "dziecko", "barn", "baby", "bébé", "bebé", "niemowlę", "toddler",
    "kleinkind", "junior", "youth", "jugend", "jeunesse", "jóvenes",
    "jeugd", "młodzież", "ungdom",
]
BABY_TERMS = [
    "baby", "bébé", "bebé", "niemowlę", "stroller", "kinderwagen",
    "poussette", "cochecito", "kinderwagen", "wózek dziecięcy",
    "barnvagn", "diaper", "diapers", "windeln", "couche", "pañal",
    "luier", "pieluszki", "blöjor", "pacifier", "schnuller", "tétine",
    "chupete", "smoczek", "napp", "babyphone", "baby monitor",
    "hochstuhl", "high chair", "chaise haute", "trona", "kinderstoel",
    "krzesełko", "barnstol",
]

PRODUCT_KEYWORDS = {
    "perfume": [
        "parfum", "parfums", "perfume", "perfumes", "fragrances", "dofter", "eau de parfum", "eau de toilette", " edp",
        " edt", "fragrance", "duft", "perfumy", "woda perfumowana",
        "woda toaletowa", "parfym", "cologne", "dior sauvage",
        "bleu de chanel", "versace eros", "armani code", "hugo boss bottled",
        "jean paul gaultier", "paco rabanne", "invictus", "black opium",
        "good girl", "la vie est belle", "j'adore", "acqua di gio",
        "coco mademoiselle", "douglas", "notino", "flaconi", "parfumdreams",
    ],
    "makeup": [
        "makeup", "make-up", "lipstick", "lippenstift", "mascara",
        "foundation", "concealer", "eyeshadow", "lidschatten", "blush",
        "nail polish", "nagellack", "sephora", "mac cosmetics", "nyx",
        "maybelline", "charlotte tilbury", "rare beauty", "fenty",
        "huda beauty", "makeup revolution", "benefit cosmetics",
        "maquillaje", "maquillage", "smink", "kosmetik", "kosmetyki",
        "glow up", "bronzer", "highlighter", "eyeliner", "wimperntusche",
        "nagellak", "korektor", "tusz do rzęs", "pomadka", "lip liner",
        "kiko", "essie", "lip gloss", "lipgloss", "błyszczyk",
        "rouge à lèvres", "labial", "lippenstift", "szminka", "läppstift",
    ],
    "skincare": [
        "skincare", "hautpflege", "gesichtscreme", "serum", "sérum",
        "moisturiser", "moisturizer", "cleanser", "sunscreen", "spf",
        "sonnencreme", "crème solaire", "protector solar", "zonnebrand",
        "krem do twarzy", "ansiktskräm", "hudvård", "the ordinary",
        "cerave", "la roche", "bioderma", "eucerin", "avène", "avene",
        "vichy", "nivea", "garnier", "l'oréal paris", "loreal paris",
        "estée lauder", "estee lauder", "clinique", "face cream",
        "crema facial", "gezichtscreme", "płyn micelarny", "demakijażu",
        "micellar", "gesichtspflege", "hautpflege", "huidverzorging",
    ],
    "hair": [
        "shampoo", "conditioner", "haaröl", "haartrockner", "hair dryer",
        "glätteisen", "straightener", "lockenstab", "dyson airwrap",
        "kérastase", "kerastase", "olaplex", "ogx", "wig", "wigs", "perücke", "perruque", "peluca", "pruik", "peruka", "peruk", "haarpflege",
        "cheveux", "cabello", "haarverzorging", "włosy", "hårvård",
        "balsam do włosów", "acondicionador", "après-shampooing",
    ],
    "personal-care": [
        "electric toothbrush", "elektrische zahnbürste", "oral-b", "oral b",
        "sonicare", "zahnbürste", "brosse à dents", "cepillo eléctrico",
        "elektrische tandenborstel", "szczoteczka elektryczna",
        "eltandborste", "epilierer", "epilator", "épilateur", "depiladora",
        "body trimmer", "nasenhaartrimmer",
    ],
    "grooming": [
        "shaver", "rasierer", "rasierapparat", "trimmer", "beard",
        "barttrimmer", "rasoir", "barbe", "afeitadora", "barba",
        "scheerapparaat", "baard", "golarka", "broda", "rakapparat",
        "skägg", "aftershave", "braun series", "philips series",
        "oneblade", "gillette", "wilkinson",
    ],
    "beauty-devices": [
        "hair dryer", "haartrockner", "sèche-cheveux", "secador de pelo",
        "haardroger", "suszarka do włosów", "hårtork", "dyson supersonic",
        "dyson airwrap", "airwrap", "straightener", "glätteisen",
        "lisseur", "plancha de pelo", "stijltang", "prostownica",
        "plattång", "curling iron", "lockenstab", "boucleur",
        "rizador", "krultang", "lokówka", "locktång", "hot air brush",
        "warmluftbürste", "brosse soufflante", "cepillo de aire caliente",
        "electric toothbrush", "elektrische zahnbürste", "oral-b",
        "oral b", "sonicare", "brosse à dents électrique",
        "cepillo eléctrico", "elektrische tandenborstel",
        "szczoteczka elektryczna", "eltandborste", "water flosser",
        "munddusche", "hydropulseur", "irrigador bucal", "waterflosser",
        "irygator", "munsköljare", "shaver", "rasierer", "rasierapparat",
        "rasoir électrique", "afeitadora", "scheerapparaat", "golarka",
        "rakapparat", "braun series", "philips series", "oneblade",
        "trimmer", "barttrimmer", "body trimmer", "nasenhaartrimmer",
        "tondeuse", "recortadora", "trimmer", "trymer", "trimmer",
        "epilator", "epilierer", "épilateur", "depiladora", "epilator",
        "depilator", "epilator", "ipl", "laser hair removal",
        "haarentfernung", "épilation laser", "depilación láser",
        "ontharing", "depilacja laserowa", "hårborttagning",
        "facial cleansing brush", "gesichtsreinigungsbürste",
        "brosse nettoyante visage", "cepillo facial eléctrico",
        "led mask", "led-maske", "masque led", "máscara led",
        "microcurrent", "mikrostrom", "nuface", "foreo", "luna mini",
        "nail lamp", "uv nagellampe", "lampe uv ongles", "lámpara de uñas",
        "beauty device", "skincare device", "gesichtsmassagegerät",
        "appareil de soin", "dispositivo de belleza",
    ],
    "sports-tech": [
        "fitness tracker", "fitnesstracker", "activity tracker",
        "aktivitätstracker", "tracker d'activité", "pulsera de actividad",
        "activiteitstracker", "opaska fitness", "aktivitetsarmband",
        "fitbit", "garmin forerunner", "garmin fenix", "garmin fēnix",
        "garmin instinct", "garmin venu", "garmin vivoactive",
        "polar watch", "polar grit", "polar vantage", "suunto",
        "coros", "gps watch", "gps-uhr", "montre gps", "reloj gps",
        "gps-horloge", "zegarek gps", "gps-klocka", "running watch",
        "laufuhr", "montre de running", "reloj de running",
        "hardloophorloge", "zegarek do biegania", "löparklocka",
        "sport watch", "sportuhr", "montre de sport", "reloj deportivo",
        "sporthorloge", "zegarek sportowy", "sportklocka",
        "heart rate monitor", "herzfrequenzmesser", "cardiofréquencemètre",
        "pulsómetro", "hartslagmeter", "pulsometr", "pulsmätare",
        "chest strap", "brustgurt", "ceinture cardiaque",
        "cycling computer", "fahrradcomputer", "compteur vélo gps",
        "ciclocomputador", "fietscomputer", "licznik rowerowy",
        "cykeldator", "garmin edge", "wahoo elemnt", "power meter",
        "leistungsmesser", "capteur de puissance", "medidor de potencia",
        "sport earbuds", "sport-earbuds", "sportkopfhörer",
        "écouteurs de sport", "auriculares deportivos",
        "sportoordopjes", "słuchawki sportowe", "sporthörlurar",
        "bone conduction", "knochenschall", "conduction osseuse",
        "conducción ósea", "botgeleiding", "przewodnictwo kostne",
        "benledning", "shokz", "aftershokz", "smart ring", "oura ring",
        "smart trainer", "rollentrainer", "home trainer connecté",
        "rodillo inteligente", "slimme fietstrainer", "trenażer",
        "wahoo kickr", "tacx neo", "zwift",
    ],
    "bags": [
        "handtasche", "handbag", "tote bag", "clutch", "sac à main",
        "bolso", "handtas", "torebka", "handväska", "axelväska",
        "crossbody", "bandoulière", "sacoche", "riñonera", "heuptas",
        "nerka", "saszetka", "umhängetasche", "shoulder bag",
        "michael kors", "kate spade", "coach bag", "longchamp",
        "coccinelle", "satchel", "shopper bag", "pochette", "banane",
        "tote", "handtassen", "tassen", "sacs à main",
        "bauchtasche", "belt bag", "fanny pack",
    ],
    "luggage": [
        "koffer", "suitcase", "valise", "maleta", "walizka", "resväska",
        "kabinväska", "cabin suitcase", "handgepäck", "bagage cabine",
        "equipaje de mano", "handbagage", "bagaż podręczny", "trolley",
        "reisekoffer", "reiskoffer", "samsonite", "american tourister",
        "delsey", "rimowa", "travel bag", "reisetasche", "sac de voyage",
        "bolsa de viaje", "reistas", "torba podróżna", "resväska",
        "duffel", "weekender", "sporttasche", "gym bag",
    ],
    "backpacks": [
        "rucksack", "backpack", "sac à dos", "mochila", "rugzak",
        "plecak", "ryggsäck", "eastpak", "herschel", "fjällräven",
        "fjallraven", "kanken", "laptop backpack", "laptoptasche",
        "laptop bag", "sacoche ordinateur",
    ],
    "travel-accessories": [
        "travel pillow", "nackenkissen", "coussin de voyage",
        "almohada de viaje", "reiskussen", "poduszka podróżna",
        "reskudde", "neck pillow", "travel adapter", "reiseadapter",
        "adaptateur de voyage", "adaptador de viaje", "reisadapter",
        "adapter podróżny", "reseadapter", "toiletry bag", "kulturtasche",
        "trousse de toilette", "neceser", "toilettas", "kosmetyczka",
        "necessär", "passport holder", "reisepasshülle",
        "porte-passeport", "portapasaporte", "paspoorthouder",
        "etui na paszport", "passfodral", "luggage scale", "kofferwaage",
        "pèse-bagage", "báscula de maleta", "bagageweegschaal",
        "waga bagażowa", "bagagevåg", "sleep mask", "schlafmaske",
        "masque de sommeil", "antifaz", "slaapmasker", "maska do spania",
        "sovmask", "travel bottles", "reiseflaschen", "flacons de voyage",
        "botellas de viaje", "reisflessen", "butelki podróżne",
        "resflaskor", "luggage strap", "kofferband", "sangle de valise",
        "correa de maleta", "kofferriem", "pas do walizki", "bagageband",
        "luggage tag", "kofferanhänger", "étiquette bagage",
        "etiqueta de equipaje", "bagagelabel", "zawieszka bagażowa",
        "bagagetag",
    ],
    "organizers": [
        "packing cubes", "packwürfel", "cubes de rangement",
        "organizadores de viaje", "packing cubes", "organizery podróżne",
        "packkuber", "travel organizer", "reiseorganizer",
        "organisateur de voyage", "organizador de viaje",
        "reisorganizer", "organizer podróżny", "reseorganiserare",
        "compression bags", "kompressionsbeutel", "sacs de compression",
        "bolsas de compresión", "compressiezakken", "worki kompresyjne",
        "kompressionspåsar", "shoe bag", "schuhtasche", "sac à chaussures",
        "bolsa de zapatos", "schoenentas", "torba na buty", "skopåse",
    ],
    "shoes": [
        "schuhe", "shoes", "sneaker", "sneakers", "stiefel", "boots",
        "sandalen", "sandals", "heels", "pumps", "ballerines",
        "ballet flats", "chaussures", "baskets", "zapatillas", "zapatos",
        "buty", "obuwie", "schoenen", "skor", "stövlar", "laarzen",
        "botas", "bottes", "kozaki", "crocs", "birkenstock", "ugg",
        "dr. martens", "timberland boots", "chelsea boots", "ankle boots",
        "stiefeletten", "bottines", "botines", "enkellaarsjes",
        "botki", "ankelboots", "loafers", "mokassins", "mocassins",
        "mocasines", "mokasyny", "slippers", "hausschuhe", "chaussons",
        "pantuflas", "pantoffels", "kapcie", "tofflor", "chodaki",
        "clogs", "flip flops", "zehentrenner", "tongs", "chanclas",
        "teenslippers", "japonki", "flip-flops",
    ],
    "sports-shoes": [
        "laufschuhe", "running shoes", "chaussures de running",
        "zapatillas de running", "hardloopschoenen", "buty do biegania",
        "löparskor", "football boots", "fußballschuhe",
        "chaussures de football", "botas de fútbol", "voetbalschoenen",
        "korki piłkarskie", "fotbollsskor", "training shoes",
        "trainingsschuhe", "chaussures d'entraînement",
        "zapatillas de entrenamiento", "trainingsschoenen",
        "buty treningowe", "träningsskor", "hiking shoes",
        "wanderschuhe", "chaussures de randonnée", "botas de senderismo",
        "wandelschoenen", "buty trekkingowe", "vandringsskor",
        "trail running", "cloudrunner", "cloudsurfer", "cloudmonster",
        "ultraboost", "terrex", "agravic", "gel-kayano", "gel-nimbus",
        "nike pegasus", "nike invincible", "adidas adizero", "hoka",
        "salomon", "on cloud", "new balance fresh foam", "asics gel",
        "skechers go walk", "go run", "court shoes", "tennisschuhe",
        "chaussures de tennis", "zapatillas de tenis", "tennisschoenen",
        "buty tenisowe", "tennisskor", "golf shoes", "golfschuhe",
        "chaussures de golf", "zapatos de golf", "golfschoenen",
        "buty golfowe", "golfskor", "ski boots", "skischuhe",
        "chaussures de ski", "botas de esquí", "skischoenen",
        "buty narciarskie", "skidpjäxor", "cycling shoes",
        "radschuhe", "chaussures de cyclisme", "zapatillas de ciclismo",
        "fietsschoenen", "buty rowerowe", "cykelskor",
    ],
    "sports-clothing": [
        "survêtement", "tracksuit", "trainingsanzug", "chándal",
        "trainingspak", "dres sportowy", "träningsoverall",
        "trainingshose", "training trousers", "pantalon d'entraînement",
        "pantalón de entrenamiento", "trainingsbroek",
        "spodnie treningowe", "träningsbyxor", "sportbekleidung",
        "sportswear", "vêtements de sport", "ropa deportiva",
        "sportkleding", "odzież sportowa", "sportkläder",
        "laufshirt", "running shirt", "t-shirt de running",
        "camiseta de running", "hardloopshirt", "koszulka do biegania",
        "löpartröja", "fußballtrikot", "football shirt", "maillot de foot",
        "camiseta de fútbol", "voetbalshirt", "koszulka piłkarska",
        "fotbollströja", "rugby shirt", "t-shirt rugby", "camiseta de rugby",
        "rugbyshirt", "koszulka rugby", "rugbytröja", "tennis shirt",
        "t-shirt de tennis", "camiseta de tenis", "tennisshirt",
        "koszulka tenisowa", "tenniströja", "golf trousers", "golfhose",
        "pantalon de golf", "pantalón de golf", "golfbroek",
        "spodnie golfowe", "golfbyxor", "ski jacket", "skijacke",
        "veste de ski", "chaqueta de esquí", "skijas", "kurtka narciarska",
        "skidjacka", "swimsuit", "badeanzug", "maillot de bain",
        "bañador", "zwempak", "strój kąpielowy", "baddräkt", "bikini",
        "gymshark", "lululemon", "under armour", "sport leggings",
        "sportleggings", "legging de sport", "mallas deportivas",
        "sportlegging", "legginsy sportowe", "sportleggings",
        "yoga leggings", "fitness leggings", "cycling jersey",
        "radtrikot", "maillot de cyclisme", "maillot de ciclismo",
        "fietsshirt", "koszulka rowerowa", "cykeltröja",
        "moto jacket", "motorradjacke", "veste moto", "chaqueta de moto",
        "motorjas", "kurtka motocyklowa", "motorcykeljacka",
    ],
    "fitness": [
        "dumbbell", "dumbbells", "workout", "weightlifting", "tennis balls", "fitness tracker", "smart ring", "hantel", "haltère", "mancuerna", "dumbbell",
        "hantle", "hantlar", "kettlebell", "yoga mat", "yogamatte",
        "tapis de yoga", "esterilla de yoga", "yogamat", "mata do jogi",
        "yogamatta", "resistance band", "widerstandsband",
        "bande de résistance", "banda de resistencia", "weerstandsband",
        "guma oporowa", "motståndsband", "treadmill", "laufband",
        "tapis de course", "cinta de correr", "loopband", "bieżnia",
        "löpband", "crosstrainer", "elliptical", "vélo elliptique",
        "bicicleta elíptica", "crosstrainer", "orbitrek", "crosstrainer",
        "rowing machine", "rudergerät", "rameur", "máquina de remo",
        "roeimachine", "wioślarz", "roddmaskin", "weight bench",
        "hantelbank", "banc de musculation", "banco de pesas",
        "halterbank", "ławka treningowa", "träningsbänk", "pull-up bar",
        "klimmzugstange", "barre de traction", "barra de dominadas",
        "optrekstang", "drążek", "chinsstång", "massage gun",
        "massagepistole", "pistolet de massage", "pistola de masaje",
        "massagepistool", "pistolet do masażu", "massagepistol",
        "foam roller", "faszienrolle", "rouleau de massage",
        "rodillo de espuma", "foamroller", "wałek do masażu",
        "foamroller", "fitness tracker", "fitnesstracker",
    ],
    "outdoor": [
        "tent", "zelt", "tente", "tienda de campaña", "tent", "namiot",
        "tält", "camping", "hiking", "wandern", "randonnée",
        "senderismo", "wandelen", "wędrówka", "vandring", "snow chains",
        "schneeketten", "chaînes à neige", "cadenas de nieve",
        "sneeuwkettingen", "łańcuchy śniegowe", "snökedjor",
        "sleeping bag", "schlafsack", "sac de couchage", "saco de dormir",
        "slaapzak", "śpiwór", "sovsäck", "camping chair", "campingstuhl",
        "chaise de camping", "silla de camping", "campingstoel",
        "krzesło turystyczne", "campingstol", "trekking poles",
        "wanderstöcke", "bâtons de randonnée", "bastones de senderismo",
        "wandelstokken", "kijki trekkingowe", "vandringsstavar",
        "jack wolfskin", "decathlon", "quechua", "forclaz", "vaude",
        "deuter", "osprey", "gregory", "thermos", "trinkflasche",
        "gourde", "botella de agua", "drinkfles", "bidon", "vattenflaska",
        ],
    "cycling": [
        "bicycle", "fahrrad", "vélo", "bicicleta", "fiets", "rower",
        "cykel", "e-bike", "ebike", "mountain bike", "mountainbike",
        "vtt", "bicicleta de montaña", "mountainbike", "rower górski",
        "mountainbike", "bike helmet", "fahrradhelm", "casque vélo",
        "casco de ciclismo", "fietshelm", "kask rowerowy", "cykelhjälm",
        "bike lock", "fahrradschloss", "antivol vélo", "candado de bicicleta",
        "fietsslot", "zapięcie rowerowe", "cykellås", "bike light",
        "fahrradlicht", "éclairage vélo", "luz de bicicleta",
        "fietsverlichting", "oświetlenie rowerowe", "cykelbelysning",
        "cube bikes", "canyon bikes", "specialized", "trek bikes",
        "giant bikes", "cannondale", "scott bikes", "orbea",
    ],
    "clothing": [
        "jacke", "jacket", "mantel", "coat", "kleid", "dress", "hose",
        "jeans", "shirt", "t-shirt", "hoodie", "pullover", "sweatshirt",
        "hemd", "bluse", "skirt", "shorts", "anzug", "suit",
        "unterwäsche", "underwear", "boxershorts", "boxer shorts", "caleçon", "calzoncillos", "boxershort", "bokserki", "kalsonger", "socken", "socks", "pyjama",
        "leggings", "winterjacke", "daunenjacke", "puffer", "windbreaker",
        "vêtements", "robe", "pantalon", "veste", "manteau", "ropa",
        "camiseta", "pantalón", "chaqueta", "vestido", "abrigo",
        "kleding", "broek", "jurk", "odzież", "kurtka", "spodnie",
        "sukienka", "bluza", "kläder", "jacka", "byxor", "klänning", "jurken", "dameskleding",
        "sukienki", "sweter", "legginsy", "odzież damska", "kleider",
        "tröja", "zalando", "asos", "zara", "h&m", "uniqlo", "mango",
        "bershka", "pull&bear", "stradivarius", "about you", "boozt",
        "nelly", "carhartt", "levi's", "levis", "tommy hilfiger",
        "tommy jeans", "ralph lauren", "calvin klein", "hugo boss",
        "lacoste", "gant", "napapijri", "the north face", "north face",
        "patagonia", "columbia", "jack & jones", "jj rebel", "urban classics",
        "brandit", "esmara", "devred", "lakeville", "k-way", "timberland",
        "chino", "polo shirt", "poloshirt", "polohemd", "pikétröja",
        "knitted", "strick", "merino", "wolle", "wool", "laine", "lana",
        "wol", "wełna", "ull", "corduroy", "cordhose", "velours côtelé",
        "pana", "ribfluweel", "sztruks", "manchester", "bomber jacket",
        "bomberjacke", "veste bomber", "chaqueta bomber", "bomberjas",
        "kurtka bomberka", "bomberjacka", "softshell", "fleece jacket",
        "fleecejacke", "veste polaire", "forro polar", "fleecejas",
        "polar", "fleecejacka", "rain jacket", "regenjacke",
        "veste de pluie", "chaqueta de lluvia", "regenjas",
        "kurtka przeciwdeszczowa", "regnjacka", "waterproof jacket",
        "wasserdichte jacke", "veste imperméable", "chaqueta impermeable",
        "waterdichte jas", "kurtka wodoodporna", "vattentät jacka",
    ],
    "accessories": [
        "belt", "gürtel", "ceinture", "cinturón", "riem", "pasek",
        "bälte", "watch", "uhr", "montre", "reloj", "horloge", "zegarek",
        "klocka", "sunglasses", "sonnenbrille", "lunettes de soleil",
        "gafas de sol", "zonnebril", "okulary przeciwsłoneczne",
        "solglasögon", "jewellery", "jewelry", "schmuck", "bijoux",
        "joyas", "sieraden", "biżuteria", "smycken", "necklace", "kette",
        "collier", "collar", "ketting", "naszyjnik", "halsband",
        "bracelet", "armband", "pulsera", "armband", "bransoletka",
        "armband", "earrings", "ohrringe", "boucles d'oreilles",
        "pendientes", "oorbellen", "kolczyki", "örhängen", "beanie",
        "mütze", "bonnet", "gorro", "muts", "czapka", "mössa", "cap",
        "kappe", "casquette", "gorra", "pet", "czapka z daszkiem",
        "keps", "scarf", "schal", "écharpe", "bufanda", "sjaal",
        "szalik", "halsduk", "gloves", "handschuhe", "gants", "guantes",
        "handschoenen", "rękawice", "handskar", "wallet", "geldbörse",
        "portemonnaie", "portefeuille", "cartera", "portemonnee",
        "portfel", "plånbok", "tie", "krawatte", "cravate", "corbata",
        "stropdas", "krawat", "slips", "longines", "timex", "g-shock",
        "casio", "fossil", "swatch", "seiko", "citizen watch",
        "tissot", "festina", "ray-ban", "oakley",
    ],
    "toys": [
        "lego", "hot wheels", "toy", "spielzeug", "jouet", "juguete",
        "speelgoed", "speelset", "zabawka", "leksak", "playmobil", "board game",
        "brettspiel", "jeu de société", "juego de mesa", "bordspel",
        "gra planszowa", "brädspel", "puzzle", "doll", "puppe",
        "poupée", "muñeca", "pop", "lalka", "docka", "nerf", "barbie",
        "mattel", "hasbro", "ravensburger", "schleich", "bruder",
        "my little pony", "monster jam", "ferngesteuert", "remote control car", "voiture télécommandée",
        "coche teledirigido", "bestuurbare auto", "samochód zdalnie",
        "radiostyrd bil", "teddy", "kuscheltier", "peluche",
        "peluche", "knuffel", "pluszak", "mjukisdjur",
    ],
    # Home/household + general-electronics keyword sets below are
    # EXCLUSION signals only: those departments no longer exist.
    "furniture": [
        "sofa", "couch", "chair", "stuhl", "chaise", "silla", "stoel",
        "krzesło", "stol", "table", "tisch", "mesa", "tafel", "stół",
        "bord", "desk", "schreibtisch", "bureau", "escritorio",
        "bureau", "biurko", "skrivbord", "wardrobe", "kleiderschrank",
        "armoire", "armario", "kledingkast", "szafa", "garderob",
        "shelf", "regal", "étagère", "estantería", "plank", "półka",
        "hylla", "bed frame", "bettgestell", "cadre de lit",
        "estructura de cama", "bedframe", "rama łóżka", "sängram",
        "ikea", "kallax", "billy", "malm", "hemnes", "poäng",
        "office chair", "bürostuhl", "chaise de bureau",
        "silla de oficina", "bureaustoel", "krzesło biurowe",
        "kontorsstol", "dining table", "esstisch", "table à manger",
        "mesa de comedor", "eettafel", "stół jadalny", "matbord",
        "coffee table", "couchtisch", "table basse", "mesa de centro",
        "salontafel", "stolik kawowy", "soffbord", "tv stand",
        "tv-bank", "meuble tv", "mueble de tv", "tv-meubel",
        "szafka rtv", "tv-bänk", "dresser", "kommode", "commode",
        "vanity desk", "vanity table", "dressing table", "schminktisch",
        "coiffeuse", "tocador", "kaptafel", "toaletka", "sminkbord",
        "bathroom cabinet", "mirror cabinet", "badezimmerschrank",
        "spiegelschrank", "szafka łazienkowa", "badrumsskåp",
        "cómoda", "ladekast", "komoda", "byrå", "hangers", "kleiderbügel",
        "cintres", "perchas", "kleerhangers", "wieszaki", "galgar",
    ],
    "kitchen": [
        "airfryer", "air fryer", "heißluftfritteuse", "friteuse à air",
        "freidora de aire", "airfryer", "frytkownica", "airfryer",
        "coffee machine", "kaffeemaschine", "machine à café",
        "cafetera", "koffiezetapparaat", "ekspres do kawy",
        "kaffebryggare", "espresso", "kettle", "wasserkocher",
        "bouilloire", "hervidor", "waterkoker", "czajnik",
        "vattenkokare", "toaster", "grille-pain", "tostadora",
        "broodrooster", "toster", "brödrost", "blender", "mixer",
        "batidora", "blender", "blender", "mixer", "frying pan",
        "bratpfanne", "poêle", "sartén", "koekenpan", "patelnia",
        "stekpanna", "saucepan", "kochtopf", "casserole", "olla",
        "kookpan", "garnek", "kastrull", "knife set", "messerset",
        "set de couteaux", "juego de cuchillos", "messenset",
        "zestaw noży", "knivset", "kitchenaid", "ninja", "tefal",
        "wmf", "zwilling", "soda stream", "sodastream", "thermomix",
        "stand mixer", "küchenmaschine", "robot de cuisine",
        "robot de cocina", "keukenmachine", "robot kuchenny",
        "köksmaskin", "microwave", "mikrowelle", "micro-ondes",
        "microondas", "magnetron", "mikrofalówka", "mikrovågsugn",
        "dinnerware", "geschirr", "vaisselle", "vajilla", "servies",
        "zastawa", "porslin", "cutlery", "besteck", "couverts",
        "cubiertos", "bestek", "sztućce", "bestick",
    ],
    "decor": [
        "candle", "kerze", "bougie", "vela", "kaars", "świeca", "ljus",
        "vase", "vase", "jarrón", "vaas", "wazon", "vas", "mirror",
        "spiegel", "miroir", "espejo", "spiegel", "lustro", "spegel",
        "rug", "teppich", "tapis", "alfombra", "tapijt", "dywan",
        "matta", "cushion", "kissen", "coussin", "cojín", "kussen",
        "poduszka", "kudde", "picture frame", "bilderrahmen",
        "cadre photo", "marco de fotos", "fotolijst", "ramka",
        "fotoram", "wall art", "wandbild", "poster", "affiche",
        "póster", "poster", "plakat", "affisch", "plant pot",
        "blumentopf", "pot de fleurs", "maceta", "bloempot",
        "doniczka", "kruka", "christmas decoration", "weihnachtsdeko",
        "décoration de noël", "decoración navideña", "kerstdecoratie",
        "dekoracje świąteczne", "juldekoration", "adventskalender",
        "advent calendar", "calendrier de l'avent",
        "calendario de adviento", "adventskalender",
        "kalendarz adwentowy", "adventskalender",
    ],
    "lighting": [
        "lamp", "lampe", "lámpara", "lampa", "leuchte", "led strip",
        "led-streifen", "bande led", "tira led", "ledstrip",
        "taśma led", "led-list", "string lights", "lichterkette",
        "guirlande lumineuse", "guirnalda de luces", "lichtslinger",
        "girlanda świetlna", "ljusslinga", "philips hue", "floor lamp",
        "stehleuchte", "lampadaire", "lámpara de pie", "vloerlamp",
        "lampa podłogowa", "golvlampa", "table lamp", "tischleuchte",
        "lampe de table", "lámpara de mesa", "tafellamp",
        "lampa stołowa", "bordslampa", "ceiling light", "deckenleuchte",
        "plafonnier", "lámpara de techo", "plafondlamp",
        "lampa sufitowa", "taklampa", "smart bulb", "smarte glühbirne",
        "ampoule connectée", "bombilla inteligente", "slimme lamp",
        "inteligentna żarówka", "smart lampa",
    ],
    "bedding": [
        "bedding", "duvet set", "bedding set", "pillowcase", "kissenbezug", "housse de couette", "funda nórdica", "dekbedovertrek", "poszewka", "påslakan", "bettwäsche", "linge de lit", "ropa de cama",
        "beddengoed", "pościel", "sängkläder", "duvet", "bettdecke",
        "couette", "edredón", "dekbed", "kołdra", "täcke", "pillow",
        "kopfkissen", "oreiller", "almohada", "hoofdkussen",
        "poduszka", "kudde", "mattress", "matratze", "matelas",
        "colchón", "matras", "materac", "madrass", "bed sheet",
        "bettlaken", "drap", "sábana", "laken", "prześcieradło",
        "lakan", "weighted blanket", "gewichtsdecke",
        "couverture lestée", "manta pesada", "verzwaringsdeken",
        "kołdra obciążeniowa", "tyngdtäcke", "emma matratze",
        "bett1", "simba sleep",
    ],
    "appliances": [
        "vacuum", "staubsauger", "aspirateur", "aspiradora",
        "stofzuiger", "odkurzacz", "dammsugare", "robot vacuum",
        "saugroboter", "aspirateur robot", "robot aspirador",
        "robotstofzuiger", "robot sprzątający", "robotdammsugare",
        "washing machine", "waschmaschine", "lave-linge", "lavadora",
        "wasmachine", "pralka", "tvättmaskin", "dryer", "trockner",
        "sèche-linge", "secadora", "droger", "suszarka", "torktumlare",
        "fridge", "kühlschrank", "réfrigérateur", "nevera",
        "koelkast", "lodówka", "kylskåp", "freezer", "gefrierschrank",
        "congélateur", "congelador", "vriezer", "zamrażarka", "frys",
        "dishwasher", "geschirrspüler", "lave-vaisselle",
        "lavavajillas", "vaatwasser", "zmywarka", "diskmaskin",
        "oven", "backofen", "four", "horno", "oven", "piekarnik",
        "ugn", "dyson", "roborock", "dreame", "miele", "bosch home",
        "siemens home", "aeg", "dehumidifier", "luftentfeuchter",
        "déshumidificateur", "deshumidificador", "luchtontvochtiger",
        "osuszacz", "avfuktare", "air purifier", "luftreiniger",
        "purificateur d'air", "purificador de aire", "luchtreiniger",
        "oczyszczacz powietrza", "luftrenare", "saw", "drill", "werkzeug", "outils", "herramientas", "gereedschap", "narzędzia", "verktyg", "multitool", "fan", "ventilator",
        "ventilateur", "ventilador", "ventilator", "wentylator",
        "fläkt", "heater", "heizlüfter", "chauffage", "calefactor",
        "kachel", "grzejnik", "värmefläkt",
    ],
    "phones": [
        "iphone", "samsung galaxy", "google pixel", "smartphone",
        "handy", "téléphone", "móvil", "telefoon", "telefon",
        "smartfon", "mobiltelefon", "phone case", "handyhülle",
        "coque", "funda", "telefoonhoesje", "etui", "mobilskal",
        "apple watch", "smartwatch", "galaxy watch", "pixel watch",
        "xiaomi", "oneplus", "nothing phone", "motorola moto",
        "honor magic", "oppo", "realme", "nokia", "airtag",
        "powerbank", "power bank", "batterie externe",
        "batería externa", "powerbank", "powerbank", "powerbank",
        "charging cable", "ladekabel", "câble de charge",
        "cable de carga", "oplaadkabel", "kabel do ładowania",
        "laddkabel", "magsafe", "wireless charger", "kabelloses laden",
        "chargeur sans fil", "cargador inalámbrico", "draadloze oplader",
        "ładowarka bezprzewodowa", "trådlös laddare",
    ],
    "audio": [
        "headphones", "kopfhörer", "casque audio", "auriculares",
        "koptelefoon", "słuchawki", "hörlurar", "earbuds", "airpods",
        "in-ear", "écouteurs", "auriculares inalámbricos", "oordopjes",
        "słuchawki douszne", "in-ear-hörlurar", "speaker", "lautsprecher",
        "enceinte", "altavoz", "luidspreker", "głośnik", "högtalare",
        "soundbar", "sonos", "jbl", "bose", "sony wh", "beats",
        "sennheiser", "marshall speaker", "ultimate ears", "anker soundcore",
        "soundcore", "teufel", "harman kardon", "denon", "yamaha receiver",
        "av receiver", "av-receiver", "turntable", "plattenspieler",
        "platine vinyle", "tocadiscos", "platenspeler", "gramofon",
        "skivspelare", "vinyl",
    ],
    "gaming": [
        "playstation", "ps5", "ps4", "alienware", "xbox", "nintendo", "switch 2",
        "nintendo switch", "steam deck", "gaming", "controller",
        "spielkonsole", "console de jeux", "consola", "spelcomputer",
        "konsola", "spelkonsol", "epic games", "video game",
        "videospiel", "jeu vidéo", "videojuego", "videogame",
        "gra wideo", "tv-spel", "game pass", "playstation plus",
        "nintendo eshop", "steam", "gog.com", "call of duty",
        "fifa", "ea sports fc", "minecraft", "fortnite", "zelda",
        "mario kart", "pokemon", "pokémon", "gaming chair",
        "gamingstuhl", "chaise gaming", "silla gaming", "gamestoel",
        "fotel gamingowy", "gamingstol", "gaming headset",
        "gaming-headset", "casque gaming", "auriculares gaming",
        "gaming headset", "słuchawki gamingowe", "gamingheadset",
        "gaming mouse", "gaming-maus", "souris gaming", "ratón gaming",
        "gaming muis", "mysz gamingowa", "gamingmus",
        "gaming keyboard", "gaming-tastatur", "clavier gaming",
        "teclado gaming", "gaming toetsenbord", "klawiatura gamingowa",
        "gamingtangentbord", "free game", "kostenloses spiel", "pc game", "steam key", "gra pc", "- pc", "cd album", "vinyl record",
        "jeu gratuit", "juego gratis", "gratis game", "darmowa gra",
        "gratis spel", "mystery game",
    ],
    "computers": [
        "laptop", "notebook", "monitor", "computer", "tablet", "ipad",
        "ssd", "festplatte", "hard drive", "disque dur", "disco duro",
        "harde schijf", "dysk", "hårddisk", "keyboard", "tastatur",
        "clavier", "teclado", "toetsenbord", "klawiatura",
        "tangentbord", "mouse", "maus", "souris", "ratón", "muis",
        "mysz", "datormus", "printer", "drucker", "imprimante",
        "impresora", "printer", "drukarka", "skrivare", "router",
        "macbook", "imac", "chromebook", "thinkpad", "dell xps",
        "hp pavilion", "lenovo", "asus rog", "msi", "grafikkarte",
        "graphics card", "carte graphique", "tarjeta gráfica",
        "grafische kaart", "karta graficzna", "grafikkort",
        "usb stick", "usb-stick", "clé usb", "memoria usb",
        "usb-stick", "pendrive", "usb-minne", "webcam", "microphone",
        "mikrofon", "microphone", "micrófono", "microfoon",
        "mikrofon", "mikrofon", "dock", "docking station",
    ],
    "tv": [
        "smart tv", "oled tv", "fernseher", "téléviseur", "televisor",
        "televisie", "telewizor", "tv-apparat", "4k tv", "qled",
        "ambilight", "fire tv", "chromecast", "apple tv",
        "streaming stick", "tv stick", "projector", "beamer",
        "vidéoprojecteur", "proyector", "beamer", "projektor",
        "projektor", "drone", "drohne", "drone", "dron", "drone",
        "dron", "drönare", "camera", "kamera", "appareil photo",
        "cámara", "camera", "aparat fotograficzny", "kamera",
        "gopro", "insta360", "dji",
    ],
}

# Deals that never belong in the catalogue.
EXCLUDE_PATTERNS = [
    # flights / hotels / travel packages (Travel = shopping only)
    r"\b(flug|flüge|flight|flights|vol|vuelo|vlucht|lot|flyg)\b.*\b(nach|to|à|a|naar|do|till)\b",
    r"\b(hotel|hôtel|hotelübernachtung|hébergement|alojamiento|hotelovernachting|nocleg|hotell)\b",
    r"\b(pauschalreise|package holiday|all inclusive|kreuzfahrt|cruise|croisière|crucero|rejs|kryssning)\b",
    r"\b(airbnb|booking\.com|expedia|urlaub in|vacances à|vacaciones en|vakantie naar|wakacje w|semester i)\b",
    r"\b(séjour|estancia|pobyt|citytrip|city trip|wochenendtrip|weekend trip)\b",
    r"\b(\d+\s?nights?|per night|nights? at|aparthotel|apart-hotel|holiday park|seaside escape|luxury escape|weekend break|short break|bus travel|train travel|railcard|coach travel)\b",
    r"\b(flights?|return flights?|direct return|aller-retour|ida y vuelta|heen en terug|loty|flygresa)\b.*\b(from|to|nach|à|a|naar|do|till|£|€)\b",
    r"\bgift cards?\b",
    r"\b(cursus|online course|certificaat|certificate course|udemy|coursera)\b",
    # alcohol, gambling, finance, food delivery, gift cards, supplements
    r"\b(whisky|whiskey|vodka|gin|rum|wein|wine|vin|vino|wijn|wino|vin|bier|beer|bière|cerveza|bier|piwo|öl|champagner|champagne|prosecco|sekt)\b",
    r"\b(casino|wetten|betting|paris sportifs|apuestas|wedden|zakłady|betting)\b",
    r"\b(kreditkarte|credit card|carte de crédit|tarjeta de crédito|creditcard|karta kredytowa|kreditkort|versicherung|insurance|assurance|seguro|verzekering|ubezpieczenie|försäkring|konto|bankkonto|girokonto)\b",
    r"\b(lieferando|just eat|uber eats|deliveroo|wolt|gorillas|flink|pizza|burger king|mcdonald)\b",
    r"\b(gift card|geschenkkarte|carte cadeau|tarjeta regalo|cadeaukaart|karta podarunkowa|presentkort|tankgutschein)\b",
    r"\b(protein|whey|kreatin|creatine|vitamin|supplement|nahrungsergänzung|complément alimentaire|suplemento|voedingssupplement|suplement|kosttillskott)\b",
    r"\b(hundefutter|katzenfutter|pet food|nourriture pour chien|comida para perros|hondenvoer|karma dla psa|hundmat)\b",
    # car parts / tyres (motorcycle clothing stays)
    r"\b(reifen|tyres|tires|pneus|neumáticos|banden|opony|däck|autoteile|car parts|pièces auto|repuestos|auto-onderdelen|części samochodowe|bildelar)\b",
    # household / home (no Home department)
    r"\b(air conditioner|klimaanlage|climatiseur|aire acondicionado|airconditioning|klimatyzator|luftkonditionering|splitgerät)\b",
    r"\b(lawn mower|rasenmäher|tondeuse à gazon|cortacésped|grasmaaier|kosiarka|gräsklippare|hedge trimmer|heckenschere)\b",
    r"\b(ironing station|dampfbügelstation|centrale vapeur|centro de planchado|stoomstrijkijzer|stacja parowa|ångstation|steam iron|dampfbügeleisen)\b",
    r"\b(dishwasher tablets|vaatwastabletten|spülmaschinentabs|pastilles lave-vaisselle|pastillas lavavajillas|tabletki do zmywarki|diskmaskinstabletter)\b",
    # household cleaning products (not facial cleansers / makeup removers):
    # floor & multi-purpose cleaners, laundry detergent, bleach, dish soap
    r"\b(produit nettoyant (sol|multi-usage)|nettoyant (sol|multi-usage|ménager)|floor (cleaner|& multi-purpose)|multi-purpose cleaner|allzweckreiniger|bodenreiniger|haushaltsreiniger|limpiador (de suelos|multiusos)|vloerreiniger|allesreiniger|płyn do (podłóg|mycia podłóg)|golvrengöring|allrengöring)\b",
    r"\b(laundry detergent|washing powder|waschmittel|lessive liquide|detergente para ropa|wasmiddel|proszek do prania|tvättmedel|bleach|javel|bleichmittel|dish soap|spülmittel|liquide vaisselle|lavavajillas líquido|afwasmiddel|płyn do naczyń|diskmedel)\b",
    r"\b(storage basket|storage box|aufbewahrungskorb|aufbewahrungsbox|panier de rangement|cesta de almacenaje|opbergmand|kosz do przechowywania|förvaringskorg)\b",
    # bathroom / vanity FURNITURE (not eau de toilette, toiletry bags,
    # shower gel, makeup itself, or small portable makeup mirrors)
    r"\b(makeup vanity|vanity (desk|table|mirror|set|unit|cabinet)|dressing table|schminktisch|frisiertisch|coiffeuse|tocador( de maquillaje)?|kaptafel|toaletka|sminkbord)\b",
    r"\b(bathroom (vanity|cabinet|furniture|mirror cabinet|storage|sink|faucet|tap|toilet|bathtub|shower (enclosure|door|tray)|towel rail|radiator)|mirror cabinet|medicine cabinet)\b",
    r"\b(badezimmer(schrank|möbel|spiegel|waschtisch)?|waschtisch|badschrank|spiegelschrank|wc-sitz|toilettensitz|duschkabine|badewanne|wasserhahn|armatur)\b",
    r"\b(meuble (de )?salle de bain|armoire de salle de bain|lavabo|robinet|baignoire|cabine de douche|siège de toilettes)\b",
    r"\b(mueble de baño|armario de baño|lavabo|grifo|bañera|mampara de ducha|asiento de inodoro|inodoro)\b",
    r"\b(badkamer(kast|meubel|spiegel)?|wastafel|wastafelmeubel|kraan|badkuip|douchecabine|toiletbril|spiegelkast)\b",
    r"\b(szafka łazienkowa|meble łazienkowe|umywalka|bateria łazienkowa|wanna|kabina prysznicowa|deska sedesowa|lustro łazienkowe)\b",
    r"\b(badrumsskåp|badrumsmöbel|handfat|blandare|badkar|duschkabin|toalettstol|toalettsits|spegelskåp)\b",
    r"\b(toilet (seat|bowl|unit|cistern|brush holder)|bathroom sink|kitchen sink|faucet|bathtub|shower enclosure)\b",
    r"(تسريحة|طاولة (زينة|مكياج)|خزانة حمام|مغسلة|حوض غسيل|كرسي حمام|بانيو|دش حمام)",
    r"\b(home furniture|bedroom furniture|living room furniture|garden furniture|outdoor furniture|gartenmöbel|meubles de jardin|muebles de jardín|tuinmeubelen|meble ogrodowe|trädgårdsmöbler)\b",
    r"\b(foie gras|dégustation gratuite|degustación gratuita|gratis proeverij|darmowa degustacja|gratis provsmakning)\b",
    # non-shopping: apps, admissions, warranty/registration offers
    r"\b(app de|app für|app for|app para|app voor|aplikacja|baby app|tracking app|sleep app|schlaf-app|suivi du sommeil|iphone et android|ios (und|and|et|y|en) android)\b",
    r"\b(zoo|zoos|tierpark|tierparks|eintritt|free entry|entrée gratuite|entrada gratuita|gratis entree|darmowy wstęp|gratis inträde|admission)\b",
    r"\b(warranty extension|extended warranty|garantieverlängerung|extension de garantie|extensión de garantía|garantieverlenging|dodatkowy darmowy rok gwarancji|rok gwarancji|förlängd garanti|garantie (verlängern|aktivieren)|po rejestracji)\b",
    r"\b(kostenloser eintritt|offert à vie|free for life|lebenslang kostenlos|gratis voor het leven|darmowa na zawsze)\b",
    # books / e-books (no Books department; "lookbook" unaffected)
    r"\b(books? collection|book set|box set|hardcover|paperback|e-?book|kindle|buchsammlung|bücher|roman|livre|livres|libro|libros|novela|boek|boeken|książka|książki|powieść|bokpaket|böcker)\b",
    # artificial plants / botanical decor sets (home decor, incl. LEGO Botanicals)
    r"\b(botanicals|artificial (flower|plant|orchid|bouquet)|künstliche (blume|pflanze|orchidee)|fleur artificielle|plante artificielle|flor artificial|planta artificial|orquídea|kunstbloem|kunstplant|sztuczny kwiat|konstgjord (blomma|växt|orkidé)|home decor|wohndeko|décoration (de la maison|d'intérieur)|decoración del hogar|woonaccessoires|dekoracja domu|inredning)\b",
]
EXCLUDE_RE = [re.compile(p, re.IGNORECASE) for p in EXCLUDE_PATTERNS]


_CONTAINS_CACHE = {}



AMAZON_TAG = "saleradar09-21"  # Amazon Associates SE, owner store ID

def amazon_tag_url(url):
    """Append owner tag only to genuine Amazon domains, preserving params."""
    try:
        from urllib.parse import urlparse, parse_qsl, urlencode, urlunparse
        u = urlparse(url)
        host = (u.hostname or "").lower()
        if not re.search(r"(^|\.)amazon\.(se|de|co\.uk|fr|es|it|nl|pl|be|ie|com|ca|com\.au|co\.jp|in|com\.br|com\.mx|ae|sa|eg|sg|com\.tr)$", host):
            return url
        q = [(k, v) for k, v in parse_qsl(u.query, keep_blank_values=True) if k != "tag"]
        q.append(("tag", AMAZON_TAG))
        return urlunparse(u._replace(query=urlencode(q)))
    except Exception:
        return url


def _contains(text, keyword):
    if " " in keyword or "-" in keyword or "'" in keyword:
        return keyword in text
    pattern = _CONTAINS_CACHE.get(keyword)
    if pattern is None:
        pattern = re.compile(r"(?<![a-zà-ÿ])" + re.escape(keyword) +
                             r"(?![a-zà-ÿ])")
        _CONTAINS_CACHE[keyword] = pattern
    return pattern.search(text) is not None


def _score(text, title_text, keywords):
    return (sum(2 for kw in keywords if _contains(title_text, kw)) +
            sum(1 for kw in keywords if _contains(text, kw)))


def classify_deal(title, excerpt):
    """Return (department, subcategory) or (None, None) to drop the deal.

    Focused catalogue: Women, Men, Kids, Beauty, Sports,
    Travel-shopping. Home/household and general electronics are
    dropped; electronics survive only as Beauty devices or Sports
    tech. Gender is only assigned when the deal says so, and
    anything unclassified is dropped rather than parked in "other".
    """
    title_l = title.lower()
    text = f"{title} {excerpt}".lower()
    if any(p.search(title_l) for p in EXCLUDE_RE):
        return None, None

    scores = {name: _score(text, title_l, kws)
              for name, kws in PRODUCT_KEYWORDS.items()}
    women = _score(text, title_l, WOMEN_TERMS)
    men = _score(text, title_l, MEN_TERMS)
    kids = _score(text, title_l, KIDS_TERMS)
    baby = _score(text, title_l, BABY_TERMS)
    gender = None
    if women > men and women >= 2:
        gender = "women"
    elif men > women and men >= 2:
        gender = "men"

    def best_of(names):
        name = max(names, key=lambda n: scores.get(n, 0))
        return name, scores.get(name, 0)

    # Unmistakable toy brands stay Kids even if a set name mentions
    # gaming words (e.g. LEGO Pokémon) or a gender word.
    if any(_contains(title_l, kw) for kw in (
            "lego", "hot wheels", "playmobil", "barbie", "nerf",
            "my little pony", "monster jam", "board game", "brettspiel",
            "jeu de société", "juego de mesa", "bordspel",
            "gra planszowa", "brädspel")) and scores["toys"] >= 2:
        return "kids", "toys"

    # Electronics that belong here: beauty devices / sports tech.
    if scores["beauty-devices"] >= 2:
        return "beauty", "devices"
    if scores["sports-tech"] >= 2:
        return "sports", "tech"

    # Home/household + general electronics guard: when those signals
    # clearly beat every in-focus signal, drop the deal outright.
    home_sub, home_score = best_of(
        ["furniture", "kitchen", "decor", "lighting", "bedding",
         "appliances"])
    elec_sub, elec_score = best_of(
        ["phones", "audio", "gaming", "computers", "tv"])
    focus_score = max(
        scores["toys"], scores["luggage"], scores["backpacks"],
        scores["travel-accessories"], scores["organizers"],
        scores["sports-shoes"], scores["sports-clothing"],
        scores["fitness"], scores["outdoor"], scores["cycling"],
        scores["makeup"], scores["perfume"], scores["skincare"],
        scores["hair"], scores["personal-care"], scores["grooming"],
        scores["accessories"], scores["bags"], scores["shoes"],
        scores["clothing"], kids, baby)
    if max(home_score, elec_score) >= 4 and \
            max(home_score, elec_score) > focus_score:
        return None, None

    # Strong makeup signals beat a stray "baby" word in a product
    # name (e.g. "Essence Baby Got Blush").
    if scores["makeup"] >= 4:
        return "beauty", "makeup"

    # Kids: baby, toys, or kids terms with clothing/shoes.
    if baby >= 2:
        return "kids", "baby"
    if scores["toys"] >= 2 and kids >= 2:
        return "kids", "toys"
    if scores["toys"] >= 2 and gender is None:
        return "kids", "toys"
    if kids >= 2:
        sub, score = best_of(["clothing", "shoes", "accessories"])
        if score >= 2:
            return "kids", "shoes" if sub == "shoes" else "clothing"
        return "kids", "clothing"
    if scores["toys"] >= 4:
        return "kids", "toys"

    # Travel shopping products.
    sub, score = best_of(["luggage", "backpacks", "travel-accessories",
                          "organizers"])
    beauty_score = max(scores["perfume"], scores["makeup"])
    if score >= 2 and not (beauty_score >= 4 and score <= 3):
        return "travel", {"travel-accessories": "accessories"}.get(sub, sub)

    # Sports (activity products, whatever the gender).
    sub, score = best_of(["sports-shoes", "sports-clothing", "fitness",
                          "outdoor", "cycling"])
    if score >= 2:
        return "sports", {"sports-shoes": "shoes",
                          "sports-clothing": "clothing"}.get(sub, sub)

    # Beauty & grooming. Makeup/perfume/skincare/hair live in Beauty
    # (men's perfume and grooming care stay under Men).
    sub, score = best_of(["makeup", "perfume", "skincare", "hair",
                          "personal-care"])
    if score >= 2:
        if sub == "perfume" and gender == "men":
            return "men", "perfume"
        return "beauty", sub
    if scores["grooming"] >= 2:
        return ("men", "grooming") if gender != "women" \
            else ("beauty", "personal-care")

    # Fashion by gender; unisex/unknown fashion is dropped (no
    # "other" department in the focused catalogue).
    sub, score = best_of(["accessories", "bags", "shoes", "clothing"])
    if score >= 2:
        if gender in ("women", "men"):
            if sub == "bags" and gender == "men":
                return "men", "accessories"
            return gender, sub
        if sub == "bags":
            return "women", "bags"

    # Home, general electronics and everything unclassified: out.
    return None, None


# Only a clearly written price is extracted; nothing is invented.
_PRICE_NUM = r"\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?"
PRICE_PATTERNS = [
    re.compile(r"(€|£|zł|\$)\s?(" + _PRICE_NUM + r")"),
    re.compile(r"(" + _PRICE_NUM + r")\s?(€|£|zł)"),
    re.compile(r"\b(EUR|GBP|PLN|USD)\s?(" + _PRICE_NUM + r")", re.IGNORECASE),
    re.compile(r"(" + _PRICE_NUM + r")\s?(EUR|GBP|PLN|USD)\b", re.IGNORECASE),
]
CURRENCY_BY_SYMBOL = {
    "€": "EUR", "eur": "EUR",
    "£": "GBP", "gbp": "GBP",
    "zł": "PLN", "pln": "PLN",
    "$": "USD", "usd": "USD",
}


def parse_amount(raw):
    """Parse a European-formatted amount like 1.299,99 or 12.99 -> float."""
    s = raw.replace("\u00a0", "").replace(" ", "").strip()
    if "," in s and "." in s:
        # 1.299,99 -> thousands dot, decimal comma
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:  # 1,299.99
            s = s.replace(",", "")
    elif "," in s:
        # 12,99 decimal comma (or 1,299 thousands - treat 3 digits as thousands)
        head, _, tail = s.rpartition(",")
        s = head + tail if len(tail) == 3 and head else head + "." + tail
    try:
        value = float(s)
    except ValueError:
        return None
    if value <= 0 or value > 100000:
        return None
    return round(value, 2)


REFERENCE_PRICE_HINTS = (
    "statt", "uvp", "rrp", "was ", "antes", "au lieu", "zamiast",
    "regular price", "list price", "prix conseillé", "precio recomendado",
    "save ", "spend ", "get ", "extra ", "off when",
    "instead of", "normally", "originally", "previously", "before ",
    "prix barré", "ancien prix", "precio anterior", "precio original",
    "van ", "normaal ", "tidigare", "ord. pris", "ordinarie pris",
    "cena regularna", "poprzednia cena", "regularpreis", "listenpreis",
    "herstellerpreis", "empfohlener preis",
    "down from", "reduced from", "reg. price", "reg ", "regularly",
    "original price", "before discount", "adviesprijs",
    "aanbevolen prijs", "prix public", "precio de venta recomendado",
    "cena katalogowa", "sugerowana cena", "cena przed", "ehemals",
    "vorheriger preis", "ord pris", "tidigare pris", "førpris",
    "veiledende pris", "instead of", "rrp", "list price",
)


def extract_price(title, excerpt, default_currency):
    # Earliest clearly-written price in the text wins across all
    # patterns (excerpt starts "price - Merchant ..."), so a later
    # amount in another currency/unit never beats the deal price.
    # Amounts followed by a unit (24.35kg, 600Wh, 50ml) are specs,
    # not prices (Santa Cruz e-bike showed its weight, 2026-12-22).
    unit_after = re.compile(
        r"\s?(kg|g|mg|ml|cl|l|cm|mm|m|wh|mah|w|v|nm|inch|zoll|%)\b",
        re.IGNORECASE)
    for text in (title, excerpt):
        if not text:
            continue
        matches = []
        for idx, pattern in enumerate(PRICE_PATTERNS):
            for match in pattern.finditer(text):
                matches.append((match.start(), idx, match))
        for _pos, idx, match in sorted(matches, key=lambda m: m[0]):
            context = text[max(0, match.start() - 30):match.start()].lower()
            if any(hint in context for hint in REFERENCE_PRICE_HINTS):
                continue
            if unit_after.match(text[match.end():match.end() + 8]):
                continue
            symbol, amount_raw = (
                (match.group(1), match.group(2))
                if idx in (0, 2)
                else (match.group(2), match.group(1))
            )
            amount = parse_amount(amount_raw)
            if amount is not None:
                currency = CURRENCY_BY_SYMBOL.get(
                    symbol.lower(), default_currency)
                return amount, currency
    return None, default_currency


DISCOUNT_PATTERNS = [
    re.compile(r"-\s?(\d{1,2})\s?%"),
    re.compile(r"(\d{1,2})\s?%\s?(?:off|rabatt|korting|descuento|remise|rabat|"
               r"reduction|réduction|günstiger|cheaper|skonto|nachlass|"
               r"zniżki|rabatu|taniej|rea|discount|sale|soldes|de descuento|"
               r"de réduction|korting op|rabatt på|rabatt hos|weniger|"
               r"ersparnis|besparing|ahorro|économie|oszczędności|"
               r"prozent günstiger|procent billigare)", re.IGNORECASE),
    re.compile(r"(?:bis zu|up to|jusqu'à|hasta|tot|do|upp till)\s?-?(\d{1,2})\s?%",
               re.IGNORECASE),
    re.compile(r"(?:save|spare|économisez|ahorra|bespaar|oszczędź|spara|"
               r"extra|additional|zusätzlich|extra korting|extra rabatt)"
               r"\s+(?:up to\s+|bis zu\s+)?(\d{1,2})\s?%", re.IGNORECASE),
    re.compile(r"(\d{1,2})\s?%\s?(?:code|gutschein|coupon|código|code promo|"
               r"with code|mit code|con código|avec le code|met code|"
               r"z kodem|med kod)", re.IGNORECASE),
    # \b matters: without it "Treadmill w/ 2% incline" matched the
    # "rea" inside Treadmill and showed a fake -2% badge (2026-12-20).
    re.compile(r"\b(?:rabatt|korting|descuento|remise|rabat|discount|rea)\b"
               r"[^0-9%]{0,24}?(\d{1,2})\s?%", re.IGNORECASE),
]


MATERIAL_WORDS = (
    "bawełna", "bawełny", "elastan", "cotton", "baumwolle", "coton",
    "algodón", "katoen", "bomull", "elastane", "elasthan", "élasthanne",
    "polyester", "polyamide", "nylon", "viscose", "viskose", "viscosa",
    "wool", "wolle", "laine", "lana", "wol", "ull", "wełna", "wełny",
    "merino", "silk", "seide", "soie", "seda", "zijde", "silke", "jedwab",
    "linen", "leinen", "lin", "lino", "linnen", "len", "cashmere",
    "kaschmir", "cachemire", "cuir", "leather", "leder", "skóra",
    "materiał", "material", "composition", "skład", "zusammensetzung",
    "oberstoff", "shell", "lining", "futter",
)


def extract_discount(title, excerpt, price, old_price):
    """Discount % only when clearly stated, or computable from two
    clearly stated prices. Never invented."""
    if price and old_price and old_price > price:
        pct = round((1 - price / old_price) * 100)
        if 1 <= pct <= 95:
            return pct
    for text in (title, excerpt):
        if not text:
            continue
        for pattern in DISCOUNT_PATTERNS:
            for match in pattern.finditer(text):
                # Fabric composition is not a discount, e.g. the Polish
                # "- 95% bawełna - 5% elastan" (95% cotton, 5% elastane)
                # was shown live as -95% on 2026-12-20.
                after = text[match.end():match.end() + 24].lower().lstrip()
                before = text[max(0, match.start() - 40):match.start()].lower()
                if (any(after.startswith(word) for word in MATERIAL_WORDS)
                        or any(word in before for word in (
                            "materiał", "material", "composition", "skład",
                            "zusammensetzung", "oberstoff"))):
                    continue
                pct = int(match.group(1))
                if 1 <= pct <= 95:
                    return pct
    return None


# Hints that must NOT yield a before-price: "spend £50, get £10
# bonus" made £50 the "old price" of a £10 bonus deal and showed
# a fake -80% as Deal of the day (found 2026-12-20). They stay
# in REFERENCE_PRICE_HINTS only so extract_price skips them.
_NOT_OLD_PRICE_HINTS = {"save ", "spend ", "get ", "extra ", "off when"}
OLD_PRICE_HINTS = tuple(
    h for h in REFERENCE_PRICE_HINTS if h not in _NOT_OLD_PRICE_HINTS)


def extract_old_price(title, excerpt):
    """Reference price after hints like 'statt 99,99 €' / 'was £80'."""
    for text in (title, excerpt):
        if not text:
            continue
        lower = text.lower()
        for hint in OLD_PRICE_HINTS:
            pos = lower.find(hint)
            if pos == -1:
                continue
            window = text[pos:pos + 40]
            for idx, pattern in enumerate(PRICE_PATTERNS):
                match = pattern.search(window)
                if match:
                    raw = match.group(2) if idx in (0, 2) else match.group(1)
                    amount = parse_amount(raw)
                    if amount is not None:
                        return amount
    return None

# Contexts where a larger amount is a spending/shipping threshold,
# not a before-price ("free shipping on $50+", "spend £30 ...").
_THRESHOLD_CONTEXT = (
    "free shipping", "shipping on", "spend", "orders over",
    "order over", "minimum", "mindest", "versandkostenfrei",
    "gratis verzending", "darmowa dostawa", "livraison gratuite",
    "envío gratis", "envio gratis", "kostenloser versand",
    "fri frakt", "free delivery on", "delivery on orders",
)
_CURRENCY_SYMBOLS = {"EUR": ("€", "eur"), "GBP": ("£", "gbp"),
                     "PLN": ("zł", "pln"), "USD": ("$", "usd")}


def extract_old_price_explicit(texts, price, discount_pct, currency):
    """Before-price stated explicitly in the text, verified by
    arithmetic: an amount in the deal's own currency, larger than
    the price, whose implied discount matches the discount % the
    source itself states (within 1 point, for rounding). This
    catches "£44, down from £110" / "on sale for $36.97 - extra
    25%" (price $27.73) without ever deriving an old price from
    the percentage alone, which would invent one for "up to X%
    off" sale-wide posts. Returns None when nothing verifies."""
    if not price or not discount_pct or discount_pct < 3:
        return None
    symbols = _CURRENCY_SYMBOLS.get(currency, ())
    for text in texts:
        if not text:
            continue
        for idx, pattern in enumerate(PRICE_PATTERNS):
            for match in pattern.finditer(text):
                symbol, amount_raw = (
                    (match.group(1), match.group(2))
                    if idx in (0, 2)
                    else (match.group(2), match.group(1))
                )
                if symbol.lower() not in symbols:
                    continue
                amount = parse_amount(amount_raw)
                if amount is None or amount <= price * 1.03:
                    continue
                if text[match.end():match.end() + 1] == "+":
                    continue  # "$35+" style threshold
                context = text[max(0, match.start() - 40):match.start()].lower()
                if any(word in context for word in _THRESHOLD_CONTEXT):
                    continue
                implied = round((1 - price / amount) * 100)
                if abs(implied - discount_pct) <= 1 and implied <= 92:
                    return amount
    return None


def sane_old_price(price, old_price):
    """A before-price must be a plausible discount: 3-92% off."""
    if not price or not old_price or old_price <= price:
        return None
    implied = round((1 - price / old_price) * 100)
    return old_price if 3 <= implied <= 92 else None


# Titles the source itself marks as over (checked on title only,
# so "not expired" mentions in a description never hide a deal).
EXPIRED_TITLE = re.compile(
    r"\b(expired|abgelaufen|expiré|caducado|verlopen|wygasł\w*|"
    r"utgången|deal ended|offer ended)\b", re.IGNORECASE)


def strip_html(text):
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def make_excerpt(text):
    text = strip_html(text)
    if len(text) <= EXCERPT_MAX:
        return text
    cut = text[:EXCERPT_MAX].rsplit(" ", 1)[0]
    return cut + "…"


def local_name(tag):
    return tag.rsplit("}", 1)[-1].lower()


def child_text(item, names):
    for child in item:
        if local_name(child.tag) in names and child.text:
            return child.text.strip()
    return ""


def extract_image(item, description_html):
    # media:content / media:thumbnail / enclosure
    for child in item:
        name = local_name(child.tag)
        if name in ("content", "thumbnail", "enclosure"):
            url = child.attrib.get("url", "")
            ctype = child.attrib.get("type", "")
            medium = child.attrib.get("medium", "")
            if url.startswith("http") and (
                medium == "image"
                or ctype.startswith("image")
                or name == "thumbnail"
                or re.search(r"\.(jpe?g|png|webp|gif)(\?|$)", url, re.I)
            ):
                return url
    if description_html:
        match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', description_html)
        if match and match.group(1).startswith("http"):
            return html.unescape(match.group(1))
    return ""


def parse_date(raw):
    if not raw:
        return None
    try:
        dt = parsedate_to_datetime(raw)
    except Exception:
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except Exception:
            return None
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def fetch_feed(url):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/xml, text/xml, */*",
        },
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return response.read()


# ---------- known brands / stores ----------
# Curated list matched in the deal title (then the start of the
# excerpt, where feeds name the merchant). A brand is stored only
# when it is actually named — never guessed.
KNOWN_BRANDS = [
    ("Zara", ["zara"]), ("Mango", ["mango"]), ("H&M", ["h&m", "hennes & mauritz"]),
    ("Bershka", ["bershka"]), ("Stradivarius", ["stradivarius"]),
    ("Pull&Bear", ["pull&bear", "pull and bear", "pull & bear"]),
    ("Massimo Dutti", ["massimo dutti"]), ("COS", ["cos"]),
    ("& Other Stories", ["& other stories", "other stories"]),
    ("Uniqlo", ["uniqlo"]), ("ASOS", ["asos"]), ("Zalando", ["zalando"]),
    ("About You", ["about you"]), ("Boohoo", ["boohoo"]),
    ("PrettyLittleThing", ["prettylittlething"]), ("Shein", ["shein"]),
    ("Nike", ["nike"]), ("Adidas", ["adidas"]), ("New Balance", ["new balance"]),
    ("Puma", ["puma"]), ("Reebok", ["reebok"]), ("Asics", ["asics"]),
    ("Salomon", ["salomon"]), ("Vans", ["vans"]), ("Converse", ["converse"]),
    ("Skechers", ["skechers"]), ("Under Armour", ["under armour"]),
    ("Levi's", ["levi's", "levi’s", "levis"]), ("Tommy Hilfiger", ["tommy hilfiger"]),
    ("Calvin Klein", ["calvin klein"]), ("Ralph Lauren", ["ralph lauren"]),
    ("Hugo Boss", ["hugo boss", "boss"]), ("Lacoste", ["lacoste"]),
    ("Michael Kors", ["michael kors"]), ("DKNY", ["dkny"]),
    ("Armani", ["armani"]), ("Versace", ["versace"]), ("Gucci", ["gucci"]),
    ("Prada", ["prada"]), ("Chloé", ["chloé", "chloe"]),
    ("The North Face", ["the north face", "north face"]),
    ("Columbia", ["columbia"]), ("Decathlon", ["decathlon"]),
    ("Sephora", ["sephora"]), ("Douglas", ["douglas"]),
    ("Rituals", ["rituals"]), ("Notino", ["notino"]),
    ("L'Oréal", ["l'oréal", "l'oreal", "loreal"]),
    ("Maybelline", ["maybelline"]), ("Nivea", ["nivea"]),
    ("Garnier", ["garnier"]), ("La Roche-Posay", ["la roche-posay", "la roche posay"]),
    ("The Ordinary", ["the ordinary"]), ("Essence", ["essence"]),
    ("Catrice", ["catrice"]), ("MAC", ["mac cosmetics"]),
    ("IKEA", ["ikea"]), ("Amazon", ["amazon"]), ("eBay", ["ebay"]),
    ("MediaMarkt", ["mediamarkt", "media markt"]), ("Saturn", ["saturn"]),
    ("Currys", ["currys"]), ("Argos", ["argos"]), ("Fnac", ["fnac"]),
    ("Darty", ["darty"]), ("Bol.com", ["bol.com"]), ("Coolblue", ["coolblue"]),
    ("Samsung", ["samsung"]), ("Apple", ["apple"]), ("Sony", ["sony"]),
    ("LG", ["lg"]), ("Philips", ["philips"]), ("Bosch", ["bosch"]),
    ("Siemens", ["siemens"]), ("Dyson", ["dyson"]), ("Tefal", ["tefal"]),
    ("Rowenta", ["rowenta"]), ("Braun", ["braun"]), ("Oral-B", ["oral-b", "oral b"]),
    ("Nintendo", ["nintendo"]), ("PlayStation", ["playstation", "ps5", "ps4"]),
    ("Xbox", ["xbox"]), ("Steam", ["steam"]), ("LEGO", ["lego"]),
    ("Playmobil", ["playmobil"]), ("Barbie", ["barbie"]), ("NICI", ["nici"]),
    ("Samsonite", ["samsonite"]), ("American Tourister", ["american tourister"]),
    ("Eastpak", ["eastpak"]), ("Herschel", ["herschel"]),
    ("Kipling", ["kipling"]), ("Rains", ["rains"]),
    ("Lidl", ["lidl"]), ("Aldi", ["aldi"]), ("Primark", ["primark"]),
    ("C&A", ["c&a"]), ("Reserved", ["reserved"]), ("Sinsay", ["sinsay"]),
    ("Cropp", ["cropp"]), ("Mohito", ["mohito"]), ("Pepco", ["pepco"]), ("Normal", ["normal"]), ("Flying Tiger", ["flying tiger"]),
    ("Hema", ["hema"]), ("Wibra", ["wibra"]),
    ("Bering", ["bering"]), ("Casio", ["casio"]), ("Fossil", ["fossil"]),
    ("Garmin", ["garmin"]), ("Xiaomi", ["xiaomi"]), ("Huawei", ["huawei"]),
    ("Honor", ["honor"]), ("Google", ["google pixel"]),
    ("Dell", ["dell"]), ("HP", ["hp"]), ("Lenovo", ["lenovo"]),
    ("Asus", ["asus"]), ("Acer", ["acer"]), ("MSI", ["msi"]),
    ("Logitech", ["logitech"]), ("JBL", ["jbl"]), ("Bose", ["bose"]),
    ("Sennheiser", ["sennheiser"]), ("Marshall", ["marshall"]),
    ("Anker", ["anker"]), ("SanDisk", ["sandisk"]),
    ("Western Digital", ["western digital"]), ("Seagate", ["seagate"]),
    ("Kärcher", ["kärcher", "karcher"]), ("Miele", ["miele"]),
    ("AEG", ["aeg"]), ("Electrolux", ["electrolux"]),
    ("Whirlpool", ["whirlpool"]), ("Beko", ["beko"]),
    ("De'Longhi", ["de'longhi", "delonghi"]), ("Nespresso", ["nespresso"]),
    ("KitchenAid", ["kitchenaid"]), ("Ninja", ["ninja"]),
    ("Instant Pot", ["instant pot"]), ("Weber", ["weber"]),
    ("Gardena", ["gardena"]), ("Makita", ["makita"]), ("DeWalt", ["dewalt"]),
    ("Stanley", ["stanley"]), ("Leatherman", ["leatherman"]),
]
_BRAND_PATTERNS = []
for _brand, _aliases in KNOWN_BRANDS:
    for _alias in _aliases:
        _BRAND_PATTERNS.append((
            len(_alias), _brand,
            re.compile(r"(?<![\w&])" + re.escape(_alias) + r"(?![\w])",
                       re.IGNORECASE)))
_BRAND_PATTERNS.sort(key=lambda item: -item[0])  # longest alias first


def extract_brand(title, excerpt=""):
    """Known brand/store named in the title, else in the merchant
    prefix of the excerpt. Returns None when nothing is named."""
    # Excerpts start "price - Merchant ...", so only a brand named
    # right at the start counts as the merchant.
    for text, limit in ((title or "", None), ((excerpt or "")[:60], 32)):
        if not text:
            continue
        best = None
        for _length, brand, pattern in _BRAND_PATTERNS:
            match = pattern.search(text)
            if match and (limit is None or match.start() <= limit) \
                    and (best is None or match.start() < best[0]):
                best = (match.start(), brand)
        if best:
            return best[1]
    return None


def upgrade_image(url):
    """Sharpen CDN thumbnails. Pepper-family feeds ship 150px/q55
    images (blurry on cards); the CDN allows 768x768/qt/80.
    Slickdeals thumbs allow 600x600. Unknown URLs pass through."""
    if not url:
        return url
    url = re.sub(r"/re/\d+x\d+/qt/\d+/", "/re/768x768/qt/80/", url)
    url = re.sub(r"(slickdealscdn\.com/attachment/(?:\d+/)+)\d+x\d+/",
                 r"\g<1>600x600/", url)
    return url


def parse_feed(xml_bytes, source):
    root = ET.fromstring(xml_bytes)
    items = [el for el in root.iter() if local_name(el.tag) == "item"]
    if not items:  # Atom fallback
        items = [el for el in root.iter() if local_name(el.tag) == "entry"]
    deals = []
    for item in items:
        title = strip_html(child_text(item, {"title"}))
        # Pepper-family titles start with a community "heat" score, e.g.
        # "106° - ...". Keep the score, drop it from the display title.
        heat = None
        heat_match = re.match(r"^(-?\d+)\s*°\s*-\s*(.+)$", title)
        if heat_match:
            heat = int(heat_match.group(1))
            title = heat_match.group(2).strip()
        link = child_text(item, {"link"})
        if not link:
            for child in item:
                if local_name(child.tag) == "link" and child.attrib.get("href"):
                    link = child.attrib["href"]
                    break
        if not title or not link.startswith("http"):
            continue
        if EXPIRED_TITLE.search(title):
            continue  # source itself marks the deal as over
        description_raw = child_text(item, {"description", "summary"})
        encoded_raw = child_text(item, {"encoded"})
        excerpt = make_excerpt(description_raw or encoded_raw)
        # Full description text (capped) for before-price search:
        # the stored excerpt is only 200 chars and often cuts off
        # the "down from £110" part. Only the excerpt is stored.
        full_text = strip_html(
            (description_raw or "") + " " + (encoded_raw or ""))[:4000]
        published = parse_date(
            child_text(item, {"pubdate", "published", "updated", "date"})
        )
        department, subcategory = classify_deal(title, excerpt)
        if department is None:
            continue  # excluded: flights/hotels/packages, alcohol, etc.
        raw_image = extract_image(item, description_raw + encoded_raw)
        if not raw_image:
            continue  # quality filter: cards need an image
        category = subcategory
        price, currency = extract_price(title, excerpt, source["currency"])
        if price is None:
            continue  # quality filter: no stated price, no card
        # Before-price, honestly sourced only: (1) a reference
        # price after a hint like "statt"/"down from" in the
        # title, excerpt or full description; (2) an explicit
        # larger amount whose implied discount matches the %
        # the source states. Never derived from the % alone.
        old_price = sane_old_price(
            price, extract_old_price(title, excerpt)
            or extract_old_price("", full_text))
        discount_pct = extract_discount(title, excerpt, price, old_price)
        if old_price is None and discount_pct:
            old_price = extract_old_price_explicit(
                (title, excerpt, full_text), price, discount_pct, currency)
            if old_price is not None:
                discount_pct = extract_discount(
                    title, excerpt, price, old_price)
        deals.append(
            {
                "id": (re.sub(r"[^A-Za-z0-9]+", "-", link).strip("-")[-64:] + "-" + hashlib.sha1(link.encode("utf-8")).hexdigest()[:12]),
                "title": title,
                "excerpt": excerpt,
                "url": amazon_tag_url(link),
                "image": upgrade_image(raw_image),
                "image_original": raw_image,
                "price": price,
                "old_price": old_price,
                "discount_pct": discount_pct,
                "currency": currency,
                "country": source["country"],
                "country_ar": source["country_ar"],
                "country_en": source.get("country_en", source["country"]),
                "source": source["name"],
                "region": source.get("region", "europe"),
                "source_lang": source.get("lang", "en"),
                "category": category,
                "department": department,
                "subcategory": subcategory,
                "brand": extract_brand(title, excerpt),
                "heat": heat,
                "published_at": published.isoformat() if published else None,
            }
        )
    return deals


def import_source(source):
    """Fetch every feed variant in parallel (bounded) and merge;
    one dead feed never breaks the source."""
    def one(url):
        try:
            found = parse_feed(fetch_feed(url), source)
            return found, f"{url}: {len(found)} classified"
        except Exception as exc:  # one bad feed never breaks the import
            return [], f"{url}: FAILED {type(exc).__name__}: {exc}"
    deals, notes = [], []
    with ThreadPoolExecutor(max_workers=6) as pool:
        for found, note in pool.map(one, source["urls"]):
            deals.extend(found)
            notes.append(note)
    return deals[:MAX_PER_SOURCE], "; ".join(notes)


# ---------- title translation (EN / AR / SV) ----------

def normalize_title(title):
    return re.sub(r"\s+", " ", title.strip().lower())


def load_translation_cache():
    try:
        data = json.loads(TRANSLATIONS_PATH.read_text(encoding="utf-8"))
        entries = data.get("entries", {})
        return entries if isinstance(entries, dict) else {}
    except (OSError, ValueError):
        return {}


def save_translation_cache(entries):
    if len(entries) > 6000:
        ordered = sorted(entries.items(),
                           key=lambda kv: kv[1].get("updated_at", ""))
        entries = dict(ordered[-6000:])
    TRANSLATIONS_PATH.parent.mkdir(parents=True, exist_ok=True)
    TRANSLATIONS_PATH.write_text(
        json.dumps({"version": 1, "entries": entries},
                   ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    return entries


def _chunks(text, max_bytes=450):
    """Split text into chunks under MyMemory's 500-byte query limit."""
    if len(text.encode("utf-8")) <= max_bytes:
        return [text]
    parts, current = [], ""
    for word in re.split(r"(\s+)", text):
        trial = current + word
        if len(trial.encode("utf-8")) > max_bytes and current.strip():
            parts.append(current.strip())
            current = word
        else:
            current = trial
    if current.strip():
        parts.append(current.strip())
    return parts or [text]


class TranslationQuota(Exception):
    pass


def mymemory_translate(text, src, tgt):
    """One MyMemory call. Returns translated text or None on failure.
    Raises TranslationQuota when the daily quota is finished."""
    params = {"q": text, "langpair": f"{src}|{tgt}"}
    email = os.environ.get("TRANSLATE_EMAIL", "").strip()
    if email:
        params["de"] = email
    url = MYMEMORY_URL + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(
        url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode("utf-8", "replace"))
    except Exception:
        return None
    if not isinstance(payload, dict):
        return None
    if payload.get("quotaFinished"):
        raise TranslationQuota()
    status = payload.get("responseStatus")
    if str(status) not in ("200", "200.0"):
        detail = str(payload.get("responseDetails", "")).upper()
        if (str(status) == "429" or "QUOTA" in detail
                or "LIMIT" in detail or "USED ALL AVAILABLE" in detail
                or "MYMEMORY WARNING" in detail):
            raise TranslationQuota()
        return None
    translated = (payload.get("responseData") or {}).get("translatedText", "")
    translated = html.unescape(str(translated)).strip()
    upper = translated.upper()
    if (not translated or "MYMEMORY WARNING" in upper
            or upper.startswith("INVALID") or "QUERY LENGTH LIMIT" in upper
            or "NO QUERY SPECIFIED" in upper):
        return None
    return translated


def translate_title(title, src, tgt):
    if src == tgt:
        return title
    pieces = []
    for chunk in _chunks(title):
        piece = mymemory_translate(chunk, src, tgt)
        if piece is None:
            return None
        pieces.append(piece)
        time.sleep(0.1)  # polite throttle
    return " ".join(pieces).strip() or None


def apply_translations(deals, dry_run=False):
    """Fill title_en/title_ar/title_sv from cache, translating new
    titles via MyMemory (max 4 concurrent). Missing translations are
    left unset so the site falls back to the original title."""
    cache = load_translation_cache()
    now = datetime.now(timezone.utc).isoformat()
    jobs = []
    seen_jobs = set()
    for deal in deals:
        key = normalize_title(deal["title"])
        entry = cache.get(key, {})
        src = deal.get("source_lang", "en")
        for tgt in TARGET_LANGS:
            if entry.get(tgt):
                deal[f"title_{tgt}"] = entry[tgt]
            elif src == tgt:
                deal[f"title_{tgt}"] = deal["title"]
                entry[tgt] = deal["title"]
            elif (key, tgt) not in seen_jobs:
                seen_jobs.add((key, tgt))
                jobs.append((deal, tgt))
        if entry:
            entry.setdefault("original", deal["title"])
            entry.setdefault("src", src)
            cache[key] = entry

    quota_hit = False
    if jobs and not dry_run:
        def work(job):
            deal, tgt = job
            try:
                return deal, tgt, translate_title(
                    deal["title"], deal.get("source_lang", "en"), tgt)
            except TranslationQuota:
                return deal, tgt, "QUOTA"
            except Exception:
                return deal, tgt, None

        deadline = time.monotonic() + 180
        with ThreadPoolExecutor(max_workers=4) as pool:
            futures = [pool.submit(work, job) for job in jobs]
            done = []
            for fut in as_completed(futures):
                done.append(fut.result())
                if time.monotonic() > deadline:
                    for pending in futures:
                        pending.cancel()
                    print("Translation time budget reached; "
                          "rest retried next run.")
                    break
            for deal, tgt, result in done:
                if result == "QUOTA":
                    quota_hit = True
                    continue
                if not result:
                    continue
                key = normalize_title(deal["title"])
                entry = cache.setdefault(key, {
                    "original": deal["title"],
                    "src": deal.get("source_lang", "en"),
                })
                entry[tgt] = result
                entry["updated_at"] = now
        for deal in deals:
            entry = cache.get(normalize_title(deal["title"]), {})
            for tgt in TARGET_LANGS:
                if entry.get(tgt):
                    deal[f"title_{tgt}"] = entry[tgt]
        cache = save_translation_cache(cache)
    elif not dry_run:
        cache = save_translation_cache(cache)

    counts = {tgt: sum(1 for d in deals if d.get(f"title_{tgt}"))
              for tgt in TARGET_LANGS}
    print(f"Translations: {counts} of {len(deals)} deals"
          + (" (MyMemory quota reached; rest retried next run)"
             if quota_hit else "")
          + (f"; {len(jobs)} new title/language pairs needed" if jobs else ""))
    return counts



# ---------- partner product feeds (Admitad) ----------
# Partner products carry the site owner's own tracked deeplinks, so
# they earn commission; community deals do not. The feed address
# contains a private code, so it is read ONLY from an environment
# variable (a GitHub Actions secret in production) and never stored
# in this repository. Missing/unreachable feed = skipped, the
# community import still runs.
PARTNER_FEEDS = [
    {
        "env": "ADMITAD_FEED_ALLEGRA_K",
        "store": "Allegra K", "brand": "Allegra K",
        "department": "women", "subcategory": "clothing",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 40, "price_min": 5, "price_max": 150,
    },
    {
        "env": "ADMITAD_FEED_CHICME",
        "store": "ChicMe", "brand": "ChicMe",
        "department": "women", "subcategory": "clothing",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 30, "price_min": 5, "price_max": 80,
    },
    {
        # Luxury multi-brand catalogue (75k rows, ~36 MB): known
        # brands only, sane price band, longer download timeout,
        # department from the feed's gender param / product name.
        "env": "ADMITAD_FEED_SYMBOL",
        "store": "Symbol", "brand": None,  # brand = feed vendor
        "department": "women", "subcategory": "clothing",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 30, "price_min": 30, "price_max": 300,
        "timeout": 180, "classify": "symbol",
        "max_per_department": {"kids": 4},
        "brands": {
            "Dolce&Gabbana", "Off-White", "Balmain", "Twinset",
            "Brunello Cucinelli", "Peserico", "Stefano Ricci",
            "Gia Borghini", "Cashmere&Whiskey",
        },
    },
    {
        "env": "ADMITAD_FEED_ITALOJEWELRY",
        "store": "Italojewelry", "brand": "Italojewelry",
        "department": "women", "subcategory": "accessories",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 12, "price_min": 30, "price_max": 400,
        "prefer_cheap": True,
    },
    {
        # Eyeglasses with a real stated old price in the feed, so
        # these partner cards honestly show badge + before-price.
        "env": "ADMITAD_FEED_GLASSESLIT",
        "store": "Glasseslit", "brand": "Glasseslit",
        "department": "women", "subcategory": "accessories",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 12, "price_min": 3, "price_max": 60,
    },
    {
        # AliExpress (joined 2026-12-25). Its general feed is huge
        # and starts with tool/hardware categories, so only rows
        # whose feed category clearly belongs to one of the six
        # SaleRadar departments are accepted (see _partner_classify);
        # everything else is dropped, never shown. The download is
        # size-capped so a giant feed cannot stall the 30-minute
        # import. Prices arrive in USD with a stated old price on
        # many rows, so those cards honestly show the discount.
        "env": "ADMITAD_FEED_ALIEXPRESS",
        "store": "AliExpress", "brand": "AliExpress",
        "department": "women", "subcategory": "clothing",
        "country": "EU", "country_en": "Europe", "country_ar": "أوروبا",
        "limit": 30, "price_min": 3, "price_max": 80,
        "timeout": 120, "classify": "aliexpress",
        "max_bytes": 25_000_000,
        "max_per_department": {"women": 12, "men": 8, "beauty": 6,
                               "sports": 6, "kids": 4, "travel": 4},
    },
]
# Eye-catching women's pieces first, round-robin so the front page
# mixes dresses, coats and tops instead of 40 near-identical items.
_PARTNER_TYPE_KEYWORDS = [
    "dress", "coat", "blazer", "jumpsuit", "skirt", "cardigan",
    "sweater", "jacket", "blouse", "top", "shirt", "pants",
    "trousers", "romper", "vest", "suit", "hoodie",
    "sneakers", "boots", "shoes", "bag", "ring", "necklace",
    "earrings", "bracelet", "sunglasses", "eyeglasses", "glasses",
]


def _partner_type(name):
    low = name.lower()
    for keyword in _PARTNER_TYPE_KEYWORDS:
        if keyword in low:
            return keyword
    return "other"


def _partner_base_title(name):
    # Feed names end with "/<size>" (e.g. "... Coat Pink/M"): the
    # size is a variant, not part of the product name visitors see.
    title = html.unescape((name or "").strip())
    title = re.sub(r"/[A-Za-z0-9.]+$", "", title)
    return re.sub(r"\s+", " ", title).strip()


def _partner_classify(config, row, title):
    """(department, subcategory) for one partner product.

    Returns (None, None) when the product falls outside the six
    SaleRadar departments and must be dropped."""
    dept, sub = config["department"], config["subcategory"]
    if config.get("classify") == "aliexpress":
        cat = (row.get("category") or "").lower()
        low = title.lower()
        # Hard exclusions first: tools, hardware, electronics,
        # home/household and anything industrial never enter.
        if any(w in cat for w in (
                "tool", "hardware", "electrical", "electronic",
                "home", "garden", "furniture", "automobile",
                "industrial", "office", "security", "phone",
                "computer", "appliance")):
            return None, None
        if re.search(r"\bwomen\b|\bwoman\b", cat):
            dept = "women"
        elif re.search(r"\bmen\b|\bman\b", cat):
            dept = "men"
        elif any(w in cat for w in ("kid", "child", "baby")):
            dept = "kids"
        elif any(w in cat for w in ("beauty", "makeup", "hair",
                                    "perfume", "skin")):
            dept = "beauty"
        elif any(w in cat for w in ("sport", "outdoor", "fitness")):
            dept = "sports"
        elif any(w in cat for w in ("luggage", "travel")):
            dept = "travel"
        else:
            return None, None
        text = cat + " " + low
        if dept == "beauty":
            if any(w in text for w in ("perfume", "fragrance")):
                sub = "perfume"
            elif any(w in text for w in ("hair", "shampoo")):
                sub = "hair"
            elif any(w in text for w in ("skin", "serum", "cream",
                                         "mask")):
                sub = "skincare"
            elif any(w in text for w in ("lipstick", "makeup",
                                         "mascara", "foundation",
                                         "eyeshadow", "blush", "nail")):
                sub = "makeup"
            else:
                sub = "personal-care"
        elif dept == "travel":
            sub = "backpacks" if "backpack" in text else "luggage"
        elif dept == "sports":
            if any(w in text for w in ("shoe", "sneaker", "boot")):
                sub = "shoes"
            elif any(w in text for w in ("yoga", "fitness", "gym",
                                         "dumbbell", "resistance")):
                sub = "fitness"
            elif any(w in text for w in ("cycling", "bike")):
                sub = "cycling"
            elif any(w in text for w in ("camping", "hiking",
                                         "outdoor")):
                sub = "outdoor"
            else:
                sub = "clothing"
        elif dept == "kids":
            if any(w in text for w in ("toy", "plush", "doll")):
                sub = "toys"
            elif "baby" in text:
                sub = "baby"
            elif any(w in text for w in ("shoe", "sneaker", "boot")):
                sub = "shoes"
            else:
                sub = "clothing"
        else:  # women / men
            if any(w in text for w in ("shoe", "sneaker", "boot",
                                       "sandal", "heel")):
                sub = "shoes"
            elif dept == "women" and any(w in text for w in (
                    "bag", "handbag", "tote", "purse")):
                sub = "bags"
            elif any(w in text for w in ("watch", "sunglasses",
                                         "belt", "wallet", "scarf",
                                         "hat", "gloves", "necklace",
                                         "bracelet", "earring", "ring")):
                sub = "accessories"
            elif dept == "men" and any(w in text for w in (
                    "perfume", "fragrance")):
                sub = "perfume"
            else:
                sub = "clothing"
        if sub not in DEPARTMENTS.get(dept, []):
            sub = DEPARTMENTS[dept][0]
        return dept, sub
    if config.get("classify") != "symbol":
        return dept, sub
    low = title.lower()
    param = (row.get("param") or "").lower()
    if any(w in low for w in ("children", "kids", "baby", "boy's",
                              "girl's", "boys", "girls")):
        dept = "kids"
    elif "gender:male" in param:
        dept = "men"
    elif "gender:female" in param:
        dept = "women"
    if any(w in low for w in ("sneakers", "boots", "shoes",
                              "sandals", "loafers", "heels")):
        sub = "shoes"
    elif any(w in low for w in ("bag", "backpack", "tote")):
        sub = "bags" if dept == "women" else "accessories"
    elif any(w in low for w in ("belt", "scarf", "hat", "cap",
                                "gloves", "wallet", "sunglasses")):
        sub = "accessories"
    else:
        sub = "clothing"
    if sub not in DEPARTMENTS.get(dept, []):
        sub = DEPARTMENTS[dept][0]
    return dept, sub


def parse_partner_feed(csv_bytes, config, now=None, diagnostics=None):
    """Select a varied, honest slice of one Admitad CSV feed.

    Only available products with a real price and picture; size
    variants of one product collapse to a single card. The feed
    states no old price, so no discount is claimed — partner cards
    show the plain store price. Selection rotates weekly (ISO
    week seed) so the front page gets fresh partner pieces without
    daily translation-cache churn.
    """
    now = now or datetime.now(timezone.utc)
    text = csv_bytes.decode("utf-8", errors="replace")
    reader = csv.DictReader(io.StringIO(text), delimiter=";")
    if not reader.fieldnames or "price" not in reader.fieldnames:
        raise ValueError("unexpected partner feed format")
    week_seed = now.strftime("%G-W%V")
    buckets = {}
    seen_bases = set()
    if diagnostics is not None:
        diagnostics.update({"rows": 0, "vendors": {}})
    for row in reader:
        if diagnostics is not None:
            diagnostics["rows"] += 1
            vendor_name = html.unescape(
                (row.get("vendor") or "").strip()) or "(none)"
            vendors = diagnostics["vendors"]
            vendors[vendor_name] = vendors.get(vendor_name, 0) + 1
        available = row.get("available")
        if available is not None and \
                available.strip().lower() not in ("true", ""):
            continue
        try:
            price = float(row.get("price") or 0)
            old_price = float(row.get("oldprice") or 0)
        except ValueError:
            continue
        picture = (row.get("picture") or "").strip()
        url = (row.get("url") or "").strip()
        title = _partner_base_title(row.get("name") or "")
        if not (config.get("price_min", 5) <= price
                <= config.get("price_max", 150)) \
                or not picture.startswith("http") \
                or not url.startswith("http") or len(title) < 8:
            continue
        vendor = html.unescape((row.get("vendor") or "").strip())
        if config.get("brands") and vendor not in config["brands"]:
            continue
        base_key = re.sub(r"\W+", "", title.lower())
        if base_key in seen_bases:
            continue
        seen_bases.add(base_key)
        # A discount only when the feed itself states both prices.
        discount_pct = None
        if old_price > price > 0:
            discount_pct = round((1 - price / old_price) * 100)
            if not (1 <= discount_pct <= 90):
                old_price, discount_pct = None, None
        else:
            old_price = None
        dept, sub = _partner_classify(config, row, title)
        if dept is None:
            continue
        deal = {
            "id": "partner-" + re.sub(
                r"[^a-z0-9]+", "-", config["store"].lower()).strip("-")
                + "-" + (row.get("id") or base_key[:40]),
            "title": title,
            "excerpt": make_excerpt(row.get("description") or ""),
            "url": url,
            "image": picture,
            "image_original": picture,
            "price": round(price, 2),
            "old_price": round(old_price, 2) if old_price else None,
            "discount_pct": discount_pct,
            "currency": (row.get("currencyId") or "EUR").strip() or "EUR",
            "country": config["country"],
            "country_ar": config["country_ar"],
            "country_en": config["country_en"],
            "source": config["store"],
            "region": "europe",
            "source_lang": "en",
            "category": sub,
            "department": dept,
            "subcategory": sub,
            "brand": config["brand"] or vendor or config["store"],
            "heat": None,
            # Catalogue refresh time: the feed is re-read on every
            # import, so this is when the product was last verified
            # present in the store's own catalogue.
            "published_at": now.isoformat(),
            "partner": True,
            "store": config["store"],
        }
        sort_key = hashlib.sha256(
            f"{week_seed}:{deal['id']}".encode()).hexdigest()
        if config.get("prefer_cheap"):
            # Cheapest attractive pieces first (jewellery feed
            # prices run high); weekly hash breaks near-ties.
            sort_key = f"{price:09.2f}:{sort_key}"
        # Multi-brand feeds bucket by type+brand so one label
        # cannot fill the whole selection.
        bucket_key = _partner_type(title)
        if config.get("brands"):
            bucket_key = f"{bucket_key}:{deal['brand']}"
        buckets.setdefault(bucket_key, []).append((sort_key, deal))
    for bucket in buckets.values():
        bucket.sort(key=lambda item: item[0])
    selected = []
    dept_caps = config.get("max_per_department") or {}
    dept_seen = {}
    type_order = _PARTNER_TYPE_KEYWORDS + ["other"]
    if config.get("brands"):
        type_order = sorted(buckets, key=lambda k: (
            type_order.index(k.split(":")[0])
            if k.split(":")[0] in type_order else 99, k))
    while len(selected) < config["limit"]:
        progressed = False
        for kind in type_order:
            bucket = buckets.get(kind)
            while bucket and dept_seen.get(
                    bucket[0][1]["department"], 0) >= dept_caps.get(
                    bucket[0][1]["department"], 10 ** 9):
                bucket.pop(0)
            if bucket and len(selected) < config["limit"]:
                deal = bucket.pop(0)[1]
                dept_seen[deal["department"]] = \
                    dept_seen.get(deal["department"], 0) + 1
                selected.append(deal)
                progressed = True
        if not progressed:
            break
    return selected


def _normalize_feed_url(value):
    """Tolerate common secret-paste slips: surrounding whitespace or
    quotes, or a missing scheme. The value itself stays private."""
    url = (value or "").strip().strip("\"'").strip()
    if url and "://" not in url:
        url = "https://" + url
    return url


def _fetch_partner_feed(feed_url, timeout, max_bytes=None):
    """Download one partner feed, retrying once. The Symbol
    catalogue is ~36 MB and its server is slow (30-40s locally),
    so a single stalled attempt must not lose the whole store."""
    last_exc = None
    for attempt in (1, 2):
        try:
            request = urllib.request.Request(
                feed_url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(
                    request, timeout=timeout) as response:
                chunks = []
                total = 0
                while True:
                    chunk = response.read(1024 * 256)
                    if not chunk:
                        break
                    chunks.append(chunk)
                    total += len(chunk)
                    if max_bytes and total >= max_bytes:
                        break
                raw = b"".join(chunks)
                if max_bytes and len(raw) >= max_bytes:
                    # Drop the partial last row cut by the cap.
                    raw = raw[:raw.rfind(b"\n")]
                return raw
        except Exception as exc:  # retry once, then report
            last_exc = exc
            if attempt == 1:
                time.sleep(5)
    raise last_exc


def import_partner_products():
    """Fetch every configured partner feed; failures are reported
    and skipped, never breaking the community import."""
    products = []
    for config in PARTNER_FEEDS:
        feed_url = _normalize_feed_url(os.environ.get(config["env"], ""))
        if not feed_url:
            print(f"{config['store']:<14} skipped "
                  f"({config['env']} not set)")
            continue
        diagnostics = {}
        try:
            if feed_url.startswith("file://"):
                # Offline testing only; production uses the secret.
                raw = Path(feed_url[7:]).read_bytes()
            else:
                raw = _fetch_partner_feed(
                    feed_url, config.get("timeout", 60),
                    config.get("max_bytes"))
            picked = parse_partner_feed(
                raw, config, diagnostics=diagnostics)
        except Exception as exc:  # feed down/changed: keep site alive
            detail = type(exc).__name__
            if isinstance(exc, urllib.error.HTTPError):
                detail += f" HTTP {exc.code}"
            print(f"{config['store']:<14} feed failed "
                  f"({detail}); skipped")
            continue
        if not picked:
            # Zero from a non-empty feed almost always means the
            # secret holds another store's feed address (the brand
            # filter then rejects every row). Name the vendors seen
            # so the log shows exactly which feed was read, without
            # ever printing the private address.
            top = sorted(diagnostics.get("vendors", {}).items(),
                         key=lambda kv: -kv[1])[:3]
            print(f"{config['store']:<14}   0 partner products "
                  f"from {diagnostics.get('rows', 0)} feed rows; "
                  f"vendors seen: {top} "
                  f"(check the {config['env']} secret value)")
            continue
        print(f"{config['store']:<14} {len(picked):>3} partner "
              f"products (tracked deeplinks)")
        products.extend(picked)
    return products

def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    dry_run = "--dry-run" in argv
    no_translate = "--no-translate" in argv or \
        os.environ.get("SALERADAR_NO_TRANSLATE") == "1"
    all_deals = []
    source_report = []
    seen_links = set()
    seen_titles = set()

    with ThreadPoolExecutor(max_workers=len(SOURCES)) as pool:
        imported = list(pool.map(import_source, SOURCES))
    for source, (deals, status) in zip(SOURCES, imported):
        kept = 0
        for deal in deals:
            link_key = deal["url"].split("?")[0].rstrip("/").lower()
            title_key = re.sub(r"\W+", "", deal["title"].lower())[:90]
            if link_key in seen_links or (title_key and title_key in seen_titles):
                continue
            seen_links.add(link_key)
            if title_key:
                seen_titles.add(title_key)
            all_deals.append(deal)
            kept += 1
        source_report.append(
            {
                "name": source["name"],
                "country": source["country"],
                "count": kept,
                "status": status,
            }
        )
        print(f"{source['name']:<14} {kept:>3} deals   {status}")

    # Expired/old deals never reach selection: anything published
    # more than MAX_AGE_DAYS ago is dropped, so fresher deals from
    # the pool take its place and departments refill instead of
    # emptying. Deals with no date are kept (age unknown, not old).
    cutoff = datetime.now(timezone.utc).timestamp() - MAX_AGE_DAYS * 86400
    fresh = []
    dropped_old = 0
    for deal in all_deals:
        published = parse_date(deal.get("published_at") or "")
        if published and published.timestamp() < cutoff:
            dropped_old += 1
        else:
            fresh.append(deal)
    print(f"Freshness: dropped {dropped_old} deals older than "
          f"{MAX_AGE_DAYS} days; {len(fresh)} remain in the pool.")
    all_deals = fresh

    # Quality first within each department/subcategory queue:
    # verified discount, then known brand (generic marketplaces
    # like Amazon/eBay and no-brand deals deprioritised, never
    # dropped outright), then heat, then recency. Selection stays
    # department-balanced so no department empties.
    generic_brands = {"Amazon", "eBay", "MediaMarkt", "Saturn", "Currys",
                      "Argos", "Fnac", "Darty", "Bol.com", "Coolblue",
                      "IKEA", "Lidl", "Aldi"}
    def deal_quality(d):
        brand = d.get("brand")
        brand_score = 2 if brand and brand not in generic_brands else \
            (1 if brand else 0)
        return (1 if d.get("discount_pct") else 0,
                d.get("discount_pct") or 0,
                1 if d.get("old_price") else 0, brand_score,
                d.get("heat") or 0, d["published_at"] or "")
    all_deals.sort(key=deal_quality, reverse=True)
    from collections import deque
    # queues[dept][subcategory] -> newest-first deals. Selection
    # round-robins departments AND subcategories, so e.g. Beauty
    # makeup/skincare/devices are not crowded out by the newest
    # perfume deals, and Travel luggage/accessories survive next
    # to backpacks.
    queues = {}
    for deal in all_deals:
        queues.setdefault(deal["department"], {}).setdefault(
            deal["subcategory"], deque()).append(deal)
    dept_order = ["women", "men", "kids", "beauty", "sports", "travel"]
    selected, dept_counts, src_counts, sub_counts = [], {}, {}, {}
    source_caps = {src["name"]: src.get("final_cap", MAX_PER_SOURCE_FINAL)
                   for src in SOURCES}
    while len(selected) < MAX_TOTAL:
        progressed = False
        for dept in dept_order:
            if dept_counts.get(dept, 0) >= MAX_PER_DEPARTMENT:
                continue
            sub_queues = queues.get(dept, {})
            for sub in DEPARTMENTS.get(dept, []):
                queue = sub_queues.get(sub)
                if not queue:
                    continue
                if sub_counts.get(f"{dept}/{sub}", 0) >= MAX_PER_SUBCATEGORY:
                    continue
                # Skip (but keep for later rounds) deals from a
                # source that already hit its final cap.
                deal = None
                for candidate in list(queue):
                    if src_counts.get(candidate["source"], 0) < source_caps.get(candidate["source"], MAX_PER_SOURCE_FINAL):
                        deal = candidate
                        queue.remove(candidate)
                        break
                if deal is None:
                    continue
                selected.append(deal)
                dept_counts[dept] = dept_counts.get(dept, 0) + 1
                sub_counts[f"{dept}/{sub}"] = sub_counts.get(f"{dept}/{sub}", 0) + 1
                src_counts[deal["source"]] = src_counts.get(deal["source"], 0) + 1
                progressed = True
                if len(selected) >= MAX_TOTAL or \
                        dept_counts[dept] >= MAX_PER_DEPARTMENT:
                    break
            if len(selected) >= MAX_TOTAL:
                break
        if not progressed:
            break
    # Display order: newest first (selection was for balance).
    selected.sort(key=lambda d: d["published_at"] or "", reverse=True)
    # Partner products (tracked links, real commission) join on top
    # of the community catalogue; the frontend ranks them first.
    partner_products = import_partner_products()
    all_deals = partner_products + selected

    if no_translate:
        cache = load_translation_cache()
        for deal in all_deals:
            entry = cache.get(normalize_title(deal["title"]), {})
            for tgt in TARGET_LANGS:
                if entry.get(tgt):
                    deal[f"title_{tgt}"] = entry[tgt]
                elif deal.get("source_lang") == tgt:
                    deal[f"title_{tgt}"] = deal["title"]
        print("Translation API skipped (--no-translate); cache applied.")
    else:
        apply_translations(all_deals, dry_run=dry_run)

    from collections import Counter
    category_counts = dict(Counter(d["category"] for d in all_deals))
    department_counts = dict(Counter(d["department"] for d in all_deals))
    subcategory_counts = dict(Counter(
        f"{d['department']}/{d['subcategory']}" for d in all_deals))
    print("With clear before-price:",
          sum(1 for d in all_deals if d.get("old_price")),
          "of", len(all_deals),
          "| with discount %:",
          sum(1 for d in all_deals if d.get("discount_pct")))
    print("Departments:", department_counts)
    print("Subcategories:", subcategory_counts)
    brand_counts = dict(Counter(d["brand"] for d in all_deals if d.get("brand")))
    print("Brands:", brand_counts)
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total": len(all_deals),
        "categories": category_counts,
        "departments": department_counts,
        "subcategories": subcategory_counts,
        "brands": brand_counts,
        "regions": dict(Counter(d.get("region", "europe") for d in all_deals)),
        "sources": source_report,
        "deals": all_deals,
    }
    if dry_run:
        print(f"\nDry run: would write {len(all_deals)} deals to {OUTPUT_PATH}")
    else:
        OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT_PATH.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(f"\nWrote {len(all_deals)} deals to {OUTPUT_PATH}")

    if not all_deals:
        print("ERROR: no deals imported from any source.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
