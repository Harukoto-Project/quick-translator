import { promises as fs } from 'node:fs'
import path from 'node:path'
import YAML from 'yaml'

export async function readYamlObject(filePath: string): Promise<Record<string, unknown>> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8')
    const parsed = YAML.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
    throw error
  }
}

export async function mergeAndWriteYaml(
  filePath: string,
  partial: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const current = await readYamlObject(filePath)
  const definedEntries = Object.entries(partial).filter(([, value]) => value !== undefined)
  const next = { ...current, ...Object.fromEntries(definedEntries) }
  await fs.mkdir(path.dirname(filePath), { recursive: true })
  await fs.writeFile(filePath, YAML.stringify(next), 'utf-8')
  return next
}
