"use strict";
/* Amazon Associates SE (owner store ID). Only genuine Amazon domains
   get the tag; community/source links are never rewritten. */
const AMAZON_TAG = "saleradar09-21";
function amazonTagUrl(url){
  try{
    const u = new URL(url);
    if(!/(^|\.)amazon\.(se|de|co\.uk|fr|es|it|nl|pl|be|ie|com|ca|com\.au|co\.jp|in|com\.br|com\.mx|ae|sa|eg|sg|com\.tr)$/i.test(u.hostname)) return url;
    u.searchParams.set("tag", AMAZON_TAG);
    return u.toString();
  }catch(e){ return url; }
}
function dealLink(deal){ return amazonTagUrl(deal && deal.url ? deal.url : ""); }

/* SaleRadar — single-page app. Real deals from data/deals.json,
   owner curation from data/curation.json, UI in English / العربية / Svenska. */

const I18N = {
  en: {
    browse:"Browse", outfits:"Outfits", saved:"Saved", alerts:"Watchlist", me:"Me",
    homeIntro:"Europe fashion, beauty & sports deals — buy at the original store, free to use.", telegram:"Telegram channel",
    searchPh:"Search brands, products…", newBadge:"NEW",
    outfitBannerTitle:"Build a full outfit",
    outfitBannerText:"Combine today's discounted picks into a complete look — in seconds.",
    createOutfit:"Create outfit →", allDeals:"All deals",
    results:n=>n+" results", loadingDeals:"Loading today's deals…", updated:when=>"updated "+when,
    emptyDeals:"No deals match your filters yet. Try another category or region.",
    clearFilters:"Clear filters", loadMore:"Show more deals", prevPage:"Previous", nextPage:"Next", pageOf:(x,y)=>"Page "+x+" of "+y, back:"Back",
    welcomeEyebrow:"WELCOME TO SALERADAR", welcomeTitle:"Honest deals. No noise.",
    welcomeText:"Discounts from deal communities across Europe plus selected US offers, refreshed regularly throughout the day. Prices shown in your country's currency with the original currency beside them, expired finds removed, affiliate links disclosed.",
    howEyebrow:"HOW IT WORKS", howTitle:"From scroll to saved in three taps",
    how:[
      ["🏷️","Browse curated deals","Fresh finds in every department, updated regularly throughout the day."],
      ["🌐","Compare across regions","See where each deal ships from; every price shown in your currency."],
      ["♥","Save what you love","Tap the heart to keep deals on this device — no account."],
      ["🛡️","Shop with confidence","You check out with the retailer. Their price is what you pay."]],
    stats:(deals,countries)=>[[String(deals),"Live deals right now"],[String(countries),"Countries covered"],["Daily","Automatic refresh"],["100%","Free to use"]],
    trustEyebrow:"WHY TRUST US", trustTitle:"Built for smart shoppers",
    trust:["Prices in your currency, original currency shown beside — never invented",
      "No fake countdown timers or pressure tactics",
      "Affiliate links clearly disclosed",
      "GDPR-friendly — your data stays on your device, never sold"],
    blogEyebrow:"FROM THE BLOG", blogEyebrow2:"FROM THE BLOG",
    blogTitle:"Guides, tips & sale calendars", blogTitle2:"Guides, tips & sale calendars",
    blogCta:"Read the latest articles →",
    categories:{all:"All",clothing:"Clothing",shoes:"Shoes",bags:"Bags",makeup:"Makeup",perfume:"Perfume"},
    departments:{all:"All",women:"Women",men:"Men",kids:"Kids",beauty:"Beauty",sports:"Sports",travel:"Travel shopping"},
    subcategories:{clothing:"Clothing",shoes:"Shoes",bags:"Bags",accessories:"Accessories",makeup:"Makeup",perfume:"Perfume",grooming:"Grooming",toys:"Toys",baby:"Baby",skincare:"Skincare",hair:"Hair","personal-care":"Personal care",devices:"Beauty devices",fitness:"Fitness",outdoor:"Outdoor",cycling:"Cycling",tech:"Sports tech",luggage:"Luggage",backpacks:"Backpacks",organizers:"Organizers"},
    popularBrands:"Popular brands", knownBrands:"Known brands", menu:"Menu", departmentsTitle:"Departments",
    discountTitle:"Discount", budgetTitle:"Budget", allDiscounts:"All discounts",
    off30:"30%+ off", off70:"70%+ off", close:"Close", allBrands:"All brands", topDeals:"Today's top deals", featuredDeal:"Deal of the day", saveDeal:"Save deal",
    justNow:"just now", pullRefresh:"Pull to refresh deals", releaseRefresh:"Release for new deals", refreshingDeals:"New deals…",
    addToOutfit:"+ Outfit", share:"Share", copied:"Link copied ✓",
    suggestedOutfits:"Style with", seeProducts:"See products", styleLabel:"Style", outfitBoard:"Your outfit board",
    slotTop:"Top", slotBottom:"Bottom", slotPerfume:"Perfume / beauty",
    pickFor:"Pick for", clearBoard:"Clear board", useOutfit:"Use this outfit",
    boardTotal:"Board total", tapSlot:"Tap a slot to add a piece",
    noSuggested:"Not enough priced clothing, shoes and accessories right now to build a full outfit — check back after the next update.",
    quick:{all:"All",under20:"Under €20",under50:"Under €50",off50:"50%+ off",newToday:"New today"},
    giftEyebrow:"GIFT FINDER", giftTitle:"Find a gift in two taps",
    giftWho:"Who is it for?", giftBudget:"Budget?", anyBudget:"Any budget",
    giftEmpty:"No matching gifts right now — try a bigger budget.",
    forYou:"For you",
    viewDeal:"View deal", viewDealAt:(store,country)=>"View deal · "+store+" · "+country, wasPrice:"was", via:"via", featured:"Featured", originalTitle:"Original",
    filter:"Filter", region:"Region", minDiscount:"Minimum discount",
    sortBy:"Sort by", showResults:"Show results",
    regions:{all:"All regions",europe:"Europe",america:"America"},
    sorts:{newest:"Newest",hottest:"Hottest",priceAsc:"Lowest price",priceDesc:"Price: high to low",discount:"Best deals"},
    outfitsEyebrow:"OUTFITS", outfitsTitle:"Build a full outfit",
    outfitsText:"We combine real discounted clothing, shoes and a bag from today's deals. Shuffle until you like the combo, then save it.",
    shuffle:"↻ Shuffle outfit", saveOutfit:"Save outfit", savedOutfits:"Saved outfits",
    noSavedOutfits:"No saved outfits yet.", outfitTotal:"Outfit total (where prices are known)",
    slotClothing:"Clothing", slotShoes:"Shoes", slotBag:"Bag / accessory", slotEmpty:"No deal in this slot right now.",
    savedEyebrow:"SAVED", savedTitle:"Deals you love",
    savedEmpty:"Nothing saved yet. Tap the heart on any deal and it will wait for you here.",
    alertsEyebrow:"WATCHLIST", alertsTitle:"Deal watchlist on this device",
    alertsText:"Save a brand or keyword here and see matching deals instantly. This is not email or push alerts: nothing is sent to you, so check this page to see matches.",
    alertPh:"e.g. Nike, Sephora, perfume…", addAlert:"Add to watchlist", allCategories:"All categories",
    noAlerts:"Your watchlist is empty. Add your first brand or keyword above.",
    matchesNow:n=>n+" matching deal"+(n===1?"":"s")+" right now",
    meEyebrow:"ACCOUNT", meTitle:"Profile", yourName:"Your name", yourEmail:"Email",
    profileNote:"No account needed: this is stored only on your device and never sent anywhere.",
    saveProfile:"Save on this device", savedTick:"Saved ✓", language:"Language",
    country:"Delivery country", countryNote:"Prices are shown in your country's currency (approximate when converted); the exact original price stays beside them. Deals from your country are shown first; deals from the rest of Europe still follow.",
    countries:{SE:"Sweden (kr)",EU:"Eurozone (€)",GB:"United Kingdom (£)",PL:"Poland (zł)",DK:"Denmark (kr)",NO:"Norway (kr)",CH:"Switzerland (CHF)",US:"United States ($)"}, underLabel:v=>"Under "+v,
    installTitle:"Install the app",
    installText:"Add SaleRadar to your home screen for one-tap access, just like a native app.",
    installBtn:"Install SaleRadar",
    installIos:"On iPhone: open this site in Safari, tap Share, then “Add to Home Screen”. On Android: tap the browser menu, then “Install app”.",
    installDone:"SaleRadar is installed on this device ✓",
    installPillTitle:"Get the SaleRadar app",
    installPillText:"Deals one tap from your home screen",
    installPillBtn:"Install", installDismiss:"Dismiss install suggestion",
    installIosStep1:"Tap the Share button in Safari",
    installIosStep2:"Choose \u201cAdd to Home Screen\u201d",
    installIosStep3:"Tap \u201cAdd\u201d — SaleRadar appears like an app",
    installGenericStep1:"Tap the browser menu (⋮)",
    installGenericStep2:"Choose \u201cInstall app\u201d or \u201cAdd to Home Screen\u201d",
    installGenericStep3:"Confirm — SaleRadar appears like an app",
    installGotIt:"Got it",
    aboutApp:"About the app", contactUs:"Contact us",
    footerText:"Curated deals from trusted EU and global retailers — fashion, beauty, sports and travel shopping.",
    discoverTitle:"Discover", seasonsTitle:"Sale seasons", guideBest:"Best deals in Europe", guideCalendar:"Sale calendar", guideHow:"How SaleRadar works", guideMellandag:"Mellandagsrea guide", guideAdidas:"Adidas deals",
    quickTabsLabel:"Quick views", tabEndingSoon:"Ending soon", outletTitle:"Outlet", outletBadge:"Outlet",
    outletNote:"Outlet and clearance finds from deal communities \u2014 available all year, not only in sale season. SaleRadar has no direct outlet-store partnership yet, so these links open the original deal post.",
    outletEmpty:"No outlet finds match right now. New outlet deals appear here as soon as deal communities post them.",
    endingNote:"Oldest deals first — closest to leaving SaleRadar (deals are removed after 14 days). Each store sets its own end time, so check the price there.",
    trustLine:"Partner products are mixed in with the deals; ranking is by discount, brand and your country.", partnerBadge:"Partner", partnerSourceNote:"\u201cView deal\u201d opens this product at the partner store. SaleRadar may earn a commission \u2014 at no extra cost to you. Always confirm the final price there.",
    tickerLabel:"SaleRadar announcements", tickerLive:n=>n+" live deals right now", tickerNew:n=>n+" new deals in the last 24 hours",
    seasonBannerMore:"Sale seasons ›", seasonDismiss:"Dismiss",
    seasonBanners:{mellandagsreaTeaser:"Mellandagsrea starts 26 December — Sweden's big after-Christmas sale is coming.",mellandagsrea:"Mellandagsrea is on — Sweden's after-Christmas sale has started. Each store sets its own dates.",january:"January sales are on across Europe — many stores clear winter stock this month.",summer:"Summer sales are on across Europe — many stores discount spring and summer stock now.",backToSchool:"Back-to-school season — kids' clothing, shoes and backpacks are often discounted now.",singlesDay:"Singles Day (11.11) is here — many online stores run short sales around 11 November.",blackFriday:"Black Friday week — many stores discount heavily this week. Check the final price at the store."},
    partnerStores:"Partner stores", codesTitle:"Discount codes", copyCode:"Copy code", codeCopied:"Copied \u2713", codeExpires:"Expires", codeNote:"Official codes from partner stores. Check terms at checkout.", brandsTitle:"Brands",
    partnerNote:"SaleRadar may earn a commission when you buy through these links — at no extra cost to you. As an Amazon Associate, SaleRadar earns from qualifying purchases.", company:"COMPANY", about:"About", blog:"Blog", privacy:"Privacy",
    contact:"Contact", disclosure:"Disclosure", terms:"Terms", faq:"FAQ",
    timeAgo:mins=>mins<60?mins+" min ago":mins<1440?Math.round(mins/60)+" h ago":Math.round(mins/1440)+" d ago",
    approx:"approx.", approxNote:"The converted price is approximate (ECB reference rates, 18 Dec 2026). The original-currency price beside it is what the source states; always confirm the final price at the store.", sourceNote:"“View deal” opens the original deal post, where you continue to the store. Always confirm the final price there.",
    loadError:"We couldn't load today's deals. Please check your connection and refresh.",
    offlineNote:"You are offline — showing the last deals saved on this device.",
  },
  ar: {
    browse:"تصفح", outfits:"إطلالات", saved:"المحفوظة", alerts:"المتابعة", me:"حسابي",
    homeIntro:"عروض أوروبا للأزياء والجمال والرياضة — الشراء عند المتجر الأصلي، ومجاناً.", telegram:"قناة Telegram",
    searchPh:"ابحث عن ماركات ومنتجات…", newBadge:"جديد",
    outfitBannerTitle:"ابنِ إطلالة كاملة",
    outfitBannerText:"اجمع مختارات اليوم المخفضة في إطلالة كاملة — بثوانٍ.",
    createOutfit:"أنشئ إطلالة ←", allDeals:"كل الصفقات",
    results:n=>n+" نتيجة", loadingDeals:"جارٍ تحميل صفقات اليوم…", updated:when=>"آخر تحديث "+when,
    emptyDeals:"لا توجد صفقات تطابق فلاترك بعد. جرّب فئة أو منطقة أخرى.",
    clearFilters:"مسح الفلاتر", loadMore:"عرض المزيد من الصفقات", prevPage:"السابق", nextPage:"التالي", pageOf:(x,y)=>"صفحة "+x+" من "+y, back:"رجوع",
    welcomeEyebrow:"أهلاً بك في SaleRadar", welcomeTitle:"صفقات صادقة. بدون ضجيج.",
    welcomeText:"تخفيضات من مجتمعات الصفقات في أوروبا، تتحدث بانتظام طوال اليوم. الأسعار بعملة بلدك مع العملة الأصلية بجانبها، والصفقات المنتهية تُحذف، وروابط الأفيلييت معلنة بوضوح.",
    howEyebrow:"كيف يعمل", howTitle:"من التصفح إلى الحفظ بثلاث لمسات",
    how:[
      ["🏷️","تصفح صفقات مختارة","صفقات جديدة في كل الأقسام، تتحدث بانتظام طوال اليوم."],
      ["🌐","قارن بين المناطق","اعرف بلد الشحن، وكل الأسعار معروضة بعملة بلدك."],
      ["♥","احفظ ما يعجبك","اضغط القلب لحفظ الصفقات على جهازك — بدون حساب."],
      ["🛡️","تسوّق بثقة","تكمل الشراء عند المتجر، وسعره هو ما تدفعه."]],
    stats:(deals,countries)=>[[String(deals),"صفقة متاحة الآن"],[String(countries),"دولة مغطاة"],["يومياً","تحديث تلقائي"],["100%","مجاني بالكامل"]],
    trustEyebrow:"لماذا تثق بنا", trustTitle:"مصمم للمتسوقين الأذكياء",
    trust:["الأسعار بعملة بلدك والعملة الأصلية بجانبها — لا نخترعها أبداً",
      "لا عدّادات وهمية ولا أساليب ضغط",
      "روابط الأفيلييت معلنة بوضوح",
      "يحترم الخصوصية — بياناتك تبقى على جهازك ولا تُباع أبداً"],
    blogEyebrow:"من المدونة", blogEyebrow2:"من المدونة",
    blogTitle:"أدلة ونصائح وتقاويم التخفيضات", blogTitle2:"أدلة ونصائح وتقاويم التخفيضات",
    blogCta:"اقرأ أحدث المقالات ←",
    categories:{all:"الكل",clothing:"ملابس",shoes:"أحذية",bags:"حقائب",makeup:"مكياج",perfume:"عطور"},
    departments:{all:"الكل",women:"نساء",men:"رجال",kids:"أطفال",beauty:"الجمال",sports:"رياضة",travel:"تسوق السفر"},
    subcategories:{clothing:"ملابس",shoes:"أحذية",bags:"حقائب",accessories:"إكسسوارات",makeup:"مكياج",perfume:"عطور",grooming:"عناية رجالية",toys:"ألعاب",baby:"رضّع",skincare:"عناية بالبشرة",hair:"شعر","personal-care":"عناية شخصية",devices:"أجهزة تجميل",fitness:"لياقة",outdoor:"أنشطة خارجية",cycling:"دراجات",tech:"تقنية رياضية",luggage:"حقائب سفر",backpacks:"حقائب ظهر",organizers:"منظمات"},
    popularBrands:"ماركات مشهورة", knownBrands:"ماركات معروفة", menu:"القائمة", departmentsTitle:"الأقسام",
    discountTitle:"نسبة الخصم", budgetTitle:"الميزانية", allDiscounts:"كل الخصومات",
    off30:"خصم 30%+", off70:"خصم 70%+", close:"إغلاق", allBrands:"كل الماركات", topDeals:"أقوى صفقات اليوم", featuredDeal:"صفقة اليوم", saveDeal:"حفظ الصفقة",
    justNow:"الآن", pullRefresh:"اسحب لتجديد العروض", releaseRefresh:"اترك لعروض جديدة", refreshingDeals:"عروض جديدة…",
    addToOutfit:"+ إطلالة", share:"مشاركة", copied:"تم نسخ الرابط ✓",
    suggestedOutfits:"نسّقها مع", seeProducts:"عرض المنتجات", styleLabel:"إطلالة", outfitBoard:"لوحة إطلالتك",
    slotTop:"قطعة علوية", slotBottom:"قطعة سفلية", slotPerfume:"عطر / جمال",
    pickFor:"اختر لـ", clearBoard:"مسح اللوحة", useOutfit:"استخدم هذه الإطلالة",
    boardTotal:"مجموع اللوحة", tapSlot:"اضغط أي خانة لإضافة قطعة",
    noSuggested:"لا توجد قطع مسعّرة كافية حالياً لبناء إطلالة كاملة — ارجع بعد التحديث القادم.",
    quick:{all:"الكل",under20:"أقل من €20",under50:"أقل من €50",off50:"خصم 50%+",newToday:"جديد اليوم"},
    giftEyebrow:"ابحث عن هدية", giftTitle:"اعثر على هدية بضغطتين",
    giftWho:"لمن الهدية؟", giftBudget:"الميزانية؟", anyBudget:"أي ميزانية",
    giftEmpty:"لا هدايا مطابقة حالياً — جرّب ميزانية أكبر.",
    forYou:"مختار لك",
    viewDeal:"عرض الصفقة", viewDealAt:(store,country)=>"عرض الصفقة · "+store+" · "+country, wasPrice:"قبل", via:"عبر", featured:"مميزة", originalTitle:"العنوان الأصلي",
    filter:"فلتر", region:"المنطقة", minDiscount:"أقل نسبة خصم",
    sortBy:"الترتيب", showResults:"عرض النتائج",
    regions:{all:"كل المناطق",europe:"أوروبا",america:"أمريكا"},
    sorts:{newest:"الأحدث",hottest:"الأقوى",priceAsc:"أقل سعر",priceDesc:"السعر: من الأعلى",discount:"أفضل العروض"},
    outfitsEyebrow:"إطلالات", outfitsTitle:"ابنِ إطلالة كاملة",
    outfitsText:"نجمع ملابس وأحذية وحقيبة حقيقية مخفضة من صفقات اليوم. بدّل حتى تعجبك المجموعة ثم احفظها.",
    shuffle:"↻ بدّل الإطلالة", saveOutfit:"حفظ الإطلالة", savedOutfits:"الإطلالات المحفوظة",
    noSavedOutfits:"لا إطلالات محفوظة بعد.", outfitTotal:"مجموع الإطلالة (حيث الأسعار معروفة)",
    slotClothing:"ملابس", slotShoes:"أحذية", slotBag:"حقيبة / إكسسوار", slotEmpty:"لا صفقة في هذا القسم حالياً.",
    savedEyebrow:"المحفوظة", savedTitle:"صفقات تعجبك",
    savedEmpty:"لا شيء محفوظ بعد. اضغط القلب على أي صفقة وستنتظرك هنا.",
    alertsEyebrow:"قائمة المتابعة", alertsTitle:"قائمة متابعة العروض على هذا الجهاز",
    alertsText:"احفظ ماركة أو كلمة هنا وشاهد العروض المطابقة فوراً. هذه ليست تنبيهات إيميل أو إشعارات: لا يُرسل إليك شيء، لذا راجع هذه الصفحة لرؤية النتائج.",
    alertPh:"مثال: Nike، Sephora، عطر…", addAlert:"إضافة للمتابعة", allCategories:"كل الفئات",
    noAlerts:"قائمة المتابعة فارغة. أضف أول ماركة أو كلمة أعلاه.",
    matchesNow:n=>n+" صفقة مطابقة الآن",
    meEyebrow:"الحساب", meTitle:"الملف الشخصي", yourName:"اسمك", yourEmail:"البريد الإلكتروني",
    profileNote:"لا حاجة لحساب: هذا يُحفظ على جهازك فقط ولا يُرسل لأي مكان.",
    saveProfile:"حفظ على هذا الجهاز", savedTick:"تم الحفظ ✓", language:"اللغة",
    country:"بلد التوصيل", countryNote:"تُعرض الأسعار بعملة بلدك (تقريبية عند التحويل)، والسعر الأصلي الدقيق يبقى بجانبها. تُعرض عروض بلدك أولاً، وتليها عروض بقية أوروبا.",
    countries:{SE:"السويد (kr)",EU:"منطقة اليورو (€)",GB:"بريطانيا (£)",PL:"بولندا (zł)",DK:"الدنمارك (kr)",NO:"النرويج (kr)",CH:"سويسرا (CHF)",US:"أمريكا ($)"}, underLabel:v=>"أقل من "+v,
    installTitle:"ثبّت التطبيق",
    installText:"أضف SaleRadar إلى شاشتك الرئيسية للوصول بلمسة واحدة، مثل أي تطبيق.",
    installBtn:"تثبيت SaleRadar",
    installIos:"على آيفون: افتح الموقع في Safari، اضغط مشاركة، ثم «إضافة إلى الشاشة الرئيسية». على أندرويد: اضغط قائمة المتصفح ثم «تثبيت التطبيق».",
    installDone:"SaleRadar مثبّت على هذا الجهاز ✓",
    installPillTitle:"ثبّت تطبيق SaleRadar",
    installPillText:"العروض بلمسة واحدة من شاشتك الرئيسية",
    installPillBtn:"تثبيت", installDismiss:"إخفاء اقتراح التثبيت",
    installIosStep1:"اضغط زر المشاركة في Safari",
    installIosStep2:"اختر «إضافة إلى الشاشة الرئيسية»",
    installIosStep3:"اضغط «إضافة» — وسيظهر SaleRadar مثل أي تطبيق",
    installGenericStep1:"اضغط قائمة المتصفح (⋮)",
    installGenericStep2:"اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»",
    installGenericStep3:"أكّد — وسيظهر SaleRadar مثل أي تطبيق",
    installGotIt:"فهمت",
    aboutApp:"عن التطبيق", contactUs:"تواصل معانا",
    footerText:"صفقات مختارة من متاجر موثوقة في أوروبا والعالم — أزياء وجمال ورياضة ومستلزمات سفر.",
    discoverTitle:"اكتشف", seasonsTitle:"مواسم التخفيضات", guideBest:"أفضل التخفيضات في أوروبا", guideCalendar:"تقويم التخفيضات", guideHow:"كيف يعمل SaleRadar", guideMellandag:"دليل تخفيضات ما بين الأعياد", guideAdidas:"تخفيضات أديداس",
    quickTabsLabel:"عروض سريعة", tabEndingSoon:"ينتهي قريباً", outletTitle:"أوتلت", outletBadge:"أوتلت",
    outletNote:"عروض الأوتلت والتصفية من مجتمعات الصفقات — متاحة طوال السنة، لا في موسم التخفيضات فقط. لا شراكة مباشرة بعد مع متاجر أوتلت، لذا تفتح هذه الروابط منشور الصفقة الأصلي.",
    outletEmpty:"لا عروض أوتلت مطابقة حالياً. تظهر عروض الأوتلت الجديدة هنا فور نشرها في مجتمعات الصفقات.",
    endingNote:"العروض الأقدم أولاً — الأقرب لمغادرة SaleRadar (تُحذف العروض بعد 14 يوماً). كل متجر يحدد وقت انتهائه بنفسه، فتحقق من السعر عنده.",
    trustLine:"منتجات الشركاء مخلوطة مع العروض، والترتيب حسب الخصم والماركة وبلدك.", partnerBadge:"شريك", partnerSourceNote:"زر «عرض الصفقة» يفتح هذا المنتج لدى المتجر الشريك. قد يحصل SaleRadar على عمولة — دون أي كلفة إضافية عليك. تأكد دائماً من السعر النهائي هناك.",
    tickerLabel:"إعلانات SaleRadar", tickerLive:n=>n+" عرضاً متاحاً الآن", tickerNew:n=>"عروض جديدة خلال آخر 24 ساعة: "+n,
    seasonBannerMore:"مواسم التخفيضات ›", seasonDismiss:"إغلاق",
    seasonBanners:{mellandagsreaTeaser:"تبدأ تخفيضات Mellandagsrea في 26 ديسمبر — تخفيضات ما بعد عيد الميلاد الكبرى في السويد قادمة.",mellandagsrea:"بدأت تخفيضات Mellandagsrea — تخفيضات ما بعد عيد الميلاد في السويد جارية الآن، وكل متجر يحدد مواعيده بنفسه.",january:"تخفيضات يناير جارية في أوروبا — متاجر كثيرة تصفّي بضاعة الشتاء هذا الشهر.",summer:"تخفيضات الصيف جارية في أوروبا — متاجر كثيرة تخفّض بضاعة الربيع والصيف الآن.",backToSchool:"موسم العودة إلى المدارس — ملابس الأطفال والأحذية والحقائب المدرسية غالباً ما تكون مخفّضة الآن.",singlesDay:"يوم العزّاب 11.11 وصل — متاجر إلكترونية كثيرة تقدّم تخفيضات قصيرة حول 11 نوفمبر.",blackFriday:"أسبوع الجمعة السوداء — متاجر كثيرة تقدّم خصومات كبيرة هذا الأسبوع، تحققوا من السعر النهائي عند المتجر."},
    partnerStores:"متاجر شريكة", codesTitle:"أكواد الخصم", copyCode:"انسخ الكود", codeCopied:"تم النسخ \u2713", codeExpires:"ينتهي", codeNote:"أكواد رسمية من المتاجر الشريكة. تحقق من الشروط عند الدفع.", brandsTitle:"الماركات",
    partnerNote:"قد يحصل SaleRadar على عمولة عند الشراء عبر هذه الروابط — دون أي تكلفة إضافية عليك. وبصفته شريكاً لأمازون، يحقق SaleRadar عمولة من عمليات الشراء المؤهلة.", company:"الشركة", about:"من نحن", blog:"المدونة", privacy:"الخصوصية",
    contact:"اتصل بنا", disclosure:"الإفصاح", terms:"الشروط", faq:"الأسئلة الشائعة",
    timeAgo:mins=>mins<60?"قبل "+mins+" دقيقة":mins<1440?"قبل "+Math.round(mins/60)+" ساعة":"قبل "+Math.round(mins/1440)+" يوم",
    approx:"تقريبي", approxNote:"السعر المحوّل تقريبي (أسعار البنك المركزي الأوروبي المرجعية، 18 ديسمبر 2026). السعر بالعملة الأصلية بجانبه هو ما ذكره المصدر؛ تأكد دائماً من السعر النهائي عند المتجر.", sourceNote:"زر «عرض الصفقة» يفتح منشور الصفقة الأصلي، ومن هناك تكمل إلى المتجر. تأكد دائماً من السعر النهائي هناك.",
    loadError:"لم نتمكن من تحميل صفقات اليوم. تحقق من اتصالك وحدّث الصفحة.",
    offlineNote:"أنت غير متصل — نعرض آخر صفقات محفوظة على جهازك.",
  },
  sv: {
    browse:"Bläddra", outfits:"Outfits", saved:"Sparat", alerts:"Bevakning", me:"Jag",
    homeIntro:"Mode-, skönhets- och sportfynd i Europa — köp hos originalbutiken, gratis.", telegram:"Telegram-kanal",
    searchPh:"Sök märken, produkter…", newBadge:"NYTT",
    outfitBannerTitle:"Bygg en hel outfit",
    outfitBannerText:"Kombinera dagens rabatterade fynd till en komplett look — på sekunder.",
    createOutfit:"Skapa outfit →", allDeals:"Alla fynd",
    results:n=>n+" resultat", loadingDeals:"Laddar dagens fynd…", updated:when=>"uppdaterad "+when,
    emptyDeals:"Inga fynd matchar dina filter ännu. Prova en annan kategori eller region.",
    clearFilters:"Rensa filter", loadMore:"Visa fler fynd", prevPage:"Föregående", nextPage:"Nästa", pageOf:(x,y)=>"Sida "+x+" av "+y, back:"Tillbaka",
    welcomeEyebrow:"VÄLKOMMEN TILL SALERADAR", welcomeTitle:"Ärliga fynd. Inget brus.",
    welcomeText:"Rabatter från fyndgemenskaper i Europa, uppdaterade regelbundet under dagen. Priser i din valuta med originalvalutan bredvid, utgångna fynd tas bort och affiliatelänkar redovisas öppet.",
    howEyebrow:"SÅ FUNKAR DET", howTitle:"Från scroll till sparat på tre tryck",
    how:[
      ["🏷️","Bläddra bland utvalda fynd","Färska fynd i alla avdelningar, uppdaterat regelbundet under dagen."],
      ["🌐","Jämför mellan regioner","Se varifrån fyndet skickas; alla priser visas i din valuta."],
      ["♥","Spara det du älskar","Tryck på hjärtat för att spara fynd — inget konto behövs."],
      ["🛡️","Handla med förtroende","Du betalar hos återförsäljaren. Deras pris gäller."]],
    stats:(deals,countries)=>[[String(deals),"Aktiva fynd just nu"],[String(countries),"Länder täckta"],["Dagligen","Automatisk uppdatering"],["100%","Gratis att använda"]],
    trustEyebrow:"VARFÖR LITA PÅ OSS", trustTitle:"Byggt för smarta shoppare",
    trust:["Priser i din valuta, originalvalutan visas bredvid — aldrig påhittade",
      "Inga falska nedräkningar eller påtryckningar",
      "Affiliatelänkar redovisas tydligt",
      "GDPR-vänligt — din data stannar på enheten, säljs aldrig"],
    blogEyebrow:"FRÅN BLOGGEN", blogEyebrow2:"FRÅN BLOGGEN",
    blogTitle:"Guider, tips & reakalendrar", blogTitle2:"Guider, tips & reakalendrar",
    blogCta:"Läs de senaste artiklarna →",
    categories:{all:"Alla",clothing:"Kläder",shoes:"Skor",bags:"Väskor",makeup:"Smink",perfume:"Parfym"},
    departments:{all:"Alla",women:"Dam",men:"Herr",kids:"Barn",beauty:"Skönhet",sports:"Sport",travel:"Reseshopping"},
    subcategories:{clothing:"Kläder",shoes:"Skor",bags:"Väskor",accessories:"Accessoarer",makeup:"Smink",perfume:"Parfym",grooming:"Herrvård",toys:"Leksaker",baby:"Baby",skincare:"Hudvård",hair:"Hår","personal-care":"Personlig vård",devices:"Skönhetsapparater",fitness:"Träning",outdoor:"Friluftsliv",cycling:"Cykling",tech:"Sportteknik",luggage:"Resväskor",backpacks:"Ryggsäckar",organizers:"Organisatörer"},
    popularBrands:"Populära märken", knownBrands:"Kända varumärken", menu:"Meny", departmentsTitle:"Avdelningar",
    discountTitle:"Rabatt", budgetTitle:"Budget", allDiscounts:"All rabatt",
    off30:"30%+ rabatt", off70:"70%+ rabatt", close:"Stäng", allBrands:"Alla märken", topDeals:"Dagens bästa fynd", featuredDeal:"Dagens fynd", saveDeal:"Spara fynd",
    justNow:"just nu", pullRefresh:"Dra för att uppdatera fynden", releaseRefresh:"Släpp för nya fynd", refreshingDeals:"Nya fynd…",
    addToOutfit:"+ Outfit", share:"Dela", copied:"Länk kopierad ✓",
    suggestedOutfits:"Styla med", seeProducts:"Se produkter", styleLabel:"Stil", outfitBoard:"Din outfit-tavla",
    slotTop:"Överdel", slotBottom:"Underdel", slotPerfume:"Parfym / skönhet",
    pickFor:"Välj till", clearBoard:"Rensa tavlan", useOutfit:"Använd den här outfiten",
    boardTotal:"Tavlan totalt", tapSlot:"Tryck på en ruta för att lägga till en del",
    noSuggested:"Inte tillräckligt med prissatta kläder, skor och accessoarer just nu för en hel outfit — kolla igen efter nästa uppdatering.",
    quick:{all:"Alla",under20:"Under €20",under50:"Under €50",off50:"50%+ rabatt",newToday:"Nytt idag"},
    giftEyebrow:"PRESENTHJÄLP", giftTitle:"Hitta en present på två tryck",
    giftWho:"Vem är den till?", giftBudget:"Budget?", anyBudget:"Valfri budget",
    giftEmpty:"Inga matchande presenter just nu — prova en större budget.",
    forYou:"För dig",
    viewDeal:"Visa fynd", viewDealAt:(store,country)=>"Visa fynd · "+store+" · "+country, wasPrice:"tidigare", via:"via", featured:"Utvalt", originalTitle:"Originaltitel",
    filter:"Filter", region:"Region", minDiscount:"Minsta rabatt",
    sortBy:"Sortera", showResults:"Visa resultat",
    regions:{all:"Alla regioner",europe:"Europa",america:"Amerika"},
    sorts:{newest:"Nyast",hottest:"Hetast",priceAsc:"Lägsta pris",priceDesc:"Pris: högst först",discount:"Bästa fynden"},
    outfitsEyebrow:"OUTFITS", outfitsTitle:"Bygg en hel outfit",
    outfitsText:"Vi kombinerar riktiga rabatterade kläder, skor och en väska från dagens fynd. Blanda tills du gillar kombon och spara den.",
    shuffle:"↻ Blanda outfit", saveOutfit:"Spara outfit", savedOutfits:"Sparade outfits",
    noSavedOutfits:"Inga sparade outfits ännu.", outfitTotal:"Outfit totalt (där priser är kända)",
    slotClothing:"Kläder", slotShoes:"Skor", slotBag:"Väska / accessoar", slotEmpty:"Inget fynd i den här delen just nu.",
    savedEyebrow:"SPARAT", savedTitle:"Fynd du älskar",
    savedEmpty:"Inget sparat ännu. Tryck på hjärtat på ett fynd så väntar det här.",
    alertsEyebrow:"BEVAKNING", alertsTitle:"Fyndbevakning på den här enheten",
    alertsText:"Spara ett märke eller nyckelord här och se matchande fynd direkt. Det här är inte e-post- eller pushaviseringar: ingenting skickas till dig, så kolla den här sidan för träffar.",
    alertPh:"t.ex. Nike, Sephora, parfym…", addAlert:"Lägg till i bevakningen", allCategories:"Alla kategorier",
    noAlerts:"Din bevakningslista är tom. Lägg till ditt första märke eller nyckelord ovan.",
    matchesNow:n=>n+" matchande fynd just nu",
    meEyebrow:"KONTO", meTitle:"Profil", yourName:"Ditt namn", yourEmail:"E-post",
    profileNote:"Inget konto behövs: detta sparas bara på din enhet och skickas ingenstans.",
    saveProfile:"Spara på enheten", savedTick:"Sparat ✓", language:"Språk",
    country:"Leveransland", countryNote:"Priser visas i ditt lands valuta (ungefärliga vid omräkning); det exakta originalpriset står bredvid. Fynd från ditt land visas först; fynd från resten av Europa följer efter.",
    countries:{SE:"Sverige (kr)",EU:"Euroområdet (€)",GB:"Storbritannien (£)",PL:"Polen (zł)",DK:"Danmark (kr)",NO:"Norge (kr)",CH:"Schweiz (CHF)",US:"USA ($)"}, underLabel:v=>"Under "+v,
    installTitle:"Installera appen",
    installText:"Lägg till SaleRadar på hemskärmen för åtkomst med ett tryck, precis som en riktig app.",
    installBtn:"Installera SaleRadar",
    installIos:"På iPhone: öppna sajten i Safari, tryck på Dela och sedan ”Lägg till på hemskärmen”. På Android: tryck på webbläsarmenyn och sedan ”Installera appen”.",
    installDone:"SaleRadar är installerad på den här enheten ✓",
    installPillTitle:"Hämta SaleRadar-appen",
    installPillText:"Fynd med ett tryck från hemskärmen",
    installPillBtn:"Installera", installDismiss:"Dölj installationsförslaget",
    installIosStep1:"Tryck på Dela-knappen i Safari",
    installIosStep2:"Välj ”Lägg till på hemskärmen”",
    installIosStep3:"Tryck på ”Lägg till” — SaleRadar visas som en app",
    installGenericStep1:"Tryck på webbläsarmenyn (⋮)",
    installGenericStep2:"Välj ”Installera appen” eller ”Lägg till på hemskärmen”",
    installGenericStep3:"Bekräfta — SaleRadar visas som en app",
    installGotIt:"Förstått",
    aboutApp:"Om appen", contactUs:"Kontakta oss",
    footerText:"Utvalda fynd från betrodda återförsäljare i EU och världen — mode, skönhet, sport och reseshopping.",
    discoverTitle:"Upptäck", seasonsTitle:"Reasäsonger", guideBest:"Bästa reorna i Europa", guideCalendar:"Reakalender", guideHow:"Så fungerar SaleRadar", guideMellandag:"Mellandagsrea-guide", guideAdidas:"Adidas-rea",
    quickTabsLabel:"Snabbvyer", tabEndingSoon:"Slutar snart", outletTitle:"Outlet", outletBadge:"Outlet",
    outletNote:"Outlet- och utförsäljningsfynd från fyndgemenskaper \u2014 året runt, inte bara under reasäsongen. SaleRadar har ännu inget direkt samarbete med outletbutiker, så länkarna öppnar det ursprungliga fyndinlägget.",
    outletEmpty:"Inga outletfynd matchar just nu. Nya outletfynd visas här så snart fyndgemenskaperna lägger upp dem.",
    endingNote:"Äldsta fynden först — närmast att lämna SaleRadar (fynd tas bort efter 14 dagar). Varje butik sätter sin egen sluttid, så kontrollera priset där.",
    trustLine:"Partnerprodukter blandas med fynden; sorteringen sker efter rabatt, varumärke och ditt land.", partnerBadge:"Partner", partnerSourceNote:"\u201dVisa fynd\u201d öppnar produkten hos partnerbutiken. SaleRadar kan få provision \u2014 utan extra kostnad för dig. Bekräfta alltid slutpriset där.",
    tickerLabel:"Meddelanden från SaleRadar", tickerLive:n=>n+" aktuella fynd just nu", tickerNew:n=>n+" nya fynd senaste dygnet",
    seasonBannerMore:"Reasäsonger ›", seasonDismiss:"Stäng",
    seasonBanners:{mellandagsreaTeaser:"Mellandagsrean börjar 26 december — Sveriges stora rea efter jul är på väg.",mellandagsrea:"Mellandagsrean är igång — Sveriges rea efter jul har startat. Varje butik sätter sina egna datum.",january:"Januarirean är igång i Europa — många butiker rear ut vintervaror den här månaden.",summer:"Sommarrean är igång i Europa — många butiker rear vår- och sommarvaror nu.",backToSchool:"Skolstartssäsong — barnkläder, skor och ryggsäckar är ofta på rea nu.",singlesDay:"Singles Day (11.11) är här — många nätbutiker har korta reor runt 11 november.",blackFriday:"Black Friday-veckan — många butiker rear kraftigt den här veckan. Kontrollera slutpriset hos butiken."},
    partnerStores:"Partnerbutiker", codesTitle:"Rabattkoder", copyCode:"Kopiera kod", codeCopied:"Kopierad \u2713", codeExpires:"Gäller till", codeNote:"Officiella koder från partnerbutiker. Kontrollera villkoren i kassan.", brandsTitle:"Varumärken",
    partnerNote:"SaleRadar kan få provision när du handlar via dessa länkar — utan extra kostnad för dig. Som Amazon Associate tjänar SaleRadar på kvalificerade köp.", company:"FÖRETAG", about:"Om oss", blog:"Blogg", privacy:"Integritet",
    contact:"Kontakt", disclosure:"Upplysning", terms:"Villkor", faq:"Vanliga frågor",
    timeAgo:mins=>mins<60?mins+" min sedan":mins<1440?Math.round(mins/60)+" tim sedan":Math.round(mins/1440)+" d sedan",
    approx:"ca", approxNote:"Det omräknade priset är ungefärligt (ECB:s referenskurser, 18 dec 2026). Priset i originalvaluta bredvid är det källan anger; bekräfta alltid slutpriset hos butiken.", sourceNote:"”Visa fynd” öppnar det ursprungliga fyndinlägget, där du går vidare till butiken. Bekräfta alltid slutpriset där.",
    loadError:"Kunde inte ladda dagens fynd. Kontrollera anslutningen och uppdatera.",
    offlineNote:"Du är offline — visar de senaste fynden sparade på enheten.",
  },
};

