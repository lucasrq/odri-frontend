import { KeyboardEvent, PointerEvent, ReactNode, useEffect, useRef, useState } from 'react'
import type { DiaGrafico, Graficos } from '../lib/admin'

/* Gráficos do Admin, desenhados em SVG (sem biblioteca). As cores são variáveis: --graf-1 a --graf-5 no index.css. */

const COR = { visitas: 'var(--graf-1)', cadastros: 'var(--graf-2)', cliques: 'var(--graf-3)' }
const numero = (n: number) => n.toLocaleString('pt-BR')
/** "2026-12-28" -> "28/12" (sem passar por Date, pra não mudar de dia por causa do fuso) */
const diaCurto = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`

/** Topo redondo do eixo e as linhas de grade: 0, meio e topo (sempre números inteiros). */
function escala(maior: number) {
  const topo = [2, 4, 6, 10, 20, 30, 40, 50, 60, 80].find((t) => t >= maior) ?? (() => {
    const base = 10 ** Math.floor(Math.log10(maior))
    return [1, 2, 4, 5, 6, 8, 10].map((m) => m * base).find((t) => t >= maior)!
  })()
  return { topo, linhas: [0, topo / 2, topo] }
}

/** Largura real do espaço do gráfico: o SVG é desenhado no tamanho certo, sem esticar as letras. */
function useLargura() {
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(320)
  useEffect(() => {
    if (!caixa.current) return
    const olho = new ResizeObserver(([e]) => setLargura(Math.max(240, Math.floor(e.contentRect.width))))
    olho.observe(caixa.current)
    return () => olho.disconnect()
  }, [])
  return [caixa, largura] as const
}

type Serie = { chave: 'visitas' | 'cadastros' | 'cliques'; nome: string }
const ALTURA = 220
const MARGEM = { topo: 18, direita: 18, baixo: 26, esquerda: 34 }

/** Gráfico por dia: linhas (várias séries) ou colunas (uma série). Passar o dedo ou o mouse mostra o dia. */
function GraficoPorDia({ dias, series, tipo, titulo }: {
  dias: DiaGrafico[]
  series: Serie[]
  tipo: 'linha' | 'coluna'
  titulo: string
}) {
  const [caixa, largura] = useLargura()
  const [ativo, setAtivo] = useState<number | null>(null)
  const { topo, linhas } = escala(Math.max(1, ...dias.flatMap((d) => series.map((s) => d[s.chave]))))
  const dentro = largura - MARGEM.esquerda - MARGEM.direita
  const alto = ALTURA - MARGEM.topo - MARGEM.baixo
  const passo = dentro / dias.length
  const x = (i: number) => MARGEM.esquerda + passo * (i + 0.5)
  const y = (v: number) => MARGEM.topo + alto * (1 - v / topo)
  // Datas embaixo: conta a partir de hoje, pulando o suficiente pra não encostar
  const pular = Math.max(1, Math.ceil(52 / passo))
  const mostraData = (i: number) => (dias.length - 1 - i) % pular === 0

  function apontar(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - MARGEM.esquerda
    setAtivo(Math.min(dias.length - 1, Math.max(0, Math.floor(px / passo))))
  }
  function teclar(e: KeyboardEvent) {
    const anda = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!anda) return
    e.preventDefault()
    setAtivo((a) => Math.min(dias.length - 1, Math.max(0, (a ?? dias.length) + anda)))
  }

  const coluna = Math.min(24, Math.max(3, passo - 2))
  const maior = tipo === 'coluna' ? dias.reduce((m, d, i) => (d[series[0].chave] > dias[m][series[0].chave] ? i : m), 0) : -1

  return (
    <div className="graf-caixa" ref={caixa}>
      <svg
        width={largura} height={ALTURA} role="img" tabIndex={0}
        aria-label={`${titulo}. Os números de cada dia estão na tabela "Dia a dia".`}
        onPointerMove={apontar} onPointerDown={apontar} onPointerLeave={() => setAtivo(null)}
        onKeyDown={teclar} onBlur={() => setAtivo(null)}
      >
        {linhas.map((v) => (
          <g key={v}>
            <line className="graf-grade" x1={MARGEM.esquerda} x2={largura - MARGEM.direita} y1={y(v)} y2={y(v)} />
            <text className="graf-texto" x={MARGEM.esquerda - 8} y={y(v) + 4} textAnchor="end">{numero(v)}</text>
          </g>
        ))}
        {dias.map((d, i) => mostraData(i) && (
          <text key={d.dia} className="graf-texto" x={x(i)} y={ALTURA - 6} textAnchor="middle">
            {diaCurto(d.dia)}
          </text>
        ))}

        {tipo === 'coluna' && dias.map((d, i) => {
          const v = d[series[0].chave]
          if (v === 0) return null
          const r = Math.min(4, coluna / 2, y(0) - y(v))
          const [e, t, b] = [x(i) - coluna / 2, y(v), y(0)]
          return (
            <g key={d.dia}>
              <path
                className="graf-coluna" data-apagada={ativo !== null && ativo !== i} style={{ fill: COR[series[0].chave] }}
                d={`M${e} ${b}V${t + r}Q${e} ${t} ${e + r} ${t}H${e + coluna - r}Q${e + coluna} ${t} ${e + coluna} ${t + r}V${b}Z`}
              />
              {i === maior && ativo === null && <text className="graf-valor" x={x(i)} y={t - 6} textAnchor="middle">{numero(v)}</text>}
            </g>
          )
        })}

        {tipo === 'linha' && ativo !== null && (
          <line className="graf-mira" x1={x(ativo)} x2={x(ativo)} y1={MARGEM.topo} y2={y(0)} />
        )}
        {tipo === 'linha' && series.map((s) => (
          <polyline
            key={s.chave} className="graf-linha" style={{ stroke: COR[s.chave] }}
            points={dias.map((d, i) => `${x(i)},${y(d[s.chave])}`).join(' ')}
          />
        ))}
        {tipo === 'linha' && series.map((s) => {
          const i = ativo ?? dias.length - 1
          return <circle key={s.chave} className="graf-ponto" style={{ fill: COR[s.chave] }} cx={x(i)} cy={y(dias[i][s.chave])} r={5} />
        })}
      </svg>
      {ativo !== null && (
        // O balão fica do lado do dia (e não em cima), pra não tapar o ponto
        <div
          className="graf-dica" role="status"
          style={x(ativo) > largura / 2 ? { right: largura - x(ativo) + 14 } : { left: x(ativo) + 14 }}
        >
          <span>{diaCurto(dias[ativo].dia)}</span>
          {series.map((s) => (
            <p key={s.chave}><i style={{ background: COR[s.chave] }} /><strong>{numero(dias[ativo][s.chave])}</strong> {s.nome.toLowerCase()}</p>
          ))}
        </div>
      )}
    </div>
  )
}

/** Cada origem tem sempre a mesma cor. "instagram-bio" e "instagram-story" entram juntas em Instagram. */
const ORIGENS: Record<string, [string, string]> = {
  instagram: ['Instagram', 'var(--graf-1)'],
  tiktok: ['TikTok', 'var(--graf-2)'],
  google: ['Google', 'var(--graf-3)'],
  direto: ['Direto ou sem origem', 'var(--graf-4)'],
  facebook: ['Facebook', 'var(--graf-5)'],
}
const ABREVIADAS: Record<string, string> = { ig: 'instagram', fb: 'facebook' }

function juntarOrigens(origens: Graficos['origens']) {
  const soma: Record<string, number> = {}
  for (const o of origens) {
    const base = o.origem.split('-')[0]
    const chave = ABREVIADAS[base] ?? base
    const grupo = chave in ORIGENS ? chave : 'outras'
    soma[grupo] = (soma[grupo] ?? 0) + o.visitas
  }
  return [...Object.keys(ORIGENS), 'outras'].filter((k) => soma[k] > 0).map((k) => ({
    chave: k, valor: soma[k], nome: ORIGENS[k]?.[0] ?? 'Outras', cor: ORIGENS[k]?.[1] ?? 'var(--graf-outras)',
  }))
}

/** Pizza com furo no meio: o total fica no centro e a legenda traz o número e a % de cada fatia. */
function Pizza({ origens }: { origens: Graficos['origens'] }) {
  const [ativa, setAtiva] = useState<string | null>(null)
  const fatias = juntarOrigens(origens)
  const total = fatias.reduce((s, f) => s + f.valor, 0)
  if (total === 0) return <p className="painel-dica">Nenhuma visita nesses dias.</p>
  const R = 62
  const volta = 2 * Math.PI * R
  const folga = fatias.length > 1 ? 2 : 0
  const porcento = (v: number) => {
    const p = (v / total) * 100
    return p < 1 ? '<1%' : `${Math.round(p)}%`
  }
  const noMeio = fatias.find((f) => f.chave === ativa)
  let antes = 0
  return (
    <div className="graf-pizza">
      <svg viewBox="0 0 160 160" role="img" aria-label={`De onde vêm as ${numero(total)} visitas: ${fatias.map((f) => `${f.nome} ${porcento(f.valor)}`).join(', ')}`}>
        <g transform="rotate(-90 80 80)">
          {fatias.map((f) => {
            const tamanho = (f.valor / total) * volta
            const inicio = antes
            antes += tamanho
            return (
              <circle
                key={f.chave} className="graf-fatia" cx={80} cy={80} r={R} style={{ stroke: f.cor }}
                data-apagada={ativa !== null && ativa !== f.chave}
                strokeDasharray={`${Math.max(1, tamanho - folga)} ${volta}`} strokeDashoffset={-inicio}
                onPointerEnter={() => setAtiva(f.chave)} onPointerLeave={() => setAtiva(null)}
              />
            )
          })}
        </g>
        <text className="graf-meio" x={80} y={82} textAnchor="middle">{numero(noMeio?.valor ?? total)}</text>
        <text className="graf-texto" x={80} y={99} textAnchor="middle">visitas</text>
      </svg>
      <ul className="graf-pizza-legenda">
        {fatias.map((f) => (
          <li key={f.chave} data-apagada={ativa !== null && ativa !== f.chave} onPointerEnter={() => setAtiva(f.chave)} onPointerLeave={() => setAtiva(null)}>
            <i style={{ background: f.cor }} /><span>{f.nome}</span><strong>{numero(f.valor)}</strong><small>{porcento(f.valor)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Barras deitadas: os 10 perfumes mais clicados. */
function MaisClicados({ itens }: { itens: Graficos['maisClicados'] }) {
  if (itens.length === 0) return <p className="painel-dica">Nenhum clique nesses dias.</p>
  const maior = Math.max(...itens.map((p) => p.cliques))
  return (
    <ol className="graf-barras">
      {itens.map((p) => (
        <li key={p.nome + p.marca}>
          <span className="graf-barra-nome"><strong>{p.nome}</strong> <span className="apagado">{p.marca}</span></span>
          <span className="graf-barra-linha">
            <i style={{ width: `calc((100% - 44px) * ${p.cliques / maior})` }} /><b>{numero(p.cliques)}</b>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Cartao({ titulo, sub, largo = false, children }: { titulo: string; sub: string; largo?: boolean; children: ReactNode }) {
  return (
    <section className={largo ? 'painel-bloco graf-cartao graf-largo' : 'painel-bloco graf-cartao'}>
      <header><h3>{titulo}</h3><p className="painel-dica">{sub}</p></header>
      {children}
    </section>
  )
}

/** Soma dos últimos 7 dias (contando hoje) e a diferença pros 7 dias de antes. */
export function compararSemana(dias: DiaGrafico[], chave: 'visitas' | 'cadastros' | 'cliques') {
  const soma = (l: DiaGrafico[]) => l.reduce((s, d) => s + d[chave], 0)
  const agora = soma(dias.slice(-7))
  const antes = soma(dias.slice(-14, -7))
  const dif = agora - antes
  return {
    valor: agora,
    texto: dif === 0 ? '= igual aos 7 dias antes' : `${dif > 0 ? '▲' : '▼'} ${numero(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'} que nos 7 dias antes`,
  }
}

