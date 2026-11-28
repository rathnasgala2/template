/**
 * Minimal ambient typing for `markdown-it-footnote`, which ships no
 * declarations: it is a markdown-it plugin function.
 */
declare module 'markdown-it-footnote' {
  import type MarkdownIt from 'markdown-it';
  const footnotePlugin: (md: MarkdownIt) => void;
  export default footnotePlugin;
}
