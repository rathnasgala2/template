/**
 * Hand-maintained declaration surface for `@rathnasgala2/template`: this
 * package is JSDoc-typed JavaScript ESM, with no TypeScript sources.
 *
 * Every `build-input:2.0.0` / `artifact-manifest:2.0.0` shape below is a
 * pragmatic subset of the published schemas' exact shapes: it types every
 * field this renderer actually reads or writes, and widens everything else
 * to `unknown`/index signatures rather than re-authoring the full published
 * schema as TypeScript. The `@rathnasgala2/schemas` package (JSON Schema
 * plus `validateGalaDocument`) remains the single source of truth for
 * validity; these types exist only so `tsc --checkJs` can check this
 * package's own code.
 */

/** The published npm package name for this renderer. */
export declare const TEMPLATE_PACKAGE_NAME: string;

/** The renderer's published major.minor.patch version. */
export declare const TEMPLATE_PACKAGE_VERSION: string;

/** A `packageIdentity`-shaped record: package, version, integrity, registry. */
export interface PackageIdentity {
  package: string;
  version: string;
  integrity: string;
  registry: string;
}

/** A `resolvedFile`-shaped reference: path plus source digest. */
export interface ResolvedFileRef {
  path: string;
  sourceDigest: string;
}

/** A `resolvedMedia`-shaped reference. */
export interface ResolvedMediaRef {
  file: ResolvedFileRef;
  alt: string;
  role: 'informative' | 'decorative';
}

/** A `normalizedSource`-shaped discriminated reference. */
export type NormalizedSource =
  | { kind: 'authored'; sourcePath: string; sourceDigest: string }
  | { kind: 'built-in-default'; defaultId: string; defaultDigest: string };

/** A `renderableBody`-shaped normalized body. */
export interface RenderableBody {
  sourcePath: string;
  sourceDigest: string;
  bodyMediaType: 'text/html';
  body: string;
  bodyDigest: string;
  renderPolicy: { name: string; version: string; digest: string };
}

/**
 * A `contentEdition`-shaped object: which article a `kind: "edition"` document
 * restates, at what depth, and where it came from. A stale edition never
 * reaches the renderer, so `sourceDigest` is carried but not compared.
 */
export interface ContentEdition {
  of: string;
  kind: 'QUICK_READ' | 'STANDARD' | 'DEEP_DIVE';
  sourceDigest: string;
  generation: { provider: string; model: string; generationId: string };
  approvedAt: string;
}

/** The closed `seo` object of a content record's frontmatter. */
export interface ContentSeo {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  noindex?: boolean;
}

/**
 * One post's audio after publish intake (schemas 3.26.0): the repository file
 * (under an `assetRoots` entry), its media type and its size and digest. The
 * renderer copies it as-is.
 */
export interface ListenAudioNormalized {
  sourcePath: string;
  mediaType: 'audio/mpeg' | 'audio/mp4';
  bytes: number;
  sha256: string;
}

/** What an audio version is: a conversation, a narration, a debate or a skit. */
export type ListenFormat = 'conversation' | 'narration' | 'debate' | 'skit';

/** A post's `listen` front-matter member after publish intake (schemas 3.26.0). */
export interface ListenNormalized {
  audio: ListenAudioNormalized;
  /** Whole seconds, 1 to 10800. */
  durationSeconds: number;
  format: ListenFormat;
}

