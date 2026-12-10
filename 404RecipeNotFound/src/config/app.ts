export const CONFIG = {
  appName: '404RecipeNotFound',
  //where privacy requests and reports about content go (see the Privacy Policy and Terms of Use)
  contactEmail: '404.recipe.not.found@spudsstuff.uk',
}

//a mailto link to report something to the team; the subject says what, so they can find it
export const reportHref = (subject: string): string =>
  `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(subject)}`
