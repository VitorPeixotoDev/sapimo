import type { ProjectTemplate } from "@/lib/manuscript/types";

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
