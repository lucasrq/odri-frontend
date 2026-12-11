import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Frasco from '../components/Frasco'
import { Logo, Seta } from '../components/Icones'
import { BASE } from '../lib/api'
import { FaixaPreco, NOME_FAIXA, Oferta } from '../lib/loja'

/**
 * Vitrine de Natal: página PÚBLICA (/natal), sem cadastro. É pra onde aponta o link da bio de 12 a 24/12.
 * Plano: odri/relatorio/Plano-Natal-Afiliados-11-12.pdf
 *
 * - Só entra perfume com link de AFILIADO do Mercado Livre (meli.la). Link de busca não dá comissão.
 * - Abas: Pra ele / Pra ela / Amigo secreto (só até R$150, todos os gêneros).
 * - Em cada faixa de preço: primeiro os escolhidos abaixo (na ordem), depois o resto do catálogo.
 * - Cada clique vira CLIQUE_LOJA no Admin com detalhe "natal-ele", "natal-ela" ou "natal-amigo".
 * - Depois de 24/12 a página continua abrindo, mas com o texto "Presente de perfume" (sem contagem).
 */
const NATAL = new Date(2026, 11, 25) // 25/12/2026 00:00
const DIA = 24 * 60 * 60 * 1000

type Aba = 'ele' | 'ela' | 'amigo'
const ABAS: [Aba, string][] = [['ele', 'Pra ele'], ['ela', 'Pra ela'], ['amigo', 'Amigo secreto']]
const FAIXAS: FaixaPreco[] = ['ATE_150', 'DE_150_A_400', 'ACIMA_400']
const POR_FAIXA = 3
const NO_AMIGO = 6

/** Escolha da odri pra presente (nomes como estão no catálogo). Quem não estiver na Loja é pulado. */
const ESCOLHAS: Record<'ele' | 'ela', Record<FaixaPreco, string[]>> = {
  ele: {
    ATE_150: ['Egeo Dolce', 'Kaiak Oceano', 'Egeo Blue', '300 Km/h', 'Lord'],
    DE_150_A_400: ['Malbec', 'Club de Nuit Intense Man', 'Asad Bourbon', 'Khamrah', 'Malbec Gold', 'Homem Essence'],
    ACIMA_400: ['Sauvage', 'Bleu de Chanel', '212 VIP Black', 'Invictus', 'Acqua di Giò', 'Y'],
  },
  ela: {
    ATE_150: ['Floratta Rose', 'Floratta Blue', 'Egeo Dolce', 'Kiss Me', 'Kriska'],
    DE_150_A_400: ['Lily', 'Liz', 'Coffee Woman', 'Club de Nuit Woman', 'Essencial'],
    ACIMA_400: ['La Vie Est Belle', 'Good Girl', 'Coco Mademoiselle', "J'adore", 'Miss Dior'],
  },
}

/** Frase simples pro presente, sem termo técnico: só pela força do perfume. */
const FRASE: Record<string, string> = {
  LEVE: 'Leve, dá pra usar no calor',
  MEDIA: 'Na medida, vai de dia e de noite',
  FORTE: 'Marcante, melhor à noite',
}

function eAfiliado(o: Oferta) {
  return o.loja === 'MERCADO_LIVRE' && /meli\.la\//i.test(o.link)
}

function serve(o: Oferta, aba: Aba) {
  if (aba === 'amigo') return true
  const genero = aba === 'ele' ? 'MASCULINO' : 'FEMININO'
  return o.genero === genero || o.genero === 'UNISSEX'
}

/** Até `quanto` perfumes da faixa: escolhidos primeiro, depois o resto (já vem do mais barato). */
function escolher(itens: Oferta[], aba: Aba, faixa: FaixaPreco, quanto: number) {
  const daFaixa = itens.filter((o) => o.faixa === faixa && eAfiliado(o) && serve(o, aba))
  const nomes = aba === 'amigo' ? [...ESCOLHAS.ele[faixa], ...ESCOLHAS.ela[faixa]] : ESCOLHAS[aba][faixa]
  const posicao = (o: Oferta) => {
    const i = nomes.findIndex((n) => n.toLowerCase() === o.nome.toLowerCase())
    return i === -1 ? nomes.length : i
  }
  return [...daFaixa].sort((a, b) => posicao(a) - posicao(b)).slice(0, quanto)
}

function contagem(agora = new Date()) {
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const dias = Math.round((NATAL.getTime() - hoje.getTime()) / DIA)
  if (dias > 1) return `Faltam ${dias} dias pro Natal`
  if (dias === 1) return 'Amanhã é Natal'
  return null
}

