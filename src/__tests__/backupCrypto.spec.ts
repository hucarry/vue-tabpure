import { describe, expect, it } from 'vitest'
import { packBackupContainer, unpackBackupContainer } from '../utils/backupCrypto'

describe('backupCrypto', () => {
  const samplePayload = {
    version: 2,
    exportedAt: '2026-12-10T10:00:00.000Z',
    localStorage: {
      'itab-settings': '{"theme":"dark"}',
      'itab-notes': '私人笔记内容',
    },
    indexedDB: {},
  }

  it('packs and unpacks compressed .itablink container without passphrase', async () => {
    const packed = await packBackupContainer(samplePayload)
    // Magic header "ITBL"
    expect(String.fromCharCode(...packed.subarray(0, 4))).toBe('ITBL')
    expect(new TextDecoder().decode(packed)).not.toContain('私人笔记内容')

    const unpacked = await unpackBackupContainer(packed)
    expect(unpacked).toEqual(samplePayload)
  })

  it('encrypts with AES-256-GCM when passphrase is provided and rejects wrong/missing passphrases', async () => {
    const packed = await packBackupContainer(samplePayload, 'my-secret-passphrase')
    expect(String.fromCharCode(...packed.subarray(0, 4))).toBe('ITBL')

    await expect(unpackBackupContainer(packed, '')).rejects.toThrow('端到端加密')
    await expect(unpackBackupContainer(packed, 'wrong-passphrase')).rejects.toThrow('解密失败')

    const unpacked = await unpackBackupContainer(packed, 'my-secret-passphrase')
    expect(unpacked).toEqual(samplePayload)
  })

  it('rejects tampered encrypted containers', async () => {
    const packed = await packBackupContainer(samplePayload, 'secret-123')
    const tampered = new Uint8Array(packed)
    tampered[tampered.length - 1] = (tampered[tampered.length - 1] ?? 0) ^ 0xff

    await expect(unpackBackupContainer(tampered, 'secret-123')).rejects.toThrow('解密失败')
  })

  it('handles payloads larger than stream highWaterMark without deadlocking', async () => {
    const largePayload = {
      ...samplePayload,
      localStorage: {
        big: 'x'.repeat(150_000),
      },
    }
    const packed = await packBackupContainer(largePayload, 'secret-123')
    expect(packed.byteLength).toBeLessThan(10_000)
    const unpacked = await unpackBackupContainer(packed, 'secret-123')
    expect(unpacked).toEqual(largePayload)
  })
})
