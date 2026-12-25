import { useEffect, useState } from 'react';
import placeholder from '../assets/picture.png';
import './ProductCard.css';

function getImageUrl(image) {
    if (image === null || image === undefined || image === '') {
        return null;
    }

    // В БД может храниться как "101.png", так и просто "101".
    const fileName = String(image)
        .replaceAll('\\', '/')
        .split('/')
        .pop()
        .trim();

    if (!fileName) {
        return null;
    }

    const fileWithExtension = /\.[a-zA-Z0-9]+$/.test(fileName)
        ? fileName
        : `${fileName}.png`;

    return `/api/images/${encodeURIComponent(fileWithExtension)}`;
}

export default function ProductCard({ product }) {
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
        image,
    } = product;

    const imageUrl = getImageUrl(image);
    const [imageFailed, setImageFailed] = useState(false);

    // Если React переиспользовал карточку для другого товара,
    // разрешаем загрузить новое изображение.
    useEffect(() => {
        setImageFailed(false);
    }, [imageUrl]);

    const displayedImage = imageUrl && !imageFailed
        ? imageUrl
        : placeholder;

    return (
        <article className="product-card">
            <div className="product-photo">
                <img
                    src={displayedImage}
                    alt={name ? `Фото товара: ${name}` : 'Фото товара'}
                    onError={() => setImageFailed(true)}
                    loading="lazy"
                />
            </div>

            <div className="product-info">
                <h2>{category || 'Товар'} | {name || 'Без названия'}</h2>
                <p><strong>Описание:</strong> {description || 'Нет описания'}</p>
                <p><strong>Производитель:</strong> {producer || 'Не указан'}</p>
                <p><strong>Поставщик:</strong> {supplier || 'Не указан'}</p>
                <p><strong>Цена:</strong> {price ?? '—'}</p>
                <p><strong>Единица измерения:</strong> {unit || '—'}</p>
                <p><strong>Количество на складе:</strong> {amount ?? '—'}</p>
            </div>

            <div className="product-discount">
                <span>Действующая скидка</span>
                <strong>{discount ?? 0}%</strong>
            </div>
        </article>
    );
}
