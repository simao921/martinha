/**
 * Produtos de lojas parceiras. Vazio de propósito: só entram produtos reais.
 * Cada entrada aparece em "Personalizar" na peça indicada em itemId:
 * {
 *   itemId: 'sofa',            // chave da peça em data.js (sofa, cama, mesa…)
 *   store: 'Nome da loja',
 *   name: 'Nome do produto',
 *   url: 'https://...',        // página do produto
 *   price: 499,                // opcional, em euros
 *   colour: '#b8694a',         // opcional
 *   style: 'sofaL',            // opcional, formato mais parecido
 *   model: '/models/x.glb',    // opcional, modelo 3D real do produto
 * }
 */
export const storeProducts = [];
