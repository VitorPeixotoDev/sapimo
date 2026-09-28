import type {
  ProjectTemplate,
  TemplateDocumentNode,
  TemplateFolderNode,
  TemplateNode,
} from "@/lib/manuscript/types";

function documentNode(
  id: string,
  title: string,
  heading: string,
  lead: string,
): TemplateDocumentNode {
  return {
    id,
    type: "document",
    title,
    content: `<h1>${heading}</h1><p>${lead}</p>`,
  };
}

function folderNode(
  id: string,
  title: string,
  children: TemplateNode[],
): TemplateFolderNode {
  return { id, type: "folder", title, children };
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    template_id: "romance_3_acts",
    name: "Romance (3 Atos)",
    description:
      "Planejamento de fôlego longo. Ajuda o autor a não perder o ritmo na 'barriga' do livro.",
    nodes: [
      {
        id: "act_1",
        type: "folder",
        title: "Ato I: Apresentação",
        children: [
          {
            id: "doc_1",
            type: "document",
            title: "1. Mundo Comum",
            content:
              "<h1>Mundo Comum</h1><p>Apresente o protagonista, suas falhas e sua rotina antes da história começar...</p>",
          },
          {
            id: "doc_2",
            type: "document",
            title: "2. Incidente Incitante",
            content:
              "<h1>Incidente Incitante</h1><p>O evento irreversível que quebra a rotina do protagonista...</p>",
          },
          {
            id: "doc_3",
            type: "document",
            title: "3. Ponto de Virada",
            content:
              "<h1>Primeiro Ponto de Virada</h1><p>O protagonista aceita o desafio e entra no novo mundo...</p>",
          },
        ],
      },
      {
        id: "act_2",
        type: "folder",
        title: "Ato II: Confronto",
        children: [
          {
            id: "doc_4",
            type: "document",
            title: "4. Complicações",
            content:
              "<h1>Complicações Crescentes</h1><p>Inimigos, aliados e os primeiros testes...</p>",
          },
          {
            id: "doc_5",
            type: "document",
            title: "5. Ponto Médio",
            content:
              "<h1>Ponto Médio</h1><p>Uma grande revelação ou falsa vitória. As apostas sobem...</p>",
          },
          {
            id: "doc_6",
            type: "document",
            title: "6. Fundo do Poço",
            content:
              "<h1>Tudo Está Perdido</h1><p>O momento de maior desespero. O plano falha...</p>",
          },
        ],
      },
      {
        id: "act_3",
        type: "folder",
        title: "Ato III: Resolução",
        children: [
          {
            id: "doc_7",
            type: "document",
            title: "7. O Clímax",
            content:
              "<h1>Clímax</h1><p>A batalha final (física ou emocional) onde a lição é aplicada...</p>",
          },
          {
            id: "doc_8",
            type: "document",
            title: "8. Desfecho",
            content:
              "<h1>Desfecho</h1><p>A nova imagem final. Como o mundo e o protagonista mudaram...</p>",
          },
        ],
      },
    ],
  },
  {
    template_id: "short_story",
    name: "Conto Clássico",
    description:
      "Foco na economia de palavras em direção a um único efeito emocional.",
    nodes: [
      {
        id: "doc_1",
        type: "document",
        title: "1. Situação Inicial",
        content:
          "<h1>Situação Inicial</h1><p>Estabeleça o cenário e o personagem rapidamente...</p>",
      },
      {
        id: "doc_2",
        type: "document",
        title: "2. Evento Desestabilizador",
        content:
          "<h1>Evento Desestabilizador</h1><p>O gatilho que rompe o equilíbrio inicial...</p>",
      },
      {
        id: "doc_3",
        type: "document",
        title: "3. Complicação Única",
        content:
          "<h1>Complicação Única</h1><p>O conflito central se desenrola, escalando a tensão...</p>",
      },
      {
        id: "doc_4",
        type: "document",
        title: "4. Clímax",
        content:
          "<h1>Clímax</h1><p>O momento de maior tensão e revelação...</p>",
      },
      {
        id: "doc_5",
        type: "document",
        title: "5. Desfecho",
        content:
          "<h1>Desfecho</h1><p>A resolução, muitas vezes rápida, deixando um eco emocional no leitor...</p>",
      },
    ],
  },
  {
    template_id: "beat_sheet",
    name: "Roteiro (Beat Sheet)",
    description:
      "Baseado no modelo Save the Cat! 15 batidas essenciais para ritmo cinematográfico.",
    nodes: [
      {
        id: "folder_1",
        type: "folder",
        title: "Apresentação",
        children: [
          {
            id: "beat_1",
            type: "document",
            title: "1. Imagem Inicial",
            content:
              "<h1>Imagem Inicial</h1><p>Uma cena visual que dita o tom e mostra o status quo...</p>",
          },
          {
            id: "beat_2",
            type: "document",
            title: "2. Declaração do Tema",
            content:
              "<h1>Declaração do Tema</h1><p>Um personagem secundário diz algo que ressoa com a jornada do herói...</p>",
          },
          {
            id: "beat_3",
            type: "document",
            title: "3. Catálise",
            content:
              "<h1>Catálise</h1><p>O incidente incitante em roteiros...</p>",
          },
        ],
      },
      {
        id: "folder_2",
        type: "folder",
        title: "A Jornada",
        children: [
          {
            id: "beat_4",
            type: "document",
            title: "4. Debate",
            content: "<h1>Debate</h1><p>A hesitação. Devo ir ou não?</p>",
          },
          {
            id: "beat_5",
            type: "document",
            title: "5. Entrada no Ato II",
            content:
              "<h1>Entrada no Ato II</h1><p>A decisão final. Fim do mundo velho...</p>",
          },
          {
            id: "beat_6",
            type: "document",
            title: "6. História B",
            content:
              "<h1>História B</h1><p>A subtrama (geralmente amorosa ou de amizade) é introduzida...</p>",
          },
          {
            id: "beat_7",
            type: "document",
            title: "7. Ponto Médio",
            content:
              "<h1>Ponto Médio</h1><p>Falsa vitória ou falsa derrota...</p>",
          },
        ],
      },
      {
        id: "folder_3",
        type: "folder",
        title: "A Queda e a Ascensão",
        children: [
          {
            id: "beat_8",
            type: "document",
            title: "8. Tudo Está Perdido",
            content:
              "<h1>Tudo Está Perdido</h1><p>O momento da morte do ego (ou física)...</p>",
          },
          {
            id: "beat_9",
            type: "document",
            title: "9. Clímax",
            content:
              "<h1>Clímax</h1><p>A história A e B se encontram para a vitória...</p>",
          },
          {
            id: "beat_10",
            type: "document",
            title: "10. Imagem Final",
            content:
              "<h1>Imagem Final</h1><p>O oposto da Imagem Inicial, mostrando a transformação...</p>",
          },
        ],
      },
    ],
  },
  {
    template_id: "academic_imrad",
    name: "Tese / Ensaio",
    description:
      "Estrutura IMRAD clássica. Separa os dados brutos da argumentação.",
    nodes: [
      {
        id: "doc_1",
        type: "document",
        title: "Resumo (Abstract)",
        content:
          "<h1>Resumo</h1><p>Sintetize o problema, método e conclusões...</p>",
      },
      {
        id: "doc_2",
        type: "document",
        title: "1. Introdução",
        content:
          "<h1>Introdução</h1><p>Qual é o problema? Justificativa da pesquisa...</p>",
      },
      {
        id: "doc_3",
        type: "document",
        title: "2. Revisão Bibliográfica",
        content:
          "<h1>Revisão Bibliográfica</h1><p>Estado da arte e fundamentação teórica...</p>",
      },
      {
        id: "doc_4",
        type: "document",
        title: "3. Metodologia",
        content:
          "<h1>Metodologia</h1><p>Como o estudo foi conduzido? Instrumentos, amostra...</p>",
      },
      {
        id: "doc_5",
        type: "document",
        title: "4. Resultados",
        content:
          "<h1>Resultados</h1><p>Apresentação neutra dos dados coletados...</p>",
      },
      {
        id: "doc_6",
        type: "document",
        title: "5. Discussão",
        content:
          "<h1>Discussão</h1><p>Interpretação dos resultados cruzada com a bibliografia...</p>",
      },
      {
        id: "doc_7",
        type: "document",
        title: "6. Conclusão",
        content:
          "<h1>Conclusão</h1><p>Fechamento e limitações do estudo...</p>",
      },
      {
        id: "doc_8",
        type: "document",
        title: "Referências",
        content:
          "<h1>Referências</h1><p>Referências formatadas (ABNT/APA)...</p>",
      },
    ],
  },
  {
    template_id: "romance_hero_journey",
    name: "Jornada do Herói",
    description:
      "Focado em fantasia, sci-fi e épicos. Mapeia a transformação do protagonista diante do desconhecido.",
    nodes: [
      folderNode("act_1", "Ato I: Partida", [
        documentNode(
          "doc_1",
          "1. Mundo Comum",
          "Mundo Comum",
          "Mostre a rotina do protagonista antes de qualquer chamado...",
        ),
        documentNode(
          "doc_2",
          "2. Chamado",
          "Chamado",
          "Algo interrompe a vida comum e pede uma resposta...",
        ),
        documentNode(
          "doc_3",
          "3. Recusa",
          "Recusa",
          "O protagonista hesita, teme ou rejeita o chamado...",
        ),
        documentNode(
          "doc_4",
          "4. Mentor",
          "Mentor",
          "Alguém ou algo entrega um conselho, um dom ou uma direção...",
        ),
        documentNode(
          "doc_5",
          "5. Limiar",
          "Limiar",
          "O protagonista cruza para o mundo desconhecido e não volta atrás...",
        ),
      ]),
      folderNode("act_2", "Ato II: Iniciação", [
        documentNode(
          "doc_6",
          "6. Testes e Aliados",
          "Testes e Aliados",
          "Provas, inimigos e alianças no novo mundo...",
        ),
        documentNode(
          "doc_7",
          "7. Caverna Secreta",
          "Caverna Secreta",
          "A aproximação do maior perigo, o lugar que o herói mais teme...",
        ),
        documentNode(
          "doc_8",
          "8. Provação",
          "Provação",
          "O confronto central. O protagonista é transformado ou quase destruído...",
        ),
        documentNode(
          "doc_9",
          "9. Recompensa",
          "Recompensa",
          "O que se conquista depois da provação: um objeto, uma verdade, uma aliança...",
        ),
      ]),
      folderNode("act_3", "Ato III: Retorno", [
        documentNode(
          "doc_10",
          "10. Caminho de Volta",
          "Caminho de Volta",
          "A decisão de regressar, ainda com o perigo no encalço...",
        ),
        documentNode(
          "doc_11",
          "11. Ressurreição",
          "Ressurreição",
          "A última prova. O protagonista aplica o que aprendeu ou se perde...",
        ),
        documentNode(
          "doc_12",
          "12. Elixir",
          "Elixir",
          "O que volta com ele para o mundo comum e muda quem ficou...",
        ),
      ]),
    ],
  },
  {
    template_id: "romance_romantic_beat",
    name: "Romance Romântico / Beat",
    description:
      "Voltado para romance comercial, dark romance e comédia romântica. O motor é a evolução emocional do casal.",
    nodes: [
      folderNode("phase_1", "Fase 1: O Encontro", [
        documentNode(
          "doc_1",
          "1. Vida Isolada",
          "Vida Isolada",
          "Cada pessoa na própria rotina, com a falta que ainda não tem nome...",
        ),
        documentNode(
          "doc_2",
          "2. O Encontro",
          "O Encontro",
          "O meet-cute. O primeiro contato que desloca os dois...",
        ),
        documentNode(
          "doc_3",
          "3. Incompatibilidade",
          "Incompatibilidade",
          "O atrito inicial: valores, mundos ou feridas que não combinam...",
        ),
      ]),
      folderNode("phase_2", "Fase 2: A Aproximação", [
        documentNode(
          "doc_4",
          "4. Proximidade",
          "Proximidade",
          "Circunstâncias que obrigam os dois a conviver...",
        ),
        documentNode(
          "doc_5",
          "5. Primeira Faísca",
          "Primeira Faísca",
          "O momento em que o interesse deixa de ser só conflito...",
        ),
        documentNode(
          "doc_6",
          "6. Vulnerabilidade",
          "Vulnerabilidade",
          "Um dos dois (ou ambos) mostra o que costuma esconder...",
        ),
        documentNode(
          "doc_7",
          "7. A Grande Briga",
          "A Grande Briga",
          "A ruptura. O medo, o segredo ou o orgulho separa o casal...",
        ),
      ]),
      folderNode("phase_3", "Fase 3: A União", [
        documentNode(
          "doc_8",
          "8. O Grande Gesto",
          "O Grande Gesto",
          "Alguém muda de verdade e age para reconquistar o outro...",
        ),
        documentNode(
          "doc_9",
          "9. União Final",
          "União Final",
          "A escolha mútua. Como os dois ficam depois de se escolherem...",
        ),
      ]),
    ],
  },
  {
    template_id: "romance_suspense_4_acts",
    name: "Suspense / 4 Atos",
    description:
      "Ideal para thrillers e policiais. Divide o ato longo do meio para manter reviravoltas constantes.",
    nodes: [
      folderNode("act_1", "Ato 1: Introdução", [
        documentNode(
          "doc_1",
          "1. Crime / Mistério",
          "Crime / Mistério",
          "Apresente o mundo e o crime, o sumiço ou a ameaça que abre a história...",
        ),
      ]),
      folderNode("act_2a", "Ato 2A: Reação", [
        documentNode(
          "doc_2",
          "2. Defensiva",
          "Reação Defensiva",
          "O protagonista reage, foge ou tenta entender o que aconteceu...",
        ),
      ]),
      folderNode("act_2b", "Ato 2B: Ação", [
        documentNode(
          "doc_3",
          "3. Investigação Ativa",
          "Investigação Ativa",
          "A investigação passa a atacar. Pistas, aliados e o primeiro twist...",
        ),
      ]),
      folderNode("act_3", "Ato 3: Revelação", [
        documentNode(
          "doc_4",
          "4. Clímax",
          "Revelação e Clímax",
          "A verdade aparece e o confronto final decide quem sai vivo...",
        ),
      ]),
    ],
  },
  {
    template_id: "screenplay_eight_sequences",
    name: "8 Sequências",
    description:
      "Herança do cinema clássico. Útil para longa-metragem e episódios, em blocos de cerca de 12 a 15 páginas.",
    nodes: [
      folderNode("seq_1", "Sequência 1: Introdução", [
        documentNode(
          "doc_1",
          "1. Introdução",
          "Introdução",
          "O status quo, o tom e quem acompanha a câmera...",
        ),
      ]),
      folderNode("seq_2", "Sequência 2: Dificuldade", [
        documentNode(
          "doc_2",
          "2. Dificuldade",
          "Dificuldade",
          "O problema se instala e a vida anterior deixa de funcionar...",
        ),
      ]),
      folderNode("seq_3", "Sequência 3: Virada", [
        documentNode(
          "doc_3",
          "3. Virada",
          "Virada",
          "A decisão que empurra a história para o segundo movimento...",
        ),
      ]),
      folderNode("seq_4", "Sequência 4: Ponto Médio", [
        documentNode(
          "doc_4",
          "4. Ponto Médio",
          "Ponto Médio",
          "Uma revelação ou inversão que muda o que está em jogo...",
        ),
      ]),
      folderNode("seq_5", "Sequência 5: Escalada", [
        documentNode(
          "doc_5",
          "5. Escalada",
          "Escalada",
          "As consequências crescem e as opções diminuem...",
        ),
      ]),
      folderNode("seq_6", "Sequência 6: Crise", [
        documentNode(
          "doc_6",
          "6. Crise",
          "Crise",
          "O plano desaba. O que parecia possível deixa de ser...",
        ),
      ]),
      folderNode("seq_7", "Sequência 7: Clímax", [
        documentNode(
          "doc_7",
          "7. Clímax",
          "Clímax",
          "O confronto final, em ação visível...",
        ),
      ]),
      folderNode("seq_8", "Sequência 8: Resolução", [
        documentNode(
          "doc_8",
          "8. Resolução",
          "Resolução",
          "O novo equilíbrio e a imagem que fecha o filme...",
        ),
      ]),
    ],
  },
  {
    template_id: "screenplay_dan_harmon",
    name: "Círculo de Dan Harmon",
    description:
      "Estrutura circular de oito passos. Ideal para animação, séries cômicas e curtas.",
    nodes: [
      documentNode(
        "doc_1",
        "1. Você",
        "Você",
        "Quem é a pessoa nesta zona de conforto...",
      ),
      documentNode(
        "doc_2",
        "2. Necessidade",
        "Necessidade",
        "O que falta, mesmo que ela ainda não admita...",
      ),
      documentNode(
        "doc_3",
        "3. Ir",
        "Ir",
        "A travessia para um lugar desconhecido...",
      ),
      documentNode(
        "doc_4",
        "4. Procurar",
        "Procurar",
        "A adaptação: tentativas, erros e o custo de estar ali...",
      ),
      documentNode(
        "doc_5",
        "5. Encontrar",
        "Encontrar",
        "O que se buscava aparece, nem sempre como se esperava...",
      ),
      documentNode(
        "doc_6",
        "6. Tomar",
        "Tomar",
        "Pagar o preço para ficar com isso...",
      ),
      documentNode(
        "doc_7",
        "7. Retornar",
        "Retornar",
        "A volta ao mundo de onde saiu, já diferente...",
      ),
      documentNode(
        "doc_8",
        "8. Mudar",
        "Mudar",
        "O que essa pessoa é agora, de volta ao ponto de partida...",
      ),
    ],
  },
  {
    template_id: "academic_monograph",
    name: "Monografia / Humanas",
    description:
      "Estrutura temático-argumentativa. Ideal para filosofia, história, ciências sociais e letras.",
    nodes: [
      documentNode(
        "doc_1",
        "Introdução",
        "Introdução",
        "O problema, o recorte e o que o trabalho pretende sustentar...",
      ),
      documentNode(
        "doc_2",
        "Cap. 1: Marco Teórico",
        "Marco Teórico",
        "Os conceitos e autores que sustentam a leitura...",
      ),
      documentNode(
        "doc_3",
        "Cap. 2: Análise do Objeto A",
        "Análise do Objeto A",
        "A primeira aproximação do objeto, ainda perto do marco...",
      ),
      documentNode(
        "doc_4",
        "Cap. 3: Análise Crítica",
        "Análise Crítica",
        "O segundo movimento: tensão, contraste ou objeto B...",
      ),
      documentNode(
        "doc_5",
        "Considerações Finais",
        "Considerações Finais",
        "O que a análise permite afirmar, e o que fica em aberto...",
      ),
      documentNode(
        "doc_6",
        "Referências",
        "Referências",
        "Referências formatadas (ABNT/APA)...",
      ),
    ],
  },
  {
    template_id: "academic_pop_essay",
    name: "Ensaio / Não-Ficção Pop",
    description:
      "Estilo bestseller. Para livros de negócios, autoajuda, desenvolvimento pessoal e biografia.",
    nodes: [
      documentNode(
        "doc_1",
        "Parte 1: O Problema",
        "O Problema",
        "O mundo errado. O que não funciona e por que o leitor se reconhece nisso...",
      ),
      documentNode(
        "doc_2",
        "Parte 2: O Diagnóstico",
        "O Diagnóstico",
        "A causa por trás do sintoma. O que a maioria entende ao contrário...",
      ),
      documentNode(
        "doc_3",
        "Parte 3: A Solução",
        "A Solução",
        "O método, o caminho ou a prática que responde ao diagnóstico...",
      ),
      documentNode(
        "doc_4",
        "Parte 4: Visão de Futuro",
        "Visão de Futuro",
        "Como a vida, o trabalho ou a história ficam se a ideia pegar...",
      ),
    ],
  },
  {
    template_id: "chronicle_observational",
    name: "Crônica Cotidiana / Observacional",
    description:
      "Texto curto inspirado no dia a dia. Equilibra linguagem coloquial com olhar poético ou crítico.",
    nodes: [
      documentNode(
        "doc_1",
        "1. O Flagrante",
        "O Flagrante",
        "Uma cena comum, vista de perto, como se você estivesse ali...",
      ),
      documentNode(
        "doc_2",
        "2. A Reflexão",
        "A Reflexão",
        "A digressão. O que essa cena puxa de memória, ideia ou incômodo...",
      ),
      documentNode(
        "doc_3",
        "3. O Detalhe Inusitado",
        "O Detalhe Inusitado",
        "Um pormenor que desloca o olhar e evita o lugar-comum...",
      ),
      documentNode(
        "doc_4",
        "4. O Fechamento",
        "O Fechamento",
        "Uma frase poética ou irônica que devolve a cena, já transformada...",
      ),
    ],
  },
  {
    template_id: "chronicle_opinion",
    name: "Crônica Jornalística / Opinião",
    description:
      "Para imprensa, portais e newsletters. Comenta um fato atual sob perspectiva pessoal.",
    nodes: [
      documentNode(
        "doc_1",
        "1. O Fato",
        "O Fato",
        "A notícia de gancho, dita com clareza e sem se alongar...",
      ),
      documentNode(
        "doc_2",
        "2. Contextualização",
        "Contextualização",
        "O chão histórico ou social em que esse fato se apoia...",
      ),
      documentNode(
        "doc_3",
        "3. Argumentação",
        "Argumentação",
        "O tom pessoal. O que você pensa, sem fingir neutralidade...",
      ),
      documentNode(
        "doc_4",
        "4. Conclusão Provocativa",
        "Conclusão Provocativa",
        "Um fecho que deixa a pergunta aberta para quem lê...",
      ),
    ],
  },
  {
    template_id: "poetry_collection",
    name: "Coletânea de Poemas / Livro Poético",
    description:
      "Reúne poemas soltos num livro coeso, dividido por eixos temáticos.",
    nodes: [
      folderNode("section_1", "Seção 1: Célula Inicial", [
        documentNode(
          "doc_1",
          "Tema A",
          "Tema A",
          "O primeiro eixo. Os poemas que abrem o livro e instalam o clima...",
        ),
      ]),
      folderNode("section_2", "Seção 2: Desenvolvimento", [
        documentNode(
          "doc_2",
          "Tema B",
          "Tema B",
          "O conflito ou a variação. Onde o tom do início se complica...",
        ),
      ]),
      folderNode("section_3", "Seção 3: A Catarse", [
        documentNode(
          "doc_3",
          "Tema C",
          "Tema C",
          "A descarga. Os poemas que resolvem, ou recusam resolver, o arco...",
        ),
      ]),
      folderNode("section_4", "Apêndice: Notas", [
        documentNode(
          "doc_4",
          "Notas / Posfácio",
          "Notas / Posfácio",
          "Notas de leitura, dedicatórias ou um posfácio curto...",
        ),
      ]),
    ],
  },
  {
    template_id: "poetry_long",
    name: "Poema Único / Longo",
    description:
      "Um único poema de longo fôlego, poema em prosa ou narrativa poética encadeada.",
    nodes: [
      documentNode(
        "doc_1",
        "Canto I: Abertura",
        "Canto I",
        "A abertura e a invocação. O mote que o poema vai carregar...",
      ),
      documentNode(
        "doc_2",
        "Canto II: Desenvolvimento",
        "Canto II",
        "O desenvolvimento do mote. Imagens que avançam sem recomeçar...",
      ),
      documentNode(
        "doc_3",
        "Canto III: Clímax Lírico",
        "Canto III",
        "O clímax lírico e a rima, ou o silêncio, que fecha o poema...",
      ),
    ],
  },
];

