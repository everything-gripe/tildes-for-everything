/**
 * everything-sdk 0.10 is published as CJS. Named ESM imports fail under
 * Node's ESM loader on Vercel, so re-export from the default/namespace.
 */
import sdk from 'everything-sdk'

export const {
    Everything,
    Unimplemented,
    UserDetail,
    Kind,
} = sdk
