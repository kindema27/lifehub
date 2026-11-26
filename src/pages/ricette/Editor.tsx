import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { saveMyRecipe, useRecipe } from '../../recipes/data'
import { COURSE_LABEL, parseRecipeText } from '../../recipes/logic'
import type { Course, Ingredient, MealKind } from '../../recipes/types'
import { parseChoice } from '../../nutrition/parse'
import { Button, Card, Chip, Field, HeaderButton, Page, inputCls } from '../../ui'
import { RC } from './Browser'

const COURSES = Object.keys(COURSE_LABEL) as Course[]
const MEALS: MealKind[] = ['colazione', 'spuntino', 'pranzo', 'cena']

const ingToText = (list: Ingredient[]) =>
  list.map((i) => (i.qty == null ? `${i.food} q.b.` : `${i.qty.toString().replace('.', ',')} ${i.unit === 'pz' ? '' : i.unit + ' '}${i.food}`.replace(/\s+/g, ' '))).join('\n')

export default function Editor() {
  const { id } = useParams()
  const existing = useRecipe(id ?? '__none')
  const nav = useNavigate()
  const [title, setTitle] = useState('')
  const [course, setCourse] = useState<Course>('primo')
  const [meals, setMeals] = useState<MealKind[]>(['pranzo', 'cena'])
  const [minutes, setMinutes] = useState(20)
  const [ingText, setIngText] = useState('')
  const [stepsText, setStepsText] = useState('')
  const [paste, setPaste] = useState('')
  const [showPaste, setShowPaste] = useState(!id)

  useEffect(() => {
    if (!existing || !existing.mine) return
    setTitle(existing.title)
    setCourse(existing.course)
    setMeals(existing.meals)
    setMinutes(existing.minutes)
    setIngText(ingToText(existing.ingredients))
    setStepsText(existing.steps.join('\n'))
    setShowPaste(false)
  }, [existing?.id])

  const ingredients = ingText.split('\n').map((l) => parseChoice(l)).filter(Boolean).map((c) => ({ food: c!.food, qty: c!.qty, unit: c!.unit || (c!.qty == null ? 'q.b.' : 'g') }))
  const steps = stepsText.split('\n').map((s) => s.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean)
  const valid = title.trim() && ingredients.length && steps.length && meals.length

  return (
    <Page title={id ? 'Modifica ricetta' : 'Nuova ricetta'} subtitle="Ricette" action={<HeaderButton onClick={() => nav(-1)}>Annulla</HeaderButton>}>
      {showPaste && (
        <Card title="Incolla una ricetta">
          <p className="mb-2 text-sm text-muted">Copia una ricetta da un sito o da una nota e incollala qui: riconosco titolo, ingredienti con le quantità e passaggi. Poi controlli tutto sotto.</p>
          <textarea className="h-32 w-full rounded-[16px] bg-field p-3 text-[15px] outline-none" placeholder={'Torta di carote\nIngredienti\n200 g farina\n3 uova\n…\nPreparazione\n1. Grattugia le carote…'} value={paste} onChange={(e) => setPaste(e.target.value)} />
          <Button className="mt-2" color={RC} disabled={!paste.trim()} onClick={() => {
            const p = parseRecipeText(paste)
            setTitle(p.title)
            setIngText(ingToText(p.ingredients))
            setStepsText(p.steps.join('\n'))
            if (p.minutes) setMinutes(p.minutes)
            setShowPaste(false)
          }}>Compila dalla ricetta</Button>
        </Card>
      )}

      <Card>
        <div className="space-y-4">
          <Field label="Nome"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Es. Insalata di farro della nonna" /></Field>
          <div>
            <div className="mb-1 text-sm text-muted">Tipo</div>
            <div className="flex flex-wrap gap-1.5">{COURSES.map((c) => <Chip key={c} active={course === c} color={RC} onClick={() => setCourse(c)}>{COURSE_LABEL[c]}</Chip>)}</div>
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">Adatta per</div>
            <div className="flex flex-wrap gap-1.5">{MEALS.map((m) => <Chip key={m} active={meals.includes(m)} color={RC} onClick={() => setMeals(meals.includes(m) ? meals.filter((x) => x !== m) : [...meals, m])}>{m.charAt(0).toUpperCase() + m.slice(1)}</Chip>)}</div>
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">Tempo totale</div>
            <div className="flex flex-wrap gap-1.5">{[5, 10, 15, 20, 30, 45, 60].map((m) => <Chip key={m} active={minutes === m} color={RC} onClick={() => setMinutes(m)}>{m} min</Chip>)}</div>
          </div>
          <Field label="Ingredienti per 1 porzione, uno per riga" hint={`${ingredients.length} riconosciuti · es. "80 g riso", "2 uova", "sale q.b."`}>
            <textarea className="h-36 w-full rounded-[16px] bg-field p-3 text-[15px] outline-none" value={ingText} onChange={(e) => setIngText(e.target.value)} placeholder={'80 g riso\n150 g zucchine\n10 g olio extravergine\nsale q.b.'} />
          </Field>
          <Field label="Preparazione, un passaggio per riga" hint={`${steps.length} passaggi`}>
            <textarea className="h-40 w-full rounded-[16px] bg-field p-3 text-[15px] outline-none" value={stepsText} onChange={(e) => setStepsText(e.target.value)} placeholder={'Cuoci il riso in acqua salata.\nSalta le zucchine con l’olio.\nUnisci e servi.'} />
          </Field>
        </div>
      </Card>

      <Button color={RC} className="w-full py-3.5" disabled={!valid} onClick={async () => {
        const newId = await saveMyRecipe({ id: existing?.mine ? existing.id : undefined, title: title.trim(), course, meals, minutes, difficulty: 1, ingredients, steps })
        nav(`/ricette/r/${newId}`, { replace: true })
      }}>Salva ricetta</Button>
    </Page>
  )
}
