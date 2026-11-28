import type { Recipe } from '../lib/recipe'
import { ROAST_PROFILES, roastWindow } from '../lib/roast'

export default function BrewGuidance({ recipe, today }: { recipe: Recipe; today: string }) {
  const profile = ROAST_PROFILES.find((item) => item.id === recipe.roastProfile)
  const freshness =
    recipe.roastDate && recipe.roastProfile
      ? roastWindow(recipe.roastDate, recipe.roastProfile, today)
      : null
  if (!profile) return null
  return (
    <div className="brew-guidance" role="group" aria-label="Brew guidance">
      <p>
        Water <strong>{profile.brewTempC}°C</strong>
      </p>
      {freshness?.pourDelaySeconds != null && (
        <p>
          Wait <strong>{freshness.pourDelaySeconds}s</strong> between pours
        </p>
      )}
      {freshness?.state === 'resting' && <p>Resting</p>}
    </div>
  )
}
