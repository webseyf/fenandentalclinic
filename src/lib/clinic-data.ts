import type { JournalArticle, ServiceDetail, SmileCase } from "./i18n/types";

export const CLINIC_INFO = {
  name: "Fenan Dental Clinic",
  nameAm: "ፌናን የጥርስ ሕክምና ማዕከል",
  nameOm: "Kilinikii Ilkaanii Fenaan",
  founder: "Dr. Natinael Emito",
  phoneDisplay: "09 12 81 99 99",
  phoneInternational: "+251 912 819 999",
  phoneTel: "tel:+251912819999",
  whatsappUrl:
    "https://wa.me/251912819999?text=Hello%20Fenan%20Dental%20Clinic%2C%20I%20would%20like%20to%20request%20a%20dental%20assessment.",
  email: "support@fenandentalclinic.com",
  address: {
    en: "Goro Adebabay / Goro Square (Mesgid), Addis Ababa, Ethiopia",
    am: "ጎሮ አደባባይ (መስጊድ)፣ አዲስ አበባ፣ ኢትዮጵያ",
    om: "Addabaabaayii Gooroo (Masgiida), Finfinnee, Itoophiyaa",
  },
  hours: {
    en: "Monday – Saturday: 8:30 AM – 6:00 PM (Please call to confirm holiday hours)",
    am: "ሰኞ – ቅዳሜ፡ ከጠዋቱ 2:30 – ከሰዓት 12:00 (በዓላትን ለማረጋገጥ ይደውሉ)",
    om: "Wiixata – Sanbata: Ganama 2:30 – Galgala 12:00 (Guyyoota ayyaanaa mirkaneeffachuuf bilbilaa)",
  },
  social: {
    facebook: "https://www.facebook.com/share/1E7hKxmQAh/",
    instagram: "https://www.instagram.com/fenandentalclinic/",
    tiktok: "https://www.tiktok.com/@fenan.dentalclini6/video/7715515863008349458",
    telegram: "https://t.me/fenandentalclinic",
  },
  mapsShortUrl: "https://maps.app.goo.gl/eKKNJjabcgWTXhjv6",
  mapsEmbedUrl:
    "https://maps.google.com/maps?q=8.9908798,38.8282537&z=17&output=embed",
};

export const CLINIC_VIDEOS = [
  {
    id: "v1",
    src: "/videos/clinic/snaptik_7715515863008349458_v3.mp4",
    title: {
      en: "Inside Fenan Dental Clinic — Patient Care",
      am: "በፌናን የጥርስ ክሊኒክ — የታካሚ ክብካቤ",
      om: "Kilinikii Ilkaanii Fenaan Keessatti",
    },
    category: { en: "Clinic Care", am: "የክሊኒክ አገልግሎት", om: "Tajaajila Kilinikii" },
  },
  {
    id: "v2",
    src: "/videos/clinic/snaptik_7714771810356563208_v3.mp4",
    title: {
      en: "Orthodontic & Smile Alignment Insights",
      am: "የጥርስ ማስተካከያ (ብሬስ) ማብራሪያ",
      om: "Ibsa Ilkaan Sirreessuu (Braces)",
    },
    category: { en: "Orthodontics", am: "ብሬስ", om: "Ilkaan Sirreessuu" },
  },
  {
    id: "v3",
    src: "/videos/clinic/snaptik_7714020820598803720_v3.mp4",
    title: {
      en: "Understanding Your Dental Assessment",
      am: "ስለ ጥርስ ምርመራ ማወቅ ያለብዎት",
      om: "Waa'ee Qorannoo Ilkaanii",
    },
    category: { en: "Assessment", am: "ምርመራ", om: "Qorannoo" },
  },
  {
    id: "v4",
    src: "/videos/clinic/snaptik_7712885034587376904_v3.mp4",
    title: {
      en: "Restorative Care & Ceramic Crowns",
      am: "የጥርስ እድሳትና የሴራሚክ ክራውን",
      om: "Haaromsaa fi Gonfoo Seraamikii",
    },
    category: { en: "Restorations", am: "እድሳት", om: "Haaromsa" },
  },
  {
    id: "v5",
    src: "/videos/clinic/snaptik_7712191829420035346_v3.mp4",
    title: {
      en: "Daily Oral Hygiene & Gum Protection",
      am: "የአፍ ንጽሕና እና የድድ ጤንነት",
      om: "Qulqullina Afaanii fi Fayyaa Irgaa",
    },
    category: { en: "Prevention", am: "መከላከል", om: "Eegumsa" },
  },
  {
    id: "v6",
    src: "/videos/clinic/snaptik_7711417160245054727_v3.mp4",
    title: {
      en: "Dental Implants: Restoring Missing Teeth",
      am: "የጥርስ ተከላ — የጎደለ ጥርስን መመለስ",
      om: "Ilkaan Dhaabuu — Ilkaan Bade Deebisuu",
    },
    category: { en: "Implants", am: "ተከላ", om: "Dhaabuu" },
  },
  {
    id: "v7",
    src: "/videos/clinic/snaptik_7710290038835154183_v3.mp4",
    title: {
      en: "Gentle Chairside Care at Goro Adebabay",
      am: "በጎሮ አደባባይ ምቹ የጥርስ ሕክምና",
      om: "Kunuunsa Mijataa Addabaabaayii Gooroo",
    },
    category: { en: "Patient Experience", am: "ልምድ", om: "Muuxannoo" },
  },
  {
    id: "v8",
    src: "/videos/clinic/snaptik_7693989312429542677_v3.mp4",
    title: {
      en: "Healthy Habits for a Confident Smile",
      am: "ለጤናማ ፈገግታ ጠቃሚ ልማዶች",
      om: "Amala Gaarii Seequu Fayyaaf",
    },
    category: { en: "Oral Health", am: "የአፍ ጤና", om: "Fayyaa Afaanii" },
  },
];

