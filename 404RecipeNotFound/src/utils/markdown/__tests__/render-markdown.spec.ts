import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '@/utils/markdown/render-markdown'

describe('renderMarkdown', () => {
  it('takes a leading # heading out as the title, as plain text', () => {
    const { title, html } = renderMarkdown(
      '# The **Privacy** Policy\n\n## 1. Who we are\n\nA student project.',
    )
    expect(title).toBe('The Privacy Policy')
    expect(html).not.toContain('<h1')
    expect(html).toContain('<h2>1. Who we are</h2>')
    expect(html).toContain('<p>A student project.</p>')
  })

  it('has no title when the document does not start with a # heading', () => {
    const { title, html } = renderMarkdown('## Section\n\n# Later heading')
    expect(title).toBeNull()
    expect(html).toContain('<h1>Later heading</h1>')
  })

  it('renders lists, nested lists and tables', () => {
    const { html } = renderMarkdown('- one\n  - nested\n\n| A | B |\n| - | - |\n| 1 | 2 |')
    expect(html).toMatch(/<ul>\s*<li>one\s*<ul>\s*<li>nested<\/li>/)
    expect(html).toContain('<table>')
    expect(html).toContain('<td>1</td>')
  })

  it('opens links to other sites in a new tab, and leaves site links alone', () => {
    const { html } = renderMarkdown('[ICO](https://ico.org.uk) and [terms](/policies/terms-of-use)')
    expect(html).toContain(
      '<a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ICO</a>',
    )
    expect(html).toContain('<a href="/policies/terms-of-use">terms</a>')
  })

  it('escapes raw HTML and drops unsafe links', () => {
    const { html } = renderMarkdown(
      '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> [x](javascript:alert(1)) [y](data:text/html,hi)',
    )
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toMatch(/href="(javascript|data):/)
  })
})