export type TemplateStyle = {
  id: string;
  name: string;
  description: string;
  templateIds: string[];
};

export const TEMPLATE_STYLES: TemplateStyle[] = [
  {
    id: "romance",
    name: "Romance",
    description:
      "Fôlego longo. A história se organiza em atos e sustenta a tensão até o desfecho.",
    templateIds: [
      "romance_3_acts",
      "romance_hero_journey",
      "romance_romantic_beat",
      "romance_suspense_4_acts",
    ],
  },
  {
    id: "short_story",
    name: "Conto",
    description:
      "Unidade de efeito emocional rápido, com poucos personagens e economia de palavras.",
    templateIds: ["short_story"],
  },
  {
    id: "screenplay",
    name: "Roteiro",
    description:
      "Ritmo de cena para cinema, televisão ou curta, com batidas que organizam o pacing.",
    templateIds: [
      "beat_sheet",
      "screenplay_eight_sequences",
      "screenplay_dan_harmon",
    ],
  },
  {
    id: "academic",
    name: "Tese / Ensaio",
    description:
      "Argumentação organizada, da pesquisa acadêmica ao ensaio de não-ficção.",
    templateIds: [
      "academic_imrad",
      "academic_monograph",
      "academic_pop_essay",
    ],
  },
  {
    id: "chronicle",
    name: "Crônica",
    description:
      "Texto curto, entre o flagrante do cotidiano e o comentário de um fato.",
    templateIds: ["chronicle_observational", "chronicle_opinion"],
  },
  {
    id: "poetry",
    name: "Poesia / Poema",
    description:
      "Poemas reunidos num livro ou um único poema de longo fôlego.",
    templateIds: ["poetry_collection", "poetry_long"],
  },
];

