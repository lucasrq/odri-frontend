import { FormEvent, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Logo, Seta } from '../components/Icones'

/**
 * Tela "Esqueci minha senha": pede o e-mail e o Supabase manda o link.
 * O link abre /nova-senha. Não dizemos se o e-mail tem conta ou não,
 * para ninguém descobrir quem é cliente.
 */
export default function EsqueciSenha() {
  const { state } = useLocation()
  const [email, setEmail] = useState<string>(state?.email ?? '') // o que já foi digitado em Entrar
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviadoPara, setEnviadoPara] = useState('')

  async function pedirLink(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (!email.trim()) return setErro('Preencha o e-mail.')

    setEnviando(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-senha`,
    })
    setEnviando(false)

    if (error) return setErro(traduzirErro(error.message))
    setEnviadoPara(email.trim())
  }

  if (enviadoPara) {
    return (
      <main className="conta">
        <Link to="/" className="conta-logo" aria-label="odri, início"><Logo largura={88} /></Link>
        <div className="conta-cartao conta-enviado" role="status">
          <h1>Veja seu <span className="serif destaque">e-mail.</span></h1>
          <p className="texto-2">
            Se <strong>{enviadoPara}</strong> tiver conta na odri, o link para criar a senha nova chega em alguns minutos.
          </p>
          <p className="conta-dica">Não chegou? Veja a caixa de spam ou promoções.</p>
          <button type="button" className="botao botao-contorno botao-largo" onClick={() => setEnviadoPara('')}>
            Usar outro e-mail
          </button>
          <p className="conta-rodape"><Link to="/entrar">Voltar para Entrar</Link></p>
        </div>
      </main>
    )
  }

  return (
    <main className="conta">
      <Link to="/" className="conta-logo" aria-label="odri, início"><Logo largura={88} /></Link>

      <form className="conta-cartao" onSubmit={pedirLink} noValidate>
        <div className="conta-cabeca">
          <h1>Esqueceu a <span className="serif destaque">senha?</span></h1>
          <p className="texto-2">Coloque seu e-mail e mandamos um link para criar outra.</p>
        </div>

        <label className="campo">
          <span>E-mail</span>
          <input
            type="email" autoComplete="email" inputMode="email" required
            value={email} onChange={(e) => { setEmail(e.target.value); setErro('') }}
            placeholder="voce@email.com" aria-invalid={!!erro}
          />
        </label>

        {erro && <p className="conta-erro" role="alert">{erro}</p>}

        <button type="submit" className="botao botao-destaque botao-largo" disabled={enviando}>
          {enviando ? 'Enviando…' : <>Mandar o link <Seta /></>}
        </button>

        <p className="conta-rodape">Lembrou? <Link to="/entrar">Entrar</Link></p>
      </form>
    </main>
  )
}

function traduzirErro(msg: string) {
  const m = msg.toLowerCase()
  if (m.includes('rate limit') || m.includes('security purposes')) {
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  }
  if (m.includes('invalid') || m.includes('validate email')) return 'Esse e-mail não parece válido.'
  return 'Não deu para mandar o link agora. Tente de novo em instantes.'
}
