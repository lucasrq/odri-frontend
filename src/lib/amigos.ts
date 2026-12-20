import { api, ErroApi } from './api'
import { supabase } from './supabase'
import type { Cliente } from './cadastro'
import type { PerfumeResumo } from './colecao'

/** Uma pessoa na pesquisa ou na lista de quem eu sigo (PessoaDTO). */
export type Pessoa = { id: string; nome: string; arroba: string; fotoUrl: string | null; verificado: boolean; sigo: boolean }

/** Perfil público (PerfilPessoaDTO): só os números de seguidores/seguindo + a coleção. */
export type PerfilPessoa = Omit<Pessoa, 'sigo'> & {
  seguidores: number
  seguindo: number
  sigo: boolean
  souEu: boolean
  colecao: PerfumeDoPerfil[]
}

/** Perfume na coleção de alguém (PerfumeAmigoDTO): link = afiliado; euTenho = está na minha coleção. */
export type PerfumeDoPerfil = PerfumeResumo & {
  clima: 'CALOR' | 'FRIO' | 'TODOS' | null
  loja: 'AMAZON' | 'MERCADO_LIVRE' | null
  link: string | null
  euTenho: boolean
}

export const NOME_CLIMA = { CALOR: 'Dias quentes', FRIO: 'Dias frios', TODOS: 'Qualquer clima' } as const

/** Minha aba: meus números e quem eu sigo (MinhaRedeDTO). */
export type MinhaRede = { seguidores: number; seguindoTotal: number; seguindo: Pessoa[] }

export const pesquisarPessoas = (q: string) => api<Pessoa[]>(`/social/pesquisa?q=${encodeURIComponent(q)}`)
export const minhaRede = () => api<MinhaRede>('/social/eu')
export const verPerfil = (arroba: string) => api<PerfilPessoa>(`/social/perfil/${encodeURIComponent(arroba)}`)
export const seguir = (id: string) => api<void>(`/social/seguir/${id}`, { method: 'POST' })
export const deixarDeSeguir = (id: string) => api<void>(`/social/seguir/${id}`, { method: 'DELETE' })
export const mudarArroba = (arroba: string) =>
  api<Cliente>('/clientes/eu/arroba', { method: 'PUT', body: JSON.stringify({ arroba }) })

/** Link do perfil (pra colocar na bio). */
export const linkPerfil = (arroba: string) => `${window.location.origin}/u/${arroba}`

/** 1.240 -> "1,2 mil" */
export function numeroCurto(n: number) {
  if (n < 1000) return String(n)
  if (n < 1_000_000) return `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
  return `${(n / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
}

/* ---------- Perfil guardado (quem abriu o link /u/fulano antes de entrar/criar conta) ---------- */

const CHAVE_PERFIL = 'odri-perfil-aberto'
export const guardarPerfil = (arroba: string) => { try { localStorage.setItem(CHAVE_PERFIL, arroba) } catch { /* aba anônima */ } }
export const perfilGuardado = () => { try { return localStorage.getItem(CHAVE_PERFIL) } catch { return null } }
export const esquecerPerfil = () => { try { localStorage.removeItem(CHAVE_PERFIL) } catch { /* aba anônima */ } }

export function mensagemSocial(e: unknown) {
  if (e instanceof ErroApi) {
    if (e.status === 0) return 'Sem conexão com a odri. Tente de novo.'
    if (e.status === 404) return 'Esse perfil não existe.'
    if (e.status === 409) return 'Esse @ já está em uso. Tente outro.'
    if (e.status === 400) return 'Use de 3 a 20 letras minúsculas, números, ponto ou _.'
    if (e.status === 403) return 'Chegou no limite.'
  }
  return 'Algo deu errado. Tente de novo.'
}

/* ---------- Foto de perfil ---------- */

/** Corta no meio, deixa 400×400 e salva em JPG (foto leve, sobe rápido). */
async function quadradinho(arquivo: File): Promise<Blob> {
  const img = await createImageBitmap(arquivo)
  const lado = Math.min(img.width, img.height)
  const tela = document.createElement('canvas')
  tela.width = tela.height = 400
  tela.getContext('2d')!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 400, 400)
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error('foto'))), 'image/jpeg', 0.85))
}

/** Pedaço do endereço depois de /fotos/ (pra apagar a foto antiga). */
const caminhoDaFoto = (url: string | null | undefined) => url?.split('/object/public/fotos/')[1]?.split('?')[0]

/** Sobe a foto no Supabase Storage (pasta com o id da pessoa) e avisa o back. */
export async function trocarFoto(cliente: Cliente, arquivo: File): Promise<Cliente> {
  const foto = await quadradinho(arquivo)
  const caminho = `${cliente.id}/${Date.now()}.jpg`
  const { error } = await supabase.storage.from('fotos').upload(caminho, foto, { contentType: 'image/jpeg' })
  if (error) throw error
  const url = supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl
  const atualizado = await api<Cliente>('/clientes/eu/foto', { method: 'PUT', body: JSON.stringify({ url }) })
  const antiga = caminhoDaFoto(cliente.fotoUrl)
  if (antiga) supabase.storage.from('fotos').remove([antiga]).catch(() => {})
  return atualizado
}

export async function tirarFoto(cliente: Cliente): Promise<Cliente> {
  const atualizado = await api<Cliente>('/clientes/eu/foto', { method: 'DELETE' })
  const antiga = caminhoDaFoto(cliente.fotoUrl)
  if (antiga) supabase.storage.from('fotos').remove([antiga]).catch(() => {})
  return atualizado
}
