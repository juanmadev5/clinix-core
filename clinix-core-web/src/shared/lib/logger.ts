import log from 'loglevel'

const PRODUCTION_MODE = 'production'

// debug/info stay on in development for troubleshooting; only warn/error survive once built for
// production, so a shipped build doesn't flood the user's browser console with diagnostic noise.
const isProductionBuild = import.meta.env.MODE === PRODUCTION_MODE
log.setLevel(isProductionBuild ? 'warn' : 'debug')

export const logger = log
