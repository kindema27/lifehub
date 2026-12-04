import { useNavigate, useParams } from 'react-router-dom'
import { useActivePlan } from '../../nutrition/data'
import { Page } from '../../ui'
import { NC, Tabs } from './common'
import OggiTab from './OggiTab'
import SettimanaTab from './SettimanaTab'
import SpesaTab from './SpesaTab'
import PianoTab from './PianoTab'
import { StartEmpty } from './Import'
import Browser from '../ricette/Browser'
import { useShown } from '../../sections'

type Tab = 'oggi' | 'settimana' | 'ricette' | 'spesa' | 'piano'
const TABS: { key: Tab; label: string }[] = [
  { key: 'oggi', label: 'Oggi' },
  { key: 'settimana', label: 'Settimana' },
  { key: 'ricette', label: 'Ricette' },
  { key: 'spesa', label: 'Spesa' },
  { key: 'piano', label: 'Piano' },
]

export default function Nutrizione() {
  const { tab = 'oggi' } = useParams()
  const nav = useNavigate()
  const plan = useActivePlan()
  const shown = useShown()
  const tabs = TABS.filter((x) => x.key !== 'ricette' || shown('ricette'))
  const t = (tabs.some((x) => x.key === tab) ? tab : 'oggi') as Tab

  return (
    <Page title="Nutrizione" subtitle={plan ? plan.name : 'Piano, menu e spesa'} accent={NC}>
      {plan === undefined ? null : plan === null ? (
        <StartEmpty />
      ) : (
        <>
          <Tabs value={t} onChange={(k) => nav(`/nutrizione/${k}`, { replace: true })} tabs={tabs} />
          {t === 'oggi' && <OggiTab plan={plan} />}
          {t === 'settimana' && <SettimanaTab plan={plan} />}
          {t === 'ricette' && <Browser />}
          {t === 'spesa' && <SpesaTab />}
          {t === 'piano' && <PianoTab plan={plan} />}
        </>
      )}
    </Page>
  )
}