const BLOG = [
  { en:{ eyebrow:"SALE CALENDAR", title:"When Europe's big fashion sales actually happen",
    body:["Fashion discounts in Europe follow a rhythm. January and July bring the classic seasonal sales in most EU countries, with France running legally defined sale periods (soldes) that retailers plan around months ahead.",
      "The other two peaks are Black Friday week in late November and the pre-Christmas markdowns from mid-December. Between those, the best finds are usually outlet drops and short brand promotions — exactly the kind of thing deal communities surface first.",
      "Tip: if an item is only 10–20% off outside sale season, it will very likely be cheaper within a few weeks. Deep cuts of 40% or more on current-season pieces are the ones worth acting on quickly."],
    bullets:["January & July: seasonal sales across most of the EU","Late November: Black Friday week — biggest online cuts","Mid-December: pre-Christmas markdowns","Year-round: outlets and short brand promos"] },
    ar:{ eyebrow:"تقويم التخفيضات", title:"متى تحدث تخفيضات الأزياء الكبيرة في أوروبا فعلاً؟",
    body:["تخفيضات الأزياء في أوروبا لها إيقاع معروف. يناير ويوليو يجلبان التخفيضات الموسمية الكلاسيكية في معظم دول الاتحاد الأوروبي، وفرنسا لديها فترات تخفيض محددة قانونياً (soldes) يخطط لها التجار قبل أشهر.",
      "الذروتان الأخريان هما أسبوع الجمعة السوداء في أواخر نوفمبر وتخفيضات ما قبل عيد الميلاد من منتصف ديسمبر. وبين هذه الفترات، أفضل الصفقات عادة من الأوتليت والعروض القصيرة للماركات — وهي ما تلتقطه مجتمعات الصفقات أولاً.",
      "نصيحة: إذا كان الخصم 10–20% فقط خارج موسم التخفيضات، فغالباً سيصبح أرخص خلال أسابيع. الخصومات العميقة 40% أو أكثر على قطع الموسم الحالي هي التي تستحق التحرك بسرعة."],
    bullets:["يناير ويوليو: تخفيضات موسمية في معظم الاتحاد الأوروبي","أواخر نوفمبر: أسبوع الجمعة السوداء — أكبر تخفيضات أونلاين","منتصف ديسمبر: تخفيضات ما قبل عيد الميلاد","طوال السنة: الأوتليت وعروض الماركات القصيرة"] },
    sv:{ eyebrow:"REAKALENDER", title:"När Europas stora modereor faktiskt händer",
    body:["Moderabatter i Europa följer en rytm. Januari och juli bär de klassiska säsongsreorna i de flesta EU-länder, och Frankrike har lagstadgade reapérioder (soldes) som butiker planerar månader i förväg.",
      "De andra två topparna är Black Friday-veckan i slutet av november och prissänkningarna före jul från mitten av december. Däremellan är de bästa fynden oftast outlet-släpp och korta varumärkeskampanjer — precis sådant fyndgemenskaper hittar först.",
      "Tips: om en vara bara är 10–20% billigare utanför reasäsongen blir den troligen billigare inom några veckor. Djupa sänkningar på 40% eller mer på aktuella plagg är värda att agera snabbt på."],
    bullets:["Januari & juli: säsongsrea i större delen av EU","Slutet av november: Black Friday-veckan — störst online-sänkningar","Mitten av december: prissänkningar före jul","Året runt: outlets och korta varumärkeskampanjer"] } },
  { en:{ eyebrow:"BUYING GUIDE", title:"How to spot a fake discount in 30 seconds",
    body:["A crossed-out price means little on its own. Under the EU Omnibus Directive, retailers must reference the lowest price from the previous 30 days when announcing a reduction — but marketplace sellers and inflated RRPs still slip through.",
      "Before buying, check three things: what the same item costs at two other retailers, whether the 'old price' was ever really charged, and whether shipping or return fees eat the saving. A €60 jacket with €12 shipping and paid returns can cost more than the €70 one with free delivery.",
      "SaleRadar shows discount percentages only when the source states them, and prices exactly as published — then links you to the original post so you can verify before you pay."],
    bullets:["Compare the same item at 2–3 retailers","Question RRPs nobody ever charged","Add shipping + returns to the real total","Screenshot the price before checkout"] },
    ar:{ eyebrow:"دليل شراء", title:"كيف تكشف الخصم الوهمي في 30 ثانية",
    body:["السعر المشطوب وحده لا يعني الكثير. بموجب توجيه Omnibus الأوروبي، يجب على التجار الإشارة إلى أدنى سعر خلال الثلاثين يوماً السابقة عند إعلان أي تخفيض — لكن بائعي الأسواق والأسعار الأصلية المضخمة ما زالوا يمرون أحياناً.",
      "قبل الشراء تحقق من ثلاثة أشياء: سعر نفس القطعة عند متجرين آخرين، وهل كان «السعر القديم» حقيقياً يوماً ما، وهل تأكل رسوم الشحن والإرجاع التوفير. جاكيت بـ60€ مع شحن 12€ وإرجاع مدفوع قد يكلف أكثر من جاكيت بـ70€ مع توصيل مجاني.",
      "SaleRadar يعرض نسب الخصم فقط عندما يذكرها المصدر، والأسعار كما نُشرت تماماً — ثم يربطك بالمنشور الأصلي لتتحقق قبل الدفع."],
    bullets:["قارن نفس القطعة عند متجرين أو ثلاثة","شكك بالأسعار الأصلية التي لم تُطلب يوماً","أضف الشحن والإرجاع إلى المجموع الحقيقي","صوّر السعر قبل إتمام الشراء"] },
    sv:{ eyebrow:"KÖPGUIDE", title:"Så avslöjar du en falsk rabatt på 30 sekunder",
    body:["Ett överstruket pris betyder lite i sig. Enligt EU:s Omnibus-direktiv måste butiker hänvisa till det lägsta priset de senaste 30 dagarna när de annonserar en sänkning — men marknadsplatssäljare och uppblåsta ordinarie priser slinker ändå igenom.",
      "Kontrollera tre saker före köp: vad samma vara kostar hos två andra butiker, om ”det gamla priset” någonsin togs ut, och om frakt eller returavgifter äter upp besparingen. En jacka för 60 € med 12 € frakt och betald retur kan kosta mer än den för 70 € med fri leverans.",
      "SaleRadar visar rabattprocent bara när källan anger den, och priser exakt som publicerat — och länkar till originalinlägget så att du kan kontrollera innan du betalar."],
    bullets:["Jämför samma vara hos 2–3 butiker","Ifrågasätt ordinarie priser ingen någonsin tog","Lägg frakt + retur till den verkliga summan","Ta en skärmbild av priset före kassan"] } },
  { en:{ eyebrow:"SHIPPING & RETURNS", title:"Ordering fashion across EU borders without surprises",
    body:["Inside the EU there are no customs duties between member states, but shipping costs and return policies vary a lot. Many large retailers offer free returns in their home market and paid returns abroad — check before ordering shoes, where size exchanges are common.",
      "Ordering from the UK into the EU (or the reverse) can add VAT and handling fees since Brexit, unless the retailer collects them at checkout. If the checkout shows a final total including duties, you are safe; if not, expect a bill on delivery.",
      "Keep the order confirmation and tracking until the return window closes. EU consumer law gives you at least 14 days to withdraw from an online purchase, and many fashion retailers extend that to 30–100 days."],
    bullets:["EU-to-EU: no customs, but check return costs","UK orders may add VAT + handling fees","14-day EU withdrawal right minimum","Keep confirmations until returns close"] },
    ar:{ eyebrow:"الشحن والإرجاع", title:"طلب الأزياء عبر حدود الاتحاد الأوروبي بدون مفاجآت",
    body:["داخل الاتحاد الأوروبي لا توجد رسوم جمركية بين الدول الأعضاء، لكن تكاليف الشحن وسياسات الإرجاع تختلف كثيراً. كثير من التجار الكبار يقدمون إرجاعاً مجانياً في بلدهم ومدفوعاً من الخارج — تحقق قبل طلب الأحذية حيث تبديل المقاس شائع.",
      "الطلب من بريطانيا إلى الاتحاد الأوروبي (أو العكس) قد يضيف ضريبة ورسوم مناولة منذ بريكست، إلا إذا جمعها المتجر عند الدفع. إذا أظهر الدفع مجموعاً نهائياً شاملاً الرسوم فأنت بأمان؛ وإلا توقع فاتورة عند التسليم.",
      "احتفظ بتأكيد الطلب والتتبع حتى تنتهي فترة الإرجاع. قانون المستهلك الأوروبي يعطيك 14 يوماً على الأقل للانسحاب من الشراء أونلاين، وكثير من متاجر الأزياء تمددها إلى 30–100 يوم."],
    bullets:["داخل الاتحاد الأوروبي: لا جمارك، لكن تحقق من كلفة الإرجاع","طلبات بريطانيا قد تضيف ضريبة ورسوم مناولة","حق انسحاب 14 يوماً على الأقل في الاتحاد الأوروبي","احتفظ بالتأكيدات حتى ينتهي الإرجاع"] },
    sv:{ eyebrow:"FRAKT & RETURER", title:"Beställ mode över EU-gränser utan överraskningar",
    body:["Inom EU finns inga tullar mellan medlemsländer, men fraktkostnader och returvillkor varierar mycket. Många stora butiker erbjuder fri retur på hemmamarknaden och betald retur från utlandet — kontrollera före skobeställningar, där storleksbyten är vanliga.",
      "Beställningar från Storbritannien till EU (eller tvärtom) kan få moms och hanteringsavgifter sedan Brexit, om inte butiken tar ut dem i kassan. Visar kassan en slutsumma inklusive avgifter är du säker; annars väntar en räkning vid leverans.",
      "Spara orderbekräftelse och spårning tills returfönstret stänger. EU:s konsumentlag ger minst 14 dagars ångerrätt vid köp online, och många modebutiker förlänger den till 30–100 dagar."],
    bullets:["EU till EU: ingen tull, men kolla returkostnaden","UK-beställningar kan få moms + hanteringsavgift","Minst 14 dagars ångerrätt i EU","Spara bekräftelser tills returer stänger"] } },
];


