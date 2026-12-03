import { describe, expect, it } from 'vitest'
import { isPrivateHost } from './private-host'

const host = (url: string) => new URL(url).hostname

describe('isPrivateHost', () => {
  it.each([
    'http://localhost:5678',
    'http://n8n.localhost',
    'http://db.internal',
    'http://printer.local',
    'http://127.0.0.1',
    'http://127.1',
    'http://2130706433',
    'http://0x7f.1',
    'http://0.0.0.0',
    'http://10.1.2.3',
    'http://172.16.0.1',
    'http://172.31.255.255',
    'http://192.168.1.10',
    'http://169.254.169.254', // cloud metadata
    'http://100.64.0.1',
    'http://[::1]',
    'http://[::]',
    'http://[::ffff:127.0.0.1]',
    'http://[::ffff:10.0.0.1]',
    'http://[fd00::1]',
    'http://[fc12:3456::1]',
    'http://[fe80::1]',
    'http://localhost.',
  ])('refuses %s', (url) => {
    expect(isPrivateHost(host(url))).toBe(true)
  })

  it.each([
    'https://n8n.example.com',
    'https://my-team.app.n8n.cloud',
    'http://8.8.8.8',
    'http://172.15.0.1',
    'http://172.32.0.1',
    'http://100.128.0.1',
    'http://[2606:4700::1111]',
    'http://[::ffff:8.8.8.8]',
  ])('allows %s', (url) => {
    expect(isPrivateHost(host(url))).toBe(false)
  })
})