/** A `contentFrontmatterNormalized`-shaped record's fields this renderer reads. */
export interface ContentFrontmatterNormalized {
  id: string;
  kind: 'article' | 'page' | 'edition';
  title: string;
  description?: string;
  language: string;
  authorIds: string[];
  tags: string[];
  series?: string;
  seriesOrder?: number;
  status: 'published' | 'unlisted';
  createdAt: string;
  publishedAt: string;
  updatedAt?: string;
  slug: string;
  route?: string;
  hero?: ResolvedMediaRef;
  socialImage?: ResolvedFileRef;
  redirects: string[];
  /** Optional search-engine overrides (schemas 3.12.0). */
  seo?: ContentSeo;
  /** Present exactly when `kind` is `edition`. */
  edition?: ContentEdition;
  /** The slug of the article this article translates (schemas 3.21.0). */
  translationOf?: string;
  /** The day (`YYYY-MM-DD`) the article leaves the site (schemas 3.25.0). */
  deleteDate?: string;
  /** The article's audio version, `kind: "article"` only (schemas 3.26.0). */
  listen?: ListenNormalized;
  /** Plain-text summary shown above the body, 1 to 500 graphemes (schemas 3.55.0). */
  summary?: string;
  /** Questions and answers shown after the body, 1 to 20 (schemas 3.55.0). */
  faq?: readonly ContentFaqItem[];
  /**
   * This post's end-of-post action instead of the site's; `kind: "none"` hides
   * the block. `kind: "article"` only (schemas 3.56.0).
   */
  action?: PostActionOverride;
  /**
   * Text for social cards and share buttons only (schemas 3.64.0): `title`
   * (1 to 200) and `description` (1 to 500) replace `seo.title` and the
   * description in the Open Graph and Twitter tags alone; `shareUrl` (https)
   * is what every share target shares. The canonical link never uses it.
   */
  social?: { title?: string; description?: string; shareUrl?: string };
  /**
   * One frame after the post, shown only when its URL's origin is in
   * `publication.embeds.allowedOrigins` (schemas 3.64.0).
   */
  embed?: { url: string; title: string; width?: number; height?: number };
}

/**
 * One end-of-post action (schemas 3.56.0). `heading` is 1 to 80 and `text` 1 to
 * 280 characters of plain text; a link's `label` is 1 to 40 and its `url` an
 * absolute `https://` URL or a site path starting with a single `/`.
 */
export type PostAction =
  | { kind: 'follow'; heading?: string; text?: string }
  | { kind: 'newsletter'; heading?: string; text?: string }
  | {
      kind: 'link';
      heading?: string;
      text?: string;
      label: string;
      url: string;
    };

/** A post's own action: one of the above, or `none` to hide the block. */
export type PostActionOverride = PostAction | { kind: 'none' };

/** One question and its plain-text answer; the answer may hold line feeds. */
export interface ContentFaqItem {
  question: string;
  answer: string;
}

/**
 * A `contentBuildMediaFile`-shaped entry: one repository file a document
 * references. Every image the document's body references must be one of
 * these (an image media type).
 */
export interface ContentBuildMediaFile {
  path: string;
  sourceDigest: string;
  mediaType: string;
  byteLength: number;
}

/** A `contentBuildRecord`-shaped record. */
export interface ContentBuildRecord {
  frontmatter: ContentFrontmatterNormalized;
  body: string;
  bodyMediaType: 'text/html';
  bodyDigest: string;
  renderPolicy: { name: string; version: string; digest: string };
  sourcePath: string;
  sourceRevision: string;
  sourceDigest: string;
  resolvedAuthorIds: string[];
  media?: ContentBuildMediaFile[];
}

/** A `socialLink`-shaped reference. */
export interface SocialLink {
  type:
    | 'website'
    | 'email'
    | 'github'
    | 'linkedin'
    | 'mastodon'
    | 'bluesky'
    | 'x'
    | 'youtube'
    | 'other';
  uri: string;
  label?: string;
}

/** An `authorNormalized`-shaped record. */
export interface AuthorNormalized {
  id: string;
  displayName: string;
  biography: string;
  pronouns?: string;
  avatar?: ResolvedFileRef;
  links: SocialLink[];
  localized: unknown[];
  sourcePath: string;
  sourceDigest: string;
  /** Earlier display names, newest last (validated by the build-input schema, then read by `author-redirects.js`). */
  formerNames?: string[];
}

/** A share-group target (`publication.sharing.targets`). */
export type ShareTarget =
  | 'copy-link'
  | 'native'
  | 'x'
  | 'bluesky'
  | 'threads'
  | 'linkedin'
  | 'facebook'
  | 'hacker-news'
  | 'whatsapp'
  | 'telegram'
  | 'reddit'
  | 'email';

