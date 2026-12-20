import { Text, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { ui } from 'styles/theme/ui';

const text = messages({
  untilSunday: { en: 'until Sun', es: 'hasta dom', fr: 'jusqu’à dim', pt: 'até dom' },
  member: { en: 'MEMBER', es: 'MIEMBRO', fr: 'MEMBRE', pt: 'MEMBRO' },
  pass: { en: '★ pass', es: '★ pase', fr: '★ pass', pt: '★ passe' },
  aMember: { en: 'a member', es: 'un miembro', fr: 'un membre', pt: 'um membro' },
  who: { en: 'who? –', es: '¿quién? –', fr: 'qui ? –', pt: 'quem? –' },
  mia: { en: 'Mia', es: 'Mia', fr: 'Mia', pt: 'Mia' },
  byMia: { en: 'by Mia', es: 'de Mia', fr: 'par Mia', pt: 'por Mia' },
  yourCrew: { en: 'your crew', es: 'tu gente', fr: 'votre équipe', pt: 'sua turma' },
  max14Days: { en: 'MAX 14 DAYS', es: 'MÁX. 14 DÍAS', fr: '14 JOURS MAX', pt: 'MÁX. 14 DIAS' },
  endsByItselfShort: { en: 'ends by itself', es: 'termina sola', fr: 'se termine seule', pt: 'termina sozinha' },
  whyA: {
    en: 'Others need to know when a line is up,',
    es: 'Otros necesitan saber cuándo hay una línea montada,',
    fr: 'D’autres doivent savoir quand une ligne est montée,',
    pt: 'Outras pessoas precisam saber quando uma linha está montada,',
  },
  whyPilots: { en: 'pilots', es: 'los pilotos', fr: 'les pilotes', pt: 'os pilotos' },
  whyB: {
    en: 'among them. SlackMap passes it on:',
    es: 'entre ellos. SlackMap lo transmite:',
    fr: 'entre autres. SlackMap transmet l’info :',
    pt: 'entre elas. O SlackMap repassa:',
  },
  whyC: {
    en: 'you help keep slacklining safe without getting involved',
    es: 'ayudas a que el slackline sea seguro sin involucrarte',
    fr: 'vous aidez à garder la slackline sûre sans vous impliquer',
    pt: 'você ajuda a manter o slackline seguro sem se envolver',
  },
  activeA: { en: 'Activating says:', es: 'Activar dice:', fr: 'Activer signifie :', pt: 'Ativar diz:' },
  activeB: {
    en: 'this line or spot is rigged',
    es: 'esta línea o este spot está montado',
    fr: 'cette ligne ou ce spot est monté',
    pt: 'esta linha ou este spot está montado',
  },
  activeC: {
    en: ', from now or a day you pick, until the day you pick, a time if you like.',
    es: ', desde ahora o el día que elijas, hasta el día que elijas, con hora si quieres.',
    fr: ', dès maintenant ou le jour choisi, jusqu’au jour choisi, avec une heure si vous voulez.',
    pt: ', a partir de agora ou do dia que você escolher, até o dia que escolher, com horário se quiser.',
  },
  anonymousA: { en: 'Anonymous:', es: 'Anónimo:', fr: 'Anonyme :', pt: 'Anônimo:' },
  anonymousB: {
    en: 'SlackMap only learns that',
    es: 'SlackMap solo sabe que lo hizo',
    fr: 'SlackMap sait seulement que',
    pt: 'O SlackMap só fica sabendo que',
  },
  anonymousArticle: { en: 'a', es: 'un', fr: 'un', pt: 'um' },
  anonymousC: {
    en: 'member did it,',
    es: 'miembro,',
    fr: 'membre l’a fait,',
    pt: 'membro fez isso,',
  },
  anonymousNever: { en: 'never who', es: 'nunca quién', fr: 'jamais qui', pt: 'nunca quem' },
  anonymousAside: {
    en: 'People nearby may still guess who rigs there.',
    es: 'La gente de la zona aún puede adivinar quién monta ahí.',
    fr: 'Les gens du coin peuvent quand même deviner qui monte là.',
    pt: 'Quem está por perto ainda pode adivinhar quem monta ali.',
  },
  openA: {
    en: 'Don’t take our word for it: SlackMap is',
    es: 'No te fíes solo de nuestra palabra: SlackMap es',
    fr: 'Ne nous croyez pas sur parole : SlackMap est',
    pt: 'Não precisa acreditar só na gente: o SlackMap é',
  },
  openSource: { en: 'open source', es: 'código abierto', fr: 'open source', pt: 'código aberto' },
  openB: { en: 'and uses', es: 'y usa métodos', fr: 'et utilise des méthodes', pt: 'e usa métodos' },
  openStandard: {
    en: 'industry-standard',
    es: 'estándar de la industria',
    fr: 'standard de l’industrie',
    pt: 'padrão da indústria',
  },
  openC: {
    en: ' methods, so anyone can check how it works.',
    es: ', así que cualquiera puede comprobar cómo funciona.',
    fr: ', donc chacun peut vérifier comment il fonctionne.',
    pt: ', então qualquer pessoa pode conferir como funciona.',
  },
  seeCode: {
    en: 'See the code on GitHub',
    es: 'Ver el código en GitHub',
    fr: 'Voir le code sur GitHub',
    pt: 'Ver o código no GitHub',
  },
  namedA: { en: 'With my name:', es: 'Con mi nombre:', fr: 'Avec mon nom :', pt: 'Com meu nome:' },
  namedB: {
    en: 'your name shows on it while it’s active.',
    es: 'tu nombre aparece mientras esté activo.',
    fr: 'votre nom apparaît tant que c’est actif.',
    pt: 'seu nome aparece enquanto estiver ativo.',
  },
  linkA: {
    en: 'Either way you get a',
    es: 'En ambos casos recibes un',
    fr: 'Dans les deux cas, vous recevez un',
    pt: 'De qualquer forma, você recebe um',
  },
  manageLink: {
    en: 'manage link',
    es: 'enlace de gestión',
    fr: 'lien de gestion',
    pt: 'link de gerenciamento',
  },
  linkB: {
    en: ': whoever has it can extend or deactivate. Send it to your other phone or your crew.',
    es: ': quien lo tenga puede extender o desactivar. Envíalo a tu otro teléfono o a tu gente.',
    fr: ' : qui l’a peut prolonger ou désactiver. Envoyez-le à votre autre téléphone ou à votre équipe.',
    pt: ': quem tiver pode estender ou desativar. Envie para seu outro celular ou para sua turma.',
  },
  endA: { en: 'It', es: 'La activación', fr: 'L’activation', pt: 'A ativação' },
  endsByItself: { en: 'ends by itself', es: 'termina sola', fr: 'se termine d’elle-même', pt: 'termina sozinha' },
  endB: {
    en: 'at the end you picked, 14 days at most; SlackMap sends nothing.',
    es: 'al final que elegiste, 14 días como máximo; SlackMap no envía nada.',
    fr: 'à la fin choisie, 14 jours au plus ; SlackMap n’envoie rien.',
    pt: 'no fim que você escolheu, 14 dias no máximo; o SlackMap não envia nada.',
  },
});

// Drawn for the white pop-up.
const C = {
  blue: ui.blue,
  green: appColors.slackmapGreen,
  active: appColors.activeColor,
  red: appColors.lineStrokeColor,
  ink: ui.text,
  card: ui.fill,
  rock: '#C3CFDB',
  soft: '#5B6B7B',
  dim: '#9AA8B6',
};
const font = { fontFamily: 'Barlow, sans-serif', fontWeight: 800 } as const;

const Anchors = (p: { y: number; x1: number; x2: number; color: string }) => (
  <>
    <path d={`M${p.x1 - 10} ${p.y + 22} L${p.x1} ${p.y} L${p.x1 + 8} ${p.y + 22}Z`} fill={C.rock} />
    <path d={`M${p.x2 - 8} ${p.y + 22} L${p.x2} ${p.y} L${p.x2 + 10} ${p.y + 22}Z`} fill={C.rock} />
    <path
      d={`M${p.x1} ${p.y} Q${(p.x1 + p.x2) / 2} ${p.y + 6} ${p.x2} ${p.y}`}
      stroke={p.color}
      strokeWidth={3}
      fill="none"
      strokeLinecap="round"
    />
  </>
);

const Person = (p: { x: number; y: number; s?: number; fill?: string; shades?: boolean }) => (
  <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
    <circle cx={0} cy={-16} r={10} fill={p.fill ?? '#8FA9C2'} />
    <path d="M-15 12 Q-15 -4 0 -4 Q15 -4 15 12Z" fill={p.fill ?? '#8FA9C2'} />
    {p.shades && (
      <path d="M-11 -19 H11 V-16 Q11 -11 5 -11 Q1 -11 0 -15 Q-1 -11 -5 -11 Q-11 -11 -11 -16Z" fill="#0b121a" />
    )}
  </g>
);

const NameTag = (p: { x: number; y: number; text: string }) => (
  <g transform={`translate(${p.x} ${p.y})`}>
    <path d={`M0 0 H${p.text.length * 8 + 18} a6 6 0 0 1 6 6 V16 a6 6 0 0 1 -6 6 H0 L-9 11Z`} fill={C.green} />
    <circle cx={2} cy={11} r={2.5} fill={C.ink} />
    <text x={10} y={16} {...font} fontSize={13} fill={C.ink}>
      {p.text}
    </text>
  </g>
);

const Arrow = (p: { x: number; y: number; w: number }) => (
  <path
    d={`M${p.x} ${p.y} h${p.w} m-8 -7 l8 7 -8 7`}
    stroke={C.soft}
    strokeWidth={2.5}
    fill="none"
    strokeLinecap="round"
  />
);

const choiceBox = { viewBox: '0 0 150 92', width: '100%', style: { maxWidth: 150 }, 'aria-hidden': true } as const;

export const AnonymousDrawing = () => (
  <svg {...choiceBox}>
    <Anchors y={70} x1={18} x2={132} color={C.active} />
    <Person x={75} y={42} s={1.15} shades />
    <g transform="translate(104 8)">
      <rect width={26} height={24} rx={8} fill={C.blue} />
      <path d="M4 22 L2 30 L11 23Z" fill={C.blue} />
      <text x={13} y={18} textAnchor="middle" {...font} fontSize={16} fill="#fff">
        ?
      </text>
    </g>
  </svg>
);

export const NamedDrawing = () => (
  <svg {...choiceBox}>
    <Anchors y={70} x1={18} x2={132} color={C.active} />
    <Person x={60} y={42} s={1.15} />
    <NameTag x={88} y={22} text={text.mia} />
  </svg>
);

const SlideSvg = (p: { children: React.ReactNode }) => (
  <svg viewBox="0 0 300 130" width="100%" style={{ maxWidth: 330, display: 'block', margin: '0 auto' }} aria-hidden>
    {p.children}
  </svg>
);

const Plane = (p: { x: number; y: number }) => (
  <g transform={`translate(${p.x} ${p.y})`} fill={C.soft}>
    <path d="M0 8 L34 4 L40 0 L44 2 L40 8 L44 14 L40 16 L34 12 L0 8Z" />
    <path d="M18 7 L10 -6 L15 -6 L26 6Z M18 9 L10 22 L15 22 L26 10Z" />
  </g>
);

const Helicopter = (p: { x: number; y: number }) => (
  <g transform={`translate(${p.x} ${p.y})`} fill={C.soft}>
    <rect x={-2} y={0} width={36} height={3} rx={1.5} />
    <rect x={14} y={2} width={3} height={6} />
    <path d="M4 8 H24 Q32 8 32 15 Q32 22 24 22 H8 Q4 22 4 15Z" />
    <rect x={30} y={13} width={16} height={3} rx={1.5} />
    <path d="M8 24 H28" stroke={C.soft} strokeWidth={2} />
  </g>
);

const WhySlide = () => (
  <SlideSvg>
    <rect x={8} y={10} width={284} height={110} rx={14} fill={C.card} />
    <Anchors y={78} x1={26} x2={86} color={C.active} />
    <Person x={56} y={54} s={0.8} shades />
    <Arrow x={98} y={70} w={30} />
    <g transform="translate(136 46)">
      <rect width={52} height={48} rx={12} fill={C.blue} />
      <g fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round">
        <circle cx={26} cy={24} r={3} fill="#fff" />
        <path d="M19 17 a10 10 0 0 0 0 14 M33 17 a10 10 0 0 1 0 14" />
        <path d="M14 12 a17 17 0 0 0 0 24 M38 12 a17 17 0 0 1 0 24" />
      </g>
    </g>
    <Arrow x={196} y={70} w={30} />
    <Plane x={238} y={28} />
    <Helicopter x={236} y={64} />
    <text x={262} y={112} textAnchor="middle" {...font} fontSize={14} fill={C.soft}>
      …
    </text>
  </SlideSvg>
);

const ActiveSlide = () => (
  <SlideSvg>
    <rect x={8} y={10} width={284} height={110} rx={14} fill={C.card} />
    <g opacity={0.55}>
      <path d="M40 56 L108 74" stroke={C.red} strokeWidth={4} strokeLinecap="round" />
      <circle cx={40} cy={56} r={4} fill={C.red} />
      <circle cx={108} cy={74} r={4} fill={C.red} />
    </g>
    <Arrow x={122} y={66} w={22} />
    <path d="M160 56 L240 74" stroke={C.active} strokeWidth={10} strokeLinecap="round" opacity={0.4} />
    <path d="M160 56 L240 74" stroke={C.active} strokeWidth={4} strokeLinecap="round" />
    <circle cx={160} cy={56} r={5} fill={C.active} />
    <circle cx={240} cy={74} r={5} fill={C.active} />
    <g transform="translate(212 20)">
      <rect width={66} height={24} rx={12} fill={C.active} />
      <text x={33} y={17} textAnchor="middle" {...font} fontSize={12.5} fill={ui.onActive}>
        {text.untilSunday}
      </text>
    </g>
  </SlideSvg>
);

const AnonymousSlide = () => (
  <SlideSvg>
    <Person x={40} y={70} s={1.1} shades />
    <g transform="translate(18 92)">
      <rect width={44} height={28} rx={5} fill={C.rock} />
      <circle cx={12} cy={12} r={5} fill={C.dim} />
      <rect x={21} y={8} width={16} height={3} rx={1.5} fill={C.dim} />
      <rect x={21} y={15} width={12} height={3} rx={1.5} fill={C.dim} />
      <path d="M-3 -3 L47 31 M47 -3 L-3 31" stroke={C.red} strokeWidth={3.5} strokeLinecap="round" />
    </g>
    <path d="M78 60 h46" stroke={C.soft} strokeWidth={2.5} strokeDasharray="4 5" strokeLinecap="round" />
    <g transform="translate(96 40) rotate(-8)">
      <path d="M0 0 H54 V12 a6 6 0 0 0 0 12 V36 H0 V24 a6 6 0 0 0 0 -12Z" fill={C.green} />
      <text x={27} y={22} textAnchor="middle" {...font} fontSize={11} fill={C.ink}>
        {text.member}
      </text>
      <text x={27} y={32} textAnchor="middle" fontSize={9} fill={C.ink}>
        {text.pass}
      </text>
    </g>
    <Arrow x={156} y={60} w={46} />
    <g transform="translate(212 22)">
      <rect width={76} height={78} rx={14} fill={C.card} stroke={C.blue} strokeWidth={2} />
      <circle cx={20} cy={22} r={9} fill={C.blue} />
      <path d="M15 22 l4 4 7 -8" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <text x={34} y={26} fontFamily="Barlow, sans-serif" fontSize={11} fill={C.soft}>
        {text.aMember}
      </text>
      <circle cx={20} cy={52} r={9} fill={C.rock} />
      <text x={20} y={57} textAnchor="middle" {...font} fontSize={13} fill="#fff">
        ?
      </text>
      <text x={34} y={56} fontFamily="Barlow, sans-serif" fontSize={11} fill={C.soft}>
        {text.who}
      </text>
    </g>
  </SlideSvg>
);

const NamedSlide = () => (
  <SlideSvg>
    <rect x={8} y={10} width={284} height={110} rx={14} fill={C.card} />
    <Anchors y={50} x1={86} x2={250} color={C.active} />
    <Person x={150} y={62} s={1.1} />
    <NameTag x={184} y={34} text={text.byMia} />
  </SlideSvg>
);

const LinkSlide = () => (
  <SlideSvg>
    <g transform="translate(150 64)">
      <circle r={26} fill={C.blue} />
      <g fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round">
        <rect x={-17} y={-7} width={18} height={14} rx={7} />
        <rect x={-1} y={-7} width={18} height={14} rx={7} />
      </g>
    </g>
    <g stroke={C.soft} strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round">
      <path d="M120 54 L72 30" />
      <path d="M120 74 L72 98" />
      <path d="M180 64 L222 64" />
    </g>
    <g transform="translate(46 12)">
      <rect width={22} height={38} rx={5} fill={C.rock} stroke={C.soft} strokeWidth={1.5} />
    </g>
    <g transform="translate(32 84)">
      <rect width={44} height={28} rx={4} fill={C.rock} stroke={C.soft} strokeWidth={1.5} />
      <rect x={-6} y={28} width={56} height={5} rx={2} fill={C.soft} />
    </g>
    <Person x={240} y={76} s={0.75} />
    <Person x={262} y={72} s={0.8} fill="#A7BBCF" />
    <Person x={282} y={78} s={0.7} fill="#8FA9C2" />
    <text x={262} y={28} textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight={700} fontSize={12} fill={C.soft}>
      {text.yourCrew}
    </text>
  </SlideSvg>
);

const EndSlide = () => (
  <SlideSvg>
    <g transform="translate(34 18)">
      <rect width={88} height={92} rx={12} fill="#fff" />
      <rect width={88} height={24} rx={12} fill={C.active} />
      <rect y={12} width={88} height={12} fill={C.active} />
      <text x={44} y={17} textAnchor="middle" {...font} fontSize={12} fill={ui.onActive}>
        {text.max14Days}
      </text>
      <text x={44} y={70} textAnchor="middle" {...font} fontSize={38} fill={C.ink}>
        14
      </text>
    </g>
    <Arrow x={140} y={64} w={30} />
    <g opacity={0.4}>
      <path d="M190 58 L270 74" stroke={C.red} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 7" />
    </g>
    <text x={230} y={50} textAnchor="middle" fontFamily="Barlow, sans-serif" fontWeight={700} fontSize={12} fill={C.soft}>
      {text.endsByItselfShort}
    </text>
  </SlideSvg>
);

const OpenSourceSlide = () => (
  <SlideSvg>
    <rect x={8} y={10} width={284} height={110} rx={14} fill={C.card} />
    <g transform="translate(70 30)">
      <rect width={120} height={74} rx={10} fill={C.rock} />
      <text x={16} y={30} {...font} fontSize={18} fill={C.green}>
        {'</>'}
      </text>
      <rect x={16} y={42} width={70} height={5} rx={2.5} fill={C.dim} />
      <rect x={16} y={54} width={50} height={5} rx={2.5} fill={C.dim} />
    </g>
    <g transform="translate(176 70)">
      <circle r={22} fill="none" stroke={C.blue} strokeWidth={6} />
      <path d="M16 16 L34 34" stroke={C.blue} strokeWidth={8} strokeLinecap="round" />
    </g>
  </SlideSvg>
);

export const repositoryUrl = 'https://github.com/International-Slackline-Association/isa';

export const slides: {
  drawing: React.ReactNode;
  text: React.ReactNode;
  aside?: Text;
  link?: { href: string; label: Text };
}[] = [
  {
    drawing: <WhySlide />,
    text: (
      <>
        {text.whyA} <b>{text.whyPilots}</b> {text.whyB} <b>{text.whyC}</b>.
      </>
    ),
  },
  {
    drawing: <ActiveSlide />,
    text: (
      <>
        {text.activeA} <b>{text.activeB}</b>
        {text.activeC}
      </>
    ),
  },
  {
    drawing: <AnonymousSlide />,
    text: (
      <>
        <b>{text.anonymousA}</b> {text.anonymousB} <i>{text.anonymousArticle}</i> {text.anonymousC} <b>{text.anonymousNever}</b>.
      </>
    ),
    aside: text.anonymousAside,
  },
  {
    drawing: <OpenSourceSlide />,
    text: (
      <>
        {text.openA} <b>{text.openSource}</b> {text.openB} <b>{text.openStandard}</b>
        {text.openC}
      </>
    ),
    link: { href: repositoryUrl, label: text.seeCode },
  },
  {
    drawing: <NamedSlide />,
    text: (
      <>
        <b>{text.namedA}</b> {text.namedB}
      </>
    ),
  },
  {
    drawing: <LinkSlide />,
    text: (
      <>
        {text.linkA} <b>{text.manageLink}</b>
        {text.linkB}
      </>
    ),
  },
  {
    drawing: <EndSlide />,
    text: (
      <>
        {text.endA} <b>{text.endsByItself}</b> {text.endB}
      </>
    ),
  },
];
