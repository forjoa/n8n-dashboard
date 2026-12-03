import { NextRequest, NextResponse } from 'next/server'

// Next.js 15: dynamic route params are a Promise.
type RouteParams = { params: Promise<{ path: string[] }> }

// The target URL comes from the client, so refuse internal hosts (basic SSRF guard).
function isPrivateHost(hostname: string) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h === '0.0.0.0' || h === '::1') return true
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (!m) return false
  const [a, b] = [Number(m[1]), Number(m[2])]
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
}

async function handleProxy(request: NextRequest, paramsPromise: RouteParams['params']) {
  const params = await paramsPromise
  const baseUrlHeader = request.headers.get('x-n8n-url') || ''
  const apiKeyHeader = request.headers.get('x-n8n-api-key') || request.headers.get('x-n8n-key') || ''

  if (!baseUrlHeader || !apiKeyHeader) {
    return NextResponse.json({ error: 'Missing n8n credentials' }, { status: 400 })
  }

  // Normalize base URL
  let baseUrl = baseUrlHeader
  if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
    baseUrl = 'https://' + baseUrl
  }
  baseUrl = baseUrl.replace(/\/+$/, '')

  let host = ''
  try {
    host = new URL(baseUrl).hostname
  } catch {
    return NextResponse.json({ error: 'Invalid n8n URL' }, { status: 400 })
  }
  if (isPrivateHost(host)) {
    return NextResponse.json({ error: 'Private or local n8n hosts cannot be reached from the hosted dashboard' }, { status: 400 })
  }

  const path = Array.isArray(params?.path) ? params.path.join('/') : ''
  const search = request.nextUrl.search || ''
  const targetUrl = `${baseUrl}/api/v1/${path}${search}`

  const method = request.method

  // Build headers for upstream
  const upstreamHeaders = new Headers()
  upstreamHeaders.set('X-N8N-API-KEY', apiKeyHeader)
  const contentType = request.headers.get('content-type')
  if (contentType) upstreamHeaders.set('content-type', contentType)
  const accept = request.headers.get('accept')
  if (accept) upstreamHeaders.set('accept', accept)

  // Only send a body for methods that support it
  let body: BodyInit | undefined
  if (!['GET', 'HEAD'].includes(method)) {
    const buffer = await request.arrayBuffer()
    body = buffer.byteLength ? buffer : undefined
  }

  try {
    const upstreamResponse = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body,
      redirect: 'manual',
    })

    // Prepare response headers
    const responseHeaders = new Headers()
    upstreamResponse.headers.forEach((value, key) => {
      if (['content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) return
      responseHeaders.set(key, value)
    })

    return new NextResponse(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    })
  } catch (error: any) {
    return NextResponse.json({ error: 'Upstream request failed', details: error?.message || 'unknown' }, { status: 502 })
  }
}

export async function GET(request: NextRequest, ctx: RouteParams) {
  return handleProxy(request, ctx.params)
}

export async function POST(request: NextRequest, ctx: RouteParams) {
  return handleProxy(request, ctx.params)
}

export async function PUT(request: NextRequest, ctx: RouteParams) {
  return handleProxy(request, ctx.params)
}

export async function PATCH(request: NextRequest, ctx: RouteParams) {
  return handleProxy(request, ctx.params)
}

export async function DELETE(request: NextRequest, ctx: RouteParams) {
  return handleProxy(request, ctx.params)
}

export const dynamic = 'force-dynamic'


