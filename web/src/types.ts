import type { Certificate, Stamp } from '../../core/stamp.ts'
import type { Call } from '../../worker/room.ts'
export type { Call, Certificate, Stamp }
export type Choice = 'cold' | 'ask-ravi' | 'look' | 'ask-jo' | 'no-name'
export type Run = {
  recordedAt: string; test: { id: string; headlines: [string, string]; source: string }; choice: Choice; pick: 0 | 1; rates: [number, number]; winner: 0 | 1
  room: string; models: string[]; hash: string; certificate: Certificate; ruleBook: string; timeline: Call[]; registrar: Call[]
  again: { at: string; sameStamp: boolean; identical: boolean }
}
export type Index = {
  recorded: { from: string; to: string }; meko: { version: string }
  tests: { id: string; headlines: [string, string]; tip: string; result: string }[]
  runs: { file: string; test: string; choice: Choice; pick: 0 | 1; stamp: Stamp; hash: string }[]
}
export type Tip = { text: string }
export type Result = { rates: [number, number]; winner: 0 | 1; note: string }
