//Shapes for /api/v1/policies, matching PolicyController in COM619-Controller.

//the kebab-case names the backend serves, also the last path segment
export type PolicyName = 'privacy-policy' | 'terms-of-use'

//PolicyDocumentDto
export interface PolicyDocumentDto {
  name: PolicyName
  //the document body as Markdown
  content: string
}
