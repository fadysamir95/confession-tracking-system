import type { PluralForms } from "@/lib/i18n";

/**
 * The English dictionary. It is the structural source of truth: `ar.ts` is
 * typed against `Dictionary`, so a key added here and forgotten there is a
 * compile error rather than an English string leaking into the Arabic UI.
 *
 * `{name}`-style holes are filled by the `fill()` helper, not by string
 * concatenation, so that languages which reorder a phrase can move the
 * placeholder freely.
 */
const en = {
  app: {
    name: "Confession Attendance",
    titleTemplate: "%s · Confession Attendance",
    description: "Private confession attendance and due-date tracking.",
    tagline: "Private internal dashboard",
  },

  common: {
    cancel: "Cancel",
    rowsPerPage: "Rows per page",
    close: "Close",
    back: "Back",
    next: "Next",
    previous: "Previous",
    clear: "Clear",
    search: "Search",
    loading: "Loading",
    save: "Save",
    saving: "Saving…",
    updating: "Updating…",
    none: "—",
    viewAll: "View all",
    required: "Required",
  },

  nav: {
    primary: "Primary navigation",
    dashboard: "Dashboard",
    members: "Members",
    reports: "Reports",
    coptic: "Almanac",
    bible: "Holy Bible",
    settings: "Settings",
    home: "Confession Attendance home",
    signOut: "Sign out",
  },

  shell: {
    rolePriest: "Priest",
    roleAdmin: "Priest",
    brandLineOne: "Confession",
    brandLineTwo: "Attendance",
  },

  titles: {
    FR: "Fr.",
    HEGUMEN: "Hegumen",
  },

  roles: {
    PRIEST: "Priest",
    TENANT_ADMIN: "Priest",
  },

  /**
   * The three states are named after the member's limit, not after an
   * appointment. Nothing here is scheduled: what the system tracks is how long
   * it has been, and a word like "active" says nothing about that.
   */
  status: {
    ACTIVE: "Within limit",
    DUE_SOON: "Nearing limit",
    OVERDUE: "Limit exceeded",
    NEVER_RECORDED: "No record",
  },

  filters: {
    all: "All",
    active: "Within limit",
    dueSoon: "Nearing limit",
    overdue: "Limit exceeded",
    neverConfessed: "Never confessed",
    noPhone: "No phone number",
  },

  /** English only ever needs `one` and `other`; Arabic supplies the rest. */
  days: {
    one: "{count} day",
    other: "{count} days",
  } as PluralForms,

  phrases: {
    overdue: "{days} over the limit",
    remaining: "{days} remaining",
    dueIn: "Limit ends in {days}",
    lastPrefix: "Last: {date}",
    pageOf: "Page {current} of {total}",
    daysCount: "{count} recorded",
    intervalDays: "{count} days",
    dueSoonWithin: "Within {count} days of the limit",
    defaultIntervalHint: "Leave the interval blank to follow the system default of {count} days.",
    resultCount: "{count} {noun}",
    resultCountMatching: "{count} {noun} matching “{query}”",
  },

  nouns: {
    time: {
      one: "once",
      two: "twice",
      other: "{count} times",
    } as PluralForms,
    confession: {
      one: "{count} confession",
      other: "{count} confessions",
    } as PluralForms,
    member: {
      one: "member",
      other: "members",
    } as PluralForms,
  },

  units: {
    day: {
      one: "day",
      other: "days",
    } as PluralForms,
  },

  auth: {
    privacyNotice:
      "This system records dates and administrative contact details only. It does not accept or store confession content.",

    signIn: {
      title: "Sign in",
      eyebrow: "Authorized access only",
      heading: "Welcome back",
      intro: "Sign in to record attendance and review follow-up lists.",
      email: "Email address",
      password: "Password",
      submit: "Sign in securely",
      pending: "Signing in…",
      forgot: "Forgot your password?",
      invite: "Have an invitation code?",
    },

    twoFactor: {
      title: "Verification code",
      eyebrow: "Two-step verification",
      heading: "Enter your code",
      intro: "Open your authenticator app and enter the 6-digit code, or use one of your recovery codes.",
      code: "Code",
      submit: "Verify",
      pending: "Verifying…",
      back: "Back to sign in",
    },

    register: {
      title: "Create your account",
      eyebrow: "Invitation only",
      heading: "Create your account",
      introExisting: "Your code grants access to an existing workspace.",
      introNew: "Your code will create your own private account.",
      introNone: "Enter the invitation code you were given to begin.",
      code: "Invitation code",
      titleLabel: "Title",
      name: "Full name",
      birthDate: "Date of birth",
      email: "Email address",
      password: "Password",
      passwordHint:
        "At least 8 characters, with letters and numbers.",
      submit: "Create account",
      pending: "Creating your account…",
      haveAccount: "Already have an account?",
      signIn: "Sign in",
    },

    forgotPassword: {
      title: "Reset your password",
      eyebrow: "Account recovery",
      heading: "Reset your password",
      intro:
        "Enter your email address and we will send you a link to choose a new password. The link can be used once and expires after an hour.",
      email: "Email address",
      submit: "Send reset link",
      pending: "Sending…",
      back: "Back to sign in",
      privacy:
        "The email we send contains no account details beyond the fact that an account exists, and completing a reset signs out every other device.",
    },

    resetPassword: {
      title: "Choose a new password",
      eyebrow: "Account recovery",
      heading: "Choose a new password",
      intro:
        "Setting a new password signs out every other device, including any session that may have been compromised.",
      password: "New password",
      passwordHint:
        "At least 8 characters, with letters and numbers.",
      submit: "Set new password",
      pending: "Updating…",
      privacy: "Your existing password is never displayed or transmitted again.",
      invalidEyebrow: "Link not usable",
      invalidHeading: "This reset link is incomplete",
      invalidBody:
        "The link you followed did not include a reset token. Request a new one and use the most recent email you receive.",
      requestNew: "Request a new link",
    },
  },

  dashboard: {
    eyebrow: "Attendance overview",
    title: "Dashboard",
    description: "Today is {date}",
    addMember: "Add member",
    saved: "Member saved successfully.",
    updated: "Member updated successfully.",
    activityLabel: "Confession activity",
    thisWeek: "This week",
    thisMonth: "This month",
    confessionsRecorded: "confessions recorded",
    activityNote:
      "Activity statistics contain dates only and are informational, not a judgment.",
    needsAttention: "Needs attention",
    needsAttentionBody:
      "Members past their limit appear first, longest past it at the top.",
    overdueBody: "Past the configured limit",
    dueSoonBody: "Within {count} days of the limit",
    neverRecorded: "Never recorded",
    neverRecordedBody: "No confession date on file",

    stats: {
      label: "Dashboard statistics",
      total: "Total members",
      totalBody: "Active directory",
      active: "Within limit",
      activeBody: "Has not passed the limit",
      dueSoon: "Nearing limit",
      dueSoonBody: "About to pass the limit",
      overdue: "Limit exceeded",
      overdueBody: "Past the limit",
      noRecord: "No record",
      noRecordBody: "No date recorded",
    },

    recent: {
      title: "Recently recorded",
      body: "Latest attendance entries",
      recorded: "Recorded",
      empty: "No confessions have been recorded yet.",
      /**
       * Hides the card. It never deletes anything: the six entries are a view of
       * real attendance dates, and a control sitting on a dashboard that wipes
       * irreplaceable records on one click is not a control worth having here.
       * `restore` exists because a dismissal with no way back is just a deletion
       * with extra steps.
       */
      clearAll: "Clear this card",
      clearAllLabel: "Hide the recently recorded card",
      restore: "Show recently recorded",
    },

    quick: {
      label: "Quick actions",
      eyebrow: "Daily workflow",
      title: "Quick actions",
      addMember: "Add member",
      addMemberBody: "Create a date-only record",
      importMembers: "Import a roster",
      importMembersBody: "Load names from a spreadsheet",
      record: "Record confession",
      recordBody: "Find someone and confirm",
      search: "Search member",
      searchBody: "Name or phone number",
      viewOverdue: "View over the limit",
      viewOverdueBody: "Follow up first",
      viewDueSoon: "View nearing the limit",
      viewDueSoonBody: "Plan ahead",
      dialogEyebrow: "Fast entry",
      dialogTitle: "Who came today?",
      close: "Close",
      placeholder: "Search by name or phone",
      searchLabel: "Search members",
      empty: "No members found.",
    },

    trends: {
      title: "Attendance trends",
      body: "Confessions recorded per month over the last 12 months.",
      chartLabel: "Confessions recorded per month",
      total: "Last 12 months",
      average: "Monthly average",
      recent: "Seen in the last 90 days",
      lapsed: "Not seen for 90+ days",
      lapsedBody: "Last recorded more than 90 days ago",
      tableToggle: "View as table",
      month: "Month",
      count: "Confessions",
      empty: "No confessions recorded in this period yet.",
    },
    upcoming: {
      title: "Upcoming confessions",
      show: "Show",
      hide: "Hide",
      summary: "Today {today} · Tomorrow {tomorrow} · Next 7 days {week}",
      today: "Today",
      tomorrow: "Tomorrow",
      week: "Next 7 days",
      appointment: "Confession date",
      inDays: "In {days} days",
      chosen: "Set date",
      conflict: "Conflict",
      remind: "Remind of the date",
      empty: "No appointments in this period.",
    },
    followUp: {
      title: "People who need follow-up",
      viewAll: "View all ({count})",
      remindWhatsapp: "Remind on WhatsApp",
      lastDate: "Last confession {date}",
      reminded: "Reminded",
      resend: "Remind again",
      call: "Call",
      columns: {
        name: "Name",
        phone: "Phone",
        lastConfession: "Last confession",
        reminder: "Reminder",
        overdueDays: "Days past due",
        actions: "Actions",
      },
      confessed: "Record attendance",
      notReminded: "Not reminded yet: {count}",
      searchPlaceholder: "Search by name or phone number...",
      clearSearch: "Clear search",
      overdueFilter: "Overdue by",
      anyDuration: "Any",
      durations: {
        m1: "1 month",
        m2: "2 months",
        m3: "3 months",
        m4: "4 months",
        m5: "5 months",
        m6: "6 months",
        m9: "9 months",
        m10: "10 months",
        m11: "11 months",
        y1: "1 year",
      },
      sortBy: "Sort by",
      sorts: {
        overdueDesc: "Needs attention most first",
        overdueAsc: "Needs attention least first",
        nameAsc: "Name: A to Z",
        nameDesc: "Name: Z to A",
      },
      clearFilters: "Reset",
      noMatches: "No one matches the search or filter.",
      showMore: "Show more ({count})",
      noPhone: "No phone number",
      invalidPhone: "Phone number is not valid",
      addPhone: "Edit",
      empty: "Nobody is overdue right now. Everyone is within their limit.",
      alsoDueSoon: "Nearing their limit",
      alsoNever: "No confession recorded",
    },
    register: {
      button: "Record attendance",
      title: "Record attendance",
      body: "Search for the person by name or phone number, then choose them.",
      placeholder: "Search by name or phone number",
      suggestions: "Closest to needing follow-up",
      results: "Search results",
      empty: "Nobody matches that name or number.",
      addTitle: "Can't find them?",
      addNew: "Add a new person",
      newName: "Full name",
      newPhone: "Phone number (optional)",
      create: "Add, then record confession",
      creating: "Adding…",
      back: "Back to search",
      close: "Close",
      last: "Last confession: {date}",
      interval: "Interval: {days}",
      noRecord: "No previous record",
    },
    attention: {
      noConfessionDate: "No confession date",
      noAttendanceDate: "No attendance date",
      record: "Record",
      bulkRemind: "Remind next ({count} left)",
      bulkRemindTooltip: "Opens WhatsApp for the next member not yet reminded, one at a time",
      bulkRemindDone: "Everyone here has been reminded",
      emptyOverdue: "Everyone is within their current confession interval.",
      emptyDueSoon: "No members are approaching their current limit.",
      emptyNeverRecorded: "Every active member has a recorded confession date.",
    },
  },

  /**
   * Copy that travels *outward*: it is substituted into the reminder a parish
   * sends to a parishioner, and unlike the rest of the interface it arrives in
   * somebody's own language rather than the operator's.
   */
  /** The Coptic calendar, shown beside a chosen appointment date. */
  coptic: {
    date: "Coptic date: {day} {month} {year}",
    coincides: "Falls on:",
    months: [
      "Thout", "Paopi", "Hathor", "Koiak", "Tobi", "Meshir", "Paremhat",
      "Paremoude", "Pashons", "Paoni", "Epip", "Mesori", "Nasie",
    ],
    occasions: {
      nayrouz: "Feast of Nayrouz (Coptic New Year)",
      crossFeast: "Feast of the Cross",
      michael: "Feast of Archangel Michael",
      nativity: "Feast of the Nativity",
      circumcision: "Feast of the Circumcision",
      epiphany: "Feast of the Epiphany",
      cana: "Wedding at Cana of Galilee",
      presentation: "Presentation of Christ in the Temple",
      annunciation: "Feast of the Annunciation",
      crossFinding: "Appearance of the Holy Cross",
      entryEgypt: "Entry of Christ into Egypt",
      apostles: "Feast of the Apostles",
      transfiguration: "Feast of the Transfiguration",
      assumption: "Repose of the Virgin Mary",
      palmSunday: "Palm Sunday",
      holyThursday: "Holy Thursday",
      goodFriday: "Good Friday",
      holySaturday: "Joyous Saturday",
      easter: "Feast of the Resurrection",
      ascension: "Feast of the Ascension",
      pentecost: "Feast of Pentecost",
      jonahFast: "Fast of Jonah",
      greatLent: "Great Lent",
      apostlesFast: "Apostles' Fast",
      nativityFast: "Nativity Fast",
      assumptionFast: "Fast of the Virgin Mary",
      epiphanyEve: "Eve of the Epiphany",
    },
  },

  whatsapp: {
    diary: "Hello {name}, a reminder of your {kind} on {weekday}, {date}{at}. God bless you.",
    diaryAt: " at {time}",
    notRecorded: "not recorded",
    notAvailable: "not available",
    appointment:
      "Hello {name}, your next confession is on {weekday}, {date}. God bless you — we look forward to seeing you.",
  },

  members: {
    heading: "Members",
    searchShortcutLabel: "Focus the member search",
    searchShortcutLead: "Press",
    searchShortcutTrail: "to search",
    searchPlaceholder: "Search by name or phone number",
    searchLabel: "Search members by name or phone number",
    clearSearch: "Clear search",
    sort: "Sort",
    filterGroup: "Filter members",
    pageOf: "Page {current} of {total}",

    sortOptions: {
      attention: "Needs attention first",
      attentionLeast: "Needs attention least first",
      nameAsc: "Name: A → Z",
      nameDesc: "Name: Z → A",
      lastDesc: "Last confession: newest first",
      lastAsc: "Last confession: oldest first",
      dueAsc: "Limit ends: soonest first",
      dueDesc: "Limit ends: latest first",
      status: "Status",
    },

    columns: {
      number: "Number",
      name: "Name",
      phone: "Phone",
      last: "Last confession",
      limit: "Allowed interval",
      nextDue: "Next confession date",
      status: "Status",
      actions: "Actions",
    },

    cardTime: "Time",
    custom: "Custom",
    noPhone: "No phone",
    noPhoneLong: "No phone number",
    viewLabel: "View {name}",
    viewTooltip: "Edit or view member",
    record: "Record",
    /**
     * Two WhatsApp links, and the difference between them is the point. The
     * reminder carries the parish's saved wording; the plain link opens the chat
     * empty. Both are offered only to someone past their limit.
     *
     * The reminder is withheld for the reason the template forces: it states how
     * many days late they are, and on anyone else it would say they were zero days
     * overdue. The plain link is withheld for a plainer one — it is a follow-up
     * control, and a WhatsApp button on a member who is on time is a control with
     * nothing to do, so a roster where most rows carry one buries the few that
     * need chasing. That is the whole reason a roster exists.
     */
    /**
     * The reminder button, named for the channel it goes out on.
     *
     * The channel is in the name because a priest is looking at a roster, not at
     * a message, and "Remind" on its own does not say where pressing it goes.
     * It also separates the two buttons that both open WhatsApp: this one
     * carries the parish's saved wording, and the one beside it opens an empty
     * conversation.
     */
    remind: "Remind via WhatsApp",
    remindLabel: "Remind {name} via WhatsApp using the saved message",
    remindTooltip: "Open WhatsApp with the saved reminder",
    /**
     * The reminder, once it has been used.
     *
     * The wording has to make two things true at once: that the message has
     * already gone out, and that the button is still live. "Reminded" alone
     * would read as a past tense that disables the control, and a priest who
     * has decided to ask again — because nobody answered, or because a month
     * passed, or because they were not sure it went — must not be told by the
     * interface that they may not.
     */
    remindAgain: "Remind again via WhatsApp",
    remindedShort: "Reminded",
    remindedOn: "Last reminded via WhatsApp on {date}. Send again with the saved message.",
    remindedTooltip: "Reminder opened on {date} — this opens it again",
    extend: "Extend duration",
    extendTooltip: "Give more time, and take them off the past-the-limit list",
    extendMenu: "How much longer",
    extendedUntil: "Until {date}",
    undoExtension: "Take back the extension",
    undoExtensionLabel: "Take back the extension for {name}",
    whatsapp: "WhatsApp",
    whatsappLabel: "Open WhatsApp for {name} with no message",
    whatsappTooltip: "Open WhatsApp with no message",
    call: "Call",
    callLabel: "Call {name}",
    recordConfession: "Record attendance",
    moreActions: "More actions",
    moreActionsLabel: "More actions for {name}",
    viewDetails: "View details and history",
    editMember: "Edit member",
    editMemberLabel: "Edit {name}",
    extendBy: "Extend by {days}",
    extendToDate: "Extend to a specific date…",
    extendDateLabel: "Extend until",
    extendApply: "Extend",
    previouslyExtended: "Extended before",
    emptyTitleQuery: "No members found",
    emptyTitleNoQuery: "No members in this view",
    emptyBodyQuery:
      "Try a different name or phone number, or clear the current filters.",
    emptyBodyNoQuery:
      "Add a congregation member or choose another status filter.",
    clearAll: "Clear search and filters",

    drawer: {
      notFound: "Member not found or no longer available.",
      archiveConfirm: "Archive {name}? The record can be restored later.",
      loadingTitle: "Member details",
      close: "Close details",
      loading: "Loading member…",
      record: "Record confession",
      edit: "Edit member",
      remind: "Remind",
      remindLabel: "Remind {name} using the saved message",
      whatsapp: "WhatsApp",
      whatsappLabel: "Open WhatsApp for {name} with no message",
      summary: "Member summary",
      phone: "Phone",
      interval: "Interval",
      customInterval: "Custom interval",
      systemDefault: "System default",
      last: "Last confession",
      nextDue: "Next due date",
      daysSince: "Days since",
      daysRemaining: "Days remaining",
      note: "Administrative note",
      history: "Confession history",
      historyEmpty: "No confession has been recorded yet.",
      historyPrivacy:
        "History contains attendance dates only. This system does not store confession content or private counseling notes.",
      archiveWarning:
        "Archiving removes this member from the dashboard without deleting their data.",
      archive: "Archive member",
      archivePending: "Archiving…",
      deleteRecord: "Delete this record",
      deleteConfirm: "Delete the {date} record from the history? The last confession will be recalculated.",
      timelineLatest: "Latest",
      timelineFirst: "First recorded",
      historyTotal: "Recorded",
      historyAverage: "Average between visits",
      gapBetween: "{days} since the previous visit",
      gapLong: "Longer than the usual {days}",
      showAll: "Show all {count}",
      showFewer: "Show fewer",
    },

    nextDate: {
      label: "Next confession appointment (optional)",
      hint: "Leave empty to work it out from the allowed interval.",
      daysPlaceholder: "Number of days",
      pickDate: "Or pick the date from the calendar",
      suggest: "Nearest open day: {weekday} {date}",
      conflictWeekday: "Warning: no confessions on {weekday}.",
      conflictBlocked: "Warning: no confessions on this day. You have: {what}",
      conflictNote: "Note: you have this on that day: {what}",
      resultsOn: "Next confession: {date} · {weekday}",
    },

    recordDialog: {
      success: "{name} was recorded successfully.",
      undo: "Undo",
      undoPending: "Undoing…",
      eyebrow: "Attendance update",
      title: "Record confession for {name}?",
      body: "Only the date is saved. No confession details are requested.",
      close: "Close dialog",
      previous: "Previous",
      newDate: "Confession date",
      selectDate: "Select date",
      field: "Confession date",
      today: "Today",
      nextIs: "Next confession: {date} · {weekday}",
      sendAppointment: "Send the appointment on WhatsApp",
      duplicateWarning: "This date is already recorded. Choose a later date.",
      submit: "Confirm & record",
      pending: "Recording…",
      interval: "Interval: {days}",
    },

    form: {
      detailsTitle: "Member details",
      detailsBody: "Store only the information needed for attendance follow-up.",
      name: "Full name",
      phone: "Phone number",
      phonePlaceholder: "+20 100 123 4567",
      phoneHint:
        "Use 7–15 digits. A leading + is recommended for international numbers.",
      attendanceTitle: "Attendance settings",
      attendanceBody:
        "Leave the interval blank to follow the system default of {count} days.",
      interval: "Custom interval (days)",
      lastDate: "Last confession date",
      lastDateHint: "Optional. Future dates are not allowed.",
      adminTitle: "Administrative information",
      adminBody: "Optional scheduling or contact context only.",
      note: "Administrative note",
      notePlaceholder: "Example: prefers Saturday morning",
      noteHint:
        "Do not include confession content, sins, counseling details, or private religious notes.",
      privacyTitle: "Privacy reminder",
      privacyBody: "This form does not accept or store confession content.",
      save: "Add member",
      saveEdit: "Save changes",
      saving: "Saving…",
      updating: "Updating…",
    },

    archive: {
      restoreConfirm: "Restore {name} to the active member list?",
      deletePrompt:
        "Permanently delete {name}? This cannot be undone. Type {token} to confirm.",
      deleteToken: "DELETE",
      deletePasswordPrompt:
        "Enter your current administrator password to confirm permanent deletion.",
      emptyTitle: "No archived members",
      emptyBody: "Archived member records will appear here and remain recoverable.",
      last: "Last confession",
      archived: "Archived",
      restore: "Restore",
      delete: "Delete permanently",
    },
  },

  /**
   * The add/edit member form.
   *
   * The two privacy sentences here are not decoration. This is the only screen
   * where somebody types a parishioner's name into the system, so the boundary
   * between what may be written down and what may not has to be stated at the
   * point of entry rather than in a policy page nobody opens.
   */
  memberForm: {
    details: "Member details",
    detailsBody: "Store only the information needed for attendance follow-up.",
    name: "Full name",
    phone: "Phone number",
    phonePlaceholder: "+20 100 123 4567",
    phoneHint:
      "Use 7–15 digits. A leading + is recommended for international numbers.",
    attendance: "Attendance settings",
    customInterval: "Custom interval (days)",
    lastDate: "Last confession date",
    lastDateHint: "Optional. Future dates are not allowed.",
    admin: "Administrative information",
    adminBody: "Optional scheduling or contact context only.",
    note: "Administrative note",
    notePlaceholder: "Example: prefers Saturday morning",
    noteHint:
      "Do not include confession content, sins, counseling details, or private religious notes.",
    privacyTitle: "Privacy reminder",
    privacyBody: "This form does not accept or store confession content.",
  },

  /**
   * Bulk roster import.
   *
   * The copy here has one job beyond labelling things: making it unmistakable
   * that the file is read in the browser and that only a name and a phone
   * number ever leave it. A priest is about to hand a spreadsheet of their
   * congregation to a piece of software, and the most reassuring sentence on the
   * screen is the one that says what does not travel.
   */
  import: {
    pageTitle: "Import members",
    pageEyebrow: "Bulk entry",
    pageBody:
      "Load a spreadsheet of names and phone numbers. The file is read in your browser; only the name and phone columns are sent to this server.",
    choose: "Choose a file",
    change: "Choose a different file",
    dropHere: "or drop a file here",
    accepted: "Excel (.xlsx) or comma-separated text (.csv, .txt).",
    notAccepted:
      "The old .xls format is not supported. Open the file in Excel and save it as .xlsx.",
    fileTooLarge: "This file is larger than {max}.",
    unreadable: "This file could not be read as a spreadsheet.",
    reading: "Reading the file…",
    privacyTitle: "What leaves your browser",
    privacyBody:
      "Only the name and phone columns are sent. Every other column in the file is discarded without being looked at, and the file itself is never uploaded or stored.",
    columns: "Columns being imported",
    nameColumn: "Name",
    phoneColumn: "Phone",
    assumedColumns:
      "No column heading matched a name, so the first two columns are being used. Check the preview before importing.",
    noPhoneColumn: "No phone column was found. Members will be added without a number.",
    previewTitle: "Preview",
    rowsFound: "{count} rows found",
    willImport: "{count} will be imported",
    willSkip: "{count} will be skipped",
    columnRow: "Row",
    columnName: "Name",
    columnPhone: "Phone",
    columnOutcome: "Outcome",
    outcomeReady: "Will be imported",
    summaryTitle: "Import complete",
    importedOne: "1 member was added.",
    importedMany: "{count} members were added.",
    skippedOne: "1 row was skipped.",
    skippedMany: "{count} rows were skipped.",
    skippedHeading: "Skipped rows",
    skipRow: "Row {row}",
    duplicatesNote:
      "{count} of these matched a member who is already on the list.",
    nothingImported: "Nothing was added. Every row in the file was skipped.",
    startOver: "Import another file",
    goToMembers: "View the member list",
    confirmTitle: "Before you import",
    confirmBody:
      "Check the preview. Once a row is added it stays on the list until you archive or delete it — an import is not undone by a second import.",
    submit: "Import {count} members",
    submitting: "Importing…",
    noPhoneHint:
      "A member without a phone number can still be tracked; they simply cannot be sent a reminder.",
  },

  reports: {
    eyebrow: "Insights",
    title: "Reports",
    body: "Attendance over time. The daily work is on the dashboard.",
  },

  appointments: {
    title: "My appointments",
    body: "Baptisms, home visits and more. They show on the calendar and on today's card.",
    add: "Add appointment",
    adding: "Saving…",
    kind: "Kind",
    kinds: {
      MEETING: "Meeting",
      VISIT: "Visit",
      BAPTISM: "Baptism",
      WEDDING: "Wedding",
      VESPERS: "Vespers",
      REVIVAL: "Revival",
      PASTORAL: "Pastoral visit",
      CONFERENCE: "Conference",
      TRAVEL: "Travel",
      RETREAT: "Retreat",
      OCCASION: "Occasion",
      SPECIAL: "Special circumstances",
      OTHER: "Other",
    },
    blocks: "No confessions on this day",
    date: "From date",
    endDate: "To date (optional)",
    blockAll: "The whole appointment",
    blockPart: "Only part of it",
    blockFrom: "From",
    blockTo: "To",
    blocksRange: "No confessions from {from} to {to}",
    rangeTo: "to {date}",
    time: "Time (optional)",
    today: "Today's appointments",
    dayAppointments: "This day's appointments",
    dayEmpty: "No appointments on this day.",
    addOnDay: "Appointment on this day",
    closeDay: "Close",
    closedWeekday: "No confessions on {weekday}",
    who: "With whom (optional)",
    whoPlaceholder: "A name from the list, or write a note",
    sendReminder: "Send a reminder on WhatsApp",
    am: "AM",
    pm: "PM",
    otherType: "Kind of appointment",
    otherTypePlaceholder: "Write the kind of appointment",
    remove: "Remove appointment",
    edit: "Edit appointment",
    save: "Save changes",
    cancel: "Cancel",
    editing: "Edit appointment",
    removeConfirm: "Remove this appointment?",
    empty: "No appointments this month.",
    listTitle: "This month's appointments",
    showForm: "New appointment",
    hideForm: "Close",
  },

  copticCalendar: {
    eyebrow: "Calendar",
    title: "Almanac",
    body: "The Coptic date, feasts and fasts of every day, with the days you have marked as free of confessions.",
    today: "Today",
    thisMonth: "This month",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    monthLabel: "Month",
    yearLabel: "Year",
    go: "Show",
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    copticYear: "{year} A.M.",
    copticDay: "{day} {month}",
    todayTitle: "Today",
    legendFeast: "Feast",
    legendFast: "Fast",
    legendWeeklyFast: "Wednesday and Friday fast",
    legendBlocked: "No confessions",
    occasionsTitle: "This month's occasions",
    noOccasions: "No special feasts or fasts this month.",
    weeklyFast: "Wednesday and Friday fast",
    nothingToday: "No special occasion today.",
    openDay: "{date}",
  },

  bible: {
    eyebrow: "Holy Bible",
    title: "Holy Bible",
    body: "Search by testament, book, chapter and verse, or by words from the text. Vowel marks and the shape of the alef do not matter.",
    searchLabel: "Arabic words to find, or a reference: book, chapter and verse",
    queryPlaceholder: "Type words from the text",
    testament: "Testament",
    allTestaments: "Both",
    oldTestament: "Old Testament",
    newTestament: "New Testament",
    book: "Book",
    allBooks: "All books",
    chapter: "Chapter",
    allChapters: "All chapters",
    verse: "Verse",
    verseAny: "Verse number",
    search: "Search",
    reset: "Clear",
    resultsCount: "{count} results",
    noResults: "No verse has these words in the chosen range.",
    resultsRange: "Showing {from}–{to} of {total}",
    previousPage: "Previous",
    nextPage: "Next",
    previousChapter: "Previous chapter",
    nextChapter: "Next chapter",
    chapterTitle: "{book}, chapter {chapter}",
    verseRef: "{book} {chapter}:{verse}",
    deutero: "Deuterocanonical books",
    protocanon: "Protocanonical books",
    openChapter: "Open chapter",
    chapterMissing: "That chapter does not exist.",
    unavailable: "The Bible text has not been installed on this server yet.",
    startHint: "Pick a book to read, or type words to search.",
    source: "Vocalized Arabic text. Smith and Van Dyck for the sixty-six books.",
  },

  pages: {
    addMemberTitle: "Add member",
    addMemberEyebrow: "Congregation directory",
    addMemberBody: "Create a minimal attendance record. No confidential details are requested.",
    editMemberTitle: "Edit member",
    editMemberEyebrow: "Member record",
    editMemberTitleWithName: "Edit {name}",
    editMemberBody:
      "Changing the interval immediately recalculates the due date and status.",
    settingsTitle: "Settings",
    settingsEyebrow: "Workspace controls",
    settingsBody:
      "Configure follow-up rules, reminder copy, account security, and data controls.",
    viewArchived: "View archived members",
    archivedTitle: "Archived members",
    archivedEyebrow: "Member lifecycle",
    archivedBody:
      "Archived records are hidden from the dashboard but remain recoverable until permanently deleted.",
    backToSettings: "Back to settings",
    archiveHeading: "Minimal-data archive",
    archiveBody:
      "Restoring a member brings their dates and operational settings back to the active list. Permanent deletion requires the current administrator password and also removes the date history associated with that record.",
  },

  settings: {
    noConfessionDays: "Weekdays with no confessions as a rule",
    noConfessionDaysHint: "A red warning shows when an appointment falls on one of these days; you stay free to keep it.",
    general: "General",
    generalBody: "Default follow-up rules and date handling.",
    defaultInterval: "Default interval (days)",
    dueSoonThreshold: "Nearing-limit threshold (days)",
    timezone: "Timezone",
    dateFormat: "Date format",
    whatsapp: "WhatsApp reminder",
    whatsappBody:
      "Prepare a message for manual review and sending. The default is date-free.",
    countryCode: "Default country code",
    countryCodeHint:
      "Used when a local number starts with 0 and has no + prefix.",
    preview: "Preview",
    previewEmpty: "Your message preview will appear here.",
    previewNote: "Preview uses sample data and is not sent automatically.",
    template: "Message template",
    /**
     * The copy a new tenant starts with. It is a dictionary entry rather than a
     * constant because the person creating the tenant is the person who will
     * read this message for years, and a parish in Cairo should not have to
     * delete an English default before it can write its own Arabic one.
     */
    defaultTemplate:
      "Hello {{name}}, this is a gentle reminder from the attendance team. Please contact us when convenient. God bless you.",
    insertPlaceholder: "Insert template placeholder",
    templateHint:
      "The template must include {nameToken} and may not include sensitive spiritual details. Date placeholders are opt-in: when present, the message is placed in a third-party WhatsApp URL and is visible to the provider when the operator opens it.",
    data: "Data",
    dataBody: "Export only the fields needed for operational backup.",
    roster: "Active-member CSV roster",
    rosterBody:
      "Exports active members with name, phone, last date, interval, next due date, and status. This is not a database backup.",
    backup: "Encrypted database backup",
    backupBody:
      "Backups are taken by your database provider and are not downloaded from this page. Ask the operator to confirm that encrypted backups are enabled, that a retention period is set, and that a restore has actually been tested — an untested backup is a hypothesis, not a backup. Browser backup upload is intentionally disabled to reduce exposure.",
    applyNote: "Changes apply to all members using the system default.",
    save: "Save settings",
    saving: "Saving settings…",
    saved: "Settings saved.",

    export: {
      confirm:
        "Export the active-member roster? The CSV contains contact and attendance dates.",
      error: "Unable to export members.",
      success: "Active-member roster downloaded.",
      submit: "Export members CSV",
      pending: "Preparing export…",
      /**
       * Column headings of the downloaded file. They follow the reader's
       * language because the file is read in a spreadsheet, not in this
       * application — a roster header row in English would be foreign to the
       * person who has to reconcile it against the parish register.
       */
      columns: {
        name: "Name",
        phone: "Phone",
        lastDate: "Last confession date (YYYY-MM-DD)",
        interval: "Interval (days)",
        nextDue: "Next due date (YYYY-MM-DD)",
        status: "Status",
      },
    },

    language: {
      label: "Interface language",
      en: "English",
      ar: "العربية",
      // Signed out, nothing is stored on an account, so claiming otherwise here
      // would be a promise the page cannot keep. This variant says what is
      // actually true: the choice is remembered in this browser until sign-in.
      signedOutNote: "Remembered in this browser until you sign in.",
    },
  },

  security: {
    section: "Security",
    sectionBody: "Password, two-step verification and active session controls.",
    twoFactor: {
      title: "Two-step verification",
      body: "Optional. Adds a code from an authenticator app to signing in, so a stolen password alone is not enough.",
      statusOn: "On",
      statusOff: "Off",
      unavailable: "Two-step verification is not available on this server yet. The administrator needs to set TWO_FACTOR_ENCRYPTION_KEY.",
      enable: "Turn on",
      starting: "Preparing…",
      step1: "1. Add this account to an authenticator app (Google Authenticator, Microsoft Authenticator, Aegis…). Scan the code with the app's camera, enter the key by hand, or open the link on your phone:",
      qrLabel: "QR code for adding this account to an authenticator app",
      openLink: "Open in authenticator app",
      step2: "2. Enter the 6-digit code the app shows to finish.",
      codeLabel: "6-digit code",
      confirm: "Confirm and turn on",
      confirming: "Checking…",
      recoveryTitle: "Save your recovery codes",
      recoveryBody: "Each code works once if you lose your phone. They are shown only now — store them somewhere safe, away from the phone.",
      recoveryDone: "I have saved them",
      disableTitle: "Turn off",
      disableBody: "Enter your password and a current code (or a recovery code).",
      password: "Password",
      disable: "Turn off two-step verification",
      disabling: "Turning off…",
    },
    changeTitle: "Change password",
    changeBody: "Changing your password signs out every other active session.",
    currentPassword: "Current password",
    newPassword: "New password",
    passwordHint:
      "Use at least 8 characters, with letters and numbers.",
    change: "Change password",
    changing: "Changing…",
    sessionsTitle: "Active sessions",
    sessionsBody: "Sessions expire automatically after seven days.",
    thisDevice: "This device",
    anotherDevice: "Another device",
    current: "Current",
    signedIn: "Signed in {date}",
    expires: "Expires {date}",
    revoke: "Revoke",
    revoking: "Revoking…",
    revoked: "Session revoked.",
  },

  audit: {
    title: "Administrative activity",
    body: "Latest 25 actions. No names or confession details are logged.",
    colAction: "Action",
    colUser: "User",
    colMember: "Member ID",
    colTime: "Time",
    unknownAction: "Administrative action",
    formerUser: "Former user",
    empty: "No administrative actions have been recorded yet.",
    actions: {
      MEMBER_CREATED: "Member created",
      MEMBER_UPDATED: "Member updated",
      MEMBERS_IMPORTED: "Roster imported",
      CONFESSION_RECORDED: "Confession date recorded",
      CONFESSION_UNDONE: "Confession date taken back",
      MEMBER_ARCHIVED: "Member archived",
      MEMBER_RESTORED: "Member restored",
      MEMBER_PERMANENTLY_DELETED: "Member permanently deleted",
      SETTINGS_UPDATED: "Settings updated",
      PASSWORD_CHANGED: "Password changed",
      TWO_FACTOR_ENABLED: "Two-step verification turned on",
      TWO_FACTOR_DISABLED: "Two-step verification turned off",
      SESSION_REVOKED: "Session revoked",
      DATA_EXPORTED: "CSV exported",
      TENANT_CREATED: "Account reset",
      INVITE_REDEEMED: "Invitation redeemed",
      MEMBER_INVITED: "Person invited",
    },
  },

  dates: {
    noRecord: "No record",
  },

  /**
   * Server-returned messages. They live here too rather than in the server files
   * so that one phrase has exactly one translation, and so that the language of
   * an error always matches the language of the form that produced it.
   */
  /**
   * Confirmations returned by a server action. They are as much part of the
   * interface as the labels are, and a priest working in Arabic should not see
   * an English "Done." after a successful save.
   */
  success: {
    appointmentUpdated: "Appointment updated.",
    appointmentSaved: "Appointment saved to the calendar.",
    appointmentRemoved: "Appointment removed.",
    recorded: "Confession recorded.",
    confessionUndone: "Confession taken back.",
    confessionDeleted: "Record removed from the history.",
    archived: "Member archived.",
    restored: "Member restored.",
    extended: "Duration extended by {days} days. They will be due again then.",
    extendedTo: "Duration extended until {date}. They will be due again after that.",
    extensionRemoved: "Extension taken back.",
    deleted: "Member permanently deleted.",
    passwordChanged: "Password changed. Other sessions were signed out.",
    twoFactorEnabled: "Two-step verification is on.",
    twoFactorDisabled: "Two-step verification is off.",
    sessionRevoked: "Session revoked.",
    settingsSaved: "Settings saved.",
    resetSent:
      "If an account exists for that address, a reset link is on its way. It expires in one hour.",
    localeChanged: "Language updated.",
  },

  errors: {
    invalidDate: "Invalid date.",
    extensionNotOffered: "Choose one of the offered lengths: {list} days.",
    futureDate: "Confession date cannot be in the future.",
    archivedDuplicate:
      "A matching archived member already exists. Restore or edit that record.",
    noExtensionToUndo: "This member has no extension to take back.",
    activeDuplicate: "A member with this name and phone number already exists.",
    cannotAdd: "You cannot add members.",
    cannotEdit: "You cannot edit members.",
    cannotRecord: "You cannot record attendance.",
    cannotArchive: "You cannot archive members.",
    cannotRestore: "You cannot restore members.",
    adminOnlyDelete:
      "Only a tenant administrator can permanently delete a member.",
    passwordRequired: "Current password is required.",
    passwordIncorrect: "Current password is incorrect.",
    invalidTwoFactorCode: "That code is not valid. Check the app and try again.",
    twoFactorNotConfigured: "Two-step verification is not configured on this server.",
    twoFactorAlreadyEnabled: "Two-step verification is already on.",
    twoFactorSetup: "Unable to complete two-step verification. Please try again.",
    archiveOnlyDelete: "Only archived members can be permanently deleted.",
    memberNotFound: "Member not found.",
    activeMemberNotFound: "Active member not found.",
    archivedMemberNotFound: "Archived member not found.",
    recordNotFound: "That record no longer exists.",
    undoUnavailable:
      "This confession can no longer be taken back. Only the latest one, within {minutes} minutes of recording.",
    duplicateDate: "A confession is already recorded for this date.",
    outOfOrder:
      "The new date cannot be earlier than the latest recorded confession.",
    blockedRangeInvalid: "Choose a day from today onwards; a range may not exceed {max} days and must end after it starts.",
    appointmentNotFound: "That appointment does not exist or was already removed.",
    nextDateNotAfter: "The next confession date must be after the attendance date.",
    extensionNotFuture: "The extension date must be after today.",
    extensionTooFar: "An extension cannot run more than a year from today.",
    saveMember: "Unable to save member. Please try again.",
    updateMember: "Unable to update member. Please try again.",
    recordConfession: "Unable to record confession. Please try again.",
    archiveMember: "Unable to archive member. Please try again.",
    extendMember: "Unable to extend the duration. Please try again.",
    undoExtension: "Unable to take back the extension. Please try again.",
    undoConfession: "Unable to take back the confession. Please try again.",
    restoreMember: "Unable to restore member. Please try again.",
    deleteMember: "Unable to permanently delete member. Please try again.",
    invalidCredentials:
      "Invalid email or password. Try again later if the problem continues.",
    sessionExpired: "Your session has expired.",
    changePassword: "Password changed. Other sessions were signed out.",
    revokeSession: "Unable to revoke this session.",
    sessionNotFound: "Session not found or already expired.",
    createAccount: "Unable to create the account. Please try again.",
    saveAppointment: "Unable to save the appointment. Please try again.",
    emailTaken: "An account with this email address already exists.",
    resetSent:
      "If an account exists for that address, a reset link is on its way. It expires in one hour.",
    resetInvalid: "This reset link is invalid or has expired.",
    inviteInvalid: "This invitation code is not valid.",
    inviteExpired: "This invitation code has expired.",
    inviteUsed: "This invitation code has already been used.",
    adminOnlyInvite: "Only a tenant administrator can invite other people.",
    unknownRole: "Unknown role.",
    inviteNotFound: "Invitation not found.",
    adminOnly: "Only a tenant administrator can do that.",
    crossOriginExport: "Cross-origin export requests are not allowed.",
    authRequired: "Authentication required.",
    exportAccessRequired: "Export access is required.",
    rosterTooLarge:
      "The active-member roster is limited to {count} rows. Narrow the roster before exporting.",
    exportPostOnly: "Use POST to export the active-member roster.",
    importTooLarge:
      "A single import is limited to {max} rows. Split the file and import it in parts.",
    importEmpty: "The file contained no rows to import.",
    importUnreadable: "This file could not be read as a spreadsheet.",
    invalidInput: "Invalid input",
  },

  validation: {
    phoneInvalid: "Phone number is invalid",
    passwordMin: "Use at least 8 characters",
    passwordLower: "Add a lowercase letter",
    passwordUpper: "Add an uppercase letter",
    passwordNumber: "Add a number",
    passwordLetter: "Add a letter",
    passwordSymbol: "Add a symbol",
    inviteRequired: "An invitation code is required",
    nameRequired: "Full name is required",
    typeRequired: "Write the kind of appointment",
    dateRangeInvalid: "The end date must be after the start and the span at most a year",
    blockOutsideRange: "The days without confessions must fall inside the appointment",
    reasonRequired: "Write the reason",
    timezoneInvalid: "Invalid timezone",
    countryCodeInvalid: "Country code is invalid",
    templateRequired: "Message template is required",
    unknownPlaceholder: "Unknown placeholder: {token}",
    templateNeedsName: "The template must include {nameToken}",
    thresholdTooHigh:
      "The nearing-limit threshold must be less than the default interval",
    passwordSame: "New password must be different",
    emailInvalid: "Invalid email address",
    tooLong: "Must be at most {max} characters",
    tooShort: "Must be at least {min} characters",
    nameTooLong: "Name is too long",
    duplicateInFile: "Already on this list",
  },
};

export type Dictionary = typeof en;
export default en;
