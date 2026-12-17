import React, { useState } from 'react';
import { budgets, whatsappLink } from './data.js';

export default function CartDrawer({ arranged, rooms, floors, open, cart, custom, budget, onBudget, onChange, onClose }) {
  const [form, setForm] = useState({ name: '', place: '', notes: '' });
  const catalog = Object.fromEntries(rooms.flatMap((room) => room.items.map((item) => [item.id, { name: item.name, room: room.name }])));
  const ids = Object.keys(cart).filter((id) => catalog[id]);
  const ready = form.name.trim().length > 1;
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <>
      {open && <div className="house-overlay" onClick={onClose} />}
      <aside className={open ? 'house-drawer open' : 'house-drawer'} inert={open ? undefined : ''} data-lenis-prevent aria-label="Carrinho">
        <header>
          <h2>O teu carrinho</h2>
          <button type="button" onClick={onClose}>Fechar</button>
        </header>
        {ids.length === 0 ? <p>Ainda está vazio. Adiciona peças em cada divisão.</p> : (
          <ul>
            {ids.map((id) => (
              <li key={id}>
                <span><b>{catalog[id].name}</b><small>{catalog[id].room}</small></span>
                <span className="house-qty">
                  <button type="button" onClick={() => onChange(id, -1)} aria-label={`Menos ${catalog[id].name}`}>−</button>
                  {cart[id]}
                  <button type="button" onClick={() => onChange(id, 1)} aria-label={`Mais ${catalog[id].name}`}>+</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <label>O teu nome<input autoComplete="name" maxLength="80" {...field('name')} /></label>
        <label>Localidade<input autoComplete="address-level2" maxLength="80" {...field('place')} /></label>
        <label>Orçamento
          <select value={budget} onChange={(e) => onBudget(e.target.value)}>
            {budgets.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>Notas<textarea rows="3" maxLength="600" {...field('notes')} /></label>
        {ready ? (
          <a className="house-button whatsapp" target="_blank" rel="noreferrer" href={whatsappLink({ arranged, rooms, floors, cart, custom, budget, name: form.name.trim(), place: form.place.trim(), notes: form.notes.trim() })}>
            Enviar proposta por WhatsApp
          </a>
        ) : (
          <button type="button" className="house-button whatsapp" disabled>Enviar proposta por WhatsApp</button>
        )}
        <small>{ready ? 'Abre o WhatsApp com a mensagem escrita. Só tens de carregar em enviar.' : 'Falta escrever o teu nome.'}</small>
      </aside>
    </>
  );
}
