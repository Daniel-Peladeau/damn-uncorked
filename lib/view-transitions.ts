// View transition wiring for opening a wine (#139). The card's link tags its
// navigation with OPEN_WINE; the shared tile/title only morph for that type,
// so search, filter and sort updates on /wines (also router transitions)
// don't freeze and cross-fade the page while the list re-renders.
export const OPEN_WINE = 'open-wine'

export const MORPH_ON_OPEN = { [OPEN_WINE]: 'morph', default: 'none' } as const

export const wineLabelTransitionName = (vintageId: string) => `wine-label-${vintageId}`
export const wineTitleTransitionName = (vintageId: string) => `wine-title-${vintageId}`
