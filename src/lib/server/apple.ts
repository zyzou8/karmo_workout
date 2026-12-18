import { createRemoteJWKSet, jwtVerify } from 'jose'

const APPLE_ISSUER = 'https://appleid.apple.com'
const appleKeys = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'))

/** Bundle id(s) the iOS app signs in as. Override with APPLE_AUDIENCE (comma-separated). */
function audiences(): string[] {
  return (process.env.APPLE_AUDIENCE || 'com.karmo.workout').split(',').map(s => s.trim()).filter(Boolean)
}

/** Verify an identity token from Sign in with Apple and return Apple's stable user id. */
export async function verifyAppleToken(identityToken: string): Promise<{ sub: string; email?: string }> {
  const { payload } = await jwtVerify(identityToken, appleKeys, { issuer: APPLE_ISSUER, audience: audiences() })
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('apple token without sub')
  return { sub: payload.sub, email: typeof payload.email === 'string' ? payload.email : undefined }
}
