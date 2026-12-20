import { FormEvent, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Cliente } from '../lib/cadastro'
import {
  deixarDeSeguir, esquecerPerfil, linkPerfil, mensagemSocial, minhaRede, MinhaRede, mudarArroba, NOME_CLIMA,
  numeroCurto, PerfilPessoa, perfilGuardado, PerfumeDoPerfil, Pessoa, pesquisarPessoas, seguir, tirarFoto,
  trocarFoto, verPerfil,
} from '../lib/amigos'
import { adicionarNaColecao, mensagemColecao } from '../lib/colecao'
import { registrarEvento } from '../lib/eventos'
import { NOME_INTENSIDADE } from '../lib/painel'
import Frasco from './Frasco'
import { Check, Fechar, Seta } from './Icones'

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

function Lupa() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

/** Nome + selo (quando tiver). */
function Nome({ nome, verificado, tamanhoSelo = 16 }: { nome: string; verificado: boolean; tamanhoSelo?: number }) {
  return <span className="social-nome">{nome}{verificado && <SeloVerificado tamanho={tamanhoSelo} />}</span>
}

/** Aba Seguindo (/app/seguindo) e perfil de alguém (/app/u/:arroba). */
export default function Seguindo({ cliente }: { cliente: Cliente | null }) {
  const { arroba } = useParams()
  if (arroba) return <Perfil arroba={arroba} />
  return <MinhaAba cliente={cliente} />
}

/* ======================================================= minha aba */

