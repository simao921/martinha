export const WHATSAPP = '351969060974';
export const MAX_FLOORS = 4;
export const MAX_ROOMS = 12;
export const budgets = ['Até 500€', '500€ a 1.500€', 'Quero conversar'];

// Cores das peças (não da casa: a Marta's Home faz interiores, não obras)
export const colours = [
  ['Terracota', '#b8694a'], ['Verde salva', '#6f8466'], ['Rosa velho', '#c48684'], ['Azul noite', '#47607c'],
  ['Mostarda', '#c99a3d'], ['Cinza pedra', '#8f8a80'], ['Creme', '#e9dfc9'], ['Carvão', '#3d3b38'],
];

export const styles = {
  sofa: [['sofa', 'Clássico'], ['sofaL', 'Chaise longue'], ['sofaRound', 'Redondo']],
  bed: [['bed', 'Estofada'], ['bedWood', 'Madeira'], ['bedCanopy', 'Dossel']],
  table: [['table', 'Redonda'], ['tableSquare', 'Retangular']],
  lamp: [['lamp', 'De pé'], ['lampArc', 'Em arco']],
  rug: [['rug', 'Redondo'], ['rugSquare', 'Retangular']],
  tv: [['tv', '55 polegadas'], ['tvBig', '75 polegadas']],
  chair: [['chair', 'Simples'], ['chairRound', 'Giratória']],
};

// Cada cómodo mede 7 x 5.6. Peça: [chave, nome, modelo, x, z, rotação, altura]
export const roomTypes = {
  sala: {
    label: 'Sala', accent: '#b8694a', wall: '#ece3d3', floor: '#c9a67a',
    title: 'A sala onde apetece ficar', text: 'Visitas, sestas e conversas compridas.',
    items: [['sofa', 'Sofá', 'sofa', -0.3, -1.6, 0, 0], ['tapete', 'Tapete', 'rug', -0.2, 0.4, 0, 0], ['mesa', 'Mesa de centro', 'table', -0.2, 0.4, 0, 0], ['candeeiro', 'Candeeiro', 'lamp', 2.4, -1.9, 0, 0], ['planta', 'Planta', 'plant', -2.8, -2, 0, 0], ['quadro', 'Quadro', 'art', -0.3, -2.68, 0, 2.3], ['tv', 'Televisão', 'tv', -3.05, 0.2, Math.PI / 2, 0], ['ps5', 'PS5', 'ps5', -3.05, 2, Math.PI / 2, 0]],
  },
  cozinha: {
    label: 'Cozinha', accent: '#c99a3d', wall: '#dfe2d3', floor: '#d9d2c2',
    title: 'Uma cozinha que trabalha contigo', text: 'Arrumação à mão e uma mesa onde cabem todos.',
    items: [['bancada', 'Bancada com arrumação', 'counter', -0.9, -2.2, 0, 0], ['frigorifico', 'Zona do frigorífico', 'fridge', 2.6, -2.2, 0, 0], ['mesa', 'Mesa de jantar', 'diningTable', 0.2, 0.3, 0, 0], ['cadeira', 'Cadeiras', 'chair', 0.2, 1.4, 0, 0], ['planta', 'Planta', 'plant', -2.8, 1.4, 0, 0]],
  },
  quarto: {
    label: 'Quarto', accent: '#c48684', wall: '#efe0d8', floor: '#bd9670',
    title: 'Um quarto para desligar', text: 'Luz baixa, têxteis macios e nada a mais.',
    items: [['cama', 'Cama', 'bed', 0.1, -1.1, 0, 0], ['cabeceira', 'Mesa de cabeceira', 'nightstand', -1.9, -2.2, 0, 0], ['estante', 'Estante', 'shelf', -3.1, 0.6, Math.PI / 2, 0], ['tapete', 'Tapete', 'rug', 0.1, 0.9, 0, 0], ['quadro', 'Quadro', 'art', 2.1, -2.68, 0, 2.1]],
  },
  banho: {
    label: 'Casa de banho', accent: '#47607c', wall: '#d5e0e0', floor: '#a9bdb8',
    title: 'Cinco minutos de spa', text: 'Pouco espaço, bem pensado.',
    items: [['banheira', 'Banheira', 'bathtub', -0.8, -2, 0, 0], ['lavatorio', 'Móvel com lavatório', 'vanity', -3, 0.4, Math.PI / 2, 0], ['sanita', 'Sanita', 'toilet', 2.4, -1.9, 0, 0], ['planta', 'Planta', 'plant', 2.5, 1.2, 0, 0]],
  },
  escritorio: {
    label: 'Escritório', accent: '#6f8466', wall: '#e5ddcf', floor: '#c2a27d',
    title: 'O teu canto para criar', text: 'Trabalhar, estudar ou inventar coisas.',
    items: [['secretaria', 'Secretária', 'desk', 0, -2.1, 0, 0], ['cadeira', 'Cadeira', 'chair', 0, -0.9, 0, 0], ['biblioteca', 'Biblioteca', 'shelf', -3.1, -0.4, Math.PI / 2, 0], ['candeeiro', 'Candeeiro', 'lamp', 2.3, -2, 0, 0], ['planta', 'Planta', 'plant', 2.6, 1.2, 0, 0]],
  },
  varanda: {
    label: 'Varanda', accent: '#6f8466', wall: '#ded7c6', floor: '#a8855f',
    title: 'Lá fora também é casa', text: 'Café da manhã e noites de verão.',
    items: [['sofa', 'Sofá de exterior', 'sofaL', -1.4, -1.6, 0, 0], ['mesa', 'Mesa', 'table', 0.8, 0.2, 0, 0], ['cadeira', 'Cadeira', 'chairRound', 2.3, 0.3, Math.PI / 2, 0], ['vaso', 'Vaso grande', 'plant', 2.8, -2, 0, 0]],
  },
};