/* ---------- state & storage ---------- */
const store = {
  get(k, fallback) {
    try { const v = localStorage.getItem("saleradar:" + k);
      return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(k, v) { try { localStorage.setItem("saleradar:" + k, JSON.stringify(v)); } catch (e) {} },
};
/* Homepage freshness seed: local day + per-day visit counter +
   a fresh random value on every page load. Even entries seconds
   apart therefore rotate, while re-renders in the same visit
   stay stable because the seed is calculated only once. */
function homepageRotationSeed() {
  const now = new Date();
  const day = [now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")].join("-");
  const prev = store.get("homeVisit", null);
  const count = prev && prev.day === day && Number.isFinite(prev.count)
    ? prev.count + 1 : 1;
  store.set("homeVisit", {day, count});
  let random = "";
  try {
    const values = new Uint32Array(2);
    crypto.getRandomValues(values);
    random = values[0].toString(36) + values[1].toString(36);
  } catch (e) {
    random = Date.now().toString(36) +
      Math.floor(Math.random() * 1e9).toString(36);
  }
  return day + ":" + count + ":" + random;
}
const state = {
  homeSeed: homepageRotationSeed(),
  lang: store.get("lang", "en"),
  country: store.get("country", null),
  deals: [], loaded: false, generatedAt: null, countries: 0, affiliates: [], codes: [],
  department: "all", subcategory: "all", brand: "all",
  query: "", region: "all", minDiscount: 0, sort: "discount",
  page: 1,
  saved: new Set(store.get("saved", [])),
  alerts: store.get("alerts", []),
  outfits: store.get("outfits", []),
  outfit: null,
  quick: "all", tab: "best", giftWho: null, giftBudget: null, expandedDept: null,
  board: store.get("board", {}), pickerSlot: null, detailUrl: null,
};
if (!I18N[state.lang]) state.lang = "en";
const t = () => I18N[state.lang];
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
  c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const DEPARTMENTS = ["women", "men", "kids", "beauty", "sports", "travel"];
const SUBCATEGORIES = {
  women: ["clothing", "shoes", "bags", "accessories"],
  men: ["clothing", "shoes", "accessories", "grooming", "perfume"],
  kids: ["clothing", "shoes", "toys", "baby"],
  beauty: ["makeup", "perfume", "skincare", "hair", "personal-care", "devices"],
  sports: ["shoes", "clothing", "fitness", "outdoor", "cycling", "tech"],
  travel: ["luggage", "backpacks", "accessories", "organizers"],
};
const MAIN_SORTS = ["discount", "newest", "priceAsc"];
const REGIONS = ["all", "europe", "america"];
const NAV = [
  ["browse", "browse", '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>'],
  ["outfits", "outfits", '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>'],
  ["saved", "saved", '<path d="M12 20.5C6 16.5 3 13.3 3 9.6 3 6.9 5 5 7.6 5c1.7 0 3.4.9 4.4 2.4C13 5.9 14.7 5 16.4 5 19 5 21 6.9 21 9.6c0 3.7-3 6.9-9 10.9z"/>'],
  ["alerts", "alerts", '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'],
  ["me", "me", '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5"/>'],
];

/* ECB euro reference rates, 18 Dec 2026 (units per 1 EUR):
   USD 1.0704, GBP 0.83648, PLN 4.4383, SEK 11.2830.
   Prices display primarily in EUR everywhere: converted prices
   are approximate and marked ≈, with the exact original-currency
   price shown smaller beside them. The same rates drive
   cross-currency sorting and budget filters.
   Update these rates occasionally. */
const FX_PER_EUR = {EUR: 1, USD: 1.0704, GBP: 0.83648, PLN: 4.4383, SEK: 11.2830, DKK: 7.459, NOK: 11.85, CHF: 0.935};
const COUNTRY_CURRENCY = {SE:"SEK", EU:"EUR", GB:"GBP", PL:"PLN", DK:"DKK", NO:"NOK", CH:"CHF", US:"USD"};
function displayCurrency(){ const c=state.country||(state.lang==="sv"?"SE":"EU"); return COUNTRY_CURRENCY[c]||"EUR"; }
function fmtAmount(value, currency) {
  const sym = {EUR:"\u20ac", GBP:"\u00a3", PLN:"z\u0142", USD:"$", SEK:"kr", DKK:"kr", NOK:"kr", CHF:"CHF"}[currency] || currency;
  const num = Number(value).toLocaleString(state.lang === "ar" ? "ar" : state.lang,
    {minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2});
  return (currency === "GBP" || currency === "USD") ? sym + num : num + " " + sym;
}
function eurValue(deal) {
  if (deal.price == null) return null;
  const per = FX_PER_EUR[deal.currency];
  return per ? deal.price / per : null;
}
/* Safety guard (2026-12-28): a luxury watch priced at a few euros is
   a parsing error (e.g. \u00a31,140 read as \u00a31.14), never a real deal.
   Hide it rather than show a wrong price; no price is invented. */
const LUXURY_WATCH_BRANDS = ["longines","rolex","omega","cartier","breitling","tag heuer","tissot","rado","hamilton","oris","iwc","jaeger","patek","audemars","hublot","panerai","zenith","grand seiko"];
function isImplausibleDeal(deal) {
  const eur = eurValue(deal);
  if (eur == null) return false;
  /* Absurd parsed prices (e.g. a LEGO set number 72150 read as
     \u00a372,150) are extraction errors, never real fashion/beauty
     deals: hide them rather than show a wrong price. */
  if (eur > 10000) return true;
  /* Big-ticket gear at pocket-change prices (e.g. a Zwift Ride or
     e-bike read as \u20ac1.08) is a parsing error too. */
  if (eur < 5 && /\b(bike|e-bike|ebike|treadmill|zwift|rower|elliptical)\b/i.test((deal.brand || "") + " " + (deal.title || ""))) return true;
  if (eur >= 100) return false;
  const text = ((deal.brand || "") + " " + (deal.title || "")).toLowerCase();
  const isWatch = /\b(watch|klocka|montre|uhr|reloj|orologio|zegarek)\b/.test(text) || text.includes("\u0633\u0627\u0639\u0629");
  return isWatch && LUXURY_WATCH_BRANDS.some(b => text.includes(b));
}
/* Discount honesty guard (2027-01-01): a community post that says
   "up to 40% off" cannot carry a -79% badge with an invented
   \u00a3884.99 before-price (Shark FlexStyle), and a non-partner
   -90%+ claim (e.g. L'Or\u00e9al serum bundle "normally \u20ac120")
   is unverified. Strip the badge AND the before-price, keep the
   real stated price; partner-feed discounts are feed-verified and
   untouched. A discount with no higher old price is stripped too. */
const UP_TO_PCT_RE = /(?:up to|bis zu|jusqu'\u00e0|hasta(?: el)?|tot|upp till|do)\s?-?(\d{1,2})\s?%/i;
function sanitizeDealDiscount(deal) {
  if (!deal.discount_pct) return deal;
  if (!(deal.old_price > deal.price))
    return {...deal, discount_pct: null};
  if (deal.partner) return deal;
  const m = UP_TO_PCT_RE.exec(deal.title || "");
  if (m && deal.discount_pct > Number(m[1]) + 2)
    return {...deal, discount_pct: null, old_price: null};
  if (deal.discount_pct >= 90)
    return {...deal, discount_pct: null, old_price: null};
  return deal;
}
function isConverted(deal) {
  return deal.price != null && deal.currency !== displayCurrency() && !!FX_PER_EUR[deal.currency];
}
/* Converted amounts are rounded coarsely so the \u2248 never looks
   more precise than it is. */
function roundApprox(value, currency) {
  if (["SEK","NOK","DKK","PLN"].includes(currency))
    return value >= 500 ? Math.round(value/10)*10 : Math.round(value/5)*5;
  return value >= 100 ? Math.round(value) : Math.round(value*2)/2;
}
function fmtConverted(eurAmount) {
  const cur = displayCurrency();
  return "\u2248 " + fmtAmount(roundApprox(eurAmount * FX_PER_EUR[cur], cur), cur);
}
function fmtEur(value, approx) { /* totals: display currency */
  const cur = displayCurrency();
  if (!approx && cur === "EUR") return fmtAmount(Math.round(value*100)/100, "EUR");
  return fmtConverted(value);
}
function fmtPrice(deal) {
  if (deal.price == null) return "";
  if (isConverted(deal)) return fmtConverted(eurValue(deal));
  return fmtAmount(deal.price, deal.currency);
}
function fmtOld(deal) {
  if (deal.old_price == null) return "";
  if (deal.currency !== displayCurrency() && FX_PER_EUR[deal.currency])
    return fmtConverted(deal.old_price / FX_PER_EUR[deal.currency]);
  return fmtAmount(deal.old_price, deal.currency);
}
/* Before-price, only when the source states one (old_price):
   grey "was" label + strikethrough amount, next to the red new
   price. Never derived from the discount % alone. */
function oldPriceHtml(deal) {
  const old = fmtOld(deal);
  if (!old) return "";
  return `<span class="deal-old-wrap">${esc(t().wasPrice)} <s class="deal-old">${esc(old)}</s></span>`;
}
/* Exact original-currency price, shown smaller beside converted price. */
function originalPrice(deal) {
  return isConverted(deal) ? "(" + fmtAmount(deal.price, deal.currency) + ")" : "";
}
function budgetLabel(eurCap) {
  const cur = displayCurrency();
  return fmtAmount(roundApprox(eurCap * FX_PER_EUR[cur], cur), cur);
}
function quickLabel(q) {
  if (q === "under20") return t().underLabel(budgetLabel(20));
  if (q === "under50") return t().underLabel(budgetLabel(50));
  return t().quick[q];
}
/* "Under 300 kr" quick tab: a fixed 300 SEK budget, converted to
   the visitor's currency for the label and compared in EUR so the
   same deals match whatever country is selected. */
const UNDER300_EUR = 300 / FX_PER_EUR.SEK;
function isUnder300(deal) {
  const v = eurValue(deal);
  return v != null && v <= UNDER300_EUR;
}
function under300Label() {
  const label = budgetLabel(UNDER300_EUR);
  return t().underLabel(displayCurrency() === "SEK" ? label : "\u2248 " + label);
}
function tabLabel(tab) {
  if (tab === "newToday") return t().quick.newToday;
  if (tab === "endingSoon") return t().tabEndingSoon;
  if (tab === "under300") return under300Label();
  if (tab === "outlet") return t().outletTitle;
  return t().sorts.discount; /* "Best deals" */
}
const QUICK_TABS = ["best", "outlet", "newToday", "endingSoon", "under300"];
/* Outlet tagging (2026-12-28): only when the source itself says
   outlet / Lounge by Zalando / factory store / clearance (or the
   local-language equivalents). "Lounge set" clothing and shop
   names containing "lounge" do not count. Outlet deals stay in
   the normal homepage and department pages too, with a small
   Outlet label beside the discount; the Outlet quick view is an
   additional filter, never a hiding place. */
const OUTLET_RE = /\boutlet\b|lounge by zalando|zalando lounge|\bfactory (store|outlet|sale|shop|annopol)\b|\bclearance\b|restposten|lagerr\u00e4umung|d\u00e9stockage|fabriksf\u00f6rs\u00e4ljning|utf\u00f6rs\u00e4ljning|slutrea|lagerrensning/i;
function isOutletDeal(deal) {
  if (deal.outlet) return true;
  const hay = [deal.title, deal.store, deal.brand, deal.url, deal.excerpt]
    .filter(Boolean).join(" ");
  return OUTLET_RE.test(hay);
}
function tabMatches(tab, deal) {
  if (tab === "newToday") return isNew(deal);
  if (tab === "endingSoon") {
    /* Deals leave SaleRadar after 14 days, so "ending soon" is the
       second week of a deal's life \u2014 not every deal with a date
       (which showed the whole catalogue, count included). */
    if (!deal.published_at) return false;
    const t = new Date(deal.published_at).getTime();
    return !isNaN(t) && (Date.now() - t) >= 7 * 24 * 3600 * 1000;
  }
  if (tab === "under300") return isUnder300(deal);
  if (tab === "outlet") return isOutletDeal(deal);
  return true;
}
function priceLabel(deal) {
  const orig = originalPrice(deal);
  return fmtPrice(deal) + (orig ? " " + orig : "");
}
function priceHtml(deal) {
  const orig = originalPrice(deal);
  return esc(fmtPrice(deal)) +
    (orig ? ` <span class="deal-approx">${esc(orig)}</span>` : "");
}
function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return t().timeAgo(mins);
}
function isNew(deal) {
  return deal.published_at &&
    (Date.now() - new Date(deal.published_at).getTime()) < 24 * 3600 * 1000;
}
function outfitSlotFor(deal) {
  const sub = deal.subcategory;
  if (sub === "clothing") return isBottom(deal) ? "bottom" : "top";
  if (sub === "shoes") return "shoes";
  if (sub === "bags" || sub === "accessories") return "bag";
  if (["perfume", "makeup", "grooming", "skincare"].includes(sub)) return "perfume";
  return null;
}
const BOTTOM_WORDS = ["jeans", "trousers", "pants", "skirt", "shorts",
  "leggings", "hose", "pantalon", "pantalón", "broek", "spodnie", "byxor",
  "jupe", "falda", "rok", "spódnica", "kjol", "chino"];
function isBottom(deal) {
  const text = (deal.title + " " + (deal.title_en || "")).toLowerCase();
  return BOTTOM_WORDS.some(w => text.includes(w));
}
const COUNTRY_NAMES_SV = {EU:"Europa",SE:"Sverige",DE:"Tyskland",GB:"Storbritannien",
  FR:"Frankrike",ES:"Spanien",NL:"Nederländerna",PL:"Polen",AT:"Österrike",
  IT:"Italien",BE:"Belgien",DK:"Danmark",NO:"Norge",CH:"Schweiz",
  US:"USA",IE:"Irland",PT:"Portugal",FI:"Finland"};
const COUNTRY_NAMES_AR = {EU:"أوروبا",SE:"السويد",DE:"ألمانيا",GB:"بريطانيا",
  FR:"فرنسا",ES:"إسبانيا",NL:"هولندا",PL:"بولندا",AT:"النمسا",
  IT:"إيطاليا",BE:"بلجيكا",DK:"الدنمارك",NO:"النرويج",CH:"سويسرا",
  US:"أمريكا",IE:"أيرلندا",PT:"البرتغال",FI:"فنلندا"};
function countryLabel(deal) {
  if (state.lang === "ar")
    return deal.country_ar || COUNTRY_NAMES_AR[deal.country] || deal.country_en || deal.country;
  if (state.lang === "sv")
    return COUNTRY_NAMES_SV[deal.country] || deal.country_en || deal.country;
  return deal.country_en || deal.country;
}
/* Flag emoji from the ISO country code, so every deal country works
   without a lookup table (DE -> 🇩🇪, SE -> 🇸🇪 …). */
function flagEmoji(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "";
  return code.toUpperCase().split("")
    .map(c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join("");
}
/* CTA names the brand/store and the deal's country (flag + name in
   the visitor's language) so nobody is surprised by a foreign store
   page after tapping. The source note above the button still says
   the tap opens the original deal post first. */
function ctaLabel(deal) {
  const store = deal.brand || deal.source || "";
  const country = [flagEmoji(deal.country), countryLabel(deal)]
    .filter(Boolean).join(" ");
  if (!store && !country) return t().viewDeal;
  return t().viewDealAt(store || t().viewDeal, country);
}
/* Deal titles are translated at import time (title_en/title_ar/title_sv);
   fall back to the original source-language title when a translation
   is missing (e.g. translation quota ran out — retried next import). */
function dealTitle(deal) {
  return deal["title_" + state.lang] || deal.title || "";
}
function allTitles(deal) {
  return [deal.title, deal.title_en, deal.title_ar, deal.title_sv]
    .filter(Boolean).join(" ");
}

/* ---------- deal cards ---------- */
function taxonomyLabel(deal) {
  const dept = t().departments[deal.department];
  const sub = t().subcategories[deal.subcategory];
  if (dept && sub) return dept + " · " + sub;
  return dept || sub || "";
}
const ICON_SHARE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.8 15.2 6.7M8.3 13.2l6.9 4.1"/></svg>';
const ICON_OUTFIT = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M4 12h16"/></svg>';
function cardIcons(deal) {
  /* Reference display style (Aso, 2026-12-27): only the heart sits
     on the product image. Share and add-to-outfit live in the
     detail sheet, so the image stays clean. */
  const saved = state.saved.has(deal.url);
  return `<div class="card-icons">
    <button type="button" class="card-icon-btn${saved ? " saved" : ""}" data-save="${esc(deal.url)}"
      aria-label="${esc(t().saveDeal)}" aria-pressed="${saved}">${saved ? "♥" : "♡"}</button>
  </div>`;
}
function dealLabelHtml(deal) {
  const labels = [];
  if (deal.discount_pct) {
    const pct = Math.round(deal.discount_pct);
    const text = state.lang === "ar" ? `خصم ${pct}%`
      : state.lang === "sv" ? `${pct}% rea` : `${pct}% Deal`;
    labels.push(`<span class="deal-label">${esc(text)}</span>`);
  }
  if (isOutletDeal(deal))
    labels.push(`<span class="deal-label deal-label-outlet">${esc(t().outletBadge)}</span>`);
  if (deal.partner)
    labels.push(`<span class="deal-label deal-label-partner">${esc(t().partnerBadge)}</span>`);
  return labels.length
    ? `<div class="deal-label-row">${labels.join("")}</div>` : "";
}
function metaLine(deal) {
  const who = [deal.brand || deal.source || "", countryLabel(deal)]
    .filter(Boolean).join(" · ");
  const when = deal.published_at ? timeAgo(deal.published_at) : "";
  const fresh = isNew(deal) ? `<span class="meta-new">● ${esc(t().newBadge)}</span>` : "";
  return [esc(who), esc(when), fresh].filter(Boolean).join(" · ");
}
function imgAttrs(deal, eager) {
  const src = deal.image || "";
  const small = src.replace("/re/768x768/qt/80/", "/re/300x300/qt/70/")
                   .replace("/600x600/", "/300x300/");
  const srcset = small !== src ? ` srcset="${esc(small)} 300w, ${esc(src)} 768w" sizes="(max-width:700px) 50vw, 320px"` : "";
  const fb = deal.image_original && deal.image_original !== src
    ? ` onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${esc(deal.image_original)}'"` : ` onerror="this.remove()"`;
  return `src="${esc(src)}"${srcset} alt="" loading="${eager ? "eager" : "lazy"}" decoding="async" referrerpolicy="no-referrer"${fb}`;
}
/* Clean card: uniform image, discount badge, brand, full model title
   (translated, max two lines), old price strikethrough and new price.
   Country/source/time details live in the detail sheet only — tapping
   anywhere on the card opens it (icon buttons still work on their own). */
function dealCard(deal, compact) {
  const price = fmtPrice(deal);
  const who = deal.brand || deal.source || "";
  return `<article class="deal-card${compact ? " compact" : ""}${deal.featured ? " featured" : ""}"
    data-open-deal="${esc(deal.url)}">
    <div class="deal-media deal-media-${imageStyleOf(deal)}"${mediaBgAttr(deal)} role="button" tabindex="0"
      aria-label="${esc(dealTitle(deal))}">
      ${deal.image ? `<img ${imgAttrs(deal)}>` : ""}
      ${cardIcons(deal)}
    </div>
    <div class="deal-body">
      ${dealLabelHtml(deal)}
      <div class="deal-meta deal-brand-line">${esc(who)}</div>
      <h3 class="deal-card-title" dir="${state.lang === "ar" ? "rtl" : "ltr"}">${esc(dealTitle(deal))}</h3>
      <div class="deal-price-row">
        ${price ? `<span class="deal-price${deal.discount_pct ? " discounted" : deal.partner ? " partner-price" : ""}">${esc(price)}</span>` : ""}
        ${oldPriceHtml(deal)}
      </div>
    </div>
  </article>`;
}

/* One featured deal instead of a top-deals strip: the strongest
   verified discount (known-brand boost, then recency) as a single
   announcement card, so the grid starts right below it. */
let featuredRotationCache = {key: "", url: null};
function featuredDeal() {
  const allPool = state.deals.filter(d => d.image && d.price != null);
  const cleanPool = allPool.filter(isDisplayableImage);
  const pool = cleanPool;
  if (!pool.length) return null;
  /* Deal of the day must carry a verified discount whenever one
     exists in the catalogue. It rotates by visit/day inside the
     strongest discounted known-brand pool, with newer deals
     boosted, instead of showing the same face on every open. */
  const discounted = pool.filter(hasVerifiedDiscount);
  let candidates = discounted.length ? discounted : pool;
  const nonAccessory = candidates.filter(d => !isAccessoryDeal(d));
  if (nonAccessory.length >= 12) candidates = nonAccessory;
  const known = candidates.filter(isKnownBrand);
  const ranked = (known.length ? known : candidates).slice().sort((a, b) =>
    (dealRankScore(b) + recencyBoost(b) + (b.featured ? 20 : 0)) -
    (dealRankScore(a) + recencyBoost(a) + (a.featured ? 20 : 0)) ||
    bestDealsCompare(a, b));
  /* Cycle deterministically through the top 12 by day + visit
     count (step 5), so consecutive opens do not repeat the same
     featured face while every choice stays a strong known-brand
     discounted deal. */
  const pool12 = ranked.slice(0, 12);
  if (!pool12.length) return null;
  const seedParts = String(state.homeSeed).split(":");
  const visitCount = Number(seedParts[1]) || 1;
  const dayOffset = Math.floor(
    seededUnit((seedParts[0] || "") + ":featured") * pool12.length);
  const cacheKey = [state.homeSeed, state.country || "",
    state.generatedAt || "", state.deals.length].join("::");
  if (featuredRotationCache.key === cacheKey) {
    const cached = ranked.find(d => d.url === featuredRotationCache.url);
    if (cached) return cached;
  }
  let chosenIndex = (dayOffset + visitCount * 5) % pool12.length;
  let chosen = pool12[chosenIndex];
  /* Never repeat the previous entry's featured deal when another
     strong choice exists. */
  if (pool12.length > 1 && chosen.url === store.get("lastFeatured", null)) {
    chosenIndex = (chosenIndex + 1) % pool12.length;
    chosen = pool12[chosenIndex];
  }
  store.set("lastFeatured", chosen.url);
  featuredRotationCache = {key: cacheKey, url: chosen.url};
  return chosen;
}
function featuredCard(deal) {
  const price = fmtPrice(deal);
  return `<article class="featured-card${deal.featured ? " featured" : ""}">
    <div class="featured-media media-${imageStyleOf(deal)}"${mediaBgAttr(deal)} data-open-deal="${esc(deal.url)}" role="button" tabindex="0"
      aria-label="${esc(dealTitle(deal))}">
      <img ${imgAttrs(deal, true)}>
      ${cardIcons(deal)}
    </div>
    <div class="featured-body">
      ${dealLabelHtml(deal)}
      <div class="banner-eyebrow">${esc(t().featuredDeal)}</div>
      <h3 class="featured-title" data-open-deal="${esc(deal.url)}" role="button" tabindex="0"
        dir="${state.lang === "ar" ? "rtl" : "ltr"}">${esc(dealTitle(deal))}</h3>
      <div class="deal-price-row">
        ${price ? `<span class="deal-price${deal.discount_pct ? " discounted" : deal.partner ? " partner-price" : ""}">${esc(price)}</span>` : ""}
        ${oldPriceHtml(deal)}
        ${originalPrice(deal) ? `<span class="deal-approx">${esc(originalPrice(deal))}</span>` : ""}
      </div>
      <div class="deal-meta">${metaLine(deal)}</div>
      <a class="btn btn-dark deal-cta" href="${esc(dealLink(deal))}" target="_blank" rel="noopener nofollow">${esc(ctaLabel(deal))}</a>
    </div>
  </article>`;
}

/* ---------- deal detail sheet ---------- */
/* Partner stores inside the detail sheet, below the buy CTA:
   Amazon first, then up to three stores matching the deal's
   department. Links come only from data/affiliates.json. */
function detailPartnerHtml(deal) {
  const stores = (state.affiliates || []).filter(x => x && x.name && x.url);
  if (!stores.length) return "";
  const amazon = stores.filter(x => x.name === "Amazon");
  const matching = stores.filter(x => x.name !== "Amazon" &&
    Array.isArray(x.departments) && x.departments.includes(deal.department));
  const picked = amazon.concat(matching).slice(0, 4);
  if (!picked.length) return "";
  const row = x => {
    const tag = (x.tagline && (x.tagline[state.lang] || x.tagline.en)) || "";
    return `<a class="detail-partner-row" href="${esc(x.url)}"
      target="_blank" rel="sponsored nofollow noopener">
      <span><span class="partner-name">${esc(x.name)}</span>
      ${tag ? `<span class="partner-tag">${esc(tag)}</span>` : ""}</span>
      <span aria-hidden="true">↗</span></a>`;
  };
  return `<div class="detail-partners">
    <div class="detail-partners-title">${esc(t().partnerStores)}</div>
    ${picked.map(row).join("")}
    <p class="partner-note">${esc(t().partnerNote)}</p>
  </div>`;
}
let detailLastFocus = null;
function openDealDetail(url) {
  const deal = state.deals.find(d => d.url === url);
  if (!deal) return;
  state.detailUrl = url;
  const price = fmtPrice(deal);
  const label = taxonomyLabel(deal);
  const saved = state.saved.has(deal.url);
  $("detailContent").innerHTML = `
    <div class="detail-media media-${imageStyleOf(deal)}"${mediaBgAttr(deal)}>
      ${deal.image ? `<img ${imgAttrs(deal, true)}>` : ""}
    </div>
    <div class="detail-body">
      ${dealLabelHtml(deal)}
      ${label || deal.brand ? `<div class="detail-eyebrow">${esc([label, deal.brand].filter(Boolean).join(" · "))}</div>` : ""}
      <h2 class="detail-title" id="detailTitle" dir="${state.lang === "ar" ? "rtl" : "ltr"}">${esc(dealTitle(deal))}</h2>
      ${dealTitle(deal) !== deal.title
        ? `<p class="detail-original" dir="auto"><span>${esc(t().originalTitle)}:</span> ${esc(deal.title)}</p>` : ""}
      <div class="deal-price-row">
        ${price ? `<span class="deal-price${deal.discount_pct ? " discounted" : deal.partner ? " partner-price" : ""}">${esc(price)}</span>` : ""}
        ${oldPriceHtml(deal)}
        ${deal.discount_pct ? `<span class="detail-off">-${deal.discount_pct}%</span>` : ""}
        ${originalPrice(deal) ? `<span class="deal-approx">${esc(originalPrice(deal))}</span>` : ""}
      </div>
      ${isConverted(deal) ? `<p class="detail-note">${esc(t().approxNote)}</p>` : ""}
      <div class="deal-meta">${esc(deal.source)} · ${esc(countryLabel(deal))}${deal.published_at ? " · " + esc(timeAgo(deal.published_at)) : ""}${isNew(deal) ? ` · <span class="meta-new">● ${esc(t().newBadge)}</span>` : ""}</div>
      ${deal.excerpt ? `<p class="detail-excerpt" dir="auto">${esc(deal.excerpt)}</p>` : ""}
      <p class="detail-note">${esc(deal.partner ? t().partnerSourceNote : t().sourceNote)}</p>
      <a class="btn btn-dark deal-cta" href="${esc(dealLink(deal))}" target="_blank" rel="${deal.partner ? "sponsored nofollow noopener" : "noopener nofollow"}">${esc(ctaLabel(deal))}</a>
      ${detailPartnerHtml(deal)}
      <div class="detail-actions">
        <button type="button" class="mini-btn" data-save="${esc(deal.url)}" aria-pressed="${saved}">${saved ? "♥" : "♡"} ${esc(t().saveDeal)}</button>
        <button type="button" class="mini-btn" data-share="${esc(deal.url)}">${esc(t().share)}</button>
        ${outfitSlotFor(deal) ? `<button type="button" class="mini-btn" data-add-outfit="${esc(deal.url)}">${esc(t().addToOutfit)}</button>` : ""}
      </div>
    </div>`;
  const backdrop = $("detailBackdrop");
  if (backdrop.hidden) {
    detailLastFocus = document.activeElement;
    backdrop.hidden = false;
    document.body.classList.add("detail-open");
    $("detailClose").focus();
  }
}
function closeDealDetail() {
  state.detailUrl = null;
  $("detailBackdrop").hidden = true;
  document.body.classList.remove("detail-open");
  if (detailLastFocus && detailLastFocus.focus) detailLastFocus.focus();
  detailLastFocus = null;
}

const PAGE_SIZE = 24;
/* Known fashion/beauty/sports brands outrank generic marketplaces
   (Amazon/eBay) and no-brand deals in tie-breaks, without hiding
   them — departments never empty because of this. */
const GENERIC_BRANDS = new Set(["Amazon", "eBay", "MediaMarkt", "Saturn",
  "Currys", "Argos", "Fnac", "Darty", "Bol.com", "Coolblue", "IKEA",
  "Lidl", "Aldi"]);
function brandScore(deal) {
  if (!deal.brand) return 0;
  return GENERIC_BRANDS.has(deal.brand) ? 1 : 2;
}
function isKnownBrand(deal) { return brandScore(deal) === 2; }
/* Default ("Best deals") ranking: verified discount first, with a
   known-brand bonus so the first page leads with names visitors
   recognise (Adidas, Nike, Decathlon…) instead of random no-brand
   finds. The bonus only reorders deals inside the discounted group
   (and inside the no-discount group); a deal with no verified
   discount never jumps ahead of one with — in any view. */
const KNOWN_BRAND_BONUS = 30;
/* Country-first: when the visitor has selected a delivery country,
   deals from that country get a strong bonus in the default ranking
   so they lead the page (their store page is in their language and
   currency). It is a boost only — nothing is hidden or filtered,
   the rest of Europe follows on the same page, and the comparator
   still keeps every discounted deal above every non-discounted one.
   "Eurozone" matches any euro-area deal country. No country
   selected = ranking unchanged. */
const COUNTRY_BONUS = 50;
const EUROZONE_COUNTRIES = new Set(["DE","FR","ES","NL","AT","IT","BE",
  "IE","PT","FI","GR","LU","SK","SI","EE","LV","LT","HR","CY","MT"]);
function countryBoost(deal) {
  if (!state.country || !deal.country) return 0;
  if (state.country === "EU")
    return EUROZONE_COUNTRIES.has(deal.country) ? COUNTRY_BONUS : 0;
  return deal.country === state.country ? COUNTRY_BONUS : 0;
}
/* A deal counts as discounted only on evidence: a verified
   discount % from the source, or a clear old price above the new
   price. Anything else is a plain price, however famous the brand. */
function hasVerifiedDiscount(deal) {
  return (deal.discount_pct || 0) > 0 ||
    (deal.old_price != null && deal.price != null &&
     deal.old_price > deal.price);
}
/* Ranking-only %: the stated % when present, otherwise derived
   from the two stated prices. Never shown to visitors. */
function effectiveDiscountPct(deal) {
  if ((deal.discount_pct || 0) > 0) return deal.discount_pct;
  if (deal.old_price != null && deal.price != null &&
      deal.old_price > deal.price && deal.old_price > 0)
    return Math.round((1 - deal.price / deal.old_price) * 100);
  return 0;
}
function dealRankScore(deal) {
  return effectiveDiscountPct(deal) +
    (isKnownBrand(deal) ? KNOWN_BRAND_BONUS : 0) +
    countryBoost(deal);
}
/* "Best deals" order for every view (homepage, departments,
   brand filter): discounted deals first as a group, plain-price
   deals after. Known-brand and country boosts, and curation,
   only reorder inside each group — they can never lift a
   no-discount deal above a discounted one. */
function bestDealsCompare(a, b) {
  /* Verified-discount deals first as a group. Partner products
     carry no verified discount, so on their own they would sink
     below every discounted deal; interleavePartner() below mixes
     them through the list instead of blocking them at the front
     (Aso, 2026-12-22: all brands mixed together). The footer
     trust line states this placement openly. */
  return (hasVerifiedDiscount(b) ? 1 : 0) - (hasVerifiedDiscount(a) ? 1 : 0) ||
    (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
    dealRankScore(b) - dealRankScore(a) ||
    effectiveDiscountPct(b) - effectiveDiscountPct(a) ||
    (b.old_price ? 1 : 0) - (a.old_price ? 1 : 0) ||
    brandScore(b) - brandScore(a) ||
    (b.heat || 0) - (a.heat || 0) ||
    (b.published_at || "").localeCompare(a.published_at || "");
}
/* Homepage rotation: quality still decides the pool and most of
   the score (verified discount, known brand, selected country),
   while recency and a deterministic per-visit jitter change which
   strong deals lead. The same seed is used for the whole visit. */
function seededUnit(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function recencyBoost(deal) {
  if (!deal.published_at) return 0;
  const ageMs = Date.now() - new Date(deal.published_at).getTime();
  if (isNaN(ageMs)) return 0;
  if (ageMs <= 24 * 3600 * 1000) return 18;
  if (ageMs <= 72 * 3600 * 1000) return 10;
  if (ageMs <= 7 * 24 * 3600 * 1000) return 4;
  return 0;
}
function rotationScore(deal, salt) {
  return dealRankScore(deal) + recencyBoost(deal) +
    (deal.featured ? 20 : 0) + (deal.old_price ? 4 : 0) +
    seededUnit(state.homeSeed + ":" + salt + ":" +
      (deal.id || deal.url || deal.title || "")) * 58;
}
function rotatedDeals(list, salt) {
  return list.slice().sort((a, b) =>
    rotationScore(b, salt) - rotationScore(a, salt) ||
    bestDealsCompare(a, b));
}
function isUnfilteredHomepage() {
  return state.department === "all" && state.subcategory === "all" &&
    state.brand === "all" && !state.query && state.minDiscount === 0 &&
    state.quick === "all" && state.tab === "best" &&
    state.region === "all" && state.sort === "discount";
}
/* Rotate only inside the top 60 discounted deals. Remaining
   discounted deals and then plain-price deals keep the stable
   best-deals order, so pagination still reaches every deal and
   no plain-price deal can jump into the discounted group. */
/* Mix partner products through the community deals: one partner
   card after every two community cards (8 of the first 24).
   Partner stays prominent on every page without a one-brand block
   at the front. Leftover partner products follow at the end, so
   pagination still reaches everything. */
/* Partner slots rotate store-by-store, so one partner store
   (e.g. the only one stating old prices) cannot fill the whole
   first page: Allegra K, ChicMe, Symbol, jewellery, glasses... */
function mixPartnerStores(partner) {
  const queues = new Map();
  partner.forEach(d => {
    const key = d.store || d.source || d.brand || "";
    if (!queues.has(key)) queues.set(key, []);
    queues.get(key).push(d);
  });
  const out = [];
  let progressed = true;
  while (progressed) {
    progressed = false;
    queues.forEach(q => {
      if (q.length) { out.push(q.shift()); progressed = true; }
    });
  }
  return out;
}
function interleavePartner(partner, rest) {
  if (!partner.length || !rest.length) return [...rest, ...partner];
  const out = [];
  let p = 0, sincePartner = 0, gap = 2;
  rest.forEach(d => {
    out.push(d);
    if (++sincePartner >= gap && p < partner.length) {
      out.push(partner[p++]);
      sincePartner = 0;
      gap = 2;
    }
  });
  while (p < partner.length) out.push(partner[p++]);
  return out;
}

/* Varied image rhythm: clean white-background product photos
   alternate with model/scene photos so the grid looks mixed and
   alive instead of one long white block. Community image corners
   are sampled in the browser (their CDNs allow it) and cached;
   partner stores use their known photo style. Unknown images keep
   their place. Reordering only pulls a deal forward a few places,
   so strong deals still lead and nothing is hidden. */
/* Seed verdicts for the current catalogue (classified offline
   2026-12-28) so even a first visit opens clean before the
   in-browser scan runs; new images are classified live. */
const IMAGE_STYLE_SEED = {"https://dtc-a.uxsight.com/photo_new/20251114/g/ux_a25111400ux1028_ux_g03.jpg":["studio","#c0ac98"],"https://dtc-a.uxsight.com/photo_new/20250529/d/ux_a25052900ux3057_ux_d03.jpg":["studio","#dcdbe4"],"https://dtc-a.uxsight.com/photo_new/20230728/d/ux_a23072800ux0272_ux_d03.jpg":["scene","#9f9fa9"],"https://dtc-a.uxsight.com/dtc/product/20240423/a24042300ux0831_d008.jpg":["studio","#edebee"],"https://dtc-a.uxsight.com/photo_new/20241024/g/ux_a24102400ux2149_ux_g03.jpg":["studio","#d2cfcb"],"https://dtc-a.uxsight.com/photo_new/20261012/d/ux_a26101200ux1975_ux_d01.jpg":["studio","#c1b4ae"],"https://dtc-a.uxsight.com/photo_new/20260825/d/ux_a26082500ux1160_ux_d03.jpg":["scene","#bbbab9"],"https://dtc-a.uxsight.com/photo_new/20220422/d/ux_a22042200ux0642_ux_d02.jpg":["studio","#eeeae7"],"https://dtc-a.uxsight.com/photo_new/20250724/d/ux_a25072400ux0467_ux_d01.jpg":["scene","#b6a69d"],"https://dtc-a.uxsight.com/photo_new/20230912/d/ux_a23091200ux1156_ux_d03.jpg":["studio","#efece9"],"https://dtc-a.uxsight.com/photo_new/20240612/d/ux_a24061200ux1440_ux_d01.jpg":["studio","#ccc8d6"],"https://dtc-a.uxsight.com/photo_new/20250307/d/ux_a25030700ux2663_ux_d02.jpg":["studio","#d0cdc8"],"https://dtc-a.uxsight.com/photo_new/20260710/d/ux_a26071000ux1377_ux_d01.jpg":["studio","#b8ab9f"],"https://dtc-a.uxsight.com/photo_new/20250224/d/ux_a25022400ux3067_ux_d03.jpg":["scene","#af9783"],"https://dtc-a.uxsight.com/photo_new/20241218/d/ux_a24121800ux3357_ux_d01.jpg":["scene","#645958"],"https://dtc-a.uxsight.com/photo_new/20250929/d/ux_a25092900ux0409_ux_d02.jpg":["scene","#b8b7b9"],"https://dtc-a.uxsight.com/photo_new/20260904/g/ux_a26090400ux2144_ux_g03.jpg":["studio","#5a4f49"],"https://dtc-a.uxsight.com/photo_new/20230302/g/ux_a23030200ux0792_ux_g03.jpg":["studio","#ffffff"],"https://dtc-a.uxsight.com/dtc/product/20230907/a23090700ux0274_d008.jpg":["studio","#f4f4f4"],"https://dtc-a.uxsight.com/photo_new/20251126/d/ux_a25112600ux1105_ux_d01.jpg":["studio","#bab9ba"],"https://dtc-a.uxsight.com/photo_new/20250325/g/ux_a25032500ux2339_ux_g03.jpg":["studio","#dee0e1"],"https://dtc-a.uxsight.com/photo_new/20260129/g/ux_a26012900ux1151_ux_g03.jpg":["scene","#9a755f"],"https://dtc-a.uxsight.com/photo_new/20250225/g/ux_a25022500ux1777_ux_g03.jpg":["studio","#d9d4d6"],"https://dtc-a.uxsight.com/photo_new/20241225/g/ux_a24122500ux1136_ux_g03.jpg":["scene","#a18b6e"],"https://dtc-a.uxsight.com/dtc/product/20240412/a24041200ux0490_d008.jpg":["studio","#f5f5f5"],"https://dtc-a.uxsight.com/photo_new/20260123/d/ux_a26012300ux0063_ux_d01.jpg":["scene","#b6b3af"],"https://dtc-a.uxsight.com/photo_new/20260409/d/ux_a26040900ux1027_ux_d03.jpg":["studio","#dfd4d1"],"https://dtc-a.uxsight.com/photo_new/20241119/d/ux_a24111900ux0638_ux_d01.jpg":["studio","#e7e3e0"],"https://dtc-a.uxsight.com/photo_new/20230512/d/ux_a23051200ux0520_ux_d01.jpg":["studio","#efd6c3"],"https://dtc-a.uxsight.com/photo_new/20251003/d/ux_a25100300ux0037_ux_d03.jpg":["studio","#ebe4ed"],"https://dtc-a.uxsight.com/photo_new/20241115/d/ux_a24111500ux1215_ux_d01.jpg":["scene","#948a81"],"https://dtc-a.uxsight.com/photo_new/20251017/d/ux_a25101700ux1505_ux_d01.jpg":["scene","#b6b8b8"],"https://dtc-a.uxsight.com/photo_new/20250822/d/ux_a25082200ux0902_ux_d02.jpg":["scene","#b8b1ad"],"https://dtc-a.uxsight.com/photo_new/20230407/d/ux_a23040700ux0249_ux_d01.jpg":["studio","#f7f6f8"],"https://dtc-a.uxsight.com/photo_new/20251112/d/ux_a25111200ux1170_ux_d02.jpg":["scene","#aba6a0"],"https://dtc-a.uxsight.com/dtc/product/20160718/a16071800ux0132_d008.jpg":["scene","#e8e1db"],"https://dtc-a.uxsight.com/photo_new/20241121/d/ux_a24112100ux2741_ux_d01.jpg":["studio","#b2b3b4"],"https://dtc-a.uxsight.com/photo_new/20260710/d/ux_a26071000ux1386_ux_d01.jpg":["studio","#b3a59b"],"https://dtc-a.uxsight.com/photo_new/20260603/g/ux_a26060300ux1120_ux_g03.jpg":["scene","#927765"],"https://dtc-a.uxsight.com/photo_new/20260325/d/ux_a26032500ux0355_ux_d03.jpg":["scene","#9b938a"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1f7y4f7o8O1b4e2n5e5o0C9z6s.jpg?v=1794451649":["scene","#8d8981"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/wr.jpg?v=1794191610":["scene","#434241"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1R7d2m5F57290W7j4t1M272E8J.jpg?v=1762744661":["scene","#c5c5cc"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/42e78b1dc0e8d98b74897a7dd81df23e_11e5dd03-6ff0-4948-8f6c-117e63dfb9f3.jpg?v=1795226700":["scene","#b2a69b"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1E7x3g5n6w3e755x395g5j1b0w.jpg?v=1796198783":["scene","#c0bebb"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1g7O9X264d8l4C646w6P931B9I.jpg?v=1796285465":["scene","#7e7a7a"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1H6M9F6W6q7P5D1t422J96387w.jpg?v=1793450080":["scene","#c9c3ab"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/2_6bb55c19-056d-49ae-afec-66fa79c91adf.jpg?v=1795660428":["studio","#c1c1c5"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1X7C8f6T6a9Z614w0k3u7g6d3Q.jpg?v=1787880650":["studio","#908882"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1n7T9Q1b4s4U0e9v0i8Q2I7O1J.jpg?v=1793449863":["scene","#99968e"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1T7a6b7J9T3u8W8l159Q7f658x.jpg?v=1794535948":["scene","#afada9"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1N7u972l6x3B9T0i836F063T6U.jpg?v=1793780441":["studio","#c8c2bd"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1D7Q696o1x141g1c0C798d6H3I.jpg?v=1795147404":["studio","#bcb5ac"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1A7R7K9N7P792c4a7N5g5D7c6K.jpg?v=1794277833":["studio","#b7b9be"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1W7A9n6Z1s1e9m9T7D4m8G0C3S.jpg?v=1796293718":["scene","#807475"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/12792O4M3o8L2H0z3I6P2R2U5a.jpg?v=1795157820":["scene","#aaa9a9"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1a7g9s7L5x912A0Z170Q01553r.jpg?v=1798017211":["scene","#acb5c7"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1u789v4n3X6H6h8V3u0K8T0E1V.jpg?v=1794986425":["scene","#d2cece"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1G7h8X6O3q268I2d5k1R2V8l6f.jpg?v=1787709334":["scene","#988d84"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1I715b8z6X0m4C1S8G3u9s2U3y.jpg?v=1793845548":["scene","#959392"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1f7K494H3k4e0y9P2u6s0D2a7f.jpg?v=1795151535":["scene","#cea28f"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/42e78b1dc0e8d98b74897a7dd81df23e_f3b3be85-8e78-4d89-b90b-b3ebebc60719.jpg?v=1783072933":["scene","#675758"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/6391ace427ade714b70fb966024ae804_746ffb3c-6c66-4571-9340-a0b2651de35c.jpg?v=1779355413":["scene","#cfc8ce"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/LZR20202A3_4.jpg?v=1796955252":["scene","#827660"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1n7M8U7T9T0g0k8K472u5j6E41.jpg?v=1797668089":["scene","#cec6bf"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1G7A9Q2D5Q5s2v6b8l2N0Q1u8I.jpg?v=1794195574":["scene","#eeeeee"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1_175715ef-c604-4305-a4ce-0b754432f627.jpg?v=1779699360":["studio","#827374"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1A7w8o3G7g6G4A1m4V4z673r0W.jpg?v=1794451546":["scene","#ad9a87"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1i7j758n3L2L074t0x3P725k1C.jpg?v=1778727552":["scene","#6e7f92"],"https://cdn.shopify.com/s/files/1/0748/9457/3625/files/Y9RO__EMUSMFWV3XWX7C.jpg?v=1760003207":["scene","#c1c2c6"],"https://www.italojewelry.com/media/catalog/product/c/0/c00601205-1.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/2/4/242565-1.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/2/6/261010_1.jpg":["studio","#fcfcfb"],"https://www.italojewelry.com/media/catalog/product/2/8/281002-1.jpg":["studio","#fcfcfc"],"https://www.italojewelry.com/media/catalog/product/1/_/1_4_1.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/w/b/wb7046-1.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/2/9/291502-1.jpg":["studio","#fafafa"],"https://www.italojewelry.com/media/catalog/product/2/4/242063-silver.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/1/_/1_168.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/1/_/1_285_1.jpg":["studio","#fbfbfb"],"https://www.italojewelry.com/media/catalog/product/1/_/1_6_5.jpg":["clean","#ffffff"],"https://www.italojewelry.com/media/catalog/product/w/b/wb7003-1.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/200872/C3_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/400178/C2_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/100373/C3_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/200676/C2_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/J00326/sliver_0.jpg":["clean","#fefefe"],"https://www.glasseslit.com/Public/img/products/200969/C3_0.jpg":["studio","#ffffff"],"https://www.glasseslit.com/Public/img/products/400237/C2_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/100143/C2_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/B00428/C64_0.jpg":["clean","#fefefe"],"https://www.glasseslit.com/Public/img/products/B00811/C1_0.jpg":["clean","#fefefe"],"https://www.glasseslit.com/Public/img/products/200901/C2_0.jpg":["clean","#ffffff"],"https://www.glasseslit.com/Public/img/products/100285/pink_0.jpg":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/pHBn8/3494208_1/re/768x768/qt/80/3494208_1.jpg":["clean","#fefefe"],"https://static.pepper.com/threads/raw/GGZFn/433948_1/re/768x768/qt/80/433948_1.jpg":["scene","#d8bec8"],"https://static.pepper.pl/threads/raw/fSGIr/1422905_1/re/768x768/qt/80/1422905_1.jpg":["scene","#f6f6f6"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23098371.thumb":["scene","#e0e0e0"],"https://images.hotukdeals.com/threads/raw/IOMYW/5075885_1/re/768x768/qt/80/5075885_1.jpg":["studio","#fefefe"],"https://static.chollometro.com/threads/raw/jPXeL/2133650_1/re/768x768/qt/80/2133650_1.jpg":["studio","#fcfcfb"],"https://static-pepper.dealabs.com/threads/raw/nRvs8/3494177_1/re/768x768/qt/80/3494177_1.jpg":["scene","#d9dadb"],"https://images.hotukdeals.com/threads/raw/dsm4M/5075880_1/re/768x768/qt/80/5075880_1.jpg":["scene","#c7cccb"],"https://static-pepper.dealabs.com/threads/raw/XmxDw/3494185_1/re/768x768/qt/80/3494185_1.jpg":["studio","#f3f4f3"],"https://static.mydealz.de/threads/raw/5cvvp/2902823_1/re/768x768/qt/80/2902823_1.jpg":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/KZq6m/2902772_1/re/768x768/qt/80/2902772_1.jpg":["studio","#85addb"],"https://static.pepper.pl/threads/raw/qbkdm/1422896_1/re/768x768/qt/80/1422896_1.jpg":["scene","#8b8982"],"https://static-pepper.dealabs.com/threads/raw/b6swC/3494178_1/re/768x768/qt/80/3494178_1.jpg":["scene","#e3e5e4"],"https://static.mydealz.de/threads/raw/nD8if/2902814_1/re/768x768/qt/80/2902814_1.jpg":["scene","#e6e6e7"],"https://images.hotukdeals.com/threads/raw/Qzxtc/5075866_1/re/768x768/qt/80/5075866_1.jpg":["studio","#e0e1e1"],"https://images.hotukdeals.com/threads/raw/laX9x/5075864_1/re/768x768/qt/80/5075864_1.jpg":["scene","#eedacc"],"https://images.hotukdeals.com/threads/raw/uXhGG/5075863_1/re/768x768/qt/80/5075863_1.jpg":["scene","#d7dad9"],"https://images.hotukdeals.com/threads/raw/nt0kA/5075611_1/re/768x768/qt/80/5075611_1.jpg":["studio","#d8d5cb"],"https://static.chollometro.com/threads/raw/t9Qip/2133467_1/re/768x768/qt/80/2133467_1.jpg":["studio","#c1beb9"],"https://static-pepper.dealabs.com/threads/raw/siXRF/3494051_1/re/768x768/qt/80/3494051_1.jpg":["scene","#8e6c4f"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23097558.thumb":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/Hcd6k/3493844_1/re/768x768/qt/80/3493844_1.jpg":["studio","#ffffff"],"https://static.pepper.pl/threads/raw/cM0EY/1422859_1/re/768x768/qt/80/1422859_1.jpg":["scene","#969595"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23097270.thumb":["studio","#f9f9f9"],"https://static.mydealz.de/threads/raw/s80Tl/2859712_1/re/768x768/qt/80/2859712_1.jpg":["studio","#fafafa"],"https://images.hotukdeals.com/threads/raw/2uUZ6/5075829_1/re/768x768/qt/80/5075829_1.jpg":["scene","#f0eeee"],"https://static.mydealz.de/threads/raw/gmWy6/2902764_1/re/768x768/qt/80/2902764_1.jpg":["scene","#7d5a4d"],"https://images.hotukdeals.com/threads/raw/fQYWi/5075804_1/re/768x768/qt/80/5075804_1.jpg":["scene","#707059"],"https://static.preisjaeger.at/threads/raw/n8Qi4/374981_1/re/768x768/qt/80/374981_1.jpg":["studio","#fefefe"],"https://static.pepper.pl/threads/raw/UAcgd/1422834_1/re/768x768/qt/80/1422834_1.jpg":["studio","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/L3m7t/3494089_1/re/768x768/qt/80/3494089_1.jpg":["clean","#fefefe"],"https://images.hotukdeals.com/threads/raw/KpZcx/5075753_1/re/768x768/qt/80/5075753_1.jpg":["scene","#dedcca"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23096037.thumb":["studio","#ffffff"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23095965.thumb":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/3/5/6/1/9/1/6/5/600x600/23095614.thumb":["scene","#dbdedf"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23094795.thumb":["clean","#ffffff"],"https://static.pepper.com/threads/raw/l2QSy/433913_1/re/768x768/qt/80/433913_1.jpg":["scene","#dcd1ca"],"https://images.hotukdeals.com/threads/raw/6Ymti/5075726_1/re/768x768/qt/80/5075726_1.jpg":["scene","#543f30"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23094294.thumb":["studio","#fdfdfd"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23094267.thumb":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/f4vmS/5075709_1/re/768x768/qt/80/5075709_1.jpg":["scene","#b4b3b4"],"https://images.hotukdeals.com/threads/raw/aM7tn/5075703_1/re/768x768/qt/80/5075703_1.jpg":["scene","#bdbbb9"],"https://images.hotukdeals.com/threads/raw/mnYw4/5075700_1/re/768x768/qt/80/5075700_1.jpg":["scene","#e6e5e2"],"https://images.hotukdeals.com/threads/raw/aAnQx/5075694_1/re/768x768/qt/80/5075694_1.jpg":["scene","#dfdede"],"https://images.hotukdeals.com/threads/raw/7vm8D/5075688_1/re/768x768/qt/80/5075688_1.jpg":["scene","#aeaaa6"],"https://static.slickdealscdn.com/attachment/2/3/8/5/4/6/4/0/600x600/23093868.thumb":["scene","#8c9f9d"],"https://static.mydealz.de/threads/raw/eEutu/2902717_1/re/768x768/qt/80/2902717_1.jpg":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/T2sAD/3494024_1/re/768x768/qt/80/3494024_1.jpg":["clean","#ffffff"],"https://static.pepper.pl/threads/raw/zqrWF/1422759_1/re/768x768/qt/80/1422759_1.jpg":["scene","#f4f4f4"],"https://images.hotukdeals.com/threads/raw/lMOH7/5075671_1/re/768x768/qt/80/5075671_1.jpg":["clean","#ffffff"],"https://static.pepper.pl/threads/raw/0Lx35/1422750_1/re/768x768/qt/80/1422750_1.jpg":["scene","#eae7e3"],"https://images.hotukdeals.com/threads/raw/g4yJ1/5075642_1/re/768x768/qt/80/5075642_1.jpg":["studio","#fdfdfd"],"https://images.hotukdeals.com/threads/raw/OXbrb/5075640_1/re/768x768/qt/80/5075640_1.jpg":["scene","#dad3cf"],"https://static.mydealz.de/threads/raw/HuY7t/2902675_1/re/768x768/qt/80/2902675_1.jpg":["scene","#af948c"],"https://static.mydealz.de/threads/raw/GJ64A/2902671_1/re/768x768/qt/80/2902671_1.jpg":["scene","#969393"],"https://static-pepper.dealabs.com/threads/raw/AsCXe/3493966_1/re/768x768/qt/80/3493966_1.jpg":["studio","#f0f0f0"],"https://images.hotukdeals.com/threads/raw/x5L5F/5075628_1/re/768x768/qt/80/5075628_1.jpg":["studio","#f3f4f4"],"https://images.hotukdeals.com/threads/raw/UpmP8/5075623_1/re/768x768/qt/80/5075623_1.jpg":["studio","#fdfdfd"],"https://static.slickdealscdn.com/attachment/3/0/3/6/3/4/6/600x600/23094660.thumb":["studio","#ffffff"],"https://static.mydealz.de/threads/raw/LBjAY/2902644_1/re/768x768/qt/80/2902644_1.jpg":["scene","#49413a"],"https://static.pepper.pl/threads/raw/hhAO4/1422699_1/re/768x768/qt/80/1422699_1.jpg":["scene","#e1e1e1"],"https://static-pepper.dealabs.com/threads/raw/92vCm/3493929_1/re/768x768/qt/80/3493929_1.jpg":["studio","#f2f2f2"],"https://static.pepper.pl/threads/raw/aQtiA/1422695_1/re/768x768/qt/80/1422695_1.jpg":["studio","#ffffff"],"https://static.pepper.pl/threads/raw/w0g2m/1422684_1/re/768x768/qt/80/1422684_1.jpg":["studio","#fefefe"],"https://static.pepper.pl/threads/raw/VwuMB/1422682_1/re/768x768/qt/80/1422682_1.jpg":["studio","#fefefe"],"https://static.mydealz.de/threads/raw/n8juV/2902624_1/re/768x768/qt/80/2902624_1.jpg":["scene","#886f5c"],"https://static.pepper.pl/threads/raw/pyX9F/1422666_1/re/768x768/qt/80/1422666_1.jpg":["scene","#d7d7d7"],"https://static.mydealz.de/threads/raw/3iCvI/2902596_1/re/768x768/qt/80/2902596_1.jpg":["studio","#fafafa"],"https://static.pepper.pl/threads/raw/ZXvMS/1422657_1/re/768x768/qt/80/1422657_1.jpg":["scene","#f7ecef"],"https://static-pepper.dealabs.com/threads/raw/06gDF/3493864_1/re/768x768/qt/80/3493864_1.jpg":["scene","#dad6d6"],"https://static.pepper.pl/threads/raw/eSpMU/1422632_1/re/768x768/qt/80/1422632_1.jpg":["scene","#dcdfe3"],"https://static.pepper.pl/threads/raw/ZazBV/1422627_1/re/768x768/qt/80/1422627_1.jpg":["scene","#e7e7e7"],"https://static.slickdealscdn.com/attachment/2/3/7/7/3/4/6/2/600x600/23091183.thumb":["studio","#f6f6f6"],"https://static.slickdealscdn.com/attachment/2/3/7/7/3/4/6/2/600x600/23091156.thumb":["clean","#fefefe"],"https://static.mydealz.de/threads/raw/KNVZ9/2902567_1/re/768x768/qt/80/2902567_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/XgPZa/5075502_1/re/768x768/qt/80/5075502_1.jpg":["scene","#c2c3c2"],"https://images.hotukdeals.com/threads/raw/Y5D10/5075500_1/re/768x768/qt/80/5075500_1.jpg":["studio","#f3f3f3"],"https://static.pepper.pl/threads/raw/PbsHZ/1422609_1/re/768x768/qt/80/1422609_1.jpg":["scene","#dbd1d1"],"https://static.pepper.pl/threads/raw/BbEsH/1422601_1/re/768x768/qt/80/1422601_1.jpg":["studio","#fefefe"],"https://static.mydealz.de/threads/raw/FCbtd/2902520_1/re/768x768/qt/80/2902520_1.jpg":["scene","#c1c0ba"],"https://images.hotukdeals.com/threads/raw/OrJGz/5075432_1/re/768x768/qt/80/5075432_1.jpg":["clean","#fefefe"],"https://static.mydealz.de/threads/raw/WXqrZ/2902491_1/re/768x768/qt/80/2902491_1.jpg":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/5dTJq/2902486_1/re/768x768/qt/80/2902486_1.jpg":["scene","#dad9da"],"https://images.hotukdeals.com/threads/raw/pV6yr/5075405_1/re/768x768/qt/80/5075405_1.jpg":["scene","#83828e"],"https://static.mydealz.de/merchants/raw/avatar/541_3/re/768x768/qt/80/541_3.jpg":["studio","#3844be"],"https://static.pepper.pl/threads/raw/gNNc3/1422486_1/re/768x768/qt/80/1422486_1.jpg":["scene","#346174"],"https://images.hotukdeals.com/threads/raw/ZMjJR/5075390_1/re/768x768/qt/80/5075390_1.jpg":["scene","#f9f9f9"],"https://images.hotukdeals.com/threads/raw/b1bMA/5075375_1/re/768x768/qt/80/5075375_1.jpg":["scene","#947e22"],"https://static-pepper.dealabs.com/threads/raw/8FGOX/3493733_1/re/768x768/qt/80/3493733_1.jpg":["studio","#eeeeee"],"https://images.hotukdeals.com/threads/raw/bOIV3/5075372_1/re/768x768/qt/80/5075372_1.jpg":["scene","#784e32"],"https://static.mydealz.de/threads/raw/okzuf/2902442_1/re/768x768/qt/80/2902442_1.jpg":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/vX7El/3493710_1/re/768x768/qt/80/3493710_1.jpg":["studio","#f1f1f1"],"https://static-pepper.dealabs.com/threads/raw/ouxdo/3493696_1/re/768x768/qt/80/3493696_1.jpg":["studio","#f9f9fa"],"https://static.mydealz.de/threads/raw/4Bg9R/2902395_1/re/768x768/qt/80/2902395_1.jpg":["scene","#7b7c81"],"https://static.mydealz.de/threads/raw/wYI4B/2902381_1/re/768x768/qt/80/2902381_1.jpg":["scene","#e2e1e2"],"https://static.pepper.pl/threads/raw/g2VYu/1422391_1/re/768x768/qt/80/1422391_1.jpg":["studio","#fefefe"],"https://images.hotukdeals.com/threads/raw/sLYoE/5075244_1/re/768x768/qt/80/5075244_1.jpg":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/W8zCe/2902357_1/re/768x768/qt/80/2902357_1.jpg":["scene","#b3b7bc"],"https://images.hotukdeals.com/threads/raw/bmbEi/5075241_1/re/768x768/qt/80/5075241_1.jpg":["studio","#fdfdfd"],"https://images.hotukdeals.com/threads/raw/FFZ9r/5075238_1/re/768x768/qt/80/5075238_1.jpg":["clean","#fefefe"],"https://static.mydealz.de/threads/raw/ikcOO/2902329_1/re/768x768/qt/80/2902329_1.jpg":["scene","#acb3ba"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23087952.thumb":["studio","#f0f0ee"],"https://images.hotukdeals.com/threads/raw/uFi7d/5075176_1/re/768x768/qt/80/5075176_1.jpg":["studio","#babab8"],"https://static.slickdealscdn.com/attachment/2/7/3/2/8/0/9/4/600x600/23087031.thumb":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/ATrhX/5075154_1/re/768x768/qt/80/5075154_1.jpg":["clean","#fdfdfd"],"https://static.preisjaeger.at/threads/raw/CJKUG/374954_1/re/768x768/qt/80/374954_1.jpg":["scene","#aa9e9d"],"https://static.slickdealscdn.com/attachment/1/7/4/4/2/6/0/600x600/23086752.thumb":["studio","#ffffff"],"https://images.hotukdeals.com/threads/raw/AnRwF/5075149_1/re/768x768/qt/80/5075149_1.jpg":["studio","#e2e4eb"],"https://static.slickdealscdn.com/attachment/3/0/4/6/9/6/600x600/23086149.thumb":["studio","#ffffff"],"https://images.hotukdeals.com/threads/raw/LWJ3X/5075101_1/re/768x768/qt/80/5075101_1.jpg":["scene","#7e3c46"],"https://images.hotukdeals.com/threads/raw/VV3qB/5075096_1/re/768x768/qt/80/5075096_1.jpg":["clean","#fefefe"],"https://images.hotukdeals.com/threads/raw/vWm8v/5075095_1/re/768x768/qt/80/5075095_1.jpg":["studio","#f7f7f7"],"https://static-pepper.dealabs.com/threads/raw/ICT7I/3493542_1/re/768x768/qt/80/3493542_1.jpg":["scene","#a4a5a4"],"https://static.mydealz.de/threads/raw/dIixA/2902282_1/re/768x768/qt/80/2902282_1.jpg":["scene","#d9d4cd"],"https://static.mydealz.de/threads/raw/CUP3Q/2902274_1/re/768x768/qt/80/2902274_1.jpg":["scene","#b1b1b2"],"https://images.hotukdeals.com/threads/raw/xeGEt/5075014_1/re/768x768/qt/80/5075014_1.jpg":["scene","#dedbd9"],"https://static.slickdealscdn.com/attachment/6/7/9/8/5/600x600/23084487.thumb":["scene","#f9f9f9"],"https://images.hotukdeals.com/threads/raw/M9sGa/5074983_1/re/768x768/qt/80/5074983_1.jpg":["studio","#eeeeee"],"https://static.mydealz.de/threads/raw/HpC8p/2902235_1/re/768x768/qt/80/2902235_1.jpg":["studio","#fefefe"],"https://static.mydealz.de/threads/raw/fcqZO/2902212_1/re/768x768/qt/80/2902212_1.jpg":["scene","#a08d7b"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23083926.thumb":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/FtuLJ/5074874_1/re/768x768/qt/80/5074874_1.jpg":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/3/1/5/8/8/9/6/3/600x600/23083701.thumb":["studio","#fafafa"],"https://images.hotukdeals.com/threads/raw/uppFi/5074853_1/re/768x768/qt/80/5074853_1.jpg":["studio","#ededed"],"https://images.hotukdeals.com/threads/raw/BCQCb/5074823_1/re/768x768/qt/80/5074823_1.jpg":["scene","#b8b8b8"],"https://images.hotukdeals.com/threads/raw/Ywa1v/5074802_1/re/768x768/qt/80/5074802_1.jpg":["scene","#dce0e5"],"https://static.slickdealscdn.com/attachment/8/6/7/1/9/600x600/23082441.thumb":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/XecyM/5074744_1/re/768x768/qt/80/5074744_1.jpg":["studio","#fdfafb"],"https://images.hotukdeals.com/threads/raw/6PhgI/5074688_1/re/768x768/qt/80/5074688_1.jpg":["scene","#efd7da"],"https://images.hotukdeals.com/threads/raw/XRSZy/5074664_1/re/768x768/qt/80/5074664_1.jpg":["clean","#fefefe"],"https://images.hotukdeals.com/threads/raw/a8ADx/5074599_1/re/768x768/qt/80/5074599_1.jpg":["scene","#b1afab"],"https://images.hotukdeals.com/threads/raw/TOVgp/5074595_1/re/768x768/qt/80/5074595_1.jpg":["scene","#ab9c94"],"https://images.hotukdeals.com/threads/raw/A2xAE/5074541_1/re/768x768/qt/80/5074541_1.jpg":["scene","#243c59"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23081991.thumb":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/rUCoI/2901976_1/re/768x768/qt/80/2901976_1.jpg":["scene","#a08d7b"],"https://images.hotukdeals.com/threads/raw/RFV5Q/5074407_1/re/768x768/qt/80/5074407_1.jpg":["scene","#e8e9e8"],"https://images.hotukdeals.com/threads/raw/t1u9V/5074378_1/re/768x768/qt/80/5074378_1.jpg":["scene","#f6ece1"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23080608.thumb":["studio","#f0f0ee"],"https://images.hotukdeals.com/threads/raw/SVr99/5074331_1/re/768x768/qt/80/5074331_1.jpg":["studio","#ededed"],"https://images.hotukdeals.com/threads/raw/hsZQc/5074288_1/re/768x768/qt/80/5074288_1.jpg":["scene","#f2d9d9"],"https://static.slickdealscdn.com/attachment/1/1/4/9/0/0/1/2/600x600/23078478.thumb":["scene","#e3e3e3"],"https://images.hotukdeals.com/threads/raw/4fxhV/5074277_1/re/768x768/qt/80/5074277_1.jpg":["clean","#fefefe"],"https://images.hotukdeals.com/threads/raw/vcKz2/5074231_1/re/768x768/qt/80/5074231_1.jpg":["studio","#f5f5f5"],"https://static.pepper.com/threads/raw/cLvgI/433774_1/re/768x768/qt/80/433774_1.jpg":["scene","#f3f2f2"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23077401.thumb":["studio","#f0f0ee"],"https://images.hotukdeals.com/threads/raw/tL9ex/5074153_1/re/768x768/qt/80/5074153_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/CoFz0/5074036_1/re/768x768/qt/80/5074036_1.jpg":["studio","#e1e2e0"],"https://images.hotukdeals.com/threads/raw/83czJ/5073988_1/re/768x768/qt/80/5073988_1.jpg":["studio","#fcfcfc"],"https://images.hotukdeals.com/threads/raw/CLHsn/5073987_1/re/768x768/qt/80/5073987_1.jpg":["studio","#fafafb"],"https://static.pepper.com/threads/raw/t9xsi/433742_1/re/768x768/qt/80/433742_1.jpg":["scene","#e8dbd1"],"https://static.mydealz.de/threads/raw/TZOpT/2901588_1/re/768x768/qt/80/2901588_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/2Bd2h/5073948_1/re/768x768/qt/80/5073948_1.jpg":["scene","#394a3c"],"https://static.pepper.pl/threads/raw/4ACtd/1421587_1/re/768x768/qt/80/1421587_1.jpg":["studio","#eff3f7"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23068683.thumb":["studio","#f0f0ee"],"https://static.slickdealscdn.com/attachment/4/2/8/1/6/600x600/23070039.thumb":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/3/5/6/4/5/1/8/7/600x600/23068008.thumb":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/3/4/6/9/8/5/5/0/600x600/23067252.thumb":["studio","#f6f6f5"],"https://static.slickdealscdn.com/attachment/2/3/4/4/9/600x600/23064471.thumb":["studio","#ffffff"],"https://static.mydealz.de/threads/raw/EEDrk/2901288_1/re/768x768/qt/80/2901288_1.jpg":["studio","#f9fafa"],"https://images.hotukdeals.com/threads/raw/GtgGl/5073439_1/re/768x768/qt/80/5073439_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/ouhVy/5073285_1/re/768x768/qt/80/5073285_1.jpg":["scene","#d1c6c5"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23060823.thumb":["clean","#ffffff"],"https://static.pepper.com/threads/raw/7n8DM/433620_1/re/768x768/qt/80/433620_1.jpg":["scene","#f5f5f5"],"https://images.hotukdeals.com/threads/raw/80pLB/5073052_1/re/768x768/qt/80/5073052_1.jpg":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/EXiu4/2901045_1/re/768x768/qt/80/2901045_1.jpg":["studio","#f2f5e9"],"https://static.slickdealscdn.com/attachment/9/3/0/4/6/1/9/600x600/23059155.thumb":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/XxcFw/2901018_1/re/768x768/qt/80/2901018_1.jpg":["scene","#3c3c3c"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23058186.thumb":["scene","#d1d1d1"],"https://images.hotukdeals.com/threads/raw/Pp5nC/5072877_1/re/768x768/qt/80/5072877_1.jpg":["scene","#e8e6e3"],"https://static.slickdealscdn.com/attachment/3/0/4/6/9/4/2/0/600x600/23054007.thumb":["studio","#ffffff"],"https://images.hotukdeals.com/threads/raw/qgZvd/5072763_1/re/768x768/qt/80/5072763_1.jpg":["scene","#bdbebf"],"https://static.slickdealscdn.com/attachment/8/3/9/2/600x600/23051643.thumb":["scene","#ebeae9"],"https://static.slickdealscdn.com/attachment/5/7/4/5/9/6/3/600x600/23050383.thumb":["clean","#fdfdfd"],"https://static.pepper.com/threads/raw/oXQh1/433549_1/re/768x768/qt/80/433549_1.jpg":["studio","#f1f0f0"],"https://images.hotukdeals.com/threads/raw/NxxlR/5072621_1/re/768x768/qt/80/5072621_1.jpg":["studio","#dbd6dc"],"https://static.mydealz.de/threads/raw/Vxsxb/2900717_1/re/768x768/qt/80/2900717_1.jpg":["clean","#fefefe"],"https://static.mydealz.de/threads/raw/euad7/2900711_1/re/768x768/qt/80/2900711_1.jpg":["scene","#c0c1c5"],"https://static.pepper.pl/threads/raw/Suviv/1420892_1/re/768x768/qt/80/1420892_1.jpg":["studio","#f6fafd"],"https://static.pepper.com/threads/raw/UMeYg/433521_1/re/768x768/qt/80/433521_1.jpg":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23047581.thumb":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23047401.thumb":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23047320.thumb":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/2/0/5/3/8/1/8/4/600x600/23047179.thumb":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/4qpdR/5072234_1/re/768x768/qt/80/5072234_1.jpg":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/1/3/5/8/6/2/3/600x600/23045721.thumb":["studio","#efefef"],"https://images.hotukdeals.com/threads/raw/9w8Hl/5072209_1/re/768x768/qt/80/5072209_1.jpg":["scene","#ad978e"],"https://static.slickdealscdn.com/attachment/3/0/4/6/9/4/2/0/600x600/23044599.thumb":["studio","#ebefee"],"https://static.slickdealscdn.com/attachment/2/3/4/4/9/600x600/23043330.thumb":["scene","#e8e8e7"],"https://static.pepper.pl/threads/raw/O94ff/1420546_1/re/768x768/qt/80/1420546_1.jpg":["scene","#eeedec"],"https://images.hotukdeals.com/threads/raw/1Cntf/5071941_1/re/768x768/qt/80/5071941_1.jpg":["scene","#b4b7bb"],"https://static.mydealz.de/threads/raw/MdQVS/2900344_1/re/768x768/qt/80/2900344_1.jpg":["scene","#b7c9d1"],"https://static.slickdealscdn.com/attachment/9/3/0/4/6/1/9/600x600/23040180.thumb":["scene","#d6d3d1"],"https://static.mydealz.de/threads/raw/V9iKA/2900327_1/re/768x768/qt/80/2900327_1.jpg":["studio","#f1f1f2"],"https://static.slickdealscdn.com/attachment/2/0/6/3/2/1/7/4/600x600/23038971.thumb":["studio","#fdfdfe"],"https://static.slickdealscdn.com/attachment/3/1/1/9/6/7/1/6/600x600/23038122.thumb":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/2/1/7/8/3/1/2/4/600x600/23036790.thumb":["clean","#fefefe"],"https://static.slickdealscdn.com/attachment/1/1/7/1/5/2/7/600x600/23034036.thumb":["studio","#e2dedb"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23033199.thumb":["studio","#fefefe"],"https://static.pepper.com/threads/raw/1kEHz/433290_1/re/768x768/qt/80/433290_1.jpg":["scene","#f1efee"],"https://static.pepper.pl/threads/raw/oPvNn/1420084_1/re/768x768/qt/80/1420084_1.jpg":["studio","#ffffff"],"https://static.slickdealscdn.com/attachment/2/1/7/8/3/1/2/4/600x600/23026896.thumb":["studio","#fbf7f7"],"https://static.slickdealscdn.com/attachment/3/0/4/6/9/4/2/0/600x600/23024592.thumb":["clean","#ffffff"],"https://static.pepper.com/threads/raw/CW3H2/433229_1/re/768x768/qt/80/433229_1.jpg":["studio","#eaeef1"],"https://static.pepper.com/threads/raw/bsBAo/433226_1/re/768x768/qt/80/433226_1.jpg":["scene","#e1c3bb"],"https://static.pepper.com/threads/raw/9o614/433135_1/re/768x768/qt/80/433135_1.jpg":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/3/5/9/0/8/1/7/9/600x600/23012040.thumb":["clean","#fffffe"],"https://static.pepper.pl/threads/raw/mnYTP/1419063_1/re/768x768/qt/80/1419063_1.jpg":["studio","#ccd0dd"],"https://images.hotukdeals.com/threads/raw/KO7NE/5069994_1/re/768x768/qt/80/5069994_1.jpg":["studio","#edeff0"],"https://static-pepper.dealabs.com/threads/raw/IiY7B/3489899_1/re/768x768/qt/80/3489899_1.jpg":["scene","#42351b"],"https://static.slickdealscdn.com/attachment/1/3/0/3/8/5/5/9/600x600/23007075.thumb":["studio","#f9f9f9"],"https://images.hotukdeals.com/threads/raw/Julg5/5069512_1/re/768x768/qt/80/5069512_1.jpg":["scene","#e6eaef"],"https://images.hotukdeals.com/threads/raw/5tAjI/5068781_1/re/768x768/qt/80/5068781_1.jpg":["studio","#e7e7e7"],"https://images.hotukdeals.com/threads/raw/Zq1EK/5068679_1/re/768x768/qt/80/5068679_1.jpg":["scene","#efefef"],"https://static.preisjaeger.at/threads/raw/6LopG/374629_1/re/768x768/qt/80/374629_1.jpg":["clean","#fdfdfd"],"https://images.hotukdeals.com/threads/raw/pwkqE/5068596_1/re/768x768/qt/80/5068596_1.jpg":["scene","#eaeaea"],"https://static.pepper.pl/threads/raw/xCynD/1417856_1/re/768x768/qt/80/1417856_1.jpg":["scene","#ecebea"],"https://images.hotukdeals.com/threads/raw/tjWeq/5068338_1/re/768x768/qt/80/5068338_1.jpg":["scene","#aba6a3"],"https://static.slickdealscdn.com/attachment/2/3/4/4/9/600x600/22977870.thumb":["scene","#ede4e6"],"https://static.pepper.pl/threads/raw/TOZAQ/1417435_1/re/768x768/qt/80/1417435_1.jpg":["studio","#e7e7ea"],"https://images.hotukdeals.com/threads/raw/a0NOl/5067716_1/re/768x768/qt/80/5067716_1.jpg":["scene","#96959c"],"https://static.pepper.pl/threads/raw/OP1h9/1417137_1/re/768x768/qt/80/1417137_1.jpg":["scene","#ece4e3"],"https://images.hotukdeals.com/threads/raw/t7sjc/5067306_1/re/768x768/qt/80/5067306_1.jpg":["scene","#e5e1e2"],"https://static.mydealz.de/threads/raw/Bt6Jz/2896844_1/re/768x768/qt/80/2896844_1.jpg":["studio","#fefefe"],"https://static.mydealz.de/threads/raw/wULp3/2896599_1/re/768x768/qt/80/2896599_1.jpg":["scene","#dcebf4"],"https://images.hotukdeals.com/threads/raw/yKRxl/5066698_1/re/768x768/qt/80/5066698_1.jpg":["scene","#ececec"],"https://static.slickdealscdn.com/attachment/9/5/6/6/2/2/0/600x600/22957239.thumb":["studio","#ffffff"],"https://static.pepper.pl/threads/raw/yx0Hx/1416443_1/re/768x768/qt/80/1416443_1.jpg":["clean","#fefefe"],"https://static.pepper.pl/threads/raw/dPmXG/1416221_1/re/768x768/qt/80/1416221_1.jpg":["clean","#fffeff"],"https://static.slickdealscdn.com/attachment/9/3/0/4/6/1/9/600x600/22945959.thumb":["scene","#dce0e5"],"https://static.pepper.pl/threads/raw/2VjZJ/1415975_1/re/768x768/qt/80/1415975_1.jpg":["studio","#f2f2f2"],"https://static.slickdealscdn.com/attachment/2/3/4/4/9/600x600/22938435.thumb":["scene","#e3e3e3"],"https://static-pepper.dealabs.com/threads/raw/anNrh/3486330_1/re/768x768/qt/80/3486330_1.jpg":["scene","#f7f0ef"],"https://static.pepper.pl/threads/raw/tZi8R/1415667_1/re/768x768/qt/80/1415667_1.jpg":["studio","#ece9e6"],"https://static-pepper.dealabs.com/threads/raw/zNvKc/3485978_1/re/768x768/qt/80/3485978_1.jpg":["scene","#7a6f69"],"https://images.hotukdeals.com/threads/raw/m5l1o/5065032_1/re/768x768/qt/80/5065032_1.jpg":["scene","#e1e7e7"],"https://static-pepper.dealabs.com/threads/raw/AgNkH/3485908_1/re/768x768/qt/80/3485908_1.jpg":["scene","#e6e3dd"],"https://static.slickdealscdn.com/attachment/3/0/4/6/9/4/2/0/600x600/22926975.thumb":["studio","#eeeeee"],"https://static.pepper.pl/threads/raw/fUt2k/1415267_1/re/768x768/qt/80/1415267_1.jpg":["scene","#eae8ec"],"https://images.hotukdeals.com/threads/raw/HIe74/5064762_1/re/768x768/qt/80/5064762_1.jpg":["scene","#f4eeef"],"https://static.preisjaeger.at/threads/raw/ZyyGx/374429_1/re/768x768/qt/80/374429_1.jpg":["scene","#596e62"],"https://static.chollometro.com/threads/raw/2ePc7/2134452_1/re/768x768/qt/80/2134452_1.jpg":["clean","#ffffff"],"https://static.mydealz.de/threads/raw/6uulL/2900698_1/re/768x768/qt/80/2900698_1.jpg":["studio","#ffffff"],"https://static.mydealz.de/threads/raw/ziv8U/2903091_1/re/768x768/qt/80/2903091_1.jpg":["studio","#f6f6f6"],"https://images.hotukdeals.com/threads/raw/PkX6b/5075296_1/re/768x768/qt/80/5075296_1.jpg":["studio","#eaeaea"],"https://static.chollometro.com/threads/raw/tvSCP/2134373_1/re/768x768/qt/80/2134373_1.jpg":["studio","#fefefe"],"https://static.slickdealscdn.com/attachment/1/4/8/5/3/3/0/600x600/23104767.thumb":["studio","#fcfcfb"],"https://static-pepper.dealabs.com/threads/raw/CRVN3/3494609_1/re/768x768/qt/80/3494609_1.jpg":["studio","#ffffff"],"https://static.pepper.pl/threads/raw/Hsa3H/1423216_1/re/768x768/qt/80/1423216_1.jpg":["studio","#f7f7f7"],"https://static.chollometro.com/threads/raw/4qyWX/2134289_1/re/768x768/qt/80/2134289_1.jpg":["studio","#eeeeee"],"https://static.chollometro.com/threads/raw/1W1bB/2134334_1/re/768x768/qt/80/2134334_1.jpg":["clean","#fefefe"],"https://static.chollometro.com/threads/raw/ECdQm/2134263_1/re/768x768/qt/80/2134263_1.jpg":["clean","#ffffff"],"https://static.slickdealscdn.com/attachment/5/7/4/5/9/6/3/600x600/23103834.thumb":["studio","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/3EGVG/3494494_1/re/768x768/qt/80/3494494_1.jpg":["studio","#ffffff"],"https://images.hotukdeals.com/threads/raw/vWzfG/5076233_1/re/768x768/qt/80/5076233_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/QozHr/5076227_1/re/768x768/qt/80/5076227_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/HXSD1/5076220_1/re/768x768/qt/80/5076220_1.jpg":["studio","#dad9d5"],"https://images.hotukdeals.com/threads/raw/2JSLK/5076219_1/re/768x768/qt/80/5076219_1.jpg":["clean","#ffffff"],"https://static.pepper.pl/threads/raw/eewU1/1423122_1/re/768x768/qt/80/1423122_1.jpg":["studio","#fbfbfb"],"https://static-pepper.dealabs.com/threads/raw/JDmbl/3494420_1/re/768x768/qt/80/3494420_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/sQVCT/5076177_1/re/768x768/qt/80/5076177_1.jpg":["clean","#fefefe"],"https://images.hotukdeals.com/threads/raw/U2FYD/5076175_1/re/768x768/qt/80/5076175_1.jpg":["studio","#fefefe"],"https://static-pepper.dealabs.com/threads/raw/I9a2L/3494410_1/re/768x768/qt/80/3494410_1.jpg":["studio","#fefefe"],"https://static.mydealz.de/threads/raw/bXegy/2903032_1/re/768x768/qt/80/2903032_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/Sls6u/5076149_1/re/768x768/qt/80/5076149_1.jpg":["studio","#f9f9f9"],"https://images.hotukdeals.com/threads/raw/ExK32/5076145_1/re/768x768/qt/80/5076145_1.jpg":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/utlPX/3494371_1/re/768x768/qt/80/3494371_1.jpg":["studio","#fafafa"],"https://static.mydealz.de/threads/raw/D8pVX/2902978_1/re/768x768/qt/80/2902978_1.jpg":["clean","#ffffff"],"https://static-pepper.dealabs.com/threads/raw/Vlr2h/3494332_1/re/768x768/qt/80/3494332_1.jpg":["studio","#ffffff"],"https://static.pepper.pl/threads/raw/EJ4tI/1422994_1/re/768x768/qt/80/1422994_1.jpg":["clean","#ffffff"],"https://images.hotukdeals.com/threads/raw/A3pV5/5076025_1/re/768x768/qt/80/5076025_1.jpg":["studio","#ffffff"],"https://static.mydealz.de/threads/raw/d75Yn/2902897_1/re/768x768/qt/80/2902897_1.jpg":["studio","#f8f3ed"],"https://static-pepper.dealabs.com/threads/raw/UnYK1/3494283_1/re/768x768/qt/80/3494283_1.jpg":["studio","#edeef0"],"https://static-pepper.dealabs.com/threads/raw/KvHl6/3494273_1/re/768x768/qt/80/3494273_1.jpg":["studio","#e7e7e8"],"https://static-pepper.dealabs.com/threads/raw/Ggo2Z/3494225_1/re/768x768/qt/80/3494225_1.jpg":["studio","#ecedef"],"https://static.slickdealscdn.com/attachment/3/2/8/3/7/2/3/1/600x600/23076210.thumb":["clean","#ffffff"]};
/* Supplier photos whose OWN crop cuts the model's head off, or
   shows a model with no head at all (checked visually 2026-12-28
   across EVERY grid candidate in the live catalogue — clean,
   studio and unknown, 246 photos — after Aso's phone screenshot
   showed a headless ChicMe blouse and a coat whose hair touched
   the panel edge; the earlier preview had cherry-picked complete
   models and missed these).
   Containing the photo whole cannot restore a head that is not
   in the picture, and Aso's rule is a model appears complete,
   head never cut — so these sit behind the grids like scene
   photos (search/detail still show the whole photo, contained). */
const HEAD_CROPPED_SEED = new Set(["https://onlinewarehousesale.com/cdn/shop/files/12052101.jpg?crop=region&crop_height=1638&crop_left=0&crop_top=181&crop_width=1638&v=1725837233&width=1638", "https://product-assets.rinascente.it/54/15212/5415212047777_01_BB8S7M_.jpg", "https://dtc-a.uxsight.com/photo_new/20251114/g/ux_a25111400ux1028_ux_g03.jpg", "https://dtc-a.uxsight.com/photo_new/20241024/g/ux_a24102400ux2149_ux_g03.jpg", "https://dtc-a.uxsight.com/photo_new/20250307/d/ux_a25030700ux2663_ux_d02.jpg", "https://dtc-a.uxsight.com/photo_new/20251003/d/ux_a25100300ux0037_ux_d03.jpg", "https://dtc-a.uxsight.com/photo_new/20241121/d/ux_a24112100ux2741_ux_d01.jpg", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/2_6bb55c19-056d-49ae-afec-66fa79c91adf.jpg?v=1795660428", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1X7C8f6T6a9Z614w0k3u7g6d3Q.jpg?v=1787880650", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1N7u972l6x3B9T0i836F063T6U.jpg?v=1793780441", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1D7Q696o1x141g1c0C798d6H3I.jpg?v=1795147404", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1A7R7K9N7P792c4a7N5g5D7c6K.jpg?v=1794277833", "https://cdn.shopify.com/s/files/1/0748/9457/3625/files/1_175715ef-c604-4305-a4ce-0b754432f627.jpg?v=1779699360", "https://static.slickdealscdn.com/attachment/9/5/6/6/2/2/0/600x600/22957239.thumb", "https://static.chollometro.com/threads/raw/7K5qG/2134446_1/re/768x768/qt/80/2134446_1.jpg", "https://static.slickdealscdn.com/attachment/3/4/6/9/8/5/5/0/600x600/23104101.thumb", "https://images.hotukdeals.com/threads/raw/plMpQ/5076276_1/re/768x768/qt/80/5076276_1.jpg", "https://static.pepper.com/threads/raw/TY1C2/434012_1/re/768x768/qt/80/434012_1.jpg", "https://images.hotukdeals.com/threads/raw/S2qXj/5076185_1/re/768x768/qt/80/5076185_1.jpg", "https://static.pepper.pl/threads/raw/tbdgk/1423104_1/re/768x768/qt/80/1423104_1.jpg", "https://images.hotukdeals.com/threads/raw/EGL4O/5076141_1/re/768x768/qt/80/5076141_1.jpg", "https://static.mydealz.de/threads/raw/8Sbde/2902960_1/re/768x768/qt/80/2902960_1.jpg", "https://static.slickdealscdn.com/attachment/2/3/4/4/9/600x600/23064471.thumb", "https://static.pepper.pl/threads/raw/TOZAQ/1417435_1/re/768x768/qt/80/1417435_1.jpg"]);
const imageStyleCache = store.get("imageStyles5", {});
function imageStyleOf(deal) {
  if (["clean", "studio", "scene"].includes(deal.image_style))
    return deal.image_style;
  /* Audited seed verdicts are authoritative: a later in-browser
     scan/cache must never promote a known scene photo (e.g. the
     orange Allegra blazer street scene) into the clean front. */
  const cached = (IMAGE_STYLE_SEED[deal.image]
      ? {s: IMAGE_STYLE_SEED[deal.image][0],
         bg: IMAGE_STYLE_SEED[deal.image][1]}
      : imageStyleCache[deal.image]) || null;
  if (cached && ["clean", "studio", "scene"].includes(cached.s)) {
    /* Near-white "studio" photos (e.g. Italojewelry necklaces on
       #fcfcfc) contained with padding on their sampled panel
       colour showed a pure-white inner rectangle on iPhone; CSS
       now contains studio photos with no padding on the sampled
       colour, and only truly white (>=254) photos blend as clean. */
    if (cached.s === "studio" && /^#[0-9a-f]{6}$/i.test(cached.bg || "")) {
      const rgb = [1, 3, 5].map(i => parseInt(cached.bg.slice(i, i + 2), 16));
      if (Math.min(...rgb) >= 254) return "clean";
    }
    return cached.s;
  }
  if (["clean", "studio", "scene"].includes(cached)) return cached;
  return "unknown";
}
/* Front-of-site rule (Aso, 2026-12-28): the beginning shows only
   clean images, still varied. "clean" = verified near-white photo
   that blends into the neutral panel; "studio" = uniform
   studio/model background (corners agree) contained whole on its
   sampled background colour. Busy scene/room/table photos never
   lead: they are excluded from browse grids (search and the
   detail sheet still show them full-bleed, naturally). Unknown
   (not yet classified / CORS) sits behind every verified clean
   or studio photo, so the first screen is clean while the scan
   runs; known-clean partner sources lead the unknowns. */
function isDisplayableImage(deal) {
  if (HEAD_CROPPED_SEED.has(deal.image)) return false;
  const st = imageStyleOf(deal);
  return st === "clean" || st === "studio";
}
function imageTier(deal) {
  if (HEAD_CROPPED_SEED.has(deal.image)) return 2;
  const st = imageStyleOf(deal);
  if (st === "clean" || st === "studio") return 0;
  /* Scene AND not-yet-verified (unknown) photos stay out of every
     grid/hero/featured/outfit: an unaudited photo may be a model
     whose head the supplier cropped (Symbol's 30 cannot even be
     fetched to check). The in-browser scan promotes a photo to
     clean/studio only after classifying it; search and the detail
     sheet still show every photo whole. */
  return 2;
}
function knownCleanSource(deal) {
  return deal.partner &&
    ["Glasseslit", "Italojewelry"].includes(deal.store);
}
function tierFirst(list) {
  /* No known-clean-source boost: it lifted every Glasseslit /
     Italojewelry accessory above clean clothing/shoes, so the
     first page read as an accessories page (Aso, 2026-12-28). */
  return list.slice().sort((a, b) => imageTier(a) - imageTier(b));
}
/* Unified panel colour (Aso, 2026-12-28): every clean/studio panel
   is the same neutral #F1F1F1 — no more white/grey/off-white cards
   side by side. A light neutral studio background (white, off-white
   or light grey) is brightness-normalised to white and multiplied
   into the panel, so its own background becomes exactly the panel
   colour and no inner rectangle shows; the whole product stays
   visible (contain, no padding). A dark or strongly coloured studio
   background cannot be normalised honestly, so that photo is contained whole
   on its sampled background colour instead (never cropped). */
function mediaBgAttr(deal) {
  const cached = imageStyleCache[deal.image] ||
    (IMAGE_STYLE_SEED[deal.image]
      ? {s: IMAGE_STYLE_SEED[deal.image][0],
         bg: IMAGE_STYLE_SEED[deal.image][1]} : null);
  if (cached && cached.s === "studio" &&
      /^#[0-9a-f]{6}$/i.test(cached.bg || "")) {
    const rgb = [1, 3, 5].map(i => parseInt(cached.bg.slice(i, i + 2), 16));
    const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    if (Math.min(...rgb) < 193 || Math.max(...rgb) - Math.min(...rgb) > 22)
      /* Dark/coloured studio background: contain the WHOLE photo
         (model complete, head never cropped) on its own sampled
         background colour, so the panel matches the photo edge
         and no inner rectangle shows. */
      return ` style="background:${cached.bg};--img-fit:contain;--img-blend:normal;--img-bright:1"`;
    const bright = Math.min(1.32, Math.max(1, 255 / lum)).toFixed(3);
    return ` style="--img-bright:${bright}"`;
  }
  if (cached && cached.s === "scene" &&
      /^#[0-9a-f]{6}$/i.test(cached.bg || ""))
    return ` style="background:${cached.bg}"`;
  return "";
}
function varyImageStyles(list) {
  if (list.length < 3) return list;
  const pool = list.slice(), out = [];
  let last = null, run = 0;
  while (pool.length) {
    let idx = 0;
    const head = imageStyleOf(pool[0]);
    if (last && head === last && run >= 1) {
      const alt = pool.findIndex((d, i) =>
        i > 0 && i <= 10 && imageStyleOf(d) !== last &&
        isDisplayableImage(d));
      if (alt > 0 && (run >= 2 || alt <= 4)) idx = alt;
    }
    const deal = pool.splice(idx, 1)[0];
    const style = imageStyleOf(deal);
    if (!isDisplayableImage(deal)) run = 0;
    else if (style === last) run++;
    else { last = style; run = 1; }
    out.push(deal);
  }
  return out;
}
function classifyOneImage(deal) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext("2d", {willReadFrequently: true});
        ctx.drawImage(img, 0, 0, 64, 64);
        const px = ctx.getImageData(0, 0, 64, 64).data;
        const lumAt = (x, y) => {
          const i = (y * 64 + x) * 4;
          return 0.2126 * px[i] + 0.7152 * px[i + 1] +
            0.0722 * px[i + 2];
        };
        const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
        const sd = a => { const m = mean(a); return Math.sqrt(
          a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length); };
        const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
        /* Four corner blocks: a studio/model background has corners
           that agree with each other (hair or an arm may spoil one
           corner, so three agreeing corners are enough); a room /
           table scene has corners that disagree strongly. */
        const blocks = [];
        for (const y0 of [0, 50]) for (const x0 of [0, 50]) {
          const lums = [], chans = [[], [], []];
          for (let y = y0; y < y0 + 14; y++)
            for (let x = x0; x < x0 + 14; x++) {
              lums.push(lumAt(x, y));
              const i = (y * 64 + x) * 4;
              chans.forEach((c, k) => c.push(px[i + k]));
            }
          blocks.push({m: mean(lums), sd: sd(lums),
            rgb: chans.map(mean)});
        }
        const cornerLums = [], edgeLums = [];
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
          if ((x < 14 || x > 49) && (y < 14 || y > 49))
            cornerLums.push(lumAt(x, y));
          if (x < 3 || x > 60 || y < 3 || y > 60)
            edgeLums.push(lumAt(x, y));
        }
        const medMean = median(blocks.map(b => b.m));
        const agreeing = blocks.filter(b =>
          Math.abs(b.m - medMean) <= 26).length;
        const agreeBlocks = blocks.filter(b =>
          Math.abs(b.m - medMean) <= 26);
        const bg = "#" + [0, 1, 2].map(k =>
          Math.round(median(agreeBlocks.map(b => b.rgb[k])))
            .toString(16).padStart(2, "0")).join("");
        let style = "scene";
        if (mean(cornerLums) >= 252 && sd(cornerLums) <= 10 &&
            mean(edgeLums) >= 250) style = "clean";
        else if (agreeing >= 3 &&
            median(blocks.map(b => b.sd)) <= 20) style = "studio";
        /* Future-import head guard: if hair/skin (anything far from
           the background colour) touches the very top edge across
           the middle of the photo, the supplier crop likely cuts
           the model's head — keep it out of grids like a scene
           photo. Whole-photo contain + breathing padding (CSS)
           handles every other new image automatically. */
        if (style === "studio") {
          const bgLum = medMean;
          let touch = 0, total = 0;
          for (let y = 0; y < 2; y++)
            for (let x = 16; x < 48; x++) {
              total++;
              if (Math.abs(lumAt(x, y) - bgLum) > 40) touch++;
            }
          if (touch / total > 0.12) style = "scene";
        }
        resolve({s: style, bg});
      } catch (e) { resolve(null); }
    };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = deal.image_original || deal.image;
  });
}
/* Tag each media panel with the photo's real orientation.
   Portrait studio/model shots are contained WHOLE (a model must
   appear complete, head never cropped); wide shots likewise. */
document.addEventListener("load", e => {
  const img = e.target;
  if (!img || img.tagName !== "IMG" || !img.naturalWidth) return;
  const panel = img.closest(
    ".deal-media,.featured-media,.detail-media,.hero-media,.collage a");
  if (!panel) return;
  const wide = img.naturalWidth / img.naturalHeight > 0.75;
  panel.classList.toggle("media-wide", wide);
  panel.classList.toggle("media-portrait", !wide);
}, true);
let imageStyleScanStarted = false;
function classifyImageStyles() {
  if (imageStyleScanStarted || !state.deals.length) return;
  imageStyleScanStarted = true;
  const candidates = state.deals
    .filter(d => d.image && !imageStyleCache[d.image] &&
      !IMAGE_STYLE_SEED[d.image] && !HEAD_CROPPED_SEED.has(d.image) &&
      !["clean", "studio", "scene"].includes(d.image_style))
    .sort((a, b) => (b.partner ? 1 : 0) - (a.partner ? 1 : 0) ||
      bestDealsCompare(a, b)).slice(0, 240);
  if (!candidates.length) return;
  let next = 0, changed = 0;
  const worker = async () => {
    while (next < candidates.length) {
      const deal = candidates[next++];
      const style = await classifyOneImage(deal);
      if (style) { imageStyleCache[deal.image] = style; changed++; }
    }
  };
  Promise.all(Array.from({length: 6}, worker)).then(() => {
    const keys = Object.keys(imageStyleCache);
    if (keys.length > 600)
      keys.slice(0, keys.length - 600)
        .forEach(k => delete imageStyleCache[k]);
    store.set("imageStyles5", imageStyleCache);
    /* Apply at once only while the visitor is still at the top;
       otherwise the clean-first order applies on the next entry,
       so nobody loses their place mid-scroll. */
    if (changed && state.page === 1 && window.scrollY < 80)
      renderBrowse();
  }).catch(() => {});
}
/* True mixed front (Aso, 2026-12-28): the first page must read as
   fashion/beauty/sports mixed, never as an accessories page.
   Greedy reorder of the first 24 from the rotated/interleaved pool:
   departments and product types rotate, no same brand or type
   adjacent, accessories/jewellery/glasses capped (max 2 of the
   first 8, max 4 of the first 24), and partner products keep a
   regular slot every third card with varied stores/types so
   commission stays where the eye lands. */
function dealTypeKey(deal) {
  return String(deal.subcategory || deal.category || "").toLowerCase();
}
function isAccessoryDeal(deal) {
  if (dealTypeKey(deal) === "accessories") return true;
  if (["Glasseslit", "Italojewelry"].includes(deal.store)) return true;
  return /glasses|sunglasses|eyewear|jewell|necklace|earring|bracelet|pendant/i
    .test((deal.title || "") + " " + (deal.brand || ""));
}
function mixVariedFront(list) {
  const pool = list.slice(), out = [];
  const brandOf = d => String(d.brand || d.store || d.source || "").toLowerCase();
  while (pool.length && out.length < 24) {
    const pos = out.length;
    const accCount = out.filter(isAccessoryDeal).length;
    let bestIdx = -1, bestScore = -Infinity;
    const windowSize = Math.min(pool.length, 90);
    for (let i = 0; i < windowSize; i++) {
      const d = pool[i];
      const acc = isAccessoryDeal(d);
      if (acc && ((pos < 8 && accCount >= 2) ||
          (pos < 24 && accCount >= 4))) continue;
      let score = -i * 1.2 + effectiveDiscountPct(d) / 12;
      const prev = out[pos - 1];
      if (prev) {
        if (brandOf(d) && brandOf(d) === brandOf(prev)) score -= 120;
        if (dealTypeKey(d) && dealTypeKey(d) === dealTypeKey(prev)) score -= 70;
        if (d.department && d.department === prev.department) score -= 38;
        if (imageStyleOf(d) !== imageStyleOf(prev)) score += 6;
      }
      score -= out.filter(x => brandOf(x) === brandOf(d)).length * 26;
      score -= out.filter(x => dealTypeKey(x) === dealTypeKey(d)).length * 9;
      score -= out.filter(x => x.department === d.department).length * 7;
      if (d.partner) {
        score += pos % 3 === 2 ? 95 : -55;
        score -= out.filter(x => x.partner &&
          (x.store || "") === (d.store || "")).length * 18;
        if (prev && prev.partner) score -= 60;
      } else if (pos % 3 === 2) score -= 55;
      if (acc) score -= pos === 0 ? 60 : 48;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    if (bestIdx < 0) bestIdx = 0;
    out.push(pool.splice(bestIdx, 1)[0]);
  }
  return [...out, ...pool];
}
function rotateHomepageGrid(list) {
  /* Partner products rotate among themselves each entry and are
     mixed through the rotating top discounted community deals,
     so every entry and pull-refresh shows a different mix. */
  const partner = varyImageStyles(tierFirst(
    mixPartnerStores(rotatedDeals(list.filter(d => d.partner), "partner"))));
  const rest = list.filter(d => !d.partner);
  const discounted = rest.filter(hasVerifiedDiscount);
  const plain = rest.filter(d => !hasVerifiedDiscount(d));
  const community = tierFirst([...varyImageStyles(
      [...rotatedDeals(discounted.slice(0, 60), "grid"),
       ...discounted.slice(60)]),
    ...varyImageStyles(plain)]);
  /* Clean/studio first, truly mixed across departments/types with
     accessories capped and partner slots regular; unknowns behind. */
  const interleaved = interleavePartner(partner, community);
  const front = interleaved.filter(isDisplayableImage);
  const behind = interleaved.filter(d => !isDisplayableImage(d));
  return [...mixVariedFront(front), ...behind];
}
/* Deals after every filter except the quick tab, so tab counts
   always match what tapping the tab will show. */
function baseFilteredDeals() {
  let list = state.deals.slice();
  if (state.region !== "all") list = list.filter(d => (d.region || (d.country === "US" ? "america" : "europe")) === state.region);
  if (state.department !== "all") list = list.filter(d => d.department === state.department);
  if (state.subcategory !== "all") list = list.filter(d => d.subcategory === state.subcategory);
  if (state.brand !== "all") list = list.filter(d => d.brand === state.brand);
  if (state.quick === "under20") list = list.filter(d => eurValue(d) != null && eurValue(d) < 20);
  if (state.quick === "under50") list = list.filter(d => eurValue(d) != null && eurValue(d) < 50);
  if (state.quick === "off50") list = list.filter(d => (d.discount_pct || 0) >= 50);
  if (state.quick === "newToday") list = list.filter(isNew);
  if (state.minDiscount > 0)
    list = list.filter(d => (d.discount_pct || 0) >= state.minDiscount);
  if (state.query) {
    const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    list = list.filter(d => {
      const hay = (allTitles(d) + " " + (d.excerpt || "") + " " + d.source + " " + (d.brand || "") + " " + (d.department || "") + " " + (d.category || "") + " " + (d.store || "") + (isOutletDeal(d) ? " outlet \u0623\u0648\u062a\u0644\u062a" : ""))
        .toLowerCase();
      return words.every(w => hay.includes(w));
    });
  }
  return list;
}
function filteredDeals() {
  let list = baseFilteredDeals();
  if (state.tab !== "best")
    list = list.filter(d => tabMatches(state.tab, d));
  /* Date tabs sort by age: New today newest first; Ending soon
     oldest first (closest to the 14-day removal, the honest proxy
     for "ending" — store end times are not known). Best deals and
     Under 300 keep the chosen sort (default: discount + known
     brand + country-first ranking). */
  /* Browse grids show clean/studio photos only; busy scene photos
     stay reachable through search and their detail sheet. */
  if (!state.query) list = list.filter(d => imageTier(d) < 2);
  if (state.tab === "newToday" || state.tab === "endingSoon") {
    const dir = state.tab === "newToday" ? -1 : 1;
    list.sort((a, b) => dir *
      ((a.published_at || "").localeCompare(b.published_at || "")) ||
      dealRankScore(b) - dealRankScore(a));
    if (state.tab === "newToday")
      list = tierFirst(interleavePartner(
        tierFirst(mixPartnerStores(list.filter(d => d.partner))),
        tierFirst(list.filter(d => !d.partner))));
    return list;
  }
  const by = {
    newest: (a, b) => (b.published_at || "").localeCompare(a.published_at || ""),
    hottest: (a, b) => (b.heat || 0) - (a.heat || 0) ||
      brandScore(b) - brandScore(a) ||
      (b.published_at || "").localeCompare(a.published_at || ""),
    priceAsc: (a, b) => (eurValue(a) == null ? 1e12 : eurValue(a)) - (eurValue(b) == null ? 1e12 : eurValue(b)),
    priceDesc: (a, b) => (eurValue(b) == null ? -1 : eurValue(b)) - (eurValue(a) == null ? -1 : eurValue(a)),
    discount: bestDealsCompare,
  }[state.sort] || bestDealsCompare;
  list.sort(by);
  /* Fresh faces on the unfiltered homepage only. Departments and
     other views keep a stable order, but partner products are
     still mixed through them (e.g. Women) under the default
     best-deals sort. Explicit sorts stay exactly as chosen. */
  if (isUnfilteredHomepage()) list = rotateHomepageGrid(list);
  else if (state.sort === "discount")
    list = tierFirst(interleavePartner(
      varyImageStyles(tierFirst(
        mixPartnerStores(list.filter(d => d.partner)))),
      varyImageStyles(tierFirst(list.filter(d => !d.partner)))));
  return list;
}


function pageNumbers(current, total) {
  const wanted = [1, current - 1, current, current + 1, total]
    .filter((p, i, a) => p >= 1 && p <= total && a.indexOf(p) === i)
    .sort((a, b) => a - b);
  const out = [];
  wanted.forEach((p, i) => {
    if (i && p - wanted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}
function renderPagination(totalPages) {
  const nav = $("pagination");
  if (!nav) return;
  nav.hidden = totalPages <= 1;
  if (totalPages <= 1) { nav.innerHTML = ""; return; }
  const rtl = state.lang === "ar";
  const prevArrow = rtl ? "›" : "‹", nextArrow = rtl ? "‹" : "›";
  const btn = (page, label, opts) => {
    opts = opts || {};
    return `<button type="button" class="page-btn${opts.active ? " active" : ""}${opts.wide ? " page-btn-wide" : ""}"
      data-page="${page}" ${opts.disabled ? "disabled" : ""}
      ${opts.active ? 'aria-current="page"' : ""}
      aria-label="${esc(opts.aria || label)}">${label}</button>`;
  };
  nav.innerHTML =
    btn(state.page - 1, prevArrow + " " + esc(t().prevPage),
      {wide: true, disabled: state.page <= 1, aria: t().prevPage}) +
    pageNumbers(state.page, totalPages).map(p => p === "…"
      ? `<span class="page-ellipsis" aria-hidden="true">…</span>`
      : btn(p, String(p), {active: p === state.page,
          aria: t().pageOf(p, totalPages)})).join("") +
    btn(state.page + 1, esc(t().nextPage) + " " + nextArrow,
      {wide: true, disabled: state.page >= totalPages, aria: t().nextPage}) +
    `<span class="page-label">${esc(t().pageOf(state.page, totalPages))}</span>`;
}
/* ---------- in-app navigation history ----------
   Every screen change (bottom-nav view, department/filter/search/
   sort/region/page) pushes the previous state, so the header back
   arrow returns to exactly where the visitor was, scroll included. */
let currentView = (location.hash.replace("#/", "") || "browse").split("?")[0];
const navStack = [];
let restoringNav = false;   /* route() must not push while restoring */
let suppressRoutePush = false; /* filter handlers already pushed */
function isBrowseHome() {
  return currentView === "browse" && state.department === "all" &&
    state.subcategory === "all" && state.brand === "all" && !state.query &&
    state.minDiscount === 0 && state.quick === "all" &&
    state.tab === "best" &&
    state.region === "all" && state.page === 1;
}
function snapshotState() {
  return {view: currentView, department: state.department,
    subcategory: state.subcategory, brand: state.brand, query: state.query,
    region: state.region, minDiscount: state.minDiscount, sort: state.sort,
    quick: state.quick, tab: state.tab, page: state.page, expandedDept: state.expandedDept,
    scrollY: window.scrollY || 0};
}
function sameSnapshot(a, b) {
  return ["view","department","subcategory","brand","query","region",
    "minDiscount","sort","quick","tab","page"].every(k => a[k] === b[k]);
}
function pushHistory() {
  const snap = snapshotState();
  const top = navStack[navStack.length - 1];
  if (top && sameSnapshot(top, snap)) { top.scrollY = snap.scrollY; return; }
  navStack.push(snap);
  if (navStack.length > 50) navStack.shift();
  updateBackBtn();
}
function updateBackBtn() {
  const btn = $("backBtn");
  if (btn) {
    btn.hidden = navStack.length === 0 && isBrowseHome();
    btn.setAttribute("aria-label", t().back);
    btn.title = t().back;
  }
  const drawerBack = $("drawerBack");
  if (drawerBack) {
    drawerBack.setAttribute("aria-label", t().back);
    drawerBack.title = t().back;
  }
}
function restoreSnapshot(snap) {
  restoringNav = true;
  state.department = snap.department; state.subcategory = snap.subcategory;
  state.brand = snap.brand; state.query = snap.query;
  state.region = snap.region; state.minDiscount = snap.minDiscount;
  state.sort = snap.sort; state.quick = snap.quick;
  state.tab = snap.tab || "best"; state.page = snap.page;
  state.expandedDept = snap.expandedDept;
  $("searchInput").value = state.query;
  if (!VIEWS.includes(snap.view)) snap.view = "browse";
  currentView = snap.view;
  VIEWS.forEach(v => { $("view-" + v).hidden = v !== snap.view; });
  renderNav(); renderHeading(); renderMenu(); renderBrowse();
  if (snap.view === "saved") renderSaved();
  if (snap.view === "alerts") renderAlerts();
  if (snap.view === "outfits") renderOutfit();
  updateBackBtn();
  const targetHash = "#/" + snap.view;
  if (location.hash !== targetHash) location.hash = targetHash;
  else restoringNav = false;
  requestAnimationFrame(() =>
    window.scrollTo({top: snap.scrollY || 0}));
}
function goBack() {
  const snap = navStack.pop();
  if (snap) { restoreSnapshot(snap); return; }
  goHome();
}
function goHome() {
  navStack.length = 0;
  clearAllFilters(false);
  currentView = "browse";
  if ((location.hash.replace("#/", "") || "browse") !== "browse") {
    restoringNav = true;
    location.hash = "#/browse";
  } else updateBackBtn();
  window.scrollTo({top: 0, behavior: "smooth"});
}

function renderBrowse() {
  if (!state.loaded) {
    $("resultCount").textContent = t().loadingDeals;
    $("emptyState").hidden = true;
    $("dealGrid").innerHTML =
      `<p class="muted loading-deals" role="status">${esc(t().loadingDeals)}</p>`;
    renderPagination(1);
    return;
  }
  renderDeptChips();
  renderQuickTabs();
  renderBrandStrip();
  renderPartnerStores();
  const list = filteredDeals();
  let countText = t().results(list.length);
  if (state.generatedAt) {
    const mins = Math.round((Date.now() - new Date(state.generatedAt).getTime()) / 60000);
    const ago = mins < 2 ? t().justNow : timeAgo(state.generatedAt);
    countText += " · " + t().updated(ago) +
      (navigator.onLine === false ? " • " + t().offlineNote : "");
  }
  $("resultCount").textContent = countText;
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  if (state.page < 1) state.page = 1;
  const start = (state.page - 1) * PAGE_SIZE;
  const visible = list.slice(start, start + PAGE_SIZE);
  $("dealGrid").innerHTML = visible.map(dealCard).join("");
  $("emptyState").hidden = list.length > 0;
  if (!list.length) {
    const ep = $("emptyState").querySelector("p");
    if (ep) ep.textContent = state.tab === "outlet" ? t().outletEmpty : t().emptyDeals;
  }
  renderPagination(totalPages);
  updateBackBtn();
  const noFilters = state.department === "all" && state.subcategory === "all" &&
    state.brand === "all" && !state.query && state.minDiscount === 0 &&
    state.quick === "all" && state.tab === "best" && state.region === "all";
  renderNewsTicker(noFilters);
  renderHeroTicker(noFilters);
  const feat = noFilters ? featuredDeal() : null;
  $("topDealsSection").hidden = !feat;
  $("featuredDeal").innerHTML = feat ? featuredCard(feat) : "";
  const savedDeals = state.deals.filter(d => state.saved.has(d.url));
  let forYou = [];
  if (savedDeals.length && noFilters) {
    const depts = new Set(savedDeals.map(d => d.department));
    const brands = new Set(savedDeals.map(d => d.brand).filter(Boolean));
    forYou = state.deals
      .filter(d => !state.saved.has(d.url) && d.image &&
        (brands.has(d.brand) || depts.has(d.department)) &&
        imageTier(d) < 2)
      .sort((a, b) => (hasVerifiedDiscount(b) ? 1 : 0) - (hasVerifiedDiscount(a) ? 1 : 0) ||
        (brands.has(b.brand) ? 1 : 0) - (brands.has(a.brand) ? 1 : 0) ||
        effectiveDiscountPct(b) - effectiveDiscountPct(a) ||
        (b.published_at || "").localeCompare(a.published_at || ""))
      .slice(0, 10);
  }
  $("forYouSection").hidden = forYou.length === 0;
  $("forYouStrip").innerHTML = forYou.map(d => dealCard(d, true)).join("");
  if ($("statsRow")) $("statsRow").innerHTML = t().stats(state.deals.length, state.countries)
    .map(([num, label]) => `<div><div class="stat-num">${esc(num)}</div>
      <div class="stat-label">${esc(label)}</div></div>`).join("");
}

function countBy(list, key) {
  const counts = {};
  list.forEach(d => { const k = d[key]; if (k) counts[k] = (counts[k] || 0) + 1; });
  return counts;
}
function chipBtn(active, dataAttr, value, label, count) {
  return `<button type="button" role="tab" class="chip${active ? " active" : ""}"
    data-${dataAttr}="${esc(value)}">${esc(label)}${count != null ? ` <span class="chip-count">${count}</span>` : ""}</button>`;
}
function menuRow(active, dataAttr, value, label, count, extra) {
  return `<button type="button" class="menu-row${active ? " active" : ""}${extra || ""}"
    data-${dataAttr}="${esc(value)}" aria-pressed="${active}">
    <span class="menu-row-label">${esc(label)}</span>
    ${count != null ? `<span class="menu-count">${count}</span>` : ""}</button>`;
}
function poolExcept(except) {
  let list = state.deals;
  if (except !== "department" && state.department !== "all")
    list = list.filter(d => d.department === state.department);
  if (except !== "department" && state.subcategory !== "all")
    list = list.filter(d => d.subcategory === state.subcategory);
  if (except !== "brand" && state.brand !== "all")
    list = list.filter(d => d.brand === state.brand);
  return list;
}
/* Partner stores (data/affiliates.json): side menu + detail sheet — the
   homepage stays deals-first. Affiliate links open in a new tab.
   Add a store by editing that JSON only. */
function renderPartnerStores() {
  const stores = (state.affiliates || []).filter(x => x && x.name && x.url);
  const row = x => {
    const tag = (x.tagline && (x.tagline[state.lang] || x.tagline.en)) || "";
    return `<a class="menu-row menu-link partner-row" href="${esc(x.url)}"
      target="_blank" rel="sponsored nofollow noopener">
      <span class="menu-row-label"><span class="partner-name">${esc(x.name)}</span>
      ${tag ? `<span class="partner-tag">${esc(tag)}</span>` : ""}</span>
      <span class="dept-chevron" aria-hidden="true">↗</span></a>`;
  };
  const wrap = $("partnerStores"), list = $("partnerStoreList");
  if (wrap && list) { wrap.hidden = !stores.length; list.innerHTML = stores.map(row).join(""); }
}

/* Discount codes (data/codes.json): official codes only, added by
   hand after store approval. Empty list = section stays hidden.
   Expired codes are never shown. */
function renderCodes() {
  const wrap = $("discountCodes"), list = $("discountCodeList");
  if (!wrap || !list) return;
  const today = new Date().toISOString().slice(0, 10);
  const codes = (state.codes || []).filter(c => c && c.store && c.code &&
    (!c.expires || c.expires >= today));
  wrap.hidden = !codes.length;
  list.innerHTML = codes.map(c => {
    const desc = (c.description && (c.description[state.lang] || c.description.en)) || "";
    return `<div class="code-row">
      <div class="code-info"><span class="partner-name">${esc(c.store)}</span>
      ${desc ? `<span class="partner-tag">${esc(desc)}</span>` : ""}
      ${c.expires ? `<span class="partner-tag">${esc(t().codeExpires)} ${esc(c.expires)}</span>` : ""}</div>
      <button type="button" class="mini-btn code-copy" data-copy-code="${esc(c.code)}">${esc(t().copyCode)}</button>
    </div>`;
  }).join("");
}
/* Single-deal deep link: #/deal/<id> opens that deal's sheet, so a
   shared link lands on the deal itself, not the homepage. */
function dealDeepLink(deal) {
  return location.href.split("#")[0] + "#/deal/" + encodeURIComponent(deal.id || deal.url);
}
function openDeepLinkedDeal() {
  const m = location.hash.match(/^#\/deal\/(.+)$/);
  if (!m || !state.deals.length) return false;
  const id = decodeURIComponent(m[1]);
  const deal = state.deals.find(d => String(d.id) === id || d.url === id);
  if (!deal) return false;
  openDealDetail(deal.url);
  return true;
}
/* Quick tabs: one slim row — Best deals / New today / Ending
   soon / Under 300 kr. Counts are computed on the pool left by
   the other filters (department, brand, search…), so a tab count
   always matches the grid it opens, and tabs combine sensibly
   with a chosen department or brand. */
function renderQuickTabs() {
  const box = $("quickTabs");
  if (!box) return;
  const pool = baseFilteredDeals();
  box.setAttribute("aria-label", t().quickTabsLabel);
  box.innerHTML = QUICK_TABS.map(tab => {
    const n = tab === "best" ? pool.length
      : pool.filter(d => tabMatches(tab, d) &&
          (tab !== "outlet" || state.query || imageTier(d) < 2)).length;
    return `<button type="button" role="tab" class="chip quick-tab${state.tab === tab ? " active" : ""}"
      data-quick-tab="${tab}" aria-selected="${state.tab === tab}">${esc(tabLabel(tab))} <span class="chip-count">${n}</span></button>`;
  }).join("");
  const note = $("endingNote");
  if (note) {
    note.hidden = state.tab !== "endingSoon" && state.tab !== "outlet";
    note.textContent = state.tab === "outlet" ? t().outletNote : t().endingNote;
  }
}
/* Department circles at the top of the side menu (SHEIN-style,
   Aso 2026-12-20; moved off the homepage the same evening so the
   first screen stays clean). Each circle shows the best
   discounted deal image in that
   department from the live catalogue, so pictures refresh with
   every import. "All deals" circle first, featured deal image.
   Tap behaviour is unchanged: fresh-start department filter. */
/* A department circle must read at a glance (Aso 2026-12-20):
   Women = women's clothing, not a lone shoe/bag; Men = men's
   clothing, not shoes; Kids = kids' clothing, not LEGO/toys.
   Representativeness (subcategory + title keywords) outweighs
   discount size; discount only decides inside a similar tier. */
const DEPT_CIRCLE_PREFS = {
  women:  { good: { clothing: 120 }, bad: { shoes: -90, bags: -80, accessories: -70 },
            words: /\b(dress|coat|jacket|skirt|blouse|sweater|cardigan|jeans|trousers|top|women|ladies|kleid|mantel|robe|vestido|jurk|sukienka)\b/i,
            avoid: /\b(shoes|sneakers|boots|heels|bag|handbag|purse|schuhe|tasche)\b/i },
  men:    { good: { clothing: 120 }, bad: { shoes: -90, perfume: -80, grooming: -70, accessories: -60 },
            words: /\b(jacket|shirt|hoodie|coat|sweater|jeans|trousers|polo|men|herren|veste|chaqueta|jas|kurtka)\b/i,
            avoid: /\b(shoes|sneakers|boots|perfume|eau de|schuhe)\b/i },
  kids:   { good: { clothing: 120, baby: 70 }, bad: { toys: -120, shoes: -80 },
            words: /\b(kids|children|girls|boys|baby|dress|jacket|coat|set|pyjama|pajama|kinder|enfant|niños|dzieci)\b/i,
            avoid: /\b(lego|toy|toys|game|puzzle|doll|socks|headset|walkie|backpack|stroller|wagon|spielzeug|jouet|juguete|zabawka)\b/i },
  beauty: { good: { makeup: 120, perfume: 110, skincare: 110, hair: 60 }, bad: { devices: -60 },
            words: /\b(lipstick|foundation|mascara|perfume|parfum|skincare|serum|cream|makeup|eau de)\b/i,
            avoid: /\b(dryer|straightener|device|trimmer|shaver)\b/i },
  sports: { good: { clothing: 110, shoes: 100, fitness: 50, outdoor: 50 }, bad: { cycling: -50, tech: -60 },
            words: /\b(leggings|shorts|jacket|shoes|sneakers|trainers|running|sportswear|hoodie)\b/i,
            avoid: /\b(bike|bicycle|watch|gps|computer)\b/i },
  travel: { good: { luggage: 120, backpacks: 110 }, bad: { accessories: -60, organizers: -50 },
            words: /\b(suitcase|luggage|backpack|trolley|koffer|valise|maleta|plecak|rygsæk|resväska)\b/i,
            avoid: /\b(adapter|organizer|organiser|pillow|tag)\b/i },
};
function deptCircleScore(department, deal) {
  const pref = DEPT_CIRCLE_PREFS[department];
  if (!pref) return 0;
  const title = `${deal.title_en || ""} ${deal.title || ""}`;
  let score = (pref.good[deal.subcategory] || 0) + (pref.bad[deal.subcategory] || 0);
  if (pref.words.test(title)) score += 25;
  if (/\b(dress|jacket|coat|hoodie|sweatshirt|t-shirt|fleece|pyjama|pajama|jeans|shirt|blouse|skirt|suitcase|backpack|lipstick|foundation|perfume)\b/i.test(title)) score += 30;
  if (pref.avoid.test(title)) score -= 45;
  /* Generic store-sale/code posts usually carry a logo image, not
     a product a visitor can recognise as the department. */
  if (/(% off|spend|with code|selected|many items|up to|extra \d)/i.test(title)) score -= 55;
  return score;
}
function deptCircleImage(department, excludeImage) {
  let pool = state.deals.filter(d => d.image && isDisplayableImage(d) &&
    (department === "all" || d.department === department));
  if (!pool.length) pool = state.deals.filter(d => d.image &&
    (department === "all" || d.department === department));
  /* Avoid the same picture twice in the row (e.g. featured deal is
     also its department's best) when another image exists. */
  if (excludeImage && pool.some(d => d.image !== excludeImage))
    pool = pool.filter(d => d.image !== excludeImage);
  if (!pool.length) return "";
  const score = d => deptCircleScore(department, d) +
    (hasVerifiedDiscount(d) ? 8 : 0) +
    Math.min(effectiveDiscountPct(d), 90) * 0.3;
  return pool.slice().sort((a, b) =>
    score(b) - score(a) ||
    dealRankScore(b) - dealRankScore(a) ||
    (b.published_at || "").localeCompare(a.published_at || ""))[0].image;
}
function deptCircle(department, label, count, excludeImage) {
  const active = state.department === department;
  const img = deptCircleImage(department, excludeImage);
  const small = img.replace("/re/768x768/qt/80/", "/re/300x300/qt/70/")
                   .replace("/600x600/", "/300x300/");
  return `<button type="button" role="tab" class="dept-circle${active ? " active" : ""}"
    data-dept-chip="${department}" aria-selected="${active}">
    <span class="dept-circle-img">${img
      ? `<img src="${esc(small)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`
      : `<span class="dept-circle-fallback" aria-hidden="true">✦</span>`}</span>
    <span class="dept-circle-label">${esc(label)}</span>
    <span class="dept-circle-count">${count}</span></button>`;
}
function renderDeptChips() {
  const box = $("deptChips");
  if (!box) return;
  const counts = countBy(state.deals, "department");
  const allImg = deptCircleImage("all");
  box.innerHTML =
    deptCircle("all", t().allDeals, state.loaded ? state.deals.length : null) +
    DEPARTMENTS.filter(d => counts[d] > 0)
      .map(d => deptCircle(d, t().departments[d], counts[d], allImg)).join("");
}
/* Known-brands chips inside the side menu's Popular brands
   section (moved off the homepage 2026-12-20 evening). Only
   brands with at least 3 live deals, generic marketplaces (Amazon…)
   excluded, at most 10, real counts. Tapping a chip filters browse
   to that brand (same brand filter as the side menu). */
function renderBrandStrip() {
  const wrap = $("brandStrip"), box = $("brandChips");
  if (!wrap || !box) return;
  const counts = countBy(state.deals, "brand");
  const brands = Object.keys(counts)
    .filter(b => counts[b] >= 3 && !GENERIC_BRANDS.has(b))
    .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b))
    .slice(0, 10);
  wrap.hidden = brands.length === 0;
  wrap.setAttribute("aria-label", t().knownBrands);
  box.setAttribute("aria-label", t().knownBrands);
  box.innerHTML = brands.map(b =>
    `<button type="button" class="chip brand-chip${state.brand === b ? " active" : ""}"
      data-brand-chip="${esc(b)}" aria-pressed="${state.brand === b}">${esc(b)} <span class="chip-count">${counts[b]}</span></button>`).join("");
}

/* ---------- moving announcement ticker ----------
   Restored at Aso's request on the clean homepage: one slim strip
   under the intro and above the hero banner. Items are honest and
   computed from the live catalogue/date only — current sale season,
   real live-deal count, real new-in-24h count and the trust line.
   The viewport stays LTR so the loop is seamless; each item uses
   dir="auto" so Arabic text reads correctly inside it. Touch,
   pointer, hover and keyboard focus pause the motion, and
   prefers-reduced-motion makes it static (see style.css). */
let tickerSignature = "";
function renderNewsTicker(show) {
  const ticker = $("newsTicker"), track = $("tickerTrack");
  if (!ticker || !track) return;
  const season = currentSeason(new Date());
  const newCount = state.deals.filter(isNew).length;
  const items = [];
  if (season && t().seasonBanners[season.key])
    items.push(t().seasonBanners[season.key]);
  if (state.deals.length) items.push(t().tickerLive(state.deals.length));
  if (newCount > 0) items.push(t().tickerNew(newCount));
  items.push(t().trustLine);
  ticker.hidden = !show || !state.deals.length || !items.length;
  ticker.setAttribute("aria-label", t().tickerLabel);
  const signature = [state.lang, season ? season.key : "",
    state.deals.length, newCount].join("::");
  if (signature === tickerSignature) return;
  tickerSignature = signature;
  const copy = duplicate => `<div class="ticker-copy"${duplicate ? ' aria-hidden="true"' : ""}>` +
    items.map(item => `<span class="ticker-item" dir="auto"><span class="ticker-mark" aria-hidden="true">✦</span><span>${esc(item)}</span></span>`).join("") +
    `</div>`;
  track.innerHTML = copy(false) + copy(true);
}
function bindNewsTicker() {
  const ticker = $("newsTicker");
  if (!ticker) return;
  const pause = () => ticker.classList.add("paused");
  const resume = () => ticker.classList.remove("paused");
  ticker.addEventListener("touchstart", pause, {passive: true});
  ticker.addEventListener("touchend", resume, {passive: true});
  ticker.addEventListener("touchcancel", resume, {passive: true});
  ticker.addEventListener("pointerdown", pause);
  ticker.addEventListener("pointerup", resume);
  ticker.addEventListener("pointercancel", resume);
  ticker.addEventListener("pointerleave", resume);
  ticker.addEventListener("mouseenter", pause);
  ticker.addEventListener("mouseleave", resume);
  ticker.addEventListener("focusin", pause);
  ticker.addEventListener("focusout", resume);
}

/* ---------- hero slider (Aso, 2026-12-20) ----------
   Clean homepage (Aso, 2026-12-20 evening): search, intro, this
   compact auto-rotating banner of the strongest discounted
   known-brand deals (tap opens the deal sheet), slim season
   banner, featured deal, grid. Department circles, quick tabs
   and known brands live in the side menu; the slim moving ticker
   sits above this banner and the trust line stays in the footer.
   Rebuilds from the catalogue on every import, shows only on the
   unfiltered homepage, respects prefers-reduced-motion. */
let heroIndex = 0, heroCount = 0, heroTimer = null;
let heroPaused = false, heroSignature = "";
function heroDeals() {
  const feat = featuredDeal();
  const pool = tierFirst(state.deals.filter(d => d.image &&
    d.price != null && hasVerifiedDiscount(d) && imageTier(d) < 2 &&
    (!feat || d.url !== feat.url)).sort(bestDealsCompare));
  /* Rotate the strongest discounted known-brand pool by visit/day;
     the rest remains as fallback so the slider still fills. */
  const knownPool = pool.filter(isKnownBrand);
  const orderedPool = [...rotatedDeals(knownPool.slice(0, 30), "hero"),
    ...knownPool.slice(30), ...pool.filter(d => !isKnownBrand(d))];
  const picked = [], brands = new Set(), images = new Set();
  const take = d => {
    if (picked.length >= 5 || images.has(d.image)) return;
    if (d.brand && brands.has(d.brand)) return;
    if (isAccessoryDeal(d) &&
        picked.filter(isAccessoryDeal).length >= 1) return;
    if (picked.length && dealTypeKey(d) &&
        dealTypeKey(d) === dealTypeKey(picked[picked.length - 1])) return;
    picked.push(d); images.add(d.image);
    if (d.brand) brands.add(d.brand);
  };
  /* One partner product leads the slider (tracked link, rotates
     per entry); the remaining slides stay strongest discounted
     known-brand deals. */
  const partnerAll = rotatedDeals(state.deals.filter(d =>
    d.partner && d.image && d.price != null && imageTier(d) < 2 &&
    (!feat || d.url !== feat.url)), "hero-partner");
  const partnerPool = [
    ...partnerAll.filter(d => isDisplayableImage(d) && !isAccessoryDeal(d)),
    ...partnerAll.filter(d => !(isDisplayableImage(d) && !isAccessoryDeal(d)))];
  if (partnerPool.length) take(partnerPool[0]);
  orderedPool.filter(isKnownBrand).forEach(take);
  if (picked.length < 4) orderedPool.forEach(take);
  return picked;
}
function reducedMotion() {
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function setHeroSlide(i) {
  if (!heroCount) return;
  heroIndex = ((i % heroCount) + heroCount) % heroCount;
  const track = $("heroTrack");
  if (track) track.style.transform =
    "translateX(" + (-heroIndex * 100) + "%)";
  document.querySelectorAll(".hero-slide").forEach((el, n) =>
    el.setAttribute("aria-hidden", String(n !== heroIndex)));
  document.querySelectorAll(".hero-dot").forEach((el, n) => {
    el.classList.toggle("active", n === heroIndex);
    el.setAttribute("aria-selected", String(n === heroIndex));
  });
}
function startHeroTimer() {
  if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
  if (heroCount < 2 || reducedMotion()) return;
  heroTimer = setInterval(() => {
    const box = $("heroSlider");
    if (heroPaused || document.hidden || !box || box.hidden) return;
    setHeroSlide(heroIndex + 1);
  }, 4200);
}
function renderHeroTicker(show) {
  const slider = $("heroSlider");
  if (!slider) return;
  const deals = show ? heroDeals() : [];
  const signature = [show, state.lang, state.country || "",
    state.deals.length,
    deals.map(d => d.url).join("|")].join("::");
  slider.hidden = !show || !deals.length;
  if (signature === heroSignature) { startHeroTimer(); return; }
  heroSignature = signature;
  heroCount = deals.length;
  heroIndex = 0;
  slider.setAttribute("aria-label", t().topDeals);
  $("heroTrack").innerHTML = deals.map(d => {
    const pct = d.discount_pct || effectiveDiscountPct(d);
    return `<article class="hero-slide" data-open-deal="${esc(d.url)}"
      role="button" tabindex="0" aria-label="${esc(dealTitle(d))}">
      <div class="hero-copy" dir="${state.lang === "ar" ? "rtl" : "ltr"}">
        <div class="hero-eyebrow">${esc(d.partner ? t().partnerBadge + " · " + (d.store || d.brand || "") : t().topDeals)}</div>
        <div class="hero-brand">${esc(d.brand || d.source || "")}</div>
        <h3 class="hero-title">${esc(dealTitle(d))}</h3>
        <div class="hero-price-row">
          ${pct ? `<span class="hero-badge">-${pct}%</span>` : ""}
          <span class="hero-price">${esc(fmtPrice(d))}</span>
          ${oldPriceHtml(d)}
        </div>
      </div>
      <div class="hero-media media-${imageStyleOf(d)}"${mediaBgAttr(d)}><img ${imgAttrs(d, true)}></div>
    </article>`;
  }).join("");
  $("heroDots").innerHTML = deals.map((d, n) =>
    `<button type="button" class="hero-dot" role="tab"
      data-hero-dot="${n}" aria-label="${esc((d.brand || "") + " " + (n + 1))}"></button>`).join("");
  setHeroSlide(0);
  startHeroTimer();
}
function bindHeroTicker() {
  const slider = $("heroSlider");
  if (!slider) return;
  const pause = () => { heroPaused = true; };
  const resume = () => { heroPaused = false; };
  slider.addEventListener("mouseenter", pause);
  slider.addEventListener("mouseleave", resume);
  slider.addEventListener("focusin", pause);
  slider.addEventListener("focusout", resume);
  slider.addEventListener("touchstart", pause, {passive: true});
  slider.addEventListener("touchend", resume, {passive: true});
  let startX = null;
  slider.addEventListener("pointerdown", e => { startX = e.clientX; pause(); });
  slider.addEventListener("pointerup", e => {
    resume();
    if (startX == null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) < 40) return;
    /* Swiping left advances in LTR; in Arabic the page is RTL, so
       the natural advance swipe is to the right. */
    const advance = state.lang === "ar" ? dx > 0 : dx < 0;
    setHeroSlide(heroIndex + (advance ? 1 : -1));
    startHeroTimer();
  });
  slider.addEventListener("pointercancel", () => { startX = null; resume(); });
  $("heroDots").addEventListener("click", e => {
    const dot = e.target.closest("[data-hero-dot]");
    if (!dot) return;
    setHeroSlide(Number(dot.dataset.heroDot));
    startHeroTimer();
  });
}
function renderMenu() {
  renderPartnerStores();
  renderCodes();
  const deptCounts = countBy(state.deals, "department");
  /* Departments accordion: expandable to subcategories, counts real,
     empty departments/subcategories hidden. */
  let deptHtml = menuRow(state.department === "all", "department", "all",
    t().allDeals, state.loaded ? state.deals.length : null);
  DEPARTMENTS.filter(d => deptCounts[d] > 0).forEach(d => {
    const expanded = state.expandedDept === d;
    deptHtml += `<div class="dept-group">
      <button type="button" class="menu-row dept-row${state.department === d ? " active" : ""}"
        data-department="${d}" aria-pressed="${state.department === d}"
        aria-expanded="${expanded}">
        <span class="menu-row-label">${esc(t().departments[d])}</span>
        <span class="menu-count">${deptCounts[d]}</span>
        <span class="dept-chevron${expanded ? " open" : ""}" aria-hidden="true">›</span>
      </button>`;
    if (expanded) {
      const inDept = state.deals.filter(x => x.department === d);
      const subCounts = countBy(inDept, "subcategory");
      deptHtml += `<div class="dept-subs">` +
        menuRow(state.department === d && state.subcategory === "all",
          "subcategory", "all", t().departments.all, inDept.length, " sub-row") +
        (SUBCATEGORIES[d] || []).filter(sc => subCounts[sc] > 0)
          .map(sc => menuRow(state.department === d && state.subcategory === sc,
            "subcategory", sc, t().subcategories[sc] || sc, subCounts[sc],
            " sub-row")).join("") +
        `</div>`;
    }
    deptHtml += `</div>`;
  });
  $("deptMenu").innerHTML = deptHtml;

  /* Discount % divisions (verified discount_pct only) */
  const discPool = poolExcept("discount");
  const bandCount = band => discPool.filter(d => (d.discount_pct || 0) >= band).length;
  const bands = [[0, t().allDiscounts], [30, t().off30], [50, t().quick.off50],
    [70, t().off70]];
  $("discountMenu").innerHTML = bands
    .filter(([band]) => band === 0 || bandCount(band) > 0)
    .map(([band, label]) => menuRow(state.minDiscount === band, "discount-band",
      band, label, !state.loaded ? null : band === 0 ? discPool.length : bandCount(band))).join("");
  $("discountVal").textContent = state.minDiscount + "%";
  const range = $("discountRange");
  if (document.activeElement !== range) range.value = state.minDiscount;

  /* Budget */
  const budgetPool = poolExcept("budget");
  const budgetCount = q => budgetPool.filter(d =>
    q === "newToday" ? isNew(d)
      : eurValue(d) != null && eurValue(d) < (q === "under20" ? 20 : 50)).length;
  $("budgetMenu").innerHTML = ["under20", "under50", "newToday"]
    .filter(q => budgetCount(q) > 0)
    .map(q => menuRow(state.quick === q, "quick", q, quickLabel(q),
      budgetCount(q))).join("");

  /* Popular brands: only brands that actually have deals (within the
     selected department/subcategory), most deals first. */
  const brandCounts = countBy(poolExcept("brand"), "brand");
  const brands = Object.keys(brandCounts)
    .sort((a, b) => brandCounts[b] - brandCounts[a] || a.localeCompare(b))
    .slice(0, 16);
  $("brandMenu").innerHTML =
    menuRow(state.brand === "all", "brand", "all", t().allBrands, null) +
    brands.map(b => menuRow(state.brand === b, "brand", b, b,
      brandCounts[b])).join("");

  $("regionChips").innerHTML = REGIONS.map(r => {
    const n = r === "all" ? state.deals.length
      : state.deals.filter(d => (d.region || (d.country === "US" ? "america" : "europe")) === r).length;
    return `<button type="button" class="chip${state.region === r ? " active" : ""}"
      data-region="${r}">${esc(t().regions[r])}${state.loaded ? ` <span class="chip-count">${n}</span>` : ""}</button>`;
  }).join("");
  $("sortChips").innerHTML = MAIN_SORTS.map(so =>
    `<button type="button" class="chip${state.sort === so ? " active" : ""}"
      data-sort="${so}">${esc(t().sorts[so])}</button>`).join("");
  $("giftWhoChips").innerHTML = ["women", "men", "kids", "beauty"]
    .map(w => chipBtn(state.giftWho === w, "gift-who", w, t().departments[w], null)).join("");
  $("giftBudgetChips").innerHTML =
    [[20, budgetLabel(20)], [50, budgetLabel(50)], [100, budgetLabel(100)], ["any", t().anyBudget]]
    .map(([v, label]) => chipBtn(String(state.giftBudget) === String(v),
      "gift-budget", v, label, null)).join("");
  renderGift();
  const alertSel = $("alertCategory");
  const prevAlert = alertSel.value || "all";
  alertSel.innerHTML =
    `<option value="all">${esc(t().allCategories)}</option>` +
    DEPARTMENTS.filter(d => deptCounts[d] > 0)
      .map(d => `<option value="${d}">${esc(t().departments[d])}</option>`).join("");
  alertSel.value = [...alertSel.options].some(o => o.value === prevAlert)
    ? prevAlert : "all";
  const clearBtn = $("drawerClearBtn");
  if (clearBtn) clearBtn.hidden = !(state.department !== "all" ||
    state.subcategory !== "all" || state.brand !== "all" || state.query ||
    state.minDiscount > 0 || state.quick !== "all" ||
    state.region !== "all" || state.tab !== "best");
  renderHeading();
}
function renderHeading() {
  let title = state.tab !== "best" ? tabLabel(state.tab) : t().allDeals;
  if (state.department !== "all") {
    title = t().departments[state.department] || title;
    if (state.subcategory !== "all")
      title += " · " + (t().subcategories[state.subcategory] || state.subcategory);
  }
  $("browseTitle").textContent = title;
  const chips = [];
  /* Department is shown by the chip row + heading — no duplicate pill. */
  if (state.brand !== "all") chips.push(["brand", state.brand]);
  if (state.minDiscount > 0) chips.push(["discount", state.minDiscount + "%+"]);
  if (state.quick !== "all") chips.push(["quick", quickLabel(state.quick)]);
  if (state.region !== "all") chips.push(["region", t().regions[state.region]]);
  if (state.query) chips.push(["query", "“" + state.query + "”"]);
  const box = $("activeFilters");
  box.hidden = chips.length === 0;
  box.innerHTML = chips.map(([key, label]) =>
    `<button type="button" class="active-chip" data-clear-filter="${key}"
      aria-label="${esc(t().clearFilters)}: ${esc(label)}">${esc(label)} <span aria-hidden="true">✕</span></button>`).join("");
}
function clearAllFilters(push = true) {
  if (push) pushHistory();
  state.department = "all"; state.subcategory = "all"; state.brand = "all";
  state.query = ""; state.region = "all"; state.expandedDept = null;
  state.minDiscount = 0; state.sort = "discount"; state.quick = "all";
  state.tab = "best";
  state.page = 1;
  $("searchInput").value = "";
  renderMenu(); renderBrowse();
}

function renderGift() {
  const box = $("giftResults"), empty = $("giftEmpty");
  if (!box) return;
  if (!state.giftWho || !state.giftBudget) {
    box.hidden = true; empty.hidden = true; return;
  }
  const cap = state.giftBudget === "any" ? Infinity : Number(state.giftBudget);
  const list = state.deals
    .filter(d => d.department === state.giftWho && d.image &&
      eurValue(d) != null && eurValue(d) <= cap)
    .sort(bestDealsCompare)
    .slice(0, 8);
  box.hidden = list.length === 0;
  empty.hidden = list.length > 0;
  box.innerHTML = list.map(d => dealCard(d, true)).join("");
}
async function shareText(title, text, url, btn) {
  const payload = {title, text, url};
  try {
    if (navigator.share) { await navigator.share(payload); return; }
    throw new Error("no web share");
  } catch (e) {
    if (e && e.name === "AbortError") return;
    try {
      await navigator.clipboard.writeText(text + " " + url);
    } catch (e2) {
      const ta = document.createElement("textarea");
      ta.value = text + " " + url; document.body.appendChild(ta);
      ta.select(); document.execCommand("copy"); ta.remove();
    }
    if (btn) {
      const old = btn.innerHTML;
      btn.innerHTML = "✓";
      btn.title = t().copied;
      setTimeout(() => { btn.innerHTML = old; }, 2000);
    }
  }
}
function renderStatic() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const v = t()[el.dataset.i18n];
    if (typeof v === "string") el.textContent = v;
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => {
    const v = t()[el.dataset.i18nPh];
    if (typeof v === "string") el.placeholder = v;
  });
  if ($("howCards")) $("howCards").innerHTML = t().how.map(([icon, title, text]) =>
    `<div class="how-card"><div class="how-icon">${icon}</div>
     <div><h3>${esc(title)}</h3><p>${esc(text)}</p></div></div>`).join("");
  if ($("trustList")) $("trustList").innerHTML = t().trust.map(item =>
    `<li><span class="trust-check">✓</span><span>${esc(item)}</span></li>`).join("");
  $("blogArticles").innerHTML = BLOG.map(entry => {
    const a = entry[state.lang] || entry.en;
    return `<article class="article"><div class="eyebrow" style="margin-top:0">${esc(a.eyebrow)}</div>
     <h3>${esc(a.title)}</h3>${a.body.map(p => `<p>${esc(p)}</p>`).join("")}
     <ul>${a.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul></article>`;
  }).join("");
  document.querySelectorAll(".lang-box").forEach(b =>
    b.classList.toggle("active", b.dataset.lang === state.lang));
  document.querySelectorAll("[data-lang-header]").forEach(b => {
    b.classList.toggle("active", b.dataset.langHeader === state.lang);
    b.setAttribute("aria-pressed", b.dataset.langHeader === state.lang);
    b.setAttribute("aria-label", t().language + ": " + b.textContent.trim());
  });
  renderCountrySelectors();
  $("menuBtn").setAttribute("aria-label", t().menu);
  $("sideMenu").setAttribute("aria-label", t().menu);
  $("drawerClose").setAttribute("aria-label", t().close);
  $("detailClose").setAttribute("aria-label", t().close);
  updateInstallUI();
}

function renderNav() {
  const current = (location.hash.replace("#/", "") || "browse").split("?")[0];
  const link = ([view, key, paths], withIcon) =>
    `<a href="#/${view}" class="${current === view ? "active" : ""}">
       ${withIcon ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>` : ""}
       <span>${esc(t()[key])}</span></a>`;
  $("bottomNav").innerHTML = NAV.map(n => link(n, true)).join("");
  $("topnav").innerHTML = NAV.map(n => link(n, false)).join("");
}

/* ---------- outfits: suggestions + builder board ---------- */
const BOARD_SLOTS = ["top", "bottom", "shoes", "bag", "perfume"];
function slotLabel(slot) {
  return {top: t().slotTop, bottom: t().slotBottom, shoes: t().slotShoes,
    bag: t().slotBag, perfume: t().slotPerfume}[slot];
}
function pricedPool(filter) {
  return state.deals.filter(d => d.price != null && d.image && filter(d))
    .sort(bestDealsCompare);
}
/* One EUR total for any mix of currencies (≈ when any item was
   converted); currencies without a known rate stay separate. */
function totalsByCurrency(items) {
  let eur = 0, converted = false, priced = false;
  const unknown = {};
  items.forEach(d => {
    if (d.price == null) return;
    priced = true;
    const v = eurValue(d);
    if (v == null) unknown[d.currency] = (unknown[d.currency] || 0) + d.price;
    else { eur += v; if (d.currency !== displayCurrency()) converted = true; }
  });
  if (!priced) return "";
  const parts = [];
  if (eur > 0 || !Object.keys(unknown).length) parts.push(converted ? fmtEur(eur, true) : fmtAmount(Math.round(eur*FX_PER_EUR[displayCurrency()]*100)/100, displayCurrency()));
  Object.entries(unknown).forEach(([cur, sum]) =>
    parts.push(fmtAmount(Math.round(sum * 100) / 100, cur)));
  return parts.join(" + ");
}
/* Suggested outfits: only complete sets of real priced deals,
   same currency; the total displays in EUR like everywhere else.
   The flat-lay card blends each piece into one neutral field, so
   pieces whose photos can blend (clean product shots first, then
   not-yet-classified) are preferred over model/scene photos that
   would show as rectangles inside the card. */
function flatLayPool(filter) {
  const rank = d => imageStyleOf(d) === "clean" ? 0
    : imageStyleOf(d) === "studio" ? 1
    : imageStyleOf(d) === "unknown" ? 2 : 3;
  return pricedPool(d => filter(d) && isDisplayableImage(d)).sort((a, b) =>
    rank(a) - rank(b) || bestDealsCompare(a, b));
}
function suggestedOutfits() {
  const out = [];
  const used = new Set();
  for (const gender of ["women", "men"]) {
    for (const currency of ["EUR", "GBP", "PLN"]) {
      const clothing = flatLayPool(d => d.department === gender &&
        d.subcategory === "clothing" && d.currency === currency);
      const shoes = flatLayPool(d => d.department === gender &&
        d.subcategory === "shoes" && d.currency === currency);
      const extra = flatLayPool(d => d.currency === currency &&
        ((d.department === gender &&
          ["bags", "accessories", "perfume", "grooming"].includes(d.subcategory)) ||
         (gender === "women" && d.department === "beauty" &&
          d.subcategory === "perfume")));
      const rounds = Math.min(clothing.length, shoes.length, extra.length, 2);
      for (let i = 0; i < rounds && out.length < 6; i++) {
        const items = [clothing[i], shoes[i], extra[i]];
        if (items.some(d => used.has(d.url))) continue;
        items.forEach(d => used.add(d.url));
        out.push({gender, items});
      }
    }
  }
  return out;
}
function renderSuggested() {
  const list = suggestedOutfits();
  $("noSuggested").hidden = list.length > 0;
  $("suggestedOutfits").innerHTML = list.map((o, i) => `
    <article class="suggested-card">
      <span class="style-count">${esc(t().styleLabel)} ${i + 1} / ${list.length}</span>
      <div class="collage">${o.items.map((d, j) =>
        `<a class="${j === 0 ? "collage-main" : "collage-side"} media-${imageStyleOf(d)}"${mediaBgAttr(d)} href="${esc(d.url)}" target="_blank" rel="noopener nofollow">
           <img src="${esc(d.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></a>`).join("")}
      </div>
      <details class="suggested-details">
        <summary class="see-products">${esc(t().seeProducts)}</summary>
        <div class="suggested-body">
          <span class="deal-badge">${esc(t().departments[o.gender])}</span>
          <ul>${o.items.map(d => `<li><a href="${esc(d.url)}" target="_blank"
            rel="noopener nofollow">${esc(dealTitle(d))}</a> — ${priceHtml(d)}</li>`).join("")}</ul>
          <div class="deal-price-row"><span class="deal-price">${esc(totalsByCurrency(o.items))}</span>
            <span class="muted small">${esc(t().outfitTotal)}</span></div>
          <button type="button" class="btn btn-dark deal-cta" data-use-outfit="${i}">${esc(t().useOutfit)}</button>
        </div>
      </details>
    </article>`).join("");
  state._suggested = list;
}
function boardDeal(slot) {
  const url = state.board[slot];
  return url ? state.deals.find(d => d.url === url) || null : null;
}
function setBoard(slot, deal) {
  if (deal) state.board[slot] = deal.url; else delete state.board[slot];
  store.set("board", state.board);
  renderBoard();
}
function renderBoard() {
  $("outfitBoard").innerHTML = BOARD_SLOTS.map(slot => {
    const deal = boardDeal(slot);
    return `<div class="board-slot slot-${slot}${deal ? " filled" : ""}"
        data-slot="${slot}" role="button" tabindex="0"
        aria-label="${esc(slotLabel(slot))}">
      <span class="board-slot-label">${esc(slotLabel(slot))}</span>
      ${deal ? `<img src="${esc(deal.image || "")}" alt="" loading="lazy"
          referrerpolicy="no-referrer" onerror="this.remove()">
        <span class="board-slot-title">${esc(dealTitle(deal))}</span>
        <span class="board-slot-price">${priceHtml(deal)}</span>
        <button type="button" class="board-remove" data-remove-slot="${slot}"
          aria-label="Remove">✕</button>`
      : `<span class="board-slot-empty">＋</span>`}
    </div>`;
  }).join("");
  const items = BOARD_SLOTS.map(boardDeal).filter(Boolean);
  $("boardTotal").textContent = items.length
    ? t().boardTotal + ": " + totalsByCurrency(items)
    : t().tapSlot;
}
function pickerPool(slot) {
  const match = {
    top: d => d.subcategory === "clothing" && !isBottom(d),
    bottom: d => d.subcategory === "clothing" && isBottom(d),
    shoes: d => d.subcategory === "shoes",
    bag: d => ["bags", "accessories"].includes(d.subcategory),
    perfume: d => ["perfume", "makeup", "grooming", "skincare"].includes(d.subcategory),
  }[slot];
  let pool = pricedPool(d => match(d) &&
    ["women", "men", "beauty"].includes(d.department));
  if (!pool.length && slot === "bottom")
    pool = pricedPool(d => d.subcategory === "clothing");
  return pool.slice(0, 12);
}
function openPicker(slot) {
  state.pickerSlot = slot;
  $("slotPickerTitle").textContent = t().pickFor + " " + slotLabel(slot);
  $("slotPickerList").innerHTML = pickerPool(slot).map(d => `
    <button type="button" class="picker-item" data-pick="${esc(d.url)}">
      <img src="${esc(d.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
      <span class="picker-title">${esc(dealTitle(d))}</span>
      <span class="picker-price">${priceHtml(d)}</span>
    </button>`).join("");
  $("slotPicker").hidden = false;
}
function shuffleBoard() {
  BOARD_SLOTS.forEach(slot => {
    const pool = pickerPool(slot);
    if (pool.length) state.board[slot] =
      pool[Math.floor(Math.random() * Math.min(pool.length, 6))].url;
  });
  store.set("board", state.board);
  renderBoard();
}
function renderOutfit() {
  renderSuggested();
  renderBoard();
  renderSavedOutfits();
}
function renderSavedOutfits() {
  const box = $("savedOutfits");
  if (!state.outfits.length) {
    box.innerHTML = `<p class="muted">${esc(t().noSavedOutfits)}</p>`; return;
  }
  box.innerHTML = state.outfits.map((o, i) => {
    const items = o.items || [];
    return `<div class="saved-outfit"><strong>#${i + 1}</strong>
      <span class="muted"> • ${esc(t().outfitTotal)}: ${esc(totalsByCurrency(items) || "—")}</span>
      <button type="button" class="mini-btn" data-share-outfit="${i}">${esc(t().share)}</button>
      <ul>${items.map(d => `<li><a href="${esc(d.url)}" target="_blank" rel="noopener nofollow">${esc(dealTitle(d))}</a>
        ${d.price != null ? " — " + priceHtml(d) : ""}</li>`).join("")}</ul></div>`;
  }).join("");
}

/* ---------- saved & alerts ---------- */
function renderSaved() {
  const list = state.deals.filter(d => state.saved.has(d.url));
  $("savedGrid").innerHTML = list.map(dealCard).join("");
  $("savedEmpty").hidden = list.length > 0;
}
function alertMatches(alert) {
  const q = (alert.keyword || "").toLowerCase();
  return state.deals.filter(d =>
    (alert.category === "all" || d.department === alert.category ||
      d.subcategory === alert.category || d.brand === alert.keyword) &&
    (!q || (allTitles(d) + " " + (d.excerpt || "") + " " + (d.brand || ""))
      .toLowerCase().includes(q)));
}
function renderAlerts() {
  const box = $("alertList");
  if (!state.alerts.length) {
    box.innerHTML = `<div class="empty-state"><p>${esc(t().noAlerts)}</p></div>`; return;
  }
  box.innerHTML = state.alerts.map((a, i) => {
    const matches = alertMatches(a);
    return `<div class="alert-item">
      <div class="alert-item-head"><strong>${esc(a.keyword || t().departments[a.category] || t().subcategories[a.category] || "")}</strong>
        <span class="alert-match">${esc(t().matchesNow(matches.length))}</span>
        <button type="button" class="alert-remove" data-remove-alert="${i}" aria-label="Remove alert">✕</button></div>
      ${matches.length ? `<ul class="alert-deals">${matches.slice(0, 3).map(d =>
        `<li><a href="${esc(d.url)}" target="_blank" rel="noopener nofollow">${esc(dealTitle(d))}</a>
         ${d.price != null ? " — " + priceHtml(d) : ""}</li>`).join("")}</ul>` : ""}
    </div>`;
  }).join("");
}

const COUNTRY_FLAGS = {SE:"\u{1F1F8}\u{1F1EA}",EU:"\u{1F1EA}\u{1F1FA}",GB:"\u{1F1EC}\u{1F1E7}",PL:"\u{1F1F5}\u{1F1F1}",DK:"\u{1F1E9}\u{1F1F0}",NO:"\u{1F1F3}\u{1F1F4}",CH:"\u{1F1E8}\u{1F1ED}",US:"\u{1F1FA}\u{1F1F8}"};
function renderCountrySelectors() {
  /* Tappable buttons, not a native <select>: on iOS, picking the
     already-selected value fires no change event, so prices appeared
     not to change. A tap always applies immediately. */
  const current = state.country || (state.lang === "sv" ? "SE" : "EU");
  const btns = Object.keys(COUNTRY_CURRENCY).map(c =>
    `<button type="button" class="country-btn${c===current?" active":""}" data-country="${c}" aria-pressed="${c===current}"><span class="flag">${COUNTRY_FLAGS[c]}</span><span>${esc(t().countries[c])}</span></button>`).join("");
  ["countrySelectMenu","countrySelectMe"].forEach(id => {
    const el = $(id); if (el) { el.innerHTML = btns;
      el.setAttribute("aria-label", t().country); }
  });
}
function applyCountry(code) {
  if (!COUNTRY_CURRENCY[code]) return;
  state.country = code; store.set("country", code);
  state.page = 1;
  renderStatic(); renderMenu(); renderBrowse(); renderSaved();
  renderAlerts(); renderOutfit();
  if (state.detailUrl) openDealDetail(state.detailUrl);
}
/* ---------- language ---------- */
/* ---------- season banner (date-driven, honest general wording) ----------
   Slim announcement above the deals during known sale seasons; hidden
   outside them. Ramadan/Eid move every year, so no date logic for them.
   Dismissal is remembered per season instance (teaser and the sale
   itself are separate, so the start announcement still appears). */
function currentSeason(now) {
  const y = now.getFullYear(), md = (now.getMonth() + 1) * 100 + now.getDate();
  if (md >= 1220 && md <= 1225) return {id: "mellandagsrea-teaser-" + y, key: "mellandagsreaTeaser"};
  if (md >= 1226) return {id: "mellandagsrea-" + y, key: "mellandagsrea"};
  if (md <= 106) return {id: "mellandagsrea-" + (y - 1), key: "mellandagsrea"};
  if (md <= 131) return {id: "january-" + y, key: "january"};
  if (md >= 620 && md <= 731) return {id: "summer-" + y, key: "summer"};
  if (md >= 801 && md <= 910) return {id: "back-to-school-" + y, key: "backToSchool"};
  if (md >= 1108 && md <= 1112) return {id: "singles-day-" + y, key: "singlesDay"};
  /* Black Friday week: Mon-Sun around the last Friday of November */
  const nov30 = new Date(y, 10, 30);
  const bf = new Date(y, 10, 30 - ((nov30.getDay() - 5 + 7) % 7));
  const mon = new Date(bf); mon.setDate(bf.getDate() - 4);
  const sun = new Date(bf); sun.setDate(bf.getDate() + 2);
  const day = new Date(y, now.getMonth(), now.getDate());
  if (day >= mon && day <= sun) return {id: "black-friday-" + y, key: "blackFriday"};
  return null;
}
function renderSeasonBanner() {
  const banner = $("seasonBanner");
  if (!banner) return;
  const season = currentSeason(new Date());
  const dismissed = store.get("seasonDismissed", {});
  if (!season || dismissed[season.id] || !t().seasonBanners[season.key]) {
    banner.hidden = true;
    return;
  }
  $("seasonBannerText").textContent = t().seasonBanners[season.key];
  $("seasonBannerClose").setAttribute("aria-label", t().seasonDismiss);
  banner.dataset.seasonId = season.id;
  banner.hidden = false;
}

function applyLanguage(lang) {
  state.lang = I18N[lang] ? lang : "en";
  store.set("lang", state.lang);
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  renderStatic(); renderSeasonBanner(); renderMenu(); renderNav(); renderBrowse();
  renderSaved(); renderAlerts(); renderOutfit();
  if (state.detailUrl) openDealDetail(state.detailUrl);
}

/* ---------- routing ---------- */
const VIEWS = ["browse", "outfits", "saved", "alerts", "me", "blog"];
function route() {
  let view = (location.hash.replace("#/", "") || "browse").split("?")[0].split("/")[0];
  if (!VIEWS.includes(view)) view = "browse";
  const wasRestoring = restoringNav;
  restoringNav = false;
  if (view !== currentView) {
    if (!wasRestoring && !suppressRoutePush && VIEWS.includes(currentView))
      pushHistory();
    currentView = view;
  }
  suppressRoutePush = false;
  VIEWS.forEach(v => { $("view-" + v).hidden = v !== view; });
  renderNav();
  if (view === "saved") renderSaved();
  if (view === "alerts") renderAlerts();
  if (view === "outfits") renderOutfit();
  updateBackBtn();
  if (!wasRestoring) window.scrollTo({top: 0});
  openDeepLinkedDeal();
}

/* ---------- pull to refresh (Aso, 2026-12-21) ----------
   A strong downward pull from the very top of the unfiltered
   homepage rotates the deals immediately — new seed, new hero,
   featured and first grid page — without reloading the page.
   Ordinary scrolling is untouched: the gesture only arms at
   scrollTop 0 on the homepage with no filter active, needs an
   80px pull, and filtered/department/search views keep their
   stable discounted-first order. */
const PULL_REFRESH_THRESHOLD = 80;
function pullRefreshEligible() {
  return currentView === "browse" && isUnfilteredHomepage() &&
    window.scrollY <= 0 && state.deals.length > 0 &&
    !document.body.classList.contains("drawer-open") &&
    !document.body.classList.contains("detail-open");
}
function rotateHomepageNow() {
  const beforeFeatured = featuredDeal() ? featuredDeal().url : "";
  const beforeHero = heroDeals().map(d => d.url).join("|");
  const beforeGrid = filteredDeals().slice(0, PAGE_SIZE)
    .map(d => d.url).join("|");
  /* Regenerate the seed until the visible face actually changes
     (featured, hero order and first page), so a pull never looks
     like it did nothing. A few tries always suffice. */
  for (let i = 0; i < 12; i++) {
    state.homeSeed = homepageRotationSeed();
    const feat = featuredDeal();
    const hero = heroDeals().map(d => d.url).join("|");
    const grid = filteredDeals().slice(0, PAGE_SIZE)
      .map(d => d.url).join("|");
    if ((!feat || feat.url !== beforeFeatured) &&
        hero !== beforeHero && grid !== beforeGrid) break;
  }
  state.page = 1;
  renderBrowse();
}
function bindPullRefresh() {
  const indicator = $("pullRefresh");
  if (!indicator) return;
  const label = indicator.querySelector(".pull-refresh-label");
  let startY = null, startX = null, pull = 0, armed = false;
  const setIndicator = (dy, ready, refreshing) => {
    const shown = Math.min(dy, 110);
    indicator.style.transform =
      "translate(-50%, " + (shown - 56) + "px)";
    indicator.style.opacity = dy > 8 || refreshing ? "1" : "0";
    indicator.classList.toggle("ready", !!ready);
    indicator.classList.toggle("refreshing", !!refreshing);
    if (label) label.textContent = refreshing
      ? t().refreshingDeals
      : ready ? t().releaseRefresh : t().pullRefresh;
  };
  const reset = () => {
    startY = null; startX = null; pull = 0; armed = false;
    setIndicator(0, false, false);
  };
  document.addEventListener("touchstart", e => {
    if (e.touches.length !== 1 || !pullRefreshEligible()) return;
    if (e.target.closest &&
        e.target.closest("input, textarea, select, .side-menu, " +
          ".detail-sheet, .install-sheet")) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    pull = 0; armed = true;
  }, {passive: true});
  document.addEventListener("touchmove", e => {
    if (!armed || startY === null || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startY;
    const dx = e.touches[0].clientX - startX;
    /* Upward or sideways movement is ordinary scrolling/swiping:
       disarm and let the page behave normally. */
    if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) { reset(); return; }
    if (window.scrollY > 0) { reset(); return; }
    pull = dy;
    /* Stop the browser's own pull-to-reload / rubber-banding so
       the page does not flash; we rotate in place instead. */
    if (e.cancelable) e.preventDefault();
    setIndicator(pull, pull >= PULL_REFRESH_THRESHOLD, false);
  }, {passive: false});
  const finish = () => {
    if (!armed) return;
    const shouldRefresh = pull >= PULL_REFRESH_THRESHOLD &&
      pullRefreshEligible();
    armed = false; startY = null; startX = null; pull = 0;
    if (!shouldRefresh) { setIndicator(0, false, false); return; }
    setIndicator(64, true, true);
    rotateHomepageNow();
    setTimeout(() => setIndicator(0, false, false), 650);
  };
  document.addEventListener("touchend", finish, {passive: true});
  document.addEventListener("touchcancel", reset, {passive: true});
}

/* ---------- events ---------- */
function bindEvents() {
  bindPullRefresh();
  bindNewsTicker();
  bindHeroTicker();
  $("seasonBannerClose").addEventListener("click", () => {
    const banner = $("seasonBanner");
    const dismissed = store.get("seasonDismissed", {});
    if (banner.dataset.seasonId) dismissed[banner.dataset.seasonId] = true;
    store.set("seasonDismissed", dismissed);
    banner.hidden = true;
  });
  /* collapsible side-menu sections (departments stay open) */
  document.querySelectorAll(".menu-collapse-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const body = $(btn.getAttribute("aria-controls"));
      if (!body) return;
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      body.hidden = open;
    });
  });
  $("searchInput").addEventListener("input", e => {
    const q = e.target.value.trim();
    if ((!state.query && q) || (state.query && !q)) pushHistory();
    state.query = q; state.page = 1;
    renderHeading(); renderBrowse();
  });
  /* side menu (drawer on mobile, persistent sidebar on desktop) */
  const isDesktop = () => window.matchMedia("(min-width:1024px)").matches;
  let lastFocus = null;
  const openDrawer = () => {
    if (isDesktop()) return;
    lastFocus = document.activeElement;
    updateBackBtn();
    document.body.classList.add("drawer-open");
    $("drawerBackdrop").hidden = false;
    $("menuBtn").setAttribute("aria-expanded", "true");
    $("drawerClose").focus();
  };
  const closeDrawer = () => {
    document.body.classList.remove("drawer-open");
    $("drawerBackdrop").hidden = true;
    $("menuBtn").setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };
  const closeDrawerIfMobile = () => { if (!isDesktop()) closeDrawer(); };
  const goBrowse = () => {
    if ((location.hash.replace("#/", "") || "browse") !== "browse") {
      suppressRoutePush = true;
      location.hash = "#/browse";
    }
  };
  $("menuBtn").addEventListener("click", openDrawer);
  $("drawerClose").addEventListener("click", closeDrawer);
  $("drawerBack").addEventListener("click", closeDrawer);
  document.querySelectorAll(".menu-link").forEach(link =>
    link.addEventListener("click", () => {
      closeDrawerIfMobile();
      if (link.dataset.scrollGift)
        setTimeout(() => $("giftFinder")?.scrollIntoView({behavior: "smooth"}), 80);
    }));
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && state.detailUrl) { closeDealDetail(); return; }
    if (e.key === "Escape" && document.body.classList.contains("drawer-open"))
      closeDrawer();
    if ((e.key === "Enter" || e.key === " ") &&
        e.target.closest && e.target.closest("[data-open-deal]") &&
        !e.target.closest("button, a")) {
      e.preventDefault();
      openDealDetail(e.target.closest("[data-open-deal]").dataset.openDeal);
    }
  });
  $("detailClose").addEventListener("click", closeDealDetail);
  $("detailBackdrop").addEventListener("click", e => {
    if (e.target === $("detailBackdrop")) closeDealDetail();
  });
  $("deptMenu").addEventListener("click", e => {
    const sub = e.target.closest("[data-subcategory]");
    if (sub) {
      pushHistory();
      state.subcategory = sub.dataset.subcategory; state.brand = "all";
      state.sort = "discount"; state.tab = "best";
      state.page = 1; goBrowse(); renderMenu(); renderBrowse();
      closeDrawerIfMobile(); return;
    }
    const btn = e.target.closest("[data-department]"); if (!btn) return;
    const dept = btn.dataset.department;
    if (dept !== "all" && state.department === dept &&
        state.expandedDept === dept) {
      state.expandedDept = null; /* second tap collapses, keeps filter */
      renderMenu(); return;
    }
    pushHistory();
    if (dept === "all") {
      state.department = "all"; state.subcategory = "all";
      state.expandedDept = null;
    } else {
      state.department = dept; state.subcategory = "all";
      state.expandedDept = dept;
    }
    state.brand = "all"; state.query = ""; state.region = "all";
    state.minDiscount = 0; state.quick = "all"; state.tab = "best";
    state.sort = "discount"; state.page = 1;
    const si2 = $("searchInput"); if (si2) si2.value = "";
    goBrowse(); renderMenu(); renderBrowse();
    if (dept === "all") closeDrawerIfMobile();
  });
  $("discountMenu").addEventListener("click", e => {
    const btn = e.target.closest("[data-discount-band]"); if (!btn) return;
    pushHistory();
    state.minDiscount = Number(btn.dataset.discountBand); state.page = 1;
    goBrowse(); renderMenu(); renderBrowse();
  });
  $("discountRange").addEventListener("pointerdown", pushHistory);
  $("discountRange").addEventListener("keydown", pushHistory);
  $("discountRange").addEventListener("input", e => {
    state.minDiscount = Number(e.target.value); state.page = 1;
    goBrowse(); renderMenu(); renderBrowse();
  });
  $("budgetMenu").addEventListener("click", e => {
    const btn = e.target.closest("[data-quick]"); if (!btn) return;
    pushHistory();
    state.quick = state.quick === btn.dataset.quick ? "all" : btn.dataset.quick;
    state.page = 1; goBrowse(); renderMenu(); renderBrowse();
  });
  $("brandMenu").addEventListener("click", e => {
    const btn = e.target.closest("[data-brand]"); if (!btn) return;
    pushHistory();
    state.brand = state.brand === btn.dataset.brand ? "all" : btn.dataset.brand;
    state.sort = "discount"; state.tab = "best";
    state.page = 1; goBrowse(); renderMenu(); renderBrowse();
    closeDrawerIfMobile();
  });
  $("regionChips").addEventListener("click", e => {
    const btn = e.target.closest("[data-region]"); if (!btn) return;
    pushHistory();
    state.region = btn.dataset.region; state.page = 1;
    goBrowse(); renderMenu(); renderBrowse();
  });
  $("sortChips").addEventListener("click", e => {
    const btn = e.target.closest("[data-sort]"); if (!btn) return;
    pushHistory();
    state.sort = btn.dataset.sort; state.page = 1;
    goBrowse(); renderMenu(); renderBrowse();
  });
  $("showResultsBtn").addEventListener("click", () => {
    if (currentView !== "browse") pushHistory();
    goBrowse(); closeDrawerIfMobile(); renderBrowse();
  });
  $("drawerClearBtn").addEventListener("click", clearAllFilters);
  $("activeFilters").addEventListener("click", e => {
    const btn = e.target.closest("[data-clear-filter]"); if (!btn) return;
    const key = btn.dataset.clearFilter;
    if (key === "all") { clearAllFilters(); return; }
    pushHistory();
    if (key === "department") {
      state.department = "all"; state.subcategory = "all";
      state.expandedDept = null;
    }
    if (key === "brand") state.brand = "all";
    if (key === "discount") state.minDiscount = 0;
    if (key === "quick") state.quick = "all";
    if (key === "region") state.region = "all";
    if (key === "query") { state.query = ""; $("searchInput").value = ""; }
    state.page = 1; renderMenu(); renderBrowse();
  });
  $("pagination").addEventListener("click", e => {
    const btn = e.target.closest("[data-page]");
    if (!btn || btn.disabled) return;
    const target = Number(btn.dataset.page);
    if (!target || target === state.page) return;
    pushHistory();
    state.page = target;
    renderBrowse();
    const head = document.querySelector(".section-head");
    if (head) head.scrollIntoView({behavior: "smooth", block: "start"});
  });
  $("backBtn").addEventListener("click", goBack);
  $("giftWhoChips").addEventListener("click", e => {
    const btn = e.target.closest("[data-gift-who]"); if (!btn) return;
    state.giftWho = btn.dataset.giftWho; renderMenu();
  });
  $("giftBudgetChips").addEventListener("click", e => {
    const btn = e.target.closest("[data-gift-budget]"); if (!btn) return;
    state.giftBudget = btn.dataset.giftBudget; renderMenu();
  });
  $("clearFiltersBtn").addEventListener("click", clearAllFilters);
  document.addEventListener("click", e => {
    const heart = e.target.closest("[data-save]");
    if (heart) {
      const url = heart.dataset.save;
      state.saved.has(url) ? state.saved.delete(url) : state.saved.add(url);
      store.set("saved", [...state.saved]);
      renderBrowse(); renderSaved(); renderOutfit();
      if (state.detailUrl) openDealDetail(state.detailUrl);
      return;
    }
    const copyBtn = e.target.closest("[data-copy-code]");
    if (copyBtn) {
      const code = copyBtn.dataset.copyCode;
      const done = () => { const old = copyBtn.textContent;
        copyBtn.textContent = t().codeCopied;
        setTimeout(() => { copyBtn.textContent = old; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(code).then(done).catch(done);
      else { const ta = document.createElement("textarea"); ta.value = code;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e2) {}
        ta.remove(); done(); }
      return;
    }
    const shareBtn = e.target.closest("[data-share]");
    if (shareBtn) {
      const deal = state.deals.find(d => d.url === shareBtn.dataset.share);
      if (deal) shareText("SaleRadar",
        dealTitle(deal) + (deal.price != null ? " — " + priceLabel(deal) : "") +
        " · SaleRadar", dealDeepLink(deal), shareBtn);
      return;
    }
    const addBtn = e.target.closest("[data-add-outfit]");
    if (addBtn) {
      const deal = state.deals.find(d => d.url === addBtn.dataset.addOutfit);
      if (deal) {
        let slot = outfitSlotFor(deal);
        if (slot === "top" && boardDeal("top") && !boardDeal("bottom"))
          slot = "bottom";
        if (slot) setBoard(slot, deal);
        closeDealDetail();
        location.hash = "#/outfits";
      }
      return;
    }
    const useBtn = e.target.closest("[data-use-outfit]");
    if (useBtn) {
      const outfit = (state._suggested || [])[Number(useBtn.dataset.useOutfit)];
      if (outfit) {
        state.board = {};
        outfit.items.forEach(d => {
          const slot = outfitSlotFor(d);
          if (slot && !state.board[slot]) state.board[slot] = d.url;
        });
        store.set("board", state.board); renderBoard();
        $("outfitBoard").scrollIntoView({behavior: "smooth", block: "center"});
      }
      return;
    }
    const shareOutfit = e.target.closest("[data-share-outfit]");
    if (shareOutfit) {
      const outfit = state.outfits[Number(shareOutfit.dataset.shareOutfit)];
      if (outfit) shareText("SaleRadar",
        outfit.items.map(d => dealTitle(d)).join(" + ") +
        " — " + totalsByCurrency(outfit.items) + " · SaleRadar",
        location.href.split("#")[0] + "#/outfits", shareOutfit);
      return;
    }
    const removeSlot = e.target.closest("[data-remove-slot]");
    if (removeSlot) { setBoard(removeSlot.dataset.removeSlot, null); return; }
    const pick = e.target.closest("[data-pick]");
    if (pick && state.pickerSlot) {
      const deal = state.deals.find(d => d.url === pick.dataset.pick);
      if (deal) setBoard(state.pickerSlot, deal);
      $("slotPicker").hidden = true; state.pickerSlot = null;
      return;
    }
    const slotEl = e.target.closest("[data-slot]");
    if (slotEl) { openPicker(slotEl.dataset.slot); return; }
    const remove = e.target.closest("[data-remove-alert]");
    if (remove) {
      state.alerts.splice(Number(remove.dataset.removeAlert), 1);
      store.set("alerts", state.alerts); renderAlerts();
      return;
    }
    const opener = e.target.closest("[data-open-deal]");
    if (opener && !e.target.closest("button, a"))
      openDealDetail(opener.dataset.openDeal);
  });
  /* outfits */
  $("shuffleOutfitBtn").addEventListener("click", shuffleBoard);
  $("clearBoardBtn").addEventListener("click", () => {
    state.board = {}; store.set("board", state.board);
    $("slotPicker").hidden = true; renderBoard();
  });
  $("slotPickerClose").addEventListener("click", () => {
    $("slotPicker").hidden = true; state.pickerSlot = null;
  });
  $("saveOutfitBtn").addEventListener("click", () => {
    const items = BOARD_SLOTS.map(boardDeal).filter(Boolean)
      .map(d => ({title: d.title, title_en: d.title_en, title_ar: d.title_ar,
        title_sv: d.title_sv, url: d.url, price: d.price, currency: d.currency}));
    if (!items.length) return;
    state.outfits.unshift({items, saved_at: new Date().toISOString()});
    store.set("outfits", state.outfits); renderSavedOutfits();
  });
  /* alerts */
  $("alertForm").addEventListener("submit", e => {
    e.preventDefault();
    const keyword = $("alertKeyword").value.trim();
    const category = $("alertCategory").value;
    if (!keyword && category === "all") return;
    state.alerts.unshift({keyword, category});
    store.set("alerts", state.alerts);
    $("alertKeyword").value = ""; renderAlerts();
  });
  /* me */
  document.querySelectorAll(".lang-box").forEach(b =>
    b.addEventListener("click", () => applyLanguage(b.dataset.lang)));
  document.querySelectorAll("[data-lang-header]").forEach(b =>
    b.addEventListener("click", () => applyLanguage(b.dataset.langHeader)));
  ["countrySelectMenu","countrySelectMe"].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener("click", e => {
      const btn = e.target.closest("[data-country]");
      if (btn) applyCountry(btn.dataset.country);
    });
  });
  const deptChips = $("deptChips");
  if (deptChips) deptChips.addEventListener("click", e => {
    const btn = e.target.closest("[data-dept-chip]"); if (!btn) return;
    const dept = btn.dataset.deptChip;
    pushHistory();
    /* A department chip is a fresh start: clear every other filter
       (search/discount/budget/region/brand) so the chip count always
       matches the deals shown — leftover hidden filters caused
       "Women 41" to render 0 results. */
    state.department = dept; state.subcategory = "all";
    state.expandedDept = dept === "all" ? null : dept;
    state.brand = "all"; state.query = ""; state.region = "all";
    state.minDiscount = 0; state.quick = "all"; state.tab = "best";
    state.sort = "discount"; state.page = 1;
    const si = $("searchInput"); if (si) si.value = "";
    goBrowse(); renderMenu(); renderBrowse(); closeDrawerIfMobile();
  });
  const quickTabs = $("quickTabs");
  if (quickTabs) quickTabs.addEventListener("click", e => {
    const btn = e.target.closest("[data-quick-tab]"); if (!btn) return;
    if (btn.dataset.quickTab === state.tab) return;
    pushHistory();
    state.tab = btn.dataset.quickTab; state.page = 1;
    goBrowse(); renderMenu(); renderBrowse(); closeDrawerIfMobile();
  });
  const brandChips = $("brandChips");
  if (brandChips) brandChips.addEventListener("click", e => {
    const btn = e.target.closest("[data-brand-chip]"); if (!btn) return;
    pushHistory();
    /* Fresh start like a department chip, then the brand filter, so
       the chip count always matches the deals shown. Tapping the
       active brand again clears it. */
    const brand = state.brand === btn.dataset.brandChip
      ? "all" : btn.dataset.brandChip;
    state.department = "all"; state.subcategory = "all";
    state.expandedDept = null;
    state.brand = brand; state.query = ""; state.region = "all";
    state.minDiscount = 0; state.quick = "all"; state.tab = "best";
    state.sort = "discount"; state.page = 1;
    const si = $("searchInput"); if (si) si.value = "";
    goBrowse(); renderMenu(); renderBrowse(); closeDrawerIfMobile();
  });
  const profile = store.get("profile", {});
  $("profileName").value = profile.name || "";
  $("profileEmail").value = profile.email || "";
  $("saveProfileBtn").addEventListener("click", () => {
    store.set("profile", {name: $("profileName").value.trim(),
      email: $("profileEmail").value.trim()});
    $("profileSaved").hidden = false;
    setTimeout(() => { $("profileSaved").hidden = true; }, 2500);
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("online", renderBrowse);
  window.addEventListener("offline", renderBrowse);
}

/* ---------- PWA install ---------- */
let deferredInstall = null;
let installDelayDone = false;
const INSTALL_DISMISS_DAYS = 30;
function isStandaloneApp() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
}
function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isAndroidDevice() { return /android/i.test(navigator.userAgent); }
function installDismissedRecently() {
  const at = Number(store.get("installDismissedAt", 0)) || 0;
  return at > 0 && (Date.now() - at) < INSTALL_DISMISS_DAYS * 86400000;
}
function installEligible() {
  if (isStandaloneApp() || store.get("installDone", false)) return false;
  if (installDismissedRecently()) return false;
  /* Show only where installing is actually possible: a captured
     Chrome prompt, iOS (manual steps), or Android (menu steps). */
  return Boolean(deferredInstall) || isIosDevice() || isAndroidDevice();
}
function updateInstallUI() {
  const pill = $("installPill");
  if (pill) pill.hidden = !(installDelayDone && installEligible());
  const close = $("installPillClose");
  if (close) close.setAttribute("aria-label", t().installDismiss);
  const sheetClose = $("installSheetClose");
  if (sheetClose) sheetClose.setAttribute("aria-label", t().close);
  const steps = $("installSteps");
  if (steps) {
    const keys = isIosDevice()
      ? ["installIosStep1", "installIosStep2", "installIosStep3"]
      : ["installGenericStep1", "installGenericStep2", "installGenericStep3"];
    steps.innerHTML = keys.map(k => `<li>${esc(t()[k])}</li>`).join("");
  }
  const meBtn = $("installBtn");
  if (meBtn) meBtn.hidden = !deferredInstall || isStandaloneApp();
  if (isStandaloneApp() || store.get("installDone", false)) {
    if ($("installDone")) $("installDone").hidden = false;
    if ($("installIos")) $("installIos").hidden = true;
  }
}
function dismissInstallPill() {
  store.set("installDismissedAt", Date.now());
  updateInstallUI();
}
function openInstallSheet() {
  const bd = $("installBackdrop");
  if (!bd) return;
  updateInstallUI();
  bd.hidden = false;
  const done = $("installSheetDone");
  if (done) done.focus();
}
function closeInstallSheet() {
  const bd = $("installBackdrop");
  if (bd) bd.hidden = true;
}
async function promptInstall() {
  if (!deferredInstall) { openInstallSheet(); return; }
  const evt = deferredInstall;
  deferredInstall = null;
  evt.prompt();
  const choice = await evt.userChoice.catch(() => null);
  if (choice && choice.outcome === "accepted") {
    store.set("installDone", true);
  } else {
    /* Declined the system prompt: don't nag again for a while. */
    store.set("installDismissedAt", Date.now());
  }
  updateInstallUI();
}
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); deferredInstall = e;
  updateInstallUI();
});
window.addEventListener("appinstalled", () => {
  deferredInstall = null;
  store.set("installDone", true);
  closeInstallSheet();
  updateInstallUI();
});
function bindInstall() {
  const pillBtn = $("installPillBtn");
  if (pillBtn) pillBtn.addEventListener("click", promptInstall);
  const pillClose = $("installPillClose");
  if (pillClose) pillClose.addEventListener("click", dismissInstallPill);
  const sheetClose = $("installSheetClose");
  if (sheetClose) sheetClose.addEventListener("click", closeInstallSheet);
  const sheetDone = $("installSheetDone");
  if (sheetDone) sheetDone.addEventListener("click", closeInstallSheet);
  const backdrop = $("installBackdrop");
  if (backdrop) backdrop.addEventListener("click", e => {
    if (e.target === backdrop) closeInstallSheet();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeInstallSheet();
  });
  const meBtn = $("installBtn");
  if (meBtn) meBtn.addEventListener("click", promptInstall);
  /* Let the deals paint first; the pill slides in a moment later
     instead of pushing anything down (it floats above the nav). */
  setTimeout(() => { installDelayDone = true; updateInstallUI(); }, 2500);
  updateInstallUI();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    /* Prompt updates: never serve sw.js itself from HTTP cache, check
       for a new worker on every load and whenever the app comes back
       to the foreground (installed PWAs can otherwise sit on an old
       version for a day), and reload once when a new worker takes
       control so HTML/JS/CSS always match. The first install also
       fires controllerchange via clients.claim() — that one must not
       reload, hence hadController. */
    const hadController = !!navigator.serviceWorker.controller;
    let reloadingForUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloadingForUpdate) return;
      reloadingForUpdate = true;
      location.reload();
    });
    navigator.serviceWorker.register("sw.js", {updateViaCache: "none"})
      .then(reg => {
        const checkForUpdate = () => reg.update().catch(() => {});
        checkForUpdate();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") checkForUpdate();
        });
        const activateWaiting = () => {
          if (reg.waiting) reg.waiting.postMessage({type: "SKIP_WAITING"});
        };
        activateWaiting();
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" &&
                navigator.serviceWorker.controller) activateWaiting();
          });
        });
      })
      .catch(() => {});
  }
}

/* ---------- data ---------- */
/* Hide old/expired deals: published more than 14 days before the
   catalogue was generated (the importer drops them too; this is
   the safety net for catalogues generated before that rule, and
   using generated_at means a stalled import never empties the
   site). Guards: if hiding would leave under 48 deals, or empty
   a department that had deals, the newest deals are kept — the
   grid and departments never blank out because of this rule. */
const MAX_DEAL_AGE_MS = 14 * 24 * 3600 * 1000;
function hideExpiredDeals(deals) {
  const ref = state.generatedAt
    ? new Date(state.generatedAt).getTime() : Date.now();
  if (!ref || isNaN(ref)) return deals;
  const fresh = deals.filter(d => {
    if (!d.published_at) return true;
    const t = new Date(d.published_at).getTime();
    return isNaN(t) || ref - t <= MAX_DEAL_AGE_MS;
  });
  if (fresh.length < 48) return deals;
  const kept = new Set(fresh);
  for (const dept of DEPARTMENTS) {
    if (deals.some(d => d.department === dept) &&
        !fresh.some(d => d.department === dept)) {
      deals.filter(d => d.department === dept)
        .sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""))
        .slice(0, 6).forEach(d => kept.add(d));
    }
  }
  return deals.filter(d => kept.has(d));
}
async function loadData() {
  let payload = null, curation = {hidden: [], featured: []};
  let amazonRes = null;
  if (window.__DEALS__) {           /* single-file preview */
    payload = window.__DEALS__;
  } else {
    let dealsRes, curRes, affRes, codeRes;
    [dealsRes, curRes, affRes, codeRes, amazonRes] = await Promise.allSettled([
      fetch("data/deals.json", {cache: "no-cache"}),
      fetch("data/curation.json", {cache: "no-cache"}),
      fetch("data/affiliates.json", {cache: "no-cache"}),
      fetch("data/codes.json", {cache: "no-cache"}),
      fetch("data/amazon-picks.json", {cache: "no-cache"}),
    ]);
    if (codeRes.status === "fulfilled" && codeRes.value.ok) {
      const cd = await codeRes.value.json().catch(() => null);
      if (cd && Array.isArray(cd.codes)) state.codes = cd.codes;
    }
    if (affRes.status === "fulfilled" && affRes.value.ok) {
      const aff = await affRes.value.json().catch(() => null);
      if (aff && Array.isArray(aff.stores)) state.affiliates = aff.stores;
    }
    if (dealsRes.status === "fulfilled" && dealsRes.value.ok)
      payload = await dealsRes.value.json();
    if (curRes.status === "fulfilled" && curRes.value.ok)
      curation = await curRes.value.json().catch(() => curation);
  }
  if (!payload || !Array.isArray(payload.deals)) {
    state.loaded = true;
    $("resultCount").textContent = "";
    $("dealGrid").innerHTML = "";
    $("emptyState").hidden = false;
    $("emptyState").querySelector("p").textContent = t().loadError;
    return;
  }
  let amazonPicks = [];
  if (amazonRes && amazonRes.status === "fulfilled" && amazonRes.value.ok) {
    const ap = await amazonRes.value.json().catch(() => null);
    const now = Date.now();
    if (ap && Array.isArray(ap.deals))
      amazonPicks = ap.deals.filter(d => d && (!d.expires_at || new Date(d.expires_at).getTime() > now));
  }
  if (payload && Array.isArray(payload.deals) && amazonPicks.length)
    payload = {...payload, deals: [...amazonPicks, ...payload.deals]};
  const hidden = new Set([...(curation.hidden || [])]);
  const featured = new Set([...(curation.featured || [])]);
  state.generatedAt = payload.generated_at || null;
  state.deals = hideExpiredDeals(payload.deals
    .filter(d => !hidden.has(d.id) && !hidden.has(d.url) && !isImplausibleDeal(d))
    /* A discount % with no higher old price is unverified (e.g. parsed
       from "75% longer lashes"): never badge or rank by it. */
    .map(d => sanitizeDealDiscount(d))
    .map(d => ({...d, featured: featured.has(d.id) || featured.has(d.url)})));
  state.countries = new Set(state.deals.map(d => d.country)).size;
  /* Brand landing pages link here with ?brand=Name */
  try {
    const bp = new URLSearchParams(location.search).get("brand");
    if (bp && state.deals.some(d => d.brand === bp)) state.brand = bp;
  } catch (e) {}
  state.loaded = true;
  renderMenu(); renderBrowse(); renderSaved(); renderAlerts();
  renderOutfit(); classifyImageStyles();
  openDeepLinkedDeal();
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  bindEvents(); bindInstall();
  applyLanguage(state.lang);
  route();
  loadData();
});
