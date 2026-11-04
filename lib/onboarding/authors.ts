export type CatalogAuthor = {
  id: string;
  name: string;
  category: string;
  tags: string[];
  similarTo?: string[];
};

export const catalogAuthors: CatalogAuthor[] = [
  // --- FICÇÃO LITERÁRIA: AMÉRICA LATINA ---
  { id: "aut_001", name: "Gabriel García Márquez", category: "Ficção Literária", tags: ["América Latina", "Realismo Mágico", "Clássico"], similarTo: ["aut_003", "aut_005", "aut_162"] },
  { id: "aut_002", name: "Jorge Luis Borges", category: "Ficção Literária", tags: ["América Latina", "Ensaios", "Clássico"], similarTo: ["aut_004", "aut_163", "aut_166"] },
  { id: "aut_003", name: "Mario Vargas Llosa", category: "Ficção Literária", tags: ["América Latina", "Romance Histórico"], similarTo: ["aut_001", "aut_006", "aut_164"] },
  { id: "aut_004", name: "Julio Cortázar", category: "Ficção Literária", tags: ["América Latina", "Contos", "Vanguarda"], similarTo: ["aut_002", "aut_010", "aut_165"] },
  { id: "aut_005", name: "Isabel Allende", category: "Ficção Literária", tags: ["América Latina", "Romance Histórico"], similarTo: ["aut_001", "aut_009", "aut_172"] },
  { id: "aut_006", name: "Roberto Bolaño", category: "Ficção Literária", tags: ["América Latina", "Contemporâneo"], similarTo: ["aut_003", "aut_010", "aut_167"] },
  { id: "aut_007", name: "Mariana Enriquez", category: "Ficção Literária", tags: ["América Latina", "Terror", "Contemporâneo"], similarTo: ["aut_008", "aut_108", "aut_170"] },
  { id: "aut_008", name: "Samanta Schweblin", category: "Ficção Literária", tags: ["América Latina", "Suspense", "Contemporâneo"], similarTo: ["aut_007", "aut_009", "aut_170"] },
  { id: "aut_009", name: "Pilar Quintana", category: "Ficção Literária", tags: ["América Latina", "Drama"], similarTo: ["aut_008", "aut_010", "aut_171"] },
  { id: "aut_010", name: "Alejandro Zambra", category: "Ficção Literária", tags: ["América Latina", "Prosa Poética"], similarTo: ["aut_004", "aut_006", "aut_168"] },

  // --- FICÇÃO LITERÁRIA: NACIONAL ---
  { id: "aut_011", name: "Clarice Lispector", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Introspectivo"], similarTo: ["aut_015", "aut_041", "aut_178"] },
  { id: "aut_012", name: "Machado de Assis", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Realismo"], similarTo: ["aut_016", "aut_039", "aut_176"] },
  { id: "aut_013", name: "Guimarães Rosa", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Sertão"], similarTo: ["aut_014", "aut_018", "aut_174"] },
  { id: "aut_014", name: "Graciliano Ramos", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Regionalismo"], similarTo: ["aut_013", "aut_017", "aut_173"] },
  { id: "aut_015", name: "Lygia Fagundes Telles", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Contos"], similarTo: ["aut_011", "aut_026", "aut_178"] },
  { id: "aut_016", name: "Lima Barreto", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Crítica Social"], similarTo: ["aut_012", "aut_021", "aut_176"] },
  { id: "aut_017", name: "Raduan Nassar", category: "Ficção Literária", tags: ["Nacional", "Prosa Poética"], similarTo: ["aut_011", "aut_014", "aut_177"] },
  { id: "aut_018", name: "Jorge Amado", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Cultura Baiana"], similarTo: ["aut_013", "aut_019", "aut_175"] },
  { id: "aut_019", name: "Itamar Vieira Junior", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Bestseller"], similarTo: ["aut_018", "aut_020", "aut_182"] },
  { id: "aut_020", name: "Carla Madeira", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Bestseller"], similarTo: ["aut_019", "aut_026", "aut_192"] },
  { id: "aut_021", name: "Jefferson Tenório", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Social"], similarTo: ["aut_016", "aut_022", "aut_186"] },
  { id: "aut_022", name: "Geovani Martins", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Urbano"], similarTo: ["aut_021", "aut_128", "aut_187"] },
  { id: "aut_023", name: "Micheliny Verunschk", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Histórico"], similarTo: ["aut_019", "aut_024", "aut_190"] },
  { id: "aut_024", name: "Morgana Kretzmann", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Premiação"], similarTo: ["aut_023", "aut_025", "aut_189"] },
  { id: "aut_025", name: "Socorro Acioli", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Realismo Mágico"], similarTo: ["aut_001", "aut_024", "aut_190"] },
  { id: "aut_026", name: "Natalia Timerman", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Relações"], similarTo: ["aut_015", "aut_020", "aut_191"] },

  // --- FICÇÃO LITERÁRIA: INTERNACIONAL ---
  { id: "aut_027", name: "J.M. Coetzee", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Denso"], similarTo: ["aut_028", "aut_150", "aut_152"] },
  { id: "aut_028", name: "Philip Roth", category: "Ficção Literária", tags: ["Internacional", "Romance Americano"], similarTo: ["aut_027", "aut_151", "aut_152", "aut_224"] },
  { id: "aut_029", name: "Haruki Murakami", category: "Ficção Literária", tags: ["Internacional", "Surrealismo", "Bestseller"], similarTo: ["aut_040", "aut_031", "aut_212"] },
  { id: "aut_030", name: "Elena Ferrante", category: "Ficção Literária", tags: ["Internacional", "Drama", "Bestseller"], similarTo: ["aut_034", "aut_037", "aut_228"] },
  { id: "aut_031", name: "Kazuo Ishiguro", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Distopia"], similarTo: ["aut_029", "aut_035", "aut_215"] },
  { id: "aut_032", name: "Chimamanda Ngozi Adichie", category: "Ficção Literária", tags: ["Internacional", "Social", "Bestseller"], similarTo: ["aut_036", "aut_134", "aut_220"] },
  { id: "aut_033", name: "Cormac McCarthy", category: "Ficção Literária", tags: ["Internacional", "Western", "Pós-Apocalíptico"], similarTo: ["aut_150", "aut_027", "aut_222"] },
  { id: "aut_034", name: "Annie Ernaux", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Autoficção"], similarTo: ["aut_037", "aut_030", "aut_228"] },
  { id: "aut_035", name: "Han Kang", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Contemporâneo"], similarTo: ["aut_031", "aut_040", "aut_227"] },
  { id: "aut_036", name: "Sally Rooney", category: "Ficção Literária", tags: ["Internacional", "Jovem Adulto", "Bestseller"], similarTo: ["aut_030", "aut_038", "aut_228"] },
  { id: "aut_037", name: "Karl Ove Knausgård", category: "Ficção Literária", tags: ["Internacional", "Autoficção", "Denso"], similarTo: ["aut_034", "aut_045", "aut_219"] },
  { id: "aut_038", name: "Hanif Kureishi", category: "Ficção Literária", tags: ["Internacional", "Urbano"], similarTo: ["aut_036", "aut_028", "aut_218"] },
  { id: "aut_039", name: "Fiódor Dostoiévski", category: "Ficção Literária", tags: ["Clássico", "Russo", "Psicológico"], similarTo: ["aut_012", "aut_045", "aut_202"] },
  { id: "aut_040", name: "Franz Kafka", category: "Ficção Literária", tags: ["Clássico", "Absurdismo", "Existencial"], similarTo: ["aut_046", "aut_029", "aut_196"] },
  { id: "aut_041", name: "Virginia Woolf", category: "Ficção Literária", tags: ["Clássico", "Modernismo", "Feminismo"], similarTo: ["aut_042", "aut_011", "aut_195"] },
  { id: "aut_042", name: "James Joyce", category: "Ficção Literária", tags: ["Clássico", "Modernismo", "Fluxo de Consciência"], similarTo: ["aut_041", "aut_045", "aut_195"] },
  { id: "aut_043", name: "Hermann Hesse", category: "Ficção Literária", tags: ["Clássico", "Filosófico"], similarTo: ["aut_045", "aut_046", "aut_196"] },
  { id: "aut_044", name: "George Orwell", category: "Ficção Literária", tags: ["Clássico", "Distopia", "Política"], similarTo: ["aut_031", "aut_139", "aut_232"] },
  { id: "aut_045", name: "Thomas Mann", category: "Ficção Literária", tags: ["Clássico", "Denso"], similarTo: ["aut_039", "aut_042", "aut_201"] },
  { id: "aut_046", name: "Albert Camus", category: "Ficção Literária", tags: ["Clássico", "Existencialismo", "Filosófico"], similarTo: ["aut_040", "aut_039", "aut_196"] },

  // --- ROMANCE COMERCIAL ---
  { id: "aut_047", name: "Colleen Hoover", category: "Romance Comercial", tags: ["BookTok", "Drama", "Bestseller"], similarTo: ["aut_048", "aut_056", "aut_233"] },
  { id: "aut_048", name: "Taylor Jenkins Reid", category: "Romance Comercial", tags: ["BookTok", "Drama", "Bestseller"], similarTo: ["aut_047", "aut_052", "aut_233"] },
  { id: "aut_049", name: "Matt Haig", category: "Romance Comercial", tags: ["Feel-Good", "Ficção Especulativa"], similarTo: ["aut_050", "aut_051"] },
  { id: "aut_050", name: "Bonnie Garmus", category: "Romance Comercial", tags: ["Feel-Good", "Histórico"], similarTo: ["aut_049", "aut_053"] },
  { id: "aut_051", name: "Fredrik Backman", category: "Romance Comercial", tags: ["Feel-Good", "Drama"], similarTo: ["aut_049", "aut_056"] },
  { id: "aut_052", name: "Emily Henry", category: "Romance Comercial", tags: ["Comédia Romântica", "BookTok"], similarTo: ["aut_053", "aut_054", "aut_234"] },
  { id: "aut_053", name: "Ali Hazelwood", category: "Romance Comercial", tags: ["Comédia Romântica", "STEM", "BookTok"], similarTo: ["aut_052", "aut_054"] },
  { id: "aut_054", name: "Beth O'Leary", category: "Romance Comercial", tags: ["Comédia Romântica"], similarTo: ["aut_052", "aut_053", "aut_234"] },
  { id: "aut_055", name: "Nicholas Sparks", category: "Romance Comercial", tags: ["Drama", "Clássico Moderno"], similarTo: ["aut_056", "aut_235"] },
  { id: "aut_056", name: "Jojo Moyes", category: "Romance Comercial", tags: ["Drama", "Bestseller"], similarTo: ["aut_047", "aut_055", "aut_235"] },
  { id: "aut_057", name: "Lucinda Riley", category: "Romance Comercial", tags: ["Ficção Histórica", "Série"], similarTo: ["aut_055", "aut_236"] },
  { id: "aut_058", name: "Paula Pimenta", category: "Romance Comercial", tags: ["Nacional", "Infantojuvenil"], similarTo: ["aut_059", "aut_062"] },
  { id: "aut_059", name: "Thalita Rebouças", category: "Romance Comercial", tags: ["Nacional", "Infantojuvenil"], similarTo: ["aut_058", "aut_061"] },
  { id: "aut_060", name: "Carina Rissi", category: "Romance Comercial", tags: ["Nacional", "Comédia Romântica"], similarTo: ["aut_062", "aut_063"] },
  { id: "aut_061", name: "Vinicius Grossos", category: "Romance Comercial", tags: ["Nacional", "LGBTQ+"], similarTo: ["aut_058", "aut_059"] },
  { id: "aut_062", name: "Ray Tavares", category: "Romance Comercial", tags: ["Nacional", "Comédia Romântica"], similarTo: ["aut_060", "aut_052"] },
  { id: "aut_063", name: "Babi A. Sette", category: "Romance Comercial", tags: ["Nacional", "Romance de Época"], similarTo: ["aut_060", "aut_236"] },

  // --- DARK ROMANCE / NEW ADULT ---
  { id: "aut_064", name: "H.D. Carlton", category: "Dark Romance", tags: ["Dark Romance", "Hot", "BookTok"], similarTo: ["aut_065", "aut_072", "aut_066"] },
  { id: "aut_065", name: "Ana Huang", category: "Dark Romance", tags: ["Romance Erótico", "Bestseller"], similarTo: ["aut_064", "aut_067"] },
  { id: "aut_066", name: "Penelope Douglas", category: "Dark Romance", tags: ["New Adult", "Tabu"], similarTo: ["aut_064", "aut_067", "aut_072"] },
  { id: "aut_067", name: "L.J. Shen", category: "Dark Romance", tags: ["New Adult", "Alpha Male"], similarTo: ["aut_066", "aut_071"] },
  { id: "aut_068", name: "E.L. James", category: "Dark Romance", tags: ["Romance Erótico", "Bestseller"], similarTo: ["aut_069", "aut_070"] },
  { id: "aut_069", name: "Sylvia Day", category: "Dark Romance", tags: ["Romance Erótico"], similarTo: ["aut_068", "aut_070"] },
  { id: "aut_070", name: "Vi Keeland", category: "Dark Romance", tags: ["Romance Erótico", "Comédia"], similarTo: ["aut_069", "aut_071"] },
  { id: "aut_071", name: "Penelope Ward", category: "Dark Romance", tags: ["Romance Erótico"], similarTo: ["aut_070", "aut_067"] },
  { id: "aut_072", name: "Rina Kent", category: "Dark Romance", tags: ["Dark Romance", "Máfia"], similarTo: ["aut_064", "aut_073"] },
  { id: "aut_073", name: "Tillie Cole", category: "Dark Romance", tags: ["Dark Romance", "Drama"], similarTo: ["aut_072", "aut_066"] },
  { id: "aut_074", name: "L.C. Almeida", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited", "Romance"], similarTo: ["aut_075", "aut_077"] },
  { id: "aut_075", name: "Nana Pauvolih", category: "Dark Romance", tags: ["Nacional", "Hot", "Bestseller KDP"], similarTo: ["aut_074", "aut_078"] },
  { id: "aut_076", name: "A.C. Meyer", category: "Dark Romance", tags: ["Nacional", "Romance"], similarTo: ["aut_074", "aut_080"] },
  { id: "aut_077", name: "Mari Sales", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited", "Produtiva"], similarTo: ["aut_074", "aut_081"] },
  { id: "aut_078", name: "Sue Hecker", category: "Dark Romance", tags: ["Nacional", "Romance Erótico"], similarTo: ["aut_075", "aut_079"] },
  { id: "aut_079", name: "Jas Silva", category: "Dark Romance", tags: ["Nacional", "Dark Romance", "KDP"], similarTo: ["aut_075", "aut_078"] },
  { id: "aut_080", name: "Vanessa Bosso", category: "Dark Romance", tags: ["Nacional", "Suspense", "Romance"], similarTo: ["aut_076", "aut_081"] },
  { id: "aut_081", name: "Danielle Viegas", category: "Dark Romance", tags: ["Nacional", "Kindle Unlimited"], similarTo: ["aut_077", "aut_082"] },
  { id: "aut_082", name: "Luciane Rangel", category: "Dark Romance", tags: ["Nacional", "Fantasia", "Romance"], similarTo: ["aut_081", "aut_087"] },

  // --- FANTASIA / ROMANTASY / EPIC ---
  { id: "aut_083", name: "Sarah J. Maas", category: "Fantasia / Romantasy", tags: ["Romantasy", "Bestseller", "BookTok"], similarTo: ["aut_084", "aut_085", "aut_237"] },
  { id: "aut_084", name: "Rebecca Yarros", category: "Fantasia / Romantasy", tags: ["Romantasy", "Dragões", "BookTok"], similarTo: ["aut_083", "aut_085"] },
  { id: "aut_085", name: "Jennifer L. Armentrout", category: "Fantasia / Romantasy", tags: ["Romantasy", "New Adult"], similarTo: ["aut_083", "aut_084"] },
  { id: "aut_086", name: "Holly Black", category: "Fantasia / Romantasy", tags: ["Faerie", "Jovem Adulto"], similarTo: ["aut_083", "aut_093"] },
  { id: "aut_087", name: "Laura Thalassa", category: "Fantasia / Romantasy", tags: ["Dark Fantasy", "Romance"], similarTo: ["aut_085", "aut_086"] },
  { id: "aut_088", name: "J.R.R. Tolkien", category: "Fantasia Épica", tags: ["Clássico", "Alta Fantasia", "Worldbuilding"], similarTo: ["aut_089", "aut_090", "aut_238"] },
  { id: "aut_089", name: "George R.R. Martin", category: "Fantasia Épica", tags: ["Alta Fantasia", "Política", "Bestseller"], similarTo: ["aut_088", "aut_090", "aut_240"] },
  { id: "aut_090", name: "Brandon Sanderson", category: "Fantasia Épica", tags: ["Sistemas de Magia", "Cosmere", "Produtivo"], similarTo: ["aut_089", "aut_091", "aut_239"] },
  { id: "aut_091", name: "Patrick Rothfuss", category: "Fantasia Épica", tags: ["Alta Fantasia", "Prosa Poética"], similarTo: ["aut_090", "aut_092"] },
  { id: "aut_092", name: "Neil Gaiman", category: "Fantasia Épica", tags: ["Fantasia Urbana", "Mitologia"], similarTo: ["aut_091", "aut_094", "aut_241"] },
  { id: "aut_093", name: "Leigh Bardugo", category: "Fantasia Épica", tags: ["Grishaverse", "BookTok"], similarTo: ["aut_086", "aut_094"] },
  { id: "aut_094", name: "V.E. Schwab", category: "Fantasia Épica", tags: ["Fantasia Urbana", "Sombrio"], similarTo: ["aut_092", "aut_095"] },
  { id: "aut_095", name: "Samantha Shannon", category: "Fantasia Épica", tags: ["Alta Fantasia", "Feminismo"], similarTo: ["aut_094", "aut_090"] },
  { id: "aut_096", name: "Andrzej Sapkowski", category: "Fantasia Épica", tags: ["The Witcher", "Folclore"], similarTo: ["aut_089", "aut_094"] },

  // --- FICÇÃO CIENTÍFICA ---
  { id: "aut_097", name: "Isaac Asimov", category: "Ficção Científica", tags: ["Sci-Fi Clássico", "Robôs", "Fundação"], similarTo: ["aut_100", "aut_099", "aut_243"] },
  { id: "aut_098", name: "Philip K. Dick", category: "Ficção Científica", tags: ["Cyberpunk", "Psicodélico", "Distopia"], similarTo: ["aut_101", "aut_105", "aut_248"] },
  { id: "aut_099", name: "Frank Herbert", category: "Ficção Científica", tags: ["Duna", "Sci-Fi Épico", "Política"], similarTo: ["aut_097", "aut_100", "aut_246"] },
  { id: "aut_100", name: "Arthur C. Clarke", category: "Ficção Científica", tags: ["Hard Sci-Fi", "Clássico"], similarTo: ["aut_097", "aut_099"] },
  { id: "aut_101", name: "Ursula K. Le Guin", category: "Ficção Científica", tags: ["Sci-Fi Sociológico", "Feminismo"], similarTo: ["aut_098", "aut_102", "aut_245"] },
  { id: "aut_102", name: "Ted Chiang", category: "Ficção Científica", tags: ["Contos", "Filosófico"], similarTo: ["aut_101", "aut_103", "aut_040"] },
  { id: "aut_103", name: "Liu Cixin", category: "Ficção Científica", tags: ["Hard Sci-Fi", "China"], similarTo: ["aut_100", "aut_104"] },
  { id: "aut_104", name: "Andy Weir", category: "Ficção Científica", tags: ["Hard Sci-Fi", "Sobrevivência"], similarTo: ["aut_103", "aut_105"] },
  { id: "aut_105", name: "Blake Crouch", category: "Ficção Científica", tags: ["Sci-Fi Thriller", "Multiverso"], similarTo: ["aut_104", "aut_098"] },

  // --- TERROR / HORROR ---
  { id: "aut_106", name: "Stephen King", category: "Terror / Horror", tags: ["Mestre do Terror", "Bestseller", "Produtivo"], similarTo: ["aut_111", "aut_107", "aut_247"] },
  { id: "aut_107", name: "Clive Barker", category: "Terror / Horror", tags: ["Body Horror", "Sombrio"], similarTo: ["aut_106", "aut_110"] },
  { id: "aut_108", name: "Shirley Jackson", category: "Terror / Horror", tags: ["Terror Psicológico", "Clássico"], similarTo: ["aut_112", "aut_007", "aut_250"] },
  { id: "aut_109", name: "Anne Rice", category: "Terror / Horror", tags: ["Vampiros", "Gótico"], similarTo: ["aut_107", "aut_108", "aut_249"] },
  { id: "aut_110", name: "Thomas Ligotti", category: "Terror / Horror", tags: ["Horror Cósmico", "Pessimismo"], similarTo: ["aut_112", "aut_107"] },
  { id: "aut_111", name: "Joe Hill", category: "Terror / Horror", tags: ["Horror Contemporâneo"], similarTo: ["aut_106", "aut_113"] },
  { id: "aut_112", name: "H.P. Lovecraft", category: "Terror / Horror", tags: ["Horror Cósmico", "Clássico"], similarTo: ["aut_110", "aut_108", "aut_250"] },
  { id: "aut_113", name: "C.J. Tudor", category: "Terror / Horror", tags: ["Thriller de Terror"], similarTo: ["aut_111", "aut_118"] },
  { id: "aut_114", name: "Victor LaValle", category: "Terror / Horror", tags: ["Horror Social"], similarTo: ["aut_111", "aut_007"] },

  // --- SUSPENSE / THRILLER ---
  { id: "aut_115", name: "Raphael Montes", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Crime", "Bestseller"], similarTo: ["aut_128", "aut_131", "aut_257"] },
  { id: "aut_116", name: "Agatha Christie", category: "Suspense / Thriller", tags: ["Clássico", "Whodunit", "Poirot"], similarTo: ["aut_117", "aut_121", "aut_251"] },
  { id: "aut_117", name: "Arthur Conan Doyle", category: "Suspense / Thriller", tags: ["Clássico", "Sherlock Holmes"], similarTo: ["aut_116", "aut_251"] },
  { id: "aut_118", name: "Gillian Flynn", category: "Suspense / Thriller", tags: ["Thriller Psicológico", "Garota Exemplar"], similarTo: ["aut_120", "aut_123"] },
  { id: "aut_119", name: "Jo Nesbø", category: "Suspense / Thriller", tags: ["Nordic Noir", "Policial"], similarTo: ["aut_127", "aut_252"] },
  { id: "aut_120", name: "Freida McFadden", category: "Suspense / Thriller", tags: ["Thriller Psicológico", "BookTok"], similarTo: ["aut_118", "aut_124"] },
  { id: "aut_121", name: "Lucy Foley", category: "Suspense / Thriller", tags: ["Whodunit", "Contemporâneo"], similarTo: ["aut_116", "aut_123"] },
  { id: "aut_122", name: "Dan Brown", category: "Suspense / Thriller", tags: ["Conspiração", "Bestseller"], similarTo: ["aut_125", "aut_253"] },
  { id: "aut_123", name: "Paula Hawkins", category: "Suspense / Thriller", tags: ["Thriller Psicológico"], similarTo: ["aut_118", "aut_124"] },
  { id: "aut_124", name: "Alex Michaelides", category: "Suspense / Thriller", tags: ["Thriller Psicológico"], similarTo: ["aut_118", "aut_123"] },
  { id: "aut_125", name: "Harlan Coben", category: "Suspense / Thriller", tags: ["Mistério", "Bestseller"], similarTo: ["aut_126", "aut_254"] },
  { id: "aut_126", name: "John Grisham", category: "Suspense / Thriller", tags: ["Thriller Jurídico"], similarTo: ["aut_125", "aut_255"] },
  { id: "aut_127", name: "Karin Slaughter", category: "Suspense / Thriller", tags: ["Policial", "Visceral"], similarTo: ["aut_119", "aut_118"] },
  { id: "aut_128", name: "Patricia Melo", category: "Suspense / Thriller", tags: ["Nacional", "Crime", "Urbano"], similarTo: ["aut_115", "aut_129", "aut_258"] },
  { id: "aut_129", name: "Luiz Alfredo Garcia-Roza", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Delegado Espinosa"], similarTo: ["aut_128", "aut_130"] },
  { id: "aut_130", name: "Tony Bellotto", category: "Suspense / Thriller", tags: ["Nacional", "Policial", "Bellini"], similarTo: ["aut_129", "aut_115"] },
  { id: "aut_131", name: "Ilana Casoy", category: "Suspense / Thriller", tags: ["Nacional", "True Crime"], similarTo: ["aut_115", "aut_128"] },

  // --- ENSAIOS / FILOSOFIA / PSICANÁLISE ---
  { id: "aut_132", name: "Byung-Chul Han", category: "Ensaios / Filosofia", tags: ["Filosofia Contemporânea", "Sociedade do Cansaço"], similarTo: ["aut_137", "aut_141", "aut_260"] },
  { id: "aut_133", name: "Slavoj Žižek", category: "Ensaios / Filosofia", tags: ["Psicanálise", "Política", "Cultura Pop"], similarTo: ["aut_155", "aut_261", "aut_259"] },
  { id: "aut_134", name: "Judith Butler", category: "Ensaios / Filosofia", tags: ["Gênero", "Filosofia Política"], similarTo: ["aut_137", "aut_145", "aut_266"] },
  { id: "aut_135", name: "Achille Mbembe", category: "Ensaios / Filosofia", tags: ["Necropolítica", "Teoria Pós-Colonial"], similarTo: ["aut_137", "aut_148"] },
  { id: "aut_136", name: "Yuval Noah Harari", category: "Ensaios / Filosofia", tags: ["História", "Futurismo", "Bestseller"], similarTo: ["aut_260", "aut_276"] },
  { id: "aut_137", name: "Michel Foucault", category: "Ensaios / Filosofia", tags: ["Clássico", "Poder", "Biopolítica"], similarTo: ["aut_139", "aut_154", "aut_265"] },
  { id: "aut_138", name: "Friedrich Nietzsche", category: "Ensaios / Filosofia", tags: ["Clássico", "Existencialismo"], similarTo: ["aut_137", "aut_155", "aut_046"] },
  { id: "aut_139", name: "Hannah Arendt", category: "Ensaios / Filosofia", tags: ["Clássico", "Política", "Totalitarismo"], similarTo: ["aut_137", "aut_141", "aut_268"] },
  { id: "aut_140", name: "Theodor Adorno", category: "Ensaios / Filosofia", tags: ["Escola de Frankfurt", "Estética"], similarTo: ["aut_141", "aut_268"] },
  { id: "aut_141", name: "Walter Benjamin", category: "Ensaios / Filosofia", tags: ["Teoria Crítica", "Cultura"], similarTo: ["aut_140", "aut_139", "aut_154"] },
  { id: "aut_142", name: "Marilena Chaui", category: "Ensaios / Filosofia", tags: ["Nacional", "Filosofia Política"], similarTo: ["aut_144", "aut_272"] },
  { id: "aut_143", name: "Luiz Felipe Pondé", category: "Ensaios / Filosofia", tags: ["Nacional", "Filosofia", "Ensaios"], similarTo: ["aut_144", "aut_149"] },
  { id: "aut_144", name: "Renato Janine Ribeiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Ética", "Política"], similarTo: ["aut_142", "aut_149"] },
  { id: "aut_145", name: "Djamila Ribeiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Feminismo Negro", "Bestseller"], similarTo: ["aut_134", "aut_148", "aut_271"] },
  { id: "aut_146", name: "Ailton Krenak", category: "Ensaios / Filosofia", tags: ["Nacional", "Pensamento Indígena", "Ecologia"], similarTo: ["aut_147", "aut_135"] },
  { id: "aut_147", name: "Davi Kopenawa", category: "Ensaios / Filosofia", tags: ["Nacional", "Pensamento Indígena"], similarTo: ["aut_146", "aut_148"] },
  { id: "aut_148", name: "Sueli Carneiro", category: "Ensaios / Filosofia", tags: ["Nacional", "Epistemocídio", "Ativismo"], similarTo: ["aut_145", "aut_271"] },
  { id: "aut_149", name: "Clovis de Barros Filho", category: "Ensaios / Filosofia", tags: ["Nacional", "Ética", "Divulgação"], similarTo: ["aut_143", "aut_144"] },

  // --- NOVAS ADIÇÕES ---

  // FICÇÃO LITERÁRIA & PROSA AUSTERA
  { id: "aut_150", name: "Ernest Hemingway", category: "Ficção Literária", tags: ["Clássico", "Austero", "Romance Americano"], similarTo: ["aut_027", "aut_028", "aut_151", "aut_152"] },
  { id: "aut_151", name: "J.D. Salinger", category: "Ficção Literária", tags: ["Clássico", "Romance Americano", "Introspectivo"], similarTo: ["aut_150", "aut_028", "aut_152"] },
  { id: "aut_152", name: "Jep Mantovani", category: "Ficção Literária", tags: ["Nacional", "Austero", "Contemporâneo"], similarTo: ["aut_027", "aut_028", "aut_150"] },

  // TEORIA, PSICANÁLISE E FILOSOFIA AVANÇADA
  { id: "aut_153", name: "René Girard", category: "Ensaios / Filosofia", tags: ["Antropologia", "Desejo Mimético", "Filosofia da Religião"], similarTo: ["aut_154", "aut_155"] },
  { id: "aut_154", name: "Giorgio Agamben", category: "Ensaios / Filosofia", tags: ["Biopolítica", "Estado de Exceção"], similarTo: ["aut_137", "aut_141", "aut_139"] },
  { id: "aut_155", name: "Sigmund Freud", category: "Ensaios / Filosofia", tags: ["Psicanálise", "Clássico", "Inconsciente"], similarTo: ["aut_259", "aut_262", "aut_138"] },
  { id: "aut_259", name: "Jacques Lacan", category: "Ensaios / Filosofia", tags: ["Psicanálise", "Estruturalismo"], similarTo: ["aut_155", "aut_133"] },
  { id: "aut_260", name: "Zygmunt Bauman", category: "Ensaios / Filosofia", tags: ["Sociologia", "Modernidade Líquida"], similarTo: ["aut_132", "aut_136"] },
  { id: "aut_261", name: "Karl Marx", category: "Ensaios / Filosofia", tags: ["Clássico", "Economia Política", "Sociologia"], similarTo: ["aut_140", "aut_133"] },
  { id: "aut_262", name: "Carl Jung", category: "Ensaios / Filosofia", tags: ["Psicanálise", "Arquétipos", "Mitologia"], similarTo: ["aut_155", "aut_043"] },
  { id: "aut_263", name: "Max Weber", category: "Ensaios / Filosofia", tags: ["Clássico", "Sociologia"], similarTo: ["aut_261", "aut_264"] },
  { id: "aut_264", name: "Émile Durkheim", category: "Ensaios / Filosofia", tags: ["Clássico", "Sociologia"], similarTo: ["aut_263", "aut_261"] },
  { id: "aut_265", name: "Jean-Paul Sartre", category: "Ensaios / Filosofia", tags: ["Existencialismo", "Filosofia Política"], similarTo: ["aut_046", "aut_266"] },
  { id: "aut_266", name: "Simone de Beauvoir", category: "Ensaios / Filosofia", tags: ["Feminismo", "Existencialismo"], similarTo: ["aut_265", "aut_134"] },
  { id: "aut_267", name: "Umberto Eco", category: "Ensaios / Filosofia", tags: ["Semiótica", "Literatura Clássica"], similarTo: ["aut_002", "aut_141"] },
  { id: "aut_268", name: "Pierre Bourdieu", category: "Ensaios / Filosofia", tags: ["Sociologia", "Capital Cultural"], similarTo: ["aut_137", "aut_140"] },
  { id: "aut_269", name: "Roland Barthes", category: "Ensaios / Filosofia", tags: ["Estruturalismo", "Semiótica"], similarTo: ["aut_137", "aut_267"] },
  { id: "aut_270", name: "Susan Sontag", category: "Ensaios / Filosofia", tags: ["Crítica Cultural", "Ensaios"], similarTo: ["aut_141", "aut_139"] },
  { id: "aut_271", name: "bell hooks", category: "Ensaios / Filosofia", tags: ["Feminismo Negro", "Educação"], similarTo: ["aut_145", "aut_148"] },
  { id: "aut_272", name: "Jessé Souza", category: "Ensaios / Filosofia", tags: ["Nacional", "Sociologia Brasileira"], similarTo: ["aut_142", "aut_268"] },
  { id: "aut_273", name: "Silvio Almeida", category: "Ensaios / Filosofia", tags: ["Nacional", "Direito", "Racismo Estrutural"], similarTo: ["aut_145", "aut_148"] },

  // AMÉRICA LATINA EXTRA
  { id: "aut_162", name: "Eduardo Galeano", category: "Ficção Literária", tags: ["América Latina", "História", "Crítica Social"], similarTo: ["aut_001", "aut_164"] },
  { id: "aut_163", name: "Juan Rulfo", category: "Ficção Literária", tags: ["América Latina", "Realismo Mágico", "Clássico"], similarTo: ["aut_001", "aut_002"] },
  { id: "aut_164", name: "Carlos Fuentes", category: "Ficção Literária", tags: ["América Latina", "Boom Latinoamericano"], similarTo: ["aut_003", "aut_163"] },
  { id: "aut_165", name: "Ernesto Sabato", category: "Ficção Literária", tags: ["América Latina", "Romance Psicológico"], similarTo: ["aut_004", "aut_039"] },
  { id: "aut_166", name: "Adolfo Bioy Casares", category: "Ficção Literária", tags: ["América Latina", "Fantástico"], similarTo: ["aut_002", "aut_165"] },
  { id: "aut_167", name: "Ricardo Piglia", category: "Ficção Literária", tags: ["América Latina", "Ensaios", "Metaliteratura"], similarTo: ["aut_006", "aut_002"] },
  { id: "aut_168", name: "César Aira", category: "Ficção Literária", tags: ["América Latina", "Vanguarda", "Prolífico"], similarTo: ["aut_010", "aut_167"] },
  { id: "aut_169", name: "Manuel Puig", category: "Ficção Literária", tags: ["América Latina", "Pop", "Vanguarda"], similarTo: ["aut_004", "aut_168"] },
  { id: "aut_170", name: "Horacio Quiroga", category: "Ficção Literária", tags: ["América Latina", "Terror", "Contos"], similarTo: ["aut_007", "aut_112"] },
  { id: "aut_171", name: "Juan Gabriel Vásquez", category: "Ficção Literária", tags: ["América Latina", "Contemporâneo", "Histórico"], similarTo: ["aut_009", "aut_006"] },
  { id: "aut_172", name: "Laura Esquivel", category: "Ficção Literária", tags: ["América Latina", "Realismo Mágico", "Romance"], similarTo: ["aut_005", "aut_001"] },

  // NACIONAL EXTRA (FUNDAÇÃO E CONTEMPORÂNEOS)
  { id: "aut_173", name: "João Ubaldo Ribeiro", category: "Ficção Literária", tags: ["Nacional", "Clássico", "Histórico"], similarTo: ["aut_018", "aut_014"] },
  { id: "aut_174", name: "Ariano Suassuna", category: "Ficção Literária", tags: ["Nacional", "Nordeste", "Dramaturgia"], similarTo: ["aut_013", "aut_173"] },
  { id: "aut_175", name: "Erico Verissimo", category: "Ficção Literária", tags: ["Nacional", "Histórico", "Épico"], similarTo: ["aut_018", "aut_012"] },
  { id: "aut_176", name: "Rubem Fonseca", category: "Ficção Literária", tags: ["Nacional", "Contos", "Brutalista", "Urbano"], similarTo: ["aut_016", "aut_128"] },
  { id: "aut_177", name: "Dalton Trevisan", category: "Ficção Literária", tags: ["Nacional", "Contos", "Minimalismo"], similarTo: ["aut_017", "aut_176"] },
  { id: "aut_178", name: "Lygia Bojunga", category: "Ficção Literária", tags: ["Nacional", "Infantojuvenil", "Realismo Mágico"], similarTo: ["aut_011", "aut_015"] },
  { id: "aut_179", name: "Milton Hatoum", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Memória"], similarTo: ["aut_017", "aut_173"] },
  { id: "aut_180", name: "Chico Buarque", category: "Ficção Literária", tags: ["Nacional", "Romance", "Prêmio Camões"], similarTo: ["aut_179", "aut_019"] },
  { id: "aut_181", name: "Bernardo Carvalho", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Cosmopolita"], similarTo: ["aut_179", "aut_026"] },
  { id: "aut_182", name: "Ana Maria Machado", category: "Ficção Literária", tags: ["Nacional", "Imortal da ABL", "Clássico Moderno"], similarTo: ["aut_178", "aut_015"] },
  { id: "aut_183", name: "Ignácio de Loyola Brandão", category: "Ficção Literária", tags: ["Nacional", "Distopia", "Crítica Social"], similarTo: ["aut_176", "aut_044"] },
  { id: "aut_184", name: "Moacyr Scliar", category: "Ficção Literária", tags: ["Nacional", "Realismo Mágico", "Cultura Judaica"], similarTo: ["aut_001", "aut_173"] },
  { id: "aut_185", name: "João Gilberto Noll", category: "Ficção Literária", tags: ["Nacional", "Introspectivo", "Prosa Poética"], similarTo: ["aut_011", "aut_017"] },
  { id: "aut_186", name: "Ana Paula Maia", category: "Ficção Literária", tags: ["Nacional", "Brutalista", "Contemporâneo"], similarTo: ["aut_176", "aut_021"] },
  { id: "aut_187", name: "Luiz Ruffato", category: "Ficção Literária", tags: ["Nacional", "Operário", "Urbano"], similarTo: ["aut_022", "aut_186"] },
  { id: "aut_188", name: "Daniel Galera", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Urbano"], similarTo: ["aut_181", "aut_022"] },
  { id: "aut_189", name: "Michel Laub", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Memória"], similarTo: ["aut_188", "aut_024"] },
  { id: "aut_190", name: "Andrea del Fuego", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Realismo Mágico"], similarTo: ["aut_025", "aut_023"] },
  { id: "aut_191", name: "Aline Bei", category: "Ficção Literária", tags: ["Nacional", "Prosa Poética", "Contemporâneo"], similarTo: ["aut_026", "aut_192"] },
  { id: "aut_192", name: "Luisa Geisler", category: "Ficção Literária", tags: ["Nacional", "Contemporâneo", "Jovem"], similarTo: ["aut_191", "aut_020"] },
  { id: "aut_193", name: "Marcelino Freire", category: "Ficção Literária", tags: ["Nacional", "Contos", "Urbano", "Oralidade"], similarTo: ["aut_022", "aut_176"] },
  { id: "aut_194", name: "Sérgio Sant'Anna", category: "Ficção Literária", tags: ["Nacional", "Contos", "Vanguarda"], similarTo: ["aut_176", "aut_177"] },

  // INTERNACIONAL & CLÁSSICOS EXTRA
  { id: "aut_195", name: "Marcel Proust", category: "Ficção Literária", tags: ["Clássico", "Memória", "Modernismo"], similarTo: ["aut_041", "aut_042"] },
  { id: "aut_196", name: "Jean-Jacques Rousseau", category: "Ficção Literária", tags: ["Clássico", "Iluminismo", "Filosófico"], similarTo: ["aut_043", "aut_046"] },
  { id: "aut_197", name: "Charles Dickens", category: "Ficção Literária", tags: ["Clássico", "Realismo", "Social"], similarTo: ["aut_198", "aut_201"] },
  { id: "aut_198", name: "Victor Hugo", category: "Ficção Literária", tags: ["Clássico", "Romantismo", "Épico"], similarTo: ["aut_197", "aut_199"] },
  { id: "aut_199", name: "Honoré de Balzac", category: "Ficção Literária", tags: ["Clássico", "Realismo Francês"], similarTo: ["aut_198", "aut_200"] },
  { id: "aut_200", name: "Gustave Flaubert", category: "Ficção Literária", tags: ["Clássico", "Realismo Francês", "Esteticismo"], similarTo: ["aut_199", "aut_039"] },
  { id: "aut_201", name: "Leon Tolstói", category: "Ficção Literária", tags: ["Clássico", "Russo", "Épico"], similarTo: ["aut_039", "aut_045"] },
  { id: "aut_202", name: "Anton Tchékhov", category: "Ficção Literária", tags: ["Clássico", "Russo", "Contos", "Realismo"], similarTo: ["aut_039", "aut_151"] },
  { id: "aut_203", name: "Nikolai Gogol", category: "Ficção Literária", tags: ["Clássico", "Russo", "Sátira"], similarTo: ["aut_202", "aut_040"] },
  { id: "aut_204", name: "Jane Austen", category: "Ficção Literária", tags: ["Clássico", "Romance de Costumes"], similarTo: ["aut_205", "aut_197"] },
  { id: "aut_205", name: "Emily Brontë", category: "Ficção Literária", tags: ["Clássico", "Gótico", "Romantismo"], similarTo: ["aut_204", "aut_206"] },
  { id: "aut_206", name: "Mary Shelley", category: "Ficção Literária", tags: ["Clássico", "Gótico", "Sci-Fi Pioneiro"], similarTo: ["aut_205", "aut_207"] },
  { id: "aut_207", name: "Bram Stoker", category: "Ficção Literária", tags: ["Clássico", "Gótico", "Terror"], similarTo: ["aut_206", "aut_109"] },
  { id: "aut_208", name: "Oscar Wilde", category: "Ficção Literária", tags: ["Clássico", "Esteticismo", "Dramaturgia"], similarTo: ["aut_200", "aut_207"] },
  { id: "aut_209", name: "Milan Kundera", category: "Ficção Literária", tags: ["Internacional", "Filosófico", "Política"], similarTo: ["aut_028", "aut_046"] },
  { id: "aut_210", name: "Salman Rushdie", category: "Ficção Literária", tags: ["Internacional", "Realismo Mágico", "Política"], similarTo: ["aut_001", "aut_211"] },
  { id: "aut_211", name: "V.S. Naipaul", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Pós-Colonial"], similarTo: ["aut_210", "aut_027"] },
  { id: "aut_212", name: "Ian McEwan", category: "Ficção Literária", tags: ["Internacional", "Contemporâneo", "Psicológico"], similarTo: ["aut_213", "aut_028"] },
  { id: "aut_213", name: "Julian Barnes", category: "Ficção Literária", tags: ["Internacional", "Contemporâneo", "Ensaios"], similarTo: ["aut_212", "aut_214"] },
  { id: "aut_214", name: "Martin Amis", category: "Ficção Literária", tags: ["Internacional", "Sátira", "Pós-Moderno"], similarTo: ["aut_213", "aut_215"] },
  { id: "aut_215", name: "Zadie Smith", category: "Ficção Literária", tags: ["Internacional", "Urbano", "Multicultural"], similarTo: ["aut_214", "aut_032"] },
  { id: "aut_216", name: "Margaret Atwood", category: "Ficção Literária", tags: ["Internacional", "Distopia", "Feminismo"], similarTo: ["aut_031", "aut_044"] },
  { id: "aut_217", name: "Alice Munro", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Contos"], similarTo: ["aut_216", "aut_034"] },
  { id: "aut_218", name: "Toni Morrison", category: "Ficção Literária", tags: ["Internacional", "Nobel", "Romance Americano"], similarTo: ["aut_032", "aut_219"] },
  { id: "aut_219", name: "William Faulkner", category: "Ficção Literária", tags: ["Clássico", "Modernismo", "Romance Americano"], similarTo: ["aut_042", "aut_028"] },
  { id: "aut_220", name: "F. Scott Fitzgerald", category: "Ficção Literária", tags: ["Clássico", "Romance Americano", "Era do Jazz"], similarTo: ["aut_150", "aut_151"] },
  { id: "aut_221", name: "John Steinbeck", category: "Ficção Literária", tags: ["Clássico", "Romance Americano", "Social"], similarTo: ["aut_150", "aut_219"] },
  { id: "aut_222", name: "Jack Kerouac", category: "Ficção Literária", tags: ["Geração Beat", "Romance Americano", "Viagem"], similarTo: ["aut_223", "aut_151"] },
  { id: "aut_223", name: "Charles Bukowski", category: "Ficção Literária", tags: ["Realismo Sujo", "Urbano", "Poesia"], similarTo: ["aut_222", "aut_224"] },
  { id: "aut_224", name: "John Fante", category: "Ficção Literária", tags: ["Realismo Sujo", "Romance Americano"], similarTo: ["aut_223", "aut_151"] },
  { id: "aut_225", name: "Raymond Carver", category: "Ficção Literária", tags: ["Contos", "Minimalismo", "Realismo Sujo"], similarTo: ["aut_224", "aut_150"] },
  { id: "aut_226", name: "Richard Ford", category: "Ficção Literária", tags: ["Romance Americano", "Contemporâneo"], similarTo: ["aut_225", "aut_028"] },
  { id: "aut_227", name: "John Updike", category: "Ficção Literária", tags: ["Romance Americano", "Subúrbio"], similarTo: ["aut_028", "aut_226"] },
  { id: "aut_228", name: "Saul Bellow", category: "Ficção Literária", tags: ["Nobel", "Romance Americano"], similarTo: ["aut_028", "aut_227"] },
  { id: "aut_229", name: "Thomas Pynchon", category: "Ficção Literária", tags: ["Pós-Modernismo", "Denso", "Romance Americano"], similarTo: ["aut_230", "aut_042"] },
  { id: "aut_230", name: "Don DeLillo", category: "Ficção Literária", tags: ["Pós-Modernismo", "Paranoia", "Romance Americano"], similarTo: ["aut_229", "aut_028"] },
  { id: "aut_231", name: "David Foster Wallace", category: "Ficção Literária", tags: ["Pós-Modernismo", "Ensaios", "Denso"], similarTo: ["aut_230", "aut_232"] },
  { id: "aut_232", name: "Jonathan Franzen", category: "Ficção Literária", tags: ["Romance Americano", "Contemporâneo", "Familiar"], similarTo: ["aut_231", "aut_028"] },
  { id: "aut_233", name: "Paul Auster", category: "Ficção Literária", tags: ["Pós-Modernismo", "Urbano", "Nova York"], similarTo: ["aut_230", "aut_212"] },
  { id: "aut_234", name: "Jeffrey Eugenides", category: "Ficção Literária", tags: ["Romance Americano", "Contemporâneo"], similarTo: ["aut_232", "aut_235"] },
  { id: "aut_235", name: "Donna Tartt", category: "Ficção Literária", tags: ["Romance Americano", "Dark Academia", "Denso"], similarTo: ["aut_234", "aut_232"] },

  // GENERO: SCI-FI / FANTASY / SUSPENSE / COMERCIAL (EXTRA)
  { id: "aut_236", name: "H.G. Wells", category: "Ficção Científica", tags: ["Clássico", "Viagem no Tempo"], similarTo: ["aut_237", "aut_097"] },
  { id: "aut_237", name: "Jules Verne", category: "Ficção Científica", tags: ["Clássico", "Aventura"], similarTo: ["aut_236", "aut_206"] },
  { id: "aut_238", name: "Ray Bradbury", category: "Ficção Científica", tags: ["Distopia", "Clássico", "Prosa Poética"], similarTo: ["aut_044", "aut_097"] },
  { id: "aut_239", name: "Aldous Huxley", category: "Ficção Científica", tags: ["Distopia", "Filosófico"], similarTo: ["aut_044", "aut_238"] },
  { id: "aut_240", name: "Kurt Vonnegut", category: "Ficção Científica", tags: ["Sátira", "Antiguerra"], similarTo: ["aut_238", "aut_230"] },
  { id: "aut_241", name: "Douglas Adams", category: "Ficção Científica", tags: ["Comédia", "Espacial"], similarTo: ["aut_240", "aut_242"] },
  { id: "aut_242", name: "Terry Pratchett", category: "Fantasia Épica", tags: ["Comédia", "Mundo Disco"], similarTo: ["aut_241", "aut_092"] },
  { id: "aut_243", name: "Robert Jordan", category: "Fantasia Épica", tags: ["Alta Fantasia", "Épico", "Roda do Tempo"], similarTo: ["aut_088", "aut_090"] },
  { id: "aut_244", name: "Robin Hobb", category: "Fantasia Épica", tags: ["Alta Fantasia", "Personagens Densos"], similarTo: ["aut_089", "aut_091"] },
  { id: "aut_245", name: "N.K. Jemisin", category: "Fantasia Épica", tags: ["Fantasia Moderna", "Hugo Award", "Sombrio"], similarTo: ["aut_101", "aut_094"] },
  { id: "aut_246", name: "Octavia Butler", category: "Ficção Científica", tags: ["Afrofuturismo", "Distopia"], similarTo: ["aut_101", "aut_216"] },
  { id: "aut_247", name: "Richard Matheson", category: "Terror / Horror", tags: ["Sci-Fi Terror", "Vampiros"], similarTo: ["aut_106", "aut_238"] },
  { id: "aut_248", name: "Edgar Allan Poe", category: "Terror / Horror", tags: ["Clássico", "Gótico", "Contos"], similarTo: ["aut_112", "aut_207"] },
  { id: "aut_249", name: "Sidney Sheldon", category: "Suspense / Thriller", tags: ["Bestseller", "Mistério", "Comercial"], similarTo: ["aut_122", "aut_250"] },
  { id: "aut_250", name: "John le Carré", category: "Suspense / Thriller", tags: ["Espionagem", "Guerra Fria"], similarTo: ["aut_125", "aut_251"] },
  { id: "aut_251", name: "Tom Clancy", category: "Suspense / Thriller", tags: ["Thriller Tecnológico", "Militar"], similarTo: ["aut_250", "aut_252"] },
  { id: "aut_252", name: "Michael Crichton", category: "Ficção Científica", tags: ["Sci-Fi Thriller", "Bestseller"], similarTo: ["aut_122", "aut_104"] },
  { id: "aut_253", name: "Ken Follett", category: "Suspense / Thriller", tags: ["Ficção Histórica", "Bestseller"], similarTo: ["aut_057", "aut_249"] },
  { id: "aut_254", name: "Nora Roberts", category: "Romance Comercial", tags: ["Romance Policial", "Bestseller"], similarTo: ["aut_055", "aut_249"] },
  { id: "aut_255", name: "Danielle Steel", category: "Romance Comercial", tags: ["Drama", "Bestseller"], similarTo: ["aut_254", "aut_055"] },

  // POESIA
  { id: "aut_274", name: "Carlos Drummond de Andrade", category: "Poesia", tags: ["Nacional", "Clássico", "Modernismo"], similarTo: ["aut_275", "aut_288"] },
  { id: "aut_275", name: "Fernando Pessoa", category: "Poesia", tags: ["Internacional", "Clássico", "Heterônimos"], similarTo: ["aut_274", "aut_277"] },
  { id: "aut_276", name: "Charles Baudelaire", category: "Poesia", tags: ["Internacional", "Clássico", "Simbolismo"], similarTo: ["aut_277", "aut_141"] },
  { id: "aut_277", name: "Arthur Rimbaud", category: "Poesia", tags: ["Internacional", "Clássico", "Simbolismo"], similarTo: ["aut_276", "aut_278"] },
  { id: "aut_278", name: "Homero", category: "Poesia", tags: ["Clássico", "Épico", "Grego"], similarTo: ["aut_279", "aut_275"] },
  { id: "aut_279", name: "Dante Alighieri", category: "Poesia", tags: ["Clássico", "Épico", "Renascença"], similarTo: ["aut_278", "aut_280"] },
  { id: "aut_280", name: "William Shakespeare", category: "Poesia", tags: ["Clássico", "Dramaturgia", "Sonetos"], similarTo: ["aut_279", "aut_198"] },
  { id: "aut_281", name: "John Milton", category: "Poesia", tags: ["Clássico", "Épico", "Inglês"], similarTo: ["aut_280", "aut_279"] },
  { id: "aut_282", name: "Walt Whitman", category: "Poesia", tags: ["Internacional", "Verso Livre", "Americano"], similarTo: ["aut_283", "aut_274"] },
  { id: "aut_283", name: "Emily Dickinson", category: "Poesia", tags: ["Internacional", "Introspectivo", "Americano"], similarTo: ["aut_282", "aut_285"] },
  { id: "aut_284", name: "T.S. Eliot", category: "Poesia", tags: ["Internacional", "Modernismo", "Denso"], similarTo: ["aut_285", "aut_274"] },
  { id: "aut_285", name: "Ezra Pound", category: "Poesia", tags: ["Internacional", "Modernismo", "Vanguarda"], similarTo: ["aut_284", "aut_282"] },
  { id: "aut_286", name: "W.H. Auden", category: "Poesia", tags: ["Internacional", "Modernismo", "Social"], similarTo: ["aut_284", "aut_287"] },
  { id: "aut_287", name: "Sylvia Plath", category: "Poesia", tags: ["Internacional", "Confessional", "Denso"], similarTo: ["aut_283", "aut_288"] },
  { id: "aut_288", name: "Anne Sexton", category: "Poesia", tags: ["Internacional", "Confessional"], similarTo: ["aut_287", "aut_289"] },
  { id: "aut_289", name: "Allen Ginsberg", category: "Poesia", tags: ["Geração Beat", "Verso Livre", "Urbano"], similarTo: ["aut_282", "aut_222"] },
  { id: "aut_290", name: "Pablo Neruda", category: "Poesia", tags: ["América Latina", "Nobel", "Lírico"], similarTo: ["aut_291", "aut_274"] },
  { id: "aut_291", name: "Federico García Lorca", category: "Poesia", tags: ["Internacional", "Lírico", "Espanhol"], similarTo: ["aut_290", "aut_274"] },
  { id: "aut_292", name: "Octavio Paz", category: "Poesia", tags: ["América Latina", "Ensaios", "Nobel"], similarTo: ["aut_290", "aut_002"] },
  { id: "aut_293", name: "Vinicius de Moraes", category: "Poesia", tags: ["Nacional", "Lírico", "Música"], similarTo: ["aut_274", "aut_294"] },
  { id: "aut_294", name: "Cecília Meireles", category: "Poesia", tags: ["Nacional", "Introspectivo", "Lírico"], similarTo: ["aut_274", "aut_293"] },
  { id: "aut_295", name: "João Cabral de Melo Neto", category: "Poesia", tags: ["Nacional", "Objetivismo", "Austero"], similarTo: ["aut_274", "aut_150"] },
  { id: "aut_296", name: "Manuel Bandeira", category: "Poesia", tags: ["Nacional", "Modernismo", "Lírico"], similarTo: ["aut_274", "aut_293"] },
  { id: "aut_297", name: "Ferreira Gullar", category: "Poesia", tags: ["Nacional", "Neoconcretismo", "Social"], similarTo: ["aut_295", "aut_274"] },
  { id: "aut_298", name: "Manoel de Barros", category: "Poesia", tags: ["Nacional", "Pantanal", "Linguagem"], similarTo: ["aut_013", "aut_274"] },
  { id: "aut_299", name: "Paulo Leminski", category: "Poesia", tags: ["Nacional", "Concretismo", "Pop"], similarTo: ["aut_300", "aut_297"] },
  { id: "aut_300", name: "Ana Cristina Cesar", category: "Poesia", tags: ["Nacional", "Poesia Marginal", "Confessional"], similarTo: ["aut_287", "aut_299"] },
];

export function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const catalogByName = new Map(
  catalogAuthors.map((author) => [normalizeSearch(author.name), author]),
);

const catalogById = new Map(
  catalogAuthors.map((author) => [author.id, author]),
);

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

  return catalogByName.get(needle);
}

export function findCatalogAuthorById(id: string) {
  return catalogById.get(id);
}

export function getAuthorProperties(names: string[]) {
  const ids = new Set<string>();
  const categories = new Set<string>();
  const tags = new Set<string>();
  const similarTo = new Set<string>();

  for (const name of names) {
    const catalogAuthor = findCatalogAuthor(name);
    if (!catalogAuthor) continue;

    ids.add(catalogAuthor.id);
    if (catalogAuthor.category) categories.add(catalogAuthor.category);
    for (const tag of catalogAuthor.tags) tags.add(tag);
    for (const id of catalogAuthor.similarTo ?? []) similarTo.add(id);
  }

  return { ids, categories, tags, similarTo };
}
