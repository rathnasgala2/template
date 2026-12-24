/**
 * Chrome message catalog for the `ne` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: 'सामग्रीमा जानुहोस्',
  homeLinkLabel: 'गृहपृष्ठ',
  primaryNavigationLabel: 'मुख्य',
  footerNavigationLabel: 'फुटर',
  breadcrumbNavigationLabel: 'ब्रेडक्रम्ब',
  paginationNavigationLabel: 'पृष्ठ सङ्ख्या',
  previousPageLabel: 'अघिल्लो',
  nextPageLabel: 'अर्को',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `पृष्ठ ${current} / ${total}`,
  authorsSectionLabel: 'लेखकहरू',
  tagsSectionLabel: 'ट्यागहरू',
  seriesSectionLabel: 'शृङ्खला',
  archiveSectionLabel: 'अभिलेख',
  indexHeading: 'सबै लेख',
  authorsIndexLabel: 'लेखकहरू',
  tagIndexLabelPrefix: 'ट्याग:',
  seriesIndexLabelPrefix: 'शृङ्खला:',
  archiveYearLabelPrefix: 'अभिलेख:',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `${displayName} को बारेमा`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `${displayName} द्वारा`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe, नयाँ ट्याबमा खुल्छ',
  footerLegalLabel: 'कानुनी',
  termsLinkLabel: 'सर्तहरू',
  privacyLinkLabel: 'गोपनीयता',
  consentRegionLabel: 'गोपनीयता रोजाइ',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `यो साइटले पाठकहरूलाई बुझ्न ${providerName} प्रयोग गर्न चाहन्छ। तपाईंले स्वीकार नगरेसम्म केही पनि लोड हुँदैन, र तपाईं फुटरबाट जुनसुकै बेला आफ्नो रोजाइ बदल्न सक्नुहुन्छ।`,
  consentAcceptLabel: 'एनालिटिक्स स्वीकार गर्नुहोस्',
  consentAcceptAllLabel: 'स्वीकार गर्नुहोस्',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `यो साइटले विज्ञापन देखाउन ${ads} प्रयोग गर्न चाहन्छ। तपाईंले स्वीकार नगरेसम्म केही पनि लोड हुँदैन, र तपाईं फुटरबाट जुनसुकै बेला आफ्नो रोजाइ बदल्न सक्नुहुन्छ।`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `यो साइटले विज्ञापन देखाउन ${ads} र पाठकहरूलाई बुझ्न ${analytics} प्रयोग गर्न चाहन्छ। तपाईंले स्वीकार नगरेसम्म केही पनि लोड हुँदैन, र तपाईं फुटरबाट जुनसुकै बेला आफ्नो रोजाइ बदल्न सक्नुहुन्छ।`,
  consentDeclineLabel: 'अस्वीकार गर्नुहोस्',
  consentOpenLabel: 'गोपनीयता रोजाइ',
  errorPageHeading: 'पृष्ठ फेला परेन',
  errorPageBody:
    'तपाईंले खोजेको पृष्ठ फेला परेन। यसलाई सारिएको, नाम बदलिएको वा हटाइएको हुन सक्छ।',
  errorPageReturnHomeLabel: 'गृहपृष्ठमा फर्कनुहोस्',
  errorPageArchiveLabel: 'सबै पोस्ट हेर्नुहोस्',
  followEmailPrompt: 'इमेल रुचाउनुहुन्छ?',
  appearanceControlLabel: 'स्वरूप',
  appearanceModeLightLabel: 'उज्यालो',
  appearanceModeDarkLabel: 'अँध्यारो',
  appearanceModeSystemLabel: 'सिस्टम',
  searchButtonLabel: 'खोज्नुहोस्',
  searchButtonAriaLabel: 'लेखहरू खोज्नुहोस्',
  searchPlaceholderLabel: 'प्रकाशनमा खोज्नुहोस्',
  searchEmptyLabel: 'तपाईंको खोजसँग मिल्ने कुनै लेख छैन।',
  searchUnavailableLabel: 'खोज अहिले उपलब्ध छैन।',
  copyCodeLabel: 'कपी गर्नुहोस्',
  copiedLabel: 'कपी भयो',
  linkCopiedLabel: 'लिङ्क कपी भयो।',
  copyBlockedLabel:
    'यहाँ कपी गर्न रोकिएको छ। ठेगाना आफ्नो ब्राउजरबाट कपी गर्नुहोस्।',
  codeSelectedLabel: 'कोड चयन भयो। कपी गर्न Ctrl C वा Command C थिच्नुहोस्।',
  savedLabel: 'पछिका लागि सुरक्षित गरियो।',
  unsavedLabel: 'सुरक्षित लेखहरूबाट हटाइयो।',
  menuSummaryLabel: 'मेनु',
  featuredLabel: 'विशेष',
  readEssayLabel: 'निबन्ध पढ्नुहोस्',
  latestHeading: 'पछिल्ला',
  moreArticlesHeading: 'थप लेखहरू',
  browseByTagLabel: 'ट्यागअनुसार हेर्नुहोस्',
  seriesCardLabel: 'शृङ्खला',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `${count} भाग`,
  startSeriesLabel: 'भाग १ बाट सुरु गर्नुहोस्',
  newsletterLabel: 'न्युजलेटर',
  newsletterActionLabel: 'सदस्यता लिनुहोस्',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `${minutes} मिनेट पढाइ`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `भाग ${part} / ${total}`,
  onThisPageLabel: 'यो पृष्ठमा',
  writtenByLabel: 'लेखक',
  aboutTheAuthorLabel: 'लेखकको बारेमा',
  youAreHereLabel: 'तपाईं यहाँ हुनुहुन्छ',
  newerArticleLabel: 'नयाँ',
  olderArticleLabel: 'पुरानो',
  moreArticlesNavigationLabel: 'थप लेखहरू',
  keepReadingHeading: 'पढ्दै जानुहोस्',
  summaryHeading: 'सारांश',
  faqHeading: 'प्रश्न र उत्तर',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `${tag} मा थप`,
  interactionsHeading: 'प्रतिक्रियाहरू',
  reactionsGroupLabel: 'रिएक्सनहरू',
  likeLabel: 'मन पर्यो',
  commentsHeading: 'छलफल',
  interactionsNeedScriptNotice: 'रिएक्सन र टिप्पणीका लागि JavaScript चाहिन्छ।',
  showMoreCommentsLabel: 'थप टिप्पणी देखाउनुहोस्',
  shareLabel: 'सेयर गर्नुहोस्',
  copyLinkLabel: 'यो लेखको लिङ्क कपी गर्नुहोस्',
  saveForLaterLabel: 'पछिका लागि सुरक्षित गर्नुहोस्',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `${network} मा सेयर गर्नुहोस्`,
  shareByEmailLabel: 'इमेलबाट सेयर गर्नुहोस्',
  shareNativeLabel: 'यो लेख सेयर गर्नुहोस्',
  followLabel: 'फलो गर्नुहोस्',
  followingLabel: 'फलो गरिरहनुभएको छ',
  unfollowLabel: 'अनफलो गर्नुहोस्',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `${name} लाई फलो गर्नुहोस्`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `${name} लाई अनफलो गर्नुहोस्`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) => `अब तपाईं ${name} लाई फलो गर्दै हुनुहुन्छ।`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) => `अब तपाईं ${name} लाई फलो गर्नुहुन्न।`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) => `${count} फलोअर`,
  followersTeamHint: 'यो तपाईंको साइटको टोलीले मात्र देख्छ',
  followDisabledMessage: 'यो साइटमा अहिले फलो गर्न मिल्दैन।',
  followAuthorMissingMessage: 'यी लेखकलाई अहिले फलो गर्न मिल्दैन।',
  audienceNetworkError: 'Galascribe सम्म पुग्न सकिएन। फेरि प्रयास गर्नुहोस्।',
  audienceRateLimited: 'धेरै प्रयास भए। केही बेरपछि फेरि प्रयास गर्नुहोस्।',
  audienceGenericError: 'केही गडबड भयो। फेरि प्रयास गर्नुहोस्।',
  audienceStorageBlocked:
    'साइन इनका लागि यो साइटलाई चाहिने भण्डारण तपाईंको ब्राउजरले रोक्यो।',
  audienceSignInUnsupported: 'यो ब्राउजरले यो पृष्ठमा साइन इन गराउन सक्दैन।',
  audienceSignInFailed: 'साइन इन पूरा भएन। फेरि प्रयास गर्नुहोस्।',
  audienceSignInInvalid:
    'त्यो साइन इन लिङ्क मान्य थिएन। फेरि प्रयास गर्नुहोस्।',
  honeypotLabel: 'यो फिल्ड खाली छोड्नुहोस्',
  fieldRequiredMessage: 'यो फिल्ड आवश्यक छ।',
  fieldInvalidMessage: 'यो फिल्ड जाँच गर्नुहोस्।',
  newsletterEmailLabel: 'इमेल ठेगाना',
  newsletterCheckInbox: 'पुष्टि गर्न इनबक्स हेर्नुहोस्',
  newsletterFullMessage: 'यो न्युजलेटरले अहिले नयाँ सदस्य लिइरहेको छैन।',
  newsletterEmailInvalid: 'मान्य इमेल ठेगाना लेख्नुहोस्।',
  contactLinkLabel: 'सम्पर्क',
  contactPageTitle: 'सम्पर्क',
  contactDefaultIntro:
    'प्रश्न वा भन्नुपर्ने कुरा छ? सन्देश पठाउनुहोस्, लेखकले इमेलमा जवाफ दिनेछन्।',
  contactNameLabel: 'नाम',
  contactEmailLabel: 'इमेल',
  contactMessageLabel: 'सन्देश',
  contactWebsiteLabel: 'वेबसाइट (ऐच्छिक)',
  contactPhoneLabel: 'फोन (ऐच्छिक)',
  contactSubmitLabel: 'सन्देश पठाउनुहोस्',
  contactNoscript:
    'यो फारमका लागि JavaScript चाहिन्छ। सन्देश पठाउन यसलाई खोल्नुहोस्।',
  contactSent: 'धन्यवाद, तपाईंको सन्देश पठाइयो।',
  contactUnavailable: 'यो फारमले अहिले सन्देश लिइरहेको छैन।',
  contactRateLimited: 'यहाँबाट धेरै सन्देश आए। पछि फेरि प्रयास गर्नुहोस्।',
  contactMessageLinks: 'तपाईंको सन्देशमा बढीमा दुईवटा लिङ्क हुन सक्छन्।',
  tagListLabel: 'ट्यागहरू',
  tagKickerLabel: 'ट्याग',
  seriesKickerLabel: 'शृङ्खला',
  archiveKickerLabel: 'अभिलेख',
  authorKickerLabel: 'लेखक',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) => `${count} लेख`,
  emptyListingLabel: 'अहिलेसम्म कुनै लेख छैन।',
  editionsNavigationLabel: 'संस्करण',
  editionOriginalLabel: 'मूल',
  editionQuickReadLabel: 'छिटो पढाइ',
  editionStandardLabel: 'सामान्य',
  editionDeepDiveLabel: 'गहिरो पढाइ',
  editionNoticeLabel:
    'तयार पारिएको संस्करण, लेखकले समीक्षा गरेको; मूल लेख नै आधार हो',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title} (${edition})`,
  aboutPageTitle: 'परिचय',
  aboutLinkLabel: 'परिचय',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `अद्यावधिक मिति ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `“${tag}” ट्याग भएका लेखहरू`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${publication} मा ${tag} ट्याग भएका ${count} लेख।`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}, ${publication} मा ${count} भागको शृङ्खला।`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `अभिलेख ${year}`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${publication} मा ${year} मा प्रकाशित ${count} लेख।`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `${publication} मा ${name} ले लेखेका लेखहरू।`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `${publication} मा समेटिएका ${count} विषय हेर्नुहोस्।`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `${publication} मा प्रकाशित ${count} शृङ्खला हेर्नुहोस्।`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `${publication} का सबै लेख, जम्मा ${count}, वर्षअनुसार।`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) =>
    `${publication} का सबै लेख, नयाँ पहिले।`,
  exploreColumnLabel: 'अन्वेषण',
  rssFeedLabel: 'RSS फिड',
  languageKickerLabel: 'भाषा',
  languageSwitcherLabel: 'भाषाहरू',
  languageChipsLabel: 'उपलब्ध भाषाहरू',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${publication} मा ${language} भाषाका ${count} लेख।`,
  postRemovedHeading: 'यो पोस्ट हटाइएको छ',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `यसलाई ${date} मा हटाइएको थियो।`,
  postRemovedHomeLabel: 'गृहपृष्ठमा जानुहोस्',
  versionPageHeading: 'साइट संस्करण',
  versionTemplateLabel: 'टेम्प्लेट',
  versionThemeLabel: 'थिम',
  versionSchemasLabel: 'स्किमाहरू',
  versionToolchainLabel: 'प्रकाशन टुलचेन',
  versionCommitLabel: 'स्रोत कमिट',
  versionBuiltAtLabel: 'बनाइएको समय',
  listenNavLabel: 'सुन्नुहोस्',
  listenNavCurrentLabel: 'यो लेख सुन्नुहोस्',
  listenInviteTitle: 'हात व्यस्त छन्? बरु सुन्नुहोस्।',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `यो लेख ${minutes} मिनेटको कुराकानीको रूपमा पनि उपलब्ध छ। यात्रा, व्यायाम वा भाँडा माझ्दा उपयोगी।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `यो लेख ${minutes} मिनेटको वाचनको रूपमा पनि उपलब्ध छ। यात्रा, व्यायाम वा भाँडा माझ्दा उपयोगी।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `यो लेख ${minutes} मिनेटको बहसको रूपमा पनि उपलब्ध छ। यात्रा, व्यायाम वा भाँडा माझ्दा उपयोगी।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `यो लेख ${minutes} मिनेटको स्किटको रूपमा पनि उपलब्ध छ। यात्रा, व्यायाम वा भाँडा माझ्दा उपयोगी।`,
  listenInvitePlayLabel: 'चलाउनुहोस्',
  listenInviteDeclineLabel: 'पर्दैन, धन्यवाद',
  listenInviteNote: 'AI आवाज, यही लेखबाट रूपान्तरित।',
  listenInviteCloseLabel: 'अहिलेलाई बन्द गर्नुहोस्',
  listenPlayerRegionLabel: 'अडियो प्लेयर',
  listenPlayerNowPlayingLabel: 'अहिले बज्दैछ',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${count} मध्ये ${index}`,
  listenPlayerPlayLabel: 'चलाउनुहोस्',
  listenPlayerPauseLabel: 'रोक्नुहोस्',
  listenPlayerBackLabel: '15 सेकेन्ड पछाडि',
  listenPlayerPreviousLabel: 'अघिल्लो एपिसोड',
  listenPlayerNextLabel: 'अर्को एपिसोड',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `प्लेब्याक गति ${rate}×`,
  listenPlayerSeekLabel: 'स्थिति',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${total} मध्ये ${elapsed}`,
  listenPlayerCloseLabel: 'रोकेर बन्द गर्नुहोस्',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `बज्दैछ: ${title}`,
  listenListHeading: 'यो ब्लग सुन्नुहोस्',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count} एपिसोड · ${duration}`,
  listenListPlayAllLabel: 'सबै चलाउनुहोस्',
  listenListShuffleLabel: 'मिसाउनुहोस्',
  listenListOrderLabel: 'क्रम',
  listenListNewestLabel: 'नयाँ पहिले',
  listenListOldestLabel: 'पुराना पहिले',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `सबै ${count} देखाउनुहोस्`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `${title} चलाउनुहोस्`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes} मिनेट`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) =>
    `${hours} घण्टा ${minutes} मिनेट`,
  previewNotSavedLabel: 'पूर्वावलोकन मात्र। केही पनि सुरक्षित गरिएन।',
  previewSignInUnavailableLabel: 'पूर्वावलोकनमा साइन इन उपलब्ध छैन',
  previewNotPublishedLabel: 'यो पृष्ठ अझै प्रकाशित भएको छैन',
  previewAudioUnavailableLabel: 'पोस्ट प्रकाशित भएपछि अडियो बज्नेछ',
  videoPlayLabel: 'भिडियो चलाउनुहोस्',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `${provider} मा हेर्नुहोस्`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `${site} मा पढ्नुहोस्`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `PDF डाउनलोड गर्नुहोस् (${size})`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `${site} द्वारा सिफारिस गरिएको`,
  recommendationVisitLabel: 'भ्रमण गर्नुहोस्',
  commentLikeLabel: 'मन पर्यो',
  commentUnlikeLabel: 'मन पर्‍यो हटाउनुहोस्',
  commentPinnedLabel: 'पिन गरिएको',
  commentTeamLabel: 'टोली',
  commentTeamReadingLabel: 'यस साइटको टोलीबाट',
  commentSortLabel: 'टिप्पणीहरू क्रमबद्ध गर्नुहोस्',
  commentSortNewestLabel: 'पछिल्लो',
  commentSortOldestLabel: 'सबैभन्दा पुरानो',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `कुल मत: ${n}`,
  pollYourVoteLabel: 'तपाईंको मत',
  pollChangeHintLabel: 'आफ्नो मत बदल्न अर्को विकल्प छान्नुहोस्।',
  pollSavedLabel: 'तपाईंको मत सुरक्षित गरियो।',
  headingLinkLabel: 'यो खण्डको लिङ्क',
  diagramAlt: 'रेखाचित्र',
  calloutNoteLabel: 'टिप्पणी',
  calloutTipLabel: 'सुझाव',
  calloutImportantLabel: 'महत्त्वपूर्ण',
  calloutWarningLabel: 'चेतावनी',
  calloutCautionLabel: 'सावधानी',
  diagramOpenLabel: 'रेखाचित्र खोल्नुहोस्',
  diagramCloseLabel: 'बन्द गर्नुहोस्',
  diagramZoomInLabel: 'ठूलो पार्नुहोस्',
  diagramZoomOutLabel: 'सानो पार्नुहोस्',
  diagramFitLabel: 'स्क्रिनमा मिलाउनुहोस्',
  readerTextSizeLabel: 'पाठको आकार',
  readerPaperLabel: 'कागज',
  readerScreenLabel: 'स्क्रिन',
  readerCommentsLabel: 'टिप्पणीहरू',
  readerTextScreenLabel: 'पाठ र स्क्रिन',
  readerContentsLabel: 'सूची',
  bookOpenLabel: 'कथा खोल्नुहोस्',
  bookReadAgainLabel: 'फेरि पढ्नुहोस्',
  bookBackToLabel: (site) => `${site} मा फर्कनुहोस्`,
  bookNextStoryLabel: (title) => `अर्को कथा: ${title}`,
  bookTheEndLabel: 'समाप्त',
  bookByLabel: (authors) => `लेखक: ${authors}`,
  bookMinutesLeftLabel: (minutes) => `करिब ${minutes} मिनेट बाँकी`,
  bookNightLabel: 'रात',
  bookWhiteLabel: 'सेतो',
  bookGoToPageLabel: 'पृष्ठमा जानुहोस्',
  bookPickPageLabel: 'पृष्ठ छान्नुहोस्',
  bookCloseLabel: 'बन्द गर्नुहोस्',
  bookCoverLabel: 'आवरण',
  bookConversationLabel: (count) => `कुराकानी (${count})`,
  libraryHeading: 'पुस्तकालय',
  libraryCollectionsLabel: 'संग्रह',
  libraryViewLabel: 'दृश्य',
  libraryShowAsLabel: 'यसरी देखाउनुहोस्',
  libraryListLabel: 'सूची',
  libraryCoversLabel: 'आवरण',
  libraryNewLabel: 'नयाँ',
  libraryReadLabel: 'पढिसकेको',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('ne', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(
      new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      ),
    );
  },
});
