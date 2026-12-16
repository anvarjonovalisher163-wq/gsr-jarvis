"""Telegram Stars payments.

Flow: the mini app asks for an invoice link -> Telegram.WebApp.openInvoice
-> Telegram sends pre_checkout_query and then successful_payment to the
bot webhook (routers/telegram.py), which grants the product.
"""
import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .. import billing
from ..deps import current_user
from ..models import Payment, User
from ..services import tg

router = APIRouter(prefix="/api/pay", tags=["payments"])


class InvoiceReq(BaseModel):
    product: str


def make_payload(product: str, user: User) -> str:
    return f"{product}:{user.id}:{secrets.token_hex(4)}"


def parse_payload(payload: str) -> tuple[str, int]:
    product, user_id, _ = payload.split(":", 2)
    return product, int(user_id)


@router.post("/invoice")
async def invoice(body: InvoiceReq, user: User = Depends(current_user)):
    try:
        title, stars = billing.product_price(body.product)
    except ValueError as e:
        raise HTTPException(400, "Bunday mahsulot yo'q") from e
    try:
        link = await tg.call(
            "createInvoiceLink",
            title=title,
            description="Riko — shaxsiy AI yordamchi",
            payload=make_payload(body.product, user),
            currency="XTR",
            prices=[{"label": title, "amount": stars}],
        )
    except tg.TelegramError as e:
        raise HTTPException(502, f"Hisob yaratilmadi: {e}") from e
    return {"link": link}


def handle_successful_payment(db: Session, sp: dict) -> tuple[User | None, str]:
    """Grant the product once per Telegram charge id. Returns (user, message)."""
    charge_id = sp.get("telegram_payment_charge_id", "")
    if not charge_id or db.query(Payment).filter(Payment.charge_id == charge_id).first():
        return None, ""
    try:
        product, user_id = parse_payload(sp.get("invoice_payload", ""))
        _, stars = billing.product_price(product)
    except ValueError:
        return None, ""
    user = db.get(User, user_id)
    if user is None or sp.get("currency") != "XTR" or int(sp.get("total_amount", 0)) != stars:
        return None, ""
    db.add(Payment(user_id=user.id, product=product, stars=stars, charge_id=charge_id))
    msg = billing.apply_product(db, user, product)   # commits the payment row too
    return user, msg
