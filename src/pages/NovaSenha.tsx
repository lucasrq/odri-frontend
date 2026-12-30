import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { linkDoEmail, supabase } from '../lib/supabase'
import { garantirCadastro } from '../lib/cadastro'
import { erroSenha, SENHA_MINIMA } from '../lib/senha'
import { Logo, Seta } from '../components/Icones'

/**
 * Tela "Criar nova senha": para onde o link do e-mail leva.
 * O link já deixa a pessoa logada; sem login (link vencido ou usado), pede outro.
 */
export default function NovaSenha() {
  const navegar = useNavigate()
  const [link, setLink] = useState<'conferindo' | 'ok' | 'vencido'>(linkDoEmail.comErro ? 'vencido' : 'conferindo')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [trocada, setTrocada] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (linkDoEmail.comErro) return
    supabase.auth.getSession().then(({ data }) => setLink(data.session ? 'ok' : 'vencido'))
  }, [])

  async function abrirApp() {
    setErro('')
    setSalvando(true)
    try {
      await garantirCadastro()
      navegar('/app', { replace: true })
    } catch {
      setSalvando(false)
      setErro('Sua senha foi trocada, mas não deu para abrir o app agora. Tente de novo.')
    }
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (trocada) return abrirApp() // a senha já foi: só falta abrir o app
    setErro('')
    if (senha.length < SENHA_MINIMA) return setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`)

    setSalvando(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) {
      setSalvando(false)
      if (error.message.toLowerCase().includes('session')) return setLink('vencido')
      return setErro(erroSenha(error.message))
    }
    setTrocada(true)
    await abrirApp()
  }

  if (link === 'conferindo') return <main className="conta" aria-busy="true" />

  if (link === 'vencido') {
    return (
      <main className="conta">
        <Link to="/" className="conta-logo" aria-label="odri, início"><Logo largura={88} /></Link>
        <div className="conta-cartao conta-enviado">
          <h1>Esse link não vale <span className="serif destaque">mais.</span></h1>
          <p className="texto-2">Ele já foi usado ou passou do tempo. Peça outro e use o e-mail mais recente.</p>
          <Link to="/esqueci-senha" className="botao botao-destaque botao-largo">Pedir outro link <Seta /></Link>
          <p className="conta-rodape"><Link to="/entrar">Voltar para Entrar</Link></p>
        </div>
      </main>
    )
  }

  return (
    <main className="conta">
      <Link to="/" className="conta-logo" aria-label="odri, início"><Logo largura={88} /></Link>

      <form className="conta-cartao" onSubmit={salvar} noValidate>
        <div className="conta-cabeca">
          <h1>Crie uma nova <span className="serif destaque">senha.</span></h1>
          <p className="texto-2">Depois de salvar, você já entra na odri.</p>
        </div>

        <label className="campo">
          <span>Nova senha</span>
          <div className="campo-senha">
            <input
              type={mostrarSenha ? 'text' : 'password'} autoComplete="new-password" required
              minLength={SENHA_MINIMA} disabled={trocada}
              value={senha} onChange={(e) => { setSenha(e.target.value); setErro('') }}
              placeholder={`Pelo menos ${SENHA_MINIMA} caracteres`} aria-invalid={!!erro && !trocada}
            />
            <button
              type="button" className="campo-mostrar"
              onClick={() => setMostrarSenha(!mostrarSenha)}
              aria-pressed={mostrarSenha}
            >
              {mostrarSenha ? 'Esconder' : 'Mostrar'}
            </button>
          </div>
        </label>

        {erro && <p className="conta-erro" role="alert">{erro}</p>}

        <button type="submit" className="botao botao-destaque botao-largo" disabled={salvando}>
          {salvando ? (trocada ? 'Abrindo…' : 'Salvando…') : <>{trocada ? 'Abrir o app' : 'Salvar e entrar'} <Seta /></>}
        </button>
      </form>
    </main>
  )
}
