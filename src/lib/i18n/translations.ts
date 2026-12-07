import type { Locale } from "./types";

export interface SiteDictionary {
  nav: {
    home: string;
    about: string;
    services: string;
    dentists: string;
    gallery: string;
    guide: string;
    journal: string;
    contact: string;
    bookCta: string;
    staffPortal: string;
  };
  hero: {
    eyebrow: string;
    welcome: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    locationBadge: string;
    tagline: string;
  };
  intro: {
    eyebrow: string;
    title: string;
    p1: string;
    p2: string;
    cta: string;
  };
  servicesSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAll: string;
    learnMore: string;
  };
  whyFenan: {
    eyebrow: string;
    title: string;
    items: { title: string; desc: string }[];
  };
  founderSection: {
    eyebrow: string;
    role: string;
    bio: string;
    cta: string;
  };
  gallerySection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    before: string;
    after: string;
    disclaimer: string;
    cta: string;
  };
  journey: {
    eyebrow: string;
    title: string;
    steps: { step: string; title: string; desc: string }[];
  };
  testimonials: {
    eyebrow: string;
    title: string;
    notice: string;
    cta: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: { q: string; a: string }[];
  };
  contactSection: {
    eyebrow: string;
    title: string;
    addressLabel: string;
    phoneLabel: string;
    emailLabel: string;
    hoursLabel: string;
    callNow: string;
    whatsappNow: string;
    bookNow: string;
  };
  footer: {
    tagline: string;
    quickLinks: string;
    servicesTitle: string;
    connectTitle: string;
    privacy: string;
    rights: string;
    staffLink: string;
  };
  booking: {
    title: string;
    subtitle: string;
    notice: string;
    serviceLabel: string;
    dentistLabel: string;
    anyDentist: string;
    dateLabel: string;
    timeLabel: string;
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    messageLabel: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    newRequest: string;
  };
}

