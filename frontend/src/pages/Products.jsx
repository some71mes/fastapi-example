import { useEffect, useState } from 'react';
import axios from 'axios';
import ProductCard from '../components/ProductCard';

export default function Products() {
    const [products, setProducts] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function loadProducts() {
            setLoading(true);
            setError('');

            try {
                const response = await axios.get('/api/products/');
                if (!cancelled) {
                    setProducts(Array.isArray(response.data) ? response.data : []);
                }
            } catch (requestError) {
                if (!cancelled) {
                    const message = requestError.response?.data?.detail;
                    setError(
                        typeof message === 'string'
                            ? message
                            : 'Не удалось загрузить товары. Проверь, запущен ли backend и доступна ли база данных.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadProducts();

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <main className="products-page">
            <h1>Каталог товаров</h1>

            {loading && <p className="products-message">Загружаем товары…</p>}
            {error && <p className="products-error">{error}</p>}
            {!loading && !error && products.length === 0 && (
                <p className="products-message">Товары не найдены.</p>
            )}

            <section className="products-list">
                {products.map((product, index) => (
                    <ProductCard
                        key={`${product.name ?? 'product'}-${product.image ?? index}-${index}`}
                        product={product}
                    />
                ))}
            </section>
        </main>
    );
}