function MinhaAba({ cliente }: { cliente: Cliente | null }) {
  const navegar = useNavigate()
  const [rede, setRede] = useState<MinhaRede | null>(null)
  const [texto, setTexto] = useState('')
  const [achados, setAchados] = useState<Pessoa[] | null>(null)
  const [buscando, setBuscando] = useState(false)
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
    if (t.length < 2) { setAchados(null); setBuscando(false); return }
    let valendo = true
    setBuscando(true)
    const espera = setTimeout(() => {
      pesquisarPessoas(t)
        .then((r) => valendo && setAchados(r))
        .catch(() => valendo && setAchados([]))
        .finally(() => valendo && setBuscando(false))
    }, 300)
    return () => { valendo = false; clearTimeout(espera) }
  }, [texto])

  async function alternarSeguir(p: Pessoa) {
    const antes = p.sigo
    const trocar = (valor: boolean) => (l: Pessoa[] | null) => l?.map((x) => (x.id === p.id ? { ...x, sigo: valor } : x)) ?? null
    setAchados(trocar(!antes))
    try {
      await (antes ? deixarDeSeguir(p.id) : seguir(p.id))
      setRede(await minhaRede())
    } catch (e) {
      setAchados(trocar(antes))
      setErro(mensagemSocial(e))
    }
  }

  async function compartilhar() {
    if (!cliente?.arroba) return
    const link = linkPerfil(cliente.arroba)
    if (navigator.share) {
      try { await navigator.share({ title: 'odri', text: 'Minha coleção de perfumes na odri', url: link }); return } catch { /* cancelou */ }
    }
    await navigator.clipboard.writeText(link)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }

  if (!cliente) return null
  const pesquisando = achados !== null || buscando

  return (
    <section className="painel-pagina social" aria-labelledby="titulo-seguindo">
      <h2 id="titulo-seguindo" className="painel-titulo-pagina">Seguindo</h2>

      <div className="social-eu">
        <Link to={cliente.arroba ? `/app/u/${cliente.arroba}` : '/app/conta'} className="social-eu-quem">
          <FotoPerfil nome={cliente.nome} url={cliente.fotoUrl} tamanho={60} />
          <span className="social-eu-texto">
            <strong><Nome nome={cliente.nome} verificado={!!cliente.verificado} /></strong>
            <span>@{cliente.arroba ?? '…'}</span>
          </span>
        </Link>
        <div className="social-eu-numeros">
          <span><strong>{rede ? numeroCurto(rede.seguidores) : '–'}</strong>seguidores</span>
          <span><strong>{rede ? numeroCurto(rede.seguindoTotal) : '–'}</strong>seguindo</span>
        </div>
        <button type="button" className="social-eu-link" onClick={compartilhar} disabled={!cliente.arroba}>
          {copiado ? <><Check tamanho={15} /> Link copiado</> : 'Compartilhar meu perfil'}
        </button>
      </div>

      <label className="social-busca">
        <span className="so-leitor">Pesquisar pessoas</span>
        <Lupa />
        <input
          type="search" placeholder="Pesquisar por @ ou nome" value={texto} autoComplete="off"
          onChange={(e) => setTexto(e.target.value)} maxLength={40}
        />
      </label>

      {erro && <p className="social-erro" role="status">{erro}</p>}

      {pesquisando ? (
        <div>
          <h3 className="grupo-titulo">Resultados</h3>
          {achados === null ? (
            <div className="social-lista"><div className="social-pessoa social-carregando" /></div>
          ) : achados.length === 0 ? (
            <div className="social-vazio">
              <strong>Ninguém encontrado</strong>
              <span>Confira o @ ou tente outro nome.</span>
            </div>
          ) : (
            <ul className="social-lista">
              {achados.map((p) => (
                <li key={p.id} className="social-pessoa">
                  <Link to={`/app/u/${p.arroba}`} className="social-pessoa-quem">
                    <FotoPerfil nome={p.nome} url={p.fotoUrl} tamanho={46} />
                    <span className="social-pessoa-texto">
                      <strong><Nome nome={p.nome} verificado={p.verificado} tamanhoSelo={15} /></strong>
                      <small>@{p.arroba}</small>
                    </span>
                  </Link>
                  <button
                    type="button" className={`botao botao-mini ${p.sigo ? 'botao-contorno' : 'botao-escuro'} social-seguir-mini`}
                    onClick={() => alternarSeguir(p)}
                  >
                    {p.sigo ? 'Seguindo' : 'Seguir'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div>
          <h3 className="grupo-titulo">Quem você segue{rede && rede.seguindo.length > 0 ? ` · ${rede.seguindo.length}` : ''}</h3>
          {rede === null ? (
            <div className="social-lista"><div className="social-pessoa social-carregando" /></div>
          ) : rede.seguindo.length === 0 ? (
            <div className="social-vazio">
              <span className="social-vazio-icone"><IconeAmigos tamanho={28} /></span>
              <strong>Você ainda não segue ninguém</strong>
              <span>Pesquise pelo @ ou nome pra ver os perfumes de alguém.</span>
            </div>
          ) : (
            <ul className="social-lista">
              {rede.seguindo.map((p) => (
                <li key={p.id}>
                  <Link to={`/app/u/${p.arroba}`} className="social-pessoa social-pessoa-link">
                    <span className="social-pessoa-quem">
                      <FotoPerfil nome={p.nome} url={p.fotoUrl} tamanho={46} />
                      <span className="social-pessoa-texto">
                        <strong><Nome nome={p.nome} verificado={p.verificado} tamanhoSelo={15} /></strong>
                        <small>@{p.arroba}</small>
                      </span>
                    </span>
                    <span className="social-seta" aria-hidden="true"><Seta tamanho={18} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

/* ======================================================= perfil */

function Perfil({ arroba }: { arroba: string }) {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<PerfilPessoa | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [aberto, setAberto] = useState<PerfumeDoPerfil | null>(null)

  useEffect(() => {
    setPerfil(null)
    setErro('')
    verPerfil(arroba).then(setPerfil).catch((e) => setErro(mensagemSocial(e)))
  }, [arroba])

  async function alternar() {
    if (!perfil) return
    const antes = perfil
    setSalvando(true)
    setPerfil({ ...perfil, sigo: !perfil.sigo, seguidores: perfil.seguidores + (perfil.sigo ? -1 : 1) })
    try {
      await (antes.sigo ? deixarDeSeguir(antes.id) : seguir(antes.id))
    } catch (e) {
      setPerfil(antes)
      setErro(mensagemSocial(e))
    } finally {
      setSalvando(false)
    }
  }

  // Adicionou na coleção pelo cartão: marca "você tem"
  function ganhou(id: number) {
    setPerfil((p) => p && { ...p, colecao: p.colecao.map((x) => (x.id === id ? { ...x, euTenho: true } : x)) })
    setAberto((a) => a && (a.id === id ? { ...a, euTenho: true } : a))
  }

  const voltar = () => (window.history.length > 1 ? navegar(-1) : navegar('/app/seguindo'))

  if (erro && !perfil) return (
    <section className="painel-pagina social">
      <button type="button" className="social-voltar" onClick={voltar}>← Voltar</button>
      <div className="social-vazio"><strong>{erro}</strong></div>
    </section>
  )
  if (!perfil) return (
    <section className="painel-pagina social">
      <div className="social-perfil social-perfil-carregando"><span /><span /><span /></div>
    </section>
  )

  const primeiro = perfil.nome.split(' ')[0]
  const qtd = perfil.colecao.length
  return (
    <section className="painel-pagina social" aria-labelledby="titulo-perfil">
      <button type="button" className="social-voltar" onClick={voltar}>← Voltar</button>

      <div className="social-perfil">
        <FotoPerfil nome={perfil.nome} url={perfil.fotoUrl} tamanho={104} />
        <h2 id="titulo-perfil" className="social-perfil-nome"><Nome nome={perfil.nome} verificado={perfil.verificado} tamanhoSelo={22} /></h2>
        <span className="social-perfil-arroba">@{perfil.arroba}</span>

        <div className="social-faixa">
          <span><strong>{numeroCurto(perfil.seguidores)}</strong>seguidores</span>
          <span><strong>{numeroCurto(perfil.seguindo)}</strong>seguindo</span>
          <span><strong>{qtd}</strong>{qtd === 1 ? 'perfume' : 'perfumes'}</span>
        </div>

        {perfil.souEu ? (
          <Link to="/app/conta" className="botao botao-contorno social-seguir">Editar perfil</Link>
        ) : (
          <button
            type="button" className={`botao ${perfil.sigo ? 'botao-contorno' : 'botao-escuro'} social-seguir`}
            onClick={alternar} disabled={salvando}
          >
            {perfil.sigo ? <><Check tamanho={16} /> Seguindo</> : 'Seguir'}
          </button>
        )}
        {erro && <p className="social-erro" role="status">{erro}</p>}
      </div>

      <div>
        <h3 className="grupo-titulo">Coleção</h3>
        {qtd === 0 ? (
          <div className="social-vazio">
            <strong>Coleção vazia</strong>
            <span>{perfil.souEu ? 'Você ainda não adicionou perfumes.' : `${primeiro} ainda não adicionou perfumes.`}</span>
          </div>
        ) : (
          <ul className="social-colecao">
            {perfil.colecao.map((p) => (
              <li key={p.id}>
                <button type="button" className="social-perfume" onClick={() => setAberto(p)}>
                  <span className={`social-perfume-frasco fundo-${(p.familia ?? 'nenhuma').toLowerCase()}`}>
                    <Frasco familia={p.familia} intensidade={p.intensidade} pendente={!p.familia} tamanho={58} />
                    {!perfil.souEu && p.euTenho && <span className="social-tenho"><Check tamanho={12} /> Você tem</span>}
                  </span>
                  <span className="social-perfume-info">
                    <strong>{p.nome}</strong>
                    <small>{p.marca}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {aberto && (
        <CartaoPerfume perfume={aberto} meu={perfil.souEu} aoFechar={() => setAberto(null)} aoGanhar={ganhou} />
      )}
    </section>
  )
}

/** Tocou num perfume da coleção de alguém: infos, onde comprar e adicionar na minha coleção. */
function CartaoPerfume({ perfume: p, meu, aoFechar, aoGanhar }: {
  perfume: PerfumeDoPerfil
  meu: boolean
  aoFechar: () => void
  aoGanhar: (id: number) => void
}) {
  const [adicionando, setAdicionando] = useState(false)
  const [erro, setErro] = useState('')
  const fechar = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    fechar.current?.focus()
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    const rolagem = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = rolagem
    }
  }, [aoFechar])

  async function adicionar() {
    setAdicionando(true)
    setErro('')
    try {
      await adicionarNaColecao(p.id)
      aoGanhar(p.id)
    } catch (e) {
      setErro(mensagemColecao(e))
    } finally {
      setAdicionando(false)
    }
  }

  const loja = p.loja === 'AMAZON' ? 'Amazon' : 'Mercado Livre'
  const infos = [
    p.intensidade ? ['Força', NOME_INTENSIDADE[p.intensidade]] : null,
    p.clima ? ['Combina com', NOME_CLIMA[p.clima]] : null,
  ].filter(Boolean) as [string, string][]

  // Portal: fica por cima de tudo, centralizado na tela (fora da página que tem animação)
  return createPortal(
    <div className="janela-fundo" onClick={aoFechar}>
      <section className="janela social-cartao" role="dialog" aria-modal="true" aria-labelledby="titulo-perfume" onClick={(e) => e.stopPropagation()}>
        <button ref={fechar} type="button" className="janela-fechar social-cartao-fechar" onClick={aoFechar} aria-label="Fechar">
          <Fechar tamanho={20} />
        </button>
        <div className={`social-cartao-frasco fundo-${(p.familia ?? 'nenhuma').toLowerCase()}`}>
          <Frasco familia={p.familia} intensidade={p.intensidade} pendente={!p.familia} tamanho={96} />
        </div>
        <div className="social-cartao-nome">
          <h2 id="titulo-perfume">{p.nome}</h2>
          <span>{p.marca}</span>
        </div>

        {infos.length > 0 ? (
          <dl className="social-cartao-infos">
            {infos.map(([rotulo, valor]) => (
              <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>
            ))}
          </dl>
        ) : (
          <p className="social-cartao-analise">Esse perfume ainda está em análise pela odri.</p>
        )}

        <div className="social-cartao-acoes">
          {p.link && (
            <a
              className="botao botao-destaque botao-largo" href={p.link} target="_blank" rel="noopener noreferrer sponsored"
              onClick={() => registrarEvento('CLIQUE_LOJA', { perfumeId: p.id, detalhe: 'perfil-amigo' })}
            >
              Ver no {loja} <Seta tamanho={18} />
            </a>
          )}
          {!meu && (p.euTenho ? (
            <span className="social-cartao-tenho"><Check tamanho={16} /> Já está na sua coleção</span>
          ) : (
            <button type="button" className="botao botao-contorno botao-largo" onClick={adicionar} disabled={adicionando}>
              {adicionando ? 'Adicionando…' : 'Adicionar à minha coleção'}
            </button>
          ))}
          {erro && <p className="social-erro" role="status">{erro}</p>}
        </div>
      </section>
    </div>,
    document.body,
  )
}

/* ======================================================= Minha conta */

/** Cartão "Perfil" de Minha conta: foto, nome, @ e o campo pra trocar o @. */
export function PerfilConta({ cliente, aoMudarCliente }: { cliente: Cliente | null; aoMudarCliente: (c: Cliente) => void }) {
  const [subindo, setSubindo] = useState(false)
  const [erroFoto, setErroFoto] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)
  const [valor, setValor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [recado, setRecado] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  useEffect(() => { setValor(cliente?.arroba ?? '') }, [cliente?.arroba])

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !cliente) return
    if (!f.type.startsWith('image/')) return setErroFoto('Escolha uma imagem.')
    setSubindo(true)
    setErroFoto('')
    try {
      aoMudarCliente(await trocarFoto(cliente, f))
    } catch {
      setErroFoto('Não deu pra trocar a foto agora. Tente de novo.')
    } finally {
      setSubindo(false)
    }
  }

  async function tirar() {
    if (!cliente) return
    try { aoMudarCliente(await tirarFoto(cliente)) } catch { setErroFoto('Não deu pra tirar a foto agora.') }
  }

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
      setRecado({ tipo: 'ok', texto: 'Pronto, @ trocado.' })
    } catch (erro) {
      setRecado({ tipo: 'erro', texto: mensagemSocial(erro) })
    } finally {
      setSalvando(false)
    }
  }

  if (!cliente) return null
  const mudou = valor !== '' && valor !== cliente.arroba

  return (
    <div className="perfil-conta">
      <div className="perfil-conta-topo">
        <button type="button" className="perfil-conta-foto" onClick={() => arquivo.current?.click()} disabled={subindo} aria-label="Trocar foto de perfil">
          <FotoPerfil nome={cliente.nome} url={cliente.fotoUrl} tamanho={76} />
          <span className="perfil-conta-camera" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
        </button>
        <div className="perfil-conta-quem">
          <strong><Nome nome={cliente.nome} verificado={!!cliente.verificado} /></strong>
          <span>@{cliente.arroba ?? '…'}</span>
          <div className="perfil-conta-acoes">
            <button type="button" className="botao botao-contorno botao-mini" onClick={() => arquivo.current?.click()} disabled={subindo}>
              {subindo ? 'Enviando…' : cliente.fotoUrl ? 'Trocar foto' : 'Escolher foto'}
            </button>
            {cliente.fotoUrl && !subindo && (
              <button type="button" className="perfil-conta-tirar" onClick={tirar}>Tirar</button>
            )}
          </div>
        </div>
        <input ref={arquivo} type="file" accept="image/*" hidden onChange={escolher} />
      </div>
      {erroFoto && <p className="perfil-conta-recado erro" role="alert">{erroFoto}</p>}

      <form className="perfil-conta-arroba" onSubmit={salvar} noValidate>
        <label htmlFor="campo-arroba">Seu @</label>
        <div className="perfil-conta-linha">
          <div className="campo-arroba">
            <span aria-hidden="true">@</span>
            <input
              id="campo-arroba" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={20}
              value={valor} onChange={(e) => { setRecado(null); setValor(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '')) }}
            />
          </div>
          <button type="submit" className="botao botao-escuro botao-campo" disabled={salvando || !mudou}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
        <p className={`perfil-conta-recado ${recado?.tipo ?? ''}`} role="status">
          {recado ? (recado.tipo === 'ok' ? <><Check tamanho={14} /> {recado.texto}</> : recado.texto) : 'É assim que as pessoas te acham na pesquisa.'}
        </p>
      </form>
    </div>
  )
}
