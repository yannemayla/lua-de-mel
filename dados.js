/* Destinos de partida. Todos os valores são ESTIMATIVAS DE REFERÊNCIA em R$ (dez/2026),
   para comparar destinos entre si. Confira o preço real nos links de busca antes de decidir.
   Valores: voo = ida e volta por pessoa; hotel = diária do quarto (casal);
   transfer = transporte local total no período; comidaDia = por pessoa;
   passeios e refeições = por pessoa. */
window.DESTINOS = [
  {
    id: 'noronha', wiki: 'Fernando de Noronha', aero: 'FEN', nome: 'Fernando de Noronha', pais: 'Brasil', busca: 'Fernando de Noronha',
    melhorEpoca: 'setembro a março',
    resumo: 'Mar calmo, água clara e pouca gente. Ótimo para mergulho, praia e silêncio.',
    voo: 1600, hotel: 900, transfer: 250, comidaDia: 180,
    passeios: [['Mergulho com cilindro', 450], ['Passeio de barco e golfinhos', 300], ['Praia do Sancho e trilhas', 60]],
    refeicoes: [['Almoço na vila', 90], ['Jantar de frutos do mar', 160]]
  },
  {
    id: 'maldivas', wiki: 'Maldivas', aero: 'MLE', nome: 'Maldivas', pais: 'Maldivas', busca: 'Maldives',
    melhorEpoca: 'novembro a abril',
    resumo: 'Bangalôs sobre a água e o mar mais bonito do roteiro. Viagem cara, com tudo muito reservado.',
    voo: 6500, hotel: 3200, transfer: 600, comidaDia: 300,
    passeios: [['Mergulho com cilindro', 600], ['Passeio de barco ao pôr do sol', 450], ['Day trip para outra ilha', 350]],
    refeicoes: [['Jantar no resort', 250], ['Restaurante local', 120]]
  },
  {
    id: 'bali', wiki: 'Bali', aero: 'DPS', nome: 'Bali', pais: 'Indonésia', busca: 'Bali',
    melhorEpoca: 'abril a outubro',
    resumo: 'Templos, terraços de arroz, surfe e spa. Muito custo-benefício.',
    voo: 5200, hotel: 700, transfer: 350, comidaDia: 150,
    passeios: [['Templos e terraços de arroz (com guia)', 300], ['Aula de surfe', 250], ['Spa tradicional', 220]],
    refeicoes: [['Warung local', 40], ['Jantar à beira-mar', 130]]
  },
  {
    id: 'santorini', wiki: 'Santorini', aero: 'JTR', nome: 'Santorini', pais: 'Grécia', busca: 'Santorini',
    melhorEpoca: 'maio a outubro',
    resumo: 'Casas brancas, pôr do sol famoso e passeios de barco. Muito romântico, mas lotado no verão.',
    voo: 6400, hotel: 1300, transfer: 300, comidaDia: 280,
    passeios: [['Barco com pôr do sol', 500], ['Degustação de vinho', 280], ['Oia e Fira (com guia)', 150]],
    refeicoes: [['Taverna com vista', 150], ['Jantar gourmet', 320]]
  },
  {
    id: 'paris', wiki: 'Paris', aero: 'CDG', nome: 'Paris', pais: 'França', busca: 'Paris',
    melhorEpoca: 'abril a junho e setembro a outubro',
    resumo: 'Cafés, museus, Sena e gastronomia. Pode ser cara, mas tem opções para todos os bolsos.',
    voo: 5000, hotel: 1400, transfer: 300, comidaDia: 320,
    passeios: [['Museu do Louvre', 120], ['Cruzeiro no Sena', 140], ['Versalhes (ida e volta)', 260]],
    refeicoes: [['Bistrô no almoço', 140], ['Jantar em restaurante clássico', 280]]
  },
  {
    id: 'toscana', wiki: 'Toscana', aero: 'FLR', nome: 'Toscana', pais: 'Itália', busca: 'Florence', hotelBusca: 'Tuscany',
    melhorEpoca: 'abril a junho e setembro a outubro',
    resumo: 'Vinhos, paisagens de colina, agriturismos e cidades pequenas. Ótimo para desacelerar.',
    voo: 5300, hotel: 950, transfer: 800, comidaDia: 260,
    passeios: [['Degustação de vinho', 400], ['Aula de culinária', 450], ['San Gimignano (com guia)', 200]],
    refeicoes: [['Trattoria', 140], ['Jantar em agriturismo', 240]]
  },
  {
    id: 'cancun', wiki: 'Cancún', aero: 'CUN', nome: 'Cancún', pais: 'México', busca: 'Cancun',
    melhorEpoca: 'dezembro a abril',
    resumo: 'Resort all-inclusive, praia de águas claras e cenotes. Mais barato e prático.',
    voo: 2800, hotel: 1300, transfer: 250, comidaDia: 90,
    passeios: [['Cenotes e Tulum', 450], ['Chichén Itzá', 500], ['Mergulho em recife', 380]],
    refeicoes: [['Restaurante fora do resort', 180], ['Bebidas e extras', 120]]
  },
  {
    id: 'bonito', wiki: 'Bonito (Mato Grosso do Sul)', aero: 'CGR', nome: 'Bonito', pais: 'Brasil (MS)', busca: 'Campo Grande', hotelBusca: 'Bonito, Mato Grosso do Sul', termoFoto: 'Bonito Mato Grosso do Sul',
    melhorEpoca: 'abril a outubro',
    resumo: 'Rios cristalinos, flutuação e grutas. Precisa de carro para se locomover.',
    voo: 1300, hotel: 480, transfer: 900, comidaDia: 150,
    passeios: [['Flutuação no rio Sucuri', 550], ['Gruta do Lago Azul', 180], ['Rio da Prata e Buraco das Araras', 400]],
    refeicoes: [['Restaurante de peixe no rio', 120], ['Almoço regional', 80]]
  },
  {
    id: 'lisboa', wiki: 'Lisboa', aero: 'LIS', nome: 'Lisboa', pais: 'Portugal', busca: 'Lisbon',
    melhorEpoca: 'março a junho e setembro a outubro',
    resumo: 'Bairros de azulejo, fado, petiscos e Sintra por perto. Equilíbrio entre preço e charme.',
    voo: 4300, hotel: 750, transfer: 300, comidaDia: 220,
    passeios: [['Passeio de tuk-tuk', 150], ['Sintra com guia', 330], ['Casa de fado', 220]],
    refeicoes: [['Pastéis e petiscos', 80], ['Jantar de bacalhau', 190]]
  },
  {
    id: 'maceio', wiki: 'Maceió', aero: 'MCZ', nome: 'Maceió', pais: 'Brasil (AL)', busca: 'Maceió', hotelBusca: 'Maceió, Alagoas', termoFoto: 'Maceió praia Alagoas',
    melhorEpoca: 'setembro a março',
    resumo: 'Praias de água morna, piscinas naturais e moqueca. Voo direto do Rio e custo bem menor que o Nordeste de luxo.',
    voo: 1500, hotel: 600, transfer: 400, comidaDia: 140,
    passeios: [['Piscinas naturais de Maragogi (saída de van)', 350], ['Passeio de catamarã na Praia do Francês', 180], ['Lagoa do Mundaú e jangada', 150]],
    refeicoes: [['Moqueca alagoana', 90], ['Almoço na beira da praia', 70]]
  }
];
