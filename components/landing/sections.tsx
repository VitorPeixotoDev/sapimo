import Image from "next/image";
import {
  BadgeCheck,
  BookOpen,
  BookOpenText,
  Brain,
  CalendarDays,
  CloudCheck,
  Compass,
  Eye,
  Globe,
  GripVertical,
  Heart,
  Library,
  MessageSquare,
  MessagesSquare,
  NotebookPen,
  PenLine,
  Pencil,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { OpenLoginButton } from "@/components/landing/login-provider";
import { focusRing, kicker, meta, uiLabel } from "@/components/landing/styles";

const cardBody = "font-landing-ui text-sm leading-5 text-landing-muted";

export function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden px-6 pt-8 pb-20 lg:px-12 md:pb-28">
      <div className="mx-auto flex max-w-6xl flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-landing-surface-high px-4 py-1.5 shadow-sm">
          {/* <Sparkles className="size-[17px] text-landing-terracotta" /> */}
          <span className={`${kicker} text-landing-muted`}>
            O hub definitivo da literatura independente
          </span>
        </div>
        <h1 className="font-landing-display mb-6 max-w-4xl text-[2rem] leading-10 font-normal tracking-tight text-landing-primary sm:text-[2.75rem] sm:leading-[3.5rem] sm:tracking-[-0.02em]">
          Tudo o que o autor e o leitor sempre quiseram.
          <br className="hidden sm:inline" />{" "}
          <span className="font-landing-display font-light italic">
            Em um único lugar.
          </span>
        </h1>
        <p className="font-landing-display mb-10 max-w-2xl text-[1.1875rem] leading-8 text-landing-muted">
          Do mapa mental da sua história até a criação do seu clube de leitores
          e loja própria. A Sapimo é a plataforma completa para planejar,
          escrever, publicar e monetizar sua literatura.
        </p>
        <div className="mb-16 flex flex-wrap items-center justify-center gap-4">
          <OpenLoginButton
            intent="start"
            className={`${uiLabel} ${focusRing} inline-flex items-center gap-2.5 rounded-full bg-landing-primary-container px-7 py-3 text-landing-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:bg-landing-primary hover:shadow-lg`}
          >
            <PenLine className="size-[18px]" />
            Começar a Escrever Grátis
          </OpenLoginButton>
          <a
            href="#ecossistema"
            className={`${uiLabel} ${focusRing} inline-flex items-center gap-2 rounded-full bg-landing-surface-high px-7 py-3 text-landing-ink shadow-sm transition-colors hover:bg-landing-surface-highest`}
          >
            <Compass className="size-[18px] text-landing-muted" />
            Explorar Comunidades & Obras
          </a>
        </div>
        <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-landing-surface-low text-left shadow-2xl">
          <div className="flex h-12 items-center justify-between bg-landing-surface-container px-5 text-landing-muted">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="inline-block size-3 rounded-full bg-landing-dot-rose" />
                <span className="inline-block size-3 rounded-full bg-landing-dot-sand" />
                <span className="inline-block size-3 rounded-full bg-landing-dot-sage" />
              </div>
              <div className={`${meta} flex items-center gap-2 font-semibold tracking-wider text-landing-primary`}>
                <BookOpen className="size-4" />
                Sapimo · Estúdio
              </div>
            </div>
            <div className={`${meta} hidden items-center gap-3 sm:flex`}>
              <span className="flex items-center gap-1 text-landing-secondary">
                <CloudCheck className="size-3.5" />
                Sincronizado na nuvem
              </span>
              <span className="text-landing-outline">•</span>
              <span className="rounded-full bg-landing-surface-high px-2.5 py-0.5 font-medium text-landing-primary">
                0 palavras hoje · Meta: 500/dia
              </span>
            </div>
            <span className="font-landing-ui flex size-6 items-center justify-center rounded-full bg-landing-primary-container text-[10px] text-landing-on-primary">
              VP
            </span>
          </div>
          <Shot
            src="/landing/estudio.png"
            alt="Sapimo Estúdio do Escritor, com texto e painel lateral"
            priority
            className="aspect-video"
          >
            <div className="absolute right-4 bottom-4 hidden items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 shadow-md backdrop-blur-md md:flex">
              <span className="size-2 animate-pulse rounded-full bg-landing-secondary" />
              <span className={`${meta} text-landing-primary`}>
                Modo Distração Zero ativo
              </span>
            </div>
          </Shot>
        </div>
      </div>
    </section>
  );
}

