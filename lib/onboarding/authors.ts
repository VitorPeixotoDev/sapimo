export type CatalogAuthor = {
  id: string;
  name: string;
  category: string;
  tags: string[];
};

export const catalogAuthors: CatalogAuthor[] = [
  { id: "aut_001", name: "Gabriel García Márquez", category: "Ficção Literária", tags: ["América Latina", "Realismo Mágico", "Clássico"] },
  { id: "aut_002", name: "Jorge Luis Borges", category: "Ficção Literária", tags: ["América Latina", "Ensaios", "Clássico"] },
  { id: "aut_003", name: "Mario Vargas Llosa", category: "Ficção Literária", tags: ["América Latina", "Romance Histórico"] },
  { id: "aut_004", name: "Julio Cortázar", category: "Ficção Literária", tags: ["América Latina", "Contos", "Vanguarda"] },
  { id: "aut_005", name: "Isabel Allende", category: "Ficção Literária", tags: ["América Latina", "Romance Histórico"] },
  { id: "aut_006", name: "Roberto Bolaño", category: "Ficção Literária", tags: ["América Latina", "Contemporâneo"] },
  { id: "aut_007", name: "Mariana Enriquez", category: "Ficção Literária", tags: ["América Latina", "Terror", "Contemporâneo"] },
  { id: "aut_008", name: "Samanta Schweblin", category: "Ficção Literária", tags: ["América Latina", "Suspense", "Contemporâneo"] },
  { id: "aut_009", name: "Pilar Quintana", category: "Ficção Literária", tags: ["América Latina", "Drama"] },
  { id: "aut_010", name: "Alejandro Zambra", category: "Ficção Literária", tags: ["América Latina", "Prosa Poética"] },
  { id: "aut_011", name: "Clarice Lispector", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Introspectivo"] },
  { id: "aut_012", name: "Machado de Assis", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Realismo"] },
  { id: "aut_013", name: "Guimarães Rosa", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Sertão"] },
  { id: "aut_014", name: "Graciliano Ramos", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Regionalismo"] },
  { id: "aut_015", name: "Lygia Fagundes Telles", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Contos"] },
  { id: "aut_016", name: "Lima Barreto", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Crítica Social"] },
  { id: "aut_017", name: "Raduan Nassar", category: "Ficção Literária", tags: ["Nacional", "Prosa Poética"] },
  { id: "aut_018", name: "Jorge Amado", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Cultura Baiana"] },
  { id: "aut_019", name: "Itamar Vieira Junior", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Bestseller"] },
  { id: "aut_020", name: "Carla Madeira", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Bestseller"] },
  { id: "aut_021", name: "Jefferson Tenório", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Social"] },
  { id: "aut_022", name: "Geovani Martins", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Urbano"] },
  { id: "aut_023", name: "Micheliny Verunschk", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Histórico"] },
  { id: "aut_024", name: "Morgana Kretzmann", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Premiação"] },
  { id: "aut_025", name: "Socorro Acioli", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Realismo Mágico"] },
  { id: "aut_026", name: "Natalia Timerman", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Relações"] },
  { id: "aut_027", name: "J.M. Coetzee", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Denso"] },
  { id: "aut_028", name: "Philip Roth", category: "Ficção Literária", tags: ["Internacional", "Romance Americano"] },
  { id: "aut_029", name: "Haruki Murakami", category: "Ficção Literária", tags: ["Internacional", "Surrealismo", "Bestseller"] },
  { id: "aut_030", name: "Elena Ferrante", category: "Ficção Literária", tags: ["Internacional", "Drama", "Bestseller"] },
  { id: "aut_031", name: "Kazuo Ishiguro", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Distopia"] },
  { id: "aut_032", name: "Chimamanda Ngozi Adichie", category: "Ficção Literária", tags: ["Internacional", "Social", "Bestseller"] },
  { id: "aut_033", name: "Cormac McCarthy", category: "Ficção Literária", tags: ["Internacional", "Western", "Pós-Apocalíptico"] },
  { id: "aut_034", name: "Annie Ernaux", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Autoficção"] },
  { id: "aut_035", name: "Han Kang", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Contemporâneo"] },
  { id: "aut_036", name: "Sally Rooney", category: "Ficção Literária", tags: ["Internacional", "Jovem Adulto", "Bestseller"] },
  { id: "aut_037", name: "Karl Ove Knausgård", category: "Ficção Literária", tags: ["Internacional", "Autoficção", "Denso"] },
  { id: "aut_038", name: "Hanif Kureishi", category: "Ficção Literária", tags: ["Internacional", "Urbano"] },
  { id: "aut_039", name: "Fiódor Dostoiévski", category: "Ficção Literária", tags: ["Clássico", "Russo", "Psicológico"] },
  { id: "aut_040", name: "Franz Kafka", category: "Ficção Literária", tags: ["Clássico", "Absurdismo", "Existencial"] },
  { id: "aut_041", name: "Virginia Woolf", category: "Ficção Literária", tags: ["Clássico", "Modernismo", "Feminismo"] },
  { id: "aut_042", name: "James Joyce", category: "Ficção Literária", tags: ["Clássico", "Modernismo", "Fluxo de Consciência"] },
  { id: "aut_043", name: "Hermann Hesse", category: "Ficção Literária", tags: ["Clássico", "Filosófico"] },
  { id: "aut_044", name: "George Orwell", category: "Ficção Literária", tags: ["Clássico", "Distopia", "Política"] },
  { id: "aut_045", name: "Thomas Mann", category: "Ficção Literária", tags: ["Clássico", "Denso"] },
  { id: "aut_046", name: "Albert Camus", category: "Ficção Literária", tags: ["Clássico", "Existencialismo", "Filosófico"] },
  { id: "aut_047", name: "Colleen Hoover", category: "Romance Comercial", tags: ["BookTok", "Drama", "Bestseller"] },
  { id: "aut_048", name: "Taylor Jenkins Reid", category: "Romance Comercial", tags: ["BookTok", "Drama", "Bestseller"] },
  { id: "aut_049", name: "Matt Haig", category: "Romance Comercial", tags: ["Feel-Good", "Ficção Especulativa"] },
  { id: "aut_050", name: "Bonnie Garmus", category: "Romance Comercial", tags: ["Feel-Good", "Histórico"] },
  { id: "aut_051", name: "Fredrik Backman", category: "Romance Comercial", tags: ["Feel-Good", "Drama"] },
  { id: "aut_052", name: "Emily Henry", category: "Romance Comercial", tags: ["Comédia Romântica", "BookTok"] },
  { id: "aut_053", name: "Ali Hazelwood", category: "Romance Comercial", tags: ["Comédia Romântica", "STEM", "BookTok"] },
  { id: "aut_054", name: "Beth O'Leary", category: "Romance Comercial", tags: ["Comédia Romântica"] },
  { id: "aut_055", name: "Nicholas Sparks", category: "Romance Comercial", tags: ["Drama", "Clássico Moderno"] },
  { id: "aut_056", name: "Jojo Moyes", category: "Romance Comercial", tags: ["Drama", "Bestseller"] },
  { id: "aut_057", name: "Lucinda Riley", category: "Romance Comercial", tags: ["Ficção Histórica", "Série"] },
  { id: "aut_058", name: "Paula Pimenta", category: "Romance Comercial", tags: ["Nacional", "Infantojuvenil"] },
  { id: "aut_059", name: "Thalita Rebouças", category: "Romance Comercial", tags: ["Nacional", "Infantojuvenil"] },
  { id: "aut_060", name: "Carina Rissi", category: "Romance Comercial", tags: ["Nacional", "Comédia Romântica"] },
  { id: "aut_061", name: "Vinicius Grossos", category: "Romance Comercial", tags: ["Nacional", "LGBTQ+"] },
  { id: "aut_062", name: "Ray Tavares", category: "Romance Comercial", tags: ["Nacional", "Comédia Romântica"] },
  { id: "aut_063", name: "Babi A. Sette", category: "Romance Comercial", tags: ["Nacional", "Romance de Época"] },
  { id: "aut_064", name: "H.D. Carlton", category: "Dark Romance", tags: ["Dark Romance", "Hot", "BookTok"] },
  { id: "aut_065", name: "Ana Huang", category: "Dark Romance", tags: ["Romance Erótico", "Bestseller"] },
  { id: "aut_066", name: "Penelope Douglas", category: "Dark Romance", tags: ["New Adult", "Tabu"] },
  { id: "aut_067", name: "L.J. Shen", category: "Dark Romance", tags: ["New Adult", "Alpha Male"] },
  { id: "aut_068", name: "E.L. James", category: "Dark Romance", tags: ["Romance Erótico", "Bestseller"] },
  { id: "aut_069", name: "Sylvia Day", category: "Dark Romance", tags: ["Romance Erótico"] },
  { id: "aut_070", name: "Vi Keeland", category: "Dark Romance", tags: ["Romance Erótico", "Comédia"] },
  { id: "aut_071", name: "Penelope Ward", category: "Dark Romance", tags: ["Romance Erótico"] },
  { id: "aut_072", name: "Rina Kent", category: "Dark Romance", tags: ["Dark Romance", "Máfia"] },
  { id: "aut_073", name: "Tillie Cole", category: "Dark Romance", tags: ["Dark Romance", "Drama"] },
  { id: "aut_074", name: "L.C. Almeida", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited", "Romance"] },
  { id: "aut_075", name: "Nana Pauvolih", category: "Dark Romance", tags: ["Nacional", "Hot", "Bestseller KDP"] },
  { id: "aut_076", name: "A.C. Meyer", category: "Dark Romance", tags: ["Nacional", "Romance"] },
  { id: "aut_077", name: "Mari Sales", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited", "Produtiva"] },
  { id: "aut_078", name: "Sue Hecker", category: "Dark Romance", tags: ["Nacional", "Romance Erótico"] },
  { id: "aut_079", name: "Jas Silva", category: "Dark Romance", tags: ["Nacional", "Dark Romance", "KDP"] },
  { id: "aut_080", name: "Vanessa Bosso", category: "Dark Romance", tags: ["Nacional", "Suspense", "Romance"] },
  { id: "aut_081", name: "Danielle Viegas", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited"] },
  { id: "aut_082", name: "Luciane Rangel", category: "Dark Romance", tags: ["Nacional", "Fantasia", "Romance"] },
  { id: "aut_083", name: "Sarah J. Maas", category: "Fantasia / Romantasy", tags: ["Romantasy", "Bestseller", "BookTok"] },
  { id: "aut_084", name: "Rebecca Yarros", category: "Fantasia / Romantasy", tags: ["Romantasy", "Dragões", "BookTok"] },
  { id: "aut_085", name: "Jennifer L. Armentrout", category: "Fantasia / Romantasy", tags: ["Romantasy", "New Adult"] },
  { id: "aut_086", name: "Holly Black", category: "Fantasia / Romantasy", tags: ["Faerie", "Jovem Adulto"] },
  { id: "aut_087", name: "Laura Thalassa", category: "Fantasia / Romantasy", tags: ["Dark Fantasy", "Romance"] },
  { id: "aut_088", name: "J.R.R. Tolkien", category: "Fantasia Épica", tags: ["Clássico", "Alta Fantasia", "Worldbuilding"] },
  { id: "aut_089", name: "George R.R. Martin", category: "Fantasia Épica", tags: ["Alta Fantasia", "Política", "Bestseller"] },
  { id: "aut_090", name: "Brandon Sanderson", category: "Fantasia Épica", tags: ["Sistemas de Magia", "Cosmere", "Produtivo"] },
  { id: "aut_091", name: "Patrick Rothfuss", category: "Fantasia Épica", tags: ["Alta Fantasia", "Prosa Poética"] },
  { id: "aut_092", name: "Neil Gaiman", category: "Fantasia Épica", tags: ["Fantasia Urbana", "Mitologia"] },
  { id: "aut_093", name: "Leigh Bardugo", category: "Fantasia Épica", tags: ["Grishaverse", "BookTok"] },
  { id: "aut_094", name: "V.E. Schwab", category: "Fantasia Épica", tags: ["Fantasia Urbana", "Sombrio"] },
  { id: "aut_095", name: "Samantha Shannon", category: "Fantasia Épica", tags: ["Alta Fantasia", "Feminismo"] },
  { id: "aut_096", name: "Andrzej Sapkowski", category: "Fantasia Épica", tags: ["The Witcher", "Folclore"] },
  { id: "aut_097", name: "Isaac Asimov", category: "Ficção Científica", tags: ["Sci-Fi Clássico", "Robôs", "Fundação"] },
  { id: "aut_098", name: "Philip K. Dick", category: "Ficção Científica", tags: ["Cyberpunk", "Psicodélico", "Distopia"] },
  { id: "aut_099", name: "Frank Herbert", category: "Ficção Científica", tags: ["Duna", "Sci-Fi Épico", "Política"] },
  { id: "aut_100", name: "Arthur C. Clarke", category: "Ficção Científica", tags: ["Hard Sci-Fi", "Clássico"] },
  { id: "aut_101", name: "Ursula K. Le Guin", category: "Ficção Científica", tags: ["Sci-Fi Sociológico", "Feminismo"] },
  { id: "aut_102", name: "Ted Chiang", category: "Ficção Científica", tags: ["Contos", "Filosófico"] },
  { id: "aut_103", name: "Liu Cixin", category: "Ficção Científica", tags: ["Hard Sci-Fi", "China"] },
  { id: "aut_104", name: "Andy Weir", category: "Ficção Científica", tags: ["Hard Sci-Fi", "Sobrevivência"] },
  { id: "aut_105", name: "Blake Crouch", category: "Ficção Científica", tags: ["Sci-Fi Thriller", "Multiverso"] },
  { id: "aut_106", name: "Stephen King", category: "Terror / Horror", tags: ["Mestre do Terror", "Bestseller", "Produtivo"] },
  { id: "aut_107", name: "Clive Barker", category: "Terror / Horror", tags: ["Body Horror", "Sombrio"] },
  { id: "aut_108", name: "Shirley Jackson", category: "Terror / Horror", tags: ["Terror Psicológico", "Clássico"] },
  { id: "aut_109", name: "Anne Rice", category: "Terror / Horror", tags: ["Vampiros", "Gótico"] },
  { id: "aut_110", name: "Thomas Ligotti", category: "Terror / Horror", tags: ["Horror Cósmico", "Pessimismo"] },
  { id: "aut_111", name: "Joe Hill", category: "Terror / Horror", tags: ["Horror Contemporâneo"] },
  { id: "aut_112", name: "H.P. Lovecraft", category: "Terror / Horror", tags: ["Horror Cósmico", "Clássico"] },
  { id: "aut_113", name: "C.J. Tudor", category: "Terror / Horror", tags: ["Thriller de Terror"] },
  { id: "aut_114", name: "Victor LaValle", category: "Terror / Horror", tags: ["Horror Social"] },
  { id: "aut_115", name: "Raphael Montes", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Crime", "Bestseller"] },
  { id: "aut_116", name: "Agatha Christie", category: "Suspense / Thriller", tags: ["Clássico", "Whodunit", "Poirot"] },
  { id: "aut_117", name: "Arthur Conan Doyle", category: "Suspense / Thriller", tags: ["Clássico", "Sherlock Holmes"] },
  { id: "aut_118", name: "Gillian Flynn", category: "Suspense / Thriller", tags: ["Thriller Psicológico", "Garota Exemplar"] },
  { id: "aut_119", name: "Jo Nesbø", category: "Suspense / Thriller", tags: ["Nordic Noir", "Policial"] },
  { id: "aut_120", name: "Freida McFadden", category: "Suspense / Thriller", tags: ["Thriller Psicológico", "BookTok"] },
  { id: "aut_121", name: "Lucy Foley", category: "Suspense / Thriller", tags: ["Whodunit", "Contemporâneo"] },
  { id: "aut_122", name: "Dan Brown", category: "Suspense / Thriller", tags: ["Conspiração", "Bestseller"] },
  { id: "aut_123", name: "Paula Hawkins", category: "Suspense / Thriller", tags: ["Thriller Psicológico"] },
  { id: "aut_124", name: "Alex Michaelides", category: "Suspense / Thriller", tags: ["Thriller Psicológico"] },
  { id: "aut_125", name: "Harlan Coben", category: "Suspense / Thriller", tags: ["Mistério", "Bestseller"] },
  { id: "aut_126", name: "John Grisham", category: "Suspense / Thriller", tags: ["Thriller Jurídico"] },
  { id: "aut_127", name: "Karin Slaughter", category: "Suspense / Thriller", tags: ["Policial", "Visceral"] },
  { id: "aut_128", name: "Patricia Melo", category: "Suspense / Thriller", tags: ["Nacional", "Crime", "Urbano"] },
  { id: "aut_129", name: "Luiz Alfredo Garcia-Roza", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Delegado Espinosa"] },
  { id: "aut_130", name: "Tony Bellotto", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Bellini"] },
  { id: "aut_131", name: "Ilana Casoy", category: "Suspense / Thriller", tags: ["Nacional", "True Crime"] },
  { id: "aut_132", name: "Byung-Chul Han", category: "Ensaios / Filosofia", tags: ["Filosofia Contemporânea", "Sociedade do Cansaço"] },
  { id: "aut_133", name: "Slavoj Žižek", category: "Ensaios / Filosofia", tags: ["Psicanálise", "Política", "Cultura Pop"] },
  { id: "aut_134", name: "Judith Butler", category: "Ensaios / Filosofia", tags: ["Gênero", "Filosofia Política"] },
  { id: "aut_135", name: "Achille Mbembe", category: "Ensaios / Filosofia", tags: ["Necropolítica", "Teoria Pós-Colonial"] },
  { id: "aut_136", name: "Yuval Noah Harari", category: "Ensaios / Filosofia", tags: ["História", "Futurismo", "Bestseller"] },
  { id: "aut_137", name: "Michel Foucault", category: "Ensaios / Filosofia", tags: ["Clássico", "Poder", "Biopolítica"] },
  { id: "aut_138", name: "Friedrich Nietzsche", category: "Ensaios / Filosofia", tags: ["Clássico", "Existencialismo"] },
  { id: "aut_139", name: "Hannah Arendt", category: "Ensaios / Filosofia", tags: ["Clássico", "Política", "Totalitarismo"] },
  { id: "aut_140", name: "Theodor Adorno", category: "Ensaios / Filosofia", tags: ["Escola de Frankfurt", "Estética"] },
  { id: "aut_141", name: "Walter Benjamin", category: "Ensaios / Filosofia", tags: ["Teoria Crítica", "Cultura"] },
  { id: "aut_142", name: "Marilena Chaui", category: "Ensaios / Filosofia", tags: ["Nacional", "Filosofia Política"] },
  { id: "aut_143", name: "Luiz Felipe Pondé", category: "Ensaios / Filosofia", tags: ["Nacional", "Filosofia", "Ensaios"] },
  { id: "aut_144", name: "Renato Janine Ribeiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Ética", "Política"] },
  { id: "aut_145", name: "Djamila Ribeiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Feminismo Negro", "Bestseller"] },
  { id: "aut_146", name: "Ailton Krenak", category: "Ensaios / Filosofia", tags: ["Nacional", "Pensamento Indígena", "Ecologia"] },
  { id: "aut_147", name: "Davi Kopenawa", category: "Ensaios / Filosofia", tags: ["Nacional", "Pensamento Indígena"] },
  { id: "aut_148", name: "Sueli Carneiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Epistemocídio", "Ativismo"] },
  { id: "aut_149", name: "Clovis de Barros Filho", category: "Ensaios / Filosofia", tags: ["Nacional", "Ética", "Divulgação"] },
];

export function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchCatalogAuthors(query: string, limit = 8) {
  const needle = normalizeSearch(query);
  if (!needle) return [];

  return catalogAuthors
    .filter((author) => {
      const haystack = normalizeSearch(
        [author.name, author.category, ...author.tags].join(" "),
      );
      return haystack.includes(needle);
    })
    .slice(0, limit);
}

export function findCatalogAuthor(query: string) {
  const needle = normalizeSearch(query);
  if (!needle) return undefined;

  return catalogAuthors.find(
    (author) => normalizeSearch(author.name) === needle,
  );
}
