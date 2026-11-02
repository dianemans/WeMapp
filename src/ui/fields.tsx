import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useDraft } from './useDraft'

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>
type AreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'>

export function DraftInput({ value, onSave, ...rest }: InputProps & { value: string; onSave: (v: string) => void }) {
  const [draft, change, flush] = useDraft(value, onSave)
  return <input {...rest} value={draft} onChange={(e) => change(e.target.value)} onBlur={flush} />
}

export function DraftTextarea({ value, onSave, ...rest }: AreaProps & { value: string; onSave: (v: string) => void }) {
  const [draft, change, flush] = useDraft(value, onSave)
  return <textarea {...rest} value={draft} onChange={(e) => change(e.target.value)} onBlur={flush} />
}
