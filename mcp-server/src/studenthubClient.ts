interface AccessSession {
  accessToken: string
  expiresAt: number
}

function readRequiredEnv(name: 'STUDENTHUB_API_URL' | 'STUDENTHUB_EMAIL' | 'STUDENTHUB_PASSWORD'): string {
  const value = process.env[name]
  if (!value?.trim()) {
    throw new Error(`Manjka nastavitev ${name}.`)
  }
  return value
}

export class StudentHubClient {
  readonly #baseUrl: string
  readonly #email = readRequiredEnv('STUDENTHUB_EMAIL').trim()
  readonly #password = readRequiredEnv('STUDENTHUB_PASSWORD')
  #session?: AccessSession
  #pendingLogin?: Promise<AccessSession>

  constructor() {
    const rawUrl = readRequiredEnv('STUDENTHUB_API_URL').trim()
    try {
      const url = new URL(rawUrl)
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
        throw new Error()
      }
      this.#baseUrl = url.href.replace(/\/+$/, '')
    } catch {
      throw new Error('Nastavitev STUDENTHUB_API_URL mora vsebovati veljaven osnovni naslov HTTP ali HTTPS.')
    }
  }

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
      throw new Error('Zahteva StudentHub mora uporabiti relativno pot API-ja, ki se začne z /.')
    }

    const session = await this.#getSession()
    let response: Response
    try {
      const headers = new Headers(init.headers)
      headers.set('Authorization', `Bearer ${session.accessToken}`)
      response = await fetch(`${this.#baseUrl}${path}`, { ...init, headers, redirect: 'error' })
    } catch {
      throw new Error('Zahteve StudentHub ni bilo mogoče poslati.')
    }

    if (response.status === 401 && this.#session === session) {
      this.#session = undefined
    }
    if (!response.ok) {
      throw new Error(`Zahteva StudentHub ni uspela (HTTP ${response.status}).`)
    }
    return response
  }

  async #getSession(): Promise<AccessSession> {
    if (this.#session && this.#session.expiresAt > Date.now()) {
      return this.#session
    }

    this.#pendingLogin ??= this.#login()
      .then(session => {
        this.#session = session
        return session
      })
      .finally(() => {
        this.#pendingLogin = undefined
      })
    return this.#pendingLogin
  }

  async #login(): Promise<AccessSession> {
    let response: Response
    try {
      response = await fetch(`${this.#baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: this.#email, password: this.#password }),
        redirect: 'error',
      })
    } catch {
      throw new Error('Prijavne zahteve StudentHub ni bilo mogoče poslati.')
    }

    if (!response.ok) {
      throw new Error(`Prijava v StudentHub ni uspela (HTTP ${response.status}).`)
    }

    const payload = await response.json().catch(() => null) as {
      tokens?: { accessToken?: unknown; accessTokenExpiresAt?: unknown }
    } | null
    const accessToken = payload?.tokens?.accessToken
    if (typeof accessToken !== 'string' || !/^[A-Za-z0-9._~+/-]+=*$/.test(accessToken)) {
      throw new Error('Prijavni odgovor StudentHub ne vsebuje veljavnega dostopnega žetona.')
    }

    const expiresAt = payload?.tokens?.accessTokenExpiresAt
    return { accessToken, expiresAt: typeof expiresAt === 'string' ? Date.parse(expiresAt) : NaN }
  }
}
