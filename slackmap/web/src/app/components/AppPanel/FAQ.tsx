import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Box, Link, Typography } from '@mui/material';

import { Text, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';

const contact = 'slackmap@slacklineinternational.org';
const accountHost = 'account.slacklineinternational.org';

const text = messages({
  about: { en: 'About SlackMap', es: 'Sobre SlackMap', fr: 'À propos de SlackMap', pt: 'Sobre o SlackMap' },
  whatQ: {
    en: 'What is SlackMap?',
    es: '¿Qué es SlackMap?',
    fr: "Qu'est-ce que SlackMap ?",
    pt: 'O que é o SlackMap?',
  },
  whatA: {
    en: 'A free world map of slacklines, spots and access guides, documented by slackliners and run by the International Slackline Association (ISA).',
    es: 'Un mapa mundial gratuito de slacklines, spots y guías de acceso, documentado por slackliners y gestionado por la International Slackline Association (ISA).',
    fr: "Une carte mondiale gratuite des slacklines, spots et guides d'accès, documentée par des slackliners et gérée par l'International Slackline Association (ISA).",
    pt: 'Um mapa mundial gratuito de slacklines, spots e guias de acesso, documentado por slackliners e mantido pela International Slackline Association (ISA).',
  },
  differenceQ: {
    en: 'What is the difference between a line, a spot and an access guide?',
    es: '¿Cuál es la diferencia entre una línea, un spot y una guía de acceso?',
    fr: "Quelle est la différence entre une ligne, un spot et un guide d'accès ?",
    pt: 'Qual é a diferença entre uma linha, um spot e um guia de acesso?',
  },
  lines: { en: 'Lines', es: 'Las líneas', fr: 'Les lignes', pt: 'As linhas' },
  linesAre: {
    en: ' are single slacklines. ',
    es: ' son slacklines individuales. ',
    fr: ' sont des slacklines individuelles. ',
    pt: ' são slacklines individuais. ',
  },
  spots: { en: 'Spots', es: 'Los spots', fr: 'Les spots', pt: 'Os spots' },
  spotsAre: {
    en: ' are areas with several lines. ',
    es: ' son zonas con varias líneas. ',
    fr: ' sont des zones avec plusieurs lignes. ',
    pt: ' são áreas com várias linhas. ',
  },
  guides: { en: 'Access guides', es: 'Las guías de acceso', fr: "Les guides d'accès", pt: 'Os guias de acesso' },
  guidesAre: {
    en: ' tell you about access: parking, paths and restricted areas.',
    es: ' te informan sobre el acceso: estacionamiento, caminos y zonas restringidas.',
    fr: ' vous renseignent sur l’accès : parkings, chemins et zones interdites.',
    pt: ' informam sobre o acesso: estacionamento, trilhas e áreas restritas.',
  },
  whoQ: {
    en: 'Who is behind SlackMap?',
    es: '¿Quién está detrás de SlackMap?',
    fr: 'Qui est derrière SlackMap ?',
    pt: 'Quem está por trás do SlackMap?',
  },
  whoA: {
    en: 'Piotr Błaszczak started SlackMap in Poland. When maintaining it became too much, ISA took it over, and Can Sahin rebuilt it from scratch with simplicity first, so it stays easy to maintain. The groups data comes from Kimberly Weglin, Ryan Jenks and Grant Mercier. Today the ISA Nature and Access Commission decides on features and access conflicts; ISA funds it and volunteers from the community build it.',
    es: 'Piotr Błaszczak creó SlackMap en Polonia. Cuando mantenerlo se volvió demasiado, la ISA se hizo cargo, y Can Sahin lo reconstruyó desde cero priorizando la simplicidad, para que siga siendo fácil de mantener. Los datos de los grupos vienen de Kimberly Weglin, Ryan Jenks y Grant Mercier. Hoy la Comisión de Naturaleza y Acceso de la ISA decide sobre las funciones y los conflictos de acceso; la ISA lo financia y voluntarios de la comunidad lo desarrollan.',
    fr: "Piotr Błaszczak a créé SlackMap en Pologne. Quand sa maintenance est devenue trop lourde, l'ISA l'a repris, et Can Sahin l'a reconstruit de zéro en misant sur la simplicité, pour qu'il reste facile à maintenir. Les données des groupes viennent de Kimberly Weglin, Ryan Jenks et Grant Mercier. Aujourd'hui, la Commission Nature et Accès de l'ISA décide des fonctionnalités et des conflits d'accès ; l'ISA le finance et des bénévoles de la communauté le développent.",
    pt: 'Piotr Błaszczak criou o SlackMap na Polônia. Quando mantê-lo ficou pesado demais, a ISA assumiu, e Can Sahin o reconstruiu do zero com foco na simplicidade, para que continue fácil de manter. Os dados dos grupos vêm de Kimberly Weglin, Ryan Jenks e Grant Mercier. Hoje a Comissão de Natureza e Acesso da ISA decide sobre funcionalidades e conflitos de acesso; a ISA o financia e voluntários da comunidade o desenvolvem.',
  },
  adding: { en: 'Adding and editing', es: 'Agregar y editar', fr: 'Ajouter et modifier', pt: 'Adicionar e editar' },
  signInQ: {
    en: 'How do I sign in?',
    es: '¿Cómo inicio sesión?',
    fr: 'Comment me connecter ?',
    pt: 'Como faço para entrar?',
  },
  signInA: {
    en: 'With your ISA Account. No account yet? Create one at ',
    es: 'Con tu cuenta ISA. ¿Aún no tienes una? Créala en ',
    fr: "Avec votre compte ISA. Pas encore de compte ? Créez-en un sur ",
    pt: 'Com sua conta ISA. Ainda não tem uma? Crie em ',
  },
  addQ: {
    en: 'How do I add a line, spot or access guide?',
    es: '¿Cómo agrego una línea, un spot o una guía de acceso?',
    fr: "Comment ajouter une ligne, un spot ou un guide d'accès ?",
    pt: 'Como adiciono uma linha, um spot ou um guia de acesso?',
  },
  addA: {
    en: 'Sign in, then tap the + button at the bottom right of the map and pick what you want to add.',
    es: 'Inicia sesión, toca el botón + abajo a la derecha del mapa y elige lo que quieres agregar.',
    fr: 'Connectez-vous, puis touchez le bouton + en bas à droite de la carte et choisissez ce que vous voulez ajouter.',
    pt: 'Entre, toque no botão + no canto inferior direito do mapa e escolha o que deseja adicionar.',
  },
  changeQ: {
    en: 'How do I change or delete one?',
    es: '¿Cómo cambio o elimino uno?',
    fr: 'Comment en modifier ou en supprimer un ?',
    pt: 'Como altero ou excluo um?',
  },
  changeA: {
    en: 'Open it and use the menu in its corner: "Edit" or "Request to Edit", and "Delete". If it is not yours, the owner gets your request and decides.',
    es: 'Ábrelo y usa el menú de su esquina: "Editar" o "Solicitar edición", y "Eliminar". Si no es tuyo, el propietario recibe tu solicitud y decide.',
    fr: "Ouvrez-le et utilisez le menu dans son coin : « Modifier » ou « Demander à modifier », et « Supprimer ». S'il n'est pas à vous, le propriétaire reçoit votre demande et décide.",
    pt: 'Abra e use o menu no canto: "Editar" ou "Pedir para editar", e "Excluir". Se não for seu, o dono recebe seu pedido e decide.',
  },
  groupQ: {
    en: 'How do I add or update a slackline group?',
    es: '¿Cómo agrego o actualizo un grupo de slackline?',
    fr: 'Comment ajouter ou mettre à jour un groupe de slackline ?',
    pt: 'Como adiciono ou atualizo um grupo de slackline?',
  },
  groupA: {
    en: 'On the Communities map, tap + to add a group; to change one, open it and use "Request to Edit". Groups recognised by ISA are managed by ISA.',
    es: 'En el mapa de Comunidades, toca + para agregar un grupo; para cambiar uno, ábrelo y usa "Solicitar edición". Los grupos reconocidos por la ISA los gestiona la ISA.',
    fr: "Sur la carte Communautés, touchez + pour ajouter un groupe ; pour en modifier un, ouvrez-le et utilisez « Demander à modifier ». Les groupes reconnus par l'ISA sont gérés par l'ISA.",
    pt: 'No mapa de Comunidades, toque em + para adicionar um grupo; para alterar um, abra-o e use "Pedir para editar". Os grupos reconhecidos pela ISA são gerenciados pela ISA.',
  },
  yoursQ: {
    en: 'What happens to what I add?',
    es: '¿Qué pasa con lo que agrego?',
    fr: "Qu'advient-il de ce que j'ajoute ?",
    pt: 'O que acontece com o que eu adiciono?',
  },
  yoursA: {
    en: 'It stays yours. You give ISA a licence to show it and protect it from copying, as the ',
    es: 'Sigue siendo tuyo. Le das a la ISA una licencia para mostrarlo y protegerlo de copias, como dice el ',
    fr: "Cela reste à vous. Vous donnez à l'ISA une licence pour l'afficher et le protéger contre la copie, comme le prévoit l'",
    pt: 'Continua sendo seu. Você dá à ISA uma licença para exibi-lo e protegê-lo contra cópias, como diz o ',
  },
  agreement: {
    en: 'contributor agreement',
    es: 'acuerdo de colaborador',
    fr: 'accord de contribution',
    pt: 'acordo de colaborador',
  },
  says: { en: ' says.', es: '.', fr: '.', pt: '.' },
  copyQ: {
    en: 'Can I get a copy of what I added?',
    es: '¿Puedo obtener una copia de lo que agregué?',
    fr: "Puis-je obtenir une copie de ce que j'ai ajouté ?",
    pt: 'Posso receber uma cópia do que adicionei?',
  },
  copyA: { en: 'Yes, write to ', es: 'Sí, escribe a ', fr: 'Oui, écrivez à ', pt: 'Sim, escreva para ' },
  data: { en: 'Data and privacy', es: 'Datos y privacidad', fr: 'Données et confidentialité', pt: 'Dados e privacidade' },
  useQ: {
    en: 'Can I use SlackMap data in my app or website?',
    es: '¿Puedo usar los datos de SlackMap en mi app o sitio web?',
    fr: 'Puis-je utiliser les données de SlackMap dans mon appli ou mon site web ?',
    pt: 'Posso usar os dados do SlackMap no meu app ou site?',
  },
  useA: {
    en: 'Not without permission. Browsing, planning and sharing links are free; for anything else, see ',
    es: 'No sin permiso. Navegar, planificar y compartir enlaces es gratis; para todo lo demás, consulta ',
    fr: 'Pas sans autorisation. Consulter, planifier et partager des liens est gratuit ; pour tout le reste, voir ',
    pt: 'Não sem permissão. Navegar, planejar e compartilhar links é grátis; para todo o resto, veja ',
  },
  apiAccess: { en: 'API access', es: 'Acceso a la API', fr: "Accès à l'API", pt: 'Acesso à API' },
  andThe: { en: ' and the ', es: ' y las ', fr: ' et les ', pt: ' e os ' },
  termsOfUse: {
    en: 'terms of use',
    es: 'condiciones de uso',
    fr: "conditions d'utilisation",
    pt: 'termos de uso',
  },
  anonymousQ: {
    en: 'How does activating a line or spot anonymously work?',
    es: '¿Cómo funciona activar una línea o un spot de forma anónima?',
    fr: 'Comment fonctionne l’activation anonyme d’une ligne ou d’un spot ?',
    pt: 'Como funciona ativar uma linha ou um spot de forma anônima?',
  },
  anonymousA: {
    en: 'While you are signed in, your browser quietly gets a few anonymous passes. An anonymous activation uses one of them and never your account, so SlackMap only learns that a member activated it, never who. You get a manage link to extend or deactivate it, and you can share it with your crew. You can also activate with your name instead. SlackMap is open source and uses industry-standard methods: anyone can check how it works on ',
    es: 'Mientras tienes la sesión iniciada, tu navegador recibe discretamente algunos pases anónimos. Una activación anónima usa uno de ellos y nunca tu cuenta, así que SlackMap solo sabe que un miembro la activó, nunca quién. Recibes un enlace de gestión para extenderla o desactivarla, y puedes compartirlo con tu gente. También puedes activar con tu nombre. SlackMap es de código abierto y usa métodos estándar de la industria: cualquiera puede comprobar cómo funciona en ',
    fr: "Tant que vous êtes connecté, votre navigateur reçoit discrètement quelques pass anonymes. Une activation anonyme en utilise un et jamais votre compte : SlackMap sait seulement qu'un membre l'a activée, jamais qui. Vous recevez un lien de gestion pour la prolonger ou la désactiver, et vous pouvez le partager avec votre équipe. Vous pouvez aussi activer avec votre nom. SlackMap est open source et utilise des méthodes standard du secteur : chacun peut vérifier son fonctionnement sur ",
    pt: 'Enquanto você está conectado, seu navegador recebe discretamente alguns passes anônimos. Uma ativação anônima usa um deles e nunca sua conta, então o SlackMap só sabe que um membro ativou, nunca quem. Você recebe um link de gerenciamento para estender ou desativar, e pode compartilhá-lo com sua turma. Você também pode ativar com seu nome. O SlackMap é de código aberto e usa métodos padrão do setor: qualquer pessoa pode conferir como funciona no ',
  },
  github: { en: 'GitHub', es: 'GitHub', fr: 'GitHub', pt: 'GitHub' },
  humanQ: {
    en: 'Why do I sometimes see "Verify you are human"?',
    es: '¿Por qué a veces veo "Verifique que es un ser humano"?',
    fr: 'Pourquoi vois-je parfois « Vérifiez que vous êtes humain » ?',
    pt: 'Por que às vezes vejo "Confirme que é humano"?',
  },
  humanA: {
    en: 'SlackMap is free for people, not for automated copying, so we check that a real browser is loading the map. Most visitors never see it.',
    es: 'SlackMap es gratis para las personas, no para la copia automatizada, así que comprobamos que un navegador real está cargando el mapa. La mayoría de los visitantes nunca lo ve.',
    fr: "SlackMap est gratuit pour les personnes, pas pour la copie automatisée : nous vérifions donc qu'un vrai navigateur charge la carte. La plupart des visiteurs ne le voient jamais.",
    pt: 'O SlackMap é grátis para pessoas, não para cópia automatizada, então verificamos se um navegador real está carregando o mapa. A maioria dos visitantes nunca vê isso.',
  },
  help: { en: 'Help', es: 'Ayuda', fr: 'Aide', pt: 'Ajuda' },
  helpQ: {
    en: 'I am a developer or designer. How can I help?',
    es: 'Soy desarrollador o diseñador. ¿Cómo puedo ayudar?',
    fr: 'Je suis développeur ou designer. Comment puis-je aider ?',
    pt: 'Sou desenvolvedor ou designer. Como posso ajudar?',
  },
  openSource: {
    en: 'SlackMap is open source: ',
    es: 'SlackMap es de código abierto: ',
    fr: 'SlackMap est open source : ',
    pt: 'O SlackMap é de código aberto: ',
  },
  orWriteTo: { en: ', or write to ', es: ', o escribe a ', fr: ', ou écrivez à ', pt: ', ou escreva para ' },
});

const sections: { title: Text; items: { q: Text; a: React.ReactNode }[] }[] = [
  {
    title: text.about,
    items: [
      { q: text.whatQ, a: text.whatA },
      {
        q: text.differenceQ,
        a: (
          <>
            <b style={{ color: appColors.lineStrokeColor }}>{text.lines}</b>
            {text.linesAre}
            <b style={{ color: appColors.spotFillColor }}>{text.spots}</b>
            {text.spotsAre}
            <b style={{ color: appColors.guideFeaturesColor }}>{text.guides}</b>
            {text.guidesAre}
          </>
        ),
      },
      { q: text.whoQ, a: text.whoA },
    ],
  },
  {
    title: text.adding,
    items: [
      {
        q: text.signInQ,
        a: (
          <>
            {text.signInA}
            <Link href="https://account.slacklineinternational.org" target="_blank" rel="noreferrer">
              {accountHost}
            </Link>
            .
          </>
        ),
      },
      { q: text.addQ, a: text.addA },
      { q: text.changeQ, a: text.changeA },
      { q: text.groupQ, a: text.groupA },
      {
        q: text.yoursQ,
        a: (
          <>
            {text.yoursA}
            <Link href="/terms#contributor-agreement">{text.agreement}</Link>
            {text.says}
          </>
        ),
      },
      {
        q: text.copyQ,
        a: (
          <>
            {text.copyA}
            <Link href={`mailto:${contact}`}>{contact}</Link>.
          </>
        ),
      },
    ],
  },
  {
    title: text.data,
    items: [
      {
        q: text.useQ,
        a: (
          <>
            {text.useA}
            <Link href="/api-access">{text.apiAccess}</Link>
            {text.andThe}
            <Link href="/terms">{text.termsOfUse}</Link>.
          </>
        ),
      },
      {
        q: text.anonymousQ,
        a: (
          <>
            {text.anonymousA}
            <Link href="https://github.com/International-Slackline-Association/isa" target="_blank" rel="noreferrer">
              {text.github}
            </Link>
            .
          </>
        ),
      },
      { q: text.humanQ, a: text.humanA },
    ],
  },
  {
    title: text.help,
    items: [
      {
        q: text.helpQ,
        a: (
          <>
            {text.openSource}
            <Link
              href="https://github.com/International-Slackline-Association/isa"
              target="_blank"
              rel="noreferrer"
            >
              {text.github}
            </Link>
            {text.orWriteTo}
            <Link href={`mailto:${contact}`}>{contact}</Link>.
          </>
        ),
      },
    ],
  },
];

export const FAQ = () => (
  <Box sx={{ minWidth: { sm: 420 } }}>
    {sections.map((section) => (
      <Box key={section.title} sx={{ marginBottom: 2 }}>
        <Typography
          variant="subtitle2"
          component="h3"
          sx={{ color: 'text.primary', mb: 0.75 }}
        >
          {section.title}
        </Typography>
        {section.items.map((item) => (
          <Accordion
            key={item.q}
            disableGutters
            elevation={0}
            sx={{
              bgcolor: 'neutral.main',
              borderRadius: '12px',
              marginBottom: 0.75,
              '&:before': { display: 'none' },
              '&.MuiAccordion-rounded': { borderRadius: '12px' },
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {item.q}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" component="div" color="text.secondary">
                {item.a}
              </Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
    ))}
  </Box>
);
