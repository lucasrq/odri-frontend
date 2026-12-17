import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { guardarConvite } from '../lib/amigos'

/**
 * /convite/CODIGO: alguém mandou o link. Guarda o código neste aparelho e segue:
 * com login → aba Amigos (lá o convite é aceito); sem login → criar conta (e depois cai em Amigos).
 */
export default function Convite() {
  const { codigo } = useParams()
  const navegar = useNavigate()

  useEffect(() => {
    if (codigo) guardarConvite(codigo)
    supabase.auth.getSession().then(({ data }) =>
      navegar(data.session ? '/app/amigos' : '/criar-conta', { replace: true }))
  }, [codigo, navegar])

  return <main className="conta" />
}
