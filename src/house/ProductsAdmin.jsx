import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import { colours, styles } from './data.js';
import { shrink } from './photo.js';
import { fromRow, kinds, price } from './products.js';
import './products.css';

const blank = { name: '', store: '', kind: 'sofa', style: '', colour: '', price: '', url: '', photo: '', model: '' };

export default function ProductsAdmin({ showToast, client = supabase }) {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const explain = (problem) => (/products/.test(problem.message) && /(exist|schema cache)/.test(problem.message)
    ? 'Falta criar a tabela de produtos: corre o ficheiro supabase/migrations/20261217000000_create_products.sql no SQL Editor do Supabase.'
    : problem.message);

  useEffect(() => {
    if (!client) {
      setError('O Supabase não está configurado neste ambiente.');
      return;
    }
    client.from('products').select('*').order('created_at', { ascending: false }).then(({ data, error: problem }) => {
      if (problem) setError(explain(problem));
      else setProducts(data.map(fromRow));
    });
  }, [client]);

  const add = async (event) => {
    event.preventDefault();
    if (!client || busy) return;
    setBusy(true);
    setError('');
    const { data, error: problem } = await client.from('products').insert({
      name: form.name.trim(), store: form.store.trim(), kind: form.kind, style: form.style, colour: form.colour,
      price: form.price === '' ? null : Number(form.price), url: form.url.trim(), photo: form.photo, model_url: form.model.trim(),
    }).select().single();
    setBusy(false);
    if (problem) {
      setError(explain(problem));
      return;
    }
    setProducts((current) => [fromRow(data), ...current]);
    setForm({ ...blank, kind: form.kind, store: form.store });
    showToast('Produto adicionado.');
  };

  const remove = async (product) => {
    if (!window.confirm(`Eliminar "${product.name}"? Esta ação não pode ser anulada.`)) return;
    const { error: problem } = await client.from('products').delete().eq('id', product.id);
    if (problem) {
      setError(explain(problem));
      return;
    }
    setProducts((current) => current.filter((item) => item.id !== product.id));
    showToast('Produto eliminado.');
  };

  return (
    <div className="products-admin">
      <div className="request-toolbar"><div><h2>Produtos das lojas</h2><p>O que adicionares aqui aparece no site para os clientes escolherem.</p></div></div>
      {error && <p className="storage-error" role="alert">{error}</p>}
      <form className="products-form" onSubmit={add}>
        <label>Nome<input required maxLength="100" {...field('name')} /></label>
        <label>Loja<input maxLength="60" {...field('store')} /></label>
        <label>Tipo
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value, style: '' })}>
            {kinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {styles[form.kind] && (
          <label>Formato na casa
            <select {...field('style')}>
              <option value="">Igual ao que lá está</option>
              {styles[form.kind].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        <label>Cor mais parecida
          <select {...field('colour')}>
            <option value="">Sem cor definida</option>
            {colours.map(([label, value]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Preço em euros<input type="number" min="0" step="0.01" {...field('price')} /></label>
        <label>Link do produto (https)<input type="url" pattern="https://.*" maxLength="500" {...field('url')} /></label>
        <label>Modelo 3D .glb (opcional)<input type="url" pattern="https://.*" maxLength="500" {...field('model')} /></label>
        <label>Foto
          <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && shrink(e.target.files[0]).then((photo) => setForm((current) => ({ ...current, photo }))).catch((problem) => setError(problem.message))} />
        </label>
        {form.photo && <img src={form.photo} alt="Foto escolhida" />}
        <button className="settings-save" type="submit" disabled={busy || !client}>{busy ? 'A guardar…' : 'Adicionar produto'}</button>
      </form>
      <ul className="products-list">
        {products.map((product) => (
          <li key={product.id}>
            {product.photo ? <img src={product.photo} alt="" /> : <span />}
            <div>
              <b>{product.name}</b>
              <small>{[kinds.find(([value]) => value === product.kind)?.[1], product.store, price(product.price)].filter(Boolean).join(' · ')}</small>
            </div>
            <button type="button" className="danger-button" onClick={() => remove(product)}>Eliminar</button>
          </li>
        ))}
      </ul>
      {!products.length && !error && <p>Ainda não há produtos.</p>}
    </div>
  );
}
