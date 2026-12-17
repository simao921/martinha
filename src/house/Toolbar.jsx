import React, { forwardRef } from 'react';
import { colours, styles } from './data.js';

// Menu que acompanha o móvel escolhido na casa
export default forwardRef(function Toolbar({ item, quantity, own = {}, onAdd, onTurn, onShape, onColour, onRemove, onClose }, ref) {
  const family = Object.values(styles).find((list) => list.some(([value]) => value === item.kind));
  const shape = family?.find(([value]) => value === (own.style || item.kind))?.[1];
  return (
    <div ref={ref} className="house-toolbar" role="dialog" aria-label={item.name} style={{ visibility: 'hidden' }} key={item.id}>
      <header>
        <b>{item.name}{quantity ? <span>{quantity}x</span> : null}</b>
        <button type="button" onClick={onClose} aria-label="Fechar">×</button>
      </header>
      <div className="house-swatches" role="group" aria-label="Cor">
        {colours.map(([label, value]) => (
          <button type="button" key={value} title={label} aria-label={label} aria-pressed={own.colour === value} style={{ background: value }} onClick={() => onColour(value)} />
        ))}
      </div>
      <div className="house-tools">
        <button type="button" onClick={onTurn}>Rodar</button>
        {family && <button type="button" onClick={onShape}>Formato: {shape}</button>}
        <button type="button" onClick={onRemove}>Tirar</button>
      </div>
      <button type="button" className="house-button" onClick={onAdd}>{quantity ? 'Mais um' : 'Adicionar ao carrinho'}</button>
    </div>
  );
});
