import { api, ErroApi } from './api'
import { supabase } from './supabase'
import type { Cliente } from './cadastro'
import type { ItemColecao } from './colecao'

/** Um amigo na lista (AmigoDTO). */
export type Amigo = { id: string; nome: string; fotoUrl: string | null; perfumes: number }

/** Coleção e desejos de um amigo (PerfilAmigoDTO). */
export type PerfilAmigo = {
  id: string
  nome: string
  fotoUrl: string | null
  colecao: ItemColecao[]
  desejos: ItemColecao[]
}

export const listarAmigos = () => api<Amigo[]>('/amigos')
export const meuCodigo = () => api<{ codigo: string }>('/amigos/codigo')
export const aceitarConvite = (codigo: string) =>
  api<Amigo>(`/amigos/convite/${encodeURIComponent(codigo)}`, { method: 'POST' })
export const verAmigo = (id: string) => api<PerfilAmigo>(`/amigos/${id}`)
export const desfazerAmizade = (id: string) => api<void>(`/amigos/${id}`, { method: 'DELETE' })

export const listarDesejos = () => api<ItemColecao[]>('/desejos')
export const desejar = (perfumeId: number) => api<ItemColecao>(`/desejos/${perfumeId}`, { method: 'POST' })
export const tirarDesejo = (perfumeId: number) => api<void>(`/desejos/${perfumeId}`, { method: 'DELETE' })

/** Link que a pessoa manda pros amigos. */
export const linkConvite = (codigo: string) => `${window.location.origin}/convite/${codigo}`

/* ---------- Convite guardado (quem abriu o link antes de entrar/criar conta) ---------- */

const CHAVE_CONVITE = 'odri-convite'
export const guardarConvite = (codigo: string) => localStorage.setItem(CHAVE_CONVITE, codigo)
export const conviteGuardado = () => localStorage.getItem(CHAVE_CONVITE)
export const esquecerConvite = () => localStorage.removeItem(CHAVE_CONVITE)

export function mensagemAmigos(e: unknown) {
  if (e instanceof ErroApi) {
    if (e.status === 0) return 'Sem conexão com a odri. Tente de novo.'
    if (e.status === 404) return 'Esse convite não existe mais.'
    if (e.status === 400) return 'Esse é o seu próprio convite. Manda ele pra um amigo!'
    if (e.status === 403) return 'Chegou no limite da lista.'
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
