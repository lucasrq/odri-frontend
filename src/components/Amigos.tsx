import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Cliente } from '../lib/cadastro'
import {
  deixarDeSeguir, esquecerPerfil, linkPerfil, mensagemSocial, minhaRede, MinhaRede, mudarArroba, numeroCurto,
  perfilGuardado, PerfilPessoa, Pessoa, pesquisarPessoas, seguir, tirarFoto, trocarFoto, verPerfil,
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

/** Selo azul de verificado (só o admin liga). */
export function SeloVerificado({ tamanho = 16 }: { tamanho?: number }) {
  return (
    <svg className="selo-verificado" width={tamanho} height={tamanho} viewBox="0 0 24 24" role="img" aria-label="Verificado">
      <path fill="currentColor" d="M12 1.8l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3L2.6 15.5l1-3.1-1-3.1 2.6-1.9 1-3 3.2.1z" />
      <path d="M7.8 12.3l2.8 2.8 5.6-5.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Nome + selo (quando tiver). */
function NomeComSelo({ nome, verificado }: { nome: string; verificado: boolean }) {
  return <>{nome}{verificado && <> <SeloVerificado /></>}</>
}

/** Aba Seguindo (/app/seguindo) e perfil de alguém (/app/u/:arroba). */
export default function Seguindo({ cliente }: { cliente: Cliente | null }) {
  const { arroba } = useParams()
  if (arroba) return <Perfil arroba={arroba} />
  return <MinhaAba cliente={cliente} />
}

function MinhaAba({ cliente }: { cliente: Cliente | null }) {
  const navegar = useNavigate()
  const [rede, setRede] = useState<MinhaRede | null>(null)
  const [texto, setTexto] = useState('')
  const [achados, setAchados] = useState<Pessoa[] | null>(null)
  const [erro, setErro] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!cliente) return
    // Abriu o link /u/fulano antes de entrar: vai direto pro perfil
    const guardado = perfilGuardado()
    if (guardado) {
      esquecerPerfil()
      navegar(`/app/u/${guardado}`, { replace: true })
      return
    }
    minhaRede().then(setRede).catch((e) => { setErro(mensagemSocial(e)); setRede({ seguidores: 0, seguindoTotal: 0, seguindo: [] }) })
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Pesquisa enquanto digita (espera a pessoa parar 300 ms)
  useEffect(() => {
    const t = texto.trim().replace(/^@/, '')
    if (t.length < 2) { setAchados(null); return }
    let valendo = true
    const espera = setTimeout(() => {
      pesquisarPessoas(t).then((r) => valendo && setAchados(r)).catch(() => valendo && setAchados([]))
    }, 300)
    return () => { valendo = false; clearTimeout(espera) }
  }, [texto])

  async function alternarSeguir(p: Pessoa) {
    const antes = p.sigo
    const trocar = (lista: Pessoa[] | null) => lista?.map((x) => (x.id === p.id ? { ...x, sigo: !antes } : x)) ?? null
    setAchados(trocar)
    try {
      await (antes ? deixarDeSeguir(p.id) : seguir(p.id))
      setRede(await minhaRede())
    } catch (e) {
      setAchados((l) => l?.map((x) => (x.id === p.id ? { ...x, sigo: antes } : x)) ?? null)
      setErro(mensagemSocial(e))
    }
  }

  async function compartilhar() {
    if (!cliente?.arroba) return
    const link = linkPerfil(cliente.arroba)
    const msg = 'Minha coleção de perfumes na odri'
    if (navigator.share) {
      try { await navigator.share({ title: 'odri', text: msg, url: link }); return } catch { /* cancelou */ }
    }
    await navigator.clipboard.writeText(link)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  if (!cliente) return null
  const pesquisando = achados !== null

  return (
    <section className="painel-pagina amigos" aria-labelledby="titulo-seguindo">
      <h2 id="titulo-seguindo" className="painel-titulo-pagina">Seguindo</h2>

      <Link to={cliente.arroba ? `/app/u/${cliente.arroba}` : '#'} className="social-eu">
        <FotoPerfil nome={cliente.nome} url={cliente.fotoUrl} tamanho={52} />
        <span className="social-eu-texto">
          <strong><NomeComSelo nome={cliente.nome} verificado={!!cliente.verificado} /></strong>
          <span className="apagado">@{cliente.arroba ?? '…'}</span>
        </span>
        <span className="social-numeros">
          <span><strong>{rede ? numeroCurto(rede.seguidores) : '–'}</strong> seguidores</span>
          <span><strong>{rede ? numeroCurto(rede.seguindoTotal) : '–'}</strong> seguindo</span>
        </span>
      </Link>
      <button type="button" className="link-texto social-compartilhar" onClick={compartilhar} disabled={!cliente.arroba}>
        {copiado ? <><Check tamanho={14} /> Link do perfil copiado</> : 'Compartilhar meu perfil'}
      </button>

      <label className="campo social-busca">
        <span className="so-leitor">Pesquisar pessoas</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search" placeholder="Pesquisar por @ ou nome" value={texto} autoComplete="off"
          onChange={(e) => setTexto(e.target.value)} maxLength={40}
        />
      </label>

      {erro && <p className="amigos-recado" role="status">{erro}</p>}

      {pesquisando ? (
        achados.length === 0 ? (
          <p className="apagado social-nada">Ninguém encontrado com “{texto.trim()}”.</p>
        ) : (
          <div className="grupo">
            {achados.map((p) => (
              <div key={p.id} className="grupo-linha amigos-linha social-linha">
                <Link to={`/app/u/${p.arroba}`} className="social-quem">
                  <FotoPerfil nome={p.nome} url={p.fotoUrl} tamanho={40} />
                  <span className="grupo-texto">
                    <strong><NomeComSelo nome={p.nome} verificado={p.verificado} /></strong>
                    <small>@{p.arroba}</small>
                  </span>
                </Link>
                <button
                  type="button" className={`botao botao-mini ${p.sigo ? 'botao-contorno' : 'botao-escuro'}`}
                  onClick={() => alternarSeguir(p)}
                >
                  {p.sigo ? 'Seguindo' : 'Seguir'}
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        <div>
          <h3 className="grupo-titulo">Quem você segue</h3>
          {rede === null ? (
            <div className="grupo"><div className="grupo-linha amigos-carregando" /></div>
          ) : rede.seguindo.length === 0 ? (
            <div className="amigos-vazio">
              <strong>Você ainda não segue ninguém</strong>
              <span className="apagado">Pesquise pelo @ ou nome pra ver a coleção de perfumes de alguém.</span>
            </div>
          ) : (
            <div className="grupo">
              {rede.seguindo.map((p) => (
                <Link key={p.id} to={`/app/u/${p.arroba}`} className="grupo-linha amigos-linha">
                  <FotoPerfil nome={p.nome} url={p.fotoUrl} tamanho={40} />
                  <span className="grupo-texto">
                    <strong><NomeComSelo nome={p.nome} verificado={p.verificado} /></strong>
                    <small>@{p.arroba}</small>
                  </span>
                  <span className="amigos-seta" aria-hidden="true"><Seta tamanho={18} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Perfil({ arroba }: { arroba: string }) {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<PerfilPessoa | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    setPerfil(null)
    setErro('')
    verPerfil(arroba).then(setPerfil).catch((e) => setErro(mensagemSocial(e)))
  }, [arroba])

  async function alternar() {
    if (!perfil) return
    setSalvando(true)
    const antes = perfil.sigo
    setPerfil({ ...perfil, sigo: !antes, seguidores: perfil.seguidores + (antes ? -1 : 1) })
    try {
      await (antes ? deixarDeSeguir(perfil.id) : seguir(perfil.id))
    } catch (e) {
      setPerfil({ ...perfil })
      setErro(mensagemSocial(e))
    } finally {
      setSalvando(false)
    }
  }

  const voltar = () => (window.history.length > 1 ? navegar(-1) : navegar('/app/seguindo'))

  if (erro && !perfil) return (
    <section className="painel-pagina amigos"><p>{erro}</p><Link to="/app/seguindo" className="link-texto">Voltar</Link></section>
  )
  if (!perfil) return <section className="painel-pagina amigos"><p className="apagado">Carregando…</p></section>

  const primeiro = perfil.nome.split(' ')[0]
  const qtd = perfil.colecao.length
  return (
    <section className="painel-pagina amigos" aria-labelledby="titulo-perfil">
      <button type="button" className="amigos-voltar" onClick={voltar}>← Voltar</button>

      <div className="social-perfil">
        <FotoPerfil nome={perfil.nome} url={perfil.fotoUrl} tamanho={84} />
        <div className="social-perfil-texto">
          <h2 id="titulo-perfil" className="painel-titulo-pagina"><NomeComSelo nome={perfil.nome} verificado={perfil.verificado} /></h2>
          <span className="apagado">@{perfil.arroba}</span>
          <span className="social-numeros">
            <span><strong>{numeroCurto(perfil.seguidores)}</strong> seguidores</span>
            <span><strong>{numeroCurto(perfil.seguindo)}</strong> seguindo</span>
            <span><strong>{qtd}</strong> {qtd === 1 ? 'perfume' : 'perfumes'}</span>
          </span>
        </div>
      </div>

      {!perfil.souEu && (
        <button
          type="button" className={`botao ${perfil.sigo ? 'botao-contorno' : 'botao-escuro'} social-seguir`}
          onClick={alternar} disabled={salvando}
        >
          {perfil.sigo ? 'Seguindo' : 'Seguir'}
        </button>
      )}
      {erro && <p className="amigos-recado" role="status">{erro}</p>}

      <h3 className="grupo-titulo">Coleção</h3>
      {qtd === 0 ? (
        <div className="amigos-vazio">
          <strong>Coleção vazia</strong>
          <span className="apagado">{perfil.souEu ? 'Você ainda não adicionou perfumes.' : `${primeiro} ainda não adicionou perfumes.`}</span>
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
    </section>
  )
}

/** Linha "Seu @" da tela Minha conta: abre um campo pra trocar. */
export function ArrobaConta({ cliente, aoMudarCliente }: { cliente: Cliente | null; aoMudarCliente: (c: Cliente) => void }) {
  const [aberto, setAberto] = useState(false)
  const [valor, setValor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [recado, setRecado] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  useEffect(() => { setValor(cliente?.arroba ?? '') }, [cliente?.arroba])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const novo = valor.trim().toLowerCase().replace(/^@/, '')
    if (!/^[a-z0-9._]{3,20}$/.test(novo)) {
      return setRecado({ tipo: 'erro', texto: 'Use de 3 a 20 letras minúsculas, números, ponto ou _.' })
    }
    setSalvando(true)
    setRecado(null)
    try {
      aoMudarCliente(await mudarArroba(novo))
      setRecado({ tipo: 'ok', texto: '@ salvo.' })
    } catch (erro) {
      setRecado({ tipo: 'erro', texto: mensagemSocial(erro) })
    } finally {
      setSalvando(false)
    }
  }

  if (!cliente) return null
  return (
    <>
      <button type="button" className="grupo-linha grupo-botao conta-linha-ajuste" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <span className="grupo-texto"><strong>Seu @</strong></span>
        <span className="grupo-valor">@{cliente.arroba ?? '…'}</span>
        <span className={`grupo-seta ${aberto ? 'aberta' : ''}`} aria-hidden="true">›</span>
      </button>
      {aberto && (
        <form className="grupo-painel" onSubmit={salvar} noValidate>
          <label className="campo social-campo-arroba">
            <span className="so-leitor">Seu @</span>
            <span aria-hidden="true">@</span>
            <input
              type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={20} autoFocus
              value={valor} onChange={(e) => setValor(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
            />
          </label>
          {recado && <p className={recado.tipo === 'ok' ? 'conta-aviso' : 'conta-erro'} role="status">{recado.texto}</p>}
          <button type="submit" className="botao botao-escuro botao-campo conta-botao" disabled={salvando || valor === cliente.arroba}>
            {salvando ? 'Salvando…' : 'Salvar @'}
          </button>
        </form>
      )}
    </>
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
        <strong>{subindo ? 'Enviando…' : cliente.fotoUrl ? 'Aparece no seu perfil' : 'Sem foto'}</strong>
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
