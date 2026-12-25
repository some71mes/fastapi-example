import {useEffect, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import axios from 'axios'
import './Login.css'

export default function Login() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const enterAsGuest = () => {
    localStorage.clear()
    localStorage.setItem('role', 'guest')
    navigate('/products')
  }

  useEffect(() => { document.title = 'Авторизация' }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await axios.post('/api/auth/', 
        {login, password})
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('role', res.data.role)
      const {surname, name, patronymic} = res.data
      localStorage.setItem('fio', `${surname} ${name} ${patronymic}`)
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
        onChange={(e) => setLogin(e.target.value)}>
      </input>
      <input 
        placeholder='Пароль' 
        required
        type='password'
        value={password}
        onChange={(e) => setPassword(e.target.value)}>
      </input>
      <button type='submit'>Войти</button>
      <button type='button' onClick={enterAsGuest}>Войти как гость</button>
      {error && <p>{error}</p>}
    </form>
  )
}