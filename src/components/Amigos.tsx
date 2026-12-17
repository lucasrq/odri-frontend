import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Cliente } from '../lib/cadastro'
import type { ItemColecao } from '../lib/colecao'
import {
  aceitarConvite, Amigo, conviteGuardado, desfazerAmizade, desejar, esquecerConvite, linkConvite, listarAmigos,
  listarDesejos, meuCodigo, mensagemAmigos, PerfilAmigo, tirarDesejo, tirarFoto, trocarFoto, verAmigo,
} from '../lib/amigos'
import BuscaPerfume from './BuscaPerfume'
import { Check, Fechar } from './Icones'

/** Foto redonda; sem foto, mostra a inicial do nome. */
export function FotoPerfil({ nome, url, tamanho = 44 }: { nome: string; url?: string | null; tamanho?: number }) {
  const estilo = { width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.4) }
  return url
    ? <img className="foto-perfil" src={url} alt="" style={estilo} />
    : <span className="foto-perfil foto-perfil-inicial" style={estilo} aria-hidden="true">{nome.trim().charAt(0).toUpperCase()}</span>
}

export function IconeAmigos({ tamanho = 22 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M15.8 14.2c2.4.1 4.1 1.7 4.7 4.3" />
    </svg>
  )
}

/** Aba Amigos (/app/amigos) e perfil de um amigo (/app/amigos/:amigoId). */
export default function Amigos({ cliente }: { cliente: Cliente | null }) {
  const { amigoId } = useParams()
  if (amigoId) return <PerfilDoAmigo id={amigoId} />
  return <MeusAmigos cliente={cliente} />
}

