import base64
import hashlib
import hmac
import json
import os
import secrets
import smtplib
import sqlite3
import ssl
import time

from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from backend.database import (
    create_user,
    get_user_by_email,
    get_user_by_id,
    get_connection,
    save_email_otp,
    get_email_otp,
    increment_email_otp_attempts,
    delete_email_otp,
    mark_email_verified
)


router = APIRouter(prefix="/api/auth", tags=["Authentication"])
bearer_scheme = HTTPBearer(auto_error=False)

SECRET_KEY_PATH = Path(__file__).resolve().parent / ".secret_key"
TOKEN_LIFETIME_SECONDS = 60 * 60 * 24
PASSWORD_ITERATIONS = 310000
OTP_LIFETIME_SECONDS = 600
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_COOLDOWN = 60


def get_secret_key():
    environment_key = os.getenv("DEBUGMIND_SECRET_KEY")

    if environment_key:
        return environment_key.encode("utf-8")

    if SECRET_KEY_PATH.exists():
        return bytes.fromhex(
            SECRET_KEY_PATH.read_text(encoding="utf-8").strip()
        )

    key = secrets.token_bytes(32)
    SECRET_KEY_PATH.write_text(key.hex(), encoding="utf-8")
    return key


SECRET_KEY = get_secret_key()


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    institution: str = Field(default="", max_length=150)
    role: str = Field(default="", max_length=150)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class VerifyEmailRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    code: str = Field(min_length=6, max_length=6)


class ResendVerificationRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)


def hash_password(password, salt):
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS
    ).hex()


def create_access_token(user_id):
    payload = {
        "sub": user_id,
        "exp": int(time.time()) + TOKEN_LIFETIME_SECONDS
    }

    encoded_payload = base64.urlsafe_b64encode(
        json.dumps(payload, separators=(",", ":")).encode("utf-8")
    ).decode("ascii").rstrip("=")

    signature = hmac.new(
        SECRET_KEY,
        encoded_payload.encode("ascii"),
        hashlib.sha256
    ).digest()

    encoded_signature = base64.urlsafe_b64encode(
        signature
    ).decode("ascii").rstrip("=")

    return encoded_payload + "." + encoded_signature


def verify_access_token(token):
    try:
        encoded_payload, encoded_signature = token.split(".", 1)

        expected_signature = hmac.new(
            SECRET_KEY,
            encoded_payload.encode("ascii"),
            hashlib.sha256
        ).digest()

        supplied_signature = base64.urlsafe_b64decode(
            encoded_signature + "=" * (-len(encoded_signature) % 4)
        )

        if not hmac.compare_digest(expected_signature, supplied_signature):
            return None

        payload_bytes = base64.urlsafe_b64decode(
            encoded_payload + "=" * (-len(encoded_payload) % 4)
        )
        payload = json.loads(payload_bytes.decode("utf-8"))

        user_id = payload.get("sub")
        expiry = payload.get("exp")

        if not isinstance(user_id, int):
            return None

        if not isinstance(expiry, int) or expiry <= int(time.time()):
            return None

        return user_id

    except (ValueError, TypeError, KeyError, UnicodeDecodeError):
        return None


def public_user(user):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "institution": user["institution"],
        "role": user["role"]
    }


def authentication_response(user):
    return {
        "access_token": create_access_token(user["id"]),
        "token_type": "bearer",
        "user": public_user(user)
    }


