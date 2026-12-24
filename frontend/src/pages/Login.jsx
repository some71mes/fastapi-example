import {useState} from 'react'
import {useNavigate} from 'react-router-dom'
import axios from 'axios'

export default function Login() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await axios.post('/api/auth/', {login, password})
      localStorage.setItem('token', res.data.token)
      navigate('/products')
    } catch(err) {
      setError(err.response?.data?.detail || "Ошибка входа")
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Авторизация</h2>
      <input
        placeholder='Логин'
        required
        value={login}
        onChange={(e) => setLogin(e.target.value)}
      />
      <input
        placeholder='Пароль'
        required
        type='password'
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type='submit'>Войти</button>
      {error && <p>{error}</p>}
    </form>
  )
}