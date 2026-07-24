import { Client } from 'node-osc'

const VRCHAT_OSC_HOST = '127.0.0.1'
const VRCHAT_OSC_PORT = 9000
const CHATBOX_INPUT_ADDRESS = '/chatbox/input'
const CHATBOX_MAX_LENGTH = 144

export class OscSendError extends Error {}

export async function sendChatboxMessage(text: string): Promise<void> {
  const truncated = text.length > CHATBOX_MAX_LENGTH ? text.slice(0, CHATBOX_MAX_LENGTH) : text
  const client = new Client(VRCHAT_OSC_HOST, VRCHAT_OSC_PORT)

  try {
    await client.send(CHATBOX_INPUT_ADDRESS, truncated, true, true)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new OscSendError(`VRChatへのOSC送信に失敗しました: ${message}`)
  } finally {
    client.close()
  }
}