const stages: {
  icon: LucideIcon;
  tone: string;
  kicker: string;
  title: string;
  body: string;
}[] = [
    {
      icon: Brain,
      tone: "text-landing-terracotta",
      kicker: "01 · Concepção",
      title: "Trama & Personagens",
      body: "Painel de conexões, linha de atos narrativos e fichas detalhadas de cada elemento do seu mundo.",
    },
    {
      icon: NotebookPen,
      tone: "text-landing-secondary",
      kicker: "02 · Ritmo",
      title: "Escrita Focada",
      body: "Tipografia clássica, editor imersivo, métricas de cadência diária e salvamento contínuo em nuvem.",
    },
    {
      icon: Store,
      tone: "text-landing-primary",
      kicker: "03 · Autonomia",
      title: "Presença & Loja",
      body: "Sua página oficial personalizada, vitrine literária própria e venda direta sem atravessadores.",
    },
    {
      icon: Heart,
      tone: "text-landing-on-secondary",
      kicker: "04 · Sustento",
      title: "Clube & Monetização",
      body: "Comunidade engajada, leitores beta, capítulos em degustação e assinaturas recorrentes para seus fãs.",
    },
  ];

export function EcosystemSection() {
  return (
    <section id="ecossistema" className="w-full bg-landing-surface-low px-6 py-20 lg:px-12">
      <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="font-landing-display mb-2 text-7xl leading-none text-landing-terracotta opacity-40 select-none"
        >
          “
        </span>
        <blockquote className="font-landing-display -mt-4 mb-8 max-w-4xl text-[1.875rem] leading-[2.375rem] font-normal tracking-tight text-landing-primary md:text-[2.125rem] md:leading-[2.875rem]">
          Chega de alternar entre editores de texto, cadernos de anotações,
          gerenciadores de comunidade e plataformas de venda. A Sapimo unifica
          todo o ciclo de vida da sua obra.
        </blockquote>
        <p className={`${kicker} mb-16 text-landing-outline`}>
          Do primeiro parágrafo à prateleira dos seus leitores mais devotos
        </p>
        <div className="grid w-full grid-cols-1 gap-4 text-left md:grid-cols-4">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <article
                key={stage.title}
                className="group rounded-2xl bg-landing-surface p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className={`mb-5 grid size-10 place-items-center rounded-full bg-landing-surface-container transition-transform group-hover:scale-105 ${stage.tone}`}
                >
                  <Icon className="size-5" />
                </div>
                <span className={`${kicker} mb-1 block text-landing-outline`}>
                  {stage.kicker}
                </span>
                <h2 className="font-landing-display mb-2 text-lg leading-[26px] font-medium text-landing-primary">
                  {stage.title}
                </h2>
                <p className={`${cardBody} leading-relaxed`}>{stage.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const studioFeatures: { icon: LucideIcon; tone: string; title: string; body: string }[] =
  [
    {
      icon: BookOpen,
      tone: "text-landing-secondary",
      title: "Editor Distraction-Free",
      body: "Tipografia com proporções clássicas editoriais e foco absoluto nas suas frases, afastando qualquer ruído digital.",
    },
    {
      icon: Waypoints,
      tone: "text-landing-terracotta",
      title: "Mapa de Tramas (Mural do Detetive)",
      body: "Visualize conexões entre personagens, reviravoltas, pistas e cenários com cartões coloridos e linhas relacionais.",
    },
    {
      icon: GripVertical,
      tone: "text-landing-primary",
      title: "Estrutura Arraste e Solte",
      body: "Troque a ordem de atos, capítulos e cenas em tempo real na árvore lateral sem precisar recortar ou colar trechos.",
    },
    {
      icon: Search,
      tone: "text-landing-secondary",
      title: "Dicionário Analógico Integrado",
      body: "Descubra a palavra precisa por afinidade de ideias e campos conceituais sem interromper seu fluxo de escrita.",
    },
  ];

export function StudioSection() {
  return (
    <section id="estudio" className="w-full bg-landing-surface px-6 py-24 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          icon={Pencil}
          iconClass="text-landing-terracotta"
          label="Pilar I · Criação & Organização"
          title="O Estúdio do Escritor: da ideia à arquitetura da trama"
          aside="Liberdade para conectar fios narrativos em tela infinita, sem perder a leveza de um editor despoluído."
        />
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl bg-landing-surface-high p-2 shadow-xl">
              <div className="overflow-hidden rounded-xl bg-landing-surface shadow-inner">
                <div className={`${meta} flex flex-wrap items-center justify-between gap-2 bg-landing-surface-container px-4 py-2.5 text-landing-muted`}>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-landing-surface-highest px-2 py-0.5 font-medium text-landing-primary">
                      Trama
                    </span>
                    <span className="text-landing-outline">›</span>
                    <span className="font-medium text-landing-primary">
                      Errâncias Pitorescas · Mapa de Nós
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-landing-outline">
                    <Waypoints className="size-4" />
                    <span>Quadro Vivo</span>
                  </div>
                </div>
                <Shot
                  src="/landing/trama.png"
                  alt="Mapa de tramas da Sapimo, com diagrama de cenas e personagens"
                  className="aspect-[16/10]"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5">
            {studioFeatures.map((feature) => (
              <FeatureRow key={feature.title} {...feature} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const presenceCards: { icon: LucideIcon; tone: string; title: string; body: string }[] =
  [
    {
      icon: CalendarDays,
      tone: "text-landing-secondary",
      title: "Painel do Autor & Ritmo",
      body: "Gráfico de calor diário inspirado no estilo de produtividade com metas dinâmicas (500, 1.000 ou 2.000 palavras/dia) para solidificar sua rotina.",
    },
    {
      icon: Globe,
      tone: "text-landing-terracotta",
      title: "Site Próprio de Autor",
      body: "Tenha uma página pública requintada com biografia, catálogo de contos e romances, links para redes e lista de inscritos.",
    },
    {
      icon: ShoppingBag,
      tone: "text-landing-primary",
      title: "Loja Integrada & Gaveteiro",
      body: "Venda suas obras digitais ou impressas diretamente, guardando rascunhos trancados no gaveteiro seguro enquanto prepara novos lançamentos.",
    },
  ];

export function PresenceSection() {
  return (
    <section id="presenca" className="w-full bg-landing-surface-low px-6 py-24 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          icon={TrendingUp}
          iconClass="text-landing-secondary"
          label="Pilar II · Painel & Marca Pessoal"
          title="Sua Presença, seu ritmo & sua independência"
          aside="Acompanhe sua disciplina diária em calor de palavras e estabeleça sua chancela com site e loja sob medida."
        />
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {presenceCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.title} className="rounded-2xl bg-landing-surface p-7 shadow-sm">
                <div
                  className={`mb-5 grid size-12 place-items-center rounded-xl bg-landing-surface-container ${card.tone}`}
                >
                  <Icon className="size-6" />
                </div>
                <h3 className="font-landing-display mb-2 text-lg leading-[26px] font-medium text-landing-primary">
                  {card.title}
                </h3>
                <p className={`${cardBody} leading-relaxed`}>{card.body}</p>
              </article>
            );
          })}
        </div>
        <div className="overflow-hidden rounded-2xl bg-landing-surface-container p-2 shadow-xl md:p-3">
          <div className="overflow-hidden rounded-xl bg-landing-surface shadow-inner">
            <div className={`${meta} flex flex-wrap items-center justify-between gap-2 bg-landing-surface-high px-5 py-3`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-landing-primary">
                  Sapimo · Painel Geral
                </span>
                <span className="text-landing-outline">•</span>
                <span className="text-landing-muted">
                  Gaveteiro & Matriz de Palavras
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-landing-surface px-3 py-1 font-medium text-landing-primary shadow-sm max-sm:hidden">
                <span className="size-2 rounded-full bg-landing-secondary" />
                Ofensiva de Escrita Ativa
              </span>
            </div>
            <Shot
              src="/landing/painel.png"
              alt="Painel do autor com ritmo de palavras por dia e gaveteiro de originais"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

const communityCards: { icon: LucideIcon; tone: string; title: string; body: string }[] =
  [
    {
      icon: Eye,
      tone: "text-landing-terracotta",
      title: "Textos para Degustação",
      body: "Disponibilize os primeiros capítulos gratuitamente para atiçar a curiosidade e converter visitantes casuais em leitores assíduos.",
    },
    {
      icon: MessageSquare,
      tone: "text-landing-secondary",
      title: "Feedback Directo & Beta",
      body: "Receba observações pontuais de leitores beta e notas críticas de colegas autores na margem exata dos parágrafos.",
    },
    {
      icon: MessagesSquare,
      tone: "text-landing-primary",
      title: "Comunidades no Estilo Fórum",
      body: "Espaços de diálogo sem algoritmos predatórios para debater técnicas narrativas, leituras canônicas e mercado literário.",
    },
    {
      icon: BadgeCheck,
      tone: "text-landing-secondary",
      title: "Clube de Autor",
      body: "Ofereça assinaturas mensais com acessos antecipados, cartas íntimas de processo e contos inéditos aos seus apoiadores fiéis.",
    },
  ];

export function CommunitySection() {
  return (
    <section id="comunidade" className="w-full bg-landing-surface px-6 py-24 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <SectionIntro
          icon={BookOpenText}
          iconClass="text-landing-terracotta"
          label="Pilar III · Leitores, Fãs & Sustento"
          title="Comunidade, leituras imersivas & monetização justa"
          aside="Apresente suas obras em capas artesanais táteis e crie laços duradouros com leitores que valorizam sua voz."
        />
        <div className="mb-12 overflow-hidden rounded-2xl bg-landing-surface-container p-2 shadow-xl md:p-3">
          <div className="overflow-hidden rounded-xl bg-landing-surface shadow-inner">
            <div className={`${meta} flex flex-wrap items-center justify-between gap-2 bg-landing-surface-high px-5 py-3`}>
              <div className="flex items-center gap-2">
                <Library className="size-[17px] text-landing-secondary" />
                <span className="font-semibold text-landing-primary">
                  Estante & Afinidade Literária
                </span>
                <span className="text-landing-outline">·</span>
                <span className="text-landing-muted">Capas Táteis & Resenhas</span>
              </div>
              <span className="hidden text-landing-outline sm:inline">
                Exemplares com badge &apos;NOVO&apos;
              </span>
            </div>
            <Shot
              src="/landing/estante.png"
              alt="Estante de obras com capas florais, padrões artísticos e marcadores"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {communityCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-2xl bg-landing-surface-low p-6 transition-colors hover:bg-landing-surface-container"
              >
                <div
                  className={`mb-4 grid size-10 place-items-center rounded-full bg-landing-surface ${card.tone}`}
                >
                  <Icon className="size-5" />
                </div>
                <h3 className="font-landing-display mb-2 text-lg leading-[26px] font-medium text-landing-primary">
                  {card.title}
                </h3>
                <p className={`${cardBody} leading-relaxed`}>{card.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const voices = [
  {
    quote:
      "O Mapa de Tramas me salvou de um bloqueio de 7 meses. Consegui ver os nós da trama de forma espacial, como num mural físico de redação, sem perder a elegância da escrita.",
    initials: "VP",
    tone: "text-landing-primary",
    name: "Vítor Peixoto",
    role: "Autor de ‘Errâncias Pitorescas’",
  },
  {
    quote:
      "Ter o editor, o acompanhamento de palavras diárias e a minha própria lojinha de contos sob o mesmo teto mudou minha relação com a produção literária independente.",
    initials: "JM",
    tone: "text-landing-secondary",
    name: "Jep Mantovani",
    role: "Autor de ‘As Importâncias’",
  },
  {
    quote:
      "A sensação tátil das capas digitais e o silêncio da interface nos devolvem o respeito pelo tempo da leitura e pela densidade das palavras.",
    initials: "CL",
    tone: "text-landing-terracotta",
    name: "Clarice L. Rocha",
    role: "Ensaísta e Curadora Literária",
  },
];

export function VoicesSection() {
  return (
    <section className="w-full bg-landing-surface-low px-6 py-20 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <span className={`${kicker} mb-2 block text-landing-outline`}>
            Vozes da Nova Prosa
          </span>
          <h2 className="font-landing-display text-[1.875rem] leading-[2.375rem] font-normal text-landing-primary">
            Escrito por quem ama livros, para quem não vive sem eles
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {voices.map((voice) => (
            <figure
              key={voice.name}
              className="flex flex-col justify-between rounded-2xl bg-landing-surface p-7 shadow-sm"
            >
              <blockquote className="font-landing-display mb-6 text-base leading-[26px] text-landing-muted italic">
                “{voice.quote}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <span
                  className={`font-landing-display grid size-10 place-items-center rounded-full bg-landing-surface-container text-sm font-bold ${voice.tone}`}
                >
                  {voice.initials}
                </span>
                <span>
                  <span className="font-landing-ui block text-xs leading-4 font-bold tracking-wide text-landing-primary">
                    {voice.name}
                  </span>
                  <span className={`${meta} text-landing-outline`}>{voice.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClosingSection() {
  return (
    <section id="comecar" className="w-full bg-landing-surface px-6 py-24 lg:px-12">
      <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl bg-landing-surface-container p-8 text-center shadow-lg md:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-landing-secondary-container/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-landing-blush/30 blur-3xl"
        />
        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-6 grid size-12 place-items-center rounded-full bg-landing-surface text-landing-primary shadow-sm">
            <NotebookPen className="size-6" />
          </div>
          <h2 className="font-landing-display mb-4 max-w-2xl text-[1.875rem] leading-[2.375rem] font-normal tracking-tight text-landing-primary md:text-[2.375rem] md:leading-[2.875rem]">
            Escreva com método. Construa sua comunidade. Viva da sua arte.
          </h2>
          <p className="font-landing-display mb-10 max-w-xl text-[1.1875rem] leading-8 text-landing-muted">
            Junte-se à nova era da literatura independente. Do rascunho
            despretensioso à tiragem definitiva.
          </p>
          <OpenLoginButton
            intent="start"
            className={`${uiLabel} ${focusRing} mb-8 inline-flex items-center gap-2 rounded-full bg-landing-primary-container px-8 py-3.5 text-landing-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:bg-landing-primary hover:shadow-lg`}
          >
            <PenLine className="size-[19px]" />
            Criar Minha Conta na Sapimo
          </OpenLoginButton>
          <p className={`${meta} flex flex-wrap items-center justify-center gap-2 text-landing-muted`}>
            <span>Plano gratuito para começar</span>
            <span>·</span>
            <span>Sem cartão de crédito</span>
            <span>·</span>
            <span className="font-medium text-landing-secondary">
              Seus textos protegidos e seus para sempre
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

function SectionIntro({
  icon: Icon,
  iconClass,
  label,
  title,
  aside,
}: {
  icon: LucideIcon;
  iconClass: string;
  label: string;
  title: string;
  aside: string;
}) {
  return (
    <div className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <div className={`${kicker} mb-4 inline-flex items-center gap-2 rounded-full bg-landing-surface-container px-3 py-1 text-landing-muted`}>
          <Icon className={`size-[15px] ${iconClass}`} />
          {label}
        </div>
        <h2 className="font-landing-display text-[1.875rem] leading-[2.375rem] font-normal tracking-tight text-landing-primary md:text-[2.375rem] md:leading-[2.875rem]">
          {title}
        </h2>
      </div>
      <p className="font-landing-display max-w-sm text-base leading-[26px] text-landing-muted">
        {aside}
      </p>
    </div>
  );
}

function FeatureRow({
  icon: Icon,
  tone,
  title,
  body,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-2xl bg-landing-surface-low p-5 transition-colors hover:bg-landing-surface-container">
      <div className="flex items-start gap-4">
        <Icon className={`mt-0.5 size-[22px] ${tone}`} />
        <div>
          <h3 className="font-landing-display mb-1 text-lg leading-[26px] font-medium text-landing-primary">
            {title}
          </h3>
          <p className={cardBody}>{body}</p>
        </div>
      </div>
    </article>
  );
}

function Shot({
  src,
  alt,
  priority = false,
  className = "aspect-video",
  children,
}: {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative w-full overflow-hidden bg-landing-surface-dim ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(min-width: 1024px) 960px, 100vw"
        className="object-cover object-top select-none"
      />
      {children}
    </div>
  );
}