def otp_digest(email, code):
    return hmac.new(
        SECRET_KEY,
        f"{email}:{code}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


# ============================================================
# EMAIL DELIVERY (GMAIL / CUSTOM SMTP + RESEND FALLBACK)
# ============================================================

def _clean_env(name: str, default: str = "") -> str:
    value = (os.getenv(name) or default).strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
        value = value[1:-1].strip()
    return value


def _normalize_smtp_host(raw_host: str) -> str:
    host = raw_host.lower().strip()
    for prefix in ("https://", "http://"):
        if host.startswith(prefix):
            host = host[len(prefix):]
    host = host.split("/", 1)[0].split(":", 1)[0].strip()
    if not host or host in {"gmail.com", "www.gmail.com", "mail.google.com", "smtp.google.com"}:
        return "smtp.gmail.com"
    return host


def send_verification_email(email: str, code: str, purpose: str = "register", user_name: str = ""):
    smtp_email = _clean_env("SMTP_EMAIL")
    smtp_host = _normalize_smtp_host(_clean_env("SMTP_HOST", "smtp.gmail.com"))
    raw_password = _clean_env("SMTP_APP_PASSWORD") or _clean_env("SMTP_PASSWORD")
    smtp_password = "".join(raw_password.split()) if smtp_host == "smtp.gmail.com" else raw_password
    try:
        smtp_port = int(_clean_env("SMTP_PORT", "465") or "465")
    except ValueError:
        smtp_port = 465
    smtp_from_name = _clean_env("SMTP_FROM_NAME", "DebugMind") or "DebugMind"

    is_login = purpose == "login"
    greeting = f"Hi {user_name}," if user_name else "Hello,"
    subject = (
        f"DebugMind Login OTP: {code}"
        if is_login
        else f"Verify your DebugMind account — OTP: {code}"
    )
    intro = (
        "A sign-in attempt was made to your DebugMind account. Enter the 6-digit OTP below to complete your login:"
        if is_login
        else "Welcome to DebugMind! Enter the 6-digit OTP below to verify your email and complete account creation:"
    )
    body_text = (
        f"{greeting}\n\n"
        f"{intro}\n\n"
        f"Your 6-digit OTP code: {code}\n\n"
        f"This code expires in 10 minutes and can only be used once.\n"
        f"If you did not request this code, you can safely ignore this email.\n\n"
        f"— DebugMind"
    )

    # 1. Primary: SMTP (e.g., Gmail SMTP with App Password)
    if smtp_email and smtp_password:
        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = f"{smtp_from_name} <{smtp_email}>"
        message["To"] = email
        message.set_content(body_text)

        context = ssl.create_default_context()
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, context=context, timeout=20) as server:
                server.login(smtp_email, smtp_password)
                server.send_message(message)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
                server.starttls(context=context)
                server.login(smtp_email, smtp_password)
                server.send_message(message)
        return

    # 2. Fallback: Resend API
    api_key = (os.getenv("DEBUGMIND_EMAIL_API_KEY") or "").strip()
    sender = (os.getenv("DEBUGMIND_EMAIL_FROM") or "").strip()

    if not api_key or not sender:
        raise RuntimeError(
            "Email provider is not configured. Set SMTP_EMAIL and SMTP_APP_PASSWORD "
            "(or DEBUGMIND_EMAIL_API_KEY and DEBUGMIND_EMAIL_FROM)."
        )

    payload = {
        "from": sender,
        "to": [email],
        "subject": subject,
        "text": body_text
    }

    request = Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "DebugMind/1.0"
        },
        method="POST"
    )

    try:
        with urlopen(request, timeout=20) as response:
            result = json.loads(response.read().decode("utf-8"))

        if not isinstance(result, dict) or not result.get("id"):
            raise RuntimeError(
                "Email provider returned an unexpected response."
            )

    except HTTPError as error:
        details = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            f"Email provider HTTP error {error.code}: {details}"
        ) from error

    except URLError as error:
        raise RuntimeError(
            f"Could not connect to email provider: {error.reason}"
        ) from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Email provider returned invalid JSON."
        ) from error


# ============================================================
# OTP GENERATION AND VERIFICATION
# ============================================================

def issue_email_otp(email: str, purpose: str = "register", user_name: str = "", bypass_cooldown: bool = False):
    now = int(time.time())
    existing = get_email_otp(email)

    if not bypass_cooldown and existing and now - existing["last_sent_at"] < OTP_RESEND_COOLDOWN:
        raise HTTPException(
            status_code=429,
            detail="Please wait before requesting another verification code."
        )

    code = f"{secrets.randbelow(1000000):06d}"

    try:
        send_verification_email(email, code, purpose=purpose, user_name=user_name)
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Could not send the verification email: {error}"
        )

    save_email_otp(
        email=email,
        otp_hash=otp_digest(email, code),
        expires_at=now + OTP_LIFETIME_SECONDS,
        sent_at=now
    )


