import {useEffect, useState} from 'react'
import axios from 'axios'
import placeholder from '../src/assets/picture.png'
import Message, {errorText} from './Message'

const lists = {category_id: 'Категория', producer_id: 'Производитель', supplier_id: 'Поставщик', unit_id: 'Единица измерения'}
const numbers = {price: 'Цена', amount: 'Количество на складе', discount: 'Скидка, %'}

export default function ProductForm({product, onBack, onSaved}) {
  const [data, setData] = useState({name: '', description: '', price: 0, amount: 0, discount: 0, ...product, photo: ''})
  const [options, setOptions] = useState({})
  const [message, setMessage] = useState(null)
  const headers = {token: localStorage.getItem('token')}
  const fail = (text) => setMessage({type: 'error', text})
  const change = (key, value) => setData((old) => ({...old, [key]: value}))

  useEffect(() => {
    axios.get('/api/products/options', {headers})
    .then((res) => setOptions(res.data))
    .catch((err) => fail(errorText(err)))
  }, [])

  // уменьшаем фото до 300x200 прямо в браузере
  const choosePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(300 / image.width, 200 / image.height, 1)
      const canvas = document.createElement('canvas')
      canvas.width = image.width * scale
      canvas.height = image.height * scale
      const context = canvas.getContext('2d')
      context.fillStyle = 'white'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      change('photo', canvas.toDataURL('image/jpeg'))
    }
    image.onerror = () => fail('Файл не является изображением. Выберите JPG или PNG.')
    image.src = URL.createObjectURL(file)
  }

  const save = () => {
    if (!data.name.trim() || Object.keys(lists).some((key) => !data[key]))
      return fail('Заполните наименование и все выпадающие списки.')
    if (Object.keys(numbers).some((key) => data[key] === '' || Number(data[key]) < 0) || Number(data.discount) > 100)
      return fail('Цена и количество не могут быть отрицательными, скидка от 0 до 100.')
    if (!Number.isInteger(Number(data.amount)) || !Number.isInteger(Number(data.discount)))
      return fail('Количество и скидка должны быть целыми числами.')
    const url = data.id ? `/api/products/${data.id}` : '/api/products/'
    axios({method: data.id ? 'put' : 'post', url, data: {...data, description: data.description || ''}, headers})
    .then((res) => onSaved(res.data.message))
    .catch((err) => fail(errorText(err)))
  }

  return (
    <div className="product-form">
      <Message message={message} onClose={() => setMessage(null)} />
      <button onClick={onBack}>Назад</button>
      <h1>{data.id ? 'Редактирование товара' : 'Новый товар'}</h1>
      {data.id && <label>ID <input value={data.id} readOnly /></label>}
      <img src={data.photo || (data.image ? `/api/images/${data.image}` : placeholder)} alt="Фото" />
      <label>Фото <input type="file" accept="image/*" onChange={choosePhoto} /></label>
      <label>Наименование <input value={data.name} onChange={(e) => change('name', e.target.value)} /></label>
      <label>Описание <textarea value={data.description || ''} onChange={(e) => change('description', e.target.value)} /></label>
      {Object.entries(lists).map(([key, title]) => (
        <label key={key}>{title}
          <select value={data[key] || ''} onChange={(e) => change(key, Number(e.target.value))}>
            <option value="">Выберите</option>
            {options[key]?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
      ))}
      {Object.entries(numbers).map(([key, title]) => (
        <label key={key}>{title}
          <input type="number" min="0" step={key === 'price' ? '0.01' : '1'} value={data[key]}
            onChange={(e) => change(key, e.target.value)} />
        </label>
      ))}
      <button onClick={save}>Сохранить</button>
    </div>
  )
}
