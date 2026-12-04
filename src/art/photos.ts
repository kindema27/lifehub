// Real photos used as section backgrounds (Unsplash License: free to use, no permission needed).
// Each one is colour-graded to the section's pastel palette (see scripts in PROGRESS.md) and stored in public/scenes.
import type { AreaKey } from './scenes'

export const PHOTO_CREDITS: { area: AreaKey; label: string; author: string; url: string }[] = [
  { area: 'oggi', label: 'Oggi', author: 'Gideon Johnson', url: 'https://unsplash.com/photos/calm-lake-between-mountain-ranges-h8mc64MyRoI' },
  { area: 'nutrizione', label: 'Cibo', author: 'Hans-Joachim Kaiser', url: 'https://unsplash.com/photos/green-rolling-hills-with-a-solitary-tree-and-mountains-gI1eTuYdPrQ' },
  { area: 'ricette', label: 'Ricette', author: 'Lukas Souza', url: 'https://unsplash.com/photos/golden-field-with-trees-and-mountains-at-sunset-Rw9O90R-jzA' },
  { area: 'allenamento', label: 'Sport', author: 'Florian Schindler', url: 'https://unsplash.com/photos/golden-sunlight-illuminates-rugged-mountain-peaks-at-dawn-3CRgpaPLCsM' },
  { area: 'corpo', label: 'Corpo', author: 'Greg Bulla', url: 'https://unsplash.com/photos/sunrise-over-rippled-desert-sand-dunes-CgPnJGLRC88' },
  { area: 'acqua', label: 'Acqua', author: 'Sarah Lee', url: 'https://unsplash.com/photos/calm-sea-under-blue-sky-Oj2TckqjduQ' },
  { area: 'lavoro', label: 'Lavoro', author: 'Kai Oberhäuser', url: 'https://unsplash.com/photos/purple-mountains-under-blue-sky-rbyg9592krU' },
  { area: 'finanze', label: 'Spese', author: 'Alexander Voronov', url: 'https://unsplash.com/photos/tp7Y5doc77g' },
  { area: 'vita', label: 'Casa', author: 'Thomas Despeyroux', url: 'https://unsplash.com/photos/a-field-of-lavender-flowers-with-a-mountain-in-the-background-0d7ckLu3_t4' },
  { area: 'relax', label: 'Relax', author: 'Jackson Hendry', url: 'https://unsplash.com/photos/silhouette-of-trees-near-body-of-water-under-sky-with-stars-eodA_8CTOFo' },
  { area: 'todo', label: 'Da fare', author: 'Eric Prouzet', url: 'https://unsplash.com/photos/yellow-citrus-fruits-and-green-leaves-against-a-blue-sky-FWI2ANcs_xM' },
  { area: 'pietra', label: 'Altro e Impostazioni', author: 'Benjamin Esteves', url: 'https://unsplash.com/photos/misty-green-hills-with-textured-slopes-under-a-bright-sky-xbTyrwe_fqY' },
]

export const photoUrl = (area: AreaKey, small = false) => `${import.meta.env.BASE_URL}scenes/${area}${small ? '-s' : ''}.webp`
