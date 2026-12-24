/**
 * Chrome message catalog for the `ml` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: 'ഉള്ളടക്കത്തിലേക്ക് പോകുക',
  homeLinkLabel: 'ഹോം',
  primaryNavigationLabel: 'പ്രധാനം',
  footerNavigationLabel: 'ഫൂട്ടർ',
  breadcrumbNavigationLabel: 'ബ്രെഡ്ക്രമ്പ്',
  paginationNavigationLabel: 'പേജുകൾ',
  previousPageLabel: 'മുമ്പത്തേത്',
  nextPageLabel: 'അടുത്തത്',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `പേജ് ${current} / ${total}`,
  authorsSectionLabel: 'എഴുത്തുകാർ',
  tagsSectionLabel: 'ടാഗുകൾ',
  seriesSectionLabel: 'പരമ്പര',
  archiveSectionLabel: 'ആർക്കൈവ്',
  indexHeading: 'എല്ലാ ലേഖനങ്ങളും',
  authorsIndexLabel: 'എഴുത്തുകാർ',
  tagIndexLabelPrefix: 'ടാഗ്:',
  seriesIndexLabelPrefix: 'പരമ്പര:',
  archiveYearLabelPrefix: 'ആർക്കൈവ്:',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `${displayName} - പരിചയം`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `എഴുതിയത്: ${displayName}`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe, പുതിയ ടാബിൽ തുറക്കും',
  footerLegalLabel: 'നിയമപരം',
  termsLinkLabel: 'നിബന്ധനകൾ',
  privacyLinkLabel: 'സ്വകാര്യത',
  consentRegionLabel: 'സ്വകാര്യതാ തിരഞ്ഞെടുപ്പുകൾ',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `വായനക്കാരെ മനസ്സിലാക്കാൻ ഈ സൈറ്റ് ${providerName} ഉപയോഗിക്കാൻ ആഗ്രഹിക്കുന്നു. നിങ്ങൾ അംഗീകരിക്കുന്നതുവരെ ഒന്നും ലോഡ് ചെയ്യില്ല, തിരഞ്ഞെടുപ്പ് എപ്പോൾ വേണമെങ്കിലും ഫൂട്ടറിൽ നിന്ന് മാറ്റാം.`,
  consentAcceptLabel: 'അനലിറ്റിക്സ് അംഗീകരിക്കുക',
  consentAcceptAllLabel: 'അംഗീകരിക്കുക',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `പരസ്യങ്ങൾ കാണിക്കാൻ ഈ സൈറ്റ് ${ads} ഉപയോഗിക്കാൻ ആഗ്രഹിക്കുന്നു. നിങ്ങൾ അംഗീകരിക്കുന്നതുവരെ ഒന്നും ലോഡ് ചെയ്യില്ല, തിരഞ്ഞെടുപ്പ് എപ്പോൾ വേണമെങ്കിലും ഫൂട്ടറിൽ നിന്ന് മാറ്റാം.`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `പരസ്യങ്ങൾ കാണിക്കാൻ ${ads}, വായനക്കാരെ മനസ്സിലാക്കാൻ ${analytics} എന്നിവ ഉപയോഗിക്കാൻ ഈ സൈറ്റ് ആഗ്രഹിക്കുന്നു. നിങ്ങൾ അംഗീകരിക്കുന്നതുവരെ ഒന്നും ലോഡ് ചെയ്യില്ല, തിരഞ്ഞെടുപ്പ് എപ്പോൾ വേണമെങ്കിലും ഫൂട്ടറിൽ നിന്ന് മാറ്റാം.`,
  consentDeclineLabel: 'നിരസിക്കുക',
  consentOpenLabel: 'സ്വകാര്യതാ തിരഞ്ഞെടുപ്പുകൾ',
  errorPageHeading: 'പേജ് കണ്ടെത്താനായില്ല',
  errorPageBody:
    'നിങ്ങൾ തിരഞ്ഞ പേജ് കണ്ടെത്താനായില്ല. അത് മാറ്റുകയോ പേര് മാറ്റുകയോ നീക്കം ചെയ്യുകയോ ചെയ്തിരിക്കാം.',
  errorPageReturnHomeLabel: 'ഹോം പേജിലേക്ക് മടങ്ങുക',
  errorPageArchiveLabel: 'എല്ലാ പോസ്റ്റുകളും കാണുക',
  followEmailPrompt: 'ഇമെയിൽ ആണോ ഇഷ്ടം?',
  appearanceControlLabel: 'രൂപം',
  appearanceModeLightLabel: 'ലൈറ്റ്',
  appearanceModeDarkLabel: 'ഡാർക്ക്',
  appearanceModeSystemLabel: 'സിസ്റ്റം',
  searchButtonLabel: 'തിരയുക',
  searchButtonAriaLabel: 'ലേഖനങ്ങൾ തിരയുക',
  searchPlaceholderLabel: 'പ്രസിദ്ധീകരണത്തിൽ തിരയുക',
  searchEmptyLabel: 'നിങ്ങളുടെ തിരച്ചിലിനോട് യോജിക്കുന്ന ലേഖനങ്ങളില്ല.',
  searchUnavailableLabel: 'തിരച്ചിൽ ഇപ്പോൾ ലഭ്യമല്ല.',
  copyCodeLabel: 'പകർത്തുക',
  copiedLabel: 'പകർത്തി',
  linkCopiedLabel: 'ലിങ്ക് പകർത്തി.',
  copyBlockedLabel:
    'ഇവിടെ പകർത്തുന്നത് തടഞ്ഞിരിക്കുന്നു. വിലാസം ബ്രൗസറിൽ നിന്ന് പകർത്തുക.',
  codeSelectedLabel:
    'കോഡ് തിരഞ്ഞെടുത്തു. പകർത്താൻ Ctrl C അല്ലെങ്കിൽ Command C അമർത്തുക.',
  savedLabel: 'പിന്നീട് വായിക്കാൻ സൂക്ഷിച്ചു.',
  unsavedLabel: 'സൂക്ഷിച്ച ലേഖനങ്ങളിൽ നിന്ന് നീക്കി.',
  menuSummaryLabel: 'മെനു',
  featuredLabel: 'തിരഞ്ഞെടുത്തത്',
  readEssayLabel: 'ലേഖനം വായിക്കുക',
  latestHeading: 'ഏറ്റവും പുതിയത്',
  moreArticlesHeading: 'കൂടുതൽ ലേഖനങ്ങൾ',
  browseByTagLabel: 'ടാഗ് അനുസരിച്ച് കാണുക',
  seriesCardLabel: 'പരമ്പര',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `${count} ഭാഗങ്ങൾ`,
  startSeriesLabel: 'ഭാഗം 1 മുതൽ തുടങ്ങുക',
  newsletterLabel: 'ന്യൂസ്‌ലെറ്റർ',
  newsletterActionLabel: 'സബ്സ്ക്രൈബ് ചെയ്യുക',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `${minutes} മിനിറ്റ് വായന`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `ഭാഗം ${part} / ${total}`,
  onThisPageLabel: 'ഈ പേജിൽ',
  writtenByLabel: 'എഴുതിയത്',
  aboutTheAuthorLabel: 'എഴുത്തുകാരനെക്കുറിച്ച്',
  youAreHereLabel: 'നിങ്ങൾ ഇവിടെയാണ്',
  newerArticleLabel: 'പുതിയത്',
  olderArticleLabel: 'പഴയത്',
  moreArticlesNavigationLabel: 'കൂടുതൽ ലേഖനങ്ങൾ',
  keepReadingHeading: 'വായന തുടരുക',
  summaryHeading: 'സംഗ്രഹം',
  faqHeading: 'ചോദ്യങ്ങളും ഉത്തരങ്ങളും',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `${tag} - കൂടുതൽ`,
  interactionsHeading: 'പ്രതികരണങ്ങൾ',
  reactionsGroupLabel: 'റിയാക്ഷനുകൾ',
  likeLabel: 'ഇഷ്ടപ്പെട്ടു',
  commentsHeading: 'ചർച്ച',
  interactionsNeedScriptNotice:
    'റിയാക്ഷനുകൾക്കും കമന്റുകൾക്കും JavaScript ആവശ്യമാണ്.',
  showMoreCommentsLabel: 'കൂടുതൽ കമന്റുകൾ കാണിക്കുക',
  shareLabel: 'പങ്കിടുക',
  copyLinkLabel: 'ഈ ലേഖനത്തിന്റെ ലിങ്ക് പകർത്തുക',
  saveForLaterLabel: 'പിന്നീടുള്ളതിനായി സൂക്ഷിക്കുക',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `${network}-ൽ പങ്കിടുക`,
  shareByEmailLabel: 'ഇമെയിൽ വഴി പങ്കിടുക',
  shareNativeLabel: 'ഈ ലേഖനം പങ്കിടുക',
  followLabel: 'പിന്തുടരുക',
  followingLabel: 'പിന്തുടരുന്നു',
  unfollowLabel: 'പിന്തുടരൽ നിർത്തുക',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `${name} എന്നയാളെ പിന്തുടരുക`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `${name} എന്നയാളെ പിന്തുടരുന്നത് നിർത്തുക`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) =>
    `ഇപ്പോൾ നിങ്ങൾ ${name} എന്നയാളെ പിന്തുടരുന്നു.`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) =>
    `നിങ്ങൾ ഇനി ${name} എന്നയാളെ പിന്തുടരുന്നില്ല.`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) => `${count} ഫോളോവർമാർ`,
  followersTeamHint: 'ഇത് നിങ്ങളുടെ സൈറ്റിന്റെ ടീമിന് മാത്രമേ കാണാനാകൂ',
  followDisabledMessage: 'ഈ സൈറ്റിൽ ഇപ്പോൾ പിന്തുടരാൻ കഴിയില്ല.',
  followAuthorMissingMessage: 'ഈ എഴുത്തുകാരനെ ഇപ്പോൾ പിന്തുടരാൻ കഴിയില്ല.',
  audienceNetworkError: 'Galascribe-ൽ എത്താനായില്ല. വീണ്ടും ശ്രമിക്കുക.',
  audienceRateLimited:
    'വളരെയധികം ശ്രമങ്ങൾ. അൽപ്പസമയത്തിനു ശേഷം വീണ്ടും ശ്രമിക്കുക.',
  audienceGenericError: 'എന്തോ കുഴപ്പം സംഭവിച്ചു. വീണ്ടും ശ്രമിക്കുക.',
  audienceStorageBlocked:
    'സൈൻ ഇൻ ചെയ്യാൻ ഈ സൈറ്റിന് ആവശ്യമായ സ്റ്റോറേജ് നിങ്ങളുടെ ബ്രൗസർ തടഞ്ഞു.',
  audienceSignInUnsupported: 'ഈ ബ്രൗസറിന് ഈ പേജിൽ സൈൻ ഇൻ ചെയ്യാൻ കഴിയില്ല.',
  audienceSignInFailed: 'സൈൻ ഇൻ പൂർത്തിയായില്ല. വീണ്ടും ശ്രമിക്കുക.',
  audienceSignInInvalid:
    'ആ സൈൻ ഇൻ ലിങ്ക് സാധുവായിരുന്നില്ല. വീണ്ടും ശ്രമിക്കുക.',
  honeypotLabel: 'ഈ ഫീൽഡ് ഒഴിച്ചിടുക',
  fieldRequiredMessage: 'ഈ ഫീൽഡ് ആവശ്യമാണ്.',
  fieldInvalidMessage: 'ഈ ഫീൽഡ് പരിശോധിക്കുക.',
  newsletterEmailLabel: 'ഇമെയിൽ വിലാസം',
  newsletterCheckInbox: 'സ്ഥിരീകരിക്കാൻ ഇൻബോക്സ് പരിശോധിക്കുക',
  newsletterFullMessage:
    'ഈ ന്യൂസ്‌ലെറ്റർ ഇപ്പോൾ പുതിയ വരിക്കാരെ സ്വീകരിക്കുന്നില്ല.',
  newsletterEmailInvalid: 'സാധുവായ ഇമെയിൽ വിലാസം നൽകുക.',
  contactLinkLabel: 'ബന്ധപ്പെടുക',
  contactPageTitle: 'ബന്ധപ്പെടുക',
  contactDefaultIntro:
    'ചോദ്യമോ പറയാനുള്ളതോ ഉണ്ടോ? സന്ദേശം അയയ്ക്കൂ, എഴുത്തുകാരൻ ഇമെയിലിൽ മറുപടി നൽകും.',
  contactNameLabel: 'പേര്',
  contactEmailLabel: 'ഇമെയിൽ',
  contactMessageLabel: 'സന്ദേശം',
  contactWebsiteLabel: 'വെബ്സൈറ്റ് (ഓപ്ഷണൽ)',
  contactPhoneLabel: 'ഫോൺ (ഓപ്ഷണൽ)',
  contactSubmitLabel: 'സന്ദേശം അയയ്ക്കുക',
  contactNoscript:
    'ഈ ഫോമിന് JavaScript ആവശ്യമാണ്. സന്ദേശം അയയ്ക്കാൻ അത് ഓണാക്കുക.',
  contactSent: 'നന്ദി, നിങ്ങളുടെ സന്ദേശം അയച്ചു.',
  contactUnavailable: 'ഈ ഫോം ഇപ്പോൾ സന്ദേശങ്ങൾ സ്വീകരിക്കുന്നില്ല.',
  contactRateLimited:
    'ഇവിടെ നിന്ന് വളരെയധികം സന്ദേശങ്ങൾ വന്നു. പിന്നീട് വീണ്ടും ശ്രമിക്കുക.',
  contactMessageLinks:
    'നിങ്ങളുടെ സന്ദേശത്തിൽ പരമാവധി രണ്ട് ലിങ്കുകൾ മാത്രമേ പാടുള്ളൂ.',
  tagListLabel: 'ടാഗുകൾ',
  tagKickerLabel: 'ടാഗ്',
  seriesKickerLabel: 'പരമ്പര',
  archiveKickerLabel: 'ആർക്കൈവ്',
  authorKickerLabel: 'എഴുത്തുകാരൻ',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) => `${count} ലേഖനങ്ങൾ`,
  emptyListingLabel: 'ഇതുവരെ ലേഖനങ്ങളില്ല.',
  editionsNavigationLabel: 'പതിപ്പുകൾ',
  editionOriginalLabel: 'യഥാർത്ഥം',
  editionQuickReadLabel: 'ചുരുക്ക വായന',
  editionStandardLabel: 'സാധാരണം',
  editionDeepDiveLabel: 'ആഴത്തിലുള്ള വായന',
  editionNoticeLabel:
    'നിർമ്മിച്ച പതിപ്പ്, എഴുത്തുകാരൻ പരിശോധിച്ചത്; യഥാർത്ഥ ലേഖനമാണ് അടിസ്ഥാനം',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title} (${edition})`,
  aboutPageTitle: 'പരിചയം',
  aboutLinkLabel: 'പരിചയം',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `പുതുക്കിയത്: ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `“${tag}” ടാഗുള്ള ലേഖനങ്ങൾ`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${publication}-ൽ ${tag} ടാഗുള്ള ${count} ലേഖനങ്ങൾ.`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}, ${publication}-ലെ ${count} ഭാഗങ്ങളുള്ള പരമ്പര.`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `ആർക്കൈവ് ${year}`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${publication}-ൽ ${year}-ൽ പ്രസിദ്ധീകരിച്ച ${count} ലേഖനങ്ങൾ.`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `${publication}-ൽ ${name} എഴുതിയ ലേഖനങ്ങൾ.`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `${publication}-ൽ ഉൾപ്പെടുത്തിയ ${count} വിഷയങ്ങൾ കാണുക.`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `${publication}-ൽ പ്രസിദ്ധീകരിച്ച ${count} പരമ്പരകൾ കാണുക.`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `${publication}-ലെ എല്ലാ ലേഖനങ്ങളും, ആകെ ${count}, വർഷം അനുസരിച്ച്.`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) =>
    `${publication}-ലെ എല്ലാ ലേഖനങ്ങളും, പുതിയത് ആദ്യം.`,
  exploreColumnLabel: 'അന്വേഷിക്കുക',
  rssFeedLabel: 'RSS ഫീഡ്',
  languageKickerLabel: 'ഭാഷ',
  languageSwitcherLabel: 'ഭാഷകൾ',
  languageChipsLabel: 'ലഭ്യമായ ഭാഷകൾ',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${publication}-ൽ ${language} ഭാഷയിലുള്ള ${count} ലേഖനങ്ങൾ.`,
  postRemovedHeading: 'ഈ പോസ്റ്റ് നീക്കം ചെയ്തു',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `ഇത് ${date} ന് നീക്കം ചെയ്തു.`,
  postRemovedHomeLabel: 'ഹോം പേജിലേക്ക് പോകുക',
  versionPageHeading: 'സൈറ്റ് പതിപ്പ്',
  versionTemplateLabel: 'ടെംപ്ലേറ്റ്',
  versionThemeLabel: 'തീം',
  versionSchemasLabel: 'സ്കീമകൾ',
  versionToolchainLabel: 'പബ്ലിഷ് ടൂൾചെയിൻ',
  versionCommitLabel: 'സോഴ്സ് കമ്മിറ്റ്',
  versionBuiltAtLabel: 'നിർമ്മിച്ച സമയം',
  listenNavLabel: 'കേൾക്കുക',
  listenNavCurrentLabel: 'ഈ ലേഖനം കേൾക്കുക',
  listenInviteTitle: 'കൈകൾ തിരക്കിലാണോ? പകരം കേൾക്കൂ.',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `ഈ ലേഖനം ${minutes} മിനിറ്റ് ദൈർഘ്യമുള്ള സംഭാഷണമായും ലഭ്യമാണ്. യാത്രയ്ക്കും വ്യായാമത്തിനും പാത്രം കഴുകുമ്പോഴും അനുയോജ്യം.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `ഈ ലേഖനം ${minutes} മിനിറ്റ് ദൈർഘ്യമുള്ള വായനയായും ലഭ്യമാണ്. യാത്രയ്ക്കും വ്യായാമത്തിനും പാത്രം കഴുകുമ്പോഴും അനുയോജ്യം.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `ഈ ലേഖനം ${minutes} മിനിറ്റ് ദൈർഘ്യമുള്ള സംവാദമായും ലഭ്യമാണ്. യാത്രയ്ക്കും വ്യായാമത്തിനും പാത്രം കഴുകുമ്പോഴും അനുയോജ്യം.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `ഈ ലേഖനം ${minutes} മിനിറ്റ് ദൈർഘ്യമുള്ള സ്കിറ്റായും ലഭ്യമാണ്. യാത്രയ്ക്കും വ്യായാമത്തിനും പാത്രം കഴുകുമ്പോഴും അനുയോജ്യം.`,
  listenInvitePlayLabel: 'പ്ലേ ചെയ്യുക',
  listenInviteDeclineLabel: 'വേണ്ട, നന്ദി',
  listenInviteNote: 'AI ശബ്ദങ്ങൾ, ഈ ലേഖനത്തിൽ നിന്ന് രൂപാന്തരപ്പെടുത്തിയത്.',
  listenInviteCloseLabel: 'ഇപ്പോൾ അടയ്ക്കുക',
  listenPlayerRegionLabel: 'ഓഡിയോ പ്ലേയർ',
  listenPlayerNowPlayingLabel: 'ഇപ്പോൾ പ്ലേ ചെയ്യുന്നു',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${count}-ൽ ${index}`,
  listenPlayerPlayLabel: 'പ്ലേ',
  listenPlayerPauseLabel: 'താൽക്കാലികമായി നിർത്തുക',
  listenPlayerBackLabel: '15 സെക്കൻഡ് പിന്നോട്ട്',
  listenPlayerPreviousLabel: 'മുൻ എപ്പിസോഡ്',
  listenPlayerNextLabel: 'അടുത്ത എപ്പിസോഡ്',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `പ്ലേബാക്ക് വേഗം ${rate}×`,
  listenPlayerSeekLabel: 'സ്ഥാനം',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${total}-ൽ ${elapsed}`,
  listenPlayerCloseLabel: 'നിർത്തി അടയ്ക്കുക',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `പ്ലേ ചെയ്യുന്നു: ${title}`,
  listenListHeading: 'ഈ ബ്ലോഗ് കേൾക്കുക',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count} എപ്പിസോഡുകൾ · ${duration}`,
  listenListPlayAllLabel: 'എല്ലാം പ്ലേ ചെയ്യുക',
  listenListShuffleLabel: 'ഷഫിൾ',
  listenListOrderLabel: 'ക്രമം',
  listenListNewestLabel: 'പുതിയവ ആദ്യം',
  listenListOldestLabel: 'പഴയവ ആദ്യം',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `എല്ലാ ${count}-ഉം കാണിക്കുക`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `${title} പ്ലേ ചെയ്യുക`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes} മിനിറ്റ്`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) =>
    `${hours} മണിക്കൂർ ${minutes} മിനിറ്റ്`,
  previewNotSavedLabel: 'പ്രിവ്യൂ മാത്രം. ഒന്നും സംരക്ഷിച്ചിട്ടില്ല.',
  previewSignInUnavailableLabel: 'പ്രിവ്യൂവിൽ സൈൻ ഇൻ ലഭ്യമല്ല',
  previewNotPublishedLabel: 'ഈ പേജ് ഇതുവരെ പ്രസിദ്ധീകരിച്ചിട്ടില്ല',
  previewAudioUnavailableLabel: 'പോസ്റ്റ് പ്രസിദ്ധീകരിച്ചാൽ ഓഡിയോ പ്ലേ ചെയ്യും',
  videoPlayLabel: 'വീഡിയോ പ്ലേ ചെയ്യുക',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `${provider}-ൽ കാണുക`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `${site}-ൽ വായിക്കുക`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `PDF ഡൗൺലോഡ് ചെയ്യുക (${size})`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `${site} ശുപാർശ ചെയ്യുന്നു`,
  recommendationVisitLabel: 'സന്ദർശിക്കുക',
  commentLikeLabel: 'ഇഷ്ടം',
  commentUnlikeLabel: 'ഇഷ്ടം പിൻവലിക്കുക',
  commentPinnedLabel: 'പിൻ ചെയ്തത്',
  commentTeamLabel: 'ടീം',
  commentTeamReadingLabel: 'ഈ സൈറ്റിന്റെ ടീമിൽ നിന്ന്',
  commentSortLabel: 'അഭിപ്രായങ്ങൾ ക്രമീകരിക്കുക',
  commentSortNewestLabel: 'ഏറ്റവും പുതിയത്',
  commentSortOldestLabel: 'ഏറ്റവും പഴയത്',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `ആകെ വോട്ടുകൾ: ${n}`,
  pollYourVoteLabel: 'നിങ്ങളുടെ വോട്ട്',
  pollChangeHintLabel: 'വോട്ട് മാറ്റാൻ മറ്റൊരു ഓപ്ഷൻ തിരഞ്ഞെടുക്കുക.',
  pollSavedLabel: 'നിങ്ങളുടെ വോട്ട് സേവ് ചെയ്തു.',
  headingLinkLabel: 'ഈ വിഭാഗത്തിലേക്കുള്ള ലിങ്ക്',
  diagramAlt: 'ഡയഗ്രം',
  calloutNoteLabel: 'കുറിപ്പ്',
  calloutTipLabel: 'നുറുങ്ങ്',
  calloutImportantLabel: 'പ്രധാനം',
  calloutWarningLabel: 'മുന്നറിയിപ്പ്',
  calloutCautionLabel: 'ജാഗ്രത',
  diagramOpenLabel: 'ഡയഗ്രം തുറക്കുക',
  diagramCloseLabel: 'അടയ്ക്കുക',
  diagramZoomInLabel: 'വലുതാക്കുക',
  diagramZoomOutLabel: 'ചെറുതാക്കുക',
  diagramFitLabel: 'സ്ക്രീനിന് അനുയോജ്യമാക്കുക',
  readerTextSizeLabel: 'ടെക്സ്റ്റ് വലുപ്പം',
  readerPaperLabel: 'കടലാസ്',
  readerScreenLabel: 'സ്ക്രീൻ',
  readerCommentsLabel: 'അഭിപ്രായങ്ങൾ',
  readerTextScreenLabel: 'ടെക്സ്റ്റും സ്ക്രീനും',
  readerContentsLabel: 'ഉള്ളടക്കം',
  bookOpenLabel: 'കഥ തുറക്കുക',
  bookReadAgainLabel: 'വീണ്ടും വായിക്കുക',
  bookBackToLabel: (site) => `${site} ലേക്ക് മടങ്ങുക`,
  bookNextStoryLabel: (title) => `അടുത്ത കഥ: ${title}`,
  bookTheEndLabel: 'അവസാനം',
  bookByLabel: (authors) => `എഴുതിയത് ${authors}`,
  bookMinutesLeftLabel: (minutes) => `ഏകദേശം ${minutes} മിനിറ്റ് ബാക്കി`,
  bookNightLabel: 'രാത്രി',
  bookWhiteLabel: 'വെള്ള',
  bookGoToPageLabel: 'പേജിലേക്ക് പോകുക',
  bookPickPageLabel: 'ഒരു പേജ് തിരഞ്ഞെടുക്കുക',
  bookCloseLabel: 'അടയ്ക്കുക',
  bookCoverLabel: 'കവർ',
  bookConversationLabel: (count) => `സംഭാഷണം (${count})`,
  libraryHeading: 'ലൈബ്രറി',
  libraryCollectionsLabel: 'ശേഖരങ്ങൾ',
  libraryViewLabel: 'കാഴ്ച',
  libraryShowAsLabel: 'ഇങ്ങനെ കാണിക്കുക',
  libraryListLabel: 'പട്ടിക',
  libraryCoversLabel: 'കവറുകൾ',
  libraryNewLabel: 'പുതിയത്',
  libraryReadLabel: 'വായിച്ചു',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('ml', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(
      new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      ),
    );
  },
});