/** Clique na vitrine: conta sem login (POST /eventos/clique). Não espera resposta. */
function contarClique(perfumeId: number, aba: Aba) {
  fetch(BASE + '/eventos/clique', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tipo: 'CLIQUE_LOJA', perfumeId, detalhe: `natal-${aba}` }),
    keepalive: true,
  }).catch(() => {})
}

function Cartao({ o, aba }: { o: Oferta; aba: Aba }) {
  return (
    <li>
      <a
        className={`vitrine-bf-card fundo-${o.familia.toLowerCase()}`}
        href={o.link} target="_blank" rel="noopener noreferrer sponsored"
        onClick={() => contarClique(o.id, aba)}
        aria-label={`${o.nome}, ${o.marca}, ${NOME_FAIXA[o.faixa].preco}. Ver no Mercado Livre, link de parceiro, abre em nova aba`}
      >
        <Frasco familia={o.familia} intensidade={o.intensidade} tamanho={40} />
        <strong>{o.nome}</strong>
        <small>{o.marca}</small>
        {FRASE[o.intensidade] && <small className="vitrine-bf-motivo">{FRASE[o.intensidade]}</small>}
        <span className="vitrine-bf-ver">Ver no Mercado Livre <Seta tamanho={14} /></span>
        <span className="vitrine-bf-parceiro">Link de parceiro</span>
      </a>
    </li>
  )
}

export default function Natal() {
  const [itens, setItens] = useState<Oferta[] | null>(null)
  const [erro, setErro] = useState(false)
  const [aba, setAba] = useState<Aba>('ele')
  const falta = contagem()

  useEffect(() => {
    document.title = 'Presente de perfume pro Natal · odri'
    fetch(BASE + '/loja/vitrine')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((lista: Oferta[]) => setItens(lista))
      .catch(() => setErro(true))
  }, [])

  const faixas = aba === 'amigo'
    ? [{ faixa: 'ATE_150' as FaixaPreco, lista: itens ? escolher(itens, 'amigo', 'ATE_150', NO_AMIGO) : [] }]
    : FAIXAS.map((faixa) => ({ faixa, lista: itens ? escolher(itens, aba, faixa, POR_FAIXA) : [] }))

  return (
    <>
      <header className="topo">
        <div className="topo-dentro">
          <Link to="/" aria-label="odri, início" className="topo-logo"><Logo /></Link>
          <Link to="/criar-conta" className="botao botao-escuro botao-pequeno topo-comecar">Começar grátis</Link>
        </div>
      </header>

      <main className="container container-estreito natal">
        <section className="vitrine-bf natal-vitrine" aria-labelledby="titulo-natal">
          <div className="vitrine-bf-topo">
            <span className="vitrine-bf-selo">{falta ? 'Natal' : 'Presente'}</span>
            {falta && <span className="vitrine-bf-conta">{falta}</span>}
          </div>
          <h1 id="titulo-natal" className="natal-titulo">Presente de perfume que dá pra usar no calor do Natal.</h1>
          <p className="vitrine-bf-sub">
            A odri separou por preço. Toque no perfume pra ver no Mercado Livre:
            prefira loja oficial ou vendedor com reputação verde.
          </p>

          <div className="vitrine-bf-abas" role="group" aria-label="Pra quem é o presente">
            {ABAS.map(([valor, nome]) => (
              <button key={valor} type="button" aria-pressed={aba === valor} onClick={() => setAba(valor)}>
                {nome}
              </button>
            ))}
          </div>

          {erro && <p className="vitrine-bf-sub">Não deu pra carregar agora. Tente de novo em 1 minuto.</p>}
          {!itens && !erro && <p className="vitrine-bf-sub" aria-live="polite">Separando os presentes…</p>}

          {itens && faixas.map(({ faixa, lista }) => lista.length > 0 && (
            <div key={faixa} className="natal-faixa">
              <h2>{aba === 'amigo' ? 'Até R$150' : NOME_FAIXA[faixa].preco.replace(/^./, (c) => c.toUpperCase())}</h2>
              <ul className="vitrine-bf-trilho">
                {lista.map((o) => <Cartao key={o.id} o={o} aba={aba} />)}
              </ul>
            </div>
          ))}

          <p className="vitrine-bf-aviso">Links de afiliado: a odri pode ganhar uma comissão, sem custo extra pra você.</p>
        </section>

        <section className="natal-chamada">
          <h2>Ganhou perfume? A odri diz qual usar em cada dia.</h2>
          <p>Você cadastra os perfumes que tem e ela escolhe o melhor pro clima e pra hora. Grátis.</p>
          <Link to="/criar-conta" className="botao botao-escuro">Criar conta grátis</Link>
        </section>
      </main>
    </>
  )
}
