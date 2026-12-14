//Turns the policy Markdown the backend serves into HTML with markdown-it.
//It is safe to put the result in the page with v-html because of how markdown-it is set up here:
//  - html: false escapes any raw HTML in the document, so <script> or <img onerror> shows as text
//  - markdown-it's validateLink drops javascript:, vbscript:, file: and most data: links
//Don't turn html on or loosen validateLink without adding a sanitiser such as DOMPurify.
import MarkdownIt from 'markdown-it'
import type Token from 'markdown-it/lib/token.mjs'

const md = new MarkdownIt({ html: false, linkify: false, typographer: false })

//links to other sites open in a new tab, without giving that tab access to this one
const renderLink =
  md.renderer.rules.link_open ??
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]!
  if (/^https?:\/\//i.test(token.attrGet('href') ?? '')) {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer')
  }
  return renderLink(tokens, idx, options, env, self)
}

export interface RenderedMarkdown {
  //the text of a leading # heading, which is left out of html. null when the document doesn't start with one
  title: string | null
  html: string
}

//the plain text of a heading, without its ** or ` marks
const plainText = (inline: Token | undefined): string =>
  (inline?.children ?? [])
    .filter((child) => child.type === 'text' || child.type === 'code_inline')
    .map((child) => child.content)
    .join('')
    .trim()

export const renderMarkdown = (source: string): RenderedMarkdown => {
  const env = {}
  const tokens = md.parse(source, env)

  //a leading h1 is heading_open, inline, heading_close
  const first = tokens[0]
  if (first?.type === 'heading_open' && first.tag === 'h1') {
    return {
      title: plainText(tokens[1]) || null,
      html: md.renderer.render(tokens.slice(3), md.options, env),
    }
  }
  return { title: null, html: md.renderer.render(tokens, md.options, env) }
}
