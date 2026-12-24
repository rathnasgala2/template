/**
 * Chrome message catalog for the `hi` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: 'मुख्य सामग्री पर जाएँ',
  homeLinkLabel: 'होम',
  primaryNavigationLabel: 'मुख्य',
  footerNavigationLabel: 'फ़ुटर',
  breadcrumbNavigationLabel: 'ब्रेडक्रंब',
  paginationNavigationLabel: 'पेज संख्या',
  previousPageLabel: 'पिछला',
  nextPageLabel: 'अगला',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `पेज ${current} / ${total}`,
  authorsSectionLabel: 'लेखक',
  tagsSectionLabel: 'टैग',
  seriesSectionLabel: 'श्रृंखला',
  archiveSectionLabel: 'संग्रह',
  indexHeading: 'सभी लेख',
  authorsIndexLabel: 'लेखक',
  tagIndexLabelPrefix: 'टैग:',
  seriesIndexLabelPrefix: 'श्रृंखला:',
  archiveYearLabelPrefix: 'संग्रह:',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `${displayName} के बारे में`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `${displayName} द्वारा`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe, नए टैब में खुलेगा',
  footerLegalLabel: 'कानूनी',
  termsLinkLabel: 'शर्तें',
  privacyLinkLabel: 'गोपनीयता',
  consentRegionLabel: 'गोपनीयता विकल्प',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `यह साइट पाठकों को समझने के लिए ${providerName} का उपयोग करना चाहती है। आपके स्वीकार करने तक कुछ भी लोड नहीं होगा, और आप फ़ुटर से कभी भी अपनी पसंद बदल सकते हैं।`,
  consentAcceptLabel: 'एनालिटिक्स स्वीकार करें',
  consentAcceptAllLabel: 'स्वीकार करें',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `यह साइट विज्ञापन दिखाने के लिए ${ads} का उपयोग करना चाहती है। आपके स्वीकार करने तक कुछ भी लोड नहीं होगा, और आप फ़ुटर से कभी भी अपनी पसंद बदल सकते हैं।`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `यह साइट विज्ञापन दिखाने के लिए ${ads} का और पाठकों को समझने के लिए ${analytics} का उपयोग करना चाहती है। आपके स्वीकार करने तक कुछ भी लोड नहीं होगा, और आप फ़ुटर से कभी भी अपनी पसंद बदल सकते हैं।`,
  consentDeclineLabel: 'अस्वीकार करें',
  consentOpenLabel: 'गोपनीयता विकल्प',
  errorPageHeading: 'पेज नहीं मिला',
  errorPageBody:
    'आप जो पेज ढूँढ रहे थे वह नहीं मिला। हो सकता है उसे हटा दिया गया हो, उसका नाम बदल गया हो या वह स्थानांतरित हो गया हो।',
  errorPageReturnHomeLabel: 'होम पेज पर लौटें',
  errorPageArchiveLabel: 'सभी पोस्ट देखें',
  followEmailPrompt: 'ईमेल पसंद है?',
  appearanceControlLabel: 'रूप',
  appearanceModeLightLabel: 'हल्का',
  appearanceModeDarkLabel: 'गहरा',
  appearanceModeSystemLabel: 'सिस्टम',
  searchButtonLabel: 'खोजें',
  searchButtonAriaLabel: 'लेख खोजें',
  searchPlaceholderLabel: 'प्रकाशन में खोजें',
  searchEmptyLabel: 'आपकी खोज से कोई लेख नहीं मिला।',
  searchUnavailableLabel: 'अभी खोज उपलब्ध नहीं है।',
  copyCodeLabel: 'कॉपी करें',
  copiedLabel: 'कॉपी हो गया',
  linkCopiedLabel: 'लिंक कॉपी हो गया।',
  copyBlockedLabel:
    'यहाँ कॉपी करना रोका गया है। अपने ब्राउज़र से पता कॉपी करें।',
  codeSelectedLabel:
    'कोड चुना गया। कॉपी करने के लिए Ctrl C या Command C दबाएँ।',
  savedLabel: 'बाद के लिए सहेजा गया।',
  unsavedLabel: 'सहेजे गए लेखों से हटाया गया।',
  menuSummaryLabel: 'मेनू',
  featuredLabel: 'विशेष',
  readEssayLabel: 'निबंध पढ़ें',
  latestHeading: 'नवीनतम',
  moreArticlesHeading: 'और लेख',
  browseByTagLabel: 'टैग से देखें',
  seriesCardLabel: 'श्रृंखला',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `${count} भाग`,
  startSeriesLabel: 'भाग 1 से शुरू करें',
  newsletterLabel: 'न्यूज़लेटर',
  newsletterActionLabel: 'सब्सक्राइब करें',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `${minutes} मिनट में पढ़ें`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `भाग ${part} / ${total}`,
  onThisPageLabel: 'इस पेज पर',
  writtenByLabel: 'लेखक',
  aboutTheAuthorLabel: 'लेखक के बारे में',
  youAreHereLabel: 'आप यहाँ हैं',
  newerArticleLabel: 'नया',
  olderArticleLabel: 'पुराना',
  moreArticlesNavigationLabel: 'और लेख',
  keepReadingHeading: 'पढ़ते रहें',
  summaryHeading: 'सारांश',
  faqHeading: 'प्रश्न और उत्तर',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `${tag} में और`,
  interactionsHeading: 'प्रतिक्रियाएँ',
  reactionsGroupLabel: 'रिएक्शन',
  likeLabel: 'पसंद करें',
  commentsHeading: 'चर्चा',
  interactionsNeedScriptNotice:
    'रिएक्शन और टिप्पणियों के लिए JavaScript ज़रूरी है।',
  showMoreCommentsLabel: 'और टिप्पणियाँ दिखाएँ',
  shareLabel: 'शेयर करें',
  copyLinkLabel: 'इस लेख का लिंक कॉपी करें',
  saveForLaterLabel: 'बाद के लिए सहेजें',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `${network} पर शेयर करें`,
  shareByEmailLabel: 'ईमेल से शेयर करें',
  shareNativeLabel: 'यह लेख शेयर करें',
  followLabel: 'फ़ॉलो करें',
  followingLabel: 'फ़ॉलो कर रहे हैं',
  unfollowLabel: 'अनफ़ॉलो करें',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `${name} को फ़ॉलो करें`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `${name} को अनफ़ॉलो करें`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) => `अब आप ${name} को फ़ॉलो कर रहे हैं।`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) => `अब आप ${name} को फ़ॉलो नहीं कर रहे हैं।`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) => `${count} फ़ॉलोअर`,
  followersTeamHint: 'इसे केवल आपकी साइट की टीम देखती है',
  followDisabledMessage: 'इस साइट पर अभी फ़ॉलो करना उपलब्ध नहीं है।',
  followAuthorMissingMessage: 'इस लेखक को अभी फ़ॉलो नहीं किया जा सकता।',
  audienceNetworkError: 'Galascribe तक नहीं पहुँच सके। फिर कोशिश करें।',
  audienceRateLimited:
    'बहुत ज़्यादा कोशिशें हुईं। थोड़ी देर बाद फिर कोशिश करें।',
  audienceGenericError: 'कुछ गड़बड़ हो गई। फिर कोशिश करें।',
  audienceStorageBlocked:
    'साइन इन के लिए इस साइट को जो स्टोरेज चाहिए, उसे आपके ब्राउज़र ने रोक दिया।',
  audienceSignInUnsupported: 'यह ब्राउज़र इस पेज पर साइन इन नहीं कर सकता।',
  audienceSignInFailed: 'साइन इन पूरा नहीं हुआ। फिर कोशिश करें।',
  audienceSignInInvalid: 'वह साइन इन लिंक मान्य नहीं था। फिर कोशिश करें।',
  honeypotLabel: 'इस फ़ील्ड को खाली छोड़ें',
  fieldRequiredMessage: 'यह फ़ील्ड ज़रूरी है।',
  fieldInvalidMessage: 'इस फ़ील्ड की जाँच करें।',
  newsletterEmailLabel: 'ईमेल पता',
  newsletterCheckInbox: 'पुष्टि के लिए अपना इनबॉक्स देखें',
  newsletterFullMessage: 'यह न्यूज़लेटर अभी नए सब्सक्राइबर नहीं ले रहा है।',
  newsletterEmailInvalid: 'सही ईमेल पता लिखें।',
  contactLinkLabel: 'संपर्क',
  contactPageTitle: 'संपर्क',
  contactDefaultIntro:
    'कोई सवाल है या कुछ कहना है? संदेश भेजें, लेखक ईमेल से जवाब देंगे।',
  contactNameLabel: 'नाम',
  contactEmailLabel: 'ईमेल',
  contactMessageLabel: 'संदेश',
  contactWebsiteLabel: 'वेबसाइट (वैकल्पिक)',
  contactPhoneLabel: 'फ़ोन (वैकल्पिक)',
  contactSubmitLabel: 'संदेश भेजें',
  contactNoscript:
    'इस फ़ॉर्म के लिए JavaScript ज़रूरी है। संदेश भेजने के लिए इसे चालू करें।',
  contactSent: 'धन्यवाद, आपका संदेश भेज दिया गया।',
  contactUnavailable: 'यह फ़ॉर्म अभी संदेश नहीं ले रहा है।',
  contactRateLimited:
    'यहाँ से बहुत ज़्यादा संदेश आए हैं। बाद में फिर कोशिश करें।',
  contactMessageLinks: 'आपके संदेश में अधिकतम दो लिंक हो सकते हैं।',
  tagListLabel: 'टैग',
  tagKickerLabel: 'टैग',
  seriesKickerLabel: 'श्रृंखला',
  archiveKickerLabel: 'संग्रह',
  authorKickerLabel: 'लेखक',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) => `${count} लेख`,
  emptyListingLabel: 'अभी कोई लेख नहीं है।',
  editionsNavigationLabel: 'संस्करण',
  editionOriginalLabel: 'मूल',
  editionQuickReadLabel: 'संक्षिप्त पाठ',
  editionStandardLabel: 'सामान्य',
  editionDeepDiveLabel: 'विस्तृत पाठ',
  editionNoticeLabel:
    'तैयार किया गया संस्करण, लेखक द्वारा जाँचा गया; मूल लेख ही आधार है',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title} (${edition})`,
  aboutPageTitle: 'परिचय',
  aboutLinkLabel: 'परिचय',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `अपडेट किया गया ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `“${tag}” टैग वाले लेख`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${publication} पर ${tag} टैग वाले ${count} लेख।`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}, ${publication} पर ${count} भागों की एक श्रृंखला।`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `संग्रह ${year}`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${publication} पर ${year} में प्रकाशित ${count} लेख।`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `${publication} पर ${name} के लिखे लेख।`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `${publication} पर शामिल ${count} विषय देखें।`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `${publication} पर प्रकाशित ${count} श्रृंखलाएँ देखें।`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `${publication} के सभी लेख, कुल ${count}, वर्ष के अनुसार।`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) => `${publication} के सभी लेख, नए पहले।`,
  exploreColumnLabel: 'खोजें',
  rssFeedLabel: 'RSS फ़ीड',
  languageKickerLabel: 'भाषा',
  languageSwitcherLabel: 'भाषाएँ',
  languageChipsLabel: 'उपलब्ध भाषाएँ',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${publication} पर ${language} में ${count} लेख।`,
  postRemovedHeading: 'यह पोस्ट हटा दी गई है',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `इसे ${date} को हटाया गया था।`,
  postRemovedHomeLabel: 'होम पेज पर जाएँ',
  versionPageHeading: 'साइट संस्करण',
  versionTemplateLabel: 'टेम्पलेट',
  versionThemeLabel: 'थीम',
  versionSchemasLabel: 'स्कीमा',
  versionToolchainLabel: 'पब्लिश टूलचेन',
  versionCommitLabel: 'सोर्स कमिट',
  versionBuiltAtLabel: 'बनाने का समय',
  listenNavLabel: 'सुनें',
  listenNavCurrentLabel: 'यह लेख सुनें',
  listenInviteTitle: 'हाथ व्यस्त हैं? इसके बजाय सुनें।',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `यह लेख ${minutes} मिनट की बातचीत के रूप में भी उपलब्ध है। ड्राइव, वर्कआउट या बर्तन धोते समय के लिए बढ़िया।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `यह लेख ${minutes} मिनट के वाचन के रूप में भी उपलब्ध है। ड्राइव, वर्कआउट या बर्तन धोते समय के लिए बढ़िया।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `यह लेख ${minutes} मिनट की बहस के रूप में भी उपलब्ध है। ड्राइव, वर्कआउट या बर्तन धोते समय के लिए बढ़िया।`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `यह लेख ${minutes} मिनट की स्किट के रूप में भी उपलब्ध है। ड्राइव, वर्कआउट या बर्तन धोते समय के लिए बढ़िया।`,
  listenInvitePlayLabel: 'चलाएँ',
  listenInviteDeclineLabel: 'नहीं, धन्यवाद',
  listenInviteNote: 'AI आवाज़ें, इसी लेख से रूपांतरित।',
  listenInviteCloseLabel: 'अभी बंद करें',
  listenPlayerRegionLabel: 'ऑडियो प्लेयर',
  listenPlayerNowPlayingLabel: 'अभी चल रहा है',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${count} में से ${index}`,
  listenPlayerPlayLabel: 'चलाएँ',
  listenPlayerPauseLabel: 'रोकें',
  listenPlayerBackLabel: '15 सेकंड पीछे',
  listenPlayerPreviousLabel: 'पिछला एपिसोड',
  listenPlayerNextLabel: 'अगला एपिसोड',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `प्लेबैक गति ${rate}×`,
  listenPlayerSeekLabel: 'स्थिति',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${total} में से ${elapsed}`,
  listenPlayerCloseLabel: 'रोकें और बंद करें',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `चल रहा है: ${title}`,
  listenListHeading: 'यह ब्लॉग सुनें',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count} एपिसोड · ${duration}`,
  listenListPlayAllLabel: 'सभी चलाएँ',
  listenListShuffleLabel: 'शफ़ल करें',
  listenListOrderLabel: 'क्रम',
  listenListNewestLabel: 'सबसे नया पहले',
  listenListOldestLabel: 'सबसे पुराना पहले',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `सभी ${count} दिखाएँ`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `${title} चलाएँ`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes} मिनट`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) =>
    `${hours} घंटा ${minutes} मिनट`,
  previewNotSavedLabel: 'केवल पूर्वावलोकन। कुछ भी सहेजा नहीं गया।',
  previewSignInUnavailableLabel: 'पूर्वावलोकन में साइन-इन उपलब्ध नहीं है',
  previewNotPublishedLabel: 'यह पेज अभी प्रकाशित नहीं हुआ है',
  previewAudioUnavailableLabel: 'पोस्ट प्रकाशित होने पर ऑडियो चलेगा',
  videoPlayLabel: 'वीडियो चलाएँ',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `${provider} पर देखें`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `${site} पर पढ़ें`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `PDF डाउनलोड करें (${size})`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `${site} द्वारा अनुशंसित`,
  recommendationVisitLabel: 'देखें',
  commentLikeLabel: 'पसंद करें',
  commentUnlikeLabel: 'पसंद हटाएँ',
  commentPinnedLabel: 'पिन किया गया',
  commentTeamLabel: 'टीम',
  commentTeamReadingLabel: 'इस साइट की टीम की ओर से',
  commentSortLabel: 'टिप्पणियाँ क्रमबद्ध करें',
  commentSortNewestLabel: 'सबसे नई',
  commentSortOldestLabel: 'सबसे पुरानी',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `कुल वोट: ${n}`,
  pollYourVoteLabel: 'आपका वोट',
  pollChangeHintLabel: 'अपना वोट बदलने के लिए कोई दूसरा विकल्प चुनें।',
  pollSavedLabel: 'आपका वोट सहेज लिया गया।',
  headingLinkLabel: 'इस अनुभाग का लिंक',
  diagramAlt: 'आरेख',
  calloutNoteLabel: 'नोट',
  calloutTipLabel: 'सुझाव',
  calloutImportantLabel: 'महत्वपूर्ण',
  calloutWarningLabel: 'चेतावनी',
  calloutCautionLabel: 'सावधानी',
  diagramOpenLabel: 'डायग्राम खोलें',
  diagramCloseLabel: 'बंद करें',
  diagramZoomInLabel: 'ज़ूम इन',
  diagramZoomOutLabel: 'ज़ूम आउट',
  diagramFitLabel: 'स्क्रीन में फ़िट करें',
  readerTextSizeLabel: 'अक्षर का आकार',
  readerPaperLabel: 'कागज़',
  readerScreenLabel: 'स्क्रीन',
  readerCommentsLabel: 'टिप्पणियाँ',
  readerTextScreenLabel: 'पाठ और स्क्रीन',
  readerContentsLabel: 'विषय-सूची',
  bookOpenLabel: 'कहानी खोलें',
  bookReadAgainLabel: 'फिर से पढ़ें',
  bookBackToLabel: (site) => `${site} पर वापस जाएँ`,
  bookNextStoryLabel: (title) => `अगली कहानी: ${title}`,
  bookTheEndLabel: 'समाप्त',
  bookByLabel: (authors) => `लेखक: ${authors}`,
  bookMinutesLeftLabel: (minutes) => `लगभग ${minutes} मिनट बाकी`,
  bookNightLabel: 'रात',
  bookWhiteLabel: 'सफ़ेद',
  bookGoToPageLabel: 'पृष्ठ पर जाएँ',
  bookPickPageLabel: 'पृष्ठ चुनें',
  bookCloseLabel: 'बंद करें',
  bookCoverLabel: 'आवरण',
  bookConversationLabel: (count) => `बातचीत (${count})`,
  libraryHeading: 'पुस्तकालय',
  libraryCollectionsLabel: 'संग्रह',
  libraryViewLabel: 'दृश्य',
  libraryShowAsLabel: 'ऐसे दिखाएँ',
  libraryListLabel: 'सूची',
  libraryCoversLabel: 'आवरण',
  libraryNewLabel: 'नया',
  libraryReadLabel: 'पढ़ा हुआ',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('hi', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(
      new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      ),
    );
  },
});
