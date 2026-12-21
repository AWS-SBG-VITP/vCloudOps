// Theme palettes calibrated for each active event
export const EVENT_THEMES = [
  {
    id: 'rag-and-roll',
    name: 'cyan',
    accent: '#00F2FE',
    secondary: '#4FACFE',
    textGlow: 'rgba(0, 242, 254, 0.85)',
    beamColor: '0, 242, 254',
    badgeText: '#67E8F9',
    glowFilter: 'drop-shadow(0 0 18px rgba(0, 242, 254, 0.58))',
    ufoLight: '#38BDF8',
  },
  {
    id: 'commit-to-git',
    name: 'teal',
    accent: '#2DD4BF',
    secondary: '#38BDF8',
    textGlow: 'rgba(45, 212, 191, 0.82)',
    beamColor: '45, 212, 191',
    badgeText: '#5EEAD4',
    glowFilter: 'drop-shadow(0 0 18px rgba(45, 212, 191, 0.55))',
    ufoLight: '#5EEAD4',
  },
  {
    id: 'weekly-aws-workshops',
    name: 'amber',
    accent: '#FFB800',
    secondary: '#FF7700',
    textGlow: 'rgba(255, 184, 0, 0.85)',
    beamColor: '255, 165, 0',
    badgeText: '#FDE047',
    glowFilter: 'drop-shadow(0 0 18px rgba(255, 184, 0, 0.55))',
    ufoLight: '#FBBF24',
  },
  {
    id: 'stay-tuned-upcoming-events',
    name: 'violet',
    accent: '#C084FC',
    secondary: '#E879F9',
    textGlow: 'rgba(192, 132, 252, 0.85)',
    beamColor: '192, 132, 252',
    badgeText: '#E9D5FF',
    glowFilter: 'drop-shadow(0 0 18px rgba(192, 132, 252, 0.55))',
    ufoLight: '#C084FC',
  },
]

export function getEventTheme(item, index = 0) {
  if (item?.id) {
    const matched = EVENT_THEMES.find((theme) => theme.id === item.id)
    if (matched) return matched
  }
  return EVENT_THEMES[index % EVENT_THEMES.length] || EVENT_THEMES[0]
}
