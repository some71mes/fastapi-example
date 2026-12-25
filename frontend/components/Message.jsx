const types = {
  error: ['⛔', 'Ошибка'],
  warning: ['⚠️', 'Предупреждение'],
  info: ['ℹ️', 'Информация']
}

export const errorText = (err) => {
  const detail = err.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Не удалось выполнить действие. Проверьте данные и запущен ли сервер.'
}

export default function Message({message, onClose}) {
  if (!message) return null
  const [icon, title] = types[message.type]
  return (
    <div className="overlay">
      <div className="message">
        <h2>{icon} {title}</h2>
        <p>{message.text}</p>
        {message.onConfirm && <button onClick={() => {
          onClose()
          message.onConfirm()
        }}>Да</button>}
        <button onClick={onClose}>{message.onConfirm ? 'Нет' : 'ОК'}</button>
      </div>
    </div>
  )
}