export type TemplateChapterHint = {
  templateName: string;
  originalTitle: string;
  heading: string;
  suggestion: string;
};

export function getProjectTemplate(templateId: string) {
  return PROJECT_TEMPLATES.find((template) => template.template_id === templateId);
}

export function getTemplateStyle(templateId: string) {
  return TEMPLATE_STYLES.find((style) => style.templateIds.includes(templateId));
}

export function getStyleTemplates(styleId: string) {
  const style = TEMPLATE_STYLES.find((item) => item.id === styleId);
  if (!style) return [];

  return style.templateIds.flatMap((templateId) => {
    const template = getProjectTemplate(templateId);
    return template ? [template] : [];
  });
}

export function isTemplateId(templateId: string) {
  return PROJECT_TEMPLATES.some((template) => template.template_id === templateId);
}

function stripTags(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function hintFromTemplateDocument(
  templateName: string,
  title: string,
  html: string,
): TemplateChapterHint {
  const heading = stripTags(
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? title,
  );
  const suggestion = stripTags(
    html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? html,
  );

  return {
    templateName,
    originalTitle: title,
    heading: heading || title,
    suggestion,
  };
}

function collectDocuments(
  nodes: ProjectTemplate["nodes"],
): Extract<ProjectTemplate["nodes"][number], { type: "document" }>[] {
  const documents: Extract<
    ProjectTemplate["nodes"][number],
    { type: "document" }
  >[] = [];

  for (const node of nodes) {
    if (node.type === "document") {
      documents.push(node);
      continue;
    }
    documents.push(...collectDocuments(node.children));
  }

  return documents;
}

export function templateChapterHintsByAct(
  templateId: string,
): TemplateChapterHint[][] {
  const template = getProjectTemplate(templateId);
  if (!template) return [];

  const folders = template.nodes.filter(
    (node): node is Extract<(typeof template.nodes)[number], { type: "folder" }> =>
      node.type === "folder",
  );

  if (folders.length > 0) {
    return folders.map((folder) =>
      collectDocuments(folder.children).map((document) =>
        hintFromTemplateDocument(
          template.name,
          document.title,
          document.content,
        ),
      ),
    );
  }

  return [
    collectDocuments(template.nodes).map((document) =>
      hintFromTemplateDocument(template.name, document.title, document.content),
    ),
  ];
}
