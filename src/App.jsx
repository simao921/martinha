import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { supabase } from './supabase.js';
import HouseSite from './house/HouseSite.jsx';
import ProductsAdmin from './house/ProductsAdmin.jsx';

const defaultHeroDescription = 'Diz-nos quantos cómodos queres decorar, escolhe as peças e envia-nos a lista.';
const defaultContactEmail = 'ola@martashome.pt';
const leadStatuses = [
  { id: 'new', label: 'Novo pedido' },
  { id: 'contacted', label: 'Em contacto' },
  { id: 'proposal', label: 'Proposta enviada' },
  { id: 'completed', label: 'Concluído' },
  { id: 'archived', label: 'Arquivado' },
];
function mapLead(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    name: row.name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    room: row.room,
    mood: row.mood,
    budget: row.budget,
    notes: row.notes,
    status: row.status,
    internalNotes: row.internal_notes,
  };
}

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '→'}</span>;
}

function Reveal({ children, className = '', delay = 0, ...props }) {
  return <div className={`reveal ${className}`} style={{ '--delay': `${delay}ms` }} {...props}>{children}</div>;
}

function Metric({ label, value, note }) {
  return <article className="admin-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

const planTools = [
  { id: 'room', label: 'Divisão', icon: '□' },
  { id: 'wall', label: 'Parede', icon: '╱' },
  { id: 'door', label: 'Porta', icon: '⌒' },
  { id: 'window', label: 'Janela', icon: '▥' },
];

const furnitureSeed = [
  ['Sofá', 'Sala'], ['Poltrona', 'Sala'], ['Mesa de centro', 'Sala'], ['Mesa lateral', 'Sala'], ['Estante', 'Sala'],
  ['Móvel TV', 'Sala'], ['Aparador', 'Sala'], ['Banco', 'Sala'], ['Pufe', 'Sala'], ['Candeeiro de pé', 'Iluminação'],
  ['Cama de casal', 'Quarto'], ['Cama individual', 'Quarto'], ['Mesa de cabeceira', 'Quarto'], ['Cómoda', 'Quarto'], ['Roupeiro', 'Quarto'],
  ['Secretária', 'Trabalho'], ['Cadeira de escritório', 'Trabalho'], ['Estante baixa', 'Trabalho'], ['Candeeiro de mesa', 'Iluminação'], ['Banco alto', 'Cozinha'],
  ['Mesa de jantar', 'Cozinha'], ['Cadeira de jantar', 'Cozinha'], ['Ilha', 'Cozinha'], ['Móvel de cozinha', 'Cozinha'], ['Frigorífico', 'Cozinha'],
  ['Lavatório', 'Casa de banho'], ['Sanita', 'Casa de banho'], ['Banheira', 'Casa de banho'], ['Duche', 'Casa de banho'], ['Armário de casa de banho', 'Casa de banho'],
  ['Planta grande', 'Decoração'], ['Espelho', 'Decoração'], ['Quadro', 'Decoração'], ['Tapete', 'Decoração'], ['Biombo', 'Decoração'],
];
const furnitureCatalog = Array.from({ length: 4 }, (_, collection) => furnitureSeed.map(([name, category], index) => ({
  id: `${category}-${name}-${collection}`,
  name: collection ? `${name} ${collection + 1}` : name,
  category,
}))).flat();

function PlanStudio({ showToast }) {
  const [tool, setTool] = useState('room');
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const [furnitureSearch, setFurnitureSearch] = useState('');
  const [furnitureCategory, setFurnitureCategory] = useState('Todos');
  const [selectedFurniture, setSelectedFurniture] = useState(furnitureCatalog[0]);
  const [floor, setFloor] = useState(0);
  const [wallStart, setWallStart] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [planName, setPlanName] = useState('Casa nova');
  const [savedPlans, setSavedPlans] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('martas-home-plans') || '[]');
    } catch {
      return [];
    }
  });
  const [plan, setPlan] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('martas-home-plan') || '[]');
    } catch {
      return [];
    }
  });
  const addElement = (event, canvas = event.currentTarget) => {
    const bounds = canvas.getBoundingClientRect();
    const snap = (value) => Math.max(3, Math.min(97, Math.round(value / 2) * 2));
    const x = snap(((event.clientX - bounds.left) / bounds.width) * 100);
    const y = snap(((event.clientY - bounds.top) / bounds.height) * 100);
    if (tool === 'wall') {
      if (!wallStart) {
        setWallStart({ x, y });
      } else {
        const element = { id: `wall-${Date.now()}`, type: 'wall', x: wallStart.x, y: wallStart.y, x2: x, y2: y, floor, rotation: 0 };
        setPlan((current) => [...current, element]);
        setSelectedId(element.id);
        setWallStart(null);
      }
      return;
    }
    const element = {
      id: `${tool}-${Date.now()}`,
      type: tool,
      x,
      y,
      floor,
      rotation: 0,
      label: tool === 'room' ? `Divisão ${plan.filter((item) => item.type === 'room').length + 1}` : tool === 'door' ? 'Porta' : tool === 'window' ? 'Janela' : selectedFurniture.name,
    };
    setPlan((current) => [...current, element]);
    setSelectedId(element.id);
  };
  const addSelectedFurniture = () => {
    if (!selectedFurniture || !canvasRef.current) return;
    const existingFurniture = plan.filter((item) => item.type === 'furniture').length;
    const element = {
      id: `furniture-${Date.now()}`,
      type: 'furniture',
      x: 20 + ((existingFurniture * 12) % 64),
      y: 20 + ((existingFurniture * 9) % 64),
      label: selectedFurniture.name,
    };
    setPlan((current) => [...current, element]);
    setSelectedId(element.id);
    showToast(`${selectedFurniture.name} colocado. Arrasta-o para a divisão.`);
  };
  const savePlan = () => {
    const name = planName.trim() || 'Casa sem nome';
    const saved = { id: `plan-${Date.now()}`, name, updatedAt: new Date().toISOString(), elements: plan };
    const nextPlans = [saved, ...savedPlans.filter((item) => item.name !== name)].slice(0, 20);
    setSavedPlans(nextPlans);
    window.localStorage.setItem('martas-home-plans', JSON.stringify(nextPlans));
    window.localStorage.setItem('martas-home-plan', JSON.stringify(plan));
    showToast(`“${name}” guardada.`);
  };
  const removeElement = (id) => setPlan((current) => current.filter((item) => item.id !== id));
  const removeSelected = () => {
    if (!selectedId) return;
    setPlan((current) => current.filter((item) => item.id !== selectedId));
    setSelectedId(null);
  };
  const loadPlan = (saved) => {
    setPlanName(saved.name);
    setPlan(saved.elements);
    showToast(`“${saved.name}” carregada.`);
  };
  const deletePlan = (id) => {
    const nextPlans = savedPlans.filter((item) => item.id !== id);
    setSavedPlans(nextPlans);
    window.localStorage.setItem('martas-home-plans', JSON.stringify(nextPlans));
    showToast('Planta eliminada.');
  };
  const moveElement = (event, id) => {
    if (!dragRef.current || dragRef.current.id !== id || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const snap = (value) => Math.max(3, Math.min(97, Math.round(value / 2) * 2));
    const moving = plan.find((item) => item.id === id);
    const pointerX = snap(((event.clientX - bounds.left) / bounds.width) * 100);
    const pointerY = snap(((event.clientY - bounds.top) / bounds.height) * 100);
    if (moving?.type === 'wall') {
      const drag = dragRef.current;
      if (drag.mode === 'resize') {
        setPlan((current) => current.map((item) => item.id !== id ? item : drag.endpoint === 'start'
          ? { ...item, x: pointerX, y: pointerY }
          : { ...item, x2: pointerX, y2: pointerY }));
      } else {
        const deltaX = pointerX - drag.startX;
        const deltaY = pointerY - drag.startY;
        setPlan((current) => current.map((item) => item.id !== id ? item : {
          ...item,
          x: Math.max(3, Math.min(97, drag.x + deltaX)),
          y: Math.max(3, Math.min(97, drag.y + deltaY)),
          x2: Math.max(3, Math.min(97, drag.x2 + deltaX)),
          y2: Math.max(3, Math.min(97, drag.y2 + deltaY)),
        }));
      }
      return;
    }
    const rawX = snap(((event.clientX - bounds.left) / bounds.width) * 100);
    const rawY = snap(((event.clientY - bounds.top) / bounds.height) * 100);
    setPlan((current) => {
      const moving = current.find((item) => item.id === id);
      if (!moving || moving.type !== 'room') {
        return current.map((item) => item.id === id ? { ...item, x: rawX, y: rawY } : item);
      }
      const movingBounds = dragRef.current.bounds;
      const roomHalfWidth = movingBounds ? (movingBounds.width / bounds.width) * 50 : 9;
      const roomHalfHeight = movingBounds ? (movingBounds.height / bounds.height) * 50 : 10;
      const snapDistance = 5;
      let nextX = rawX;
      let nextY = rawY;
      current.filter((item) => item.id !== id && item.type === 'room' && (item.floor ?? 0) === floor).forEach((other) => {
        const otherHalfWidth = (140 / bounds.width) * 50;
        const otherHalfHeight = (90 / bounds.height) * 50;
        const horizontalTargets = [
          other.x - otherHalfWidth - roomHalfWidth,
          other.x + otherHalfWidth + roomHalfWidth,
        ];
        const verticalTargets = [
          other.y - otherHalfHeight - roomHalfHeight,
          other.y + otherHalfHeight + roomHalfHeight,
        ];
        horizontalTargets.forEach((target) => {
          if (Math.abs(nextX - target) <= snapDistance) nextX = target;
        });
        verticalTargets.forEach((target) => {
          if (Math.abs(nextY - target) <= snapDistance) nextY = target;
        });
      });
      return current.map((item) => item.id === id
        ? { ...item, x: Math.max(3, Math.min(97, nextX)), y: Math.max(3, Math.min(97, nextY)) }
        : item);
    });
  };
  const startDragging = (event, id) => {
    event.stopPropagation();
    const item = plan.find((entry) => entry.id === id);
    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    dragRef.current = {
      id,
      bounds: event.currentTarget.getBoundingClientRect(),
      startX: canvasBounds ? ((event.clientX - canvasBounds.left) / canvasBounds.width) * 100 : 0,
      startY: canvasBounds ? ((event.clientY - canvasBounds.top) / canvasBounds.height) * 100 : 0,
      x: item?.x,
      y: item?.y,
      x2: item?.x2,
      y2: item?.y2,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const startWallResize = (event, id, endpoint) => {
    event.stopPropagation();
    dragRef.current = { id, mode: 'resize', endpoint };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const stopDragging = (event) => {
    if (dragRef.current) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      dragRef.current = null;
    }
  };
  useEffect(() => {
    const handleDelete = (event) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
        event.preventDefault();
        removeSelected();
      }
      if (event.key.toLowerCase() === 'r' && selectedId) {
        event.preventDefault();
        setPlan((current) => current.map((item) => item.id === selectedId
          ? { ...item, rotation: ((item.rotation || 0) + 90) % 360 }
          : item));
      }
    };
    window.addEventListener('keydown', handleDelete);
    return () => window.removeEventListener('keydown', handleDelete);
  }, [selectedId]);
  const filteredFurniture = furnitureCatalog.filter((item) => (furnitureCategory === 'Todos' || item.category === furnitureCategory) && item.name.toLowerCase().includes(furnitureSearch.toLowerCase()));
  const selectFurniture = (item) => {
    setSelectedFurniture(item);
    setTool('furniture');
  };
  return (
    <div className="plan-studio">
      <div className="request-toolbar">
        <div><h2>Atelier de plantas</h2><p>Desenha uma primeira ideia da casa por cima da grelha. Clica para adicionar elementos.</p></div>
        <div className="plan-actions"><select className="floor-select" value={floor} onChange={(event) => { setFloor(Number(event.target.value)); setWallStart(null); }} aria-label="Piso ativo">{[0, 1, 2, 3].map((item) => <option key={item} value={item}>{item === 0 ? 'Rés-do-chão' : `${item}º piso`}</option>)}</select><input className="plan-name-input" value={planName} onChange={(event) => setPlanName(event.target.value)} aria-label="Nome da planta" placeholder="Nome da planta" /><button className="export-button" type="button" onClick={removeSelected} disabled={!selectedId}>Eliminar selecionado</button><button className="export-button" type="button" onClick={() => { setPlan([]); setSelectedId(null); showToast('Planta limpa.'); }}>Limpar</button><button className="settings-save" type="button" onClick={savePlan}>Guardar planta</button></div>
      </div>
      <div className="plan-toolbar" role="toolbar" aria-label="Ferramentas de desenho">
        {[...planTools, { id: 'furniture', label: 'Móveis', icon: '▱' }].map((item) => <button key={item.id} type="button" className={tool === item.id ? 'active' : ''} onClick={() => setTool(item.id)}><b>{item.icon}</b>{item.label}</button>)}
        <span className="plan-hint">Ferramenta ativa: <strong>{[...planTools, { id: 'furniture', label: 'Móveis' }].find((item) => item.id === tool)?.label}</strong></span>
      </div>
      {tool === 'furniture' && <div className="furniture-library">
        <div className="furniture-library-heading"><div><strong>Biblioteca de móveis</strong><small>{furnitureCatalog.length} modelos disponíveis</small></div><input value={furnitureSearch} onChange={(event) => setFurnitureSearch(event.target.value)} placeholder="Pesquisar móvel…" aria-label="Pesquisar móveis" /></div>
        <div className="furniture-categories">{['Todos', ...new Set(furnitureCatalog.map((item) => item.category))].map((category) => <button key={category} type="button" className={furnitureCategory === category ? 'active' : ''} onClick={() => setFurnitureCategory(category)}>{category}</button>)}</div>
        <div className="furniture-selection"><span>Selecionado: <strong>{selectedFurniture.name}</strong></span><button type="button" className="settings-save" onClick={addSelectedFurniture}>Colocar na planta</button></div>
        <div className="furniture-grid">{filteredFurniture.map((item) => <button key={item.id} type="button" className={selectedFurniture.id === item.id ? 'selected' : ''} onClick={() => selectFurniture(item)}>{item.name}<small>{item.category}</small></button>)}</div>
      </div>}
      <div ref={canvasRef} className="plan-canvas" onClick={(event) => { if (event.target === event.currentTarget) addElement(event); }} role="application" aria-label="Grelha para desenhar a planta da casa">
        {plan.filter((item) => (item.floor ?? 0) === floor).map((item) => item.type === 'wall'
          ? <React.Fragment key={item.id}><button type="button" className={`plan-wall ${selectedId === item.id ? 'selected' : ''}`} style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${Math.max(2, Math.hypot(item.x2 - item.x, item.y2 - item.y))}%`, transform: `rotate(${Math.atan2(item.y2 - item.y, item.x2 - item.x) * 180 / Math.PI}deg)` }} onClick={() => setSelectedId(item.id)} onPointerDown={(event) => startDragging(event, item.id)} onPointerMove={(event) => moveElement(event, item.id)} onPointerUp={stopDragging} title="Arrasta a parede para mover">Parede</button>{selectedId === item.id && <><span className="wall-handle wall-handle-start" style={{ left: `${item.x}%`, top: `${item.y}%` }} onPointerDown={(event) => startWallResize(event, item.id, 'start')} onPointerMove={(event) => moveElement(event, item.id)} onPointerUp={stopDragging} /><span className="wall-handle wall-handle-end" style={{ left: `${item.x2}%`, top: `${item.y2}%` }} onPointerDown={(event) => startWallResize(event, item.id, 'end')} onPointerMove={(event) => moveElement(event, item.id)} onPointerUp={stopDragging} /></>}</React.Fragment>
          : <button key={item.id} type="button" className={`plan-element plan-element-${item.type} ${selectedId === item.id ? 'selected' : ''}`} style={{ left: `${item.x}%`, top: `${item.y}%`, transform: `translate(-50%, -50%) rotate(${item.rotation || 0}deg)` }} onClick={(event) => { event.stopPropagation(); if (tool === 'room') setSelectedId(item.id); else addElement(event, canvasRef.current); }} onPointerDown={(event) => startDragging(event, item.id)} onPointerMove={(event) => moveElement(event, item.id)} onPointerUp={stopDragging} title="Arrasta para mover · clica para selecionar">{item.label}</button>)}
        {plan.length === 0 && <div className="plan-empty"><span>+</span><strong>Começa a desenhar</strong><small>Escolhe uma ferramenta e clica na grelha</small></div>}
      </div>
      <div className="plan-footer"><span>{plan.filter((item) => (item.floor ?? 0) === floor && item.type === 'room').length} divisões · {plan.filter((item) => (item.floor ?? 0) === floor && item.type === 'wall').length} paredes · {plan.filter((item) => (item.floor ?? 0) === floor && item.type === 'furniture').length} móveis</span><small>{tool === 'wall' ? (wallStart ? 'Clica no segundo ponto da parede' : 'Clica em dois pontos para desenhar uma parede') : 'Arrasta · R roda 90° · Delete elimina'}</small></div>
      <section className="saved-plans">
        <div className="saved-plans-heading"><strong>Plantas guardadas</strong><span>{savedPlans.length}/20</span></div>
        {savedPlans.length === 0 ? <p className="saved-plans-empty">Ainda não tens plantas guardadas.</p> : <div className="saved-plans-list">{savedPlans.map((saved) => <article key={saved.id} className="saved-plan"><div><strong>{saved.name}</strong><small>{saved.elements.length} elementos · {new Date(saved.updatedAt).toLocaleDateString('pt-PT')}</small></div><div><button type="button" onClick={() => loadPlan(saved)}>Abrir</button><button type="button" onClick={() => deletePlan(saved.id)} aria-label={`Eliminar ${saved.name}`}>×</button></div></article>)}</div>}
      </section>
    </div>
  );
}

function AdminLeadList({ leads, onOpen, onViewAll }) {
  return (
    <section className="admin-lead-list">
      <header><div><h2>Pedidos recentes</h2><p>Um bom projeto começa por ouvir.</p></div>{onViewAll && <button onClick={onViewAll}>Ver todos <Arrow diagonal /></button>}</header>
      {leads.length === 0 ? <div className="admin-empty"><span>✳</span><h3>Ainda não há pedidos.</h3><p>Quando alguém enviar um pedido de proposta, aparece aqui.</p></div> : (
        <div className="admin-table-wrap"><table><thead><tr><th>CLIENTE</th><th>DIVISÃO / ESTILO</th><th>ORÇAMENTO</th><th>ESTADO</th><th /></tr></thead>
          <tbody>{leads.map((lead) => <tr key={lead.id} onClick={() => onOpen(lead.id)}><td><b>{lead.name}</b><small>{lead.email}</small></td><td><b>{lead.room}</b><small>{lead.mood}</small></td><td>{lead.budget}</td><td><span className={`status-pill status-${lead.status}`}>{leadStatuses.find((item) => item.id === lead.status)?.label || lead.status}</span></td><td><span className="table-arrow">↗</span></td></tr>)}</tbody>
        </table></div>
      )}
    </section>
  );
}

function LeadDetails({ lead, onBack, onSave, onDelete }) {
  const [status, setStatus] = useState(lead.status);
  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      location: String(data.get('location') || '').trim(),
      status,
      internalNotes: String(data.get('internalNotes') || '').trim(),
    });
  };

  return (
    <div className="lead-details">
      <button className="back-button" onClick={onBack}>← Voltar aos pedidos</button>
      <div className="lead-details-heading"><div><span className="admin-breadcrumb">PEDIDO RECEBIDO · {new Date(lead.createdAt).toLocaleDateString('pt-PT')}</span><h2>{lead.name}</h2><p>{lead.room} · {lead.mood} · {lead.budget}</p></div><button className="danger-button" onClick={onDelete}>Eliminar pedido</button></div>
      <form className="lead-edit-form" onSubmit={handleSubmit}>
        <div className="lead-fields">
          <label>Nome<input name="name" defaultValue={lead.name} required /></label>
          <label>Email<input name="email" type="email" defaultValue={lead.email} required /></label>
          <label>Telefone<input name="phone" defaultValue={lead.phone} /></label>
          <label>Localidade<input name="location" defaultValue={lead.location} /></label>
          <label>Estado<select value={status} onChange={(event) => setStatus(event.target.value)}>{leadStatuses.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
          <label>Pedido do cliente<textarea value={`${lead.room} · ${lead.mood} · ${lead.budget}\n\n${lead.notes || 'Sem mensagem adicional.'}`} readOnly rows="4" /></label>
          <label className="lead-internal-notes">Notas internas<textarea name="internalNotes" defaultValue={lead.internalNotes || ''} rows="5" placeholder="Apontamentos para a equipa — não aparecem ao cliente." /></label>
        </div>
        <button className="settings-save" type="submit">Guardar alterações</button>
      </form>
    </div>
  );
}

function App() {
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminPasswordError, setAdminPasswordError] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [heroDescription, setHeroDescription] = useState(defaultHeroDescription);
  const [contactEmail, setContactEmail] = useState(defaultContactEmail);
  const [leads, setLeads] = useState([]);
  const [adminView, setAdminView] = useState('overview');
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [leadFilter, setLeadFilter] = useState('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [saveError, setSaveError] = useState('');
  const [toast, setToast] = useState('');
  const signOutAdmin = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setSaveError(`Não foi possível terminar a sessão: ${error.message}`);
    setAdminAuthenticated(false);
    setLeads([]);
  };

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase
      .from('site_settings')
      .select('hero_description, contact_email')
      .eq('id', true)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSaveError(`Não foi possível carregar as definições: ${error.message}`);
          return;
        }
        setHeroDescription(data.hero_description);
        setContactEmail(data.contact_email);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.045, wheelMultiplier: 0.4, smoothWheel: true, allowNestedScroll: true });
    return () => lenis.destroy();
  }, []);

  useEffect(() => {
    if (!adminOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [adminOpen]);

  useEffect(() => {
    const handleAdminShortcut = (event) => {
      if (event.ctrlKey && event.shiftKey && event.code === 'Digit6') {
        event.preventDefault();
        setAdminOpen((open) => {
          if (!open) {
            setAdminView('overview');
            setSelectedLeadId(null);
            setAdminAuthenticated(false);
            setAdminEmailInput('');
            setAdminPasswordInput('');
            setAdminPasswordError('');
          }
          if (open) {
            void signOutAdmin();
          }
          return !open;
        });
      }

      if (event.key === 'Escape') {
        setAdminOpen(false);
        void signOutAdmin();
        setSelectedLeadId(null);
      }
    };

    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, []);

  const saveSiteSettings = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextDescription = String(form.get('description') || '').trim();
    const nextEmail = String(form.get('email') || '').trim();
    if (!nextDescription || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) return;
    if (!supabase) {
      setSaveError('Configura o Supabase neste ambiente antes de guardar definições.');
      return;
    }
    void (async () => {
      const { error } = await supabase
        .from('site_settings')
        .update({ hero_description: nextDescription, contact_email: nextEmail, updated_at: new Date().toISOString() })
        .eq('id', true);
      if (error) {
        setSaveError(`Não foi possível guardar as definições: ${error.message}`);
        return;
      }
      setSaveError('');
      setHeroDescription(nextDescription);
      setContactEmail(nextEmail);
      showToast('Definições guardadas.');
    })();
  };

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };

  const updateLead = async (leadId, changes) => {
    if (!supabase) return false;
    const databaseChanges = {
      ...('name' in changes && { name: changes.name }),
      ...('email' in changes && { email: changes.email }),
      ...('phone' in changes && { phone: changes.phone }),
      ...('location' in changes && { location: changes.location }),
      ...('status' in changes && { status: changes.status }),
      ...('internalNotes' in changes && { internal_notes: changes.internalNotes }),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('leads').update(databaseChanges).eq('id', leadId);
    if (error) {
      setSaveError(`Não foi possível atualizar o pedido: ${error.message}`);
      return false;
    }
    setSaveError('');
    setLeads((current) => current.map((lead) => lead.id === leadId
      ? { ...lead, ...changes, updatedAt: databaseChanges.updated_at }
      : lead));
    return true;
  };

  const deleteLead = async (leadId) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead || !window.confirm(`Eliminar o pedido de ${lead.name}? Esta ação não pode ser anulada.`)) return;
    if (!supabase) return;
    const { error } = await supabase.from('leads').delete().eq('id', leadId);
    if (error) {
      setSaveError(`Não foi possível eliminar o pedido: ${error.message}`);
      return;
    }
    setSaveError('');
    setLeads((current) => current.filter((item) => item.id !== leadId));
    setSelectedLeadId(null);
    showToast('Pedido eliminado.');
  };

  const exportLeads = () => {
    const columns = ['Data', 'Cliente', 'Email', 'Telefone', 'Localidade', 'Divisao', 'Estilo', 'Orcamento', 'Estado', 'Notas'];
    const rows = leads.map((lead) => [
      new Date(lead.createdAt).toLocaleString('pt-PT'),
      lead.name, lead.email, lead.phone, lead.location, lead.room, lead.mood, lead.budget,
      leadStatuses.find((status) => status.id === lead.status)?.label || lead.status,
      lead.notes,
    ]);
    const csv = [columns, ...rows].map((row) => row.map((cell) => `"${String(cell || '').replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `martas-home-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const unlockAdmin = async (event) => {
    event.preventDefault();
    if (!supabase) {
      setAdminPasswordError('A autenticação ainda não está configurada neste site.');
      return;
    }
    setAdminBusy(true);
    setAdminPasswordError('');
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: adminEmailInput.trim(),
      password: adminPasswordInput,
    });
    if (loginError) {
      setAdminPasswordError('Email ou palavra-passe inválidos.');
      setAdminPasswordInput('');
      setAdminBusy(false);
      return;
    }
    const { data: isAdmin, error: permissionError } = await supabase.rpc('is_admin');
    if (permissionError || isAdmin !== true) {
      await supabase.auth.signOut();
      setAdminPasswordError('Esta conta não tem permissões de administração.');
      setAdminPasswordInput('');
      setAdminBusy(false);
      return;
    }
    const { data: rows, error: leadsError } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (leadsError) {
      await supabase.auth.signOut();
      setAdminPasswordError(`Não foi possível carregar os pedidos: ${leadsError.message}`);
      setAdminPasswordInput('');
      setAdminBusy(false);
      return;
    }
    setLeads(rows.map(mapLead));
    setAdminPasswordError('');
    setAdminPasswordInput('');
    setAdminAuthenticated(true);
    setAdminBusy(false);
  };

  return (
    <>
      <HouseSite description={heroDescription} contactEmail={contactEmail} />
      {adminOpen && (
        !adminAuthenticated ? (
          <div className="admin-gate" role="dialog" aria-modal="true" aria-labelledby="admin-gate-title">
            <form className="admin-gate-card" onSubmit={unlockAdmin}>
              <button className="admin-gate-close" type="button" onClick={() => setAdminOpen(false)} aria-label="Fechar">×</button>
              <span className="admin-gate-mark">m.</span>
              <p className="admin-gate-kicker">MARTA’S HOME · ÁREA PRIVADA</p>
              <h2 id="admin-gate-title">Olá, Marta.</h2>
              <p className="admin-gate-copy">Inicia sessão com a conta de administração da Marta’s Home.</p>
              <label htmlFor="admin-email">EMAIL</label>
              <input id="admin-email" type="email" autoComplete="username" autoFocus required value={adminEmailInput} onChange={(event) => setAdminEmailInput(event.target.value)} aria-invalid={Boolean(adminPasswordError)} aria-describedby={adminPasswordError ? 'admin-password-error' : undefined} />
              <label htmlFor="admin-password">PALAVRA-PASSE</label>
              <input id="admin-password" type="password" autoComplete="current-password" required value={adminPasswordInput} onChange={(event) => setAdminPasswordInput(event.target.value)} aria-invalid={Boolean(adminPasswordError)} aria-describedby={adminPasswordError ? 'admin-password-error' : undefined} />
              {adminPasswordError && <span className="admin-gate-error" id="admin-password-error" role="alert">{adminPasswordError}</span>}
              <button className="admin-gate-submit" type="submit" disabled={adminBusy}>{adminBusy ? 'A autenticar…' : 'Entrar no painel'} <Arrow diagonal /></button>
              <span className="admin-gate-footnote">ATALHO PRIVADO · CTRL + SHIFT + 6</span>
            </form>
          </div>
        ) : (
        <div className="admin-shell" data-lenis-prevent role="dialog" aria-modal="true" aria-label="Painel de administração">
          <aside className="admin-sidebar">
            <a className="admin-brand" href="#inicio" onClick={() => setAdminOpen(false)}><span className="admin-brand-mark">m.</span><span>MARTA’S<br />HOME</span></a>
            <span className="admin-side-label">ESPAÇO DE TRABALHO</span>
            <button className={adminView === 'overview' ? 'admin-nav-item current' : 'admin-nav-item'} onClick={() => { setAdminView('overview'); setSelectedLeadId(null); }}><span>◫</span> Visão geral</button>
            <button className={adminView === 'requests' ? 'admin-nav-item current' : 'admin-nav-item'} onClick={() => { setAdminView('requests'); setSelectedLeadId(null); }}><span>▤</span> Pedidos <b>{leads.filter((lead) => lead.status === 'new').length}</b></button>
            <button className={adminView === 'products' ? 'admin-nav-item current' : 'admin-nav-item'} onClick={() => { setAdminView('products'); setSelectedLeadId(null); }}><span>▦</span> Produtos</button>
            <button className={adminView === 'settings' ? 'admin-nav-item current' : 'admin-nav-item'} onClick={() => { setAdminView('settings'); setSelectedLeadId(null); }}><span>⚙</span> Definições</button>
            <button className={adminView === 'studio' ? 'admin-nav-item current' : 'admin-nav-item'} onClick={() => { setAdminView('studio'); setSelectedLeadId(null); }}><span>⌗</span> Atelier de plantas</button>
            <div className="admin-sidebar-bottom"><span className="admin-avatar">M</span><span><b>Marta</b><small>Gestora da loja</small></span></div>
          </aside>
          <section className="admin-main">
            <header className="admin-header">
              <div><span className="admin-breadcrumb">MARTA’S HOME <span>/</span> {selectedLeadId ? 'PEDIDO' : adminView === 'overview' ? 'VISÃO GERAL' : adminView === 'requests' ? 'PEDIDOS' : adminView === 'studio' ? 'ATELIER DE PLANTAS' : adminView === 'products' ? 'PRODUTOS' : 'DEFINIÇÕES'}</span><h1>{selectedLeadId ? 'Detalhe do pedido' : adminView === 'overview' ? 'Bom dia, Marta' : adminView === 'requests' ? 'Pedidos de projeto' : adminView === 'studio' ? 'Desenha a tua casa' : adminView === 'products' ? 'Produtos' : 'Definições da loja'}</h1></div>
              <div className="admin-header-actions"><span className="local-status"><i /> Sincronizado com Supabase</span><button className="admin-close" onClick={() => { setAdminOpen(false); void signOutAdmin(); }} aria-label="Terminar sessão e fechar painel">Sair <kbd>ESC</kbd></button></div>
            </header>
            <div className="admin-content">
              {saveError && <p className="storage-error admin-storage-error" role="alert">{saveError}</p>}
              {selectedLeadId && (() => {
                const lead = leads.find((item) => item.id === selectedLeadId);
                if (!lead) return <div className="admin-empty"><h2>Pedido já não existe</h2><button onClick={() => setSelectedLeadId(null)}>Voltar aos pedidos</button></div>;
                return <LeadDetails lead={lead} onBack={() => setSelectedLeadId(null)} onSave={async (changes) => { if (await updateLead(lead.id, changes)) showToast('Pedido atualizado.'); }} onDelete={() => deleteLead(lead.id)} />;
              })()}
              {!selectedLeadId && adminView === 'overview' && (
                <div className="admin-overview">
                  <div className="admin-welcome"><div><span>O TEU ESTÚDIO, NUM SÓ SÍTIO</span><h2>Ideias que chegam.<br /><em>Projetos que começam.</em></h2></div><span className="admin-welcome-icon">✳</span></div>
                  <div className="metric-grid">
                    <Metric label="PEDIDOS RECEBIDOS" value={leads.length} note="Todos os pedidos registados" />
                    <Metric label="NOVOS PEDIDOS" value={leads.filter((lead) => lead.status === 'new').length} note="Aguardam primeiro contacto" />
                    <Metric label="EM PROPOSTA" value={leads.filter((lead) => lead.status === 'proposal').length} note="Propostas por acompanhar" />
                    <Metric label="PROJETOS CONCLUÍDOS" value={leads.filter((lead) => lead.status === 'completed').length} note="Ideias já concretizadas" />
                  </div>
                  <AdminLeadList leads={leads.slice(0, 5)} onOpen={(id) => setSelectedLeadId(id)} onViewAll={() => setAdminView('requests')} />
                </div>
              )}
              {!selectedLeadId && adminView === 'requests' && (
                <div className="admin-requests">
                  <div className="request-toolbar"><div><h2>Os teus pedidos</h2><p>Segue cada ideia desde a primeira mensagem até à divisão pronta.</p></div><button className="export-button" onClick={exportLeads}>↓ Exportar CSV</button></div>
                  <div className="request-controls"><input aria-label="Pesquisar pedidos" placeholder="Pesquisar por nome, email ou divisão…" value={leadSearch} onChange={(event) => setLeadSearch(event.target.value)} /><select aria-label="Filtrar por estado" value={leadFilter} onChange={(event) => setLeadFilter(event.target.value)}><option value="all">Todos os estados</option>{leadStatuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select></div>
                  <AdminLeadList leads={leads.filter((lead) => (leadFilter === 'all' || lead.status === leadFilter) && `${lead.name} ${lead.email} ${lead.room}`.toLowerCase().includes(leadSearch.toLowerCase()))} onOpen={(id) => setSelectedLeadId(id)} />
                </div>
              )}
              {!selectedLeadId && adminView === 'settings' && (
                <div className="admin-settings">
                  <div className="request-toolbar"><div><h2>Personaliza a montra</h2><p>Atualiza as mensagens e o contacto que aparecem no site.</p></div></div>
                  <form className="settings-form" onSubmit={saveSiteSettings}>
                    <label>Frase principal<textarea name="description" defaultValue={heroDescription} required maxLength="180" rows="3" /></label>
                    <label>Email de contacto<input name="email" type="email" defaultValue={contactEmail} required /></label>
                    <p>Os pedidos e estas definições ficam guardados na base de dados partilhada.</p>
                    {saveError && <p className="storage-error" role="alert">{saveError}</p>}
                    <button className="settings-save" type="submit">Guardar definições</button>
                  </form>
                  <div className="data-tools"><div><b>Exportar pedidos</b><span>Descarrega uma cópia CSV para guardar ou abrir numa folha de cálculo.</span></div><button className="export-button" onClick={exportLeads}>↓ Exportar CSV</button></div>
                </div>
              )}
              {!selectedLeadId && adminView === 'products' && <ProductsAdmin showToast={showToast} />}
              {!selectedLeadId && adminView === 'studio' && <PlanStudio showToast={showToast} />}
            </div>
          </section>
          {toast && <div className="admin-toast" role="status">{toast}</div>}
        </div>
        )
      )}
    </>
  );
}

export default App;
