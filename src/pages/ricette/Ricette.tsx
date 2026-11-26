import { builtinRecipes } from '../../recipes/catalog'
import { Page } from '../../ui'
import Browser from './Browser'

export default function Ricette() {
  return (
    <Page title="Ricette" subtitle={`${builtinRecipes().length} idee, più le tue`}>
      <Browser />
    </Page>
  )
}
