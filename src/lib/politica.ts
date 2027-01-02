/**
 * Texto da Política de Privacidade (LGPD e Play Store), do site e do app.
 * O MESMO arquivo existe em frontend/src/lib e em app-mobile/src: mudou um, copie pro outro.
 * Parágrafo = texto; lista = vários textos entre [ ]. Dentro do texto: **negrito** e [nome](endereço).
 * Quando abrir o CNPJ, trocar o "Responsável" pelo nome da empresa.
 */
export type Secao = { id: string; titulo: string; blocos: (string | string[])[] }

const EMAIL = '[odri.app@gmail.com](mailto:odri.app@gmail.com)'

export const POLITICA_DATA = '1º de janeiro de 2027'

export const POLITICA: Secao[] = [
  {
    id: 'quem-somos', titulo: 'Quem somos', blocos: [
      'A odri escolhe, entre os perfumes que você já tem, o que combina com o clima, a hora do dia e a ocasião. Esta política vale pro site e pro aplicativo Android e explica como tratamos seus dados e quais escolhas você pode fazer.',
      `**Responsável pelos seus dados:** Lucas Rodrigues Roque da Silva (odri). Contato: ${EMAIL}.`,
    ],
  },
  {
    id: 'dados', titulo: 'Quais dados usamos e pra quê', blocos: [
      [
        '**Conta e acesso.** Nome, e-mail, identificador da conta e o registro de que você aceitou esta política, pra criar e cuidar do seu cadastro. A senha fica criptografada no Supabase: nem nós conseguimos ver. Se você entrar com o Google, recebemos os dados da conta que você autorizou, como nome e e-mail.',
        '**Sugestões.** Os perfumes que você adiciona, sua preferência, buscas, filtros, ocasiões e os perfumes que você sugere pro catálogo, pra montar sua coleção e escolher o perfume certo. No aplicativo, a lista “Quero ter” fica só no aparelho.',
        '**Uso da odri.** Registramos ações ligadas à conta, como ver a sugestão do dia, abrir o Plus, começar o teste, escolher uma ocasião, gerar um adesivo e clicar em uma loja. O registro pode ter o perfume e de onde veio o clique. Também contamos as visitas ao site. Serve pra saber o que funciona.',
        '**E-mails.** O e-mail da manhã só vai **se você ligar**, e dá pra desligar na Conta do site ou pelo link no próprio e-mail. Também mandamos e-mails da conta, como troca de senha, perfume sugerido que entrou no catálogo e Plus perto de acabar.',
        '**Atendimento.** Quando você fala com a gente, usamos seu contato e a mensagem pra responder. Nunca envie senha, código de acesso ou dados completos do cartão.',
      ],
      '**Não vendemos seus dados** e não mostramos propaganda de terceiros.',
    ],
  },
  {
    id: 'localizacao', titulo: 'Localização e avisos', blocos: [
      'Você pode escolher uma cidade na Conta. Nesse caso, guardamos o nome e as coordenadas da cidade.',
      'Se você permitir a localização, usamos a posição atual ou a última conhecida do aparelho, aproximada ou precisa conforme a sua permissão. Ela é enviada ao nosso servidor pra consultar o clima e sugerir o perfume. No servidor, guardamos só a última posição aproximada, de cerca de 1 km.',
      'O aplicativo só lê a localização enquanto está em uso. A última posição fica salva no aparelho, e os avisos e o widget podem usar essa posição salva com o aplicativo fechado. Tirar a permissão impede novas leituras, mas não apaga a posição salva: pra isso, limpe os dados da odri nas configurações do Android. Isso também encerra seu login no aparelho.',
      'Em **Conta → Notificações**, no aplicativo, você escolhe os períodos e os horários dos avisos. O Android pode pedir autorização pra alarmes na hora exata. A sugestão pode aparecer no widget e na tela de bloqueio, conforme as configurações do aparelho.',
    ],
  },
  {
    id: 'perfil', titulo: 'Quem pode ver seu perfil', blocos: [
      'Outras pessoas com conta na odri podem encontrar seu perfil e ver **nome, @, foto, coleção e quantos seguidores e seguindo você tem**. Guardamos quem você segue. Seu perfil também pode ser compartilhado por link. Seu e-mail e sua cidade não aparecem no perfil.',
      'A foto é opcional. Ela fica guardada no Supabase, em um endereço público, e você pode trocar ou remover na Conta. Se você compartilhar um adesivo ou perfil em outro aplicativo, ele recebe o conteúdo e segue a política dele.',
    ],
  },
  {
    id: 'servicos', titulo: 'Com quem compartilhamos', blocos: [
      [
        '**Supabase:** login, banco de dados e fotos.',
        '**Google:** só se você escolher entrar com ele.',
        '**Render e Vercel:** hospedam o servidor e o site.',
        '**Brevo:** envia os e-mails.',
        '**MET Norway:** recebe só a posição aproximada, sem nome nem e-mail, e devolve a previsão do tempo.',
        '**Mercado Pago:** processa o pagamento do Plus feito no site, no cartão ou no Pix. Os dados do cartão ficam só com eles. Nós guardamos o plano, o identificador, a situação da cobrança e até quando o Plus vale.',
        '**Google Play:** processa o pagamento do Plus assinado dentro do aplicativo. Os dados do cartão ficam só com o Google. Nós guardamos o recibo da compra e até quando o Plus vale.',
        '**Mercado Livre e Amazon:** quando você abre uma oferta, passa a navegar na loja, com as regras dela. A odri pode ganhar uma comissão, sem custo extra pra você.',
      ],
      'Esses serviços podem receber dados técnicos, como endereço IP e horário do acesso, e podem processar dados fora do Brasil. Também podemos fornecer dados a autoridades quando a lei ou uma ordem válida obrigar.',
    ],
  },
  {
    id: 'protecao', titulo: 'Proteção e por quanto tempo guardamos', blocos: [
      'A comunicação com a odri é feita por conexão segura (HTTPS), e as áreas da sua conta exigem login. O aparelho ou o navegador guarda seu login, suas preferências e cópias da sugestão, da coleção e do catálogo. Não usamos cookies de propaganda.',
      'Guardamos seu cadastro e sua coleção enquanto a conta existir. Quando você apaga a conta, os registros de uso e os perfumes que você sugeriu continuam, mas sem ligação com você. Dados de cobrança e de atendimento podem ser mantidos pelo prazo que a lei exigir ou enquanto forem necessários pra resolver um pedido ou uma disputa.',
      'Imagens salvas na galeria e cópias que outras pessoas compartilharam ficam fora do nosso controle.',
    ],
  },
  {
    id: 'excluir-conta', titulo: 'Como excluir sua conta da odri', blocos: [
      '**Pelo aplicativo ou pelo site:** abra a **Conta**, toque em **Apagar minha conta** (no site, **Apagar conta**) e confirme. É na hora e não tem volta. Apaga o cadastro, a coleção, a cidade, as preferências e quem você segue.',
      `**Sem acesso à conta:** escreva pra ${EMAIL} com o assunto “Excluir minha conta da odri” e diga o e-mail cadastrado. Podemos pedir uma confirmação de que a conta é sua.`,
      '**Foto de perfil:** remova a foto na Conta antes de apagar a conta. Se já apagou, peça a remoção por e-mail.',
      '**Assinatura do Plus:** se ela renova sozinha, cancele antes. Quem assinou no site cancela na Conta; quem assinou no aplicativo cancela no Google Play. Apagar a conta ou desinstalar o aplicativo não cancela a cobrança do Google Play.',
    ],
  },
  {
    id: 'direitos', titulo: 'Seus direitos (LGPD)', blocos: [
      'Usamos seus dados pra prestar o serviço que você pediu, cumprir a lei e melhorar a odri respeitando seus direitos. O que é opcional, como localização, avisos e e-mail da manhã, depende do seu consentimento, e você pode voltar atrás quando quiser.',
      'Você pode pedir confirmação, acesso, correção, cópia, portabilidade, anonimização, bloqueio ou exclusão dos seus dados, saber com quem eles foram compartilhados, se opor a um uso irregular e pedir revisão de decisões automáticas.',
      `É só escrever pra ${EMAIL}. Respondemos em até 15 dias. Se a resposta não resolver, você pode reclamar na Autoridade Nacional de Proteção de Dados (ANPD).`,
    ],
  },
  { id: 'idade', titulo: 'Idade', blocos: ['A odri é pra maiores de 13 anos.'] },
  {
    id: 'mudancas', titulo: 'Mudanças nesta política', blocos: [
      'Quando esta política mudar, publicamos a nova versão aqui, com a data nova. Se for algo importante, avisamos por e-mail ou no aplicativo.',
    ],
  },
]

export type Pedaco = { texto: string; negrito?: boolean; link?: string }
/** Separa **negrito** e [nome](endereço) do resto do texto. */
export function pedacos(texto: string): Pedaco[] {
  return texto.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((t) => {
    const link = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) return { texto: link[1], link: link[2] }
    return t.startsWith('**') ? { texto: t.slice(2, -2), negrito: true } : { texto: t }
  })
}
