import VoteRating from './VoteRating.vue'

/** The Recipe Score (net household Rating) of a recipe list item, when it has one. */
export function recipeScoreHint(recipe: { attributes?: Record<string, unknown> }): string | null {
  const score = recipe.attributes?.['core-ratings.score']
  if (typeof score !== 'number') return null
  return score > 0 ? `+${score}` : `${score}`
}

export default function activate(ss: any) {
  ss.slot('timeline.entry.footer', VoteRating, { order: 10 })
  ss.sort?.option?.('recipe.list', {
    id: 'top-rated',
    label: 'Top rated',
    sort: '-core-ratings.score',
    order: 60,
    hint: recipeScoreHint,
  })
}
