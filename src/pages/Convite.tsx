import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { guardarPerfil } from '../lib/amigos'

/**
 * /u/fulano: link do perfil de alguém (ex.: na bio do Instagram).
 * Com login -> abre o perfil no app; sem login -> guarda o @ e manda criar conta (depois cai no perfil).
 * /convite/CODIGO (links antigos de amigos) -> só abre a aba Seguindo.
 */
export default function Convite() {
  const { arroba } = useParams()
  const navegar = useNavigate()

  useEffect(() => {
    const limpo = arroba?.toLowerCase().replace(/[^a-z0-9._]/g, '')
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) return navegar(limpo ? `/app/u/${limpo}` : '/app/seguindo', { replace: true })
      if (limpo) guardarPerfil(limpo)
      navegar('/criar-conta', { replace: true })
    })
  }, [arroba, navegar])

  return <main className="conta" />
}
