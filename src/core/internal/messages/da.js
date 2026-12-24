/**
 * Chrome message catalog for the `da` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: 'Gå til indhold',
  homeLinkLabel: 'Forside',
  primaryNavigationLabel: 'Hovedmenu',
  footerNavigationLabel: 'Sidefod',
  breadcrumbNavigationLabel: 'Sti',
  paginationNavigationLabel: 'Sidenavigation',
  previousPageLabel: 'Forrige',
  nextPageLabel: 'Næste',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `Side ${current} af ${total}`,
  authorsSectionLabel: 'Forfattere',
  tagsSectionLabel: 'Tags',
  seriesSectionLabel: 'Serier',
  archiveSectionLabel: 'Arkiv',
  indexHeading: 'Alle artikler',
  authorsIndexLabel: 'Forfattere',
  tagIndexLabelPrefix: 'Tag:',
  seriesIndexLabelPrefix: 'Serie:',
  archiveYearLabelPrefix: 'Arkiv:',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `Om ${displayName}`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `Af ${displayName}`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe, åbner i en ny fane',
  footerLegalLabel: 'Juridisk',
  termsLinkLabel: 'Vilkår',
  privacyLinkLabel: 'Privatliv',
  consentRegionLabel: 'Privatlivsvalg',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `Dette websted vil gerne bruge ${providerName} til at forstå, hvordan det læses. Der indlæses ikke noget, før du accepterer, og du kan til enhver tid ændre dit valg i sidefoden.`,
  consentAcceptLabel: 'Accepter statistik',
  consentAcceptAllLabel: 'Accepter',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `Dette websted vil gerne bruge ${ads} til at vise annoncer. Der indlæses ikke noget, før du accepterer, og du kan til enhver tid ændre dit valg i sidefoden.`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `Dette websted vil gerne bruge ${ads} til at vise annoncer og ${analytics} til at forstå, hvordan det læses. Der indlæses ikke noget, før du accepterer, og du kan til enhver tid ændre dit valg i sidefoden.`,
  consentDeclineLabel: 'Afvis',
  consentOpenLabel: 'Privatlivsvalg',
  errorPageHeading: 'Siden blev ikke fundet',
  errorPageBody:
    'Den side, du leder efter, kunne ikke findes. Den kan være flyttet, omdøbt eller fjernet.',
  errorPageReturnHomeLabel: 'Tilbage til forsiden',
  errorPageArchiveLabel: 'Se alle indlæg',
  followEmailPrompt: 'Foretrækker du e-mail?',
  appearanceControlLabel: 'Udseende',
  appearanceModeLightLabel: 'Lys',
  appearanceModeDarkLabel: 'Mørk',
  appearanceModeSystemLabel: 'System',
  searchButtonLabel: 'Søg',
  searchButtonAriaLabel: 'Søg i artikler',
  searchPlaceholderLabel: 'Søg i publikationen',
  searchEmptyLabel: 'Ingen artikler matcher din søgning.',
  searchUnavailableLabel: 'Søgning er ikke tilgængelig lige nu.',
  copyCodeLabel: 'Kopiér',
  copiedLabel: 'Kopieret',
  linkCopiedLabel: 'Linket er kopieret.',
  copyBlockedLabel:
    'Kopiering er blokeret her. Kopiér adressen fra din browser.',
  codeSelectedLabel:
    'Koden er markeret. Tryk Ctrl C eller Command C for at kopiere.',
  savedLabel: 'Gemt til senere.',
  unsavedLabel: 'Fjernet fra gemte artikler.',
  menuSummaryLabel: 'Menu',
  featuredLabel: 'Fremhævet',
  readEssayLabel: 'Læs essayet',
  latestHeading: 'Seneste',
  moreArticlesHeading: 'Flere artikler',
  browseByTagLabel: 'Gennemse efter tag',
  seriesCardLabel: 'Serie',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `${count === '1' ? '1 del' : `${count} dele`}`,
  startSeriesLabel: 'Start med del 1',
  newsletterLabel: 'Nyhedsbrev',
  newsletterActionLabel: 'Tilmeld',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `${minutes} min. læsning`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `Del ${part} af ${total}`,
  onThisPageLabel: 'På denne side',
  writtenByLabel: 'Skrevet af',
  aboutTheAuthorLabel: 'Om forfatteren',
  youAreHereLabel: 'Du er her',
  newerArticleLabel: 'Nyere',
  olderArticleLabel: 'Ældre',
  moreArticlesNavigationLabel: 'Flere artikler',
  keepReadingHeading: 'Læs videre',
  summaryHeading: 'Resumé',
  faqHeading: 'Spørgsmål og svar',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `Mere i ${tag}`,
  interactionsHeading: 'Reaktioner',
  reactionsGroupLabel: 'Reaktioner',
  likeLabel: 'Synes godt om',
  commentsHeading: 'Samtale',
  interactionsNeedScriptNotice: 'Reaktioner og kommentarer kræver JavaScript.',
  showMoreCommentsLabel: 'Vis flere kommentarer',
  shareLabel: 'Del',
  copyLinkLabel: 'Kopiér link til artiklen',
  saveForLaterLabel: 'Gem til senere',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `Del på ${network}`,
  shareByEmailLabel: 'Del via e-mail',
  shareNativeLabel: 'Del denne artikel',
  followLabel: 'Følg',
  followingLabel: 'Følger',
  unfollowLabel: 'Følg ikke længere',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `Følg ${name}`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `Følg ikke længere ${name}`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) => `Du følger nu ${name}.`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) => `Du følger ikke længere ${name}.`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) =>
    count === '1' ? '1 følger' : `${count} følgere`,
  followersTeamHint: 'Kun dit websteds team kan se dette',
  followDisabledMessage:
    'Det er ikke muligt at følge på dette websted lige nu.',
  followAuthorMissingMessage: 'Denne forfatter kan ikke følges lige nu.',
  audienceNetworkError: 'Kunne ikke få kontakt til Galascribe. Prøv igen.',
  audienceRateLimited: 'For mange forsøg. Prøv igen om lidt.',
  audienceGenericError: 'Noget gik galt. Prøv igen.',
  audienceStorageBlocked:
    'Din browser blokerede den lagring, som dette websted skal bruge til at logge dig ind.',
  audienceSignInUnsupported:
    'Denne browser kan ikke logge dig ind på denne side.',
  audienceSignInFailed: 'Login blev ikke gennemført. Prøv igen.',
  audienceSignInInvalid: 'Login-linket var ugyldigt. Prøv igen.',
  honeypotLabel: 'Lad dette felt stå tomt',
  fieldRequiredMessage: 'Dette felt er påkrævet.',
  fieldInvalidMessage: 'Tjek dette felt.',
  newsletterEmailLabel: 'E-mailadresse',
  newsletterCheckInbox: 'Tjek din indbakke for at bekræfte',
  newsletterFullMessage:
    'Dette nyhedsbrev tager ikke imod nye abonnenter lige nu.',
  newsletterEmailInvalid: 'Indtast en gyldig e-mailadresse.',
  contactLinkLabel: 'Kontakt',
  contactPageTitle: 'Kontakt',
  contactDefaultIntro:
    'Har du et spørgsmål eller noget på hjerte? Send en besked, så svarer forfatteren på e-mail.',
  contactNameLabel: 'Navn',
  contactEmailLabel: 'E-mail',
  contactMessageLabel: 'Besked',
  contactWebsiteLabel: 'Websted (valgfrit)',
  contactPhoneLabel: 'Telefon (valgfrit)',
  contactSubmitLabel: 'Send besked',
  contactNoscript:
    'Denne formular kræver JavaScript. Slå det til for at sende en besked.',
  contactSent: 'Tak, din besked er sendt.',
  contactUnavailable: 'Denne formular tager ikke imod beskeder lige nu.',
  contactRateLimited: 'For mange beskeder herfra. Prøv igen senere.',
  contactMessageLinks: 'Din besked må højst indeholde to links.',
  tagListLabel: 'Tags',
  tagKickerLabel: 'Tag',
  seriesKickerLabel: 'Serie',
  archiveKickerLabel: 'Arkiv',
  authorKickerLabel: 'Forfatter',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) =>
    `${count === '1' ? '1 artikel' : `${count} artikler`}`,
  emptyListingLabel: 'Ingen artikler endnu.',
  editionsNavigationLabel: 'Udgaver',
  editionOriginalLabel: 'Original',
  editionQuickReadLabel: 'Hurtiglæsning',
  editionStandardLabel: 'Standard',
  editionDeepDiveLabel: 'Dybdegående',
  editionNoticeLabel:
    'Genereret udgave, gennemgået af forfatteren; originalen er referencen',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title} (${edition})`,
  aboutPageTitle: 'Om',
  aboutLinkLabel: 'Om',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `Opdateret ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `Indlæg med tagget ”${tag}”`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${count === '1' ? '1 artikel' : `${count} artikler`} med tagget ${tag} på ${publication}.`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}, en serie i ${count === '1' ? '1 del' : `${count} dele`} på ${publication}.`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `Arkiv ${year}`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${count === '1' ? '1 artikel' : `${count} artikler`} udgivet i ${year} på ${publication}.`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `Artikler skrevet af ${name} på ${publication}.`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `Gennemse de ${count} emner på ${publication}.`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `Gennemse de ${count} serier udgivet på ${publication}.`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `Alle artikler på ${publication}, ${count} i alt, efter år.`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) =>
    `Alle artikler på ${publication}, nyeste først.`,
  exploreColumnLabel: 'Udforsk',
  rssFeedLabel: 'RSS-feed',
  languageKickerLabel: 'Sprog',
  languageSwitcherLabel: 'Sprog',
  languageChipsLabel: 'Tilgængelige sprog',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${count === '1' ? '1 artikel' : `${count} artikler`} på ${language} på ${publication}.`,
  postRemovedHeading: 'Dette indlæg er fjernet',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `Det blev fjernet den ${date}.`,
  postRemovedHomeLabel: 'Gå til forsiden',
  versionPageHeading: 'Webstedets version',
  versionTemplateLabel: 'Skabelon',
  versionThemeLabel: 'Tema',
  versionSchemasLabel: 'Skemaer',
  versionToolchainLabel: 'Udgivelsesværktøjer',
  versionCommitLabel: 'Kildecommit',
  versionBuiltAtLabel: 'Bygget',
  listenNavLabel: 'Lyt',
  listenNavCurrentLabel: 'Lyt til dette indlæg',
  listenInviteTitle: 'Hænderne fulde? Lyt i stedet.',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `Dette indlæg findes også som en samtale på ${minutes} min. Perfekt til bilturen, træningen eller opvasken.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `Dette indlæg findes også som en oplæsning på ${minutes} min. Perfekt til bilturen, træningen eller opvasken.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `Dette indlæg findes også som en debat på ${minutes} min. Perfekt til bilturen, træningen eller opvasken.`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `Dette indlæg findes også som en sketch på ${minutes} min. Perfekt til bilturen, træningen eller opvasken.`,
  listenInvitePlayLabel: 'Afspil',
  listenInviteDeclineLabel: 'Nej tak',
  listenInviteNote: 'AI-stemmer, tilpasset dette indlæg.',
  listenInviteCloseLabel: 'Luk for nu',
  listenPlayerRegionLabel: 'Lydafspiller',
  listenPlayerNowPlayingLabel: 'Afspiller nu',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${index} af ${count}`,
  listenPlayerPlayLabel: 'Afspil',
  listenPlayerPauseLabel: 'Pause',
  listenPlayerBackLabel: '15 sekunder tilbage',
  listenPlayerPreviousLabel: 'Forrige afsnit',
  listenPlayerNextLabel: 'Næste afsnit',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `Afspilningshastighed ${rate}×`,
  listenPlayerSeekLabel: 'Position',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${elapsed} af ${total}`,
  listenPlayerCloseLabel: 'Stop og luk',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `Afspiller: ${title}`,
  listenListHeading: 'Lyt til denne blog',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count} afsnit · ${duration}`,
  listenListPlayAllLabel: 'Afspil alle',
  listenListShuffleLabel: 'Bland',
  listenListOrderLabel: 'Rækkefølge',
  listenListNewestLabel: 'Nyeste først',
  listenListOldestLabel: 'Ældste først',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `Vis alle ${count}`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `Afspil ${title}`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes} min.`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) => `${hours} t. ${minutes} min.`,
  previewNotSavedLabel: 'Kun forhåndsvisning. Intet blev gemt.',
  previewSignInUnavailableLabel:
    'Log ind er ikke tilgængeligt i forhåndsvisningen',
  previewNotPublishedLabel: 'Denne side er endnu ikke udgivet',
  previewAudioUnavailableLabel: 'Lyden afspilles, når indlægget er udgivet',
  videoPlayLabel: 'Afspil video',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `Se på ${provider}`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `Læs på ${site}`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `Download PDF (${size})`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `Anbefalet af ${site}`,
  recommendationVisitLabel: 'Besøg',
  commentLikeLabel: 'Synes godt om',
  commentUnlikeLabel: 'Fortryd synes godt om',
  commentPinnedLabel: 'Fastgjort',
  commentTeamLabel: 'Team',
  commentTeamReadingLabel: 'fra dette websteds team',
  commentSortLabel: 'Sortér kommentarer',
  commentSortNewestLabel: 'Nyeste',
  commentSortOldestLabel: 'Ældste',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `Stemmer i alt: ${n}`,
  pollYourVoteLabel: 'Din stemme',
  pollChangeHintLabel: 'Vælg en anden mulighed for at ændre din stemme.',
  pollSavedLabel: 'Din stemme er gemt.',
  headingLinkLabel: 'Link til dette afsnit',
  diagramAlt: 'Diagram',
  calloutNoteLabel: 'Bemærk',
  calloutTipLabel: 'Tip',
  calloutImportantLabel: 'Vigtigt',
  calloutWarningLabel: 'Advarsel',
  calloutCautionLabel: 'Forsigtig',
  diagramOpenLabel: 'Åbn diagram',
  diagramCloseLabel: 'Luk',
  diagramZoomInLabel: 'Zoom ind',
  diagramZoomOutLabel: 'Zoom ud',
  diagramFitLabel: 'Tilpas til skærmen',
  readerTextSizeLabel: 'Tekststørrelse',
  readerPaperLabel: 'Papir',
  readerScreenLabel: 'Skærm',
  readerCommentsLabel: 'Kommentarer',
  readerTextScreenLabel: 'Tekst og skærm',
  readerContentsLabel: 'Indhold',
  bookOpenLabel: 'Åbn historien',
  bookReadAgainLabel: 'Læs den igen',
  bookBackToLabel: (site) => `Tilbage til ${site}`,
  bookNextStoryLabel: (title) => `Næste historie: ${title}`,
  bookTheEndLabel: 'Slut',
  bookByLabel: (authors) => `af ${authors}`,
  bookMinutesLeftLabel: (minutes) => `Cirka ${minutes} min tilbage`,
  bookNightLabel: 'Nat',
  bookWhiteLabel: 'Hvid',
  bookGoToPageLabel: 'Gå til side',
  bookPickPageLabel: 'Vælg en side',
  bookCloseLabel: 'Luk',
  bookCoverLabel: 'Omslag',
  bookConversationLabel: (count) => `Samtale (${count})`,
  libraryHeading: 'Bibliotek',
  libraryCollectionsLabel: 'Samlinger',
  libraryViewLabel: 'Visning',
  libraryShowAsLabel: 'Vis som',
  libraryListLabel: 'Liste',
  libraryCoversLabel: 'Omslag',
  libraryNewLabel: 'Ny',
  libraryReadLabel: 'Læst',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('da', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`));
  },
});
