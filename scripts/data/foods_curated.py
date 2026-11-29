"""Curated list of ~70 everyday foods (docs/escopo.md 5.2).

Nutrition per 100 g: TACO 4th edition (NEPA/Unicamp, 2011). Household measures in grams: IBGE,
POF 2008-2009, "Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil".
Exception chosen by the owner: milk and kefir come from USDA FoodData Central, because the TACO
has no values for cow milk ("em reavaliacao") and no kefir.

Each entry: slug, name, group, source, pof=(food code, preparation prefix), measures, flags.
"""


def M(ibge, one, many, phrase_one=None, phrase_many=None):
    """IBGE measure name -> Portuguese labels (singular, plural).

    phrase_one / phrase_many: sentence forms when the measure is the food itself ("ovo cozido").
    """
    return (ibge, one, many, phrase_one, phrase_many)


SOPA = M("COLHER DE SOPA", "colher de sopa", "colheres de sopa")
SERVIR = M("COLHER DE ARROZ/SERVIR", "colher de servir", "colheres de servir")
SOBREMESA = M("COLHER DE SOBREMESA", "colher de sobremesa", "colheres de sobremesa")
CHA = M("COLHER DE CHA", "colher de chá", "colheres de chá")
FATIA = M("FATIA", "fatia", "fatias")
PRATO = M("PRATO RASO", "prato raso", "pratos rasos")
COPO = M("COPO AMERICANO", "copo", "copos")
FILE = M("FILE", "filé", "filés")
BIFE = M("BIFE", "bife", "bifes")
PORCAO = M("PORCAO", "porção", "porções")
NA = "NAO SE APLICA"


def f(slug, name, group, src, pof, measures, common=False, max_g=None, note=None, protein_source=None):
    """protein_source=True forces the flag where the scope names the food as a protein source."""
    return dict(slug=slug, name=name, group=group, src=src, pof=pof, measures=measures,
                common=common, max_g=max_g, note=note, protein_source=protein_source)


def TACO(code):
    return ("taco", code)


def USDA(fdc_id, kcal, protein, carb, fat):
    return ("usda", fdc_id, kcal, protein, carb, fat)