function MeusAmigos({ cliente }: { cliente: Cliente | null }) {
  const [amigos, setAmigos] = useState<Amigo[] | null>(null)
  const [desejos, setDesejos] = useState<ItemColecao[]>([])
  const [codigo, setCodigo] = useState('')
  const [recado, setRecado] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!cliente) return
    ;(async () => {
      // Abriu o link de alguém antes de entrar: aceita agora
      const convite = conviteGuardado()
      if (convite) {
        esquecerConvite()
        try {
          const novo = await aceitarConvite(convite)
          setRecado(`Pronto! Você e ${novo.nome.split(' ')[0]} agora são amigos na odri.`)
        } catch (e) {
          setRecado(mensagemAmigos(e))
        }
      }
      const [lista, meus, cod] = await Promise.all([listarAmigos(), listarDesejos(), meuCodigo()])
      setAmigos(lista)
      setDesejos(meus)
      setCodigo(cod.codigo)
    })().catch((e) => { setRecado(mensagemAmigos(e)); setAmigos([]) })
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function convidar() {
    const link = linkConvite(codigo)
    const texto = 'Me adiciona na odri pra ver meus perfumes e o que eu quero ganhar 🎁'
    if (navigator.share) {
      try { await navigator.share({ title: 'odri', text: texto, url: link }); return } catch { /* cancelou */ }
    }
    await navigator.clipboard.writeText(`${texto} ${link}`)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  async function removerDesejo(id: number) {
    setDesejos((d) => d.filter((x) => x.id !== id))
    tirarDesejo(id).catch(() => listarDesejos().then(setDesejos))
  }

  if (!cliente) return null

  return (
    <section className="amigos">
      <div className="amigos-convite">
        <div>
          <h2>Chama seus amigos</h2>
          <p className="apagado">Quem abrir o seu link vira seu amigo na odri. Vocês veem os perfumes e a lista de desejos um do outro.</p>
        </div>
        <button type="button" className="botao botao-destaque" onClick={convidar} disabled={!codigo}>
          {copiado ? <><Check /> Link copiado</> : 'Mandar convite'}
        </button>
      </div>

      {recado && <p className="amigos-recado" role="status">{recado}</p>}

      <h2 className="amigos-titulo">Amigos {amigos && amigos.length > 0 && <span className="apagado">· {amigos.length}</span>}</h2>
      {amigos === null ? (
        <p className="apagado">Carregando…</p>
      ) : amigos.length === 0 ? (
        <p className="apagado">Ainda ninguém por aqui. Manda o convite pra quem te deve um perfume 😉</p>
      ) : (
        <ul className="amigos-lista">
          {amigos.map((a) => (
            <li key={a.id}>
              <Link to={`/app/amigos/${a.id}`} className="amigos-item">
                <FotoPerfil nome={a.nome} url={a.fotoUrl} />
                <span>
                  <strong>{a.nome}</strong>
                  <span className="apagado">{a.perfumes} {a.perfumes === 1 ? 'perfume' : 'perfumes'}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="amigos-titulo">Minha lista de desejos</h2>
      <p className="apagado">Os perfumes que você quer ganhar. Seus amigos veem essa lista.</p>
      <BuscaPerfume
        naColecao={desejos.map((d) => d.id)}
        aoAdicionar={(item) => setDesejos((d) => (d.some((x) => x.id === item.id) ? d : [...d, item]))}
        adicionarEm={desejar}
        placeholder="Qual perfume você quer ganhar?"
      />
      {desejos.length > 0 && (
        <ul className="amigos-perfumes">
          {desejos.map((d) => (
            <li key={d.id}>
              <span><strong>{d.nome}</strong> <span className="apagado">{d.marca}</span></span>
              <button type="button" className="amigos-tirar" onClick={() => removerDesejo(d.id)} aria-label={`Tirar ${d.nome} da lista`}>
                <Fechar tamanho={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function PerfilDoAmigo({ id }: { id: string }) {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<PerfilAmigo | null>(null)
  const [erro, setErro] = useState('')
  const [confirmar, setConfirmar] = useState(false)

  useEffect(() => {
    verAmigo(id).then(setPerfil).catch((e) => setErro(mensagemAmigos(e)))
  }, [id])

  async function desfazer() {
    await desfazerAmizade(id).catch(() => {})
    navegar('/app/amigos', { replace: true })
  }

  if (erro) return <section className="amigos"><p>{erro}</p><Link to="/app/amigos">Voltar</Link></section>
  if (!perfil) return <section className="amigos"><p className="apagado">Carregando…</p></section>

  const primeiro = perfil.nome.split(' ')[0]
  return (
    <section className="amigos">
      <Link to="/app/amigos" className="link-texto">← Amigos</Link>
      <div className="amigos-eu">
        <FotoPerfil nome={perfil.nome} url={perfil.fotoUrl} tamanho={84} />
        <strong className="amigos-nome">{perfil.nome}</strong>
      </div>

      <div className="amigos-desejos-amigo">
        <h2>🎁 {primeiro} quer ganhar</h2>
        {perfil.desejos.length === 0
          ? <p className="apagado">{primeiro} ainda não montou a lista de desejos.</p>
          : <ListaPerfumes itens={perfil.desejos} />}
      </div>

      <h2 className="amigos-titulo">Perfumes de {primeiro} <span className="apagado">· {perfil.colecao.length}</span></h2>
      {perfil.colecao.length === 0
        ? <p className="apagado">Coleção vazia por enquanto.</p>
        : <ListaPerfumes itens={perfil.colecao} />}

      <div className="amigos-desfazer">
        {!confirmar
          ? <button type="button" className="link-texto" onClick={() => setConfirmar(true)}>Desfazer amizade</button>
          : (
            <span>
              Tirar {primeiro} dos amigos?{' '}
              <button type="button" className="botao botao-contorno botao-mini" onClick={() => setConfirmar(false)}>Não</button>{' '}
              <button type="button" className="botao botao-escuro botao-mini" onClick={desfazer}>Sim, tirar</button>
            </span>
          )}
      </div>
    </section>
  )
}

function ListaPerfumes({ itens }: { itens: ItemColecao[] }) {
  return (
    <ul className="amigos-perfumes">
      {itens.map((p) => (
        <li key={p.id}><span><strong>{p.nome}</strong> <span className="apagado">{p.marca}</span></span></li>
      ))}
    </ul>
  )
}

/** Linha "Foto de perfil" da tela Minha conta. */
export function FotoConta({ cliente, aoMudarCliente }: { cliente: Cliente | null; aoMudarCliente: (c: Cliente) => void }) {
  const [subindo, setSubindo] = useState(false)
  const [erro, setErro] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !cliente) return
    if (!f.type.startsWith('image/')) return setErro('Escolha uma imagem.')
    setSubindo(true)
    setErro('')
    try {
      aoMudarCliente(await trocarFoto(cliente, f))
    } catch {
      setErro('Não deu pra trocar a foto agora. Tente de novo.')
    } finally {
      setSubindo(false)
    }
  }

  async function tirar() {
    if (!cliente) return
    try { aoMudarCliente(await tirarFoto(cliente)) } catch { setErro('Não deu pra tirar a foto agora.') }
  }

  if (!cliente) return null
  return (
    <div className="grupo-linha conta-linha-simples conta-foto">
      <FotoPerfil nome={cliente.nome} url={cliente.fotoUrl} tamanho={56} />
      <span className="grupo-texto">
        <small>Foto de perfil</small>
        <strong>{subindo ? 'Enviando…' : cliente.fotoUrl ? 'Seus amigos veem essa foto' : 'Sem foto'}</strong>
        {erro && <small role="alert">{erro}</small>}
      </span>
      <input ref={arquivo} type="file" accept="image/*" hidden onChange={escolher} />
      <span className="conta-foto-acoes">
        {cliente.fotoUrl && !subindo && <button type="button" className="grupo-acao botao-texto" onClick={tirar}>Tirar</button>}
        <button type="button" className="grupo-acao botao-texto" onClick={() => arquivo.current?.click()} disabled={subindo}>
          {cliente.fotoUrl ? 'Trocar' : 'Escolher'}
        </button>
      </span>
    </div>
  )
}
