/**
 * Chrome message catalog for the `ja` locale. Keys, value kinds and
 * placeholders must match `en.js` exactly (test/messages-parity.test.js).
 * See docs/LOCALES.md.
 *
 * @type {Readonly<Record<string, string | ((...args: string[]) => string)>>}
 */
export default Object.freeze({
  skipToContent: '本文へスキップ',
  homeLinkLabel: 'ホーム',
  primaryNavigationLabel: 'メイン',
  footerNavigationLabel: 'フッター',
  breadcrumbNavigationLabel: 'パンくずリスト',
  paginationNavigationLabel: 'ページ送り',
  previousPageLabel: '前へ',
  nextPageLabel: '次へ',
  /** @type {(current: string, total: string) => string} */
  pageStatusLabel: (current, total) => `${current} / ${total} ページ`,
  authorsSectionLabel: '著者',
  tagsSectionLabel: 'タグ',
  seriesSectionLabel: 'シリーズ',
  archiveSectionLabel: 'アーカイブ',
  indexHeading: 'すべての記事',
  authorsIndexLabel: '著者',
  tagIndexLabelPrefix: 'タグ:',
  seriesIndexLabelPrefix: 'シリーズ:',
  archiveYearLabelPrefix: 'アーカイブ:',
  /** @type {(displayName: string) => string} */
  aboutAuthorHeading: (displayName) => `${displayName}について`,
  /** @type {(displayName: string) => string} */
  byLineLabel: (displayName) => `${displayName}`,
  footerCopyrightPrefix: '©',
  footerAttributionLabel: 'Galascribe',
  footerAttributionAriaLabel: 'Galascribe、新しいタブで開きます',
  footerLegalLabel: '法的情報',
  termsLinkLabel: '利用規約',
  privacyLinkLabel: 'プライバシー',
  consentRegionLabel: 'プライバシー設定',
  /** @type {(providerName: string) => string} */
  consentText: (providerName) =>
    `このサイトでは、読者の傾向を知るために${providerName}を利用したいと考えています。同意するまで何も読み込まれず、設定はいつでもフッターから変更できます。`,
  consentAcceptLabel: 'アクセス解析を許可',
  consentAcceptAllLabel: '同意する',
  /** @type {(ads: string) => string} */
  consentAdsText: (ads) =>
    `このサイトでは、広告を表示するために${ads}を利用したいと考えています。同意するまで何も読み込まれず、設定はいつでもフッターから変更できます。`,
  /** @type {(ads: string, analytics: string) => string} */
  consentAdsAnalyticsText: (ads, analytics) =>
    `このサイトでは、広告を表示するために${ads}を、読者の傾向を知るために${analytics}を利用したいと考えています。同意するまで何も読み込まれず、設定はいつでもフッターから変更できます。`,
  consentDeclineLabel: '許可しない',
  consentOpenLabel: 'プライバシー設定',
  errorPageHeading: 'ページが見つかりません',
  errorPageBody:
    'お探しのページは見つかりませんでした。移動、名称変更、または削除された可能性があります。',
  errorPageReturnHomeLabel: 'ホームに戻る',
  errorPageArchiveLabel: 'すべての記事を見る',
  followEmailPrompt: 'メールがよいですか？',
  appearanceControlLabel: '外観',
  appearanceModeLightLabel: 'ライト',
  appearanceModeDarkLabel: 'ダーク',
  appearanceModeSystemLabel: 'システム',
  searchButtonLabel: '検索',
  searchButtonAriaLabel: '記事を検索',
  searchPlaceholderLabel: 'このサイトを検索',
  searchEmptyLabel: '該当する記事はありません。',
  searchUnavailableLabel: '現在、検索は利用できません。',
  copyCodeLabel: 'コピー',
  copiedLabel: 'コピーしました',
  linkCopiedLabel: 'リンクをコピーしました。',
  copyBlockedLabel:
    'ここではコピーできません。ブラウザからアドレスをコピーしてください。',
  codeSelectedLabel:
    'コードを選択しました。Ctrl C または Command C でコピーできます。',
  savedLabel: 'あとで読むに保存しました。',
  unsavedLabel: '保存した記事から削除しました。',
  menuSummaryLabel: 'メニュー',
  featuredLabel: '注目',
  readEssayLabel: 'エッセイを読む',
  latestHeading: '新着',
  moreArticlesHeading: 'その他の記事',
  browseByTagLabel: 'タグから探す',
  seriesCardLabel: 'シリーズ',
  /** @type {(count: string) => string} */
  partsCountLabel: (count) => `全${`${count}話`}`,
  startSeriesLabel: '第1話から読む',
  newsletterLabel: 'ニュースレター',
  newsletterActionLabel: '購読する',
  /** @type {(minutes: string) => string} */
  readingTimeLabel: (minutes) => `読了目安 ${minutes}分`,
  /** @type {(part: string, total: string) => string} */
  seriesPartLabel: (part, total) => `第${part}話 / 全${total}話`,
  onThisPageLabel: 'このページの内容',
  writtenByLabel: '執筆',
  aboutTheAuthorLabel: '著者について',
  youAreHereLabel: '現在位置',
  newerArticleLabel: '新しい記事',
  olderArticleLabel: '古い記事',
  moreArticlesNavigationLabel: 'その他の記事',
  keepReadingHeading: '続けて読む',
  summaryHeading: '要約',
  faqHeading: '質問と回答',
  /** @type {(tag: string) => string} */
  moreInTagLabel: (tag) => `${tag}の記事をもっと見る`,
  interactionsHeading: 'リアクション',
  reactionsGroupLabel: 'リアクション',
  likeLabel: 'いいね',
  commentsHeading: 'コメント',
  interactionsNeedScriptNotice:
    'リアクションとコメントにはJavaScriptが必要です。',
  showMoreCommentsLabel: 'コメントをさらに表示',
  shareLabel: '共有',
  copyLinkLabel: 'この記事のリンクをコピー',
  saveForLaterLabel: 'あとで読む',
  /** @type {(network: string) => string} */
  shareOnLabel: (network) => `${network}で共有`,
  shareByEmailLabel: 'メールで共有',
  shareNativeLabel: 'この記事を共有',
  followLabel: 'フォロー',
  followingLabel: 'フォロー中',
  unfollowLabel: 'フォロー解除',
  /** @type {(name: string) => string} */
  followAriaLabel: (name) => `${name}をフォロー`,
  /** @type {(name: string) => string} */
  unfollowAriaLabel: (name) => `${name}のフォローを解除`,
  /** @type {(name: string) => string} */
  followedAnnouncement: (name) => `${name}をフォローしました。`,
  /** @type {(name: string) => string} */
  unfollowedAnnouncement: (name) => `${name}のフォローを解除しました。`,
  /** @type {(count: string) => string} */
  followersCountLabel: (count) => `フォロワー${count}人`,
  followersTeamHint: 'サイトのチームにのみ表示されます',
  followDisabledMessage: '現在、このサイトではフォローを利用できません。',
  followAuthorMissingMessage: '現在、この著者はフォローできません。',
  audienceNetworkError:
    'Galascribeに接続できませんでした。もう一度お試しください。',
  audienceRateLimited: '試行回数が多すぎます。しばらくしてからお試しください。',
  audienceGenericError: '問題が発生しました。もう一度お試しください。',
  audienceStorageBlocked:
    'サインインに必要なストレージがブラウザでブロックされています。',
  audienceSignInUnsupported:
    'このブラウザでは、このページでサインインできません。',
  audienceSignInFailed:
    'サインインが完了しませんでした。もう一度お試しください。',
  audienceSignInInvalid:
    'このサインインリンクは無効です。もう一度お試しください。',
  honeypotLabel: 'この欄は空のままにしてください',
  fieldRequiredMessage: 'この項目は必須です。',
  fieldInvalidMessage: 'この項目を確認してください。',
  newsletterEmailLabel: 'メールアドレス',
  newsletterCheckInbox: '受信トレイを確認して登録を完了してください',
  newsletterFullMessage:
    'このニュースレターは現在、新規の購読を受け付けていません。',
  newsletterEmailInvalid: '有効なメールアドレスを入力してください。',
  contactLinkLabel: 'お問い合わせ',
  contactPageTitle: 'お問い合わせ',
  contactDefaultIntro:
    'ご質問やご意見はありますか？ メッセージを送っていただければ、著者がメールで返信します。',
  contactNameLabel: 'お名前',
  contactEmailLabel: 'メール',
  contactMessageLabel: 'メッセージ',
  contactWebsiteLabel: 'ウェブサイト（任意）',
  contactPhoneLabel: '電話番号（任意）',
  contactSubmitLabel: '送信',
  contactNoscript:
    'このフォームにはJavaScriptが必要です。有効にしてからメッセージを送信してください。',
  contactSent: 'メッセージを送信しました。ありがとうございます。',
  contactUnavailable: '現在、このフォームはメッセージを受け付けていません。',
  contactRateLimited:
    'こちらからのメッセージが多すぎます。しばらくしてからお試しください。',
  contactMessageLinks: 'メッセージに含められるリンクは2つまでです。',
  tagListLabel: 'タグ',
  tagKickerLabel: 'タグ',
  seriesKickerLabel: 'シリーズ',
  archiveKickerLabel: 'アーカイブ',
  authorKickerLabel: '著者',
  /** @type {(count: string) => string} */
  articleCountLabel: (count) => `${`${count}件の記事`}`,
  emptyListingLabel: '記事はまだありません。',
  editionsNavigationLabel: 'エディション',
  editionOriginalLabel: 'オリジナル',
  editionQuickReadLabel: 'かんたん版',
  editionStandardLabel: '標準版',
  editionDeepDiveLabel: '詳細版',
  editionNoticeLabel:
    '生成版（著者が確認済み）です。基準となるのはオリジナルです',
  /** @type {(title: string, edition: string) => string} */
  editionPageTitle: (title, edition) => `${title}（${edition}）`,
  aboutPageTitle: 'このサイトについて',
  aboutLinkLabel: 'このサイトについて',
  /** @type {(date: string) => string} */
  updatedLabel: (date) => `更新: ${date}`,
  /** @type {(tag: string) => string} */
  tagPageTitle: (tag) => `「${tag}」タグの記事`,
  /** @type {(count: string, tag: string, publication: string) => string} */
  tagPageDescription: (count, tag, publication) =>
    `${publication}の「${tag}」タグの記事（${`${count}件の記事`}）。`,
  /** @type {(count: string, name: string, publication: string) => string} */
  seriesPageDescription: (count, name, publication) =>
    `${name}、${publication}の全${`${count}話`}のシリーズ。`,
  /** @type {(year: string) => string} */
  archivePageTitle: (year) => `${year}年のアーカイブ`,
  /** @type {(count: string, year: string, publication: string) => string} */
  archivePageDescription: (count, year, publication) =>
    `${publication}で${year}年に公開された${`${count}件の記事`}。`,
  /** @type {(name: string, publication: string) => string} */
  authorPageDescription: (name, publication) =>
    `${publication}に掲載された${name}の記事。`,
  /** @type {(count: string, publication: string) => string} */
  tagsRootDescription: (count, publication) =>
    `${publication}で扱っている${`${count}件のトピック`}を探せます。`,
  /** @type {(count: string, publication: string) => string} */
  seriesRootDescription: (count, publication) =>
    `${publication}で公開されている${count}件のシリーズを探せます。`,
  /** @type {(count: string, publication: string) => string} */
  archiveRootDescription: (count, publication) =>
    `${publication}のすべての記事（全${count}件）を年別に掲載しています。`,
  /** @type {(publication: string) => string} */
  indexPageDescription: (publication) =>
    `${publication}のすべての記事を新しい順に掲載しています。`,
  exploreColumnLabel: '探す',
  rssFeedLabel: 'RSSフィード',
  languageKickerLabel: '言語',
  languageSwitcherLabel: '言語',
  languageChipsLabel: '利用できる言語',
  /** @type {(count: string, language: string, publication: string) => string} */
  languageIndexDescription: (count, language, publication) =>
    `${publication}の${language}の${`${count}件の記事`}。`,
  postRemovedHeading: 'この記事は削除されました',
  /** @type {(date: string) => string} */
  postRemovedBody: (date) => `${date}に削除されました。`,
  postRemovedHomeLabel: 'ホームへ',
  versionPageHeading: 'サイトのバージョン',
  versionTemplateLabel: 'テンプレート',
  versionThemeLabel: 'テーマ',
  versionSchemasLabel: 'スキーマ',
  versionToolchainLabel: '公開ツールチェーン',
  versionCommitLabel: 'ソースコミット',
  versionBuiltAtLabel: 'ビルド日時',
  listenNavLabel: '聴く',
  listenNavCurrentLabel: 'この記事を聴く',
  listenInviteTitle: '手がふさがっていませんか？聴くこともできます。',
  /** @type {(minutes: string) => string} */
  listenInviteBodyConversation: (minutes) =>
    `この記事は${minutes}分の会話としても聴けます。ドライブやワークアウト、皿洗いのお供にどうぞ。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyNarration: (minutes) =>
    `この記事は${minutes}分のナレーションとしても聴けます。ドライブやワークアウト、皿洗いのお供にどうぞ。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodyDebate: (minutes) =>
    `この記事は${minutes}分のディベートとしても聴けます。ドライブやワークアウト、皿洗いのお供にどうぞ。`,
  /** @type {(minutes: string) => string} */
  listenInviteBodySkit: (minutes) =>
    `この記事は${minutes}分のスキットとしても聴けます。ドライブやワークアウト、皿洗いのお供にどうぞ。`,
  listenInvitePlayLabel: '再生する',
  listenInviteDeclineLabel: 'いいえ、結構です',
  listenInviteNote: 'AI音声で、この記事をもとに制作しています。',
  listenInviteCloseLabel: '今は閉じる',
  listenPlayerRegionLabel: 'オーディオプレーヤー',
  listenPlayerNowPlayingLabel: '再生中',
  /** @type {(index: string, count: string) => string} */
  listenPlayerPositionLabel: (index, count) => `${index} / ${count}`,
  listenPlayerPlayLabel: '再生',
  listenPlayerPauseLabel: '一時停止',
  listenPlayerBackLabel: '15秒戻る',
  listenPlayerPreviousLabel: '前のエピソード',
  listenPlayerNextLabel: '次のエピソード',
  /** @type {(rate: string) => string} */
  listenPlayerSpeedLabel: (rate) => `再生速度 ${rate}倍`,
  listenPlayerSeekLabel: '再生位置',
  /** @type {(elapsed: string, total: string) => string} */
  listenPlayerTimeLabel: (elapsed, total) => `${elapsed} / ${total}`,
  listenPlayerCloseLabel: '停止して閉じる',
  /** @type {(title: string) => string} */
  listenPlayerPlayingAnnouncement: (title) => `再生中: ${title}`,
  listenListHeading: 'このブログを聴く',
  /** @type {(count: string, duration: string) => string} */
  listenListSummary: (count, duration) => `${count}エピソード · ${duration}`,
  listenListPlayAllLabel: 'すべて再生',
  listenListShuffleLabel: 'シャッフル',
  listenListOrderLabel: '並び順',
  listenListNewestLabel: '新しい順',
  listenListOldestLabel: '古い順',
  /** @type {(count: string) => string} */
  listenListShowAllLabel: (count) => `すべて表示（${count}件）`,
  /** @type {(title: string) => string} */
  listenListPlayTrackLabel: (title) => `${title}を再生`,
  /** @type {(minutes: string) => string} */
  listenDurationMinutes: (minutes) => `${minutes}分`,
  /** @type {(hours: string, minutes: string) => string} */
  listenDurationHoursMinutes: (hours, minutes) => `${hours}時間${minutes}分`,
  previewNotSavedLabel: 'プレビューのみです。何も保存されていません。',
  previewSignInUnavailableLabel: 'プレビューではサインインできません',
  previewNotPublishedLabel: 'このページはまだ公開されていません',
  previewAudioUnavailableLabel: 'この記事が公開されると音声を再生できます',
  videoPlayLabel: '動画を再生',
  /** @type {(provider: string) => string} */
  videoOpenOnLabel: (provider) => `${provider}で見る`,
  /** @type {(site: string) => string} */
  bookmarkReadOnLabel: (site) => `${site}で読む`,
  /** @type {(size: string) => string} */
  fileDownloadLabel: (size) => `PDFをダウンロード（${size}）`,
  /** @type {(site: string) => string} */
  recommendationsHeading: (site) => `${site}のおすすめ`,
  recommendationVisitLabel: 'アクセス',
  commentLikeLabel: 'いいね',
  commentUnlikeLabel: 'いいねを取り消す',
  commentPinnedLabel: '固定',
  commentTeamLabel: 'チーム',
  commentTeamReadingLabel: 'このサイトのチームから',
  commentSortLabel: 'コメントを並べ替え',
  commentSortNewestLabel: '新しい順',
  commentSortOldestLabel: '古い順',
  /** @type {(n: string) => string} */
  pollTotalLabel: (n) => `投票数の合計: ${n}`,
  pollYourVoteLabel: 'あなたの投票',
  pollChangeHintLabel: '投票を変更するには、別の選択肢を選んでください。',
  pollSavedLabel: '投票を保存しました。',
  headingLinkLabel: 'このセクションへのリンク',
  diagramAlt: '図',
  calloutNoteLabel: '注記',
  calloutTipLabel: 'ヒント',
  calloutImportantLabel: '重要',
  calloutWarningLabel: '警告',
  calloutCautionLabel: '注意',
  diagramOpenLabel: '図を開く',
  diagramCloseLabel: '閉じる',
  diagramZoomInLabel: '拡大',
  diagramZoomOutLabel: '縮小',
  diagramFitLabel: '画面に合わせる',
  readerTextSizeLabel: '文字サイズ',
  readerPaperLabel: 'ペーパー',
  readerScreenLabel: '画面',
  readerCommentsLabel: 'コメント',
  readerTextScreenLabel: '文字と画面',
  readerContentsLabel: '目次',
  bookOpenLabel: '物語を開く',
  bookReadAgainLabel: 'もう一度読む',
  bookBackToLabel: (site) => `${site}に戻る`,
  bookNextStoryLabel: (title) => `次の物語：${title}`,
  bookTheEndLabel: 'おしまい',
  bookByLabel: (authors) => `作：${authors}`,
  bookMinutesLeftLabel: (minutes) => `あと約${minutes}分`,
  bookNightLabel: 'ナイト',
  bookWhiteLabel: 'ホワイト',
  bookGoToPageLabel: 'ページへ移動',
  bookPickPageLabel: 'ページを選ぶ',
  bookCloseLabel: '閉じる',
  bookCoverLabel: '表紙',
  bookConversationLabel: (count) => `会話（${count}）`,
  libraryHeading: 'ライブラリ',
  libraryCollectionsLabel: 'コレクション',
  libraryViewLabel: '表示',
  libraryShowAsLabel: '表示形式',
  libraryListLabel: 'リスト',
  libraryCoversLabel: 'カバー',
  libraryNewLabel: '新着',
  libraryReadLabel: '既読',
  /** @type {(iso: string) => string} */
  formatDate: (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!match) return iso;
    return new Intl.DateTimeFormat('ja', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(
      new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
      ),
    );
  },
});
