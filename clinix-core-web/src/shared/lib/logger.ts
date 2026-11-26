import log from 'loglevel'

const PRODUCTION_MODE = 'production'

// debug/info stay on in development; only warn/error survive once built for production, per
// this project's logging conventions.
const isProductionBuild = import.meta.env.MODE === PRODUCTION_MODE
log.setLevel(isProductionBuild ? 'warn' : 'debug')

export const logger = log
