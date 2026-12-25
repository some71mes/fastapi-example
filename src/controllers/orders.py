import pymssql
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field
from db import getConnection
from .products import getRole, checkAdmin

router = APIRouter(prefix="/api/orders", tags=["orders"])


class Item(BaseModel):
    article: str = Field(min_length=1)
    amount: int = Field(gt=0)


class Order(BaseModel):
    order_date: str
    delivery_date: str
    dp_id: int
    client_id: int
    code: int = Field(ge=0)
    status_id: int
    items: list[Item] = Field(min_length=1)


# просмотр доступен администратору и менеджеру
@router.get("/")
async def get_orders(token: str = Header("")):
    if getRole(token) not in (1, 2):
        raise HTTPException(403, "Заказы доступны только менеджеру и администратору.")
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute("""select order_number, convert(varchar(10), order_date, 23) as order_date,
            convert(varchar(10), delivery_date, 23) as delivery_date, dp_id, client_id, code, status_id
            from orders order by order_number""")
        orders = cursor.fetchall()
        cursor.execute("select order_number, article, amount from order_items")
        items = cursor.fetchall()
        for order in orders:
            order["items"] = [item for item in items if item["order_number"] == order["order_number"]]
        result = {"orders": orders}
        for key, query in (("dp_id", "select id, address as name from delivery_points"),
                           ("status_id", "select id, name from status"),
                           ("client_id", "select id, concat(surname, ' ', name, ' ', patronymic) as name from users"),
                           ("article", "select article as id, concat(article, ' - ', name) as name from products")):
            cursor.execute(query)
            result[key] = cursor.fetchall()
        return result
    finally:
        conn.close()


@router.post("/")
async def create_order(body: Order, token: str = Header("")):
    checkAdmin(token)
    return saveOrder(body)


@router.put("/{order_number}")
async def update_order(order_number: int, body: Order, token: str = Header("")):
    checkAdmin(token)
    return saveOrder(body, order_number)


def addRow(cursor, table, key, data):
    # если ключ не автоинкрементный, берём максимальный + 1
    cursor.execute("select columnproperty(object_id(%s), %s, 'IsIdentity') as auto", (table, key))
    auto = cursor.fetchone()["auto"]
    if not auto:
        cursor.execute(f"select isnull(max({key}), 0) + 1 as id from {table}")
        data[key] = cursor.fetchone()["id"]
    marks = ", ".join(["%s"] * len(data))
    cursor.execute(f"insert into {table} ({', '.join(data)}) values ({marks})", tuple(data.values()))
    if auto:
        cursor.execute("select cast(scope_identity() as int) as id")
        return cursor.fetchone()["id"]
    return data[key]


def saveOrder(body: Order, number: int = None):
    if body.delivery_date < body.order_date:
        raise HTTPException(400, "Дата доставки не может быть раньше даты заказа.")
    data = body.model_dump()
    items = data.pop("items")
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        if number is None:
            number = addRow(cursor, "orders", "order_number", data)
        else:
            cursor.execute("select 1 as found from orders where order_number = %s", (number,))
            if not cursor.fetchone():
                raise HTTPException(404, "Заказ не найден. Обновите список.")
            pairs = ", ".join(f"{key} = %s" for key in data)
            cursor.execute(f"update orders set {pairs} where order_number = %s", (*data.values(), number))
            cursor.execute("delete from order_items where order_number = %s", (number,))
        for item in items:
            addRow(cursor, "order_items", "id", {"order_number": number, **item})
        conn.commit()
        return {"message": "Заказ сохранён"}
    except pymssql.Error as error:
        raise HTTPException(400, f"База отклонила данные. Проверьте поля. {error}")
    finally:
        conn.close()


@router.delete("/{order_number}")
async def delete_order(order_number: int, token: str = Header("")):
    checkAdmin(token)
    conn = getConnection()
    try:
        cursor = conn.cursor()
        cursor.execute("delete from order_items where order_number = %s", (order_number,))
        cursor.execute("delete from orders where order_number = %s", (order_number,))
        conn.commit()
        return {"message": "Заказ удалён"}
    finally:
        conn.close()
