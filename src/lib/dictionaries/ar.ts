import type { PluralForms } from "@/lib/plural-forms";
import type { Dictionary } from "./en";

/**
 * Arabic dictionary.
 *
 * Two things make this more than a lookup table:
 *
 * 1. The six plural categories. `Intl.PluralRules("ar")` distinguishes zero,
 *    one, two, a "few" band (3-10), a "many" band (11-99) and "other". Getting
 *    this wrong is the single most visible way a translated app announces itself
 *    as machine-made, so the day, unit and noun forms are spelled out in full
 *    rather than reusing one string.
 *
 * 2. Placeholders are positional within the phrase, not the phrase around them.
 *    Arabic sentences routinely place the object before the verb, so
 *    "Save changes" becomes "حفظ التعديلات" and the label for a person becomes
 *    "عرض {name}" rather than a literal word-for-word transposition.
 *
 * TypeScript checks this object against `Dictionary`, so a key present in the
 * English file and missing here is a build failure rather than a stray English
 * label in front of a priest.
 */
const ar: Dictionary = {
  app: {
    name: "متابعة الاعتراف",
    titleTemplate: "%s · متابعة الاعتراف",
    description: "متابعة حضور الاعتراف ومواعيد الاستحقاق بشكل خاص.",
    tagline: "لوحة داخلية خاصة",
  },

  common: {
    cancel: "إلغاء",
    rowsPerPage: "عدد الصفوف",
    close: "إغلاق",
    back: "رجوع",
    next: "التالي",
    previous: "السابق",
    clear: "مسح",
    search: "بحث",
    loading: "جارٍ التحميل",
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    updating: "جارٍ التحديث…",
    none: "—",
    viewAll: "عرض الكل",
    required: "مطلوب",
  },

  nav: {
    primary: "التنقل الرئيسي",
    dashboard: "الرئيسية",
    members: "الأشخاص",
    reports: "التقارير",
    coptic: "النتيجة",
    bible: "الكتاب المقدس",
    settings: "الإعدادات",
    home: "الصفحة الرئيسية لمتابعة الاعتراف",
    signOut: "تسجيل الخروج",
  },

  shell: {
    rolePriest: "كاهن",
    roleAdmin: "كاهن",
    brandLineOne: "متابعة",
    brandLineTwo: "الاعتراف",
  },

  titles: {
    FR: "القس",
    HEGUMEN: "القمص",
  },

  roles: {
    PRIEST: "كاهن",
    TENANT_ADMIN: "كاهن",
  },

  /**
   * الحالات الثلاث مسمّاة بالمدة نفسها، لا بموعد. مفيش حاجة هنا مجدولة: اللي
   * النظام بيتابعه هو المدة اللي عدّت، وكلمة زي "منتظم" مش بتقول حاجة عن كده.
   */
  status: {
    ACTIVE: "منتظم",
    DUE_SOON: "اقترب موعد الاعتراف",
    OVERDUE: "متأخر عن الاعتراف",
    NEVER_RECORDED: "لم يسجل اعترافًا",
  },

  filters: {
    all: "الكل",
    active: "منتظم",
    dueSoon: "اقترب موعد الاعتراف",
    overdue: "متأخر عن الاعتراف",
    neverConfessed: "لم يسجل اعترافًا",
    noPhone: "بدون رقم هاتف",
  },

  days: {
    zero: "{count} يوم",
    one: "يوم واحد",
    two: "يومان",
    few: "{count} أيام",
    many: "{count} يومًا",
    other: "{count} يوم",
  } as PluralForms,

  phrases: {
    overdue: "تخطَّى بـ {days}",
    remaining: "متبقي {days}",
    dueIn: "تنتهي المدة خلال {days}",
    lastPrefix: "الأخير: {date}",
    pageOf: "صفحة {current} من {total}",
    daysCount: "{count} تسجيل",
    intervalDays: "{count} يوم",
    dueSoonWithin: "خلال {count} يوم من انتهاء المدة",
    defaultIntervalHint: "اترك المدة فارغة ليُتبع الافتراضي وهو {count} يوم.",
    resultCount: "{count} {noun}",
    resultCountMatching: "{count} {noun} مطابق لـ «{query}»",
  },

  nouns: {
    time: {
      zero: "",
      one: "مرة",
      two: "مرتين",
      few: "{count} مرات",
      many: "{count} مرة",
      other: "{count} مرة",
    } as PluralForms,
    confession: {
      zero: "لا اعترافات",
      one: "اعتراف واحد",
      two: "اعترافان",
      few: "{count} اعترافات",
      many: "{count} اعترافًا",
      other: "{count} اعتراف",
    } as PluralForms,
    member: {
      zero: "لا أشخاص",
      one: "شخص واحد",
      two: "شخصان",
      few: "{count} أشخاص",
      many: "{count} شخصًا",
      other: "{count} شخص",
    } as PluralForms,
  },

  units: {
    day: {
      zero: "يوم",
      one: "يوم",
      two: "يومان",
      few: "أيام",
      many: "يومًا",
      other: "يوم",
    } as PluralForms,
  },

  auth: {
    privacyNotice:
      "يسجّل هذا النظام التواريخ وبيانات التواصل الإدارية فقط، ولا يقبل ولا يخزّن أي محتوى للاعتراف.",

    signIn: {
      title: "تسجيل الدخول",
      eyebrow: "دخول المصرّح لهم فقط",
      heading: "أهلًا بعودتك",
      intro: "سجّل الدخول لتسجيل الحضور ومراجعة قوائم المتابعة.",
      email: "البريد الإلكتروني",
      password: "كلمة المرور",
      submit: "تسجيل الدخول",
      pending: "جارٍ تسجيل الدخول…",
      forgot: "هل نسيت كلمة المرور؟",
      invite: "لديك كود دعوة؟",
    },

    twoFactor: {
      title: "رمز التحقق",
      eyebrow: "التحقق بخطوتين",
      heading: "أدخل الرمز",
      intro: "افتح تطبيق المصادقة وأدخل الرمز المكوّن من 6 أرقام، أو استخدم أحد رموز الاسترداد.",
      code: "الرمز",
      submit: "تحقّق",
      pending: "جارٍ التحقق…",
      back: "العودة إلى تسجيل الدخول",
    },

    register: {
      title: "إنشاء الحساب",
      eyebrow: "بالدعوة فقط",
      heading: "إنشاء حسابك",
      introExisting: "الكود الخاص بك يتيح لك الدخول إلى مساحة عمل قائمة.",
      introNew: "الكود الخاص بك سيُنشئ لك حسابًا خاصًا بك.",
      introNone: "أدخل كود الدعوة الذي وصلك للبدء.",
      code: "كود الدعوة",
      titleLabel: "اللقب",
      name: "الاسم بالكامل",
      birthDate: "تاريخ الميلاد",
      email: "البريد الإلكتروني",
      password: "كلمة المرور",
      passwordHint:
        "‏8 أحرف وأرقام على الأقل.",
      submit: "إنشاء الحساب",
      pending: "جارٍ إنشاء حسابك…",
      haveAccount: "لديك حساب بالفعل؟",
      signIn: "تسجيل الدخول",
    },

    forgotPassword: {
      title: "إعادة تعيين كلمة المرور",
      eyebrow: "استعادة الحساب",
      heading: "إعادة تعيين كلمة المرور",
      intro:
        "أدخل بريدك الإلكتروني وسنرسل لك رابطًا لاختيار كلمة مرور جديدة. يعمل الرابط مرة واحدة فقط وينتهي بعد ساعة.",
      email: "البريد الإلكتروني",
      submit: "إرسال رابط الاستعادة",
      pending: "جارٍ الإرسال…",
      back: "العودة لتسجيل الدخول",
      privacy:
        "لا يحتوي البريد الذي نرسله على أي تفاصيل عن الحساب سوى وجوده، وإتمام الاستعادة يُنهي كل الجلسات الأخرى.",
    },

    resetPassword: {
      title: "اختيار كلمة مرور جديدة",
      eyebrow: "استعادة الحساب",
      heading: "اختيار كلمة مرور جديدة",
      intro:
        "تعيين كلمة مرور جديدة يُنهي كل الأجهزة الأخرى، بما فيها أي جلسة قد تكون مُخترقة.",
      password: "كلمة المرور الجديدة",
      passwordHint:
        "‏8 أحرف وأرقام على الأقل.",
      submit: "تعيين كلمة المرور",
      pending: "جارٍ التحديث…",
      privacy: "لا تُعرض كلمة المرور الحالية ولا تُرسل مرة أخرى أبدًا.",
      invalidEyebrow: "الرابط غير صالح",
      invalidHeading: "رابط الاستعادة ناقص",
      invalidBody:
        "الرابط الذي فتحته لا يحتوي على رمز استعادة. اطلب رابطًا جديدًا واستخدم أحدث رسالة تصلك.",
      requestNew: "طلب رابط جديد",
    },
  },

  dashboard: {
    eyebrow: "نظرة عامة على الحضور",
    title: "الرئيسية",
    description: "اليوم {date}",
    addMember: "إضافة شخص",
    saved: "تم حفظ الشخص بنجاح.",
    updated: "تم تحديث بيانات الشخص بنجاح.",
    activityLabel: "نشاط الاعتراف",
    thisWeek: "هذا الأسبوع",
    thisMonth: "هذا الشهر",
    confessionsRecorded: "اعتراف مسجّل",
    activityNote:
      "إحصاءات النشاط تحتوي على تواريخ فقط، وهي للاسترشاد لا للحكم.",
    needsAttention: "يحتاجون متابعة",
    needsAttentionBody:
      "من تخطَّت مدتهم يظهرون أولًا، والأطول تجاوزًا في الأعلى.",
    overdueBody: "تجاوز الحد المُحدَّد",
    dueSoonBody: "خلال {count} يوم من انتهاء المدة",
    neverRecorded: "لم يُسجَّل",
    neverRecordedBody: "لا يوجد تاريخ اعتراف مسجّل",

    stats: {
      label: "إحصاءات اللوحة",
      total: "إجمالي الأشخاص",
      totalBody: "السجل النشط",
      active: "لم يتخطَّ المدة",
      activeBody: "لم يتجاوز الحد المُحدَّد",
      dueSoon: "أوشك على انتهاء المدة",
      dueSoonBody: "قارب على تجاوز الحد",
      overdue: "تخطَّى المدة",
      overdueBody: "تجاوز الحد المُحدَّد",
      noRecord: "لا يوجد تسجيل",
      noRecordBody: "لم يُسجَّل أي تاريخ",
    },

    recent: {
      title: "المسجَّل حديثًا",
      body: "أحدث سجلات الحضور",
      recorded: "تم التسجيل",
      empty: "لم يُسجَّل أي اعتراف بعد.",
      /**
       * بيخفي الكارت بس. بيحذفش أي حاجة: الستة دي عرض لتواريخ حضور حقيقية،
       * وزرار على لوحة يشيل تواريخ لا تُسترجع بضغطة واحدة مش حاجة المفروض
       * تكون هنا. و`restore` موجودة عشان الإخفاء اللي مالوش رجوع هو حذف
       * بخطوات زيادة.
       */
      clearAll: "مسح هذا الكارت",
      clearAllLabel: "إخفاء كارت آخر التسجيلات",
      restore: "إظهار آخر التسجيلات",
    },

    quick: {
      label: "إجراءات سريعة",
      eyebrow: "العمل اليومي",
      title: "إجراءات سريعة",
      addMember: "إضافة جديد",
      addMemberBody: "إنشاء سجل بتواريخ فقط",
      importMembers: "استيراد قائمة",
      importMembersBody: "حمِّل الأسماء من ملف جدول",
      record: "تسجيل اعتراف",
      recordBody: "ابحث عن شخص وأكّد الحضور",
      search: "بحث عن شخص",
      searchBody: "الاسم أو رقم الهاتف",
      viewOverdue: "عرض من تخطَّوا المدة",
      viewOverdueBody: "المتابعة أولًا",
      viewDueSoon: "عرض القريبين من تخطّي المدة",
      viewDueSoonBody: "خطط مقدمًا",
      dialogEyebrow: "تسجيل سريع",
      dialogTitle: "من جاء اليوم؟",
      close: "إغلاق",
      placeholder: "ابحث بالاسم أو الهاتف",
      searchLabel: "البحث في الأشخاص",
      empty: "لا توجد نتائج.",
    },

    trends: {
      title: "إحصاءات الحضور",
      body: "عدد الاعترافات المسجّلة كل شهر خلال آخر 12 شهرًا.",
      chartLabel: "الاعترافات المسجّلة كل شهر",
      total: "آخر 12 شهرًا",
      average: "المتوسط الشهري",
      recent: "حضروا خلال آخر 90 يومًا",
      lapsed: "غائبون أكثر من 90 يومًا",
      lapsedBody: "آخر تسجيل لهم قبل أكثر من 90 يومًا",
      tableToggle: "عرض كجدول",
      month: "الشهر",
      count: "الاعترافات",
      empty: "لا توجد اعترافات مسجّلة في هذه الفترة بعد.",
    },
    upcoming: {
      title: "مواعيد الاعتراف القريبة",
      show: "عرض",
      hide: "إخفاء",
      summary: "اليوم {today} · الغد {tomorrow} · خلال 7 أيام {week}",
      today: "اليوم",
      tomorrow: "الغد",
      week: "خلال 7 أيام",
      appointment: "موعد الاعتراف",
      inDays: "بعد {days} أيام",
      chosen: "موعد محدد",
      conflict: "تعارض",
      remind: "تذكير بالموعد",
      empty: "لا توجد مواعيد في هذه الفترة.",
    },
    followUp: {
      title: "يحتاجون إلى متابعة",
      viewAll: "عرض الكل ({count})",
      remindWhatsapp: "تذكير عبر واتساب",
      lastDate: "آخر اعتراف {date}",
      reminded: "تم التذكير",
      resend: "التذكير مرة أخرى",
      call: "اتصال",
      columns: {
        name: "الاسم",
        phone: "رقم الهاتف",
        lastConfession: "آخر اعتراف",
        reminder: "التذكير",
        overdueDays: "أيام التأخير عن الموعد",
        actions: "الإجراءات",
      },
      confessed: "تسجيل حضور",
      notReminded: "لم يُذكَّر بعد: {count}",
      searchPlaceholder: "ابحث بالاسم أو رقم الهاتف...",
      clearSearch: "مسح البحث",
      overdueFilter: "تجاوز المدة ب",
      anyDuration: "الكل",
      durations: {
        m1: "شهر",
        m2: "شهرين",
        m3: "3 أشهر",
        m4: "4 أشهر",
        m5: "5 أشهر",
        m6: "6 أشهر",
        m9: "9 أشهر",
        m10: "10 شهور",
        m11: "11 شهر",
        y1: "سنة",
      },
      sortBy: "ترتيب حسب",
      sorts: {
        overdueDesc: "الأكثر حاجة للمتابعة أولًا",
        overdueAsc: "الأقل حاجة للمتابعة أولًا",
        nameAsc: "الترتيب من أ إلى ي",
        nameDesc: "الترتيب من ي إلى أ",
      },
      clearFilters: "إعادة ضبط",
      noMatches: "لا يوجد أشخاص مطابقون للبحث أو التصفية.",
      showMore: "عرض المزيد ({count})",
      noPhone: "لا يوجد رقم هاتف",
      invalidPhone: "رقم الهاتف غير صالح",
      addPhone: "تعديل",
      empty: "لا أحد متأخر حاليًا. الجميع ضمن مدتهم.",
      alsoDueSoon: "اقترب موعدهم",
      alsoNever: "لم يسجلوا اعترافًا",
    },
    register: {
      button: "تسجيل حضور",
      title: "تسجيل حضور",
      body: "ابحث عن الشخص بالاسم أو رقم الهاتف ثم اخترْه.",
      placeholder: "ابحث بالاسم أو رقم الهاتف",
      suggestions: "الأقرب للمتابعة",
      results: "نتائج البحث",
      empty: "لا أحد بهذا الاسم أو الرقم.",
      addTitle: "لم تجد الشخص؟",
      addNew: "إضافة شخص جديد",
      newName: "الاسم الكامل",
      newPhone: "رقم الهاتف (اختياري)",
      create: "إضافة ثم تسجيل اعتراف",
      creating: "جارٍ الإضافة…",
      back: "رجوع للبحث",
      close: "إغلاق",
      last: "آخر اعتراف: {date}",
      interval: "الفترة: {days}",
      noRecord: "لا يوجد تسجيل سابق",
    },
    attention: {
      noConfessionDate: "لا يوجد تاريخ اعتراف",
      noAttendanceDate: "لا يوجد تاريخ حضور",
      record: "تسجيل",
      bulkRemind: "تذكير التالي (متبقي {count})",
      bulkRemindTooltip: "يفتح الواتساب للشخص التالي الذي لم يُذكَّر بعد، واحدًا تلو الآخر",
      bulkRemindDone: "تم تذكير الجميع هنا",
      emptyOverdue: "الجميع ضمن فترتهم الحالية.",
      emptyDueSoon: "لا يوجد أحد يقترب من حده الحالي.",
      emptyNeverRecorded: "كل شخص نشط لديه تاريخ اعتراف مسجّل.",
    },
  },

  /**
   * نصوص تخرج من النظام إلى المُراسِل نفسه، فتصل بلغته هو لا بلغة المُشغِّل.
   */
  /** The Coptic calendar, shown beside a chosen appointment date. */
  coptic: {
    date: "التاريخ القبطي: {day} {month} {year}",
    coincides: "يوافق:",
    months: [
      "توت", "بابه", "هاتور", "كيهك", "طوبة", "أمشير", "برمهات",
      "برمودة", "بشنس", "بؤونة", "أبيب", "مسرى", "النسيء",
    ],
    occasions: {
      nayrouz: "عيد النيروز (رأس السنة القبطية)",
      crossFeast: "عيد الصليب المجيد",
      michael: "عيد الملاك ميخائيل",
      nativity: "عيد الميلاد المجيد",
      circumcision: "عيد الختان",
      epiphany: "عيد الغطاس المجيد",
      cana: "عيد عرس قانا الجليل",
      presentation: "عيد دخول السيد المسيح الهيكل",
      annunciation: "عيد البشارة",
      crossFinding: "عيد ظهور الصليب المقدس",
      entryEgypt: "عيد دخول السيد المسيح أرض مصر",
      apostles: "عيد الرسل",
      transfiguration: "عيد التجلي",
      assumption: "عيد نياحة السيدة العذراء",
      palmSunday: "أحد الشعانين",
      holyThursday: "خميس العهد",
      goodFriday: "الجمعة العظيمة",
      holySaturday: "سبت النور",
      easter: "عيد القيامة المجيد",
      ascension: "عيد الصعود",
      pentecost: "عيد العنصرة",
      jonahFast: "صوم يونان",
      greatLent: "الصوم الكبير",
      apostlesFast: "صوم الرسل",
      nativityFast: "صوم الميلاد",
      assumptionFast: "صوم السيدة العذراء",
      epiphanyEve: "برمون الغطاس",
    },
  },

  whatsapp: {
    appointment:
      "سلام ونعمة يا {name}، موعد اعترافك القادم يوم {weekday} {date}. ربنا يباركك واشوفك بخير.",
    notRecorded: "غير مسجَّل",
    notAvailable: "غير متاح",
  },

  members: {
    heading: "الكل",
    searchShortcutLabel: "تركيز على بحث الأشخاص",
    searchShortcutLead: "اضغط",
    searchShortcutTrail: "للبحث",
    searchPlaceholder: "ابحث بالاسم أو رقم الهاتف",
    searchLabel: "البحث في الأشخاص بالاسم أو رقم الهاتف",
    clearSearch: "مسح البحث",
    sort: "ترتيب",
    filterGroup: "تصفية الأشخاص",
    pageOf: "صفحة {current} من {total}",

    sortOptions: {
      attention: "الأكثر حاجة للمتابعة أولًا",
      attentionLeast: "الأقل حاجة للمتابعة أولًا",
      nameAsc: "الترتيب من أ إلى ي",
      nameDesc: "الترتيب من ي إلى أ",
      lastDesc: "آخر اعتراف: الأحدث أولًا",
      lastAsc: "آخر اعتراف: الأقدم أولًا",
      dueAsc: "نهاية المدة: الأقرب أولًا",
      dueDesc: "نهاية المدة: الأبعد أولًا",
      status: "الحالة",
    },

    columns: {
      number: "التسلسل",
      name: "الاسم",
      phone: "الهاتف",
      last: "آخر اعتراف",
      limit: "المدة المسموح بها",
      nextDue: "تاريخ الاعتراف القادم",
      status: "الحالة",
      actions: "إجراءات",
    },

    cardTime: "الوقت",
    custom: "مخصص",
    noPhone: "بدون هاتف",
    noPhoneLong: "لا يوجد رقم هاتف",
    viewLabel: "عرض {name}",
    viewTooltip: "تعديل أو عرض الشخص",
    record: "تسجيل",
    /**
     * زرارين واتساب، والفرق بينهما هو المقصود: التذكير بييجي بنص الكنيسة
     * المحفوظ، والزينك الفاضي بيفتح المحادثة من غير حاجة. والاتنين بيظهروا
     * بس لللي عدّت مدتهم.
     *
     * التذكير متخفي عن غير المتأخرين بسبب النص نفسه، لأنه بيقول عدد الأيام
     * اللي اتأخر فيها، فعلى أي حد تاني هيقوله إنه متأخر صفر يوم. والزينك
     * الفاضي متخفي لسبب أبسط: هو زرار متابعة، واللي مدته متبقية عليه زرار
     * ملوش لازمة، وقائمة الأسماء بتخفي السطور اللي محتاجة متابعة جوّه
     * السطور اللي مش محتاجة.
     */
    /**
     * زر التذكير، باسم القناة اللي بيطلع منها.
     *
     * القناة جزء من الاسم لأن الكاهن بيبص في قائمة أسماء، مش في رسالة، وكلمة
     * "تذكير" لوحدها مش بتقول إن الضغط عليها هيروح فين. وكمان بيّزّ الزرارين
     * اللي كلهم بيفتحوا واتساب: ده بيبعت بالرسالة المحفوظة، واللي جنبه بيفتح
     * محادثة فاضية.
     */
    remind: "تذكير عبر الواتساب",
    remindLabel: "تذكير {name} عبر الواتساب بالرسالة المحفوظة",
    remindTooltip: "فتح واتساب بالرسالة المحفوظة",
    /**
     * التذكير بعد إرساله.
     *
     * الصياغة لازم تحقّق شغلتين في وقت واحد: إن الرسالة خرجت فعلًا، وإن
     * الزرار لسه شغّال. كلمة "تم التذكير" لوحدها بتتقال على إنها خلصت
     * والزر اتقفل، والكاهن اللي قرر يبعتها تاني — لأن محدش رد، أو لأن شهر
     * عدّى، أو لأنه مش متأكد إنها خرجت — مفروضش إن الواجهة تمنعه.
     */
    remindAgain: "تذكير مرة أخرى عبر الواتساب",
    remindedShort: "تم التذكير",
    remindedOn: "آخر تذكير عبر الواتساب {date}. أرسلها مرة أخرى بالرسالة المحفوظة.",
    remindedTooltip: "فُتحت رسالة التذكير في {date} — هذه تفتحها مرة أخرى",
    extend: "تمديد المدة",
    extendTooltip: "امنح وقتًا إضافيًا، وأخرجه من قائمة المتجاوزين للمدة",
    extendMenu: "كم يومًا إضافيًا",
    extendedUntil: "حتى {date}",
    undoExtension: "إلغاء الامتداد",
    undoExtensionLabel: "إلغاء امتداد {name}",
    whatsapp: "واتساب",
    whatsappLabel: "فتح واتساب لـ {name} بدون رسالة",
    whatsappTooltip: "فتح واتساب بدون رسالة",
    call: "اتصال",
    callLabel: "الاتصال بـ {name}",
    recordConfession: "تسجيل حضور",
    moreActions: "المزيد",
    moreActionsLabel: "المزيد من الإجراءات لـ {name}",
    viewDetails: "عرض التفاصيل والسجل",
    editMember: "تعديل البيانات",
    editMemberLabel: "تعديل بيانات {name}",
    extendBy: "تمديد {days}",
    extendToDate: "تمديد حتى تاريخ محدد…",
    extendDateLabel: "تمديد حتى",
    extendApply: "تمديد",
    previouslyExtended: "سبق تمديده",
    emptyTitleQuery: "لا توجد نتائج",
    emptyTitleNoQuery: "لا يوجد أشخاص في هذا العرض",
    emptyBodyQuery: "جرّب اسمًا أو رقم هاتف آخر، أو امسح عوامل التصفية الحالية.",
    emptyBodyNoQuery: "أضف شخصًا من الكنيسة أو اختر تصفية حالة أخرى.",
    clearAll: "مسح البحث والتصفية",

    drawer: {
      notFound: "الشخص غير موجود أو لم يعد متاحًا.",
      archiveConfirm: "أرشفة {name}؟ يمكن استعادة السجل لاحقًا.",
      loadingTitle: "بيانات الشخص",
      close: "إغلاق البيانات",
      loading: "جارٍ تحميل بيانات الشخص…",
      record: "تسجيل حضور",
      edit: "تعديل البيانات",
      remind: "تذكير",
      remindLabel: "تذكير {name} بالرسالة المحفوظة",
      whatsapp: "واتساب",
      whatsappLabel: "فتح واتساب لـ {name} بدون رسالة",
      summary: "ملخص بيانات الشخص",
      phone: "الهاتف",
      interval: "المدة المسموح بها",
      customInterval: "مدة مخصصة",
      systemDefault: "المدة الافتراضية",
      last: "آخر اعتراف",
      nextDue: "تاريخ الاعتراف القادم",
      daysSince: "عدد الأيام منذه",
      daysRemaining: "الأيام المتبقية",
      note: "ملاحظة إدارية",
      history: "سجل الاعترافات",
      historyEmpty: "لم يُسجَّل أي اعتراف بعد.",
      historyPrivacy:
        "السجل يحتوي على تواريخ الحضور فقط. لا يخزّن هذا النظام محتوى الاعتراف أو ملاحظات الإرشاد الخاصة.",
      archiveWarning: "الأرشفة تزيل هذا الشخص من اللوحة دون حذف بياناته.",
      archive: "أرشفة الشخص",
      archivePending: "جارٍ الأرشفة…",
      deleteRecord: "حذف هذا التسجيل",
      deleteConfirm: "حذف تسجيل {date} من السجل؟ سيُعاد حساب آخر اعتراف.",
      timelineLatest: "الأحدث",
      timelineFirst: "أول تسجيل",
      historyTotal: "المسجّل",
      historyAverage: "المتوسط بين الزيارات",
      gapBetween: "{days} منذ الزيارة السابقة",
      gapLong: "أطول من المعتاد ({days})",
      showAll: "عرض الكل ({count})",
      showFewer: "عرض أقل",
    },

    nextDate: {
      label: "موعد الاعتراف القادم (اختياري)",
      hint: "اتركه فارغًا ليُحسب من المدة المسموح بها.",
      daysPlaceholder: "المدة بالأيام",
      pickDate: "أو اختر تاريخ الموعد من التقويم",
      conflictWeekday: "تحذير: لا تقبل اعترافات يوم {weekday}.",
      conflictBlocked: "تحذير: لا تقبل اعترافات في هذا اليوم. عندك: {what}",
      conflictNote: "تنبيه: عندك في هذا اليوم: {what}",
      resultsOn: "الموعد القادم: {date} · {weekday}",
    },

    recordDialog: {
      success: "تم تسجيل {name} بنجاح.",
      undo: "تراجع",
      undoPending: "جارٍ التراجع…",
      eyebrow: "تحديث الحضور",
      title: "تسجيل اعتراف {name}؟",
      body: "يُحفظ التاريخ فقط، ولا يُطلب أي تفاصيل عن الاعتراف.",
      close: "إغلاق النافذة",
      previous: "السابق",
      newDate: "تاريخ الاعتراف",
      selectDate: "اختر التاريخ",
      field: "تاريخ الاعتراف",
      today: "اليوم",
      nextIs: "الموعد القادم: {date} · {weekday}",
      sendAppointment: "إرسال الموعد على واتساب",
      duplicateWarning: "هذا التاريخ مسجّل بالفعل. اختر تاريخًا أبعد.",
      submit: "تأكيد وتسجيل",
      pending: "جارٍ التسجيل…",
      interval: "الفترة: {days}",
    },

    form: {
      detailsTitle: "بيانات الشخص",
      detailsBody: "احفظ فقط البيانات اللازمة لمتابعة الحضور.",
      name: "الاسم بالكامل",
      phone: "رقم الهاتف",
      phonePlaceholder: "‎+20 100 123 4567",
      phoneHint: "من 7 إلى 15 رقمًا. يُفضَّل إضافة + للأرقام الدولية.",
      attendanceTitle: "إعدادات الحضور",
      attendanceBody: "اترك المدة فارغة ليُتبع الافتراضي وهو {count} يوم.",
      interval: "مدة مخصصة (أيام)",
      lastDate: "تاريخ آخر اعتراف",
      lastDateHint: "اختياري. لا يُسمح بتواريخ مستقبلية.",
      adminTitle: "معلومات إدارية",
      adminBody: "سياق جدولة أو تواصل اختياري فقط.",
      note: "ملاحظة إدارية",
      notePlaceholder: "مثال: يفضّل صباح يوم السبت",
      noteHint:
        "لا تُدرج محتوى الاعتراف أو الخطايا أو تفاصيل الإرشاد أو الملاحظات الدينية الخاصة.",
      privacyTitle: "تنبيه الخصوصية",
      privacyBody: "هذا النموذج لا يقبل ولا يخزّن محتوى الاعتراف.",
      save: "إضافة شخص",
      saveEdit: "حفظ التعديلات",
      saving: "جارٍ الحفظ…",
      updating: "جارٍ التحديث…",
    },

    archive: {
      restoreConfirm: "استعادة {name} إلى قائمة الأشخاص النشطين؟",
      deletePrompt:
        "حذف {name} نهائيًا؟ لا يمكن التراجع. اكتب {token} للتأكيد.",
      deleteToken: "حذف",
      deletePasswordPrompt:
        "أدخل كلمة مرور المدير الحالية لتأكيد الحذف النهائي.",
      emptyTitle: "لا يوجد أشخاص مؤرشفون",
      emptyBody: "ستظهر سجلات الأشخاص المؤرشفين هنا ويمكن استعادتها.",
      last: "آخر اعتراف",
      archived: "تاريخ الأرشفة",
      restore: "استعادة",
      delete: "حذف نهائي",
    },
  },

  /**
   * نموذج إضافة/تعديل الشخص.
   *
   * جملتا الخصوصية هنا ليستا زينة. هذه الشاشة الوحيدة التي يكتب فيها أحدهم اسم
   * أحد المخدومين، فحدود ما يجوز تدوينه وما لا يجوز يجب أن تُقال عند نقطة
   * الدخول نفسها، لا في صفحة سياسة لا يقرأها أحد.
   */
  memberForm: {
    details: "بيانات الشخص",
    detailsBody: "لا تُخزَّن إلا البيانات اللازمة لمتابعة الحضور.",
    name: "الاسم الكامل",
    phone: "رقم الهاتف",
    phonePlaceholder: "+20 100 123 4567",
    phoneHint: "استخدم من ٧ إلى ١٥ رقمًا. ويُنصح بعلامة + للأرقام الدولية.",
    attendance: "إعدادات الحضور",
    customInterval: "فترة مخصصة (بالأيام)",
    lastDate: "آخر تاريخ اعتراف",
    lastDateHint: "اختياري. لا تُقبل التواريخ المستقبلية.",
    admin: "بيانات إدارية",
    adminBody: "سياق اختياري للمواعيد أو التواصل فقط.",
    note: "ملاحظة إدارية",
    notePlaceholder: "مثال: يفضّل صباح السبت",
    noteHint:
      "لا تُدوَّن اعترافات أو خطايا أو تفاصيل الإرشاد أو ملاحظات دينية خاصة.",
    privacyTitle: "تذكير الخصوصية",
    privacyBody: "هذا النموذج لا يستقبل ولا يخزّن أي محتوى اعتراف.",
  },

  /**
   * استيراد قائمة الأشخاص.
   *
   * الغرض من النصوص هنا يتجاوز مجرد تسميات الأشياء: أن يعرف الكاهن بلا لبس أن
   * الملف يُقرأ في متصفّحه وأن عمود الاسم ورقم الهاتف فقط هما ما يغادر الجهاز.
   * الكاهن على وشك أن يسلّم قائمة مخدوميه لبرنامج، وأكثر جملة تُطمئنه هي التي
   * تقول ما الذي *لا* يغادر.
   */
  import: {
    pageTitle: "استيراد الأشخاص",
    pageEyebrow: "إدخال جماعي",
    pageBody:
      "حمِّل ملف جدول بالأسماء وأرقام الهواتف. يُقرأ الملف في متصفّحك؛ ولا يُرسَل إلى هذا الخادم سوى عمود الاسم وعمود الهاتف.",
    choose: "اختر ملفًا",
    change: "اختر ملفًا آخر",
    dropHere: "أو أفلت ملفًا هنا",
    accepted: "إكسل (‎.xlsx) أو نص مفصول بفواصل (‎.csv، ‎.txt).",
    notAccepted:
      "صيغة ‎.xls القديمة غير مدعومة. افتح الملف في إكسل واحفظه بصيغة ‎.xlsx.",
    fileTooLarge: "حجم هذا الملف أكبر من {max}.",
    unreadable: "تعذّرت قراءة هذا الملف كملف جدول بيانات.",
    reading: "جارٍ قراءة الملف…",
    privacyTitle: "ما الذي يغادر متصفّحك",
    privacyBody:
      "لا يُرسَل سوى عمود الاسم وعمود الهاتف. يُهمَل كل عمود آخر في الملف دون النظر إليه، ولا يُرفع الملف نفسه ولا يُخزَّن.",
    columns: "الأعمدة التي سيتم استيرادها",
    nameColumn: "الاسم",
    phoneColumn: "الهاتف",
    assumedColumns:
      "لم يطابق أي عنوان عمود اسمًا، لذلك يُستخدم أول عمودين. راجع المعاينة قبل الاستيراد.",
    noPhoneColumn: "لم يُعثر على عمود هاتف. ستُضاف الأشخاص دون أرقام.",
    previewTitle: "المعاينة",
    rowsFound: "تم العثور على {count} صف",
    willImport: "سيتم استيراد {count}",
    willSkip: "سيتم تخطي {count}",
    columnRow: "الصف",
    columnName: "الاسم",
    columnPhone: "الهاتف",
    columnOutcome: "النتيجة",
    outcomeReady: "سيتم استيراده",
    summaryTitle: "تم الاستيراد",
    importedOne: "تمت إضافة شخص واحد.",
    importedMany: "تمت إضافة {count} أشخاص.",
    skippedOne: "تم تخطي صف واحد.",
    skippedMany: "تم تخطي {count} صف.",
    skippedHeading: "الصفوف المتخطاة",
    skipRow: "الصف {row}",
    duplicatesNote: "{count} منها يطابق شخصًا موجودًا بالفعل في القائمة.",
    nothingImported: "لم تتم إضافة أي شخص. تم تخطي كل صفوف الملف.",
    startOver: "استيراد ملف آخر",
    goToMembers: "عرض قائمة الأشخاص",
    confirmTitle: "قبل الاستيراد",
    confirmBody:
      "راجع المعاينة. بمجرد إضافة الصف يبقى في القائمة حتى يؤرشفه أحد أو يحذفه — والاستيراد الثاني لا يُلغي الأول.",
    submit: "استيراد {count} شخص",
    submitting: "جارٍ الاستيراد…",
    noPhoneHint:
      "يمكن متابعة الشخص الذي بلا رقم هاتف؛ لكنه ببساطة لن يصله تذكير.",
  },

  reports: {
    eyebrow: "نظرة عامة",
    title: "التقارير",
    body: "الحضور عبر الزمن. العمل اليومي في الصفحة الرئيسية.",
  },

  appointments: {
    title: "مواعيدي",
    body: "المعموديات والزيارات المنزلية وغيرها. تظهر في التقويم وفي كارت اليوم.",
    add: "إضافة موعد",
    adding: "جارٍ الحفظ…",
    kind: "نوع الموعد",
    kinds: {
      MEETING: "اجتماع",
      VISIT: "زيارة",
      BAPTISM: "معمودية",
      WEDDING: "إكليل",
      VESPERS: "عشية",
      REVIVAL: "نهضة",
      PASTORAL: "افتقاد",
      CONFERENCE: "مؤتمر",
      TRAVEL: "سفر",
      RETREAT: "خلوة",
      OCCASION: "مناسبة",
      SPECIAL: "ظروف خاصة",
      OTHER: "أخرى",
    },
    blocks: "لا تقبل اعترافات في هذا اليوم",
    date: "من تاريخ",
    endDate: "إلى تاريخ (اختياري)",
    blockAll: "كل مدة الموعد",
    blockPart: "مدة محددة منها",
    blockFrom: "من",
    blockTo: "إلى",
    blocksRange: "لا اعترافات من {from} إلى {to}",
    rangeTo: "إلى {date}",
    time: "الوقت (اختياري)",
    am: "ص",
    pm: "م",
    otherType: "نوع الموعد",
    otherTypePlaceholder: "اكتب نوع الموعد",
    remove: "حذف الموعد",
    edit: "تعديل الموعد",
    save: "حفظ التعديل",
    cancel: "إلغاء",
    editing: "تعديل موعد",
    removeConfirm: "حذف هذا الموعد؟",
    empty: "لا توجد مواعيد في هذا الشهر.",
    listTitle: "مواعيد الشهر",
    showForm: "موعد جديد",
    hideForm: "إغلاق",
  },

  copticCalendar: {
    eyebrow: "التقويم",
    title: "النتيجة",
    body: "التاريخ القبطي والأعياد والأصوام لكل يوم، مع الأيام التي حددتها بلا اعترافات.",
    today: "اليوم",
    thisMonth: "هذا الشهر",
    previousMonth: "الشهر السابق",
    nextMonth: "الشهر التالي",
    monthLabel: "الشهر",
    yearLabel: "السنة",
    go: "عرض",
    weekdays: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
    copticYear: "{year} للشهداء",
    copticDay: "{day} {month}",
    todayTitle: "اليوم",
    legendFeast: "عيد",
    legendFast: "صوم",
    legendWeeklyFast: "صوم الأربعاء والجمعة",
    legendBlocked: "لا اعترافات",
    occasionsTitle: "مناسبات الشهر",
    noOccasions: "لا توجد أعياد أو أصوام خاصة في هذا الشهر.",
    weeklyFast: "صوم الأربعاء والجمعة",
    nothingToday: "لا توجد مناسبة خاصة اليوم.",
    openDay: "{date}",
  },

  bible: {
    eyebrow: "الكتاب المقدس",
    title: "الكتاب المقدس",
    body: "ابحث بالعهد والسفر والإصحاح والآية، أو بكلمات من النص. البحث لا يتأثر بالتشكيل ولا بشكل الهمزة.",
    searchLabel: "كلمات للبحث، أو مرجع مثل: يوحنا 3:16",
    queryPlaceholder: "مثال: هكذا أحب الله العالم",
    testament: "العهد",
    allTestaments: "الكل",
    oldTestament: "العهد القديم",
    newTestament: "العهد الجديد",
    book: "السفر",
    allBooks: "كل الأسفار",
    chapter: "الإصحاح",
    allChapters: "كل الإصحاحات",
    verse: "الآية",
    verseAny: "رقم الآية",
    search: "بحث",
    reset: "مسح",
    resultsCount: "{count} نتيجة",
    noResults: "لا توجد آية بهذه الكلمات في النطاق المحدد.",
    resultsRange: "عرض {from}–{to} من {total}",
    previousPage: "السابق",
    nextPage: "التالي",
    previousChapter: "الإصحاح السابق",
    nextChapter: "الإصحاح التالي",
    chapterTitle: "{book}، الإصحاح {chapter}",
    verseRef: "{book} {chapter}:{verse}",
    deutero: "الأسفار القانونية الثانية",
    protocanon: "الأسفار القانونية الأولى",
    openChapter: "فتح الإصحاح",
    chapterMissing: "هذا الإصحاح غير موجود.",
    unavailable: "نص الكتاب المقدس غير متاح على هذا الخادم بعد.",
    startHint: "اختر سفرًا لقراءته، أو اكتب كلمات للبحث.",
    source: "النص بالتشكيل. ترجمة سميث وفان دايك للأسفار الستة والستين.",
  },

  pages: {
    addMemberTitle: "إضافة جديد",
    addMemberEyebrow: "سجل الكنيسة",
    addMemberBody: "أنشئ سجل حضور بالحد الأدنى. لا يُطلب أي بيان خاص.",
    editMemberTitle: "تعديل بيانات شخص",
    editMemberEyebrow: "سجل شخص",
    editMemberTitleWithName: "تعديل {name}",
    editMemberBody: "تغيير المدة يعيد حساب تاريخ الاستحقاق والحالة فورًا.",
    settingsTitle: "الإعدادات",
    settingsEyebrow: "أدوات مساحة العمل",
    settingsBody: "اضبط قواعد المتابعة ونص التذكير وأمان الحساب والتحكم في البيانات.",
    viewArchived: "عرض الأشخاص المؤرشفين",
    archivedTitle: "الأشخاص المؤرشفون",
    archivedEyebrow: "دورة حياة السجل",
    archivedBody:
      "السجلات المؤرشفة مخفية من اللوحة لكنها تبقى قابلة للاستعادة حتى الحذف النهائي.",
    backToSettings: "العودة للإعدادات",
    archiveHeading: "أرشيف بالبيانات المحدودة",
    archiveBody:
      "استعادة الشخص تُعيد تواريخه وإعداداته التشغيلية إلى القائمة النشطة. أما الحذف النهائي فيتطلب كلمة مرور المدير الحالية ويزيل أيضًا سجل التواريخ المرتبط بهذا السجل.",
  },

  settings: {
    noConfessionDays: "أيام لا تُقبل فيها اعترافات بشكل عام",
    noConfessionDaysHint: "يظهر تحذير أحمر عند اختيار موعد اعتراف يقع في أحد هذه الأيام، وتبقى حرًّا في اعتماده.",
    general: "عام",
    generalBody: "قواعد المتابعة الافتراضية وطريقة التعامل مع التواريخ.",
    defaultInterval: "المدة الافتراضية (أيام)",
    dueSoonThreshold: "حد التنبيه قبل انتهاء المدة (أيام)",
    timezone: "المنطقة الزمنية",
    dateFormat: "صيغة التاريخ",
    whatsapp: "تذكير واتساب",
    whatsappBody: "جهّز رسالة للمراجعة والإرسال اليدوي. النص الافتراضي خالٍ من التواريخ.",
    countryCode: "مفتاح الدولة الافتراضي",
    countryCodeHint: "يُستخدم عندما يبدأ الرقم المحلي بـ 0 ومن دون علامة +.",
    preview: "معاينة",
    previewEmpty: "ستظهر معاينة رسالتك هنا.",
    previewNote: "تستخدم المعاينة بيانات تجريبية ولا تُرسل تلقائيًا.",
    template: "نص الرسالة",
    defaultTemplate:
      "سلام ونعمة يا {{name}}، افتقدناك وحبّينا نطمّن عليك. ربنا يباركك ويحفظك، ونتمنى نشوفك قريب. ولو محتاج أي حاجة إحنا موجودين.",
    insertPlaceholder: "إدراج متغيّر في نص الرسالة",
    templateHint:
      "يجب أن يحتوي النص على {nameToken} ولا يجوز أن يتضمن تفاصيل روحية حساسة. متغيّرات التاريخ اختيارية: عند وجودها تُوضع الرسالة داخل رابط واتساب خارجي وتكون مرئية لمزود الخدمة عندما يفتحها المشغّل.",
    data: "البيانات",
    dataBody: "صدّر فقط الحقول اللازمة للنسخ الاحتياطي التشغيلي.",
    roster: "سجل الأشخاص النشطين CSV",
    rosterBody:
      "يصدّر الأشخاص النشطين مع الاسم والهاتف وآخر تاريخ والمدة وتاريخ الاستحقاق والحالة. هذا ليس نسخة احتياطية من قاعدة البيانات.",
    backup: "نسخة احتياطية مشفّرة لقاعدة البيانات",
    backupBody:
      "تُؤخذ النسخ الاحتياطية من مزوّد قاعدة البيانات ولا تُنزَّل من هذه الصفحة. اطلب من المشغّل التأكد من تفعيل النسخ المشفّرة، ومن تحديد مدة احتفاظ، ومن أن الاستعادة قد جُرِّبت فعلًا — فالنسخة غير المجرَّبة افتراض لا نسخة احتياطية. رفع نسخة من المتصفح متعمَّد التعطيل لتقليل التعرّض.",
    applyNote: "تُطبَّق التغييرات على كل الأشخاص الذين يستخدمون الإعداد الافتراضي.",
    save: "حفظ الإعدادات",
    saving: "جارٍ حفظ الإعدادات…",
    saved: "تم حفظ الإعدادات.",

    export: {
      confirm:
        "تصدير سجل الأشخاص النشطين؟ يحتوي ملف CSV على بيانات التواصل وتواريخ الحضور.",
      error: "تعذّر تصدير الأشخاص.",
      success: "تم تنزيل سجل الأشخاص النشطين.",
      submit: "تصدير الأشخاص CSV",
      pending: "جارٍ تجهيز التصدير…",
      /**
       * رؤوس أعمدة الملف المُنزَّل. تتبع لغة القارئ لأن الملف يُقرأ في برنامج
       * جداول لا داخل هذا التطبيق، فرأس إنجليزي يكون غريبًا على من عليه مطابقته
       * بسجل الكنيسة.
       */
      columns: {
        name: "الاسم",
        phone: "رقم الهاتف",
        lastDate: "آخر تاريخ اعتراف (YYYY-MM-DD)",
        interval: "الفترة (بالأيام)",
        nextDue: "تاريخ الاستحقاق التالي (YYYY-MM-DD)",
        status: "الحالة",
      },
    },

    language: {
      label: "اللغة",
      en: "English",
      ar: "العربية",
      signedOutNote: "يُحفظ في هذا المتصفح حتى تسجّل الدخول.",
    },
  },

  security: {
    section: "الأمان",
    sectionBody: "التحكم في كلمة المرور والتحقق بخطوتين والجلسات النشطة.",
    twoFactor: {
      title: "التحقق بخطوتين",
      body: "اختياري. يضيف رمزًا من تطبيق مصادقة عند تسجيل الدخول، فلا تكفي كلمة المرور وحدها لو سُرقت.",
      statusOn: "مفعّل",
      statusOff: "غير مفعّل",
      unavailable: "التحقق بخطوتين غير متاح على هذا الخادم بعد. يحتاج المسؤول إلى ضبط TWO_FACTOR_ENCRYPTION_KEY.",
      enable: "تفعيل",
      starting: "جارٍ التجهيز…",
      step1: "١. أضف هذا الحساب إلى تطبيق مصادقة (Google Authenticator أو Microsoft Authenticator أو Aegis…). امسح الرمز بكاميرا التطبيق، أو أدخل المفتاح يدويًا، أو افتح الرابط على هاتفك:",
      qrLabel: "رمز QR لإضافة الحساب إلى تطبيق المصادقة",
      openLink: "فتح في تطبيق المصادقة",
      step2: "٢. أدخل الرمز المكوّن من 6 أرقام الذي يعرضه التطبيق لإتمام التفعيل.",
      codeLabel: "الرمز (6 أرقام)",
      confirm: "تأكيد وتفعيل",
      confirming: "جارٍ التحقق…",
      recoveryTitle: "احفظ رموز الاسترداد",
      recoveryBody: "كل رمز يعمل مرة واحدة إذا فقدت هاتفك. تظهر الآن فقط، فاحفظها في مكان آمن بعيدًا عن الهاتف.",
      recoveryDone: "حفظتها",
      disableTitle: "إيقاف التحقق",
      disableBody: "أدخل كلمة المرور ورمزًا حاليًا (أو رمز استرداد).",
      password: "كلمة المرور",
      disable: "إيقاف التحقق بخطوتين",
      disabling: "جارٍ الإيقاف…",
    },
    changeTitle: "تغيير كلمة المرور",
    changeBody: "تغيير كلمة المرور يُنهي كل الجلسات النشطة الأخرى.",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    passwordHint:
      "‏8 أحرف وأرقام على الأقل.",
    change: "تغيير كلمة المرور",
    changing: "جارٍ التغيير…",
    sessionsTitle: "الجلسات النشطة",
    sessionsBody: "تنتهي صلاحية الجلسات تلقائيًا بعد سبعة أيام.",
    thisDevice: "هذا الجهاز",
    anotherDevice: "جهاز آخر",
    current: "الحالية",
    signedIn: "تم تسجيل الدخول {date}",
    expires: "تنتهي {date}",
    revoke: "إنهاء",
    revoking: "جارٍ الإنهاء…",
    revoked: "تم إنهاء الجلسة.",
  },

  audit: {
    title: "النشاط الإداري",
    body: "آخر 25 إجراء. لا تُسجَّل أسماء أو تفاصيل اعتراف.",
    colAction: "الإجراء",
    colUser: "المستخدم",
    colMember: "معرّف الشخص",
    colTime: "الوقت",
    unknownAction: "إجراء إداري",
    formerUser: "مستخدم سابق",
    empty: "لم تُسجَّل أي إجراءات إدارية بعد.",
    actions: {
      MEMBER_CREATED: "إضافة شخص",
      MEMBER_UPDATED: "تعديل بيانات شخص",
      MEMBERS_IMPORTED: "استيراد قائمة أشخاص",
      CONFESSION_RECORDED: "تسجيل تاريخ اعتراف",
      CONFESSION_UNDONE: "التراجع عن تاريخ اعتراف",
      MEMBER_ARCHIVED: "أرشفة شخص",
      MEMBER_RESTORED: "استعادة شخص",
      MEMBER_PERMANENTLY_DELETED: "حذف شخص نهائيًا",
      SETTINGS_UPDATED: "تحديث الإعدادات",
      PASSWORD_CHANGED: "تغيير كلمة المرور",
      TWO_FACTOR_ENABLED: "تفعيل التحقق بخطوتين",
      TWO_FACTOR_DISABLED: "إيقاف التحقق بخطوتين",
      SESSION_REVOKED: "إنهاء جلسة",
      DATA_EXPORTED: "تصدير CSV",
      TENANT_CREATED: "إعادة تعيين حساب",
      INVITE_REDEEMED: "استخدام كود دعوة",
      MEMBER_INVITED: "دعوة شخص",
    },
  },

  dates: {
    noRecord: "لا يوجد تسجيل",
  },

  success: {
    appointmentUpdated: "تم تعديل الموعد.",
    appointmentSaved: "تم حفظ الموعد في التقويم.",
    appointmentRemoved: "تم حذف الموعد.",
    recorded: "تم تسجيل الاعتراف.",
    archived: "تمت أرشفة الشخص.",
    restored: "تمت استعادة الشخص.",
    extended: "تم تمديد المدة {days} يوم. سيستحق مرة أخرى عند انتهائها.",
    extendedTo: "تم تمديد المدة حتى {date}. سيستحق مرة أخرى بعدها.",
    extensionRemoved: "تم إلغاء الامتداد.",
    confessionUndone: "تم التراجع عن تسجيل الاعتراف.",
    confessionDeleted: "تم حذف التسجيل من السجل.",
    deleted: "تم الحذف النهائي للشخص.",
    passwordChanged: "تم تغيير كلمة المرور، وتم إنهاء الجلسات الأخرى.",
    twoFactorEnabled: "تم تفعيل التحقق بخطوتين.",
    twoFactorDisabled: "تم إيقاف التحقق بخطوتين.",
    sessionRevoked: "تم إنهاء الجلسة.",
    settingsSaved: "تم حفظ الإعدادات.",
    resetSent:
      "إذا كان يوجد حساب بهذا العنوان فرابط الاستعادة في الطريق إليك. تنتهي صلاحيته بعد ساعة.",
    localeChanged: "تم تحديث اللغة.",
  },

  errors: {
    invalidDate: "تاريخ غير صالح.",
    extensionNotOffered: "اختر أحد المدد المتاحة: {list} يوم.",
    futureDate: "لا يمكن أن يكون تاريخ الاعتراف في المستقبل.",
    archivedDuplicate:
      "يوجد شخص مؤرشف مطابق بالفعل. استعد ذلك السجل أو عدّله.",
    noExtensionToUndo: "لا يوجد امتداد لهذا الشخص ليُلغى.",
    activeDuplicate: "يوجد بالفعل شخص بهذا الاسم ورقم الهاتف.",
    cannotAdd: "لا يمكنك إضافة أشخاص.",
    cannotEdit: "لا يمكنك تعديل الأشخاص.",
    cannotRecord: "لا يمكنك تسجيل الحضور.",
    cannotArchive: "لا يمكنك أرشفة الأشخاص.",
    cannotRestore: "لا يمكنك استعادة الأشخاص.",
    adminOnlyDelete: "حذف الشخص نهائيًا متاح لمدير الكنيسة فقط.",
    passwordRequired: "كلمة المرور الحالية مطلوبة.",
    passwordIncorrect: "كلمة المرور الحالية غير صحيحة.",
    invalidTwoFactorCode: "الرمز غير صحيح. تحقق من التطبيق وحاول مرة أخرى.",
    twoFactorNotConfigured: "التحقق بخطوتين غير مُعدّ على هذا الخادم.",
    twoFactorAlreadyEnabled: "التحقق بخطوتين مفعّل بالفعل.",
    twoFactorSetup: "تعذّر إكمال التحقق بخطوتين. حاول مرة أخرى.",
    archiveOnlyDelete: "يمكن حذف الأشخاص المؤرشفين فقط.",
    memberNotFound: "الشخص غير موجود.",
    activeMemberNotFound: "الشخص النشط غير موجود.",
    archivedMemberNotFound: "الشخص المؤرشف غير موجود.",
    recordNotFound: "هذا التسجيل لم يعد موجودًا.",
    undoUnavailable:
      "لا يمكن التراجع عن هذا الاعتراف الآن. يمكن التراجع فقط عن آخر اعتراف خلال {minutes} دقائق من تسجيله.",
    duplicateDate: "يوجد اعتراف مسجّل بالفعل في هذا التاريخ.",
    outOfOrder: "لا يمكن أن يسبق التاريخ الجديد آخر اعتراف مسجّل.",
    blockedRangeInvalid: "اختر يومًا من اليوم فصاعدًا، ويجب ألا تتجاوز المدة {max} يومًا وأن ينتهي بعد بدايتها.",
    appointmentNotFound: "هذا الموعد غير موجود أو تم حذفه.",
    nextDateNotAfter: "يجب أن يكون تاريخ الاعتراف القادم بعد تاريخ الحضور.",
    extensionNotFuture: "يجب أن يكون موعد التمديد بعد اليوم.",
    extensionTooFar: "لا يمكن التمديد لأكثر من سنة من اليوم.",
    saveMember: "تعذّر حفظ الشخص. حاول مرة أخرى.",
    updateMember: "تعذّر تحديث بيانات الشخص. حاول مرة أخرى.",
    recordConfession: "تعذّر تسجيل الاعتراف. حاول مرة أخرى.",
    archiveMember: "تعذّرت أرشفة الشخص. حاول مرة أخرى.",
    extendMember: "تعذّر تمديد المدة. حاول مرة أخرى.",
    undoExtension: "تعذّر إلغاء الامتداد. حاول مرة أخرى.",
    undoConfession: "تعذّر التراجع عن تسجيل الاعتراف. حاول مرة أخرى.",
    restoreMember: "تعذّرت استعادة الشخص. حاول مرة أخرى.",
    deleteMember: "تعذّر الحذف النهائي للشخص. حاول مرة أخرى.",
    invalidCredentials:
      "البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول لاحقًا إذا استمرت المشكلة.",
    sessionExpired: "انتهت صلاحية جلستك.",
    changePassword: "تم تغيير كلمة المرور. وتم إنهاء الجلسات الأخرى.",
    revokeSession: "تعذّر إنهاء هذه الجلسة.",
    sessionNotFound: "الجلسة غير موجودة أو انتهت صلاحيتها بالفعل.",
    createAccount: "تعذّر إنشاء الحساب. حاول مرة أخرى.",
    saveAppointment: "تعذّر حفظ الموعد. حاول مرة أخرى.",
    emailTaken: "يوجد حساب بهذا البريد الإلكتروني بالفعل.",
    resetSent:
      "إذا كان يوجد حساب بهذا العنوان فرابط الاستعادة في الطريق إليك. تنتهي صلاحيته بعد ساعة.",
    resetInvalid: "رابط الاستعادة غير صالح أو انتهت صلاحيته.",
    inviteInvalid: "كود الدعوة غير صالح.",
    inviteExpired: "انتهت صلاحية كود الدعوة.",
    inviteUsed: "تم استخدام كود الدعوة بالفعل.",
    adminOnlyInvite: "دعوة الآخرين متاحة لمدير الكنيسة فقط.",
    unknownRole: "دور غير معروف.",
    inviteNotFound: "الدعوة غير موجودة.",
    adminOnly: "هذا الإجراء متاح لمدير الكنيسة فقط.",
    crossOriginExport: "طلبات التصدير من مصادر خارجية غير مسموح بها.",
    authRequired: "تسجيل الدخول مطلوب.",
    exportAccessRequired: "صلاحية التصدير مطلوبة.",
    rosterTooLarge:
      "سجل الأشخاص النشطين محدود بـ {count} صف. صفِّ القائمة قبل التصدير.",
    exportPostOnly: "استخدم POST لتصدير سجل الأشخاص النشطين.",
    importTooLarge:
      "الاستيراد الواحد محدود بـ {max} صف. قسِّم الملف واستورده على أجزاء.",
    importEmpty: "لا يحتوي الملف على أي صف للاستيراد.",
    importUnreadable: "تعذّرت قراءة هذا الملف كملف جدول بيانات.",
    invalidInput: "إدخال غير صالح",
  },

  validation: {
    phoneInvalid: "رقم الهاتف غير صالح",
    passwordMin: "استخدم 8 أحرف على الأقل",
    passwordLower: "أضف حرفًا صغيرًا",
    passwordUpper: "أضف حرفًا كبيرًا",
    passwordNumber: "أضف رقمًا",
    passwordLetter: "أضف حرفًا",
    passwordSymbol: "أضف رمزًا",
    inviteRequired: "كود الدعوة مطلوب",
    nameRequired: "الاسم بالكامل مطلوب",
    typeRequired: "اكتب نوع الموعد",
    dateRangeInvalid: "تاريخ النهاية يجب أن يكون بعد البداية وألا تزيد المدة عن سنة",
    blockOutsideRange: "مدة عدم قبول الاعترافات يجب أن تقع داخل مدة الموعد",
    reasonRequired: "اكتب السبب",
    timezoneInvalid: "منطقة زمنية غير صالحة",
    countryCodeInvalid: "مفتاح الدولة غير صالح",
    templateRequired: "نص الرسالة مطلوب",
    unknownPlaceholder: "متغيّر غير معروف: {token}",
    templateNeedsName: "يجب أن يحتوي النص على {nameToken}",
    thresholdTooHigh:
      "حد التنبيه قبل انتهاء المدة يجب أن يكون أقل من المدة الافتراضية",
    passwordSame: "يجب أن تكون كلمة المرور الجديدة مختلفة",
    emailInvalid: "بريد إلكتروني غير صالح",
    tooLong: "يجب ألا يزيد على {max} حرف",
    tooShort: "يجب ألا يقل عن {min} حرف",
    nameTooLong: "الاسم طويل جدًا",
    duplicateInFile: "موجود في هذه القائمة بالفعل",
  },
};

export default ar;
