import { appPathForNavigation, type AppNavigation } from '../app/navigation'
import { canonicalOrigin, type PageMetadata } from '../seo/publicContent'
import { translate } from './pilotMessages'

const content = {
  es: { homeTitle: 'ZenPlay — Juegos gratis, sin anuncios', homeDescription: 'Diez juegos clásicos para disfrutar a tu ritmo. Prueba el Sudoku con notas, pistas y partidas guardadas.', sudokuTitle: 'Sudoku gratis, sin anuncios — ZenPlay', sudokuDescription: 'Sudoku fácil, medio y difícil con notas, deshacer y pistas. Guarda tu partida en este dispositivo, sin necesidad de cuenta.', guideTitle: 'Cómo jugar al Sudoku: reglas y estrategia — ZenPlay',
    answer: 'Coloca del 1 al 9 una sola vez en cada fila, columna y bloque de 3 × 3. Cada número debe cumplir las tres condiciones a la vez.',
    steps: ['Elige una fila, columna o bloque con pocos huecos y enumera los números que faltan.', 'En cada casilla vacía, descarta los números que ya aparecen en su fila, columna o bloque.', 'Coloca un número solo cuando puedas explicar por qué va ahí. Notas permite separar las posibilidades de los números definitivos.'],
    example: 'Si a una fila le faltan el 2 y el 7, y la columna de uno de los huecos ya contiene un 7, ese hueco debe ser el 2. El otro será el 7. Comprueba también los bloques; una contradicción puede señalar un error anterior.',
    mistake: 'Que un número falte en una fila no significa que pueda ir en cualquier hueco. Comprueba la columna y el bloque antes de introducirlo.',
    deeper: 'Un único oculto es un número que solo puede ocupar una casilla de una fila, columna o bloque, aunque esa casilla tenga otros candidatos. Una pareja desnuda son dos casillas de la misma unidad cuyos únicos candidatos son los mismos dos números: las demás casillas de esa unidad no pueden usarlos. No hace falta adivinar.' },
  fr: { homeTitle: 'ZenPlay — Jeux gratuits, sans publicité', homeDescription: 'Dix jeux classiques à savourer à votre rythme. Essayez le Sudoku avec notes, indices et parties enregistrées.', sudokuTitle: 'Sudoku gratuit, sans publicité — ZenPlay', sudokuDescription: 'Sudoku facile, moyen et difficile avec notes, annulation et indices. Enregistrez votre partie sur cet appareil, sans compte obligatoire.', guideTitle: 'Comment jouer au Sudoku : règles et stratégie — ZenPlay',
    answer: 'Placez les chiffres de 1 à 9 une seule fois dans chaque ligne, colonne et bloc de 3 × 3. Chaque saisie doit respecter les trois contraintes à la fois.',
    steps: ['Choisissez une ligne, colonne ou un bloc avec peu de cases vides et listez les chiffres manquants.', 'Pour chaque case vide, éliminez les candidats déjà présents dans sa ligne, sa colonne ou son bloc.', 'Placez un chiffre seulement si vous pouvez expliquer pourquoi il va là. Notes sépare les possibilités des saisies définitives.'],
    example: 'Si une ligne attend 2 et 7, et que la colonne d’une case vide contient déjà 7, cette case vaut 2. L’autre vaut alors 7. Vérifiez aussi les blocs ; une contradiction peut signaler une erreur antérieure.',
    mistake: 'L’absence d’un chiffre dans une ligne ne signifie pas qu’il convient à toutes ses cases vides. Vérifiez la colonne et le bloc avant de le saisir.',
    deeper: 'Un candidat unique caché est un chiffre qui ne peut occuper qu’une seule case d’une unité, même si cette case a d’autres candidats. Une paire nue est formée de deux cases d’une même unité dont les seuls candidats sont les deux mêmes chiffres ; les autres cases de cette unité ne peuvent utiliser aucun des deux. Ces techniques ne demandent pas de deviner.' },
  de: { homeTitle: 'ZenPlay — Kostenlose Spiele ohne Werbung', homeDescription: 'Zehn klassische Spiele in deinem Tempo. Entdecke Sudoku mit Notizen, Hinweisen und gespeicherten Spielen.', sudokuTitle: 'Kostenloses Sudoku ohne Werbung — ZenPlay', sudokuDescription: 'Leichtes, mittleres und schweres Sudoku mit Notizen, Rückgängig und Hinweisen. Dein Spiel wird auf diesem Gerät gespeichert, ohne Kontopflicht.', guideTitle: 'Sudoku spielen: Regeln und Strategie — ZenPlay',
    answer: 'Trage 1–9 in jeder Zeile, Spalte und jedem 3 × 3-Block genau einmal ein. Jeder Eintrag muss alle drei Bedingungen gleichzeitig erfüllen.',
    steps: ['Wähle eine Zeile, Spalte oder einen Block mit wenigen Lücken und notiere die fehlenden Zahlen.', 'Streiche für jedes leere Feld die Kandidaten, die bereits in seiner Zeile, Spalte oder seinem Block stehen.', 'Trage eine Zahl nur ein, wenn du erklären kannst, warum sie dort hingehört. Notizen trennt Möglichkeiten von festen Einträgen.'],
    example: 'Fehlen in einer Zeile 2 und 7 und enthält die Spalte einer Lücke bereits eine 7, muss dort die 2 stehen. In die andere Lücke kommt die 7. Prüfe auch die Blöcke; ein Widerspruch kann auf einen früheren Fehler hinweisen.',
    mistake: 'Dass eine Zahl in einer Zeile fehlt, macht sie nicht in jeder Lücke dieser Zeile gültig. Prüfe vor dem Eintragen auch Spalte und Block.',
    deeper: 'Ein versteckter Einzelkandidat ist eine Zahl, die innerhalb einer Einheit nur in ein Feld passt, auch wenn dieses Feld weitere Kandidaten hat. Ein nacktes Paar besteht aus zwei Feldern derselben Einheit, deren einzige Kandidaten dieselben zwei Zahlen sind. Andere Felder dieser Einheit können keine der beiden Zahlen verwenden. Beide Techniken kommen ohne Raten aus.' },
} as const

export const pilotGuide = (language: keyof typeof content) => content[language]
export const pilotMetadata = (navigation: AppNavigation): PageMetadata => {
  const copy = content[navigation.language as keyof typeof content]
  return { title: navigation.screen === 'home' ? copy.homeTitle : navigation.screen === 'guide' ? copy.guideTitle : copy.sudokuTitle,
    description: navigation.screen === 'home' ? copy.homeDescription : copy.sudokuDescription,
    canonical: `${canonicalOrigin}${appPathForNavigation(navigation)}`, noindex: true }
}
export const pilotStructuredData = (navigation: AppNavigation) => {
  const page = pilotMetadata(navigation)
  return { '@context': 'https://schema.org', '@type': navigation.screen === 'guide' ? 'Article' : navigation.screen === 'game' ? 'VideoGame' : 'CollectionPage',
    url: page.canonical, name: page.title, description: page.description, inLanguage: navigation.language,
    ...(navigation.screen === 'game' ? { isAccessibleForFree: true, gamePlatform: 'Web browser' } : {}),
    ...(navigation.screen === 'guide' ? { headline: page.title, author: { '@type': 'Organization', name: 'ZenPlay' } } : {}),
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: translate(navigation.language!, 'Games'), item: `${canonicalOrigin}/${navigation.language}/` }] } }
}
