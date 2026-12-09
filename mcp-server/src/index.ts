import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { StudentHubClient } from './studenthubClient.js'

const server = new McpServer({ name: 'studenthub', version: '1.0.0' })
let client: StudentHubClient | undefined

const courseIdSchema = z.number().int().positive().max(2_147_483_647)
  .describe('ID predmeta v StudentHubu')
const materialIdSchema = z.number().int().positive().max(2_147_483_647)
  .describe('ID gradiva, ki ga vrne list_materials')
const commentTextSchema = z.string()
  .refine(text => /\P{White_Space}/u.test(text), 'Vnesite besedilo komentarja.')
  .refine(text => !text.includes('\0'), 'Komentar vsebuje nedovoljen znak.')
  .refine(text => [...text].length <= 512, 'Komentar lahko vsebuje največ 512 znakov.')
  .describe('Besedilo komentarja z največ 512 Unicode kodnimi točkami')

function materialsPath(courseId: number) {
  return `/api/courses/${courseId}/materials`
}

function commentsPath(courseId: number, materialId: number) {
  return `${materialsPath(courseId)}/${materialId}/comments`
}

async function requestJson(path: string, init?: RequestInit) {
  client ??= new StudentHubClient()
  const response = await client.request(path, init)
  const data: unknown = await response.json().catch(() => {
    throw new Error('StudentHub API ni vrnil veljavnega odgovora JSON.')
  })
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] }
}

server.registerTool('list_materials', {
  description: 'Vrne seznam gradiv, ki so uporabniku dostopna v katalogu izbranega predmeta.',
  inputSchema: { courseId: courseIdSchema },
}, ({ courseId }) => requestJson(materialsPath(courseId)))

server.registerTool('list_comments', {
  description: 'Vrne komentarje izbranega gradiva v kronološkem vrstnem redu od najstarejšega naprej.',
  inputSchema: { courseId: courseIdSchema, materialId: materialIdSchema },
}, ({ courseId, materialId }) => requestJson(commentsPath(courseId, materialId)))

server.registerTool('add_comment', {
  description: 'Objavi komentar ob izbranem gradivu v imenu prijavljenega uporabnika in vrne shranjeni komentar.',
  inputSchema: { courseId: courseIdSchema, materialId: materialIdSchema, text: commentTextSchema },
}, ({ courseId, materialId, text }) => requestJson(commentsPath(courseId, materialId), {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text }),
}))

server.registerResource('model-komentarji', 'studenthub://model/komentarji', {
  description: 'Povezave in identifikatorji predmetov, gradiv ter komentarjev v StudentHubu.',
  mimeType: 'text/plain',
}, uri => ({
  contents: [{
    uri: uri.href,
    mimeType: 'text/plain',
    text: [
      'Predmet ima gradiva, vsako gradivo pa ima lahko več komentarjev. Vsak komentar pripada enemu gradivu.',
      'courseId je ID predmeta, katerega katalog želiš odpreti.',
      'materialId je polje id iz rezultata list_materials. Skupaj s courseId določa gradivo za branje ali dodajanje komentarjev.',
      'Katalog lahko prikaže tudi gradiva drugega predmeta z enakim imenom, zato se courseId v zapisu gradiva lahko razlikuje od ID-ja odprtega kataloga.',
      'ID komentarja je polje id iz rezultata list_comments ali add_comment. authorId je ID uporabnika, ki je napisal komentar.',
    ].join('\n'),
  }],
}))

server.connect(new StdioServerTransport()).catch(() => {
  console.error('Zagon strežnika StudentHub MCP prek stdio ni uspel.')
  process.exitCode = 1
})