export const SERVICES_DATA: ServiceDetail[] = [
  {
    slug: "dental-implants",
    title: {
      en: "Dental Implants",
      am: "የጥርስ ተከላ",
      om: "Ilkaan Bakka Buusuu",
    },
    shortDesc: {
      en: "Structured tooth replacement designed to restore chewing function, jawbone support, and natural aesthetics.",
      am: "የጠፋ ጥርስን ተፈጥሯዊ መልክና የማኘክ አቅም በአስተማማኝ ሁኔታ የሚመልስ የጥርስ ተከላ ሕክምና።",
      om: "Ilkaan bade bakka buusuun humna alanshii fi bareedina uumamaa deebisuuf yaala ilkaanii dhaabbatu.",
    },
    whatItIs: {
      en: "A dental implant is a biocompatible post placed into the jawbone to support a custom-made crown, bridge, or denture. It replaces both the root and visible crown of a missing tooth without relying on neighboring healthy teeth.",
      am: "የጥርስ ተከላ ማለት የጠፋን ጥርስ ሥር ለመተካት በመንጋጋ አጥንት ውስጥ የሚቀመጥ ከሰውነት ጋር ተስማሚ የሆነ መሠረት ሲሆን፣ በላዩ ላይ ተፈጥሯዊ የሚመስል ሰው ሰራሽ ጥርስ ይገጠምበታል።",
      om: "Ilkaan dhaabuun (Implant) hidda ilkaan badee bakka buusuuf lafeetti kan dhaabatu yoo ta'u, gubbaa isaatti gonfoo ilkaanii uumamaa fakkaatu qabata.",
    },
    whoNeedsIt: [
      {
        en: "Adults missing one or more teeth due to decay, fracture, or extraction.",
        am: "በመበስበስ፣ በመሰበር ወይም በመውጣት ምክንያት አንድ ወይም ከዚያ በላይ ጥርስ ያጡ አዋቂዎች።",
        om: "Namoota gurguddoo sababa tortoraa, cabaa ykn buqqisuu irraan kan ka'e ilkaan tokko ykn isaa ol dhaban.",
      },
      {
        en: "Patients seeking a fixed alternative to removable partial or full dentures.",
        am: "ከሚነቀል ሰው ሰራሽ ጥርስ ይልቅ ቋሚ መፍትሔ የሚፈልጉ ታካሚዎች።",
        om: "Dhukkubsattoota ilkaan buufamaa fi kaa'amu irra filannoo dhaabbataa barbaadan.",
      },
      {
        en: "Individuals with adequate jawbone volume and healthy gums upon clinical evaluation.",
        am: "በሕክምና ምርመራ በቂ የመንጋጋ አጥንትና ጤናማ ድድ ያላቸው።",
        om: "Namoota qorannoo yaalaatiin lafee fi irga fayyaa qaban.",
      },
    ],
    assessmentProcess: {
      en: "Every implant case begins with an in-person oral examination, medical history review, and diagnostic dental imaging to evaluate bone density, nerve proximity, and gum health before any surgical plan is proposed.",
      am: "ማንኛውም የጥርስ ተከላ ሕክምና ከመጀመሩ በፊት የአፍ ውስጥ ምርመራ፣ የጤና ታሪክ ግምገማና የራጅ ምስል በማንሳት የአጥንት ጥንካሬና የድድ ጤንነት በጥንቃቄ ይመረመራል።",
      om: "Yaalli ilkaan dhaabuu hundi qorannoo afaanii, seenaa fayyaa fi suuraa raajii ilkaanii ilaalamee haalli lafee fi irgaa erga mirkanaa'ee booda karoorfama.",
    },
    treatmentSteps: [
      {
        en: "Clinical assessment, imaging, and individualized treatment plan.",
        am: "የሕክምና ምርመራ፣ የራጅ ምስል እና የግል የሕክምና ዕቅድ።",
        om: "Qorannoo yaalaa, suuraa raajii fi karoora yaalaa dhuunfaa.",
      },
      {
        en: "Gentle implant placement under local anesthesia.",
        am: "በአካባቢ ማደንዘዣ የጥርስ ተከላውን በጥንቃቄ ማስቀመጥ።",
        om: "Hidda ilkaanii lafa qabachiisaa naannoo fayyadamuun suuta dhaabuu.",
      },
      {
        en: "Healing and bone integration period monitored through follow-up visits.",
        am: "አጥንቱ ከተከላው ጋር እስኪዋሃድ ድረስ በክትትል የሚደረግ የማገገሚያ ጊዜ።",
        om: "Yeroo fayyuu fi lafeen waliin wal-qabatu hordoffiin taasifamu.",
      },
      {
        en: "Placement of the custom abutment and final ceramic/zirconia crown.",
        am: "የመጨረሻው የሴራሚክ ወይም የዚርኮኒያ ክራውን መግጠም።",
        om: "Gonfoo ilkaanii dhumaa (seraamikii ykn zirkooniyaa) kaa'uu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Implants help preserve adjacent teeth and jawbone structure. Suitability depends on systemic health, smoking status, bone volume, and oral hygiene; healing times vary by individual.",
      am: "የጥርስ ተከላ ጎረቤት ጥርሶችን ሳይነካ አጥንትን ይጠብቃል። ሆኖም ተስማሚነቱ በአጠቃላይ ጤና፣ በአጥንት መጠንና በአፍ ንጽሕና ላይ የተመካ ሲሆን የማገገሚያ ጊዜው ከሰው ወደ ሰው ይለያያል።",
      om: "Ilkaan dhaabuun ilkaan ollaa osoo hin tuqin lafee eega. Haa ta'u malee, mijaa'inni isaa fayyaa waliigalaa, baay'ina lafee fi qulqullina afaanii irratti hundaa'a.",
    },
    aftercare: [
      {
        en: "Follow prescribed post-operative hygiene and soft-diet instructions during initial healing.",
        am: "በመጀመሪያዎቹ ቀናት የሐኪሙን የንጽሕና እና የለስላሳ ምግብ መመሪያዎች ይከተሉ።",
        om: "Guyyoota jalqabaa keessatti qajeelfama qulqullinaa fi nyaata lallaafaa hordofaa.",
      },
      {
        en: "Attend scheduled suture removal and osseointegration checkups.",
        am: "የክትትል ቀጠሮዎችን በሰዓቱ ይገኙ።",
        om: "Beellama hordoffii fi qorannoo yeroo isaa eegdanii argamaa.",
      },
      {
        en: "Maintain twice-daily brushing, flossing, and regular professional cleanings.",
        am: "በቀን ሁለት ጊዜ ጥርስን መቦረሽና መደበኛ የጥርስ ማጽዳት ማድረግ።",
        om: "Guyyaatti si'a lama ilkaan rigachuu fi yeroo yerootti qulqulleessuu.",
      },
    ],
    faqs: [
      {
        q: {
          en: "Is the dental implant procedure painful?",
          am: "የጥርስ ተከላ ሕክምና ያማል?",
          om: "Yaalli ilkaan dhaabuu ni dhukkubaa?",
        },
        a: {
          en: "Placement is performed under effective local anesthesia so you should not feel sharp pain during the procedure. Mild post-procedure soreness is normal and managed with clinician guidance.",
          am: "ሕክምናው በአካባቢ ማደንዘዣ ስለሚሰራ በሂደቱ ወቅት ህመም አይሰማዎትም። ከሕክምና በኋላ ቀላል ምቾት ማጣት ሊኖር ይችላል፣ ይህም በሐኪም መመሪያ ይስተካከላል።",
          om: "Yaalli kun qoricha lafa qabachiisaatiin waan hojjetamuuf yeroo yaalaa dhukkubbiin hin jiru. Boodarra miirri salphaan jiraachuu danda'a.",
        },
      },
    ],
  },
  {
    slug: "braces-orthodontics",
    title: {
      en: "Braces & Orthodontics",
      am: "የጥርስ ማስተካከያ (ብሬስ)",
      om: "Ilkaan Sirreessuu",
    },
    shortDesc: {
      en: "Thoughtful orthodontic alignment for crowded, spaced, or misaligned bites in teens and adults.",
      am: "የተጨናነቁ፣ የተራራቁ ወይም ያልተስተካከሉ ጥርሶችን ለአዋቂዎችና ለታዳጊዎች የሚያስተካክል ሕክምና።",
      om: "Ilkaan wal-keessa gale, addaan fagaate ykn sirnaan hin teessifamne dargaggootaa fi gurguddootaaf sirreessuu.",
    },
    whatItIs: {
      en: "Orthodontic treatment uses controlled, gentle forces via brackets and archwires to gradually guide teeth and jaws into healthier alignment and bite balance.",
      am: "የጥርስ ማስተካከያ (ብሬስ) ጥርሶችን በቀስታና በቁጥጥር ወደ ትክክለኛው ቦታና ንክሻ የሚያመጣ የሕክምና ዘዴ ነው።",
      om: "Yaalli ilkaan sirreessuu (braces) humna suuta jedhuun ilkaanii fi mangaagaa gara iddoo sirrii fi fayya qabeessaatti geessuudha.",
    },
    whoNeedsIt: [
      {
        en: "Patients with crowding, gaps (diastema), overbite, underbite, or crossbite.",
        am: "የጥርስ መጨናነቅ፣ ክፍተት ወይም የንክሻ መዛባት ያለባቸው።",
        om: "Namoota ilkaan wal-keessa gale, banaa qabu ykn ciniinnaan sirrii hin taane qaban.",
      },
      {
        en: "Teenagers and adults seeking improved oral hygiene access and bite function.",
        am: "የአፍ ንጽሕናንና የማኘክ ተግባርን ማሻሻል የሚፈልጉ ታዳጊዎችና አዋቂዎች።",
        om: "Dargaggootaa fi gurguddoota qulqullina afaanii fi alanshii fooyyessuu barbaadan.",
      },
    ],
    assessmentProcess: {
      en: "Your dentist evaluates tooth alignment, gum stability, and jaw relationship, and checks for any cavities or gum inflammation that must be treated before placing braces.",
      am: "ብሬስ ከመደረጉ በፊት የጥርስ አቀማመጥ፣ የድድ ጤንነትና የመንጋጋ ግንኙነት ይገመገማል፤ መጀመሪያ መታከም ያለባቸው ጉድለቶች ካሉ ይስተካከላሉ።",
      om: "Braces osoo hin godhamin dura teessumni ilkaanii, fayyaan irgaa fi hariiroon mangaagaa qoratama; rakkooleen jiran dursanii yaalamu.",
    },
    treatmentSteps: [
      {
        en: "Orthodontic assessment, dental impressions/photos, and hygiene preparation.",
        am: "የጥርስ ማስተካከያ ምርመራ፣ ፎቶግራፍ እና የጥርስ ንጽሕና ዝግጅት።",
        om: "Qorannoo ilkaan sirreessuu, suuraa fi qophii qulqullinaa.",
      },
      {
        en: "Bracket bonding and initial archwire placement.",
        am: "ብሬስ እና ሽቦ በጥንቃቄ መግጠም።",
        om: "Braces fi shiboo jalqabaa sirnaan kaa'uu.",
      },
      {
        en: "Scheduled monthly adjustments to guide tooth movement safely.",
        am: "ጥርሶቹ በሰላም እንዲንቀሳቀሱ በየወሩ የሚደረግ ክትትልና ማስተካከያ።",
        om: "Sochii ilkaanii nageenyaan hordofuuf sirreeffama ji'a ji'aa.",
      },
      {
        en: "Debonding and custom retainers to protect your new alignment.",
        am: "ብሬሱ ከወጣ በኋላ ውጤቱን የሚጠብቅ ሪቴነር መስጠት።",
        om: "Erga baafamee booda bu'aa argame eeguuf retainer kennuu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Proper alignment makes teeth easier to clean and reduces uneven wear. Treatment duration varies (typically months to ~2+ years) depending on complexity and appointment attendance.",
      am: "የተስተካከሉ ጥርሶች ለማጽዳት ቀላል ናቸው። የሕክምናው ቆይታ እንደ ችግሩ ክብደትና የቀጠሮ ክትትል ከወራት እስከ ሁለት ዓመት ወይም ከዚያ በላይ ሊወስድ ይችላል።",
      om: "Ilkaan sirrii ta'e qulqulleessuuf salphaadha. Yeroon yaalaa akkaataa ulfaatinaa fi hordoffii beellamaatiin garaagarummaa qaba.",
    },
    aftercare: [
      {
        en: "Brush carefully around brackets after every meal and use interdental brushes.",
        am: "ከምግብ በኋላ በብሬሱ ዙሪያ በጥንቃቄ ይቦርሹ።",
        om: "Nyaata booda naannoo braces sirriitti rigadhaa.",
      },
      {
        en: "Avoid very hard, sticky, or crunchy foods that can dislodge brackets.",
        am: "ብሬሱን ሊሰብሩ የሚችሉ ጠንካራና ተጣባቂ ምግቦችን ያስወግዱ።",
        om: "Nyaata jajjabaa fi maxxanuu danda'u irraa of eegaa.",
      },
      {
        en: "Wear retainers exactly as instructed after braces are removed.",
        am: "ብሬሱ ከተነሳ በኋላ ሪቴነርን በሐኪም መመሪያ መሠረት ያድርጉ።",
        om: "Erga braces baafamee booda retainer akka ajajamtetti fayyadamaa.",
      },
    ],
    faqs: [
      {
        q: {
          en: "Can adults get braces?",
          am: "አዋቂዎች ብሬስ ማድረግ ይችላሉ?",
          om: "Namoonni gurguddoon braces godhachuu ni danda'uu?",
        },
        a: {
          en: "Yes. Healthy teeth can be moved orthodontically at almost any age, provided the gums and supporting bone are healthy.",
          am: "አዎ። ድድና አጥንት ጤናማ እስከሆኑ ድረስ አዋቂዎችም የጥርስ ማስተካከያ ሕክምና ማድረግ ይችላሉ።",
          om: "Eeyyee. Hanga irgi fi lafeen fayyaa ta'anitti umrii kamiyyuu keessatti ilkaan sirreessuun ni danda'ama.",
        },
      },
    ],
  },
  {
    slug: "tooth-extraction",
    title: {
      en: "Tooth Extraction",
      am: "የጥርስ ማውጣት",
      om: "Ilkaan Buqqisuu",
    },
    shortDesc: {
      en: "Gentle, sterile tooth removal when a tooth cannot be predictably saved, including wisdom teeth.",
      am: "መዳን የማይችሉ ወይም ችግር የሚፈጥሩ ጥርሶችን በንጽሕናና በጥንቃቄ የማውጣት ሕክምና።",
      om: "Ilkaan fayyuu hin dandeenye ykn rakkoo uuman qulqullinaa fi of-eeggannoodhaan buqqisuu.",
    },
    whatItIs: {
      en: "Tooth extraction is the careful removal of a severely decayed, fractured, infected, or impacted tooth to relieve pain and protect surrounding oral structures.",
      am: "የጥርስ ማውጣት በከፍተኛ ሁኔታ የበሰበሰ፣ የተሰበረ ወይም በአጥንት ውስጥ የቀረ (የጥበብ) ጥርስን በደህና የማንሳት ሂደት ነው።",
      om: "Ilkaan buqqisuun ilkaan baay'ee tortore, cabe ykn rakkina uume dhukkubbii hir'isuuf of-eeggannoon baasuudha.",
    },
    whoNeedsIt: [
      {
        en: "Teeth with unrestorable decay, advanced gum bone loss, or vertical root fractures.",
        am: "በመሙላት ወይም በክራውን ሊድኑ የማይችሉ ጥርሶች።",
        om: "Ilkaan guutuu ykn gonfoodhaan fayyuu hin dandeenye.",
      },
      {
        en: "Impacted or symptomatic wisdom teeth causing pain or crowding.",
        am: "ህመም ወይም እብጠት የሚፈጥሩ የጥበብ ጥርሶች።",
        om: "Ilkaan qalbii (wisdom tooth) dhukkubbii ykn dhiphina uuman.",
      },
    ],
    assessmentProcess: {
      en: "We first evaluate whether the tooth can be preserved with restorative care. If extraction is indicated, we review your medical history, medications, and X-rays to plan a safe removal.",
      am: "ጥርሱን በሌላ ሕክምና ማዳን የሚቻል መሆኑን መጀመሪያ እንገመግማለን። ማውጣት አስፈላጊ ከሆነ የጤና ታሪክና ራጅ ታይቶ በጥንቃቄ ይወጣል።",
      om: "Duraan ilkaan sun yaala biraatiin fayyuu danda'uu isaa ilaalla. Yoo buqqisuun barbaachise seenaa fayyaa fi raajii ilaallee karoorfanna.",
    },
    treatmentSteps: [
      {
        en: "Clinical exam and diagnostic radiograph.",
        am: "የአፍ ምርመራና የራጅ ምስል።",
        om: "Qorannoo afaanii fi suuraa raajii.",
      },
      {
        en: "Local anesthesia for a comfortable, pain-controlled procedure.",
        am: "የአካባቢ ማደንዘዣ መስጠት።",
        om: "Qoricha lafa qabachiisaa kennuu.",
      },
      {
        en: "Atraumatic removal and socket care with sterile gauze.",
        am: "ጥርሱን በጥንቃቄ ማውጣትና ቦታውን በንጹሕ ፋሻ መሸፈን።",
        om: "Suuta buqqisuu fi iddoo isaa qulqullinaan eeguu.",
      },
      {
        en: "Clear written & verbal post-extraction recovery instructions.",
        am: "ከሕክምና በኋላ የሚደረግ የጥንቃቄ መመሪያ መስጠት።",
        om: "Qajeelfama eeggannoo yaala boodaa kennuu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Relieves acute infection and prevents spread to neighboring teeth. Discuss tooth-replacement options (such as implants or bridges) with your dentist when planning recovery.",
      am: "ኢንፌክሽን ወደ ሌሎች ጥርሶች እንዳይዛመት ይከላከላል። ጥርሱ ከወጣ በኋላ ክፍተቱን ስለሚተካበት መንገድ ከሐኪምዎ ጋር መነጋገር ይመከራል።",
      om: "Dhukkubbii fi infekshinii gara ilkaan birootti akka hin babal'anne ittisa. Boodarras bakka buusuu irratti mari'achuun ni gorfama.",
    },
    aftercare: [
      {
        en: "Bite gently on the gauze pad for 30–45 minutes to allow a stable clot to form.",
        am: "ደሙ እንዲቆም የተሰጠውን ፋሻ ለ30-45 ደቂቃ በቀስታ ይንከሱ።",
        om: "Dhiigni akka dhaabbatuuf gaazii daqiiqaa 30-45f suuta ciniinaa.",
      },
      {
        en: "Do not spit forcefully, rinse vigorously, or use straws for the first 24 hours.",
        am: "በመጀመሪያዎቹ 24 ሰዓታት በኃይል አይትፉ ወይም በቱቦ አይጠጡ።",
        om: "Sa'aatii 24 jalqabaa keessatti humnaan hin tufinaa, ujummoodhaanis hin dhuginaa.",
      },
      {
        en: "Eat soft, cool-to-lukewarm foods and keep the area clean as instructed.",
        am: "ለስላሳና ለብ ያሉ ምግቦችን ይመገቡ።",
        om: "Nyaata lallaafaa fi qorraa nyaadhaa.",
      },
    ],
    faqs: [
      {
        q: {
          en: "How long does recovery take after an extraction?",
          am: "ጥርስ ከወጣ በኋላ ለመዳን ምን ያህል ጊዜ ይወስዳል?",
          om: "Erga ilkaan buqqa'ee booda fayyuuf yeroo hammam fudhata?",
        },
        a: {
          en: "Initial gum comfort usually improves within a few days, while deeper socket healing continues over several weeks.",
          am: "የመጀመሪያው ምቾት ማጣት በጥቂት ቀናት ውስጥ ይቀንሳል፤ ቦታው ሙሉ በሙሉ ለመዳን ጥቂት ሳምንታት ይወስዳል።",
          om: "Miirri jalqabaa guyyoota muraasa keessatti fooyya'a; fayyinni guutuun torban muraasa fudhata.",
        },
      },
    ],
  },
  {
    slug: "teeth-cleaning",
    title: {
      en: "Teeth Cleaning",
      am: "የጥርስ ማጽዳት",
      om: "Ilkaan Qulqulleessuu",
    },
    shortDesc: {
      en: "Professional scaling and polishing to remove plaque, tartar, and surface stains while protecting gum health.",
      am: "በጥርስና በድድ ላይ የሚከማች ቆሻሻን (ታርታር) በማጽዳት የድድ ጤንነትንና ትኩስ ትንፋሽን የሚጠብቅ ሕክምና።",
      om: "Xurii fi dhagaa ilkaan irraa kaasuun fayyaa irgaa fi hafuura qulqulluu eeguu.",
    },
    whatItIs: {
      en: "Professional dental prophylaxis (scaling and polishing) removes hardened calculus (tartar) and bacterial plaque above and along the gumline that daily brushing cannot remove.",
      am: "የጥርስ ማጽዳት በመቦረሽ የማይለቅ ጠንካራ የጥርስ ቆሻሻን (ታርታር) በልዩ መሣሪያ በማንሳትና በማለስለስ ድድን ከበሽታ የሚከላከል ሕክምና ነው።",
      om: "Ilkaan qulqulleessuun (Scaling & Polishing) xurii jabaa rigachuun hin baane kaasee irgaa fi ilkaan fayyaa eega.",
    },
    whoNeedsIt: [
      {
        en: "Everyone as part of routine preventive care (typically every 6 months, or as advised).",
        am: "መደበኛ የጥርስ ጤንነትን ለመጠበቅ ለሚፈልግ ማንኛውም ሰው (በየ6 ወሩ)።",
        om: "Namni kamiyyuu eegumsa duraa (ji'a 6tti al tokko) godhachuuf.",
      },
      {
        en: "Patients noticing bleeding gums, bad breath, or visible tartar buildup.",
        am: "የድድ መድማት፣ መጥፎ የአፍ ጠረን ወይም የጥርስ ቆሻሻ ክምችት ያለባቸው።",
        om: "Namoota dhiiguu irgaa, hafuura badaa ykn xurii ilkaanii argan.",
      },
    ],
    assessmentProcess: {
      en: "We examine your gums, check for tartar deposits and pockets, and tailor the cleaning gently—especially if you have tooth sensitivity.",
      am: "ድድዎን እና የቆሻሻ ክምችቱን ከፈተሽን በኋላ እንደ ጥርስዎ ስሜታዊነት መጠን በጥንቃቄ እናጸዳለን።",
      om: "Haala irgaa fi xurii erga ilaalleen booda akkaataa miira ilkaan keessaniitiin suuta qulqulleessina.",
    },
    treatmentSteps: [
      {
        en: "Oral hygiene and gum health check.",
        am: "የድድና የአፍ ጤንነት ምርመራ።",
        om: "Qorannoo irgaa fi qulqullina afaanii.",
      },
      {
        en: "Ultrasonic scaling to gently lift tartar deposits.",
        am: "ጠንካራ ቆሻሻን በአልትራሶኒክ መሣሪያ በቀስታ ማንሳት።",
        om: "Meeshaa ultrasonic tiin dhagaa ilkaan irraa kaasuu.",
      },
      {
        en: "Polishing to smooth enamel surfaces and lift surface stains.",
        am: "የጥርስን ገጽታ ማለስለስና እድፍን ማጥራት።",
        om: "Ilkaan rigee qulqulleessuu fi bareechuu.",
      },
      {
        en: "Personalized brushing and flossing coaching.",
        am: "ለእርስዎ የሚስማማ የጥርስ አጠባበቅ ምክር።",
        om: "Gorsa qulqullina afaanii dhuunfaa kennuu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Helps prevent gingivitis, periodontitis, and bad breath. Note that professional cleaning removes extrinsic surface stains rather than changing natural internal tooth shade.",
      am: "የድድ በሽታንና መጥፎ የአፍ ጠረንን ይከላከላል። ማጽዳት የውጪ እድፍን ያነሳል እንጂ የተፈጥሮ የጥርስ ቀለምን አይቀይርም።",
      om: "Dhukkuba irgaa fi hafuura badaa ittisa. Qulqulleessuun xurii alaa kaasa malee halluu uumamaa ilkaanii hin jijjiiru.",
    },
    aftercare: [
      {
        en: "Brush twice daily with fluoride toothpaste and floss once daily.",
        am: "በቀን ሁለት ጊዜ በፍሎራይድ የጥርስ ሳሙና ይቦርሹ።",
        om: "Guyyaatti si'a lama saamunaa ilkaanii fluoride qabuun rigadhaa.",
      },
      {
        en: "Schedule your next routine checkup every 6 months.",
        am: "በየ6 ወሩ መደበኛ ምርመራ ያድርጉ።",
        om: "Ji'a 6tti al tokko qorannoo godhadhaa.",
      },
    ],
    faqs: [
      {
        q: {
          en: "Does teeth cleaning damage enamel?",
          am: "ጥርስን ማጽዳት የጥርስን ውጪኛ ሽፋን ይጎዳል?",
          om: "Ilkaan qulqulleessuun enamel ilkaanii ni miidhaa?",
        },
        a: {
          en: "No. Ultrasonic scalers vibrate against hardened tartar without cutting healthy enamel when performed by a trained clinician.",
          am: "አይጎዳም። የጥርስ ማጽጃ መሣሪያዎች ጤናማውን የጥርስ ሽፋን ሳይነኩ የተከማቸውን ቆሻሻ ብቻ ያነሳሉ።",
          om: "Hin miidhu. Meeshaan qulqulleessuu xurii qofa kaasa malee qaama ilkaanii fayyaa hin tuqu.",
        },
      },
    ],
  },
  {
    slug: "crowns-bridges",
    title: {
      en: "Crowns & Bridges",
      am: "የጥርስ ክራውንና ድልድይ",
      om: "Gonfoo fi Riqicha Ilkaanii",
    },
    shortDesc: {
      en: "Custom-fitted restorations to reinforce weakened teeth or bridge the gap left by missing teeth.",
      am: "የተዳከሙ ጥርሶችን ለመጠበቅ ወይም የጎደሉ ጥርሶችን ክፍተት በቋሚነት ለመሙላት የሚሰሩ ሕክምናዎች።",
      om: "Ilkaan laafe jabeeffachuu ykn iddoo ilkaan badee guutuuf kan hojjetaman.",
    },
    whatItIs: {
      en: "A dental crown covers and protects a damaged or root-canal-treated tooth, while a dental bridge uses neighboring teeth or implants to span the space of one or more missing teeth.",
      am: "ክራውን የተጎዳን ጥርስ ሙሉ በሙሉ የሚሸፍን መከላከያ ሲሆን፣ ድልድይ ደግሞ የጎደለን ጥርስ ቦታ በጎረቤት ጥርሶች በመደገፍ የሚሞላ ቋሚ ሰው ሰራሽ ጥርስ ነው።",
      om: "Gonfoon ilkaan miidhame haguugee eega; riqichi ammoo ilkaan ollaa irratti hirkachuun iddoo ilkaan badee guuta.",
    },
    whoNeedsIt: [
      {
        en: "Teeth with large fillings, fractures, or after root canal therapy.",
        am: "ትልቅ ሙሌት ያላቸው፣ የተሰነጠቁ ወይም የሥር ሕክምና የተደረገላቸው ጥርሶች።",
        om: "Ilkaan guutuu guddaa qabu, cabe ykn yaala hiddaa argate.",
      },
      {
        en: "Patients missing one or two adjacent teeth who prefer a fixed restoration.",
        am: "የጠፋ ጥርስን በቋሚነት መተካት የሚፈልጉ።",
        om: "Namoota ilkaan tokko ykn lama dhabanii bakka buusuu barbaadan.",
      },
    ],
    assessmentProcess: {
      en: "Your dentist assesses tooth structure, root health on X-ray, and bite alignment to determine whether a crown, bridge, or alternative restoration is most conservative and durable.",
      am: "የጥርሱ ጥንካሬ፣ የሥሩ ጤንነት በራጅ እና የንክሻ ሁኔታ ተመርምሮ ተገቢው የክራውን ወይም የድልድይ ዓይነት ይመረጣል።",
      om: "Jabinni ilkaanii, fayyaan hiddaa fi ciniinnaan qoratamee gosa gonfoo ykn riqicha mijatu filatama.",
    },
    treatmentSteps: [
      {
        en: "Tooth assessment and shade selection.",
        am: "የጥርስ ምርመራና የቀለም ምርጫ።",
        om: "Qorannoo ilkaanii fi filannoo halluu.",
      },
      {
        en: "Precision tooth preparation, impression, and temporary crown placement.",
        am: "ጥርሱን ማዘጋጀት፣ ልኬት መውሰድና ጊዜያዊ ሽፋን ማድረግ።",
        om: "Ilkaan qopheessuu, safara fudhachuu fi gonfoo yeroo kaa'uu.",
      },
      {
        en: "Custom dental laboratory fabrication.",
        am: "በጥርስ ላቦራቶሪ በጥራት መዘጋጀት።",
        om: "Laaboraatoorii keessatti qophaa'uu.",
      },
      {
        en: "Final bite check and permanent cementation.",
        am: "የመጨረሻ የንክሻ ማስተካከያና በቋሚነት መግጠም።",
        om: "Ciniinnaa ilaaluu fi dhaabbataan maxxansuu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Restores chewing strength and aesthetics. Bridges require shaping adjacent supporting teeth; maintaining clean margins is essential to prevent decay underneath.",
      am: "የማኘክ አቅምንና ውበትን ይመልሳል። ድልድይ ጎረቤት ጥርሶችን ማዘጋጀት ስለሚጠይቅ በዙሪያው ያለውን ንጽሕና መጠበቅ ወሳኝ ነው።",
      om: "Humna alanshii fi bareedina deebisa. Naannoo riqichaa fi gonfoo qulqullinaan eeguun barbaachisaadha.",
    },
    aftercare: [
      {
        en: "Brush and floss carefully around crown margins and under bridges using floss threaders.",
        am: "በክራውንና በድልድይ ሥር በልዩ ክር (floss) በጥንቃቄ ያጽዱ።",
        om: "Naannoo gonfoo fi jala riqichaa sirriitti qulqulleessaa.",
      },
      {
        en: "Avoid chewing ice or cracking hard shells with restored teeth.",
        am: "በሰው ሰራሽ ጥርስ ጠንካራ ነገር አይስበሩ።",
        om: "Ilkaan kanaaf wantoota jajjabaa hin ciniininaa.",
      },
    ],
    faqs: [
      {
        q: {
          en: "How many visits does a crown or bridge take?",
          am: "ክራውን ወይም ድልድይ ለመስራት ስንት ቀጠሮ ይፈጃል?",
          om: "Gonfoo ykn riqicha hojjechuuf beellama meeqa fudhata?",
        },
        a: {
          en: "Typically two main clinical visits—one for preparation and impressions, and a second visit for fitting and cementation once the lab completes your restoration.",
          am: "በተለምዶ ሁለት ዋና ቀጠሮዎችን ይፈጃል፤ አንዱ ለዝግጅትና ልኬት፣ ሁለተኛው ደግሞ ለመግጠም ነው።",
          om: "Yeroo baay'ee beellama lama fudhata; tokko qophii fi safaraaf, lammaffaan ammoo kaa'uuf.",
        },
      },
    ],
  },
  {
    slug: "ceramic-zirconia",
    title: {
      en: "Ceramic & Zirconia Restorations",
      am: "የሴራሚክ ዚርኮኒያ ጥርስ",
      om: "Ilkaan Seraamikii / Zirkooniyaa",
    },
    shortDesc: {
      en: "Metal-free, high-strength ceramic and zirconia crowns and veneers crafted for natural translucency.",
      am: "ብረት የሌለበት፣ ጠንካራና ከተፈጥሮ ጥርስ የማይለይ ውበት ያለው የሴራሚክና ዚርኮኒያ ሕክምና።",
      om: "Ilkaan sibiila hin qabne, cimaa fi bareedina uumamaa qabu (Seraamikii fi Zirkooniyaa).",
    },
    whatItIs: {
      en: "All-ceramic and zirconia restorations replace damaged tooth structure without a dark metal core, offering lifelike light transmission, gum-friendly biocompatibility, and high fracture resistance.",
      am: "የሴራሚክና ዚርኮኒያ ጥርሶች ከውስጥ ጥቁር ብረት የሌላቸው፣ ከድድ ጋር በደንብ የሚስማሙና ተፈጥሯዊ ብርሃን የሚያሳልፉ ዘመናዊ ሰው ሰራሽ ጥርሶች ናቸው።",
      om: "Seraamikii fi zirkooniyaan sibiila keessaa hin qaban; irga waliin sirriitti wal-fudhachuun bifa ilkaan uumamaa kennu.",
    },
    whoNeedsIt: [
      {
        en: "Patients seeking natural-looking front or back tooth crowns without dark gumline shadows.",
        am: "በድድ ጠርዝ ላይ ጥቁር መስመር የማይፈጥር ተፈጥሯዊ ገጽታ የሚፈልጉ።",
        om: "Namoota sarara gurraacha irga biraa hin uumneefi bareedina uumamaa barbaadan.",
      },
      {
        en: "Individuals with metal sensitivities or heavy biting forces needing durable zirconia.",
        am: "ለብረት አለርጂ ያለባቸው ወይም ጠንካራ የኋላ ጥርስ የሚፈልጉ።",
        om: "Namoota alarjii sibiilaa qaban ykn cimina olaanaa barbaadan.",
      },
    ],
    assessmentProcess: {
      en: "Your dentist evaluates tooth color, translucency, bite force, and remaining tooth structure to recommend layered ceramic or monolithic/layered zirconia.",
      am: "የጥርስ ቀለም፣ የንክሻ ኃይልና የጥርሱ ሁኔታ ተገምግሞ ሴራሚክ ወይም ዚርኮኒያ ይመረጣል።",
      om: "Halluun ilkaanii, humni ciniinnaa fi haalli ilkaanii ilaalamee gosti mijatu filatama.",
    },
    treatmentSteps: [
      {
        en: "Shade matching under natural light and digital/physical impression.",
        am: "ትክክለኛ የቀለም ምርጫና ልኬት መውሰድ።",
        om: "Halluu wal-fakkaataa filachuu fi safara fudhachuu.",
      },
      {
        en: "Conservative tooth preparation and protective temporary restoration.",
        am: "ጥንቃቄ የተሞላበት የጥርስ ዝግጅትና ጊዜያዊ ሽፋን።",
        om: "Qophii ilkaanii fi haguuggii yeroo.",
      },
      {
        en: "Precision bonding and bite refinement.",
        am: "በጥራት መግጠምና ንክሻውን ማስተካከል።",
        om: "Sirnaan maxxansuu fi ciniinnaa sirreessuu.",
      },
    ],
    benefitsAndLimitations: {
      en: "Excellent aesthetics and biocompatibility. Like natural teeth, porcelain layers can chip under extreme trauma or habits like nail biting and teeth grinding (bruxism).",
      am: "እጅግ ውብና ከድድ ጋር ተስማሚ ነው። ሆኖም እንደ ተፈጥሮ ጥርስ ሁሉ ጠንካራ ነገር መስበር ወይም ጥርስ ማፋጨት ሊጎዳው ይችላል።",
      om: "Bareedinaa fi wal-fudhatinsa gaarii qaba. Garuu wantoota jajjabaa cabsuun ykn ilkaan walitti riguun miidhamuu danda'a.",
    },
    aftercare: [
      {
        en: "Use a non-abrasive toothpaste and soft-bristle toothbrush.",
        am: "ለስላሳ ብሩሽና ሻካራ ያልሆነ የጥርስ ሳሙና ይጠቀሙ።",
        om: "Burushii lallaafaa fayyadamaa.",
      },
      {
        en: "Inform your dentist if you grind your teeth at night so a nightguard can be considered.",
        am: "በሌሊት ጥርስ የማፋጨት ልማድ ካለዎት ለሐኪምዎ ይንገሩ።",
        om: "Yoo halkan ilkaan walitti rigdan ta'e hakiima keessan beeksisaa.",
      },
    ],
    faqs: [
      {
        q: {
          en: "What is the difference between zirconia and traditional porcelain-fused-to-metal?",
          am: "በዚርኮኒያና በባህላዊው ብረት ባለው ሴራሚክ መካከል ያለው ልዩነት ምንድን ነው?",
          om: "Garaagarummaan zirkooniyaa fi seraamikii sibiila qabuu maali?",
        },
        a: {
          en: "Zirconia is completely metal-free, eliminating the risk of a gray line at the gum margin while offering high strength and natural aesthetics.",
          am: "ዚርኮኒያ ሙሉ በሙሉ ከብረት ነጻ በመሆኑ በድድ ጠርዝ ላይ ጥቁር መስመር አይፈጥርም፤ ጥንካሬውም ከፍተኛ ነው።",
          om: "Zirkooniyaan guutummaatti sibiila irraa bilisa waan ta'eef sarara gurraacha hin uumu; jabinni isaas olaanaadha.",
        },
      },
    ],
  },
];

export const SMILE_CASES: SmileCase[] = [
  {
    id: "case-1",
    title: {
      en: "Clinical Case 01 — Anterior Restoration & Alignment",
      am: "የታካሚ ውጤት 01 — የፊት ጥርስ ማስተካከያና እድሳት",
      om: "Bu'aa Yaalaa 01 — Sirreeffamaa fi Haaromsa Ilkaan Fuulduraa",
    },
    category: {
      en: "Restorative & Aesthetic Care",
      am: "የጥርስ እድሳትና ውበት",
      om: "Haaromsaa fi Bareedina Ilkaanii",
    },
    summary: {
      en: "Documented clinic case showing anterior tooth alignment and restorative smile rehabilitation.",
      am: "የፊት ጥርሶችን አቀማመጥና ቅርጽ ያስተካከለ ትክክለኛ የክሊኒክ ውጤት።",
      om: "Bu'aa yaalaa dhugaa kan teessumaa fi bifa ilkaan fuulduraa sirreesse.",
    },
    beforeImage: "/images/cases/case-1-before.jpg",
    afterImage: "/images/cases/case-1-after.jpg",
  },
  {
    id: "case-2",
    title: {
      en: "Clinical Case 02 — Bite & Arch Rehabilitation",
      am: "የታካሚ ውጤት 02 — የንክሻና የጥርስ መስመር እድሳት",
      om: "Bu'aa Yaalaa 02 — Sirreeffama Ciniinnaa fi Sarara Ilkaanii",
    },
    category: {
      en: "Prosthodontic & Orthodontic Care",
      am: "የጥርስ መተካትና ማስተካከል",
      om: "Bakka Buusuu fi Sirreessuu",
    },
    summary: {
      en: "Functional arch restoration improving tooth contact and smile symmetry.",
      am: "የማኘክ አቅምንና የፈገግታ ውበትን ያሻሻለ የክሊኒክ ሕክምና።",
      om: "Wal-qunnamtii ilkaanii fi seequu kan fooyyesse.",
    },
    beforeImage: "/images/cases/case-2-before.jpg",
    afterImage: "/images/cases/case-2-after.jpg",
  },
  {
    id: "case-3",
    title: {
      en: "Clinical Case 03 — Full-Arch Prosthetic Reconstruction",
      am: "የታካሚ ውጤት 03 — ሙሉ የጥርስ እድሳት",
      om: "Bu'aa Yaalaa 03 — Haaromsa Ilkaan Guutuu",
    },
    category: {
      en: "Crowns, Bridges & Ceramic/Zirconia",
      am: "ክራውን፣ ድልድይና ዚርኮኒያ",
      om: "Gonfoo, Riqichaa fi Zirkooniyaa",
    },
    summary: {
      en: "Comprehensive prosthetic rehabilitation restoring missing and worn dentition.",
      am: "የተጎዱና የጠፉ ጥርሶችን በዘመናዊ ፕሮስቴቲክስ የመለሰ ሕክምና።",
      om: "Ilkaan badee fi miidhame guutummaatti bakka buusuun deebisuu.",
    },
    beforeImage: "/images/cases/case-3-before.jpg",
    afterImage: "/images/cases/case-3-after.jpg",
  },
  {
    id: "case-4",
    title: {
      en: "Clinical Case 04 — Edentulous Span Ceramic Restoration",
      am: "የታካሚ ውጤት 04 — የጎደለ ጥርስ በሴራሚክ መተካት",
      om: "Bu'aa Yaalaa 04 — Iddoo Ilkaan Badee Seraamikiin Guutuu",
    },
    category: {
      en: "Ceramic / Zirconia & Implants",
      am: "ሴራሚክ / ዚርኮኒያ እና ተከላ",
      om: "Seraamikii / Zirkooniyaa fi Dhaabuu",
    },
    summary: {
      en: "Replacement of missing posterior/anterior teeth with natural-shade ceramic restorations.",
      am: "የጠፉ ጥርሶችን ከተፈጥሮ ቀለም ጋር በሚመሳሰል ሴራሚክ የመተካት ውጤት።",
      om: "Ilkaan bade halluu uumamaatiin walfakkaatuun bakka buusuu.",
    },
    beforeImage: "/images/cases/case-4-before.jpg",
    afterImage: "/images/cases/case-4-after.jpg",
  },
];

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    slug: "daily-oral-hygiene-guide",
    category: {
      en: "Oral Hygiene",
      am: "የአፍ ንጽሕና",
      om: "Qulqullina Afaanii",
    },
    title: {
      en: "Daily Oral Hygiene: Small Habits That Prevent Major Dental Work",
      am: "ዕለታዊ የአፍ ንጽሕና፡ ትልቅ የጥርስ ችግርን የሚከላከሉ ቀላል ልማዶች",
      om: "Qulqullina Afaanii Guyyaa Guyyaa: Amala Salphaa Rakkoo Guddaa Ittisu",
    },
    excerpt: {
      en: "How two minutes of proper brushing, interdental cleaning, and mindful sugar habits protect enamel and gums.",
      am: "በቀን ሁለት ጊዜ በትክክል መቦረሽ፣ በጥርስ መካከል ማጽዳትና ጣፋጭ መቆጠብ ጥርስን እንዴት እንደሚጠብቅ።",
      om: "Daqiiqaa lamaaf sirnaan rigachuun, gidduu ilkaanii qulqulleessuu fi sukkaara hir'isuun akkamitti ilkaan akka eegu.",
    },
    readTime: "4 min read",
    publishedAt: "2026-11-18",
    body: {
      en: [
        "Most dental cavities and gum inflammation develop silently over months when bacterial plaque remains along the gumline and between teeth. Because early enamel demineralization rarely causes pain, daily preventive habits are far more effective than waiting for an ache.",
        "Brush twice daily for two full minutes using a soft-bristled brush angled at 45 degrees toward the gumline. Hard bristles and aggressive scrubbing wear down enamel and irritate gum tissue.",
        "Fluoride toothpaste strengthens enamel by helping remineralize microscopic weak spots. After brushing at night, spit out excess foam without rinsing with large amounts of water so a thin protective layer remains.",
        "Because a toothbrush cannot reach between tight tooth contacts, daily flossing or interdental brushing is essential. Pair this with routine professional cleanings every six months at Fenan Dental Clinic.",
      ],
      am: [
        "አብዛኞቹ የጥርስ መበስበስና የድድ እብጠት ችግሮች በድድ ጠርዝና በጥርሶች መካከል በሚከማች ባክቴሪያ ምክንያት በዝግታ ይፈጠራሉ።",
        "በቀን ሁለት ጊዜ ለሁለት ደቂቃ በለስላሳ ብሩሽ በ45 ዲግሪ አቅጣጫ ወደ ድድ ጠርዝ በቀስታ ይቦርሹ። ጠንካራ ብሩሽ በኃይል መጠቀም የጥርስን ሽፋን ይጎዳል።",
        "ብሩሽ በጥርሶች መካከል ስለማይገባ በየቀኑ በጥርስ ክር (floss) ማጽዳትና በየስድስት ወሩ በፌናን የጥርስ ሕክምና ማዕከል የሙያ ማጽዳት ማድረግ ይመከራል።",
      ],
      om: [
        "Tortorri ilkaanii fi dhukkubni irgaa baay'een sababa baakteeriyaa gidduu ilkaanii fi qarqara irgaatti kuufamuu irraa suuta uumama.",
        "Guyyaatti si'a lama daqiiqaa lamaaf burushii lallaafaadhaan kofa digrii 45n gara irgaatti suuta rigadhaa. Humnaan rigachuun ilkaan ni miidha.",
        "Burushiin gidduu ilkaanii waan hin seenneef guyyaa guyyaatti floss fayyadamuu fi ji'a ja'atti al tokko qulqulleessuu yaalaa godhachuun ni gorfama.",
      ],
    },
  },
  {
    slug: "understanding-dental-implants",
    category: {
      en: "Dental Implants",
      am: "የጥርስ ተከላ",
      om: "Ilkaan Dhaabuu",
    },
    title: {
      en: "What to Expect During a Dental Implant Assessment in Addis Ababa",
      am: "በአዲስ አበባ የጥርስ ተከላ ምርመራ ሲያደርጉ ምን መጠበቅ አለብዎት?",
      om: "Finfinnee Keessatti Qorannoo Ilkaan Dhaabuu Yeroo Godhattan Maal Eegdu?",
    },
    excerpt: {
      en: "A clear look at bone evaluation, healing timelines, and why thorough diagnostics come before any implant placement.",
      am: "ስለ አጥንት ምርመራ፣ የማገገሚያ ጊዜ እና ትክክለኛ የቅድመ-ሕክምና ግምገማ አስፈላጊነት።",
      om: "Waa'ee qorannoo lafee, yeroo fayyuu fi barbaachisummaa karoora yaalaa duraa.",
    },
    readTime: "6 min read",
    publishedAt: "2026-11-10",
    body: {
      en: [
        "Replacing a missing tooth is not a one-size-fits-all decision. When a tooth is lost, the surrounding jawbone gradually shrinks over time without root stimulation, and neighboring teeth can slowly drift into the empty space.",
        "Before recommending a dental implant, your clinician must verify gum health, bite forces, and available jawbone height and width. During your assessment at Fenan Dental Clinic in Goro Adebabay, we review your medical history (including conditions like diabetes or medications that affect healing) and take diagnostic radiographs.",
        "Once placed under local anesthesia, the implant integrates with your bone over several weeks to months before receiving its final custom zirconia or ceramic crown, giving you a stable, natural-feeling restoration.",
      ],
      am: [
        "የጠፋን ጥርስ መተካት ለሁሉም ሰው በአንድ ዓይነት መንገድ የሚሰራ ውሳኔ አይደለም። የጥርስ ተከላ ከመደረጉ በፊት የድድ ጤንነት፣ የንክሻ ሁኔታና የመንጋጋ አጥንት መጠን መረጋገጥ አለበት።",
        "በጎሮ አደባባይ በሚገኘው ፌናን የጥርስ ሕክምና ማዕከል የጤና ታሪክዎን በመገምገምና የራጅ ምርመራ በማድረግ ለእርስዎ የሚስማማውን ዕቅድ እንነድፋለን።",
        "ተከላው ከተደረገ በኋላ አጥንቱ እስኪዋሃድ ድረስ ተገቢውን ጊዜ ጠብቆ የመጨረሻው ሰው ሰራሽ ጥርስ ይገጠምበታል።",
      ],
      om: [
        "Ilkaan bade bakka buusuun nama hundaaf haala walfakkaatuun hin murtaa'u. Osoo hin dhaabin dura fayyaan irgaa, ciniinnaan fi baay'inni lafee mirkanaa'uu qaba.",
        "Kilinikii Ilkaanii Fenaan Gooroo Addabaabaayiitti seenaa fayyaa keessan ilaaluun suuraa raajiitiin qorannoo guutuu goona.",
        "Erga dhaabamee booda lafeen waliin hanga wal-qabatutti eegamee gonfoon ilkaanii dhumaa irratti kaa'ama.",
      ],
    },
  },
  {
    slug: "preparing-for-braces",
    category: {
      en: "Orthodontics",
      am: "የጥርስ ማስተካከያ",
      om: "Ilkaan Sirreessuu",
    },
    title: {
      en: "Braces for Teens and Adults: 5 Things to Know Before Starting",
      am: "ብሬስ ከመጀመርዎ በፊት ማወቅ ያለብዎት 5 ዋና ነጥቦች",
      om: "Osoo Braces Hin Jalqabin Dura Wantoota 5 Beekuu Qabdan",
    },
    excerpt: {
      en: "From pre-orthodontic cleanings to monthly adjustments and retainers, here is how to prepare for a smooth journey.",
      am: "ከቅድመ-ብሬስ ጽዳት እስከ ወርሃዊ ክትትልና ሪቴነር ድረስ ለስኬታማ ሕክምና ማወቅ ያለብዎት።",
      om: "Qulqulleessuu duraa irraa hanga hordoffii ji'aa fi retaineritti qophii barbaachisu.",
    },
    readTime: "5 min read",
    publishedAt: "2026-10-28",
    body: {
      en: [
        "1. Healthy gums and cavity-free teeth come first: Any decay or tartar buildup must always be addressed before brackets are placed.",
        "2. Mild pressure is normal: Expect gentle pressure for a few days after initial placement and monthly adjustments—this simply means your teeth are responding safely.",
        "3. Hygiene and food care: Brush carefully around brackets after meals and avoid very hard or sticky snacks that can dislodge brackets.",
        "4. Retainers protect your smile: Consistent attendance at adjustment visits and wearing your retainer afterward are key to keeping your smile aligned long-term.",
      ],
      am: [
        "ጤናማ ድድና ከመበስበስ ነጻ የሆኑ ጥርሶች ለብሬስ ሕክምና መሠረት ናቸው። ስለዚህ ብሬስ ከመደረጉ በፊት ማንኛውም ጽዳትና ሙሌት መጠናቀቅ አለበት።",
        "ብሬስ በተደረገና በተስተካከለ የመጀመሪያ ቀናት ቀላል የመጫን ስሜት ሊኖር ይችላል፤ ይህ ጥርሶቹ ወደ ትክክለኛው ቦታ እየተንቀሳቀሱ መሆናቸውን ያሳያል።",
        "ወርሃዊ ቀጠሮዎችን አለማቋረጥና ሕክምናው ሲያልቅ ሪቴነርን በመመሪያው መሠረት መጠቀም ውጤቱን በዘላቂነት ይጠብቃል።",
      ],
      om: [
        "Irgi fayyaa fi ilkaan tortora irraa bilisa ta'e bu'uura yaala braces ti. Rakkooleen jiran dursanii sirraa'uu qabu.",
        "Guyyoota jalqabaa booda miirri dhiibbaa salphaan jiraachuu danda'a; kunis ilkaan gara iddoo sirriitti socho'aa jiraachuu agarsiisa.",
        "Beellama ji'a ji'aa hordofuu fi boodarras retainer fayyadamuun bu'aa argame yeroo dheeraaf eega.",
      ],
    },
  },
  {
    slug: "ceramic-vs-zirconia",
    category: {
      en: "Restorations",
      am: "የጥርስ እድሳት",
      om: "Haaromsa Ilkaanii",
    },
    title: {
      en: "Ceramic & Zirconia Crowns: Choosing Strength and Natural Aesthetics",
      am: "የሴራሚክና ዚርኮኒያ ክራውን፡ ጥንካሬና ተፈጥሯዊ ውበት",
      om: "Gonfoo Seraamikii fi Zirkooniyaa: Jabinaa fi Bareedina Uumamaa",
    },
    excerpt: {
      en: "Why modern metal-free restorations have become a preferred choice for both front smiles and back molars.",
      am: "ብረት የሌላቸው ዘመናዊ የሴራሚክና ዚርኮኒያ ጥርሶች ለፊትም ሆነ ለኋላ ጥርሶች ለምን እንደሚመረጡ።",
      om: "Gonfoon sibiila hin qabne ilkaan fuulduraa fi duubaatiif maaliif akka filatamu.",
    },
    readTime: "5 min read",
    publishedAt: "2026-10-15",
    body: {
      en: [
        "Traditional crowns relied on a metal substructure beneath porcelain, which could sometimes show a dark shadow near the gumline.",
        "Modern zirconia and all-ceramic restorations eliminate that metal base, reflecting light much like natural enamel while offering high strength and gum-friendly biocompatibility.",
        "Your dentist will recommend the ideal material based on whether the tooth is in the visible smile zone or handles heavy chewing in the back.",
      ],
      am: [
        "ቀደም ሲል ይሰሩ የነበሩ ክራውኖች ከውስጥ ብረት ስለነበራቸው በድድ ጠርዝ ላይ ጥቁር መስመር የመፍጠር ዕድል ነበራቸው።",
        "ዘመናዊ የዚርኮኒያና ሴራሚክ ጥርሶች ብረት ስለሌላቸው ከተፈጥሮ ጥርስ ጋር የሚመሳሰል ብርሃንና ከፍተኛ ጥንካሬ ይሰጣሉ።",
        "ሐኪምዎ እንደ ጥርሱ ቦታና የማኘክ ጫና ተስማሚውን ዓይነት ይመክርዎታል።",
      ],
      om: [
        "Gonfoon durii sibiila keessaa waan qabaniif yeroo tokko tokko qarqara irgaa biratti sarara gurraacha agarsiisu turan.",
        "Zirkooniyaa fi seraamikiin ammayyaa sibiila waan hin qabneef ifa akka ilkaan uumamaatti dabarsu, jabina olaanaas qabu.",
        "Hakiimni keessan akkaataa iddoo ilkaanii fi humna alanshiitiin gosa mijatu isiniif filata.",
      ],
    },
  },
  {
    slug: "professional-teeth-cleaning-gum-health",
    category: {
      en: "Preventive Care",
      am: "የመከላከያ ሕክምና",
      om: "Eegumsa Duraa",
    },
    title: {
      en: "Why Scaling & Polishing Protects More Than Just Your Smile",
      am: "የጥርስ ማጽዳት ከውበት ባለፈ ጤናዎን እንዴት ይጠብቃል?",
      om: "Ilkaan Qulqulleessuun Bareedina Caalaa Fayyaa Keessan Akkamitti Eega?",
    },
    excerpt: {
      en: "Understanding tartar buildup, bleeding gums, and how gentle ultrasonic cleaning prevents periodontal bone loss.",
      am: "ስለ ታርታር ክምችት፣ የድድ መድማት እና መደበኛ የጥርስ ማጽዳት የድድ በሽታን እንዴት እንደሚከላከል።",
      om: "Waa'ee dhagaa ilkaanii, dhiiguu irgaa fi faayidaa qulqulleessuu yeroo yeroo.",
    },
    readTime: "4 min read",
    publishedAt: "2026-10-02",
    body: {
      en: [
        "Even with careful daily brushing, minerals in saliva gradually harden missed plaque into calculus (tartar) along the gumline. Once hardened, tartar cannot be removed with a toothbrush.",
        "Untreated tartar harbors bacteria that irritate gums, causing bleeding when brushing and persistent bad breath. Over time, inflammation can affect supporting bone.",
        "Professional ultrasonic scaling lifts tartar gently without harming enamel, followed by polishing to smooth the tooth surface.",
      ],
      am: [
        "በየቀኑ በጥንቃቄ ብንቦርሽም በምራቅ ውስጥ ባሉ ማዕድናት ምክንያት የቀረ ቆሻሻ ወደ ጠንካራ ታርታር ይቀየራል።",
        "ታርታር ካልተጸዳ የድድ መድማትና መጥፎ የአፍ ጠረን ያስከትላል። በክሊኒክ የሚደረግ ማጽዳት የጥርስን ሽፋን ሳይጎዳ ቆሻሻውን ያነሳል።",
      ],
      om: [
        "Guyyaa guyyaatti yoo rigannellee xuriin hafe gara dhagaa ilkaanii jabaa ta'utti jijjiirama.",
        "Qulqulleessuun yaalaa enamel osoo hin miidhin dhagaa ilkaanii kaasee fayyaa irgaa eega.",
      ],
    },
  },
  {
    slug: "tooth-extraction-recovery-guide",
    category: {
      en: "Oral Surgery & Aftercare",
      am: "የጥርስ ማውጣትና እንክብካቤ",
      om: "Buqqisuu fi Kunuunsa Boodaa",
    },
    title: {
      en: "Safe Recovery After a Tooth Extraction: Essential 48-Hour Checklist",
      am: "ጥርስ ከወጣ በኋላ በ48 ሰዓታት ውስጥ መደረግ ያለባቸው ጥንቃቄዎች",
      om: "Erga Ilkaan Buqqa'ee Booda Qajeelfama Sa'aatii 48",
    },
    excerpt: {
      en: "Simple, practical steps to protect the healing blood clot, minimize swelling, and recover comfortably.",
      am: "የደም መርጋትን ለመጠበቅ፣ እብጠትን ለመቀነስና በፍጥነት ለማገገም የሚረዱ ቀላል መመሪያዎች።",
      om: "Dhiiga dhaabuu, dhiitoo hir'isuu fi saffisaan fayyuuf tarkaanfiiwwan salphaa.",
    },
    readTime: "4 min read",
    publishedAt: "2026-09-20",
    body: {
      en: [
        "The first 24 to 48 hours after a tooth extraction are the most important for smooth healing. A stable blood clot forms inside the socket to protect underlying bone and nerve endings.",
        "Bite gently on the sterile gauze provided for 30–45 minutes. Avoid spitting forcefully, using straws, or vigorous rinsing during the first 24 hours.",
        "Eat soft, cool-to-lukewarm foods and contact Fenan Dental Clinic (+251 912 819 999) if you notice persistent bleeding or worsening pain after day 3.",
      ],
      am: [
        "ጥርስ ከወጣ በኋላ ያሉት የመጀመሪያዎቹ 24 እስከ 48 ሰዓታት ለፈጣን ማገገም ወሳኝ ናቸው።",
        "የተሰጠውን ንጹሕ ፋሻ ለ30-45 ደቂቃ በቀስታ ይንከሱ፤ በመጀመሪያዎቹ 24 ሰዓታት በኃይል አይትፉ።",
        "ለስላሳ ምግቦችን ይመገቡ፤ ያልተለመደ ህመም ካለ ወደ ክሊኒካችን (+251 912 819 999) ይደውሉ።",
      ],
      om: [
        "Sa'aatiin 24–48 jalqabaa erga ilkaan buqqa'ee booda fayyinaaf murteessaadha.",
        "Gaazii kenname daqiiqaa 30–45f suuta ciniinaa; sa'aatii 24 jalqabaa keessatti humnaan hin tufinaa.",
        "Nyaata lallaafaa nyaadhaa; yoo rakkoo addaa mudate kilinikicha (+251 912 819 999) quunnamaa.",
      ],
    },
  },
];

