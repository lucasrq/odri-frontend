import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Inicio from './pages/Inicio'
import { registrarVisita } from './lib/eventos'
import { linkDoEmail } from './lib/supabase'

// Telas do app carregam só quando abertas: a página inicial continua leve
// e não depende do Supabase para abrir.
const CriarConta = lazy(() => import('./pages/CriarConta'))
const Entrar = lazy(() => import('./pages/Entrar'))
const EsqueciSenha = lazy(() => import('./pages/EsqueciSenha'))
const NovaSenha = lazy(() => import('./pages/NovaSenha'))
const Painel = lazy(() => import('./pages/Painel'))
const Comecar = lazy(() => import('./pages/Comecar'))
const Privacidade = lazy(() => import('./pages/Privacidade'))
const Termos = lazy(() => import('./pages/Termos'))
const Natal = lazy(() => import('./pages/Natal'))
const Convite = lazy(() => import('./pages/Convite'))

/**
 * Telas do site: início, criar conta, entrar, recuperar a senha, começar, painel e política de privacidade.
 */
export default function App() {
  // Conta a visita (1 por sessão) e de onde veio: Instagram, TikTok, Google...
  useEffect(() => { registrarVisita() }, [])

  // O link de nova senha pedido pelo app do celular cai na página inicial: leva pra tela certa.
  // O hash vai junto porque é nele que está o acesso que o Supabase lê.
  const { pathname } = useLocation()
  const [levarParaNovaSenha] = useState(linkDoEmail.novaSenha && pathname !== '/nova-senha')
  const navegar = useNavigate()
  useEffect(() => {
    if (levarParaNovaSenha) navegar({ pathname: '/nova-senha', hash: window.location.hash }, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Suspense fallback={<main className="conta" />}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/criar-conta" element={<CriarConta />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/nova-senha" element={<NovaSenha />} />
        <Route path="/app" element={<Painel tela="hoje" />} />
        <Route path="/app/colecao" element={<Painel tela="colecao" />} />
        <Route path="/app/loja" element={<Painel tela="loja" />} />
        <Route path="/app/loja/:tipo" element={<Painel tela="loja" />} />
        <Route path="/app/seguindo" element={<Painel tela="seguindo" />} />
        <Route path="/app/u/:arroba" element={<Painel tela="seguindo" />} />
        <Route path="/app/conta" element={<Painel tela="conta" />} />
        {/* Link do perfil (bio): com login abre o perfil; sem login guarda e manda criar conta */}
        <Route path="/u/:arroba" element={<Convite />} />
        <Route path="/convite/:codigo" element={<Convite />} />
        <Route path="/app/admin" element={<Painel tela="admin" />} />
        <Route path="/app/comecar" element={<Comecar />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="/termos" element={<Termos />} />
        {/* Vitrine de Natal: pública, sem cadastro (link da bio de 12 a 24/12) */}
        <Route path="/natal" element={<Natal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