/** The subset of `publicationNormalized` this renderer reads. */
export interface PublicationNormalized {
  id: string;
  slug: string;
  title: string;
  description: string;
  canonicalBase: string;
  defaultLanguage: string;
  authorIds: string[];
  contactAuthorId?: string;
  /** The site's title and description in other languages (schemas 3.82.0). */
  translations?: { language: string; title: string; description: string }[];
  socialLinks: unknown[];
  defaultImage?: ResolvedFileRef;
  /**
   * The newsletter panel (schemas 3.22.0): link mode (`mode` absent or
   * `link`) points at the author's own newsletter; Galascribe mode collects
   * and mails subscribers itself.
   */
  newsletter?:
    | { mode?: 'link'; url: string; title: string; text: string }
    | {
        mode: 'galascribe';
        title: string;
        text: string;
        emailContent: 'card' | 'full';
        replyToOwner: boolean;
      };
  /**
   * The end-of-post action block (schemas 3.56.0); absent means no block.
   */
  postAction?: PostAction;
  /**
   * The https origins a post's `embed` may come from (schemas 3.64.0), 1 to 16,
   * scheme and host only. They join the CSP `frame-src`; absent means no frame
   * is shown and the CSP is unchanged.
   */
  embeds?: { allowedOrigins: readonly string[] };
  /**
   * The contact form (schemas 3.22.0): `intro` is the rendered body of the
   * optional `gala/theme-pages/contact.md`.
   */
  contactForm?: {
    enabled: boolean;
    fields: { website: boolean; phone: boolean };
    intro?: RenderableBody;
  };
  /**
   * The sites the author recommends (schemas 3.32.0): at most 24, shown on the
   * About page and published as `/.well-known/recommendations.json`.
   */
  recommendations?: {
    url: string;
    title: string;
    description?: string;
    addedOn?: string;
  }[];
  /** The article share group; absent means `["copy-link"]`, `[]` none. */
  sharing?: {
    targets: readonly ShareTarget[];
    /** Subreddit name without `r/`; empty or absent means plain submit. */
    reddit?: { community?: string };
    /** X handle without `@`, appended as `via=`; empty or absent means none. */
    x?: { via?: string };
  };
  /**
   * Listen (schemas 3.26.0): audio versions of posts. Absent means off; it is
   * live for a build only with a published article that has audio.
   */
  listen?: {
    enabled: boolean;
    /**
     * The podcast feed's settings (a schemas release after 3.45.0 adds it; the
     * renderer validates it itself, `internal/podcast.js`).
     */
    podcast?: {
      enabled: boolean;
      category: string;
      explicit: boolean;
      cover: ResolvedFileRef;
      description?: string;
      ownerEmail?: string;
    };
  };
  crawlers?: { ai: 'allow' | 'block' };
  /** Posts per listing page, 1 to 50; absent means 10 (schemas 3.25.0). */
  listing?: { pageSize?: number };
  /** How AI systems may use the writing (schemas 3.25.0). */
  aiRights?: {
    search: 'allow' | 'block';
    training: 'allow' | 'block';
    licenseUrl?: string;
  };
  profile?: { route: string; body: RenderableBody };
  footerCard?: {
    enabled: boolean;
    heading: string;
    body: RenderableBody;
    authorIds: string[];
  };
  sourcePath: string;
  sourceDigest: string;
}

/** A `navigationItem`/`navigationLeaf`-shaped entry (leaves never carry
 * children per the `navigation:2.0.0` schema's own `maxItems: 0` on a leaf's
 * `children`, but this renderer only reads `children.length`/iterates it, so
 * one recursive type is sufficient here). */
export interface NavigationItem {
  type: 'internal' | 'external';
  label: string;
  route?: string;
  url?: string;
  children: NavigationItem[];
}

/** The subset of `navigationNormalized` this renderer reads. */
export interface NavigationNormalized {
  items: NavigationItem[];
  footerItems: NavigationItem[];
  source: NormalizedSource;
}

/** The subset of `appearanceNormalized` this renderer reads. */
export interface AppearanceNormalized {
  theme: string;
  colorMode: unknown;
  brandMark?: ResolvedFileRef;
  wordmark?: ResolvedFileRef;
  headerComposition: string;
  footerComposition: string;
  typeScale: string;
  fontAssets: ResolvedFileRef[];
  tokens: Record<string, never>;
  source: NormalizedSource;
  /** The footer attribution switch; absent means the attribution shows. */
  attribution?: { showMadeWith: boolean };
}

/** The subset of `build-input:2.0.0` this renderer reads. */
/** One author-defined reaction (`interactions-config:2.0.0`). */
export interface InteractionsReactionDefinition {
  key: string;
  label: string;
  visual: { kind: 'emoji'; token: string };
  order: number;
  enabled: boolean;
}