export const DICTIONARY: Record<Locale, SiteDictionary> = {
  en: {
    nav: {
      home: "Home",
      about: "About",
      services: "Services",
      dentists: "Our Dentists",
      gallery: "Our Videos",
      guide: "Patient Guide",
      journal: "Journal",
      contact: "Contact",
      bookCta: "Book Assessment",
      staffPortal: "Clinic Portal",
    },
    hero: {
      eyebrow: "ጎሮ አደባባይ · Goro Adebabay, Addis Ababa",
      welcome: "እንኳን ደህና መጡ · Welcome to Fenan",
      headline: "Patient-centered dental care.",
      subheadline:
        "ፌናን የጥርስ ክሊኒክ — Thoughtful, hygienic, and evidence-guided dentistry led by Dr. Natinael Emito in Addis Ababa, helping families care for their smiles with clarity and comfort.",
      primaryCta: "Book a Dental Assessment",
      secondaryCta: "Explore Our Services",
      locationBadge: "Goro Square (ጎሮ አደባባይ · መስጊድ), Addis Ababa",
      tagline: "ዛሬ ፈገግ ማለትን አይርሱ! · Don't Forget to Smile Today!",
    },
    intro: {
      eyebrow: "Our Philosophy",
      title: "Calm clinical precision, rooted in Ethiopian hospitality.",
      p1: "At Fenan Dental Clinic, every visit starts by listening. Whether you are coming in for a routine teeth cleaning, orthodontic braces, or restorative ceramic and implant care, we explain every finding clearly before recommending treatment.",
      p2: "Located at Goro Adebabay in Addis Ababa, our practice combines structured diagnostic assessment with gentle chairside care in English, Amharic, and Afaan Oromoo.",
      cta: "Learn About Fenan",
    },
    servicesSection: {
      eyebrow: "Clinical Services",
      title: "Comprehensive care for function, comfort, and lasting aesthetics.",
      subtitle:
        "Every treatment begins with an in-person clinical evaluation and a transparent, individualized plan.",
      viewAll: "View All Services",
      learnMore: "Read Treatment Guide",
    },
    whyFenan: {
      eyebrow: "Why Choose Fenan",
      title: "Standards built around patient trust.",
      items: [
        {
          title: "Patient-Centered Explanations",
          desc: "We walk you through your examination findings and treatment options in plain language—never rushing decisions.",
        },
        {
          title: "Trilingual Care Team",
          desc: "Communicate comfortably in English, Amharic (አማርኛ), or Afaan Oromoo throughout your visit.",
        },
        {
          title: "Documented Clinical Planning",
          desc: "Structured dental charting, phased treatment plans, and clear cost estimates before procedures begin.",
        },
        {
          title: "Accessible Goro Location",
          desc: "Conveniently situated at Goro Adebabay (Mesgid) with direct phone and WhatsApp coordination.",
        },
      ],
    },
    founderSection: {
      eyebrow: "Clinic Leadership",
      role: "Clinic Founder & Dental Surgeon",
      bio: "Dr. Natinael Emito founded Fenan Dental Clinic in Addis Ababa with a clear purpose: to make modern, respectful, and patient-centered dental care approachable for every visitor.",
      cta: "Meet Our Dentists",
    },
    gallerySection: {
      eyebrow: "Our Videos · ቪዲዮዎች",
      title: "Inside Fenan Dental Clinic.",
      subtitle:
        "Watch Dr. Natinael Emito and our team explain dental procedures, hygiene, and patient care.",
      before: "Before",
      after: "After",
      disclaimer:
        "Educational clinical videos recorded by Fenan Dental Clinic. Always book an in-person assessment for personalized dental advice.",
      cta: "Watch All Clinic Videos",
    },
    journey: {
      eyebrow: "Your Visit",
      title: "A clear, unhurried patient journey.",
      steps: [
        {
          step: "01",
          title: "Book an Appointment",
          desc: "Request your preferred date and service online, by phone (+251 912 819 999), or via WhatsApp.",
        },
        {
          step: "02",
          title: "Attend Your Assessment",
          desc: "Meet your dentist at Goro Adebabay for a thorough oral examination and medical history review.",
        },
        {
          step: "03",
          title: "Personalized Plan",
          desc: "Receive clear treatment options, expected timelines, and transparent ETB estimates.",
        },
        {
          step: "04",
          title: "Begin Treatment",
          desc: "Comfortable, hygienic clinical care delivered at your pace with step-by-step guidance.",
        },
        {
          step: "05",
          title: "Follow-Up & Maintain",
          desc: "Routine checkups and preventive cleanings to protect your smile long-term.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Patient Feedback",
      title: "Verified patient voices.",
      notice:
        "Fenan Dental Clinic publishes patient testimonials only with explicit written consent. Verified patient reviews are currently being compiled with clinic approval.",
      cta: "Share Your Experience or Contact Us",
    },
    faq: {
      eyebrow: "Common Questions",
      title: "Helpful answers before your visit.",
      items: [
        {
          q: "Is an online booking request immediately confirmed?",
          a: "Submitting the online form creates an appointment request. Our front-desk team will contact you by phone or WhatsApp to confirm your exact time slot.",
        },
        {
          q: "Where is Fenan Dental Clinic located?",
          a: "We are located at Goro Adebabay / Goro Square (Mesgid) in Addis Ababa, Ethiopia.",
        },
        {
          q: "What languages do you speak at the clinic?",
          a: "Our team serves patients in Amharic, Afaan Oromoo, and English.",
        },
        {
          q: "Do I need an assessment before braces or dental implants?",
          a: "Yes. An in-person oral examination and any necessary imaging are always required before starting orthodontic braces or implant treatment.",
        },
      ],
    },
    contactSection: {
      eyebrow: "Visit & Connect",
      title: "We are ready to welcome you in Goro Adebabay.",
      addressLabel: "Clinic Address",
      phoneLabel: "Telephone & WhatsApp",
      emailLabel: "Email",
      hoursLabel: "Opening Hours",
      callNow: "Call +251 912 819 999",
      whatsappNow: "Message on WhatsApp",
      bookNow: "Request Appointment",
    },
    footer: {
      tagline: "Don't Forget to Smile Today! Patient-centered dental care in Addis Ababa.",
      quickLinks: "Clinic",
      servicesTitle: "Treatments",
      connectTitle: "Visit & Connect",
      privacy: "Privacy Policy",
      rights: "All rights reserved.",
      staffLink: "Staff Management Portal",
    },
    booking: {
      title: "Book a Dental Assessment",
      subtitle:
        "Select your preferred service and time. Please note that online submissions are appointment requests until confirmed by our reception team.",
      notice:
        "Important: An online request is not a confirmed appointment until Fenan Dental Clinic staff review and confirm your slot via phone or WhatsApp.",
      serviceLabel: "Select Service",
      dentistLabel: "Preferred Dentist (Optional)",
      anyDentist: "First Available Dentist",
      dateLabel: "Preferred Date",
      timeLabel: "Preferred Time",
      nameLabel: "Full Name",
      phoneLabel: "Phone Number (e.g. +251 912 819 999)",
      emailLabel: "Email Address (Optional)",
      messageLabel: "Additional Notes or Symptoms (Optional)",
      submit: "Submit Appointment Request",
      submitting: "Submitting Request...",
      successTitle: "Appointment Request Received",
      successBody:
        "Thank you. Your request has been logged for our reception team. We will contact you shortly on the phone number provided to confirm your appointment time. For urgent inquiries, call +251 912 819 999.",
      newRequest: "Submit Another Request",
    },
  },
  am: {
    nav: {
      home: "መነሻ",
      about: "ስለ እኛ",
      services: "አገልግሎቶች",
      dentists: "ሐኪሞቻችን",
      gallery: "የታካሚዎች ውጤት",
      guide: "የታካሚ መመሪያ",
      journal: "የጤና መጽሔት",
      contact: "ያግኙን",
      bookCta: "ቀጠሮ ይያዙ",
      staffPortal: "የሰራተኞች መግቢያ",
    },
    hero: {
      eyebrow: "ጎሮ አደባባይ · አዲስ አበባ፣ ኢትዮጵያ",
      welcome: "እንኳን ደህና መጡ",
      headline: "ለፈገግታዎ የሚያስብ የጥርስ ክብካቤ",
      subheadline:
        "በዶ/ር ናትናኤል እሚቶ የተመሠረተው ፌናን የጥርስ ሕክምና ማዕከል በአዲስ አበባ ለግለሰቦችና ለቤተሰቦች በንጽሕና፣ በጥንቃቄና በሙያዊነት የተደገፈ የጥርስ ሕክምና ይሰጣል።",
      primaryCta: "የጥርስ ምርመራ ቀጠሮ ይያዙ",
      secondaryCta: "አገልግሎቶቻችንን ይመልከቱ",
      locationBadge: "ጎሮ አደባባይ (መስጊድ)፣ አዲስ አበባ",
      tagline: "ዛሬ ፈገግ ማለትን አይርሱ!",
    },
    intro: {
      eyebrow: "የእኛ ፍልስፍና",
      title: "ዘመናዊ የጥርስ ሕክምና ከኢትዮጵያዊ እንግዳ ተቀባይነት ጋር።",
      p1: "በፌናን የጥርስ ሕክምና ማዕከል እያንዳንዱ ጉብኝት የሚጀምረው በማዳመጥ ነው። ለጥርስ ማጽዳት፣ ለብሬስ፣ ለጥርስ ተከላ ወይም ለሴራሚክ ሕክምና ቢመጡም ከሕክምና በፊት ሁሉንም ነገር በግልጽ እናስረዳለን።",
      p2: "በጎሮ አደባባይ የሚገኘው ማዕከላችን በአማርኛ፣ በአፋን ኦሮሞ እና በእንግሊዝኛ ምቹ አገልግሎት ይሰጣል።",
      cta: "ስለ ፌናን የበለጠ ይወቁ",
    },
    servicesSection: {
      eyebrow: "አገልግሎቶቻችን",
      title: "ለጤና፣ ለምቾትና ለዘላቂ ውበት የተዘጋጁ የጥርስ ሕክምናዎች።",
      subtitle: "ማንኛውም ሕክምና በአካል በሚደረግ የጥርስ ምርመራና በግል የሕክምና ዕቅድ ይጀምራል።",
      viewAll: "ሁሉንም አገልግሎቶች ይመልከቱ",
      learnMore: "ዝርዝር መረጃ ያንብቡ",
    },
    whyFenan: {
      eyebrow: "ለምን ፌናንን ይመርጣሉ",
      title: "በታካሚ እምነት ላይ የተገነባ አገልግሎት።",
      items: [
        {
          title: "ግልጽ የሕክምና ማብራሪያ",
          desc: "ውሳኔ ከመወሰንዎ በፊት የምርመራ ውጤቱንና አማራጮችን በቀላል ቋንቋ እናስረዳዎታለን።",
        },
        {
          title: "በሶስት ቋንቋዎች አገልግሎት",
          desc: "በአማርኛ፣ በአፋን ኦሮሞ እና በእንግሊዝኛ በምቾት መግባባት ይችላሉ።",
        },
        {
          title: "የተደራጀ የሕክምና ዕቅድ",
          desc: "ሕክምና ከመጀመሩ በፊት የጥርስ ካርታ ምርመራና ግልጽ የክፍያ ግምት ይቀርብልዎታል።",
        },
        {
          title: "ምቹ የጎሮ አደባባይ መገኛ",
          desc: "በጎሮ አደባባይ (መስጊድ) በቀላሉ የሚደረስበት ቦታና ፈጣን የስልክ እና የዋትስአፕ አገልግሎት።",
        },
      ],
    },
    founderSection: {
      eyebrow: "የማዕከሉ መስራች",
      role: "የክሊኒኩ መስራችና የጥርስ ሕክምና ባለሙያ",
      bio: "ዶ/ር ናትናኤል እሚቶ ፌናን የጥርስ ሕክምና ማዕከልን በአዲስ አበባ የመሠረቱት ዘመናዊና ታካሚ-ተኮር የጥርስ ክብካቤን ለሁሉም ተደራሽ ለማድረግ ነው።",
      cta: "ሐኪሞቻችንን ይተዋወቁ",
    },
    gallerySection: {
      eyebrow: "ቪዲዮዎች",
      title: "የፌናን የጥርስ ክሊኒክ ቪዲዮዎች።",
      subtitle: "ዶ/ር ናትናኤል እሚቶ ስለ ጥርስ ሕክምናና ንጽሕና የሚያስተምሯቸውን ቪዲዮዎች ይመልከቱ።",
      before: "በፊት",
      after: "በኋላ",
      disclaimer: "ለትምህርት የቀረቡ የክሊኒኩ ቪዲዮዎች። ለግል ምክር በአካል ምርመራ ያድርጉ።",
      cta: "ሁሉንም ቪዲዮዎች ይመልከቱ",
    },
    journey: {
      eyebrow: "የሕክምና ሂደት",
      title: "ቀላል እና ግልጽ የታካሚ ጉዞ።",
      steps: [
        {
          step: "01",
          title: "ቀጠሮ ይጠይቁ",
          desc: "በድረ-ገጽ፣ በስልክ (+251 912 819 999) ወይም በዋትስአፕ ቀጠሮ ይጠይቁ።",
        },
        {
          step: "02",
          title: "ምርመራ ያድርጉ",
          desc: "በጎሮ አደባባይ በሚገኘው ክሊኒካችን ሙሉ የጥርስና የጤና ምርመራ ያድርጉ።",
        },
        {
          step: "03",
          title: "የግል ዕቅድ ይቀበሉ",
          desc: "የሕክምና አማራጮችንና ግልጽ የብር ግምት ይወያዩ።",
        },
        {
          step: "04",
          title: "ሕክምና ይጀምሩ",
          desc: "በንጽሕናና በምቾት የተመራ የጥርስ ሕክምና ይውሰዱ።",
        },
        {
          step: "05",
          title: "ክትትልና ጥበቃ",
          desc: "ፈገግታዎን ለመጠበቅ መደበኛ ምርመራና ጽዳት ያድርጉ።",
        },
      ],
    },
    testimonials: {
      eyebrow: "የታካሚዎች አስተያየት",
      title: "የታካሚዎች ምስክርነት።",
      notice:
        "ፌናን የጥርስ ሕክምና ማዕከል የታካሚዎችን አስተያየት የሚያወጣው በጽሑፍ ፈቃድ ብቻ ነው። የተረጋገጡ አስተያየቶች በመዘጋጀት ላይ ናቸው።",
      cta: "አስተያየትዎን ያጋሩ ወይም ያግኙን",
    },
    faq: {
      eyebrow: "ተደጋጋሚ ጥያቄዎች",
      title: "ከመምጣትዎ በፊት ጠቃሚ መረጃዎች።",
      items: [
        {
          q: "በድረ-ገጽ የምልከው የቀጠሮ ጥያቄ ወዲያውኑ ይረጋገጣል?",
          a: "በድረ-ገጽ የሚላከው የቀጠሮ ጥያቄ ነው። የእንግዳ መቀበያ ሰራተኞቻችን በስልክ ወይም በዋትስአፕ ደውለው ሰዓቱን ያረጋግጡልዎታል።",
        },
        {
          q: "ፌናን የጥርስ ሕክምና ማዕከል የት ነው የሚገኘው?",
          a: "ጎሮ አደባባይ (መስጊድ)፣ አዲስ አበባ፣ ኢትዮጵያ ውስጥ እንገኛለን።",
        },
        {
          q: "በክሊኒኩ በየትኞቹ ቋንቋዎች አገልግሎት ይሰጣል?",
          a: "በአማርኛ፣ በአፋን ኦሮሞ እና በእንግሊዝኛ አገልግሎት እንሰጣለን።",
        },
        {
          q: "ለብሬስ ወይም ለጥርስ ተከላ ከመጀመሩ በፊት ምርመራ ያስፈልጋል?",
          a: "አዎ። ማንኛውም ሕክምና ከመጀመሩ በፊት በአካል ምርመራና አስፈላጊ ሲሆን የራጅ ምስል መነሳት አለበት።",
        },
      ],
    },
    contactSection: {
      eyebrow: "ይጎብኙን",
      title: "በጎሮ አደባባይ ልንቀበልዎ ዝግጁ ነን።",
      addressLabel: "አድራሻ",
      phoneLabel: "ስልክና ዋትስአፕ",
      emailLabel: "ኢሜይል",
      hoursLabel: "የሥራ ሰዓት",
      callNow: "ይደውሉ +251 912 819 999",
      whatsappNow: "በዋትስአፕ ይጻፉ",
      bookNow: "ቀጠሮ ይጠይቁ",
    },
    footer: {
      tagline: "ዛሬ ፈገግ ማለትን አይርሱ! በአዲስ አበባ ታካሚ-ተኮር የጥርስ ክብካቤ።",
      quickLinks: "ክሊኒክ",
      servicesTitle: "ሕክምናዎች",
      connectTitle: "ይጎብኙን",
      privacy: "የግላዊነት ፖሊሲ",
      rights: "መብቱ በሕግ የተጠበቀ ነው።",
      staffLink: "የሰራተኞች አስተዳደር",
    },
    booking: {
      title: "የጥርስ ምርመራ ቀጠሮ ይጠይቁ",
      subtitle:
        "የሚፈልጉትን አገልግሎትና ቀን ይምረጡ። በድረ-ገጽ የሚላኩ ጥያቄዎች በክሊኒኩ ሰራተኞች እስኪረጋገጡ ድረስ እንደ ቀጠሮ ጥያቄ ይያዛሉ።",
      notice:
        "ማሳሰቢያ፡ የቀጠሮ ጥያቄዎ በፌናን የጥርስ ሕክምና ማዕከል ሰራተኞች በስልክ ወይም በዋትስአፕ እስኪረጋገጥ ድረስ ቋሚ ቀጠሮ አይሆንም።",
      serviceLabel: "አገልግሎት ይምረጡ",
      dentistLabel: "የሚመርጡት ሐኪም (አማራጭ)",
      anyDentist: "መጀመሪያ የሚገኝ ሐኪም",
      dateLabel: "የሚፈልጉት ቀን",
      timeLabel: "የሚፈልጉት ሰዓት",
      nameLabel: "ሙሉ ስም",
      phoneLabel: "ስልክ ቁጥር (ምሳሌ፡ +251 912 819 999)",
      emailLabel: "ኢሜይል (አማራጭ)",
      messageLabel: "ተጨማሪ መልዕክት (አማራጭ)",
      submit: "የቀጠሮ ጥያቄ ይላኩ",
      submitting: "በመላክ ላይ...",
      successTitle: "የቀጠሮ ጥያቄዎ ደርሶናል",
      successBody:
        "እናመሰግናለን። ጥያቄዎ ለእንግዳ መቀበያ ክፍላችን ደርሷል። ቀጠሮዎን ለማረጋገጥ በቅርቡ በስልክ እናገኝዎታለን። ለአስቸኳይ ጉዳይ +251 912 819 999 ይደውሉ።",
      newRequest: "ሌላ ጥያቄ ይላኩ",
    },
  },
  om: {
    nav: {
      home: "Fuula Jalqabaa",
      about: "Waa'ee Keenya",
      services: "Tajaajiloota",
      dentists: "Hakiimota Keenya",
      gallery: "Bu'aa Yaalaa",
      guide: "Qajeelfama Dhukkubsataa",
      journal: "Barruulee Fayyaa",
      contact: "Nu Quunnamaa",
      bookCta: "Beellama Qabadhaa",
      staffPortal: "Seensa Hojjettootaa",
    },
    hero: {
      eyebrow: "Addabaabaayii Gooroo · Finfinnee, Itoophiyaa",
      welcome: "Baga nagaan dhuftan",
      headline: "Kunuunsa ilkaanii isiniif mijatu",
      subheadline:
        "Kilinikii Ilkaanii Fenaan kan Dr. Naatinaa'el Immitootiin hundeeffame Finfinnee keessatti qulqullinaa fi kabaja guutuudhaan tajaajila yaala ilkaanii kenna.",
      primaryCta: "Qorannoo Ilkaanii Beellama Qabadhaa",
      secondaryCta: "Tajaajiloota Keenya Ilaalaa",
      locationBadge: "Addabaabaayii Gooroo (Masgiida), Finfinnee",
      tagline: "Har’a seequu hin dagatinaa!",
    },
    intro: {
      eyebrow: "Kaayyoo Keenya",
      title: "Ogummaa yaala ilkaanii ammayyaa keessummeessaa Itoophiyaa waliin.",
      p1: "Kilinikii Ilkaanii Fenaan keessatti daawwannaan hundi dhaggeeffachuudhaan jalqaba. Ilkaan qulqulleessuu, braces, dhaabuu ykn seraamikiif yoo dhuftan yaala dura waan hunda ifatti isiniif ibsina.",
      p2: "Addabaabaayii Gooroo Finfinneetti kan argamu kilinikiin keenya Afaan Oromoo, Amaariffaa fi Ingiliffaan tajaajila kenna.",
      cta: "Waa'ee Fenaan Dabalataan Dubbisaa",
    },
    servicesSection: {
      eyebrow: "Tajaajiloota Keenya",
      title: "Fayyaa, mijaa'inaa fi bareedina yeroo dheeraaf yaala guutuu.",
      subtitle: "Yaalli kamiyyuu qorannoo qaamaa fi karoora yaalaa dhuunfaatiin jalqaba.",
      viewAll: "Tajaajiloota Hunda Ilaalaa",
      learnMore: "Ibsa Guutuu Dubbisaa",
    },
    whyFenan: {
      eyebrow: "Maaliif Fenaan Filattu",
      title: "Tajaajila amanamummaa irratti ijaarame.",
      items: [
        {
          title: "Ibsa Ifaa Yaala Duraa",
          desc: "Murtoo osoo hin fudhatin dura bu'aa qorannoo fi filannoowwan afaan salphaadhaan isiniif ibsina.",
        },
        {
          title: "Garee Afaan Sadii Dubbatu",
          desc: "Afaan Oromoo, Amaariffaa fi Ingiliffaan mijaa'inaan haasa'uu dandeessu.",
        },
        {
          title: "Karoora Yaalaa Qindaa'e",
          desc: "Yaalli osoo hin jalqabin dura chaartii ilkaanii fi tilmaama gatii Birrii ifaa ta'e argattu.",
        },
        {
          title: "Iddoo Mijataa Gooroo",
          desc: "Addabaabaayii Gooroo (Masgiida) bakka salphaatti argamuu fi qunnamtii bilbilaa fi WhatsApp saffisaa.",
        },
      ],
    },
    founderSection: {
      eyebrow: "Hoggansa Kilinikii",
      role: "Hundeessaa Kilinikii fi Ogeessa Yaala Ilkaanii",
      bio: "Dr. Naatinaa'el Immitoo Kilinikii Ilkaanii Fenaan Finfinneetti kan hundeessan yaala ilkaanii ammayyaa fi dhukkubsataa giddu-galeessa godhate nama hundaaf qaqqabamaa gochuuf.",
      cta: "Hakiimota Keenya Bari'aa",
    },
    gallerySection: {
      eyebrow: "Bu'aa Yaalaa",
      title: "Dura fi booda — bu'aa dhukkubsattoota dhugaa.",
      subtitle: "Suuraawwan bu'aa yaalaa dhugaa Kilinikii Ilkaanii Fenaan keessatti galmaa'an.",
      before: "Dura",
      after: "Booda",
      disclaimer:
        "Bu'aan nama dhuunfaa garaagarummaa qabaachuu danda'a. Suuraawwan kun hayyama dhukkubsattootaatiin barnootaaf maxxanfaman.",
      cta: "Bu'aa Hunda Ilaalaa",
    },
    journey: {
      eyebrow: "Adeemsa Daawwannaa",
      title: "Imala yaalaa ifaa fi tasgabbaa'aa.",
      steps: [
        {
          step: "01",
          title: "Beellama Gaafadhaa",
          desc: "Toora interneetii, bilbila (+251 912 819 999) ykn WhatsApp tiin beellama gaafadhaa.",
        },
        {
          step: "02",
          title: "Qorannoof Argamaa",
          desc: "Addabaabaayii Gooroo keessatti qorannoo afaanii fi seenaa fayyaa guutuu godhadhaa.",
        },
        {
          step: "03",
          title: "Karoora Dhuunfaa",
          desc: "Filannoowwan yaalaa fi tilmaama baasii ifaa fudhadhaa.",
        },
        {
          step: "04",
          title: "Yaala Jalqabaa",
          desc: "Qulqullinaa fi eeggannoo ol'aanaadhaan yaala mijataa argadhaa.",
        },
        {
          step: "05",
          title: "Hordoffii fi Eegumsa",
          desc: "Seequu keessan eeguuf qorannoo fi qulqulleessuu yeroo yeroo godhadhaa.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Yaada Dhukkubsattootaa",
      title: "Ragaa dhukkubsattoota dhugaa.",
      notice:
        "Kilinikiin Ilkaanii Fenaan yaada dhukkubsattootaa hayyama barreeffamaa qofaan maxxansa. Yaadoonni mirkanaa'an qophaa'aa jiru.",
      cta: "Yaada Keessan Qoodaa ykn Nu Quunnamaa",
    },
    faq: {
      eyebrow: "Gaaffiiwwan Yeroo Baay'ee",
      title: "Deebiiwwan gargaaraa daawwannaa duraa.",
      items: [
        {
          q: "Gaaffiin beellamaa toora interneetii battalumatti mirkanaa'aa?",
          a: "Unka guutuun gaaffii beellamaa uuma. Gareen keenya bilbilaan ykn WhatsApp tiin sa'aatii sirrii isiniif mirkaneessa.",
        },
        {
          q: "Kilinikiin Ilkaanii Fenaan eessatti argama?",
          a: "Addabaabaayii Gooroo (Masgiida), Finfinnee, Itoophiyaa keessatti argamna.",
        },
        {
          q: "Afaanota kamtiin tajaajila kennitu?",
          a: "Afaan Oromoo, Amaariffaa fi Ingiliffaan tajaajila kennina.",
        },
        {
          q: "Braces ykn ilkaan dhaabuu dura qorannoon barbaachisaa?",
          a: "Eeyyee. Yaala kamiyyuu jalqabuun dura qorannoon qaamaa fi suuraan raajii ni barbaachisa.",
        },
      ],
    },
    contactSection: {
      eyebrow: "Nu Daawwadhaa",
      title: "Addabaabaayii Goorootti isin simachuuf qophiidha.",
      addressLabel: "Teessoo Kilinikii",
      phoneLabel: "Bilbilaa fi WhatsApp",
      emailLabel: "Imeelii",
      hoursLabel: "Sa'aatii Hojii",
      callNow: "Bilbilaa +251 912 819 999",
      whatsappNow: "WhatsApp irratti Barreessaa",
      bookNow: "Beellama Gaafadhaa",
    },
    footer: {
      tagline: "Har’a seequu hin dagatinaa! Finfinnee keessatti kunuunsa ilkaanii isiniif mijatu.",
      quickLinks: "Kilinikii",
      servicesTitle: "Yaalawwan",
      connectTitle: "Nu Quunnamaa",
      privacy: "Imaammata Mateenyaa",
      rights: "Mirgi hundi seeraan kan eegamedha.",
      staffLink: "Kutaa Hojjettootaa",
    },
    booking: {
      title: "Qorannoo Ilkaanii Beellama Gaafadhaa",
      subtitle:
        "Tajaajilaa fi guyyaa barbaaddan filadhaa. Gaaffiin kun hanga hojjettoota keenyaan mirkanaa'utti beellama dhaabbataa miti.",
      notice:
        "Hubachiisa: Gaaffiin toora interneetii hanga gareen Kilinikii Ilkaanii Fenaan bilbilaan ykn WhatsApp tiin mirkaneessutti beellama mirkanaa'e miti.",
      serviceLabel: "Tajaajila Filadhaa",
      dentistLabel: "Hakiima Filattan (Dirqama Miti)",
      anyDentist: "Hakiima Jalqaba Argamu",
      dateLabel: "Guyyaa Filattan",
      timeLabel: "Sa'aatii Filattan",
      nameLabel: "Maqaa Guutuu",
      phoneLabel: "Lakkoofsa Bilbilaa (fkn +251 912 819 999)",
      emailLabel: "Imeelii (Dirqama Miti)",
      messageLabel: "Yaada Dabalataa (Dirqama Miti)",
      submit: "Gaaffii Beellamaa Ergaa",
      submitting: "Ergamaa jira...",
      successTitle: "Gaaffiin Beellamaa Nu Gaheera",
      successBody:
        "Galatoomaa. Gaaffiin keessan garee keenya bira gaheera. Sa'aatii mirkaneessuuf dhiyootti bilbilaan isin quunnamna. Ariifachiisaaf +251 912 819 999 bilbilaa.",
      newRequest: "Gaaffii Biraa Ergaa",
    },
  },
};

