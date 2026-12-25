import {useEffect, useState} from 'react'
import {Navigate, useNavigate} from 'react-router-dom'
import axios from 'axios'
import Message, {errorText} from '../components/Message'
import './Products.css'

const lists = {status_id: 'Статус', dp_id: 'Пункт выдачи', client_id: 'Клиент'}
const fields = {order_date: ['Дата заказа', 'date'], delivery_date: ['Дата доставки', 'date'], code: ['Код получения', 'number']}
const newOrder = {order_date: '', delivery_date: '', code: '', status_id: '', dp_id: '', client_id: '', items: [{article: '', amount: 1}]}

export default function Orders() {
  const [data, setData] = useState({orders: []})
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState(null)
  const navigate = useNavigate()
  const role = localStorage.getItem('role')
  const isAdmin = role === '1'
  const headers = {token: localStorage.getItem('token') || ''}
  const fail = (err) => setMessage({type: 'error', text: errorText(err)})
  const title = (key, id) => data[key]?.find((o) => o.id === id)?.name

  const loadOrders = () => {
    axios.get('/api/orders/', {headers})
    .then((res) => setData(res.data))
    .catch(fail)
  }

  useEffect(loadOrders, [])
  useEffect(() => { document.title = editing ? 'Редактирование заказа' : 'Заказы' }, [editing])

  if (role !== '1' && role !== '2') return <Navigate to="/products" />

  const change = (key, value) => setEditing((old) => ({...old, [key]: value}))
  const changeItem = (index, key, value) =>
    change('items', editing.items.map((item, i) => i === index ? {...item, [key]: value} : item))

  const done = (res) => {
    setEditing(null)
    setMessage({type: 'info', text: res.data.message})
    loadOrders()
  }

  const save = () => {
    const empty = Object.keys(lists).some((key) => !editing[key]) || Object.keys(fields).some((key) => editing[key] === '' || editing[key] === null)
    if (empty || !editing.items.length || editing.items.some((i) => !i.article || !(Number(i.amount) > 0)))
      return setMessage({type: 'error', text: 'Заполните все поля. В заказе нужен хотя бы один товар с количеством больше нуля.'})
    const number = editing.order_number
    axios({method: number ? 'put' : 'post', url: number ? `/api/orders/${number}` : '/api/orders/', data: editing, headers})
    .then(done)
    .catch(fail)
  }

  const deleteOrder = (number) => {
    setMessage({type: 'warning', text: 'Удалить заказ? Отменить это действие нельзя.', onConfirm: () => {
      axios.delete(`/api/orders/${number}`, {headers}).then(done).catch(fail)
    }})
  }

  const select = (value, options, onChange) => (
    <select value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">Выберите</option>
      {options?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  )

  return (
  <div className="products-page">
    <header>
      <span>{localStorage.getItem('fio')}</span>
      <button onClick={() => navigate('/products')}>Товары</button>
      <button onClick={() => {
        localStorage.clear()
        navigate('/login')
      }}>Выйти</button>
    </header>
    <Message message={message} onClose={() => setMessage(null)} />
    {editing ?
    <div className="product-form">
      <button onClick={() => setEditing(null)}>Назад</button>
      <h1>{editing.order_number ? `Заказ №${editing.order_number}` : 'Новый заказ'}</h1>
      {Object.entries(fields).map(([key, [name, type]]) => (
        <label key={key}>{name}
          <input type={type} min="0" value={editing[key] ?? ''} onChange={(e) => change(key, e.target.value)} />
        </label>
      ))}
      {Object.entries(lists).map(([key, name]) => (
        <label key={key}>{name}
          {select(editing[key], data[key], (value) => change(key, Number(value)))}
        </label>
      ))}
      {editing.items.map((item, index) => (
        <div key={index}>
          {select(item.article, data.article, (value) => changeItem(index, 'article', value))}
          <input type="number" min="1" value={item.amount} onChange={(e) => changeItem(index, 'amount', e.target.value)} />
          <button onClick={() => change('items', editing.items.filter((_, i) => i !== index))}>Убрать</button>
        </div>
      ))}
      <button onClick={() => change('items', [...editing.items, {article: '', amount: 1}])}>Добавить позицию</button>
      <button onClick={save}>Сохранить</button>
    </div>
    :
    <>
    <h1>Заказы</h1>
    {isAdmin && <button onClick={() => setEditing(newOrder)}>Добавить заказ</button>}
    {data.orders.map((order) => (
      <div key={order.order_number} className="order-card">
        <p><b>Заказ №{order.order_number}</b></p>
        <p>Артикулы: {order.items.map((i) => `${i.article} × ${i.amount}`).join(', ')}</p>
        <p>Статус: {title('status_id', order.status_id)}</p>
        <p>Пункт выдачи: {title('dp_id', order.dp_id)}</p>
        <p>Клиент: {title('client_id', order.client_id)}</p>
        <p>Дата заказа: {order.order_date}, дата доставки: {order.delivery_date}</p>
        {isAdmin && <>
          <button onClick={() => setEditing(order)}>Изменить</button>
          <button onClick={() => deleteOrder(order.order_number)}>Удалить</button>
        </>}
      </div>
    ))}
    </>
    }
  </div>
  )
}