/** The repository's `gala/modules/interactions.json` (`interactions-config:2.0.0`). */
export interface InteractionsConfig {
  schemaId: 'urn:gala:schema:interactions-config:2.0.0';
  schemaVersion: '2.0.0';
  reactions: {
    enabled: boolean;
    definitions: InteractionsReactionDefinition[];
  };
  comments: {
    enabled: boolean;
    allowReplies: boolean;
    maxDepth: number;
    /** Reader likes on comments (schemas 3.32.0); absent means off. */
    likes?: boolean;
  };
  publicCounts: { reactions: boolean; comments: boolean };
  /**
   * The "Save for later" control beside the share buttons (schemas 3.58.0);
   * absent counts as false: the control renders only when this is `true`.
   */
  savedPosts?: boolean;
  /** The author Follow control (schemas 3.22.0); absent means off. */
  follows?: {
    enabled: boolean;
    /** Show the follower count to everyone, bucketed (schemas 3.56.0); absent means off. */
    publicCount?: boolean;
  };
}

/** `build-input.modules.interactions`: the config plus the two origins. */
export interface InteractionsModule {
  config: InteractionsConfig;
  apiOrigin: string;
  appOrigin: string;
}

/** The repository's `gala/modules/analytics.json` (`analytics-config:2.0.0`). */
export interface AnalyticsConfig {
  schemaId: 'urn:gala:schema:analytics-config:2.0.0';
  schemaVersion: '2.0.0';
  provider: { kind: 'google-analytics-4'; measurementId: string };
  consent: { policy: 'opt-in' };
}

/** `build-input.modules.analytics`: consent plus one gated analytics provider. */
export interface AnalyticsModule {
  config: AnalyticsConfig;
}

/** A `policyPageNormalized`-shaped page: its title and rendered body. */
export interface PolicyPageNormalized {
  title: string;
  body: RenderableBody;
}

/** `build-input.policies` (schemas 3.16.0): the site's own Terms and Privacy text. */
export interface PoliciesNormalized {
  terms: PolicyPageNormalized;
  privacy: PolicyPageNormalized;
  /** Terms and Privacy in other languages (schemas 3.82.0). */
  translations?: {
    language: string;
    terms?: { title?: string; body: RenderableBody };
    privacy?: { title?: string; body: RenderableBody };
  }[];
}

export interface NormalizedBuildInput {
  schemaId: string;
  schemaVersion: string;
  contractVersion: string;
  repository: {
    repositoryId: string;
    repositoryOwnerId: string;
    sourceRevision: string;
    rootDigest: string;
  };
  sourceRevision: string;
  packages: {
    schemas: PackageIdentity;
    template: PackageIdentity;
    theme: PackageIdentity;
    publisher: PackageIdentity[];
    dependencies: PackageIdentity[];
  };
  publication: PublicationNormalized;
  authors: AuthorNormalized[];
  content: ContentBuildRecord[];
  navigation: NavigationNormalized;
  appearance: AppearanceNormalized;
  modules: {
    interactions?: InteractionsModule;
    analytics?: AnalyticsModule;
  };
  policies?: PoliciesNormalized;
  buildEpoch: string;
  baseUrl: string;
  basePath: string;
  destinationCapabilities: unknown;
  placements: never[];
  inputDigest: string;
}

/** A `buildToolIdentity`-shaped entry. */
export type BuildToolIdentity =
  | { kind: 'runtime'; name: 'node' | 'npm'; version: string; digest: string }
  | { kind: 'package'; package: string; version: string; digest: string };

/** A `manifestRoute`-shaped entry this renderer emits. */
export interface ManifestRouteEntry {
  path: string;
  mediaType: string;
  byteLength: string;
  sha256: string;
  routeClass: 'html' | 'feed' | 'sitemap' | 'asset' | 'error';
  interactionBearing: boolean;
}

/** A `manifestAsset`-shaped entry (the media pipeline emits one per generated file). */
export interface ManifestAssetEntry {
  path: string;
  mediaType: string;
  byteLength: string;
  sha256: string;
  immutable: boolean;
}

/** A `manifestRedirect`-shaped entry. */
export interface ManifestRedirectEntry {
  sourceRoute: string;
  targetRoute: string;
  status: 200;
  backingPath: string;
  sha256: string;
}

/** A `manifestIncludedSource`-shaped entry. */
export interface ManifestIncludedSourceEntry {
  path: string;
  sha256: string;
  sourceRevision: string;
  role:
    | 'publication'
    | 'author'
    | 'content'
    | 'navigation'
    | 'appearance'
    | 'asset';
}