FOODS = [
    # ---- carbohydrates ----
    f("arroz-branco", "Arroz branco cozido", "carb", TACO(3), (6300101, NA), [SOPA, SERVIR, PRATO], common=True),
    f("arroz-integral", "Arroz integral cozido", "carb", TACO(1), (6300201, NA), [SOPA, SERVIR, PRATO]),
    f("pao-de-forma", "Pão de forma", "carb", TACO(52), (8000501, NA), [FATIA], common=True,
      note="A TACO só traz o pão de forma integral; é usado para qualquer pão de forma."),
    f("pao-frances", "Pão francês", "carb", TACO(53), (8000105, NA), [M("UNIDADE", "pão", "pães", "pão francês", "pães franceses"), FATIA], common=True),
    f("aveia-flocos", "Aveia em flocos", "carb", TACO(7), (6500401, NA), [SOPA]),
    f("cuscuz-milho", "Cuscuz de milho", "carb", TACO(533), (6902901, NA), [FATIA, SOPA]),
    f("batata-inglesa-cozida", "Batata inglesa cozida", "carb", TACO(91), (6400101, "CROZIDO"),
      [M("UNIDADE PEQUENA", "batata pequena", "batatas pequenas"), M("UNIDADE", "batata", "batatas"), SOPA]),
    f("batata-doce-cozida", "Batata-doce cozida", "carb", TACO(88), (6400401, "CROZIDO"), [FATIA, SOPA]),
    f("mandioca-cozida", "Mandioca cozida", "carb", TACO(129), (6400601, "CROZIDO"), [M("PEDACO", "pedaço", "pedaços"), SOPA]),
    f("biscoito-cream-cracker", "Biscoito cream cracker", "carb", TACO(13), (8002201, NA), [M("UNIDADE", "biscoito", "biscoitos")]),
    f("torrada", "Torrada de pão francês", "carb", TACO(63), (8001901, NA), [M("UNIDADE", "torrada", "torradas")]),
    # ---- pulses ----
    f("feijao-carioca", "Feijão carioca cozido", "pulse", TACO(561), (6303102, NA), [M("CONCHA", "concha", "conchas"), SOPA], common=True),
    f("feijao-preto", "Feijão preto cozido", "pulse", TACO(567), (6303102, NA), [M("CONCHA", "concha", "conchas"), SOPA]),
    f("lentilha-cozida", "Lentilha cozida", "pulse", TACO(577), (6302901, NA), [M("CONCHA", "concha", "conchas"), SOPA]),
    # ---- fruit ----
    f("banana-prata", "Banana prata", "fruit", TACO(182), (6801101, "CRU"),
      [M("UNIDADE", "banana", "bananas", "banana prata", "bananas prata"), M("UNIDADE PEQUENA", "banana pequena", "bananas pequenas", "banana prata pequena", "bananas prata pequenas")], common=True),
    f("banana-nanica", "Banana nanica", "fruit", TACO(179), (6801101, "CRU"),
      [M("UNIDADE", "banana", "bananas"), M("UNIDADE PEQUENA", "banana pequena", "bananas pequenas")]),
    f("maca", "Maçã", "fruit", TACO(222), (6803001, NA),
      [M("UNIDADE", "maçã", "maçãs", "maçã", "maçãs"), M("UNIDADE PEQUENA", "maçã pequena", "maçãs pequenas")], common=True),
    f("mamao-formosa", "Mamão formosa", "fruit", TACO(225), (6803101, NA), [FATIA, M("PEDACO", "pedaço", "pedaços")]),
    f("laranja", "Laranja", "fruit", TACO(208), (6801801, NA),
      [M("UNIDADE", "laranja", "laranjas"), M("UNIDADE PEQUENA", "laranja pequena", "laranjas pequenas")]),
    f("manga", "Manga", "fruit", TACO(231), (6803201, NA), [M("UNIDADE", "manga", "mangas"), M("BANDA", "banda", "bandas")]),
    f("morango", "Morango", "fruit", TACO(239), (6805201, NA),
      [M("UNIDADE", "morango", "morangos"), M("XICARA DE CHA", "xícara de chá", "xícaras de chá")]),
    f("uva", "Uva", "fruit", TACO(256), (6803901, NA), [M("CACHO", "cacho", "cachos"), M("UNIDADE", "uva", "uvas")]),
    f("abacaxi", "Abacaxi", "fruit", TACO(164), (6802601, NA), [FATIA]),
    f("melancia", "Melancia", "fruit", TACO(235), (6803401, NA), [FATIA, M("PEDACO", "pedaço", "pedaços")]),
    f("melao", "Melão", "fruit", TACO(236), (6803501, NA), [FATIA]),
    f("pera", "Pera", "fruit", TACO(243), (6803601, NA), [M("UNIDADE", "pera", "peras")]),
    f("kiwi", "Kiwi", "fruit", TACO(207), (6807801, NA), [M("UNIDADE", "kiwi", "kiwis")]),
    f("abacate", "Abacate", "fruit", TACO(163), (6802701, NA), [SOPA, M("METADE", "metade", "metades")]),
    f("mexerica", "Mexerica", "fruit", TACO(238), (6802202, NA), [M("UNIDADE", "mexerica", "mexericas")]),
    f("goiaba", "Goiaba vermelha", "fruit", TACO(200), (6804201, NA), [M("UNIDADE", "goiaba", "goiabas")]),
    # ---- protein ----
    f("ovo-cozido", "Ovo cozido", "protein", TACO(488), (7803301, "CROZIDO"), [M("UNIDADE", "ovo", "ovos", "ovo cozido", "ovos cozidos")], common=True, max_g=135),
    f("ovo-frito", "Ovo frito", "protein", TACO(490), (7803301, "FRITO"), [M("UNIDADE", "ovo", "ovos", "ovo frito", "ovos fritos")], common=True, max_g=150,
      protein_source=True, note="O escopo cita ovos como fonte de proteína; a porção do IBGE (1 ovo frito) ficaria abaixo de 10 g."),
    f("frango-file-grelhado", "Filé de frango grelhado", "protein", TACO(410), (7800402, "GRELHADO"),
      [M("UNIDADE", "filé", "filés", "filé de frango grelhado", "filés de frango grelhado"), M("UNIDADE PEQUENA", "filé pequeno", "filés pequenos")], common=True, max_g=200),
    f("frango-peito-cozido", "Frango cozido (peito)", "protein", TACO(408), (7800302, "CROZIDO"), [SOPA, PORCAO], max_g=200),
    f("frango-coxa-cozida", "Coxa de frango cozida, sem pele", "protein", TACO(398), (7800302, "CROZIDO"), [M("COXA", "coxa", "coxas")], max_g=200),
    f("carne-patinho-grelhado", "Patinho grelhado", "protein", TACO(377), (7100501, "GRELHADO"), [BIFE, FATIA], common=True, max_g=200),
    f("carne-alcatra-grelhada", "Alcatra grelhada", "protein", TACO(370), (7100301, "GRELHADO"), [BIFE, FATIA], max_g=200),
    f("file-mignon-grelhado", "Filé mignon grelhado", "protein", TACO(358), (7100101, "GRELHADO"), [BIFE], max_g=200),
    f("carne-moida-cozida", "Carne moída cozida", "protein", TACO(326), (7104301, "CROZIDO"), [SOPA, SERVIR], max_g=200),
    f("merluza-assada", "Merluza assada", "protein", TACO(301), (7200101, "GRELHADO"), [FILE], max_g=200),
    f("pintado-grelhado", "Pintado grelhado", "protein", TACO(313), (7400101, "GRELHADO"), [FILE], max_g=200),
    f("salmao-grelhado", "Salmão grelhado", "protein", TACO(317), (7200101, "GRELHADO"), [FILE], max_g=200),
    f("sardinha-conserva", "Sardinha em conserva", "protein", TACO(319), (7703002, NA), [M("UNIDADE", "sardinha", "sardinhas")], max_g=125),
    f("atum-conserva", "Atum em conserva", "protein", TACO(277), (7703402, NA), [SOPA, M("LATA (N. E.)", "lata", "latas")], max_g=135),
    f("presunto", "Presunto", "protein", TACO(439), (8102901, NA), [FATIA], max_g=90),
    # ---- dairy ----
    f("leite-integral", "Leite de vaca integral", "dairy", USDA(172217, 61, 3.15, 4.78, 3.27), (7900101, NA),
      [COPO, M("XICARA DE CHA", "xícara", "xícaras"), M("CANECA", "caneca", "canecas")], common=True, max_g=400,
      note="USDA FoodData Central 172217 (a TACO não traz valores para leite de vaca)."),
    f("leite-desnatado", "Leite de vaca desnatado", "dairy", USDA(173432, 35, 3.37, 4.86, 0.18), (7903601, NA),
      [COPO, M("XICARA DE CHA", "xícara", "xícaras"), M("CANECA", "caneca", "canecas")], max_g=400,
      note="USDA FoodData Central 173432 (a TACO não traz valores para leite de vaca)."),
    f("kefir", "Kefir", "dairy", USDA(170904, 43, 3.79, 4.77, 1.02), (7901204, NA),
      [COPO, M("POTE", "pote", "potes")], max_g=300,
      note="USDA FoodData Central 170904 (kefir não está na TACO); medidas do iogurte natural, pois o IBGE não traz kefir."),
    f("iogurte-natural", "Iogurte natural", "dairy", TACO(448), (7901204, NA), [M("POTE", "pote", "potes"), COPO, SOPA], common=True, max_g=400),
    f("iogurte-desnatado", "Iogurte natural desnatado", "dairy", TACO(449), (7901203, NA), [M("POTE", "pote", "potes"), COPO], max_g=400),
    f("leite-fermentado", "Leite fermentado", "dairy", TACO(460), (7901304, NA), [M("UNIDADE", "frasco", "frascos")]),
    f("queijo-minas-frescal", "Queijo minas frescal", "dairy", TACO(461), (7902001, NA), [FATIA], common=True, max_g=100),
    f("queijo-mussarela", "Queijo mussarela", "dairy", TACO(463), (7901801, NA), [FATIA], max_g=80),
    f("queijo-ricota", "Ricota", "dairy", TACO(469), (7902201, NA), [FATIA, SOPA], max_g=140),
    f("requeijao-cremoso", "Requeijão cremoso", "dairy", TACO(468), (7902901, NA), [SOPA, SOBREMESA], max_g=90),
    f("queijo-prato", "Queijo prato", "dairy", TACO(467), (7901701, NA), [FATIA], max_g=60),
    # ---- vegetables ----
    f("alface", "Alface", "vegetable", TACO(78), (6700101, NA), [M("FOLHA", "folha", "folhas"), PRATO]),
    f("tomate", "Tomate", "vegetable", TACO(157), (6705101, NA), [M("UNIDADE", "tomate", "tomates"), FATIA]),
    f("cenoura-cozida", "Cenoura cozida", "vegetable", TACO(109), (6401201, "CROZIDO"), [SOPA, M("UNIDADE", "cenoura", "cenouras")]),
    f("cenoura-crua", "Cenoura crua", "vegetable", TACO(110), (6401201, "CRU"), [SOPA, M("UNIDADE", "cenoura", "cenouras")]),
    f("brocolis-cozido", "Brócolis cozido", "vegetable", TACO(100), (6701704, "CROZIDO"), [M("RAMO", "ramo", "ramos"), SOPA]),
    f("abobrinha-refogada", "Abobrinha refogada", "vegetable", TACO(72), (6703701, "REFOGADO"), [SOPA, SERVIR]),
    f("couve-refogada", "Couve refogada", "vegetable", TACO(116), (6700501, "REFOGADO"), [SOPA, M("FOLHA", "folha", "folhas")]),
    f("beterraba-cozida", "Beterraba cozida", "vegetable", TACO(97), (6401101, "CROZIDO"), [FATIA, SOPA]),
    f("pepino", "Pepino", "vegetable", TACO(142), (6704001, NA), [M("UNIDADE", "pepino", "pepinos"), SOPA]),
    # ---- fats ----
    f("azeite-oliva", "Azeite de oliva", "fat", TACO(260), (8400101, NA), [SOPA, CHA]),
    f("manteiga", "Manteiga", "fat", TACO(261), (7901501, NA), [CHA, M("PONTA DE FACA", "ponta de faca", "pontas de faca")]),
    f("margarina", "Margarina", "fat", TACO(263), (7901602, NA), [CHA, M("PONTA DE FACA", "ponta de faca", "pontas de faca")]),
    # ---- other ----
    f("cafe", "Café (sem açúcar)", "other", TACO(471), (8501302, NA),
      [M("XICARA DE CAFE", "xícara de café", "xícaras de café"), COPO, M("CANECA", "caneca", "canecas")], common=True),
    f("acucar", "Açúcar", "other", TACO(494), (6906602, NA), [CHA, SOBREMESA]),
    f("mel", "Mel", "other", TACO(507), (6901602, NA), [CHA, SOPA]),
]
