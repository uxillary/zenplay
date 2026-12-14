import { lookAvailable } from './lookbook.ts'

export type StarAppearance = { worn: string | null; setting: string; accent: boolean; visible: boolean }
export const sameAppearance = (a: StarAppearance, b: StarAppearance) => a.worn === b.worn && a.setting === b.setting && a.accent === b.accent && a.visible === b.visible
export const appearanceAvailable = (count: number, appearance: StarAppearance) => lookAvailable(count, { stage: appearance.worn, setting: appearance.setting, accent: appearance.accent })
