import React, { useState } from 'react';
import { colours, styles } from './data.js';
import { storeProducts } from './stores.js';

// Reduz a foto antes de a guardar no telemóvel/computador
const shrink = (file) => new Promise((resolve, reject) => {
  const image = new Image();
  const url = URL.createObjectURL(file);
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = Math.round((360 * image.height) / image.width);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    resolve(canvas.toDataURL('image/jpeg', 0.8));
  };
  image.onerror = reject;
  image.src = url;
});

export default function ItemRow({ id, part, name, kind, quantity, own = {}, onAdd, onCustom }) {
  const [open, setOpen] = useState(false);
  const family = Object.values(styles).find((list) => list.some(([value]) => value === kind));
  const products = storeProducts.filter((product) => product.itemId === part);
  const set = (changes) => onCustom(id, { ...own, ...changes });

  return (
    <li className={quantity ? 'chosen' : ''}>
      <div className="house-row">
        <span>{name}{quantity ? <b>{quantity}x</b> : null}</span>
        <button type="button" className="house-edit" aria-expanded={open} onClick={() => setOpen(!open)}>Personalizar</button>
        <button type="button" onClick={onAdd}>{quantity ? 'Mais um' : 'Adicionar'}</button>
      </div>
      {open && (
        <div className="house-options">
          {family && (
            <div className="house-chips">
              {family.map(([value, label]) => (
                <button type="button" key={value} aria-pressed={(own.style || kind) === value} onClick={() => set({ style: value, model: '' })}>{label}</button>
              ))}
            </div>
          )}
          <div className="house-swatches" role="group" aria-label={`Cor de ${name}`}>
            {colours.map(([label, value]) => (
              <button type="button" key={value} title={label} aria-label={label} aria-pressed={own.colour === value} style={{ background: value }} onClick={() => set({ colour: value })} />
            ))}
          </div>
          {products.length > 0 && (
            <div className="house-chips">
              {products.map((product) => (
                <button type="button" key={product.url} aria-pressed={own.link === product.url} onClick={() => set({ store: product.store, link: product.url, colour: product.colour || own.colour, style: product.style || own.style, model: product.model || '' })}>
                  {product.store}: {product.name}{product.price ? ` · ${product.price}€` : ''}
                </button>
              ))}
            </div>
          )}
          <p className="house-hint">Já viste numa loja? Junta o link e a foto.</p>
          <input placeholder="Loja" maxLength="60" value={own.store || ''} onChange={(e) => set({ store: e.target.value })} aria-label="Loja" />
          <input placeholder="Link do produto" type="url" maxLength="300" value={own.link || ''} onChange={(e) => set({ link: e.target.value })} aria-label="Link do produto" />
          <label className="house-file">
            {own.photo ? 'Trocar foto' : 'Carregar foto da peça'}
            <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && shrink(e.target.files[0]).then((photo) => set({ photo }))} />
          </label>
          {own.photo && <img src={own.photo} alt={`A tua foto de ${name}`} />}
          {(own.colour || own.style || own.store || own.link || own.photo) && <button type="button" className="house-reset" onClick={() => onCustom(id, {})}>Repor original</button>}
        </div>
      )}
    </li>
  );
}
