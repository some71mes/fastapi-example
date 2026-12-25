import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Login.css';

export default function Login() {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await axios.post('/api/auth/', { login, password });
            localStorage.setItem('token', response.data.token);
            navigate('/products', { replace: true });
        } catch (requestError) {
            setError(
                requestError.response?.data?.detail || 'Не удалось войти. Проверь логин и пароль.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <form className="login-form" onSubmit={handleSubmit}>
            <h2>Авторизация</h2>

            <input
                type="text"
                placeholder="Логин"
                autoComplete="username"
                required
                value={login}
                onChange={(event) => setLogin(event.target.value)}
            />

            <input
                type="password"
                placeholder="Пароль"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
            />

            <button type="submit" disabled={loading}>
                {loading ? 'Входим…' : 'Войти'}
            </button>

            {error && <p role="alert">{error}</p>}
        </form>
    );
}
