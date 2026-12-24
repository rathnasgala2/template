/**
 * Chrome message catalog for the `zh-hant` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: '跳到內文',
  homeLinkLabel: '首頁',
  primaryNavigationLabel: '主選單',
  footerNavigationLabel: '頁尾',
  breadcrumbNavigationLabel: '導覽路徑',
  paginationNavigationLabel: '分頁',
  previousPageLabel: '上一頁',
  nextPageLabel: '下一頁',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `第 ${current} 頁，共 ${total} 頁`,
  authorsSectionLabel: '作者',
  tagsSectionLabel: '標籤',
  seriesSectionLabel: '系列',
  archiveSectionLabel: '封存',
  indexHeading: '所有文章',
  authorsIndexLabel: '作者',
  tagIndexLabelPrefix: '標籤：',
  seriesIndexLabelPrefix: '系列：',
  archiveYearLabelPrefix: '封存：',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `關於 ${displayName}`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `作者：${displayName}`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe，在新分頁中開啟',
  footerLegalLabel: '法律資訊',
  termsLinkLabel: '條款',
  privacyLinkLabel: '隱私權',
  consentRegionLabel: '隱私權選項',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `本站希望使用 ${providerName} 了解讀者狀況。在您同意之前不會載入任何內容，您也可以隨時在頁尾變更選擇。`,
  consentAcceptLabel: '接受分析',
  consentAcceptAllLabel: '接受',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `本站希望使用 ${ads} 來展示廣告。在您同意之前不會載入任何內容，您也可以隨時在頁尾變更選擇。`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `本站希望使用 ${ads} 來展示廣告，並使用 ${analytics} 了解讀者狀況。在您同意之前不會載入任何內容，您也可以隨時在頁尾變更選擇。`,
  consentDeclineLabel: '拒絕',
  consentOpenLabel: '隱私權選項',
  errorPageHeading: '找不到頁面',
  errorPageBody: '找不到您要前往的頁面。它可能已被移動、重新命名或刪除。',
  errorPageReturnHomeLabel: '回到首頁',
  errorPageArchiveLabel: '瀏覽所有文章',
  followEmailPrompt: '偏好電子郵件？',
  appearanceControlLabel: '外觀',
  appearanceModeLightLabel: '淺色',
  appearanceModeDarkLabel: '深色',
  appearanceModeSystemLabel: '跟隨系統',
  searchButtonLabel: '搜尋',
  searchButtonAriaLabel: '搜尋文章',
  searchPlaceholderLabel: '搜尋本站',
  searchEmptyLabel: '沒有符合搜尋條件的文章。',
  searchUnavailableLabel: '目前無法使用搜尋。',
  copyCodeLabel: '複製',
  copiedLabel: '已複製',
  linkCopiedLabel: '已複製連結。',
  copyBlockedLabel: '此處無法複製，請從瀏覽器複製網址。',
  codeSelectedLabel: '已選取程式碼。按 Ctrl C 或 Command C 複製。',
  savedLabel: '已儲存，稍後閱讀。',
  unsavedLabel: '已從儲存的文章中移除。',
  menuSummaryLabel: '選單',
  featuredLabel: '精選',
  readEssayLabel: '閱讀這篇隨筆',
  latestHeading: '最新',
  moreArticlesHeading: '更多文章',
  browseByTagLabel: '依標籤瀏覽',
  seriesCardLabel: '系列',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `共${`${count}個部分`}`,
  startSeriesLabel: '從第 1 部分開始',
  newsletterLabel: '電子報',
  newsletterActionLabel: '訂閱',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `閱讀約 ${minutes} 分鐘`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `第 ${part} 部分，共 ${total} 部分`,
  onThisPageLabel: '本頁內容',
  writtenByLabel: '作者',
  aboutTheAuthorLabel: '關於作者',
  youAreHereLabel: '目前位置',
  newerArticleLabel: '較新',
  olderArticleLabel: '較舊',
  moreArticlesNavigationLabel: '更多文章',
  keepReadingHeading: '繼續閱讀',
  summaryHeading: '摘要',
  faqHeading: '問題與解答',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `更多 ${tag} 文章`,
  interactionsHeading: '互動',
  reactionsGroupLabel: '表情回應',
  likeLabel: '按讚',
  commentsHeading: '留言',
  interactionsNeedScriptNotice: '表情回應與留言需要啟用 JavaScript。',
  showMoreCommentsLabel: '顯示更多留言',
  shareLabel: '分享',
  copyLinkLabel: '複製本文連結',
  saveForLaterLabel: '稍後閱讀',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `分享到 ${network}`,
  shareByEmailLabel: '以電子郵件分享',
  shareNativeLabel: '分享這篇文章',
  followLabel: '追蹤',
  followingLabel: '追蹤中',
  unfollowLabel: '取消追蹤',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `追蹤 ${name}`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `取消追蹤 ${name}`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) => `您已追蹤 ${name}。`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) => `您已取消追蹤 ${name}。`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) => `${count} 位追蹤者`,
  followersTeamHint: '僅網站團隊可見',
  followDisabledMessage: '本站目前無法使用追蹤功能。',
  followAuthorMissingMessage: '目前無法追蹤這位作者。',
  audienceNetworkError: '無法連線至 Galascribe，請再試一次。',
  audienceRateLimited: '嘗試次數過多，請稍後再試。',
  audienceGenericError: '發生錯誤，請再試一次。',
  audienceStorageBlocked: '您的瀏覽器封鎖了本站登入所需的儲存空間。',
  audienceSignInUnsupported: '此瀏覽器無法在本頁登入。',
  audienceSignInFailed: '登入未完成，請再試一次。',
  audienceSignInInvalid: '該登入連結無效，請再試一次。',
  honeypotLabel: '請將此欄留空',
  fieldRequiredMessage: '此欄位為必填。',
  fieldInvalidMessage: '請檢查此欄位。',
  newsletterEmailLabel: '電子郵件',
  newsletterCheckInbox: '請到收件匣確認訂閱',
  newsletterFullMessage: '此電子報目前不接受新訂閱。',
  newsletterEmailInvalid: '請輸入有效的電子郵件。',
  contactLinkLabel: '聯絡',
  contactPageTitle: '聯絡',
  contactDefaultIntro: '有問題或想說些什麼嗎？傳送訊息，作者會以電子郵件回覆。',
  contactNameLabel: '姓名',
  contactEmailLabel: '電子郵件',
  contactMessageLabel: '訊息',
  contactWebsiteLabel: '網站（選填）',
  contactPhoneLabel: '電話（選填）',
  contactSubmitLabel: '傳送訊息',
  contactNoscript: '此表單需要 JavaScript。請啟用後再傳送訊息。',
  contactSent: '謝謝，您的訊息已送出。',
  contactUnavailable: '此表單目前不接受訊息。',
  contactRateLimited: '來自此處的訊息過多，請稍後再試。',
  contactMessageLinks: '訊息中最多只能包含兩個連結。',
  tagListLabel: '標籤',
  tagKickerLabel: '標籤',
  seriesKickerLabel: '系列',
  archiveKickerLabel: '封存',
  authorKickerLabel: '作者',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) => `${`${count}篇文章`}`,
  emptyListingLabel: '尚無文章。',
  editionsNavigationLabel: '版本',
  editionOriginalLabel: '原文',
  editionQuickReadLabel: '速讀版',
  editionStandardLabel: '標準版',
  editionDeepDiveLabel: '深度版',
  editionNoticeLabel: '產生的版本，已由作者審閱；以原文為準',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title}（${edition}）`,
  aboutPageTitle: '關於',
  aboutLinkLabel: '關於',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `更新於 ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `標籤「${tag}」的文章`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${publication}上帶有標籤 ${tag} 的文章，共${`${count}篇文章`}。`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}，${publication}上的系列，共${`${count}個部分`}。`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `${year} 年封存`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${publication}在 ${year} 年發布的${`${count}篇文章`}。`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `${name}在${publication}上撰寫的文章。`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `瀏覽${publication}涵蓋的${`${count}個主題`}。`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `瀏覽${publication}發布的 ${count} 個系列。`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `${publication}的所有文章，共 ${count} 篇，依年份排列。`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) => `${publication}的所有文章，由新到舊。`,
  exploreColumnLabel: '探索',
  rssFeedLabel: 'RSS 訂閱',
  languageKickerLabel: '語言',
  languageSwitcherLabel: '語言',
  languageChipsLabel: '可用語言',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${publication}上的${language}文章，共${`${count}篇文章`}。`,
  postRemovedHeading: '這篇文章已被刪除',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `刪除於 ${date}。`,
  postRemovedHomeLabel: '前往首頁',
  versionPageHeading: '網站版本',
  versionTemplateLabel: '範本',
  versionThemeLabel: '主題',
  versionSchemasLabel: '資料結構',
  versionToolchainLabel: '發布工具鏈',
  versionCommitLabel: '原始碼提交',
  versionBuiltAtLabel: '建置時間',
  listenNavLabel: '收聽',
  listenNavCurrentLabel: '收聽本文',
  listenInviteTitle: '騰不出手？不妨聽一聽。',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `本文也有 ${minutes} 分鐘的對話版。適合開車、健身或洗碗時收聽。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `本文也有 ${minutes} 分鐘的朗讀版。適合開車、健身或洗碗時收聽。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `本文也有 ${minutes} 分鐘的辯論版。適合開車、健身或洗碗時收聽。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `本文也有 ${minutes} 分鐘的短劇版。適合開車、健身或洗碗時收聽。`,
  listenInvitePlayLabel: '播放',
  listenInviteDeclineLabel: '不用了',
  listenInviteNote: 'AI 配音，改編自本文。',
  listenInviteCloseLabel: '暫時關閉',
  listenPlayerRegionLabel: '音訊播放器',
  listenPlayerNowPlayingLabel: '正在播放',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${index} / ${count}`,
  listenPlayerPlayLabel: '播放',
  listenPlayerPauseLabel: '暫停',
  listenPlayerBackLabel: '倒退 15 秒',
  listenPlayerPreviousLabel: '上一集',
  listenPlayerNextLabel: '下一集',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `播放速度 ${rate} 倍`,
  listenPlayerSeekLabel: '進度',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${elapsed} / ${total}`,
  listenPlayerCloseLabel: '停止並關閉',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `正在播放：${title}`,
  listenListHeading: '收聽本部落格',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count} 集 · ${duration}`,
  listenListPlayAllLabel: '全部播放',
  listenListShuffleLabel: '隨機播放',
  listenListOrderLabel: '排序',
  listenListNewestLabel: '最新優先',
  listenListOldestLabel: '最早優先',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `顯示全部 ${count} 集`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `播放 ${title}`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes} 分鐘`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) =>
    `${hours} 小時 ${minutes} 分鐘`,
  previewNotSavedLabel: '僅供預覽，未儲存任何內容。',
  previewSignInUnavailableLabel: '預覽中無法登入',
  previewNotPublishedLabel: '此頁面尚未發佈',
  previewAudioUnavailableLabel: '文章發佈後即可播放音訊',
  videoPlayLabel: '播放影片',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `在 ${provider} 觀看`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `在 ${site} 閱讀`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `下載 PDF（${size}）`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `${site} 推薦`,
  recommendationVisitLabel: '前往',
  commentLikeLabel: '讚',
  commentUnlikeLabel: '收回讚',
  commentPinnedLabel: '已置頂',
  commentTeamLabel: '團隊',
  commentTeamReadingLabel: '來自本站團隊',
  commentSortLabel: '排序留言',
  commentSortNewestLabel: '最新',
  commentSortOldestLabel: '最舊',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `總票數：${n}`,
  pollYourVoteLabel: '你的投票',
  pollChangeHintLabel: '選擇其他選項即可更改投票。',
  pollSavedLabel: '你的投票已儲存。',
  headingLinkLabel: '指向此部分的連結',
  diagramAlt: '圖表',
  calloutNoteLabel: '注意',
  calloutTipLabel: '提示',
  calloutImportantLabel: '重要',
  calloutWarningLabel: '警告',
  calloutCautionLabel: '小心',
  diagramOpenLabel: '開啟圖表',
  diagramCloseLabel: '關閉',
  diagramZoomInLabel: '放大',
  diagramZoomOutLabel: '縮小',
  diagramFitLabel: '符合畫面',
  readerTextSizeLabel: '文字大小',
  readerPaperLabel: '紙張',
  readerScreenLabel: '螢幕',
  readerCommentsLabel: '留言',
  readerTextScreenLabel: '文字與螢幕',
  readerContentsLabel: '目錄',
  bookOpenLabel: '開啟故事',
  bookReadAgainLabel: '再讀一遍',
  bookBackToLabel: (site) => `返回${site}`,
  bookNextStoryLabel: (title) => `下一個故事：${title}`,
  bookTheEndLabel: '完',
  bookByLabel: (authors) => `作者：${authors}`,
  bookMinutesLeftLabel: (minutes) => `還剩約 ${minutes} 分鐘`,
  bookNightLabel: '夜間',
  bookWhiteLabel: '白色',
  bookGoToPageLabel: '前往頁面',
  bookPickPageLabel: '選擇頁面',
  bookCloseLabel: '關閉',
  bookCoverLabel: '封面',
  bookConversationLabel: (count) => `討論（${count}）`,
  libraryHeading: '書庫',
  libraryCollectionsLabel: '合集',
  libraryViewLabel: '檢視',
  libraryShowAsLabel: '顯示方式',
  libraryListLabel: '列表',
  libraryCoversLabel: '封面',
  libraryNewLabel: '新',
  libraryReadLabel: '已讀',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('zh-Hant', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(
      new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      ),
    );
  },
});
