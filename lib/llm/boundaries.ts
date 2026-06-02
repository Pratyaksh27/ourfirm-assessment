import OpenAI from 'openai'
import { Line } from '@/lib/pdf/parser'

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export type Boundaries = {
  letterheadLastLine: string | null  // exact text of last line of letterhead
  footerFirstLine: string | null     // exact text of first line of footer
}

export function findYForLine(lines: Line[], text: string | null): number | null {
  if (!text) return null
  const match = lines.find((l) => l.text.trim() === text.trim())
  return match ? match.y : null
}

export async function detectBoundaries(lines: Line[]): Promise<Boundaries> {
  // format lines as numbered list for LLM
  const formattedLines = lines
    .filter((l) => l.page === 1)
    .map((l, i) => `${i + 1}. "${l.text}"`)
    .join('\n')

  const prompt = `You are analyzing the text content of a document page.
  
Below are the lines of text extracted from page 1, in order from top to bottom:

${formattedLines}

Your task is to identify two boundaries:

1. LETTERHEAD: The letterhead is the header section at the very top of the document — typically contains company name, logo text, address, contact info, or document title branding. Identify the LAST line that belongs to the letterhead before the main body content begins.

2. FOOTER: The footer is the section at the very bottom of the document — typically contains page numbers, legal text, confidentiality notices, or company info repeated at the bottom. Identify the FIRST line that belongs to the footer.

Respond ONLY with a valid JSON object in this exact format, nothing else:
{
  "letterheadLastLine": "exact text of the last letterhead line, or null if no letterhead found",
  "footerFirstLine": "exact text of the first footer line, or null if no footer found"
}`

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0,
  })

  const content = response.choices[0].message.content ?? ''

  try {
    const clean = content.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)
    return {
      letterheadLastLine: parsed.letterheadLastLine ?? null,
      footerFirstLine: parsed.footerFirstLine ?? null,
    }
  } catch {
    console.error('Failed to parse LLM response:', content)
    return {
      letterheadLastLine: null,
      footerFirstLine: null,
    }
  }
}