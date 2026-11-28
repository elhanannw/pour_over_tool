import { ROAST_PROFILES } from '../lib/roast'
import type { RoastProfile } from '../lib/roast'

export default function BrewTemperature({ profile }: { profile?: RoastProfile }) {
  const roast = ROAST_PROFILES.find((item) => item.id === profile)
  if (!roast) return null
  return (
    <p className="brew-temperature">
      Recommended water temperature <strong>{roast.brewTempC}°C</strong>
    </p>
  )
}
