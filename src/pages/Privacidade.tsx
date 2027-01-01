import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Logo } from '../components/Icones'
import { pedacos, POLITICA, POLITICA_DATA } from '../lib/politica'

function Texto({ children }: { children: string }) {
  return (
    <>
      {pedacos(children).map((p, i) =>
        p.link ? <a key={i} href={p.link}>{p.texto}</a> : p.negrito ? <b key={i}>{p.texto}</b> : p.texto)}
    </>
  )
}

/**
 * Política de Privacidade (LGPD). O texto fica em lib/politica.ts, igual ao do app.
 * /privacidade#excluir-conta é o link de exclusão de conta que a Play Store pede.
 */
export default function Privacidade() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <>
      <header className="topo">
        <div className="topo-dentro">
          <Link to="/" aria-label="odri, início" className="topo-logo"><Logo /></Link>
          <Link to="/" className="topo-entrar">Voltar ao início</Link>
        </div>
      </header>

      <main className="container container-estreito privacidade">
        <h1>Política de Privacidade</h1>
        <p className="privacidade-data">Última atualização: {POLITICA_DATA}.</p>

        {POLITICA.map((s) => (
          <section key={s.id}>
            <h2 id={s.id}>{s.titulo}</h2>
            {s.blocos.map((b, i) =>
              typeof b === 'string'
                ? <p key={i}><Texto>{b}</Texto></p>
                : <ul key={i}>{b.map((item) => <li key={item}><Texto>{item}</Texto></li>)}</ul>)}
          </section>
        ))}

        <p className="privacidade-voltar">
          <Link to="/" className="botao botao-contorno">Voltar ao início</Link>
        </p>
      </main>
    </>
  )
}