// Móveis que se podem juntar a qualquer cómodo
export const library = [
  ['Sofá', 'sofa'], ['Cadeira', 'chair'], ['Cama', 'bed'], ['Mesa', 'table'], ['Mesa de jantar', 'diningTable'],
  ['Secretária', 'desk'], ['Estante', 'shelf'], ['Candeeiro', 'lamp'], ['Planta', 'plant'], ['Tapete', 'rug'],
  ['Quadro', 'art'], ['Mesa de cabeceira', 'nightstand'], ['Bancada', 'counter'],
  ['Televisão', 'tv'], ['PS5', 'ps5'], ['Computador gaming', 'computer'], ['Cadeira gaming', 'gamingChair'], ['Coluna de som', 'speaker'],
  ['Roupeiro', 'wardrobe'], ['Máquina de lavar', 'washer'], ['Micro-ondas', 'microwave'], ['Máquina de café', 'coffee'],
  ['Espelho', 'mirror'], ['Pufe', 'puff'], ['Frigorífico', 'fridge'],
];

// Junta a cada cómodo escolhido o seu nome e as suas peças
export function describe(rooms, floors, added = {}, hidden = {}) {
  const seen = {};
  return rooms.map((room) => {
    const type = roomTypes[room.type];
    seen[room.type] = (seen[room.type] || 0) + 1;
    const fallback = seen[room.type] > 1 ? `${type.label} ${seen[room.type]}` : type.label;
    return {
      ...room,
      ...type,
      level: Math.min(room.level, floors - 1),
      name: room.name.trim() || fallback,
      fallback,
      items: [
        ...type.items.map(([key, name, kind, x, z, angle, y]) => ({ id: `${room.id}:${key}`, key, name, kind, x, z, angle, y })),
        ...(added[room.id] || []).map((piece, i) => ({
          id: `${room.id}:${piece.key}`, key: piece.kind, name: piece.name, kind: piece.kind,
          x: ((i % 4) - 1.5) * 1.3, z: piece.kind === 'art' ? -2.68 : 1.6, angle: 0, y: piece.kind === 'art' ? 2.2 : 0,
        })),
      ].filter((item) => !hidden[item.id]),
    };
  });
}

export const levelName = (level) => (level === 0 ? 'Rés-do-chão' : `${level}.º andar`);

const nameOf = (list, value) => list.find(([, v]) => v === value)?.[0];

export function whatsappLink({ arranged, rooms, floors, cart, custom, name, place, budget, notes }) {
  const lines = ["Olá Marta's Home! Gostava de receber uma proposta de interiores.", '', `Nome: ${name}`];
  if (place) lines.push(`Localidade: ${place}`);
  lines.push(`Orçamento: ${budget}`, `A casa tem ${floors} ${floors === 1 ? 'andar' : 'andares'}`);
  rooms.forEach((room) => {
    lines.push('', `${room.name}${floors > 1 ? ` (${levelName(room.level)})` : ''}`);
    const chosen = room.items.filter((item) => cart[item.id]);
    if (!chosen.length) lines.push('- a definir convosco');
    chosen.forEach(({ id, name: label, kind }) => {
      const own = custom[id] || {};
      const shape = Object.values(styles).flat().find(([v]) => v === (own.style || kind))?.[1];
      const details = [own.style && shape, own.colour && nameOf(colours, own.colour)].filter(Boolean).join(', ');
      lines.push(`- ${cart[id]}x ${label}${own.product ? `: ${own.product}${own.price ? ` (${own.price}€)` : ''}` : ''}${details ? ` (${details})` : ''}`);
      if (own.store || own.link) lines.push(`  Loja: ${[own.store, own.link].filter(Boolean).join(' ')}`);
      if (own.photo && !own.product) lines.push('  (envio a foto desta peça na conversa)');
    });
  });
  if (arranged) lines.push('', 'Arrumei os móveis à minha maneira no site.');
  if (notes) lines.push('', `Notas: ${notes}`);
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}
