import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Cliente } from '../lib/cadastro'
import {
  aceitarConvite, Amigo, conviteGuardado, desfazerAmizade, esquecerConvite, linkConvite, listarAmigos,
  meuCodigo, mensagemAmigos, PerfilAmigo, tirarFoto, trocarFoto, verAmigo,
} from '../lib/amigos'
import { NOME_FAMILIA, NOME_INTENSIDADE } from '../lib/painel'
import Frasco from './Frasco'
import { Check, Seta } from './Icones'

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

/** Aba Amigos (/app/amigos) e coleção de um amigo (/app/amigos/:amigoId). */
export default function Amigos({ cliente }: { cliente: Cliente | null }) {
  const { amigoId } = useParams()
  if (amigoId) return <PerfilDoAmigo id={amigoId} />
  return <MeusAmigos cliente={cliente} />
}

function MeusAmigos({ cliente }: { cliente: Cliente | null }) {
  const [amigos, setAmigos] = useState<Amigo[] | null>(null)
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
          setRecado(`Você e ${novo.nome.split(' ')[0]} agora são amigos.`)
        } catch (e) {
          setRecado(mensagemAmigos(e))
        }
      }
      const [lista, cod] = await Promise.all([listarAmigos(), meuCodigo()])
      setAmigos(lista)
      setCodigo(cod.codigo)
    })().catch((e) => { setRecado(mensagemAmigos(e)); setAmigos([]) })
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function convidar() {
    const link = linkConvite(codigo)
    const texto = 'Me adiciona na odri pra ver minha coleção de perfumes'
    if (navigator.share) {
      try { await navigator.share({ title: 'odri', text: texto, url: link }); return } catch { /* cancelou */ }
    }
    await navigator.clipboard.writeText(`${texto}: ${link}`)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  if (!cliente) return null

  return (
    <section className="painel-pagina amigos" aria-labelledby="titulo-amigos">
      <h2 id="titulo-amigos" className="painel-titulo-pagina">Amigos</h2>

      <div className="amigos-convite">
        <span className="amigos-convite-icone"><IconeAmigos tamanho={26} /></span>
        <div className="amigos-convite-texto">
          <strong>Veja o que seus amigos usam</strong>
          <span>Mande seu link. Quem abrir vira seu amigo e vocês veem a coleção um do outro.</span>
        </div>
        <button type="button" className="botao botao-destaque" onClick={convidar} disabled={!codigo}>
          {copiado ? <><Check /> Link copiado</> : 'Convidar'}
        </button>
      </div>

      {recado && <p className="amigos-recado" role="status">{recado}</p>}

      <div>
        <h3 className="grupo-titulo">Seus amigos{amigos && amigos.length > 0 ? ` · ${amigos.length}` : ''}</h3>
        {amigos === null ? (
          <div className="grupo"><div className="grupo-linha amigos-carregando" /></div>
        ) : amigos.length === 0 ? (
          <div className="amigos-vazio">
            <IconeAmigos tamanho={34} />
            <strong>Nenhum amigo ainda</strong>
            <span className="apagado">Quando alguém abrir o seu link, aparece aqui.</span>
          </div>
        ) : (
          <div className="grupo">
            {amigos.map((a) => (
              <Link key={a.id} to={`/app/amigos/${a.id}`} className="grupo-linha amigos-linha">
                <FotoPerfil nome={a.nome} url={a.fotoUrl} tamanho={40} />
                <span className="grupo-texto">
                  <strong>{a.nome}</strong>
                  <small>{a.perfumes} {a.perfumes === 1 ? 'perfume' : 'perfumes'} na coleção</small>
                </span>
                <span className="amigos-seta" aria-hidden="true"><Seta tamanho={18} /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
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

  if (erro) return <section className="painel-pagina amigos"><p>{erro}</p><Link to="/app/amigos" className="link-texto">Voltar</Link></section>
  if (!perfil) return <section className="painel-pagina amigos"><p className="apagado">Carregando…</p></section>

  const primeiro = perfil.nome.split(' ')[0]
  const qtd = perfil.colecao.length
  return (
    <section className="painel-pagina amigos" aria-labelledby="titulo-amigo">
      <Link to="/app/amigos" className="amigos-voltar">← Amigos</Link>

      <div className="amigos-cabeca">
        <FotoPerfil nome={perfil.nome} url={perfil.fotoUrl} tamanho={72} />
        <div>
          <h2 id="titulo-amigo" className="painel-titulo-pagina">{perfil.nome}</h2>
          <span className="apagado">{qtd} {qtd === 1 ? 'perfume' : 'perfumes'} na coleção</span>
        </div>
      </div>

      {qtd === 0 ? (
        <div className="amigos-vazio">
          <strong>Coleção vazia</strong>
          <span className="apagado">{primeiro} ainda não adicionou perfumes.</span>
        </div>
      ) : (
        <ul className="prateleira">
          {perfil.colecao.map((p) => {
            const detalhes = [
              p.familia ? NOME_FAMILIA[p.familia as keyof typeof NOME_FAMILIA] : null,
              p.intensidade ? NOME_INTENSIDADE[p.intensidade as keyof typeof NOME_INTENSIDADE] : null,
            ].filter(Boolean).join(' · ')
            return (
              <li key={p.id} className="prateleira-item">
                <div className={`prateleira-frasco fundo-${(p.familia ?? 'nenhuma').toLowerCase()}`}>
                  <Frasco familia={p.familia} intensidade={p.intensidade} pendente={!p.familia} tamanho={58} />
                </div>
                <div className="prateleira-info">
                  <strong>{p.nome}</strong>
                  <span className="apagado">{p.marca}</span>
                  {detalhes && <span className="prateleira-detalhe">{detalhes}</span>}
                </div>
              </li>
            )
          })}
        </ul>
      )}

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
