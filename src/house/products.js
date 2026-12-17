import { supabase } from '../supabase.js';
import { storeProducts } from './stores.js';

// Tipos de móvel a que um produto pode pertencer
export const kinds = [
  ['sofa', 'Sofá'], ['bed', 'Cama'], ['table', 'Mesa de centro'], ['diningTable', 'Mesa de jantar'], ['chair', 'Cadeira'],
  ['desk', 'Secretária'], ['shelf', 'Estante'], ['nightstand', 'Mesa de cabeceira'], ['lamp', 'Candeeiro'], ['rug', 'Tapete'],
  ['plant', 'Planta'], ['art', 'Quadro'], ['counter', 'Bancada'], ['fridge', 'Frigorífico'], ['bathtub', 'Banheira'],
  ['vanity', 'Lavatório'], ['toilet', 'Sanita'], ['tv', 'Televisão'], ['ps5', 'PS5'], ['computer', 'Computador'],
  ['gamingChair', 'Cadeira gaming'], ['speaker', 'Coluna de som'], ['wardrobe', 'Roupeiro'], ['washer', 'Máquina de lavar'],
  ['microwave', 'Micro-ondas'], ['coffee', 'Máquina de café'], ['mirror', 'Espelho'], ['puff', 'Pufe'],
];

export const fromRow = (row) => ({
  id: row.id, name: row.name, store: row.store, kind: row.kind, style: row.style, colour: row.colour,
  price: row.price === null ? null : Number(row.price), url: row.url, photo: row.photo, model: row.model_url,
});

export async function loadProducts() {
  if (!supabase) return storeProducts;
  const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
  // sem a tabela criada, o site funciona na mesma, só sem produtos
  return error ? storeProducts : [...data.map(fromRow), ...storeProducts];
}

export const price = (value) => (value ? value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' }) : '');
