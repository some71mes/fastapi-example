**Практическая работа №3**

1. Склонируйте этот проект и запустите приложение:
    1. Установите зависимости 
      ```pip install uvicorn fastapi```
    2. Запустите код ```python main.py```
    3. Перейдите на http://localhost:8002/ **(не 0.0.0.0:8002!)**, если видите message со строки 21 файла main.py, всё получилось
    4. Откройте Swagger - http://localhost:8002/docs
2. Установите нужные зависимости из файла requirements.txt
3. В БД создайте нового пользователя
-- 1. Создание Login на уровне сервера
USE [master];
GO
CREATE LOGIN [your_login] WITH PASSWORD = 'YourPassword123!';
GO

-- 2. Создание User в целевой базе данных и связывание с Login
USE [your_database];
GO
CREATE USER [your_login] FOR LOGIN [your_login];
GO

-- Доступы к чтению и записи
ALTER ROLE [db_datareader] ADD MEMBER [your_login];
ALTER ROLE [db_datawriter] ADD MEMBER [your_login];
4. Измените файл .env, чтобы подключиться к своей БД
5. Запустите фронтенд и бэкенд

//корневая папка
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install axios react-router-dom


