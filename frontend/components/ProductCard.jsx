import {useEffect, useState} from 'react'
import './ProductCard.css'
import placeholder from '../src/assets/picture.png'

export default function ProductCard({product}) {
  const {
    category,
    name,
    description,
    producer,
    supplier,
    price,
    unit,
    amount,
    discount,
    image
  } = product
  const [failedImage, setFailedImage] = useState(false)

  const imageUrl = image ? `/api/images/${image}` : null
  const src = !imageUrl || failedImage ? placeholder : imageUrl

  useEffect(() => {
    setFailedImage(false)
  }, [imageUrl])

  const handleError = (e) => {
    if (e.currentTarget.src === new URL(placeholder, window.location.href).href) {
      e.currentTarget.onError = null
      return
    }
    setFailedImage(true)
  }

  // В случае если размер скидки
// превышает 15%, в качестве фона необходимо применить цвет #2E8B57
  const bigDiscount = Number(discount) > 15

//Если у товара снижена цена, то основная цена должна быть перечеркнута, цвет
// шрифта красный и рядом с ней указана итоговая цена, цвет шрифта черный. 
  const hasDiscount = Number(discount) != 0
  const finalPrice = hasDiscount ? Number(price) * (1 - Number(discount) / 100) : null

  return (
    <div className={`product-card ${bigDiscount ? 'big-discount' : ''} ${Number(amount) === 0 ? 'out-of-stock' : ''}`}>
      <div id="photo">
        <img src={src} alt="Фото" onError={handleError}></img>
      </div>
      <div id="info">
        <p><b>{category} | {name}</b></p>
        <p>Описание товара: {description}</p>
        <p>Производитель: {producer}</p>
        <p>Поставщик: {supplier}</p>
        {finalPrice ?
          (<p>Цена: <s>{price}</s> {finalPrice}</p>)
          :
          (<p>Цена: {price}</p>)
        }
        <p>Единица измерения: {unit}</p>
        <p>Количество на складе: {amount}</p>
      </div>
      <div id="discount">
        <p>Действующая скидка</p>
        <p>{discount}%</p>
      </div>
    </div>
  )

}