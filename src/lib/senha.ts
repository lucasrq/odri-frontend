/** Regras e mensagens de senha usadas em Criar conta, Minha conta e Criar nova senha. */
export const SENHA_MINIMA = 8

/** Mensagens do Supabase ao trocar a senha vêm em inglês: aqui viram português. */
export function erroSenha(msg: string) {
  const m = msg.toLowerCase()
  if (m.includes('different from the old')) return 'A senha nova precisa ser diferente da atual.'
  if (m.includes('reauthentication') || m.includes('nonce')) {
    return 'Por segurança, saia e entre de novo antes de trocar a senha.'
  }
  if (m.includes('rate limit') || m.includes('security purposes')) {
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  }
  if (m.includes('password')) return 'Essa senha é fraca. Use letras e números.'
  return 'Não deu para trocar a senha agora. Tente de novo em instantes.'
}
