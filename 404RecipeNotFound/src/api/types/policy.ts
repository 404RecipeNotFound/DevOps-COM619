//Shapes for /api/v1/policies, matching PolicyController in COM619-Controller.

//the kebab-case names the backend serves, also the last path segment.
//The three Online Safety Act assessments answer 404 until the team has published them
export type PolicyName =
  | 'privacy-policy'
  | 'terms-of-use'
  | 'illegal-content-risk-assessment'
  | 'childrens-access-assessment'
  | 'childrens-risk-assessment'

//PolicyDocumentDto
export interface PolicyDocumentDto {
  name: PolicyName
  //the document body as Markdown
  content: string
}
