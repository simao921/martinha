import React, { useEffect, useRef, useState } from 'react';
import { MAX_FLOORS, MAX_ROOMS, WHATSAPP, budgets, describe, levelName, library, roomTypes, styles } from './data.js';
import Toolbar from './Toolbar.jsx';
import ItemRow, { choose } from './ItemRow.jsx';
import { loadProducts, price } from './products.js';
import CartDrawer from './CartDrawer.jsx';
import './house.css';

const STORE = 'martas-home-v2';
const start = ['sala', 'cozinha', 'quarto', 'banho', 'escritorio'].map((type) => ({ id: type, type, name: '', level: 0 }));
const load = () => {
  const empty = { cart: {}, custom: {}, floors: 1, rooms: start, pos: {}, added: {}, hidden: {} };
  try {
    return { ...empty, ...JSON.parse(window.localStorage.getItem(STORE) || '{}') };
  } catch {
    return empty;
  }
};

export default function HouseSite({ description, contactEmail }) {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const storyRef = useRef(0);
  const latest = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [design, setDesign] = useState(load);
  const [open, setOpen] = useState(false);
  const [budget, setBudget] = useState(budgets[0]);
  const [noWebgl, setNoWebgl] = useState(false);
  const { cart, custom, floors } = design;
  const rooms = describe(design.rooms, floors, design.added, design.hidden);
  const [selected, setSelected] = useState(null);
  const [night, setNight] = useState(false);
  const toolbarRef = useRef(null);
  const [products, setProducts] = useState([]);
  useEffect(() => {
    loadProducts().then(setProducts);
  }, []);
  const tipRef = useRef(null);
  const actions = useRef({});
  const [free, setFree] = useState(false);
  const view = (yaw, pitch, zoom) => sceneRef.current?.nudge(yaw, pitch, zoom);
  useEffect(() => sceneRef.current?.setClear(free), [free]);
  const picked = rooms.flatMap((r) => r.items).find((item) => item.id === selected);
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const chapters = ['Início', 'Andares e cómodos', ...rooms.map((r) => r.name), 'A proposta'];

  // O progresso é o número da secção em que se está, com casas decimais
  useEffect(() => {
    const update = () => {
      const centres = [...document.querySelectorAll('.house-step')].map((el) => el.offsetTop + el.offsetHeight / 2);
      const line = window.scrollY + window.innerHeight * 0.5;
      const next = centres.findIndex((c) => c > line);
      let s = next === -1 ? centres.length - 1 : 0;
      if (next > 0) s = next - 1 + (line - centres[next - 1]) / (centres[next] - centres[next - 1]);
      storyRef.current = s;
      setChapter(Math.round(s));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [rooms.length]);

  latest.current = { cart, custom, rooms, floors, pos: design.pos, night, selected };
  actions.current = {
    select: setSelected,
    move: (id, x, z) => setDesign((current) => ({ ...current, pos: { ...current.pos, [id]: { ...current.pos[id], x, z } } })),
    room: (order) => document.querySelector(`#passo-${order + 2}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    // posições no ecrã mudam a cada fotograma: escrevem-se direto no elemento
    anchor: (x, y, near) => {
      const el = toolbarRef.current;
      if (!el) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      el.style.left = `${Math.min(window.innerWidth - w - 12, Math.max(12, x - w / 2))}px`;
      el.style.top = `${Math.min(window.innerHeight - h - 12, Math.max(80, y - h - 8))}px`;
      el.style.visibility = near ? 'visible' : 'hidden';
    },
    hover: (tip) => {
      const el = tipRef.current;
      el.hidden = !tip;
      if (!tip) return;
      el.textContent = `${tip.name} · toca ou arrasta`;
      el.style.left = `${tip.x + 14}px`;
      el.style.top = `${tip.y + 14}px`;
    },
  };
  useEffect(() => {
    let cancelled = false;
    import('./scene.js')
      .then(({ default: create }) => {
        if (cancelled) return;
        const events = Object.fromEntries(['select', 'move', 'room', 'anchor', 'hover'].map((key) => [key, (...args) => actions.current[key](...args)]));
        sceneRef.current = create(canvasRef.current, () => storyRef.current, events);
        sceneRef.current.apply(latest.current);
      })
      .catch(() => setNoWebgl(true));
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORE, JSON.stringify(design));
    } catch {
      // armazenamento cheio: as escolhas ficam só nesta visita
    }
    sceneRef.current?.apply(latest.current);
  }, [design]);
  useEffect(() => sceneRef.current?.apply(latest.current), [night, selected]);
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && setSelected(null);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const change = (id, delta) => setDesign((current) => {
    const next = { ...current.cart, [id]: Math.min(20, (current.cart[id] || 0) + delta) };
    if (next[id] <= 0) delete next[id];
    return { ...current, cart: next };
  });
  const setOwn = (id, own) => setDesign((current) => ({ ...current, custom: { ...current.custom, [id]: own } }));
  const setRoom = (id, changes) => setDesign((current) => ({ ...current, rooms: current.rooms.map((r) => (r.id === id ? { ...r, ...changes } : r)) }));
  const addRoom = (type) => setDesign((current) => (current.rooms.length >= MAX_ROOMS ? current : {
    ...current,
    rooms: [...current.rooms, { id: `${type}-${Date.now().toString(36)}`, type, name: '', level: 0 }],
  }));
  // tira o último cómodo desse tipo e as peças dele do carrinho
  const removeRoom = (type) => setDesign((current) => {
    const last = [...current.rooms].reverse().find((r) => r.type === type);
    if (!last || current.rooms.length === 1) return current;
    return {
      ...current,
      rooms: current.rooms.filter((r) => r.id !== last.id),
      cart: Object.fromEntries(Object.entries(current.cart).filter(([id]) => !id.startsWith(`${last.id}:`))),
    };
  });

  const turn = (id) => setDesign((current) => ({ ...current, pos: { ...current.pos, [id]: { ...current.pos[id], turn: ((current.pos[id]?.turn || 0) + 1) % 8 } } }));
  const hide = (id) => {
    setSelected(null);
    setDesign((current) => {
      const cartLeft = { ...current.cart };
      delete cartLeft[id];
      return { ...current, cart: cartLeft, hidden: { ...current.hidden, [id]: true } };
    });
  };
  const reshape = (item) => {
    const family = Object.values(styles).find((list) => list.some(([value]) => value === item.kind));
    if (!family) return;
    const now = custom[item.id]?.style || item.kind;
    const next = family[(family.findIndex(([value]) => value === now) + 1) % family.length][0];
    setOwn(item.id, { ...custom[item.id], style: next, model: '' });
  };
  const addPiece = (roomId, value) => {
    const found = library.find(([, kind]) => kind === value);
    if (!found) return;
    const key = `x${Date.now().toString(36)}`;
    setDesign((current) => ({ ...current, added: { ...current.added, [roomId]: [...(current.added[roomId] || []), { key, name: found[0], kind: value }].slice(-8) } }));
    setSelected(`${roomId}:${key}`);
  };
  const restore = (roomId) => setDesign((current) => {
    const keep = (object) => Object.fromEntries(Object.entries(object).filter(([id]) => !id.startsWith(`${roomId}:`)));
    return { ...current, hidden: keep(current.hidden), pos: keep(current.pos) };
  });

  // ao mudar o número de andares, os cómodos repartem-se por eles
  const setFloors = (n) => setDesign((current) => {
    const each = Math.ceil(current.rooms.length / n);
    return { ...current, floors: n, rooms: current.rooms.map((room, i) => ({ ...room, level: Math.floor(i / each) })) };
  });

  // os atalhos centram a secção, que é onde a câmara fica certa
  const jump = (event) => {
    const link = event.target.closest('a[href^="#passo-"]');
    if (!link) return;
    event.preventDefault();
    document.querySelector(link.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className={['house', night && 'night', free && 'free', picked && 'picking'].filter(Boolean).join(' ')} onClick={jump}>
      <canvas ref={canvasRef} className="house-canvas" role="img" aria-label="A tua casa em corte, cómodo a cómodo. Arrasta para espreitar" />
      {noWebgl && <p className="house-warning">O teu browser não consegue mostrar o 3D, mas podes escolher as peças na mesma.</p>}

      <header className="house-nav">
        <a href="#passo-0" className="house-brand">m<span>✳</span> Marta’s Home</a>
        <div className="house-actions">
          <button type="button" className="house-night" aria-pressed={night} onClick={() => setNight(!night)}>{night ? 'Ver de dia' : 'Ver de noite'}</button>
          <button type="button" className="house-cart-button" onClick={() => setOpen(true)}>
            Carrinho <b key={count}>{count}</b>
          </button>
        </div>
      </header>

      <div className="house-view" role="group" aria-label="Ângulo de visão">
        <button type="button" onClick={() => view(-Math.PI / 4)} aria-label="Rodar para a esquerda">⟲</button>
        <button type="button" onClick={() => view(Math.PI / 4)} aria-label="Rodar para a direita">⟳</button>
        <button type="button" onClick={() => view(0, -0.3)} aria-label="Ver mais de cima">▲</button>
        <button type="button" onClick={() => view(0, 0.3)} aria-label="Ver mais de baixo">▼</button>
        <button type="button" onClick={() => view(0, 0, 0.8)} aria-label="Aproximar">+</button>
        <button type="button" onClick={() => view(0, 0, 1.25)} aria-label="Afastar">−</button>
        <button type="button" onClick={() => sceneRef.current?.resetView()} aria-label="Repor a vista">⌂</button>
        <button type="button" className="house-free" aria-pressed={free} onClick={() => setFree(!free)}>{free ? 'Voltar' : '360°'}</button>
      </div>

      <nav className="house-rail" aria-label="Etapas">
        {chapters.map((name, i) => (
          <a key={i} href={`#passo-${i}`} aria-current={chapter === i ? 'true' : undefined}><span>{name}</span></a>
        ))}
      </nav>

      <main className="house-story">
        <section className="house-step" id="passo-0">
          <div className="house-panel house-hero">
            <p className="house-kicker">Design de interiores</p>
            <h1>A tua casa,<br /><em>por dentro.</em></h1>
            <p>{description}</p>
            <a className="house-button" href="#passo-1">Começar</a>
          </div>
        </section>

        <section className="house-step" id="passo-1">
          <div className="house-panel">
            <p className="house-kicker">A tua casa</p>
            <h2>Quantos andares e que cómodos?</h2>
            <div className="house-floors" role="group" aria-label="Número de andares">
              {Array.from({ length: MAX_FLOORS }, (_, i) => i + 1).map((n) => (
                <button type="button" key={n} aria-pressed={floors === n} onClick={() => setFloors(n)}>
                  {n}<small>{n === 1 ? 'andar' : 'andares'}</small>
                </button>
              ))}
            </div>
            <ul className="house-types">
              {Object.entries(roomTypes).map(([type, info]) => {
                const quantity = rooms.filter((r) => r.type === type).length;
                return (
                  <li key={type} className={quantity ? 'chosen' : ''}>
                    <span>{info.label}</span>
                    <button type="button" onClick={() => removeRoom(type)} disabled={!quantity || rooms.length === 1} aria-label={`Tirar ${info.label}`}>−</button>
                    <b>{quantity}</b>
                    <button type="button" onClick={() => addRoom(type)} disabled={rooms.length >= MAX_ROOMS} aria-label={`Juntar ${info.label}`}>+</button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {rooms.map((room, index) => (
          <section className="house-step" id={`passo-${index + 2}`} key={room.id}>
            <div className="house-panel">
              <p className="house-kicker">{String(index + 1).padStart(2, '0')} de {String(rooms.length).padStart(2, '0')} · {room.label}</p>
              <h2>{room.title}</h2>
              <p>{room.text}</p>
              <div className="house-about">
                <label>Nome
                  <input value={design.rooms[index].name} placeholder={room.fallback} maxLength="40" onChange={(e) => setRoom(room.id, { name: e.target.value })} />
                </label>
                {floors > 1 && (
                  <label>Andar
                    <select value={room.level} onChange={(e) => setRoom(room.id, { level: Number(e.target.value) })}>
                      {Array.from({ length: floors }, (_, level) => <option key={level} value={level}>{levelName(level)}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <p className="house-hint">Na casa: toca num móvel para o mudar, arrasta para o mover.</p>
              <div className="house-add">
                <select value="" onChange={(e) => addPiece(room.id, e.target.value)} aria-label={`Juntar um móvel a ${room.name}`}>
                  <option value="">Juntar um móvel…</option>
                  {library.map(([name, kind]) => <option key={kind} value={kind}>{name}</option>)}
                </select>
                <button type="button" onClick={() => restore(room.id)}>Repor</button>
              </div>
              {products.some((product) => room.items.some((item) => item.kind === product.kind)) && (
                <div className="house-products">
                  <p className="house-hint">Produtos das lojas</p>
                  <div>
                    {products.filter((product) => room.items.some((item) => item.kind === product.kind)).map((product) => {
                      const target = room.items.find((item) => item.kind === product.kind);
                      const on = custom[target.id]?.productId === product.id;
                      return (
                        <button type="button" key={product.id} aria-pressed={on} onClick={() => { setOwn(target.id, choose(product, custom[target.id])); if (!cart[target.id]) change(target.id, 1); }}>
                          {product.photo && <img src={product.photo} alt="" />}
                          <b>{product.name}</b>
                          <small>{[product.store, price(product.price)].filter(Boolean).join(' · ')}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <ul className="house-items">
                {room.items.map((item) => (
                  <ItemRow key={item.id} products={products} id={item.id} name={item.name} kind={item.kind} quantity={cart[item.id]} own={custom[item.id]} onAdd={() => change(item.id, 1)} onCustom={setOwn} />
                ))}
              </ul>
            </div>
          </section>
        ))}

        <section className="house-step" id={`passo-${rooms.length + 2}`}>
          <div className="house-panel">
            <p className="house-kicker">Para terminar</p>
            <h2>Vamos dar vida a <em>isto?</em></h2>
            <p>{count ? `Escolheste ${count} ${count === 1 ? 'peça' : 'peças'} em ${rooms.length} ${rooms.length === 1 ? 'cómodo' : 'cómodos'}.` : 'Ainda não escolheste peças. Podes enviar o pedido na mesma e decidimos juntos.'}</p>
            <button type="button" className="house-button" onClick={() => setOpen(true)}>Pedir proposta por WhatsApp</button>
            <p className="house-footnote">
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">WhatsApp +351 969 060 974</a>
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              © 2026 Marta’s Home
            </p>
          </div>
        </section>
      </main>

      <div ref={tipRef} className="house-tip" hidden />
      {picked && (
        <Toolbar
          ref={toolbarRef}
          item={picked}
          quantity={cart[picked.id]}
          own={custom[picked.id]}
          onAdd={() => change(picked.id, 1)}
          onTurn={() => turn(picked.id)}
          onShape={() => reshape(picked)}
          onColour={(colour) => setOwn(picked.id, { ...custom[picked.id], colour })}
          onRemove={() => hide(picked.id)}
          onClose={() => setSelected(null)}
        />
      )}

      <CartDrawer arranged={Object.keys(design.pos).length > 0} open={open} rooms={rooms} floors={floors} cart={cart} custom={custom} budget={budget} onBudget={setBudget} onChange={change} onClose={() => setOpen(false)} />
    </div>
  );
}
