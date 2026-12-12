//  GET /api/v1/policies/privacy-policy                    public   getPrivacyPolicy()
//  GET /api/v1/policies/terms-of-use                      public   getTermsOfUse()
//  GET /api/v1/policies/illegal-content-risk-assessment   public   getPolicy('illegal-content-risk-assessment')
//  GET /api/v1/policies/childrens-access-assessment       public   getPolicy('childrens-access-assessment')
//  GET /api/v1/policies/childrens-risk-assessment         public   getPolicy('childrens-risk-assessment')
//404 means the document exists but hasn't been published yet (its master file is empty). The three Online Safety
//Act assessments stay that way until the team has agreed them.
import { ApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { PolicyDocumentDto, PolicyName } from '../types/policy'

export class PolicyApiHandler extends ApiHandler {
  constructor(tokens?: TokenStore) {
    super('/policies', tokens)
  }

  getPolicy(name: PolicyName): Promise<PolicyDocumentDto> {
    return this.get<PolicyDocumentDto>(`/${name}`)
  }

  getPrivacyPolicy(): Promise<PolicyDocumentDto> {
    return this.getPolicy('privacy-policy')
  }

  getTermsOfUse(): Promise<PolicyDocumentDto> {
    return this.getPolicy('terms-of-use')
  }
}
