import { env } from "bun"
import { Aide, AidesVeloEngine, Localisation } from "../src"

const MAX_AGE_DAYS = Number(env.AIDES_MAX_AGE_DAYS ?? 180)
const DAY_IN_MS = 24 * 60 * 60 * 1000
const cutoff = new Date(Date.now() - MAX_AGE_DAYS * DAY_IN_MS)
const countries: Localisation["country"][] = ["france", "luxembourg", "monaco"]

const staleAids = countries
  .flatMap((country) => new AidesVeloEngine().getAllAidesIn(country))
  .filter((aide) => !aide.lastUpdate || aide.lastUpdate < cutoff)
  .toSorted((a, b) => a.title.localeCompare(b.title, "fr"))

const formatAid = ({ title, lastUpdate }: Omit<Aide, "amount">) =>
  lastUpdate
    ? `${title} : dernière vérification le ${lastUpdate.toLocaleDateString(
        "fr-FR"
      )}`
    : `${title} : date de dernière vérification manquante`

if (staleAids.length === 0) {
  console.log(
    `Toutes les aides ont été vérifiées depuis moins de ${MAX_AGE_DAYS} jours.`
  )
} else if (env.CI) {
  const message = staleAids
    .map((aide) => `- [ ] ${formatAid(aide)}`)
    .join("<br />")
  console.log(
    `::set-output name=comment::<br />### Aides à revérifier (plus de ${MAX_AGE_DAYS} jours)<br />${message}`
  )
} else {
  staleAids.forEach((aide) => console.error(formatAid(aide)))
  console.error(
    `${staleAids.length} aide${
      staleAids.length > 1 ? "s doivent" : " doit"
    } être revérifiée${
      staleAids.length > 1 ? "s" : ""
    } auprès de leur source officielle.`
  )
  process.exitCode = 1
}
