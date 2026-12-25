import base64
import os
import uuid

import pymssql
from fastapi import APIRouter, Query, Header, HTTPException
from pydantic import BaseModel, Field
from jose import JWTError
from db import getConnection
from typing import Literal
from .auth import checkToken

router = APIRouter(prefix="/api/products", tags=["products"])

# Получить список всех продуктов
@router.get("/")
async def get_products(field: Literal["name", "price", "amount"]=Query("name"), 
                       order: Literal["asc", "desc"]=Query("asc"),
                       token: str = Header("")):
    role = getRole(token) if token else None
    if role not in (1, 2):
        field = "name"
        order = "asc"
    return getData(field, order)


def getData(field: str, order: str):
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute(f"""
            select p.article as id, p.category_id, p.producer_id, p.supplier_id, p.unit_id, p.image, p.name, category.name as 'category', p.price, 
            p.description, producer.name as 'producer', supplier.name as 'supplier',
            units.value as 'unit', p.amount, p.discount
            from products p
            join units on units.id = p.unit_id
            join supplier on supplier.id = p.supplier_id
            join producer on producer.id = p.producer_id
            join category on category.id = p.category_id
            order by {field} {order.upper()}""")
        rows = cursor.fetchall()
        for row in rows:
            row["image"] = findImage(row["image"])
        return rows
    finally:
        conn.close()


IMAGES = "src/static/images"


class Product(BaseModel):
    name: str = Field(min_length=1)
    description: str = ""
    category_id: int
    producer_id: int
    supplier_id: int
    unit_id: int
    price: float = Field(ge=0)
    amount: int = Field(ge=0)
    discount: int = Field(ge=0, le=100)
    photo: str = ""  # новое фото в base64, уже уменьшенное до 300x200


def getRole(token: str):
    try:
        row = checkToken(token)
    except JWTError:
        raise HTTPException(401, "Сессия истекла. Выйдите и войдите снова.")
    return row["role_id"] if row else None


def checkAdmin(token: str):
    if getRole(token) != 1:
        raise HTTPException(403, "Это действие доступно только администратору.")


def findImage(image):
    # в базе может быть 101.jpg, а на диске лежать 101.png
    if image and not os.path.exists(os.path.join(IMAGES, image)):
        png = os.path.splitext(image)[0] + ".png"
        if os.path.exists(os.path.join(IMAGES, png)):
            return png
    return image


@router.get("/options")
async def get_options(token: str = Header("")):
    checkAdmin(token)
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        result = {}
        for key, table, column in (("category_id", "category", "name"), ("producer_id", "producer", "name"),
                                   ("supplier_id", "supplier", "name"), ("unit_id", "units", "value")):
            cursor.execute(f"select id, {column} as name from {table}")
            result[key] = cursor.fetchall()
        return result
    finally:
        conn.close()


@router.post("/")
async def create_product(body: Product, token: str = Header("")):
    checkAdmin(token)
    return saveProduct(body)


@router.put("/{product_id}")
async def update_product(product_id: str, body: Product, token: str = Header("")):
    checkAdmin(token)
    return saveProduct(body, product_id)


def saveProduct(body: Product, product_id: str = None):
    data = body.model_dump()
    photo = data.pop("photo")
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        old_image = None
        if product_id is not None:
            cursor.execute("select image from products where article = %s", (product_id,))
            row = cursor.fetchone()
            if not row:
                raise HTTPException(404, "Товар не найден. Обновите список.")
            old_image = row["image"]
        if photo:
            data["image"] = f"{uuid.uuid4().hex[:12]}.jpg"
        if product_id is None:
            # ключ товара - строковый артикул из 6 символов
            data["article"] = uuid.uuid4().hex[:6].upper()
            data.setdefault("image", "")
            marks = ", ".join(["%s"] * len(data))
            cursor.execute(f"insert into products ({', '.join(data)}) values ({marks})", tuple(data.values()))
        else:
            pairs = ", ".join(f"{key} = %s" for key in data)
            cursor.execute(f"update products set {pairs} where article = %s", (*data.values(), product_id))
        if photo:
            with open(os.path.join(IMAGES, data["image"]), "wb") as file:
                file.write(base64.b64decode(photo.split(",")[-1]))
        conn.commit()
        if photo:
            removeImage(cursor, old_image)
        return {"message": "Товар сохранён"}
    except pymssql.Error as error:
        raise HTTPException(400, f"База отклонила данные. Проверьте поля. {error}")
    finally:
        conn.close()


def removeImage(cursor, image):
    image = findImage(image)
    if not image:
        return
    cursor.execute("select count(*) as total from products where image = %s", (image,))
    path = os.path.join(IMAGES, os.path.basename(image))
    if not cursor.fetchone()["total"] and os.path.exists(path):
        os.remove(path)


@router.delete("/{product_id}")
async def delete_product(product_id: str, token: str = Header("")):
    checkAdmin(token)
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute("select image from products where article = %s", (product_id,))
        row = cursor.fetchone()
        # ищем таблицы заказов, ссылающиеся на товар
        cursor.execute("""select object_name(parent_object_id) as t, col_name(parent_object_id, parent_column_id) as c
            from sys.foreign_key_columns where referenced_object_id = object_id('products')""")
        for link in cursor.fetchall():
            cursor.execute(f"select count(*) as total from [{link['t']}] where [{link['c']}] = %s", (product_id,))
            if cursor.fetchone()["total"]:
                raise HTTPException(409, "Товар есть в заказе, удалить его нельзя.")
        cursor.execute("delete from products where article = %s", (product_id,))
        conn.commit()
        if row:
            removeImage(cursor, row["image"])
        return {"message": "Товар удалён"}
    except pymssql.IntegrityError:
        raise HTTPException(409, "Товар связан с другими данными, удалить его нельзя.")
    finally:
        conn.close()