/** A `manifestExcludedInput`-shaped entry. */
export interface ManifestExcludedInputEntry {
  path: string;
  sha256: string;
  ruleId: string;
  reason:
    | 'not-referenced-by-build-input'
    | 'deferred-capability-absent'
    | 'non-artifact-source'
    | 'policy-excluded';
}

/**
 * Provenance facts the renderer cannot derive from `build-input` alone (see
 * `src/core/manifest.js` module documentation). Supplied by the caller
 * (eventually `publish-kernel`/`publish-action`).
 */
export interface RenderProvenance {
  builder: PackageIdentity;
  repositoryCoordinate: string;
  workflowIdentity: string;
  buildToolVersions: BuildToolIdentity[];
  additionalExcludedInputs?: ManifestExcludedInputEntry[];
}

/** Options accepted by `renderPublication`. */
export interface RenderOptions {
  /**
   * Standalone mode, for a site whose owner has left Galascribe. When `true`,
   * every Galascribe-dependent feature is off whatever the build input says:
   * no interactions module (reactions, comments, counts, reading signals,
   * follows, saved posts, poll voting, and none of their scripts), no
   * Galascribe-mode newsletter, no contact form, no footer attribution link,
   * no Galascribe origin in the Content-Security-Policy, and a policy-page
   * section that makes no Galascribe claim. Absent or `false` changes
   * nothing. Any other value throws `RenderOptionsError`.
   */
  standalone?: boolean;
  outputDirectory: string;
  workDirectory: string;
  /**
   * The caller-mounted, read-only repository source tree that
   * `build-input`'s `resolvedFile` references (images, fonts) point into.
   * Must be distinct from `outputDirectory` and `workDirectory`.
   */
  sourceDirectory: string;
  /**
   * An optional caller-mounted, read-only extracted theme package directory
   * (`internal/theme-assets.js`). When supplied, its `theme.json`
   * declared stylesheets (and any declared passive assets) are copied into
   * `assets/theme/` and linked from every generated page. Must be distinct
   * from `outputDirectory`, `workDirectory` and `sourceDirectory`.
   */
  themeDirectory?: string;
  routeNormalizationProfile?: 'directory-index' | 'explicit-file';
  provenance: RenderProvenance;
}

export declare function renderPublication(
  buildInput: unknown,
  options: RenderOptions,
): Promise<{ outputDirectory: string; manifest: Record<string, unknown> }>;

export declare class BuildInputValidationError extends Error {
  diagnostics: ReadonlyArray<Record<string, unknown>>;
  constructor(diagnostics: ReadonlyArray<Record<string, unknown>>);
}

/**
 * `true` in a template whose `renderPublication` honours `options.standalone`.
 * A caller must refuse a standalone build when the loaded template lacks it.
 */
export declare const STANDALONE_RENDER_SUPPORTED: true;

export declare class RenderOptionsError extends Error {
  constructor(message: string);
}

export declare class ArtifactManifestValidationError extends Error {
  diagnostics: ReadonlyArray<Record<string, unknown>>;
  constructor(diagnostics: ReadonlyArray<Record<string, unknown>>);
}

export declare class MediaPipelineError extends Error {
  reasonCode: string;
  referencePath: string;
  constructor(reasonCode: string, message: string, referencePath: string);
}

export declare class RenderPolicyViolationError extends Error {
  constructor(message: string);
}

/**
 * The upstream normalization step: run one authored Markdown source string
 * through the render-policy pipeline (markdown-it -> sanitize-html ->
 * highlighter) and return the exact `renderableBody.body`/`bodyDigest` pair
 * a `build-input:2.0.0` producer places into a `renderableBody`.
 * `renderPublication` never calls this itself; see
 * `src/core/internal/content-security.js`'s module documentation.
 */
export declare function normalizeAuthoredMarkdown(markdownSource: string): {
  html: string;
  bodyDigest: string;
};

/** A plain (not domain-separated) tagged SHA-256 digest of a body's exact UTF-8 bytes. */
export declare function computeBodyDigest(html: string): string;

/**
 * The current published `renderPolicyIdentity`
 * (`{name, version, digest}`) every `renderableBody.renderPolicy` must
 * byte-equal, computed from the published `contracts/render-policy.jcs`
 * file. A consumer that needs to construct or verify a `renderableBody`
 * ahead of calling `renderPublication` can compute this identity without
 * reaching into `src/core/internal/`.
 */
export declare function computeRenderPolicyIdentity(): Promise<{
  name: string;
  version: string;
  digest: string;
}>;