const LINHAS: Serie[] = [{ chave: 'visitas', nome: 'Visitas' }, { chave: 'cadastros', nome: 'Cadastros' }]
const COLUNAS: Serie[] = [{ chave: 'cliques', nome: 'Cliques' }]

export default function AdminGraficos({ dados }: { dados: Graficos }) {
  const { dias } = dados
  const soma = (k: 'visitas' | 'cadastros' | 'cliques') => dias.reduce((s, d) => s + d[k], 0)
  return (
    <div className="graf-grade-cartoes">
      <Cartao largo titulo="Visitas e cadastros" sub="Por dia, últimos 30 dias">
        <ul className="graf-legenda">
          {LINHAS.map((s) => <li key={s.chave}><i style={{ background: COR[s.chave] }} />{s.nome} <strong>{numero(soma(s.chave))}</strong></li>)}
        </ul>
        <GraficoPorDia dias={dias} series={LINHAS} tipo="linha" titulo="Visitas e cadastros por dia" />
      </Cartao>
      <Cartao titulo="Cliques na Loja" sub={`Por dia, ${numero(soma('cliques'))} em 30 dias`}>
        <GraficoPorDia dias={dias} series={COLUNAS} tipo="coluna" titulo="Cliques na Loja por dia" />
      </Cartao>
      <Cartao titulo="De onde vêm as visitas" sub="Últimos 30 dias">
        <Pizza origens={dados.origens} />
      </Cartao>
      <Cartao titulo="Perfumes mais clicados" sub="Na Loja, últimos 30 dias">
        <MaisClicados itens={dados.maisClicados} />
      </Cartao>
      <Cartao titulo="Dia a dia" sub="Do mais novo pro mais antigo">
        <div className="graf-tabela" tabIndex={0} role="region" aria-label="Tabela dia a dia">
          <table>
            <thead><tr><th scope="col">Dia</th><th scope="col">Visitas</th><th scope="col">Cadastros</th><th scope="col">Viram a sugestão</th><th scope="col">Cliques</th></tr></thead>
            <tbody>
              {[...dias].reverse().map((d) => (
                <tr key={d.dia}>
                  <th scope="row">{diaCurto(d.dia)}</th>
                  <td>{numero(d.visitas)}</td><td>{numero(d.cadastros)}</td><td>{numero(d.viram)}</td><td>{numero(d.cliques)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>
    </div>
  )
}
