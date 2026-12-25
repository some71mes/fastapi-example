import {useEffect, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import axios from 'axios'
import ProductCard from '../components/ProductCard'
import ProductForm from '../components/ProductForm'
import Message, {errorText} from '../components/Message'
import './Products.css'

export default function Products() {
  const [products, setProducts] = useState([])
  const [sort, setSort] = useState('name_asc')
  const [search, setSearch] = useState('')
  const [supplier, setSupplier] = useState('')
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState(null)
  const [field, order] = sort.split('_')
  const navigate = useNavigate()
  const role = localStorage.getItem('role')
  const hasAccess = role === '1' || role === '2'
  const isAdmin = role === '1'
  const headers = {token: localStorage.getItem('token') || ''}

  const loadProducts = () => {
    axios.get('/api/products/', {params: {field, order}, headers})
    .then((res) => setProducts(res.data))
    .catch((err) => setMessage({type: 'error', text: errorText(err)}))
  }

  useEffect(loadProducts, [sort])
  useEffect(() => { document.title = editing ? 'Редактирование товара' : 'Список товаров' }, [editing])

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  const deleteProduct = (id) => {
    setMessage({type: 'warning', text: 'Удалить товар? Отменить это действие нельзя.', onConfirm: () => {
      axios.delete(`/api/products/${id}`, {headers})
      .then((res) => {
        setMessage({type: 'info', text: res.data.message})
        loadProducts()
      })
      .catch((err) => setMessage({type: 'error', text: errorText(err)}))
    }})
  }

  // поиск по всем текстовым полям, каждое слово должно где-то найтись
  const words = search.toLowerCase().split(' ')
  const visible = products.filter((p) => {
    const text = [p.name, p.category, p.description, p.producer, p.supplier, p.unit].join(' ').toLowerCase()
    return words.every((w) => text.includes(w)) && (!supplier || p.supplier === supplier)
  })
  const suppliers = [...new Set(products.map((p) => p.supplier))]

  return (
  <div className="products-page">
    <header>
      <span>{localStorage.getItem('fio') || 'Гость'}</span>
      {hasAccess && <button onClick={() => navigate('/orders')}>Заказы</button>}
      <button onClick={logout}>Выйти</button>
    </header>
    <Message message={message} onClose={() => setMessage(null)} />
    {editing ?
    <ProductForm product={editing} onBack={() => setEditing(null)} onSaved={(text) => {
      setEditing(null)
      setMessage({type: 'info', text})
      loadProducts()
    }} />
    :
    <>
    <h1>Товары</h1>
    {hasAccess &&
    <div className="toolbar">
      <input placeholder="Поиск" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select value={supplier} onChange={(e) => setSupplier(e.target.value)}>
        <option value="">Все поставщики</option>
        {suppliers.map((s) => <option key={s}>{s}</option>)}
      </select>
      <label>Сортировка</label>
      <select value={sort} onChange={(e) => setSort(e.target.value)}>
        <option value="name_asc">От А до Я</option>
        <option value="name_desc">От Я до А</option>
        <option value="price_asc">От меньшей цены</option>
        <option value="price_desc">От большей цены</option>
        <option value="amount_asc">Остаток по возрастанию</option>
        <option value="amount_desc">Остаток по убыванию</option>
      </select>
      {isAdmin && <button onClick={() => setEditing({})}>Добавить товар</button>}
    </div>
    }
    {visible.map((p) => (
      <div key={p.id} onClick={() => isAdmin && setEditing(p)}>
        <ProductCard product={p} />
        {isAdmin && <button onClick={(e) => {
          e.stopPropagation()
          deleteProduct(p.id)
        }}>Удалить</button>}
      </div>
    ))}
    </>
    }
  </div>
  )
}