# ============================================================
# AUTHENTICATION
# ============================================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)
):
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user_id = verify_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = get_user_by_id(user_id)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Account no longer exists."
        )

    if not user["email_verified"]:
        raise HTTPException(
            status_code=403,
            detail="Verify your email before accessing DebugMind."
        )

    return user


# ============================================================
# REGISTER (SENDS ACCOUNT CREATION OTP VIA EMAIL)
# ============================================================

@router.post("/register")
def register(request: RegisterRequest):
    name = request.name.strip()
    email = request.email.strip().lower()

    if len(name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Name must contain at least two characters."
        )

    if "@" not in email or "." not in email.rsplit("@", 1)[-1]:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid email address."
        )

    if get_user_by_email(email):
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    salt = secrets.token_bytes(16)

    try:
        user = create_user(
            name=name,
            email=email,
            institution=request.institution.strip(),
            role=request.role.strip(),
            password_salt=salt.hex(),
            password_hash=hash_password(request.password, salt),
            created_at=datetime.now(timezone.utc).isoformat()
        )
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    try:
        issue_email_otp(email, purpose="register", user_name=name, bypass_cooldown=True)
    except Exception:
        with get_connection() as connection:
            connection.execute(
                "DELETE FROM users WHERE id = ?",
                (user["id"],)
            )
        delete_email_otp(email)
        raise

    return {
        "verification_required": True,
        "email": email,
        "purpose": "register",
        "message": "A 6-digit verification OTP has been sent to your email address."
    }


# ============================================================
# VERIFY EMAIL / LOGIN OTP
# ============================================================

@router.post("/verify-email")
def verify_email(request: VerifyEmailRequest):
    email = request.email.strip().lower()
    code = request.code.strip()

    user = get_user_by_email(email)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="Account not found."
        )

    record = get_email_otp(email)

    if record is None:
        raise HTTPException(
            status_code=400,
            detail="No active verification code. Request a new one."
        )

    if int(time.time()) > record["expires_at"]:
        delete_email_otp(email)
        raise HTTPException(
            status_code=400,
            detail="Verification code expired. Request a new one."
        )

    if record["attempts"] >= OTP_MAX_ATTEMPTS:
        delete_email_otp(email)
        raise HTTPException(
            status_code=429,
            detail="Too many incorrect attempts. Request a new code."
        )

    if not hmac.compare_digest(
        record["otp_hash"],
        otp_digest(email, code)
    ):
        increment_email_otp_attempts(email)
        raise HTTPException(
            status_code=400,
            detail="Incorrect verification code."
        )

    verified_user = user if user["email_verified"] else mark_email_verified(email)
    delete_email_otp(email)

    return authentication_response(verified_user)


# ============================================================
# RESEND VERIFICATION / LOGIN OTP
# ============================================================

@router.post("/resend-verification")
def resend_verification(request: ResendVerificationRequest):
    email = request.email.strip().lower()
    user = get_user_by_email(email)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="Account not found."
        )

    purpose = "login" if user["email_verified"] else "register"
    issue_email_otp(email, purpose=purpose, user_name=user["name"], bypass_cooldown=False)

    return {
        "verification_required": True,
        "email": email,
        "purpose": purpose,
        "message": "A new 6-digit verification code has been sent."
    }


# ============================================================
# LOGIN (SENDS LOGIN OTP VIA EMAIL EVERY TIME)
# ============================================================

@router.post("/login")
def login(request: LoginRequest):
    email = request.email.strip().lower()
    user = get_user_by_email(email)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    salt = bytes.fromhex(user["password_salt"])
    submitted_hash = hash_password(request.password, salt)

    if not hmac.compare_digest(submitted_hash, user["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    purpose = "login" if user["email_verified"] else "register"
    issue_email_otp(email, purpose=purpose, user_name=user["name"], bypass_cooldown=True)

    return {
        "verification_required": True,
        "email": email,
        "purpose": purpose,
        "message": (
            "A 6-digit login OTP has been sent to your email address."
            if purpose == "login"
            else "Verify your email with the 6-digit OTP sent to your inbox before signing in."
        )
    }


# ============================================================
# CURRENT USER
# ============================================================

@router.get("/me")
def get_my_account(user=Depends(get_current_user)):
    return public_user(user)
